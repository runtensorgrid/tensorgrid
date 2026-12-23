# QPU compare, hybrid jobs and post-quantum receipts

Added in 0.23.0 and live on the hosted TensorGrid service. On a self-hosted server it has its own flag (`TENSORGRID_QPU_PACK=1`); while that flag is off, these routes answer `503 qpu_pack_paused`. Three parts:

1. **QPU compare and quote.** See which quantum devices exist, how long one job would take, and our price for it, before anything runs. Read only.
2. **Hybrid GPU plus quantum job.** One job, one payment, one receipt: a quantum step makes the seed of an image made on GPUs. By default the quantum step runs on the QGrid quantum simulator, and every answer and receipt says so.
3. **Post-quantum receipt signatures.** New receipts are also signed with ML-DSA-65 (NIST FIPS 204), next to the keccak256 hash that is anchored on Robinhood Chain.

Prices and device facts below were checked on 7 December 2026 against the official pages listed with each device. A number we could not check is `null` in the API and "unknown" here.

## QPU compare

### `GET /api/v1/qpu/devices`

Public, read only. Returns every device we know, with its sources and an example estimate for 1 circuit of 1,024 shots.

| Device | Provider | Kind | Qubits | How it is billed | TensorGrid runs it |
|---|---|---|---|---|---|
| `tensorgrid-simulator` | TensorGrid | quantum simulation (statevector, up to 8 qubits) | 8 | flat price per job, by tool | Yes |
| `ibm_fez` | IBM Quantum | hardware, Heron r2 | 156 | per second of QPU time | Yes, when hardware is configured on the host |
| `ibm_kingston`, `ibm_marrakesh` | IBM Quantum | hardware, Heron r2 | 156 | per second of QPU time | Known, not pinned (the adapter may pick any operational IBM device) |
| `ibm_boston`, `ibm_pittsburgh`, `ibm_aachen` | IBM Quantum | hardware, Heron r3 | 156 | per second of QPU time | Known, not pinned |
| `rigetti-cepheus` | Amazon Braket | hardware | unknown | per task plus per shot | No, comparison only |
| `iqm-garnet` | Amazon Braket | hardware | unknown | per task plus per shot | No, comparison only |
| `iqm-emerald` | Amazon Braket | hardware | unknown | per task plus per shot | No, comparison only |
| `quera-aquila` | Amazon Braket | hardware (analog) | unknown | per task plus per shot | No, comparison only |
| `aqt-ibex-q1` | Amazon Braket | hardware | unknown | per task plus per shot | No, comparison only |
| `ionq-forte` | Amazon Braket | hardware | unknown | per task plus per shot | No, comparison only |

Sources: IBM pricing at https://www.ibm.com/quantum/products, IBM run time formula at https://quantum.cloud.ibm.com/docs/en/ibm-quantum-compute/estimate-job-run-time, IBM processor types at https://quantum.cloud.ibm.com/docs/en/guides/processor-types, Amazon Braket pricing at https://aws.amazon.com/braket/pricing/. Each device in the answer carries its own `sources`.

Provider list rates are not repeated here or in the API answer; each device links its own pricing page.

### `POST /api/v1/qpu/quote`

Public, read only. Nothing is submitted to any provider and nothing is charged.

| Field | Default | Meaning |
|---|---|---|
| `device` | required | A device id from the list above |
| `shots` | `1024` | Shots per circuit (1 to 100,000) |
| `circuits` | `1` | Circuits in the job (1 to 1,000) |
| `qubits` | (none) | Qubits the circuit uses. Over the device size answers `400 too_many_qubits` |
| `gates` | (none) | Gate count, used only to check our own limits |

How the estimate works:

- **IBM:** IBM's quick formula, `2 + 0.00035 x (circuits x shots)` seconds. It leaves out advanced error mitigation and a custom `rep_delay`, which take longer. IBM bills the real QPU time it measures, so the real time can differ.
- **Amazon Braket:** billed per task plus per shot (comparison only, TensorGrid does not run jobs there). Seconds are `null` (Braket bills per task and shot, not per second).
- **Simulator:** our flat per-job price.

