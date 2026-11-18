# MCP server

Give an agent Warg as a tool it must call before acting.

For agents built on the Model Context Protocol, Warg's MCP server exposes one tool, `check_action`, with the same inputs and outputs as the API.

MCP config

```
{
  "mcpServers": {
    "warg": {
      "command": "npx",
      "args": ["-y", "@trywarg/mcp"],
      "env": { "WARG_API_KEY": "wk_live_..." }
    }
  }
}
```

## Tools it exposes

| Tool | Does |
| --- | --- |
| `check_action` | Asks Warg about an action and returns the outcome. |
| `get_decision` | Reads the decision on an action sent to a person. |

## What the server must not do

An agent holding its own tool could skip it, so an MCP server only works as a control if the agent has no other route to the action. Give the agent's real credentials to the tool that acts, not to the model. That design is why this page is planned and not built.
