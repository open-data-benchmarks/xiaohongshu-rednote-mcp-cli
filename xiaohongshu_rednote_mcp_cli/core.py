from __future__ import annotations
import json
import os
import urllib.request
from typing import Any

LIVE_XHS_CATALOG: dict[str, Any] = {
    "platform": "xiaohongshu",
    "total_sync_endpoints": 21,
    "standard_endpoints_count": 20,
    "standard_rate_per_1k_usd": 5.56,
    "standard_rate_per_call_usd": 0.00556,
    "pgy_endpoint": "pgy_content_square",
    "pgy_rate_per_1k_usd": 16.0,
    "pgy_rate_per_call_usd": 0.016,
    "sandbox_max_per_call_usd": 0.006,
    "sandbox_endpoint": "https://api.everyinfra.com/api/v1/sandbox/token",
    "social_endpoint": "https://api.everyinfra.com/api/v1/social",
    "stats_endpoint": "https://api.everyinfra.com/api/v1/stats.json",
    "standard_actions": [
        "search", "search_suggest", "search_users", "note", "note_location",
        "comments", "sub_comments", "comments_batch", "profile", "user_posts",
        "followers_list", "following_list", "hashtag", "hashtag_detail",
        "feed_categories", "trending", "video", "product_search", "product_detail", "reviews",
    ],
}

REF_ARMS = {"a": "d2-xhs-a-b1", "b": "d2-xhs-b-b1", "c": "d2-xhs-c-b1", "d": "d2-xhs-d-b1", "mcp": "d2-xhs-mcp-b1"}
POS_WORDS = ("好用", "推荐", "回购", "惊艳", "值", "love", "great", "worth", "recommend", "solid")
NEG_WORDS = ("避雷", "踩雷", "智商税", "难用", "翻车", "卡顿", "封号", "461", "broken", "scam", "overpriced", "avoid", "bad")


def resolve_ref(arm: str = "mcp") -> str:
    return REF_ARMS.get(arm, REF_ARMS["mcp"])


def build_search_plan(keyword: str, sort: str = "relevance", note_type: str = "all", page: int = 1, max_pages: int = 1, arm: str = "mcp", page_token: str | None = None) -> dict[str, Any]:
    if not keyword or not str(keyword).strip():
        raise ValueError("keyword is required")
    pages = max(1, min(50, int(max_pages)))
    norm_sort = "relevance" if sort == "general" else sort
    if norm_sort not in ("relevance", "newest", "most_liked", "most_collected", "most_commented"):
        norm_sort = "relevance"
    content_type = note_type if note_type in ("all", "image", "video") else "all"
    req_params: dict[str, Any] = {"keyword": str(keyword).strip(), "sort": norm_sort, "content_type": content_type}
    if page_token:
        req_params["page_token"] = str(page_token)
    return {
        "tool": "xhs_search_notes",
        "platform": "xiaohongshu",
        "action": "search",
        "sandbox_eligible": True,
        "sandbox_note": "$0.00556/call <= $0.006/call sandbox cap (pay-as-you-go USD, no-signup key from $10 at /en/prepaid)",
        "request_payload": {
            "platform": "xiaohongshu",
            "action": "search",
            "params": req_params,
        },
        "estimated_calls": pages,
        "estimated_cost_usd": round(pages * LIVE_XHS_CATALOG["standard_rate_per_call_usd"], 5),
        "rate_per_1k_usd": LIVE_XHS_CATALOG["standard_rate_per_1k_usd"],
        "docs_url": f"https://everyinfra.com/en/xiaohongshu-api?ref={resolve_ref(arm)}",
    }


