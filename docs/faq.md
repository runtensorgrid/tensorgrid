# FAQ

## General

**What is TensorGrid?**
A GPU price index across clouds, and pay-per-output AI models paid in USDG on Robinhood Chain. Both are available as a website, a REST API, an x402 payment flow and an MCP server. See the [README](../README.md).

**Is it live?**
The hosted API at [api.tensorgrid.run](https://api.tensorgrid.run/api/v1/status), with MCP at `https://mcp.tensorgrid.run/mcp` and docs at [docs.tensorgrid.run](https://docs.tensorgrid.run), serves GPU prices, offers, the model catalog, exact quotes, docs and the MCP server today. Paid AI runs are live, paid per output in USDG, and so are prepaid credits, API keys and GPU rentals. `GET /api/v1/status` always shows the current state of every part.

**Where are the official accounts?**
X: [@runtensorgrid](https://x.com/runtensorgrid). GitHub: [github.com/runtensorgrid](https://github.com/runtensorgrid).

## Payments

**Why USDG?**
USDG is the dollar stablecoin on Robinhood Chain and supports EIP-3009, so a payment can be one signature and our relayer pays the gas. Amounts have 6 decimals.

**Do I need an account or API key?**
Not for x402. You can pay per output from your own wallet, with nothing to sign up for. If you prefer, sign in with your wallet once (one signed message, no gas), add USDG as prepaid credits and use an API key (`tgk_...`) with a daily cap and an off switch. Both ways use the same spend cap and checks. Smart-contract wallets and machine wallets can sign in too (ERC-1271 and ERC-6492), and a plain USDG transfer from a wallet to the payment address adds credits to the sending account after 40 blocks.

**Does TensorGrid ever hold my private key?**
No. Your wallet signs the payment (an EIP-3009 authorization). The API and the MCP server only return what to sign and check the result.

**What is the spend cap?**
Before TensorGrid tells you where to pay, the payment guard checks the payer against a running spend cap and a policy. On Robinhood Chain it runs inside TensorGrid. If the payment would go over, you get `403` with the reason and nothing is charged. Only verified payments count toward the cap, and only your own wallet (signed in, or with an API key) can see how much of it you used today.

**What if I pay and the model fails?**
If a run you paid for fails, the payment goes back to TensorGrid credits on the paying wallet's account automatically (status `refunded_to_credits`), with no receipt written. The API answers HTTP 500 with the job JSON (`job_id`, `status`, `refund`, `note`), not 502. Use the credits for runs and GPUs, or ask to withdraw them to the same wallet. If that move could not be made, the job is `failed_refund_due` and `POST /api/v1/account/refunds` moves it to credits. A GPU paid over x402 that never becomes ready is refunded the same way, in full, as cash credit. See [models-and-pricing.md#when-a-run-fails](models-and-pricing.md#when-a-run-fails).

**Can I stop my GPUs fast if a key leaks?**
Yes. A stop token (`tgp_...`) can only stop things: it cannot spend or read anything. Using one stops every API key and all spending from credits on the account, and ends the GPUs it is running (the used time is charged and the rest is released). It cannot resume, spend or read anything. You can make and revoke stop tokens when signed in. See [api-reference.md#accounts-and-credits](api-reference.md#accounts-and-credits).

**Can the same payment be used twice?**
No. Tx hashes, EIP-3009 nonces and quotes are claimed atomically in a shared store. Retrying with the same `Idempotency-Key` returns the original job.

**What is in a receipt?**
A keccak256 leaf over fixed job fields (job, quote, model, amount, asset, chain, payment tx, payee, guard attestation, provider request id, completion time). Receipts are private: read yours with `GET /api/v1/receipts/{job_id}` and your API key, session or the signed `links.receipt_url` from your run answer. Anyone can recompute a leaf from its fields with `POST /api/v1/receipts/recompute`, and `GET /api/v1/receipts/verify/{leaf}` checks a receipt hash without showing a wallet. Each paid job's receipt hash is anchored on Robinhood Chain by TensorGrid's relayer, with an explorer link in the receipt.

**Can my agent save a Sigil memory pointer on a receipt?**
Yes, it is optional. Pass `sigil_memory`, exactly the pointer that Sigil's `pin_memory` returns (`sigil://<host>[:<port>]/<folder>@<version>#sha256:<64 hex>`, host: lowercase hostname, IPv4 address or bracketed IPv6 address, with an optional port; at most 300 characters), when you run a paid job or rent a GPU. It is saved on the receipt and included in the receipt hash. Spaces and line breaks around the pointer are removed first. Omitted, `null` or an empty string means no pointer; any other invalid value returns `400 bad_sigil_memory` and nothing is charged. A quote keeps the pointer it was made with: repeating it when you pay is fine, leaving it out on pay keeps the quote's pointer, and a different one returns `400 sigil_memory_mismatch` and nothing is charged. A GPU rental paid from credits has no anchored receipt, so its pointer is saved on the rental record only. After a rollback, `GET /api/v1/receipts?sigil_memory=...` with your own API key shows which jobs were already paid, so your agent does not pay twice. TensorGrid only stores and shows the string. It does not contact Sigil, and Sigil does not verify the receipt.

**What are the optional market data jobs?**
Strategy backtest and Market scan, in a separate category "Market data (optional)". They are computed by an outside market data provider. They run only when you choose them by name: they are never a default and auto-route never picks them on its own. They are available only when switched on by the operator (`TENSORGRID_PARTNER_JOBS=1`). If the provider is unavailable, the job is refused before you pay and nothing is charged. If it fails after you paid, the payment is refunded to your TensorGrid credits. Price: 0.03 USDG per backtest, 0.02 USDG per scan (the provider's price, no margin). Results are hypothetical, not financial advice.

## GPU prices

**Where do the GPU prices come from?**
Weekly market price data (CC BY 4.0; full attribution is on the legal page): weekly hourly figures across many providers. Each row links to its source. The live offer listing comes from the clouds' own live offer feeds.

**Are these the prices I will pay for a GPU?**
The price index is market data, not TensorGrid prices. To rent through TensorGrid, use the live offers: each shows the rate you pay (`our_usdc_per_hour`), billed per second from credits or paid once in USDG.

**What is a Strike?**
A standing GPU order paid from credits. You set the most you will pay per hour and how long it should run. TensorGrid holds that max times the run time and fills at the live lowest offer at or under your max. You pay the offer rate at fill time and the rest of the hold comes back. Cancel any time before a fill and the whole hold comes back. See [STRIKE.md](STRIKE.md).

## Developers

**Is there an SDK?**
The API is plain HTTP with an OpenAPI 3.1 spec, so any OpenAPI generator works. Ready clients for the payment flow in TypeScript, curl and Python are in [`examples/`](../examples/README.md). An MCP server covers agent use.

**Is the server in this repository?**
No. TensorGrid runs the hosted API. This repository has what you need to use it: docs, the OpenAPI spec, examples and the MCP client.

**Is `tensorgrid-mcp` on npm?**
Yes. Run `npx -y tensorgrid-mcp` (version 0.19.16, Node.js 20 or newer): [npmjs.com/package/tensorgrid-mcp](https://www.npmjs.com/package/tensorgrid-mcp). The same server is also published as [`tensorgrid`](https://www.npmjs.com/package/tensorgrid) and [`@tensorgrid/mcp`](https://www.npmjs.com/package/@tensorgrid/mcp). You can also use the hosted endpoint `https://mcp.tensorgrid.run/mcp`, which needs no install, or run `npm install && npm run mcp:start` from a clone of this repository.

**How do I report a bug or a security problem?**
Bugs: [open an issue](https://github.com/runtensorgrid/tensorgrid/issues/new/choose). Security: send a direct message to [@runtensorgrid](https://x.com/runtensorgrid) on X as described in [SECURITY.md](../SECURITY.md), and please do not open a public issue.