`our_price` is the price TensorGrid charges where it runs the job, inside our limits: up to 8 qubits, 64 gates, 1,024 shots and 1 circuit per job. On our simulator it is a flat price per job. On IBM hardware it is priced at 1.76 USDG per second of QPU time, for the estimated QPU seconds of the job; the quote is the most you pay, after the run you pay only for the QPU seconds actually used, and the unused balance goes back to your TensorGrid credits. Outside the limits, or on a device we do not run, `our_price` is `null` and `not_offered_reason` says why.

```bash
curl -s -X POST "$B/api/v1/qpu/quote" -H 'content-type: application/json' \
  -d '{"device":"ibm_fez","shots":1024,"qubits":2,"gates":3}'
```

```json
{
  "device": "ibm_fez",
  "provider": "IBM Quantum",
  "kind": "hardware",
  "label": "real hardware",
  "job": {
    "shots": 1024,
    "circuits": 1,
    "qubits": 2,
    "gates": 3,
    "executions": 1024
  },
  "estimate": {
    "seconds": 2.3584,
    "how": "IBM quick formula 2 + 0.00035 x 1024 = 2.3584 s. Without advanced error mitigation or a custom rep_delay. The provider list rate is on the linked pages.",
    "sources": [
      "https://www.ibm.com/quantum/products",
      "https://quantum.cloud.ibm.com/docs/en/ibm-quantum-compute/estimate-job-run-time"
    ]
  },
  "our_price": {
    "model": "qgrid-qpu",
    "billing": "per_qpu_second",
    "usdg_per_qpu_second": 1.76,
    "quoted_seconds": 2.359,
    "amount": "4151840",
    "amount_usdg": "4.15184",
    "max_usdg": "4.15184",
    "flat": false,
    "available_on_this_host": false,
    "quantum": "real hardware",
    "note": "Priced at 1.76 USDG per second of QPU time, for the estimated 2.359 QPU seconds of this job. The quote is the most you can pay. After the run you pay only for the QPU seconds actually used, and the unused balance goes back to your TensorGrid credits."
  },
  "checked": "2026-12-07",
  "note": "Estimate only. Nothing was submitted or charged."
}
```

`available_on_this_host` is `false` when the host has no IBM key.

Errors: `400 unknown_device`, `400 bad_number` (with `field`), `400 too_many_qubits`.

MCP: `list_qpu_devices`, `quote_qpu_job`.

## Hybrid GPU plus quantum job

### What it does

1. A quantum step puts 8 qubits in superposition (a Hadamard on each) and measures them 4 times: 32 bits.
2. The 32 bits, in shot order, become an unsigned 32-bit integer: the image seed.
3. One FLUX.1 [schnell] image is made on GPU servers with that seed and your prompt.
4. One receipt covers both steps.

| Model | Quantum step | Price per job | State |
|---|---|---|---|
| `qgrid-hybrid-image` | QGrid quantum simulator (our statevector simulator) | 0.0055 USDG | On by default |
| `qgrid-hybrid-image-hw` | IBM Quantum hardware | 4.1613 USDG | On when the host sets `TENSORGRID_HYBRID_HARDWARE=1` and has an IBM key |

Both models are API and MCP only; they are not in the public model count.

While the hardware version is off, every call to it (quote, inputs, x402, credits) answers `503 hybrid_hardware_off` before any quote or payment. There is no silent fallback: a hardware job is never quietly run on the simulator.

### Which one ran

Every answer, job and receipt carries `hybrid`:

```json
"hybrid": {
  "v": 1,
  "quantum": "simulation",
  "quantum_label": "QGrid quantum simulator",
  "quantum_backend": "simulator",
  "bits": "10110010011100011010001101011100",
  "seed": 2993790812,
  "gpu_model": "flux-schnell"
}
```

`quantum` is `simulation` or `hardware`. For hardware, `quantum_backend` is the IBM device that ran it and `quantum_label` is "real quantum hardware". The receipt hash commits to `v`, `quantum`, `quantum_backend`, `bits`, `seed` and `gpu_model`, so the label cannot be changed after the fact.

### Run it

```bash
# x402: the first call answers 402 with the price; sign and resend
curl -s -X POST "$B/api/v1/x402/qgrid-hybrid-image" -H 'content-type: application/json' \
  -d '{"payer":"0xYourWallet","prompt":"a lighthouse at dawn, watercolor"}'

# credits, with an API key
curl -s -X POST "$B/api/v1/account/runs" -H "Authorization: Bearer $TG_KEY" -H 'content-type: application/json' \
  -d '{"model":"qgrid-hybrid-image","prompt":"a lighthouse at dawn, watercolor"}'
```

