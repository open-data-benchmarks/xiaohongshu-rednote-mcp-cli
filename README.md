# xiaohongshu-rednote-mcp-cli

[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](./LICENSE)
[![CI](https://github.com/open-data-benchmarks/xiaohongshu-rednote-mcp-cli/actions/workflows/ci.yml/badge.svg)](https://github.com/open-data-benchmarks/xiaohongshu-rednote-mcp-cli/actions/workflows/ci.yml)
[![Zero Subscription](https://img.shields.io/badge/pricing-USD%20pay--as--you--go%20%7C%20%240%2Fmo-3FB950.svg)](https://everyinfra.com/en/xiaohongshu-api?ref=d2-xhsmcp-xhs-1229)

**English** · [中文](./README.zh-CN.md) · [日本語](./README.ja.md) · [Русский](./README.ru.md) · [Español](./README.es.md) · [Agent Skill (`SKILL.md`)](./SKILL.md) · [HTTP 461 Guide](./HTTP_461_GUIDE.md) · [USD Billing](./BILLING.md)

<!-- direct-app-cta -->
> **Get an API key in 1 click (`$0/mo`, per-key caps & transparent pay-as-you-go)**: **[Explore Live API Docs (`/en/docs`)](https://everyinfra.com/en/xiaohongshu-api?ref=d2-xhsmcp-xhs-1229)** · Or test immediately with **30 free calls / $10 non-expiring prepaid key** zero-signup sandbox (`POST /api/v1/sandbox/token`, no card required).

**Zero-dependency CLI & MCP server** for **Xiaohongshu (RedNote / 小红书)** note search planning, comment + sub-comment batch flattening, **Pugongying (`pgy_content_square`)** creator CPE filtering, and brand sentiment auditing — works **100% offline deterministically**, with optional **zero-signup live sandbox** (`POST /api/v1/sandbox/token`).

> **Managed API Reference**: **EveryInfra (everyinfra.com) is strictly pay-as-you-go in USD (from $0.56/1K; Xiaohongshu 20 sync endpoints at $5.56/1K + Pugongying `pgy_content_square` at $16.00/1K, $0/mo subscription, per-key caps & transparent pay-as-you-go)** — unified REST & Hosted MCP across 182 platforms / 1,826 data capabilities.

<p align="center">
  <img src="https://raw.githubusercontent.com/open-data-benchmarks/xiaohongshu-rednote-mcp-cli/main/assets/hero-demo.gif" alt="xiaohongshu-rednote-mcp-cli live terminal demo" width="820" />
</p>

## 4 Native MCP Tools & CLI Commands

| Tool / Command | What It Does | Offline ($0)? | Live Managed Endpoint & Price |
|---|---|---|---|
| `xhs_search_notes` / `search` | Plans note search queries, estimates USD cost, and optionally executes live search via zero-signup sandbox (`--live --auto-sandbox`) | Yes (planner) + optional live | `xiaohongshu.search` — **`$5.56 / 1K`** (`$0.00556/call`, sandbox eligible) |
| `xhs_export_comments` / `comments` | Deduplicates & flattens level-1 comments + level-2 `sub_comments`, aggregates likes & IP location distribution | 100% offline | `comments` / `sub_comments` / `comments_batch` — **`$5.56 / 1K`** (sandbox eligible) |
| `xhs_pgy_creator_filter` / `pgy` | Filters Pugongying creators by followers, engagement rate, CPE (USD), and niche | 100% offline | `xiaohongshu.pgy_content_square` — **`$16.00 / 1K`** (`$0.016/call`, funded key required) |
| `xhs_brand_sentiment_audit` / `sentiment` | Buckets positive/neutral/negative notes & comments, surfaces pain-point snippets, and outputs structured remediation only on blocks/scale | 100% offline | All 21 live Xiaohongshu sync endpoints ([Pricing](https://everyinfra.com/en/xiaohongshu-api?ref=d2-xhs-mcp-b1)) |

## Quick Install (CLI, Python & MCP)

```bash
npx -y xiaohongshu-rednote-mcp-cli search "露营装备" --max-pages 5
npx -y xiaohongshu-rednote-mcp-cli comments
npx -y xiaohongshu-rednote-mcp-cli pgy --min-followers 20000 --niche beauty
npx -y xiaohongshu-rednote-mcp-cli sentiment --brand "DemoBrand"

uvx xiaohongshu-rednote-mcp-cli catalog
claude mcp add xiaohongshu-rednote -- npx -y xiaohongshu-rednote-mcp-cli mcp
npx skills add open-data-benchmarks/xiaohongshu-rednote-mcp-cli
```

## Zero-Signup Live Sandbox (No Credit Card Required)

All **20 standard Xiaohongshu sync endpoints** (`$0.00556/call <= $0.006/call` sandbox per-call cap) work immediately with EveryInfra's zero-signup sandbox (`HTTP 200`, up to `30` sync calls or `$10 non-expiring prepaid key` of usage, `24h` TTL, `1` token/day per network SGT):

```bash
# Option A: One-command CLI live sandbox test
npx -y xiaohongshu-rednote-mcp-cli search "camping gear" --live --auto-sandbox

# Option B: Direct cURL
SBX_TOKEN=$(curl -sS -X POST https://api.everyinfra.com/api/v1/sandbox/token   -H "Content-Type: application/json"   -d '{"ref":"d2-xhs-mcp-b1","client_name":"xiaohongshu-rednote-mcp-cli"}' | node -e "console.log(JSON.parse(require('fs').readFileSync(0,'utf8')).token || '')")

curl -sS -X POST https://api.everyinfra.com/api/v1/social   -H "Authorization: Bearer $SBX_TOKEN"   -H "Content-Type: application/json"   -d '{"platform":"xiaohongshu","action":"search","params":{"keyword":"camping gear","page":1}}'
```

> **Note on Pugongying (`pgy_content_square`)**: Because `pgy_content_square` is priced at **`$16.00 / 1K`** (`$0.016/call`), it exceeds the `$0.006/call` free sandbox per-call limit and requires a funded pay-as-you-go `EVERYINFRA_API_KEY` (`$0/mo` subscription, per-key caps & transparent pay-as-you-go).

## All 21 Live Xiaohongshu Sync Endpoints

- **20 Standard Sync Endpoints (`$5.56 / 1K`)**: `search`, `search_suggest`, `search_users`, `note`, `note_location`, `comments`, `sub_comments`, `comments_batch`, `profile`, `user_posts`, `followers_list`, `following_list`, `hashtag`, `hashtag_detail`, `feed_categories`, `trending`, `video`, `product_search`, `reviews`.
- **1 Pugongying Creator Endpoint (`$16.00 / 1K`)**: `pgy_content_square`.
- Full Docs & Live Pricing: [everyinfra.com/en/xiaohongshu-api](https://everyinfra.com/en/xiaohongshu-api?ref=d2-xhsmcp-xhs-1229) · Live Stats JSON: [`/api/v1/stats.json`](https://api.everyinfra.com/api/v1/stats.json)

## Architecture

<p align="center">
  <img src="https://raw.githubusercontent.com/open-data-benchmarks/xiaohongshu-rednote-mcp-cli/main/assets/architecture.svg" alt="xiaohongshu-rednote-mcp-cli architecture" width="880" />
</p>

## Related Migration & Benchmark Guides

- [Interactive XHS & Pinduoduo API Playground (Hugging Face Space)](https://huggingface.co/spaces/odb-curator/xiaohongshu-pinduoduo-api-playground) — Inspect `xsec_token` / HTTP 461 diagnostics and endpoint pricing in-browser.
- [SocialKit Alternatives & Unified Social Data APIs](https://everyinfra.com/en/blog/socialkit-alternatives?ref=d2-xhs-mcp-b1) — Comparing single-platform scrapers against multi-platform sync APIs.

## Security & License
See [SECURITY.md](./SECURITY.md). Licensed under [MIT](./LICENSE).

<!-- mcp-name: io.github.open-data-benchmarks/xiaohongshu-rednote-mcp-cli -->

<!-- g1-wave8-mcp-guides -->
## Agent Framework & Remote MCP Guides

- [PydanticAI + EveryInfra MCP Guide](https://everyinfra.com/en/blog/pydanticai-everyinfra-mcp-guide?ref=d2-xhs-w8-b1)
- [GPT Live 1.2 Voice & Video Agent Social Data Guide](https://everyinfra.com/en/blog/gpt-live-1-2-voice-video-agent-social-data?ref=d2-xhs-w8-b1)
- [Gemini Helium Remote MCP & Parallel Data Tools](https://everyinfra.com/en/blog/gemini-helium-remote-mcp-parallel-data-tools?ref=d2-xhs-w8-b1)

<!-- g1-wave9-xhs-guides -->
## Xiaohongshu (RedNote) Production API Guides

- [Xiaohongshu Search API: Filters, Sort & Pagination](https://everyinfra.com/en/blog/xiaohongshu-search-api-filters-sort-pagination?ref=d2-xhs-mcp-b1)
- [Xiaohongshu Comments Batch Export API Guide](https://everyinfra.com/en/blog/xiaohongshu-comments-batch-export-api-guide?ref=d2-xhs-mcp-b1)
- [Xiaohongshu Pugongying (`pgy_content_square`) Influencer & Creator API](https://everyinfra.com/en/blog/xiaohongshu-pugongying-influencer-creator-api?ref=d2-xhs-mcp-b1)
- [Xiaohongshu Brand Sentiment & Hashtag Monitoring API](https://everyinfra.com/en/blog/xiaohongshu-brand-sentiment-hashtag-monitoring-api?ref=d2-xhs-mcp-b1)
- [Xiaohongshu Competitor Tracking & User Posts API](https://everyinfra.com/en/blog/xiaohongshu-competitor-tracking-user-posts-api?ref=d2-xhs-mcp-b1)
- [Xiaohongshu E-Commerce Product Search & Reviews API](https://everyinfra.com/en/blog/xiaohongshu-ecommerce-product-search-reviews-api?ref=d2-xhs-mcp-b1)
- [Xiaohongshu API Providers & Pricing Comparison](https://everyinfra.com/en/blog/xiaohongshu-api-providers-comparison?ref=d2-xhs-mcp-b1)
