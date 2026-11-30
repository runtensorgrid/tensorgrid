// x402 "usdg-transfer" client: ask for the price, pay with a normal USDG transfer on Robinhood Chain, retry with the tx hash.
// Needs PRIVATE_KEY in your environment. The key stays on your machine and is never printed or sent.
// Paid runs are operational on the public host: this spends real USDG on Robinhood Chain (plus a little ETH for gas). Check the quoted amount first.
// On a host where paid runs are switched off, the first request answers 503 and this stops before paying.
// Run: PRIVATE_KEY=0x... npm run example:x402-transfer
import { createWalletClient, http, parseAbi, defineChain, type Hex, type Address } from "viem";
import { privateKeyToAccount } from "viem/accounts";

const HOST = process.env.TENSORGRID_URL || "https://api.tensorgrid.run";
const RPC = process.env.RPC_URL || "https://rpc.mainnet.chain.robinhood.com";
const key = process.env.PRIVATE_KEY;
if (!key || !/^0x[0-9a-fA-F]{64}$/.test(key)) {
  console.error("Set PRIVATE_KEY to your wallet key (0x + 64 hex characters). It is only used locally to sign.");
  process.exit(1);
}

const account = privateKeyToAccount(key as Hex);
// Robinhood Chain pays gas in ETH, so the native currency is ETH. The payment itself is in USDG.
const chain = defineChain({ id: 4663, name: "Robinhood Chain", nativeCurrency: { name: "ETH", symbol: "ETH", decimals: 18 }, rpcUrls: { default: { http: [RPC] } } });
const wallet = createWalletClient({ account, chain, transport: http(RPC) });
const url = `${HOST}/api/v1/x402/flux-schnell`;

type Requirement = { scheme: string; asset: Address; payTo: Address; maxAmountRequired: string; extra: { quote_token: string } };

// 1. ask: 402 with the exact price (403 if the spend cap says no; nothing is charged)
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
const req = ((await ask.json()) as { accepts: Requirement[] }).accepts.find((a) => a.scheme === "usdg-transfer");
if (!req) throw new Error("no usdg-transfer offer in the 402 answer");

// 2. pay exactly maxAmountRequired USDG to payTo from the payer wallet
const txHash = await wallet.writeContract({
  address: req.asset,
  abi: parseAbi(["function transfer(address to, uint256 value) returns (bool)"]),
  functionName: "transfer",
  args: [req.payTo, BigInt(req.maxAmountRequired)],
});

// 3. retry with proof; while the tx is not mined yet the answer says retryable
const payment = btoa(JSON.stringify({ x402Version: 1, scheme: "usdg-transfer", network: "eip155:4663", payload: { tx_hash: txHash, quote_token: req.extra.quote_token } }));
type Job = { status?: string; job_id?: string; retryable?: boolean; receipt?: { leaf?: string } };
let run: Response | undefined;
let job: Job = {};
for (let i = 0; i < 20; i++) {
  run = await fetch(url, { method: "POST", body: "{}", headers: { "content-type": "application/json", "X-PAYMENT": payment, "Idempotency-Key": `run-${txHash}` } });
  job = (await run.json()) as Job;
  if (!job.retryable) break;
  await new Promise((r) => setTimeout(r, 3000));
}
const settled = run?.headers.get("x-payment-response");
console.log(run?.status, job.status, job.job_id, settled ? JSON.parse(atob(settled)).transaction : null, job.receipt?.leaf);
