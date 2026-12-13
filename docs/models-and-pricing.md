# Models and pricing

TensorGrid sells AI outputs at the model provider's list price, converted 1:1 to USDG, plus a 10% margin (`TENSORGRID_MARGIN_BPS`, 1000 on the public host). Every displayed price, quote and charge includes the margin. You always see the exact amount before you pay, and the amount you pay is the amount quoted.

The catalog is served at `GET /api/v1/models`. Prices were checked on **27 Nov 2026** against each model's public price and the provider's pricing page.

## How billing works

- **Unit prices.** Each model has a billing unit: an image, a megapixel, a second of video or audio, 1,000 characters, a minute of input audio, a generation, a text job (see Text models below), or a quantum flip (see Quantum below).
- **Round up.** Usage is rounded up to whole units, the same way the provider bills. A 1024 x 1024 FLUX image is 1 megapixel. Text to speech is billed per character, not per started 1,000: the price is the price per 1,000 characters times the characters sent, divided by 1,000, plus the margin. A 46 character request on Eleven Turbo v2.5 costs 0.05 x 46 / 1,000 = 0.0023 USD list, 0.00253 USDG with the 10% margin. The list price per 1,000 characters is the provider's own (fal.ai model pages, checked 13 Dec 2026: Turbo v2.5 0.05, Multilingual v2 0.10, Speech 2.8 Turbo 0.06), which states no minimum per request. Characters are counted as the text's length in UTF-16 code units, the way JavaScript counts a string, after trimming spaces at both ends: a letter, digit, space or punctuation mark is 1, most emoji are 2 and some joined emoji (for example a family emoji) more. The text can be 1 to 5,000 characters, and control characters such as NUL are refused.
- **Measured, not declared.** Speech to text is priced on the real length of the audio file, which TensorGrid downloads and measures before quoting (mp3, wav, m4a, ogg, flac or webm, up to 60 MB).
- **Optional extras are off.** Where a provider charges more for an optional feature (a background removal prompt, key terms in transcription, web search in image generation), TensorGrid does not send it, so the base price applies.
- **USDG.** 1 USDG is treated as 1 US dollar. Amounts in the API are base units with 6 decimals.

## Catalog

The table below shows list prices. What you pay is the list price plus the margin, rounded up to the next base unit: for example `flux-schnell` at 0.003 list is quoted at 0.0033 USDG for one square_hd image. `GET /api/v1/models` and every quote return the exact amounts.

