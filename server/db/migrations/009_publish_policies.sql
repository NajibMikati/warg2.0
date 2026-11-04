-- A signed-in person publishes policies, and the request's role still cannot write to the policy tables. This is its one
-- door: it works only inside the caller's workspace, and checks authority here, so no bug above it can skip the check.
-- It creates a policy when given action types, and adds the next version otherwise. It answers the version, NULL when
-- the policy is not in this workspace, and -1 when the person lacks authority over a kind of action it covers.
CREATE FUNCTION warg_publish_policy(p_id text, p_name text, p_action_types text[], p_agent_ids text[], p_nodes jsonb, p_sentence text, p_by text)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  w text := warg_workspace();
  types text[] := p_action_types;
  next_version integer;
BEGIN
  IF w IS NULL THEN
    RAISE EXCEPTION 'No workspace is set.';
  END IF;
  IF types IS NULL THEN
    -- The lock keeps two people from publishing the same version number.
    SELECT action_types INTO types FROM policies WHERE workspace_id = w AND id = p_id FOR UPDATE;
    IF NOT FOUND THEN
      RETURN NULL;
    END IF;
  END IF;
  IF EXISTS (SELECT 1 FROM unnest(types) t WHERE NOT EXISTS (SELECT 1 FROM authority a WHERE a.workspace_id = w AND a.person_id = p_by AND a.action_type = t)) THEN
    RETURN -1;
  END IF;
  IF p_action_types IS NULL THEN
    UPDATE policies SET name = p_name, agent_ids = p_agent_ids WHERE workspace_id = w AND id = p_id;
  ELSE
    INSERT INTO policies (workspace_id, id, name, type, action_types, agent_ids) VALUES (w, p_id, p_name, 'action', types, p_agent_ids);
  END IF;
  SELECT coalesce(max(version), 0) + 1 INTO next_version FROM policy_versions WHERE workspace_id = w AND policy_id = p_id;
  INSERT INTO policy_versions (workspace_id, policy_id, version, nodes, sentence, published_by) VALUES (w, p_id, next_version, p_nodes, p_sentence, p_by);
  RETURN next_version;
END $$;
REVOKE ALL ON FUNCTION warg_publish_policy(text, text, text[], text[], jsonb, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION warg_publish_policy(text, text, text[], text[], jsonb, text, text) TO warg_app;
