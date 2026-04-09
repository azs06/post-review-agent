import { dev } from '$app/environment';
import { env } from '$env/dynamic/private';
import { OPENAI_MODEL_DEFAULT } from '$lib/constants';
import type { ProjectAsset, ProjectProfile, ReviewRecord } from '$lib/types';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

export interface PreparedStatementLike {
	bind(...values: unknown[]): PreparedStatementLike;
	first<T = Record<string, unknown>>(): Promise<T | null>;
	all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
	run(): Promise<{ success: boolean }>;
}

export interface DatabaseLike {
	kind?: 'memory' | 'cloudflare';
	prepare(query: string): PreparedStatementLike;
}

export interface BucketObjectLike {
	arrayBuffer(): Promise<ArrayBuffer>;
	httpMetadata?: {
		contentType?: string;
	};
	customMetadata?: Record<string, string>;
}

export interface BucketLike {
	put(
		key: string,
		value: ArrayBuffer | ArrayBufferView,
		options?: {
			httpMetadata?: { contentType?: string };
			customMetadata?: Record<string, string>;
		}
	): Promise<void>;
	get(key: string): Promise<BucketObjectLike | null>;
	delete(key: string): Promise<void>;
}

type MemoryTables = {
	projects: ProjectProfile[];
	project_assets: ProjectAsset[];
	reviews: ReviewRecord[];
	objects: Map<string, { bytes: Uint8Array; contentType?: string; metadata?: Record<string, string> }>;
};

class MemoryPreparedStatement implements PreparedStatementLike {
	#values: unknown[] = [];

	constructor(
		private readonly tables: MemoryTables,
		private readonly query: string
	) {}

	bind(...values: unknown[]) {
		this.#values = values;
		return this;
	}

	async first<T = Record<string, unknown>>() {
		const rows = this.#execute<T>();
		return rows[0] ?? null;
	}

	async all<T = Record<string, unknown>>() {
		return { results: this.#execute<T>() };
	}

	async run() {
		this.#execute();
		return { success: true };
	}

	#execute<T>() {
		const normalized = this.query.replace(/\s+/g, ' ').trim().toLowerCase();

		if (normalized.startsWith('insert into projects')) {
			const [id, name, websiteUrl, description, voiceNotes, doNotes, dontNotes, createdAt, updatedAt] =
				this.#values as string[];
			this.tables.projects.push({
				id,
				name,
				website_url: websiteUrl,
				description,
				voice_notes: voiceNotes,
				do_notes: doNotes,
				dont_notes: dontNotes,
				created_at: createdAt,
				updated_at: updatedAt
			});
			return [];
		}

		if (normalized.startsWith('update projects set')) {
			const [name, websiteUrl, description, voiceNotes, doNotes, dontNotes, updatedAt, id] =
				this.#values as string[];
			const project = this.tables.projects.find((entry) => entry.id === id);
			if (project) {
				project.name = name;
				project.website_url = websiteUrl;
				project.description = description;
				project.voice_notes = voiceNotes;
				project.do_notes = doNotes;
				project.dont_notes = dontNotes;
				project.updated_at = updatedAt;
			}
			return [];
		}

		if (normalized === 'select * from projects where id = ?') {
			const [id] = this.#values as string[];
			return this.tables.projects.filter((entry) => entry.id === id) as T[];
		}

		if (normalized === 'select * from projects order by updated_at desc') {
			return [...this.tables.projects].sort((left, right) => right.updated_at.localeCompare(left.updated_at)) as T[];
		}

		if (normalized === 'select count(*) as count from project_assets where project_id = ?') {
			const [projectId] = this.#values as string[];
			return [{ count: this.tables.project_assets.filter((entry) => entry.project_id === projectId).length }] as T[];
		}

		if (normalized === 'select count(*) as count from reviews where project_id = ?') {
			const [projectId] = this.#values as string[];
			return [{ count: this.tables.reviews.filter((entry) => entry.project_id === projectId).length }] as T[];
		}

		if (normalized.startsWith('insert into project_assets')) {
			const [id, projectId, key, fileName, mimeType, createdAt] = this.#values as string[];
			this.tables.project_assets.push({
				id,
				project_id: projectId,
				r2_key: key,
				file_name: fileName,
				mime_type: mimeType,
				created_at: createdAt
			});
			return [];
		}

		if (normalized === 'select * from project_assets where project_id = ? order by created_at desc') {
			const [projectId] = this.#values as string[];
			return [...this.tables.project_assets]
				.filter((entry) => entry.project_id === projectId)
				.sort((left, right) => right.created_at.localeCompare(left.created_at)) as T[];
		}

		if (normalized === 'select * from project_assets where id = ? and project_id = ?') {
			const [id, projectId] = this.#values as string[];
			return this.tables.project_assets.filter((entry) => entry.id === id && entry.project_id === projectId) as T[];
		}

		if (normalized === 'delete from project_assets where id = ? and project_id = ?') {
			const [id, projectId] = this.#values as string[];
			this.tables.project_assets = this.tables.project_assets.filter(
				(entry) => !(entry.id === id && entry.project_id === projectId)
			);
			return [];
		}

		if (normalized.startsWith('insert into reviews')) {
			const [id, projectId, reviewerEmail, platform, caption, postImageKey, resultJson, createdAt] =
				this.#values as string[];
			this.tables.reviews.push({
				id,
				project_id: projectId,
				reviewer_email: reviewerEmail,
				platform: platform as ReviewRecord['platform'],
				caption,
				post_image_key: postImageKey,
				result_json: JSON.parse(resultJson),
				created_at: createdAt
			});
			return [];
		}

		if (normalized === 'select * from reviews where id = ? and project_id = ?') {
			const [id, projectId] = this.#values as string[];
			return this.tables.reviews.filter((entry) => entry.id === id && entry.project_id === projectId) as T[];
		}

		if (normalized === 'select * from reviews where project_id = ? order by created_at desc limit ?') {
			const [projectId, limit] = this.#values as [string, number];
			return [...this.tables.reviews]
				.filter((entry) => entry.project_id === projectId)
				.sort((left, right) => right.created_at.localeCompare(left.created_at))
				.slice(0, limit) as T[];
		}

		throw new Error(`Unsupported query in memory database: ${this.query}`);
	}
}