| Model id | Name | Provider | Task | Required inputs | List price (USDG) | Example at list price |
|---|---|---|---|---|---|---|
| `flux-schnell` | FLUX.1 [schnell] | Black Forest Labs | Text to image | `prompt` | 0.003 per megapixel (every size is 1 MP or less, so 0.003 per image) | 0.003 for 1 image, square_hd |
| `z-image-turbo` | Z-Image Turbo | Tongyi-MAI | Text to image | `prompt` | 0.005 per megapixel (every size is 1 MP or less, so 0.005 per image) | 0.005 for 1 image, square_hd |
| `nano-banana` | Nano Banana | Google | Text to image | `prompt` | 0.0398 per image | 0.0398 for 1 image |
| `nano-banana-2` | Nano Banana 2 | Google | Text to image | `prompt` | 0.08 per image (1K) | 0.08 for 1 image |
| `nano-banana-pro` | Nano Banana Pro | Google | Text to image | `prompt` | 0.15 per image (1K) | 0.15 for 1 image |
| `nano-banana-edit` | Nano Banana Edit | Google | Image editing | `image_url`, `prompt` | 0.0398 per image | 0.0398 for 1 image |
| `flux-kontext-pro` | FLUX.1 Kontext [pro] | Black Forest Labs | Image editing | `image_url`, `prompt` | 0.04 per image | 0.04 for 1 image |
| `bria-remove-background` | Bria RMBG 2.0 | Bria | Background removal | `image_url` | 0.018 per image | 0.018 for 1 image |
| `recraft-crisp-upscale` | Recraft Crisp Upscale | Recraft | Upscaling | `image_url` | 0.004 per image | 0.004 for 1 image |
| `bria-increase-resolution` | Bria Increase Resolution | Bria | Upscaling | `image_url` | 0.04 per image | 0.04 for 1 image |
| `kling-2.5-turbo-pro-t2v` | Kling 2.5 Turbo Pro | Kling | Text to video | `prompt` | 0.07 per second | 0.35 for 5 s |
| `kling-2.5-turbo-pro-i2v` | Kling 2.5 Turbo Pro | Kling | Image to video | `image_url`, `prompt` | 0.07 per second | 0.35 for 5 s |
| `kling-2.5-turbo-std-i2v` | Kling 2.5 Turbo Standard | Kling | Image to video | `image_url`, `prompt` | 0.042 per second | 0.21 for 5 s |
| `elevenlabs-tts-turbo-v2.5` | ElevenLabs Turbo v2.5 | ElevenLabs | Text to speech | `text` | 0.05 per 1,000 characters | 0.05 for 1,000 characters, 0.00005 for 1 (billed per character) |
| `elevenlabs-tts-multilingual-v2` | ElevenLabs Multilingual v2 | ElevenLabs | Text to speech | `text` | 0.10 per 1,000 characters | 0.10 for 1,000 characters, 0.0001 for 1 (billed per character) |
| `minimax-speech-2.8-turbo` | MiniMax Speech 2.8 Turbo | MiniMax | Text to speech | `text` | 0.06 per 1,000 characters | 0.06 for 1,000 characters, 0.00006 for 1 (billed per character) |
| `elevenlabs-sound-effects-v2` | ElevenLabs Sound Effects v2 | ElevenLabs | Sound effects | `prompt` | 0.002 per second | 0.01 for 5 s |
| `ace-step-music` | ACE-Step | ACE Studio | Music | `prompt` | 0.0002 per second | 0.012 for 60 s |
| `elevenlabs-scribe-v2` | ElevenLabs Scribe v2 | ElevenLabs | Speech to text | `audio_url` | 0.008 per minute of audio | 0.008 for up to 60 s |
| `trellis-image-to-3d` | TRELLIS | Microsoft | Image to 3D | `image_url` | 0.02 per generation | 0.02 for 1 mesh |
| `qflip-hw` | QFlip on IBM Quantum | IBM Quantum | Fair draw between two options, on a real QPU | `option_a`, `option_b`, `shots` (optional) | 3.78 per job (estimate) | 3.78 for 1 job |
| `qgrid-qpu` | QGrid on real hardware | IBM Quantum | Run a Lab preset or OpenQASM 2 on a real QPU | preset or `qasm`, `shots` | 3.78 per job (estimate) | 3.78 for 1 job |
| `qgrid-qdraw-hw` | Hardware random draw | IBM Quantum | Measurement draw of 1 to 8 bits | `bits`, `shots` | 3.78 per job (estimate) | 3.78 for 1 job |
| `qgrid-optimize-hw` | Small MaxCut (QAOA-style demo) | IBM Quantum | 2 to 4 node cycle cut demo | `nodes`, `gamma`, `beta`, `shots` | 3.78 per job (estimate) | 3.78 for 1 job |
| `qgrid-energy-hw` | 2-qubit energy estimate demo | IBM Quantum | Teaching energy estimate, not production chemistry | `theta`, `phi`, `shots` | 3.78 per job (estimate) | 3.78 for 1 job |
| `qgrid-entangle-hw` | Entanglement check (CHSH-style) | IBM Quantum | Four settings in one job; S can land either side of 2 | `shots` | 3.78 per job (estimate) | 3.78 for 1 job |
| `amazon-ergo-1-0` | Amazon Ergo 1.0 | Amazon | Text generation | `prompt` | 0.016384 per job at the default 4,096 token output cap (fixed price, see Text models) | 0.016384 for a default job (0.018023 USDG with our margin) |

Model names and trademarks belong to their owners. Categories for `GET /api/v1/models?category=`: `image`, `image-edit`, `image-tools`, `video`, `audio`, `speech-to-text`, `3d`, `text`, `quantum`.

