import { fail, redirect } from '@sveltejs/kit';
import { MAX_BRAND_ASSETS } from '$lib/constants';
import { deleteAsset, putAsset } from '$lib/server/asset-service';
import { makeId } from '$lib/server/id';
import { createProject as insertProject, deleteProject, insertAsset, listAssets, listProjects } from '$lib/server/project-service';
import { ensureRuntimeSchema, getRuntime } from '$lib/server/storage';
import { optionalText, optionalWebsite, parseBrandFiles, requireText } from '$lib/server/validation';
import type { Actions, PageServerLoad } from './$types';

function buildBrandAssetKey(projectId: string, assetId: string, fileName: string) {
	return `projects/${projectId}/brand/${assetId}-${fileName}`;
}

export const load: PageServerLoad = async ({ locals, platform }) => {
	const runtime = getRuntime(platform);
	await ensureRuntimeSchema(runtime.db);
	const reviewMode = runtime.openaiApiKey ? 'live' : locals.userEmail ? 'disabled' : 'mock';

	return {
		projects: await listProjects(runtime.db),
		runtimeMode: runtime.mode,
		hasOpenAIKey: Boolean(runtime.openaiApiKey),
		reviewMode,
		maxBrandAssets: MAX_BRAND_ASSETS
	};
};

export const actions: Actions = {
	createProject: async ({ request, platform }) => {
		const runtime = getRuntime(platform);
		await ensureRuntimeSchema(runtime.db);
		const formData = await request.formData();
		let projectId = '';

		try {
			projectId = makeId();
			const brandFiles = parseBrandFiles(formData);

			await insertProject(runtime.db, {
				id: projectId,
				name: requireText(formData, 'name', 'Project name'),
				website_url: optionalWebsite(formData, 'website_url'),
				description: requireText(formData, 'description', 'Project description'),
				voice_notes: optionalText(formData, 'voice_notes'),
				do_notes: optionalText(formData, 'do_notes'),
				dont_notes: optionalText(formData, 'dont_notes')
			});

			for (const file of brandFiles) {
				const assetId = makeId();
				const key = buildBrandAssetKey(projectId, assetId, file.name);

				await putAsset(runtime.assets, key, file);
				await insertAsset(runtime.db, {
					id: assetId,
					project_id: projectId,
					r2_key: key,
					file_name: file.name,
					mime_type: file.type,
					created_at: new Date().toISOString()
				});
			}
		} catch (error) {
			return fail(400, {
				scope: 'create',
				tone: 'error',
				message: error instanceof Error ? error.message : 'Unable to create the project.'
			});
		}

		throw redirect(303, `/projects/${projectId}`);
	},

	deleteProject: async ({ request, platform }) => {
		const runtime = getRuntime(platform);
		await ensureRuntimeSchema(runtime.db);
		const formData = await request.formData();
		const projectId = String(formData.get('project_id') ?? '');

		try {
			const assets = await listAssets(runtime.db, projectId);
			for (const asset of assets) {
				await deleteAsset(runtime.assets, asset.r2_key);
			}
			await deleteProject(runtime.db, projectId);
			return { scope: 'delete', tone: 'success', message: 'Project deleted.' };
		} catch (caught) {
			return fail(400, {
				scope: 'delete',
				tone: 'error',
				message: caught instanceof Error ? caught.message : 'Unable to delete the project.'
			});
		}
	}
};
