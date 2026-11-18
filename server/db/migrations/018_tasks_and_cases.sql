-- Warg 3.0: tasks and their cases. Additive only, so Warg 2.0's code (archive/warg-2.0) still runs against this database.
-- A task is a recurring piece of work, such as refund requests, with the bar the company sets and the fields it is graded
-- on. A case is one real instance of it, with two tracks: the team's steps and the AI's captured steps. The AI's steps were
-- never sent anywhere. The outcome is what the business ended up with once the case closed, and is what both tracks are
-- graded against. A case's grade is computed by server/core/grade.ts whenever its tracks or outcome change, and kept on
-- the row, so a verdict is one aggregate however many cases a task has. A task's fields never change, so a stored grade
-- cannot go stale. Verdicts themselves are never stored: a reopened case changes them at once.
CREATE TABLE tasks (
  workspace_id text NOT NULL REFERENCES workspaces (id),
  mode text NOT NULL CHECK (mode IN ('live', 'test')),
  id text NOT NULL,
  name text NOT NULL,
  bar numeric NOT NULL CHECK (bar > 0 AND bar < 1),
  fields jsonb NOT NULL,
  created_by text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (workspace_id, mode, id)
);
CREATE TABLE cases (
  workspace_id text NOT NULL,
  mode text NOT NULL,
  id text NOT NULL,
  task_id text NOT NULL,
  -- The case's id in the company's own system, so the same case is never imported twice.
  external_id text NOT NULL,
  source text NOT NULL CHECK (source IN ('past', 'live')),
  opened_at timestamptz,
  closed_at timestamptz,
  team jsonb NOT NULL DEFAULT '[]',
  ai jsonb NOT NULL DEFAULT '[]',
  outcome jsonb,
  graded boolean NOT NULL DEFAULT false,
  ai_right boolean,
  team_right boolean,
  -- Where the AI first went wrong, when it did.
  ai_where text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (workspace_id, mode, id),
  UNIQUE (workspace_id, mode, task_id, external_id),
  FOREIGN KEY (workspace_id, mode, task_id) REFERENCES tasks (workspace_id, mode, id)
);
CREATE INDEX cases_by_task ON cases (workspace_id, mode, task_id, created_at DESC);
CREATE INDEX cases_failures ON cases (workspace_id, mode, task_id, ai_where) WHERE graded AND NOT ai_right;
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE cases ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant ON tasks TO warg_app USING (workspace_id = warg_workspace() AND mode = warg_mode());
CREATE POLICY tenant ON cases TO warg_app USING (workspace_id = warg_workspace() AND mode = warg_mode());
GRANT SELECT, INSERT ON tasks TO warg_app;
GRANT SELECT, INSERT, UPDATE ON cases TO warg_app;