## Optional market data jobs (0.19.11, live on the hosted API; off by default when self-hosting)

Two optional jobs, `strategy-backtest` and `market-scan`, in the category `market-data` ("Market data (optional)"). They are computed by an outside market data provider over x402 in USDG on Robinhood Chain. You pay TensorGrid (x402 or credits); TensorGrid pays the provider from its own payer wallet after your payment is settled.

| Model id | What it does | Inputs | Price you pay |
|---|---|---|---|
| `strategy-backtest` | Replays momentum, mean reversion or your own rules on 1 to 3 markets over the last 1 to 30 days of hourly prices, compared with holding | `strategy`, `markets` (1 to 3), optional `days`, `capital`, `max_position_pct`, `stop_loss_pct`, `venue`, `compact`, `rules` | 0.03 USDG per backtest (the provider's price, no margin) |
| `market-scan` | Every market the provider tracks at the latest hourly close, with price, changes, z-score, RSI and trend | none | 0.02 USDG per scan (the provider's price, no margin) |

Rules: opt-in only. They run only when you name the model id. They are never a default and the router never picks them unless `job.models` lists the id. They are available only when the operator sets `TENSORGRID_PARTNER_JOBS=1`; while off they are not listed, answer `unknown_model` and no page, spec or MCP schema mentions them. They are not part of the default model list or its total: list them with `GET /api/v1/models?category=market-data`. `markets` is a comma separated string or a list; an unknown market is refused before payment with `400 bad_partner_input` and `field` `markets`. Nothing contacts the provider at startup or on page load. If the provider is unavailable before you pay, the answer is `503 partner_job_unavailable` and nothing is charged. If it fails after you paid, the payment is refunded to your TensorGrid credits. The receipt adds a `partner` block (`provider`, `job`, `provider_payment_tx`, `result_hash`) before the optional `sigil_memory`. Results are **Hypothetical, not financial advice**: every finished result carries `output.disclaimer` with that label, and the app shows it above the result.

## Get a price

Without a wallet:

```bash
B=https://api.tensorgrid.run
curl -s -X POST $B/api/v1/price -H 'content-type: application/json' \
  -d '{"model":"kling-2.5-turbo-pro-t2v","prompt":"a slow pan over a server room","duration":"10"}' | jq '{amount_usdc, unit, quantity, summary}'
```

```json
{ "amount_usdc": "0.7", "unit": "second", "quantity": 10, "summary": "10 s video, 16:9" }
```

Each model's inputs, options and limits:

```bash
curl -s $B/api/v1/models/kling-2.5-turbo-pro-t2v | jq '.model.inputs[] | {name, type, required, options}'
```

## When a run fails

- **Before payment** (input error, refusal, paid runs not open): nothing is charged.
- **After payment, the model fails:** no receipt is written and the amount goes back to TensorGrid credits on the paying wallet's account automatically (status `refunded_to_credits`). The API answers HTTP 500 with the job JSON, not 502. Use the credits for runs and GPUs, or ask to withdraw them to the same wallet. A GPU paid over x402 that never becomes ready is refunded the same way, in full, as cash credit (the same class as deposited USDG).

## GPU prices are different

GPU prices in `/api/v1/gpus` are **market data**, not TensorGrid prices: weekly hourly rates across providers from weekly market price data (CC BY 4.0). Renting a GPU through TensorGrid costs the cloud price plus our 10% margin, billed per second from the moment the machine is ready.

## Text models

`amazon-ergo-1-0` (Amazon Ergo 1.0) is an open-weights reasoning model for agents and coding. It is billed per job at a fixed price, worked out at the caps before you pay:

- Input is priced at a 4,096 token cap (prompts are limited to 3,000 characters), at $1 per million tokens.
- Output is priced at your `max_output_tokens` cap (4,096 to 8,192, default 4,096), at $3 per million tokens. This model reasons before answering, so the cap starts at 4,096. Reasoning tokens count toward the cap. Requests below 4,096 are rejected.
- Then the usual margin is added. Example at list price: 4,096 in plus 4,096 out is 0.016384, which is **0.018023 USDG** with our 10% margin. With 8,192 out it is 0.028672 at list price, which is **0.03154 USDG** with the margin.
- The quote is the exact total. It does not change with what the model really uses. The real token counts (`prompt_tokens`, `completion_tokens`, `reasoning_tokens`) are written on the job and committed to the receipt hash (the `usage` field).
- Reasoning effort defaults to `low` (`low`, `medium` or `high`). Web search is off and cannot be turned on.
- If the model returns no answer (for example, reasoning used the whole cap), the job fails and is refunded like any other failed job.

## Quantum: QGrid

QGrid is the quantum layer of TensorGrid: quantum compute for AI agents, on IBM Quantum hardware, in limited preview on a shared IBM free allowance (simulator jobs are paid per job). The hardware price is an estimate. Receipt onchain. Pick a circuit, pay per job in USDG, get counts, a plain answer and a receipt anyone can recompute. In the Lab, a free preview runs in your browser before you pay (not hardware): step through the circuit gate by gate, watch a Bloch sphere per qubit and the probabilities before and after measurement, build circuits from templates or by clicking gates onto wires, follow a paid job on a tracker with the actual times, and compare the ideal chances with the hardware counts when it finishes. Six catalog models run on a real IBM QPU: `qflip-hw`, `qgrid-qpu`, `qgrid-qdraw-hw`, `qgrid-optimize-hw`, `qgrid-energy-hw` and `qgrid-entangle-hw`. Hardware list prices are estimates from IBM's official quick usage formula at 1,024 shots (2 + 0.00035 * shots seconds, times $96 per minute, rounded up to $3.78), plus our 10% margin (4.158 USDG). They are marked as estimates, not IBM's final invoice. Sources: https://www.ibm.com/quantum/products and https://quantum.cloud.ibm.com/docs/en/ibm-quantum-compute/estimate-job-run-time, checked 2026-12-04.

| Model | What it is for | Inputs | Price with our 10% margin |
|---|---|---|---|
| `qflip-hw` | Entangled decision: a fair draw between two options for raffles, giveaways, game outcomes, matchups and agent yes/no or A/B choices, on a real QPU | `option_a`, `option_b` (send both or neither, default Yes and No), `shots` | 4.158 USDG per job (estimate) |
| `qgrid-qpu` | Lab presets or your own OpenQASM 2 circuit, on a real QPU | `preset` plus its inputs, or `qasm`, plus `shots` | 4.158 USDG per job (estimate) |
| `qgrid-qdraw-hw` | Measurement draw of 1 to 8 bits | `bits`, `shots` | 4.158 USDG per job (estimate) |
| `qgrid-optimize-hw` | Small 2 to 4 node MaxCut demo (one-round QAOA-style) | `nodes`, `gamma`, `beta`, `shots` | 4.158 USDG per job (estimate) |
| `qgrid-energy-hw` | Teaching energy estimate on a documented 2-qubit Hamiltonian | `theta`, `phi`, `shots` | 4.158 USDG per job (estimate) |
| `qgrid-entangle-hw` | Entanglement check (CHSH-style). S can land either side of 2 | `shots` | 4.158 USDG per job (estimate) |

Hardware jobs use the IBM Quantum Runtime Sampler. TensorGrid picks the online IBM device with the shortest queue, converts your circuit to the device's native gates and qubit layout, and sends it. Submit returns `queued`. Poll `GET /api/v1/jobs/{id}` (MCP: `get_job`) until `completed` or `failed`; a job waits up to 30 minutes by default, then it is cancelled and refunded. A failed or timed-out job is refunded. There is no silent fallback: if hardware is not configured on the host, the call returns 503 `hardware_not_configured` and a paid job is refunded to credits. The receipt `backend` field is the real device name (for example `ibm_fez`); `provider_job_id` is the IBM job id and is committed to the receipt hash. `qpu_seconds`, the QPU time IBM billed for the job, is shown next to the receipt (not part of the hash). Hardware results are noisy: expect a few percent of counts outside the ideal outcomes.

- QFlip (`qflip-hw`): H on qubit 0, CX from qubit 0 to qubit 1, measure both. On ideal hardware every shot would read 00 or 11. On a real QPU a few shots can disagree; the decision uses the first agreeing outcome when that happens. 00 picks option A, 11 picks option B. Circuit hash of `qubits=2;h(0);cx(0,1);measure(0,1)` is fixed, so a receipt shows exactly what ran.
- Multi-party agreement (`preset: "ghz"` on `qgrid-qpu`, `qubits` 3 to 5): the circuit aims for every qubit to read the same value. The answer reports the agreement rate.
- Quantum search (`preset: "grover"`, `marked` 0 to 3): one Grover iteration on 2 qubits lifts the marked item. On hardware, noise means the result is not always certain. The answer reports the success rate.
- Fair pick from a list (`preset: "qrandom"`): `items` (2 to 16 names, up to 48 characters each) or `range_min` and `range_max` (up to 65,536 numbers), plus `count` (1 to 10 distinct winners). Each draw uses the fewest qubits that cover the list (up to 8). Out-of-range draws are redrawn (rejection sampling), so every entry has the same chance.
- State transfer demo (`preset: "teleport"`, `state` 0, 1, +, -, +i or -i): the state moves from qubit 0 to qubit 2 using entanglement and two classical bits. The answer reports the fidelity.
- Your own circuit (`qgrid-qpu` with `qasm`, or the Lab custom preset): `OPENQASM 2.0;`, `include "qelib1.inc";`, one `qreg` and one `creg`, gates `h x y z s sdg t tdg rx ry rz cx cz swap ccx`, `barrier`, and `measure`. Angles can use numbers, `pi`, `+ - * /` and parentheses. Custom gate definitions, `if`, `reset` and gates after a measure are rejected with a 400 and the line number.

Textbook algorithms (Bernstein-Vazirani, Deutsch-Jozsa, and GHZ, Grover, fair pick and teleport) stay Lab presets and run on hardware through `qgrid-qpu`. Application models (`qflip-hw`, `qgrid-qdraw-hw`, `qgrid-optimize-hw`, `qgrid-energy-hw`, `qgrid-entangle-hw`) are first-class catalog models with a fixed preset.

Honest limits: the random draw is a measurement, not certified randomness. The MaxCut job is a small 1-round demo, not a general optimizer. The energy job is a teaching estimate on a documented 2-qubit Hamiltonian (the YY term is not measured). CHSH S can land either side of 2 on noisy hardware.

- Caps for every job: 8 qubits, 64 gates, 1,024 shots. Shots default to 256 on hardware models (QFlip included). Bits read c[n-1] ... c[0], the same order as Qiskit.
- Output: `answer`, `counts`, `qubits`, `shots`, `backend` (the IBM device name), `circuit_hash` (sha256 of the canonical circuit string), `provider_job_id`, and preset stats such as `success_rate`, `agreement_rate` or `fidelity`.
- Receipt: `backend`, `qubits`, `shots`, `circuit_hash` and `result` (`preset`, `answer` and `counts` as `[bits, count]` pairs) are committed to the receipt hash, added only when present, so earlier receipts still verify the same way. `provider_job_id` is committed too. `POST /api/v1/receipts/recompute` recomputes a leaf from its fields, and `GET /api/v1/receipts/verify/{leaf}` shows what ran.
- Free before you pay: `GET /api/v1/quantum/presets` lists presets, prices and limits; `POST /api/v1/quantum/preview` parses a preset or a QASM circuit and returns the canonical circuit and its hash without running it (for example `{"model":"qgrid-qpu","preset":"bell"}`; `model` defaults to `qgrid-qpu`).
- Same flow as every model: `POST /api/v1/quote`, then x402 `exact` or credits, then run, then `GET /api/v1/receipts/{job_id}`. A job that fails is refunded like any other. MCP: `list_quantum_presets` and `run_quantum_circuit` (default target is hardware).
