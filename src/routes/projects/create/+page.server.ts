import { fail, redirect } from '@sveltejs/kit';
import { MAX_BRAND_ASSETS } from '$lib/constants';
import { putAsset } from '$lib/server/asset-service';
import { makeId } from '$lib/server/id';
import { generateProjectAutofill } from '$lib/server/project-autofill';
import { createProject as insertProject, insertAsset } from '$lib/server/project-service';
import { ensureRuntimeSchema, getRuntime } from '$lib/server/storage';
import { optionalText, optionalWebsite, parseBrandFiles, requireText } from '$lib/server/validation';
import type { Actions, PageServerLoad } from './$types';

function buildBrandAssetKey(projectId: string, assetId: string, fileName: string) {
	return `projects/${projectId}/brand/${assetId}-${fileName}`;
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

export const load: PageServerLoad = async () => {
	return {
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
			const values = readProjectValues(formData);
			projectId = makeId();
			const brandFiles = parseBrandFiles(formData);

			await insertProject(runtime.db, {
				id: projectId,
				name: values.name || requireText(formData, 'name', 'Project name'),
				website_url: values.website_url,
				description: values.description || requireText(formData, 'description', 'Project description'),
				voice_notes: values.voice_notes,
				do_notes: values.do_notes,
				dont_notes: values.dont_notes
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
				message: error instanceof Error ? error.message : 'Unable to create the project.',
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

		throw redirect(303, `/projects/${projectId}`);
	},

	autofillFromWebsite: async ({ request, platform }) => {
		const runtime = getRuntime(platform);
		const formData = await request.formData();

		try {
			const values = readProjectValues(formData);
			if (!values.website_url) {
				throw new Error('Add a website URL before running autofill.');
			}

			const suggestion = await generateProjectAutofill({
				websiteUrl: values.website_url,
				apiKey: runtime.openaiApiKey,
				model: runtime.openaiModel
			});

			return {
				scope: 'autofill',
				tone: 'success',
				message: 'Fields updated from web search, the website, and the detected logo.',
				sources: suggestion.sources,
				values: {
					name: values.name || suggestion.values.name,
					website_url: suggestion.values.website_url,
					description: values.description || suggestion.values.description,
					voice_notes: values.voice_notes || suggestion.values.voice_notes,
					do_notes: values.do_notes || suggestion.values.do_notes,
					dont_notes: values.dont_notes || suggestion.values.dont_notes
				}
			};
		} catch (error) {
			return fail(400, {
				scope: 'autofill',
				tone: 'error',
				message: error instanceof Error ? error.message : 'Unable to autofill the project.',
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
	}
};
