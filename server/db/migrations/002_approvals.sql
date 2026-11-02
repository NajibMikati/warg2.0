-- People deciding: sessions, timeouts, escalation, undo, delegation and questions to the agent.

ALTER TABLE decisions DROP CONSTRAINT decisions_decided_by_kind_check;
ALTER TABLE decisions ADD CONSTRAINT decisions_decided_by_kind_check CHECK (decided_by_kind IN ('policy', 'user', 'timeout'));
-- A decision can be undone in its first seconds, and a later one then replaces it, so an action may have several.
-- actions.decision_id says which one stands; decisions themselves are never changed.
ALTER TABLE decisions DROP CONSTRAINT decisions_workspace_id_action_id_key;
CREATE INDEX decisions_by_action ON decisions (workspace_id, action_id);
ALTER TABLE decisions ADD COLUMN on_behalf_of text;
ALTER TABLE decisions ADD COLUMN final_at timestamptz;

ALTER TABLE actions ADD COLUMN decision_id text;
ALTER TABLE actions ADD COLUMN timeout_at timestamptz;
ALTER TABLE actions ADD COLUMN escalated boolean NOT NULL DEFAULT false;
-- Set when the assignee stands in for someone through delegation.
ALTER TABLE actions ADD COLUMN assigned_for text;
CREATE INDEX actions_due ON actions (timeout_at) WHERE status = 'waiting';

ALTER TABLE people ADD COLUMN delegate_to text;
ALTER TABLE people ADD COLUMN delegate_until timestamptz;
ALTER TABLE people ADD CONSTRAINT people_delegate_fk FOREIGN KEY (workspace_id, delegate_to) REFERENCES people (workspace_id, id);

CREATE TABLE workspace_settings (
  workspace_id text PRIMARY KEY REFERENCES workspaces (id),
  approval_timeout_minutes integer NOT NULL DEFAULT 240 CHECK (approval_timeout_minutes BETWEEN 60 AND 1440)
);
ALTER TABLE workspace_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant ON workspace_settings TO warg_app USING (workspace_id = warg_workspace());
GRANT SELECT ON workspace_settings TO warg_app;

CREATE TABLE decision_undos (
  workspace_id text NOT NULL,
  mode text NOT NULL,
  decision_id text NOT NULL,
  action_id text NOT NULL,
  undone_by text NOT NULL,
  undone_at timestamptz NOT NULL,
  hash text NOT NULL,
  PRIMARY KEY (workspace_id, decision_id),
  FOREIGN KEY (workspace_id, decision_id) REFERENCES decisions (workspace_id, id)
);
ALTER TABLE decision_undos ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant ON decision_undos TO warg_app USING (workspace_id = warg_workspace() AND mode = warg_mode());
CREATE TRIGGER decision_undos_append_only BEFORE UPDATE OR DELETE ON decision_undos FOR EACH ROW EXECUTE FUNCTION warg_refuse_change();

CREATE TABLE questions (
  workspace_id text NOT NULL,
  mode text NOT NULL,
  id text NOT NULL,
  action_id text NOT NULL,
  agent_id text NOT NULL,
  question text NOT NULL,
  asked_by text NOT NULL,
  asked_at timestamptz NOT NULL,
  answer text,
  answered_at timestamptz,
  PRIMARY KEY (workspace_id, id),
  FOREIGN KEY (workspace_id, action_id) REFERENCES actions (workspace_id, id)
);
CREATE INDEX questions_open ON questions (workspace_id, mode, id) WHERE answer IS NULL;
ALTER TABLE questions ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant ON questions TO warg_app USING (workspace_id = warg_workspace() AND mode = warg_mode());

GRANT UPDATE (status, assigned_to, assigned_for, reason, timeout_at, escalated, decision_id) ON actions TO warg_app;
GRANT UPDATE (delegate_to, delegate_until) ON people TO warg_app;
GRANT INSERT ON decision_undos TO warg_app;
GRANT SELECT ON decision_undos TO warg_app;
GRANT SELECT, INSERT ON questions TO warg_app;
GRANT UPDATE (answer, answered_at) ON questions TO warg_app;

-- Who a signed-in person is. Like keys, tokens are kept only as hashes and the app role cannot read this table.
CREATE TABLE sessions (
  id text PRIMARY KEY,
  hash text NOT NULL UNIQUE,
  workspace_id text NOT NULL,
  person_id text NOT NULL,
  mode text NOT NULL DEFAULT 'live' CHECK (mode IN ('live', 'test')),
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  revoked_at timestamptz,
  FOREIGN KEY (workspace_id, person_id) REFERENCES people (workspace_id, id)
);

CREATE FUNCTION warg_session(token_hash text)
RETURNS TABLE (session_id text, workspace_id text, person_id text, person_name text, mode text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT s.id, s.workspace_id, s.person_id, p.name, s.mode
  FROM sessions s JOIN people p ON p.workspace_id = s.workspace_id AND p.id = s.person_id
  WHERE s.hash = token_hash AND s.revoked_at IS NULL AND s.expires_at > now()
$$;

-- What the timeout sweep has to look at, across every workspace. Ids only: the work itself runs per workspace.
CREATE FUNCTION warg_due_timeouts(batch integer)
RETURNS TABLE (workspace_id text, mode text, action_id text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT a.workspace_id, a.mode, a.id FROM actions a
  WHERE a.status = 'waiting' AND a.timeout_at <= now()
  ORDER BY a.timeout_at LIMIT batch
$$;
