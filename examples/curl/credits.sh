#!/bin/sh
# Pay from prepaid credits with a TensorGrid API key. No wallet in this script.
# Create a key in the app (Account, API keys) after adding credits, then:
#   TENSORGRID_API_KEY=tgk_... sh examples/curl/credits.sh
# Spends 0.0033 USDG of credits (one FLUX image). Needs curl and jq.
set -eu
B="${TENSORGRID_URL:-https://api.tensorgrid.run}"
: "${TENSORGRID_API_KEY:?set TENSORGRID_API_KEY to your tgk_ key}"
AUTH="authorization: Bearer $TENSORGRID_API_KEY"

echo "1. Balance"
curl -s "$B/api/v1/account" -H "$AUTH" | jq -c '{available: .balance.available_usdc, held: .balance.held_usdc}'

echo "2. Run one image, paid from credits (the same idempotency key never runs twice)"
curl -s "$B/api/v1/account/runs" -H "$AUTH" -H 'content-type: application/json' \
  -H "idempotency-key: credits-example-$(date +%s)" \
  -d '{"model":"flux-schnell","prompt":"a red cube on a white table"}' \
  | jq -c '{job_id, status, payment, output, receipt: .receipt.leaf}'

echo "3. Latest ledger entries"
curl -s "$B/api/v1/account/ledger" -H "$AUTH" | jq -c '.entries[:3][] | {type, amount_usdc, ref}'
