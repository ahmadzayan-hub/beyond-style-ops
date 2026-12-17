CREATE TABLE workspaces (id TEXT PRIMARY KEY, revision INTEGER NOT NULL DEFAULT 0, last_operation TEXT, meta TEXT NOT NULL);
--> statement-breakpoint
CREATE TABLE records (collection TEXT NOT NULL, id TEXT NOT NULL, body TEXT NOT NULL, position INTEGER NOT NULL, PRIMARY KEY(collection,id));
--> statement-breakpoint
CREATE TABLE events (id TEXT PRIMARY KEY, at TEXT NOT NULL, actor TEXT NOT NULL, action TEXT NOT NULL, entity TEXT NOT NULL, detail TEXT NOT NULL);
--> statement-breakpoint
CREATE TABLE operations (id TEXT PRIMARY KEY, digest TEXT NOT NULL, revision INTEGER NOT NULL);
--> statement-breakpoint
CREATE TABLE attachments (id TEXT PRIMARY KEY, name TEXT NOT NULL, size INTEGER NOT NULL, type TEXT NOT NULL, order_id TEXT NOT NULL, sha256 TEXT NOT NULL, created_at TEXT NOT NULL, UNIQUE(sha256,order_id));
