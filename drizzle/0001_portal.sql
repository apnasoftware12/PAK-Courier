CREATE TABLE portal (id INTEGER PRIMARY KEY, version INTEGER NOT NULL, data TEXT NOT NULL);
--> statement-breakpoint
CREATE TABLE sessions (hash TEXT PRIMARY KEY, principal TEXT NOT NULL, account TEXT NOT NULL, expires INTEGER NOT NULL, stamp TEXT NOT NULL);
--> statement-breakpoint
CREATE TABLE attempts (login TEXT PRIMARY KEY, failures INTEGER NOT NULL, until_at INTEGER NOT NULL);
