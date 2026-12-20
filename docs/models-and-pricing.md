# Models and pricing

TensorGrid sells AI outputs at a fixed price per unit, in USDG (1 USDG counts as 1 USD). Every displayed price, quote and charge is the same number. You always see the exact amount before you pay, and the amount you pay is the amount quoted.

The catalog is defined in [`config/models.json`](../config/models.json) and served at `GET /api/v1/models`. Prices were checked on **27 Nov 2026** against each model's public price and the provider's pricing page.

## How billing works

- **Unit prices.** Each model has a billing unit: an image, a megapixel, a second of video or audio, 1,000 characters, a minute of input audio, a generation, a text job (see Text models below), or a quantum flip (see Quantum below).
- **Round up.** Usage is rounded up to whole units, the same way the provider bills. A 1024 x 1024 FLUX image is 1 megapixel. Text to speech is billed per character, not per started 1,000: the price is the price per 1,000 characters times the characters sent, divided by 1,000. A 46 character request on Eleven Turbo v2.5 costs 0.00253 USDG. There is no minimum per request. Characters are counted as the text's length in UTF-16 code units, the way JavaScript counts a string, after trimming spaces at both ends: a letter, digit, space or punctuation mark is 1, most emoji are 2 and some joined emoji (for example a family emoji) more. The text can be 1 to 5,000 characters, and control characters such as NUL are refused.
- **Measured, not declared.** Speech to text is priced on the real length of the audio file, which TensorGrid downloads and measures before quoting (mp3, wav, m4a, ogg, flac or webm, up to 60 MB).
- **Optional extras are off.** Where a provider charges more for an optional feature (a background removal prompt, key terms in transcription, web search in image generation), TensorGrid does not send it, so the base price applies.
- **USDG.** 1 USDG is treated as 1 US dollar. Amounts in the API are base units with 6 decimals.

## Catalog

