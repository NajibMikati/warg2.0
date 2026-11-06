-- Money checks: a payment system tells Warg what it paid, and Warg matches it against what it approved.
--
-- A connection keeps the payment system's signing secret sealed (server/core/secret-box.ts), never in the clear. The request's
-- role can see that a connection exists but not its secret, and connects or disconnects only through a door that checks who
-- is asking. What the payment system reports is kept as it arrived, append only, once per event however often it is sent.

CREATE TABLE payment_connections (
  workspace_id text NOT NULL REFERENCES workspaces (id),
  mode text NOT NULL CHECK (mode IN ('live', 'test')),
  id text PRIMARY KEY,
  system text NOT NULL CHECK (system IN ('stripe')),
  secret_sealed text NOT NULL,
  hint text NOT NULL,
  created_by text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  last_event_at timestamptz,
  revoked_at timestamptz
);
-- One working connection per system, per workspace and mode.
CREATE UNIQUE INDEX payment_connections_one ON payment_connections (workspace_id, mode, system) WHERE revoked_at IS NULL;
ALTER TABLE payment_connections ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant ON payment_connections TO warg_app USING (workspace_id = warg_workspace() AND mode = warg_mode());
GRANT SELECT (workspace_id, mode, id, system, hint, created_by, created_at, last_event_at, revoked_at) ON payment_connections TO warg_app;
GRANT UPDATE (last_event_at) ON payment_connections TO warg_app;

CREATE TABLE payment_events (
  workspace_id text NOT NULL REFERENCES workspaces (id),
  mode text NOT NULL CHECK (mode IN ('live', 'test')),
  id text NOT NULL,
  connection_id text NOT NULL REFERENCES payment_connections (id),
  -- The payment system's own id for the event, so a retried delivery is kept once.
  external_id text NOT NULL,
  type text NOT NULL,
  ref text NOT NULL,
  amount bigint NOT NULL CHECK (amount >= 0),
  currency text NOT NULL,
  customer text,
  -- The Warg action the payment says it carries out, from its metadata.
  action_id text,
  status text NOT NULL,
  occurred_at timestamptz NOT NULL,
  received_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (workspace_id, mode, id),
  UNIQUE (workspace_id, mode, external_id)
);
CREATE INDEX payment_events_by_time ON payment_events (workspace_id, mode, occurred_at DESC);
ALTER TABLE payment_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant ON payment_events TO warg_app USING (workspace_id = warg_workspace() AND mode = warg_mode());
GRANT SELECT, INSERT ON payment_events TO warg_app;
CREATE TRIGGER payment_events_append_only BEFORE UPDATE OR DELETE ON payment_events FOR EACH ROW EXECUTE FUNCTION warg_refuse_change();
CREATE TRIGGER payment_events_no_truncate BEFORE TRUNCATE ON payment_events FOR EACH STATEMENT EXECUTE FUNCTION warg_refuse_change();

-- Why an exception is all right, by the person who said so. A later explanation of the same check stands over an earlier one.
CREATE TABLE money_explanations (
  workspace_id text NOT NULL REFERENCES workspaces (id),
  mode text NOT NULL CHECK (mode IN ('live', 'test')),
  id text NOT NULL,
  check_id text NOT NULL,
  note text NOT NULL,
  explained_by text NOT NULL,
  explained_at timestamptz NOT NULL,
  PRIMARY KEY (workspace_id, mode, id)
);
CREATE INDEX money_explanations_by_check ON money_explanations (workspace_id, mode, check_id);
ALTER TABLE money_explanations ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant ON money_explanations TO warg_app USING (workspace_id = warg_workspace() AND mode = warg_mode());
GRANT SELECT, INSERT ON money_explanations TO warg_app;
CREATE TRIGGER money_explanations_append_only BEFORE UPDATE OR DELETE ON money_explanations FOR EACH ROW EXECUTE FUNCTION warg_refuse_change();
CREATE TRIGGER money_explanations_no_truncate BEFORE TRUNCATE ON money_explanations FOR EACH STATEMENT EXECUTE FUNCTION warg_refuse_change();

-- Connecting a payment system decides what every money check rests on, so, like the timeout, it needs someone with no
-- limit on at least one kind of action. Answers 0, -1 for anyone else, and -2 when the system is already connected.
CREATE FUNCTION warg_connect_payments(p_id text, p_system text, p_sealed text, p_hint text, p_by text)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  w text := warg_workspace();
  m text := warg_mode();
BEGIN
  IF w IS NULL OR m IS NULL THEN
    RAISE EXCEPTION 'No workspace is set.';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM authority WHERE workspace_id = w AND person_id = p_by AND max_amount IS NULL) THEN
    RETURN -1;
  END IF;
  IF EXISTS (SELECT 1 FROM payment_connections WHERE workspace_id = w AND mode = m AND system = p_system AND revoked_at IS NULL) THEN
    RETURN -2;
  END IF;
  INSERT INTO payment_connections (workspace_id, mode, id, system, secret_sealed, hint, created_by) VALUES (w, m, p_id, p_system, p_sealed, p_hint, p_by);
  RETURN 0;
END $$;

-- Answers 0, NULL when there is no such working connection here, and -1 for someone who may not.
CREATE FUNCTION warg_disconnect_payments(p_id text, p_by text)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  w text := warg_workspace();
  m text := warg_mode();
BEGIN
  IF w IS NULL OR m IS NULL THEN
    RAISE EXCEPTION 'No workspace is set.';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM payment_connections WHERE workspace_id = w AND mode = m AND id = p_id AND revoked_at IS NULL) THEN
    RETURN NULL;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM authority WHERE workspace_id = w AND person_id = p_by AND max_amount IS NULL) THEN
    RETURN -1;
  END IF;
  UPDATE payment_connections SET revoked_at = now() WHERE workspace_id = w AND mode = m AND id = p_id;
  RETURN 0;
END $$;

-- What a payment system's delivery needs before anyone is known: whose connection this is, and the sealed secret to check
-- its signature with. Only working connections.
CREATE FUNCTION warg_payment_connection(p_id text)
RETURNS TABLE (workspace_id text, mode text, system text, secret_sealed text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT c.workspace_id, c.mode, c.system, c.secret_sealed FROM payment_connections c WHERE c.id = p_id AND c.revoked_at IS NULL
$$;

REVOKE ALL ON FUNCTION warg_connect_payments(text, text, text, text, text), warg_disconnect_payments(text, text), warg_payment_connection(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION warg_connect_payments(text, text, text, text, text), warg_disconnect_payments(text, text), warg_payment_connection(text) TO warg_app;
