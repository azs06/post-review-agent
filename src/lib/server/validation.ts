import {
	ALLOWED_IMAGE_TYPES,
	MAX_BRAND_ASSETS,
	MAX_BRAND_ASSET_BYTES,
	MAX_CAPTION_LENGTH,
	MAX_REVIEW_IMAGE_BYTES,
	PLATFORM_OPTIONS
} from '$lib/constants';
import type { CreateReviewInput, SocialPlatform } from '$lib/types';

export function requireText(formData: FormData, name: string, label: string) {
	const value = String(formData.get(name) ?? '').trim();
	if (!value) {
		throw new Error(`${label} is required.`);
	}
	return value;
}

export function optionalText(formData: FormData, name: string) {
	return String(formData.get(name) ?? '').trim();
}

function hasBlockedHostname(hostname: string) {
	const value = hostname.trim().toLowerCase();
	if (!value) return true;
	if (!value.includes('.')) return true;
	if (value === 'localhost' || value.endsWith('.localhost') || value.endsWith('.local')) return true;
	if (value === '::1') return true;

	if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(value)) {
		const parts = value.split('.').map(Number);
		const [first, second] = parts;
		return (
			first === 0 ||
			first === 10 ||
			first === 127 ||
			(first === 169 && second === 254) ||
			(first === 172 && second >= 16 && second <= 31) ||
			(first === 192 && second === 168)
		);
	}

	if (value.startsWith('[') && value.endsWith(']')) {
		const ipv6 = value.slice(1, -1);
		return ipv6 === '::1' || ipv6.startsWith('fc') || ipv6.startsWith('fd') || ipv6.startsWith('fe80:');
	}

	return false;
}

export function normalizeWebsiteUrl(value: string) {
	const trimmed = value.trim();
	if (!trimmed) {
		return '';
	}

	const withProtocol = /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;

	let url: URL;

	try {
		url = new URL(withProtocol);
	} catch {
		throw new Error('Enter a valid website URL.');
	}

	if (!['http:', 'https:'].includes(url.protocol)) {
		throw new Error('Website URL must start with http:// or https://.');
	}

	if (hasBlockedHostname(url.hostname)) {
		throw new Error('Enter a public website URL.');
	}

	url.hash = '';
	return url.toString();
}

export function optionalWebsite(formData: FormData, name: string) {
	return normalizeWebsiteUrl(String(formData.get(name) ?? ''));
}

export function parsePlatform(value: FormDataEntryValue | null): SocialPlatform {
	if (typeof value !== 'string' || !PLATFORM_OPTIONS.includes(value as SocialPlatform)) {
		throw new Error('Select a valid social platform.');
	}

	return value as SocialPlatform;
}

export function parseReviewInput(formData: FormData): CreateReviewInput {
	const caption = requireText(formData, 'caption', 'Caption');
	if (caption.length > MAX_CAPTION_LENGTH) {
		throw new Error(`Caption must be ${MAX_CAPTION_LENGTH} characters or fewer.`);
	}

	return {
		platform: parsePlatform(formData.get('platform')),
		caption
	};
}

export function validateImage(file: File, maxBytes: number) {
	if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
		throw new Error('Only PNG, JPEG, and WebP images are supported.');
	}

	if (file.size > maxBytes) {
		throw new Error(`Image uploads must be smaller than ${Math.round(maxBytes / (1024 * 1024))}MB.`);
	}
}

export function parseBrandFiles(formData: FormData, existingCount = 0) {
	const files = formData
		.getAll('brand_assets')
		.filter((entry): entry is File => entry instanceof File && entry.size > 0);

	if (files.length + existingCount > MAX_BRAND_ASSETS) {
		throw new Error(`You can keep up to ${MAX_BRAND_ASSETS} brand assets per project.`);
	}

	for (const file of files) {
		validateImage(file, MAX_BRAND_ASSET_BYTES);
	}

	return files;
}

export function parseOptionalReviewImage(formData: FormData) {
	const maybeFile = formData.get('post_image');
	if (!(maybeFile instanceof File) || maybeFile.size === 0) {
		return null;
	}

	validateImage(maybeFile, MAX_REVIEW_IMAGE_BYTES);
	return maybeFile;
}
