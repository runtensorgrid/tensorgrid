# API reference

TensorGrid exposes one versioned REST API under `/api/v1`. This page documents every public route with its parameters, a request you can paste, and the shape of the answer. The machine-readable contract is [`/openapi.json`](https://api.tensorgrid.run/openapi.json) (OpenAPI 3.1). A test in this repository fails if a route exists that the spec does not describe, or the other way round.

- [Basics](#basics)
- [Status and configuration](#status-and-configuration)
- [GPU prices](#gpu-prices)
- [Models and prices](#models-and-prices)
- [Quotes](#quotes)
- [Paying and running (x402)](#paying-and-running-x402)
- [Jobs and receipts](#jobs-and-receipts)
- [Spend policy](#spend-policy)
- [Standard images API format](#standard-images-api-format)
- [Discovery](#discovery)
- [Accounts and credits](#accounts-and-credits)
- [Owner-only routes](#owner-only-routes)
- [Errors](#errors)
- [Rate limits](#rate-limits)
- [Idempotency](#idempotency)
- [Pagination](#pagination)
- [CORS and headers](#cors-and-headers)
- [Versioning and deprecations](#versioning-and-deprecations)

## Basics

Amounts: every field named `*_usdc` also comes as `*_usdg` with the same value (the token is USDG). The older `*_usdc` names stay for existing clients.

| | |
|---|---|
| Base URL | `https://api.tensorgrid.run` (hosted API), or your own host |
| Format | JSON in and out, `content-type: application/json` |
| Auth | None. You pay per output with your own wallet. Owner routes use a token header |
| Chain | Robinhood Chain, chain id `4663`, network id `eip155:4663` |
| Asset | USDG `0x5fc5360D0400a0Fd4f2af552ADD042D716F1d168`, 6 decimals, EIP-712 domain name `Global Dollar`, version `1` |
| Amounts | Strings in base units. `"3000"` is 0.003 USDG |
| Request size | Bodies up to 64 KB |

Set the base URL once for the examples below:

```bash
B=https://api.tensorgrid.run
```

## Status and configuration

### `GET /api/v1/status`

The state of every component. Always answers `200`, which makes it the right call for dashboards and widgets.

```bash
curl -s $B/api/v1/status
```

```json
{
  "ok": true,
  "service": "tensorgrid",
  "version": "0.9.3",
  "mode": "live",
  "components": {
    "gpu_prices":           { "status": "operational", "note": "Weekly GPU market price data (CC BY 4.0), served from cache." },
    "chain_block":          { "status": "operational", "note": "Reading Robinhood Chain blocks over the public RPC." },
    "payment_verification": { "status": "operational", "note": "Checks signed USDG payments (EIP-3009) to 0x787b...5b51 on chain 4663. A plain transfer pays for nothing by itself; it only counts as a credit deposit." },
    "output":               { "status": "operational", "note": "Paid AI model runs are enabled." },
    "x402_exact":           { "status": "disabled",    "note": "Signature verification is available at POST /api/v1/x402/verify. On-chain settlement is switched off." },
    "state":                { "status": "operational", "shared": true, "note": "Quotes, jobs, replay locks and rate limits are stored durably and shared across instances." }
  }
}
```

The answer is trimmed here. Each component has a `status`:

| Status | Meaning |
|---|---|
| `operational` | Running in production on this host |
| `degraded` | Running with a problem, or a required setting is missing. The response never says which secret |
| `outage` | Not working right now. Paid calls that need it are refused before any payment |
| `disabled` | Built and tested, switched off on this host by configuration |
| `scheduled` | Not available yet; planned to be enabled |
| `restricted` | Available to the owner only (GPU launch testing) |
| `mock` | Simulated stand-in, used only in local test builds |

### `GET /api/v1/health`

The `/status` body plus a `checks` object: store type and whether it is shared, the number of configuration problems (never their details), and which keys are present (booleans only). Answers `503` while `ok` is `false`, so use it for uptime checks that should alert. Never rate limited.

### `GET /livez`, `GET /api/v1/live`, `GET /readyz`

`/livez` and `/api/v1/live` answer `200 {"ok":true}` while the process runs (Docker health check). `/readyz` answers `503` until config, store and keys are ready.

```bash
curl -s $B/api/v1/live
```

### `GET /api/v1/config`

Mode, chain, asset, receiving address and the site identity (base URL, X handle, GitHub URL).

```bash
curl -s $B/api/v1/config
```

Key fields: `mode`, `chain_id`, `network`, `asset.address`, `asset.decimals`, `pay_to`, `scheme`, `explorer`, `site.x_url`, `site.github_url`, `token.status` (`planned`).

### `GET /api/v1/chain`

The current Robinhood Chain block, read from the public RPC.

```bash
curl -s $B/api/v1/chain
```

```json
{ "chain_id": 4663, "block": 124464563, "source": "https://rpc.mainnet.chain.robinhood.com" }
```

## GPU prices

### `GET /api/v1/gpus`

Weekly hourly price ranges per GPU type from weekly market price data (CC BY 4.0). These are market figures across many providers, not TensorGrid prices.

| Query | Type | Description |
|---|---|---|
| `q` | string | Filter by name, for example `h100` |
| `tier` | string | Filter by tier |
| `sort` | `min`, `median`, `max`, `providers` | Sort order |
| `limit`, `cursor` | | [Pagination](#pagination). Without them the full list is returned |

```bash
curl -s "$B/api/v1/gpus?q=h100&limit=1"
```

```json
{
  "source": { "name": "Weekly GPU rental price history", "license": "CC BY 4.0", "url": null, "credit": "Weekly market price data (CC BY 4.0)." },
  "gpus": [
    { "label": "H100", "gpu": "Nvidia H100", "billing": "on-demand", "unit": "USD per GPU per hour",
      "week": "2026-11-30", "min": 1.8, "median": 4.1, "max": 12.29, "providers": 47 }
  ],
  "next_cursor": null
}
```

Values change every week. The numbers above are an example from one call, not a figure to quote. For this week, call the endpoint or `GET /api/v1/gpu/summary` (`providers_max` is the highest provider count on any GPU type; `providers_h100` is the providers pricing H100 in that week).

### `GET /api/v1/gpu/offers`

Live on-demand offers. When `gpu_launch` status is `operational`, signed-in accounts can rent an offer from credits (`POST /api/v1/account/gpu/rentals`).

| Query | Type | Description |
|---|---|---|
| `gpu` | string | Filter by GPU, for example `A100` |
| `max_usd_per_hour` | number | Price ceiling |
| `limit`, `cursor` | | [Pagination](#pagination) |

```bash
curl -s "$B/api/v1/gpu/offers?limit=2"
```

Each offer has `gpu`, `gpu_name` (display name), `num_gpus`, `vram_gb`, `generation`, `compute_class`, `spec_tflops_bf16`, `spec_approx`, `spec_source`, `cloud`, `regions`, `hourly_usd`, `boot_min`, `boot_max`, `our_usdc_per_hour` `rentable`, and for offers under the cap `max_minutes_now` (the longest rental the cloud behind it can cover right now). When `rentable` is `false`, `not_rentable_reason` says why: `over_cap`, `one_gpu_per_rental` (multi-GPU offers of a few top GPU types) or `capacity` (cannot be booked right now). The answer also has `summary`, the counts over all offers before any filter or page (see below). `rentable` is `false` when the offer is above the per-hour price cap for rentals (`gpu_launch.caps.max_usd_per_hour` in `GET /api/config`); renting it returns `403 over_price_cap` and nothing is charged.

`vram_gb` is the VRAM per GPU as the cloud lists it. `generation` (for example Ampere, Ada, Hopper, Blackwell) and `compute_class` come from our GPU spec table: `compute_class` is `Entry` (under 100), `Mid` (100 to 249), `High` (250 to 699) or `Top` (700 and up), by `spec_tflops_bf16`, the vendor's peak dense BF16/FP16 tensor TFLOPS per GPU without sparsity. When one GPU type mixes form factors with different figures (H100 SXM 989 and H100 PCIe 756, H200 SXM 989 and H200 NVL 835), the offer gets the figure of its form factor only when the catalog names say it. Otherwise it gets the lower figure, so the figure is never too high. Read it as "up to". A100 SXM and PCIe have the same figure (312), and A100 40GB and A100 80GB are separate GPU types. `spec_approx` is `true` when the figure is worked out from a vendor number (half of a with-sparsity figure, or FP8 sparse divided by 4). `spec_source` links the vendor page or datasheet. A GPU type that is not in the table has `generation: null`, `compute_class: "Not rated"` and `spec_tflops_bf16: null`. The answer's `compute_class_note` says: "Compute class groups GPUs by the vendor's peak dense BF16/FP16 tensor throughput per GPU. It is a spec rating from the vendor's published figures. Real speed depends on your model, memory bandwidth, how many GPUs are linked, and the cloud."

### `GET /api/v1/gpu/summary`

Every GPU count TensorGrid shows comes from here. There are two different counts, always shown with their label:

- `market`: the weekly market price data. `gpu_types_tracked` is how many GPU types that data set covers (a fixed list), `providers_max` the most providers listing one GPU type, `providers_h100` the providers listing the H100, `week` the data week.
- `live`: live cloud offers. `offers` is the number of offers (one per cloud, instance type and GPU count), `gpu_types` the GPU types among them, `gpu_types_rentable` the GPU types with at least one offer under the rental price cap (`cap_usd_per_hour`), `clouds` the clouds listing them, `fetched_at` when the offers were read.

```bash
curl -s "$B/api/v1/gpu/summary"
```

The same `market` object is `summary` in `GET /api/v1/gpus`, and the same `live` object is `summary` in `GET /api/v1/gpu/offers`. Live offers change every few minutes, so two reads a few minutes apart can differ.

## Models and prices

### `GET /api/v1/models`

The model catalog: inputs, output type, unit price in USD and USDG, and an example request. Filter with `category`: `image`, `image-edit`, `image-tools`, `video`, `audio`, `speech-to-text`, `3d`, `text`, `quantum`, `open`. Open models (category `open`, fewer filters, adults only) are opt-in: they are left out of the default list, need `accept_open_terms: true` on every request, and our word check and a classifier check refuse harmful requests before payment (`400 prompt_blocked`, nothing charged; `503 prompt_check_unavailable` if the classifier cannot run). See Models and pricing for the exact list.

```bash
curl -s "$B/api/v1/models?category=image"
```

### `GET /api/v1/models/{model}`

One model, with its full input schema and an example request.

```bash
curl -s $B/api/v1/models/flux-schnell
```

All 27 models and how each one is billed: [models-and-pricing.md](models-and-pricing.md).

Each model carries a `maker` object (`id`, `name`, `logo_url`). `logo_url` is the maker's own published logo, or `null` where the maker's brand rules need permission; then show the name as text. Sources and dates are in `/assets/makers/makers.json`.

### `GET /api/v1/models/{model}/stats`

Measured numbers for one model from finished runs on this host (free samples excluded): `runs`, `succeeded`, `failed`, `success_rate`, `p50_ms`, `p90_ms`, `timed_runs`, `last_run_at`, plus `paid_runs` (finished runs paid in USDG) and `credit_funded_runs` (finished runs paid with bonus credits). `enough_data` is `false` until there are at least `min_runs` (5) runs; timing and success rate are `null` until then. Test outputs are not counted on a live host. `reliability` is a score from 0 to 100 from measured runs only (80% success rate, 20% run time steadiness, p50 divided by p90), with a label (high, medium, low); below 20 finished runs it is `{"score": null, "label": "not enough data"}`.

```bash
curl -s $B/api/v1/models/flux-schnell/stats
```

### `GET /api/v1/stats/public`

Aggregate counts only, with no wallets and no prompts. Separate run numbers, never mixed: `paid_runs` is finished runs paid with USDG (a direct payment, or credits the user deposited), `credit_funded_runs` is finished runs paid with bonus credits (granted by the platform, invite rewards, gifts, cashback), where no USDG moved, and `tgrd_paid_runs` is finished runs paid with TGRD (a direct x402 TGRD payment or TGRD credits), never in `paid_runs` or `credit_funded_runs`. A run that used any bonus credit counts as credit funded. `total_runs` is all finished runs together. Also `newest_anchor` (`tx_hash`, `explorer_url`, `at`), `per_day` (14 UTC days of `runs` (paid), `credit_runs`, `tgrd_runs` and `anchored`), `runs_by_model` (every finished run) and `paid_runs_by_model` (paid only), both for 7 and 30 days and all time, plus `chain_id` and `generated_at`. Clients that rank models by use should wait until `paid_runs` reaches 200. Cached for 60 seconds.

```bash
curl -s $B/api/v1/stats/public
```

### `POST /api/v1/price`

A price preview without a wallet. Same math as a quote, nothing stored, no spend cap touched. Inputs you leave out are assumed (listed in `assumed_inputs`).

```bash
curl -s -X POST $B/api/v1/price -H 'content-type: application/json' -d '{"model":"flux-schnell"}'
```

```json
{
  "preview": true,
  "assumed_inputs": ["prompt"],
  "model": "flux-schnell",
  "amount": "3300",
  "amount_usdc": "0.0033",
  "unit": "megapixel",
  "quantity": 1,
  "summary": "1 image, Square HD (1024 x 1024)"
}
```

## Quotes

A quote fixes the price for one output for a short time (10 minutes by default) and runs the policy checks. **It does not count toward the spend cap and does not ask for payment.**

### `POST /api/v1/quote`

Body: `model`, `payer`, and the model's inputs as top-level fields (`prompt`, `image_url`, `text`, `duration`, `size`, `num_images` and so on, see the model's schema).

```bash
curl -s -X POST $B/api/v1/quote -H 'content-type: application/json' \
  -d '{"model":"flux-schnell","prompt":"a red cube on a desk","payer":"0x1111111111111111111111111111111111111111"}'
```

```json
{
  "quote": {
    "id": "q_qhUy3cq3RTJV",
    "status": "quoted",
    "model": "flux-schnell",
    "amount": "3300",
    "amount_usdc": "0.0033",
    "expires_at": 1795805584,
    "payer": "0x1111111111111111111111111111111111111111",
    "agent_id": "tg-a8a32d43f025ad68e5ff8068c7427794",
    "committed": false,
    "checks": [ { "name": "checkers", "status": "ok" } ],
    "quote_token": "eyJpZCI6..."
  }
}
```

- `agent_id` is a hash of the payer address. The payment guard never receives the address itself.
- `quote_token` is an HMAC-signed copy of the quote. Send it back on later calls so any API host can verify the quote. A tampered token is refused.
- Step names in `checks` are stable keys. Match on `status`, not on display text.

### `GET /api/v1/quote/{quote_id}`

One quote: status, checks and price. The prompt is never returned. Pass `X-Quote-Token` (or `?quote_token=`) when calling a serverless host so any instance can answer.

### `POST /api/v1/quote/{quote_id}/commit`

Commit to pay. This is where the **spend cap check** runs: the amount must fit the payer's daily cap. It counts toward the running total only once the payment is verified, so unpaid commits never use up anyone's cap.

- Refused: `403` with the reason, for example `guard_budget_exceeded`. No payment address is returned and nothing is charged.
- Allowed: `200` with the quote, now `committed: true`, and `quote.requirements`, an x402 requirements object with one entry per payment scheme.

Body: `{"quote_token": "..."}` (recommended).

## Paying and running (x402)

The x402 route does quote, commit, payment and run in two HTTP calls. It is the recommended way to pay. The full guide with working clients is [x402.md](x402.md).

### `POST /api/v1/x402/{model}`

| Header | Description |
|---|---|
| `X-PAYMENT` | x402 v1: base64 JSON payment payload. Without a payment header the route answers `402` with requirements |
| `PAYMENT-SIGNATURE` | x402 v2: base64 JSON `{x402Version: 2, accepted, payload}`. Use it instead of `X-PAYMENT` |
| `X-Payer` | Payer address, if you do not send `payer` in the body. Optional: without a payer the `402` is the price only |
| `X-Quote-Token` | Quote token, if not inside the payment payload |
| `Idempotency-Key` | Makes the paid retry safe to repeat. See [Idempotency](#idempotency) |

First call, no payment header:

| Status | Meaning |
|---|---|
| `402` | Payment required. Body (x402 v1) has `accepts[]` with the signed payment entry (`exact`); the `PAYMENT-REQUIRED` header (x402 v2) has the same price and `payTo` with `amount` and the CAIP-2 network `eip155:4663`. With a payer: the checks passed and `accepts[].extra` has `quote_id`, `quote_token` and `typed_data`. With no payer: the price only (`extra.quote: "per_payer"`, no quote id). The body is checked as sent first: a body that could not run (for example `{}` with no prompt) is a `400` with the `field`, never a 402. Hosts that accept plain transfer proofs (self-hosted test servers) also list `usdg-transfer` |
| `403` | The spend cap or policy said no. Body has the reason and `checks`. Nothing is charged |
| `400` | Input error, with `field`, or a `payer` that is sent but is not a wallet address (`payer_required`) |
| `503` | `runs_opening_soon` on a host where paid runs are not switched on yet. Nothing is charged |

Second call, with `X-PAYMENT` or `PAYMENT-SIGNATURE`: `200` with the job, its output and receipt, plus the matching settlement header, `X-PAYMENT-RESPONSE` (v1) or `PAYMENT-RESPONSE` (v2): base64 JSON with `success`, `network`, `transaction`, `payer`. If the first call named no payer and the retry has no quote token, the same request body is priced again and the signer of the authorization becomes the payer. Details and the v1 network note: [x402.md](x402.md#x402-v1-and-v2-and-asking-without-a-payer).

### `POST /api/v1/x402/verify`

Checks an EIP-3009 payload against a quote **without moving money**: signer, recipient, exact value, validity window, nonce and balance. Useful for testing a wallet integration. Body: `quote_id` or `quote_token`, `authorization`, `signature`.

### `POST /api/v1/jobs`

The non-x402 way to settle: after `commit`, pay, then send the proof here.

Body: `quote_id` (or `quote_token`) and `authorization` plus `signature` (EIP-3009). Accepts `Idempotency-Key`. A plain transfer `tx_hash` is refused on the hosted service with `400 transfer_proof_not_accepted` (nothing is charged), because a transfer does not prove who is asking; it works only where `TENSORGRID_TRANSFER_PROOFS=1`. To pay from a wallet without signing each run, add credits once.

| Status | Meaning |
|---|---|
| `200` | Job completed, with output and receipt |
| `402` `tx_not_found` | The tx is not mined yet. The body has `retryable: true`, `payment_status: "confirming"` and `retry_after_sec`. This is not a rejection: wait for the receipt, then retry with the same `Idempotency-Key` |
| `402` | `nonce_already_used` (a signed payment replayed, v1 or v2; x402 Payment Failed), or `tx_not_found` |
| `409` | `quote_already_used`, `payment_already_used` or `settlement_in_progress` |
| `410` | `quote_expired` |
| `500` or `422` with `run_failed: true` | The run or GPU failed after an x402 or transfer payment settled, so nothing was produced: `422` when the model refused the input (file too big, wrong format, safety filter), else `500`. The payment went through, so the answer still carries the settlement header (`PAYMENT-RESPONSE` or `X-PAYMENT-RESPONSE`, the same version you paid with); x402 clients pay again only after a `402`, so do not sign again for this job. The body is the job JSON with `run_failed: true`, `payment_settled: true`, `job_id`, `status`, `refund`, `message` and `note` (where the money went). Runs paid from credits that fail answer `500` (or `422` for a refused input) with the hold released. The provider's raw error text is never passed on; `error_class` names the kind of failure. If a run you paid for fails, the amount goes back to TensorGrid credits on the paying wallet's account automatically (status `refunded_to_credits`). Use the credits for runs and GPUs, or ask to withdraw them to the same wallet. If that could not be done, the job is `failed_refund_due` and `POST /api/v1/account/refunds` moves it. A GPU paid over x402 that could not start returns its amount the same way: the full payment goes into the paying wallet's account credits as cash credit (the same as deposited USDG), once, status `refunded_to_credits`, `refund.state_text` "Unused balance returned to credits" and `refund.credit_entry` (the ledger entry linked to the job). If the wallet has no account yet, it is created and the credit is there when it signs in. An optional operator setting (`TENSORGRID_GPU_REFUNDS_ONCHAIN=1`, off by default) sends USDG back on chain instead, for failed GPU starts and for failed x402 runs paid in USDG: status `failed_refunding`, then `refunded_onchain` with `refund.tx_hash` |

## Random draws and auto-route

`POST /api/v1/random/quote`, `POST /api/v1/random/draw`, `GET /api/v1/random/draws/{leaf}`, `POST /api/v1/route/quote` and `POST /api/v1/route/run` are described with request and response examples in [random-draws-and-routing.md](random-draws-and-routing.md). Paid calls use the same x402 flow (402 first, then `X-PAYMENT`) or credits (API key) as every other run.

## QPU compare, hybrid jobs and post-quantum receipts

`GET /api/v1/qpu/devices`, `POST /api/v1/qpu/quote`, `GET /api/v1/hybrid`, `GET /api/v1/receipts/pq-key` and `POST /api/v1/receipts/verify` are described with request and response examples in [quantum-qpu.md](quantum-qpu.md). The two QPU routes and both receipt routes are public and read only. The hybrid job is paid like any model (`POST /api/v1/x402/qgrid-hybrid-image` or `POST /api/v1/account/runs`).

## Jobs and receipts

**Runs are private.** A job, its receipt and its output files open only for the wallet that paid (its signed-in session or API key) or with a **signed link**. A bare or guessed job id answers `404 not_found`, for x402 and credit runs alike, over HTTP and MCP.

Every run answer (`POST /api/v1/x402/{model}`, `POST /api/v1/jobs`, `POST /api/v1/account/runs`, `POST /api/v1/images/generations` under `tensorgrid`) carries:

```json
"links": {
  "job_url": "https://api.tensorgrid.run/api/v1/jobs/job_gv4ut1Z8IciI?exp=1765432100&sig=Xk2...",
  "receipt_url": "https://api.tensorgrid.run/api/v1/receipts/job_gv4ut1Z8IciI?exp=1765432100&sig=Xk2...",
  "expires_at": "2026-12-07T19:48:20.000Z"
}
```

Output URLs in the answer carry the same `?exp=&sig=`. Signed links expire after 7 days by default (`TENSORGRID_SIGNED_LINK_TTL_SEC`). Changing `exp` breaks the signature. After expiry, sign in with the paying wallet (or use its API key) to read the run again; each read returns fresh links. Anyone you give a signed link to can open that run until it expires.

### `GET /api/v1/jobs/{job_id}`

One job with its `status`, `steps` (each check, the payment, the run and the receipt, each with its time in `at`), `output` and `receipt`. Hardware jobs also get a `qpu` step each time IBM reports a new status (`queued`, `running`); the Lab job tracker shows these steps as they are.

IBM Quantum hardware jobs (`qflip-hw`, `qgrid-qpu` and the other `-hw` models) start as `queued`, then `running`, then `completed` or a failed status (the held credits go back on failure or after 30 minutes). Poll this route (MCP: `get_job`). While queued the job shows `backend`, `provider_job_id` and sometimes `queue_position`; once finished it also shows `qpu.qpu_seconds`, the QPU time IBM billed. Hardware jobs are priced per QPU second: `usage_settlement` shows `billing` (`per_second`), `state` (`waiting_for_ibm_usage`, `settled` or `settled_at_quote`), `quoted_seconds`, `used_seconds`, `rate_usdg_per_second`, `paid_usdg`, `charged_usdg`, `unused_usdg` and `credit_entry`. The unused part goes back to the payer's credits once; `unused_balance` (`to`, `amount_usdg`, `credit_entry`) shows it. Credits jobs charge only the used part of the hold.

Needs the payer's session or API key, or `?exp=&sig=` from a signed link. Output file URLs in `output` always point at this API and come signed: `https://api.tensorgrid.run/api/v1/outputs/{job_id}/{n}?exp=...&sig=...`.

### `GET /api/v1/outputs/{job_id}/{n}`

Streams output file `n` (0-based, in the order the URLs appear in `output`) of a finished job. Files come only from the model provider's known output hosts, with a content-type check (images, video, audio, 3D meshes) and a size limit. Needs a signed link (`?exp=&sig=`) or the payer's session or API key. Add `download=1` or `dl=1` to send `Content-Disposition: attachment` with the filename `tensorgrid-{job_id}-{n}.{ext}`. Without it the file is served inline. Errors: `404 not_found` (no such job or file, or no valid link or auth), `410 output_expired` (the file is no longer held upstream), `502 output_unavailable` / `output_too_large`.

```bash
curl -s -o out.png "$B/api/v1/outputs/job_gv4ut1Z8IciI/0?exp=1765432100&sig=Xk2..."
```

### `GET /api/v1/receipts`

Your own receipts (paid and finished jobs), newest first. Needs a session or API key, else `401 auth_required`. Query: `limit`, `cursor`, and optionally `sigil_memory` (only your receipts saved with that Sigil pinned memory pointer, never other accounts; the answer then also has `already_paid`, true when at least one receipt matches). An empty value means no filter; any other invalid pointer is `400 bad_sigil_memory`. With a pointer and no match, the answer has `already_paid: false` and the note "No receipts match this Sigil memory pointer." Returns an empty list when there are none. Anyone can check a receipt hash with `GET /api/v1/receipts/verify/{leaf}`, which shows no wallet and no job id.

```bash
curl -s -H "Authorization: Bearer $TG_KEY" "$B/api/v1/receipts?limit=5"
```

### `GET /api/v1/grants/verify/{id}`

Check a platform credit grant by its grant id (`gr_` and 16 hex characters) or its hash. Public. Shows the committed fields, recomputes the hash and reads the anchor transaction from the chain. Platform credit can be spent on TensorGrid runs and GPUs only. It cannot be withdrawn or sent on chain. Unknown id: `404 not_found`.

```bash
curl -s "$B/api/v1/grants/verify/gr_0123456789abcdef"
```

### `GET /api/v1/receipts/{job_id}`

The receipt fields, the stored leaf, a recomputed leaf and whether they match, and the anchor if there is one. Hardware jobs also return `qpu_seconds` next to `fields` (not part of the hash); `fields.backend` is the IBM device name and `fields.provider_job_id` the IBM job id. Needs the payer's session or API key, or `?exp=&sig=` from the run's signed `receipt_url`.

**Match a receipt to a job (for someone the payer chooses).** The public check (`GET /api/v1/receipts/verify/{leaf}`) shows the anchor and the fields without `job_id`. To let a fleet operator or an auditor match a job to its receipt, the account owner shares the run's signed `receipt_url` (valid 7 days) or reads `GET /api/v1/receipts/{job_id}` with its own key and passes the answer on. That answer has `fields.job_id`, `leaf` and the anchor tx. The other side can recompute the leaf from `fields` (`POST /api/v1/receipts/recompute`) and check that the anchor tx on chain 4663 carries it. Nothing is shared unless the owner shares it.

```json
{
  "job_id": "job_gv4ut1Z8IciI",
  "status": "completed",
  "fields": {
    "v": 1, "job_id": "job_gv4ut1Z8IciI", "quote_id": "q_pSYm9XbbfHUT", "model": "flux-schnell",
    "amount": "3300", "asset": "0x5fc5360D0400a0Fd4f2af552ADD042D716F1d168", "chain_id": 4663,
    "payment_tx": "0x5333...a6ca", "payee": "0x...", "guard_attestation": "tg-guard-851f...",
    "model_request_id": "...", "completed_at": "2026-11-27T18:43:18.081Z"
  },
  "leaf": "0x801c8629...a68d",
  "recomputed_leaf": "0x801c8629...a68d",
  "leaf_matches": true,
  "hash": "keccak256(utf8(JSON of fields, in the listed order))",
  "anchor": { "leaf": "0x801c8629...a68d", "tx_hash": "...", "explorer_url": null }
}
```

The leaf is `keccak256` over the UTF-8 bytes of a JSON object with exactly these keys in this order: `v, job_id, quote_id, model, amount, asset, chain_id, payment_tx, payee, guard_attestation, model_request_id, completed_at`. Text jobs append `usage` (token counts) and QFlip jobs append `backend`, `shots`, `circuit_hash` and `result` (`flip` and `counts` as `[bits, count]` pairs sorted by bits, for example `[["00",1],["11",1]]`), in that order, only when they are present. A receipt for a job sent with `sigil_memory` appends `sigil_memory` last. Receipts made without those fields keep the same leaf. Anyone can recompute it from the fields. `guard_attestation` is a TensorGrid id (`tg-guard-` + 32 hex characters) for the spend check that allowed the payment.

A receipt for an optional market data job appends `partner` (`provider`, `job`, `provider_payment_tx`, `result_hash`) before `sigil_memory`. Receipts of other jobs are unchanged. The finished job itself carries `output.disclaimer` ("Hypothetical"), and the two models list `provider` and `disclaimer` in `GET /api/v1/models?category=market-data`.

### Sigil pinned memory on a receipt

Optional. An agent that pins a version of its memory in Sigil (sigilvault.fun, the `pin_memory` tool) can pass the pointer it gets back as `sigil_memory` in the body of a paid run or a GPU rental: `POST /api/v1/quote`, `POST /api/v1/quote/{quote_id}/commit`, `POST /api/v1/x402/{model}`, `POST /api/v1/jobs`, `POST /api/v1/gpu/quote`, `POST /api/v1/gpu/rentals`, `POST /api/v1/account/runs`, `POST /api/v1/account/gpu/rentals`, `POST /api/v1/images/generations`, `POST /api/v1/random/draw` and `POST /api/v1/route/run`. It is saved on the job, shown on the receipt as `sigil_memory` and included in the receipt hash. After a rollback to that memory version, the agent can call `GET /api/v1/receipts?sigil_memory=<pointer>` (or `GET /api/v1/account/jobs?sigil_memory=<pointer>`, or `GET /api/v1/account/gpu/rentals?sigil_memory=<pointer>`) with its own session or API key and see which jobs were already paid, so it does not pay twice. These lookups show only the caller's own jobs. There is no public lookup. A lookup with no match returns an empty list, `already_paid: false` and the note "No receipts match this Sigil memory pointer."

The pointer is exactly the string Sigil's `pin_memory` returns: `sigil://<host>[:<port>]/<folder>@<version>#sha256:<64 hex>`. Host: a lowercase hostname or IPv4 address, or a bracketed IPv6 address. Port (optional): 1 to 65535. Folder: 8 to 64 characters of `A-Z a-z 0-9 _ -`. Version: digits only, no leading zeros, at most 12 digits. Hash: `sha256:` and 64 lowercase hex characters. At most 300 characters. Lookup is an exact string match, so TensorGrid never changes or lowercases the pointer for you. Spaces and line breaks around the pointer are removed first. Omitted, `null` or an empty string means no pointer; any other invalid value returns `400 bad_sigil_memory` (with `field: "sigil_memory"` and the rules in `message`) before anything is charged. The pointer is checked on every request that can carry it (quote, commit, the paid retry, credit runs, rentals), before the payment header is read and before anything is charged.

A quote keeps the pointer it was made with. Repeating it when you commit or pay is fine, and leaving it out saves the quote's pointer. A different pointer, or a pointer added to a quote that was made without one, returns `400 sigil_memory_mismatch` and nothing is charged: ask for a new quote with the pointer you want. The public check `GET /api/v1/receipts/verify/{leaf}` shows the pointer too (no wallet, no job id). A GPU rental paid from credits has no anchored receipt: its pointer is saved on the rental record only (the rental view and `GET /api/v1/account/gpu/rentals`). The public proof of a draw (`GET /api/v1/random/draws/{leaf}` and the tensorgrid.run/draw page) shows the pointer when there is one (never a wallet), and `sigil_memory` is then listed in `receipt.fields_committed`. Free samples and free trial runs have no receipt, so they ignore the field.

TensorGrid only stores and shows the string. It does not contact Sigil, does not check the pointer with Sigil and does not depend on Sigil being online. Sigil does not verify the receipt.

## Spend policy

### `GET /api/v1/policy?payer=0x...&amount_usdc=0.003`

The payer's spend rules, read only. It never changes the cap.

```bash
curl -s "$B/api/v1/policy?payer=0x1111111111111111111111111111111111111111&amount_usdc=0.003"
```

Fields: `payer`, `agent_id`, `guard` (provider and mode), `rules` (plain sentences), `cap` and `remaining_usdc` when known, `fits` for the amount you asked about. When the remaining cap cannot be read, those fields are `null` and the refusal at commit time is the source of truth.

## Standard images API format

### `POST /api/v1/images/generations`

A drop-in for clients that already speak the standard images API, over the same x402 flow.

```json
{ "prompt": "a red cube", "size": "1024x1024", "n": 1, "user": "0xYourWallet" }
```

- `user` is the payer address. `model` defaults to `flux-schnell`; `z-image-turbo` also works.
- Sizes: `512x512`, `1024x1024`, `1024x768`.
- First call answers `402`, pay as in [x402.md](x402.md), retry with `X-PAYMENT`. The result keeps the standard images API shape: `{ "created": ..., "data": [ { "url": "..." } ], "tensorgrid": { "job_id": "...", "payment_tx": "..." } }`.
- Errors on this route use the standard images API shape `{ "error": { "message", "type" } }`.

## Discovery

| Path | Description |
|---|---|
| `GET /openapi.json` (also `/api/v1/openapi.json`) | OpenAPI 3.1 |
| `GET /.well-known/x402` | Network, asset with its EIP-712 domain, schemes enabled on this host, and every paid resource with its body schema |
| `GET /skill.md` | Agent skill file |
| `GET /llms.txt` | Short index for language models |
| `POST /mcp` | MCP server, see [mcp.md](mcp.md) |

```bash
curl -s $B/.well-known/x402
```

## Accounts and credits

Sign in with a wallet, keep prepaid USDG credits, and pay for model runs and GPU rentals from the balance. x402 keeps working without an account. All routes below take `Authorization: Bearer <token>`, where the token is a session (`tgs_`, from sign-in) or an API key (`tgk_`). `X-TensorGrid-Token: <token>` works the same when the Authorization header is already used. Routes marked **session** refuse API keys with `403 session_required`. Without a token: `401 auth_required`.

Some routes need a signed-in wallet session and refuse API keys with `403 session_required`, on purpose: creating, listing, changing and revoking API keys (`/api/v1/account/keys`), deposits, SSH keys, withdrawals, moving a failed run to credits, the free sample run and account deletion. Manage keys in the app; use the key for runs, balance and jobs.

### `POST /api/v1/auth/nonce`

Body `{"address":"0x..."}`. Returns `nonce`, a sign-in `message` for chain 4663 and `expires_at` (10 minutes, single use).

### `POST /api/v1/auth/verify`

Body `{"nonce":"...","signature":"0x..."}` where the signature is `personal_sign` over the exact `message`. Contract wallets are checked on chain in live mode: ERC-1271, and ERC-6492 for an account that is not deployed yet (see Smart accounts and machine accounts). Returns `token`, `address` and `expires_at` (7 days by default, `TENSORGRID_SESSION_TTL_SEC`). You may also send `"message"`: when sent, it must be exactly the message issued for this nonce, byte for byte, or the answer is `401 message_mismatch`. The message names our own site in its domain and URI lines and chain 4663; a message changed in any way (another domain, URI or chain id) never signs in. Each nonce works once (`401 nonce_used` after that). `400 bad_nonce` or `400 bad_signature` say which field is missing or wrong; `401 signature_invalid` or `401 nonce_expired` otherwise.

### `DELETE /api/v1/auth/session`

Signs the current session out. Safe to repeat: with no token, or a token that already ended, it still answers `200 {"ok": true}` and changes nothing.

### `GET /api/v1/auth/sessions` (session)

Lists this wallet's sign-in sessions: `id` (a short reference, never the token), `created_at`, `expires_at` and `current` (true for the one making the call).

### `DELETE /api/v1/auth/sessions` (session)

Sign out everywhere: ends every sign-in session of this wallet on all devices, the current one too, and answers `signed_out` (how many). API keys are not touched; revoke them under `/api/v1/account/keys`. The app has the same button under Account, Settings.

### `GET /api/v1/token/holder`

Read-only token balance and cashback tier for a wallet on Robinhood Chain. Query `address=0x...`. No sign-in, no payment, no gas. The response has `balance` (commas, at most two decimals), `balance_units` (exact, 18 decimals), `holder` (true from Tier 1), `tier` (0 to 3) and `tier_name`, `cashback_bps` for this wallet (200, 500 or 1000: 2%, 5% or 10% cashback rate, paid as credits only), `min_balance` (the Tier 1 minimum, 500K), `balance_compact` (for example `16.25M` or `730.2K`, for tight spots; `balance` stays exact), `next_tier` (with `tokens_needed`, `tokens_needed_compact`, `progress_pct` from your tier minimum to the next one, or `null` at the top), `tiers` (the full list) and `available` (false when the chain read failed). Tier 1 is from 500K tokens, Tier 2 from 2 million, Tier 3 from 10 million; the highest tier the balance reaches applies. `400 bad_address` for a bad address. This does not move money.

### `GET /api/v1/contract-check/{address}`

Optional, free exploit check of a contract that is already live on Robinhood Chain (chain 4663), run by an independent exploit checker on a fresh test chain. The contract's source must be published and verified. No sign-in needed, no payment, no gas. Daily limits: 10 checks per connection without sign-in; with a session or an API key the count is per account instead (50 a day by default, partners can have a higher limit). Cached answers are free. It only runs when you call it: it is never used for quotes, payments or routing, and a payment never waits on it. Optional query `chain_id` must be 4663. A bad address is `400 bad_address`, another chain `400 unsupported_chain`.

The answer has `status` (`checked`, `no_contract` (a wallet, nothing to check), `not_verified`, `not_checked` or `check_unavailable`), `found` (true or false when checked, otherwise null), `summary`, `attempts`, `conditions_checked`, `contract_name` when known, `checked_at`, `cached`, `chain_id`, `checker` and `disclaimer`: "This is an exploit check. Read the result together with your own review of the contract." If `found` is true you get only a summary and `flag: "exploit_found"`, never exploit code. If the checker is busy, slow, over its daily limit or paused, the answer is HTTP 200 with `status: "check_unavailable"` and a `reason` (`paused`, `timeout`, `error`, `quota`, `busy` or `daily_limit`); nothing else on TensorGrid is affected. Checked results are kept for 6 hours. Each connection gets 10 checks a day (`429 rate_limited` after that). MCP: `contract_check`.

### `GET /api/v1/deep-contract-scan/offer`

Optional listing of a deeper, paid exploit scan of Solidity source (one file, before or after deploy), done by an independent exploit checker on a fresh test chain. This call is free and read only: it describes the offer and makes no call to the checker. You pay the scan endpoint directly over x402 in USDG from your own wallet. TensorGrid handles no money for it, takes no fee, never routes to it and never sees your source or the result. It is never a default and never used for payments.

The answer has `status` (`listed`, or `paused` while it is switched off), `price` (0.10 USDG per scan, `amount_units` 100000, charged whether or not an exploit is found), `payment` (x402 v2, scheme exact, network `eip155:4663`, the USDG asset, `pay_to`, the EIP-712 domain and the steps), `request` (the scan endpoint, the body `source` and the optional `scenarioEth` and `condition`, and the limits: 100,000 characters, 40 candidates, 90 seconds, one scan at a time), `response` (what the scan answer holds), `privacy` and `disclaimer`. Compare the 402 answer of the scan endpoint with this offer (network, asset, amount, pay-to) and do not sign if anything differs. The source is read by the scan provider's server, in memory, so only send source you can share. When an exploit is found, the proof for your own contract goes only to you, the payer. An exploit check: read the result together with your own review of the contract. For a contract that is already live and verified, the free `contract-check` comes first. MCP: `deep_contract_scan_offer`.

### `GET /api/v1/tiers/snapshot`

The daily public tier snapshot: how many wallets hold enough $TGRD for each cashback tier. Counts only, never an address or a balance. No sign-in, no payment. It is built once a day (UTC) from the token's Transfer logs on Robinhood Chain, so it covers every holder, not only wallets that used TensorGrid. Each wallet is counted once, in its highest tier, by its balance at the block shown. A wallet with an EIP-7702 delegation counts as a wallet. Contracts such as pools are left out of the tier counts and shown only as one number, `contracts_left_out`. The answer has `date`, `taken_at`, `block`, `tiers` (`tier`, `name`, `min_tgrd`, `wallets`), `wallets_in_a_tier`, `contracts_left_out` and `history` (up to 30 days of counts). `?date=YYYY-MM-DD` reads one past day (`404 not_found` when there is none, `400 bad_date` for a bad day). Before the first snapshot it answers `503 tier_snapshot_unavailable`. A host can turn it off with `TENSORGRID_TIER_SNAPSHOT=0`.

### `GET /api/v1/account`


```json
{
  "address": "0x331a...43da",
  "balance": { "available": "4997000", "available_usdc": "4.997", "held": "0", "held_usdc": "0" },
  "totals": { "deposited": { "units": "5000000", "usdc": "5" }, "spent": { "units": "3300", "usdc": "0.0033" } },
  "open_holds": [],
  "keys_paused": false,
  "deposit": { "pay_to": "0x787b...5b51", "asset": { "symbol": "USDG", "decimals": 6 }, "chain_id": 4663, "min_usdc": "0.01" }
}
```

### `GET /api/v1/account/ledger`

Append-only entries, newest first. Without `?page=` the answer has the newest `limit` entries (`?limit=` 1 to 100, default 100), `next_before` to go back with `?before=`, and `spent_last_7d` / `spent_last_7d_usdc` (credits charged in the last 7 days, all entries). `?page=` still reads one stored page of 100. Each entry has `id`, `seq`, `at`, `type` (`deposit`, `hold`, `spend`, `release`, `refund`, `cashback`, `withdraw`, `sample`). Unused GPU or QPU time returned to credits is shown as unused balance (the entry carries `unused_balance: true`; its stored type stays `refund` or `release` for older clients). A QGrid free trial is a `sample` entry with amount 0 and kind `qgrid_trial`, `amount`, `amount_usdc`, `available_after`, `held_after`, `ref` and type-specific fields such as `tx_hash` or `model`. `GET /api/v1/account/ledger.csv` returns every entry as CSV. `GET /api/v1/account/invoices/{entry_id}` returns an HTML invoice (`?format=json` for the entry).

### `GET /api/v1/account/cashback.csv`

Your own cashback and bonus-credit statement as CSV (session or API key; only the signed-in account, never another wallet). One row for each credit that was added without a deposit, oldest first: `holder_cashback`, `invite_reward`, `gift` (a gift link you claimed), `grant` and `refund_credit`. Columns: `date_utc`, `type`, `source_id` (run, rental, gift, grant or payment id), `amount` (six decimals), `currency` (`USDG`), `bucket` (`bonus_credit`, which is never withdrawn, or `cash_credit`), `running_balance` (that bucket's balance after the row, for the whole account; empty on very old entries), `ledger_entry_id` and `details`. `?from=YYYY-MM-DD` and `?to=YYYY-MM-DD` filter by UTC day, both days included, either optional (`400 bad_date`, `400 bad_date_range`). The file ends with one `total` row per currency and bucket for the range (0 when there are no events). Cells that start with `=`, `+`, `-` or `@` get a leading apostrophe. Spends, deposits, withdrawals and gifts you send are not rows; `ledger.csv` has everything.

### `DELETE /api/v1/account` (session)

Deletes the signed-in account. Body `{"confirm":"DELETE"}` (otherwise `400 confirm_required`). Refused with `409` while credits are held (`held_funds`), a withdrawal is pending (`withdrawal_pending`), a GPU rental is running (`rental_active`) or any balance is left (`balance_remaining`: withdraw first). On success it revokes every API key, deletes saved SSH keys and ends all sessions. The append-only ledger and invoices are kept for accounting under a random id (`retained.id`) without the wallet address. Signing in again with the same wallet starts a new, empty account.

```json
{ "ok": true, "deleted": true, "deleted_at": "2026-11-30T00:00:00.000Z", "retained": { "id": "acct_del_...", "ledger_entries": 4 }, "note": "..." }
```

### `GET /api/v1/account/sample`

Free sample status. Works without sign-in (then `eligible` is `false`).

```json
{ "enabled": true, "model": "flux-schnell", "size": "square_hd", "num_images": 1, "used": false, "available_today": true, "eligible": true, "message": "One free sample run per wallet.", "rules": "One free run per wallet, ever, and one per network per day, while the daily budget lasts. Sign in with your wallet to use it." }
```

### `POST /api/v1/account/sample` (session)

Body `{"prompt":"..."}`. Runs one `flux-schnell` image at `square_hd`, paid by TensorGrid. One per wallet, ever; one per network per day (IPv4 address or IPv6 /64); and all samples share a daily budget. Returns the finished job with `payment.method` `sample` and `amount_usdc` `"0"`, and adds a `sample` ledger entry with amount 0. No receipt is anchored. Errors: `409 sample_used`, `429 sample_network_limit`, `429 samples_used_up` ("Free samples are used up for today."), `503 samples_off`. If the model fails, the job is `failed` and the sample stays available. This is one sample per wallet.

### `GET /api/v1/account/qgrid-trial`

Status of the unlisted-model trial. Works without sign-in (then `eligible` is `false`). These routes do not apply to the public IBM Quantum catalog.

```json
{ "enabled": true, "models": ["qflip", "qgrid-sim", "qgrid-qasm"], "max": 2, "used": 0, "left": 2, "used_at": null, "job_ids": [], "available_today": true, "eligible": true, "message": "First 2 QGrid runs free per wallet, then paid.", "rules": "First 2 QGrid runs free per wallet, then paid. Also limited to 2 per network per day, while the daily budget lasts. Paid by TensorGrid. The counter is kept on the server and cannot be reset from the client." }
```

### `POST /api/v1/account/qgrid-trial` (session or API key)

Body is the model (`qflip`, `qgrid-sim` or `qgrid-qasm`) and its inputs, the same shape as a paid run. Runs one QGrid job, paid by TensorGrid. First 2 QGrid runs free per wallet, then paid; also limited to 2 per network per day (IPv4 address or IPv6 /64); and all QGrid trials share a daily budget. The counter is the wallet address, so a new account or API key cannot reset it. Returns the finished job with `payment.method` `sample`, `amount_usdc` `"0"` and `free_trial` true. A receipt hash is computed so the result can be recomputed; it is not written on chain. The ledger gets a `sample` entry with amount 0 and kind `qgrid_trial`. Errors: `409 trial_used` (the 2 free runs are used), `429 trial_network_limit`, `429 trials_used_up` ("Free QGrid trials are used up for today."), `400 not_qgrid_model`, `503 trials_off`. If the model fails, the job is `failed` and the trial is given back. After the 2 free runs, use `POST /api/v1/account/runs` or x402 and pay the usual price.

### `POST /api/v1/account/deposits` (session)

Body `{"tx_hash":"0x..."}`: a USDG transfer on chain 4663 from the signed-in wallet to `deposit.pay_to`, at least `TENSORGRID_MIN_DEPOSIT_USDC` (0.1 USDG on live) and at most `TENSORGRID_DEPOSIT_MAX_AGE_SEC` old (7 days). `201` with `amount_usdc` and `entry_id`. A smaller transfer is kept, not lost: `202` with `kept: true`, `credited: false`, `kept_total_usdc` and `kept_count`. Kept transfers from the same wallet add up and are credited as one deposit once they reach 0.1 USDG, or together with that wallet's next deposit; until then `GET /api/v1/account` shows them in `deposit.below_minimum`. Transfers mined before the 1 USDG minimum started keep the old 0.01 USDG minimum (below it: `400 amount_too_low`). A signed payment (x402 `exact`) below the minimum: `400 signed_payment_not_deposit` (signed payments pay for runs and are not counted as deposits; send a plain transfer to `deposit.pay_to` or use the account's deposit address). Not mined or not confirmed yet: `409` with `retryable: true`. Already used for a deposit or a payment: `409 payment_already_used`. From another wallet: `400 deposit_from_other_wallet`.


### `POST /api/v1/payments/raeto-settle/claim` (session or API key with the run scope)

Credits for a Raeto Settle invoice paid from Stock Tokens. Also served at `/v1/payments/raeto-settle/claim`. Off unless `TENSORGRID_RAETO_SETTLE=1`.

Body: `{ "invoiceId": "inv_...", "txHash": "0x...", "jobSpec": {} }` (`jobSpec` optional). The credited account is always the signed-in wallet; a body field never picks it.

What is checked: the invoice (public Raeto lookup) is paid, pays to `pay_to` and receives USDG; if it names its swap tx, that tx must be `txHash`. The tx was sent by the signed-in wallet, succeeded on chain 4663 with the usual confirmations, is at most 7 days old, has no signed payment (EIP-3009) in it, and sends at least the invoice amount of USDG to `pay_to`. If the invoice names no tx, the tx must also be a swap that pays exactly the invoice amount from a pool, inside the invoice's time window. The invoice and the tx can each be used once, and the tx lock is the same one deposits and signed payments use.

Answers: `201` credited (exactly the invoice amount), `200` already credited (nothing added). Errors: `invoice_not_found`, `invoice_not_paid`, `invoice_pay_to_mismatch`, `invoice_not_usdg`, `invoice_tx_mismatch`, `invoice_payer_mismatch`, `invoice_amount_invalid`, `not_your_tx`, `not_a_settle_swap`, `amount_not_exact`, `unknown_swap_pool`, `tx_outside_invoice_window`, `tx_not_found`, `tx_failed`, `tx_too_old`, `not_enough_confirmations`, `no_usdg_to_pay_to`, `underpaid`, `signed_payment_not_settle`, `invoice_already_used`, `tx_already_used`, `tx_busy`, `raeto_unavailable`, `raeto_settle_paused`. With `jobSpec`, a job that fails to start leaves the credits on the account (`job_error` in the answer).

### Pay with $TGRD, 10% off compute

Every product can be paid in TGRD (`0x9aa68a205954083361669187e79809b459658c14`, 18 decimals) at 10% less than the USDG price. The TGRD amount uses the latest live pool price on Robinhood Chain (the Uniswap v4 TGRD/ETH pool times the WETH/USDG pool, read at one block). There is no cached, averaged or fallback price.

- `GET /api/v1/tgrd/price` (no sign-in): `usd_per_tgrd`, `tgrd_per_usd`, `eth_usd`, `liquidity_usd`, `block`, `block_time`, `discount_bps` and `settings` (every TGRD setting). `503 tgrd_price_unavailable` when the price can't be read or the block is too old, `503 tgrd_paused` when the price guard paused TGRD payments (a jump beyond `guard.jump_bps` within `guard.window_min`, or pool liquidity under `guard.min_liquidity_usd`), `503 tgrd_pay_off` when the host switched it off.
- `POST /api/v1/tgrd/topups/quote` with `{credit_usdc}` (signed in) or `{credit_usdc, wallet}`: `201` with `quote_id`, `quote_token`, `tgrd_amount`, `tgrd_units`, `pay_to`, `expires_at` (60 to 120 seconds, default 90) and `pay.transfer` (call to send) and `pay.permit2` (`typed_data` to sign, and `approve_if_needed`).
- `POST /api/v1/tgrd/topups` with `{quote_id, quote_token, tx_hash}` or `{quote_id, quote_token, authorization, signature}`: `201` with `credited_usdc`, `tgrd_paid`, `tx_hash`, `repriced`. A transfer is checked for token, receiver, sender, amount and confirmations; each tx counts once; `202` while it confirms. A transfer that arrives late, or after the price moved beyond `price_tolerance_bps`, is credited at the lower of the quote and the live price (`repriced: true`). A Permit2 payment is refused before any TGRD moves with `409 tgrd_price_moved`, or `412 permit2_allowance_required` with the approve call.
- x402: every `402` lists USDG first, then an `exact` entry for TGRD (`extra.symbol: "TGRD"`, Permit2, its own `typed_data`). Sign it and send it like any signed payment. When the price can't be read, there is no TGRD entry and `requirements.tgrd_status` says why.
- Money returned for a TGRD payment goes back as TGRD credit (`tgrd_refund`), shown as `tgrd_credit` in `GET /api/v1/account`. TGRD credits can't be withdrawn or used for gift links.

### `POST /api/v1/account/runs`

Same body as `POST /api/v1/quote` without `payer` (`model` plus inputs). Runs the checkers and the spend cap, holds the price, runs the model, and charges the hold when the output is ready. Returns the finished job (`payment.method` is `credits`). Not enough credits: `402 insufficient_credits` with `needed_usdc` and `available_usdc`. If the model fails, the hold is released and the job status is `failed_refunded`. Send `Idempotency-Key`.

### `GET /api/v1/account/jobs`

Jobs paid by this wallet, by credits or x402. Each has `job_id`, `model`, `status`, `amount_usdc`, `completed_at`, `updated_at` (last change, also set for runs that did not complete), `payment` (`credits` or `x402`), `receipt`, `refundable` and `refund` (for a run or GPU rental that failed after payment: `to`, `state`, `state_text`, `amount_usdg` and the ledger `credit_entry`).

### `POST /api/v1/account/refunds` (session)

Body `{"job_id":"job_..."}`. Moves the payment of a failed x402 job (`failed_refund_due`) paid by this wallet into credits, once.

### Withdrawals (session)

`POST /api/v1/account/withdrawals` with `{"amount_usdc":"2.5"}` holds the amount and returns a `pending` request. The operator reviews it and pays it on chain from the pay-to wallet to the signed-in wallet; the server checks that transfer before it records the `withdraw` entry and marks the request `paid` with its `tx_hash`. `DELETE /api/v1/account/withdrawals/{id}` cancels a pending request and releases the hold. `GET /api/v1/account/withdrawals` lists requests; each has `state` and the same value in `status` (`pending`, `paid`, `cancelled` or `rejected`). This is an owner-approved queue: the server never sends USDG by itself.

### API keys (session)

| Route | Description |
|---|---|
| `GET /api/v1/account/keys` | Keys with `name`, `prefix`, `daily_cap_usdc`, `spent_today_usdc`, `disabled`, `last_used_at`, and `paused` for the account |
| `POST /api/v1/account/keys` | `{"name","daily_cap_usdc"}`. Returns the `secret` once (`tgk_...`). Default cap 5 USDG, max 50, up to 10 keys |
| `PATCH /api/v1/account/keys/{id}` | `name`, `daily_cap_usdc`, `disabled` |
| `DELETE /api/v1/account/keys/{id}` | Revoke for good |
| `POST /api/v1/account/keys/pause` | `{"paused":true}` stops every key on the account; `false` resumes |

A key that is off answers `403 key_disabled`; paused keys `403 keys_paused`; over the daily cap `403 key_daily_cap`; revoked keys `401`. All before anything is held.

### Smart accounts and machine accounts

Made for wallets that are contracts (ERC-4337 smart accounts, robot or machine accounts). Such an account pays from credits (steps 1 to 3) or with a signed payment of its own (step 4).

1. **Top up with a plain transfer.** Send USDG on chain 4663 to `deposit.pay_to` with a normal `transfer` from the account (a UserOperation through a bundler is fine). After 40 blocks (a few seconds) the sending address gets the same amount as deposited credits, once per transfer, with no tx hash to paste. The account is made on first use. At least `0.1` USDG; smaller transfers are kept and credited together once they reach 0.1 USDG (or with the next larger transfer). The ledger line says `USDG deposit (transfer to pay_to)` with the tx hash. Signed payments (x402 `exact`, EIP-3009) are payments for a run and never count as a deposit: a signed payment pasted in `POST /api/v1/account/deposits` answers `400 signed_payment_not_deposit`, so top up with a plain transfer or the account's own deposit address. Pasting the hash of a plain transfer that was already credited adds nothing.
2. **Sign in with the account's own signature.** `POST /api/v1/auth/nonce` with the account address, then `POST /api/v1/auth/verify` with a signature the account accepts in `isValidSignature` (ERC-1271) for the EIP-191 hash of `message`. An account that is not deployed yet can sign in with an ERC-6492 signature (factory, factory calldata, inner signature). Accounts that wrap the hash before checking it (an EIP-712 wrapped message, for example `Message(bytes32 hash)` under the account's own domain) want that wrapped form, with `hash` = the EIP-191 hash of `message`. A session key that is not the owner can't sign in.
3. **Make an API key** from the signed-in session (`POST /api/v1/account/keys`) and give it to the robot or agent. Runs and GPU rentals with that key are paid from the account's credits, within the key's daily cap.
4. **Or pay per run with a signed payment (x402 `exact`).** A deployed smart account can pay a quote itself: sign the quote's `TransferWithAuthorization` typed data with `from` = the account, so that the account's `isValidSignature` (ERC-1271) accepts it for the EIP-712 digest, and send that signature as hex bytes (up to 4 KB) in `signature`. TensorGrid checks it with the account on chain before anything moves, then the relayer settles it with USDG's `transferWithAuthorization` that takes the signature as bytes. Wallet (EOA) signatures work exactly as before. An account that is not deployed yet pays from credits.

### Wallet Spend Guard

Persistent per-wallet spend limits that apply across both prepaid credit runs and direct x402 payments before any settlement occurs. Off with no limits by default. Withdrawals are never blocked.

| Route | Auth | Description |
|---|---|---|
| `GET /api/v1/account/spend-guard` | Session or API key (`read` scope) | Returns the current Spend Guard policy, rolling 1-hour and 24-hour spend across credits and direct x402 payments, remaining budgets, UTC reset timestamps (`hour_resets_at`, `day_resets_at`), `active_jobs`, and recent UTC guard events. |
| `PUT /api/v1/account/spend-guard` | Session only | Updates Spend Guard settings: `enabled` (boolean), `paused` (boolean), `auto_pause_on_breach` (boolean), `max_usdg_per_hour`, `max_usdg_per_day`, `max_usdg_per_run` (0.001 to 1000000 USDG or `null`), `max_concurrent_jobs` (integer 1 to 100 or `null`), and `allowed_categories` (`null` for all products, or a non-empty subset of `["ai","gpu","cpu","qpu"]`). Returns `400 bad_spend_guard_policy` on invalid types or ranges. |
| `PATCH /api/v1/account/spend-guard` | Session only | Partially updates Spend Guard settings using the same schema and validation rules as `PUT`. |
| `DELETE /api/v1/account/spend-guard` | Session only | Resets Spend Guard to defaults (off, all limits cleared). |
| `POST /api/v1/account/spend-guard/pause` | Session or API key (`run` scope) | Pauses all new spending on the wallet immediately. Withdrawals remain available. |
| `POST /api/v1/account/spend-guard/unpause` | Session only | Resumes spending after a pause. API keys return `403 session_required`. |

**Spend Guard 403 error codes (returned before charge or on-chain settlement, with `steps` showing `spend_guard: block`):**
- `SPEND_CAP_EXCEEDED`: per-run, rolling 1-hour, or rolling 24-hour cap reached. Includes `limit_type` (`per_run`, `hourly`, `daily`), `cap_usdg`, `spent_usdg`, `remaining_usdg`, `needed_usdg`, `resets_at` (UTC ISO timestamp or `null`), and `auto_paused`.
- `MAX_CONCURRENT_JOBS_EXCEEDED`: active jobs equal or exceed `max_concurrent_jobs`. Includes `max_concurrent_jobs`, `active_jobs`, and `auto_paused`.
- `WALLET_PAUSED_BY_GUARDRAIL`: wallet spending is paused. Includes `paused_at` (UTC) and `paused_reason`.
- `PRODUCT_NOT_ALLOWED_BY_GUARD`: product category is outside `allowed_categories`. Includes `category` (`ai`, `gpu`, `cpu`, or `qpu`) and `allowed_categories`.

### Stop an account (pause only)

| Route | Description |
|---|---|
| `POST /api/v1/account/stop` | Stops every API key and every spend from credits on the account at once. Send `Authorization: Bearer` with a stop token (`tgp_...`), a session or an API key of the account. Pause only: it can't resume, spend or read anything. `200 {"stopped":true,"rentals_ended":0}` (`already: true` when it was stopped; `rentals_ended` = GPUs ended by this stop). `401 invalid_stop_token` |
| `POST /api/v1/account/stop-tokens` (session) | `{"name"}`. Makes a stop token for a fleet operator or a monitor. The `secret` is shown once; only its hash is kept. Up to 5 (`409 too_many_stop_tokens`) |
| `GET /api/v1/account/stop-tokens` (session) | Stop tokens with `id`, `name`, `prefix`, `created_at`, `last_used_at` (never the secret) |
| `DELETE /api/v1/account/stop-tokens/{id}` (session) | Revoke a stop token |

While stopped, runs, GPU rentals and every other spend from credits answer `403 account_stopped` (nothing is held or charged), with `by` and `at`. `GET /api/v1/account` shows `stopped: {"by","at"}` (or `null`). Withdrawals still work: they only pay back to the same wallet. A stop also ends every GPU the account is running (credit and USDG-paid, `terminated_reason: "account_stopped"`) and settles it the usual way: the used time is charged and the rest is released (a USDG-paid one gets the unused time back as credit). The stop answer has `rentals_ended`. Only the owner resumes, from a signed-in session: `POST /api/v1/account/keys/pause` with `{"paused":false}`. API keys and stop tokens can't resume.

**Machine accounts.** When the signed-in or credited address is a machine in the supported machine registry on chain 4663 (`0x45a173603b6b71b307ccf709bd0fb0723f715b31`, set with `TENSORGRID_MACHINE_REGISTRY_ADDRESS`), `GET /api/v1/account` shows `machine: {"registry","machine_id"}`. Before every spend from credits, TensorGrid reads `isFrozen(machine_id)` from the registry (machine freeze and fleet freeze). A frozen machine is refused with `403 machine_frozen` and the account is stopped; `MachineFrozen` and `FleetFrozen` events stop it too, even with no spend. If the registry can't be read, a machine account can't spend (`503 freeze_check_unavailable`, retry). An unfreeze does not resume anything: the owner resumes from a signed-in session after the unfreeze, and while the machine is still frozen that answers `409 machine_frozen`. TensorGrid only reads the registry; it never sends a transaction to it.

### SSH keys (session)

| Route | Description |
|---|---|
| `GET /api/v1/account/ssh-keys` | Saved public keys with `id`, `name`, `fingerprint` (SHA256), `public_key`, `created_at` |
| `POST /api/v1/account/ssh-keys` | `{"name","public_key"}`. OpenSSH public keys only (`ssh-ed25519`, `ssh-rsa`, `ecdsa-sha2-nistp256/384/521`). `400 ssh_public_key_invalid`, `409 ssh_key_exists`, `409 ssh_key_limit` (10 keys) |
| `DELETE /api/v1/account/ssh-keys/{id}` | Remove a key. Running machines keep the key they started with |

Only public keys are stored. Pick one in the app when you rent a GPU; it is sent as `ssh_public_key`.

### GPU rentals from credits

| Route | Description |
|---|---|
| `POST /api/v1/account/gpu/rentals` | `instance_type`, `cloud`, `region`, `ssh_public_key`, optional `max_minutes` and `idle_stop_minutes` (5 to 240). Needs credits for at least `TENSORGRID_CREDIT_GPU_MIN_MINUTES` (10). Holds up to `max_minutes` or what the balance covers, then launches. Optional `sigil_memory` (checked first, `400 bad_sigil_memory` even while rentals are not open) is saved on the rental record only. Send an `Idempotency-Key`: the same key with the same body returns the first rental and never starts a second GPU or takes a second hold |
| `GET /api/v1/account/gpu/rentals` | Your rentals, newest first: credit rentals, and rentals this wallet paid over x402 (`billing: "x402"`, with `paid_usdc`, `payment_tx` and `refund`). Each rental shows `sigil_memory` when one was saved; optional `?sigil_memory=` keeps only those |
| `GET /api/v1/account/gpu/rentals/{id}` | `state` (`creating`, `active`, `terminated`), `connect.ssh`, `connect.jupyter_tunnel`, `meter` (`seconds`, `accrued_usdc`, `hold_usdc`, and after the end `charged_usdc` and `released_usdc`), `stops_at` (empty until the GPU is ready), `sigil_memory` when one was saved |
| `DELETE /api/v1/account/gpu/rentals/{id}` | Stop now and settle (also x402 rentals paid by this wallet) |
| `POST /api/v1/account/gpu/rentals/{id}/keepalive` | Push back the inactivity stop |

Billing is per second from the moment the machine is ready (`active_at`), so boot time is free: `ceil(rate_per_hour × seconds / 3600)`, never more than the hold. The held minutes and the inactivity window also start at ready; until then `stops_at` and `ends_at` are empty and `start_deadline` shows when an unready machine is given up. A rental that never became ready returns its full amount to credits (credit rentals: the hold is released; x402 rentals: the payment goes into the paying wallet's account credits as cash credit). One active rental per account (`409 rental_limit_reached`). The rental's SSH key is removed from the cloud account when it ends. A rental stops when its held time is used up (`credits_used_up` or `time_limit_reached`), when no keep-alive arrives within `idle_stop_minutes` (`inactive`), or by the operator's kill switch. If the machine never becomes ready within `TENSORGRID_LAUNCH_START_TIMEOUT_MIN` (25), it is deleted and the whole hold is released (`start_timeout`). While GPU launch is not Operational, `POST` answers `503 gpu_launch_unavailable` before anything is held.

### Strike: standing GPU orders from credits

Full guide: [STRIKE.md](STRIKE.md).

| Route | Description |
|---|---|
| `POST /api/v1/account/gpu/bids` | `duration_minutes`, `max_usdg_per_hour`, `ssh_public_key`, and at least one of `gpu`, `min_vram_gb`, `min_compute_class` (`Entry`, `Mid`, `High`, `Top`). Optional `num_gpus` (1: Strike books one GPU), `sigil_memory`, `clouds`, `regions`, `idle_stop_minutes` (5 to 240), `expires_in_minutes` (1 to 10080, default 1440). Holds `max_usdg_per_hour` times the duration, then fills at the live lowest offer at or under the max. `201` new, `200` with `duplicate: true` for the same open order. Errors: `400` (`bad_duration`, `bad_gpu` (not the exact name of a listed GPU Strike can book; a few top GPU types are not in Strike), `bad_max_price`, `bad_min_compute_class`, `bad_num_gpus`, `bad_sigil_memory`, `bad_expires_in_minutes`, `bad_allow_list`, `pay_with_credits_only`, `gpu_or_vram_required`, `ssh_public_key_required`, `bad_ssh_public_key`), `402 insufficient_credits`, `403 over_price_cap`, `429 too_many_open_strikes`, `503 strike_paused` or `gpu_launch_unavailable` |
| `GET /api/v1/account/gpu/bids` | Your Strike orders, newest first, optional `status` |
| `GET /api/v1/account/gpu/bids/{bid_id}` | `status` (`open`, `filled`, `expired`, `cancelled`, `failed_launch`), `hold`, `funding` (`usdg`, `bonus` or `mixed`), `last_skip_reason`, `next_try_at`, `fill` (`job_id`, `gpu`, `vram_gb`, `generation`, `compute_class`, `max_usdg_per_hour`, `fill_usdg_per_hour`, `under_max_usdg_per_hour`), `settlement` (`seconds`, `charged_usdg`, `released_usdg`, `ran`) and `receipt` |
| `DELETE /api/v1/account/gpu/bids/{bid_id}` | Cancel an open order and release the whole hold. Safe to repeat. `409 already_filled` after a fill, `409 fill_in_progress` while a GPU is starting |
| `GET /api/v1/gpu/bids/book` | Public: open Strike counts per GPU, the lowest rentable offer per GPU, whether Strike is on, the open order limit, the price cap and the duration range. No wallets |
| `GET /api/v1/bids/verify/{id}` | Public receipt check by bid id or receipt hash (`400 bad_leaf` for a malformed hash). The wallet is a salted commitment, not the address |

### Hourbox: prepaid GPU time as a token

Full guide: [HOURBOX.md](HOURBOX.md). Token: Hourbox (HBOX), ERC-721 on Robinhood Chain, contract [`0x05bbb815c11eef631aa27bd11ecebffa36f363cf`](https://robinhoodchain.blockscout.com/address/0x05bbb815c11eef631aa27bd11ecebffa36f363cf).

| Route | Description |
|---|---|
| `GET /api/v1/hourbox` | Public: on or paused, the token contract, the minutes range, the redeem-by days and the rules |
| `POST /api/v1/hourbox/quote` | `gpu`, `minutes`. Locks the live lowest rate for that GPU type; returns the price (rate times minutes) and a `quote_id` valid for a few minutes |
| `POST /api/v1/hourbox/buy` | `quote_id`, optional `to`. From credits (session or API key) or with x402 (`payer`, then the signed payment). The token is minted to `to` |
| `GET /api/v1/hourbox/tokens/{token_id}` | One token: GPU type, minutes, locked rate, value, redeem-by date, holder on chain, status, mint and redeem transactions |
| `GET /api/v1/hourbox/wallet/{address}` | Tokens a wallet holds right now (read on chain) |
| `GET /api/v1/hourbox/receipts/{hash}` | Check a buy receipt hash against the mint transaction |
| `GET /api/v1/account/hourbox` | Tokens this account bought or redeemed |
| `POST /api/v1/account/hourbox/redeem/start` | `token_id`, `mode` (`gpu` or `credits`), `ssh_public_key` for gpu. Every check first, then `typed_data` for the holding wallet to sign |
| `POST /api/v1/account/hourbox/redeem` | `ticket_id`, `signature`. Only the wallet that holds the token now, once. Errors: `403 not_holder`, `409 already_redeemed`, `409 no_offer_at_locked_price`, `410 token_expired` |

## More public routes

| Route | Description |
|---|---|
| `POST /api/v1/jobs/{job_id}/links/revoke` | The payer's session or API key only. Ends every signed link to this run handed out so far and returns new ones: `job_id`, `links_revoked_at`, `links` (`job_url`, `receipt_url`, `expires_at`). `401` without auth, `404` for a run that is not yours |
| `GET /api/v1/gpu/rentals/{job_id}`, `DELETE /api/v1/gpu/rentals/{job_id}` | A GPU rental paid once with USDG (x402): state and connection details, or stop it now. Same auth as the job (the paying wallet's session or API key, or the signed link) |
| `GET /api/v1/account/gpu/rentals/{job_id}`, `DELETE` the same path, `POST /api/v1/account/gpu/rentals/{job_id}/keepalive` | The credit rental routes above, with the rental's job id as `{id}` |
| `GET /api/v1/quantum/presets` | QGrid presets, gates and limits (8 qubits, 64 gates, 1,024 shots, 4,000 QASM characters) and hardware prices. Free |
| `POST /api/v1/quantum/preview` | Free circuit preview for a preset or OpenQASM 2: qubits, gates, `circuit_hash` and the price. Nothing is stored or charged |
| `GET /api/v1/milestones` | The roadmap phases and their status, as shown on the roadmap page |
| `GET /api/v1/referrals/rules` | Invite reward rules and whether the invite budget is on today |
| `GET /api/v1/invite/{code}` | Whether an invite code is valid (`{"valid": false}` otherwise) |
| `GET /api/v1/account/referrals`, `GET /api/v1/account/referrals.csv`, `POST /api/v1/account/referrals/link` | Session: your invite code, rewards and CSV export; link your wallet to an inviter's code |
| `GET /api/v1/first-run`, `GET /api/v1/account/first-run`, `POST /api/v1/account/first-run/claim` | Free first run: public status (`enabled`, `state`, `amount_each`, `claimed_today_usd`, `daily_cap_usd`, `left_today_usd`, `resets_at` at 00:00 UTC, `total_left`), your wallet's state (session), and the claim (session). A new wallet claims 1 USDG of bonus credit once, with 200 claims in total and 50 USDG per UTC day. `429 first_run_used_up_today` carries `resets_at`. The credit can't be withdrawn, moved or used for gift links |
| `GET /api/v1/gifts/{token}`, `POST /api/v1/gifts/{token}/claim` | Look up a gift link and claim it (claim needs a session). An unknown or used up link answers `available: false` |
| `GET /api/v1/account/gifts`, `POST /api/v1/account/gifts`, `DELETE /api/v1/account/gifts/{id}` | Session: gift links made from your own credits, only on hosts where gift links are switched on. Cancelling returns the unclaimed part |
| `GET /api/v1/openapi.json` | The same spec as `/openapi.json` |
| `GET /healthz` | Plain liveness check, like `/livez` |

## Owner-only routes

Routes under `/api/v1/admin/` are for the operator of an instance and are not part of the public API. They need the `X-Owner-Token` header (its SHA-256 is set in `TENSORGRID_OWNER_TOKEN_SHA256`); without it they answer `401`, with a wrong one `403`. After 5 wrong tokens from one client within 15 minutes, every request from it that sends `X-Owner-Token` answers `429 owner_auth_locked` for 15 minutes (with `Retry-After`), and the operator gets an alert in the server and audit logs. The header is never allowed cross-origin.

## Uploads

`POST /api/v1/uploads` stores an image (or an audio file for speech to text) and returns a public https `url` you can send as `image_url` or `audio_url`. You need a signed-in session or an API key. People who pay with a wallet (x402) can sign in once to upload, then still pay the run with the wallet.

Send `multipart/form-data` with a `file` field (optional `kind=image` or `kind=audio`, also as a query), or a raw `image/jpeg`, `image/png`, `image/webp` or `image/gif` body. The server checks magic bytes (no SVG or HTML), strips metadata, and writes the file under the server data directory with an unguessable name. `GET /api/v1/uploads/{id}` serves it. Files are deleted after 24 hours.

Limits: 20 MB for images (JPEG, PNG, WebP, GIF), 60 MB for audio (mp3, wav, m4a, ogg, flac). A refused upload is 400 (`upload_empty`, `upload_not_image`, `upload_bad_type`, `upload_too_large`) with a plain `message`, and nothing is charged. Too many uploads: 429.

The Playground has a drag-and-drop upload on image and audio fields, with a paste-a-link option.

## Errors

Every error is JSON in one shape:

```json
{ "error": "quote_expired", "message": "Quote expired. Ask for a new quote.", "request_id": "req_Xyz8QB9nNLhc" }
```

`error` is a stable code for programs. `message` is for people. `request_id` matches the `X-Request-Id` header; include it when you report a problem. Some errors add `field` (input errors), `retryable: true`, `retry_after_s`, `checks` or `requirements`.

| Code | HTTP | Meaning |
|---|---|---|
| `bad_json`, `body_too_large` | 400, 413 | Body is not a JSON object, or over 64 KB (uploads: `/api/v1/uploads`). Always a JSON answer |
| `payer_required` | 400 | `payer` must be a `0x` address |
| `unknown_model`, `unknown_category` | 400 | See `GET /api/v1/models` |
| `open_terms_required` | 400 | Open models need `accept_open_terms: true` (18 or older). Nothing charged |
| `prompt_blocked` | 400 | Our content rules refused the prompt (open models). Nothing charged |
| `prompt_check_unavailable` | 503 | Open models: the classifier check could not run, so nothing was quoted. Try again. Nothing charged |
| `model_paused` | 503 | The model is paused for an update. Nothing charged |
| `bad_prompt`, `bad_text`, `missing_input`, `bad_option`, `bad_number`, `bad_size`, `bad_num_images`, `bad_url` | 400 | Input error, with `field` |
| `input_url_unreachable`, `input_url_bad_type`, `input_url_too_large` | 400 | The media URL could not be downloaded, is not the right kind of file, or is over the size limit. Checked before any hold or payment. Trailing markdown or punctuation is stripped first. `message` says what to do. Nothing was charged. |
| `audio_unreachable`, `audio_too_large`, `audio_length_unknown` | 400 | Speech to text: the audio could not be measured |
| `bad_sigil_memory` | 400 | `sigil_memory` is not a valid Sigil pointer (the `message` names the part that failed: prefix, host, port, folder, version, hash or length, then states the rules; `field` is `sigil_memory`). Checked first, before the payment header and before any charge. Omitted, `null` and an empty string are not errors: they mean no pointer |
| `partner_job_unavailable` | 503 | An optional market data job (`strategy-backtest`, `market-scan`) whose provider did not answer, is closed, changed its price or cannot be paid by our payer wallet. Checked before payment. Nothing charged |
| `bad_partner_input` | 400 | An optional market data job: an unknown market, a market that does not match the venue, or an input the provider would refuse. `field` names the input (for example `markets`). Checked before payment. Nothing charged |
| `bad_markets` | 400 | `markets` must list 1 to 3 symbols, and perp markets (`-PERP`) need `venue` `perps` |
| `bad_rules` | 400 | `rules` is only for `strategy` `custom`, and must be a JSON object |
| `sigil_memory_mismatch` | 400 | The pointer on a commit or a paid request differs from the one its quote was made with (or was added to a quote made without one). Nothing was charged: ask for a new quote |
| `bad_leaf` | 400 | A receipt hash must be 0x followed by 64 hex characters (`GET /api/v1/receipts/verify/{leaf}` and `GET /api/v1/random/draws/{leaf}`) |
| `not_found` | 404 | No such route or object |
| `method_not_allowed` | 405 | The route exists but not for this HTTP method. The `Allow` header and the `allow` field list the methods it takes |
| `guard_<reason>`, `policy_<reason>` (for example `guard_budget_exceeded`) | 403 | Refused by the spend cap or policy before payment. Nothing charged |
| `unknown_quote` | 404 | Send `quote_id` or `quote_token` |
| `quote_not_committed` | 409 | Commit first |
| `nonce_already_used` | 402 | A signed payment (the EIP-3009 nonce) was already used. Same for x402 v1 and v2 |
| `quote_already_used`, `payment_already_used` | 409 | A quote or a transfer proof can be used once |
| `commit_in_progress`, `settlement_in_progress` | 409 | Retry in a moment (`retryable`) |
| `quote_expired` | 410 | Ask for a new quote |
| `tx_not_found`, `not_enough_confirmations` | 402 | Retry after the tx is mined (`retryable`) |
| `payer_mismatch` | 402 | The payment came from a different wallet than the quote's payer |
| `authorization_required`, `bad_x_payment`, `unsupported_scheme_or_network` | 400 | Payment payload is malformed |
| `payment_accepted_missing`, `payment_payload_missing`, `signature_required` | 400 | The payment header was read but a part is empty: v2 `accepted` (copy one entry of `accepts` from the 402), `payload` (the signed `authorization` plus `signature`), or the `signature`. Nothing was charged |
| `invalid_signature` | 402 | The EIP-3009 signature does not match the payer |
| `exact_scheme_not_enabled` | 400 | Signed payment settlement is not available on this host. Pay with credits |
| `transfer_proof_not_accepted` | 400 | A plain transfer `tx_hash` is not accepted for runs on this host. Sign the payment (`exact`) or use credits. Nothing was charged |
| `exact_scheme_paused` | 503 | Signed payments are paused for a moment because the relayer is low on gas. Nothing was charged. Use credits, or retry in a minute |
| `idempotency_key_reused`, `idempotency_in_progress`, `bad_idempotency_key` | 422, 409, 400 | See [Idempotency](#idempotency) |
| `bad_cursor`, `bad_limit` | 400 | See [Pagination](#pagination) |
| `owner_token_required`, `not_owner` | 401, 403 | Owner routes |
| `rate_limited` | 429 | Wait `retry_after_s` |
| `runs_opening_soon` | 503 | Paid runs are not switched on for this host. Nothing charged |
| `config_error`, `shared_store_required`, `store_unavailable` | 503 | Server side setup problem. Nothing charged |
| `chain_unavailable` | 502 | Robinhood Chain RPC not reachable (`retryable`) |
| `failed_refund_due` | 500 or 422 (`run_failed: true`) | Paid, then the model failed, and the automatic move to credits could not be made. `POST /api/v1/account/refunds` moves it |

## Rate limits

| Bucket | Routes | Default |
|---|---|---|
| public | Read routes and `POST /api/v1/price` | 600 requests per minute per client |
| paid | `POST /quote`, `/commit`, `/x402/...`, `/x402/verify`, `/jobs`, `/images/generations` | 30 requests per minute per client |

A client is one IPv4 address or one IPv6 /48, taken from the Cloudflare connecting IP. Shared egress that rotates addresses per request (Cloudflare WARP) counts as one client with 10 times the allowance. Paid routes also limit each payer wallet across IPs. Every limited response carries `X-RateLimit-Limit` (the limit that applies to your client, so a shared egress client sees the higher figure), `X-RateLimit-Remaining` (counted against that same limit) and `X-RateLimit-Reset` (seconds until the current one-minute window ends). Over the limit you get `429 rate_limited` with `Retry-After`. Counters live in the shared store, so the limit holds across instances. Health routes are never limited. A very tight burst from one address can also meet the edge limit first; that answer is the same JSON shape (`{"error":"rate_limited","retry_after":2}`) with `Retry-After: 2`, so one retry handler covers both.

## Idempotency

Send `Idempotency-Key: <1 to 255 of A-Z a-z 0-9 _ - : .>` on `POST /api/v1/jobs`, the paid retry of `POST /api/v1/x402/{model}`, `POST /api/v1/images/generations` with `X-PAYMENT` or `PAYMENT-SIGNATURE`, the credit runs `POST /api/v1/account/runs` and `POST /api/v1/account/qgrid-trial`, and the credit rentals and bookings `POST /api/v1/account/gpu/rentals`, `POST /api/v1/account/cpu/rentals` and `POST /api/v1/account/bookings`.

- Same key, same request: the stored answer comes back with `Idempotent-Replayed: true`. No second job is made.
- Same key, different request: `422 idempotency_key_reused`.
- Direct x402 replay: the signed `X-PAYMENT` header is part of the request fingerprint. Replay the exact same `Idempotency-Key`, body and `X-PAYMENT` header to receive the stored answer with `Idempotent-Replayed: true` and no second charge. Sending a newly signed `X-PAYMENT` with the same key and body returns `422 idempotency_key_reused` with no charge.
- Answers marked `retryable: true` are not stored, so you can retry with the same key.
- Keys are kept for 24 hours.
- On the credit runs a key belongs to the wallet: it still replays after you sign in again, or from an API key of the same wallet. Another wallet using the same key gets its own run.
- Other routes scope the key to the session or API key sent (else the client address).

## Pagination

List routes take `limit` (1 to 500) and `cursor`. The answer has `next_cursor`; pass it back to get the next page. `null` means the last page.

```bash
curl -s "$B/api/v1/gpu/offers?limit=1" | head -c 400
```

## CORS and headers

- API routes answer browsers from the origins in `TENSORGRID_CORS_ORIGINS` (the hosted service allows the TensorGrid sites). When it is not set, a live host allows only its own site origin and a test server allows any origin. No cookies are used.
- A browser `POST` (one with an `Origin` header) whose content type is not JSON gets `415 unsupported_media_type`. Send `content-type: application/json`. Uploads keep their own file types.
- `quote_token` values are encrypted (they start with `e1.`). Treat them as opaque strings and send them back unchanged.
- Local development: `http://localhost` and `http://127.0.0.1` on any port also get CORS for public read routes and for calls with an API key (`Authorization: Bearer tgk_...`). They never get CORS for sign-in routes (`/api/v1/auth/*`), owner routes, or any request that carries a wallet session token, so a page on your machine cannot act with a browser session. `https://localhost` and look-alike hosts are not allowed.
- `401` answers carry `WWW-Authenticate: Bearer realm="tensorgrid"`.
- Exposed response headers: `PAYMENT-REQUIRED`, `PAYMENT-RESPONSE`, `X-PAYMENT-RESPONSE`, `X-Request-Id`, `Retry-After`, `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset`, `WWW-Authenticate`, `Idempotent-Replayed`, `X-Api-Version`.
- Every response sets `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer` and `X-Frame-Options: DENY`.

## Versioning and deprecations

- The version is in the path (`/api/v1`) and in the `X-Api-Version` header. Additive changes (new fields, new routes, new models) can happen inside v1 and raise the minor number: `1.1` (release 0.8.0) added accounts, credits, API keys and GPU rentals from credits; `1.2` (release 0.9.0) added public stats (`/api/v1/stats/public`, `/api/v1/models/{id}/stats`), saved SSH keys and a `maker` object on each model; `1.3` (release 0.9.3) added the free sample run (`/api/v1/account/sample`) and account deletion (`DELETE /api/v1/account`); release 0.14.0 added QGrid free trials (`/api/v1/account/qgrid-trial`: first 2 QGrid runs free per wallet, then paid). Breaking changes get a new path version.
- Older unversioned paths (`/api/...`) and `POST /api/v1/generate` still work and are marked `deprecated` in the OpenAPI spec. Use `/api/v1/x402/{model}` for new code.
- Sunset: the unversioned paths that have an `/api/v1` successor stop after **Tue, 12 Jan 2027 00:00:00 GMT**: `GET /api/gpus` and `/api/prices` (use `/api/v1/gpus`), `GET /api/models`, `POST /api/quote`, `POST /api/inference/{model}` (use `POST /api/v1/quote`), `POST /api/quote/{quote_id}/commit`, `POST /api/commit` (use `POST /api/v1/quote/{quote_id}/commit`), `POST /api/jobs`, `GET /api/jobs/{job_id}`, `POST /api/x402/inference/{model}` (use `/api/v1/x402/{model}`) and `GET /api/gpu/offers`. Until then every answer from them carries `Deprecation: true`, `Sunset: Tue, 12 Jan 2027 00:00:00 GMT` and a `Link` header with `rel="successor-version"` (the `/api/v1` path) and `rel="sunset"` (this section). The operator can move the date with `TENSORGRID_LEGACY_SUNSET`. `/api/health`, `/api/config`, `/api/chain`, `/api/mcp` and `POST /api/v1/generate` are not part of this sunset and keep working.

### Pons creator fees and Pons Launch API

Off unless `TENSORGRID_PONS_SETTLE=1`. Settlement address: pay_to `0x787b6dDE608ce1AF50789b39825234E398715b51`.

- `POST /api/v1/pons/links/challenge` (signed-in session) `{ recipient }`: link message for the Pons fee wallet to sign.
- `POST /api/v1/pons/links/verify` (signed-in session) `{ nonce, signature }`: stores the link in the account store.
- `POST /api/v1/pons/links/unlink` (signed-in session) `{ recipient }`.
- Rate limit for the three link routes: the paid bucket, 30 requests per minute per client (one IPv4 address or one IPv6 /48), shared with the other paid routes. Over it the answer is `429 rate_limited` with `retry_after_s`.
- `GET /api/v1/account/pons` (session or API key with the read scope): linked fee wallets and Pons fee claims, including claims waiting for conversion.
- `GET /api/v1/pons/claim-prepare?token=0x...` (session or API key with the read scope): claimable balance and the unsigned claim transaction to TensorGrid, for a fee wallet linked to your account. Optional `recipient` (the token's creator fee wallet) and `asset` (ETH, USDG or an address) are checked: 400 when malformed or when `asset` is not the fee asset, 409 when `recipient` is not the token's creator fee recipient, 403 when that fee wallet is not linked to your account. When nothing is claimable, `unsigned_tx` is null and `next` says there is nothing to claim yet.
- `POST /api/v1/payments/pons-fees/claim` (session or API key with the run scope) `{ tx_hash, token? }` (`txHash` is accepted as an alias): `201` credited, `202` recorded as waiting for conversion, `200` already recorded. Errors include `no_pons_claim_in_tx`, `multiple_claims_in_tx`, `not_sent_to_tensorgrid`, `wrong_sender`, `recipient_not_linked`, `not_fee_recipient`, `below_minimum`, `not_enough_confirmations`, `tx_already_used`.
- `GET /api/v1/pons/fee-compute-quote?token=0x...`: read-only fee quote. `?tokens=0x...,0x...` quotes up to 20 tokens at once and returns `count` and `quotes`.
- `GET /api/v1/pons/launch/status`, `GET /api/v1/pons/launch/quote-assets`, `GET /api/v1/pons/launch/wallets/{address}/launches`: public Pons Launch API reads.
- `POST /api/v1/pons/launch/preview`, `POST /api/v1/pons/launch/launches` (needs `confirm: true`), `POST /api/v1/pons/launch/launches/{id}`, `POST /api/v1/pons/launch/my-launches`, `POST /api/v1/pons/launch/limits`: need a TensorGrid signed-in session or API key (preview and launches with the run scope, launches/{id}, my-launches and limits with the read scope), plus `pons_api_key` in the body. It is used for that call only and kept out of storage. Preview and launch take the Pons Launch API fields `name`, `symbol`, `image_base64`, `pair_token` (`ETH` by default, as on Pons, `USDG` or an address from quote-assets), `creator_tax_bps` (0 to 1000), the Pons buy back switch (true or false) and `socials` (`twitter`, `telegram`, `discord`, `website`, `farcaster`).
