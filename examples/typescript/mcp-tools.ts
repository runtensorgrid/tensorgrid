// List the hosted MCP server's tools and call one, over plain HTTP (JSON-RPC). No key needed.
// Run: npm run example:mcp-tools   (or: npx tsx examples/typescript/mcp-tools.ts)
const M = process.env.TENSORGRID_MCP_URL || "https://mcp.tensorgrid.run/mcp";

type RpcResponse<T> = { jsonrpc: "2.0"; id: number; result?: T; error?: { code: number; message: string } };

async function rpc<T>(id: number, method: string, params?: unknown): Promise<T> {
  const res = await fetch(M, {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json, text/event-stream" },
    body: JSON.stringify({ jsonrpc: "2.0", id, method, params }),
  });
  const data = (await res.json()) as RpcResponse<T>;
  if (data.error || !data.result) throw new Error(`${method}: ${data.error?.message ?? res.status}`);
  return data.result;
}

const { tools } = await rpc<{ tools: { name: string; title?: string }[] }>(1, "tools/list");
console.log(`${tools.length} tools:`);
for (const t of tools) console.log(`  ${t.name.padEnd(20)} ${t.title ?? ""}`);

const status = await rpc<{ structuredContent?: { components?: Record<string, { status: string }> } }>(2, "tools/call", {
  name: "get_service_status",
  arguments: {},
});
const parts = Object.entries(status.structuredContent?.components ?? {}).map(([k, v]) => `${k}=${v.status}`);
console.log("get_service_status:", parts.join(", "));
