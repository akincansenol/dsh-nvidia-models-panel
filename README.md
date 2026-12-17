# dsh-nvidia-models-panel (One-Balance Edition)

A [DeepSeek Harness](https://github.com/deepseek-ai) (DSH) sidebar plugin forked from [`windxxf/dsh-nvidia-models-panel`](https://github.com/windxxf/dsh-nvidia-models-panel) (`v1.3.40`) to route NVIDIA NIM inference through [`akincansenol/one-balance`](https://github.com/akincansenol/one-balance) and Cloudflare AI Gateway.

## Architecture

```text
DeepSeek Harness (DSH)
  ├─ Catalog discovery ──▶ https://integrate.api.nvidia.com/v1/models (anonymous)
  └─ Chat & probes     ──▶ one-balance (<ONE_BALANCE_BASE_URL>/chat/completions)
                             └─ Key rotation & 429 cooldowns (D1)
                                └─ Cloudflare AI Gateway (custom-nvidia pass-through)
                                     └─ NVIDIA NIM (https://integrate.api.nvidia.com/v1)
```

## Prerequisites (`one-balance` + Cloudflare AI Gateway)

1. **Deploy [`akincansenol/one-balance`](https://github.com/akincansenol/one-balance)** (`custom-nvidia` branch) on Cloudflare Workers + D1.
2. **Create a Custom Provider in Cloudflare AI Gateway**:
   - **Provider Name**: `nvidia`
   - **Provider Slug**: `custom-nvidia` (models are prefixed with `custom-nvidia/` so AI Gateway routes to it)
   - **Base URL**: `https://integrate.api.nvidia.com/v1`
   - **Provider Keys**: Leave **empty** (pass-through mode) so `one-balance` supplies and rotates your NVIDIA keys per request.
3. **Add NVIDIA NIM API keys** inside your `one-balance` dashboard under the `nvidia` provider.
4. **Configure your Gateway Base URL** (no hardcoded URL is shipped):
   - Paste `https://<your-worker>/api/compat` directly in the **One-Balance Base URL** field at the top of the panel, **or** set `ONE_BALANCE_BASE_URL=https://<your-worker>/api/compat` in `.dsh/.env`, **or** reuse an existing `providers.one-balance.baseURL` entry in `cordis.patch.yml`.

## Features

- **Detect Models**: Fetches the live model catalog anonymously from NVIDIA NIM (`/v1/models` — no key required).
- **Verify All & Re-test Failed (120s)**: Probes chat models via `one-balance` with a streaming first-byte check (60s initial / 90s retry, plus **Re-test Failed (120s)** at concurrency 2 and per-model **Force Include**), capturing live `reasoning_content` emission.
- **In-Panel Credentials & Gateway URL**: Stores `ONE_BALANCE_API_KEY` in DSH credentials (validated; never written to config files or logs) and persists `baseURL` cleanly to `@deepseek-ai/dsh-llm-pi-ai`.
- **One-Click Configure**: Writes verified models (`custom-nvidia/`) into `@deepseek-ai/dsh-llm-pi-ai` under `one-balance-nvidia`, inferring `contextWindow`, `maxTokens` (`32768` reasoning / `16384` standard), `reasoning`, and multimodal `input`.
- **32K Output Budget & Auto-Continuation (`v1.3.39`)**: Raises the group output budget to `32768` tokens (auto-healing legacy `8192` configs) and transparently continues truncated answers up to 2 times without interrupting chat.
- **Context-Overflow Smart Failover (`v1.3.40`)**: Automatically re-ranks larger-window candidates on `CONTEXT_WINDOW_EXCEEDED` and delivers completed responses cleanly without false trailing-usage errors.
- **NVIDIA Group (`nvidia-group`)**: Auto-failover provider with **NVIDIA Group (Auto)** (`__auto__`), circuit-breaker cooldowns (20s–5m), 30s/60s watchdogs, multimodal routing, and `EMPTY_ANSWER` protection.
- **Group Health & Usage Log**: Real-time member health, probe/reset controls, daily logs in `$DSH_PROFILE_DIR/nvidia-usage.json`, and a composer dock badge.

## Installation

In DeepSeek Harness (`plugin_manager` -> `install_bundle`):

```text
github:akincansenol/dsh-nvidia-models-panel
```

## Development

```bash
npm run check
npm test
```

## Requirements

- DeepSeek Harness `>= 0.2.1-rc.2`
- Zero npm dependencies

## License

[MIT](LICENSE)
