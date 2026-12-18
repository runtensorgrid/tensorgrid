# Changelog

Changes to the TensorGrid API, the MCP server and the examples. The API version is shown by `GET /api/v1/status`.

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
- The token is an ERC-721 on Robinhood Chain (Hourbox, HBOX, contract 0x05bbb815c11eef631aa27bd11ecebffa36f363cf). Hold it or send it to any wallet.
- Redeem it on TensorGrid: the wallet that holds it signs, TensorGrid sends it on chain and pays the gas, and the token is used up. A GPU redeem starts a Strike for that GPU type with the locked rate as its max: billed per second at the live rate, never above the locked rate, and the unused balance is returned to credits. A credits redeem moves its value to credits.
- Checks before anything is used: the holder, one redeem per token, a live offer at or under the locked rate, the redeem-by date (30 days for a GPU; credits any time), one running GPU per account.
- Receipts: the mint transaction carries the buy receipt hash (`GET /api/v1/hourbox/receipts/{hash}`); the redeem transaction is the redeem receipt.
- New routes under `/api/v1/hourbox` and `/api/v1/account/hourbox`, the app page GPUs, Hourbox, and 6 MCP tools: quote_hourbox, buy_hourbox, get_hourbox, list_hourboxes, start_hourbox_redeem, redeem_hourbox.
- Prepaid compute, not an investment: no yield, it is not bought back, and a token's value never goes up.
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

- Pay with Raeto Settle: pay a Raeto Settle invoice from your Stock Tokens or WETH on Robinhood Chain. Settle swaps them to USDG and sends it to TensorGrid's pay-to address, then you claim it once and the exact invoice amount is added to your credits. The credits pay for AI runs, GPU and CPU rentals, bookings and QPU jobs.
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
- Contract check (optional, free) and the deep contract scan listing (optional). An exploit check, not an audit.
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
- MCP: `list_models` takes category `open`, the main MCP model tools take `accept_open_terms,` and `max_output_tokens` starts at 256 for the open text model. The fixed-price path `/mcp/fixed` keeps its 24 tools.
- Roadmap: the Phase 5 item "Open models, fewer filters" shows Done.

### Contract check (optional, free)

- New `GET /api/v1/contract-check/{address}` and MCP tool `contract_check`: a free exploit check of a contract that is live on Robinhood Chain (chain 4663), done by an independent exploit checker on a fresh test chain. The contract's source must be verified.
- Only runs when you call it. It is never used for quotes, payments or routing, never a default, and a payment never waits on it.
- Fails open: a busy, slow, paused or over-limit checker gives `status: check_unavailable` (HTTP 200) and nothing else on TensorGrid is affected. Status shows it as a "Contract check (optional)" component.
- Plain answer: found, a short summary, attempts, conditions checked, contract name when known and checked_at, with the line "This is an exploit check, not an audit. No exploit found does not prove a contract is safe." If found is true only a summary and a flag are returned, never exploit code.
- Results are cached for 6 hours per address. Each connection gets 10 checks a day and TensorGrid keeps a daily cap in total. A wallet address answers `no_contract` without using any of the quota.
- MCP: 36 tools on `/mcp` (35 before). `/mcp/fixed` is unchanged.

### Deep contract scan listing (optional)

- New `GET /api/v1/deep-contract-scan/offer` and MCP tool `deep_contract_scan_offer`: a listing of a deeper paid exploit scan of Solidity source, done by an independent exploit checker. Read only and free.
- Direct pay: agents pay the scan endpoint themselves over x402 (0.10 USDG per scan, network eip155:4663). TensorGrid handles no money for it, takes no fee, makes no call to the checker and never sees the source or the result. No markup at launch.
- Never a default and never picked by the router. It is not in the model list, not in quotes and not in any payment path. Paused while the scan address is not set or `TENSORGRID_DEEP_SCAN=0`.
- The offer pins the network, asset, amount and pay-to so an agent can compare them with the scan endpoint's 402 answer. It says plainly that the source is read by the scan provider's server and is not in a secure enclave.
- Status shows a "Deep contract scan (optional)" component.
- MCP: 37 tools on `/mcp` (36 before). `/mcp/fixed` is unchanged.

## [0.20.0] - 2026-12-14

- Changed: IBM Quantum hardware is priced at 1.76 USDG per second of QPU time. Before you pay you get a quote for your exact job from its circuits and shots, and the quote is the most you can pay, so fewer shots cost less: one circuit at 1,024 shots is quoted at 4.15184 USDG and `qflip-hw` at 256 shots at 3.6784 USDG. Only the QPU seconds used are charged and the unused balance is returned to the paying wallet's TensorGrid credits automatically, once (TGRD-paid jobs as TGRD credit). Credits jobs hold the quote and charge only the used part. Jobs show `usage_settlement` and `unused_balance`. Multi-circuit jobs (`qgrid-energy-hw`, `qgrid-entangle-hw`) are quoted for all of their circuits. Hardware jobs are refused before payment, with nothing charged, when the shared QPU time left is low. Hardware models no longer carry `price_is_estimate`.
- Changed: unused balance is its own thing, never called a refund. Billing shows "Unused balance returned" apart from "Refunded", and the ledger types are `unused_balance` and `tgrd_unused_balance`. New API fields `unused_returned_to_credits`, `unused_balance_entry`, `unused_balance_returned_usdg` and `unused_state`; the old `refunded_*` and `refund` names stay for a while for older clients. A refund is only a failed run or a GPU that never started. Older ledger entries for unused GPU time are shown the same way.
- Changed: the Direct GPUs route is paused in this release. Every Direct GPUs route answers `503 direct_route_paused` and nothing is charged; the Direct GPUs MCP tools are not listed. Rentals that were already running are still finished and settled. Normal GPU rentals are unchanged.
- Changed: a GPU rented over x402 is checked against the live offer list right before the payment is taken. If the offer cannot start, the answer is 409 with a plain reason and nothing is charged. An offer that is busy in every region says so (`offer_not_available`).
- Changed: a paid run or rental that fails after payment answers 502 (422 when the model refused the input) with the job JSON, and the money goes back to your credits once. A GPU that never becomes ready charges nothing.
- Changed: paid requests must match their quote; other inputs get 409 `quote_input_mismatch` and nothing is charged.
- Changed: `GET /api/v1/account/jobs` lists newest first, takes `limit`, and shows a GPU rental as `starting` or `running` until it has ended. The live meter of a GPU rental shows the same whole seconds that are charged.
- Changed: GPU offers have `our_usdg_per_hour` next to `our_usdc_per_hour`, and every `*_usdc` amount also comes as `*_usdg`. Public prices show what you pay.
- Changed: deposits have a 0.1 USDG minimum everywhere. Small transfers below it are kept and shown, never lost, and are credited once they add up.
- Changed: sign in checks that the signed message matches this site, its URI and chain, and a used nonce is refused. Settings has a session list and Sign out everywhere.
- Changed: the old unversioned routes without a replacement (such as `/api/instances` and `/api/v1/generate`) send the Sunset header too. A payment header that is too large answers a JSON 431, also at the edge.
- Changed: one rule for model timing (from 5 runs) and the reliability score (from 20 runs), shown on the model page.
- Changed: public stats leave out team and test wallets.
- Fixed: the daily holder tier snapshot retries a busy RPC before it splits a range, so it finishes; asking for it before the first one exists starts it.
- Fixed: the invite page shows a clear wait message when the network is rate limited; the wallet picker shows when more than one wallet is installed, a cancelled network switch says so, and sign out clears the shown address.
- Fixed: a multi-GPU offer over the price cap says so with the whole machine price, offers paused after a failed start are not shown as the lowest price, and stopped rentals say why they stopped.
- Fixed: QGrid Lab links open the simulator unless they ask for hardware.
- Docs: paying one x402 job with TGRD is documented (name the payer, allow the TGRD asset, approve Permit2 once). llms-full.txt is published with the agent skill and the main docs.
- Roadmap: Phase 4, Keystone: Holder Tiers and Referrals, is done (holder check, three tiers with cashback in credits, invites and gift links, the cashback CSV statement and the daily public tier snapshot). Open models with fewer filters are not shipped yet, so that item moved to Phase 5 as a carried-over item.
- MCP package 0.20.0 (35 tools), published as `tensorgrid-mcp`, `tensorgrid` and `@tensorgrid/mcp`.

