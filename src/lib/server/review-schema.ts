import { z } from 'zod';

export const reviewResultSchema = z.object({
	verdict: z.enum(['approved', 'needs_changes', 'blocked']),
	summary: z.string().min(1),
	issues: z.array(
		z.object({
			severity: z.enum(['low', 'medium', 'high']),
			category: z.string().min(1),
			message: z.string().min(1),
			fix: z.string().min(1)
		})
	),
	suggested_caption: z.string().min(1),
	visual_feedback: z.object({
		assessed: z.boolean(),
		summary: z.string().min(1),
		observations: z.array(z.string().min(1)).max(3)
	}),
	checklist: z.object({
		brand_voice: z.enum(['pass', 'watch', 'fail']),
		platform_fit: z.enum(['pass', 'watch', 'fail']),
		clarity: z.enum(['pass', 'watch', 'fail']),
		visual_fit: z.enum(['pass', 'watch', 'fail']),
		safety: z.enum(['pass', 'watch', 'fail'])
	})
});

export function extractReviewResult(response: {
	output: Array<{
		type: string;
		content?: Array<{ type: string; refusal?: string; parsed?: unknown }>;
	}>;
}) {
	for (const output of response.output) {
		if (output.type !== 'message') continue;

		for (const item of output.content ?? []) {
			if (item.type === 'refusal') {
				throw new Error(item.refusal || 'The model refused to review this post.');
			}

			if (item.parsed) {
				return reviewResultSchema.parse(item.parsed);
			}
		}
	}

	throw new Error('The model did not return a structured review.');
}
