#!/usr/bin/env node
// TensorGrid MCP server over stdio. Wraps the public HTTP API at TENSORGRID_API_URL.
// Holds no wallet keys. Paying is done by the user's own wallet (see pay_and_run / submit_payment) or from prepaid
// credits with an optional API key (TENSORGRID_API_KEY).
import fs from "node:fs";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { registerTools, TOOL_NAMES, registerDirectTools, DIRECT_TOOL_NAMES, SERVER_INSTRUCTIONS } from "./tools.js";

const pkg = JSON.parse(fs.readFileSync(new URL("./package.json", import.meta.url), "utf8"));
const DEFAULT_URL = "https://api.tensorgrid.run";
const BASE = (process.env.TENSORGRID_API_URL || DEFAULT_URL).replace(/\/$/, "");
// The API key is sent only to an https host, or to this machine (http://localhost, 127.0.0.1 or [::1]) for local tests,
// and never on the startup checks.
const isLoopback = (h) => ["localhost", "127.0.0.1", "[::1]", "::1"].includes(h);
const keySafe = (() => { try { const u = new URL(BASE); return u.protocol === "https:" || (u.protocol === "http:" && isLoopback(u.hostname)); } catch { return false; } })();
const KEY = String(process.env.TENSORGRID_API_KEY || "").trim();
if (KEY && !keySafe) console.error("tensorgrid-mcp: TENSORGRID_API_KEY is not sent to " + BASE + " (only to https hosts or localhost). Credit tools will answer 401.");
// MCP clients usually stop waiting for a tool after 60 s. API calls stop sooner (default 50 s), so the tool still answers
// in time with the idempotency_key to retry with, instead of the client giving up while a paid job runs.
const TIMEOUT_MS = Math.min(Math.max(Number(process.env.TENSORGRID_API_TIMEOUT_MS) || 50000, 5000), 600000);
const arg = process.argv[2];
if (arg === "--version" || arg === "-v") { console.log(pkg.version); process.exit(0); }
if (arg === "--help" || arg === "-h") {
  console.log("tensorgrid-mcp " + pkg.version + "\nMCP server (stdio) for TensorGrid.\n\nEnv:\n  TENSORGRID_API_URL         API base URL (default " + DEFAULT_URL + ")\n  TENSORGRID_API_KEY         optional API key (tgk_...) for the credit tools, sent only over https or to localhost\n  TENSORGRID_API_TIMEOUT_MS  how long one API call may take, default 50000 (below the usual 60 s MCP client limit)\n\nTools (" + TOOL_NAMES.length + "): " + TOOL_NAMES.join(", ") + "\nOptional route tools are listed as well only while the API host serves that route: " + DIRECT_TOOL_NAMES.join(", "));
  process.exit(0);
}
const api = async (method, path, { body, headers = {}, auth = true, timeoutMs = TIMEOUT_MS } = {}) => {
  try {
    const r = await fetch(BASE + path, { method, headers: { "content-type": "application/json", "user-agent": "tensorgrid-mcp/" + pkg.version, ...(auth && KEY && keySafe ? { authorization: "Bearer " + KEY } : {}), ...headers }, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(timeoutMs) });
    const text = await r.text();
    let parsed; try { parsed = JSON.parse(text); } catch { parsed = { raw: text.slice(0, 2000) }; }
    return { status: r.status, body: parsed, headers: Object.fromEntries(r.headers) };
  } catch (e) {
    if (e?.name === "TimeoutError") {
      const key = headers["idempotency-key"];
      return { status: 504, body: { error: "api_timeout", retryable: true, message: "TensorGrid did not answer within " + Math.round(timeoutMs / 1000) + " s. The job may still be running and may already be paid. Do not pay again" + (key ? ": call the same tool again with the same arguments and idempotency_key " + key + " to get the result." : "."), ...(key ? { idempotency_key: key } : {}) } };
    }
    return { status: 503, body: { error: "api_unreachable", message: "Could not reach " + BASE + ". Check TENSORGRID_API_URL.", detail: e?.name || "error" } };
  }
};
// What this host serves, read without the API key: optional market data jobs (tool schemas) and the optional direct
// GPU route (six tools). Checked at start (up to 3 s), again in the background (up to 15 s) when the start check had
// no clear answer, and every 10 minutes after that; an unclear answer keeps the last state. A tool that is switched on
// or off later is announced to the client with notifications/tools/list_changed.
const probe = async (timeoutMs = 3000) => {
  const [pj, dg] = await Promise.all([
    api("GET", "/api/v1/models?category=market-data", { auth: false, timeoutMs }),
    api("GET", "/api/v1/gpu/direct/offers?limit=1", { auth: false, timeoutMs }),
  ]);
  return {
    partnerJobs: pj.status === 200 ? Array.isArray(pj.body?.models) && pj.body.models.length > 0 : null,
    direct: dg.status === 200 ? true : dg.status === 404 || dg.status === 503 ? false : null,
  };
};
const server = new McpServer({ name: "tensorgrid", version: pkg.version }, { instructions: SERVER_INSTRUCTIONS });
let state = { partnerJobs: false, direct: false };
let unclear = true;
try { const p = await probe(); state = { partnerJobs: p.partnerJobs ?? false, direct: p.direct ?? false }; unclear = p.partnerJobs === null || p.direct === null; } catch { /* stay off */ }
// Core tools are re-registered only when the market data schemas change; resources and prompts are registered once.
let coreTools = [];
let first = true;
const buildCore = () => {
  const added = [];
  const proxy = {
    registerTool: (...x) => { const t = server.registerTool(...x); added.push(t); return t; },
    registerResource: (...x) => (first ? server.registerResource(...x) : null),
    registerPrompt: (...x) => (first ? server.registerPrompt(...x) : null),
  };
  registerTools(proxy, api, { partnerJobs: state.partnerJobs });
  first = false;
  coreTools = added;
};
buildCore();
const directTools = registerDirectTools(server, api);
for (const t of directTools) if (!state.direct) t.disable();
await server.connect(new StdioServerTransport());
const recheck = async (timeoutMs = 15000) => {
  let p; try { p = await probe(timeoutMs); } catch { return; }
  if (p.direct !== null && p.direct !== state.direct) { state.direct = p.direct; for (const t of directTools) (p.direct ? t.enable() : t.disable()); }
  if (p.partnerJobs !== null && p.partnerJobs !== state.partnerJobs) { state.partnerJobs = p.partnerJobs; for (const t of coreTools) t.remove(); buildCore(); }
};
if (unclear) recheck().catch(() => {});
setInterval(() => { recheck().catch(() => {}); }, Number(process.env.TENSORGRID_RECHECK_MS) || 10 * 60e3).unref();
