#!/usr/bin/env node
/**
 * Stock Token to compute: pay for TensorGrid compute with Robinhood Chain Stock Tokens
 * through Raeto Settle.
 *
 *   Stock Token -> Raeto Settle (swaps to USDG, paid to TensorGrid's pay-to address)
 *   -> TensorGrid credits (claimed once) -> AI, GPU, CPU or QPU compute with an onchain receipt.
 *
 * Node.js 18 or newer, standard library only (built-in fetch).
 *
 *   node examples/stock-token-compute/stock-token-to-compute.mjs --list-tokens [--wallet 0x...] [--verify]
 *   node examples/stock-token-compute/stock-token-to-compute.mjs --dry-run --token NVDA --model flux-schnell
 *   TENSORGRID_API_KEY=tgk_... node examples/stock-token-compute/stock-token-to-compute.mjs \
 *     --invoice inv_... --tx 0x... [--model flux-schnell] [--prompt "..."] [--claim-only]
 *
 * Environment:
 *   TENSORGRID_URL      TensorGrid API base URL (default https://api.tensorgrid.run)
 *   TENSORGRID_API_KEY  TensorGrid API key with the run scope, for the claim and the run
 *   RAETO_URL           Raeto API base URL (default https://api.raeto.cc)
 *   RAETO_API_KEY       Raeto key of the paying agent, used to fetch the swap plan in --dry-run
 *   ROBINHOOD_RPC_URL   Robinhood Chain RPC (default https://rpc.mainnet.chain.robinhood.com)
 */

import {
  CHAIN_ID,
  RPC_URL as DEFAULT_RPC_URL,
  STOCK_TOKENS,
  USDG,
  TGRD,
  findStockToken,
  tokenUrl,
  txUrl,
} from "./tokens.mjs";

const TG = (process.env.TENSORGRID_URL || "https://api.tensorgrid.run").replace(/\/$/, "");
const RAETO = (process.env.RAETO_URL || "https://api.raeto.cc").replace(/\/$/, "");
const RPC = process.env.ROBINHOOD_RPC_URL || DEFAULT_RPC_URL;
const TG_KEY = process.env.TENSORGRID_API_KEY || "";
const RAETO_KEY = process.env.RAETO_API_KEY || "";
const UA = "tensorgrid-stock-token-compute-example/1";

// ERC-20 selectors.
const SEL = { symbol: "0x95d89b41", name: "0x06fdde03", decimals: "0x313ce567", balanceOf: "0x70a08231" };

class ExampleError extends Error {}

// ---------------------------------------------------------------- arguments

function parseArgs(argv) {
  const opts = { model: "flux-schnell", prompt: "a red cube on a white table" };
  const flags = new Set(["list-tokens", "dry-run", "verify", "claim-only", "help"]);
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith("--")) throw new ExampleError(`Unexpected argument: ${a}`);
    const eq = a.indexOf("=");
    const key = (eq > 0 ? a.slice(2, eq) : a.slice(2)).toLowerCase();
    if (flags.has(key)) { opts[key] = true; continue; }
    const value = eq > 0 ? a.slice(eq + 1) : argv[++i];
    if (value === undefined) throw new ExampleError(`--${key} needs a value`);
    if (["wallet", "token", "model", "prompt", "invoice", "tx", "usd"].includes(key)) opts[key] = value;
    else throw new ExampleError(`Unknown option: --${key}`);
  }
  return opts;
}

const USAGE = `Stock Token to compute (Robinhood Chain Stock Tokens -> Raeto Settle -> TensorGrid credits)

Usage:
  --list-tokens [--wallet 0x...] [--verify]
      Print the Stock Tokens that Raeto Settle accepts. With --wallet, also read that
      wallet's balance of each token on Robinhood Chain. With --verify, re-read symbol(),
      name() and decimals() of each token contract on chain.
  --dry-run --token NVDA [--model flux-schnell] [--usd 1.00] [--invoice inv_...]
      Fetch the live TensorGrid price, then print the Raeto Settle invoice, plan and
      settle requests and the TensorGrid claim request. Read-only.
      With RAETO_API_KEY and --invoice, also fetch the live swap plan for that invoice.
  --invoice inv_... --tx 0x... [--model flux-schnell] [--prompt "..."] [--claim-only]
      Claim a paid Raeto Settle invoice for TensorGrid credits, show the balance, run the
      model from credits and print the receipt with its Robinhood Chain anchor.
      Needs TENSORGRID_API_KEY (run scope) of the wallet that sent the payment.`;

