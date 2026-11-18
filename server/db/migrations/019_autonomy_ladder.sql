-- The autonomy ladder. Additive only: every existing workflow starts, and stays, in shadow until a person moves it.
-- A workflow's level says how its agent's writes are answered: captured and never sent (shadow), held for a person
-- (approve), allowed at or under a limit on one scored field and held above it (limit), or allowed (auto). Whether the
-- evidence supports a level is checked by server/core/ladder.ts when it is set, and again whenever a grade changes.
ALTER TABLE tasks ADD COLUMN autonomy text NOT NULL DEFAULT 'shadow' CHECK (autonomy IN ('shadow', 'approve', 'limit', 'auto'));
-- The limit, for `limit`: a scored field and the most an action may set it to, in the field's own units.
ALTER TABLE tasks ADD COLUMN limit_field text;
ALTER TABLE tasks ADD COLUMN limit_max numeric;
ALTER TABLE tasks ADD COLUMN autonomy_changed_at timestamptz;
-- A person's id, or `warg` when the evidence stopped supporting the level and Warg stepped it down.
ALTER TABLE tasks ADD COLUMN autonomy_changed_by text;
ALTER TABLE tasks ADD CONSTRAINT limit_is_whole CHECK (autonomy <> 'limit' OR (limit_field IS NOT NULL AND limit_max IS NOT NULL));
GRANT UPDATE (autonomy, limit_field, limit_max, autonomy_changed_at, autonomy_changed_by) ON tasks TO warg_app;

-- A write held for a person. The agent asked; it waits until someone approves or rejects it. A decision is final.
CREATE TABLE holds (
  workspace_id text NOT NULL,
  mode text NOT NULL,
  id text NOT NULL,
  task_id text NOT NULL,
  case_id text NOT NULL,
  -- The step's number on the case's agent track, and the step itself: its action and the fields it sets.
  step_no integer NOT NULL,
  step jsonb NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  reason text,
  decided_by text,
  decided_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (workspace_id, mode, id),
  UNIQUE (workspace_id, mode, case_id, step_no),
  FOREIGN KEY (workspace_id, mode, task_id) REFERENCES tasks (workspace_id, mode, id),
  FOREIGN KEY (workspace_id, mode, case_id) REFERENCES cases (workspace_id, mode, id),
  CHECK ((status = 'pending') = (decided_at IS NULL))
);
CREATE INDEX holds_waiting ON holds (workspace_id, mode, task_id, created_at) WHERE status = 'pending';
ALTER TABLE holds ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant ON holds TO warg_app USING (workspace_id = warg_workspace() AND mode = warg_mode());
GRANT SELECT, INSERT ON holds TO warg_app;
GRANT UPDATE (status, reason, decided_by, decided_at) ON holds TO warg_app;
