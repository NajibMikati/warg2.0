-- Settings a signed-in person changes. The request's role still cannot write to these tables: each change goes through a
-- door that works only inside the caller's workspace and checks the rule itself, so no bug above it can skip the check.

-- Replaces what a person may approve. Nobody can change their own, and you can only give or take away what you could
-- approve yourself. Answers 0, NULL when the person is not in this workspace, -1 for yourself, and -2 for beyond your own.
CREATE FUNCTION warg_set_authority(p_person text, p_types text[], p_max bigint, p_by text)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  w text := warg_workspace();
BEGIN
  IF w IS NULL THEN
    RAISE EXCEPTION 'No workspace is set.';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM people WHERE workspace_id = w AND id = p_person) THEN
    RETURN NULL;
  END IF;
  IF p_person = p_by THEN
    RETURN -1;
  END IF;
  -- What is being given.
  IF EXISTS (
    SELECT 1 FROM unnest(p_types) t
    WHERE NOT EXISTS (SELECT 1 FROM authority a WHERE a.workspace_id = w AND a.person_id = p_by AND a.action_type = t AND (a.max_amount IS NULL OR (p_max IS NOT NULL AND a.max_amount >= p_max)))
  ) THEN
    RETURN -2;
  END IF;
  -- What they hold now, which is being taken away or replaced.
  IF EXISTS (
    SELECT 1 FROM authority held
    WHERE held.workspace_id = w AND held.person_id = p_person
      AND NOT EXISTS (SELECT 1 FROM authority a WHERE a.workspace_id = w AND a.person_id = p_by AND a.action_type = held.action_type AND (a.max_amount IS NULL OR (held.max_amount IS NOT NULL AND a.max_amount >= held.max_amount)))
  ) THEN
    RETURN -2;
  END IF;
  DELETE FROM authority WHERE workspace_id = w AND person_id = p_person;
  INSERT INTO authority (workspace_id, person_id, action_type, max_amount) SELECT w, p_person, t, p_max FROM unnest(p_types) t;
  RETURN 0;
END $$;
REVOKE ALL ON FUNCTION warg_set_authority(text, text[], bigint, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION warg_set_authority(text, text[], bigint, text) TO warg_app;

-- How long an action waits for a person. It decides what is rejected across the workspace, so it needs someone with no
-- limit on at least one kind of action. Answers 0, or -1 for anyone else.
CREATE FUNCTION warg_set_timeout(p_minutes integer, p_by text)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  w text := warg_workspace();
BEGIN
  IF w IS NULL THEN
    RAISE EXCEPTION 'No workspace is set.';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM authority WHERE workspace_id = w AND person_id = p_by AND max_amount IS NULL) THEN
    RETURN -1;
  END IF;
  INSERT INTO workspace_settings (workspace_id, approval_timeout_minutes) VALUES (w, p_minutes)
  ON CONFLICT (workspace_id) DO UPDATE SET approval_timeout_minutes = EXCLUDED.approval_timeout_minutes;
  RETURN 0;
END $$;
REVOKE ALL ON FUNCTION warg_set_timeout(integer, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION warg_set_timeout(integer, text) TO warg_app;