// ---------------------------------------------------------------- HTTP helpers

async function httpJson(method, url, { body, key, headers = {} } = {}) {
  const res = await fetch(url, {
    method,
    headers: {
      accept: "application/json",
      "user-agent": UA,
      ...(body !== undefined ? { "content-type": "application/json" } : {}),
      ...(key ? { authorization: `Bearer ${key}` } : {}),
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json = null;
  try { json = text ? JSON.parse(text) : null; } catch { json = { raw: text.slice(0, 300) }; }
  return { status: res.status, ok: res.ok, body: json };
}

function apiError(label, r) {
  const e = r.body?.error;
  const code = typeof e === "string" ? e : e?.code ?? e?.type ?? "";
  const msg = typeof e === "object" ? e?.message : r.body?.message;
  return new ExampleError(`${label} -> HTTP ${r.status}${code ? ` ${code}` : ""}${msg ? `: ${msg}` : ""}`);
}

// ---------------------------------------------------------------- Robinhood Chain JSON-RPC

let rpcId = 0;
async function rpc(method, params) {
  const r = await httpJson("POST", RPC, { body: { jsonrpc: "2.0", id: ++rpcId, method, params } });
  if (r.body?.error) throw new ExampleError(`RPC ${method}: ${r.body.error.message}`);
  if (typeof r.body?.result !== "string") throw new ExampleError(`RPC ${method}: unexpected response`);
  return r.body.result;
}

async function ethCall(to, data) {
  return rpc("eth_call", [{ to, data }, "latest"]);
}

/** Decode an ABI-encoded string (dynamic) or bytes32 string returned by symbol()/name(). */
function decodeString(hex) {
  if (!hex || hex === "0x") return null;
  const b = Buffer.from(hex.slice(2), "hex");
  if (b.length === 32) return b.toString("utf8").replace(/\0+$/, "");
  const offset = Number(BigInt("0x" + b.subarray(0, 32).toString("hex")));
  const len = Number(BigInt("0x" + b.subarray(offset, offset + 32).toString("hex")));
  return b.subarray(offset + 32, offset + 32 + len).toString("utf8");
}

function formatUnits(value, decimals) {
  const base = 10n ** BigInt(decimals);
  const whole = value / base;
  const frac = (value % base).toString().padStart(decimals, "0").replace(/0+$/, "");
  return frac ? `${whole}.${frac}` : whole.toString();
}

async function balanceOf(token, wallet) {
  const data = SEL.balanceOf + wallet.slice(2).toLowerCase().padStart(64, "0");
  return BigInt(await ethCall(token.address, data));
}

async function checkChain() {
  const id = Number(BigInt(await rpc("eth_chainId", [])));
  if (id !== CHAIN_ID) throw new ExampleError(`RPC reports chain id ${id}, expected ${CHAIN_ID} (Robinhood Chain)`);
  return id;
}

const isAddress = (s) => /^0x[0-9a-fA-F]{40}$/.test(s || "");
const isTxHash = (s) => /^0x[0-9a-fA-F]{64}$/.test(s || "");
const isInvoiceId = (s) => /^inv_[0-9a-zA-Z]+$/.test(s || "");

function pad(s, n) { s = String(s); return s.length >= n ? s : s + " ".repeat(n - s.length); }

// ---------------------------------------------------------------- --list-tokens

async function listTokens(opts) {
  if (opts.wallet && !isAddress(opts.wallet)) throw new ExampleError("--wallet must be a 0x address");
  const onchain = Boolean(opts.wallet || opts.verify);
  if (onchain) await checkChain();

  console.log(`Robinhood Chain Stock Tokens accepted by Raeto Settle (${STOCK_TOKENS.length})`);
  console.log(`Chain id ${CHAIN_ID}${onchain ? `, read from ${RPC}` : ""}`);
  console.log("");
  const head = `${pad("Symbol", 7)}${pad("Name", 62)}${pad("Contract", 44)}Dec`
    + (opts.verify ? `  ${pad("Onchain", 9)}` : "")
    + (opts.wallet ? "  Balance" : "");
  console.log(head);
  console.log("-".repeat(head.length));

  let mismatches = 0;
  for (const t of STOCK_TOKENS) {
    let line = `${pad(t.symbol, 7)}${pad(t.name, 62)}${pad(t.address, 44)}${t.decimals}`;
    if (opts.verify) {
      const [sym, name, dec] = await Promise.all([
        ethCall(t.address, SEL.symbol).then(decodeString),
        ethCall(t.address, SEL.name).then(decodeString),
        ethCall(t.address, SEL.decimals).then((h) => Number(BigInt(h))),
      ]);
      const ok = sym === t.symbol && dec === t.decimals && typeof name === "string" && name.startsWith(t.name);
      if (!ok) mismatches++;
      line += `  ${pad(ok ? "match" : "CHECK", 9)}`;
    }
    if (opts.wallet) {
      const bal = await balanceOf(t, opts.wallet);
      line += `  ${formatUnits(bal, t.decimals)}`;
    }
    console.log(line);
  }
  console.log("");
  for (const t of [USDG, TGRD]) {
    let line = `${pad(t.symbol, 7)}${pad(t.name, 62)}${pad(t.address, 44)}${t.decimals}`;
    if (opts.verify) line += `  ${pad("", 9)}`;
    if (opts.wallet) line += `  ${formatUnits(await balanceOf(t, opts.wallet), t.decimals)}`;
    console.log(line + (t === USDG ? "  (Settle pays TensorGrid in USDG)" : "  (TensorGrid token)"));
  }
  console.log("");
  console.log(`Explorer: ${tokenUrl(STOCK_TOKENS[0].address).replace(STOCK_TOKENS[0].address, "<contract>")}`);
  if (opts.verify) {
    console.log(mismatches === 0
      ? `Onchain check: all ${STOCK_TOKENS.length} tokens match symbol(), name() and decimals().`
      : `Onchain check: ${mismatches} token(s) differ from the registry.`);
    if (mismatches) process.exitCode = 1;
  }
}

// ---------------------------------------------------------------- --dry-run

/** Convert a USDG decimal string ("0.0033") to a number of dollars, rounded up to cents for the invoice. */
function invoiceUsd(amountUsdg, override) {
  if (override !== undefined) {
    const v = Number(override);
    if (!Number.isFinite(v) || v <= 0) throw new ExampleError("--usd must be a positive dollar amount");
    return Math.round(v * 100) / 100;
  }
  // Raeto Settle invoices are dollar amounts. Round the run price up to the next cent,
  // with a floor of 0.10 USD, so the credited amount covers the run.
  const cents = Math.ceil(Number(amountUsdg) * 100 - 1e-9);
  return Math.max(cents, 10) / 100;
}

async function dryRun(opts) {
  const token = findStockToken(opts.token || "NVDA");
  if (!token) {
    throw new ExampleError(`Unknown Stock Token: ${opts.token}. Run --list-tokens to see the supported symbols.`);
  }

  console.log("Dry run: read-only. It shows the live price and each request of the flow.");
  console.log("");

  // 1. Live TensorGrid price preview (public, price preview only).
  const price = await httpJson("POST", `${TG}/api/v1/price`, { body: { model: opts.model } });
  if (!price.ok) throw apiError("POST /api/v1/price", price);
  const p = price.body;
  console.log("1. TensorGrid price preview");
  console.log(`   POST ${TG}/api/v1/price  ${JSON.stringify({ model: opts.model })}`);
  console.log(`   ${p.amount_usdg ?? p.amount_usdc} USDG for ${p.summary || p.model} (${p.amount} base units)`);
  console.log("");

  // 2. TensorGrid pay-to address and Raeto Settle status.
  const cfg = await httpJson("GET", `${TG}/api/v1/config`);
  if (!cfg.ok) throw apiError("GET /api/v1/config", cfg);
  const payTo = cfg.body.pay_to;
  console.log("2. TensorGrid payment details");
  console.log(`   GET ${TG}/api/v1/config`);
  console.log(`   pay_to ${payTo}, chain ${cfg.body.chain_id}, Raeto Settle claims ${cfg.body.raeto_settle?.enabled ? "enabled" : "paused"}`);
  console.log("");

  const usd = invoiceUsd(p.amount_usdg ?? p.amount_usdc, opts.usd);
  const invoiceBody = { usd, receive: "USDG", pay_to: payTo, memo: "TensorGrid compute credits" };

  console.log("3. Create the Raeto Settle invoice (Raeto key of the invoice creator)");
  console.log(`   POST ${RAETO}/v1/settle/invoices`);
  console.log(`   ${JSON.stringify(invoiceBody)}`);
  console.log(`   -> { "object": "invoice", "id": "inv_...", "status": "open", "usd": ${usd}, "pay_to": "${payTo}", "receive": "USDG", ... }`);
  console.log("");

  const invoiceId = opts.invoice || "inv_...";
  if (opts.invoice && !isInvoiceId(opts.invoice)) throw new ExampleError("--invoice must look like inv_...");
  console.log(`4. Plan the payment from ${token.symbol} (${token.name})`);
  console.log(`   ${token.symbol} contract ${token.address}`);
  console.log(`   POST ${RAETO}/v1/settle/invoices/${invoiceId}/plan`);
  console.log(`   ${JSON.stringify({ from: token.symbol })}`);
  console.log("   -> settlement_plan with allowed, sell.max_in, buy.exact_out and steps[] (approve, then swap).");
  console.log("   Send each step exactly as given from the paying wallet, then keep the swap transaction hash.");
  console.log("");

  if (opts.invoice && RAETO_KEY) {
    const plan = await httpJson("POST", `${RAETO}/v1/settle/invoices/${opts.invoice}/plan`, { body: { from: token.symbol }, key: RAETO_KEY });
    console.log(`   Live plan: HTTP ${plan.status}`);
    const b = plan.body || {};
    if (plan.ok) {
      console.log(`   ${JSON.stringify({ allowed: b.allowed, sell: b.sell, buy: b.buy, steps: (b.steps || []).map((s) => ({ do: s.do, to: s.to })) }, null, 2).split("\n").join("\n   ")}`);
    } else {
      console.log(`   ${JSON.stringify(b.error ?? b)}`);
    }
    console.log("");
  }

  console.log("5. Record the payment on Raeto");
  console.log(`   POST ${RAETO}/v1/settle/invoices/${invoiceId}/settle`);
  console.log('   { "tx": "0x<swap transaction hash>" }');
  console.log(`   -> invoice status "paid".`);
  console.log("");

  console.log("6. Claim TensorGrid credits (TensorGrid API key of the wallet that sent the swap)");
  console.log(`   POST ${TG}/api/v1/payments/raeto-settle/claim`);
  console.log("   Authorization: Bearer tgk_...");
  console.log(`   ${JSON.stringify({ invoiceId, txHash: "0x..." })}`);
  console.log(`   -> 201 { "status": "credited", "invoice_id": ..., "tx_hash": ..., "amount_usdc": "${usd}" }`);
  console.log("");

  console.log("7. Run the model from credits");
  console.log(`   POST ${TG}/api/v1/account/runs`);
  console.log(`   ${JSON.stringify({ model: opts.model, prompt: opts.prompt })}`);
  console.log("   -> job with output and receipt, anchored on Robinhood Chain.");
}

// ---------------------------------------------------------------- claim + run

async function account() {
  const r = await httpJson("GET", `${TG}/api/v1/account`, { key: TG_KEY });
  if (!r.ok) throw apiError("GET /api/v1/account", r);
  return r.body;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function claimAndRun(opts) {
  if (!TG_KEY) throw new ExampleError("Set TENSORGRID_API_KEY to the TensorGrid API key of the wallet that sent the payment.");
  if (!isTxHash(opts.tx)) throw new ExampleError("--tx must be the 0x swap transaction hash (66 characters)");
  if (!isInvoiceId(opts.invoice)) throw new ExampleError("--invoice must be the Raeto Settle invoice id (inv_...)");

  // 1. Show the Raeto invoice as Raeto sees it (public lookup).
  const inv = await httpJson("GET", `${RAETO}/v1/settle/invoices/${opts.invoice}`);
  if (inv.ok) {
    const i = inv.body;
    console.log(`1. Raeto invoice ${i.id}: status ${i.status}, ${i.usd} USD, pay_to ${i.pay_to}, receive ${i.receive}`);
    if (i.paid?.from_holdings) console.log(`   paid from ${i.paid.from_holdings.asset}: ${i.paid.from_holdings.qty}`);
  } else {
    console.log(`1. Raeto invoice lookup: HTTP ${inv.status}`);
  }
  console.log(`   Payment tx: ${txUrl(opts.tx)}`);

  const before = await account();
  console.log(`2. Credits before: ${before.balance?.available_usdg ?? before.balance?.available_usdc} USDG`);

  // 3. Claim. While the swap gathers confirmations TensorGrid answers 409 retryable, so wait and retry.
  let claim;
  for (let attempt = 1; attempt <= 30; attempt++) {
    claim = await httpJson("POST", `${TG}/api/v1/payments/raeto-settle/claim`, {
      key: TG_KEY,
      body: { invoiceId: opts.invoice, txHash: opts.tx },
    });
    const waiting = claim.status === 409 && (claim.body?.retryable || claim.body?.error === "not_enough_confirmations");
    if (!waiting) break;
    console.log(`   Waiting for confirmations (attempt ${attempt})...`);
    await sleep(15000);
  }
  if (!(claim.status === 201 || (claim.status === 200 && claim.body?.already))) throw apiError("claim", claim);
  const c = claim.body;
  console.log(`3. Claim: HTTP ${claim.status} ${c.status}${c.already ? " (already credited)" : ""}, ${c.amount_usdc} USDG, entry ${c.entry_id}`);

  const after = await account();
  console.log(`4. Credits after: ${after.balance?.available_usdg ?? after.balance?.available_usdc} USDG`);
  if (opts["claim-only"]) return;

  // 5. Run the model, paid from credits. One idempotency key per invoice keeps retries from running twice.
  const run = await httpJson("POST", `${TG}/api/v1/account/runs`, {
    key: TG_KEY,
    headers: { "idempotency-key": `stock-token-compute-${opts.invoice}` },
    body: { model: opts.model, prompt: opts.prompt },
  });
  if (!run.ok) throw apiError("POST /api/v1/account/runs", run);
  let job = run.body;
  for (let i = 0; i < 60 && job.job_id && !["completed", "failed", "failed_refunded"].includes(job.status); i++) {
    await sleep(3000);
    const j = await httpJson("GET", `${TG}/api/v1/jobs/${job.job_id}`, { key: TG_KEY });
    if (j.ok) job = j.body;
  }
  console.log(`5. Run: ${job.job_id} ${job.status}, model ${job.model}`);
  const out = job.output;
  const url = out?.url || out?.images?.[0]?.url || (Array.isArray(out) ? out[0]?.url : null);
  if (url) console.log(`   output: ${url}`);

  // 6. Receipt and its anchor on Robinhood Chain.
  const leaf = job.receipt?.leaf || job.receipt?.receipt_hash;
  if (leaf) {
    console.log(`6. Receipt: ${leaf}`);
    const rc = await httpJson("GET", `${TG}/api/v1/receipts/${job.job_id}`, { key: TG_KEY });
    const anchorTx = rc.body?.anchor?.tx_hash || job.receipt?.anchor_tx || job.receipt_anchor_tx;
    const explorer = rc.body?.anchor?.explorer_url || (anchorTx ? txUrl(anchorTx) : null);
    if (anchorTx) console.log(`   anchor tx: ${anchorTx}`);
    if (explorer) console.log(`   anchor: ${explorer}`);
    const v = await httpJson("GET", `${TG}/api/v1/receipts/verify/${leaf}`);
    if (v.ok) console.log(`   verify: ${JSON.stringify({ verified: v.body.verified ?? v.body.ok, anchored: v.body.anchored })}`);
    console.log(`   verify URL: ${TG}/api/v1/receipts/verify/${leaf}`);
  } else {
    console.log(`6. Receipt: ${JSON.stringify(job.receipt ?? null)}`);
  }
}

// ---------------------------------------------------------------- main

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help || process.argv.length <= 2) { console.log(USAGE); return; }
  if (opts["list-tokens"]) return listTokens(opts);
  if (opts["dry-run"]) return dryRun(opts);
  if (opts.tx || opts.invoice) return claimAndRun(opts);
  console.log(USAGE);
  process.exitCode = 2;
}

main().catch((e) => {
  console.error(`Error: ${e.message}`);
  process.exitCode = 1;
});
