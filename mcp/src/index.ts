#!/usr/bin/env node
// TensorGrid MCP server over stdio. Wraps the public HTTP API at TENSORGRID_API_URL.
// Holds no wallet keys. x402 paying is done by the user's own wallet (see pay_and_run / submit_payment).
// Optional TENSORGRID_API_KEY (tgk_...) lets the credit tools pay from the account's prepaid credits.
import fs from "node:fs";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { registerTools, TOOL_NAMES, type Api } from "./tools.js";

const pkg: { version: string } = JSON.parse(fs.readFileSync(new URL("../package.json", import.meta.url), "utf8"));
const DEFAULT_URL = "https://api.tensorgrid.run";
const BASE = (process.env.TENSORGRID_API_URL || DEFAULT_URL).replace(/\/$/, "");
const API_KEY = (process.env.TENSORGRID_API_KEY || "").trim();
const arg = process.argv[2];
if (arg === "--version" || arg === "-v") { console.log(pkg.version); process.exit(0); }
if (arg === "--help" || arg === "-h") {
  console.log(`tensorgrid-mcp ${pkg.version}\nMCP server (stdio) for TensorGrid.\n\nEnv:\n  TENSORGRID_API_URL  API base URL (default ${DEFAULT_URL})\n  TENSORGRID_API_KEY  optional API key (tgk_...) for the credit tools\n\nTools: ${TOOL_NAMES.join(", ")}`);
  process.exit(0);
}
const api: Api = async (method, path, { body, headers = {} } = {}) => {
  try {
    const r = await fetch(BASE + path, { method, headers: { "content-type": "application/json", "user-agent": `tensorgrid-mcp/${pkg.version}`, ...(API_KEY ? { authorization: `Bearer ${API_KEY}` } : {}), ...headers }, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(120000) });
    const text = await r.text();
    let parsed: unknown; try { parsed = JSON.parse(text); } catch { parsed = { raw: text.slice(0, 2000) }; }
    return { status: r.status, body: parsed, headers: Object.fromEntries(r.headers) };
  } catch (e) {
    return { status: 503, body: { error: "api_unreachable", message: `Could not reach ${BASE}. Check TENSORGRID_API_URL.`, detail: (e as Error)?.name || "error" } };
  }
};
// Optional market data jobs (0.19.11) appear in the tool schemas only when this API has them switched on. One short
// TensorGrid API read (the model categories); any problem means they stay out of the schemas.
let partnerJobs = false;
try {
  const c = await Promise.race([api("GET", "/api/v1/models?category=market-data"), new Promise<{ status: number; body?: any }>((r) => setTimeout(() => r({ status: 0 }), 3000).unref())]);
  partnerJobs = c.status === 200 && Array.isArray(c.body?.models) && c.body.models.length > 0;
} catch { partnerJobs = false; }
const server = new McpServer({ name: "tensorgrid", version: pkg.version });
registerTools(server, api, { partnerJobs });
await server.connect(new StdioServerTransport());
