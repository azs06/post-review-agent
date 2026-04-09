import { error, fail, redirect } from '@sveltejs/kit';
import { deleteAsset, putAsset } from '$lib/server/asset-service';
import { makeId } from '$lib/server/id';
import { generateReview } from '$lib/server/openai-review';
import { getProject, listAssets } from '$lib/server/project-service';
import { getReview, insertReview } from '$lib/server/review-service';
import { ensureRuntimeSchema, getRuntime } from '$lib/server/storage';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, params, platform }) => {
	const runtime = getRuntime(platform);
	await ensureRuntimeSchema(runtime.db);

	const project = await getProject(runtime.db, params.id);
	if (!project) error(404, 'Project not found.');

	const review = await getReview(runtime.db, params.reviewId, params.id);
	if (!review) error(404, 'Review not found.');

	return { project, review };
};

function buildReviewImageKey(projectId: string, reviewId: string, fileName: string) {
	return `projects/${projectId}/reviews/${reviewId}/${fileName}`;
}

export const actions: Actions = {
	rerun: async ({ params, platform, locals }) => {
		const runtime = getRuntime(platform);
		await ensureRuntimeSchema(runtime.db);

		const project = await getProject(runtime.db, params.id);
		if (!project) return fail(400, { message: 'Project not found.' });

		const original = await getReview(runtime.db, params.reviewId, params.id);
		if (!original) return fail(400, { message: 'Original review not found.' });

		const assets = await listAssets(runtime.db, params.id);
		const newReviewId = makeId();

		let postImage: File | null = null;
		if (original.post_image_key) {
			const object = await runtime.assets.get(original.post_image_key);
			if (object) {
				const buffer = await object.arrayBuffer();
				const contentType = object.httpMetadata?.contentType || 'image/jpeg';
				postImage = new File([buffer], 'post-image', { type: contentType });
			}
		}

		try {
			const result = await generateReview({
				apiKey: runtime.openaiApiKey,
				model: runtime.openaiModel,
				project,
				assets,
				bucket: runtime.assets,
				review: { platform: original.platform, caption: original.caption },
				postImage,
				allowMock: runtime.mode === 'memory' || !locals.userEmail
			});

			await insertReview(runtime.db, {
				id: newReviewId,
				project_id: params.id,
				reviewer_email: locals.userEmail ?? 'unknown@local.dev',
				platform: original.platform,
				caption: original.caption,
				post_image_key: original.post_image_key,
				result_json: result,
				created_at: new Date().toISOString()
			});
		} catch (caught) {
			return fail(400, {
				message: caught instanceof Error ? caught.message : 'Unable to re-run the review.'
			});
		}

		throw redirect(303, `/projects/${params.id}/reviews/${newReviewId}`);
	}
};
