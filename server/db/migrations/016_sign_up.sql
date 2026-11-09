-- Signing up creates the workspace: a new person is its owner, with authority over every kind of action, and nothing else
-- to set up before they are in. Called only for an identity WorkOS has verified, and only when the person chose to sign up.

CREATE FUNCTION warg_sign_up(p_auth_user text, p_email text, p_person_name text, p_workspace_id text, p_workspace_name text, p_action_types text[], p_session_id text, p_hash text, p_hours integer, p_auth_session text)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  -- Someone already here signs in; this never makes them a second workspace.
  IF EXISTS (SELECT 1 FROM people WHERE auth_user_id = p_auth_user OR (lower(email) = lower(p_email) AND auth_user_id IS NULL)) THEN
    RETURN 'exists';
  END IF;
  INSERT INTO workspaces (id, name) VALUES (p_workspace_id, p_workspace_name);
  INSERT INTO people (workspace_id, id, name, email, groups, chain_position, title, team, role, auth_user_id)
  VALUES (p_workspace_id, 'usr_owner', p_person_name, p_email, '{}', 1, 'Owner', '', 'owner', p_auth_user);
  INSERT INTO authority (workspace_id, person_id, action_type, max_amount) SELECT p_workspace_id, 'usr_owner', t, NULL FROM unnest(p_action_types) AS t;
  INSERT INTO sessions (id, hash, workspace_id, person_id, mode, expires_at, auth_session_id)
  VALUES (p_session_id, p_hash, p_workspace_id, 'usr_owner', 'live', now() + make_interval(hours => p_hours), p_auth_session);
  RETURN 'ok';
END $$;
REVOKE ALL ON FUNCTION warg_sign_up(text, text, text, text, text, text[], text, text, integer, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION warg_sign_up(text, text, text, text, text, text[], text, text, integer, text) TO warg_app;
