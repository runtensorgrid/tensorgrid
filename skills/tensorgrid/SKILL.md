---
name: tensorgrid
description: Compare GPU cloud prices and buy AI outputs (images, video, speech, music, transcripts, 3D, QGrid quantum circuit jobs on IBM Quantum hardware) paid in USDG on Robinhood Chain (chain 4663) over x402, with spend checks before every payment. Use when a user wants GPU price comparisons, live GPU offers, or a pay-per-output AI result paid from their own wallet.
---

# TensorGrid skill

TensorGrid gives you multi-cloud GPU prices and pay-per-output AI. Payment is USDG on Robinhood Chain over x402. No API key is needed: the user's own wallet pays, and you never ask for or handle private keys. If the user gives you a TensorGrid API key (starts with tgk_), you can pay from their prepaid credits instead with `POST /api/v1/account/runs` and `Authorization: Bearer tgk_...`, within the key's daily cap.

## Before you start

1. `GET /api/v1/health` and read `components`. Tell the user which parts are `operational` and which are `disabled`, `scheduled` or `restricted`. If `components.output.status` is not `operational`, paid AI runs are not enabled yet: quotes work, and run calls answer 503 `runs_opening_soon` before any payment.
2. Use the MCP server if you can (`POST /mcp`, Streamable HTTP, or `npx -y tensorgrid-mcp` with `TENSORGRID_API_URL`). Otherwise use the HTTP API below. Full reference: https://docs.tensorgrid.run and `/openapi.json`.

## GPU prices (read only)

- `GET /api/v1/gpus?q=h100&sort=min` (MCP: `list_gpu_prices`): price range per GPU type across providers, from the weekly market price data (CC BY 4.0). Credit the source when you show it.
- `GET /api/v1/gpu/offers` (MCP: `list_gpu_offers`): live on-demand offers. Offer to rent one only when `gpu_launch` is operational in `GET /api/v1/status` (MCP: `get_service_status`).
- `GET /api/v1/gpu/summary`: the GPU counts, from one place. `market.gpu_types_tracked` is the GPU types in the weekly market data; `live.gpu_types` is the GPU types with live offers now and `live.gpu_types_rentable` how many are under the rental price cap. Quote these numbers with their label and never mix them.

## Pick a model

- `GET /api/v1/models` (MCP: `list_models`, optional `category`: image, image-edit, image-tools, video, audio, speech-to-text, 3d, text, quantum). Each model lists its `inputs` (name, type, required, limits, default) and its price per unit.
- `GET /api/v1/models/{id}/stats` gives measured success rate and timing once a model has at least 5 runs (`enough_data`). Do not quote timing when it is null. `GET /api/v1/stats/public` gives `paid_runs` (finished runs paid with USDG) and `credit_funded_runs` (finished runs paid with bonus credits) as two separate numbers. Quote them separately and never call credit-funded runs paid usage.
- `GET /api/v1/models/{id}` gives one model with an `example_request`. Send inputs as top-level fields next to `model` and `payer`, e.g. `prompt`, `text`, `image_url`, `audio_url` + `audio_seconds`, `size`, `num_images`, `aspect_ratio`, `duration`, `voice`, `shots`.
- The app Playground can upload an image (or audio for speech to text) and then uses the returned https URL as `image_url` or `audio_url`. Agents and API clients can do the same with `POST /api/v1/uploads` (multipart field `file`, or a raw image body) using a session or API key, then pass the `url`. Files are checked (JPEG, PNG, WebP, GIF, or common audio; no SVG or HTML), metadata is stripped, and they are deleted after 24 hours. Limits: 20 MB images, 60 MB audio. `GET /api/v1/uploads/{id}` is the public file. For MCP, pass a public https URL (or upload first with the API key, then send that URL).
- QGrid (category `quantum`) is the quantum layer of TensorGrid: quantum compute for AI agents, paid per job, receipt onchain, on IBM Quantum hardware. Always tell the user which device ran: `backend` is the IBM device name, and `provider_job_id` is set. Estimated price 4.158 USDG per job (`price_is_estimate`). Get the user's OK first.
  - `qflip-hw` (QFlip): entangled decision, a fair draw between two options (Bell pair) on a real QPU. Needs only `payer`; optional `option_a` and `option_b` (send both or neither, default Yes and No) and `shots`. On a real QPU a few shots can disagree; the decision uses the first agreeing outcome when that happens. 00 picks option A, 11 picks option B. Use it for raffles, giveaways, matchups and yes/no or A/B choices.
  - `qgrid-qpu`: Lab presets via `preset`: `ghz` (multi-party agreement, `qubits` 3 to 5), `grover` (quantum search, `marked` 0 to 3), `qrandom` (fair pick from a list: `items` as a list of 2 to 16 names, or `range_min`/`range_max`, plus `count` 1 to 10), `teleport` (state transfer demo, `state` 0, 1, +, -, +i or -i), `bell`, `bv`, `dj`, or your own OpenQASM 2 circuit in `qasm` (qelib1 gates h x y z s sdg t tdg rx ry rz cx cz swap ccx, one qreg and one creg, up to 8 qubits and 64 gates). Optional `shots`.
  - Application models: `qgrid-qdraw-hw`, `qgrid-optimize-hw`, `qgrid-energy-hw`, `qgrid-entangle-hw`.
  - The run returns `queued`: poll `GET /api/v1/jobs/{id}` (MCP `get_job`) until it is `completed` or `failed`. A failed or timed-out job is refunded, and if hardware is not configured the call returns 503 `hardware_not_configured` (no silent fallback). Counts from real hardware are noisy.
  - MCP: `list_quantum_presets`, then `run_quantum_circuit` (default `target: "hardware"`; `dry_run: true` previews the circuit for free). Answers include `answer`, `counts`, `qubits`, `shots`, `backend` (the IBM device name), `provider_job_id`, `qpu_seconds` and `circuit_hash`. The receipt commits to backend, qubits, shots, circuit_hash, provider_job_id and result.