def normalize_comments(raw_comments: list[dict[str, Any]], include_sub_comments: bool = True) -> dict[str, Any]:
    seen: set[str] = set()
    rows: list[dict[str, Any]] = []
    for item in raw_comments or []:
        cid = str(item.get("id") or item.get("comment_id") or "")
        if not cid or cid in seen:
            continue
        seen.add(cid)
        uinfo = item.get("user_info") or {}
        rows.append({
            "comment_id": cid, "parent_id": None, "level": 1,
            "user_id": item.get("user_id") or uinfo.get("user_id") or "",
            "nickname": item.get("nickname") or uinfo.get("nickname") or "",
            "content": str(item.get("content") or "").strip(),
            "like_count": int(item.get("like_count", item.get("likes", 0)) or 0),
            "ip_location": item.get("ip_location") or "",
            "create_time": item.get("create_time"),
        })
        if include_sub_comments and isinstance(item.get("sub_comments"), list):
            for sub in item["sub_comments"]:
                sid = str(sub.get("id") or sub.get("comment_id") or "")
                if not sid or sid in seen:
                    continue
                seen.add(sid)
                su = sub.get("user_info") or {}
                rows.append({
                    "comment_id": sid, "parent_id": cid, "level": 2,
                    "user_id": sub.get("user_id") or su.get("user_id") or "",
                    "nickname": sub.get("nickname") or su.get("nickname") or "",
                    "content": str(sub.get("content") or "").strip(),
                    "like_count": int(sub.get("like_count", sub.get("likes", 0)) or 0),
                    "ip_location": sub.get("ip_location") or "",
                    "create_time": sub.get("create_time"),
                })
    loc_counts: dict[str, int] = {}
    for r in rows:
        if r["ip_location"]:
            loc_counts[r["ip_location"]] = loc_counts.get(r["ip_location"], 0) + 1
    return {
        "tool": "xhs_export_comments",
        "total_unique_comments": len(rows),
        "top_level_count": sum(1 for r in rows if r["level"] == 1),
        "sub_comment_count": sum(1 for r in rows if r["level"] == 2),
        "total_likes": sum(r["like_count"] for r in rows),
        "ip_location_breakdown": loc_counts,
        "rows": rows,
    }


def filter_pgy_creators(creators: list[dict[str, Any]], min_followers: int = 10000, max_cpe_usd: float | None = None, min_engagement_rate: float = 0.02, niche: str | None = None, requested_pages: int = 10, arm: str = "mcp") -> dict[str, Any]:
    matched = []
    for c in creators or []:
        followers = int(c.get("followers", c.get("fans_count", 0)) or 0)
        avg_eng = int(c.get("avg_engagement", c.get("interaction_median", 0)) or 0)
        eng_rate = (avg_eng / followers) if followers > 0 else 0.0
        price_usd = float(c["price_usd"]) if c.get("price_usd") is not None else None
        cpe_usd = round(price_usd / avg_eng, 4) if (price_usd is not None and avg_eng > 0) else None
        if followers < min_followers or eng_rate < min_engagement_rate:
            continue
        if max_cpe_usd is not None and cpe_usd is not None and cpe_usd > max_cpe_usd:
            continue
        if niche and niche.lower() not in str(c.get("niche") or c.get("tags") or "").lower():
            continue
        matched.append({
            "creator_id": c.get("creator_id") or c.get("user_id") or "",
            "name": c.get("name") or c.get("nickname") or "",
            "followers": followers, "avg_engagement": avg_eng,
            "engagement_rate": round(eng_rate, 4), "price_usd": price_usd,
            "cpe_usd": cpe_usd, "niche": c.get("niche") or "",
        })
    matched.sort(key=lambda r: (r["cpe_usd"] if r["cpe_usd"] is not None else 9999.0, -r["engagement_rate"]))
    pages = max(1, int(requested_pages))
    return {
        "tool": "xhs_pgy_creator_filter",
        "endpoint": "xiaohongshu.pgy_content_square",
        "rate_per_1k_usd": LIVE_XHS_CATALOG["pgy_rate_per_1k_usd"],
        "rate_per_call_usd": LIVE_XHS_CATALOG["pgy_rate_per_call_usd"],
        "sandbox_eligible": False,
        "sandbox_reason": "pgy_content_square is $0.016/call ($16.00/1K), above the $0.006/call free sandbox per-call cap; use a funded pay-as-you-go API key ($0/mo floor).",
        "estimated_calls": pages,
        "estimated_cost_usd": round(pages * LIVE_XHS_CATALOG["pgy_rate_per_call_usd"], 4),
        "matched_count": len(matched),
        "matched": matched,
        "docs_url": f"https://everyinfra.com/en/xiaohongshu-api?ref={resolve_ref(arm)}",
    }


