import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createProject } from '$lib/server/project-service';
import { listReviews } from '$lib/server/review-service';
import { getLocalRuntime, resetLocalRuntime } from '$lib/server/storage';
import { generateReview } from '$lib/server/openai-review';
import { actions } from './+page.server';

vi.mock('$lib/server/openai-review', () => ({
	generateReview: vi.fn()
}));

describe('review action', () => {
	beforeEach(() => {
		resetLocalRuntime();
		vi.mocked(generateReview).mockReset();
	});

	it('persists a generated review when OpenAI succeeds', async () => {
		const runtime = getLocalRuntime();
		await createProject(runtime.db, {
			id: 'project-1',
			name: 'Northstar',
			website_url: 'https://northstar.example',
			description: 'Launch work',
			voice_notes: 'Direct',
			do_notes: 'Lead with value',
			dont_notes: 'No jargon'
		});

		vi.mocked(generateReview).mockResolvedValue({
			verdict: 'needs_changes',
			summary: 'Trim the caption.',
			issues: [
				{
					severity: 'medium',
					category: 'Platform fit',
					message: 'It is too long.',
					fix: 'Shorten the copy.'
				}
			],
			suggested_caption: 'Shorter caption',
			visual_feedback: {
				assessed: true,
				summary: 'Reviewed the draft creative.',
				observations: ['The image supports the core claim without extra clutter.']
			},
			checklist: {
				brand_voice: 'pass',
				platform_fit: 'watch',
				clarity: 'pass',
				visual_fit: 'pass',
				safety: 'pass'
			}
		});

		const formData = new FormData();
		formData.set('platform', 'linkedin');
		formData.set('caption', 'A draft social post');

		const result = await actions.review({
			params: { id: 'project-1' },
			request: new Request('http://localhost/projects/project-1?/review', {
				method: 'POST',
				body: formData
			}),
			platform: undefined,
			locals: { userEmail: 'reviewer@example.com' }
		} as never);

		const reviews = await listReviews(runtime.db, 'project-1');

		expect(result).toMatchObject({
			scope: 'review',
			tone: 'success'
		});
		expect(generateReview).toHaveBeenCalledOnce();
		expect(reviews).toHaveLength(1);
		expect(reviews[0]?.reviewer_email).toBe('reviewer@example.com');
		expect(reviews[0]?.result_json.suggested_caption).toBe('Shorter caption');
	});
});
