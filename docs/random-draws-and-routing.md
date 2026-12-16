# Quantum random draws and auto-route

Two features for builders, added in 0.17.0. Both run through the normal paid flow (x402 or prepaid credits) and both have MCP tools.

## Quantum random draws

Pick winners, shuffle a reveal order, roll dice or flip coins for raffles, giveaways, games and NFT drops. On hardware, 8 qubits are put in superposition and measured on IBM Quantum hardware (1,024 shots by default, 8,192 measured bits). Every measured bit is kept in shot order, a published mapping turns the bits and your request into the outcome, and the receipt hash that commits to all of it is anchored on Robinhood Chain.

| Backend | Model | Price | Use |
|---|---|---|---|
| IBM Quantum hardware | `qgrid-draw-hw` | about 4.15 USDG quoted per draw (1.76 USDG per QPU second, quoted from the draw's shots); you pay only for the QPU seconds IBM reports and the unused balance goes back to your credits | Live draws. Queued; poll the job. Amount returned to credits if it fails or waits more than 30 minutes |
| Simulator | `qgrid-draw` | 0.0022 USDG per draw | Testing your integration. Software random numbers, not hardware, and labelled that way |

### Request

| Field | Meaning |
|---|---|
| `mode` | `pick` (count winners, no repeats), `shuffle` (full order of 2 to 100 `items`, or of a range of up to 1,000 numbers), `dice` (count rolls from min to max, default 1 to 6), `coin` (count flips) |
| `items` | 2 to 100 entries (each up to 64 characters, 3,000 in total), as a list or one per line. For `pick` and `shuffle` |
| `min`, `max` | A number range instead of `items` (up to 4,294,967,295). Also the dice range |
| `count` | 1 to 100 |
| `client_seed` | Optional, up to 128 characters. Part of the request hash |
| `list_hash` | Optional sha256 of your own entry list, for range draws over a big list |
| `label` | Optional, up to 80 characters |
| `shots` | 32 to 1,024 (default 1,024) |

### Endpoints

| Method | Path | What it does | Money |
|---|---|---|---|
| POST | `/api/v1/random/quote` | Normalized request, `request_hash`, exact price per backend | none |
| POST | `/api/v1/random/draw` | Run a draw. `backend`: `hardware` or `simulator`. x402 with `payer` (402 first, then `X-PAYMENT`), or credits with an API key | payer's wallet or credits |
| GET | `/api/v1/random/draws/{leaf}` | Public verify view by receipt hash: request, every bit, mapping, outcome, recomputation, device, IBM job id, anchor, and the Sigil memory pointer when the draw was paid with one (then `sigil_memory` is listed in `receipt.fields_committed`). No wallet, no job id | none |

```bash
curl -X POST https://api.tensorgrid.run/api/v1/random/quote \
  -H "content-type: application/json" \
  -d '{"mode":"pick","items":["Ann","Bo","Cy","Di","Eve"],"count":2,"client_seed":"giveaway-12"}'
```

```json
{
  "request_hash": "2bdf1001170a1b3f55ef006d8dc0a2e9ca5a9bd131088afc8576a8e257341b80",
  "shots": 1024,
  "bits": 8192,
  "options": [
    { "backend": "hardware", "model": "qgrid-draw-hw", "amount_usdc": "4.15184" },
    { "backend": "simulator", "model": "qgrid-draw", "amount_usdc": "0.0022" }
  ],
  "note": "Price preview only. Nothing was stored or charged and no spend cap was touched."
}
```

```bash
# pay from credits
curl -X POST https://api.tensorgrid.run/api/v1/random/draw \
  -H "content-type: application/json" -H "authorization: Bearer tgk_..." \
  -d '{"backend":"hardware","mode":"pick","items":["Ann","Bo","Cy","Di","Eve"],"count":2,"client_seed":"giveaway-12"}'
```

The finished job's `output.result` has `answer` (for example `winners: Di, Ann`), `draw` (`request_hash`, `bits_hash`, `seed`, `outcome`, `indexes`, `bits_source`), `shot_bits` (every shot, in order), `backend` and `provider_job_id`. `links.draw_verify_url` opens `https://tensorgrid.run/draw?leaf=0x...`.

### Mapping v1

- `request_hash` = sha256 of the canonical request JSON (keys `v, mode, count, items, min, max, client_seed, list_hash, label`)
- `bits` = every shot as 8 bits, in shot order, joined; `bits_hash` = sha256(bits)
- `seed` = sha256(`"tensorgrid-draw-v1|" + request_hash + "|" + bits`)
- 32-bit words from sha256(seed + "|" + k); rejection sampling gives every entry the same chance; Fisher-Yates for `pick` and `shuffle`
- Code: [`tensorgrid.run/assets/qdraw.js`](https://tensorgrid.run/assets/qdraw.js), the same file the server and the verify page run (no dependencies)

The receipt leaf of a draw adds `draw: { v, request_hash, bits_hash, seed, outcome }` to the quantum fields (backend, shots, circuit hash, IBM job id, result). Other receipts are unchanged.

### What it proves

Both draw routes take the optional `sigil_memory` described in [api-reference.md](api-reference.md#sigil-pinned-memory-on-a-receipt); the pointer is on the receipt and on the verify page. The verify page proves that the outcome follows from the published request and the bits shown, by the published mapping, and that the receipt committing to them was anchored after the run. It does not by itself prove which device produced the bits: the IBM device name and IBM job id are recorded for that. Every paid draw gets its own receipt, so a host should publish the request hash before the draw and the verify link of the one draw that counts. This is not certified randomness.

### Onchain apps

`examples/solidity/QuantumDrawConsumer.sol` is an example consumer contract: it stores the request hash before a draw and lets the owner post the outcome with the receipt hash after it. Example only: not deployed, not audited.

## Auto-route

Send one job and your limits. TensorGrid compares the targets that run today (QGrid simulator, IBM Quantum hardware, catalog AI models, live GPU offers), prices each exactly in USDG, picks one and says why.

| Field | Meaning |
|---|---|
| `job.type` | `quantum` (`qasm` or `preset`, `shots`, preset options), `model` (`category` or `models`, plus inputs such as `prompt`), `gpu` (`gpu`, `min_vram_gb`, `num_gpus`, `minutes`) |
| `constraints.max_price_usdg` | Highest price you accept, for example `"0.5"` |
| `constraints.need_real_hardware` | `true` to require IBM Quantum hardware |
| `constraints.max_wait_seconds` | Longest wait you accept. Hardware is considered only when this allows the 30 minute job timeout, because IBM queue time is not known in advance |

Rules: the lowest-priced target that fits every limit wins. Circuits never go to a GPU rental (a machine billed by the minute, not a circuit runner); it is listed with its price to compare.

| Method | Path | What it does | Money |
|---|---|---|---|
| POST | `/api/v1/route/quote` | `chosen` (with `reasons`), `alternatives` (prices and why not picked), `run` (calls to pay) | none |
| POST | `/api/v1/route/run` | Same body; runs the pick through x402 (`payer`) or credits (API key). The answer carries `route`. GPU rentals are not started here | payer's wallet or credits |

```bash
curl -X POST https://api.tensorgrid.run/api/v1/route/quote \
  -H "content-type: application/json" \
  -d '{"job":{"type":"quantum","preset":"ghz","qubits":3},"constraints":{"max_price_usdg":"1"}}'
```

The GPU price in the answer follows the live offers, so it changes. The answer looks like this:

```json
{
  "chosen": {
    "target": "simulator", "model": "qgrid-sim", "amount_usdc": "0.0022",
    "reasons": [
      "3 qubits: our exact simulator handles circuits up to 8 qubits.",
      "Real hardware was not required, so the lowest price wins.",
      "Simulator 0.0022 USDG vs IBM hardware 4.15184 USDG (quote; only the QPU seconds used are charged)."
    ]
  },
  "alternatives": [
    { "target": "hardware", "model": "qgrid-qpu", "amount_usdc": "4.15184", "rejected": "over your max price (4.15184 USDG > 1 USDG)" },
    { "target": "gpu", "model": "gpu-rental", "amount_usdc": "0.01375", "rejected": "a GPU rental is a machine billed by the minute, not a circuit runner; ..." }
  ]
}
```

Optional market data jobs (0.19.11): `strategy-backtest` and `market-scan` are opt-in only. The router never picks them on its own, and a category alone never selects them. They are candidates only when the caller lists the model id in `job.models`, for example `{ "job": { "type": "model", "models": ["market-scan"] } }`. While the provider is unavailable the candidate is `eligible: false` with a reason (same lazy, cached check as a quote).

## MCP tools

| Tool | What it does |
|---|---|
| `quote_random_draw` | Free price and request hash for a draw |
| `random_draw` | Run a draw on the simulator (default) or IBM Quantum hardware (`backend: "hardware"`). Pays only with `pay_with: "credits"` or a `payer`; otherwise it returns the free price. `full: true` adds every measured shot |
| `verify_random_draw` | Public verify view by receipt hash |
| `quote_route` | Compare targets for a job and your limits, with exact prices and reasons |
| `route_job` | Route, then run the chosen target (credits or x402) |
