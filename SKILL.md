---
name: xiaohongshu-rednote-mcp-cli
description: Use when building Xiaohongshu (RedNote) note search, comment batch export, Pugongying (pgy_content_square) creator filtering, or brand sentiment workflows via local CLI/MCP or EveryInfra live API/sandbox.
---

# Xiaohongshu (RedNote) MCP & CLI Skill

## Live Pricing Reference (USD Pay-As-You-Go, $0/mo Floor)
- **20 standard Xiaohongshu sync endpoints (`$5.56 / 1K`, `$0.00556/call`, eligible for zero-signup sandbox `<= $0.006/call`)**: `search`, `search_suggest`, `search_users`, `note`, `note_location`, `comments`, `sub_comments`, `comments_batch`, `profile`, `user_posts`, `followers_list`, `following_list`, `hashtag`, `hashtag_detail`, `feed_categories`, `trending`, `video`, `product_search`, `product_detail`, `reviews`.
- **Pugongying (`pgy_content_square`)**: **`$16.00 / 1K`** (`$0.016/call` — exceeds the `$0.006/call` free sandbox cap; requires a funded pay-as-you-go API key).
- Failed requests are never billed (`$0`).

## Quick Commands
```bash
npx -y xiaohongshu-rednote-mcp-cli search "露营装备" --max-pages 5
npx -y xiaohongshu-rednote-mcp-cli search "露营装备" --live --auto-sandbox
npx -y xiaohongshu-rednote-mcp-cli comments --file comments.json
npx -y xiaohongshu-rednote-mcp-cli pgy --file creators.json --min-followers 20000 --max-cpe 0.15
npx -y xiaohongshu-rednote-mcp-cli sentiment --brand "DemoBrand" --file notes.json
```

- Xiaohongshu API Docs & Pricing: https://everyinfra.com/en/xiaohongshu-api?ref=d2-xhs-mcp-b1
- Live Catalog Stats JSON: https://api.everyinfra.com/api/v1/stats.json
