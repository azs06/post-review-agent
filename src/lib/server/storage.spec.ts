import { afterEach, describe, expect, it } from 'vitest';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { getLocalRuntime, resetLocalRuntime } from '$lib/server/storage';

const originalCwd = process.cwd();
const originalOpenAIKey = process.env.OPENAI_API_KEY;
const originalOpenAIModel = process.env.OPENAI_MODEL;
const originalForceMockReviews = process.env.POST_REVIEW_FORCE_MOCK_REVIEWS;

afterEach(() => {
	resetLocalRuntime();
	process.chdir(originalCwd);

	if (originalOpenAIKey === undefined) {
		delete process.env.OPENAI_API_KEY;
	} else {
		process.env.OPENAI_API_KEY = originalOpenAIKey;
	}

	if (originalOpenAIModel === undefined) {
		delete process.env.OPENAI_MODEL;
	} else {
		process.env.OPENAI_MODEL = originalOpenAIModel;
	}

	if (originalForceMockReviews === undefined) {
		delete process.env.POST_REVIEW_FORCE_MOCK_REVIEWS;
	} else {
		process.env.POST_REVIEW_FORCE_MOCK_REVIEWS = originalForceMockReviews;
	}
});

describe('getLocalRuntime', () => {
	it('reads OPENAI settings from .dev.vars when process env is empty', () => {
		delete process.env.OPENAI_API_KEY;
		delete process.env.OPENAI_MODEL;
		delete process.env.POST_REVIEW_FORCE_MOCK_REVIEWS;

		const tempDir = mkdtempSync(join(tmpdir(), 'post-review-app-storage-'));

		try {
			writeFileSync(
				join(tempDir, '.dev.vars'),
				['OPENAI_API_KEY=test-dev-key', 'OPENAI_MODEL=gpt-5.4-mini', 'POST_REVIEW_FORCE_MOCK_REVIEWS=0'].join(
					'\n'
				)
			);
			process.chdir(tempDir);

			const runtime = getLocalRuntime();

			expect(runtime.openaiApiKey).toBe('test-dev-key');
			expect(runtime.openaiModel).toBe('gpt-5.4-mini');
		} finally {
			rmSync(tempDir, { recursive: true, force: true });
		}
	});
});
