<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/runtensorgrid/tensorgrid/main/.github/assets/banner-dark.png">
    <img alt="TensorGrid: GPU prices across clouds. AI outputs, paid per call." src="https://raw.githubusercontent.com/runtensorgrid/tensorgrid/main/.github/assets/banner-light.png" width="720">
  </picture>
</p>

<p align="center">
  <a href="https://tensorgrid.run">Website</a>
  ·
  <a href="https://app.tensorgrid.run">App</a>
  ·
  <a href="https://docs.tensorgrid.run">Docs</a>
  ·
  <a href="https://status.tensorgrid.run">Status</a>
  ·
  <a href="https://api.tensorgrid.run/openapi.json">OpenAPI</a>
  ·
  <a href="https://x.com/runtensorgrid">X</a>
</p>

# TensorGrid

TensorGrid compares GPU prices across clouds, rents GPUs, and sells AI outputs (images, video, speech, text, 3D, quantum jobs) priced per output. You pay in USDG, the dollar stablecoin, on Robinhood Chain (chain 4663), in one of two ways. Over the [x402](https://x402.org) HTTP payment protocol, you ask for a price, your own wallet signs the payment, and the output comes back with a receipt. It works straight from your own wallet. Or you sign in with your wallet once, add USDG as prepaid credits, and call the API with an API key. Both paths run the same spend cap and checks, and both give a receipt.

Amazon Ergo 1.0 is available on TensorGrid. It is a text model (`amazon-ergo-1-0`) with a fixed price per job: 0.018023 USDG at the 4,096 token output cap and 0.03154 USDG at 8,192. Prompts can be up to 3,000 characters, an empty answer returns its amount to credits, and the real token use is written on the receipt. It is one of 27 models in 9 categories (Text, Image generation, Image editing, Upscale and cutout, Video, Speech, music and sound, Speech to text, 3D, and QGrid quantum). See [Models and pricing](https://github.com/runtensorgrid/tensorgrid/blob/main/docs/models-and-pricing.md#text-models).

QGrid (category `quantum`) is the quantum layer of TensorGrid: quantum compute for AI agents, on real IBM Quantum hardware, with the QGrid quantum simulator for instant, low-cost runs (simulator jobs are paid per job). Receipt onchain. Six catalog models (`qflip-hw`, `qgrid-qpu`, `qgrid-qdraw-hw`, `qgrid-optimize-hw`, `qgrid-energy-hw`, `qgrid-entangle-hw`) run on a real IBM QPU: jobs return `queued`, you poll `get_job`, and the receipt names the device, the IBM job id and the QPU seconds. Priced at 1.76 USDG per QPU second: you get a quote for the exact job from its circuits and shots before you pay, only the QPU seconds used are charged, and the unused balance goes back to your credits. Every job runs on the IBM QPU it was quoted for, and a failed or timed-out job returns its amount to credits. In the Playground Lab, a free preview runs in your browser before you pay: step through any circuit gate by gate with a Bloch sphere per qubit, build circuits from templates or by clicking gates onto wires, follow a paid job on a tracker with the actual times, and compare ideal chances with the hardware counts. QFlip (`qflip-hw`) is an entangled decision: a fair draw between two options for raffles, giveaways, matchups and agent yes/no or A/B choices. More tools run as Lab presets on `qgrid-qpu` (including your own OpenQASM 2 circuit, up to 8 qubits, 64 gates and 1,024 shots) and as application models. The receipt hash commits to backend, qubits, shots, circuit hash and result, so anyone can recompute it.

This repository has what you need to use TensorGrid from your code or your AI agent: the MCP server, examples, docs and the OpenAPI spec.

**$TGRD** contract (Robinhood Chain): [`0x9aa68a205954083361669187e79809b459658c14`](https://robinhoodchain.blockscout.com/token/0x9aa68a205954083361669187e79809b459658c14)

| What | Address |
|---|---|
| Website | [tensorgrid.run](https://tensorgrid.run) |
| Web app | [app.tensorgrid.run](https://app.tensorgrid.run) |
| REST API | `https://api.tensorgrid.run` |
| MCP server (Streamable HTTP) | `https://mcp.tensorgrid.run/mcp` ([Glama connector](https://glama.ai/mcp/connectors/run.tensorgrid/mcp)) |
| Docs | [docs.tensorgrid.run](https://docs.tensorgrid.run) |
| Status page | [status.tensorgrid.run](https://status.tensorgrid.run) |

## Quickstart

Try it right away, free and open:

```bash
# What is live right now
curl -s https://api.tensorgrid.run/api/v1/status

# H100 hourly price range across clouds
curl -s "https://api.tensorgrid.run/api/v1/gpus?q=h100&limit=1"

# Exact USDG price for one FLUX image
curl -s -X POST https://api.tensorgrid.run/api/v1/price \
  -H "content-type: application/json" \
  -d '{"model":"flux-schnell","prompt":"a GPU on a desk"}'
```

## Add TensorGrid to your agent

Cursor, in `.cursor/mcp.json`:

```json
{
  "mcpServers": {
    "tensorgrid": { "url": "https://mcp.tensorgrid.run/mcp" }
  }
}
```

Claude Code:

```bash
claude mcp add --transport http tensorgrid https://mcp.tensorgrid.run/mcp
```

Clients that start a local server can run it straight from npm: `npx -y tensorgrid-mcp` ([npm](https://www.npmjs.com/package/tensorgrid-mcp)), with `{ "command": "npx", "args": ["-y", "tensorgrid-mcp"] }` in the client config. Also published as `tensorgrid` and `@tensorgrid/mcp`. More: see [`mcp/`](https://github.com/runtensorgrid/tensorgrid/blob/main/mcp/) and [`examples/mcp-config/`](https://github.com/runtensorgrid/tensorgrid/blob/main/examples/mcp-config/). VS Code and more are in the [MCP guide](https://github.com/runtensorgrid/tensorgrid/blob/main/docs/mcp.md).

The MCP server has 60 tools, such as GPU prices, live GPU offers, CPU machines, bookings, the model catalog, quotes, spend checks, payments, prepaid credits, quantum random draws and auto-route. Your private key stays in your own wallet: your wallet signs x402 payments, and an optional API key pays from your credits.

### Plugin for Grok Bot and Cursor

This repository is also a plugin for Grok Bot and Cursor. The manifest is [`.cursor-plugin/plugin.json`](.cursor-plugin/plugin.json), and [`mcp.json`](mcp.json) connects to the hosted TensorGrid MCP server at `https://mcp.tensorgrid.run/mcp`.

- In Grok Bot, open **Settings**, then **Plugins**, and add TensorGrid.
- In Cursor, open **Settings**, then **Plugins**, and add TensorGrid.

Read and price tools work as soon as the plugin is connected. Paid GPU rentals and AI or quantum jobs return an x402 payment request with the exact price, and the user's own wallet signs the payment. Paid jobs return a receipt that is anchored on Robinhood Chain. For prepaid credits, add a TensorGrid API key as the header `Authorization: Bearer tgk_...` on the connection. Create a key at [app.tensorgrid.run/account/keys](https://app.tensorgrid.run/account/keys).

It is listed in the official MCP Registry as `run.tensorgrid/mcp`. A skill file for agents is in [`skills/tensorgrid/SKILL.md`](skills/tensorgrid/SKILL.md), and the same text is served at [`api.tensorgrid.run/skill.md`](https://api.tensorgrid.run/skill.md).

## Examples

```bash
git clone https://github.com/runtensorgrid/tensorgrid.git && cd tensorgrid
npm install
npm run example:quickstart    # status, GPU prices, models, a price and a quote
npm run example:mcp-tools     # list the hosted MCP tools and call one
```

Every example in TypeScript, curl and Python is listed in [`examples/`](https://github.com/runtensorgrid/tensorgrid/blob/main/examples/README.md), including a payment client that signs `exact` payments. To pay for compute with Robinhood Chain Stock Tokens through Raeto Settle, see [`examples/stock-token-compute/`](https://github.com/runtensorgrid/tensorgrid/blob/main/examples/stock-token-compute/).

## How paying works

1. `POST /api/v1/x402/{model}` with your wallet address answers `402 Payment Required` with the price in USDG, who to pay and a quote that expires.
2. Your wallet signs an EIP-3009 authorization (`exact`) and our relayer pays the gas, or you pay from prepaid credits with an API key. A run is paid with the signed `exact` payment or from prepaid credits. A plain USDG transfer tx hash adds credits to your account.
3. Send the same request again with the `X-PAYMENT` header (x402 v1) or the `PAYMENT-SIGNATURE` header (x402 v2). TensorGrid checks the payment on chain, runs the job once and returns the output with a receipt.

Every 402 has the v1 JSON body and the v2 `PAYMENT-REQUIRED` header (CAIP-2 `eip155:4663`; the v1 body also uses the CAIP-2 id for chain 4663). A call sent before signing gets the price; a standard client can sign and resend the same request and the signer becomes the payer.

The payment examples read **your own wallet key** from the `PRIVATE_KEY` environment variable. It stays on your machine and is used only to sign, locally. Use a wallet that holds only what you want to spend. The full flow is in the [x402 guide](https://github.com/runtensorgrid/tensorgrid/blob/main/docs/x402.md).

## Prepaid credits and API keys

Sign in with your wallet (one signed message, gas free), send USDG once, and pay from the balance. Every run is held, charged when the output is ready and released if it fails. An API key spends your credits within a daily cap, with an off switch:

```bash
curl https://api.tensorgrid.run/api/v1/account/runs \
  -H "authorization: Bearer $TENSORGRID_API_KEY" \
  -H "content-type: application/json" \
  -d '{"model":"flux-schnell","prompt":"a red cube on a white table"}'
```

Details: [Accounts and credits](https://github.com/runtensorgrid/tensorgrid/blob/main/docs/api-reference.md#accounts-and-credits).

## Strike: a standing GPU order

A Strike waits for a price. You set the most you will pay per hour and how long the GPU should run. TensorGrid holds that maximum times the duration from your prepaid credits, checks the live offers about every 30 seconds and starts the lowest matching offer at or under your maximum. You pay the offer rate at fill time, up to your maximum, billing is per second from the moment the machine is ready, and the unused part of the hold comes back. Cancel any time before a fill and the whole hold goes back to your credits.

```bash
curl -s -X POST https://api.tensorgrid.run/api/v1/account/gpu/bids \
  -H "Authorization: Bearer $TENSORGRID_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"gpu":"A4000","duration_minutes":30,"max_usdg_per_hour":"0.30","ssh_public_key":"ssh-ed25519 AAAA... you@laptop"}'
```

Strike is paid from prepaid credits, takes one GPU per order and fills offers under the general hourly cap. A few top GPU types are rented directly, one GPU per rental. MCP tools: `place_gpu_bid`, `get_gpu_bid`, `list_gpu_bids`, `cancel_gpu_bid`. Guide: [docs/STRIKE.md](docs/STRIKE.md).

## Status

`GET /api/v1/status` always shows the current state. As of version 0.23.4:

| Part | State |
|---|---|
| GPU price ranges across clouds (weekly market price data, CC BY 4.0) | Operational |
| Live on-demand GPU offers, with our USDG price per hour, VRAM, chip generation and compute class (a vendor spec rating) | Operational |
| Model catalog, price previews and quotes | Operational |
| Spend cap checked before any payment | Operational |
| x402 payment requirements and EIP-3009 signature check | Operational |
| Hosted MCP server, 60 tools | Operational |
| Wallet Spend Guard: optional per-wallet limits per hour, per day, per run and on concurrent jobs, product limits, and pause, checked before any charge | Operational |
| Pons creator fees: creators of Pons v3 tokens turn USDG creator fees into TensorGrid credits ([docs](https://docs.tensorgrid.run/#pay-pons), [integration page](https://tensorgrid.run/integrations/pons)) | Operational |
| Quantum random draws (pick, shuffle, dice, coin) with a public verify page | Operational |
| Auto-route: compare targets for a job by exact price and limits | Operational |
| Paid AI runs (images, video, speech, text), paid with `exact` or prepaid credits | Operational |
| `exact` (EIP-3009) settlement, our relayer pays the gas | Operational while the relayer holds gas |
| 2-of-3 policy checks before payment | Operational |
| On-chain receipt anchoring | Operational |
| Accounts: wallet sign-in (EOA, smart-contract and machine wallets via ERC-1271 and ERC-6492), prepaid USDG credits, API keys, invoices | Operational |
| USDG sent from a wallet to the payment address is credited to the sending account after 40 blocks (about half a minute) | Operational |
| Stop tokens (`tgp_`): a revocable token made to stop your GPU rentals, and a stop that also ends running GPUs | Operational |
| Invite links and gift links (paid in bonus credits) | Operational |
| Free first run: a new wallet claims 1 USDG of bonus credit once (200 claims in total, 50 USDG per UTC day, resets at 00:00 UTC) | Operational |
| GPU rental (from credits or x402, billed per second; unused balance returned to credits) | Operational |
| Privacy settings: keep history, delete content after 7 days or remove content about one hour after the run; Private mode locks results with a key made from your wallet signature; API key scopes (read, run, money); share links for one file; data export; devices list with remote sign-out; hide amounts (see [tensorgrid.run/privacy](https://tensorgrid.run/privacy)) | Operational |
| CPU machines: CPU compute rented from credits and billed per second, same stop, meter and receipts as GPUs | Operational |
| Book ahead: book a GPU or a CPU machine for a later start, paid up front from credits; it starts on its own, and cancel before the start returns the whole amount to credits | Operational |
| IBM Quantum hardware jobs at 1.76 USDG per QPU second: quote before you pay, only the seconds used are charged, the unused balance returned to credits | Live |
| Direct GPUs route (answers `503 direct_route_paused` and leaves your balance as it is; rent GPUs with the normal GPU rental) | Paused |
| Pay with $TGRD, 10% off compute: buy credits with TGRD (transfer or Permit2 signature), or pay one x402 job with TGRD (the second `exact` entry of the 402, after USDG) | Operational |
| Amount returned to credits when a paid run fails, or when a paid GPU fails to become ready | Operational |
| Plain USDG transfer hash | Adds credits to the sending account; a run is paid with `exact` or credits (`transfer_proof_not_accepted`) |
| MCP server on npm, [`tensorgrid-mcp`](https://www.npmjs.com/package/tensorgrid-mcp) 0.23.4, 60 tools (also `tensorgrid` and `@tensorgrid/mcp`) | Operational |
| Strike: a standing GPU order paid from credits, filled at the live lowest offer at or under your max (see [docs/STRIKE.md](docs/STRIKE.md)) | Operational |
| Hourbox: prepaid GPU time as a token on Robinhood Chain (Hourbox, HBOX, [`0x05bbb815c11eef631aa27bd11ecebffa36f363cf`](https://robinhoodchain.blockscout.com/address/0x05bbb815c11eef631aa27bd11ecebffa36f363cf)), bought with credits or x402 and redeemed for a GPU or credits (see [docs/HOURBOX.md](docs/HOURBOX.md)) | Operational |
| Pay with Raeto Settle: pay a Raeto Settle invoice from Stock Tokens or WETH, then claim it once for credits (`POST /api/v1/payments/raeto-settle/claim`, MCP `claim_raeto_settle`) | Operational |
| Optional Sigil pinned memory pointer (`sigil_memory`) saved on the receipt and part of its hash, with lookup of your own receipts by pointer | Operational |
| Optional market data jobs, switched on only when you ask: `strategy-backtest` (0.03 USDG) and `market-scan` (0.02 USDG), computed by an outside market data provider | Operational |
| Open models (fewer filters), available when you choose them, switched off by default; harmful requests refused before payment | Operational |
| Optional contract check: a free exploit check of a verified contract on Robinhood Chain (`contract_check`) | Operational |
| Optional deep contract scan listing: the offer and how to pay the scan provider directly over x402, the source stays with you and the scan provider, and the payment goes straight to the provider (`deep_contract_scan_offer`) | Operational |
| Image and audio upload (`POST /api/v1/uploads`), used as `image_url` or `audio_url`; files deleted after 24 hours | Operational |
| Web app ([app.tensorgrid.run](https://app.tensorgrid.run)) | Operational |

The spend cap is checked before any payment is asked for. Output files are served from `https://api.tensorgrid.run/api/v1/outputs/{job_id}/{n}`. Live state of every part: [status.tensorgrid.run](https://status.tensorgrid.run).

## Docs

| Guide | Read it for |
|---|---|
| [API reference](https://github.com/runtensorgrid/tensorgrid/blob/main/docs/api-reference.md) | Every endpoint, errors, rate limits, idempotency, pagination |
| [x402 payments](https://github.com/runtensorgrid/tensorgrid/blob/main/docs/x402.md) | How a wallet pays (signed `exact`), retries |
| [MCP guide](https://github.com/runtensorgrid/tensorgrid/blob/main/docs/mcp.md) | Cursor, Claude, VS Code and other MCP clients |
| [Models and pricing](https://github.com/runtensorgrid/tensorgrid/blob/main/docs/models-and-pricing.md) | The model catalog and how prices are set |
| [FAQ](https://github.com/runtensorgrid/tensorgrid/blob/main/docs/faq.md) | Short answers |
| [OpenAPI spec](openapi/openapi.json) | The machine-readable API |

## Token

$TGRD is the TensorGrid token. It has zero emissions: a fixed supply. Its utility is tied to real compute fees. Details, tiers and status are on [tensorgrid.run/token](https://tensorgrid.run/token). The official contract address is listed above and on that page.

| Item | Status |
| --- | --- |
| Fee ledger (every paid job recorded) | Live, internal for now |
| On-chain receipts | Live |
| x402 payments | Live |
| Holder tiers: Tier 1 from 500K gives 2% compute cashback in credits, Tier 2 from 2 million gives 5%, Tier 3 from 10 million gives 10% (credits only), plus the holder check | Live |
| Pay with $TGRD: 10% off compute | Live |
| Holding-time boosts: lock for 30, 90 or 180 days for a bigger discount on compute | Planned |
| Operator bond for GPU operators | Planned |

Holder tiers (Phase 4) and paying with $TGRD are live. Holding-time boosts and the operator bond are planned. Each planned feature is announced when it goes live.

## Roadmap

Ten phases. The live roadmap, with each phase switched on only when it runs, is at [tensorgrid.run/roadmap](https://tensorgrid.run/roadmap).

| Phase | Name | Status |
| --- | --- | --- |
| 1 | Signal: Price Index and Public API | Done |
| 2 | Handshake: Hosted MCP and x402 Discovery | Done |
| 3 | Meter: Settlement | Done |
| 4 | Keystone: Holder Tiers and Referrals | Done |
| 5 | Beacon: Growth and Distribution (also open models with fewer filters) | Live (current phase) |
| 6 | Glass: Fees on Chain | Planned |
| 7 | Mesh: The Open Grid | Planned |
| 8 | Anchor: Holding-time Boosts | Planned |
| 9 | Notary: Proof of Compute and the GPU Price Oracle | Planned |
| 10 | Autonomy: The Agent Economy and Business Use | Planned |

Phases 1 to 4 are done, Phase 5 is the current live phase, and later phases are planned. Each phase is announced when it goes live. Follow [@runtensorgrid](https://x.com/runtensorgrid) for news. Changes are in the [changelog](CHANGELOG.md).

## Security

Found a security problem? Please report it privately, see [SECURITY.md](SECURITY.md). Your private key and seed phrase stay with you, and TensorGrid works with signatures from your wallet.

## License

[MIT](LICENSE). GPU price data comes from weekly market price data under CC BY 4.0 (full attribution is on the legal page).
