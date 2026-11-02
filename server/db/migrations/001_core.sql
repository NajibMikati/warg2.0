-- Warg's core: workspaces, keys, agents, policies, actions, decisions and the record.
--
-- Three rules hold here rather than in application code, so a bug above cannot break them:
--   1. A workspace sees only its own rows (row level security, on every tenant table).
--   2. Test keys see only test data, and live keys only live data.
--   3. Decisions, policy versions and the record can be added to, never changed or removed.

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'warg_app') THEN
    CREATE ROLE warg_app NOLOGIN;
  END IF;
END $$;
GRANT warg_app TO CURRENT_USER;

CREATE FUNCTION warg_workspace() RETURNS text LANGUAGE sql STABLE AS $$ SELECT current_setting('warg.workspace_id', true) $$;
CREATE FUNCTION warg_mode() RETURNS text LANGUAGE sql STABLE AS $$ SELECT current_setting('warg.mode', true) $$;

CREATE TABLE workspaces (
  id text PRIMARY KEY,
  name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Keys are stored only as a hash. The app role cannot read this table; it asks warg_authenticate instead.
CREATE TABLE api_keys (
  id text PRIMARY KEY,
  workspace_id text NOT NULL REFERENCES workspaces (id),
  mode text NOT NULL CHECK (mode IN ('live', 'test')),
  name text NOT NULL,
  hint text NOT NULL,
  hash text NOT NULL UNIQUE,
  scopes text[] NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  last_used_at timestamptz,
  revoked_at timestamptz
);

CREATE TABLE people (
  workspace_id text NOT NULL REFERENCES workspaces (id),
  id text NOT NULL,
  name text NOT NULL,
  email text NOT NULL,
  groups text[] NOT NULL DEFAULT '{}',
  -- Where this person sits in the approval chain. Lower is asked first; null is not in the chain.
  chain_position integer,
  PRIMARY KEY (workspace_id, id)
);

-- The most a person may approve for one kind of action. A null max means no amount limit.
CREATE TABLE authority (
  workspace_id text NOT NULL,
  person_id text NOT NULL,
  action_type text NOT NULL,
  max_amount bigint CHECK (max_amount >= 0),
  PRIMARY KEY (workspace_id, person_id, action_type),
  FOREIGN KEY (workspace_id, person_id) REFERENCES people (workspace_id, id)
);

CREATE TABLE agents (
  workspace_id text NOT NULL REFERENCES workspaces (id),
  id text NOT NULL,
  name text NOT NULL,
  vendor text NOT NULL,
  model text,
  owner_id text,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused')),
  watch_only boolean NOT NULL DEFAULT false,
  limits jsonb NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (workspace_id, id),
  FOREIGN KEY (workspace_id, owner_id) REFERENCES people (workspace_id, id)
);

CREATE TABLE policies (
  workspace_id text NOT NULL REFERENCES workspaces (id),
  id text NOT NULL,
  name text NOT NULL,
  type text NOT NULL CHECK (type IN ('action', 'customer_check')),
  action_types text[] NOT NULL,
  -- The agents it applies to. Empty means every agent.
  agent_ids text[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (workspace_id, id)
);

CREATE TABLE policy_versions (
  workspace_id text NOT NULL,
  policy_id text NOT NULL,
  version integer NOT NULL CHECK (version > 0),
  nodes jsonb NOT NULL,
  sentence text NOT NULL,
  published_by text NOT NULL,
  published_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (workspace_id, policy_id, version),
  FOREIGN KEY (workspace_id, policy_id) REFERENCES policies (workspace_id, id)
);

CREATE TABLE actions (
  workspace_id text NOT NULL,
  mode text NOT NULL CHECK (mode IN ('live', 'test')),
  id text NOT NULL,
  agent_id text NOT NULL,
  type text NOT NULL,
  amount bigint CHECK (amount > 0),
  currency text,
  customer text,
  summary text NOT NULL,
  metadata jsonb NOT NULL DEFAULT '{}',
  status text NOT NULL CHECK (status IN ('waiting', 'approved', 'rejected', 'blocked', 'reversed')),
  assigned_to text,
  reason text NOT NULL,
  created_at timestamptz NOT NULL,
  PRIMARY KEY (workspace_id, id),
  FOREIGN KEY (workspace_id, agent_id) REFERENCES agents (workspace_id, id)
);
CREATE INDEX actions_list ON actions (workspace_id, mode, id DESC);

CREATE TABLE decisions (
  workspace_id text NOT NULL,
  mode text NOT NULL CHECK (mode IN ('live', 'test')),
  id text NOT NULL,
  action_id text NOT NULL,
  outcome text NOT NULL CHECK (outcome IN ('approve', 'reject', 'change', 'safer', 'block')),
  decided_by_kind text NOT NULL CHECK (decided_by_kind IN ('policy', 'user')),
  decided_by_id text,
  reason text NOT NULL,
  why jsonb NOT NULL DEFAULT '[]',
  instead jsonb,
  policy_id text,
  policy_version integer,
  policy_step integer,
  watch_only boolean NOT NULL DEFAULT false,
  would_have jsonb,
  decided_at timestamptz NOT NULL,
  hash text NOT NULL,
  PRIMARY KEY (workspace_id, id),
  UNIQUE (workspace_id, action_id),
  FOREIGN KEY (workspace_id, action_id) REFERENCES actions (workspace_id, id)
);
CREATE INDEX decisions_list ON decisions (workspace_id, mode, id DESC);

-- The record. Each event's hash covers its content and the hash before it, per workspace and mode.
CREATE TABLE record_events (
  workspace_id text NOT NULL REFERENCES workspaces (id),
  mode text NOT NULL CHECK (mode IN ('live', 'test')),
  seq bigint NOT NULL CHECK (seq > 0),
  id text NOT NULL,
  type text NOT NULL,
  subject text NOT NULL,
  occurred_at text NOT NULL,
  payload jsonb NOT NULL,
  prev_hash text NOT NULL,
  hash text NOT NULL,
  PRIMARY KEY (workspace_id, mode, seq)
);

-- One row per retried request. Written in the same transaction as the work, so the two cannot disagree.
CREATE TABLE idempotency_keys (
  workspace_id text NOT NULL REFERENCES workspaces (id),
  mode text NOT NULL CHECK (mode IN ('live', 'test')),
  key text NOT NULL,
  request_hash text NOT NULL,
  response jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (workspace_id, mode, key)
);

CREATE TABLE rate_buckets (
  key_id text NOT NULL,
  bucket text NOT NULL,
  second bigint NOT NULL,
  count integer NOT NULL,
  PRIMARY KEY (key_id, bucket, second)
);

-- Append only. These fire for everyone, including the table's owner.
CREATE FUNCTION warg_refuse_change() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION '% is append only', TG_TABLE_NAME USING ERRCODE = 'restrict_violation';
END $$;
CREATE TRIGGER record_events_append_only BEFORE UPDATE OR DELETE ON record_events FOR EACH ROW EXECUTE FUNCTION warg_refuse_change();
CREATE TRIGGER record_events_no_truncate BEFORE TRUNCATE ON record_events FOR EACH STATEMENT EXECUTE FUNCTION warg_refuse_change();
CREATE TRIGGER decisions_append_only BEFORE UPDATE OR DELETE ON decisions FOR EACH ROW EXECUTE FUNCTION warg_refuse_change();
CREATE TRIGGER decisions_no_truncate BEFORE TRUNCATE ON decisions FOR EACH STATEMENT EXECUTE FUNCTION warg_refuse_change();
CREATE TRIGGER policy_versions_append_only BEFORE UPDATE OR DELETE ON policy_versions FOR EACH ROW EXECUTE FUNCTION warg_refuse_change();
CREATE TRIGGER policy_versions_no_truncate BEFORE TRUNCATE ON policy_versions FOR EACH STATEMENT EXECUTE FUNCTION warg_refuse_change();

-- Row level security: one workspace, and for activity one mode, at a time.
ALTER TABLE people ENABLE ROW LEVEL SECURITY;
ALTER TABLE authority ENABLE ROW LEVEL SECURITY;
ALTER TABLE agents ENABLE ROW LEVEL SECURITY;
ALTER TABLE policies ENABLE ROW LEVEL SECURITY;
ALTER TABLE policy_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE actions ENABLE ROW LEVEL SECURITY;
ALTER TABLE decisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE record_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE idempotency_keys ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant ON people TO warg_app USING (workspace_id = warg_workspace());
CREATE POLICY tenant ON authority TO warg_app USING (workspace_id = warg_workspace());
CREATE POLICY tenant ON agents TO warg_app USING (workspace_id = warg_workspace());
CREATE POLICY tenant ON policies TO warg_app USING (workspace_id = warg_workspace());
CREATE POLICY tenant ON policy_versions TO warg_app USING (workspace_id = warg_workspace());
CREATE POLICY tenant ON actions TO warg_app USING (workspace_id = warg_workspace() AND mode = warg_mode());
CREATE POLICY tenant ON decisions TO warg_app USING (workspace_id = warg_workspace() AND mode = warg_mode());
CREATE POLICY tenant ON record_events TO warg_app USING (workspace_id = warg_workspace() AND mode = warg_mode());
CREATE POLICY tenant ON idempotency_keys TO warg_app USING (workspace_id = warg_workspace() AND mode = warg_mode());

-- Only what a request needs. No access at all to workspaces, api_keys or rate_buckets.
GRANT SELECT ON people, authority, agents, policies, policy_versions, actions, decisions, record_events TO warg_app;
GRANT UPDATE (status, watch_only, limits, model) ON agents TO warg_app;
GRANT INSERT ON actions, decisions, record_events TO warg_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON idempotency_keys TO warg_app;

-- The one way to turn a key into a workspace. Runs before any workspace is known.
CREATE FUNCTION warg_authenticate(key_hash text)
RETURNS TABLE (key_id text, workspace_id text, mode text, scopes text[])
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  RETURN QUERY
    UPDATE api_keys k
    SET last_used_at = CASE WHEN k.last_used_at IS NULL OR k.last_used_at < now() - interval '1 minute' THEN now() ELSE k.last_used_at END
    WHERE k.hash = key_hash AND k.revoked_at IS NULL
    RETURNING k.id, k.workspace_id, k.mode, k.scopes;
END $$;

-- Counts this request in its one-second window and returns the count. Old windows are cleared now and then.
CREATE FUNCTION warg_rate_hit(p_key_id text, p_bucket text)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  this_second bigint := floor(extract(epoch FROM clock_timestamp()));
  hits integer;
BEGIN
  INSERT INTO rate_buckets AS b (key_id, bucket, second, count) VALUES (p_key_id, p_bucket, this_second, 1)
  ON CONFLICT (key_id, bucket, second) DO UPDATE SET count = b.count + 1
  RETURNING b.count INTO hits;
  IF random() < 0.01 THEN
    DELETE FROM rate_buckets WHERE second < this_second - 60;
  END IF;
  RETURN hits;
END $$;