## [0.19.17] - 2026-12-13

- Changed: Direct GPUs page removed from the website; renting stays in the API and MCP. The npm packages stay at 0.19.16.

## [0.19.16] - 2026-12-13

- Added: Direct GPUs is public. SSH GPUs from an outside GPU market, rented through TensorGrid over x402 and paid in USDG on Robinhood Chain, at the price the market quotes. Six tools on the hosted MCP server (41 tools in total), the API routes in the OpenAPI document under the tag Direct GPUs, and a section on the GPUs page and in llms.txt. It is never the default and never picked by the router: it is used only when you or your agent choose it.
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
- npm: `tensorgrid-mcp`, `@tensorgrid/mcp` and `tensorgrid` 0.19.16 are published, built from `mcp/` in this repository, with 35 core tools (41 when the host serves Direct GPUs).

## [0.19.15] - 2026-12-13

- Changed: a run paid with x402 or a USDG transfer whose model or GPU then fails answers `200` with the payment settlement header (`PAYMENT-RESPONSE` or `X-PAYMENT-RESPONSE`, the version you paid with), because the payment did settle. The job JSON has `run_failed: true` and `payment_settled: true`, and `message` and `note` say that the payment went into the paying wallet's TensorGrid credits. Before, this answered `500`, which could make an x402 client sign and pay again. Runs paid from credits are unchanged. MCP marks such a result as an error.
- Changed: the deposit minimum is 1 USDG on both deposit paths (a pasted transfer to `deposit.pay_to` and a plain transfer picked up by the transfer watcher). A smaller transfer to `pay_to` is never lost: it is kept per sender, shown in `GET /api/v1/account` as `deposit.below_minimum`, and credited as one deposit once the kept total reaches 1 USDG, or together with that wallet's next deposit. A pasted hash for it answers `202` with `kept: true`. Transfers mined before the change keep the old 0.01 USDG rule, and so does a transfer that paid for a quote that had expired. New settings: `TENSORGRID_MIN_DEPOSIT_LEGACY_USDC` and `TENSORGRID_MIN_DEPOSIT_CUTOVER_BLOCK`.
- Changed: text to speech (`elevenlabs-tts-turbo-v2.5`, `elevenlabs-tts-multilingual-v2`, `minimax-speech-2.8-turbo`) is billed per character instead of per started 1,000 characters: the price per 1,000 characters times the characters sent, divided by 1,000. A 1-character job on Turbo v2.5 now costs 0.000055 USDG instead of 0.055; 1,000 characters still cost 0.055. `quantity` in a speech quote is the character count, counted in UTF-16 code units (a letter or space is 1, most emoji are 2). The text can be 1 to 5,000 characters; a longer text gets an error that names the limit, and control characters such as NUL are refused.
- Changed: the older unversioned `/api/*` paths that have an `/api/v1` successor (`/api/gpus`, `/api/prices`, `/api/models`, `/api/quote`, `/api/inference/{model}`, `/api/quote/{quote_id}/commit`, `/api/commit`, `/api/jobs`, `/api/jobs/{job_id}`, `/api/x402/inference/{model}`, `/api/gpu/offers`, and now `/api/health`, `/api/config` and `/api/chain`) stop after Tue, 12 Jan 2027 00:00:00 GMT. Until then they work as before. Every answer from them, errors included, carries `Deprecation: @1797033600` (RFC 9745), a `Sunset` header with that date and a `Link` to the `/api/v1` path, and browsers can read these headers. The site and the app call only `/api/v1` paths.
- Changed: the optional market data jobs name their provider "outside market data provider" in model lists, job answers, MCP output and new receipts. Receipts written before this keep their stored value, so they still verify. Results keep the "Hypothetical, not financial advice" label; the provider link is no longer sent.
- Added: owner token rotation. `TENSORGRID_OWNER_TOKEN_SHA256_NEXT` is accepted together with the current owner token, and a client that sends 5 wrong owner tokens in 15 minutes is locked out for a while.
- Fixed: Strike answers `400 bad_gpu` for a GPU it cannot book before it checks the price cap, and stores a GPU name with extra spaces collapsed.
- Fixed: rate limit answers say how many seconds to wait. `GET /api/v1/health` shows `chain_block` as degraded when the chain RPC does not answer.
- Fixed: the status page and the homepage name every part in plain words; the Playground offers the free image run only while an image model is picked; the app explains a small deposit the same way on both deposit paths; the pricing calculator stops at 5,000 characters for speech; three video model notes read as sentences; the docs fit a 360 px screen.
- npm: `tensorgrid-mcp`, `@tensorgrid/mcp` and `tensorgrid` 0.19.15 are published, built from `mcp/` in this repository, with TypeScript types. The bin moves from `dist/index.js` to `index.js`; the bin name and the `tensorgrid-mcp/tools` export stay the same. 33 tools, the same as the hosted server. The source in `mcp/` is now JavaScript (`index.js`, `tools.js`) instead of the earlier TypeScript copy.

## [0.19.14] - 2026-12-11

- Fixed: multi-GPU B200 and B300 offers are no longer rentable (one GPU per rental, as in 0.19.12). `GET /api/v1/gpu/offers`, MCP `list_gpu_offers`, the app and the site mark them `rentable: false` with `not_rentable_reason: "one_gpu_per_rental"`; quote and rent answer `403 one_gpu_per_rental` before any payment.
- Fixed: the longest rental now matches what the cloud account behind an offer can cover. Offers under the cap carry `max_minutes_now`; an offer that cannot cover the minimum is `rentable: false` (`not_rentable_reason: "capacity"`); a quote or x402 rental longer than that answers `409 gpu_minutes_over_limit` with `max_minutes`, and `503 gpu_capacity_unavailable` only when the offer cannot be booked at all. Balance reads are cached for 30 s for listings, read fresh for payments, and a failed read falls back to the last good value (at most 5 min old) instead of 0. The Secure Cloud reserve now counts only 1-GPU types.
- Changed: Secure Cloud region ids and instance types are neutral TensorGrid ids (for example `eu-6350`, `b200-1x`, `b300-1x`). The provider's own ids stay inside the server.
- Changed: Strike accepts only the exact name (any case or spacing) of a GPU on the live list that Strike can book; other names and B200/B300 answer `400 bad_gpu` with `allowed`. `num_gpus` must be 1. An invalid `sigil_memory` is `400`. Closed orders have `released_usdg` (also at the top level of GET) and a closed-order note; `hold.funding` says what paid for the hold.
- Changed: a sent but invalid SSH key answers `400 bad_ssh_public_key` (a missing key stays `ssh_public_key_required`).
- Changed: `key_daily_cap` says when an amount is larger than the key's whole daily cap.
- Fixed: site prices use 2 decimals like the app; the app GPU list fits 360 px; the status page names `qgrid_hardware`; `/gpus/strike` is in the app sitemap; the Zolva market help lists PONS; OpenAPI documents more error codes; the docs mark Strike tools as credits only and the FAQ names the B200/B300 cap.
- npm: `tensorgrid-mcp`, `tensorgrid` and `@tensorgrid/mcp` 0.19.14 now carry all 33 tools: the four Strike tools plus `check_token_holder` and `keepalive_gpu_rental`, which were hosted only until now.

## [0.19.13] - 2026-12-11

