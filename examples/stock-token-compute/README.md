# Stock Token to compute

Pay for TensorGrid compute with Robinhood Chain Stock Tokens through Raeto Settle.

```
Stock Token  ->  Raeto Settle  ->  USDG to TensorGrid's pay-to address  ->  TensorGrid credits  ->  AI, GPU, CPU or QPU compute + onchain receipt
```

Raeto Settle takes a Stock Token from the paying wallet, swaps just enough of it to USDG, and sends exactly the invoice amount of USDG to TensorGrid's pay-to address on Robinhood Chain (chain id 4663). The wallet that sent the swap then claims the invoice once on TensorGrid, and the invoice amount is added to its TensorGrid credits. Those credits pay for AI model runs, GPU and CPU rentals, bookings and QPU jobs, and every run returns a receipt anchored on Robinhood Chain.

The scripts use Node.js 18 or newer and only the standard library.

## Files

| File | Contents |
|---|---|
| [`tokens.mjs`](tokens.mjs) | Registry of the 83 Robinhood Chain Stock Tokens that Raeto Settle accepts (symbol, name, contract, decimals), plus USDG and TGRD |
| [`stock-token-to-compute.mjs`](stock-token-to-compute.mjs) | Command line tool: list tokens, dry run, and claim + run |

## Quick start

```bash
git clone https://github.com/runtensorgrid/tensorgrid.git
cd tensorgrid

# 1. List the supported Stock Tokens
node examples/stock-token-compute/stock-token-to-compute.mjs --list-tokens

# 2. List them with a wallet's live balances, and re-check every contract on chain
node examples/stock-token-compute/stock-token-to-compute.mjs --list-tokens --wallet 0xYourWallet --verify

# 3. Dry run: live price and every request of the flow, read-only
node examples/stock-token-compute/stock-token-to-compute.mjs --dry-run --token NVDA --model flux-schnell
```

## The flow, step by step

1. **Price.** `POST https://api.tensorgrid.run/api/v1/price` with `{ "model": "flux-schnell" }` returns the live price in USDG. `GET https://api.tensorgrid.run/api/v1/config` returns TensorGrid's `pay_to` address.
2. **Invoice.** Create a Raeto Settle invoice that pays USDG to TensorGrid's `pay_to` address:

   ```bash
   curl -X POST https://api.raeto.cc/v1/settle/invoices \
     -H "Authorization: Bearer $RAETO_API_KEY" \
     -H "Content-Type: application/json" \
     -d '{"usd":0.10,"receive":"USDG","pay_to":"0x787b6dDE608ce1AF50789b39825234E398715b51","memo":"TensorGrid compute credits"}'
   ```

   The answer contains the invoice id (`inv_...`).
3. **Plan.** Ask Raeto for the swap plan from the Stock Token you want to pay with:

   ```bash
   curl -X POST https://api.raeto.cc/v1/settle/invoices/inv_.../plan \
     -H "Authorization: Bearer $RAETO_API_KEY" \
     -H "Content-Type: application/json" \
     -d '{"from":"NVDA"}'
   ```

   When the plan says `allowed: true`, it lists `steps`: an approval, then the swap that sells just enough of the Stock Token and pays exactly the invoice amount in USDG to TensorGrid.
4. **Pay.** Send each step exactly as given from the paying wallet, which is the same wallet you use on TensorGrid. Keep the swap transaction hash (`0x...`).
5. **Record.** Tell Raeto the swap hash: `POST https://api.raeto.cc/v1/settle/invoices/inv_.../settle` with `{ "tx": "0x..." }`. The invoice status becomes `paid`.
6. **Claim and run.** Claim the credits on TensorGrid with the TensorGrid API key of the wallet that sent the swap, then run the model from those credits:

   ```bash
   TENSORGRID_API_KEY=tgk_... node examples/stock-token-compute/stock-token-to-compute.mjs \
     --invoice inv_... --tx 0x... --model flux-schnell --prompt "a red cube on a white table"
   ```

   The script reads the invoice from Raeto, calls `POST /api/v1/payments/raeto-settle/claim` with `{ "invoiceId": "inv_...", "txHash": "0x..." }` (waiting while the swap gathers confirmations), shows the credit balance before and after, runs the model from credits through `POST /api/v1/account/runs`, and prints the receipt hash, its anchor transaction and the verify link. Add `--claim-only` to stop after the claim.