- Bad inputs return 400 with `error` (e.g. `missing_input`, `bad_url`) and the `field`. URLs must be public https links.

## Random draws for apps (raffles, giveaways, game outcomes, reveal orders)
- `POST /api/v1/random/quote` (MCP: `quote_random_draw`): free. Body `{ mode, items | min+max, count, client_seed, list_hash, label, shots }`. Modes: `pick` (count winners, no repeats, from 2 to 100 `items` or a range), `shuffle` (full order, up to 1,000 entries), `dice` (count rolls from min to max, default 1 to 6), `coin` (count flips). Returns `request_hash` and the exact price for `hardware` (IBM Quantum, estimate) and `simulator`. Tell the user to publish `request_hash` before the draw.
- `POST /api/v1/random/draw` (MCP: `random_draw`) with `backend: "hardware"` (model `qgrid-draw-hw`) or `"simulator"` (model `qgrid-draw`, software random numbers, for tests). x402 with `payer`, or credits with an API key. Hardware jobs come back `queued`: poll `get_job`. Get the user's OK on the price first.
- The result has `draw.outcome`, `draw.request_hash`, `draw.bits_hash`, `draw.seed`, every measured bit in `shot_bits`, and `links.draw_verify_url`. `GET /api/v1/random/draws/{leaf}` (MCP: `verify_random_draw`) recomputes it for anyone. Say "measured on IBM Quantum hardware" for hardware draws and "simulator" for simulator draws. Never call it certified randomness.

## Let TensorGrid pick the target (auto-route)
- `POST /api/v1/route/quote` (MCP: `quote_route`): `{ job, constraints }`. `job.type` is `quantum` (`qasm` or `preset`), `model` (`category` or `models`, plus inputs such as `prompt`) or `gpu` (`gpu`, `min_vram_gb`, `minutes`). Constraints: `max_price_usdg`, `need_real_hardware`, `max_wait_seconds`. Returns `chosen` with `reasons`, `alternatives` with exact prices and why each was not picked, and `run` (how to pay for it). Free.
- `POST /api/v1/route/run` (MCP: `route_job`) runs the pick through x402 or credits. GPU rentals are not started by route/run; use the rental calls it returns.
- Only targets that run today are compared. Show the user the reasons and the price before paying.

## Buy one output