- Added: Strike, a standing GPU order paid from credits (`POST /api/v1/account/gpu/bids`, `GET /api/v1/account/gpu/bids`, `GET` and `DELETE /api/v1/account/gpu/bids/{bid_id}`). You set `max_usdg_per_hour` and `duration_minutes`, TensorGrid holds max times duration and fills at the live lowest offer at or under your max. You pay the offer rate at fill time, billed per second once the GPU is ready, and the rest of the hold comes back. Filter by a whole GPU name (`A100` matches every A100 size, `A10` never matches `A100`), `min_vram_gb` or `min_compute_class`. The hourly price cap and the rental time range apply. Up to 5 open orders per account. Guide: docs/STRIKE.md.
- Added: `GET /api/v1/gpu/bids/book` (open Strike counts and the lowest rentable offer per GPU, with VRAM, generation and compute class, no wallets) and `GET /api/v1/bids/verify/{id}` (public receipt check for a fill or a settlement; the wallet is a salted commitment, not the address).
- Added: four MCP tools on the hosted server, `place_gpu_bid`, `get_gpu_bid`, `list_gpu_bids` and `cancel_gpu_bid` (33 tools in total).
- Added: a Strike view in the app at /gpus/strike (form, live estimate of the hold and the lowest matching offer, your orders with Cancel), on desktop and mobile.
- Fixed: a GPU rental started from a hold now checks that the account is not stopped or frozen first.

## [0.19.12] - 2026-12-10

- Added: B200 and B300 GPUs can now be rented, one GPU per rental, from a new cloud shown as `securecloud` (display name Secure Cloud) in `GET /api/v1/gpu/offers` (MCP `list_gpu_offers`), rentals and receipts. Only data centers with stock right now are listed as regions. These two GPU types use the per-GPU rental cap (up to $15 per GPU per hour, our rate); every other GPU keeps the $2.00/hr cap.
- Paid time starts when the machine answers on SSH, so boot time is free. A rental that never becomes ready in the start window is ended and refunded in full. The machine is ended (not just stopped) at the paid end.
- Added: `cap_overrides_usd_per_hour` in the live offers summary (`GET /api/v1/gpu/offers` `summary` and `GET /api/v1/gpu/summary` `live`): the GPU types with their own higher rental cap, in USD per GPU per hour. Empty when there are none.
- Fixed: when a GPU rental paid from credits ended early or never started, unused bonus credit now goes back as bonus credit. Before, it went back as withdrawable balance.
- No new MCP tools, no new routes. Prices of other GPUs and of AI models unchanged. The npm packages are unchanged (0.19.11).

## [0.19.11] - 2026-12-09

- Added: two optional market data jobs, `strategy-backtest` and `market-scan`, in a new category "Market data (optional)". A strategy backtest replays momentum, mean reversion or your own rules on 1 to 3 markets over the last 1 to 30 days of hourly prices and compares it with simply holding. A market scan lists the markets the provider tracks at the latest hourly close with price, 1 hour and 24 hour change, 48 hour z-score, 14 hour RSI and trend. Both are computed by an outside market data provider (Zolva). Paper results on past prices, not investment advice.
- Price: 0.03 USDG per backtest and 0.02 USDG per scan. You pay TensorGrid in USDG (x402 or credits); TensorGrid then pays the provider over x402 from its own payer wallet.
- Opt-in only: these jobs run only when you name `strategy-backtest` or `market-scan`. They are never a default and never preselected. The router and auto mode never pick them unless the caller lists the model id in `job.models`.
- Isolated and off by default: switched on only with `TENSORGRID_PARTNER_JOBS=1`. While off they are not listed and answer `unknown_model`. Nothing contacts the provider at startup or on page load. Before you pay, TensorGrid checks the provider with a short timeout; if it is down, slow, closed, changed its price or our payer wallet is low, the job is refused with `503 partner_job_unavailable` and nothing is charged. If the provider fails, times out or returns an unreadable answer after you paid, the payment is refunded automatically to your TensorGrid credits.
- Receipt: a finished optional job adds a `partner` block to the receipt (`provider`, `job`, `provider_payment_tx`, `result_hash`) before the optional `sigil_memory`. `result_hash` is the keccak256 of the provider's JSON answer exactly as received. Receipts of other jobs are unchanged.
- No new MCP tools (29 on the hosted server, 27 in the npm package), no new routes. While the jobs are on, the existing run tools accept the new optional inputs `strategy`, `markets`, `days`, `capital`, `max_position_pct`, `stop_loss_pct`, `venue`, `compact` and `rules`.
- Catalog: the two jobs are not part of the default model list, its `total` or the "All" count (core stays 27 models in 9 categories). They are returned only for `GET /api/v1/models?category=market-data` and show in the app as a separate "Market data (optional)" group. Their prices show in quotes, price previews and `/.well-known/x402`.
- Flag off means no trace: the landing, FAQ, developers page, docs, changelog, llms.txt, skill.md, OpenAPI (enums, fields, errors), `/.well-known/x402`, MCP `list_models` and the MCP tool inputs do not mention the jobs. With the flag on they are filled in at request time.
- Inputs: `markets` may be a comma separated string or a list of 1 to 3 symbols. An unknown market, or one that does not match the venue, is refused before payment with `400 bad_partner_input` and `field` `markets` (checked against the provider's free market list, read lazily and cached; if the list is unavailable the provider's own check still runs). The provider's own error text and URLs are never passed through.
- Availability: `route/quote`, `quote_route` and `/api/v1/price` use the same lazy, cached provider check as a quote: while the provider is unavailable the job is `eligible: false` (price preview: 503 `partner_job_unavailable`).
- The receipt `partner.job` is the model id (`strategy-backtest` or `market-scan`). `sigil_memory` stays the last receipt key.
- npm: `tensorgrid-mcp`, `tensorgrid` and `@tensorgrid/mcp` 0.19.11 carry the 0.19.2 to 0.19.11 tool text, the optional `sigil_memory` inputs and, when the API has the market data jobs switched on, their optional inputs.

### Update, 10 December 2026 (same version 0.19.11, API additions only)

- Added: every live GPU offer (`GET /api/v1/gpu/offers`, MCP `list_gpu_offers`) has `generation`, `compute_class`, `spec_tflops_bf16`, `spec_approx` and `spec_source`, from a GPU spec table. `compute_class` is `Entry` (under 100), `Mid` (100 to 249), `High` (250 to 699) or `Top` (700 and up), by the vendor's peak dense BF16/FP16 tensor TFLOPS per GPU, without sparsity. A GPU type that is not in the table is `Not rated`. `vram_gb` stays the value the cloud lists. The answer also has `compute_class_note`. Existing fields are unchanged. A spec rating, not a benchmark.
- Added: `gpu_specs` in the same answer, the spec sheet for every GPU type in the table, keyed by the raw GPU type, so a client can show a GPU that has no live offer right now. Today B200 and B300 are in the table and in the weekly market price data, but every cloud we read from lists them as unavailable, so they have no live offer. The app lists them at the end of the GPU list as "Out of stock" with the weekly market price (marked "market price, not our rate") and turns them into normal rows as soon as an offer exists.
- Added: an optional per-GPU rental price cap for named GPU types (`TENSORGRID_LAUNCH_GPU_CAP_OVERRIDES`, for example `B200:15,B300:15`, USD per GPU per hour). Empty by default. The spend cap, the account balance check and the provider balance check are unchanged. `rentable` in the offers answer already applies it.
- Changed: the live offers list is refreshed by the server about every 60 seconds (`TENSORGRID_OFFERS_REFRESH_MS`), and the app reads it again every 60 seconds while the tab is visible. The app shows "Updated 12s ago" with the exact time on hover, and says so when the offer source is not responding and the last good list is shown.
- Changed in the app: GPU detail pages with no live offer show the spec VRAM and the "What you get" card instead of "n/a". "Over cap" is a short outlined status label the same size as the Rent button.
- No new MCP tools (29 on the hosted server, 27 in the npm package), no new routes. The hosted `list_gpu_offers` description mentions VRAM, generation and compute class; the npm package text is unchanged in this update. Prices unchanged.

## [0.19.10] - 2026-12-09

