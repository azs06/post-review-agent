// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
declare global {
	interface Env {
		DB: D1Database;
		ASSETS: R2Bucket;
		OPENAI_API_KEY?: string;
		OPENAI_MODEL?: string;
		POST_REVIEW_FORCE_MOCK_REVIEWS?: string;
	}

	namespace App {
		interface Platform {
			env: Env;
			ctx: ExecutionContext;
			caches: CacheStorage;
			cf?: IncomingRequestCfProperties
		}

		// interface Error {}
		interface Locals {
			userEmail: string | null;
		}
		interface PageData {
			userEmail: string | null;
		}
		// interface PageState {}
	}
}

export {};
