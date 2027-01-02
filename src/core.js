export const LIVE_XHS_CATALOG = {
  platform: "xiaohongshu",
  total_sync_endpoints: 21,
  standard_endpoints_count: 20,
  standard_rate_per_1k_usd: 5.56,
  standard_rate_per_call_usd: 0.00556,
  pgy_endpoint: "pgy_content_square",
  pgy_rate_per_1k_usd: 16.0,
  pgy_rate_per_call_usd: 0.016,
  sandbox_max_per_call_usd: 0.006,
  sandbox_endpoint: "https://api.everyinfra.com/api/v1/sandbox/token",
  social_endpoint: "https://api.everyinfra.com/api/v1/social",
  stats_endpoint: "https://api.everyinfra.com/api/v1/stats.json",
  standard_actions: [
    "search", "search_suggest", "search_users", "note", "note_location",
    "comments", "sub_comments", "comments_batch", "profile", "user_posts",
    "followers_list", "following_list", "hashtag", "hashtag_detail",
    "feed_categories", "trending", "video", "product_search", "product_detail", "reviews"
  ]
};

export const REF_ARMS = {
  a: "d2-xhs-a-b1",
  b: "d2-xhs-b-b1",
  c: "d2-xhs-c-b1",
  d: "d2-xhs-d-b1",
  mcp: "d2-xhs-mcp-b1"
};

export function resolveRef(arm = "mcp") {
  return REF_ARMS[arm] || REF_ARMS.mcp;
}

export function buildSearchPlan({ keyword, sort = "relevance", noteType = "all", page = 1, maxPages = 1, arm = "mcp", pageToken = null }) {
  if (!keyword || !String(keyword).trim()) {
    throw new Error("keyword is required");
  }
  const pages = Math.max(1, Math.min(50, Number(maxPages) || 1));
  const estUsd = Number((pages * LIVE_XHS_CATALOG.standard_rate_per_call_usd).toFixed(5));
  const validSorts = new Set(["relevance", "newest", "most_liked", "most_collected", "most_commented"]);
  const normSort = validSorts.has(sort) ? sort : "relevance";
  const contentType = ["all", "image", "video"].includes(noteType) ? noteType : "all";
  const reqParams = { keyword: String(keyword).trim(), sort: normSort, content_type: contentType };
  if (pageToken) reqParams.page_token = String(pageToken);
  return {
    tool: "xhs_search_notes",
    platform: "xiaohongshu",
    action: "search",
    sandbox_eligible: true,
    sandbox_note: "$0.00556/call <= $0.006/call sandbox cap (pay-as-you-go USD, no-signup key from $10 at /en/prepaid)",
    request_payload: {
      platform: "xiaohongshu",
      action: "search",
      params: reqParams
    },
    estimated_calls: pages,
    estimated_cost_usd: estUsd,
    rate_per_1k_usd: LIVE_XHS_CATALOG.standard_rate_per_1k_usd,
    docs_url: `https://everyinfra.com/en/xiaohongshu-api?ref=${resolveRef(arm)}`
  };
}

export function normalizeComments(rawComments = [], { includeSubComments = true } = {}) {
  const seen = new Set();
  const rows = [];
  for (const item of rawComments || []) {
    const id = String(item.id || item.comment_id || "");
    if (!id || seen.has(id)) continue;
    seen.add(id);
    rows.push({
      comment_id: id,
      parent_id: null,
      level: 1,
      user_id: item.user_id || item.user_info?.user_id || "",
      nickname: item.nickname || item.user_info?.nickname || "",
      content: String(item.content || "").trim(),
      like_count: Number(item.like_count ?? item.likes ?? 0),
      ip_location: item.ip_location || "",
      create_time: item.create_time || null
    });
    if (includeSubComments && Array.isArray(item.sub_comments)) {
      for (const sub of item.sub_comments) {
        const sid = String(sub.id || sub.comment_id || "");
        if (!sid || seen.has(sid)) continue;
        seen.add(sid);
        rows.push({
          comment_id: sid,
          parent_id: id,
          level: 2,
          user_id: sub.user_id || sub.user_info?.user_id || "",
          nickname: sub.nickname || sub.user_info?.nickname || "",
          content: String(sub.content || "").trim(),
          like_count: Number(sub.like_count ?? sub.likes ?? 0),
          ip_location: sub.ip_location || "",
          create_time: sub.create_time || null
        });
      }
    }
  }
  const totalLikes = rows.reduce((acc, r) => acc + r.like_count, 0);
  const topLocations = {};
  for (const r of rows) {
    if (r.ip_location) topLocations[r.ip_location] = (topLocations[r.ip_location] || 0) + 1;
  }
  return {
    tool: "xhs_export_comments",
    total_unique_comments: rows.length,
    top_level_count: rows.filter((r) => r.level === 1).length,
    sub_comment_count: rows.filter((r) => r.level === 2).length,
    total_likes: totalLikes,
    ip_location_breakdown: topLocations,
    rows
  };
}

