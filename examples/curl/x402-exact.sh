#!/bin/sh
# x402 "exact" client: sign an EIP-3009 USDG TransferWithAuthorization on Robinhood Chain, no gas needed. Needs Foundry cast, curl and jq. PRIVATE_KEY stays on your machine.
# Signed payments are offered when the 402 lists scheme "exact". If it does not, this stops at step 2 with nothing signed.
HOST="${TENSORGRID_URL:-https://api.tensorgrid.run}"
PAYER=$(cast wallet address --private-key "$PRIVATE_KEY")   # your key stays on your machine

# 2. ask: 402; the "exact" entry carries the EIP-712 typed data to sign
ASK=$(curl -s -X POST "$HOST/api/v1/x402/flux-schnell" -H "content-type: application/json" \
  -d "{\"payer\":\"$PAYER\",\"prompt\":\"a GPU on a desk\"}")
OFFER=$(echo "$ASK" | jq '.accepts[]? | select(.scheme=="exact")')
[ -n "$OFFER" ] || { echo "Signed payments are not offered right now (see exact_status in the 402). Pay with x402-transfer.sh or with credits. Nothing was signed."; exit 0; }

# 3. sign the EIP-3009 TransferWithAuthorization (no gas: our relayer sends it)
echo "$OFFER" | jq '.extra.typed_data | .types.EIP712Domain=[{name:"name",type:"string"},{name:"version",type:"string"},{name:"chainId",type:"uint256"},{name:"verifyingContract",type:"address"}]' > typed.json
SIG=$(cast wallet sign --data --from-file typed.json --private-key "$PRIVATE_KEY")

# 4. retry with the signed authorization
PAYMENT=$(jq -nc --argjson auth "$(echo "$OFFER" | jq .extra.typed_data.message)" --arg sig "$SIG" \
  --arg qt "$(echo "$OFFER" | jq -r .extra.quote_token)" --arg net "$(echo "$OFFER" | jq -r .network)" \
  '{x402Version:1,scheme:"exact",network:$net,payload:{authorization:$auth,signature:$sig,quote_token:$qt}}' | base64 | tr -d '\n')
curl -s -X POST "$HOST/api/v1/x402/flux-schnell" -H "content-type: application/json" \
  -H "X-PAYMENT: $PAYMENT" -H "Idempotency-Key: run-$(echo "$OFFER" | jq -r .extra.quote_id)" -d '{}' | jq -c 'if .error then {error, message} else {status, job_id, payment_tx, receipt} end'
