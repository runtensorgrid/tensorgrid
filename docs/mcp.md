# MCP guide

TensorGrid ships a [Model Context Protocol](https://modelcontextprotocol.io) server so AI agents can read GPU prices, quote model runs and pay for them with the user's own wallet. It has **22 tools, 4 resources and 2 prompts**. It holds no wallet keys; six credit tools pay from prepaid credits with a TensorGrid API key.

- [Two ways to connect](#two-ways-to-connect)
- [Client setup](#client-setup)
- [Tools](#tools)
- [Resources and prompts](#resources-and-prompts)
- [How an agent should pay](#how-an-agent-should-pay)
- [Test it from the command line](#test-it-from-the-command-line)
- [Troubleshooting](#troubleshooting)

## Two ways to connect

| | Hosted | Local stdio |
|---|---|---|
| Endpoint | `https://mcp.tensorgrid.run/mcp` | `node mcp/dist/index.js` |
| Transport | Streamable HTTP, stateless | stdio |
| Install | None | A checkout of this repository, or `npx -y tensorgrid-mcp` once the package is published (scheduled) |
| Status | **Live** | Works from a checkout today |

Both expose the same tools. The stdio server is a thin wrapper that calls the HTTP API at `TENSORGRID_API_URL` (default: the public host).

## Client setup

### Cursor

Add to `.cursor/mcp.json` in your project, or to `~/.cursor/mcp.json` for every project:

```json
{
  "mcpServers": {
    "tensorgrid": { "url": "https://mcp.tensorgrid.run/mcp" }
  }
}
```

### Claude Code

```bash
claude mcp add --transport http tensorgrid https://mcp.tensorgrid.run/mcp
```

### Claude Desktop

Open Settings, then Connectors, then Add custom connector, and enter `https://mcp.tensorgrid.run/mcp`. To use the local stdio server instead, add this to `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "tensorgrid": {
      "command": "node",
      "args": ["/absolute/path/to/tensorgrid/mcp/dist/index.js"],
      "env": { "TENSORGRID_API_URL": "https://api.tensorgrid.run" }
    }
  }
}
```

### VS Code

`.vscode/mcp.json`:

```json
{
  "servers": {
    "tensorgrid": { "type": "http", "url": "https://mcp.tensorgrid.run/mcp" }
  }
}
```

### Any other client

Use the hosted URL with a client that supports Streamable HTTP, or run the stdio server:

```bash
npm install          # at the repository root; builds mcp/dist/
TENSORGRID_API_URL=https://api.tensorgrid.run node mcp/dist/index.js --help
```

## Tools

| Tool | What it does | Required args | Money |
|---|---|---|---|
| `get_service_status` | State of every component right now. Call it first | none | none |
| `list_gpu_prices` | GPU price ranges across clouds (weekly market price data, CC BY 4.0), paged | none | none |
| `list_gpu_offers` | Live on-demand offers, filter by GPU and max hourly price, with our rate | none | none |
| `list_models` | Model catalog with inputs and USDG prices, optional `category` | none | none |
| `get_quote` | Price and policy check for one output. Pass the model's inputs | `payer` | none, no cap effect |
| `get_quote_status` | One quote's status and checks | `quote_id` | none |
| `check_spend_policy` | The payer's spend rules, and whether an amount fits when known | `payer` | none |
| `commit_quote` | Spend cap check. Returns what to pay | `quote_id` | counts toward the cap |
| `pay_and_run` | x402 in two calls: get the 402 requirements, then send the wallet's payment proof | none | the user's wallet pays |
| `submit_payment` | Send an EIP-3009 signature for a committed quote and run the job | none | the user's wallet pays |
| `verify_payment` | Check an EIP-3009 signature against a quote without moving money | `authorization`, `signature` | none |
| `get_job` | Job status, steps and output of one of your runs | `job_id` (plus `exp`, `sig` from the run's signed `links.job_url` without an API key) | API key or signed link |
| `get_receipt` | Receipt fields, recomputed keccak256 leaf, and anchor | `job_id` (plus `exp`, `sig` without an API key) | API key or signed link |
| `list_receipts` | Your own receipts, newest first (receipts are private) | none | API key |
| `check_token_holder` | Token balance and cashback tier (0 to 3) of any wallet on Robinhood Chain (read only) | `address` | none |
| `get_credit_balance` | Credit balance of the API key's account, with the token holder status and cashback tier of its wallet | API key | none |
| `run_with_credits` | Run a model paid from prepaid credits | `model`, API key | credits |
| `list_my_jobs` | Jobs paid by the key's wallet | API key | none |
| `rent_gpu_with_credits` | Rent a GPU billed per second from credits | offer, `ssh_public_key`, API key | credits |
| `get_gpu_rental` | Rental state, SSH and Jupyter details, meter | `job_id`, API key | none |
| `stop_gpu_rental` | Stop a rental and settle the hold | `job_id`, API key | credits (settles) |
| `keepalive_gpu_rental` | Keep a rental with an idle stop running (hosted server) | `job_id`, API key | none |

Credit tools need a TensorGrid API key: create one in the app under Account, API keys. Hosted server: add `"headers": {"Authorization": "Bearer tgk_..."}` to the server entry. Local server: set `TENSORGRID_API_KEY`. Each key has a daily spend cap and can be switched off at any time.

Runs are private. The hosted MCP takes `exp` and `sig` on `get_job` and `get_receipt`. The stdio server in this repository reads runs with `TENSORGRID_API_KEY` (the key of the wallet that paid); it does not take `exp` and `sig` yet.

Read-only tools carry the MCP `readOnlyHint` annotation, so clients can auto-approve them and ask the user before the others.

## Resources and prompts

| Resource | Content |
|---|---|
| `tensorgrid://status` | Same as `GET /api/v1/status` |
| `tensorgrid://models` | The model catalog |
| `tensorgrid://openapi` | The OpenAPI 3.1 spec |
| `tensorgrid://x402` | x402 discovery document |

| Prompt | Arguments | What it does |
|---|---|---|
| `generate_image_paid` | `prompt`, `payer` | Walks an agent through a paid image: status, quote, **user OK**, commit, pay with the user's wallet, result and receipt |
| `compare_gpu_prices` | `gpu` | Price ranges for one GPU across clouds, plus live offers |

## How an agent should pay

1. `get_service_status`. If paid runs are not open, tell the user and stop. Do not retry in a loop.
2. `get_quote` with the user's wallet as `payer`. Show the price in USDG.
3. **Ask the user before spending.** Never commit or pay without an explicit OK.
4. `pay_and_run` (step 1) to get the requirements, or `commit_quote` then pay.
5. Have the **user's wallet** sign `typed_data` (EIP-3009, scheme `exact`). Our relayer sends it and pays the gas. Do not send a plain USDG transfer: the hosted service does not accept a transfer `tx_hash` as payment for a run (`transfer_proof_not_accepted`). Or pay from prepaid credits with an API key. The MCP server never sees a private key.
6. `pay_and_run` (step 2) or `submit_payment` with the proof and an `idempotency_key`. Reuse the same key on retries so a retry never makes a second job.
7. `get_receipt` and show the result.

The same rules, written for agents, are served at [`/skill.md`](https://api.tensorgrid.run/skill.md).

## Test it from the command line

List the tools on the hosted server with plain JSON-RPC:

```bash
curl -s -X POST https://mcp.tensorgrid.run/mcp \
  -H 'content-type: application/json' -H 'accept: application/json, text/event-stream' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}' | jq -r '.result.tools[].name'
```

Call a tool:

```bash
curl -s -X POST https://mcp.tensorgrid.run/mcp \
  -H 'content-type: application/json' -H 'accept: application/json, text/event-stream' \
  -d '{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"list_models","arguments":{"category":"video"}}}' \
  | jq -r '.result.content[0].text' | jq -r '.models[].id'
```

Or open it in the official inspector:

```bash
npx @modelcontextprotocol/inspector
```

Then choose Streamable HTTP and enter the `/mcp` URL.

## Troubleshooting

| Symptom | Cause and fix |
|---|---|
| `406` or an error about `Accept` | Send `accept: application/json, text/event-stream` |
| JSON-RPC `-32700` | The body is not valid JSON |
| A paid tool returns `runs_opening_soon` | Paid runs are switched off on that host (they are operational on the public host). Nothing was charged |
| `rate_limited` | Wait `retry_after_s`. The MCP endpoint shares the API's rate limits |
| Local stdio server talks to the wrong host | Set `TENSORGRID_API_URL` |

Package details for the stdio server: [mcp/README.md](../mcp/README.md).
