# Strike: standing GPU orders

A Strike is a GPU order that waits for a price. You set the most you will pay per hour and how long the GPU should run. TensorGrid holds your max times the duration from your credits, checks the live offers about every 30 seconds, and fills at the live lowest offer at or under your max.

- You pay the offer rate at fill time, not your max.
- Billing is per second from the moment the machine is ready, so boot time is free.
- The unused part of the hold comes back to your balance when the rental ends.
- Cancel any time before a fill and the whole hold comes back. Nothing is charged.
- If the filled machine never becomes ready, the order closes as `failed_launch`, nothing is charged and the whole hold comes back.

Strike is paid from credits (session or API key). It uses the same rental limits as renting a GPU directly: the hourly price cap, the shortest and longest run time, one running GPU per account and the free platform slots. Strike fills offers at or under the general hourly cap ($2.00/hr today, `max_usdg_per_hour_cap` in the book). Some GPU types are rented directly and are not in Strike yet.

## Place a Strike

```sh
curl -s -X POST "$B/api/v1/account/gpu/bids" \
  -H "Authorization: Bearer tgk_your_key" \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: strike-001" \
  -d '{"gpu":"A4000","duration_minutes":30,"max_usdg_per_hour":"0.30","ssh_public_key":"ssh-ed25519 AAAA... you@laptop"}'
```

| Field | Required | Meaning |
|---|---|---|
| `duration_minutes` | yes | How long the GPU runs once it is ready. Inside the rental range (`duration_minutes` in `GET /api/v1/gpu/bids/book`) |
| `max_usdg_per_hour` | yes | The most you pay per hour, a USDG amount with up to 6 decimals. At or under the rental price cap (`max_usdg_per_hour_cap` in the book) |
| `ssh_public_key` | yes | Installed on the machine so only you can log in |
| `gpu` | one of these three | A whole GPU name such as `A4000` or `L40S`. A name without a memory size matches every size of that chip (`A100` matches A100 40GB and A100 80GB). It never matches part of a name: `A10` is not `A100`, `L4` is not `L40` |
| `min_vram_gb` | one of these three | Smallest VRAM per GPU |
| `min_compute_class` | one of these three | `Entry`, `Mid`, `High` or `Top`, the same class as on the offers list. It is a vendor spec rating |
| `num_gpus` | no | 1 (Strike books one GPU per order) |
| `clouds`, `regions` | no | Lists of short names to allow |
| `idle_stop_minutes` | no | 5 to 240. The rental stops when no keep-alive arrives for this long |
| `expires_in_minutes` | no | 1 to 10080, default 1440. An open order closes after this and the hold comes back |

The answer is `201` with the order. A retry of the same order without an `Idempotency-Key` returns the same open order (`200`, `duplicate: true`) and holds nothing new. If a matching offer is at or under your max right now, the order can fill in the same call.

| Error | When |
|---|---|
| `400 bad_duration`, `bad_gpu`, `bad_max_price`, `bad_min_compute_class`, `bad_num_gpus`, `bad_sigil_memory`, `gpu_or_vram_required`, `ssh_public_key_required`, `bad_ssh_public_key` | The order is not valid. Nothing was held |
| `402 insufficient_credits` | The balance does not cover the hold |
| `403 over_price_cap` | The max per hour is above the rental price cap |
| `429 too_many_open_strikes` | The account already has the most open orders (5) |
| `503 strike_paused` or `gpu_launch_unavailable` | Strike or GPU rental is not open right now. Nothing was held |

An API key's daily cap is checked against the full hold before anything is held. Bonus credits are used first (`funding` is `bonus`, `usdg` or `mixed`).

## Follow it

`GET /api/v1/account/gpu/bids/{bid_id}` (or `GET /api/v1/account/gpu/bids` for all of them):

- `status`: `open`, `filled`, `expired`, `cancelled` or `failed_launch`.
- `last_skip_reason` while it waits: `no_matching_offer`, `no_offer_at_or_under_max`, `rental_running` (you already have a GPU running), `platform_capacity_full` (every GPU slot is in use), `offers_unavailable`, `strike_paused`, or a spend check that did not pass yet (`policy_...`). `next_try_at` is the next attempt after a failed start, with a growing wait up to 10 minutes.
- `fill` after a fill: the rental `job_id`, `gpu`, `vram_gb`, `generation`, `compute_class`, `max_usdg_per_hour`, `fill_usdg_per_hour` and `under_max_usdg_per_hour`. Use `GET /api/v1/account/gpu/rentals/{job_id}` for the SSH details and the meter.
- `settlement` after the rental ends: `seconds`, `charged_usdg`, `released_usdg` and `ran`.

## Cancel it

`DELETE /api/v1/account/gpu/bids/{bid_id}` cancels an open order and releases the whole hold. It charges nothing and is safe to repeat. After a fill it answers `409 already_filled`: stop the rental with `DELETE /api/v1/account/gpu/rentals/{job_id}`. While a GPU is starting for the order it answers `409 fill_in_progress`; try again in a minute.

The hold blocks withdrawal and account deletion until the order fills, is cancelled or expires.

## Receipts and the book

A fill and its settlement each get a receipt with a keccak256 hash. The hash is anchored on Robinhood Chain; if anchoring is waiting, the receipt shows it as pending and it is anchored later. `GET /api/v1/bids/verify/{id}` (bid id or receipt hash) and `GET /api/v1/receipts/verify/{hash}` (the same receipt hash) each recompute the hash and show the anchor. The public receipt has no wallet address: it carries `wallet_commit`, a salted hash of the wallet. The owner's own view of the order shows `wallet_salt`, so the owner can prove the order is theirs.

`GET /api/v1/gpu/bids/book` is public: open Strike counts per GPU, the lowest rentable offer per GPU right now (with VRAM, generation and compute class), whether Strike is on, the open order limit, the price cap and the duration range. It shows no wallets.

## MCP

| Tool | What it does |
|---|---|
| `place_gpu_bid` | Place a Strike. Spends real credits: confirm with the user first |
| `get_gpu_bid` | One Strike: status, hold, why it waits, fill, settlement and receipt |
| `list_gpu_bids` | Your Strike orders, newest first |
| `cancel_gpu_bid` | Cancel an open Strike and release the whole hold. Charges nothing |

These four tools are on the hosted MCP server (`https://mcp.tensorgrid.run/mcp`) and need an API key. They are also in the npm package.

## Server settings

`TENSORGRID_STRIKE_ENABLED`, `TENSORGRID_STRIKE_MAX_OPEN`, `TENSORGRID_STRIKE_OFFERS_PER_TRY`, `TENSORGRID_STRIKE_RETRY_SEC` and `TENSORGRID_STRIKE_CHECK_MIN`. See [Configuration](https://docs.tensorgrid.run/#reference).

## FLOPX route

Before Strike picks an offer, it checks the free FLOPX route ([https://flopx.xyz/v1/route](https://flopx.xyz/route), with `src=tensorgrid`) for the GPUs each open marketplace reported free, lowest price first, and the cheaper listings FLOPX passed over and why. The Strike result carries this free-market view in `flopx_route`, next to the offer Strike picked and the price it confirmed live. FLOPX free counts can be up to about 5 minutes old, and Strike checks each offer live before it pays. If FLOPX is slow or unavailable, or the GPU has no FLOPX id, Strike picks from its live offers as usual.
