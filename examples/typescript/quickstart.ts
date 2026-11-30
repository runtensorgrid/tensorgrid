// Read-only tour of the TensorGrid API. No wallet, no key, no money moves.
// Run: npm run example:quickstart   (or: npx tsx examples/typescript/quickstart.ts)
const B = (process.env.TENSORGRID_URL || "https://api.tensorgrid.run").replace(/\/$/, "");

type ApiError = { error?: string; message?: string };

async function call<T>(method: "GET" | "POST", path: string, body?: unknown): Promise<T> {
  const res = await fetch(B + path, {
    method,
    headers: { "content-type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = (await res.json()) as T & ApiError;
  if (!res.ok) throw new Error(`${method} ${path} -> ${res.status} ${data.error}: ${data.message}`);
  return data;
}

type Status = { ok: boolean; version: string; components: Record<string, { status: string; note?: string }> };
type GpuRange = { gpu: string; week: string; min: number; median: number; max: number; providers: number };
type Offer = { gpu: string; num_gpus: number; cloud: string; hourly_usd: number };
type Price = { amount_usdc: string; unit: string; quantity: number; summary: string };
type Quote = { id: string; status: string; amount_usdc: string; expires_at: number };

const status = await call<Status>("GET", "/api/v1/status");
console.log("status:", { ok: status.ok, version: status.version, ai_outputs: status.components.output?.status });

const { gpus } = await call<{ gpus: GpuRange[] }>("GET", "/api/v1/gpus?q=h100&limit=1");
const h100 = gpus[0];
console.log("H100 per GPU-hour:", { week: h100.week, min: h100.min, median: h100.median, max: h100.max, providers: h100.providers });

const { offers } = await call<{ offers: Offer[] }>("GET", "/api/v1/gpu/offers?limit=1");
const o = offers[0];
console.log("lowest live offer:", { gpu: o.gpu, num_gpus: o.num_gpus, cloud: o.cloud, hourly_usd: o.hourly_usd });

const { models } = await call<{ models: unknown[] }>("GET", "/api/v1/models");
console.log("models:", models.length);

const price = await call<Price>("POST", "/api/v1/price", { model: "flux-schnell" });
console.log("price preview:", price.amount_usdc, "USDC for", price.summary);

const { quote } = await call<{ quote: Quote }>("POST", "/api/v1/quote", {
  model: "flux-schnell",
  prompt: "a red cube on a desk",
  payer: "0x1111111111111111111111111111111111111111",
});
console.log("quote:", { id: quote.id, status: quote.status, amount_usdc: quote.amount_usdc });