Each invoice and each transaction is credited once. A repeated claim answers `200` with `already: true` and leaves the balance unchanged. In the TensorGrid app, the same claim is under **Add credits**, then **Pay with Raeto**. Agents can use the MCP tool `claim_raeto_settle`.

## Options

| Option | Meaning |
|---|---|
| `--list-tokens` | Print the supported Stock Tokens |
| `--wallet 0x...` | With `--list-tokens`, read the wallet's balance of each token on Robinhood Chain |
| `--verify` | With `--list-tokens`, re-read `symbol()`, `name()` and `decimals()` of every token on chain |
| `--dry-run` | Show the live price and every request of the flow |
| `--token SYMBOL` | Stock Token for the dry run (default `NVDA`) |
| `--model NAME` | TensorGrid model (default `flux-schnell`) |
| `--usd AMOUNT` | Invoice amount for the dry run (default: the run price rounded up to cents, at least 0.10 USD) |
| `--invoice inv_...` | Raeto Settle invoice id |
| `--tx 0x...` | Swap transaction hash of the Settle payment |
| `--prompt TEXT` | Prompt for the run |
| `--claim-only` | Claim the credits and skip the run |

| Environment variable | Meaning |
|---|---|
| `TENSORGRID_API_KEY` | TensorGrid API key with the run scope, for the claim and the run |
| `RAETO_API_KEY` | Raeto key of the paying agent; with `--invoice`, the dry run also fetches the live swap plan |
| `TENSORGRID_URL`, `RAETO_URL`, `ROBINHOOD_RPC_URL` | Override the default API and RPC URLs |

## Supported Stock Tokens

