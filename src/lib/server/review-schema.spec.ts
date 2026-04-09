import { describe, expect, it } from 'vitest';
import { extractReviewResult, reviewResultSchema } from '$lib/server/review-schema';

describe('review schema', () => {
	it('parses a structured review payload', () => {
		const payload = reviewResultSchema.parse({
			verdict: 'needs_changes',
			summary: 'Too broad for the platform.',
			issues: [
				{
					severity: 'medium',
					category: 'Platform fit',
					message: 'The caption is too long for the channel.',
					fix: 'Trim to the core message and front-load the CTA.'
				}
			],
			suggested_caption: 'Shorter version',
				visual_feedback: {
					assessed: true,
					summary: 'Reviewed both the draft creative and the reference image.',
					observations: ['The draft uses a darker palette than the reference.']
				},
			checklist: {
				brand_voice: 'pass',
				platform_fit: 'watch',
				clarity: 'pass',
				visual_fit: 'watch',
				safety: 'pass'
			}
		});

		expect(payload.verdict).toBe('needs_changes');
	});

	it('throws on refusals', () => {
		expect(() =>
			extractReviewResult({
				output: [
					{
						type: 'message',
						content: [{ type: 'refusal', refusal: 'Cannot comply.' }]
					}
				]
			})
		).toThrow('Cannot comply.');
	});
});
