# TensorGrid docs

The same guides are published at [docs.tensorgrid.run](https://docs.tensorgrid.run). Live state of every part: [status.tensorgrid.run](https://status.tensorgrid.run).

| Guide | Read it for |
|---|---|
| Call the API from code | [API reference](api-reference.md) |
| Pay for a run from an agent or wallet | [x402 payments guide](x402.md) |
| Use TensorGrid from Claude, Cursor, VS Code or another MCP client | [MCP guide](mcp.md) |
| Run checkable random draws or let TensorGrid pick where a job runs | [Random draws and auto-route](random-draws-and-routing.md) |
| Know what each model costs and how billing units work | [Models and pricing](models-and-pricing.md) |
| Copy a ready client | [Examples](../examples/README.md) |
| Place a standing GPU order that fills at your price | [Strike](STRIKE.md) |
| Buy prepaid GPU time as a token and redeem it later | [Hourbox](HOURBOX.md) |
| Get a quick answer | [FAQ](faq.md) |

## Conventions used in these docs

- `B` in shell examples is the base URL. For the hosted API: `B=https://api.tensorgrid.run`.
- Amounts in the API are strings in USDG **base units** (6 decimals). `"3000"` means 0.003 USDG. Fields ending in `_usdc` are the same amount as a decimal string.
- `payer` is always the `0x` address of the wallet that will pay. TensorGrid never asks for a private key.
- **Live** means you can call it on the public host today. **Disabled** or **Scheduled** means it is built and tested but not switched on for the public host. **Planned** means it is not built yet.
- Every example in these docs was run against the hosted API before it was written down. If one does not work for you, please [open an issue](https://github.com/runtensorgrid/tensorgrid/issues/new/choose).

The machine-readable spec is [`../openapi/openapi.json`](../openapi/openapi.json).
