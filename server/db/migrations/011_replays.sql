-- Replays: what today's rules would have decided over past actions. A replay changes nothing an agent does. It creates no
-- actions and no decisions, and only the run itself goes on the record. What was uploaded is not kept beyond what the report
-- shows: the facts used to decide are dropped once the answer is known.
CREATE TABLE replay_runs (
  workspace_id text NOT NULL REFERENCES workspaces (id),
  mode text NOT NULL CHECK (mode IN ('live', 'test')),
  id text NOT NULL,
  source text NOT NULL CHECK (source IN ('record', 'file')),
  created_by text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  actions integer NOT NULL,
  skipped integer NOT NULL,
  first_at timestamptz,
  last_at timestamptz,
  policies jsonb NOT NULL,
  PRIMARY KEY (workspace_id, mode, id)
);
CREATE TABLE replay_items (
  workspace_id text NOT NULL,
  mode text NOT NULL,
  run_id text NOT NULL,
  seq integer NOT NULL,
  occurred_at timestamptz NOT NULL,
  agent_id text NOT NULL,
  action text NOT NULL,
  amount bigint,
  customer text,
  outcome text NOT NULL CHECK (outcome IN ('approve', 'safer', 'send_to_person', 'block')),
  reason text NOT NULL,
  why jsonb NOT NULL,
  policy_id text,
  policy_version integer,
  to_name text,
  PRIMARY KEY (workspace_id, mode, run_id, seq),
  FOREIGN KEY (workspace_id, mode, run_id) REFERENCES replay_runs (workspace_id, mode, id)
);
ALTER TABLE replay_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE replay_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant ON replay_runs TO warg_app USING (workspace_id = warg_workspace() AND mode = warg_mode());
CREATE POLICY tenant ON replay_items TO warg_app USING (workspace_id = warg_workspace() AND mode = warg_mode());
GRANT SELECT, INSERT ON replay_runs, replay_items TO warg_app;
