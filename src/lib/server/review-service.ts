import type { DatabaseLike } from '$lib/server/storage';
import type { ReviewRecord, ReviewResult } from '$lib/types';

export async function insertReview(
	db: DatabaseLike,
	review: Omit<ReviewRecord, 'result_json'> & { result_json: ReviewResult }
) {
	await db
		.prepare(
			`INSERT INTO reviews (id, project_id, reviewer_email, platform, caption, post_image_key, result_json, created_at)
			 VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
		)
		.bind(
			review.id,
			review.project_id,
			review.reviewer_email,
			review.platform,
			review.caption,
			review.post_image_key,
			JSON.stringify(review.result_json),
			review.created_at
		)
		.run();
}

export async function listReviews(db: DatabaseLike, projectId: string, limit = 20) {
	const rows = (
		await db
			.prepare(`SELECT * FROM reviews WHERE project_id = ? ORDER BY created_at DESC LIMIT ?`)
			.bind(projectId, limit)
			.all<Omit<ReviewRecord, 'result_json'> & { result_json: string | ReviewResult }>()
	).results;

	return rows.map((row) => ({
		...row,
		result_json: typeof row.result_json === 'string' ? (JSON.parse(row.result_json) as ReviewResult) : row.result_json
	})) as ReviewRecord[];
}

export async function getReview(db: DatabaseLike, reviewId: string, projectId: string) {
	const row = await db
		.prepare(`SELECT * FROM reviews WHERE id = ? AND project_id = ?`)
		.bind(reviewId, projectId)
		.first<Omit<ReviewRecord, 'result_json'> & { result_json: string | ReviewResult }>();

	if (!row) return null;

	return {
		...row,
		result_json: typeof row.result_json === 'string' ? (JSON.parse(row.result_json) as ReviewResult) : row.result_json
	} as ReviewRecord;
}
