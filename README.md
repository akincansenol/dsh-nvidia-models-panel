# dsh-nvidia-models-panel (One-Balance Edition)

A [DeepSeek Harness](https://github.com/deepseek-ai) (DSH) sidebar plugin forked from [`windxxf/dsh-nvidia-models-panel`](https://github.com/windxxf/dsh-nvidia-models-panel) to route NVIDIA NIM inference through [`akincansenol/one-balance`](https://github.com/akincansenol/one-balance) and Cloudflare AI Gateway.

## Architecture

```text
DeepSeek Harness (DSH)
  ├─ Catalog discovery ──▶ https://integrate.api.nvidia.com/v1/models (anonymous)
  └─ Chat & probes     ──▶ one-balance (/api/compat/chat/completions)
                             └─ Key rotation & 429 cooldowns (D1)
                                └─ Cloudflare AI Gateway (custom-nvidia pass-through)
                                     └─ NVIDIA NIM (https://integrate.api.nvidia.com/v1)
```

## Prerequisites (`one-balance` + Cloudflare AI Gateway)

This plugin does **not** talk to NVIDIA NIM directly for inference. It requires:

1. **Deploy [`akincansenol/one-balance`](https://github.com/akincansenol/one-balance)** (`custom-nvidia` branch) on Cloudflare Workers + D1.
2. **Create a Custom Provider in Cloudflare AI Gateway**:
   - **Provider Name**: `nvidia`
   - **Provider Slug**: `custom-nvidia` (models are prefixed with `custom-nvidia/` so AI Gateway routes to it)
   - **Base URL**: `https://integrate.api.nvidia.com/v1`
   - **Provider Keys**: Leave **empty** (pass-through mode) so `one-balance` supplies and rotates your NVIDIA keys per request.
3. **Add NVIDIA NIM API keys** inside your `one-balance` dashboard under the `nvidia` provider.
4. **Point DSH to your `one-balance` instance** *(if self-hosting)*:
   - Set `ONE_BALANCE_BASE_URL=https://<your-worker>/api/compat` in DSH env, **or** update the default in `src/index.js`.

## Features

- **Detect Models**: Fetches the live model catalog anonymously from NVIDIA NIM (`/v1/models` — no key required).
- **Verify All & Re-test Failed (120s)**: Probes chat models via `one-balance` with a streaming first-byte check (60s initial / 90s retry, plus **Re-test Failed (120s)** and per-model **Force Include**).
- **Save Key**: Stores `ONE_BALANCE_API_KEY` in DSH credentials (never written to config files or logs).
- **One-Click Configure**: Writes verified models (`custom-nvidia/`) into `@deepseek-ai/dsh-llm-pi-ai` under `one-balance-nvidia`, inferring `contextWindow`, `maxTokens` (32,768 reasoning / 16,384 standard), `reasoning`, and vision `input`.
- **NVIDIA Group (`nvidia-group`)**: Auto-failover provider with **NVIDIA Group (Auto)** (`__auto__`), circuit-breaker cooldowns (20s–5m), 30s/60s watchdogs, multimodal routing, and `EMPTY_ANSWER` protection.
- **Group Health & Usage Log**: Real-time member health, probe/reset controls, daily logs in `$DSH_PROFILE_DIR/nvidia-usage.json`, and a composer dock badge.

## Installation

In DeepSeek Harness (`plugin_manager` -> `install_bundle`):

```text
github:akincansenol/dsh-nvidia-models-panel
```

## Usage

1. Open **NVIDIA Models** in the sidebar.
2. Paste your One-Balance `AUTH_KEY` and click **Save Key**.
3. Click **Detect Models** -> **Verify All** -> **One-Click Configure**.
4. Select **NVIDIA Group (Auto)** (or any configured `one-balance-nvidia` model) in chat.

## Requirements

- DeepSeek Harness `>= 0.2.1-rc.2`
- Zero npm dependencies

## License

[MIT](LICENSE)