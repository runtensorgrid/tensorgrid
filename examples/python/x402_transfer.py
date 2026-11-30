# x402 "usdg-transfer" client: ask for the price, pay with a normal USDG transfer on Robinhood Chain, retry with the tx hash.
# Needs PRIVATE_KEY in your environment. The key stays on your machine and is never printed or sent.
# Paid runs are operational on the public host: this spends real USDG on Robinhood Chain (plus a little ETH for gas). Check the quoted amount first.
# Setup: pip install -r examples/python/requirements.txt
# Run:   PRIVATE_KEY=0x... python3 examples/python/x402_transfer.py
import base64, json, os, sys, time, requests
from eth_account import Account
from web3 import Web3

HOST = os.environ.get("TENSORGRID_URL", "https://api.tensorgrid.run")
RPC = os.environ.get("RPC_URL", "https://rpc.mainnet.chain.robinhood.com")
acct = Account.from_key(os.environ["PRIVATE_KEY"])  # your key stays on your machine
w3 = Web3(Web3.HTTPProvider(RPC))
url = f"{HOST}/api/v1/x402/flux-schnell"
body = {"payer": acct.address, "prompt": "a GPU on a desk"}

# 2. ask: 402 with the exact price (403 if the spend cap says no; nothing is charged)
ask = requests.post(url, json=body)
if ask.status_code == 503:
    why = ask.json()
    print(f"503 {why.get('error')}: {why.get('message')}\nStopped before paying. Nothing was signed or sent.")
    sys.exit(0)
if ask.status_code != 402:
    sys.exit(f"expected 402, got {ask.status_code}: {ask.text}")
req = next(a for a in ask.json()["accepts"] if a["scheme"] == "usdg-transfer")

# 3. pay exactly maxAmountRequired USDG to payTo from the payer wallet
abi = [{"name": "transfer", "type": "function", "stateMutability": "nonpayable",
        "inputs": [{"name": "to", "type": "address"}, {"name": "value", "type": "uint256"}], "outputs": [{"type": "bool"}]}]
usdc = w3.eth.contract(address=Web3.to_checksum_address(req["asset"]), abi=abi)
tx = usdc.functions.transfer(Web3.to_checksum_address(req["payTo"]), int(req["maxAmountRequired"])).build_transaction(
    {"from": acct.address, "nonce": w3.eth.get_transaction_count(acct.address), "chainId": 4663})
tx_hash = Web3.to_hex(w3.eth.send_raw_transaction(acct.sign_transaction(tx).raw_transaction))

# 4. retry with proof; while the tx is not mined yet the answer says retryable
payment = base64.b64encode(json.dumps({"x402Version": 1, "scheme": "usdg-transfer", "network": "eip155:4663",
    "payload": {"tx_hash": tx_hash, "quote_token": req["extra"]["quote_token"]}}).encode()).decode()
for _ in range(20):
    run = requests.post(url, json={}, headers={"X-PAYMENT": payment, "Idempotency-Key": f"run-{tx_hash}"})
    job = run.json()
    if not job.get("retryable"):
        break
    time.sleep(3)
settled = run.headers.get("x-payment-response")
print(run.status_code, job.get("status"), job.get("job_id"), settled and json.loads(base64.b64decode(settled))["transaction"], (job.get("receipt") or {}).get("leaf"))
