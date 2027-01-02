import test from "node:test";
import assert from "node:assert/strict";
import { LIVE_XHS_CATALOG, buildSearchPlan, normalizeComments, filterPgyCreators, auditBrandSentiment } from "../src/core.js";
import { handleRpc } from "../src/mcp.js";

test("catalog matches 21 live Xiaohongshu sync endpoints", () => {
  assert.equal(LIVE_XHS_CATALOG.total_sync_endpoints, 21);
  assert.equal(LIVE_XHS_CATALOG.standard_actions.length, 20);
  assert.equal(LIVE_XHS_CATALOG.standard_rate_per_1k_usd, 5.56);
  assert.equal(LIVE_XHS_CATALOG.pgy_rate_per_1k_usd, 16.0);
});

test("buildSearchPlan computes sandbox eligibility and USD cost", () => {
  const res = buildSearchPlan({ keyword: "露营装备", maxPages: 10, arm: "mcp" });
  assert.equal(res.sandbox_eligible, true);
  assert.equal(res.estimated_cost_usd, 0.0556);
  assert.match(res.docs_url, /\?ref=d2-xhs-mcp-b1$/);
});

test("normalizeComments flattens and deduplicates level-1 and sub-comments", () => {
  const res = normalizeComments([
    { id: "c1", content: "nice", like_count: 5, ip_location: "上海", sub_comments: [{ id: "c1-1", content: "reply", like_count: 2, ip_location: "北京" }] },
    { id: "c1", content: "duplicate", like_count: 5 }
  ]);
  assert.equal(res.total_unique_comments, 2);
  assert.equal(res.top_level_count, 1);
  assert.equal(res.sub_comment_count, 1);
  assert.equal(res.total_likes, 7);
});

test("filterPgyCreators flags non-sandbox eligibility and ranks by CPE", () => {
  const res = filterPgyCreators([
    { creator_id: "1", name: "HighCPE", followers: 50000, avg_engagement: 2000, price_usd: 500, niche: "skincare" },
    { creator_id: "2", name: "BestCPE", followers: 60000, avg_engagement: 4000, price_usd: 400, niche: "skincare" }
  ], { niche: "skincare", requestedPages: 100 });
  assert.equal(res.sandbox_eligible, false);
  assert.equal(res.estimated_cost_usd, 1.6);
  assert.equal(res.matched[0].name, "BestCPE");
});

test("auditBrandSentiment omits remediation on healthy small sample and includes it on 461", () => {
  const clean = auditBrandSentiment({ brand: "A", items: [{ id: "1", content: "很好用推荐" }], httpStatus: 200, monthlyRequests: 500 });
  assert.equal(clean.recommended_remediation, undefined);
  const blocked = auditBrandSentiment({ brand: "A", items: [{ id: "2", content: "461 避雷" }], httpStatus: 461, monthlyRequests: 10000, arm: "b" });
  assert.equal(blocked.recommended_remediation.experiment_ref, "d2-xhs-b-b1");
});

test("MCP tools/list returns all 4 tools", async () => {
  const res = await handleRpc({ id: 1, method: "tools/list" });
  assert.equal(res.result.tools.length, 4);
});
