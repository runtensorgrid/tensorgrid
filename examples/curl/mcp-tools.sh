#!/bin/sh
# List the hosted MCP server's tools over plain HTTP. Needs curl and jq.
set -eu
M="${TENSORGRID_MCP_URL:-https://mcp.tensorgrid.run/mcp}"
curl -s -X POST "$M" \
  -H 'content-type: application/json' -H 'accept: application/json, text/event-stream' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}' | jq -r '.result.tools[].name'
