CREATE TABLE source_snapshots (id TEXT PRIMARY KEY, source_id TEXT NOT NULL, captured_at TEXT NOT NULL, modified_at TEXT NOT NULL, digest TEXT NOT NULL UNIQUE, summary TEXT NOT NULL, catalogue TEXT NOT NULL, payments TEXT NOT NULL, decisions TEXT NOT NULL);
--> statement-breakpoint
CREATE TABLE source_backups (id TEXT PRIMARY KEY, created_at TEXT NOT NULL, workspace_data TEXT NOT NULL);
--> statement-breakpoint
CREATE TABLE bot_runs (id TEXT PRIMARY KEY, created_at TEXT NOT NULL, bot TEXT NOT NULL, workspace_revision INTEGER NOT NULL, digest TEXT NOT NULL UNIQUE, result TEXT NOT NULL);
