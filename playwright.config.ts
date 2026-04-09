import { defineConfig } from '@playwright/test';

export default defineConfig({
	testDir: 'tests',
	workers: 1,
	use: {
		baseURL: 'http://127.0.0.1:4173'
	},
	webServer: {
		command:
			"rm -rf .wrangler/state && npm run build && POST_REVIEW_FORCE_MOCK_REVIEWS=1 npm run preview -- --host 127.0.0.1 --port 4173",
		port: 4173
	},
	testMatch: '**/*.e2e.{ts,js}'
});
