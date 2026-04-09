import { describe, expect, it } from 'vitest';
import { buildReviewInput } from '$lib/server/review-prompt';
import { createMemoryBucket } from '$lib/server/storage';
import type { ProjectAsset, ProjectProfile } from '$lib/types';

describe('buildReviewInput', () => {
	it('includes project guidance and attached images', async () => {
		const bucket = createMemoryBucket();
		const asset: ProjectAsset = {
			id: 'asset-1',
			project_id: 'project-1',
			r2_key: 'projects/project-1/brand/asset-1-brand.png',
			file_name: 'brand.png',
			mime_type: 'image/png',
			created_at: new Date().toISOString()
		};
		const project: ProjectProfile = {
			id: 'project-1',
			name: 'Northstar',
			website_url: 'https://northstar.example',
			description: 'Launch project',
			voice_notes: 'Direct and optimistic',
			do_notes: 'Lead with the user benefit',
			dont_notes: 'Avoid hype',
			created_at: new Date().toISOString(),
			updated_at: new Date().toISOString()
		};

		await bucket.put(asset.r2_key, new Uint8Array([137, 80, 78, 71]), {
			httpMetadata: { contentType: asset.mime_type }
		});

		const content = await buildReviewInput({
			project,
			assets: [asset],
			bucket,
			review: {
				platform: 'linkedin',
				caption: 'A draft caption'
			},
			postImage: new File([new Uint8Array([1, 2, 3])], 'post.png', { type: 'image/png' })
		});

		expect(content[0]).toMatchObject({
			type: 'input_text'
		});
		expect(JSON.stringify(content)).toContain('Direct and optimistic');
		expect(content.filter((item) => item.type === 'input_image')).toHaveLength(2);
	});
});
