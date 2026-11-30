// x402 "exact" client: sign an EIP-3009 USDG TransferWithAuthorization on Robinhood Chain, no gas needed (our relayer submits it).
// Needs PRIVATE_KEY in your environment. The key stays on your machine and is never printed or sent.
// Signed payments are offered when the 402 lists scheme "exact". If it does not, this stops before signing:
// pay with the x402-transfer example or with credits instead.
// Run: PRIVATE_KEY=0x... npm run example:x402-exact
import { privateKeyToAccount } from "viem/accounts";
import type { Hex, TypedDataDomain } from "viem";

const HOST = process.env.TENSORGRID_URL || "https://api.tensorgrid.run";
const key = process.env.PRIVATE_KEY;
if (!key || !/^0x[0-9a-fA-F]{64}$/.test(key)) {
  console.error("Set PRIVATE_KEY to your wallet key (0x + 64 hex characters). It is only used locally to sign.");
  process.exit(1);
}

const account = privateKeyToAccount(key as Hex);
const url = `${HOST}/api/v1/x402/flux-schnell`;

type TypedData = { domain: TypedDataDomain; types: Record<string, { name: string; type: string }[]>; primaryType: string; message: Record<string, unknown> };
type Offer = {
  scheme: string;
  network: string;
  extra: { quote_id: string; quote_token: string; typed_data: TypedData };
};

// 1. ask: 402; the "exact" entry carries the EIP-712 typed data to sign
const ask = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ payer: account.address, prompt: "a GPU on a desk" }) });
if (ask.status === 503) {
  const why = (await ask.json()) as { error?: string; message?: string };
  console.log(`503 ${why.error}: ${why.message}\nStopped before paying. Nothing was signed or sent.`);
  process.exit(0);
}
if (ask.status !== 402) {
  console.error(`expected 402, got ${ask.status}: ${await ask.text()}`);
  process.exit(1);
}
const offer = ((await ask.json()) as { accepts: Offer[] }).accepts.find((a) => a.scheme === "exact");
if (!offer) {
  console.log("Signed payments are not offered right now (see exact_status in the 402). Pay with the x402-transfer example or with credits. Nothing was signed.");
  process.exit(0);
}
const sign = (td: TypedData) => account.signTypedData({ domain: td.domain, types: td.types, primaryType: td.primaryType, message: td.message } as Parameters<typeof account.signTypedData>[0]);

// 2. sign the EIP-3009 TransferWithAuthorization (no gas for you: our relayer sends it on chain)
const payload: Record<string, unknown> = { authorization: offer.extra.typed_data.message, signature: await sign(offer.extra.typed_data), quote_token: offer.extra.quote_token };

// 3. retry with the signed authorization
const payment = btoa(JSON.stringify({ x402Version: 1, scheme: "exact", network: offer.network, payload }));
const run = await fetch(url, { method: "POST", body: "{}", headers: { "content-type": "application/json", "X-PAYMENT": payment, "Idempotency-Key": `run-${offer.extra.quote_id}` } });
const job = (await run.json()) as { status?: string; job_id?: string; receipt?: { leaf?: string }; error?: string; message?: string };
if (!run.ok) {
  // For example 402 insufficient_token_balance: the wallet does not hold the quoted USDG. Nothing was charged.
  console.log(`${run.status} ${job.error}: ${job.message}`);
  process.exit(1);
}
const settled = run.headers.get("x-payment-response");
console.log(run.status, job.status, job.job_id, settled ? JSON.parse(atob(settled)).transaction : null, job.receipt?.leaf);
