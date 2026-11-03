-- Rotating and revoking keys through the API, and two small hardenings from the pre-launch audit.

-- A rotated key can overlap its replacement for a while, so a deploy has time to pick up the new one.
ALTER TABLE api_keys ADD COLUMN expires_at timestamptz;
ALTER TABLE api_keys ADD COLUMN replaced_by text REFERENCES api_keys (id);

CREATE OR REPLACE FUNCTION warg_authenticate(key_hash text)
RETURNS TABLE (key_id text, workspace_id text, mode text, scopes text[])
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  RETURN QUERY
    UPDATE api_keys k
    SET last_used_at = CASE WHEN k.last_used_at IS NULL OR k.last_used_at < now() - interval '1 minute' THEN now() ELSE k.last_used_at END
    WHERE k.hash = key_hash AND k.revoked_at IS NULL AND (k.expires_at IS NULL OR k.expires_at > now())
    RETURNING k.id, k.workspace_id, k.mode, k.scopes;
END $$;

-- The app role still cannot read or write api_keys. Each door below takes the hash of the calling key, and takes the
-- workspace and mode from that key, never from a session setting the app role could set for itself. So even injected SQL
-- cannot reach these without the hash of a live key holding keys:write, and it cannot see or plant a key without one.
CREATE FUNCTION warg_key_manager(p_caller_hash text)
RETURNS TABLE (workspace_id text, mode text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT k.workspace_id, k.mode FROM api_keys k
  WHERE k.hash = p_caller_hash AND k.revoked_at IS NULL AND (k.expires_at IS NULL OR k.expires_at > now()) AND 'keys:write' = ANY (k.scopes)
$$;
REVOKE ALL ON FUNCTION warg_key_manager(text) FROM PUBLIC;

-- Never returns a key or a hash: neither has anywhere to go in these columns.
CREATE FUNCTION warg_list_keys(p_caller_hash text)
RETURNS TABLE (key_id text, key_name text, key_mode text, key_hint text, key_scopes text[], key_created_at timestamptz, key_last_used_at timestamptz, key_revoked_at timestamptz, key_expires_at timestamptz, key_replaced_by text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT k.id, k.name, k.mode, k.hint, k.scopes, k.created_at, k.last_used_at, k.revoked_at, k.expires_at, k.replaced_by
  FROM api_keys k JOIN warg_key_manager(p_caller_hash) c ON c.workspace_id = k.workspace_id AND c.mode = k.mode
  ORDER BY k.created_at DESC, k.id
$$;

-- Safe to repeat. `changed` says whether this call is the one that revoked it, so the record gets one event.
CREATE FUNCTION warg_revoke_key(p_caller_hash text, p_key_id text)
RETURNS TABLE (key_id text, key_hint text, key_revoked_at timestamptz, changed boolean)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  target api_keys;
BEGIN
  SELECT k.* INTO target FROM api_keys k JOIN warg_key_manager(p_caller_hash) c ON c.workspace_id = k.workspace_id AND c.mode = k.mode WHERE k.id = p_key_id FOR UPDATE OF k;
  IF NOT FOUND THEN RETURN; END IF;
  IF target.revoked_at IS NOT NULL THEN
    RETURN QUERY SELECT target.id, target.hint, target.revoked_at, false;
    RETURN;
  END IF;
  UPDATE api_keys k SET revoked_at = now() WHERE k.id = target.id;
  RETURN QUERY SELECT target.id, target.hint, now(), true;
END $$;

-- The replacement copies the old key's workspace, mode, name and scopes, so rotating can never widen what a key may do.
-- No overlap ends the old key now, which is what a leak calls for. A key is replaced once: a second call changes nothing.
CREATE FUNCTION warg_rotate_key(p_caller_hash text, p_key_id text, p_new_id text, p_new_hint text, p_new_hash text, p_overlap_minutes integer)
RETURNS TABLE (outcome text, old_hint text, old_ends_at timestamptz, new_name text, new_scopes text[], new_created_at timestamptz)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  target api_keys;
  made timestamptz := now();
  ends timestamptz := now() + make_interval(mins => p_overlap_minutes);
BEGIN
  SELECT k.* INTO target FROM api_keys k JOIN warg_key_manager(p_caller_hash) c ON c.workspace_id = k.workspace_id AND c.mode = k.mode WHERE k.id = p_key_id FOR UPDATE OF k;
  IF NOT FOUND THEN RETURN; END IF;
  IF target.revoked_at IS NOT NULL OR target.replaced_by IS NOT NULL OR target.expires_at <= now() THEN
    RETURN QUERY SELECT 'ended'::text, target.hint, NULL::timestamptz, NULL::text, NULL::text[], NULL::timestamptz;
    RETURN;
  END IF;
  INSERT INTO api_keys (id, workspace_id, mode, name, hint, hash, scopes, created_at) VALUES (p_new_id, target.workspace_id, target.mode, target.name, p_new_hint, p_new_hash, target.scopes, made);
  UPDATE api_keys k SET replaced_by = p_new_id,
    revoked_at = CASE WHEN p_overlap_minutes = 0 THEN made END,
    expires_at = CASE WHEN p_overlap_minutes > 0 THEN ends END
  WHERE k.id = target.id;
  RETURN QUERY SELECT 'rotated'::text, target.hint, ends, target.name, target.scopes, made;
END $$;

-- For the scheduled export: which chains exist, across workspaces. Ids and positions only, as with warg_due_timeouts.
CREATE FUNCTION warg_record_chains()
RETURNS TABLE (workspace_id text, mode text, head_seq bigint)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT e.workspace_id, e.mode, max(e.seq) FROM record_events e GROUP BY e.workspace_id, e.mode
$$;

-- Functions are open to every role by default. These are only for the request role, which is what warg_add_lead does already.
REVOKE ALL ON FUNCTION warg_authenticate(text), warg_rate_hit(text, text), warg_session(text), warg_end_session(text), warg_due_timeouts(integer), warg_list_keys(text), warg_revoke_key(text, text), warg_rotate_key(text, text, text, text, text, integer), warg_record_chains() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION warg_authenticate(text), warg_rate_hit(text, text), warg_session(text), warg_end_session(text), warg_due_timeouts(integer), warg_list_keys(text), warg_revoke_key(text, text), warg_rotate_key(text, text, text, text, text, integer), warg_record_chains() TO warg_app;

-- The other append-only tables refuse TRUNCATE from their owner as well. This one was missed.
CREATE TRIGGER decision_undos_no_truncate BEFORE TRUNCATE ON decision_undos FOR EACH STATEMENT EXECUTE FUNCTION warg_refuse_change();