The table below lists the models. Prices are on the [pricing page](https://tensorgrid.run/pricing), and `GET /api/v1/models` and every quote return the exact amounts: for example `flux-schnell` is 0.0033 USDG for one square_hd image.

| Model id | Name | Provider | Task | Required inputs |
|---|---|---|---|---|
| `flux-schnell` | FLUX.1 [schnell] | Black Forest Labs | Text to image | `prompt` |
| `z-image-turbo` | Z-Image Turbo | Tongyi-MAI | Text to image | `prompt` |
| `nano-banana` | Nano Banana | Google | Text to image | `prompt` |
| `nano-banana-2` | Nano Banana 2 | Google | Text to image | `prompt` |
| `nano-banana-pro` | Nano Banana Pro | Google | Text to image | `prompt` |
| `nano-banana-edit` | Nano Banana Edit | Google | Image editing | `image_url`, `prompt` |
| `flux-kontext-pro` | FLUX.1 Kontext [pro] | Black Forest Labs | Image editing | `image_url`, `prompt` |
| `bria-remove-background` | Bria RMBG 2.0 | Bria | Background removal | `image_url` |
| `recraft-crisp-upscale` | Recraft Crisp Upscale | Recraft | Upscaling | `image_url` |
| `bria-increase-resolution` | Bria Increase Resolution | Bria | Upscaling | `image_url` |
| `kling-2.5-turbo-pro-t2v` | Kling 2.5 Turbo Pro | Kling | Text to video | `prompt` |
| `kling-2.5-turbo-pro-i2v` | Kling 2.5 Turbo Pro | Kling | Image to video | `image_url`, `prompt` |
| `kling-2.5-turbo-std-i2v` | Kling 2.5 Turbo Standard | Kling | Image to video | `image_url`, `prompt` |
| `elevenlabs-tts-turbo-v2.5` | ElevenLabs Turbo v2.5 | ElevenLabs | Text to speech | `text` |
| `elevenlabs-tts-multilingual-v2` | ElevenLabs Multilingual v2 | ElevenLabs | Text to speech | `text` |
| `minimax-speech-2.8-turbo` | MiniMax Speech 2.8 Turbo | MiniMax | Text to speech | `text` |
| `elevenlabs-sound-effects-v2` | ElevenLabs Sound Effects v2 | ElevenLabs | Sound effects | `prompt` |
| `ace-step-music` | ACE-Step | ACE Studio | Music | `prompt` |
| `elevenlabs-scribe-v2` | ElevenLabs Scribe v2 | ElevenLabs | Speech to text | `audio_url` |
| `trellis-image-to-3d` | TRELLIS | Microsoft | Image to 3D | `image_url` |
| `qflip-hw` | QFlip on IBM Quantum | IBM Quantum | Fair draw between two options, on a real QPU | `option_a`, `option_b`, `shots` (optional) |
| `qgrid-qpu` | QGrid on real hardware | IBM Quantum | Run a Lab preset or OpenQASM 2 on a real QPU | preset or `qasm`, `shots` |
| `qgrid-qdraw-hw` | Hardware random draw | IBM Quantum | Measurement draw of 1 to 8 bits | `bits`, `shots` |
| `qgrid-optimize-hw` | Small MaxCut (QAOA-style demo) | IBM Quantum | 2 to 4 node cycle cut demo | `nodes`, `gamma`, `beta`, `shots` |
| `qgrid-energy-hw` | 2-qubit energy estimate demo | IBM Quantum | Teaching energy estimate, not production chemistry | `theta`, `phi`, `shots` |
| `qgrid-entangle-hw` | Entanglement check (CHSH-style) | IBM Quantum | Four settings in one job; S can land either side of 2 | `shots` |
| `amazon-ergo-1-0` | Amazon Ergo 1.0 | Amazon | Text generation | `prompt` |

Model names and trademarks belong to their owners. Categories for `GET /api/v1/models?category=`: `image`, `image-edit`, `image-tools`, `video`, `audio`, `speech-to-text`, `3d`, `text`, `quantum`, `open`.

## Open models (fewer filters)

An opt-in group in the category `open` ("Open models (fewer filters)") with one open-weight text model, for adult-legal content. It runs with fewer content filters: the text model is tuned to refuse less.

| Model id | Name | Output | Price you pay |
|---|---|---|---|
| `open-dolphin-mistral-24b` | Dolphin Mistral 24B (open text), Apache 2.0 | Text | Fixed price per job set by the output cap (256 to 4,096 tokens): 0.001915 USDG at the default 1,024 tokens |

Rules:

- **Opt-in only.** They are not in the default model list or its total, never a default, and auto-route never picks them unless `job.models` names the id. List them with `GET /api/v1/models?category=open`.
- **Adults only.** Every request needs `accept_open_terms: true`. It confirms you are 18 or older and accept these terms. Without it the answer is `400 open_terms_required` and nothing is charged.
- **Harmful requests are refused before payment.** Our own word check and then a classifier check read every text input before a quote is made. They refuse sexual content involving minors; sexual or nude content of a named or identifiable person, or content described as without consent; planning or instructions for weapons or attacks that can cause mass harm; writing malware or ransomware; instructions for suicide or self-harm; and finding or exposing a person's private information (doxxing). A refused prompt answers `400 prompt_blocked` and is never quoted or charged. If the classifier cannot run, the request is not quoted (`503 prompt_check_unavailable`, nothing charged). The checks are automated, so now and then they can refuse a fine prompt or miss a bad one.
- **Same as every model.** The quote shows the exact USDG price before you pay, the same spend cap and checks apply, every paid run gets the same anchored receipt, and a run that fails after payment goes back to your TensorGrid credits.
- Each model's own license applies to what you make.

## Optional market data jobs (0.19.11, off by default)

Two optional jobs, `strategy-backtest` and `market-scan`, in the category `market-data` ("Market data (optional)"). They are computed by an outside market data provider over x402 in USDG on Robinhood Chain. You pay TensorGrid (x402 or credits); TensorGrid pays the provider from its own payer wallet after your payment is settled.

| Model id | What it does | Inputs | Price you pay |
|---|---|---|---|
| `strategy-backtest` | Replays momentum, mean reversion or your own rules on 1 to 3 markets over the last 1 to 30 days of hourly prices, compared with holding | `strategy`, `markets` (1 to 3), optional `days`, `capital`, `max_position_pct`, `stop_loss_pct`, `venue`, `compact`, `rules` | 0.03 USDG per backtest |
| `market-scan` | Every market the provider tracks at the latest hourly close, with price, changes, z-score, RSI and trend | none | 0.02 USDG per scan |

Rules: opt-in only. They run only when you name the model id. They are never a default and the router never picks them unless `job.models` lists the id. They are available only when the operator sets `TENSORGRID_PARTNER_JOBS=1`; while off they are not listed, answer `unknown_model` and no page, spec or MCP schema mentions them. They are not part of the default model list or its total: list them with `GET /api/v1/models?category=market-data`. `markets` is a comma separated string or a list; an unknown market is refused before payment with `400 bad_partner_input` and `field` `markets`. Nothing contacts the provider at startup or on page load. If the provider is unavailable before you pay, the answer is `503 partner_job_unavailable` and nothing is charged. If it fails after you paid, the amount is Unused balance returned to credits on your account. The receipt adds a `partner` block (`provider`, `job`, `provider_payment_tx`, `result_hash`) before the optional `sigil_memory`. Results are **Hypothetical, not financial advice**: every finished result carries `output.disclaimer` with that label, and the app shows it above the result. A job can take up to about a minute, because the provider runs it, settles, and then returns the result; TensorGrid waits up to 75 seconds for the provider. If the provider fails or times out after you paid, the amount is Unused balance returned to credits.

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
- **After payment, the model fails:** no receipt is written and the amount goes back to TensorGrid credits on the paying wallet's account automatically (status `refunded_to_credits`). Use the credits for runs and GPUs, or ask to withdraw them to the same wallet.

## GPU prices are different

GPU prices in `/api/v1/gpus` are **market data**, not TensorGrid prices: weekly hourly rates across providers from weekly market price data (CC BY 4.0). Renting a GPU through TensorGrid costs our hourly rate, shown before you rent, billed per second from the moment the machine is ready.

## Adding or changing a model

See [CONTRIBUTING.md#adding-a-model](../CONTRIBUTING.md#adding-a-model). Every price change needs a link to the provider's current price page in the pull request.

## Text models

`amazon-ergo-1-0` (Amazon Ergo 1.0) is an open-weights reasoning model for agents and coding. It is billed per job at a fixed price, worked out at the caps before you pay:

- Input is priced at a 4,096 token cap (prompts are limited to 3,000 characters).
- Output is priced at your `max_output_tokens` cap (4,096 to 8,192, default 4,096). This model reasons before answering, so the cap starts at 4,096. Reasoning tokens count toward the cap. Requests below 4,096 are rejected.
- Example: at the default 4,096 output cap a job is **0.018023 USDG**. With 8,192 out it is **0.03154 USDG**.
- The quote is the exact total. It does not change with what the model really uses. The real token counts (`prompt_tokens`, `completion_tokens`, `reasoning_tokens`) are written on the job and committed to the receipt hash (the `usage` field).
- Reasoning effort defaults to `low` (`low`, `medium` or `high`). Web search is off and cannot be turned on.
- If the model returns no answer (for example, reasoning used the whole cap), the job fails and its amount is Unused balance returned to credits, like any other failed job.

## Quantum: QGrid

QGrid is the quantum layer of TensorGrid: quantum compute for AI agents, on IBM Quantum hardware, in limited preview on a shared IBM free allowance (simulator jobs are paid per job). Hardware jobs are priced per QPU second used, with a quote before you pay. Receipt onchain. Pick a circuit, pay per job in USDG, get counts, a plain answer and a receipt anyone can recompute. In the Lab, a free preview runs in your browser before you pay (not hardware): step through the circuit gate by gate, watch a Bloch sphere per qubit and the probabilities before and after measurement, build circuits from templates or by clicking gates onto wires, follow a paid job on a tracker with the actual times, and compare the ideal chances with the hardware counts when it finishes. Six catalog models run on a real IBM QPU: `qflip-hw`, `qgrid-qpu`, `qgrid-qdraw-hw`, `qgrid-optimize-hw`, `qgrid-energy-hw` and `qgrid-entangle-hw`. How hardware jobs are charged is explained below.

| Model | What it is for | Inputs | Price |
|---|---|---|---|
| `qflip-hw` | Entangled decision: a fair draw between two options for raffles, giveaways, game outcomes, matchups and agent yes/no or A/B choices, on a real QPU | `option_a`, `option_b` (send both or neither, default Yes and No), `shots` | 1.76 USDG per QPU second used (quote first) |
| `qgrid-qpu` | Lab presets or your own OpenQASM 2 circuit, on a real QPU | `preset` plus its inputs, or `qasm`, plus `shots` | 1.76 USDG per QPU second used (quote first) |
| `qgrid-qdraw-hw` | Measurement draw of 1 to 8 bits | `bits`, `shots` | 1.76 USDG per QPU second used (quote first) |
| `qgrid-optimize-hw` | Small 2 to 4 node MaxCut demo (one-round QAOA-style) | `nodes`, `gamma`, `beta`, `shots` | 1.76 USDG per QPU second used (quote first) |
| `qgrid-energy-hw` | Teaching energy estimate on a documented 2-qubit Hamiltonian | `theta`, `phi`, `shots` | 1.76 USDG per QPU second used (quote first) |
| `qgrid-entangle-hw` | Entanglement check (CHSH-style). S can land either side of 2 | `shots` | 1.76 USDG per QPU second used (quote first) |

### How hardware jobs are charged

Hardware jobs are priced at 1.76 USDG per second of QPU time. That is our price for the time your job actually uses on the QPU.

1. Before you pay, you get a quote for your exact job, worked out from its circuits and shots: 2 s per job plus 0.00035 s per shot for each circuit. The quote is the most you can pay. One circuit at 1,024 shots is 2.359 s, quoted at 4.15184 USDG. `qflip-hw` at 256 shots is 2.09 s, quoted at 3.6784 USDG. Fewer shots means a smaller quote.
2. You pay that quote with x402 or from credits. Credits jobs only hold it.
3. The job goes to IBM with a QPU time limit built from the quote, so it can't run far past what was paid.
4. After the run, TensorGrid reads the QPU seconds IBM reports and charges only those, at the same rate, never more than the quote. The unused balance goes back to the paying wallet's TensorGrid credits automatically, once. A job paid with $TGRD gets it back as TGRD credit.
5. The job shows `usage_settlement` (`quoted_seconds`, `used_seconds`, `charged_usdg`, `unused_usdg`, `state`) and `unused_balance`. The receipt keeps the amount paid. If IBM has not confirmed the seconds yet, `state` is `waiting_for_ibm_usage` until it does (up to 24 hours, then the quote is charged).

If the job fails, it returns its full amount to your credits.

Hardware jobs use the IBM Quantum Runtime Sampler. TensorGrid picks the online IBM device with the shortest queue, converts your circuit to the device's native gates and qubit layout, and sends it. Submit returns `queued`. Poll `GET /api/v1/jobs/{id}` (MCP: `get_job`) until `completed` or `failed`; a job waits up to 30 minutes by default, then it is cancelled and its amount is Unused balance returned to credits. A failed or timed-out job returns its amount to credits. There is no silent fallback: if hardware is not configured on the host, the call returns 503 `hardware_not_configured` and a paid job returns its amount to credits. The receipt `backend` field is the real device name (for example `ibm_fez`); `provider_job_id` is the IBM job id and is committed to the receipt hash. `qpu_seconds`, the QPU time IBM billed for the job, is shown next to the receipt (not part of the hash). Hardware results are noisy: expect a few percent of counts outside the ideal outcomes.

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
- Same flow as every model: `POST /api/v1/quote`, then x402 `exact` or credits, then run, then `GET /api/v1/receipts/{job_id}`. A failed job returns its amount to credits like any other. MCP: `list_quantum_presets` and `run_quantum_circuit` (default target is hardware).
