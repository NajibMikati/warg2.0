-- How many contact forms an address sent this hour, by a hash of the address so no one's IP is kept. Per hour, not per
-- second like rate_buckets, because a form a person fills in has no reason to arrive quickly.
CREATE TABLE lead_rate (
  ip_hash text NOT NULL,
  hour bigint NOT NULL,
  count integer NOT NULL,
  PRIMARY KEY (ip_hash, hour)
);
REVOKE ALL ON lead_rate FROM PUBLIC;

CREATE FUNCTION warg_lead_rate_hit(p_ip_hash text)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  this_hour bigint := floor(extract(epoch FROM clock_timestamp()) / 3600);
  hits integer;
BEGIN
  INSERT INTO lead_rate AS l (ip_hash, hour, count) VALUES (p_ip_hash, this_hour, 1)
  ON CONFLICT (ip_hash, hour) DO UPDATE SET count = l.count + 1
  RETURNING l.count INTO hits;
  IF random() < 0.01 THEN
    DELETE FROM lead_rate WHERE hour < this_hour - 1;
  END IF;
  RETURN hits;
END $$;
REVOKE ALL ON FUNCTION warg_lead_rate_hit(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION warg_lead_rate_hit(text) TO warg_app;