If the image step fails after payment, the full amount goes back to your TensorGrid credits (as for every model) and no receipt is written. A hardware hybrid job starts `queued` like other IBM jobs; poll `GET /api/v1/jobs/{job_id}`.

`GET /api/v1/hybrid` describes both versions, their prices, and whether each is available on this host. MCP: `run_hybrid_job` (`quantum`: `simulation` by default, or `hardware`).

## Post-quantum receipt signatures

Every receipt has a `leaf`: the keccak256 hash of its fields, written to Robinhood Chain. From 0.23.0 TensorGrid also signs that leaf with **ML-DSA-65** (NIST FIPS 204, security category 3).

| | |
|---|---|
| Message | UTF-8 bytes of `tensorgrid-receipt-v1:` followed by the leaf (`0x` and 64 lowercase hex characters) |
| Context | empty |
| Signature | 3,309 bytes, base64 in `receipt.pq.signature` |
| Public key | 1,952 bytes, base64, from `GET /api/v1/receipts/pq-key` |
| Key id | `mldsa65-` and the first 16 hex characters of SHA-256 of the public key |

The signature is stored with the receipt, outside the hash. The hash rules did not change, and the signature itself is not written on chain.

### `GET /api/v1/receipts/pq-key`

```json
{ "enabled": true, "alg": "ML-DSA-65", "standard": "FIPS 204 (ML-DSA), parameter set ML-DSA-65", "key_id": "mldsa65-...", "public_key": "base64...", "public_key_encoding": "base64", "public_key_sha256": "...", "message": "UTF-8 bytes of \"tensorgrid-receipt-v1:\" followed by the receipt hash (0x and 64 lowercase hex), empty ML-DSA context", "verify": "POST /api/v1/receipts/verify with { leaf, signature } (or check it offline with any FIPS 204 library).", "note_old_receipts": "..." }
```

When the host has no signing key the answer is `{ "enabled": false, ... }` with no key.

### `POST /api/v1/receipts/verify`

Body `{ "leaf": "0x...", "signature": "base64...", "public_key": "base64..." }`. `public_key` is optional; without it the host's own key is used. With only `leaf`, the host looks up the stored signature for that receipt.

With `signature`: the answer has `valid` (true or false, with `reason` when false), `alg`, `key_id`, `key_source` (`sent` or `this host`) and `message_signed`. It is pure math and stores nothing.

With only `leaf`: the answer has `leaf_matches`, `pq_signature`, `pq_check` (`valid`, `invalid`, `not_signed`, `other_key` or `unverifiable_here`) and the anchor. Unknown leaf: `404 not_found`.

Errors: `400 bad_leaf`, `400 bad_signature`, `400 public_key_required` (when the host has no key and none was sent).

### Also on the existing routes

`GET /api/v1/receipts/verify/{leaf}` and `GET /api/v1/receipts/{job_id}` now return `pq_signature` and `pq_check`.

### Older receipts

Receipts made before 0.23.0 have no ML-DSA signature: `pq_check` is `not_signed`. Their hash and their on-chain anchor verify exactly as before.

### Check it yourself

```js
import { ml_dsa65 } from "@noble/post-quantum/ml-dsa.js";
const key = await (await fetch(`${B}/api/v1/receipts/pq-key`)).json();
const msg = new TextEncoder().encode("tensorgrid-receipt-v1:" + receipt.leaf.toLowerCase());
const ok = ml_dsa65.verify(Buffer.from(receipt.pq.signature, "base64"), msg, Buffer.from(key.public_key, "base64"));
```

MCP: `verify_receipt`.

## Next: quantum simulation on rented GPUs

Not built in 0.20.0. The plan is to run larger quantum simulations (more than our 8-qubit statevector limit) on a GPU rented through TensorGrid, with a GPU simulator such as Qiskit Aer GPU or NVIDIA CUDA-Q. It needs a real GPU rental per job, an image with those libraries, and a tested price per job, so it is listed as next and nothing about it is live.
