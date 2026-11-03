-- The contact form runs before anyone is signed in, as the API's restricted login, which has no access to leads. This is
-- the one thing it may do with them: add one. It still cannot read them.
CREATE FUNCTION warg_add_lead(p_id text, p_name text, p_email text, p_company text, p_agents text, p_message text, p_source text)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  INSERT INTO leads (id, name, email, company, agents, message, source) VALUES (p_id, p_name, p_email, p_company, p_agents, p_message, p_source);
$$;
REVOKE ALL ON FUNCTION warg_add_lead(text, text, text, text, text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION warg_add_lead(text, text, text, text, text, text, text) TO warg_app;
