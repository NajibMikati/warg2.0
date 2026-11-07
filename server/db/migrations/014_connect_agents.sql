-- Connecting an agent from the app or the API, instead of only by the owner's Database workflow.
--
-- The request's role still cannot insert into agents. It connects one through warg_connect_agent, which checks who is
-- asking itself: a person who is an owner or admin of the workspace, or a live key of this workspace and mode that
-- holds agents:write. Workspace and mode come from the session setting, as with warg_publish_policy.

ALTER TABLE agents ADD COLUMN connected_at timestamptz NOT NULL DEFAULT now();
ALTER TABLE agents ADD COLUMN connected_by text;

-- 1 connected, 0 an agent with this id already exists, -1 the caller may not connect agents.
CREATE FUNCTION warg_connect_agent(p_id text, p_name text, p_vendor text, p_limits jsonb, p_watch_only boolean, p_by text)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  w text := warg_workspace();
  m text := warg_mode();
  person boolean;
BEGIN
  IF coalesce(w, '') = '' OR coalesce(m, '') = '' THEN
    RAISE EXCEPTION 'no workspace set';
  END IF;
  person := EXISTS (SELECT 1 FROM people WHERE workspace_id = w AND id = p_by AND role IN ('owner', 'admin'));
  IF NOT (
    person
    OR EXISTS (SELECT 1 FROM api_keys WHERE workspace_id = w AND mode = m AND id = p_by AND revoked_at IS NULL AND (expires_at IS NULL OR expires_at > now()) AND 'agents:write' = ANY (scopes))
  ) THEN
    RETURN -1;
  END IF;
  IF EXISTS (SELECT 1 FROM agents WHERE workspace_id = w AND id = p_id) THEN
    RETURN 0;
  END IF;
  -- A person who connects an agent owns it; one connected by a key has no owner until someone takes it.
  INSERT INTO agents (workspace_id, id, name, vendor, owner_id, limits, watch_only, status, connected_by)
  VALUES (w, p_id, p_name, p_vendor, CASE WHEN person THEN p_by END, p_limits, p_watch_only, 'active', p_by);
  RETURN 1;
END $$;
REVOKE ALL ON FUNCTION warg_connect_agent(text, text, text, jsonb, boolean, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION warg_connect_agent(text, text, text, jsonb, boolean, text) TO warg_app;

-- Finding an agent's first and latest actions without reading every one.
CREATE INDEX IF NOT EXISTS actions_by_agent ON actions (workspace_id, mode, agent_id, created_at);
