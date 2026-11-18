-- Shadow without code: Warg as an MCP server in front of the agent's own. Additive only.
-- One proxy per workflow: the upstream MCP server Warg forwards to, the headers it sends there (sealed with
-- server/core/secret-box.ts, bound to the workflow's id, because they usually hold the upstream's credentials), and the
-- tools named as reads or writes. A tool named in neither list is a write unless the upstream declares it read-only.
CREATE TABLE mcp_proxies (
  workspace_id text NOT NULL,
  mode text NOT NULL,
  task_id text NOT NULL,
  upstream_url text NOT NULL,
  sealed_headers text,
  -- The last characters of each header's value, so a person can tell which credential is in place without reading it.
  header_hints jsonb NOT NULL DEFAULT '{}',
  reads jsonb NOT NULL DEFAULT '[]',
  writes jsonb NOT NULL DEFAULT '[]',
  updated_by text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (workspace_id, mode, task_id),
  FOREIGN KEY (workspace_id, mode, task_id) REFERENCES tasks (workspace_id, mode, id)
);
ALTER TABLE mcp_proxies ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant ON mcp_proxies TO warg_app USING (workspace_id = warg_workspace() AND mode = warg_mode());
GRANT SELECT, INSERT, UPDATE ON mcp_proxies TO warg_app;
