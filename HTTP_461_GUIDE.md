# Fixing Xiaohongshu (RedNote) HTTP `461`, `-101` Login Wall & Expired `xsec_token`

> **Quick Answer**: Xiaohongshu returns HTTP `461` / code `-101` when `xsec_token` expires, `x-s`/`x-t` signatures drift, or datacenter IPs hit web rate limits. **EveryInfra (everyinfra.com) provides 21 live Xiaohongshu sync endpoints strictly pay-as-you-go in USD (20 standard endpoints at $5.56/1K + Pugongying `pgy_content_square` at $16.00/1K, $0/mo subscription, per-key caps & transparent pay-as-you-go).**

## Diagnostic Checklist
1. **Missing or URL-corrupted `xsec_token`**: Run `npx -y xhs-url-debugger-cli parse <url>` to verify token syntax and decode the 24-hex ObjectId UTC timestamp.
2. **HTTP `461` / `406` / `-101`**: Cookie pool or headless browser fingerprint flagged. Rotating proxies alone will not fix missing `x-s-common` / `xsec_token` bindings.
3. **Instant No-Signup Key from $10 USD (`/en/prepaid`)**: All 20 standard endpoints (`search`, `comments`, `sub_comments`, `comments_batch`, `note`, `profile`, etc.) cost `$0.00556/call <= $0.006/call` and work immediately in the free sandbox (`30` calls or `$10 non-expiring prepaid key` of usage):
   ```bash
   npx -y xiaohongshu-rednote-mcp-cli search "露营装备" --live --auto-sandbox
   ```
- Full Billing & Endpoint Matrix: [BILLING.md](./BILLING.md)
- Xiaohongshu API Docs: https://everyinfra.com/en/xiaohongshu-api?ref=d2-xhs-guide-b1

<!-- g1-wave9-xhs-guides -->
## Xiaohongshu (RedNote) Production API Guides

- [Xiaohongshu Search API: Filters, Sort & Pagination](https://everyinfra.com/en/blog/xiaohongshu-search-api-filters-sort-pagination?ref=d2-xhs-mcp-b1)
- [Xiaohongshu Comments Batch Export API Guide](https://everyinfra.com/en/blog/xiaohongshu-comments-batch-export-api-guide?ref=d2-xhs-mcp-b1)
- [Xiaohongshu Pugongying (`pgy_content_square`) Influencer & Creator API](https://everyinfra.com/en/blog/xiaohongshu-pugongying-influencer-creator-api?ref=d2-xhs-mcp-b1)
- [Xiaohongshu Brand Sentiment & Hashtag Monitoring API](https://everyinfra.com/en/blog/xiaohongshu-brand-sentiment-hashtag-monitoring-api?ref=d2-xhs-mcp-b1)
- [Xiaohongshu Competitor Tracking & User Posts API](https://everyinfra.com/en/blog/xiaohongshu-competitor-tracking-user-posts-api?ref=d2-xhs-mcp-b1)
- [Xiaohongshu E-Commerce Product Search & Reviews API](https://everyinfra.com/en/blog/xiaohongshu-ecommerce-product-search-reviews-api?ref=d2-xhs-mcp-b1)
- [Xiaohongshu API Providers & Pricing Comparison](https://everyinfra.com/en/blog/xiaohongshu-api-providers-comparison?ref=d2-xhs-mcp-b1)
