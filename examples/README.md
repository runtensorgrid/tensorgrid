# Examples

Every example calls the public API at `https://api.tensorgrid.run`. Set `TENSORGRID_URL` to use another base URL, or `TENSORGRID_MCP_URL` for another MCP endpoint.

## Setup

```bash
git clone https://github.com/runtensorgrid/tensorgrid.git
cd tensorgrid
npm install        # tsx and viem for the examples, and builds the MCP server
```

TypeScript examples run with [`tsx`](https://github.com/privatenumber/tsx), installed by `npm install`. Each one also runs with `npx tsx <file>`. curl examples need `curl` and `jq`. The Python quickstart uses only the standard library.

## All examples

| Language | What it does | Command |
|---|---|---|
| TypeScript | Read-only tour: status, H100 price range, lowest live offer, models, price preview, quote | `npm run example:quickstart` |
| TypeScript | Lists the hosted MCP server's tools and calls `get_service_status` | `npm run example:mcp-tools` |
| TypeScript | x402 `usdg-transfer`: ask, pay with a USDG transfer, retry with the tx hash | `PRIVATE_KEY=0x... npm run example:x402-transfer` |
| TypeScript | x402 `exact` (EIP-3009): ask, sign a TransferWithAuthorization, retry | `PRIVATE_KEY=0x... npm run example:x402-exact` |
| curl | Read-only tour | `npm run example:curl` or `sh examples/curl/quickstart.sh` |
| curl | Lists the hosted MCP server's tools | `sh examples/curl/mcp-tools.sh` |
| curl | x402 `usdg-transfer` (needs [Foundry](https://getfoundry.sh) `cast`) | `PRIVATE_KEY=0x... sh examples/curl/x402-transfer.sh` |
| curl | x402 `exact` (needs Foundry `cast`) | `PRIVATE_KEY=0x... sh examples/curl/x402-exact.sh` |
| curl | Pay from prepaid credits with an API key | `TENSORGRID_API_KEY=tgk_... sh examples/curl/credits.sh` |
| Python | Read-only tour, standard library only | `npm run example:python` or `python3 examples/python/quickstart.py` |
| Python | x402 `usdg-transfer` | `PRIVATE_KEY=0x... python3 examples/python/x402_transfer.py` |
| Python | x402 `exact` (EIP-3009) | `PRIVATE_KEY=0x... python3 examples/python/x402_exact.py` |

The Python payment clients need `pip install -r examples/python/requirements.txt`.

## Folders

| Folder | Contents |
|---|---|
| [`typescript/`](typescript/) | [`quickstart.ts`](typescript/quickstart.ts), [`mcp-tools.ts`](typescript/mcp-tools.ts), [`x402-transfer.ts`](typescript/x402-transfer.ts), [`x402-exact.ts`](typescript/x402-exact.ts) |
| [`curl/`](curl/) | [`quickstart.sh`](curl/quickstart.sh), [`mcp-tools.sh`](curl/mcp-tools.sh), [`x402-transfer.sh`](curl/x402-transfer.sh), [`x402-exact.sh`](curl/x402-exact.sh), [`credits.sh`](curl/credits.sh) |
| [`python/`](python/) | [`quickstart.py`](python/quickstart.py), [`x402_transfer.py`](python/x402_transfer.py), [`x402_exact.py`](python/x402_exact.py), [`requirements.txt`](python/requirements.txt) |
| [`mcp-config/`](mcp-config/) | Ready config files for MCP clients, see below |

## About the payment clients

The x402 clients pay in USDG on Robinhood Chain (chain 4663). `PRIVATE_KEY` is **your own wallet key**, read from your environment so it never has to be written into a file. It is used only on your machine to sign, and it is never printed or sent to TensorGrid or anyone else. Robinhood Chain uses ETH for gas, which is why the chain definition names ETH; the payment itself is USDG. The `exact` scheme needs no ETH at all.

Paid runs are operational on the public host, so the `usdg-transfer` clients spend real USDG: use a wallet that holds only what you are willing to spend and check the quoted amount first. The `exact` clients are live too and spend real USDG the same way; if the 402 ever does not offer `exact`, they stop before signing and point you to the transfer clients or credits. Live state: [status.tensorgrid.run](https://status.tensorgrid.run). Docs: [docs.tensorgrid.run](https://docs.tensorgrid.run). The [x402 guide](../docs/x402.md) explains each step.

## MCP client configs

| File | Client |
|---|---|
| [`mcp-config/cursor.mcp.json`](mcp-config/cursor.mcp.json) | Cursor (`.cursor/mcp.json`) |
| [`mcp-config/vscode.mcp.json`](mcp-config/vscode.mcp.json) | VS Code (`.vscode/mcp.json`) |
| [`mcp-config/claude_desktop_config.json`](mcp-config/claude_desktop_config.json) | Claude Desktop, local stdio from `mcp/dist/index.js` after `npm install` |

Claude Code: `claude mcp add --transport http tensorgrid https://mcp.tensorgrid.run/mcp`.

## Solidity

| File | What it is |
|---|---|
| [`solidity/QuantumDrawConsumer.sol`](solidity/QuantumDrawConsumer.sol) | Onchain consumer for a quantum random draw: commit the request hash, post the result with the receipt hash. **Example only, not deployed, not audited** (compiles with solc 0.8.24). See [`solidity/README.md`](solidity/README.md) |
