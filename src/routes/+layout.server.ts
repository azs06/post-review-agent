import { listProjects } from '$lib/server/project-service';
import { ensureRuntimeSchema, getRuntime } from '$lib/server/storage';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async ({ locals, platform }) => {
	const runtime = getRuntime(platform);
	await ensureRuntimeSchema(runtime.db);
	return {
		userEmail: locals.userEmail,
		projects: await listProjects(runtime.db)
	};
};
