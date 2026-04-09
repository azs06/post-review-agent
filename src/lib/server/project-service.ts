import type { ProjectAsset, ProjectProfile, ProjectSummary } from '$lib/types';
import type { DatabaseLike } from '$lib/server/storage';

export async function createProject(
	db: DatabaseLike,
	project: Omit<ProjectProfile, 'created_at' | 'updated_at'>
) {
	const now = new Date().toISOString();

	await db
		.prepare(
			`INSERT INTO projects (id, name, website_url, description, voice_notes, do_notes, dont_notes, created_at, updated_at)
			 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
		)
		.bind(
			project.id,
			project.name,
			project.website_url,
			project.description,
			project.voice_notes,
			project.do_notes,
			project.dont_notes,
			now,
			now
		)
		.run();
}

export async function updateProject(
	db: DatabaseLike,
	project: Pick<ProjectProfile, 'id' | 'name' | 'website_url' | 'description' | 'voice_notes' | 'do_notes' | 'dont_notes'>
) {
	const now = new Date().toISOString();

	await db
		.prepare(
			`UPDATE projects
			 SET name = ?, website_url = ?, description = ?, voice_notes = ?, do_notes = ?, dont_notes = ?, updated_at = ?
			 WHERE id = ?`
		)
		.bind(
			project.name,
			project.website_url,
			project.description,
			project.voice_notes,
			project.do_notes,
			project.dont_notes,
			now,
			project.id
		)
		.run();
}

export async function getProject(db: DatabaseLike, id: string) {
	return db.prepare(`SELECT * FROM projects WHERE id = ?`).bind(id).first<ProjectProfile>();
}

export async function listProjects(db: DatabaseLike) {
	const projects = (await db.prepare(`SELECT * FROM projects ORDER BY updated_at DESC`).all<ProjectProfile>()).results;
	const summaries: ProjectSummary[] = [];

	for (const project of projects) {
		const assetCountRow = await db
			.prepare(`SELECT COUNT(*) AS count FROM project_assets WHERE project_id = ?`)
			.bind(project.id)
			.first<{ count: number }>();

		const reviewCountRow = await db
			.prepare(`SELECT COUNT(*) AS count FROM reviews WHERE project_id = ?`)
			.bind(project.id)
			.first<{ count: number }>();

		summaries.push({
			...project,
			asset_count: Number(assetCountRow?.count ?? 0),
			review_count: Number(reviewCountRow?.count ?? 0)
		});
	}

	return summaries;
}

export async function insertAsset(db: DatabaseLike, asset: ProjectAsset) {
	await db
		.prepare(
			`INSERT INTO project_assets (id, project_id, r2_key, file_name, mime_type, created_at)
			 VALUES (?, ?, ?, ?, ?, ?)`
		)
		.bind(asset.id, asset.project_id, asset.r2_key, asset.file_name, asset.mime_type, asset.created_at)
		.run();
}

export async function listAssets(db: DatabaseLike, projectId: string) {
	return (
		await db
			.prepare(`SELECT * FROM project_assets WHERE project_id = ? ORDER BY created_at DESC`)
			.bind(projectId)
			.all<ProjectAsset>()
	).results;
}

export async function getAsset(db: DatabaseLike, assetId: string, projectId: string) {
	return db
		.prepare(`SELECT * FROM project_assets WHERE id = ? AND project_id = ?`)
		.bind(assetId, projectId)
		.first<ProjectAsset>();
}

export async function deleteAssetRecord(db: DatabaseLike, assetId: string, projectId: string) {
	await db.prepare(`DELETE FROM project_assets WHERE id = ? AND project_id = ?`).bind(assetId, projectId).run();
}

export async function deleteProject(db: DatabaseLike, id: string) {
	await db.prepare(`DELETE FROM projects WHERE id = ?`).bind(id).run();
}
