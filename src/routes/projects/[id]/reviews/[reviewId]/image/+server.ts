import { error } from '@sveltejs/kit';
import { getReview } from '$lib/server/review-service';
import { ensureRuntimeSchema, getRuntime } from '$lib/server/storage';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ params, platform }) => {
	const runtime = getRuntime(platform);
	await ensureRuntimeSchema(runtime.db);

	const review = await getReview(runtime.db, params.reviewId, params.id);
	if (!review?.post_image_key) {
		error(404, 'Review image not found.');
	}

	const object = await runtime.assets.get(review.post_image_key);
	if (!object) {
		error(404, 'Image object not found.');
	}

	return new Response(await object.arrayBuffer(), {
		headers: {
			'content-type': object.httpMetadata?.contentType || 'image/jpeg',
			'cache-control': 'public, max-age=3600'
		}
	});
};
