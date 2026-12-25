# TensorGrid documentation

This folder is the reference for building on, running and contributing to TensorGrid. The same material, with a sidebar and live examples, is published at **[docs.tensorgrid.run](https://docs.tensorgrid.run)**.

## Start here

| If you want to | Read |
|---|---|
| Call the API from code | [API reference](api-reference.md) |
| Pay for a run from an agent or wallet | [x402 payments guide](x402.md) |
| Use TensorGrid from Claude, Cursor, VS Code or another MCP client | [MCP guide](mcp.md) |
| Know what each model costs and how billing units work | [Models and pricing](models-and-pricing.md) |
| Run checkable random draws or let TensorGrid pick where a job runs | [Random draws and auto-route](random-draws-and-routing.md) |
| Place a standing GPU order that waits for your price | [Strike](STRIKE.md) |
| Compare quantum devices, run a hybrid GPU plus quantum job, or check a post-quantum receipt signature | [QPU compare, hybrid jobs and post-quantum receipts](quantum-qpu.md) |
| Run your own instance | [Documentation](https://docs.tensorgrid.run/) |
| Use the npm packages | [MCP package README](../mcp/README.md) |
| Look up configuration and status fields | [API reference: status and configuration](api-reference.md#status-and-configuration) |
| Understand how the pieces fit | [Documentation](https://docs.tensorgrid.run/) |
| Get a quick answer | [FAQ](faq.md) |

## Conventions used in these docs

- `B` in shell examples is the base URL. For the hosted API: `B=https://api.tensorgrid.run`. For a local server: `B=http://127.0.0.1:8787`.
- Amounts in the API are strings in USDG **base units** (6 decimals). `"3000"` means 0.003 USDG. Fields ending in `_usdc` are the same amount as a decimal string.
- `payer` is always the `0x` address of the wallet that will pay. TensorGrid never asks for a private key.
- **Live** means you can call it on the public host today. **Disabled** or **Scheduled** means it is built and tested in this repository but not switched on for the public host. **Planned** means it is not built yet.
- Every example in these docs was run against the hosted API or a local test mode server before it was written down. If one does not work for you, please [open an issue](https://github.com/runtensorgrid/tensorgrid/issues).

## Machine-readable entry points

| Path | What it is |
|---|---|
| [`/openapi.json`](https://api.tensorgrid.run/openapi.json) | OpenAPI 3.1 spec for every route |
| [`/.well-known/x402`](https://api.tensorgrid.run/.well-known/x402) | x402 discovery: network, asset, schemes, paid resources |
| [`/skill.md`](https://api.tensorgrid.run/skill.md) | Agent skill file: how an agent should use TensorGrid |
| [`/llms.txt`](https://api.tensorgrid.run/llms.txt) | Short index for language models |
| `/mcp` | MCP server, Streamable HTTP, stateless |