class MemoryBucketObject implements BucketObjectLike {
	httpMetadata?: { contentType?: string };
	customMetadata?: Record<string, string>;

	constructor(private readonly bytes: Uint8Array, contentType?: string, metadata?: Record<string, string>) {
		this.httpMetadata = { contentType };
		this.customMetadata = metadata;
	}

	async arrayBuffer() {
		return this.bytes.slice().buffer;
	}
}

class MemoryBucket implements BucketLike {
	constructor(private readonly tables: MemoryTables) {}

	async put(
		key: string,
		value: ArrayBuffer | ArrayBufferView,
		options?: { httpMetadata?: { contentType?: string }; customMetadata?: Record<string, string> }
	) {
		const bytes =
			value instanceof ArrayBuffer
				? new Uint8Array(value)
				: new Uint8Array(value.buffer.slice(value.byteOffset, value.byteOffset + value.byteLength));

		this.tables.objects.set(key, {
			bytes,
			contentType: options?.httpMetadata?.contentType,
			metadata: options?.customMetadata
		});
	}

	async get(key: string) {
		const entry = this.tables.objects.get(key);
		if (!entry) {
			return null;
		}

		return new MemoryBucketObject(entry.bytes, entry.contentType, entry.metadata);
	}

	async delete(key: string) {
		this.tables.objects.delete(key);
	}
}

function createMemoryTables(): MemoryTables {
	return {
		projects: [],
		project_assets: [],
		reviews: [],
		objects: new Map()
	};
}

declare global {
	var __postReviewMemoryTables: MemoryTables | undefined;
}

type NodeProcessLike = {
	env?: Record<string, string | undefined>;
	cwd?: () => string;
};

function getNodeProcess() {
	return (globalThis as typeof globalThis & {
		process?: NodeProcessLike;
	}).process;
}

