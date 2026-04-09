CREATE TABLE IF NOT EXISTS projects (
	id TEXT PRIMARY KEY,
	name TEXT NOT NULL,
	website_url TEXT NOT NULL DEFAULT '',
	description TEXT NOT NULL,
	voice_notes TEXT NOT NULL DEFAULT '',
	do_notes TEXT NOT NULL DEFAULT '',
	dont_notes TEXT NOT NULL DEFAULT '',
	created_at TEXT NOT NULL,
	updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS project_assets (
	id TEXT PRIMARY KEY,
	project_id TEXT NOT NULL,
	r2_key TEXT NOT NULL,
	file_name TEXT NOT NULL,
	mime_type TEXT NOT NULL,
	created_at TEXT NOT NULL,
	FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_project_assets_project_id ON project_assets(project_id);

CREATE TABLE IF NOT EXISTS reviews (
	id TEXT PRIMARY KEY,
	project_id TEXT NOT NULL,
	reviewer_email TEXT NOT NULL,
	platform TEXT NOT NULL,
	caption TEXT NOT NULL,
	post_image_key TEXT,
	result_json TEXT NOT NULL,
	created_at TEXT NOT NULL,
	FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_reviews_project_id ON reviews(project_id);
