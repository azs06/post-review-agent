import OpenAI from 'openai';
import { zodTextFormat } from 'openai/helpers/zod';
import { z } from 'zod';
import {
	OPENAI_MODEL_DEFAULT,
	OPENAI_REASONING_EFFORT,
	OPENAI_VERBOSITY
} from '$lib/constants';

const MAX_HTML_CHARS = 120_000;
const MAX_LOGO_BYTES = 4 * 1024 * 1024;
const MAX_SECTION_ITEMS = 4;
const MAX_SECTION_LENGTH = 240;

const projectAutofillSchema = z.object({
	name: z.string().min(1).max(120),
	description: z.string().min(1).max(320),
	voice_notes: z.string().min(1).max(320),
	do_notes: z.string().min(1).max(320),
	dont_notes: z.string().min(1).max(320)
});

export type ProjectAutofillValues = z.infer<typeof projectAutofillSchema> & {
	website_url: string;
};

export type ProjectAutofillSource = {
	url: string;
	title: string;
};

export type ProjectAutofillResult = {
	values: ProjectAutofillValues;
	sources: ProjectAutofillSource[];
};

type WebsiteSnapshot = {
	requestedUrl: string;
	finalUrl: string;
	hostname: string;
	siteName: string;
	title: string;
	description: string;
	headings: string[];
	paragraphs: string[];
	logoUrl: string;
	logoDataUrl: string;
};

function bytesToBase64(bytes: Uint8Array) {
	let binary = '';
	const chunkSize = 0x8000;

	for (let index = 0; index < bytes.length; index += chunkSize) {
		binary += String.fromCharCode(...bytes.subarray(index, index + chunkSize));
	}

	return btoa(binary);
}

function collapseWhitespace(value: string) {
	return value.replace(/\s+/g, ' ').trim();
}

function clampText(value: string, maxLength: number) {
	return collapseWhitespace(value).slice(0, maxLength);
}

