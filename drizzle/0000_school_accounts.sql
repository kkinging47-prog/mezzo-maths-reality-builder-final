CREATE TABLE schools (id TEXT PRIMARY KEY, name TEXT NOT NULL, created_at TEXT NOT NULL);
--> statement-breakpoint
CREATE TABLE school_members (user_id TEXT PRIMARY KEY, school_id TEXT NOT NULL REFERENCES schools(id), role TEXT NOT NULL CHECK (role IN ('admin','teacher','learner')), alias TEXT NOT NULL, learner_id TEXT, active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0,1)), created_at TEXT NOT NULL);
--> statement-breakpoint
CREATE INDEX member_school ON school_members(school_id,active);
--> statement-breakpoint
CREATE TABLE school_learners (id TEXT PRIMARY KEY, school_id TEXT NOT NULL REFERENCES schools(id), alias TEXT NOT NULL, grade INTEGER NOT NULL CHECK (grade BETWEEN 1 AND 12), active INTEGER NOT NULL DEFAULT 1 CHECK(active IN (0,1)), created_at TEXT NOT NULL);
--> statement-breakpoint
CREATE INDEX learner_school ON school_learners(school_id,active);
--> statement-breakpoint
CREATE TABLE school_invites (digest TEXT PRIMARY KEY, school_id TEXT NOT NULL REFERENCES schools(id), role TEXT NOT NULL CHECK(role IN ('teacher','learner')), alias TEXT NOT NULL, learner_id TEXT, expires TEXT NOT NULL, redeemed_by TEXT, created_by TEXT NOT NULL, created_at TEXT NOT NULL);
--> statement-breakpoint
CREATE INDEX invite_school ON school_invites(school_id,expires);
--> statement-breakpoint
CREATE TABLE learning_events (school_id TEXT NOT NULL REFERENCES schools(id), learner_id TEXT NOT NULL REFERENCES school_learners(id), event_id TEXT NOT NULL, lesson_id TEXT NOT NULL, stage TEXT NOT NULL CHECK(stage IN ('guided','challenge','assessment')), score INTEGER NOT NULL CHECK(score BETWEEN 0 AND 3), actor_id TEXT NOT NULL, created_at TEXT NOT NULL, PRIMARY KEY(school_id,learner_id,event_id));
--> statement-breakpoint
CREATE INDEX event_summary ON learning_events(school_id,learner_id,lesson_id,stage);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS one_active_learner_identity ON school_members(learner_id) WHERE active=1 AND role='learner';