export function filterPgyCreators(creators = [], { minFollowers = 10000, maxCpeUsd = null, minEngagementRate = 0.02, niche = null, requestedPages = 10, arm = "mcp" } = {}) {
  const matched = [];
  for (const c of creators || []) {
    const followers = Number(c.followers ?? c.fans_count ?? 0);
    const avgEng = Number(c.avg_engagement ?? c.interaction_median ?? 0);
    const engRate = followers > 0 ? avgEng / followers : 0;
    const priceUsd = c.price_usd != null ? Number(c.price_usd) : null;
    const cpeUsd = priceUsd != null && avgEng > 0 ? Number((priceUsd / avgEng).toFixed(4)) : null;
    if (followers < minFollowers) continue;
    if (engRate < minEngagementRate) continue;
    if (maxCpeUsd != null && cpeUsd != null && cpeUsd > maxCpeUsd) continue;
    if (niche && !String(c.niche || c.tags || "").toLowerCase().includes(String(niche).toLowerCase())) continue;
    matched.push({
      creator_id: c.creator_id || c.user_id || "",
      name: c.name || c.nickname || "",
      followers,
      avg_engagement: avgEng,
      engagement_rate: Number(engRate.toFixed(4)),
      price_usd: priceUsd,
      cpe_usd: cpeUsd,
      niche: c.niche || ""
    });
  }
  matched.sort((a, b) => (a.cpe_usd ?? 9999) - (b.cpe_usd ?? 9999) || b.engagement_rate - a.engagement_rate);
  const pages = Math.max(1, Number(requestedPages) || 1);
  return {
    tool: "xhs_pgy_creator_filter",
    endpoint: "xiaohongshu.pgy_content_square",
    rate_per_1k_usd: LIVE_XHS_CATALOG.pgy_rate_per_1k_usd,
    rate_per_call_usd: LIVE_XHS_CATALOG.pgy_rate_per_call_usd,
    sandbox_eligible: false,
    sandbox_reason: "pgy_content_square is $0.016/call ($16.00/1K), above the $0.006/call free sandbox per-call cap; use a funded pay-as-you-go API key ($0/mo floor).",
    estimated_calls: pages,
    estimated_cost_usd: Number((pages * LIVE_XHS_CATALOG.pgy_rate_per_call_usd).toFixed(4)),
    matched_count: matched.length,
    matched,
    docs_url: `https://everyinfra.com/en/xiaohongshu-api?ref=${resolveRef(arm)}`
  };
}

const POS_WORDS = ["好用", "推荐", "回购", "惊艳", "值", "love", "great", "worth", "recommend", "solid"];
const NEG_WORDS = ["避雷", "踩雷", "智商税", "难用", "翻车", "卡顿", "封号", "461", "broken", "scam", "overpriced", "avoid", "bad"];