- Added: an optional `sigil_memory` field on paid runs and GPU rentals. An agent that pins its memory in Sigil (the `pin_memory` tool) can pass exactly the pointer it gets back: `sigil://<host>[:<port>]/<folder>@<version>#sha256:<64 hex>` (host: lowercase hostname, IPv4 address or bracketed IPv6 address, with an optional port 1 to 65535, folder 8 to 64 characters of `A-Z a-z 0-9 _ -`, version digits only without leading zeros, at most 300 characters). It is saved on the job, shown on the receipt and in the app as Sigil memory, and included in the receipt hash. It works on the quote, commit, x402, jobs, credit run, image generation, random draw, route and GPU rental calls, and as an optional argument on the MCP tools `get_quote`, `pay_and_run`, `run_with_credits`, `run_quantum_circuit`, `random_draw`, `route_job` and `rent_gpu_with_credits` (their schemas carry the same `pattern` and `maxLength`).
- Added: your own receipts can be looked up by that pointer: `GET /api/v1/receipts?sigil_memory=<pointer>` (also `GET /api/v1/account/jobs` and `GET /api/v1/account/gpu/rentals`, and `list_receipts` and `list_my_jobs` in MCP). After a rollback, an agent can see which jobs were already paid. These lookups need the owner's session or API key and show only that owner's jobs. There is no public lookup. The answer to the receipts lookup also has `already_paid`, and a lookup with no match says "No receipts match this Sigil memory pointer."
- Added: the public proof of a random draw (`GET /api/v1/random/draws/{leaf}` and the draw page) shows the pointer when there is one, and `receipt.fields_committed` lists `sigil_memory`. No wallet is shown.
- Changed: the pointer is checked on every request that can carry it (quote, commit, the paid retry, credit runs and rentals), before the payment header is read and before anything is charged. Spaces and line breaks around the pointer are removed first. Omitted, `null` or an empty string means no pointer; any other invalid value is `400 bad_sigil_memory` (with `field` and the rules in `message`), even with a bad payment header or while GPU rental is not open. A quote keeps the pointer it was made with: repeating it when you commit or pay is fine, leaving it out saves the quote's pointer, and a different one (or one added to a quote made without) is `400 sigil_memory_mismatch` with nothing charged.
- Changed: TensorGrid only stores and shows the string. It does not contact Sigil, does not check the pointer with Sigil and does not need Sigil to be online.
- Unchanged: a receipt for a job sent without `sigil_memory` has exactly the same fields and the same hash as before. Free samples and free trial runs have no receipt and ignore the field. A GPU rental paid from credits has no anchored receipt, so its pointer is saved on the rental record only.
- No new MCP tools (29 on the hosted server, 27 in the npm package), no new routes. Prices unchanged.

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
- Fixed: the pricing calculator shows the USDG price in its basis line (wraps on phones), and an out-of-range input shows a message instead of being changed silently.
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
- MCP package source: `image_url` tool input notes the URL check. The npm version stays 0.18.9 until the next publish.

## [0.19.0] - 2026-12-07

- Added: credit on transfer. A plain USDG transfer from a wallet to the payment address, including from a smart account sending through a bundler, is credited to the sending address as deposited credits (cash credit, the same class as a pasted deposit), once per transfer, after 40 blocks. There is no tx hash to paste, and the account is made on first use. At least 0.01 USDG; smaller transfers are recorded and not credited. A plain transfer is still not accepted as payment for a run (`transfer_proof_not_accepted`).
- Added: pause-only stop. `POST /api/v1/account/stop` stops every API key and every spend from credits with `403 account_stopped`. It takes a stop token (`tgp_`, made from a signed-in session, shown once, stored as a hash, up to 5, revocable), a session or an API key. A stop token cannot spend, read or resume. A stop also ends every GPU the account is running, credit or USDG paid (`rentals_ended`, `terminated_reason: "account_stopped"`): the used time is charged and the rest is released.
- Added: machine accounts. An address that is a machine in the supported machine registry on chain 4663 is linked at sign-in or first credit (`machine` in `GET /api/v1/account`). Before every spend from credits the registry freeze status is read, and a frozen machine is refused with `403 machine_frozen`.
- Sign-in with contract wallets is tested end to end: ERC-1271, and ERC-6492 for accounts not deployed yet.
- Docs, OpenAPI, the skill file, the plugin manifest and the examples were brought in line with the hosted 0.19.0 service. The usdg-transfer example clients were removed because the hosted service does not accept a transfer as payment for a run. The OpenAPI file lists only the public API.
- MCP package source: tool descriptions and inputs in `mcp/src/tools.ts` now match the hosted server (signed `exp` and `sig` on `get_job` and `get_receipt`, the spend cap counting only once a payment is verified, and no plain `tx_hash` payments). The npm version stays 0.18.9 until the next publish.

## [0.18.9] - 2026-12-07

