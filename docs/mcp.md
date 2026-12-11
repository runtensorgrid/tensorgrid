# MCP guide

TensorGrid ships a [Model Context Protocol](https://modelcontextprotocol.io) server so AI agents can read GPU prices, quote model runs and pay for them with the user's own wallet. It has **33 tools (the same on the hosted server and in the stdio package), 4 resources and 2 prompts**, and it holds no keys.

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
| Endpoint | `https://mcp.tensorgrid.run/mcp` | `npx -y tensorgrid-mcp` |
| Transport | Streamable HTTP, stateless | stdio |
| Install | None | `npx -y tensorgrid-mcp` ([npm](https://www.npmjs.com/package/tensorgrid-mcp), Node.js 20 or newer), or a checkout of this repository |
| Status | **Live**, version 0.19.14 | **Live** on npm, version 0.19.14 |

The same package is also published as [`tensorgrid`](https://www.npmjs.com/package/tensorgrid) and [`@tensorgrid/mcp`](https://www.npmjs.com/package/@tensorgrid/mcp); all three run the same server. These three names are the only npm packages TensorGrid publishes.

The hosted server and the stdio package both have 33 tools, including the four Strike tools (`place_gpu_bid`, `get_gpu_bid`, `list_gpu_bids`, `cancel_gpu_bid`). The stdio server is a thin wrapper that calls the HTTP API at `TENSORGRID_API_URL` (default: the public host).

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
      "command": "npx",
      "args": ["-y", "tensorgrid-mcp"],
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

Use the hosted URL with a client that supports Streamable HTTP, or run the stdio server from npm:

```bash
TENSORGRID_API_URL=https://api.tensorgrid.run npx -y tensorgrid-mcp --help
```

From a checkout of this repository instead: `npm install` at the root, then `node mcp/dist/index.js --help`.

## Tools

To use a local image, upload it first with `POST /api/v1/uploads` (API key, multipart field `file`) and pass the returned `url` as `image_url`. Uploads are deleted after 24 hours. The MCP tools themselves take a public https URL, not a raw file.

| Tool | What it does | Required args | Money |
|---|---|---|---|
| `get_service_status` | State of every component right now. Call it first | none | none |
| `list_gpu_prices` | GPU price ranges across clouds (weekly market price data, CC BY 4.0), paged | none | none |
| `list_gpu_offers` | Live on-demand offers, filter by GPU and max hourly price. Each offer has VRAM, chip generation and compute class (a vendor spec rating, not a benchmark). Listing only | none | none |
| `list_models` | Model catalog with inputs and USDG prices, optional `category` | none | none |
| `get_quote` | Price and policy check for one output. Pass the model's inputs | `payer` | none, no cap effect |
| `get_quote_status` | One quote's status and checks | `quote_id` | none |
| `check_spend_policy` | The payer's spend rules, and whether an amount fits when known | `payer` | none |
| `commit_quote` | Spend cap check. Returns what to pay | `quote_id` | checks the cap; counts only once paid |
| `pay_and_run` | x402 in two calls: get the 402 requirements (the price alone if you name no payer), then send the wallet's payment proof | none | the user's wallet pays |
| `submit_payment` | Send an EIP-3009 signature (`authorization` and `signature`) for a committed quote and run the job. A plain transfer `tx_hash` is not accepted | none | the user's wallet pays |
| `verify_payment` | Check an EIP-3009 signature against a quote without moving money | `authorization`, `signature` | none |
| `get_job` | Job status, steps and output of one of your runs | `job_id` (plus `exp`, `sig` from the run's signed `links.job_url` without an API key) | API key or signed link |
| `get_receipt` | Receipt fields, recomputed keccak256 leaf, and anchor | `job_id` (plus `exp`, `sig` without an API key) | API key or signed link |
| `list_receipts` | Your own receipts, newest first (receipts are private). Optional `sigil_memory` keeps only receipts saved with that Sigil pointer | none | API key |
| `check_token_holder` | Token balance and cashback tier (0 to 3) of any wallet on Robinhood Chain (read only) | `address` | none |
| `get_credit_balance` | Prepaid USDG credit balance of the API key's account: available, held by running jobs, totals, and the wallet's holder tier | none | API key |
| `run_with_credits` | Run one model and pay from prepaid credits in one call (quote, checks, hold, run, charge). A failed run is not charged | `model` | API key (spends credits) |
| `list_my_jobs` | Jobs and receipts paid by the API key's account (credits or x402), newest first | none | API key |
| `rent_gpu_with_credits` | Start a GPU from `list_gpu_offers`, paid per second from credits, with `max_minutes` and an optional `idle_stop_minutes`. A GPU that fails to start is refunded in full | `instance_type`, `cloud`, `region`, `ssh_public_key` | API key (spends credits) |
| `get_gpu_rental` | State, SSH and Jupyter details and the live per-second meter of one rental, from credits or paid over x402 | `job_id` | API key |
| `keepalive_gpu_rental` | Reset the inactivity timer of a credit rental started with `idle_stop_minutes`. | `job_id` | API key |
| `stop_gpu_rental` | Stop a rental now: the used seconds are charged and the rest goes back to the balance | `job_id` | API key |
| `place_gpu_bid` | Place a Strike, a standing GPU order paid from credits: holds max per hour times duration, fills at the live lowest matching offer at or under the max. One GPU per order | `gpu` (exact name), `min_vram_gb`, `min_compute_class`, `duration_minutes`, `max_usdg_per_hour`, `ssh_public_key` and more | API key (spends credits) |
| `get_gpu_bid` | One Strike: status, hold, why it waits, fill, settlement and receipt | `bid_id` | API key |
| `list_gpu_bids` | Your Strike orders, newest first | `status`, `limit`, `cursor` | API key |
| `cancel_gpu_bid` | Cancel an open Strike and release the whole hold. Charges nothing | `bid_id` | API key |
| `list_quantum_presets` | QGrid tools and presets, including IBM Quantum hardware prices (estimates), plus whether hardware is configured | none | none |
| `run_quantum_circuit` | Run a QGrid preset (`bell`, `ghz`, `grover`, `qrandom`, `teleport`, `bv`, `dj`, `qdraw`, `optimize`, `energy`, `entangle`) or OpenQASM 2 (`custom`). Default `target` is hardware, which uses the matching IBM Quantum catalog model. `dry_run: true` previews for free. Hardware jobs return `queued`; poll `get_job`. No silent fallback | `preset` | the user's wallet (x402) or credits (API key). Default target is hardware |
| `quote_random_draw` | Free price and request hash for a random draw (pick, shuffle, dice, coin) | `mode`, plus `items` or `min` and `max` | none |
| `random_draw` | Run a random draw on IBM Quantum hardware (default) or the simulator. Hardware draws return `queued`; poll `get_job` | `mode`, plus `items` or `min` and `max` | wallet (x402) or API key |
| `verify_random_draw` | Public verify view of a draw by its receipt hash: request, bits, mapping, outcome, checks | `leaf` | none |
| `quote_route` | Auto-route: compare the targets that fit a job and your limits, with exact prices and reasons | `job` | none |
| `route_job` | Auto-route, then run the chosen target | `job` | wallet (x402) or API key |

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
5. Have the **user's wallet** sign `typed_data` (EIP-3009, scheme `exact`). Do not send a plain USDG transfer: the hosted service does not accept a transfer `tx_hash` as payment for a run. Without a signing wallet, use credits (`run_with_credits`). The MCP server never sees a private key.
6. `pay_and_run` (step 2) or `submit_payment` with the proof and an `idempotency_key`. Reuse the same key on retries so a retry never makes a second job.
7. `get_receipt` and show the result.

Optional: if your agent pins its memory in Sigil (`pin_memory`), pass the pointer as `sigil_memory` to `get_quote`, `pay_and_run`, `run_with_credits`, `run_quantum_circuit`, `random_draw`, `route_job` or `rent_gpu_with_credits`. It must be exactly what `pin_memory` returns: `sigil://<host>[:<port>]/<folder>@<version>#sha256:<64 hex>` (host: lowercase hostname, IPv4 address or bracketed IPv6 address, with an optional port 1 to 65535, folder 8 to 64 characters of `A-Z a-z 0-9 _ -`, version digits only without leading zeros, at most 300 characters). Spaces and line breaks around the pointer are removed first. Omitted, `null` or an empty string means no pointer. Any other invalid value is refused before anything is charged. The tool schema has the same `pattern` and `maxLength`, so MCP clients reject a bad pointer before calling the API: the client answers with its own schema error (JSON-RPC `-32602`) and no request reaches TensorGrid. A pointer that gets past the schema, or is sent over HTTP, gets `400 bad_sigil_memory` from the API. It is saved on the receipt and included in the receipt hash. A quote keeps the pointer it was made with: in the two-step tools you may repeat it on the paid step, leaving it out keeps the quote's pointer, and a different one returns `400 sigil_memory_mismatch` with nothing charged. A GPU rental paid from credits has no anchored receipt, so its pointer is saved on the rental record only. After a rollback, `list_receipts` with the same `sigil_memory` (or `list_my_jobs`) shows which jobs were already paid. TensorGrid does not contact Sigil.

- Optional market data jobs (0.19.11, live on the hosted API; off by default when self-hosting): name `strategy-backtest` or `market-scan` as the model in get_quote, pay_and_run or run_with_credits. Inputs for a backtest: `strategy`, `markets` (1 to 3), optional `days`, `capital`, `max_position_pct`, `stop_loss_pct`, `venue`, `compact`, `rules`. A scan needs no inputs. Opt-in only: quote_route and route_job never pick them unless `job.models` lists the id. Computed by an outside market data provider (Zolva). No new tools (29 on the hosted server, 27 in the npm package).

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
| A paid tool returns `runs_opening_soon` | Paid runs are not open on that host yet. Nothing was charged |
| A credit tool says an API key is needed | Add `Authorization: Bearer tgk_...` to the hosted connection, or set `TENSORGRID_API_KEY` for stdio. Create a key on the account page |
| `rate_limited` | Wait `retry_after_s`. The MCP endpoint shares the API's rate limits |
| Local stdio server talks to the wrong host | Set `TENSORGRID_API_URL` |

Package details for the stdio server: [mcp/README.md](../mcp/README.md).