function decodeHtml(value: string) {
	return value
		.replace(/&nbsp;/gi, ' ')
		.replace(/&amp;/gi, '&')
		.replace(/&quot;/gi, '"')
		.replace(/&#39;|&apos;/gi, "'")
		.replace(/&lt;/gi, '<')
		.replace(/&gt;/gi, '>')
		.replace(/&#(\d+);/g, (_, digits) => String.fromCharCode(Number(digits)))
		.replace(/&#x([0-9a-f]+);/gi, (_, digits) => String.fromCharCode(Number.parseInt(digits, 16)));
}

function stripHtml(value: string) {
	return collapseWhitespace(decodeHtml(value.replace(/<[^>]+>/g, ' ')));
}

function parseAttributes(tag: string) {
	const attributes: Record<string, string> = {};

	for (const match of tag.matchAll(/([^\s=\/><]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g)) {
		const [, rawName, doubleQuoted, singleQuoted, bare] = match;
		attributes[rawName.toLowerCase()] = doubleQuoted ?? singleQuoted ?? bare ?? '';
	}

	return attributes;
}

function parseJsonLike<T>(value: string) {
	try {
		return JSON.parse(value) as T;
	} catch {
		return null;
	}
}

function extractMetaContent(html: string, keys: Array<{ attr: string; value: string }>) {
	for (const match of html.matchAll(/<meta\b[^>]*>/gi)) {
		const attributes = parseAttributes(match[0]);
		const content = attributes.content ? collapseWhitespace(decodeHtml(attributes.content)) : '';
		if (!content) continue;

		for (const key of keys) {
			if ((attributes[key.attr] ?? '').toLowerCase() === key.value.toLowerCase()) {
				return content;
			}
		}
	}

	return '';
}

function extractLinkHref(html: string, relNeedles: string[]) {
	for (const match of html.matchAll(/<link\b[^>]*>/gi)) {
		const attributes = parseAttributes(match[0]);
		const rel = (attributes.rel ?? '').toLowerCase();
		if (!attributes.href || !rel) continue;
		if (relNeedles.some((needle) => rel.includes(needle))) {
			return decodeHtml(attributes.href);
		}
	}

	return '';
}

function extractJsonLdLogo(html: string) {
	for (const match of html.matchAll(/<script\b[^>]*type=(?:"application\/ld\+json"|'application\/ld\+json')[^>]*>([\s\S]*?)<\/script>/gi)) {
		const parsed = parseJsonLike<unknown>(match[1]);
		if (!parsed) continue;

		const stack: unknown[] = [parsed];
		while (stack.length > 0) {
			const current = stack.pop();
			if (!current) continue;

			if (Array.isArray(current)) {
				stack.push(...current);
				continue;
			}

			if (typeof current === 'object') {
				const record = current as Record<string, unknown>;
				const logo = record.logo;
				if (typeof logo === 'string' && logo.trim()) {
					return logo.trim();
				}

				if (logo && typeof logo === 'object') {
					const logoRecord = logo as Record<string, unknown>;
					const logoUrl = logoRecord.url;
					if (typeof logoUrl === 'string' && logoUrl.trim()) {
						return logoUrl.trim();
					}
				}

				stack.push(...Object.values(record));
			}
		}
	}

	return '';
}

function extractImageByAlt(html: string) {
	for (const match of html.matchAll(/<img\b[^>]*>/gi)) {
		const attributes = parseAttributes(match[0]);
		const alt = (attributes.alt ?? '').toLowerCase();
		if (!attributes.src || !alt.includes('logo')) continue;
		return decodeHtml(attributes.src);
	}

	return '';
}

function extractTitle(html: string) {
	const match = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
	return match ? stripHtml(match[1]) : '';
}

function extractTagTexts(html: string, tagName: string, limit = MAX_SECTION_ITEMS) {
	const values: string[] = [];

	for (const match of html.matchAll(new RegExp(`<${tagName}\\b[^>]*>([\\s\\S]*?)<\\/${tagName}>`, 'gi'))) {
		const text = stripHtml(match[1]);
		if (!text) continue;

		values.push(text.slice(0, MAX_SECTION_LENGTH));
		if (values.length >= limit) break;
	}

	return values;
}

function cleanTitle(title: string) {
	const separators = [' | ', ' - ', ' – ', ' — ', ' · ', ' • ', ' :: '];

	for (const separator of separators) {
		if (title.includes(separator)) {
			const [first] = title.split(separator);
			if (first) {
				return collapseWhitespace(first);
			}
		}
	}

	return collapseWhitespace(title);
}

function hostnameToName(hostname: string) {
	const base = hostname.replace(/^www\./i, '').split('.')[0] ?? hostname;
	return base
		.split(/[-_]+/)
		.filter(Boolean)
		.map((part) => part.charAt(0).toUpperCase() + part.slice(1))
		.join(' ');
}

function buildLogoUrl(candidate: string, baseUrl: string) {
	if (!candidate) return '';

	try {
		return new URL(candidate, baseUrl).toString();
	} catch {
		return '';
	}
}

async function fetchLogoDataUrl(logoUrl: string) {
	if (!logoUrl) return '';

	try {
		const response = await fetch(logoUrl, {
			headers: {
				accept: 'image/*,*/*;q=0.8'
			}
		});

		if (!response.ok) {
			return '';
		}

		const mimeType = response.headers.get('content-type') ?? '';
		if (!mimeType.startsWith('image/')) {
			return '';
		}

		const bytes = new Uint8Array(await response.arrayBuffer());
		if (bytes.byteLength === 0 || bytes.byteLength > MAX_LOGO_BYTES) {
			return '';
		}

		return `data:${mimeType};base64,${bytesToBase64(bytes)}`;
	} catch {
		return '';
	}
}

async function fetchWebsiteSnapshot(websiteUrl: string): Promise<WebsiteSnapshot> {
	const response = await fetch(websiteUrl, {
		redirect: 'follow',
		headers: {
			accept: 'text/html,application/xhtml+xml'
		}
	});

	if (!response.ok) {
		throw new Error(`Unable to load the website (${response.status}).`);
	}

	const contentType = response.headers.get('content-type') ?? '';
	if (!/text\/html|application\/xhtml\+xml/i.test(contentType)) {
		throw new Error('Website URL must point to an HTML page.');
	}

	const finalUrl = new URL(response.url || websiteUrl).toString();
	const rawHtml = await response.text();
	const html = rawHtml.slice(0, MAX_HTML_CHARS);
	const sanitized = html
		.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
		.replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ');
	const siteName =
		extractMetaContent(html, [
			{ attr: 'property', value: 'og:site_name' },
			{ attr: 'name', value: 'application-name' }
		]) || '';
	const title = extractTitle(html);
	const description =
		extractMetaContent(html, [
			{ attr: 'name', value: 'description' },
			{ attr: 'property', value: 'og:description' },
			{ attr: 'name', value: 'twitter:description' }
		]) || '';
	const headings = [
		...extractTagTexts(sanitized, 'h1', 2),
		...extractTagTexts(sanitized, 'h2', 2)
	].slice(0, MAX_SECTION_ITEMS);
	const paragraphs = extractTagTexts(sanitized, 'p', MAX_SECTION_ITEMS);
	const logoCandidate =
		extractJsonLdLogo(html) ||
		extractMetaContent(html, [
			{ attr: 'property', value: 'og:image' },
			{ attr: 'name', value: 'twitter:image' },
			{ attr: 'itemprop', value: 'logo' }
		]) ||
		extractLinkHref(html, ['apple-touch-icon', 'icon']) ||
		extractImageByAlt(html);
	const logoUrl = buildLogoUrl(logoCandidate, finalUrl);
	const logoDataUrl = await fetchLogoDataUrl(logoUrl);

	return {
		requestedUrl: websiteUrl,
		finalUrl,
		hostname: new URL(finalUrl).hostname,
		siteName,
		title,
		description,
		headings,
		paragraphs,
		logoUrl,
		logoDataUrl
	};
}

function buildHeuristicAutofill(snapshot: WebsiteSnapshot): ProjectAutofillValues {
	const name = snapshot.siteName || cleanTitle(snapshot.title) || hostnameToName(snapshot.hostname) || 'New project';
	const supportingText = snapshot.description || snapshot.headings[0] || snapshot.paragraphs[0] || '';
	const topicLine = [snapshot.headings[0], snapshot.headings[1]].filter(Boolean).join('; ');
	const description =
		supportingText ||
		`Brand workspace for ${name}. Use the website as the source of truth for messaging, positioning, and tone.`;

	return {
		website_url: snapshot.finalUrl,
		name: clampText(name, 120),
		description: clampText(description, 320),
		voice_notes: clampText(
			`Match the website tone for ${name}: clear, credible, and consistent with the current brand copy.`,
			320
		),
		do_notes: clampText(
			[
				'Lead with the real offer, audience benefit, and concrete details already present on the site.',
				topicLine ? `Anchor posts in themes such as ${topicLine}.` : '',
				snapshot.logoUrl ? 'Keep visuals aligned with the logo and brand presentation from the website.' : ''
			]
				.filter(Boolean)
				.join(' '),
			320
		),
		dont_notes: clampText(
			'Avoid unsupported claims, generic hype, or a tone that drifts away from the website copy and visual identity.',
			320
		)
	};
}

function extractProjectAutofill(response: {
	output: Array<{
		type: string;
		content?: Array<{
			type: string;
			refusal?: string;
			parsed?: unknown;
			annotations?: Array<{
				type?: string;
				url?: string;
				title?: string;
			}>;
		}>;
	}>;
}) {
	const sources = new Map<string, ProjectAutofillSource>();

	for (const output of response.output) {
		if (output.type !== 'message') continue;

		for (const item of output.content ?? []) {
			for (const annotation of item.annotations ?? []) {
				if (annotation.type !== 'url_citation' || !annotation.url) continue;
				sources.set(annotation.url, {
					url: annotation.url,
					title: annotation.title || annotation.url
				});
			}

			if (item.type === 'refusal') {
				throw new Error(item.refusal || 'The model refused to generate project autofill values.');
			}

			if (item.parsed) {
				return {
					values: projectAutofillSchema.parse(item.parsed),
					sources: [...sources.values()]
				};
			}
		}
	}

	throw new Error('The model did not return structured project autofill values.');
}

async function generateAiAutofill(snapshot: WebsiteSnapshot, apiKey: string, model?: string) {
	const client = new OpenAI({ apiKey });
	const content: Array<
		{ type: 'input_text'; text: string } | { type: 'input_image'; image_url: string; detail: 'auto' }
	> = [
		{
			type: 'input_text',
			text: [
				`Requested website: ${snapshot.requestedUrl}`,
				`Resolved website: ${snapshot.finalUrl}`,
				`Detected site name: ${snapshot.siteName || 'None found'}`,
				`HTML title: ${snapshot.title || 'None found'}`,
				`Meta description: ${snapshot.description || 'None found'}`,
				`Headings: ${snapshot.headings.join(' | ') || 'None found'}`,
				`Paragraph excerpts: ${snapshot.paragraphs.join(' | ') || 'None found'}`,
				`Detected logo URL: ${snapshot.logoUrl || 'None found'}`
			].join('\n\n')
		}
	];

	if (snapshot.logoDataUrl) {
		content.push({ type: 'input_text', text: 'Detected brand logo from the website:' });
		content.push({ type: 'input_image', image_url: snapshot.logoDataUrl, detail: 'auto' });
	}

	const response = await client.responses.parse({
		model: model || OPENAI_MODEL_DEFAULT,
		reasoning: { effort: OPENAI_REASONING_EFFORT },
		text: {
			verbosity: OPENAI_VERBOSITY,
			format: zodTextFormat(projectAutofillSchema, 'project_autofill')
		},
		tools: [
			{
				type: 'web_search'
			}
		],
		instructions: [
			'You are creating initial brand guidance for a social copy review workspace.',
			'Use online search plus the submitted website and detected logo to infer concise setup fields.',
			'Search for current public information about the brand, positioning, location, audience, menu or product offering, and tone.',
			'Prefer reputable public sources and the brand website when they agree.',
			'If sources conflict, stay conservative and rely on the brand website.',
			'Do not invent unsupported claims, awards, or product details.',
			'Keep the name close to the real brand name.',
			'Keep the description factual and compact.',
			'Write voice, do, and don’t notes as practical editorial guidance for future social posts.',
			'Return structured output only.'
		].join(' '),
		input: [{ role: 'user', content }]
	});

	return extractProjectAutofill(response as Parameters<typeof extractProjectAutofill>[0]);
}

export async function generateProjectAutofill(args: {
	websiteUrl: string;
	apiKey?: string;
	model?: string;
}): Promise<ProjectAutofillResult> {
	const snapshot = await fetchWebsiteSnapshot(args.websiteUrl);

	if (!args.apiKey) {
		return {
			values: buildHeuristicAutofill(snapshot),
			sources: snapshot.finalUrl
				? [
						{
							url: snapshot.finalUrl,
							title: snapshot.siteName || cleanTitle(snapshot.title) || snapshot.hostname
						}
					]
				: []
		};
	}

	try {
		const result = await generateAiAutofill(snapshot, args.apiKey, args.model);
		return {
			values: {
				website_url: snapshot.finalUrl,
				...result.values
			},
			sources: result.sources
		};
	} catch {
		return {
			values: buildHeuristicAutofill(snapshot),
			sources: snapshot.finalUrl
				? [
						{
							url: snapshot.finalUrl,
							title: snapshot.siteName || cleanTitle(snapshot.title) || snapshot.hostname
						}
					]
				: []
		};
	}
}