function parseLocalEnvFile(contents: string) {
	const values: Record<string, string> = {};

	for (const rawLine of contents.split(/\r?\n/)) {
		const line = rawLine.trim();
		if (!line || line.startsWith('#')) {
			continue;
		}

		const normalized = line.startsWith('export ') ? line.slice(7).trim() : line;
		const match = normalized.match(/^([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
		if (!match) {
			continue;
		}

		const [, key, rawValue] = match;
		const trimmedValue = rawValue.trim();
		const quoted =
			(trimmedValue.startsWith('"') && trimmedValue.endsWith('"')) ||
			(trimmedValue.startsWith("'") && trimmedValue.endsWith("'"));

		values[key] = quoted ? trimmedValue.slice(1, -1) : trimmedValue;
	}

	return values;
}

function readLocalRuntimeEnv(nodeProcess?: NodeProcessLike) {
	const cwd = nodeProcess?.cwd?.();
	if (!cwd) {
		return {};
	}

	const merged: Record<string, string> = {};

	for (const fileName of ['.dev.vars', '.env']) {
		try {
			const fileValues = parseLocalEnvFile(readFileSync(resolve(cwd, fileName), 'utf8'));
			for (const [key, value] of Object.entries(fileValues)) {
				if (!(key in merged)) {
					merged[key] = value;
				}
			}
		} catch {
			// Local env files are optional in dev.
		}
	}

	return merged;
}

export function createMemoryDatabase(initial?: Partial<MemoryTables>): DatabaseLike {
	const tables = createMemoryTables();

	if (initial?.projects) tables.projects = [...initial.projects];
	if (initial?.project_assets) tables.project_assets = [...initial.project_assets];
	if (initial?.reviews) tables.reviews = [...initial.reviews];
	if (initial?.objects) tables.objects = new Map(initial.objects);

	return {
		kind: 'memory',
		prepare(query: string) {
			return new MemoryPreparedStatement(tables, query);
		}
	};
}

export function createMemoryBucket(initial?: Map<string, { bytes: Uint8Array; contentType?: string }>) {
	const tables = createMemoryTables();
	if (initial) {
		tables.objects = new Map(initial);
	}
	return new MemoryBucket(tables);
}

export function getLocalRuntime() {
	const tables = globalThis.__postReviewMemoryTables ?? createMemoryTables();
	globalThis.__postReviewMemoryTables = tables;
	const nodeProcess = getNodeProcess();
	const localEnv = readLocalRuntimeEnv(nodeProcess);
	const forceMockReviews =
		env.POST_REVIEW_FORCE_MOCK_REVIEWS === '1' ||
		nodeProcess?.env?.POST_REVIEW_FORCE_MOCK_REVIEWS === '1' ||
		localEnv.POST_REVIEW_FORCE_MOCK_REVIEWS === '1';

	return {
		db: {
			kind: 'memory',
			prepare(query: string) {
				return new MemoryPreparedStatement(tables, query);
			}
		} satisfies DatabaseLike,
		assets: new MemoryBucket(tables),
		openaiApiKey: forceMockReviews
			? ''
			: (env.OPENAI_API_KEY ?? nodeProcess?.env?.OPENAI_API_KEY ?? localEnv.OPENAI_API_KEY ?? ''),
		openaiModel:
			env.OPENAI_MODEL ?? nodeProcess?.env?.OPENAI_MODEL ?? localEnv.OPENAI_MODEL ?? OPENAI_MODEL_DEFAULT,
		mode: 'memory' as const
	};
}

export function getRuntime(platform?: App.Platform) {
	if (dev) {
		return getLocalRuntime();
	}

	const nodeProcess = getNodeProcess();
	const forceMockReviews =
		env.POST_REVIEW_FORCE_MOCK_REVIEWS === '1' || nodeProcess?.env?.POST_REVIEW_FORCE_MOCK_REVIEWS === '1';

	if (platform?.env?.DB && platform?.env?.ASSETS) {
		const db = platform.env.DB as DatabaseLike;
		db.kind = 'cloudflare';

		return {
			db,
			assets: platform.env.ASSETS as BucketLike,
			openaiApiKey: forceMockReviews ? '' : (platform.env.OPENAI_API_KEY ?? ''),
			openaiModel: platform.env.OPENAI_MODEL ?? OPENAI_MODEL_DEFAULT,
			mode: 'cloudflare' as const
		};
	}

	return getLocalRuntime();
}

export function resetLocalRuntime() {
	delete globalThis.__postReviewMemoryTables;
}

const schemaReady = new WeakMap<object, Promise<void>>();

export async function ensureRuntimeSchema(db: DatabaseLike) {
	if (db.kind === 'memory') {
		return;
	}

	const key = db as object;
	const existing = schemaReady.get(key);
	if (existing) {
		return existing;
	}

	const ready = (async () => {
		await db
			.prepare(
				`CREATE TABLE IF NOT EXISTS projects (
					id TEXT PRIMARY KEY,
					name TEXT NOT NULL,
					website_url TEXT NOT NULL DEFAULT '',
					description TEXT NOT NULL,
					voice_notes TEXT NOT NULL DEFAULT '',
					do_notes TEXT NOT NULL DEFAULT '',
					dont_notes TEXT NOT NULL DEFAULT '',
					created_at TEXT NOT NULL,
					updated_at TEXT NOT NULL
				)`
			)
			.run();

		try {
			await db.prepare(`ALTER TABLE projects ADD COLUMN website_url TEXT NOT NULL DEFAULT ''`).run();
		} catch (error) {
			const message = error instanceof Error ? error.message.toLowerCase() : '';
			if (!message.includes('duplicate column name') && !message.includes('already exists')) {
				throw error;
			}
		}

		await db
			.prepare(
				`CREATE TABLE IF NOT EXISTS project_assets (
					id TEXT PRIMARY KEY,
					project_id TEXT NOT NULL,
					r2_key TEXT NOT NULL,
					file_name TEXT NOT NULL,
					mime_type TEXT NOT NULL,
					created_at TEXT NOT NULL,
					FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
				)`
			)
			.run();
		await db.prepare(`CREATE INDEX IF NOT EXISTS idx_project_assets_project_id ON project_assets(project_id)`).run();

		await db
			.prepare(
				`CREATE TABLE IF NOT EXISTS reviews (
					id TEXT PRIMARY KEY,
					project_id TEXT NOT NULL,
					reviewer_email TEXT NOT NULL,
					platform TEXT NOT NULL,
					caption TEXT NOT NULL,
					post_image_key TEXT,
					result_json TEXT NOT NULL,
					created_at TEXT NOT NULL,
					FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
				)`
			)
			.run();
		await db.prepare(`CREATE INDEX IF NOT EXISTS idx_reviews_project_id ON reviews(project_id)`).run();
	})();

	schemaReady.set(key, ready);
	return ready;
}