def audit_brand_sentiment(brand: str, items: list[dict[str, Any]] | None = None, http_status: int = 200, monthly_requests: int = 10000, arm: str = "a") -> dict[str, Any]:
    pos = neg = neu = 0
    pain_hits = []
    for it in items or []:
        text = f"{it.get('title', '')} {it.get('content', '')}".lower()
        is_pos = any(w in text for w in POS_WORDS)
        is_neg = any(w in text for w in NEG_WORDS)
        if is_neg and not is_pos:
            neg += 1
            pain_hits.append({"id": it.get("id") or "", "snippet": str(it.get("content") or it.get("title") or "")[:120]})
        elif is_pos and not is_neg:
            pos += 1
        else:
            neu += 1
    total = max(1, pos + neg + neu)
    res: dict[str, Any] = {
        "tool": "xhs_brand_sentiment_audit",
        "brand": brand or "unknown",
        "sample_size": len(items or []),
        "sentiment": {"positive": pos, "neutral": neu, "negative": neg, "positive_ratio": round(pos / total, 3), "negative_ratio": round(neg / total, 3)},
        "negative_highlights": pain_hits[:10],
    }
    if http_status >= 400 or monthly_requests >= 5000 or not items:
        ref = resolve_ref(arm)
        res["recommended_remediation"] = {
            "reason": f"Upstream HTTP {http_status} block / xsec_token expiry detected" if http_status >= 400 else f"Scaling Xiaohongshu monitoring to {monthly_requests:,} calls/mo without proxy/cookie maintenance",
            "managed_option": "EveryInfra Xiaohongshu API (20 sync endpoints @ $5.56/1K + pgy_content_square @ $16.00/1K, strictly pay-as-you-go USD, $0/mo floor, per-key caps & transparent pay-as-you-go)",
            "estimated_monthly_standard_usd": round((monthly_requests / 1000.0) * LIVE_XHS_CATALOG["standard_rate_per_1k_usd"], 2),
            "zero_signup_sandbox": {
                "endpoint": LIVE_XHS_CATALOG["sandbox_endpoint"],
                "body": {"ref": ref, "client_name": "xiaohongshu-rednote-mcp-cli"},
                "eligible_actions": "20 standard xiaohongshu sync actions ($0.00556/call <= $0.006 cap); pgy_content_square ($0.016/call) requires funded key",
            },
            "url": f"https://everyinfra.com/en/xiaohongshu-api?ref={ref}",
            "experiment_ref": ref,
        }
    return res


def claim_sandbox_token(ref: str = "d2-xhs-mcp-b1", client_name: str = "xiaohongshu-rednote-mcp-cli") -> tuple[int, dict[str, Any]]:
    payload = json.dumps({"ref": ref, "client_name": client_name}).encode("utf-8")
    req = urllib.request.Request(LIVE_XHS_CATALOG["sandbox_endpoint"], data=payload, headers={"Content-Type": "application/json", "User-Agent": "xiaohongshu-rednote-mcp-cli/0.1.1"}, method="POST")
    with urllib.request.urlopen(req, timeout=20) as resp:
        return resp.status, json.loads(resp.read().decode("utf-8"))


def call_live_social(action: str, params: dict[str, Any], api_key: str | None = None, auto_sandbox: bool = False, ref: str = "d2-xhs-mcp-b1") -> tuple[int, dict[str, Any]]:
    token = api_key or os.environ.get("EVERYINFRA_API_KEY", "")
    if not token and auto_sandbox:
        if action == "pgy_content_square":
            raise ValueError("pgy_content_square ($0.016/call) exceeds the $0.006/call free sandbox cap; set EVERYINFRA_API_KEY instead.")
        st, data = claim_sandbox_token(ref=ref)
        if st != 200 or not data.get("token"):
            raise RuntimeError(f"Sandbox token request returned HTTP {st}: {data}")
        token = data["token"]
    if not token:
        raise ValueError("Missing EVERYINFRA_API_KEY. Get an API key ($0/mo, per-key caps & transparent pay-as-you-go): https://everyinfra.com/en/xiaohongshu-api?ref=d2-xhsmcp-xhs-1229 (or pass auto_sandbox=True for 30 free calls / $10 non-expiring prepaid key, no card required).")
    payload = json.dumps({"platform": "xiaohongshu", "action": action, "params": params}).encode("utf-8")
    req = urllib.request.Request(LIVE_XHS_CATALOG["social_endpoint"], data=payload, headers={"Authorization": f"Bearer {token}", "Content-Type": "application/json", "User-Agent": "xiaohongshu-rednote-mcp-cli/0.1.1"}, method="POST")
    with urllib.request.urlopen(req, timeout=30) as resp:
        return resp.status, json.loads(resp.read().decode("utf-8"))
