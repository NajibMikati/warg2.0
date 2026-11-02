-- What a person needs on the case: why an action reached them, under which policy, and who the people are.
ALTER TABLE actions ADD COLUMN why jsonb NOT NULL DEFAULT '[]';
ALTER TABLE actions ADD COLUMN policy_id text;
ALTER TABLE actions ADD COLUMN policy_version integer;
ALTER TABLE people ADD COLUMN title text NOT NULL DEFAULT '';
ALTER TABLE people ADD COLUMN team text NOT NULL DEFAULT '';

DROP FUNCTION warg_session(text);
CREATE FUNCTION warg_session(token_hash text)
RETURNS TABLE (session_id text, workspace_id text, workspace_name text, person_id text, person_name text, mode text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT s.id, s.workspace_id, w.name, s.person_id, p.name, s.mode
  FROM sessions s
  JOIN people p ON p.workspace_id = s.workspace_id AND p.id = s.person_id
  JOIN workspaces w ON w.id = s.workspace_id
  WHERE s.hash = token_hash AND s.revoked_at IS NULL AND s.expires_at > now()
$$;

-- Signing out, by the token itself, without any view of other sessions.
CREATE FUNCTION warg_end_session(token_hash text)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  UPDATE sessions SET revoked_at = now() WHERE hash = token_hash AND revoked_at IS NULL
$$;
