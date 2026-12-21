# Hourbox: prepaid GPU time as a token

An Hourbox is prepaid GPU time on TensorGrid, held as a token on Robinhood Chain (chain 4663). One token covers one GPU type, a number of minutes and a locked rate: the most it pays per hour. Hold it, send it to any wallet, and redeem it on TensorGrid for a GPU rental.

It is prepaid GPU time for compute on TensorGrid.

- Token: Hourbox (HBOX), ERC-721, one token per purchase. Contract on Robinhood Chain: [0x05bbb815c11eef631aa27bd11ecebffa36f363cf](https://robinhoodchain.blockscout.com/address/0x05bbb815c11eef631aa27bd11ecebffa36f363cf).
- Contract on Robinhood Chain: `GET /api/v1/hourbox` (`token.contract`).
- Paid in USDG, from credits or with x402.

## How it works

1. **Quote.** `POST /api/v1/hourbox/quote` with `gpu` (a name from the live list, for example `RTX A4000`) and `minutes`. TensorGrid reads the live offers across the clouds it compares and locks the lowest rate for that GPU type right now. The price is that rate times the minutes. A quote is valid for 5 minutes.
2. **Buy.** `POST /api/v1/hourbox/buy` with `quote_id` and `to` (the wallet that gets the token).
   - From credits: send it with a session or an API key. The amount is held, the token is minted, then the amount is charged. If the mint does not happen, nothing is charged.
   - With x402: send `quote_id`, `payer` and `to`. The `402` gives the exact amount and `typed_data` (EIP-3009). Sign it with the payer wallet and call again with the payment in `X-PAYMENT` (v1) or `PAYMENT-SIGNATURE` (v2). A payment that does not match the quote (amount, pay to, signature) is refused and nothing is charged.
3. **Hold or send.** It is a normal ERC-721 token. `GET /api/v1/hourbox/wallet/{address}` lists the tokens a wallet holds right now.
4. **Redeem.** Two steps, from the account that should get the GPU (session or API key):
   - `POST /api/v1/account/hourbox/redeem/start` with `token_id`, `mode` (`gpu` or `credits`) and, for `gpu`, your `ssh_public_key`. Every check runs here, before anything is used. You get `typed_data` (EIP-712 `Redeem`).
   - The wallet that holds the token signs it. `POST /api/v1/account/hourbox/redeem` with `ticket_id` and `signature`. TensorGrid sends it on chain and pays the gas. The token is used up.

For `mode: gpu`, a Strike order for that GPU type starts at once, with the locked rate as its max. You pay the live rate per second from the moment the GPU is ready, never above the locked rate. When the rental ends, the unused balance is returned to credits. Follow it with `GET /api/v1/account/gpu/bids/{bid_id}`.

For `mode: credits`, the token's value goes to your credits.

## Rules

- **Locked rate.** The token pays at most the rate locked at purchase. If the live rate is lower when you redeem, you pay the lower rate and the rest is returned to credits.
- **No offer at the locked rate.** If no offer at or under the locked rate is live when you redeem, the answer is `409 no_offer_at_locked_price`. Nothing is used and the token stays as it is. Try again later, or move its value to credits.
- **Redeem-by date.** A token can start a GPU for 30 days after purchase (`redeem_for_gpu_before`). After that, `mode: gpu` answers `410 token_expired`, and `mode: credits` still works.
- **Only the holder.** Only the wallet that holds the token at that moment can redeem it. A signature from any other wallet is refused (`403 not_holder`) and nothing is used.
- **Once.** A token can be redeemed once. The contract uses it up, so a second redeem is refused (`409 already_redeemed`).
- **Credits from a token.** They work for runs and GPUs on TensorGrid and can't be withdrawn.
- **Same GPU limits.** A GPU redeem follows the normal rental limits: one running GPU per account, the minutes range and the GPU slots. If one of these blocks it, the answer says so before anything is used.

## Receipts

- **Buy.** The mint transaction carries the hash of the buy receipt fields in its `Minted` event (`buyRef`). Check a hash with `GET /api/v1/hourbox/receipts/{hash}`: the stored fields, the hash computed again, and the mint transaction.
- **Redeem.** The redeem transaction is the receipt: its `Redeemed` event names the token, the holder and the redeem reference.
- **GPU.** The Strike fill and settlement get their own receipts, the same as any Strike.

## Errors

| Error | When |
|---|---|
| `400 bad_gpu`, `bad_minutes`, `bad_quote_id`, `bad_to`, `payer_required` | The request is not valid. Nothing was charged |
| `402 payment_invalid` | The x402 payment does not match the quote (`reason`: `amount_too_low`, `amount_not_exact`, `wrong_pay_to`, `invalid_signature`, ...). Nothing was charged |
| `402 insufficient_credits` | The balance does not cover the price |
| `403 not_holder` | The signature is not from the wallet that holds the token now. Nothing was used |
| `409 no_offer_now` | The GPU type has no live offer, so there is no rate to lock |
| `409 no_offer_at_locked_price` | No offer at or under the locked rate is live. Nothing was used |
| `409 already_redeemed` | The token was already redeemed |
| `409 rental_running` | The account already has a GPU running. Nothing was used |
| `410 quote_expired`, `ticket_expired`, `token_expired` | The quote, the signing step or the token's redeem-by date ran out |
| `503 gpu_hours_paused` | Hourbox is paused. Nothing was charged |

## MCP tools

| Tool | What it does |
|---|---|
| `quote_hourbox` | Lock the live lowest rate for a GPU type and minutes |
| `buy_hourbox` | Buy the quoted token from credits, or with x402 (the payer wallet signs) |
| `get_hourbox` | One token: GPU, minutes, locked rate, holder, status and receipts |
| `list_hourboxes` | Tokens a wallet holds right now |
| `start_hourbox_redeem` | Checks before anything is used, then typed_data for the holder to sign |
| `redeem_hourbox` | Send the holder's signature: the token is used up and the GPU order starts |
