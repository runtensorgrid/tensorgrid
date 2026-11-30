#!/bin/sh
# x402 "exact" client: sign a Permit2 USDC transfer on Elysium, no gas needed. Needs Foundry cast, curl and jq. PRIVATE_KEY stays on your machine.
# Signed payments are live. If the 402 ever does not list scheme "exact", this stops at step 2 with nothing signed.
HOST="${TENSORGRID_URL:-https://api.tensorgrid.run}"
PAYER=$(cast wallet address --private-key "$PRIVATE_KEY")   # your key stays on your machine

# 2. ask: 402; the "exact" entry carries the EIP-712 typed data to sign
ASK=$(curl -s -X POST "$HOST/api/v1/x402/flux-schnell" -H "content-type: application/json" \
  -d "{\"payer\":\"$PAYER\",\"prompt\":\"a GPU on a desk\"}")
OFFER=$(echo "$ASK" | jq '.accepts[]? | select(.scheme=="exact")')
[ -n "$OFFER" ] || { echo "Signed payments are not offered right now (see exact_status in the 402). Pay with x402-transfer.sh or with credits. Nothing was signed."; exit 0; }

# 3. sign the Permit2 transfer (no gas: our relayer sends it)
echo "$OFFER" | jq '.extra.typed_data | .types.EIP712Domain=[{name:"name",type:"string"},{name:"chainId",type:"uint256"},{name:"verifyingContract",type:"address"}]' > typed.json
SIG=$(cast wallet sign --data --from-file typed.json --private-key "$PRIVATE_KEY")
# first payment from this wallet: also sign the USDC permit for Permit2 (still no gas)
PERMIT='{}'
if [ "$(echo "$OFFER" | jq -r .extra.permit2612_needed)" = "true" ]; then
  echo "$OFFER" | jq '.extra.typed_data_permit2612 | del(.note) | .types.EIP712Domain=[{name:"name",type:"string"},{name:"version",type:"string"},{name:"chainId",type:"uint256"},{name:"verifyingContract",type:"address"}]' > permit.json
  PSIG=$(cast wallet sign --data --from-file permit.json --private-key "$PRIVATE_KEY")
  PERMIT=$(jq -c --arg s "$PSIG" '{permit2612:.message, permit2612_signature:$s}' permit.json)
fi

# 4. retry with the signed authorization
PAYMENT=$(jq -nc --argjson auth "$(echo "$OFFER" | jq .extra.typed_data.message)" --arg sig "$SIG" --argjson permit "$PERMIT" \
  --arg qt "$(echo "$OFFER" | jq -r .extra.quote_token)" --arg net "$(echo "$OFFER" | jq -r .network)" \
  '{x402Version:1,scheme:"exact",network:$net,payload:({authorization:$auth,signature:$sig,quote_token:$qt} + $permit)}' | base64 | tr -d '\n')
curl -s -X POST "$HOST/api/v1/x402/flux-schnell" -H "content-type: application/json" \
  -H "X-PAYMENT: $PAYMENT" -H "Idempotency-Key: run-$(echo "$OFFER" | jq -r .extra.quote_id)" -d '{}' | jq -c 'if .error then {error, message} else {status, job_id, payment_tx, receipt} end'
