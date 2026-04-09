export const PLATFORM_OPTIONS = ['x', 'linkedin', 'instagram', 'facebook', 'tiktok', 'other'] as const;

export const PLATFORM_LABELS: Record<(typeof PLATFORM_OPTIONS)[number], string> = {
	x: 'X / Twitter',
	linkedin: 'LinkedIn',
	instagram: 'Instagram',
	facebook: 'Facebook',
	tiktok: 'TikTok',
	other: 'Other'
};

export const CHECKLIST_FIELDS = [
	['brand_voice', 'Brand voice'],
	['platform_fit', 'Platform fit'],
	['clarity', 'Clarity'],
	['visual_fit', 'Visual fit'],
	['safety', 'Safety / compliance']
] as const;

export const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
export const MAX_BRAND_ASSETS = 5;
export const MAX_BRAND_ASSET_BYTES = 5 * 1024 * 1024;
export const MAX_REVIEW_IMAGE_BYTES = 8 * 1024 * 1024;
export const MAX_CAPTION_LENGTH = 2800;
export const OPENAI_MODEL_DEFAULT = 'gpt-5.4';
export const OPENAI_REASONING_EFFORT = 'low';
export const OPENAI_VERBOSITY = 'low';