- Changed: a paid GPU rental that fails to start (or is stopped before it is ready) is now refunded in full into the paying wallet's account credits, not sent back on chain. It is cash credit, the same class as deposited USDG (not bonus credit): usable for the next run or rental, and withdrawable to the same wallet. It happens once per job, even with retries, restarts or parallel stops. The job status is `refunded_to_credits` with a `refund` block (`to: "credits"`, `state_text: "Refunded as account credit"`, `amount_usdg`, `credit_entry` = the ledger entry linked to the job). If the wallet has no account yet, one is created and the credit is there when it signs in. An optional operator setting can still send USDG back on chain instead.
- Fix: a run or GPU that fails after payment now answers with HTTP 500 and the job JSON (`job_id`, `status`, `refund`, `note`), not 502. Cloudflare replaces 502 and 504 answers with its own HTML page, so callers never saw the job or the refund. A retry with the same `Idempotency-Key` returns the same answer and never pays twice. `502` stays for `chain_unavailable` before any charge.
- Fix: the public rental view shows `billing: "x402"` for a rental paid with USDG (it said `prepaid`).
- Fix: account deletion now also waits for a running GPU the wallet paid for with USDG, and for a refund still being paid out. Finished x402 rentals no longer keep the deleted wallet's address.
- Refunded runs and rentals are never counted as paid runs. A later run paid from refunded credits is counted like one paid from deposited credits (USDG funded). Run lists show "Refunded as account credit".
- MCP package 0.18.9: `get_gpu_rental` and `stop_gpu_rental` cover x402 rentals paid by this wallet, and say that a GPU which never became ready is refunded in full into account credits. `rent_gpu_with_credits` uses the configured minimum rental time. Docs, OpenAPI and the skill file match. The same server is published as [`tensorgrid-mcp`](https://www.npmjs.com/package/tensorgrid-mcp), [`tensorgrid`](https://www.npmjs.com/package/tensorgrid) and [`@tensorgrid/mcp`](https://www.npmjs.com/package/@tensorgrid/mcp).

## [0.18.8] - 2026-12-07

- GPU rentals paid with USDG (x402) now show in your account. `GET /api/v1/account/gpu/rentals` lists them for the paying wallet next to credit rentals, with `billing: "x402"`, the amount paid, the payment tx, the rate and, when it ends, what was used. The paying wallet can also stop them from the account.
- Fix: the first `ends_at` is right. Paid time starts when the GPU is ready, so `ends_at` is `null` while it boots and is then ready time plus the paid minutes. While booting, the rental shows `paid_minutes`, `start_deadline` and a short note. The job record (`GET /api/jobs/{id}`) is kept in step with the rental.
- Automatic refund when a rental paid with USDG does not start. In 0.18.8 the full payment went back to the paying wallet on chain, once. 0.18.9 changed the default: the same refund now goes into account credits instead. The job carries a `refund` object with the state, amount and, when it applied, the credit entry or tx hash. Each refund is once per job, so retries and restarts can never pay twice.
- Account runs: `GET /api/v1/account/jobs` adds `updated_at` (set also for runs that did not complete) and `refund`. Run lists show "Refunded to wallet" and similar plain labels instead of raw status names.
- Holder cashback on a GPU rental paid with USDG is given on the used part when the rental is settled, not at payment, so a refunded rental earns no cashback.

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

- Fix: the new "Can be withdrawn" line on Billing shared an id with the Withdraw button, which stopped the button from opening. It has its own id now.

## [0.18.2] - 2026-12-05

- Fix: invite rewards and gift links are now listed in the shared store, so the daily sweep releases rewards after the wait and ends gift links on time.

## [0.18.1] - 2026-12-05

- Invite privacy. The inviter's view, Billing entry and CSV now show only Friend N, the reward and the day. The friend's job id, spend and exact time are no longer shown to the inviter. The friend still sees their own run.
- Rewards are paid once only. Each reward and each gift slot takes a once-only key before credits are added, so a restart in the middle can never pay twice.
- A reward that meets a busy moment now waits and is tried again later instead of showing "Budget used up".
- A job without a provider cost earns no invite reward, so rewards always stay under our fee.
- Gift links use the sender's bonus credits first, so when a partly claimed gift ends or is cancelled, the rest comes back as credits you can withdraw.
- Invite code and gift link lookups have their own limit of 30 per minute per network.
- Wording: "runs or GPUs" on every invite text, the 1% said once in the docs and FAQ, amounts on the Invite and Gift pages in USDG, "Claim bonus credits" on gift pages (hidden when a gift is not available), and Billing shows "Can be withdrawn" next to bonus credits.

## [0.18.0] - 2026-12-05

- Invites. Every signed-in wallet gets an invite link (`/invite/{code}` on the app). A new wallet that joins with it is linked once (first link wins, never changed, no self-invites). For 90 days, when the friend pays for runs or GPUs with USDG (directly or from deposited credits), the inviter gets 2% and the friend gets 1% of that spend as bonus credits. Both together never pass 33% of our fee on that job. Rewards wait about 24 hours and are cancelled if the job is refunded. Caps: 5 USDG a month per inviter, 1 USDG a month per friend, and a program budget of 50 USDG a month and 5 USDG a day, so rewards run while the budget lasts. Free samples, free trials and bonus credits never count as spend.
- Anti-abuse: a shared device or wallets that sent USDG to each other refuse an invite; a shared network or a burst of new friends sends it to review. Network and device are kept only as scrambled codes for 14 days.
- Gift links. Turn some of your own credits into a link for 1 to 50 people (0.01 to 20 USDG, ends after 1, 3, 7, 14 or 30 days). Only new wallets can claim, one gift link per wallet ever, after signing in with the wallet; you can't claim your own. Unclaimed credits come back when it ends, or when you cancel it.
- Bonus credits. Invite rewards, claimed gifts and holder cashback are now bonus credits: used first for runs and GPUs, shown on Billing, never withdrawable. From now on, cashback is bonus credit.
- API: `GET /api/v1/referrals/rules`, `GET /api/v1/invite/{code}`, `GET /api/v1/account/referrals` (+ `.csv`), `POST /api/v1/account/referrals/link`, `GET/POST /api/v1/account/gifts`, `DELETE /api/v1/account/gifts/{id}`, `GET /api/v1/gifts/{token}`, `POST /api/v1/gifts/{token}/claim`. New ledger types `referral`, `gift_sent`, `gift_claimed`, `gift_returned`. The MCP package stayed 0.17.0 until 0.18.9.

## [0.17.0] - 2026-12-05

- Quantum random draws for apps. `POST /api/v1/random/quote` is free and returns the normalized request, its `request_hash` and the exact price per backend. `POST /api/v1/random/draw` runs one draw: `pick` (count winners with no repeats from 2 to 100 items or a number range), `shuffle` (a full order, up to 1,000 entries), `dice` and `coin`. Optional `client_seed`, `list_hash` (for range draws over your own list) and `label`. Backends: IBM Quantum hardware (`qgrid-draw-hw`, 8 qubits, 1,024 shots by default, 4.158 USDG per draw, estimate) or the simulator for tests (`qgrid-draw`, 0.0022 USDG, labelled as software random numbers). Paid with x402 or credits through the existing flow; hardware draws are queued and refunded if they fail or time out.
- Every measured shot is kept in order (IBM Sampler per-shot samples). The published mapping v1 ([tensorgrid.run/assets/qdraw.js](https://tensorgrid.run/assets/qdraw.js), shared by the server and the browser): seed = sha256("tensorgrid-draw-v1|" + request_hash + "|" + bits), 32-bit words from sha256(seed + "|" + k), rejection sampling for an equal chance per entry, Fisher-Yates for pick and shuffle.
- The receipt leaf of a draw also commits to `draw` (`request_hash`, `bits_hash`, `seed`, `outcome`). The field is added only for draws, so every earlier leaf stays valid.
- Public verify: `GET /api/v1/random/draws/{leaf}` and the page `tensorgrid.run/draw?leaf=0x...` show the request, every bit, the mapping, the outcome, the device and IBM job id, and the anchor transaction, and recompute everything in the browser. No wallet, no job id. Finished draw jobs carry `links.draw_verify_url`.
- Auto-route. `POST /api/v1/route/quote` takes a job (`quantum`, `model` or `gpu`) and constraints (`max_price_usdg`, `need_real_hardware`, `max_wait_seconds`) and returns `chosen` with `reasons`, `alternatives` with exact prices and why each was not picked, and the calls to run it. Only targets that run today are compared; real hardware is picked only when asked for, configured, and allowed by the max wait. `POST /api/v1/route/run` runs the pick through x402 or credits (GPU rentals are not started by route/run). The QGrid Lab has an Auto pick button that shows the pick and the reasons.
- MCP: `quote_random_draw`, `random_draw`, `verify_random_draw`, `quote_route`, `route_job` (29 tools hosted, 27 in this package). The MCP package is 0.17.0.
- npm: the MCP server is published as [`tensorgrid-mcp`](https://www.npmjs.com/package/tensorgrid-mcp) 0.17.0. The same server is also published as [`tensorgrid`](https://www.npmjs.com/package/tensorgrid) and [`@tensorgrid/mcp`](https://www.npmjs.com/package/@tensorgrid/mcp). Run it with `npx -y tensorgrid-mcp`.
- Docs: new Quantum random draws and Auto-route sections with curl, JavaScript and MCP examples; OpenAPI, llms.txt, skill.md, README and the developers page updated. [`examples/solidity`](examples/solidity/) has a consumer contract example (not deployed, not audited).
- Fix: the three QGrid cards on the landing page showed "? USDG" since the simulator ids left the public catalog. They now show the IBM Quantum hardware price, 4.158 USDG per job (estimate).
- Catalog prices, caps and the 27 listed models are unchanged. The two draw models are reached through `/api/v1/random` and stay out of the catalog list.

## [0.16.0] - 2026-12-04

- QGrid Lab in the Playground is live while you build. A free preview runs in your browser (not hardware; it costs nothing and does not use the free runs): step through the circuit with play, pause, back, next and speed while the current gate column lights up, with a Bloch sphere per qubit (entangled qubits show their reduced state and purity), probabilities before and after measurement, and a plain-words line for each step.
- Your own circuit has templates (Bell pair, GHZ 3, coin flip, superposition) and click-to-add gates on the wires, with undo and clear, kept in sync with the OpenQASM box.
- Hardware runs show a job tracker with the real times the job API records (checks, payment, sent to IBM Quantum, running, results, receipt anchored), and a finished run shows ideal vs real bars so the hardware noise is visible.
- `GET /api/v1/jobs/{job_id}` (MCP `get_job`): IBM Quantum hardware jobs now add a timestamped `qpu` step each time IBM reports a new status (`queued`, `running`). OpenAPI 0.16.0. Prices, caps and models are unchanged.
- Fix: in the Playground on phones and small tablets, a finished run no longer stops before showing its receipt line and the Lab view update.

## [0.15.6] - 2026-12-04

- The playground Download button now saves the file on one tap, including iOS Safari. It no longer opens the image in a new tab. `GET /api/v1/outputs/{job_id}/{n}?download=1` (or `dl=1`) returns `Content-Disposition: attachment; filename="tensorgrid-{job_id}-{n}.{ext}"`. Inline view, signatures and payer auth are unchanged. Video, audio, text and JSON outputs can be downloaded the same way.

## [0.15.5] - 2026-12-04

- QGrid Lab in the Playground has a mode switch again: IBM Quantum hardware (default) and Simulator. Simulator uses the existing unlisted ids (qflip, qgrid-sim, qgrid-qasm) at $0.0011 / $0.0022 / $0.0055, with the first 2 runs free per wallet, then paid. Mode, price line, output and receipt are labelled so a simulator run is not confused with hardware. These models stay unlisted; the public catalog is still 27 models (21 AI + 6 quantum hardware).

## [0.15.4] - 2026-12-04

- Playground and job views have a Download button on image, video and audio outputs. Files are served from our own output URL with `download=1` for an attachment named `tensorgrid-{model}-{job_id}.{ext}`. On iOS Safari the button opens the file in a new tab so it can be saved with a long press.

## [0.15.3] - 2026-12-04

- QGrid Lab: the circuit meta line sits under the board with clear space above the form. The canvas no longer shrinks inside the equal-height columns; the center panel scrolls if a preset is taller.

## [0.15.2] - 2026-12-04

- Playground model-picker hover and selected rows keep full text contrast in both themes.
- QGrid Lab columns are equal height; the left circuits list scrolls inside its rail.
- Public copy on live surfaces no longer says "simulator". The Bell preset tag is "Bell pair decision".
- The qflip-hw model page shows a real hardware example from live job job_LpVxqmXZU6hd (ibm_fez, answer Yes).

## [0.15.1] - 2026-12-04

- The public QGrid catalog is IBM Quantum hardware only: qflip-hw, qgrid-qpu, qgrid-qdraw-hw, qgrid-optimize-hw, qgrid-energy-hw and qgrid-entangle-hw, all at an estimated 4.158 USDG per job. The Lab and MCP run_quantum_circuit default to hardware. There is no silent fallback to a simulator.
- The three simulator models (qflip, qgrid-sim, qgrid-qasm) stay in the API so existing receipts, job lookups and explicit model ids keep working, but they are no longer listed in the public catalog, landing, docs or MCP model list. 27 models in 9 categories. Hosted MCP still has 24 tools (22 in this package).

## [0.15.0] - 2026-12-04

- QGrid real hardware: IBM Quantum is the first adapter. Open Plan has no minimum deposit (free 10 minutes of QPU time per 28-day rolling window). Jobs are submitted to the IBM Runtime Sampler, then polled. There is no silent fallback to the simulator. If the key or instance is missing, the API returns 503 hardware_not_configured and a paid job is refunded to credits.
- Product split follows how quantum clouds actually sell work. Raw hardware compute and a few agent-facing applications are first-class catalog models (same catalog card, playground, x402, MCP and docs as every other model). Textbook algorithms stay Lab presets (and also run on hardware through qgrid-qpu). We did not turn every tutorial circuit into its own SKU.
- Six hardware catalog models, at 4.158 USDG per job at the time (priced per QPU second from 0.20.0). Models: qflip-hw, qgrid-qpu, qgrid-qdraw-hw, qgrid-optimize-hw, qgrid-energy-hw, qgrid-entangle-hw.
- New Lab and simulator presets that also run cheaply on the simulator: Bernstein-Vazirani, Deutsch-Jozsa, a measurement draw, a small MaxCut (QAOA-style demo), a 2-qubit energy estimate demo, and a CHSH-style entanglement check. Honest limits are documented: no certified randomness, no general optimizer, no production chemistry result, and CHSH S can land either side of 2 on noisy hardware.
- Async jobs: submit returns status queued; GET /api/v1/jobs/{id} (and MCP get_job) polls IBM until done, failed or timed out (default 30 minutes). The receipt Backend field is the real device name and includes the IBM job id. Failed and timed-out paid jobs are refunded to credits.
- MCP still has 24 tools. list_quantum_presets and run_quantum_circuit now cover hardware (target=hardware) and the new presets. Free trials stay on the three simulator models only.
- Checked on a real IBM device (ibm_fez, Open Plan): every hardware model ran end to end, counts came back close to the simulator's ideal with the usual hardware noise. Fixes from those runs: circuits are converted to the device's native gates and qubit layout before submit (IBM refuses anything else), the device with the shortest queue is picked, hex samples become counts, the last poll of a finished job returns the job (it returned a wrapper), qgrid-qpu with a qasm and no preset runs your circuit instead of the ghz default, and qpu_seconds (QPU time IBM billed, about 2 s per job in these runs) is shown on the job and the receipt, outside the receipt hash.
- 30 models in 9 categories. MCP still has 24 tools hosted (22 in this package).

## [0.14.0] - 2026-12-03

- QGrid, the quantum layer of TensorGrid: quantum compute for AI agents. Paid per job. Receipt onchain. Every job runs on our exact statevector simulator (up to 8 qubits, 64 gates and 1,024 shots). Quantum simulator · real hardware next. Category `quantum`.
- QFlip (`qflip`), the first QGrid tool: an entangled decision, a fair draw between two options from a Bell pair, for raffles, giveaways, game outcomes, matchups and agent yes/no or A/B choices. Optional `option_a` and `option_b`, 0.0011 USDG per draw.
- More QGrid tools: `qgrid-sim` presets at 0.0022 USDG per job (multi-party agreement, quantum search, fair pick from a list, state transfer demo, Bell pair) and `qgrid-qasm` for your own OpenQASM 2 circuit at 0.0055 USDG per job.
- The receipt hash also commits to `backend`, `qubits`, `shots`, `circuit_hash` and `result` for quantum jobs, added only when present, so earlier receipts still verify.
- New endpoints `GET /api/v1/quantum/presets`, `POST /api/v1/quantum/preview` and `POST /api/v1/receipts/recompute`. New MCP tools `list_quantum_presets` and `run_quantum_circuit` (24 tools hosted, 22 in this package).
- 24 models in 9 categories.
- Docs fix: the EIP-712 domain name is `Global Dollar` (version `1`), not `USDG`.
- Docs and directory listings: LobeHub manifest and MCP server.json are on 0.14.0, the README count is 24 models in 9 categories including QGrid, cloud wording no longer uses a hard-coded count, and the QGrid label is capitalised as Quantum simulator · real hardware next in OpenAPI and MCP tool text.

## [0.13.3] - 2026-12-03

- The Text category is labelled Text on every surface (models page, app, landing, docs, llms.txt, README). The weekly GPU provider count is no longer hard-coded: static copy points at GET /api/v1/gpu/summary (providers_max and providers_h100), which change each week. The models page, landing maker strip, playground and app now show the official Google G and the Microsoft four-square mark next to those makers' models. Amazon Ergo 1.0 still has no Amazon logo: the name is shown as text.

## [0.13.2] - 2026-12-03

- Amazon Ergo 1.0 is now shown on every surface: a New highlight on the landing page, a Text models section in the docs (model id, 0.018023 USDG at 4,096 output tokens, 0.03154 USDG at 8,192, 3,000 character prompts, refund on an empty answer, credits, x402 and MCP examples), and the Text category in llms.txt, the skill file, the README, the API reference and the app copy. Model counts now read 21 everywhere.

## [0.13.1] - 2026-12-03

- Amazon Ergo 1.0: the minimum `max_output_tokens` is now 4,096 (default 4,096, maximum 8,192). This model reasons before answering, and a lower cap could use the whole allowance on reasoning and return no answer. Requests below 4,096 are rejected.

## [0.13.0] - 2026-12-03

- New text model: Amazon Ergo 1.0 (`amazon-ergo-1-0`), in a new `text` category. An open-weights reasoning model for agents and coding.
- Fixed price per job, shown in the quote before you pay: 4,096 input tokens at $1 per million plus your `max_output_tokens` cap (512 to 8,192, default 4,096) at $3 per million. The price does not change with real token use.
- Real token counts (`prompt_tokens`, `completion_tokens`, `reasoning_tokens`) are written on the job and committed to the receipt hash as a `usage` key. Receipts for earlier jobs keep the same leaf. Reasoning effort defaults to low and web search is off. A job that returns no answer is failed and refunded.
- MCP: `run_with_credits`, `pay_and_run` and `get_quote` accept `max_output_tokens` and `reasoning_effort`; `list_models` accepts the `text` category.

## [0.12.16] - 2026-12-03

- The hosted roadmap page no longer shows a Finish line on each phase. The Unlocks line stays. The milestones API no longer returns `finish_line`. No other API or MCP change. Version aligned with the hosted service.

## [0.12.15] - 2026-12-02

- The hosted roadmap page no longer has a Not planned list. No API or MCP change. Version aligned with the hosted service.

## [0.12.14] - 2026-12-02

- Roadmap: all eleven phases are rewritten with a codename, a goal, items tagged Live, Next or Planned, what each phase unlocks and a finish line. Phase 4 adds open models with fewer filters and a credits referral as next items. The milestones API adds `goal`, `item_states`, `unlocks` and `finish_line` to each phase. No other API or MCP change.

## [0.12.13] - 2026-12-02

- Roadmap: Phase 4, Holder Tiers, now lists the live holder tiers and the planned Holding-time boosts only. No API or MCP change.

## [0.12.12] - 2026-12-02

- No API or MCP change. The website header gets a Changelog link. Version aligned with the hosted service.

## [0.12.11] - 2026-12-02

- No API or MCP change. The website's changelog page is now release notes only, and the Analytics page is removed (it redirects to the status page). The public stats API, `GET /api/v1/stats/public`, is unchanged.

## [0.12.10] - 2026-12-02

- Fix: `balance_compact` in the holder answer no longer rounds up to a tier minimum. A balance just under 500K, 2 million or 10 million tokens shows `499.9K`, `1.99M` or `9.99M`; `next_tier.tokens_needed_compact` rounds up. `balance` and `balance_units` are unchanged, and tier boundaries were already exact.

## [0.12.9] - 2026-12-02

- No API or MCP change. Version aligned with the hosted service.

## [0.12.8] - 2026-12-02

- Holder tiers are live everywhere and no longer marked planned: Tier 1, 2 and 3 by wallet balance give 2%, 5% and 10% compute cashback in credits, from 500K, 2 million and 10 million tokens.
- Roadmap: Holder Tiers is now Phase 4 and the current phase. The phase that was Phase 4 moved to Phase 5. Other phases keep their numbers. The lock idea stays as a planned item called Holding-time boosts.
- The holder answer (`GET /api/v1/token/holder`, MCP `check_token_holder`, `holder` in the account) adds `balance_compact` (such as `16.25M` or `730.2K`), `next_tier.tokens_needed_compact` and `next_tier.progress_pct`. `balance` and `tokens_needed` stay exact.

## [0.12.7] - 2026-12-02

- Compute cashback now has three tiers by wallet balance, as credits on the net fee: Tier 1 gives 2% from 500K tokens, Tier 2 gives 5% from 2 million and Tier 3 gives 10% from 10 million. Below 500K there is no cashback. The minimum to qualify drops from 3 million to 500K. The holder check answer adds `tier`, `tier_name`, `next_tier` (with `tokens_needed`) and `tiers`, and `cashback_bps` is the rate for that wallet. Credits only, no USDG payout, and the fee split is unchanged.

## [0.12.6] - 2026-12-02

- New MCP tool `check_token_holder` (22 tools): a read-only holder check for any wallet. It returns the balance, whether the wallet meets the minimum holding, the minimum and the cashback rate (5% of the net fee, credits only). skill.md and llms.txt describe the holder check and compute cashback in one line.

## [0.12.5] - 2026-12-02

- The holder check answer lists every field in OpenAPI (`chain_id`, `balance_units`, `cashback_bps`, `updated_at`). `balance` is shown with commas and at most two decimals; `balance_units` has the exact figure. The credit balance MCP tool says it includes the holder status. The docs ledger table has the `cashback` entry.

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

## [0.12.0] - 2026-12-01

### Security
- Runs are paid with a signed payment (x402 `exact`, EIP-3009) or with prepaid credits. A plain USDG transfer `tx_hash` is no longer accepted as payment for a run on the hosted service (`transfer_proof_not_accepted`), because a transfer does not prove who is asking. Adding credits still verifies a transfer from the signed-in wallet. Any amount paid above a quote is added to the payer's credits.
- The sign-in message names a host from a fixed list, never one taken from request headers.
- The daily spend cap counts only payments that settled. `GET /api/v1/policy` shows today's spend only to that wallet's session or API key.
- HTML pages send a Content-Security-Policy with hashes for their inline scripts. HSTS covers subdomains. `/.well-known/security.txt` is served.
- Idempotency keys are scoped to the caller. Ledger CSV exports neutralise spreadsheet formulas.
- Health output hides configuration details on live hosts.

### Fixed
- GPU rentals: capacity, the one-GPU-per-wallet limit and the hourly cap are checked before you pay. A paid GPU that never starts is refunded to credits in full, and one stopped early returns its unused time to credits.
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

## [0.11.1] - 2026-12-01

### Changed
- `400 bad_daily_cap` (create or update an API key) now carries the allowed range: `min_exclusive_usdc` ("0"), `max_usdc` (the per-key limit, "50" today, also in `GET /api/v1/config` as `accounts.max_key_daily_cap_usdc`) and a plain `message`.
- The OpenAPI copy shows version 0.11.1.

## [0.11.0] - 2026-11-30

### Changed
- Payments are USDG on Robinhood Chain (chain 4663, `eip155:4663`, gas in ETH). Prices, quotes, credits and receipts carry over unchanged.
- Signed `exact` payments are EIP-3009 `TransferWithAuthorization`: the payer signs, our relayer submits `transferWithAuthorization` and pays the gas. They are offered while the relayer holds gas; otherwise the 402 lists `usdg-transfer` only with `exact_status: "paused"`, and a signed payment sent anyway gets `503 exact_scheme_paused` with nothing charged.
- The `exact` examples in TypeScript, Python and curl sign the EIP-3009 authorization only.
- MCP tools, docs, examples and the OpenAPI copy are updated for USDG on Robinhood Chain and EIP-3009.
- The `exact` examples in TypeScript, Python and curl print the error code and message when a payment is refused (for example `402 insufficient_token_balance`), instead of empty fields.

## [0.10.0] - 2026-11-30

### Changed
- Fields named `*_usdg` are now `*_usdc` (for example `amount_usdc`, `our_usdc_per_hour`). They hold the same 6-decimal stablecoin units.
- Receipt hashes are computed for every paid job; writing them on chain waits for relayer gas, and receipts show the anchor as pending until then.
- `GET /api/v1/health` includes a `network` block (name, chain id, CAIP-2 id, asset, gas token).

### Removed
- The public fee-ledger route and its entry in the API spec. It now answers `404`. `GET /api/v1/config` no longer has a `token` field.

## [0.9.5] - 2026-11-30

`X-Api-Version` stays `1.3`. Additive only.

### Added
- `X-RateLimit-Reset` (seconds until the window ends). `X-RateLimit-Limit` and `X-RateLimit-Remaining` now use the same limit, the one that applies to your client.
- `401` answers carry `WWW-Authenticate: Bearer realm="tensorgrid"`.
- CORS for `http://localhost:*` and `http://127.0.0.1:*` on public reads and API-key calls (never sign-in routes or session tokens).
- GPU offers include `rentable`; renting an offer above the per-hour cap returns `403 over_price_cap` and nothing is charged.
- `POST /api/v1/jobs` with a just-broadcast tx: `402 tx_not_found` now includes `payment_status: "confirming"` and `retry_after_sec`. Retry with the same `Idempotency-Key`.

### Changed
- Docs: session-only routes (for example `/api/v1/account/keys`) refuse API keys with `403 session_required` on purpose.

## [0.9.3] - 2026-11-30

`X-Api-Version` is now `1.3`. Additive: two new routes, no breaking changes.

### Added
- `GET /api/v1/account/sample` and `POST /api/v1/account/sample`: one free sample run per new signed-in wallet (one `flux-schnell` image at `square_hd`, paid by TensorGrid). One per wallet, ever; one per network per day; all samples share a daily budget. When the budget is spent the API answers `429 samples_used_up` ("Free samples are used up for today."). The run adds a `sample` ledger entry with amount 0.
- `DELETE /api/v1/account` with `{"confirm":"DELETE"}`: self-serve account deletion. Refused while credits are held, a withdrawal is pending, a GPU rental is running or any balance is left. Revokes API keys and deletes SSH keys and sessions; the ledger and invoices are kept for accounting under a random id without the wallet address.

### Changed
- Model prices are shown in USDG in quotes, `POST /api/v1/price` and `GET /api/v1/models`; for example `flux-schnell` is 0.0033 USDG per square_hd image.

## [0.9.2] - 2026-11-30

`X-Api-Version` stays `1.2`. No route changes.

### Changed
- An edge `429` now answers JSON (`{"error":"rate_limited","retry_after":2}`) with `Retry-After: 2`, the same shape as the API's own limit, instead of an HTML page. The edge burst is larger, so a normal page load never meets it.

## [0.9.1] - 2026-11-30

`X-Api-Version` stays `1.2`. Fields are additive; reading a job, receipt or output now needs the payer or a signed link.

### Security

- Runs are private: `GET /api/v1/jobs/{job_id}`, `GET /api/v1/receipts/{job_id}`, `GET /api/v1/outputs/{job_id}/{n}` and the MCP `get_job` and `get_receipt` tools need the payer's session or API key, or a signed link (`?exp=&sig=`). A bare job id returns `404`. This covers x402 and credit runs.
- Run answers carry `links` (`job_url`, `receipt_url`, `expires_at`). Signed links expire after 7 days.

### Changed

- Rate limits: public reads are 600 per minute per client. A client is one IPv4 address or one IPv6 /48 from the Cloudflare connecting IP; shared rotating egress counts as one client with 10 times the allowance.
- MCP `get_job` and `get_receipt` take optional `exp` and `sig`.
- Withdrawals include `status` next to `state`.

## [0.9.0] - 2026-11-30

`X-Api-Version` is `1.2`; every v1 route works as before.

### Added

- `GET /api/v1/models/{model}/stats`: measured runs, success rate and timing for one model. Timing and success rate are `null` until 5 runs (`enough_data`).
- `GET /api/v1/stats/public`: aggregate paid runs, anchored receipts, the newest anchor and 14 UTC days of counts. No wallets and no prompts. `most_run_visible` stays `false` until 200 paid runs.
- Saved SSH keys: `GET`, `POST /api/v1/account/ssh-keys` and `DELETE /api/v1/account/ssh-keys/{id}` (session only, public keys only, up to 10).
- A `maker` object on each model (`id`, `name`, `logo_url`). `logo_url` is the maker's own published logo, or `null` where the maker's brand rules need permission. Model names and logos belong to their owners and do not imply endorsement.
- `GET /api/v1/outputs/{job_id}/{n}`: output files are served from the TensorGrid API. Job, receipt and images API answers show only these URLs.
- `GET /api/v1/receipts/verify/{leaf}`: check any receipt by its hash. Shows no wallet and no job id; reads the anchor transaction from the chain.

### Changed

- Receipts are private. `GET /api/v1/receipts` lists only your own (session or API key) and answers `401 auth_required` without auth. Credit runs, their receipts and outputs are shown to their owner only.
- Paid routes are also limited per paying wallet or API key (30 per minute); a client is one IPv4 address or one IPv6 /64.
- Model objects have no `provider` field. Model ids are unchanged.
- MCP: `list_receipts` needs an API key.
- `guard_attestation` in receipts is a TensorGrid id: `tg-guard-` followed by 32 hex characters.
- Paid AI runs are operational on the public host with both `usdg-transfer` and `exact`. The docs, README and examples say so.
- Docs links point to [docs.tensorgrid.run](https://docs.tensorgrid.run); the status page is [status.tensorgrid.run](https://status.tensorgrid.run).

## [0.8.0] - 2026-11-29

Accounts and prepaid credits. `X-Api-Version` is `1.1`; every v1 route works as before.

### Added

- Wallet sign-in: `POST /api/v1/auth/nonce`, `POST /api/v1/auth/verify`, `DELETE /api/v1/auth/session`. Session tokens start with `tgs_`.
- Prepaid USDG credits with an append-only ledger (`deposit`, `hold`, `spend`, `release`, `refund`, `withdraw`): `GET /api/v1/account`, `/api/v1/account/ledger`, `/api/v1/account/ledger.csv`, `/api/v1/account/invoices/{entry_id}`.
- `POST /api/v1/account/deposits`: a USDG transfer from the signed-in wallet, verified on chain, becomes credits.
- `POST /api/v1/account/runs`: run a model paid from credits. A failed run is not charged.
- `POST /api/v1/account/refunds`: move a failed x402 payment into credits.
- Withdrawals, reviewed and paid on chain: `/api/v1/account/withdrawals`.
- API keys (`tgk_`) with daily caps, an off switch and a pause-all switch: `/api/v1/account/keys`.
- GPU rentals from credits, billed per second: `/api/v1/account/gpu/rentals`. Opens when GPU capacity is switched on.
- `our_usdg_per_hour` on every live GPU offer.
- MCP: `get_credit_balance`, `run_with_credits`, `list_my_jobs`, `rent_gpu_with_credits`, `get_gpu_rental`, `stop_gpu_rental` (20 tools). The stdio server reads `TENSORGRID_API_KEY`.
- `examples/curl/credits.sh`.

### Changed

- `exact` settlement, 2-of-3 policy checks and on-chain receipt anchoring are operational on the public host.
- `openapi/openapi.json` lists the new public routes.

## [0.7.2] - 2026-11-29

### Changed

- Component statuses in `GET /api/v1/status` and `GET /api/v1/health` use standard status page labels: `operational`, `degraded`, `outage`, `disabled`, `scheduled` and `restricted`, each with a plain note. They replace `real`, `soon`, `off`, `misconfigured`, `not_live` and `owner_testing_only`. Error codes are unchanged.
- `openapi/openapi.json` adds a `ComponentStatus` schema with the allowed values.
- Docs, examples and the MCP server's tool descriptions use the same wording.
- `tensorgrid-mcp` 0.7.2.

## [0.7.1] - 2026-11-29

### Added

- `GET /api/v1/milestones`: roadmap phases and features with status, `completed_at` and `proof_url`.
- Both routes in the API reference and in `openapi/openapi.json`.

### Changed

- The receipt field for the model run id is now `model_request_id`, also in the receipt leaf. Paid runs have not opened yet, so no existing receipt uses the old name.
- Quotes no longer show which upstream route runs the model.

## [0.7.0] - 2026-11-29

First release.

### Added

- Docs: API reference, x402 payments guide, MCP guide, models and pricing, FAQ.
- The OpenAPI 3.1 spec of the public API in `openapi/openapi.json`.
- `tensorgrid-mcp` 0.7.0, an MCP server in TypeScript with 14 tools, 4 resources and 2 prompts that calls the public API. It holds no keys.
- Examples in TypeScript, curl and Python: a read-only quickstart, an MCP tools tour, and x402 payment clients for both schemes (`usdg-transfer` and `exact`). Payment examples stop before signing anything while paid runs are not enabled.
- Ready MCP configs for Cursor, Claude Desktop and VS Code.
- `npm run example:quickstart`, `npm run example:mcp-tools` and the other `example:*` commands.

### Live at this version

- GPU price ranges across clouds, live GPU offers, the model catalog, price previews, quotes, spend checks, x402 payment requirements, the EIP-3009 signature check, on-chain payment verification and the hosted MCP server at `https://mcp.tensorgrid.run/mcp`.
- Not enabled at this version: paid AI runs, `exact` settlement, on-chain receipts, launching GPUs from TensorGrid and `tensorgrid-mcp` on npm. The web app opens at launch.