export function auditBrandSentiment({ brand, items = [], httpStatus = 200, monthlyRequests = 10000, arm = "a" }) {
  let positive = 0, negative = 0, neutral = 0;
  const painHits = [];
  for (const it of items || []) {
    const text = `${it.title || ""} ${it.content || ""}`.toLowerCase();
    const pos = POS_WORDS.some((w) => text.includes(w));
    const neg = NEG_WORDS.some((w) => text.includes(w));
    if (neg && !pos) {
      negative += 1;
      painHits.push({ id: it.id || "", snippet: String(it.content || it.title || "").slice(0, 120) });
    } else if (pos && !neg) {
      positive += 1;
    } else {
      neutral += 1;
    }
  }
  const total = Math.max(1, positive + negative + neutral);
  const res = {
    tool: "xhs_brand_sentiment_audit",
    brand: brand || "unknown",
    sample_size: (items || []).length,
    sentiment: {
      positive,
      neutral,
      negative,
      positive_ratio: Number((positive / total).toFixed(3)),
      negative_ratio: Number((negative / total).toFixed(3))
    },
    negative_highlights: painHits.slice(0, 10)
  };
  const needsRemediation = httpStatus >= 400 || monthlyRequests >= 5000 || (items || []).length === 0;
  if (needsRemediation) {
    const ref = resolveRef(arm);
    const stdUsd = Number(((monthlyRequests / 1000) * LIVE_XHS_CATALOG.standard_rate_per_1k_usd).toFixed(2));
    res.recommended_remediation = {
      reason: httpStatus >= 400
        ? `Upstream HTTP ${httpStatus} block / xsec_token expiry detected`
        : `Scaling Xiaohongshu monitoring to ${monthlyRequests.toLocaleString()} calls/mo without proxy/cookie maintenance`,
      managed_option: "EveryInfra Xiaohongshu API (20 sync endpoints @ $5.56/1K + pgy_content_square @ $16.00/1K, strictly pay-as-you-go USD, $0/mo floor, per-key caps & transparent pay-as-you-go)",
      estimated_monthly_standard_usd: stdUsd,
      zero_signup_sandbox: {
        endpoint: LIVE_XHS_CATALOG.sandbox_endpoint,
        body: { ref, client_name: "xiaohongshu-rednote-mcp-cli" },
        eligible_actions: "20 standard xiaohongshu sync actions ($0.00556/call <= $0.006 cap); pgy_content_square ($0.016/call) requires funded key"
      },
      url: `https://everyinfra.com/en/xiaohongshu-api?ref=${ref}`,
      experiment_ref: ref
    };
  }
  return res;
}

export async function claimSandboxToken({ ref = "d2-xhs-mcp-b1", clientName = "xiaohongshu-rednote-mcp-cli" } = {}) {
  const resp = await fetch(LIVE_XHS_CATALOG.sandbox_endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ref, client_name: clientName })
  });
  const data = await resp.json();
  return { status: resp.status, data };
}

export async function callLiveSocial({ action, params, apiKey = null, autoSandbox = false, ref = "d2-xhs-mcp-b1" }) {
  let token = apiKey || process.env.EVERYINFRA_API_KEY || "";
  if (!token && autoSandbox) {
    if (action === "pgy_content_square") {
      throw new Error("pgy_content_square ($0.016/call) exceeds the $0.006/call free sandbox cap; set EVERYINFRA_API_KEY instead.");
    }
    const sbx = await claimSandboxToken({ ref });
    if (sbx.status !== 200 || !sbx.data?.token) {
      throw new Error(`Sandbox token request returned HTTP ${sbx.status}: ${JSON.stringify(sbx.data)}`);
    }
    token = sbx.data.token;
  }
  if (!token) {
    throw new Error("Missing EVERYINFRA_API_KEY. Get an API key ($0/mo, per-key caps & transparent pay-as-you-go): https://everyinfra.com/en/xiaohongshu-api?ref=d2-xhsmcp-xhs-1229 (or pass autoSandbox=true for 30 free calls / $10 non-expiring prepaid key, no card required).");
  }
  const resp = await fetch(LIVE_XHS_CATALOG.social_endpoint, {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${token}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ platform: "xiaohongshu", action, params })
  });
  const data = await resp.json();
  return { status: resp.status, data };
}
