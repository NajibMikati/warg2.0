-- Shadow runs. Additive only. A run is a fixed window, often three days, in which a workflow's agent works real cases
-- beside the team before anyone decides anything. Its cases are the workflow's cases opened inside the window, so a run
-- holds no copy of them: its report is computed by server/core/run.ts whenever it is read.
CREATE TABLE shadow_runs (
  workspace_id text NOT NULL,
  mode text NOT NULL,
  id text NOT NULL,
  task_id text NOT NULL,
  name text NOT NULL,
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  created_by text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (workspace_id, mode, id),
  FOREIGN KEY (workspace_id, mode, task_id) REFERENCES tasks (workspace_id, mode, id),
  CHECK (ends_at > starts_at AND ends_at - starts_at <= interval '14 days')
);
CREATE INDEX shadow_runs_by_task ON shadow_runs (workspace_id, mode, task_id, starts_at DESC);
CREATE INDEX cases_by_opened ON cases (workspace_id, mode, task_id, opened_at);
ALTER TABLE shadow_runs ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant ON shadow_runs TO warg_app USING (workspace_id = warg_workspace() AND mode = warg_mode());
GRANT SELECT, INSERT ON shadow_runs TO warg_app;
