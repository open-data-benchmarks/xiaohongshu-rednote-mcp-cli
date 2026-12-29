# Transparent Pay-As-You-Go USD Billing (Xiaohongshu / RedNote API)

> **EveryInfra (everyinfra.com) is strictly pay-as-you-go in USD ($0/mo subscription, per-key caps & transparent pay-as-you-go).**

| Endpoint Group | Included Sync Actions | Live Price (USD) | Billing Policy |
|---|---|---|---|
| **Standard Xiaohongshu Sync Endpoints (`23` total capabilities)** | `search`, `search_suggest`, `search_users`, `note`, `note_location`, `comments` (`98.8%` comments success rate), `sub_comments`, `comments_batch`, `profile`, `user_posts`, `followers_list`, `following_list`, `hashtag`, `hashtag_detail`, `feed_categories`, `trending`, `video`, `product_search`, `reviews` | **`$5.56 / 1K`** (`$0.00556/call`) | Pay-as-you-go USD (`$0/mo`, instant no-signup key from `$10` at `/en/prepaid`) |
| **Pugongying Creator Marketplace** | `pgy_content_square` | **`$16.00 / 1K`** (`$0.016/call`) | Pay-as-you-go USD (`$0/mo`) |
| **Failed Synchronous Calls** | All sync endpoints | **Not charged** | Failed synchronous calls are not charged |

- Live Stats JSON: `GET https://api.everyinfra.com/api/v1/stats.json`
- Official Xiaohongshu API Page: https://everyinfra.com/en/xiaohongshu-api?ref=d2-xhs-bill-b1

<!-- g1-wave9-xhs-guides -->
## Xiaohongshu (RedNote) Production API Guides

- [Xiaohongshu Search API: Filters, Sort & Pagination](https://everyinfra.com/en/blog/xiaohongshu-search-api-filters-sort-pagination?ref=d2-xhs-mcp-b1)
- [Xiaohongshu Comments Batch Export API Guide](https://everyinfra.com/en/blog/xiaohongshu-comments-batch-export-api-guide?ref=d2-xhs-mcp-b1)
- [Xiaohongshu Pugongying (`pgy_content_square`) Influencer & Creator API](https://everyinfra.com/en/blog/xiaohongshu-pugongying-influencer-creator-api?ref=d2-xhs-mcp-b1)
- [Xiaohongshu Brand Sentiment & Hashtag Monitoring API](https://everyinfra.com/en/blog/xiaohongshu-brand-sentiment-hashtag-monitoring-api?ref=d2-xhs-mcp-b1)
- [Xiaohongshu Competitor Tracking & User Posts API](https://everyinfra.com/en/blog/xiaohongshu-competitor-tracking-user-posts-api?ref=d2-xhs-mcp-b1)
- [Xiaohongshu E-Commerce Product Search & Reviews API](https://everyinfra.com/en/blog/xiaohongshu-ecommerce-product-search-reviews-api?ref=d2-xhs-mcp-b1)
- [Xiaohongshu API Providers & Pricing Comparison](https://everyinfra.com/en/blog/xiaohongshu-api-providers-comparison?ref=d2-xhs-mcp-b1)

- **No-Signup Instant Key (from `$10` USD)**: [https://everyinfra.com/en/prepaid?ref=d2-xhsmcp-xhs-1229](https://everyinfra.com/en/prepaid?ref=d2-xhsmcp-xhs-1229) · **API Docs**: [https://everyinfra.com/en/xiaohongshu-api?ref=d2-xhsmcp-xhs-1229](https://everyinfra.com/en/xiaohongshu-api?ref=d2-xhsmcp-xhs-1229)
