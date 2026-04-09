import type { CHECKLIST_FIELDS, PLATFORM_OPTIONS } from '$lib/constants';

export type SocialPlatform = (typeof PLATFORM_OPTIONS)[number];

export type ReviewVerdict = 'approved' | 'needs_changes' | 'blocked';
export type ReviewIssueSeverity = 'low' | 'medium' | 'high';
export type ChecklistStatus = 'pass' | 'watch' | 'fail';

export interface ProjectProfile {
	id: string;
	name: string;
	website_url: string;
	description: string;
	voice_notes: string;
	do_notes: string;
	dont_notes: string;
	created_at: string;
	updated_at: string;
}

export interface ProjectSummary extends ProjectProfile {
	asset_count: number;
	review_count: number;
}

export interface ProjectAsset {
	id: string;
	project_id: string;
	r2_key: string;
	file_name: string;
	mime_type: string;
	created_at: string;
}

export interface ReviewIssue {
	severity: ReviewIssueSeverity;
	category: string;
	message: string;
	fix: string;
}

export interface ReviewVisualFeedback {
	assessed: boolean;
	summary: string;
	observations: string[];
}

export type ReviewChecklist = {
	[K in (typeof CHECKLIST_FIELDS)[number][0]]: ChecklistStatus;
};

export interface ReviewResult {
	verdict: ReviewVerdict;
	summary: string;
	issues: ReviewIssue[];
	suggested_caption: string;
	visual_feedback?: ReviewVisualFeedback;
	checklist: ReviewChecklist;
}

export interface ReviewRecord {
	id: string;
	project_id: string;
	reviewer_email: string;
	platform: SocialPlatform;
	caption: string;
	post_image_key: string | null;
	result_json: ReviewResult;
	created_at: string;
}

export interface CreateReviewInput {
	platform: SocialPlatform;
	caption: string;
}