1. Show the price first: `POST /api/v1/quote` with `{model, payer, ...inputs}` (MCP: `get_quote`). Quotes do not touch the spend cap.
2. Get the user's OK for the exact USDG amount. Then `POST /api/v1/x402/{model}` with `{payer, ...inputs}` (MCP: `pay_and_run` without `payment`). The spend cap checks that the amount fits; it counts toward the cap only once the payment is verified.
   - 403 means the spend check refused. Nothing was charged. Tell the user the reason, do not retry around it.
   - 402 gives `accepts[]`.
3. Pay with the user's wallet:
   - `exact` (EIP-3009): have the wallet sign `accepts[scheme=exact].extra.typed_data` (a USDG `TransferWithAuthorization`) with `eth_signTypedData_v4`. The wallet needs USDG only; our relayer pays the ETH gas. If `/.well-known/x402` shows `exact_status: "paused"`, use credits or retry shortly.
   - Do not send a plain USDG transfer to pay for a run. The hosted service refuses a transfer `tx_hash` (`transfer_proof_not_accepted`), because it does not prove who is asking. To pay without signing each run, sign in and add credits, then use an API key (MCP: `run_with_credits`). A smart account (ERC-4337) that cannot sign EIP-3009 adds credits with a plain transfer to `deposit.pay_to` (credited to the sending address after 40 blocks, no hash needed), signs in with ERC-1271, then uses an API key.
4. Retry with `X-PAYMENT` (MCP: `pay_and_run` with `quote_token`, `payment` and an `idempotency_key`). Include `quote_token`. Send the same `Idempotency-Key` on every retry so a retry never makes a second job.
   - Step by step instead of x402: `get_quote` -> `commit_quote` -> wallet pays -> `submit_payment` (HTTP: `POST /api/v1/quote/{id}/commit`, then `POST /api/v1/jobs`).
   - `retryable: true` (settlement in progress) means wait a few seconds and retry the same call.
5. Show the result and its receipt from the signed `links.receipt_url` in the run answer (MCP: `get_receipt` with `job_id`, `exp`, `sig`). Runs are private: a bare job id opens nothing, and signed links expire after 7 days. `GET /api/v1/receipts` with the user's API key (MCP: `list_receipts`) lists their own receipts; receipts are private. Anyone can check a receipt hash with `GET /api/v1/receipts/verify/{leaf}`.

## Rules for agents

- Never ask for, store or print a private key or seed phrase. Signing happens in the user's wallet.
- Always show the USDG amount and get a yes before step 2.
- Check `GET /api/v1/policy?payer=0x...` (MCP: `check_spend_policy`) if the user asks about limits. Anyone sees the cap; only the wallet itself (signed in, or with its API key) sees what it spent today.
- If a paid run fails, the amount goes back to TensorGrid credits on the paying wallet's account automatically (status `refunded_to_credits`). If a GPU paid over x402 never becomes ready, the full payment goes into the paying wallet's account credits as cash credit, once (HTTP 500 with the job JSON, status `refunded_to_credits`, ledger entry in `refund.credit_entry`). A paid failure is HTTP 500, not 502. Say so plainly. Credits can be used for runs and GPUs, or withdrawn to the same wallet on request.
- A GPU rental's `ends_at` is empty until the machine is ready, then it is the ready time plus the paid minutes. While it boots, `start_deadline` is when it is given up and refunded. x402 rentals also show in the paying wallet's account (`GET /api/v1/account/gpu/rentals`).
- `GET /api/v1/token/holder?address=0x...` (MCP: `check_token_holder`) reads the token balance of any wallet, read only, no payment. Holder tiers are live. The answer has `tier` (0 to 3), `cashback_bps` and `balance_compact` (the exact figure stays in `balance`). After a paid run or GPU rental a wallet gets 2% (Tier 1, from 500K of the token), 5% (Tier 2, from 2 million) or 10% (Tier 3, from 10 million) of the net fee back as bonus credits (used for runs and GPUs, they can't be withdrawn). Credits only, no USDG payout.
- Errors are `{error, message, request_id}`. Show `message` to the user.
- Asset is USDG `0x5fc5360D0400a0Fd4f2af552ADD042D716F1d168` (6 decimals). Network `eip155:4663`.
