import { error } from '@sveltejs/kit';
import { getAsset } from '$lib/server/project-service';
import { ensureRuntimeSchema, getRuntime } from '$lib/server/storage';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ params, platform }) => {
	const runtime = getRuntime(platform);
	await ensureRuntimeSchema(runtime.db);
	const asset = await getAsset(runtime.db, params.assetId, params.id);

	if (!asset) {
		error(404, 'Asset not found.');
	}

	const object = await runtime.assets.get(asset.r2_key);
	if (!object) {
		error(404, 'Asset object not found.');
	}

	return new Response(await object.arrayBuffer(), {
		headers: {
			'content-type': object.httpMetadata?.contentType || asset.mime_type,
			'cache-control': 'public, max-age=3600'
		}
	});
};
