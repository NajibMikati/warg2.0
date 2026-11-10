-- Signing up makes the workspace at once, under a name guessed from the email. Onboarding is where its owner corrects that
-- and adds the people who work with them, once. Until then, signing in returns the owner to it.

ALTER TABLE workspaces ADD COLUMN needs_setup boolean NOT NULL DEFAULT false;
ALTER TABLE workspaces ADD COLUMN agents_today text;

-- Workspaces made by signing up before this migration have not been through it.
UPDATE workspaces SET needs_setup = true WHERE id IN (SELECT workspace_id FROM people WHERE role = 'owner' AND auth_user_id IS NOT NULL);

CREATE OR REPLACE FUNCTION warg_sign_up(p_auth_user text, p_email text, p_person_name text, p_workspace_id text, p_workspace_name text, p_action_types text[], p_session_id text, p_hash text, p_hours integer, p_auth_session text)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  -- Someone already here signs in; this never makes them a second workspace.
  IF EXISTS (SELECT 1 FROM people WHERE auth_user_id = p_auth_user OR (lower(email) = lower(p_email) AND auth_user_id IS NULL)) THEN
    RETURN 'exists';
  END IF;
  INSERT INTO workspaces (id, name, needs_setup) VALUES (p_workspace_id, p_workspace_name, true);
  INSERT INTO people (workspace_id, id, name, email, groups, chain_position, title, team, role, auth_user_id)
  VALUES (p_workspace_id, 'usr_owner', p_person_name, p_email, '{}', 1, 'Owner', '', 'owner', p_auth_user);
  INSERT INTO authority (workspace_id, person_id, action_type, max_amount) SELECT p_workspace_id, 'usr_owner', t, NULL FROM unnest(p_action_types) AS t;
  INSERT INTO sessions (id, hash, workspace_id, person_id, mode, expires_at, auth_session_id)
  VALUES (p_session_id, p_hash, p_workspace_id, 'usr_owner', 'live', now() + make_interval(hours => p_hours), p_auth_session);
  RETURN 'ok';
END $$;

-- What onboarding shows a signed-in person, by the token's own hash and nothing else. Only an owner is ever sent through it.
CREATE FUNCTION warg_setup_state(token_hash text)
RETURNS TABLE (needs_setup boolean, person_name text, email text, workspace_name text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT w.needs_setup AND p.role = 'owner', p.name, p.email, w.name
  FROM sessions s
  JOIN people p ON p.workspace_id = s.workspace_id AND p.id = s.person_id
  JOIN workspaces w ON w.id = s.workspace_id
  WHERE s.hash = token_hash AND s.revoked_at IS NULL AND s.expires_at > now()
$$;

-- Saves onboarding, once, for the workspace's owner. Returns the addresses it left out because they are already someone
-- at Warg, or null if this caller may not. An added person has no authority: they approve nothing until the owner says so,
-- and they are matched by their verified email the first time they sign in, as anyone already listed here is.
CREATE FUNCTION warg_finish_setup(p_caller_hash text, p_person_name text, p_title text, p_workspace_name text, p_agents_today text, p_emails text[], p_ids text[])
RETURNS text[] LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  w text;
  me text;
  r text;
  skipped text[] := '{}';
BEGIN
  SELECT s.workspace_id, s.person_id, p.role INTO w, me, r
  FROM sessions s JOIN people p ON p.workspace_id = s.workspace_id AND p.id = s.person_id
  WHERE s.hash = p_caller_hash AND s.revoked_at IS NULL AND s.expires_at > now();
  IF NOT FOUND OR r <> 'owner' THEN RETURN NULL; END IF;
  UPDATE workspaces SET name = p_workspace_name, agents_today = p_agents_today, needs_setup = false WHERE id = w AND needs_setup;
  IF NOT FOUND THEN RETURN NULL; END IF;
  UPDATE people SET name = p_person_name, title = p_title WHERE workspace_id = w AND id = me;
  FOR i IN 1 .. coalesce(array_length(p_emails, 1), 0) LOOP
    IF EXISTS (SELECT 1 FROM people WHERE lower(email) = lower(p_emails[i])) THEN
      skipped := skipped || p_emails[i];
    ELSE
      INSERT INTO people (workspace_id, id, name, email, role) VALUES (w, p_ids[i], split_part(p_emails[i], '@', 1), p_emails[i], 'member');
    END IF;
  END LOOP;
  RETURN skipped;
END $$;

REVOKE ALL ON FUNCTION warg_setup_state(text), warg_finish_setup(text, text, text, text, text, text[], text[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION warg_setup_state(text), warg_finish_setup(text, text, text, text, text, text[], text[]) TO warg_app;
