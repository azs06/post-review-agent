import OpenAI from 'openai';
import { zodTextFormat } from 'openai/helpers/zod';
import {
	OPENAI_MODEL_DEFAULT,
	OPENAI_REASONING_EFFORT,
	OPENAI_VERBOSITY
} from '$lib/constants';
import { buildReviewInput } from '$lib/server/review-prompt';
import { extractReviewResult, reviewResultSchema } from '$lib/server/review-schema';
import type { BucketLike } from '$lib/server/storage';
import type { CreateReviewInput, ProjectAsset, ProjectProfile, ReviewResult } from '$lib/types';

function buildMockReview(review: CreateReviewInput): ReviewResult {
	const isLong = review.caption.length > 90;
	const isRisky = /guaranteed|always|never/i.test(review.caption);

	return {
		verdict: isRisky ? 'blocked' : isLong ? 'needs_changes' : 'approved',
		summary: isRisky
			? 'The draft makes an overly absolute claim that should be removed before shipping.'
			: isLong
				? 'The draft is workable but needs tightening for a cleaner social post.'
				: 'The draft is clear and close to publish-ready.',
		issues: isRisky
			? [
					{
						severity: 'high' as const,
						category: 'Safety / compliance',
						message: 'The copy uses an absolute claim that may be difficult to support.',
						fix: 'Replace the absolute statement with a more precise benefit.'
					}
				]
			: isLong
				? [
						{
							severity: 'medium' as const,
							category: 'Platform fit',
							message: 'The caption is longer than it needs to be for a quick social read.',
							fix: 'Lead with the outcome and cut the secondary phrasing.'
						}
					]
				: [],
		suggested_caption: review.caption.slice(0, 120),
		visual_feedback: {
			assessed: false,
			summary: 'No model-based visual assessment was run in mock mode.',
			observations: []
		},
		checklist: {
			brand_voice: 'pass' as const,
			platform_fit: isLong ? ('watch' as const) : ('pass' as const),
			clarity: isLong ? ('watch' as const) : ('pass' as const),
			visual_fit: 'pass' as const,
			safety: isRisky ? ('fail' as const) : ('pass' as const)
		}
	};
}

export async function generateReview(args: {
	apiKey: string;
	model?: string;
	project: ProjectProfile;
	assets: ProjectAsset[];
	bucket: BucketLike;
	review: CreateReviewInput;
	postImage?: File | null;
	allowMock?: boolean;
}) {
	if (!args.apiKey) {
		if (args.allowMock) {
			return buildMockReview(args.review);
		}

		throw new Error('OPENAI_API_KEY is not configured.');
	}

	const client = new OpenAI({
		apiKey: args.apiKey
	});

	const response = await client.responses.parse({
		model: args.model || OPENAI_MODEL_DEFAULT,
		reasoning: { effort: OPENAI_REASONING_EFFORT },
		text: {
			verbosity: OPENAI_VERBOSITY,
			format: zodTextFormat(reviewResultSchema, 'review_result')
		},
		instructions: [
			'You review social media posts for internal brand teams.',
			'Assess the copy and any provided creative against the project description, brand voice, do/don’t guidance, and brand reference images.',
			'Always inspect any provided images before deciding the verdict.',
			'Focus on practical editorial feedback, not generic marketing advice.',
			'Use approved only when the post is ready with no material edits.',
			'Use needs_changes when the idea is workable but needs revision.',
			'Use blocked when the post is materially off-brand, risky, or should not ship.',
			'Always populate visual_feedback.',
			'Set visual_feedback.assessed to true when at least one brand reference image or draft creative image is provided, otherwise false.',
			'In visual_feedback.summary, explicitly say whether you reviewed the draft creative, the brand references, both, or no images.',
			'Use visual_feedback.observations for up to three concrete visual observations; leave it empty when no images were provided.',
			'Keep the summary concise, list concrete issues, and provide a rewritten caption.',
			'Return structured output only.'
		].join(' '),
		input: [
			{
				role: 'user',
				content: await buildReviewInput({
					project: args.project,
					assets: args.assets,
					bucket: args.bucket,
					review: args.review,
					postImage: args.postImage
				})
			}
		]
	});

	return extractReviewResult(response as Parameters<typeof extractReviewResult>[0]);
}
