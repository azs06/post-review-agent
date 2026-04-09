import { describe, expect, it } from 'vitest';
import { createMemoryDatabase } from '$lib/server/storage';
import {
	createProject,
	getProject,
	insertAsset,
	listAssets,
	listProjects,
	updateProject
} from '$lib/server/project-service';
import { insertReview, listReviews } from '$lib/server/review-service';

describe('project and review repositories', () => {
	it('creates, updates, lists, and loads review history', async () => {
		const db = createMemoryDatabase();

		await createProject(db, {
			id: 'project-1',
			name: 'Northstar',
			website_url: 'https://northstar.example',
			description: 'Launch work',
			voice_notes: 'Clear',
			do_notes: 'Lead with the result',
			dont_notes: 'No jargon'
		});

		await updateProject(db, {
			id: 'project-1',
			name: 'Northstar Updated',
			website_url: 'https://northstar.example/brand',
			description: 'Updated launch work',
			voice_notes: 'Clear and calm',
			do_notes: 'Lead with the result',
			dont_notes: 'No jargon'
		});

		await insertAsset(db, {
			id: 'asset-1',
			project_id: 'project-1',
			r2_key: 'projects/project-1/brand/asset-1-brand.png',
			file_name: 'brand.png',
			mime_type: 'image/png',
			created_at: '2026-04-09T00:00:00.000Z'
		});

		await insertReview(db, {
			id: 'review-1',
			project_id: 'project-1',
			reviewer_email: 'reviewer@example.com',
			platform: 'linkedin',
			caption: 'Draft',
			post_image_key: null,
			result_json: {
				verdict: 'approved',
				summary: 'Looks good.',
				issues: [],
				suggested_caption: 'Draft',
				visual_feedback: {
					assessed: false,
					summary: 'No images were provided for review.',
					observations: []
				},
				checklist: {
					brand_voice: 'pass',
					platform_fit: 'pass',
					clarity: 'pass',
					visual_fit: 'pass',
					safety: 'pass'
				}
			},
			created_at: '2026-04-09T00:05:00.000Z'
		});

		const project = await getProject(db, 'project-1');
		const summaries = await listProjects(db);
		const assets = await listAssets(db, 'project-1');
		const reviews = await listReviews(db, 'project-1');

		expect(project?.name).toBe('Northstar Updated');
		expect(project?.website_url).toBe('https://northstar.example/brand');
		expect(summaries[0]?.asset_count).toBe(1);
		expect(summaries[0]?.review_count).toBe(1);
		expect(assets).toHaveLength(1);
		expect(reviews[0]?.result_json.verdict).toBe('approved');
	});
});
