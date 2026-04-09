import { afterEach, describe, expect, it, vi } from 'vitest';
import { generateProjectAutofill } from '$lib/server/project-autofill';
import { normalizeWebsiteUrl } from '$lib/server/validation';

describe('normalizeWebsiteUrl', () => {
	it('adds https when the scheme is omitted', () => {
		expect(normalizeWebsiteUrl('example.com')).toBe('https://example.com/');
	});

	it('rejects internal URLs', () => {
		expect(() => normalizeWebsiteUrl('http://localhost:3000')).toThrow('Enter a public website URL.');
	});
});

describe('generateProjectAutofill', () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	it('builds heuristic fields from website content and a detected logo', async () => {
		const fetchMock = vi
			.spyOn(globalThis, 'fetch')
			.mockResolvedValueOnce(
				new Response(
					`
						<html>
							<head>
								<title>Eden Bento Cafe | Kamloops</title>
								<meta name="description" content="A sushi restaurant from Kamloops, British Columbia." />
								<link rel="icon" href="/logo.png" />
							</head>
							<body>
								<h1>Fresh sushi and bento</h1>
								<h2>Local ingredients</h2>
								<p>Comfortable dine-in meals for lunch and dinner.</p>
							</body>
						</html>
					`,
					{
						status: 200,
						headers: { 'content-type': 'text/html; charset=utf-8' }
					}
				)
			)
			.mockResolvedValueOnce(
				new Response(new Uint8Array([137, 80, 78, 71]), {
					status: 200,
					headers: { 'content-type': 'image/png' }
				})
			);

		const result = await generateProjectAutofill({
			websiteUrl: 'https://eden.example'
		});

		expect(fetchMock).toHaveBeenCalledTimes(2);
		expect(result.values.website_url).toBe('https://eden.example/');
		expect(result.values.name).toBe('Eden Bento Cafe');
		expect(result.values.description).toContain('A sushi restaurant from Kamloops, British Columbia.');
		expect(result.values.do_notes).toContain('Fresh sushi and bento');
		expect(result.values.do_notes).toContain('logo');
		expect(result.sources).toEqual([
			{
				url: 'https://eden.example/',
				title: 'Eden Bento Cafe'
			}
		]);
	});
});
