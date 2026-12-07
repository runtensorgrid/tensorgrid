# tensorgrid-mcp

MCP server for [TensorGrid](https://docs.tensorgrid.run): multi-cloud GPU prices, and pay-per-output AI paid in USDG on Robinhood Chain (chain id 4663) over x402. The payer's policy and spend cap are checked before any payment is asked for.

**This server holds no wallet keys.** x402 payments are signed or sent by the user's own wallet; the tools return what to sign and check the result. Six credit tools (`get_credit_balance`, `run_with_credits`, `list_my_jobs`, `rent_gpu_with_credits`, `get_gpu_rental`, `stop_gpu_rental`) use a TensorGrid API key: set `TENSORGRID_API_KEY=tgk_...` for stdio, or add `"headers": {"Authorization": "Bearer tgk_..."}` to the hosted entry. `get_gpu_rental` and `stop_gpu_rental` also cover GPUs this wallet paid over x402; a GPU that never becomes ready is refunded in full into account credits.

- 29 tools on the hosted server (`keepalive_gpu_rental` and `check_token_holder` are hosted only for now; this package has the other 27, including the QGrid tools `list_quantum_presets` and `run_quantum_circuit`, the random draw tools `quote_random_draw`, `random_draw` and `verify_random_draw`, and the auto-route tools `quote_route` and `route_job`), 4 resources, 2 prompts
- stdio transport, a thin client of the TensorGrid HTTP API
- Node.js 20 or newer, MIT licensed, on npm as [`tensorgrid-mcp`](https://www.npmjs.com/package/tensorgrid-mcp)

## Install and run

The hosted server needs no install. Add it to any MCP client that supports Streamable HTTP:

```json
{ "mcpServers": { "tensorgrid": { "url": "https://mcp.tensorgrid.run/mcp" } } }
```

From npm (stdio), no checkout needed. Requires Node.js 20 or newer:

```json
{ "mcpServers": { "tensorgrid": { "command": "npx", "args": ["-y", "tensorgrid-mcp"] } } }
```

```bash
npx -y tensorgrid-mcp --help      # lists the tools
npx -y tensorgrid-mcp --version   # prints the version
```

The same server is published under three names, so any of them works: [`tensorgrid-mcp`](https://www.npmjs.com/package/tensorgrid-mcp), [`tensorgrid`](https://www.npmjs.com/package/tensorgrid) and [`@tensorgrid/mcp`](https://www.npmjs.com/package/@tensorgrid/mcp). Use `"args": ["-y", "tensorgrid"]` or `"args": ["-y", "@tensorgrid/mcp"]` for the other two. Only these three names are ours; anything else is not published by TensorGrid.

Local stdio from a checkout of the repository:

```bash
npm install                 # at the repository root; installs and builds mcp/dist/
node mcp/dist/index.js --help
```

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

| Environment variable | Default | Description |
|---|---|---|
| `TENSORGRID_API_URL` | `https://api.tensorgrid.run` | TensorGrid API base URL |

`node mcp/dist/index.js --help` lists the tools. `--version` prints the version. The source is TypeScript in [`src/`](https://github.com/runtensorgrid/tensorgrid/tree/main/mcp/src).

## Tools

To use a local image with `run_with_credits` or `get_quote`, upload it first with `POST /api/v1/uploads` (API key, multipart field `file`) and pass the returned `url` as `image_url`. Uploads are deleted after 24 hours. The tools themselves take a public https URL, not a raw file.

| Tool | What it does | Money |
|---|---|---|
| `get_service_status` | The state of each part right now. Call it first | none |
| `list_gpu_prices` | GPU price ranges across clouds (weekly market price data, CC BY 4.0), paged | none |
| `list_gpu_offers` | Live on-demand GPU offers, filter by GPU and max price, paged, with our rate | none |
| `list_models` | Model catalog (27 models, optional category filter, including `text` and `quantum`) with inputs and USDG prices | none |
| `get_quote` | Price and policy check for one output. Pass the model's inputs (prompt, text, image_url, ...) | none, no cap effect |
| `get_quote_status` | One quote's status and checks | none |
| `check_spend_policy` | Payer's spend rules, and whether an amount fits where known | none |
| `commit_quote` | Payment guard (spend cap) check. Returns what to pay | checks the cap; counts only once paid |
| `pay_and_run` | x402 in two calls: get the 402 requirements, then send the wallet's payment proof | the user's wallet pays |
| `submit_payment` | Send an EIP-3009 signature (`authorization` and `signature`) for a committed quote, run the job. A plain `tx_hash` is not accepted | the user's wallet pays |
| `verify_payment` | Check a EIP-3009 signature against a quote without moving money | none |
| `get_job` | Job status, steps and output (API key, or the signed `exp` and `sig` from the run's job link) | API key or signed link |
| `get_receipt` | Receipt fields, keccak256 leaf (recomputed) and anchor (API key, or signed `exp` and `sig`) | API key or signed link |
| `get_credit_balance` | Prepaid credit balance of the API key's account and the wallet's holder tier | API key |
| `run_with_credits` | Run one model and pay from prepaid credits in one call. A failed run is not charged | API key (spends credits) |
| `list_my_jobs` | Jobs and receipts paid by the key's account, newest first | API key |
| `rent_gpu_with_credits` | Start a GPU from `list_gpu_offers`, paid per second from credits. A GPU that fails to start is refunded in full | API key (spends credits) |
| `get_gpu_rental` | State, SSH and Jupyter details and live meter of one rental (credits or x402) | API key |
| `stop_gpu_rental` | Stop a rental now: used seconds are charged, the rest goes back to the balance | API key |
| `list_receipts` | Your own receipts, newest first (receipts are private) | API key |
| `list_quantum_presets` | QGrid tools and presets with prices and limits, for IBM Quantum hardware | none |
| `run_quantum_circuit` | Run a QGrid preset or OpenQASM 2 circuit on IBM Quantum hardware (queued job, poll `get_job`; no free trial on hardware), or preview it for free with `dry_run` | the user's wallet (x402) or API key |
| `quote_random_draw` | Free price and request hash for a random draw (pick, shuffle, dice, coin) | none |
| `random_draw` | Run a random draw on IBM Quantum hardware (default) or the simulator. Hardware draws return `queued`; poll `get_job` | wallet (x402) or API key |
| `verify_random_draw` | Public verify view of a draw by its receipt hash: request, bits, mapping, outcome, checks | none |
| `quote_route` | Auto-route: compare the targets that fit a job and your limits, with exact prices and reasons | none |
| `route_job` | Auto-route, then run the chosen target (GPU rentals are not started here) | wallet (x402) or API key |

Resources: `tensorgrid://status`, `tensorgrid://models`, `tensorgrid://openapi`, `tensorgrid://x402`.

Prompts: `generate_image_paid` (asks the user before committing or paying), `compare_gpu_prices`.

## Rules for agents

- Always ask the user before `commit_quote`, `pay_and_run` or `submit_payment`.
- Never ask for a private key or seed phrase. The user's wallet signs.
- Pass `idempotency_key` on `pay_and_run` (step 2) and `submit_payment`, and reuse it on retries, so a retry never makes a second job.
- If `get_service_status` says paid runs (`output`) are not `operational`, tell the user and stop.

## Status

Paid AI runs are operational with signed `exact` (EIP-3009) payments and prepaid credits; a plain transfer `tx_hash` is not accepted for runs. GPU rentals from credits are operational, and the hosted `keepalive_gpu_rental` keeps a rental with an idle stop running. `get_service_status` always reports the current state of each part; the status page is [status.tensorgrid.run](https://status.tensorgrid.run).

## Links

- MCP guide: [docs/mcp.md](https://github.com/runtensorgrid/tensorgrid/blob/main/docs/mcp.md)
- API docs: [docs.tensorgrid.run](https://docs.tensorgrid.run)
- Status: [status.tensorgrid.run](https://status.tensorgrid.run)
- X: [@runtensorgrid](https://x.com/runtensorgrid)
- GitHub: [runtensorgrid](https://github.com/runtensorgrid)

## License

MIT