These 83 Robinhood Chain Stock Tokens are accepted by Raeto Settle. Each address was checked against the [Robinhood asset registry](https://api.robinhood.com/rhj/assets), the [Raeto trading status](https://api.raeto.cc/v1/trading) and the [Hey Research Stock Token list](https://heyresearch.xyz/stock-tokens), and read on chain (`symbol()`, `name()`, `decimals()`) through `https://rpc.mainnet.chain.robinhood.com` on 2026-12-21 (UTC). All use 18 decimals.

| Symbol | Name | Contract |
|---|---|---|
| AAPL | Apple | [`0xaF3D76f1834A1d425780943C99Ea8A608f8a93f9`](https://robinhoodchain.blockscout.com/token/0xaF3D76f1834A1d425780943C99Ea8A608f8a93f9) |
| AMC | AMC Entertainment | [`0x05a3d1Cd21d0C88145E82600E62e7E496e0F222B`](https://robinhoodchain.blockscout.com/token/0x05a3d1Cd21d0C88145E82600E62e7E496e0F222B) |
| AMD | AMD | [`0x86923f96303D656E4aa86D9d42D1e57ad2023fdC`](https://robinhoodchain.blockscout.com/token/0x86923f96303D656E4aa86D9d42D1e57ad2023fdC) |
| AMZN | Amazon | [`0x12f190a9F9d7D37a250758b26824B97CE941bF54`](https://robinhoodchain.blockscout.com/token/0x12f190a9F9d7D37a250758b26824B97CE941bF54) |
| ANT | Anthropic, PBC Class A Common Stock | [`0xbbB6c29bCc3a1028A2B54310DF73F4F7A3bcB373`](https://robinhoodchain.blockscout.com/token/0xbbB6c29bCc3a1028A2B54310DF73F4F7A3bcB373) |
| ASML | ASML Holding NV | [`0x47F93d52cBeC7C6D2CfC080e154002370a60dAEA`](https://robinhoodchain.blockscout.com/token/0x47F93d52cBeC7C6D2CfC080e154002370a60dAEA) |
| AVGO | Broadcom | [`0x156E175DD063a8cE274C50654eF40e0032b3fbcF`](https://robinhoodchain.blockscout.com/token/0x156E175DD063a8cE274C50654eF40e0032b3fbcF) |
| BA | Boeing | [`0x4D21483a44Bf67a86b77E3dA301411880797D452`](https://robinhoodchain.blockscout.com/token/0x4D21483a44Bf67a86b77E3dA301411880797D452) |
| BABA | Alibaba | [`0xad25Ac6C84D497db898fa1E8387bf6Af3532a1c4`](https://robinhoodchain.blockscout.com/token/0xad25Ac6C84D497db898fa1E8387bf6Af3532a1c4) |
| BB | Blackberry | [`0x48E39E56aCdbA37b09020C0b734A613C9a2f100A`](https://robinhoodchain.blockscout.com/token/0x48E39E56aCdbA37b09020C0b734A613C9a2f100A) |
| BE | Bloom Energy | [`0x822CC93fFD030293E9842c30BBD678F530701867`](https://robinhoodchain.blockscout.com/token/0x822CC93fFD030293E9842c30BBD678F530701867) |
| CBRS | Cerebras Systems | [`0x5c90450Bbb4273D7b2f17CF6917AEB237A569679`](https://robinhoodchain.blockscout.com/token/0x5c90450Bbb4273D7b2f17CF6917AEB237A569679) |
| CCL | Carnival Corporation | [`0x9651342CeA770aE9a2969Ba2A52611523146aef9`](https://robinhoodchain.blockscout.com/token/0x9651342CeA770aE9a2969Ba2A52611523146aef9) |
| CLSK | CleanSpark | [`0xcBB95BBF36099d34dA091dc6Fa6F49EfA257Cee3`](https://robinhoodchain.blockscout.com/token/0xcBB95BBF36099d34dA091dc6Fa6F49EfA257Cee3) |
| COIN | Coinbase | [`0x6330D8C3178a418788dF01a47479c0ce7CCF450b`](https://robinhoodchain.blockscout.com/token/0x6330D8C3178a418788dF01a47479c0ce7CCF450b) |
| COST | Costco | [`0x4EA005168D7F09a7A0Ba9D1DEf21a479950E44C2`](https://robinhoodchain.blockscout.com/token/0x4EA005168D7F09a7A0Ba9D1DEf21a479950E44C2) |
| CRCL | Circle Internet Group | [`0xdF0992E440dD0be65BD8439b609d6D4366bf1CB5`](https://robinhoodchain.blockscout.com/token/0xdF0992E440dD0be65BD8439b609d6D4366bf1CB5) |
| CRWV | CoreWeave | [`0x5f10A1C971B69e47e059e1dC91901B59b3fB49C3`](https://robinhoodchain.blockscout.com/token/0x5f10A1C971B69e47e059e1dC91901B59b3fB49C3) |
| DELL | Dell | [`0x941AE714EC6D8130c7B75d67160Ca08f1e7d11Dd`](https://robinhoodchain.blockscout.com/token/0x941AE714EC6D8130c7B75d67160Ca08f1e7d11Dd) |
| DIS | Disney | [`0x501B1B3B79750313AD2C4CcCD08586c4C17d7283`](https://robinhoodchain.blockscout.com/token/0x501B1B3B79750313AD2C4CcCD08586c4C17d7283) |
| DJT | Trump Media & Technology Group | [`0x1D11f0496982706C5e14A514D4E79F2e6BdE4516`](https://robinhoodchain.blockscout.com/token/0x1D11f0496982706C5e14A514D4E79F2e6BdE4516) |
| EWY | iShares MSCI South Korea fund | [`0x7f0aBeF0C07280F82c6a08ead09dEd6BAE2C13Fc`](https://robinhoodchain.blockscout.com/token/0x7f0aBeF0C07280F82c6a08ead09dEd6BAE2C13Fc) |
| F | Ford Motor | [`0x25C288E6D899b9BC30160965aD9644c67e73bE0C`](https://robinhoodchain.blockscout.com/token/0x25C288E6D899b9BC30160965aD9644c67e73bE0C) |
| FIG | Figma | [`0x41F4267525a8AFf329540eF24fD83d9044758B33`](https://robinhoodchain.blockscout.com/token/0x41F4267525a8AFf329540eF24fD83d9044758B33) |
| GLD | SPDR Gold Trust | [`0xC9a981FEE1F9DEc688bb123ccDeCc63D0deBFC4e`](https://robinhoodchain.blockscout.com/token/0xC9a981FEE1F9DEc688bb123ccDeCc63D0deBFC4e) |
| GLXY | Galaxy Digital Inc. | [`0x2D427692E928fa156ec22acfaBaFA0447C5805B7`](https://robinhoodchain.blockscout.com/token/0x2D427692E928fa156ec22acfaBaFA0447C5805B7) |
| GME | GameStop | [`0x1b0E319c6A659F002271B69dB8A7df2F911c153E`](https://robinhoodchain.blockscout.com/token/0x1b0E319c6A659F002271B69dB8A7df2F911c153E) |
| GOOGL | Alphabet Class A | [`0x2e0847E8910a9732eB3fb1bb4b70a580ADAD4FE3`](https://robinhoodchain.blockscout.com/token/0x2e0847E8910a9732eB3fb1bb4b70a580ADAD4FE3) |
| HIMS | Hims & Hers Health | [`0xCceE82fE024c36fA15E1005edE3E9e4787e23D09`](https://robinhoodchain.blockscout.com/token/0xCceE82fE024c36fA15E1005edE3E9e4787e23D09) |
| IBM | IBM | [`0x980dcf6766FA79f5Cf0c4AAdb3ab477ff15a9619`](https://robinhoodchain.blockscout.com/token/0x980dcf6766FA79f5Cf0c4AAdb3ab477ff15a9619) |
| INDA | iShares MSCI India ETF | [`0xACEF2e09adb47aD6aBeBAD9fF06689E60615C2B6`](https://robinhoodchain.blockscout.com/token/0xACEF2e09adb47aD6aBeBAD9fF06689E60615C2B6) |
| INTC | Intel | [`0xc72b96e0E48ecd4DC75E1e45396e26300BC39681`](https://robinhoodchain.blockscout.com/token/0xc72b96e0E48ecd4DC75E1e45396e26300BC39681) |
| IONQ | IonQ | [`0x558378E000D634A36593E338eBacdd6207640EfE`](https://robinhoodchain.blockscout.com/token/0x558378E000D634A36593E338eBacdd6207640EfE) |
| JNJ | Johnson & Johnson | [`0x03DfbBE0AC4E7bCDaFd08eD41A400326B77D8c80`](https://robinhoodchain.blockscout.com/token/0x03DfbBE0AC4E7bCDaFd08eD41A400326B77D8c80) |
| LLY | Eli Lilly | [`0x8005d266423c7ea827372c9c864491e5786600ea`](https://robinhoodchain.blockscout.com/token/0x8005d266423c7ea827372c9c864491e5786600ea) |
| LMT | Lockheed | [`0x329fcACEb9AD6F9580DD5F643fed0646900D043c`](https://robinhoodchain.blockscout.com/token/0x329fcACEb9AD6F9580DD5F643fed0646900D043c) |
| LULU | Lululemon | [`0x4e62068525Ab11FE768e29dfD00ef909B9803016`](https://robinhoodchain.blockscout.com/token/0x4e62068525Ab11FE768e29dfD00ef909B9803016) |
| MCD | McDonald's | [`0x2fdaa4604F10F4AE7f66fa48A174bCd25b1ece20`](https://robinhoodchain.blockscout.com/token/0x2fdaa4604F10F4AE7f66fa48A174bCd25b1ece20) |
| META | Meta Platforms | [`0xc0D6457C16Cc70d6790Dd43521C899C87ce02f35`](https://robinhoodchain.blockscout.com/token/0xc0D6457C16Cc70d6790Dd43521C899C87ce02f35) |
| MRNA | Moderna | [`0x43B07D15cE533bEc5476d70C22a78a1B2B662155`](https://robinhoodchain.blockscout.com/token/0x43B07D15cE533bEc5476d70C22a78a1B2B662155) |
| MRVL | Marvell Technology | [`0x62fd0668e10D8B72339BE2DCF7643001688ff13B`](https://robinhoodchain.blockscout.com/token/0x62fd0668e10D8B72339BE2DCF7643001688ff13B) |
| MSFT | Microsoft | [`0xe93237C50D904957Cf27E7B1133b510C669c2e74`](https://robinhoodchain.blockscout.com/token/0xe93237C50D904957Cf27E7B1133b510C669c2e74) |
| MSTR | Strategy Inc. | [`0xec262a75e413fAfD0dF80480274532C79D42da09`](https://robinhoodchain.blockscout.com/token/0xec262a75e413fAfD0dF80480274532C79D42da09) |
| MU | Micron Technology | [`0xfF080c8ce2E5feadaCa0Da81314Ae59D232d4afD`](https://robinhoodchain.blockscout.com/token/0xfF080c8ce2E5feadaCa0Da81314Ae59D232d4afD) |
| NBIS | Nebius Group | [`0x9D9c6684F596F66a64C030B93A886D51Fd4D7931`](https://robinhoodchain.blockscout.com/token/0x9D9c6684F596F66a64C030B93A886D51Fd4D7931) |
| NET | Cloudflare, Inc. Class A common stock | [`0x116F00968269B7bfbaD4109cE591d6E74c0601d4`](https://robinhoodchain.blockscout.com/token/0x116F00968269B7bfbaD4109cE591d6E74c0601d4) |
| NFLX | Netflix | [`0xE0444EF8BF4eD74f74FD73686e2ddF4C1c5591E8`](https://robinhoodchain.blockscout.com/token/0xE0444EF8BF4eD74f74FD73686e2ddF4C1c5591E8) |
| NU | Nu | [`0x408c14038a04f7bD235329E26d2bf569ee20e250`](https://robinhoodchain.blockscout.com/token/0x408c14038a04f7bD235329E26d2bf569ee20e250) |
| NVDA | NVIDIA | [`0xd0601CE157Db5bdC3162BbaC2a2C8aF5320D9EEC`](https://robinhoodchain.blockscout.com/token/0xd0601CE157Db5bdC3162BbaC2a2C8aF5320D9EEC) |
| ON | ON Semiconductor | [`0xbBD09F72b025360FeE5C928053Dca6248d35be54`](https://robinhoodchain.blockscout.com/token/0xbBD09F72b025360FeE5C928053Dca6248d35be54) |
| ORCL | Oracle | [`0xb0992820E760d836549ba69BC7598b4af75dEE03`](https://robinhoodchain.blockscout.com/token/0xb0992820E760d836549ba69BC7598b4af75dEE03) |
| PFE | Pfizer | [`0x7066A64c24e4206CD62E83bf198c1E7EB361F51e`](https://robinhoodchain.blockscout.com/token/0x7066A64c24e4206CD62E83bf198c1E7EB361F51e) |
| PLTR | Palantir Technologies | [`0x894E1EC2D74FFE5AEF8Dc8A9e84686acCB964F2A`](https://robinhoodchain.blockscout.com/token/0x894E1EC2D74FFE5AEF8Dc8A9e84686acCB964F2A) |
| PYPL | PayPal | [`0xa45aBDc77918F7B9199b022eEe400C0BC5712BD2`](https://robinhoodchain.blockscout.com/token/0xa45aBDc77918F7B9199b022eEe400C0BC5712BD2) |
| QQQ | Invesco QQQ | [`0xD5f3879160bc7c32ebb4dC785F8a4F505888de68`](https://robinhoodchain.blockscout.com/token/0xD5f3879160bc7c32ebb4dC785F8a4F505888de68) |
| QUBT | Quantum Computing | [`0x59818904ab4cE163b3cE4FfB64f2D6Ca02c434B4`](https://robinhoodchain.blockscout.com/token/0x59818904ab4cE163b3cE4FfB64f2D6Ca02c434B4) |
| RBLX | Roblox | [`0xF0C4BF4C582cb3836e98394b1d4e7B7281101bE8`](https://robinhoodchain.blockscout.com/token/0xF0C4BF4C582cb3836e98394b1d4e7B7281101bE8) |
| RCAT | Red Cat | [`0xFDE6b5d9BB419B10C23268c74e369AbFF39C0460`](https://robinhoodchain.blockscout.com/token/0xFDE6b5d9BB419B10C23268c74e369AbFF39C0460) |
| RDDT | Reddit | [`0x05b37Fb53A299a1b874A619e1c4C404D52C36F4C`](https://robinhoodchain.blockscout.com/token/0x05b37Fb53A299a1b874A619e1c4C404D52C36F4C) |
| RGTI | Rigetti Computing | [`0x284358abc07F9359f19f4b5b4aC91901Be2597Ba`](https://robinhoodchain.blockscout.com/token/0x284358abc07F9359f19f4b5b4aC91901Be2597Ba) |
| RIVN | Rivian Automotive | [`0xB1BF26c1D20ff267A4f93550d1E0d06ac40a114B`](https://robinhoodchain.blockscout.com/token/0xB1BF26c1D20ff267A4f93550d1E0d06ac40a114B) |
| RKLB | Rocket Lab Corporation | [`0x3b14C39E89D60D627b42a1A4CA45b5bb45Fc12e2`](https://robinhoodchain.blockscout.com/token/0x3b14C39E89D60D627b42a1A4CA45b5bb45Fc12e2) |
| SGOV | iShares 0-3 Month Treasury Bond | [`0x92FD66527192E3e61d4DDd13322Aa222DE86F9B5`](https://robinhoodchain.blockscout.com/token/0x92FD66527192E3e61d4DDd13322Aa222DE86F9B5) |
| SHOP | Shopify | [`0xF53F66751B1Eff985311b693531E3290F600c410`](https://robinhoodchain.blockscout.com/token/0xF53F66751B1Eff985311b693531E3290F600c410) |
| SKHY | SK hynix Inc. American Depositary Shares | [`0x84CAb63bc87912E71ad199ff14A0bA45de68FeF8`](https://robinhoodchain.blockscout.com/token/0x84CAb63bc87912E71ad199ff14A0bA45de68FeF8) |
| SLV | iShares Silver Trust | [`0x411eFb0E7f985935DAec3D4C3ebaEa0d0AD7D89f`](https://robinhoodchain.blockscout.com/token/0x411eFb0E7f985935DAec3D4C3ebaEa0d0AD7D89f) |
| SNAP | Snap | [`0xF6589F11Bc40b669e584073F428B05562F568733`](https://robinhoodchain.blockscout.com/token/0xF6589F11Bc40b669e584073F428B05562F568733) |
| SNDK | Sandisk Corporation | [`0xB90A19fF0Af67f7779afF50A882A9CfF42446400`](https://robinhoodchain.blockscout.com/token/0xB90A19fF0Af67f7779afF50A882A9CfF42446400) |
| SOXX | iShares Semiconductor ETF | [`0x75742c18BC1f1C5c5f448f4C9D9C6F66dafAAa38`](https://robinhoodchain.blockscout.com/token/0x75742c18BC1f1C5c5f448f4C9D9C6F66dafAAa38) |
| SPCX | Space Exploration Technologies Corp. Class A Common Stock | [`0x4a0E65A3EcceC6dBe60AE065F2e7bb85Fae35eEa`](https://robinhoodchain.blockscout.com/token/0x4a0E65A3EcceC6dBe60AE065F2e7bb85Fae35eEa) |
| SPY | SPDR S&P 500 ETF Trust | [`0x117cc2133c37B721F49dE2A7a74833232B3B4C0C`](https://robinhoodchain.blockscout.com/token/0x117cc2133c37B721F49dE2A7a74833232B3B4C0C) |
| TSLA | Tesla | [`0x322F0929c4625eD5bAd873c95208D54E1c003b2d`](https://robinhoodchain.blockscout.com/token/0x322F0929c4625eD5bAd873c95208D54E1c003b2d) |
| TSM | Taiwan Semiconductor Manufacturing | [`0x58FfE4a942d3885bAa22D7520691F611EF09e7AA`](https://robinhoodchain.blockscout.com/token/0x58FfE4a942d3885bAa22D7520691F611EF09e7AA) |
| TTEQ | T. Rowe Price Exchange-Traded Funds, Inc. T. Rowe Price Technology ETF | [`0x80E10255A83B257F5A8674D363F547842aa53b8e`](https://robinhoodchain.blockscout.com/token/0x80E10255A83B257F5A8674D363F547842aa53b8e) |
| TTWO | Take-Two Interactive Software | [`0x5e81213613b6B86EaB4c6c50d718d34359459786`](https://robinhoodchain.blockscout.com/token/0x5e81213613b6B86EaB4c6c50d718d34359459786) |
| UBER | Uber | [`0xbd335Aa5A1693F0121A5c0Ef18A080E9958DA78b`](https://robinhoodchain.blockscout.com/token/0xbd335Aa5A1693F0121A5c0Ef18A080E9958DA78b) |
| UPS | UPS | [`0xf23250dac154D05Bb671CB0d0eBEf3c635c79CE2`](https://robinhoodchain.blockscout.com/token/0xf23250dac154D05Bb671CB0d0eBEf3c635c79CE2) |
| USAR | USA Rare Earth | [`0xd917B029C761D264c6A312BBbcDA868658eF86a6`](https://robinhoodchain.blockscout.com/token/0xd917B029C761D264c6A312BBbcDA868658eF86a6) |
| USO | United States Oil Fund | [`0xa30FA36Db767ad9eD3f7a60fC79526fB4d56D344`](https://robinhoodchain.blockscout.com/token/0xa30FA36Db767ad9eD3f7a60fC79526fB4d56D344) |
| V | Visa | [`0x9BFF87700337babF5099e99F322F888DafB1d551`](https://robinhoodchain.blockscout.com/token/0x9BFF87700337babF5099e99F322F888DafB1d551) |
| VTI | Vanguard Morningstar Total Stock Market ETF | [`0x0594134DF3f171a354D9C85eBD65b7A6148F6D09`](https://robinhoodchain.blockscout.com/token/0x0594134DF3f171a354D9C85eBD65b7A6148F6D09) |
| WULF | TeraWulf | [`0x348Be1A8663f15edDe5CDf8A96BB69078f7aB6Fd`](https://robinhoodchain.blockscout.com/token/0x348Be1A8663f15edDe5CDf8A96BB69078f7aB6Fd) |
| XOM | ExxonMobil Holdings Corporation | [`0xf9B46d3D1B22199D4D1025a9cEDB540A33F1a2d5`](https://robinhoodchain.blockscout.com/token/0xf9B46d3D1B22199D4D1025a9cEDB540A33F1a2d5) |

Related tokens on Robinhood Chain:

| Symbol | Name | Contract | Decimals |
|---|---|---|---|
| USDG | Global Dollar | [`0x5fc5360D0400a0Fd4f2af552ADD042D716F1d168`](https://robinhoodchain.blockscout.com/token/0x5fc5360D0400a0Fd4f2af552ADD042D716F1d168) | 6 |
| TGRD | TensorGrid | [`0x9aa68a205954083361669187e79809b459658c14`](https://robinhoodchain.blockscout.com/token/0x9aa68a205954083361669187e79809b459658c14) | 18 |

## More

- [Pay with Raeto Settle](https://docs.tensorgrid.run/#pay-raeto) in the TensorGrid docs
- [API reference](../../docs/api-reference.md)
- [All examples](../README.md)
