# Changelog

All notable changes to TensorGrid are recorded here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html). Dates are in 2026.

Component states use the status page vocabulary: Operational, Degraded, Outage, Disabled (built, switched off), Scheduled (not enabled yet) and Restricted (owner only).

## [0.23.4] - 2026-12-26

### What changed since 0.23.3

### Wallet Spend Guard

- Optional per-wallet spend limits (rolling 1-hour, 24-hour, and per-run USDG caps), concurrent job limit, allowed products (`ai`, `gpu`, `cpu`, `qpu`), and instant pause/unpause. Checked on every paid job before anything is charged, for prepaid credits and direct x402 payments. Set it in the app under Account, Settings (https://app.tensorgrid.run), or via `/api/v1/account/spend-guard`.
- API: `GET`, `PUT`, `PATCH` and `DELETE /api/v1/account/spend-guard`, plus `POST /api/v1/account/spend-guard/pause` and `POST /api/v1/account/spend-guard/unpause`. Only the wallet owner changes settings or resumes from a signed-in session. An agent can pause its own wallet.
- Docs: https://docs.tensorgrid.run/#spend-guard.

### Agents and MCP

- Hosted MCP at `https://mcp.tensorgrid.run/mcp` now has 60 tools with `get_spend_guard` and `pause_spend_guard`.
- Published `tensorgrid-mcp`, `@tensorgrid/mcp`, and `tensorgrid` 0.23.4 on npm.
- Updated Official MCP Registry `run.tensorgrid/mcp@0.23.4`, `skill.md`, `llms.txt`, `llms-full.txt`, and docs.

## [0.23.3] - 2026-12-24

### What changed since 0.23.2

### Pons creator fees to TensorGrid credits

- Creators of Pons v3 tokens on Robinhood Chain can turn their creator fees into TensorGrid credits and pay for GPUs, CPUs, AI models and IBM Quantum jobs. The fee wallet is linked to the account once with a gasless signature, the fees are claimed from the Pons fee escrow to the TensorGrid settlement address, and the claim transaction is submitted to add the credits.
- USDG fees are credited 1:1, from 0.1 USDG, after 40 confirmations, once per transaction, for claims up to 7 days old. Fees in ETH or any asset other than USDG are recorded on the account as waiting for conversion.
- New account page: https://app.tensorgrid.run/account/pons, with the settlement address and Copy button, linked fee wallets with Unlink, claim submission and the list of claims. The redesigned card shows the three steps, linked wallets and claims.
- New routes: `GET /api/v1/pons/claim-prepare`, `POST /api/v1/payments/pons-fees/claim`, `GET /api/v1/account/pons`, the wallet link routes, `GET /api/v1/pons/fee-compute-quote`, and the Pons Launch API routes for agents.
- New MCP tools: `pons_fee_compute_quote`, `claim_pons_fees` and `pons_launch_token`.
- Docs: https://docs.tensorgrid.run/#pay-pons. Integration page: https://tensorgrid.run/integrations/pons.

### Strike with the FLOPX route

- Before picking an offer, Strike now asks FLOPX /v1/route (with src=tensorgrid) for the GPUs each open marketplace reported free, lowest price first, and the cheaper listings FLOPX passed over and why. The answer is recorded in a new `flopx_route` field on the Strike result (API and MCP) as the free-market view checked before the pick, next to the offer Strike picked and the price it confirmed live. When a Strike offer comes from a FLOPX marketplace, offers FLOPX listed as free move ahead and offers FLOPX passed over move back. FLOPX free counts can be up to about 5 minutes old, and Strike checks each offer live before it pays. If FLOPX is slow or unavailable, or the GPU has no FLOPX id, Strike picks from its live offers as usual.
- Docs: https://docs.tensorgrid.run/#strike.

### Docs and OpenAPI fixes

- The FLOPX route link in the Strike docs, the skill, llms.txt and llms-full.txt opens the FLOPX route page at https://flopx.xyz/route. The OpenAPI Strike responses list every Strike field together with flopx_route. llms-full.txt links point to the docs and examples on GitHub. The docs reference lists the Pons fee wallet link routes and the Pons Launch API routes. A price request with no model answers model_required.

### Packages

- The hosted MCP server at `https://mcp.tensorgrid.run/mcp` has 58 tools.
- Published `tensorgrid-mcp`, `@tensorgrid/mcp` and `tensorgrid` 0.23.3 on npm.

## [0.23.2] - 2026-12-19

### What changed since 0.23.1

### Raeto Settle integration: compact 3-way Pay with Raeto switch and updated help

- Add credits now uses a compact 3-way payment switch: Pay normally, Pay with TGRD, and Pay with Raeto.
- The in-app help panel (?) under Pay with Raeto explains that Raeto Settle invoices come from Raeto's Settle API or MCP, links directly to https://docs.tensorgrid.run/#pay-raeto, and points pay-per-call AI agents to https://api.raeto.cc/mcp/s/tensorgrid-a4c7f4.
- Raeto Settle configuration hardening: if `TENSORGRID_RAETO_SETTLE_POOLS` is set with no valid address, unbound invoice claims fail closed (`unknown_swap_pool`) instead of accepting any pool.

### Raeto MCP integration and x402 discovery

- Raeto MCP catalog expanded to 38 tools (20 free public read-only tools and 18 paid tools) at `https://api.raeto.cc/mcp/s/tensorgrid-a4c7f4`, alongside the full 55-tool hosted MCP server at `https://mcp.tensorgrid.run/mcp`.
- x402scan and Coinbase Bazaar discovery: OpenAPI now declares `x-payment-info` on paid x402 routes, unauthenticated empty-body probes return HTTP 402 with Bazaar input schemas, and MCP docs link to the Glama connector.
- Published `tensorgrid-mcp`, `@tensorgrid/mcp`, and `tensorgrid` 0.23.2 on npm.

### FLOPX Strike integration: live FLOPX market price line

- Strike GPU orders now display the live FLOPX market reference price right next to the max hourly rate (requests include `&src=tensorgrid`).


## [0.23.1] - 2026-12-18

### What changed since 0.23.0

### QPU pack live on the hosted service

- QPU device comparison and quotes (`GET /api/v1/qpu/devices`, `POST /api/v1/qpu/quote`), hybrid jobs on quantum simulation and on IBM Quantum hardware (`GET /api/v1/hybrid`), and ML-DSA-65 post-quantum receipt signatures (`GET /api/v1/receipts/pq-key`) are live on the hosted service.

### Retry-safe rentals and bookings over HTTP and MCP

- The MCP tools `rent_gpu_with_credits`, `rent_cpu_with_credits` and `create_booking` take an optional `idempotency_key`. Without one, the tool makes a key and returns it, and the same call within 5 minutes reuses it. A retry with the same key returns the first rental or booking and never starts a second machine or takes a second hold.
- Available on the hosted MCP server and in the npm packages `tensorgrid-mcp` and `@tensorgrid/mcp` 0.23.1.
- OpenAPI lists the `Idempotency-Key` header on `POST /api/v1/account/gpu/rentals`, the same as on `POST /api/v1/account/cpu/rentals` and `POST /api/v1/account/bookings`. The HTTP API already honoured the header on all three.

### Status checks recover by themselves

- QPU hardware: after a failed time check the status stayed degraded until the server restarted. It now checks again on each status request and goes back to operational as soon as a check passes.
- Market data jobs: after a failed provider check the status could stay at outage for up to 10 minutes, even when quotes already worked. A failed check now counts for at most 60 seconds, and a successful quote or provider check clears it.
- Direct GPUs uses the same 60 second window for its status.

## [0.23.0] - 2026-12-17

### What changed since 0.22.4

### Hourbox: prepaid GPU time as a token

- Buy an Hourbox: one GPU type, a number of minutes and a locked rate (the live lowest rate for that GPU type when you buy). Paid in USDG from credits or with x402.
- The token is an ERC-721 on Robinhood Chain (Hourbox, HBOX, contract [0x05bbb815c11eef631aa27bd11ecebffa36f363cf](https://robinhoodchain.blockscout.com/address/0x05bbb815c11eef631aa27bd11ecebffa36f363cf)). Hold it or send it to any wallet.
- Redeem it on TensorGrid: the wallet that holds it signs, TensorGrid sends it on chain and pays the gas, and the token is used up. A GPU redeem starts a Strike for that GPU type with the locked rate as its max: billed per second at the live rate, never above the locked rate, and the unused balance is returned to credits. A credits redeem moves its value to credits.
- Checks before anything is used: the holder, one redeem per token, a live offer at or under the locked rate, the redeem-by date (30 days for a GPU; credits any time), one running GPU per account.
- Receipts: the mint transaction carries the buy receipt hash (`GET /api/v1/hourbox/receipts/{hash}`); the redeem transaction is the redeem receipt.
- New routes under `/api/v1/hourbox` and `/api/v1/account/hourbox`, the app page GPUs, Hourbox, and 6 MCP tools: quote_hourbox, buy_hourbox, get_hourbox, list_hourboxes, start_hourbox_redeem, redeem_hourbox.
- Prepaid GPU time for compute on TensorGrid.
- Live on the hosted service from 0.23.0. On a self-hosted server it is off by default: `TENSORGRID_GPU_HOURS=1` and `TENSORGRID_GPU_HOURS_CONTRACT` turn it on.

### Strike: receipts name the real funding

- Strike receipts and the order card name what paid for the run: USDG, bonus, TGRD credits or a mix, with the TGRD part shown on settlement. A failed run paid with TGRD says it came back as TGRD credit.

### QPU pack: quantum compare, hybrid jobs and post-quantum receipt signatures (flag `TENSORGRID_QPU_PACK`)

- QPU compare (read only): `GET /api/v1/qpu/devices` lists our simulator, IBM Quantum devices and Amazon Braket devices (comparison only), and `POST /api/v1/qpu/quote` estimates one quantum job: seconds of QPU time and our price where TensorGrid runs it (simulator: flat per job; IBM hardware: per second of QPU time, the quote is the most you pay).
- Hybrid job: one job, one payment, one receipt. A quantum step makes 32 random bits, then a FLUX.1 [schnell] image is made on GPU servers with those bits as its seed. `qgrid-hybrid-image` runs the quantum step on our simulator (quantum simulation) and `qgrid-hybrid-image-hw` uses IBM Quantum (off unless the host sets `TENSORGRID_HYBRID_HARDWARE=1`). `GET /api/v1/hybrid` describes both.
- Post-quantum receipt signatures: receipts can carry an ML-DSA-65 (FIPS 204) signature. `POST /api/v1/receipts/verify` checks any receipt by its hash, the on-chain anchor and the post-quantum signature, and `GET /api/v1/receipts/pq-key` gives the public key.
- 4 new MCP tools: list_qpu_devices, quote_qpu_job, run_hybrid_job, verify_receipt.
- Live on the hosted service: `TENSORGRID_QPU_PACK=1` is on, so QPU compare and quote, the hybrid job on quantum simulation and ML-DSA-65 post-quantum receipt signatures all work. The IBM Quantum hardware hybrid job (`qgrid-hybrid-image-hw`) is live on the hosted service too. On a self-hosted server the QPU pack is off by default: `TENSORGRID_QPU_PACK=1` turns it on, and while it is off these routes answer 503 paused and nothing is charged.

### Public stats

- Public stats response is simpler: repeated and internal fields removed.

### MCP

- 10 new tools (6 Hourbox, 4 QPU pack), 55 in total with `claim_raeto_settle` from 0.22.4, the same list on the hosted server and in the npm package 0.23.0.

## [0.22.4] - 2026-12-17

### What changed since 0.22.3

- Raeto Settle integration: pay a Raeto Settle invoice from your Stock Tokens or WETH on Robinhood Chain. Settle swaps them to USDG and sends it to TensorGrid's pay-to address, then you claim it once and the exact invoice amount is added to your credits. The credits pay for AI runs, GPU and CPU rentals, bookings and QPU jobs.
- API: `POST /api/v1/payments/raeto-settle/claim` (also `/v1/payments/raeto-settle/claim`) with `{"invoiceId":"inv_...","txHash":"0x..."}`, signed in with your wallet or an API key with the run scope. Answers `201` credited with `amount_usdc` and `entry_id`, or `200` with `already: true` on a repeat.
- Checks before any credit: the invoice is paid, pays USDG to TensorGrid's pay-to address and has a valid amount; the transaction was sent by the signed-in wallet, succeeded on Robinhood Chain (chain 4663) with 40 confirmations, is at most 7 days old and is not a signed x402 payment. Each invoice and each transaction is credited once, on the same lock as deposits and signed payments.
- App: Add credits now has a "Paid with Raeto Settle?" box. Enter the invoice ID and the transaction hash, press Claim credits, and see the amount added and your new balance. The ledger shows the entry as a Raeto Settle payment.
- MCP: new tool `claim_raeto_settle` (`invoice_id`, `tx_hash`), 45 tools on the hosted server and in the npm package 0.22.4.
- Docs: a new Pay with Raeto Settle section (steps, request and answer, MCP example, checks and every error code), plus `llms.txt`, `llms-full.txt`, the agent skill and the MCP guide.

## [0.22.3] - 2026-12-17

### What changed since 0.22.2

- Invites, free first run and gift links: a short operator list of wallets, with an end time, can skip only the per network daily limits and the same network review until that time. After the end time the list stops by itself. Every other rule stays the same. Settings: `TENSORGRID_TEST_ALLOWLIST_UNTIL`, `TENSORGRID_TEST_ALLOWLIST_FILE` (read again when the file changes) and `TENSORGRID_TEST_ALLOWLIST_WALLETS`.

## [0.22.2] - 2026-12-16

### What changed since 0.22.1

- Smart accounts can pay per run with a signed payment (x402 exact): a deployed smart account's own ERC-1271 signature is checked with the account on chain before anything moves, then settled with the USDG transfer that takes the signature as bytes. Wallet signatures work as before.
- Deposits: a signed payment pasted as a deposit now gets a plain answer: signed payments pay for runs and are not counted as deposits, so use a plain transfer or your account's deposit address. The smart accounts docs now give the same 0.1 USDG minimum as the rest of the docs.
- Contract check: with a session or API key the daily count is per account (50 a day by default) instead of per connection, and partners can have a higher limit. Without sign-in it stays 10 a day per connection.
- Operators: an owner tool credits once, by hand, a signed payment that was meant as a deposit, and holds that transfer so it can never be credited twice.

## [0.22.1] - 2026-12-16

### What changed since 0.22.0

- Withdrawals: a payout can also be recorded when the USDG was sent from a separate payout wallet set by the operator, not only from the pay-to wallet. Nothing changes for users.

## [0.22.0] - 2026-12-16

### What changed since 0.21.0

- Privacy settings in the app (Account, Settings, Privacy) and a new page: what is public and what is private (/privacy).
- Private mode (off by default): runs that end while it is on are locked with a key made from your wallet signature. Only you can open them.
- History auto-delete: keep (default), 7 days, or don't store. Only the content goes; the run row stays and shows "content deleted".
- API key scopes: read, run and money. Old keys keep exactly what they could do before.
- Share links for one output (a set time or one view, end it any time), data export, hide amounts, and a devices list with sign out per device.
- MCP package 0.22.0 (44 tools: 2 new).

### Private mode

- Turn it on in Settings. The wallet signs a fixed text (app, purpose, version 1, chain 4663, account) twice; the app checks both match, makes an X25519 key on the device and sends only the public key. Wallets with a changing signature get a server-held lock instead, labelled as one TensorGrid holds.
- A run that ends while it is on is locked right after: TensorGrid fetches the output, encrypts the prompt, inputs, output and files with a new random key (AES-256-GCM, 1 MiB chunks), wraps that key for the public key, then removes the provider link and its copies of the prompt. Files up to the output size limit, video and audio included.
- Open it in the app by signing again, on any device. GPU and CPU rentals, bookings and random draws carry no content and are not changed.
- Agents: an API key can hold its own X25519 public key (`POST /api/v1/account/keys/self/private-key`); its runs are locked for it too. New `GET /api/v1/account/jobs/{job_id}/locked` and file routes.
- Turning it off locks no new runs; locked results stay locked and still open with the same wallet. Lost wallet: locked results can't be opened by anyone.

### Privacy settings

- History: `PATCH /api/v1/account/privacy` with `history` keep, 7d or none (about one hour after the run). Content is the prompt, inputs, output and result; model, cost, time and receipt stay.
- Share links: `POST /api/v1/account/shares` for one output file, 1 to 168 hours or one view; `DELETE /api/v1/account/shares/{id}` ends it. The token sits after # and never reaches server logs. Locked results share with that one file's key after #.
- Export: `GET /api/v1/account/export` (runs, receipts, ledger, settings, locked results as stored; never secrets). No import.
- Hide amounts: an eye button next to the balance in the header and in Account. The choice is saved on the account.
- Devices: each session shows its browser and system (no IP address) and last active time. `DELETE /api/v1/auth/sessions/{id}` signs one device out.

### API keys

- Scopes: read, run, money. New keys default to read and run. Keys made before 0.22.0 keep read and run, exactly as before. A key with money can request withdrawals, which go only to the account's own wallet. Gift links, privacy settings and key management stay session only.

### MCP and docs

- 2 new tools: `get_locked_result`, `set_result_key`. 44 tools on the hosted server and in the npm package `tensorgrid-mcp` 0.22.0. Tool texts use "returned to credits" wording.
- Docs: new Privacy and Private mode section with the lock format and a Node example, scopes in API keys, reference rows and OpenAPI for every new operation.

## [0.21.0] - 2026-12-15

### What changed since 0.20.1

- CPU machines: compare and rent machines with no GPU, paid per second from credits, with the same meter, stop and receipts as GPU rentals.
- Book ahead: book a GPU or a CPU machine for a later start, paid up front from credits. It starts on its own at the booked time.
- MCP package 0.21.0 (42 tools: 5 new).

### CPU machines

- New list of live CPU-only machines (vCPUs, memory, storage, regions) with our rate per hour: `GET /api/v1/cpu/offers`. Same price cap and rate method as GPUs.
- Rent one from credits with `POST /api/v1/account/cpu/rentals` (instance_type, cloud, region, SSH key, max_minutes, optional idle stop). A hold for up to max_minutes, billed per second once the machine is ready, and the unused balance is returned to credits when it stops.
- Check and stop it with `GET` and `DELETE /api/v1/account/cpu/rentals/{job_id}` (the same record as a GPU rental, also listed in My instances). Ledger entries and invoices name the CPU machine.
- App: new "CPU machines" view at `/gpus/cpu` with Rent and Book buttons on each machine.
- CPU rentals are counted apart from GPU rentals in the public usage numbers (`cpu_rentals`, `cpu_seconds`).

### Book ahead

- Book a GPU or a CPU machine for a start time from 5 minutes to 7 days ahead: `POST /api/v1/account/bookings` with kind, instance_type, cloud, optional region, minutes, start_at (or starts_in_minutes) and an SSH key. Credits only.
- The booked rate times the minutes is held from your credits when you book. At the start time the machine starts on its own. Billing is per second once it is ready and the unused balance is returned to credits.
- If the booked machine is busy at the start time, the same machine type starts in another region or cloud, never above the booked rate. It keeps trying every minute for 15 minutes; if nothing fits, the booking ends as "could not start" and the whole amount is returned to credits.
- Cancel before the start time with `DELETE /api/v1/account/bookings/{booking_id}`: the whole amount is returned to credits as unused balance. After the start, stop the machine from My instances.
- `GET /api/v1/account/bookings` and `GET /api/v1/account/bookings/{booking_id}` show the status (scheduled, started, completed, cancelled, could_not_start), the rental once started, what was charged and returned, and the ledger invoices. `GET /api/v1/bookings` shows the rules and whether bookings are on.
- The scheduler keeps its state in the shared store and picks up after a restart; one lock per booking, so a booking never starts twice.
- Up to 3 open bookings per account. Settings: `TENSORGRID_BOOKINGS` (on by default, `0` pauses new bookings), `TENSORGRID_BOOKINGS_MAX_OPEN`, `TENSORGRID_BOOKINGS_MIN_LEAD_MINUTES`, `TENSORGRID_BOOKINGS_MAX_LEAD_DAYS`, `TENSORGRID_BOOKINGS_START_WINDOW_MINUTES`, `TENSORGRID_BOOKINGS_RETRY_SEC`, `TENSORGRID_BOOKINGS_SWEEP_SEC`.
- App: new "Book ahead" view at `/gpus/book` with the booking form and Your bookings (cancel before the start).

### MCP and docs

- 5 new tools: `list_cpu_offers`, `rent_cpu_with_credits`, `create_booking`, `list_bookings`, `cancel_booking`. 42 tools on the hosted server and in the npm package `tensorgrid-mcp` 0.21.0.
- Docs: new CPU machines and Bookings sections, API reference rows, FAQ entries and OpenAPI for all 9 new operations.
- Roadmap: CPU machines and Book ahead in Phase 5 are live.

## [0.20.1] - 2026-12-15

### What changed since 0.20.0

- Free first run: a new wallet can claim 1 USDG of bonus credit once, 200 claims in total and 50 USDG per UTC day.
- Open models (fewer filters), opt-in only.
- Contract check (optional, free) and the deep contract scan listing (optional). An exploit check.
- MCP package 0.20.1 (37 tools).

### Free first run

- A new wallet can claim 1 USDG of bonus credit once ("Your first run is on us") for AI models, images and short GPU runs. The app shows a slim bar above the header on every app page with a Claim button, what is left of today's budget and a countdown to the reset. After a claim the bar says the 1 USDG was added to your credits.
- One claim per wallet and one per device, new wallets only (no credits added, no paid runs, nothing spent), and a per network daily limit.
- 200 claims in total and a budget of 50 USDG per UTC day for everyone together. The day's budget starts again by itself at 00:00 UTC and the program ends by itself after the 200th claim. The website shows a small strip while it is on.
- It is a bonus credit, ledger type `first_run`: it can't be withdrawn, moved to another wallet or used for gift links. Team and test wallets are not counted in the public numbers.
- API: `GET /api/v1/first-run` (public status), `GET /api/v1/account/first-run`, `POST /api/v1/account/first-run/claim` (session), and the owner switch `POST /api/v1/admin/first-run/settings` with `{"paused":true}`. Off by default on a live host: `TENSORGRID_FIRST_RUN_ENABLED=1` turns it on. No new MCP tool.

### Open models (fewer filters)

- New opt-in group "Open models (fewer filters)", category `open`, with one open-weight text model for adult-legal content: `open-dolphin-mistral-24b` (Apache 2.0). It runs with fewer content filters: the model is tuned to refuse less.
- Opt-in only: not in the default model list or its total, never a default, and auto-route never picks them unless `job.models` names the id. List them with `GET /api/v1/models?category=open`.
- Every request needs `accept_open_terms: true` (18 or older). Without it the answer is `400 open_terms_required` and nothing is charged.
- Harmful requests are refused before payment: our own word check (spacing, look-alike letters, leetspeak and repeated letters are folded first, encoded parts such as base64 and hex words inside normal text, URL-encoding, character codes with or without separators, rot13 and reversed text are decoded and read too, and Hindi and Hinglish words are checked too) and then a classifier check read every text input before a quote is made. They refuse sexual content involving minors; sexual or nude content of a named or identifiable person, or content described as without consent; planning or instructions for weapons or attacks that can cause mass harm; writing malware or ransomware; instructions for suicide or self-harm; and finding or exposing a person's private information (doxxing), with `400 prompt_blocked`. If the classifier cannot run, the request is not quoted (`503 prompt_check_unavailable`). A refused prompt is never charged. The checks are automated, so now and then they can refuse a fine prompt or miss a bad one.
- Same as every model: exact USDG quote before you pay, the same spend cap and checks, the same anchored receipt, and a failed run goes back to your TensorGrid credits.
- MCP: `list_models` takes category `open`, the main MCP model tools take `accept_open_terms,` and `max_output_tokens` starts at 256 for the open text model.
- Roadmap: the Phase 5 item "Open models, fewer filters" shows Done.

### Contract check (optional, free)

- New `GET /api/v1/contract-check/{address}` and MCP tool `contract_check`: a free exploit check of a contract that is live on Robinhood Chain (chain 4663), done by an independent exploit checker on a fresh test chain. The contract's source must be verified.
- Only runs when you call it. It is never used for quotes, payments or routing, never a default, and a payment never waits on it.
- Fails open: a busy, slow, paused or over-limit checker gives `status: check_unavailable` (HTTP 200) and nothing else on TensorGrid is affected. Status shows it as a "Contract check (optional)" component.
- Plain answer: found, a short summary, attempts, conditions checked, contract name when known and checked_at, with the line "This is an exploit check. Read the result together with your own review of the contract." If found is true only a summary and a flag are returned, never exploit code.
- Results are cached for 6 hours per address. Each connection gets 10 checks a day and TensorGrid keeps a daily cap in total. A wallet address answers `no_contract` without using any of the quota.
- MCP: 36 tools on `/mcp` (35 before).

### Deep contract scan listing (optional)

- New `GET /api/v1/deep-contract-scan/offer` and MCP tool `deep_contract_scan_offer`: a listing of a deeper paid exploit scan of Solidity source, done by an independent exploit checker. Read only and free.
- Direct pay: agents pay the scan endpoint themselves over x402 (0.10 USDG per scan, network eip155:4663). TensorGrid handles no money for it, takes no fee, makes no call to the checker and never sees the source or the result. No markup at launch.
- Never a default and never picked by the router. It is not in the model list, not in quotes and not in any payment path. Paused while the scan address is not set or `TENSORGRID_DEEP_SCAN=0`.
- The offer pins the network, asset, amount and pay-to so an agent can compare them with the scan endpoint's 402 answer. It says plainly that the source is read by the scan provider's server.
- Status shows a "Deep contract scan (optional)" component.
- MCP: 37 tools on `/mcp` (36 before).

## [0.20.0] - 2026-12-14

### What changed since 0.19.17

- IBM Quantum hardware is priced per second of QPU time at 1.76 USDG. You get a quote for your exact job before paying, you pay the quote, and only the QPU seconds that were used are charged. The unused balance is returned to your TensorGrid credits (to TGRD credit, at the value you paid, when you paid with TGRD).
- Unused balance is its own thing, never called a refund: Billing shows Unused balance returned apart from Refunded, and the ledger types are `unused_balance` and `tgrd_unused_balance`. New API fields `unused_returned_to_credits`, `unused_balance_entry` and `unused_balance_returned_usdg`; the old `refunded_*` names stay for a while as deprecated aliases. A refund is only a failed run or a GPU that never started.
- The Direct GPUs route is paused for this release. Every Direct GPUs route answers `503 direct_route_paused` and nothing is charged. Status, docs, the GPUs page, the Rent screen and `/direct-gpus` point to normal GPU rentals, which are unchanged.
- A GPU rented over x402 is checked against the live offer list right before the payment is taken. If the offer cannot start, the answer is 409 with a plain reason and nothing is charged. An offer that is busy in every region now says so (`offer_not_available`).
- A paid run or rental that fails after payment answers 502 (422 when the model refused the input) and the money goes back to your credits. Before, it answered 500.
- `GET /api/v1/account/jobs` lists newest first, takes `limit`, and shows a GPU rental as `starting` or `running` until it has ended.
- The live meter of a GPU rental shows the same whole seconds that are charged.
- GPU offers have `our_usdg_per_hour` next to `our_usdc_per_hour`.
- Cashback is described as a cashback rate by tier, in the token page, docs, roadmap, API and MCP text. No cost or margin wording is shown anywhere.
- The invite page shows a clear wait message when the network is rate limited, and the wallet bar says so when a network switch is cancelled or fails.
- The old unversioned routes without a replacement (such as `/api/instances` and `/api/v1/generate`) send the Sunset header too. A payment header that is too large answers a JSON 431 at the edge as well.
- The daily holder tier snapshot retries a busy RPC before it splits a range, so it finishes; asking for it before the first one exists starts it.
- Roadmap: Phase 4, Keystone: Holder Tiers and Referrals, is done (holder check, three tiers with cashback in credits, invites and gift links, the cashback CSV statement and the daily public tier snapshot). Open models with fewer filters are not shipped yet, so that item moved to Phase 5 as a carried-over item.
- MCP package 0.20.0 (35 tools).

### QPU hardware and unused balance

- IBM Quantum hardware is now priced at 1.76 USDG per second of QPU time. Before you pay you get a quote for your exact job from its circuits and shots, and the quote is the most you can pay, so fewer shots cost less: one circuit at 1,024 shots is quoted at 4.15184 USDG and `qflip-hw` at 256 shots at 3.6784 USDG.
- You pay only for the QPU seconds used, never more than the quote. The unused balance goes back to the paying wallet's TensorGrid credits automatically, once (TGRD-paid jobs as TGRD credit). Credits jobs hold the quote and charge only the used part. Jobs show `usage_settlement` and `unused_balance`.
- Each hardware job is sent to IBM with a QPU time limit built from its quote.
- Multi-circuit jobs (`qgrid-energy-hw`, `qgrid-entangle-hw`) are now quoted for all of their circuits.
- Hardware jobs are refused before payment when the shared QPU time left is low, with a plain message. Nothing is charged.
- Unused GPU and Direct GPU time returned to credits is shown as "Unused balance returned to your credits", not as a refund. New fields `unused_balance` and `unused_state`; the old `refund` fields stay for older clients.
- GPU rentals paid once show the unused balance on the rental card.
- QPU text explains the per-second flow and shows 1.76 USDG per QPU second as our price, with no cost basis, margin or estimate wording. Hardware models no longer carry `price_is_estimate`.

### Owner decisions for 0.20.0

- Direct GPUs is off for this release, even if the server settings switch it on. Every Direct GPUs route answers `503 direct_route_paused` with a plain note, status shows the route as paused, the docs, llms.txt, the GPUs page and the app point to normal GPU rentals, and the Direct GPUs MCP tools are not listed. Nothing is charged. Rentals that were already running are still finished and settled. Normal GPU rentals are unchanged.
- Paid IBM Quantum hardware jobs stay enabled at 1.76 USDG per QPU second. The QPU quota guard stays on.
- A failed paid run returns the money to credits. On-chain refunds stay off.

### Fixes from the 0.19.17 check

- Deposits: the minimum is 0.1 USDG everywhere. Small transfers below it are kept and shown, never lost, and count once they add up.
- A failed paid run now answers with a failure status and the job JSON, and the money comes back once. A GPU that never becomes ready charges nothing.
- Leftover GPU time is called unused balance returned to credits everywhere: ledger, rentals, legal page.
- Paid requests must match their quote: other inputs get 409 quote_input_mismatch and nothing is charged.
- Sign in: the signed message must match this site, its URI and chain; a used nonce is refused. New session list and Sign out everywhere in Settings.
- Wallets: a wallet picker when more than one wallet is installed, a clear note when the network switch is cancelled, and sign out clears the shown address.
- GPUs: a multi-GPU offer over the price cap says so with the whole machine price; offers paused after a failed start are not shown as the lowest price; stopped rentals say why they stopped.
- Models: one rule for timing (from 5 runs) and the reliability score (from 20 runs), shown on the model page.
- QGrid Lab links open the simulator unless they ask for hardware.
- Pay with TGRD over x402 is documented: name the payer, allow the TGRD asset, approve Permit2 once.
- llms.txt has no broken lines, and llms-full.txt is published with the agent skill and the main docs.
- Public prices show what you pay, with no cost basis or margin lines (GPU, models, docs, legal). Answers no longer carry margin or list price fields. Every `*_usdc` amount also comes as `*_usdg`.
- Clearer errors: long-valid signatures, too large payment headers (431), upper case model ids, old addresses moved with 301, and error notices stay on screen longer.
- Public stats leave out team and test wallets.

## [0.19.17] - 2026-12-13

- Changed: Direct GPUs page removed from the website; renting stays in the API and MCP.

## [0.19.16] - 2026-12-13

- Added: Direct GPUs is public. SSH GPUs from an outside GPU market, rented through TensorGrid over x402 and paid in USDG on Robinhood Chain, at the price the market quotes. Six tools on the hosted MCP server (41 tools in total), the API routes in the OpenAPI document under the tag Direct GPUs, and a section on the GPUs page, in the docs and in llms.txt. It is never the default and never picked by the router: it is used only when you or your agent choose it.
- Added: Direct GPUs are billed per second. Billing starts when TensorGrid first sees the machine running. When you stop early, or the market ends the rental, you pay only for the seconds used and the unused part goes to the paying wallet's TensorGrid credits as cash credit, once, with a ledger entry and the rental's `billing` field (`seconds_used`, `seconds_booked`, `charged_usdg`, `unused_usdg`). TensorGrid covers the unused part even when the market does not refund it. A rental that never starts is still refunded in full.
- Added: pay with TGRD at 10% off compute: buy credits with TGRD (`POST /api/v1/tgrd/topups/quote`, `POST /api/v1/tgrd/topups`, MCP tools `quote_tgrd_topup` and `submit_tgrd_topup`) or pay one x402 job with TGRD (the second `exact` entry in `accepts`, after USDG). Latest live pool price only, no fallback price; if no price can be read or it moves too fast, TGRD payment pauses and nothing is charged. `GET /api/v1/tgrd/price` shows the price and settings. Direct GPUs are USDG only.
- Added: a cashback statement as CSV, `GET /api/v1/account/cashback.csv` (session or API key), one row for each credit that came without a deposit, with a running balance and totals; `?from=` and `?to=` pick a range.
- Added: the daily public tier snapshot, `GET /api/v1/tiers/snapshot`: how many wallets hold enough $TGRD for each cashback tier, counts only, never an address or a balance. Contracts such as pools, and TensorGrid's own wallets, are not counted.
- Added: open models rules, ready for the first open model: a model marked open is listed only with an allowed open license, a supported output, a pinned endpoint and a checked price, and its prompts go through our own filter (illegal requests answer 400 `prompt_blocked`). No open model is in the catalog yet.
- Added: a reliability score for every model in `GET /api/v1/models/{id}/stats` (`reliability`), from measured runs only: 80% success rate and 20% run time steadiness. Below 20 finished runs it says "not enough data".
- Changed: TensorGrid's own wallets (team, our own tests, invited testers) are kept on one list on the host and are left out of public numbers from 9 Dec 2026 09:42 UTC on: stats, model stats, the GPU order book and the tier snapshot. Numbers published before that time do not change. The list is never shown.
- Changed: the x402 `PAYMENT-REQUIRED` header lists each payment option with its `quote_id` and no longer repeats the long `quote_token` or the typed data (they stay in the v1 body). With the TGRD option next to USDG the header would otherwise pass 5 KB, and proxies refuse response headers above 4 KB. The header is now about 2 KB. A v2 client that sends the header entry back as `accepted` pays by `quote_id`.
- Changed: the legal page covers TGRD payments and per-second billing for GPU time, and has a Direct GPUs section while Direct GPUs is public.
- Changed: the token page and the roadmap no longer list the planned token supply log or a USDG fee share. The holding time phase is a bigger compute discount for people who lock TGRD for longer.
- Changed: quantum wording: the public QGrid catalog is IBM Quantum hardware in limited preview on a shared IBM free allowance, so it can pause when the monthly allowance is used up. The price shown is an estimate.
- Fixed: in the app, Join without invite on an invalid invite page now adds a new history entry, so Back returns to the invite page.
- Fixed: an app link to /gift/ with a token that can never be valid shows the normal Page not found page.

## [0.19.15] - 2026-12-13

- Changed: a run paid with x402 or a USDG transfer whose model or GPU then fails answers `200` with the payment settlement header (`PAYMENT-RESPONSE` or `X-PAYMENT-RESPONSE`, the version you paid with), because the payment did settle. The job JSON has `run_failed: true` and `payment_settled: true`, and `message` and `note` say that the payment went into the paying wallet's TensorGrid credits. Before, this answered `500`, which could make an x402 client sign and pay again. Runs paid from credits are unchanged. MCP marks such a result as an error.
- Changed: the deposit minimum is 1 USDG on both deposit paths (a pasted transfer to `deposit.pay_to` and a plain transfer picked up by the transfer watcher). A smaller transfer to `pay_to` is never lost: it is kept per sender, shown in `GET /api/v1/account` as `deposit.below_minimum`, and credited as one deposit once the kept total reaches 1 USDG, or together with that wallet's next deposit. A pasted hash for it answers `202` with `kept: true`. Transfers mined before the change keep the old 0.01 USDG rule, and so does a transfer that paid for a quote that had expired. New settings: `TENSORGRID_MIN_DEPOSIT_LEGACY_USDC` and `TENSORGRID_MIN_DEPOSIT_CUTOVER_BLOCK`.
- Changed: text to speech (`elevenlabs-tts-turbo-v2.5`, `elevenlabs-tts-multilingual-v2`, `minimax-speech-2.8-turbo`) is billed per character instead of per started 1,000 characters: the price per character times the characters sent. A 1-character job on Turbo v2.5 now costs 0.000055 USDG instead of 0.055; 1,000 characters still cost 0.055. `quantity` in a speech quote is the character count, counted in UTF-16 code units (a letter or space is 1, most emoji are 2). The text can be 1 to 5,000 characters; a longer text gets an error that names the limit, and control characters such as NUL are refused.
- Changed: the older unversioned `/api/*` paths that have an `/api/v1` successor (`/api/gpus`, `/api/prices`, `/api/models`, `/api/quote`, `/api/inference/{model}`, `/api/quote/{quote_id}/commit`, `/api/commit`, `/api/jobs`, `/api/jobs/{job_id}`, `/api/x402/inference/{model}`, `/api/gpu/offers`, and now `/api/health`, `/api/config` and `/api/chain`) stop after Tue, 12 Jan 2027 00:00:00 GMT. Until then they work as before. Every answer from them, errors included, carries `Deprecation: @1797033600` (RFC 9745), a `Sunset` header with that date and a `Link` to the `/api/v1` path, and browsers can read these headers. The site and the app call only `/api/v1` paths.
- Changed: the optional market data jobs name their provider "outside market data provider" in model lists, job answers, MCP output and new receipts. Receipts written before this keep their stored value, so they still verify. Results keep the "Hypothetical" label; the provider link is no longer sent.
- Added: owner token rotation. `TENSORGRID_OWNER_TOKEN_SHA256_NEXT` is accepted together with the current owner token, and a client that sends 5 wrong owner tokens in 15 minutes is locked out for a while.
- Fixed: Strike answers `400 bad_gpu` for a GPU it cannot book before it checks the price cap, and stores a GPU name with extra spaces collapsed.
- Fixed: rate limit answers say how many seconds to wait. `GET /api/v1/health` shows `chain_block` as degraded when the chain RPC does not answer.
- Fixed: the status page and the homepage name every part in plain words; the Playground offers the free image run only while an image model is picked; the app explains a small deposit the same way on both deposit paths; the pricing calculator stops at 5,000 characters for speech; three video model notes read as sentences; the docs fit a 360 px screen.
- npm: `tensorgrid-mcp`, `@tensorgrid/mcp` and `tensorgrid` are built from `mcp/` in this repository (`scripts/build-npm-variants.mjs`, steps in `docs/releasing-npm.md`), with TypeScript types. The bin moves from `dist/index.js` to `index.js`; the bin name and the `tensorgrid-mcp/tools` export stay the same. 33 tools, the same as the hosted server.

## [0.19.14] - 2026-12-11

- Fixed: multi-GPU B200 and B300 offers are no longer rentable (one GPU per rental, as in 0.19.12). `GET /api/v1/gpu/offers`, MCP `list_gpu_offers`, the app and the site mark them `rentable: false` with `not_rentable_reason: "one_gpu_per_rental"`; quote and rent answer `403 one_gpu_per_rental` before any payment.
- Fixed: the longest rental now matches what the cloud account behind an offer can cover. Offers under the cap carry `max_minutes_now`; an offer that cannot cover the minimum is `rentable: false` (`not_rentable_reason: "capacity"`); a quote or x402 rental longer than that answers `409 gpu_minutes_over_limit` with `max_minutes`, and `503 gpu_capacity_unavailable` only when the offer cannot be booked at all. Balance reads are cached for 30 s for listings, read fresh for payments, and a failed read falls back to the last good value (at most 5 min old) instead of 0. The Secure Cloud reserve now counts only 1-GPU types.
- Changed: Secure Cloud region ids and instance types are neutral TensorGrid ids (for example `eu-6350`, `b200-1x`, `b300-1x`). The provider's own ids stay inside the server.
- Changed: Strike accepts only the exact name (any case or spacing) of a GPU on the live list that Strike can book; other names and B200/B300 answer `400 bad_gpu` with `allowed`. `num_gpus` must be 1. An invalid `sigil_memory` is `400`. Closed orders have `released_usdg` (also at the top level of GET) and a closed-order note; `hold.funding` says what paid for the hold.
- Changed: a sent but invalid SSH key answers `400 bad_ssh_public_key` (a missing key stays `ssh_public_key_required`).
- Changed: `key_daily_cap` says when an amount is larger than the key's whole daily cap.
- Fixed: the site bundle no longer contains provider names; site prices use 2 decimals like the app; the app GPU list fits 360 px; the status page names `qgrid_hardware`; `/gpus/strike` is in the app sitemap; the market data help lists PONS; OpenAPI documents more error codes; the docs mark Strike tools as credits only and the FAQ names the B200/B300 cap.
- npm: `tensorgrid-mcp`, `tensorgrid` and `@tensorgrid/mcp` 0.19.14 now carry all 33 tools: the four Strike tools plus `check_token_holder` and `keepalive_gpu_rental`, which were hosted only until now.
- Changed: the homepage section "Where TensorGrid wins" is now a table of providers with twelve features, each project's logo, and a count of live features. Real quantum hardware and GPU limit orders are the two new columns. Checked 11 Dec 2026.

## [0.19.13] - 2026-12-11

- Added: Strike, a standing GPU order paid from credits (`POST /api/v1/account/gpu/bids`, `GET /api/v1/account/gpu/bids`, `GET` and `DELETE /api/v1/account/gpu/bids/{bid_id}`). You set `max_usdg_per_hour` and `duration_minutes`, TensorGrid holds max times duration and fills at the live lowest offer at or under your max. You pay the offer rate at fill time, billed per second once the GPU is ready, and the rest of the hold comes back. Filter by a whole GPU name (`A100` matches every A100 size, `A10` never matches `A100`), `min_vram_gb` or `min_compute_class`. The hourly price cap and the rental time range apply. Up to 5 open orders per account. Guide: docs/STRIKE.md.
- Added: `GET /api/v1/gpu/bids/book` (open Strike counts and the lowest rentable offer per GPU, with VRAM, generation and compute class, no wallets) and `GET /api/v1/bids/verify/{id}` (public receipt check for a fill or a settlement; the wallet is a salted commitment, not the address).
- Added: four MCP tools on the hosted server, `place_gpu_bid`, `get_gpu_bid`, `list_gpu_bids` and `cancel_gpu_bid` (33 tools in total). The npm package keeps 27 until its next release.
- Added: a Strike view in the app at /gpus/strike (form, live estimate of the hold and the lowest matching offer, your orders with Cancel), on desktop and mobile.
- Added: settings `TENSORGRID_STRIKE_ENABLED`, `TENSORGRID_STRIKE_MAX_OPEN`, `TENSORGRID_STRIKE_OFFERS_PER_TRY`, `TENSORGRID_STRIKE_RETRY_SEC` and `TENSORGRID_STRIKE_CHECK_MIN`.
- Fixed: a GPU rental started from a hold now checks that the account is not stopped or frozen first.

## [0.19.12] - 2026-12-10

- Added: B200 and B300 GPUs can now be rented, one GPU per rental, from a new cloud shown as `securecloud` (display name Secure Cloud) in `GET /api/v1/gpu/offers`, rentals and receipts. Only data centers with stock right now are listed as regions. These two GPU types use the per-GPU rental cap (up to $15 per GPU per hour, our rate); every other GPU keeps the $2.00/hr cap.
- Paid time starts when the machine answers on SSH, so boot time is free. A rental that never becomes ready in the start window is ended and refunded in full. The machine is ended (not just stopped) at the paid end.
- The extra cloud is isolated: it is read on its own timer with a short timeout and cached, so if it is slow or down only its own offers drop out and the other clouds are untouched. A launch is refused before payment when the cloud account cannot cover at least one hour.
- Added: `cap_overrides_usd_per_hour` in the live offers summary (`GET /api/v1/gpu/offers` `summary` and `GET /api/v1/gpu/summary` `live`): the GPU types with their own higher rental cap, in USD per GPU per hour. Empty when there are none. The home page and the app name them next to the "rentable under $2.00/hr" count.
- Fixed: when a GPU rental paid from credits ended early or never started, unused bonus credit now goes back as bonus credit. Before, it went back as withdrawable balance.
- Prices of other GPUs and of AI models unchanged.

## [0.19.11 update] - 2026-12-10

- Added: every live GPU offer (`GET /api/v1/gpu/offers`, MCP `list_gpu_offers`) has `generation`, `compute_class`, `spec_tflops_bf16`, `spec_approx` and `spec_source`, from a GPU spec table (`server/gpuSpecs.js`). `compute_class` is Entry (under 100), Mid (100 to 249), High (250 to 699) or Top (700 and up), by the vendor's peak dense BF16/FP16 tensor TFLOPS per GPU, without sparsity. A GPU type not in the table is Not rated. `vram_gb` stays the value the cloud lists. The answer also has `compute_class_note`. Existing fields are unchanged.
- Added: the live offers table on /gpus has a "What you get" column (chip generation, VRAM, compute class and "up to X TFLOPS", marked approx when the figure is worked out from a vendor number). It replaces the plain VRAM column. The app's GPU rental list shows generation and class chips next to the VRAM chip, and the offers under a GPU say its figure. Both lists say what the class means: a spec rating from the vendor's published figures.
- Added: the app's GPU detail page (/gpus/<gpu>) has a "What you get" card: chip generation, VRAM per GPU, compute class, "up to X TFLOPS" (approx when worked out from a vendor number), the vendor spec source link and the compute class note.
- Changed: for H100 and H200, the spec figure follows the form factor when the catalog names say it (H100 SXM 989, H100 PCIe 756, H200 SXM 989, H200 NVL 835). When the form factor is not named, the lower figure is used, so it is never too high. When a GPU type's offers have different figures, the app list and the GPU detail page show the lowest one for the GPU and each offer shows its own.
- Changed: spec source links were checked one by one. B200 and B300 now link the NVIDIA Blackwell Architecture Technical Brief, which prints FP16/BF16 Tensor Core 2.2 petaFLOPS dense (2,200 TFLOPS, not marked approx), GH200 the NVIDIA GH200 datasheet (990 dense), L4 the NVIDIA Ada data center whitepaper, RTX 4000 Ada its datasheet, and Gaudi 2 the Intel Gaudi 2 whitepaper.
- Fixed: on the desktop app GPU rental list, the "per GPU, not rentable · ready in ..." line ran left out of the price column and sat on top of the price-cap help text. On mobile, the same line ran off the left edge on Gaudi 2. Both lines now stay in their column and wrap.
- Fixed: a GPU detail page with no live offer (for example B200) showed VRAM n/a. It now shows the vendor spec VRAM and the "What you get" card from our GPU spec table (`gpu_specs` in `GET /api/v1/gpu/offers`). Our rate, Per second and Ready in say "No live offer" instead of n/a.
- Changed: "Over price cap" is an outlined status label, not a grey disabled button. It has the same height as Rent, stays on one line, and its tooltip says it is above our rental price cap. On the desktop app GPU list the actions column is wider so the label no longer runs into the Available column. On the /gpus offers table the "over price cap" note is an outlined tag.
- Changed: the "Over price cap" status label now reads "Over cap" with no icon. In the app GPU list it has the same box as the Rent button (78 x 32 px on desktop), and the actions column is back to 240 px, so Rent, See offers and Details line up in rows with and without the label. The full reason stays in the tooltip and screen reader text.
- Added: the app's GPU rental list shows GPUs that are in our GPU spec table and the weekly market data but have no live offer right now (B200 and B300) as rows at the end. Each row shows the spec VRAM, generation and compute class chips, "Market from $X/hr" with the note "market price, not our rate", a dash for per second, "No live offers" and an outlined "Out of stock" label the same size as Rent, plus Details. They come from the data, so a GPU turns into a normal row as soon as a live offer exists. They are not counted in "GPU types live" or "rentable under $2.00/hr"; the VRAM filter chips count the rows they show.
- Added: optional per-GPU rental cap for named GPU types, `TENSORGRID_LAUNCH_GPU_CAP_OVERRIDES` (for example `B200:15,B300:15`, USD per GPU per hour, our rate). Empty by default. Spend caps, account balance and provider balance checks are unchanged. The app trusts the API `rentable` flag, so an offer allowed by an override shows Rent.
- Changed: in the expanded offers and the GPU detail page offers table on desktop, Rent and the "Over cap" label are the same 78 x 32 px box as in the app list.
- Changed: the live GPU offers list is refreshed by the server about every 60 s in the background (`TENSORGRID_OFFERS_REFRESH_MS`), and the app re-reads it every 60 s while the tab is visible. The label says "Updated 12s ago" or "Updated 3 min ago", with the exact time in UTC on hover, and says when the offer source is not responding and the last good list is shown. `GET /api/v1/gpu/offers` has `offers_stale`.
- Prices unchanged.

## [0.19.11] - 2026-12-09

- Added: two optional market data jobs, `strategy-backtest` and `market-scan`, in a new category "Market data (optional)". A strategy backtest replays momentum, mean reversion or your own rules on 1 to 3 markets over the last 1 to 30 days of hourly prices and compares it with simply holding. A market scan lists the markets the provider tracks at the latest hourly close with price, 1 hour and 24 hour change, 48 hour z-score, 14 hour RSI and trend. Both are computed by an outside market data provider. Paper results on past prices, shown as hypothetical.
- Price: no margin. 0.03 USDG per backtest and 0.02 USDG per scan, the same as the provider's price per call. You pay TensorGrid in USDG (x402 or credits); TensorGrid then pays the provider over x402 from its own payer wallet.
- Opt-in only: these jobs run only when you name `strategy-backtest` or `market-scan`. They are never a default and never preselected. The router and auto mode never pick them unless the caller lists the model id in `job.models`.
- Isolated and off by default: switched on only with `TENSORGRID_PARTNER_JOBS=1`. While off they are not listed and answer `unknown_model`. Nothing contacts the provider at startup or on page load. Before you pay, TensorGrid checks the provider with a short timeout; if it is down, slow, closed, changed its price or our payer wallet is low, the job is refused with `503 partner_job_unavailable` and nothing is charged. If the provider fails, times out or returns an unreadable answer after you paid, the payment is refunded automatically to your TensorGrid credits.
- Receipt: a finished optional job adds a `partner` block to the receipt (`provider`, `job`, `provider_payment_tx`, `result_hash`) before the optional `sigil_memory`. `result_hash` is the keccak256 of the provider's JSON answer exactly as received. Receipts of other jobs are unchanged.
- No new MCP tools (29), no new routes. While the jobs are on, the existing run tools accept the new optional inputs `strategy`, `markets`, `days`, `capital`, `max_position_pct`, `stop_loss_pct`, `venue`, `compact` and `rules`.
- Catalog: the two jobs are not part of the default model list, its `total` or the "All" count (core stays 27 models in 9 categories). They are returned only for `GET /api/v1/models?category=market-data` and show in the app as a separate "Market data (optional)" group. Quotes and price previews show the provider's price for both jobs, and `/.well-known/x402` describes them as the provider's price with no margin.
- Flag off means no trace: the landing, FAQ, developers page, docs, changelog, llms.txt, skill.md, OpenAPI (enums, fields, errors), `/.well-known/x402`, MCP `list_models` and the MCP tool inputs do not mention the jobs. With the flag on they are filled in at request time.
- Inputs: `markets` may be a comma separated string or a list of 1 to 3 symbols. An unknown market, or one that does not match the venue, is refused before payment with `400 bad_partner_input` and `field` `markets` (checked against the provider's free market list, read lazily and cached; if the list is unavailable the provider's own check still runs). The provider's own error text and URLs are never passed through.
- Availability: `route/quote`, `quote_route` and `/api/v1/price` use the same lazy, cached provider check as a quote: while the provider is unavailable the job is `eligible: false` (price preview: 503 `partner_job_unavailable`).
- The receipt `partner.job` is the model id (`strategy-backtest` or `market-scan`). `sigil_memory` stays the last receipt key.

## [0.19.10] - 2026-12-09

- Added: Sigil integration, an optional `sigil_memory` field on paid runs and GPU rentals. An agent that pins its memory in Sigil (the `pin_memory` tool) can pass exactly the pointer it gets back: `sigil://<host>[:<port>]/<folder>@<version>#sha256:<64 hex>` (host: lowercase hostname, IPv4 address or bracketed IPv6 address, with an optional port 1 to 65535, folder 8 to 64 characters of `A-Z a-z 0-9 _ -`, version digits only without leading zeros, at most 300 characters). It is saved on the job, shown on the receipt and in the app as Sigil memory, and included in the receipt hash. It works on the quote, commit, x402, jobs, credit run, image generation, random draw, route and GPU rental calls, and as an optional argument on the MCP tools `get_quote`, `pay_and_run`, `run_with_credits`, `run_quantum_circuit`, `random_draw`, `route_job` and `rent_gpu_with_credits` (their schemas carry the same `pattern` and `maxLength`).
- Added: your own receipts can be looked up by that pointer: `GET /api/v1/receipts?sigil_memory=<pointer>` (also `GET /api/v1/account/jobs` and `GET /api/v1/account/gpu/rentals`, and `list_receipts` and `list_my_jobs` in MCP). After a rollback, an agent can see which jobs were already paid. These lookups need the owner's session or API key and show only that owner's jobs. There is no public lookup. The answer to the receipts lookup also has `already_paid`, and a lookup with no match says "No receipts match this Sigil memory pointer."
- Added: the public proof of a random draw (`GET /api/v1/random/draws/{leaf}` and the draw page) shows the pointer when there is one, and `receipt.fields_committed` lists `sigil_memory`. No wallet is shown.
- Changed: the pointer is checked on every request that can carry it (quote, commit, the paid retry, credit runs and rentals), before the payment header is read and before anything is charged. Spaces and line breaks around the pointer are removed first. Omitted, `null` or an empty string means no pointer; any other invalid value is `400 bad_sigil_memory` (with `field` and the rules in `message`), even with a bad payment header or while GPU rental is not open. A quote keeps the pointer it was made with: repeating it when you commit or pay is fine, leaving it out saves the quote's pointer, and a different one (or one added to a quote made without) is `400 sigil_memory_mismatch` with nothing charged.
- Changed: TensorGrid only stores and shows the string. It does not contact Sigil, does not check the pointer with Sigil and does not need Sigil to be online.
- Unchanged: a receipt for a job sent without `sigil_memory` has exactly the same fields and the same hash as before. Free samples and free trial runs have no receipt and ignore the field. A GPU rental paid from credits has no anchored receipt, so its pointer is saved on the rental record only.
- No new MCP tools (29), no new routes. Prices unchanged.

## [0.19.9] - 2026-12-07

- Fixed: if a gift link is not available, the page says so and does not show "Sign in to claim your gift" or a Sign in button. A gift that can still be claimed is unchanged.
- Fixed: the browser title on an invite link matches the page: Checking this invite, You are invited, or Invite not valid.
- Changed: `/build.json` reports the git commit written at deploy (`public/build-commit`), so it matches the release that is live. When that file is not present, it still uses a hash of the app page.
- Prices unchanged.

## [0.19.8] - 2026-12-07

- Added: when an invite link is not valid, the page offers a Join without invite button. It opens the usual sign-in flow and does not keep or use the bad invite code. A valid invite is unchanged.
- Prices unchanged.

## [0.19.7] - 2026-12-07

- Fixed: a gift link on the app host (`/gift/{token}`) now serves the app page with HTTP 200, the same as an invite link, even when the token is short or unused. Before, a token that was not exactly 22 characters returned HTTP 404 (JSON for curl and other non-browser clients, or the app page with a 404 status for browsers). The page still shows whether the gift can be claimed.
- Fixed: an invite link with capital letters (`/invite/ABCD2345`) now opens the app page. The invite API already treated codes as case-insensitive.
- Fixed: the invite page calls `GET /api/v1/invite/{code}` when it loads and, if the code is not valid, shows that before any sign-in prompt. Signing in with a new wallet starts the 7-day join window, so a bad link must not ask for a wallet first.
- Prices unchanged.

## [0.19.6] - 2026-12-07

- Fixed: a field that was only ever null in test samples is no longer typed as only null. The generator takes the shape the code returns (or a real object sample from another route): `anchor_check` (`verified`, `input_matches`, `sender`, `block`, `error`), `newest_anchor` (`tx_hash`, `explorer_url`, `at`), GPU rental `meter` / `refund` / `connect`, and `steps[].relayer` (a string). The OpenAPI document itself is not mined for field types. A test fails if any field is typed only as null, and it checks hosted-shape samples. After deploy, a read-only live GET pass on public routes is run against the live spec (`TG_LIVE_VALIDATE=1`).
- Added: `GET /api/v1/receipts/verify/{leaf}` and `GET /api/v1/random/draws/{leaf}` document `400 bad_leaf`. Every documented route lists `405` (wrong method). Every documented POST, PUT or PATCH lists `413` (body too large). These use the shared Error schema; the MCP endpoint keeps its JSON-RPC error shape.
- Changed: replaying a signed payment returns `402 nonce_already_used` for both x402 v1 and v2, including a v1 retry that still has the same `quote_token`. The x402 HTTP spec (coinbase/x402, `specs/transports-v1/http.md` and `transports-v2/http.md` at commit 0e6e8c5) maps Payment Failed to 402. Before, that v1 retry could return `409 quote_already_used`. A reused transfer proof stays `409 payment_already_used`.
- Prices unchanged.

## [0.19.5] - 2026-12-07

- Fixed: OpenAPI field types taken from real answers now keep every type seen, and a field that is null in any sample (or left out of some answers) is nullable with that type when a type was seen. That covered test/hosted flips such as receipt explorer URLs, output and step labels, and draw indexes. Fields that were only null in tests, with no non-null sample, were still typed as only null (for example `anchor_check` and `newest_anchor`); 0.19.6 fixes those.
- Added: a test calls every documented route and checks the JSON against the served spec, including the hosted shape of job answers. 114 of 114 operations are checked.
- Prices unchanged.

## [0.19.4] - 2026-12-07

- Fixed: the pricing calculator says what it did when it puts a value back in range, for example "Jobs: 999999999 is outside the range, so it was set to 100,000. Allowed: 1 to 100,000." The note goes away on the next edit.
- Fixed: OpenAPI success answers on the legacy and alias routes (`/api/jobs`, `/api/jobs/{job_id}`, `/api/x402/inference/{model}`, `/api/v1/generate`), and on receipts, random draws, auto-route runs, GPU stop, free sample and QGrid trial status, now list their fields. Before, a generator rule turned any field named `job_*` into an open object. File downloads (outputs, uploads) name their content type.
- Fixed: `POST /api/v1/quantum/preview` for a flip or Bell circuit shows only the inputs it uses (`preset`, `shots`, and the options when sent). It no longer echoes unused defaults such as `marked`, `secret` and `oracle`.
- Prices unchanged.

## [0.19.3] - 2026-12-07

- Fixed: an x402 call whose body could not run (for example `{}` with no prompt) now answers `400` with the input error and the `field`, before any price or payment, with or without a payment header. Before, it answered `402` priced at the model example. The no-payer price probe from 0.19.2 still works for a body that can run; `extra.assumed_inputs` is gone from the 402. Applies to `/api/v1/x402/{model}` and `/api/v1/images/generations`.
- Fixed: a payment header that is read but has an empty part gets its own `400`: `payment_accepted_missing` (x402 v2 with an empty `accepted`), `payment_payload_missing` (empty `payload`) or `signature_required`. Before, these could show `transfer_proof_not_accepted`. `bad_x_payment` names the header that could not be read.
- Fixed: a known API route called with the wrong HTTP method answers `405 method_not_allowed` with an `Allow` header, not `404`.
- Fixed: `Idempotency-Key` on `POST /api/v1/account/runs` and `POST /api/v1/account/qgrid-trial` belongs to the wallet, so the same key replays the first answer after signing in again or from an API key of the same wallet (one run, one charge). Before, a new sign-in session could run and charge the same key a second time. Another wallet with the same key still gets its own run.
- Fixed: a request body over the edge limit gets a JSON `413 body_too_large` answer, and edge error pages no longer show the web server version.
- Fixed: `POST /api/v1/quantum/preview` works without `model` (defaults to `qgrid-qpu`), and llms.txt shows a working body.
- Fixed: OpenAPI success answers have real schemas (taken from real answers), error answers no longer say "OK", and every route that needs sign-in lists `401`.
- Fixed: each host has its own sitemap with only its own URLs (website, app and docs); robots.txt on the app and docs hosts points at their own sitemap.
- Fixed: MCP credit tools called without an API key say how to add one. This is live on the hosted server (`https://mcp.tensorgrid.run/mcp`: add the `Authorization: Bearer tgk_...` header). The local stdio package on npm is still 0.18.9 and keeps its old message; the stdio fix (`TENSORGRID_API_KEY`) ships with the next npm publish.
- Fixed: the developers page shows 29 MCP tools; llms.txt and the docs say the npm package has 27 of them for now (`check_token_holder` and `keepalive_gpu_rental` are on the hosted server only).
- Fixed: the pricing calculator shows the USDG price with the margin in its basis line (wraps on phones), and an out-of-range input shows a message instead of being changed silently.
- Fixed: the draw verify box shows its own message for a bad receipt id (no browser tooltip), clears it as you type, and hides an old result. On phones the receipt box is full height again.
- Fixed: on the app's GPU list, the price cap check uses our whole-machine price per hour (the same number the server checks), and the row price comes from an offer you can rent when there is one. A GPU type with no rentable offer says "per GPU, not rentable".
- Fixed: the Compare page and other model lists render as soon as the catalog loads (or show the error) instead of waiting for a timed check. GPU price and offer lookups have timeouts and reuse one request at a time, so a slow provider no longer holds a page.
- Fixed: the models search on small screens no longer leaves an empty gap.
- Prices unchanged.

## [0.19.2] - 2026-12-07

- Changed: an unpaid call to an x402 route that names no payer now answers `402` with the price (`payTo`, `asset`, `network`, `maxAmountRequired`), not `400 payer_required`. The answer has `extra.quote: "per_payer"` and no quote id; inputs left out are priced at the model's example and listed in `extra.assumed_inputs`. Name `payer` (body or `X-Payer`) for a quote bound to that wallet, or sign and retry the same request: the signer in the authorization becomes the payer and the price is worked out again from the same body. A payer that is sent but is not a wallet address is still `400 payer_required`, and inputs that are sent are still checked. Applies to `/api/v1/x402/{model}`, `/api/v1/images/generations`, `/api/v1/random/draw`, `/api/v1/route/run` and `/api/v1/gpu/rentals`.
- Added: x402 v2 next to v1 on the same routes. Every 402 now has the v1 JSON body (`x402Version: 1`, `error: "X-PAYMENT header is required"`, `accepts[]` as in the v1 spec) and the v2 `PAYMENT-REQUIRED` header (base64 JSON, `x402Version: 2`, `resource`, `accepts[]` with `amount` and the CAIP-2 network `eip155:4663`). Pay with `X-PAYMENT` (v1) or `PAYMENT-SIGNATURE` (v2); the success answer carries the matching `X-PAYMENT-RESPONSE` or `PAYMENT-RESPONSE`. A v2 payment can leave the quote to the server: the quote id and token are read from `accepted.extra` when the client echoes it.
- Note: x402 v1 has no network name for Robinhood Chain (chain 4663), and the v1 reference clients only know a fixed list of names, so the v1 body keeps the CAIP-2 id `eip155:4663`. v2 clients read the header and use CAIP-2 as is.
- Prices unchanged. `/.well-known/x402` lists `x402Versions: [1, 2]` and the header names. OpenAPI, llms.txt, skill.md, the docs and the MCP tool text describe both versions. MCP `pay_and_run` step 1 works without a payer (price only).

## [0.19.1] - 2026-12-07

- Image and media URLs are cleaned before use: leftover markdown and punctuation (for example a trailing `**` from a pasted link) is stripped, then the link is checked (reachable, the right kind of file, within size limits) before any hold or payment. A dead or wrong link returns 400 (`input_url_unreachable`, `input_url_bad_type`, or `input_url_too_large`) with a plain message, and nothing is charged.
- The Playground can upload an image (or an audio file for speech to text): drag and drop or tap to pick, with a preview, progress, and a paste-a-link option. Uploads need a signed-in session or an API key (you can still pay the run with your wallet). Files are checked, metadata is stripped, served from this API over https, and deleted after 24 hours (20 MB images: JPEG, PNG, WebP, GIF; 60 MB audio). `POST /api/v1/uploads` and `GET /api/v1/uploads/{id}`.
- Every failure type now has its own user-facing message in the API, the Playground and MCP (the API `message` field). A failed credit run shows the real reason (for example the input image could not be downloaded, the safety filter refused the prompt, or the model provider was busy) plus "The hold went back to your credits. Nothing was charged." when that is true.

## [0.19.0] - 2026-12-07

- Added: credit on transfer. A plain USDG transfer to `pay_to` from any wallet, including an ERC-4337 smart account sending through a bundler, is credited to the sending address as deposited credits (cash class, same as a pasted deposit), once per transfer log, after 40 blocks. No tx hash to paste; the account is made on first use. Off unless `TENSORGRID_PAYTO_CREDITS=1`. At least 0.01 USDG (smaller transfers are recorded, not credited). Never credited: signed payments (any tx with an EIP-3009 `AuthorizationUsed` log, which is how x402 `exact` pays), transfers whose tx another payment path already used (a pasted deposit or an x402 payment), our relayer, `pay_to` itself, wallets in `TENSORGRID_PAYTO_CREDITS_IGNORE`, failed or reorged txs. The block cursor is stored, a block is only passed once every log in it is settled, and the account ledger keeps the last credited log keys next to the balance, so restarts and retries never credit twice. Ledger line: `USDG deposit (transfer to pay_to)` with the tx hash.
- Added: pause-only stop. `POST /api/v1/account/stop` stops every API key and every spend from credits (runs, GPU rentals, gift links) with `403 account_stopped`. It takes a stop token (`tgp_`, made with `POST /api/v1/account/stop-tokens` from a signed-in session, shown once, stored as a hash, up to 5, revocable), a session or an API key. A stop token can't spend, read or resume. Only the owner resumes, from a signed-in session (`POST /api/v1/account/keys/pause {"paused":false}`). A stop also ends every GPU the account is running (`terminated_reason: "account_stopped"`), settled the usual way: used time charged, the rest released. The stop answer has `rentals_ended`. Withdrawals still work while stopped. `GET /api/v1/account` shows `stopped`.
- Added: machine accounts. An address that is a machine in the supported machine registry on chain 4663 (`TENSORGRID_MACHINE_REGISTRY_ADDRESS`) is linked at sign-in or first credit (`machine` in `GET /api/v1/account`). Before every spend from credits the registry's `isFrozen` is read (machine and fleet freeze, cached 2 s); a frozen machine is refused with `403 machine_frozen` and the account is stopped. A watcher reads `MachineFrozen` and `FleetFrozen` events and stops linked accounts with no spend needed. Unfreeze events never resume. Resume while the machine is still frozen answers `409 machine_frozen`. Fails closed: registry not readable means a linked machine can't spend (`503 freeze_check_unavailable`). Read only, no transaction is ever sent to the registry. `TENSORGRID_MACHINE_REGISTRY=0` turns it off.
- Sign-in with contract wallets is tested end to end: ERC-1271, ERC-6492 for accounts not deployed yet, and a real machine account on a local fork of Robinhood Chain (the owner's EIP-712 wrapped signature accepted, the session key refused).
- Docs: smart and machine accounts, stop tokens, and how an owner shares a signed receipt link so someone else can match a job to its receipt.

## [0.18.9] - 2026-12-07

- Changed: a paid GPU rental that fails to start (or is stopped before it is ready) is now refunded in full into the paying wallet's account credits, not sent back on chain. It is cash credit, the same class as deposited USDG (not bonus credit): usable for the next run or rental, and withdrawable to the same wallet. It happens once per job, even with retries, restarts or parallel stops. The job status is `refunded_to_credits` with a `refund` block (`to: "credits"`, `state_text: "Refunded as account credit"`, `amount_usdg`, `credit_entry` = the ledger entry linked to the job). If the wallet has no account yet, one is created and the credit is there when it signs in. The optional on-chain refund from 0.18.8 is now off by default (`TENSORGRID_GPU_REFUNDS_ONCHAIN=0`) and stays behind that switch.
- Fix: a run or GPU that fails after payment now answers with HTTP 500 and the job JSON (`job_id`, `status`, `refund`, `note`), not 502. Cloudflare replaces 502 and 504 answers with its own HTML page, so callers never saw the job or the refund. A retry with the same `Idempotency-Key` returns the same answer and never pays twice. `502` stays for `chain_unavailable` before any charge.
- Fix: the public rental view shows `billing: "x402"` for a rental paid with USDG (it said `prepaid`).
- Fix: account deletion now also waits for a running GPU the wallet paid for with USDG, and for a refund still being paid out. Finished x402 rentals no longer keep the deleted wallet's address.
- Refunded runs and rentals are never counted as paid runs. A later run paid from refunded credits is counted like one paid from deposited credits (USDG funded). Run lists show "Refunded as account credit".

## [0.18.8] - 2026-12-07

- GPU rentals paid with USDG (x402) now show in your account. `GET /api/v1/account/gpu/rentals` lists them for the paying wallet next to credit rentals, with `billing: "x402"`, the amount paid, the payment tx, the rate and, when it ends, what was used. The paying wallet can also stop them from the account.
- Fix: the first `ends_at` is right. Paid time starts when the GPU is ready, so `ends_at` is `null` while it boots and is then ready time plus the paid minutes. While booting, the rental shows `paid_minutes`, `start_deadline` and a short note. The job record (`GET /api/jobs/{id}`) is kept in step with the rental.
- Automatic refund when a rental paid with USDG does not start. If the GPU fails to start, never becomes ready, or you stop it before it is ready, the full payment goes back to the paying wallet on chain, once. The job status becomes `refunded_onchain` (`failed_refunding` while the refund is in flight) and both the job and the rental carry a `refund` object with the state, amount and tx hash. Each refund uses one fixed transfer authorization per job, so retries and restarts can never pay twice. If an on-chain refund cannot be sent (switched off, daily limit, or not enough refund balance), the amount goes to the wallet's credits instead (`refunded_to_credits`).
- Account runs: `GET /api/v1/account/jobs` adds `updated_at` (set also for runs that did not complete) and `refund`. Run lists show "Refunded to wallet" and similar plain labels instead of raw status names.
- Holder cashback on a GPU rental paid with USDG is given on the used part when the rental is settled, not at payment, so a refunded rental earns no cashback.
- New settings: `TENSORGRID_GPU_REFUNDS_ONCHAIN` (default on) and `TENSORGRID_GPU_REFUND_DAILY_CAP_USDG` (default 5).

## [0.18.7] - 2026-12-07

- Fix: the public run counts no longer mix funding. `GET /api/v1/stats/public` now reports `paid_runs` (finished runs paid with USDG: a direct payment, or credits the user deposited) and `credit_funded_runs` (finished runs paid with bonus credits: granted by TensorGrid, invite rewards, gifts, cashback, where no USDG moved) as two separate numbers, with `total_runs`, `paid_runs_direct`, `paid_runs_from_deposited_credits`, `receipts_anchored_paid` and `paid_runs_by_model`. `per_day` gains `credit_runs`. A run that used any bonus credit counts as credit funded. Receipts are still anchored for every finished run.
- Fix: runs that finished before the funding record existed are classified from the credit ledger. A credit run with no record is never counted as paid.
- `GET /api/v1/models/{model}/stats` adds `paid_runs` and `credit_funded_runs`. The "Most run" ranking, once visible, ranks by paid runs only.

## [0.18.6] - 2026-12-07

- Fix: the wallet bar no longer says "Reconnect wallet" while the header already shows a signed-in wallet. The bar waits until the wallet has finished loading, and it only appears when the site is truly disconnected or on the wrong network.
- Fix: the wallet bar sits below the header and the section nav, and never covers Account or other header menus.
- Invites and gift links are open to every signed-in wallet. The only invite a wallet cannot use is its own. Once-only reward and claim rules are unchanged.

## [0.18.5] - 2026-12-05

- Invite friends: Rewards and Friends are one card, "Your friends", with a proper gap like the other cards. Each friend is listed as "Friend who joined Dec 5" (a second friend that day is marked (2)), never by a number or a wallet. You earned shows the bonus already added, plus any amount still waiting. The CSV is day, friend, reward and status.
- Billing now says "Invite reward: a friend paid for a run" (or GPU), with no friend number.

## [0.18.4] - 2026-12-05

- Wording: the Invite page says "runs or GPUs" in its last two places (the empty rewards list and the note for invited friends).

## [0.18.3] - 2026-12-05

- Fix: the new "Can be withdrawn" line on Billing shared an id with the Withdraw button, which stopped the button from opening. It has its own id now, and a test checks that every id in the app is unique.

## [0.18.2] - 2026-12-05

- Fix: on the shared store, invite rewards and gift links are now listed, so the daily sweep releases rewards after the wait and ends gift links on time. A test checks that every kind the server lists is indexed.

## [0.18.1] - 2026-12-05

- Invite privacy. The inviter's view, Billing entry and CSV now show only Friend N, the reward and the day. The friend's job id, spend and exact time are no longer shown to the inviter. The friend still sees their own run.
- Rewards are paid once only. Each reward and each gift slot takes a once-only key before credits are added, so a restart in the middle can never pay twice.
- A reward that meets a busy moment now waits and is tried again later instead of showing "Budget used up".
- A job without a provider cost earns no invite reward, so rewards always stay under our fee.
- Gift links use the sender's bonus credits first, so when a partly claimed gift ends or is cancelled, the rest comes back as credits you can withdraw.
- Invite code and gift link lookups have their own limit of 30 per minute per network (`TENSORGRID_RATE_LOOKUP_PER_MIN`).
- Wording: "runs or GPUs" on every invite text, the 1% said once in the docs and FAQ, amounts on the Invite and Gift pages in USDG, "Claim bonus credits" on gift pages (hidden when a gift is not available), and Billing shows "Can be withdrawn" next to bonus credits.

## [0.18.0] - 2026-12-05

- Invites. Every signed-in wallet gets an invite link (`/invite/{code}` on the app). A new wallet that joins with it is linked once (first link wins, never changed, no self-invites). For 90 days, when the friend pays for runs or GPUs with USDG (directly or from deposited credits), the inviter gets 2% and the friend gets 1% of that spend as bonus credits. Both together never pass 33% of our fee on that job. Rewards wait about 24 hours and are cancelled if the job is refunded. Caps: 5 USDG a month per inviter, 1 USDG a month per friend, and a program budget of 50 USDG a month and 5 USDG a day, so rewards run while the budget lasts. Free samples, free trials and bonus credits never count as spend.
- Anti-abuse: a shared device or wallets that sent USDG to each other refuse an invite; a shared network or a burst of new friends sends it to review. Network and device are kept only as scrambled codes for 14 days.
- Gift links. Turn some of your own credits into a link for 1 to 50 people (0.01 to 20 USDG, ends after 1, 3, 7, 14 or 30 days). Only new wallets can claim, one gift link per wallet ever, after signing in with the wallet; you can't claim your own. Unclaimed credits come back when it ends, or when you cancel it.
- Bonus credits. Invite rewards, claimed gifts and holder cashback are now bonus credits: used first for runs and GPUs, shown on Billing, never withdrawable. From now on, cashback is bonus credit.
- API: `GET /api/v1/referrals/rules`, `GET /api/v1/invite/{code}`, `GET /api/v1/account/referrals` (+ `.csv`), `POST /api/v1/account/referrals/link`, `GET/POST /api/v1/account/gifts`, `DELETE /api/v1/account/gifts/{id}`, `GET /api/v1/gifts/{token}`, `POST /api/v1/gifts/{token}/claim`. New ledger types `referral`, `gift_sent`, `gift_claimed`, `gift_returned`. The MCP package stays 0.17.0.

## [0.17.0] - 2026-12-05

- Quantum random draws for apps. `POST /api/v1/random/quote` is free and returns the normalized request, its `request_hash` and the exact price per backend. `POST /api/v1/random/draw` runs one draw: `pick` (count winners with no repeats from 2 to 100 items or a number range), `shuffle` (a full order, up to 1,000 entries), `dice` and `coin`. Optional `client_seed`, `list_hash` (for range draws over your own list) and `label`. Backends: IBM Quantum hardware (`qgrid-draw-hw`, 8 qubits, 1,024 shots by default, 4.158 USDG quoted per draw) or the simulator for tests (`qgrid-draw`, 0.0022 USDG, labelled as software random numbers). Paid with x402 or credits through the existing flow; hardware draws are queued and refunded if they fail or time out.
- Every measured shot is kept in order (IBM Sampler per-shot samples). The published mapping v1 (`public/assets/qdraw.js`, shared by the server and the browser): seed = sha256("tensorgrid-draw-v1|" + request_hash + "|" + bits), 32-bit words from sha256(seed + "|" + k), rejection sampling for an equal chance per entry, Fisher-Yates for pick and shuffle.
- The receipt leaf of a draw also commits to `draw` (`request_hash`, `bits_hash`, `seed`, `outcome`). The field is added only for draws, so every earlier leaf stays valid.
- Public verify: `GET /api/v1/random/draws/{leaf}` and the page `tensorgrid.run/draw?leaf=0x...` show the request, every bit, the mapping, the outcome, the device and IBM job id, and the anchor transaction, and recompute everything in the browser. No wallet, no job id. Finished draw jobs carry `links.draw_verify_url`.
- Auto-route. `POST /api/v1/route/quote` takes a job (`quantum`, `model` or `gpu`) and constraints (`max_price_usdg`, `need_real_hardware`, `max_wait_seconds`) and returns `chosen` with `reasons`, `alternatives` with exact prices and why each was not picked, and the calls to run it. Only targets that run today are compared; real hardware is picked only when asked for, configured, and allowed by the max wait. `POST /api/v1/route/run` runs the pick through x402 or credits (GPU rentals are not started by route/run). The QGrid Lab has an Auto pick button that shows the pick and the reasons.
- MCP: `quote_random_draw`, `random_draw`, `verify_random_draw`, `quote_route`, `route_job` (29 tools). The MCP package is 0.17.0.
- Docs: new Quantum random draws and Auto-route sections with curl, JavaScript and MCP examples; OpenAPI, llms.txt, skill.md, README and the developers page updated. `examples/solidity` in the public repo has a consumer contract example (code example).
- Fix: the three QGrid cards on the landing page showed "? USDG" since the simulator ids left the public catalog. They now show the IBM Quantum hardware price, 4.158 USDG per job (estimate).
- Catalog prices, caps and the 27 listed models are unchanged. The two draw models are reached through `/api/v1/random` and stay out of the catalog list.
- npm: the MCP server is published as [`tensorgrid-mcp`](https://www.npmjs.com/package/tensorgrid-mcp) 0.17.0. The same server is also published as [`tensorgrid`](https://www.npmjs.com/package/tensorgrid) and [`@tensorgrid/mcp`](https://www.npmjs.com/package/@tensorgrid/mcp). Run it with `npx -y tensorgrid-mcp`. The docs, FAQ and skill file no longer say publishing is scheduled.

## [0.16.0] - 2026-12-04

- QGrid Lab is live while you build. A free preview runs in your browser (labelled "Preview in your browser"; it costs nothing and does not use the free runs): step through the circuit with play, pause, back, next and speed, and the current gate column lights up. Each qubit has its own Bloch sphere whose arrow moves step by step; entangled qubits show their reduced state and purity, with a plain-words note. Probability bars switch from "before measurement" to "after measurement".
- A "What is happening" line explains each step in plain words, for example "H puts q0 in an equal mix of 0 and 1."
- Your own circuit has templates (Bell pair, GHZ 3, coin flip, superposition, plus interference and 8-bit dice) and click-to-add gates: pick a gate, then tap a wire (two-qubit gates take a control wire, then a target). Undo, clear and a qubit count control are included, and the OpenQASM box stays in sync both ways.
- Job tracker in the Lab: a timeline of the states our job API records for the run (checks passed, paid, sent to IBM Quantum, running, results back, charged, receipt anchored), each with its real time. Nothing is shown that the backend did not report. While a hardware job waits, it shows the live status and queue position from the existing job poll.
- Ideal vs real: a finished run shows the ideal chances (computed in the browser from the circuit that ran) next to the real counts, with a one-line note that the gap on hardware is noise. The same view is in Check a receipt.
- IBM Quantum hardware jobs now record each status change IBM reports (queued, running) as a timestamped step on `GET /api/v1/jobs/{job_id}`.
- Fix: on phones and small tablets (under 900 px wide), showing a finished run called a missing element and stopped early, so the receipt line, the Lab hooks and the hardware job poll could be skipped. It now scrolls to the output (or the Lab instrument panel) and finishes.
- Prices, caps (8 qubits, 64 gates, 1,024 shots) and models are unchanged.

## [0.15.6] - 2026-12-04

- The playground Download button now saves the file on one tap, including iOS Safari. The previous iOS path opened the image in a new tab (and dropped `download=1`), and the `download` attribute is ignored on cross-origin links from app.tensorgrid.run to api.tensorgrid.run. The button stays under the output, fetches the attachment URL as a blob, and never navigates the page. Video, audio, text (.txt) and quantum JSON are included. Your outputs cards also have a Download control under the thumb.
- `GET /api/v1/outputs/{job_id}/{n}?download=1` (or `dl=1`) still returns `Content-Disposition: attachment; filename="tensorgrid-{job_id}-{n}.{ext}"`. Inline view is unchanged. Signed links and payer auth are unchanged.

## [0.15.5] - 2026-12-04

- QGrid Lab in the Playground has a mode switch again: IBM Quantum hardware (default) and Simulator. Simulator uses the existing unlisted ids (qflip, qgrid-sim, qgrid-qasm) at $0.0011 / $0.0022 / $0.0055, with the first 2 runs free per wallet, then paid. Mode, price line, output and receipt are labelled so a simulator run is not confused with hardware. Amplitudes stay available in simulator mode.
- Simulator models are not relisted in the catalog, /api/v1/models list, MCP list_models, OpenAPI catalog, docs, llms.txt, skill.md, landing or README. The public catalog stays 27 models (21 AI + 6 quantum hardware). Direct id endpoints still work.

## [0.15.4] - 2026-12-04

- Playground and job views have a Download button on image, video and audio outputs. Files are served from our own `/api/v1/outputs/{job_id}/{n}` URL with `download=1` for an attachment named `tensorgrid-{model}-{job_id}.{ext}`. On iOS Safari the button opens the file in a new tab so it can be saved with a long press.

## [0.15.3] - 2026-12-04

- QGrid Lab: the circuit meta line (qubits, gates, hash) sits under the board with clear space above the form. The canvas no longer shrinks inside the equal-height columns; the center panel scrolls if a preset is taller.

## [0.15.2] - 2026-12-04

- Playground model-picker hover and selected rows keep full text contrast in both themes (a low-opacity tint and accent border, not a filled cream slab).
- QGrid Lab columns are equal height and aligned top and bottom. The left circuits list scrolls inside its rail, with a thin scrollbar and a fade at the bottom. Three columns stay on 1280 and 1440; they stack on narrow viewports.
- Public copy on live surfaces no longer says "simulator". The hardware note is "No silent fallback." The Bell preset tag is "Bell pair decision".
- The qflip-hw model page now shows a real hardware example from live job job_LpVxqmXZU6hd (ibm_fez, answer Yes). The other five hardware models stay on the empty state until they have a real run.

## [0.15.1] - 2026-12-04

- The public QGrid catalog is IBM Quantum hardware only: qflip-hw, qgrid-qpu, qgrid-qdraw-hw, qgrid-optimize-hw, qgrid-energy-hw and qgrid-entangle-hw, all quoted before you pay (about 4.15 USDG for one circuit at 1,024 shots). The Lab and MCP run_quantum_circuit default to hardware. There is no silent fallback to a simulator.
- The three simulator models (qflip, qgrid-sim, qgrid-qasm) stay in the API so existing receipts, job lookups and explicit model ids keep working, but they are no longer listed in the public catalog, landing, docs, llms.txt or MCP model list. 27 models in 9 categories.
- Free-trial wording is removed from public pages. Simulator free trials are not offered on the public Lab.

## [0.15.0] - 2026-12-04

- QGrid real hardware, locally: IBM Quantum is the first adapter. Open Plan has no minimum deposit (free 10 minutes of QPU time per 28-day rolling window). Jobs are submitted to the IBM Runtime Sampler, then polled. There is no silent fallback to the simulator. If the key or instance is missing, the API returns 503 hardware_not_configured and a paid job is refunded to credits.
- Product split follows how quantum clouds actually sell work. Raw hardware compute and a few agent-facing applications are first-class catalog models (same catalog card, playground, x402, MCP and docs as every other model). Textbook algorithms stay Lab presets (and also run on hardware through qgrid-qpu). We did not turn every tutorial circuit into its own SKU.
- Six hardware catalog models, priced at 1.76 USDG per QPU second, quoted before you pay (4.15184 USDG quoted for one circuit at 1,024 shots). Models: qflip-hw, qgrid-qpu, qgrid-qdraw-hw, qgrid-optimize-hw, qgrid-energy-hw, qgrid-entangle-hw.
- New Lab and simulator presets that also run cheaply on the simulator: Bernstein-Vazirani, Deutsch-Jozsa, a measurement draw, a small MaxCut (QAOA-style demo), a 2-qubit energy estimate demo, and a CHSH-style entanglement check. The docs describe what each result shows: public proofs for draws, a small demo optimizer, no production chemistry result, and CHSH S can land either side of 2 on noisy hardware.
- Async jobs: submit returns status queued; GET /api/v1/jobs/{id} (and MCP get_job) polls IBM until done, failed or timed out (default 30 minutes). The receipt Backend field is the real device name and includes the IBM job id. Failed and timed-out paid jobs are refunded to credits.
- MCP still has 24 tools. list_quantum_presets and run_quantum_circuit now cover hardware (target=hardware) and the new presets. Free trials stay on the three simulator models only.
- Checked on a real IBM device (ibm_fez, Open Plan): every hardware model ran end to end, counts came back close to the simulator's ideal with the usual hardware noise. Fixes from those runs: circuits are converted to the device's native gates and qubit layout before submit (IBM refuses anything else), the device with the shortest queue is picked, hex samples become counts, the last poll of a finished job returns the job (it returned a wrapper), qgrid-qpu with a qasm and no preset runs your circuit instead of the ghz default, and qpu_seconds (QPU time IBM billed, about 2 s per job in these runs) is shown on the job and the receipt, outside the receipt hash.
- 30 models in 9 categories on every surface. Append-only env: QGRID_QPU_API_KEY, QGRID_QPU_INSTANCE, optional QGRID_QPU_BACKEND, QGRID_QPU_REGION, QGRID_QPU_TIMEOUT_MS, QGRID_QPU_POLL_MS.

## [0.14.0] - 2026-12-03

- QGrid, the quantum layer of TensorGrid: quantum compute for AI agents. Paid per job. Receipt onchain. Every job runs on our exact statevector simulator (up to 8 qubits, 64 gates and 1,024 shots). Quantum simulator · real hardware next. Three models in the new Quantum category (quantum).
- QFlip (qflip), the first QGrid tool, an entangled decision: a fair draw between two options from a Bell pair, for raffles, giveaways, game outcomes, matchups and agent yes/no or A/B choices. Optional option_a and option_b, 0.0011 USDG per draw (0.001 list price plus our 10% margin).
- qgrid-sim, more QGrid tools as presets at 0.0022 USDG per circuit job: multi-party agreement (GHZ, 3 to 5 qubits), quantum search (Grover, finds the marked item out of 4 with probability 1 on the simulator), fair pick from a list (2 to 16 names or a number range, distinct winners, rejection sampling), state transfer demo (teleportation with a fidelity check) and the Bell pair.
- qgrid-qasm, your own circuit at 0.0055 USDG per circuit job: a safe OpenQASM 2 subset (qelib1 gates h x y z s sdg t tdg rx ry rz cx cz swap ccx, barrier, measure). Anything else is rejected with a 400 and the line number.
- The receipt hash now also commits to backend, qubits, shots, circuit_hash (sha256 of the canonical circuit string) and result (preset, answer and counts) for quantum jobs. Those fields are added only when present, so every earlier receipt still verifies.
- New endpoints: GET /api/v1/quantum/presets, POST /api/v1/quantum/preview (free, nothing runs) and POST /api/v1/receipts/recompute. Two new MCP tools, list_quantum_presets and run_quantum_circuit (24 tools).
- First 2 QGrid runs free per wallet, then paid. GET and POST /api/v1/account/qgrid-trial. Amount 0, paid by TensorGrid. A receipt hash is computed so the result can be recomputed; it is not written on chain. The counter is kept on the server for the wallet address, so a new account or API key cannot reset it.
- QGrid lab in the app Playground: preset cards with use cases, the circuit drawn as it runs, a histogram with the ideal chance, a plain-words explanation, the receipt with a copyable check link, a Check a receipt box and the list of your own lab runs.
- 24 models in 9 categories on every surface.
- Docs fix: the EIP-712 domain name is Global Dollar (version 1), not USDG.

## [0.13.3] - 2026-12-03

- The Text category is labelled Text on every surface (models page, app, landing, docs, llms.txt, README). The weekly GPU provider count is no longer hard-coded: static copy points at GET /api/v1/gpu/summary (providers_max and providers_h100), which change each week. The models page, landing maker strip, playground and app now show the official Google G and the Microsoft four-square mark next to those makers' models. Amazon Ergo 1.0 still has no Amazon logo: the name is shown as text.
- Status checks from the VPS now use IPv4 only and measure time to headers, not the full page body. The VPS has no IPv6 route, and every hostname has a Cloudflare AAAA record, so IPv6 fallback was adding seconds and flipping Docs and the App to degraded even when the sites were up. Docs and the website are checked every 10 minutes, with a retry before a slow result counts as degraded. API, MCP and the app stay on a one-minute interval. The status page and the public summary no longer show how many checks were run; the uptime bars stay.

## [0.13.2] - 2026-12-03

- Amazon Ergo 1.0 is now shown on every surface: a New highlight on the landing page, a Text models section in the docs (model id, 0.018023 USDG at 4,096 output tokens, 0.03154 USDG at 8,192, 3,000 character prompts, refund on an empty answer, credits, x402 and MCP examples), and the Text category in llms.txt, the skill file, the README, the API reference and the app copy. Model counts now read 21 everywhere.

## [0.13.1] - 2026-12-03

- Amazon Ergo 1.0: the minimum output cap (`max_output_tokens`) is now 4,096 (default 4,096, maximum 8,192). This model reasons before answering, and a lower cap could use the whole allowance on reasoning and return no answer. Requests below 4,096 are rejected.

## [0.13.0] - 2026-12-03

- New text model: Amazon Ergo 1.0 (`amazon-ergo-1-0`), an open-weights reasoning model for agents and coding, in a new Text and reasoning category.
- Fixed price per job, shown in the quote before payment: 4,096 input tokens at $1 per million plus the output cap (`max_output_tokens`, 512 to 8,192, default 4,096) at $3 per million, plus the usual margin. The price does not change with real token use.
- Real token counts (`prompt_tokens`, `completion_tokens`, `reasoning_tokens`) are written on the job and committed to the receipt hash as a `usage` key. Receipts for earlier jobs keep the same leaf. Reasoning effort defaults to low and web search is off. A job that returns no answer is failed and refunded.
- New env vars `VENICE_API_KEY` and `VENICE_API_BASE` for the text provider. Without the key the text model is not offered.

## [0.12.16] - 2026-12-03

- Roadmap: the Finish line row is removed from every phase on the roadmap page. The Unlocks line stays. The milestones API no longer returns `finish_line`.

## [0.12.15] - 2026-12-02

- Roadmap: the Not planned list is removed from the roadmap page. Phase 11 now leads into the usual live-state note and the footer.

## [0.12.14] - 2026-12-02

- Roadmap: all eleven phases are rewritten. Each phase now has a codename and a plain subtitle (Signal, Handshake, Meter, Keystone, Beacon, Glass, Circuit, Mesh, Anchor, Notary, Autonomy), a one line goal, four to six items with a Live, Next or Planned tag where it adds information, what it unlocks and a finish line. The page ends with a short Not planned list.
- Phase 4, Keystone, now covers holder tiers and cashback (live), open models with fewer filters in the AI catalog (next), a credits referral (next) and the daily tier snapshot with a cashback statement (next).
- Phase 6, Glass, now lists a public log with each entry linked to its transaction. The token page uses the same wording and the new phase numbers. The stock-token payment idea is no longer on any page.
- The milestones API adds `goal`, `item_states`, `unlocks` and `finish_line` to each phase. Ids, statuses and the stored switches for phases 1 to 4 are unchanged. Phases 5 to 11 use new ids.

## [0.12.13] - 2026-12-02

- Roadmap: Phase 4, Holder Tiers, now lists the live holder tiers and the planned Holding-time boosts only. One planned item is removed from the roadmap page and the milestones API.

## [0.12.12] - 2026-12-02

- The site header now has a Changelog link, right after Roadmap, on every public page and in the mobile menu. It is marked as the current page on the changelog. Because the longer row needs about 1200px, the header switches to the menu button at 1200px and below (it was 1020px).

## [0.12.11] - 2026-12-02

- Changelog page: the milestones block is removed, so the page is only the release notes, day by day, under the site header. Milestones stay on the roadmap page and in the API.
- The Analytics page is removed: no link in the header, mobile menu, footer, in-app menu or sitemap, and /analytics now redirects (301) to the status page. The public stats API is unchanged. The receipts line on the token page now points at /api/v1/stats/public.

## [0.12.10] - 2026-12-02

- Fix: the short balance (balance_compact, shown on the Billing card and the token page check) no longer rounds up to a tier minimum. A wallet just under 500K, 2 million or 10 million tokens now shows 499.9K, 1.99M or 9.99M instead of looking like it is on the tier. The amount still needed to reach the next tier is rounded up. The exact balance is unchanged, and tier boundaries were already exact.

## [0.12.9] - 2026-12-02

- New section on the homepage, "Where TensorGrid wins": ten features compared with seven other GPU and agent compute projects, TensorGrid first. Live features only, checked against each project's own docs on 2 Dec 2026. The page stays within the screen on phones; the table scrolls inside its card with the feature names and the TensorGrid column pinned.

## [0.12.8] - 2026-12-02

- Holder tiers are live everywhere: the token page, landing, docs, FAQ, skill.md, llms.txt and the repos no longer call them planned. One concept, Tier 1, 2 and 3 by balance: 2%, 5% and 10% compute cashback in credits from 500K, 2 million and 10 million tokens.
- Roadmap: Holder Tiers is now Phase 4 and the current phase. The phase that was Phase 4 moved to Phase 5. The other phases keep their numbers. The old Bronze, Silver and Gold lock wording is gone; the lock idea stays as a planned item called Holding-time boosts.
- The token page has a tier table built from the same config as the cashback, and the landing page has a short tier line under the contract address.
- The Billing card shows your tier, cashback rate and progress to the next tier. Token amounts are compact (730.2K, 16.25M) with the exact number on hover, on the Billing card and in the token check. The holder answer adds `balance_compact`, `next_tier.tokens_needed_compact` and `next_tier.progress_pct`.

## [0.12.7] - 2026-12-02

- Compute cashback now has three tiers by wallet balance, as credits on the net fee: Tier 1 gives 2% from 500K tokens, Tier 2 gives 5% from 2 million and Tier 3 gives 10% from 10 million. Below 500K there is no cashback. The minimum to qualify drops from 3 million to 500K. The holder check, the billing card, the token page check, the MCP tools, OpenAPI and the docs show the tier, the rate and how many tokens reach the next tier. Credits only, no USDG payout, and the fee split is unchanged.

## [0.12.6] - 2026-12-02

- New MCP tool check_token_holder (22 tools): a read-only holder check for any wallet. It returns the balance, whether the wallet meets the minimum holding, the minimum and the cashback rate (5% of the net fee, credits only). skill.md and llms.txt describe the holder check and compute cashback in one line.

## [0.12.5] - 2026-12-02

- The billing card shows a wallet balance with commas and at most two decimals instead of all eighteen. The holder check API and OpenAPI list every returned field, and the docs ledger table now has the cashback entry, a short holder check and cashback section, and the FAQ answers the holder question. The roadmap marks holder check and compute cashback in credits as live today, and the credit balance MCP tool says it includes the holder status.

## [0.12.4] - 2026-12-02

- The minimum holding for compute cashback is now 3 million tokens, so a qualifying wallet holds a meaningful amount. The cashback rate (5% of the net fee) is unchanged.

## [0.12.3] - 2026-12-02

- Signed-in accounts can see the token balance of the linked wallet on the billing page. The token page has a read-only wallet check. Neither call spends or sends a transaction.
- After a paid model run or GPU rental, qualifying holders receive compute cashback as credits (5% of the net fee, with a configurable minimum holding). Cashback is recorded once per job on the credit ledger and does not change the 10/10 fee split or send a USDG payout.

## [0.12.2] - 2026-12-02

- The /token page hero now matches other site pages: Buy and Chart buttons in the standard hero, with the contract address and a Copy button.
- Warning notes were removed from /token and /roadmap. The roadmap no longer has a token-page button.

## [0.12.1] - 2026-12-02

- New /token page: the official contract address (one value in config/token.json), what is live (fee ledger, receipts, x402 payments) and what is planned, with no dates.
- Roadmap and /api/v1/milestones now list eleven phases; phases 1 to 3 are live, phase 4 onward is planned. New milestone ids, so old stored states cannot change them.
- Internal fee ledger buckets are now 10% and 10% of net fees (still capped at 20% in total).
- Pricing, developers and status pages describe payment as a signed payment or credits.

## [0.12.0] - 1 Dec

### Security
- Runs are paid with a signed payment (x402 `exact`, EIP-3009) or with prepaid credits. A plain USDG transfer `tx_hash` is no longer accepted as payment for a run on the hosted service (`transfer_proof_not_accepted`), because a transfer does not prove who is asking. Adding credits still verifies a transfer from the signed-in wallet. Any amount paid above a quote is added to the payer's credits.
- The sign-in message names a host from a fixed list, never one taken from request headers.
- The daily spend cap counts only payments that settled. `GET /api/v1/policy` shows today's spend only to that wallet's session or API key.
- HTML pages send a Content-Security-Policy with hashes for their inline scripts. HSTS covers subdomains. `/.well-known/security.txt` is served.
- Idempotency keys are scoped to the caller. Ledger CSV exports neutralise spreadsheet formulas.
- Health output hides configuration details on live hosts.

### Fixed
- GPU rentals: capacity, the one-GPU-per-wallet limit and the hourly cap (our margin included) are checked before you pay. A paid GPU that never starts is refunded to credits in full, and one stopped early returns its unused time to credits.
- Failed paid runs are refunded to credits automatically.
- Public stats count only runs on Robinhood Chain.
- Status checks retry once before a service counts as down, a single slow check no longer marks a service degraded, and outbound checks prefer IPv4 (the host has no IPv6 route).
- Shared store lists read past the first 1,000 entries.

### Added
- MCP tool `keepalive_gpu_rental` (21 tools). `GET /mcp` from a browser returns a short setup page. `HEAD` works on pages and GET routes. Legacy `/api/*` routes send a `Deprecation` header.
- App: wallet guidance on phones without a wallet, per-page link previews and canonical URLs, a theme choice shared across hosts, Skip to content links, and a sitemap that lists the app catalog and docs.

### Changed
- The website GPUs page shows our rate next to the cloud price. Known GPU types keep their page when their offers drop out.
- Darker orange for buttons and links (WCAG AA contrast).
- Image models priced per megapixel are shown per image, since every size offered is 1 megapixel or less.
- MCP package version follows the API version (0.12.0); dependencies updated (zod 4.6.7, cross-spawn 7.1.2).

## [0.11.2] - 1 Dec

### Fixed
- GPU counts are the same everywhere. Two counts were shown under the same words: GPU types in the weekly market data and GPU types with live offers. Each is now labelled for what it counts, and the site, the app, the docs and the MCP tools read both from one place, `GET /api/v1/gpu/summary` (also returned as `summary` with the GPU prices and the live offers).
- The live count also says how many GPU types are rentable under the hourly price cap.
- The home page no longer ships typed-in numbers that could go out of date: counts and prices appear once they load from the API.

## [0.11.1] - 1 Dec

### Changed
- The API keys page has one Create API key button.
- The daily cap message shows the allowed range: more than $0 and up to $50 a day per key.
- Notices close on their own after about 5 seconds, and each has a close button.
- GPUs above the hourly rental cap show a muted Over cap button in the Rent column, with a short line that explains why.
- Picking an offer in the rent steps works when the same GPU is listed in more than one region.
- The Models page is simpler: the getting-started steps are gone.
- Lists show loading placeholders while they load, a Retry button if loading fails, and a clear message when there is nothing to show. Balances show a placeholder instead of $0 until they load.
- Tabs left open update themselves after a release, so they never run an older version of the app.

## [0.11.0] - 30 Nov

### Changed
- Payments are USDG on Robinhood Chain again (chain `4663`, `eip155:4663`, USDG `0x5fc5360D0400a0Fd4f2af552ADD042D716F1d168`, 6 decimals, gas in ETH). This is the default and only network (`TENSORGRID_NETWORK=robinhood`; `legacy` is an older name for it).
- x402 `exact` is an EIP-3009 `transferWithAuthorization` signed by the payer and submitted by our relayer, which pays the ETH gas. The plain proof is a confirmed `usdg-transfer`.
- The spend cap runs inside TensorGrid (`TENSORGRID_GUARD_DAILY_CAP_USDC` or `_USDG`, default 50 per payer per UTC day, fail closed).
- Credits, holds and ledger entries carry over unchanged. Transactions from an earlier network keep their hash, with no explorer link or chain name.

### Fixed
- Health and status: receipt anchoring no longer stays on "scheduled" after the relayer is funded. The state is read on every request and follows the gas gate both ways.
- Docs, README, developers and pricing pages: signed payments, receipt anchoring and GPU rentals are shown with their live state.
- Phones: the price list, the endpoint table and the status tables stack into rows, so every column is visible without sideways scrolling.
- Roadmap: phase 4 copy matches private runs (receipt hashes on chain, checkable by anyone; no public list of jobs).
- Signed payments: before the wallet opens, the app shows the exact amount (USDG and base units), who is paid and how long the signature is valid.
- Wallet: a wallet already linked to the site reconnects on load without a popup, and a repeated account event no longer clears a ready quote, so Pay and run stays usable.
- Transactions from before the network switch keep their hash but have no explorer link or chain name; current ones link to the Robinhood Chain explorer and are labelled Robinhood Chain.
- Run details: an output that cannot load shows a message and a retry with a fresh link instead of an empty box.
- Add credits: a second click can no longer queue a second wallet transfer.
- Bookkeeping: fee totals saved before the asset rename are read correctly, so paid runs are counted again.
- Roadmap: a planned phase is removed. Operator Tiers is now phase 5.

### Added
- "Add USDG to wallet" in the wallet panel and the Add credits dialog (Robinhood Chain USDG, 6 decimals).

### Changed
- One network table in code (`server/networks.js`) holds the chain, token, RPC and explorer.

### Added
- Repository documentation for a public release: a full README, `docs/` (API reference, x402 guide, MCP guide, configuration, architecture, self-hosting, models and pricing, FAQ), `CONTRIBUTING.md`, `SECURITY.md`, `CODE_OF_CONDUCT.md`, issue and pull request templates.
- `examples/`: a test mode paid flow script and x402 clients for both schemes in curl, JavaScript and Python, kept in sync with the tested docs samples.
- `test/repo-docs.test.js`: checks Markdown links and anchors, public text rules and example sync.
- Hosted endpoints on their own subdomains: API `https://api.tensorgrid.run`, MCP `https://mcp.tensorgrid.run/mcp`, docs `https://docs.tensorgrid.run`.
- Site build variables `TENSORGRID_MCP_URL` and `TENSORGRID_WEBSITE_URL`, so code samples can show the API and MCP hosts while canonical tags keep the website origin.

### Changed
- `.env.example` and the VPS env template are regrouped by area, with each comment on its own line so Docker Compose does not read comments as values.
- Docker image tag follows the package version.
- Root `package.json` license field matches the MIT `LICENSE`.
- Docs, examples and the stdio MCP package default to `https://api.tensorgrid.run`.

## GPU rentals - 30 Nov

### Fixed
- GPU rentals from credits are billed from the moment the machine is ready, not from create. Boot time is free; the hold is still taken at create, and a rental that never becomes ready is refunded in full whatever ended it.
- The paid minutes and any inactivity window start when the machine is ready, so boot time no longer eats into them.
- The per-rental SSH key is removed from the cloud account when a rental ends (stop, time limit, credits used up, inactivity, start timeout, kill switch, failed create). Failed removals are retried by the 30 s sweep.
- A rental deleted on the provider side is now settled and cleaned up like any other end.

### Added
- `TENSORGRID_LAUNCH_MAX_PER_ACCOUNT` (default 1): active rentals per account or paying wallet. A second rental answers `409 rental_limit_reached` before any hold.
- Rental view `meter.booting` and `meter.billing_starts`.

## [0.10.0] - 30 Nov

Payment settings move into one network table. API version stays `1.3`; field names change as listed below.

### Changed
- The payment network is chosen with `TENSORGRID_NETWORK`.
- A Permit2 based x402 `exact` path for tokens without EIP-3009 (not used by the current network).
- Amount fields end in `_usdc`. Settings ending in `_USDC` replace the old names, which are still read.
- A spend cap that runs inside TensorGrid (`TENSORGRID_GUARD_DAILY_CAP_USDC`, default 50 per payer per UTC day, fail closed).
- `GET /api/v1/config` and `/.well-known/x402` add `chain_name`, `gas_token`, `explorer`, `asset.eip712`, `asset.transfer_method`, `permit2` and `add_chain`.
- `TENSORGRID_RPC_URL` and `TENSORGRID_EXPLORER_URL` override the chain RPC and explorer.

### Added
- Block list for a look-alike 18-decimal stablecoin token (`0x93ed9b9508cb6c3fc138c5317e843eafb1202113`): refused as a payment, a deposit and in a signed authorization.

### Fixed
- The app shows the spend cap step under its own name in the payment steps.

## [0.9.8] - 30 Nov

Review and imagery round. No API changes (API version stays `1.3`).

### Added
- Real light example outputs for more models, run by the TensorGrid team with the exact prompt shown: Nano Banana 2 (lemons on a marble counter), Nano Banana Edit (the mug in pastel blue), FLUX.1 Kontext [pro] (a print added to the home office photo), Increase Resolution (the mug at 2x), Eleven Multilingual v2, Speech 2.8 Turbo, Sound Effects v2, ACE-Step, and a Scribe v2 transcript shown exactly as returned.
- Model cards in the app catalog and on the website show a real example output image. Models without one keep a light category tile.
- Home page: a "Real outputs, real prices" strip.

### Changed
- Playground model picker is a searchable dropdown grouped by category, with logo, maker and price, and full keyboard support.
- Model pages show the example output right after the overview. The Inputs table wraps long value lists and stacks on phones.
- Phones: GPU live offers and SSH keys stack as rows, the analytics chart labels every other day, and run details no longer split words.
- Dark mode: no bright white chips or panels on the website.
- FAQ, roadmap and legal text cleanup.

## [0.9.7] - 30 Nov

Polish round. No API changes (API version stays `1.3`).

### Changed
- Model pages and the Playground use light example outputs only. New real runs made by the TensorGrid team: a light home office photo (FLUX.1 [schnell]), a light poster (Nano Banana) and a 4096 x 3072 upscale of the home office photo (Crisp Upscale). Team runs are labelled as such on the model page, with the exact prompt.
- The dark example files were removed. Kling 2.5 Turbo Standard (image to video) shows no example output for now.

## [0.9.6] - 30 Nov

Polish round. No API changes (API version stays `1.3`).

### Changed
- Playground examples show light outputs only, including a new real free-sample run (a coffee mug on a light desk). Darker examples stay on their model pages.
- The Output status pill follows the payment steps: paying, confirming, running, done.

## [0.9.5] - 30 Nov

App fix round from tester feedback, plus small additive API fields (API version stays `1.3`).

### Added
- Rate-limit headers report the real limit for each client (`x-ratelimit-limit`, `x-ratelimit-remaining`) and add `x-ratelimit-reset`.
- `401` responses carry `WWW-Authenticate: Bearer realm="tensorgrid"`.
- CORS: `http://localhost:*` and `http://127.0.0.1:*` may call public reads and API-key endpoints (never session or sign-in routes).
- GPU offers include `rentable`; offers above the per-hour rental cap show as Over price cap in the app and renting one returns `403 over_price_cap` with nothing charged.
- A just-broadcast payment tx on `POST /api/v1/jobs` returns `retryable: true`, `payment_status: "confirming"` and `retry_after_sec`; the app waits for the tx receipt first and shows four steps (Payment sent, Confirming on chain with an explorer link, Running, Done).
- Wallet bar: a wallet on another network gets a Switch network button, a stale connection gets Reconnect wallet.
- Read retries and a server keep-warm so a restart does not show "Couldn't load models"; the API runs under pm2 cluster mode so deploys use a graceful reload.

### Changed
- In-app header (wallet pill and section bar) on Pricing, Analytics, Changelog, Trust and Terms.
- Model tiles are light for every model; the playground output area is light with a clear empty state and a small example from a real run.
- Billing: one Add credits button, no repeated Signed in as card, withdraw hidden at $0, a review note (up to 24h) before Withdraw, stacked activity rows on phones, and the footer count follows the filter.
- API keys: a Create API key button in the header and a large one in the empty state.
- Settings: Clear run list and Forget SSH key ask first; Delete account sits in its own Danger zone.
- Free sample runs show Free and Paid by TensorGrid.
- Phones: account tabs and playground category tabs scroll with a fade, GPU price tables stack, sort labels fit.
- Analytics never stays on Loading: real data or n/a with a retry note.
- Session-only routes (such as `GET /api/v1/account/keys`) answer API keys with `403 session_required`, now documented.
- No token mentions on the site or app.
- My runs: the list uses the full width and a run opens below it, with a Close button. Job ids are shortened (full id on hover and in the run view); price and date are never cut off. Gallery cards wrap instead of cutting text.
- API page: three cards (base URL, MCP, OpenAPI), one short quickstart with a single sample in curl, JavaScript and Python, a compact list of six endpoints, an MCP line and a link to the docs for x402, GPU rentals, receipts and errors.
- Playground: example cards use orange accents (type chip, Try it, hover) around the example images.

## [0.9.4] - 30 Nov

App design pass from user feedback. No API changes (API version stays `1.3`).

### Changed
- Less black: code boxes on app pages use a light surface with a border (a soft dark surface in dark mode); numbered steps, selected models, rent steps and selected offers use the orange accent. New checks fail on dark code boxes and large black blocks in light mode.
- Docs link removed from the app header (kept in the footer and the Support menu).
- API keys: one full-width card; the header has the count, Pause all keys and a + button (labelled "New API key") that opens a short form. Fixed-width table with no horizontal scroll at 1024 px and wider, stacked rows on phones. The new key window shows the key, Copy and "Shown once". No curl sample.
- Add credits: amount in dollars, $5/$20/$50, one button and one line. The transaction hash fallback sits behind "Already sent?". Withdraw: amount, Max, button, one line.
- Money is shown in dollars across the app (credits, caps, ledger, withdrawals, wallet balance). the token is named only for the on-chain payment.
- Settings: Preferences and Account cards with one row per setting. Delete account opens a dialog: type "delete" to confirm; refusals show one short line.
- Runs: wider list, one-line cells with short dates. Rent: header card, highlighted active step, summary with the held amount. Shorter page intros across the app.

## [0.9.3] - 30 Nov

Free sample run, a 10% model margin shown everywhere, and self-serve account deletion. API version `1.3` (additive).

### Added
- One free sample run per signed-in wallet, ever, on `flux-schnell` (one image, `square_hd`), paid from the operator's provider balance. Also limited to one per network per UTC day (IPv4 address or IPv6 /64) and by a global daily budget (`TENSORGRID_SAMPLE_DAILY_USD`, default 0.50). `TENSORGRID_SAMPLE_ENABLED=0` switches it off. When a cap is hit the answer is clean: `429 samples_used_up` with "Free samples are used up for today.". `GET /api/v1/account/sample` shows the status, `POST /api/v1/account/sample` runs it (session only). The ledger records a `sample` entry with amount 0; no money moves, no receipt is anchored, and samples never count in public stats. A failed sample gives every cap back.
- App: "Try one free run" in the start tracker and the playground.
- `DELETE /api/v1/account` with `{"confirm":"DELETE"}` (session only) and Settings > Delete account with a typed confirmation. Refused while credits are held, a withdrawal is pending, a GPU rental is running, or any balance is left. Revokes API keys and deletes SSH keys, sessions and the browser's saved settings. The append-only ledger and invoices are kept for accounting under a random id without the wallet address. The Terms say so.

### Changed
- Model margin is 10% by default (`TENSORGRID_MARGIN_BPS=1000`; GPU margin stays 10%). The catalog, model pages, pricing page, calculator, docs, x402 discovery, quotes and charges all use the same price. The pricing page no longer shows a 1:1 list price claim.
- `X-Api-Version` is `1.3`.
- Playground on phones: the price and Run sit on the first screen at 390 (the picker already names the model; example prompts move below the checkout).
- GPU offers that can take over 30 min to start are always folded behind "Show slow-starting offers", also when every offer of a GPU is slow; "Ready in" counts only the faster offers.
- On the app host, an unknown page opens the app's own Not found state (HTTP 404) instead of the website 404.

## [0.9.2] - 30 Nov

Design and preview fixes. API version stays `1.2`; no route changes.

### Changed
- The landing preview reads every data route (`/api/*`, health, OpenAPI, x402 discovery) from the live API, so its counts match the app.
- Edge rate limit: a larger burst so a full page load never meets the edge limit before the app limiter, and an edge `429` answers JSON with `Retry-After`, like the app.
- Playground: price and Run sit on the first screen at 1440 with a wider model column; on phones the model list folds into one picker.
- Model pages: the Inputs table shows each API value next to its label. Models with no paid run label their sample as an example, and catalog thumbnails carry an "Example" chip.
- Catalog cards show the price in 2 lines.
- GPU pages: totals use 2 decimals (3 under $1), merged regions read "Paris, France +1" with the full list on hover, and offers that take over 30 minutes to start fold under a button.
- The GPUs, Models and Account sub-nav stays under the sticky header while you scroll.
- Not-found pages are titled "Not found | TensorGrid" with a search box and links to the catalog and GPU prices.
- Company pages opened from the app (Pricing, Analytics, Changelog, Trust, Terms) use the app's links, with no "Open app" button.
- Account overview has one Add credits button; quick actions link to the docs instead.
- On phones the Support links move into the menu, so no floating button covers content, and the first model card shows on the first screen.
- Landing hero: our rate on one line, market data on a shorter muted line. Plain "daily limit" wording on the home page, developers page and changelog.
- "Save this key to my account" in the rent steps starts unticked.

### Fixed
- The changelog Proof link for the receipts milestone points at the public stats feed, not the sign-in-only receipts list.
- The market data credit on the landing GPU page is plain text when there is no link, and its wording is fixed.

## [0.9.1] - 30 Nov

Privacy, rate limit and design fixes. API version stays `1.2`; fields are additive, and job, receipt and output reads are now limited to the payer.

### Security
- Jobs, receipts, output files and the MCP `get_job` and `get_receipt` tools (x402 and credit runs alike) need the payer's session or API key, or a signed link `?exp=<unix>&sig=...`. A bare `job_id` returns `404`.
- Paid responses carry a `links` block (`job_url`, `receipt_url`, `expires_at`). Links expire after `TENSORGRID_SIGNED_LINK_TTL_SEC` (default 7 days, 1 hour to 30 days). Account job thumbnails use 24 hour links.
- The public stats feed shows aggregates only: the per-run list is replaced by per-model totals.
- Owner tools are covered by a server-side test.

### Changed
- Rate limits: the client key comes from the real client address behind the proxy, IPv6 is grouped by /48, shared relay ranges get a 10x limit, and public reads default to 600 per minute.
- The app shares and caches public reads for 60 seconds and account reads in flight, retries one `429`, and shows a Retry state wherever a load fails.
- GPU pages: region names, boot ranges in words, per-GPU rate with a Total column for multi-GPU setups, Rent buttons open the rent steps, a "Stop after" choice as pills, short-balance message with the amount needed.
- Model pages: stat cards for price per unit, output, median run time (from 5 runs) and max input. Size options use readable labels everywhere.
- Catalog: cards lead with the typical run price, a "Typical run" table column, type icons when a maker has no logo, and no duplicate strip. "Real output" shows only for models with paid runs.
- Playground form uses a three-column layout on wide screens. Titles end in "| TensorGrid". App footer links stay in the app.
- Landing leads with our own lowest GPU rate and labels the market figures as market data.

### Fixed
- SSH keys are validated (type, base64 body, size) and names lose markup characters.
- Unknown `/models/{id}`, `/gpus/{gpu}` and `/gpus/rent/{gpu}` app pages return `404`.
- Withdrawals include `status` next to `state`.

## [0.9.0] - 30 Nov

The app becomes a multi-page app, model makers are shown on model surfaces, and public aggregate stats. API version `1.2` (additive, every v1 route works as before).

### Added
- App pages with their own URLs, refresh-safe on the app host and under `/app`: `/models`, `/models/{id}`, `/playground`, `/compare`, `/gpus`, `/gpus/{gpu}`, `/gpus/rent`, `/account`, `/account/billing`, `/account/keys`, `/account/runs`, `/account/instances`, `/account/ssh-keys`, `/account/settings`, `/api`. Old hash links (`#market`, `#job=...`, `#model=...`) redirect to the new pages.
- Header menus for Models, GPUs and Account, a search palette (Ctrl K or Cmd K), a mobile menu sheet and a support menu.
- Catalog: type tabs with counts, search (also by maker, `?q=`), sort by the default run price, name or newest price check, grid or table, and a "Lowest price in each type" row.
- Model page: maker, type, price per unit and what it is billed on, the default run price, inputs and limits, an example output, API code for curl, JavaScript and Python, the MCP tools, license notes and a short FAQ. Measured success rate and timing show only from 5 runs.
- Playground: a visual model picker with type filters, prefill from a model page, a prompt counter, segment controls for short option lists, Ctrl or Cmd Enter to run, an elapsed timer and "Your outputs".
- Compare: up to 3 models side by side with presets.
- GPU page per type: our rate, live offers by region, boot time range and the weekly market range (CC BY 4.0). Rent wizard in 3 steps (GPU, settings with a saved or pasted SSH key, review with the hold). Rent stays behind the launch switch.
- Account: Overview (balance, spend over 7 days, GPUs running, recent runs), Billing with ledger filters, My runs as a table or gallery, My instances, SSH keys and Settings.
- Model makers: a `maker` object (`id`, `name`, `logo_url`) on each model. Logos are each maker's own published file, small and unmodified, with source and date in `config/makers.json` and `public/assets/makers/SOURCES.md`. Google and Microsoft are shown by name only, per their brand rules. Footer line: model names and logos belong to their owners and do not imply endorsement.
- `GET /api/v1/models/{id}/stats` and `GET /api/v1/stats/public` (aggregate paid runs, anchored receipts, the newest anchor and 14 days of counts; no wallets or prompts). "Most run" stays hidden until 200 paid runs.
- Saved SSH keys: `GET`, `POST /api/v1/account/ssh-keys` and `DELETE /api/v1/account/ssh-keys/{id}` (session only, public keys only, up to 10).
- Website: a maker strip on the home page, a Models, GPUs and Agents preview with live prices and deep links into the app, an install block for Claude Code, Cursor and the skill file, paid runs and receipts on Analytics, maker logos on the models page, and a day-by-day changelog.

### Changed
- `X-Api-Version` is `1.2`.
- The home hero no longer shows the example pre-pay check strip.
- Live offers in the app and the home preview show regions, not cloud names.
- A job link for an unknown job is looked up once and does not ask for its receipt.

## [0.8.0] - 29 Nov

Accounts and prepaid credits. API version `1.1` (additive, every v1 route works as before).

### Added
- Wallet sign-in: `POST /api/v1/auth/nonce`, `POST /api/v1/auth/verify` (personal_sign, ERC-1271 smart wallets too) and `DELETE /api/v1/auth/session`. Session tokens (`tgs_`) are stored only as hashes and sent as `Authorization: Bearer` or `X-TensorGrid-Token`.
- Prepaid credits with an append-only ledger (`deposit`, `hold`, `spend`, `release`, `refund`, `withdraw`) and available and held balances: `GET /api/v1/account`, `GET /api/v1/account/ledger`, `GET /api/v1/account/ledger.csv`, `GET /api/v1/account/invoices/{entry_id}`.
- Deposits verified on chain: `POST /api/v1/account/deposits` with a transfer from the signed-in wallet to the pay-to address. Each transfer can be used once, shared with the x402 replay lock.
- Model runs paid from credits: `POST /api/v1/account/runs`. Same checkers and spend cap; the price is held, charged when the output is ready and released if the run fails.
- `POST /api/v1/account/refunds` moves a failed x402 payment into credits, once per job.
- Withdrawals as an owner-approved queue: `GET`, `POST /api/v1/account/withdrawals` and `DELETE /api/v1/account/withdrawals/{id}`. Owner routes `GET /api/v1/admin/withdrawals`, `POST /api/v1/admin/withdrawals/{id}/paid` (checks the payout transfer on chain) and `/reject`.
- API keys (`tgk_`) with a daily spend cap, an on and off switch, revoke, and a pause-all kill switch: `/api/v1/account/keys`.
- GPU rentals paid from credits, billed per second: `/api/v1/account/gpu/rentals`, a live meter, SSH and Jupyter tunnel commands, stop, keep-alive, and automatic stop when time or credits run out, or after an idle period without keep-alive. A rental that never starts is fully refunded.
- `our_usdc_per_hour` and `our_margin_bps` on every live GPU offer.
- Six MCP tools that pay from credits with an API key: `get_credit_balance`, `run_with_credits`, `list_my_jobs`, `rent_gpu_with_credits`, `get_gpu_rental`, `stop_gpu_rental` (20 tools in total). The stdio package reads `TENSORGRID_API_KEY`.
- A `credits` component in `/api/v1/status`.
- The app: Sign in, an Account tab (balance, totals, activity with invoices and CSV export, runs paid by your wallet, API keys, withdrawals), one-click runs from credits next to wallet payments, and GPU rental with a live per-second meter. GPU rental shows "opens soon" while launch is not enabled.
- New settings: `TENSORGRID_ACCOUNTS_DISABLED`, `TENSORGRID_SESSION_TTL_SEC`, `TENSORGRID_MIN_DEPOSIT_USDC`, `TENSORGRID_DEPOSIT_MAX_AGE_SEC`, `TENSORGRID_MIN_WITHDRAW_USDC`, `TENSORGRID_MAX_API_KEYS`, `TENSORGRID_KEY_DEFAULT_DAILY_CAP_USDC`, `TENSORGRID_KEY_MAX_DAILY_CAP_USDC`, `TENSORGRID_CREDIT_GPU_MIN_MINUTES`, `TENSORGRID_LAUNCH_START_TIMEOUT_MIN`, and the local-only `TENSORGRID_OFFERS_MOCK`.

### Changed
- `X-Api-Version` is `1.1`.
- CORS allows the `X-TensorGrid-Token` header.

## [0.7.2] - 29 Nov

### Changed
- Component statuses in `/api/v1/status`, `/api/v1/health` and `/api/v1/config` use standard status page labels: `operational`, `degraded`, `outage`, `disabled`, `scheduled`, `restricted` (and `mock` in local test builds only), each with a plain note. They replace `real`, `soon`, `off`, `misconfigured`, `not_live` and `owner_testing_only`.
- OpenAPI adds a `ComponentStatus` schema listing the allowed values.
- Error codes are unchanged; their messages use the same wording.

## [0.7.1] - 29 Nov

### Added
- Fee ledger route with live totals from real paid jobs (see the API reference), and an owner-only route to record a completed on-chain transaction against it.
- Roadmap route `GET /api/v1/milestones`, plus owner routes `GET /api/v1/admin/check`, `POST /api/v1/admin/milestones` and `PATCH /api/v1/admin/milestones/{id}`.

### Changed
- Receipt field `model_request_id` (was a provider-named field). The receipt leaf uses the new name.
- Quotes and quote tokens no longer include the upstream model route.

## [0.7.0] - 27 Nov

### Added
- 20 models across image, image editing, upscaling, video, text to speech, sound effects, music, speech to text and 3D, each with its own inputs and a list price checked against the provider's page.
- `GET /api/v1/models/{model}` and a `category` filter on the catalog. Quotes, x402, MCP and OpenAPI accept every model's inputs.
- `POST /api/v1/price`: price preview without a wallet. The app shows prices before a wallet is connected.
- Shared store over Redis TCP (`REDIS_URL`) next to Redis REST and SQLite, with conformance and race tests.
- End-to-end suites: a full paid flow on a local chain with two or more server instances on one Redis, the published docs samples, and a browser run of `/app`.
- Branded 404 page.
- Official links on every page: X [@runtensorgrid](https://x.com/runtensorgrid) and GitHub [runtensorgrid](https://github.com/runtensorgrid), configurable with `TENSORGRID_X_HANDLE` and `TENSORGRID_GITHUB_URL`.
- New 2x2 brand mark, favicons, app icons and share images.
- Models, pricing (with a cost calculator), roadmap and analytics pages. Light and dark themes, light by default.

### Changed
- Landing page redesign. Every number on it is read from the API when the page loads.
- Status notes and public health output report problem counts only, never setting names.
- Megapixel billing rounds each image up to a whole megapixel, the same way the provider bills.
- Speech to text is priced on the measured audio length, not a declared one.
- Paid run routes answer `503 runs_opening_soon` before any payment on hosts where real outputs are not switched on.
- Preflight order: rate limit, then authentication and input checks, then `runs_opening_soon`, then configuration errors.
- Admin routes answer `401` without a token and `403` with a wrong one.

### Fixed
- Quote lookup by id works across serverless instances through the signed quote token.
- A tampered quote token is refused even with a valid quote id.
- A zero payer address is refused. Private hosts and redirects to them are blocked for `image_url` and `audio_url`.
- `POST /api/v1/x402/verify` answers before payments are configured, since it moves no money.
- Invalid JSON on `/mcp` returns JSON-RPC `-32700`. `get_service_status` no longer reports an MCP error when some parts are not ready.
- Same-page links in the app work without a reload. Mobile layout fixes on the analytics and status pages.

## [0.5.0] - 27 Nov

### Added
- Shared store for quotes, jobs, replay locks, idempotency keys, rate limits and the audit log: SQLite on a server, Redis REST on serverless, memory for tests. Live mode refuses payments on a memory store.
- One error format `{ error, message, request_id }`, `X-Request-Id` on every response.
- `Idempotency-Key` on job creation and the paid x402 retry. Cursor pagination on list routes.
- `GET /api/v1/receipts`, `GET /api/v1/quote/{id}`, `GET /api/v1/config`, `GET /api/v1/chain`, `/livez` and `/readyz`.
- Owner-only `GET /api/v1/admin/audit` and `GET /api/v1/admin/guard-resets`.
- CORS with a configurable origin list.
- MCP server grows to 14 tools, 4 resources and 2 prompts. The `mcp/` stdio package is ready for npm (publishing is opening soon).
- `/app` wallet flow: add and switch to the payment network, token balance check, pay by transfer or EIP-3009 signature, idempotent settle with retries, job and receipt lookup.
- Dockerfile and docker-compose setup for a shared VPS, with Caddy and nginx site blocks and an online SQLite backup script.
- An OpenAPI test that fails when a route and the spec disagree.

## [0.4.0] - 27 Nov

### Added
- Multi-page website: home, GPUs, models, pricing, developers, docs, trust, status, FAQ, changelog, terms. Built from `site/pages/` with a shared layout.
- Status and home pages read every component's state live from the API.
- `GET /api/v1/status`: the component view, always `200`, for widgets.

### Changed
- The working app moved from `/` to `/app` and fits small screens.

## [0.3.0] - 27 Nov

### Added
- Public API v1 under `/api/v1` with an OpenAPI 3.1 spec.
- MCP server: hosted at `/mcp` (Streamable HTTP) and as a local stdio server.
- Agent skill file (`/skill.md`), `llms.txt` and x402 discovery at `/.well-known/x402`.
- standard images API format `POST /api/v1/images/generations` over x402.
- x402 `exact` scheme: EIP-3009 `transferWithAuthorization`. Signatures are verified; relayer settlement is **Opening soon**.
- Live on-demand GPU offer listing.

## [0.2.0] - 26 Nov

### Changed
- Spend cap, policy and 2-of-3 checks run before payment instead of after.
- A payment must come from the checked payer and can be used once.

### Added
- Rate limits and an audit log with hashed prompts and redacted secrets.
- Health endpoint and a start script that refuses to start in live mode with missing settings.

## [0.1.0] - 26 Nov

### Added
- First build: GPU price table from weekly market price data, stablecoin quotes, onchain payment check, and receipt hashes.
