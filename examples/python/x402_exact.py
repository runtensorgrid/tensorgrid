# x402 "exact" client: sign a Permit2 USDC transfer on Elysium, no gas needed (our relayer submits it).
# Needs PRIVATE_KEY in your environment. The key stays on your machine and is never printed or sent.
# Signed payments are live. If the 402 ever does not list scheme "exact", this stops before signing:
# pay with x402_transfer.py or with credits instead.
# Setup: pip install -r examples/python/requirements.txt
# Run:   PRIVATE_KEY=0x... python3 examples/python/x402_exact.py
import base64, json, os, sys, requests
from eth_account import Account
from eth_account.messages import encode_typed_data
from web3 import Web3

HOST = os.environ.get("TENSORGRID_URL", "https://api.tensorgrid.run")
acct = Account.from_key(os.environ["PRIVATE_KEY"])  # your key stays on your machine
url = f"{HOST}/api/v1/x402/flux-schnell"

# 2. ask: 402; the "exact" entry carries the EIP-712 typed data to sign
ask = requests.post(url, json={"payer": acct.address, "prompt": "a GPU on a desk"})
if ask.status_code == 503:
    why = ask.json()
    print(f"503 {why.get('error')}: {why.get('message')}\nStopped before paying. Nothing was signed or sent.")
    sys.exit(0)
if ask.status_code != 402:
    sys.exit(f"expected 402, got {ask.status_code}: {ask.text}")
offer = next((a for a in ask.json()["accepts"] if a["scheme"] == "exact"), None)
if offer is None:
    print("Signed payments are not offered right now (see exact_status in the 402). Pay with x402_transfer.py or with credits. Nothing was signed.")
    sys.exit(0)
ints = lambda v: {k: ints(x) for k, x in v.items()} if isinstance(v, dict) else (int(v) if isinstance(v, str) and v.isdigit() else v)
sign = lambda td: Web3.to_hex(acct.sign_message(encode_typed_data(domain_data=td["domain"], message_types=td["types"], message_data=ints(td["message"]))).signature)

# 3. sign the Permit2 transfer (no gas for you: our relayer sends it on chain)
td = offer["extra"]["typed_data"]
payload = {"authorization": td["message"], "signature": sign(td), "quote_token": offer["extra"]["quote_token"]}
# first payment from this wallet: also sign the USDC permit for Permit2 (still no gas)
if offer["extra"].get("permit2612_needed"):
    p = offer["extra"]["typed_data_permit2612"]
    payload.update(permit2612=p["message"], permit2612_signature=sign(p))

# 4. retry with the signed authorization
payment = base64.b64encode(json.dumps({"x402Version": 1, "scheme": "exact", "network": offer["network"], "payload": payload}).encode()).decode()
run = requests.post(url, json={}, headers={"X-PAYMENT": payment, "Idempotency-Key": f"run-{offer['extra']['quote_id']}"})
job = run.json()
if not run.ok:
    # For example 402 insufficient_token_balance: the wallet does not hold the quoted USDC. Nothing was charged.
    sys.exit(f"{run.status_code} {job.get('error')}: {job.get('message')}")
settled = run.headers.get("x-payment-response")
print(run.status_code, job.get("status"), job.get("job_id"), settled and json.loads(base64.b64decode(settled))["transaction"], (job.get("receipt") or {}).get("leaf"))
