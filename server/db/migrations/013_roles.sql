-- Roles: who in a workspace may run it, apart from what they may approve.
--
-- Approving stays a matter of authority, per kind of action and amount. A role says who may manage the workspace itself:
-- an owner or an admin may manage its API keys from the dashboard; a member may not. Until now only a key with keys:write
-- could, because every signed-in person held the same rights.

ALTER TABLE people ADD COLUMN role text NOT NULL DEFAULT 'member' CHECK (role IN ('owner', 'admin', 'member'));

-- The first workspace's owner is created as usr_owner (server/admin.ts).
UPDATE people SET role = 'owner' WHERE id = 'usr_owner';

-- A signed-in person, now with their role.
DROP FUNCTION warg_session(text);
CREATE FUNCTION warg_session(token_hash text)
RETURNS TABLE (session_id text, workspace_id text, workspace_name text, person_id text, person_name text, mode text, role text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT s.id, s.workspace_id, w.name, s.person_id, p.name, s.mode, p.role
  FROM sessions s
  JOIN people p ON p.workspace_id = s.workspace_id AND p.id = s.person_id
  JOIN workspaces w ON w.id = s.workspace_id
  WHERE s.hash = token_hash AND s.revoked_at IS NULL AND s.expires_at > now()
$$;
REVOKE ALL ON FUNCTION warg_session(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION warg_session(text) TO warg_app;

-- The key doors take the hash of whatever the request was made with. Besides a live key holding keys:write, that may now be
-- the session of an owner or admin. Workspace and mode still come from that key or session, never from a setting the app
-- role could set for itself, and the role is read here, at the moment of asking, so taking it away takes effect at once.
CREATE OR REPLACE FUNCTION warg_key_manager(p_caller_hash text)
RETURNS TABLE (workspace_id text, mode text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT k.workspace_id, k.mode FROM api_keys k
  WHERE k.hash = p_caller_hash AND k.revoked_at IS NULL AND (k.expires_at IS NULL OR k.expires_at > now()) AND 'keys:write' = ANY (k.scopes)
  UNION ALL
  SELECT s.workspace_id, s.mode FROM sessions s
  JOIN people p ON p.workspace_id = s.workspace_id AND p.id = s.person_id
  WHERE s.hash = p_caller_hash AND s.revoked_at IS NULL AND s.expires_at > now() AND p.role IN ('owner', 'admin')
$$;
REVOKE ALL ON FUNCTION warg_key_manager(text) FROM PUBLIC;
