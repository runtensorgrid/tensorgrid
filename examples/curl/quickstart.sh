#!/bin/sh
# Read-only tour of the TensorGrid API. No wallet, no key, no money moves.
# Needs curl and jq.
set -eu
B="${TENSORGRID_URL:-https://api.tensorgrid.run}"

echo "1. Which parts are live right now"
curl -s "$B/api/v1/status" | jq -c '{ok, version, mode, ai_outputs: .components.output.status}'

echo "2. H100 hourly price range across clouds (weekly market price data, CC BY 4.0)"
curl -s "$B/api/v1/gpus?q=h100&limit=1" | jq -c '.gpus[0] | {gpu, week, min, median, max, providers}'

echo "3. The lowest priced live on-demand GPU offer (listing only)"
curl -s "$B/api/v1/gpu/offers?limit=1" | jq -c '.offers[0] | {gpu, num_gpus, cloud, hourly_usd}'

echo "4. Model catalog"
curl -s "$B/api/v1/models" | jq -c '{models: (.models | length), image_models: [.models[] | select(.category=="image") | .id]}'

echo "5. Exact price for one FLUX image, no wallet needed"
curl -s -X POST "$B/api/v1/price" -H 'content-type: application/json' \
  -d '{"model":"flux-schnell"}' | jq -c '{amount_usdc, unit, quantity, summary}'

echo "6. A quote for a payer address (no payment is asked for, no spend cap is touched)"
curl -s -X POST "$B/api/v1/quote" -H 'content-type: application/json' \
  -d '{"model":"flux-schnell","prompt":"a red cube on a desk","payer":"0x1111111111111111111111111111111111111111"}' \
  | jq -c '.quote | {id, status, amount_usdc, expires_at}'
