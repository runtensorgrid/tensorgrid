# Solidity consumer example (not deployed)

`QuantumDrawConsumer.sol` shows how an onchain app can use a TensorGrid quantum random draw for a raffle, giveaway or reveal order.

**Example only.** It is not deployed by TensorGrid, not audited, and costs nothing until you deploy it yourself. Review it before using it with real value.

## How it works

1. Get a free quote: `POST https://api.tensorgrid.run/api/v1/random/quote`. Keep `request_hash`.
2. Call `commitRequest(roundId, 0x<request_hash>)` before the draw, so everyone can see the request.
3. Run the draw: `POST https://api.tensorgrid.run/api/v1/random/draw` with `backend: "hardware"` (x402 or credits). Poll the job until it is `completed`.
4. Call `postResult(roundId, <receipt leaf>, <draw.indexes>)`.
5. Anyone opens `https://tensorgrid.run/draw?leaf=<receipt leaf>` and checks the request hash and winner indexes against the contract.

## Trust model

The contract does not verify the quantum result on chain. It stores a commitment before the draw and the claimed result after it, so the request cannot be changed silently and any mismatch with the public verify page is visible to everyone. The TensorGrid receipt hash that commits to the request hash, the measured bits hash, the seed and the outcome is anchored on Robinhood Chain by TensorGrid. See [docs/random-draws-and-routing.md](../../docs/random-draws-and-routing.md) for the mapping and what the verify page proves.

## Compile

```bash
npx solc@0.8.24 --bin --abi QuantumDrawConsumer.sol -o build
```
