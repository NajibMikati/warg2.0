-- Signing in through WorkOS AuthKit.
--
-- A person is matched once by their verified email, then bound to their WorkOS user for good, so an address that later
-- changes hands cannot reach their account. The request's role still cannot write to sessions or read them: it signs a
-- person in only through this door, which is given an identity the callback has already had confirmed by WorkOS.

ALTER TABLE people ADD COLUMN auth_user_id text;
CREATE UNIQUE INDEX people_auth_user ON people (auth_user_id) WHERE auth_user_id IS NOT NULL;
-- The WorkOS session behind ours, so signing out of Warg ends that one too.
ALTER TABLE sessions ADD COLUMN auth_session_id text;

-- 'ok', 'no_workspace' when nobody here has this identity, 'ambiguous' when one email is in several workspaces.
CREATE FUNCTION warg_sign_in(p_auth_user text, p_email text, p_session_id text, p_hash text, p_hours integer, p_auth_session text)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  w text;
  p text;
  matches integer;
BEGIN
  SELECT workspace_id, id INTO w, p FROM people WHERE auth_user_id = p_auth_user;
  IF NOT FOUND THEN
    SELECT count(*) INTO matches FROM people WHERE lower(email) = lower(p_email) AND auth_user_id IS NULL;
    IF matches = 0 THEN RETURN 'no_workspace'; END IF;
    IF matches > 1 THEN RETURN 'ambiguous'; END IF;
    UPDATE people SET auth_user_id = p_auth_user WHERE lower(email) = lower(p_email) AND auth_user_id IS NULL RETURNING workspace_id, id INTO w, p;
  END IF;
  INSERT INTO sessions (id, hash, workspace_id, person_id, mode, expires_at, auth_session_id)
  VALUES (p_session_id, p_hash, w, p, 'live', now() + make_interval(hours => p_hours), p_auth_session);
  RETURN 'ok';
END $$;

-- Which WorkOS session a Warg session came from, by the token's own hash and nothing else.
CREATE FUNCTION warg_session_auth_id(token_hash text)
RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT auth_session_id FROM sessions WHERE hash = token_hash
$$;

REVOKE ALL ON FUNCTION warg_sign_in(text, text, text, text, integer, text), warg_session_auth_id(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION warg_sign_in(text, text, text, text, integer, text), warg_session_auth_id(text) TO warg_app;
