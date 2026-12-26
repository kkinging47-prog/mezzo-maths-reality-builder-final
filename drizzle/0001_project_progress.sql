CREATE TABLE IF NOT EXISTS school_project_progress (
 school_id TEXT NOT NULL REFERENCES schools(id),
 learner_id TEXT NOT NULL REFERENCES school_learners(id),
 mission TEXT NOT NULL CHECK(mission IN ('parking','bridge')),
 revision INTEGER NOT NULL DEFAULT 0,
 state_json TEXT NOT NULL,
 recent_json TEXT NOT NULL DEFAULT '[]',
 updated_at TEXT NOT NULL,
 actor_id TEXT NOT NULL,
 PRIMARY KEY(school_id,learner_id,mission)
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS project_school_learner ON school_project_progress(school_id,learner_id);
