#!/bin/sh
# x402 "usdc-transfer" client. Needs Foundry cast, curl and jq. PRIVATE_KEY stays on your machine.
# Pays real USDC on Elysium, plus a little HYPE for gas (paid runs are operational on the public host). Check the quoted amount first.
HOST="${TENSORGRID_URL:-https://api.tensorgrid.run}"
RPC="${RPC_URL:-https://rpc.elysium.kinetiq.xyz}"
PAYER=$(cast wallet address --private-key "$PRIVATE_KEY")   # your key stays on your machine

# 2. ask: 402 with the exact price (403 if the spend cap says no; nothing is charged)
ASK=$(curl -s -X POST "$HOST/api/v1/x402/flux-schnell" -H "content-type: application/json" \
  -d "{\"payer\":\"$PAYER\",\"prompt\":\"a GPU on a desk\"}")
REQ=$(echo "$ASK" | jq '.accepts[]? | select(.scheme=="usdc-transfer")')
[ -n "$REQ" ] || { echo "no 402 payment offer, nothing sent: $ASK"; exit 1; }

# 3. pay exactly maxAmountRequired USDC to payTo (Foundry's cast)
TX=$(cast send "$(echo "$REQ" | jq -r .asset)" "transfer(address,uint256)" \
  "$(echo "$REQ" | jq -r .payTo)" "$(echo "$REQ" | jq -r .maxAmountRequired)" \
  --rpc-url "$RPC" --private-key "$PRIVATE_KEY" --json | jq -r .transactionHash)
[ -n "$TX" ] && [ "$TX" != "null" ] || { echo "The USDC transfer was not sent (check the USDC and HYPE balance of $PAYER)."; exit 1; }

# 4. retry with proof of payment
PAYMENT=$(jq -nc --arg tx "$TX" --arg qt "$(echo "$REQ" | jq -r .extra.quote_token)" \
  '{x402Version:1,scheme:"usdc-transfer",network:"eip155:99901",payload:{tx_hash:$tx,quote_token:$qt}}' | base64 | tr -d '\n')
curl -s -X POST "$HOST/api/v1/x402/flux-schnell" -H "content-type: application/json" \
  -H "X-PAYMENT: $PAYMENT" -H "Idempotency-Key: run-$TX" -d '{}' | jq -c '{status, job_id, payment_tx, receipt}'
