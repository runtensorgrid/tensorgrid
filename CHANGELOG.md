# Changelog

Changes to the TensorGrid API, the MCP server and the examples. The API version is shown by `GET /api/v1/status`.

## [Unreleased]

### Changed
- Signed `exact` (Permit2) payments and on-chain receipt anchoring are operational on the public host. The docs, README, MCP README and examples say so; the `exact_scheme_paused` error stays documented for the rare case the relayer runs low on gas.
- The `exact` examples in TypeScript, Python and curl print the error code and message when a payment is refused (for example `402 insufficient_token_balance`), instead of empty fields.

## [0.10.0] - 2026-11-30

Payments move to USDC on Elysium (chain 99901, `eip155:99901`). Gas is paid in HYPE.

### Changed
- The payment asset is USDC and the only active network is Elysium. Prices, quotes, credits and receipts are in USDC. Fields named `*_usdg` are now `*_usdc` (for example `amount_usdc`, `our_usdc_per_hour`).
- The direct transfer scheme is `usdc-transfer`: send the exact USDC amount to `pay_to`, then retry with the tx hash.
- Signed payments (`exact`) use Permit2 (`assetTransferMethod: "permit2"`, extension `eip2612GasSponsoring`) instead of EIP-3009. Our relayer submits them and pays the gas. They are offered only while the relayer holds gas; until then the 402 lists `usdc-transfer` only with `exact_status: "paused"`, and a signed payment sent anyway gets `503 exact_scheme_paused` with nothing charged.
- Receipt hashes are computed for every paid job; writing them on chain waits for relayer gas, and receipts show the anchor as pending until then.
- `GET /api/v1/health` includes a `network` block (name, chain id, CAIP-2 id, asset, gas token).
- MCP tools, docs, examples and the OpenAPI copy are updated for USDC on Elysium and Permit2.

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
- Model prices are the provider list price plus a 10% margin. Quotes, `POST /api/v1/price` and `GET /api/v1/models` include it (`margin_bps` is `1000`); for example `flux-schnell` is 0.0033 USDG per square_hd image.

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

[0.7.2]: https://github.com/runtensorgrid/tensorgrid/compare/v0.7.1...v0.7.2
[0.7.1]: https://github.com/runtensorgrid/tensorgrid/compare/v0.7.0...v0.7.1
[0.7.0]: https://github.com/runtensorgrid/tensorgrid/releases/tag/v0.7.0
