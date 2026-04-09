import { error, fail } from '@sveltejs/kit';
import { MAX_BRAND_ASSETS } from '$lib/constants';
import { deleteAsset, putAsset } from '$lib/server/asset-service';
import { makeId } from '$lib/server/id';
import { generateReview } from '$lib/server/openai-review';
import {
	deleteAssetRecord,
	getAsset,
	getProject,
	insertAsset,
	listAssets,
	updateProject
} from '$lib/server/project-service';
import { insertReview, listReviews } from '$lib/server/review-service';
import {
	optionalText,
	optionalWebsite,
	parseBrandFiles,
	parseOptionalReviewImage,
	parseReviewInput,
	requireText
} from '$lib/server/validation';
import { ensureRuntimeSchema, getRuntime } from '$lib/server/storage';
import type { Actions, PageServerLoad } from './$types';

function buildBrandAssetKey(projectId: string, assetId: string, fileName: string) {
	return `projects/${projectId}/brand/${assetId}-${fileName}`;
}

function buildReviewImageKey(projectId: string, reviewId: string, fileName: string) {
	return `projects/${projectId}/reviews/${reviewId}/${fileName}`;
}

function readProjectValues(formData: FormData) {
	return {
		name: optionalText(formData, 'name'),
		website_url: optionalWebsite(formData, 'website_url'),
		description: optionalText(formData, 'description'),
		voice_notes: optionalText(formData, 'voice_notes'),
		do_notes: optionalText(formData, 'do_notes'),
		dont_notes: optionalText(formData, 'dont_notes')
	};
}

export const load: PageServerLoad = async ({ locals, params, platform }) => {
	const runtime = getRuntime(platform);
	await ensureRuntimeSchema(runtime.db);
	const project = await getProject(runtime.db, params.id);
	const reviewMode = runtime.openaiApiKey ? 'live' : locals.userEmail ? 'disabled' : 'mock';

	if (!project) {
		error(404, 'Project not found.');
	}

	return {
		project,
		assets: await listAssets(runtime.db, params.id),
		reviews: await listReviews(runtime.db, params.id),
		runtimeMode: runtime.mode,
		hasOpenAIKey: Boolean(runtime.openaiApiKey),
		reviewMode,
		maxBrandAssets: MAX_BRAND_ASSETS
	};
};

export const actions: Actions = {
	saveProfile: async ({ params, request, platform }) => {
		const runtime = getRuntime(platform);
		await ensureRuntimeSchema(runtime.db);
		const formData = await request.formData();

		try {
			const values = readProjectValues(formData);
			const existingAssets = await listAssets(runtime.db, params.id);
			const newAssets = parseBrandFiles(formData, existingAssets.length);

			await updateProject(runtime.db, {
				id: params.id,
				name: values.name || requireText(formData, 'name', 'Project name'),
				website_url: values.website_url,
				description: values.description || requireText(formData, 'description', 'Project description'),
				voice_notes: values.voice_notes,
				do_notes: values.do_notes,
				dont_notes: values.dont_notes
			});

			for (const file of newAssets) {
				const assetId = makeId();
				const key = buildBrandAssetKey(params.id, assetId, file.name);

				await putAsset(runtime.assets, key, file);
				await insertAsset(runtime.db, {
					id: assetId,
					project_id: params.id,
					r2_key: key,
					file_name: file.name,
					mime_type: file.type,
					created_at: new Date().toISOString()
				});
			}

			return { scope: 'profile', tone: 'success', message: 'Project profile saved.' };
		} catch (caught) {
			return fail(400, {
				scope: 'profile',
				tone: 'error',
				message: caught instanceof Error ? caught.message : 'Unable to save the project profile.',
				values: {
					name: optionalText(formData, 'name'),
					website_url: String(formData.get('website_url') ?? '').trim(),
					description: optionalText(formData, 'description'),
					voice_notes: optionalText(formData, 'voice_notes'),
					do_notes: optionalText(formData, 'do_notes'),
					dont_notes: optionalText(formData, 'dont_notes')
				}
			});
		}
	},

	deleteAsset: async ({ params, request, platform }) => {
		const runtime = getRuntime(platform);
		await ensureRuntimeSchema(runtime.db);
		const formData = await request.formData();
		const assetId = String(formData.get('asset_id') ?? '');

		try {
			const asset = await getAsset(runtime.db, assetId, params.id);
			if (!asset) {
				throw new Error('Asset not found.');
			}

			await deleteAsset(runtime.assets, asset.r2_key);
			await deleteAssetRecord(runtime.db, asset.id, params.id);

			return { scope: 'profile', tone: 'success', message: 'Asset removed.' };
		} catch (caught) {
			return fail(400, {
				scope: 'profile',
				tone: 'error',
				message: caught instanceof Error ? caught.message : 'Unable to remove the asset.'
			});
		}
	},

	review: async ({ params, request, platform, locals }) => {
		const runtime = getRuntime(platform);
		await ensureRuntimeSchema(runtime.db);
		const formData = await request.formData();

		try {
			const project = await getProject(runtime.db, params.id);
			if (!project) {
				throw new Error('Project not found.');
			}

			const assets = await listAssets(runtime.db, params.id);
			const review = parseReviewInput(formData);
			const postImage = parseOptionalReviewImage(formData);
			const reviewId = makeId();
			const postImageKey = postImage ? buildReviewImageKey(params.id, reviewId, postImage.name) : null;

			if (postImage && postImageKey) {
				await putAsset(runtime.assets, postImageKey, postImage);
			}

			try {
				const result = await generateReview({
					apiKey: runtime.openaiApiKey,
					model: runtime.openaiModel,
					project,
					assets,
					bucket: runtime.assets,
					review,
					postImage,
					allowMock: runtime.mode === 'memory' || !locals.userEmail
				});

				await insertReview(runtime.db, {
					id: reviewId,
					project_id: params.id,
					reviewer_email: locals.userEmail ?? 'unknown@local.dev',
					platform: review.platform,
					caption: review.caption,
					post_image_key: postImageKey,
					result_json: result,
					created_at: new Date().toISOString()
				});

				return { scope: 'review', tone: 'success', message: 'Review generated and saved.' };
			} catch (caught) {
				if (postImageKey) {
					await deleteAsset(runtime.assets, postImageKey);
				}
				throw caught;
			}
		} catch (caught) {
			return fail(400, {
				scope: 'review',
				tone: 'error',
				message: caught instanceof Error ? caught.message : 'Unable to review this post.'
			});
		}
	}
};
