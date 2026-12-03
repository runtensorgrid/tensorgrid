# Models and pricing

TensorGrid sells AI outputs at the model provider's list price, converted 1:1 to USDG, plus a 10% margin (`TENSORGRID_MARGIN_BPS`, 1000 on the public host). Every displayed price, quote and charge includes the margin. You always see the exact amount before you pay, and the amount you pay is the amount quoted.

The live catalog is served at `GET /api/v1/models`. Prices were checked on **27 Nov 2026** against each model's public price page.

## How billing works

- **Unit prices.** Each model has a billing unit: an image, a megapixel, a second of video or audio, 1,000 characters, a minute of input audio, a generation, or a text job (see Text models below).
- **Round up.** Usage is rounded up to whole units, the same way the provider bills. A 1024 x 1024 FLUX image is 1 megapixel. A 46 character text to speech request is billed as 1,000 characters.
- **Measured, not declared.** Speech to text is priced on the real length of the audio file, which TensorGrid downloads and measures before quoting (mp3, wav, m4a, ogg, flac or webm, up to 60 MB).
- **Optional extras are off.** Where a provider charges more for an optional feature (a background removal prompt, key terms in transcription, web search in image generation), TensorGrid does not send it, so the base price applies.
- **USDG.** 1 USDG is treated as 1 US dollar. Amounts in the API are base units with 6 decimals.

## Catalog

The table below shows list prices. What you pay is the list price plus the margin, rounded up to the next base unit: for example `flux-schnell` at 0.003 list is quoted at 0.0033 USDG for one square_hd image. `GET /api/v1/models` and every quote return the exact amounts.

| Model id | Name | Provider | Task | Required inputs | List price (USDG) | Example at list price |
|---|---|---|---|---|---|---|
| `flux-schnell` | FLUX.1 [schnell] | Black Forest Labs | Text to image | `prompt` | 0.003 per megapixel | 0.003 for 1 image, square_hd |
| `z-image-turbo` | Z-Image Turbo | Tongyi-MAI | Text to image | `prompt` | 0.005 per megapixel | 0.005 for 1 image, square_hd |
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
| `elevenlabs-tts-turbo-v2.5` | ElevenLabs Turbo v2.5 | ElevenLabs | Text to speech | `text` | 0.05 per 1,000 characters | 0.05 for up to 1,000 characters |
| `elevenlabs-tts-multilingual-v2` | ElevenLabs Multilingual v2 | ElevenLabs | Text to speech | `text` | 0.10 per 1,000 characters | 0.10 for up to 1,000 characters |
| `minimax-speech-2.8-turbo` | MiniMax Speech 2.8 Turbo | MiniMax | Text to speech | `text` | 0.06 per 1,000 characters | 0.06 for up to 1,000 characters |
| `elevenlabs-sound-effects-v2` | ElevenLabs Sound Effects v2 | ElevenLabs | Sound effects | `prompt` | 0.002 per second | 0.01 for 5 s |
| `ace-step-music` | ACE-Step | ACE Studio | Music | `prompt` | 0.0002 per second | 0.012 for 60 s |
| `elevenlabs-scribe-v2` | ElevenLabs Scribe v2 | ElevenLabs | Speech to text | `audio_url` | 0.008 per minute of audio | 0.008 for up to 60 s |
| `trellis-image-to-3d` | TRELLIS | Microsoft | Image to 3D | `image_url` | 0.02 per generation | 0.02 for 1 mesh |
| `amazon-ergo-1-0` | Amazon Ergo 1.0 | Amazon | Text generation | `prompt` | 0.016384 per job at the default 4,096 token output cap (fixed price, see Text models) | 0.016384 for a default job (0.018023 USDG with our margin) |

Model names and trademarks belong to their owners. Categories for `GET /api/v1/models?category=`: `image`, `image-edit`, `image-tools`, `video`, `audio`, `speech-to-text`, `3d`, `text`.

## Text models

`amazon-ergo-1-0` (Amazon Ergo 1.0) is an open-weights reasoning model for agents and coding. It is billed per job at a fixed price, worked out at the caps before you pay:

- Input is priced at a 4,096 token cap (prompts are limited to 3,000 characters), at $1 per million tokens.
- Output is priced at your `max_output_tokens` cap (4,096 to 8,192, default 4,096), at $3 per million tokens. This model reasons before answering, so the cap starts at 4,096. Reasoning tokens count toward the cap. Requests below 4,096 are rejected.
- Then the usual margin is added. Example at list price: 4,096 in plus 4,096 out is 0.016384, which is **0.018023 USDG** with our 10% margin. With 8,192 out it is 0.028672 at list price, which is **0.03154 USDG** with the margin.
- The quote is the exact total. It does not change with what the model really uses. The real token counts (`prompt_tokens`, `completion_tokens`, `reasoning_tokens`) are written on the job and committed to the receipt hash (the `usage` field).
- Reasoning effort defaults to `low` (`low`, `medium` or `high`). Web search is off and cannot be turned on.
- If the model returns no answer (for example, reasoning used the whole cap), the job fails and is refunded like any other failed job.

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
- **After payment, the model fails:** if a run you paid for fails, the payment goes back to TensorGrid credits on the paying wallet's account automatically (status `refunded_to_credits`), with no receipt written. Use the credits for runs and GPUs, or ask to withdraw them to the same wallet. If that move could not be made, the API answers `502 failed_refund_due` and `POST /api/v1/account/refunds` moves it to credits.

## GPU prices are different

GPU prices in `/api/v1/gpus` are **market data**, not TensorGrid prices: weekly hourly rates across providers from the weekly market price data (CC BY 4.0). Providers set the final cost when you provision. Launching GPUs through TensorGrid is not enabled yet.

## Wrong price or missing model

[Open an issue](https://github.com/runtensorgrid/tensorgrid/issues/new/choose) with the provider's current price page linked.
