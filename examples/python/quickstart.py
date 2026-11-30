"""Read-only tour of the TensorGrid API. No wallet, no key, no money moves.

Python 3.8 or newer, standard library only. Run: python3 examples/python/quickstart.py
"""
import json
import os
import urllib.error
import urllib.request

B = os.environ.get("TENSORGRID_URL", "https://api.tensorgrid.run").rstrip("/")


def call(method, path, body=None):
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(B + path, data=data, method=method,
                                 headers={"content-type": "application/json",
                                          "user-agent": "tensorgrid-example/1"})
    try:
        with urllib.request.urlopen(req, timeout=30) as res:
            return json.load(res)
    except urllib.error.HTTPError as e:
        err = json.load(e)
        raise SystemExit(f"{method} {path} -> {e.code} {err.get('error')}: {err.get('message')}")


status = call("GET", "/api/v1/status")
print("status:", {"ok": status["ok"], "version": status["version"],
                  "ai_outputs": status["components"]["output"]["status"]})

h100 = call("GET", "/api/v1/gpus?q=h100&limit=1")["gpus"][0]
print("H100 per GPU-hour:", {k: h100[k] for k in ("week", "min", "median", "max", "providers")})

models = call("GET", "/api/v1/models")["models"]
print("models:", len(models))

price = call("POST", "/api/v1/price", {"model": "flux-schnell"})
print("price preview:", price["amount_usdc"], "USDG for", price["summary"])

quote = call("POST", "/api/v1/quote", {
    "model": "flux-schnell",
    "prompt": "a red cube on a desk",
    "payer": "0x1111111111111111111111111111111111111111",
})["quote"]
print("quote:", {"id": quote["id"], "status": quote["status"], "amount_usdc": quote["amount_usdc"]})
