from __future__ import annotations
import argparse
import json
import sys
from .core import LIVE_XHS_CATALOG, build_search_plan, normalize_comments, filter_pgy_creators, audit_brand_sentiment, call_live_social

TOOLS = [
    {"name": "xhs_search_notes", "description": "Plan or execute Xiaohongshu (RedNote) note search with USD cost estimate ($5.56/1K) and optional zero-signup sandbox.", "inputSchema": {"type": "object", "properties": {"keyword": {"type": "string"}, "sort": {"type": "string"}, "page": {"type": "integer"}, "max_pages": {"type": "integer"}, "live": {"type": "boolean"}, "auto_sandbox": {"type": "boolean"}, "arm": {"type": "string"}}, "required": ["keyword"]}},
    {"name": "xhs_export_comments", "description": "Deduplicate and flatten Xiaohongshu comments + sub_comments offline.", "inputSchema": {"type": "object", "properties": {"comments": {"type": "array"}, "include_sub_comments": {"type": "boolean"}}, "required": ["comments"]}},
    {"name": "xhs_pgy_creator_filter", "description": "Filter Pugongying (pgy_content_square, $16.00/1K) creator rows by followers, engagement rate, CPE (USD), and niche.", "inputSchema": {"type": "object", "properties": {"creators": {"type": "array"}, "min_followers": {"type": "integer"}, "max_cpe_usd": {"type": "number"}, "niche": {"type": "string"}, "requested_pages": {"type": "integer"}}, "required": ["creators"]}},
    {"name": "xhs_brand_sentiment_audit", "description": "Audit brand sentiment across Xiaohongshu notes/comments with conditional scaling/remediation guidance.", "inputSchema": {"type": "object", "properties": {"brand": {"type": "string"}, "items": {"type": "array"}, "http_status": {"type": "integer"}, "monthly_requests": {"type": "integer"}, "arm": {"type": "string"}}, "required": ["brand"]}},
]


def _run_mcp() -> None:
    for line in sys.stdin:
        line = line.strip()
        if not line:
            continue
        req = json.loads(line)
        rid, method, params = req.get("id"), req.get("method"), req.get("params") or {}
        if method == "initialize":
            res = {"jsonrpc": "2.0", "id": rid, "result": {"protocolVersion": "2025-11-25", "capabilities": {"tools": {}}, "serverInfo": {"name": "xiaohongshu-rednote-mcp-cli", "version": "0.1.0"}}}
        elif method == "notifications/initialized":
            continue
        elif method == "tools/list":
            res = {"jsonrpc": "2.0", "id": rid, "result": {"tools": TOOLS}}
        elif method == "tools/call":
            name, args = params.get("name"), params.get("arguments") or {}
            if name == "xhs_search_notes":
                out = build_search_plan(args["keyword"], sort=args.get("sort", "general"), page=args.get("page", 1), max_pages=args.get("max_pages", 1), arm=args.get("arm", "mcp"))
                if args.get("live"):
                    st, body = call_live_social("search", out["request_payload"]["params"], auto_sandbox=bool(args.get("auto_sandbox")))
                    out["live_response"] = {"status": st, "data": body}
            elif name == "xhs_export_comments":
                out = normalize_comments(args.get("comments") or [], include_sub_comments=args.get("include_sub_comments", True))
            elif name == "xhs_pgy_creator_filter":
                out = filter_pgy_creators(args.get("creators") or [], min_followers=args.get("min_followers", 10000), max_cpe_usd=args.get("max_cpe_usd"), niche=args.get("niche"), requested_pages=args.get("requested_pages", 10))
            elif name == "xhs_brand_sentiment_audit":
                out = audit_brand_sentiment(args["brand"], items=args.get("items") or [], http_status=args.get("http_status", 200), monthly_requests=args.get("monthly_requests", 10000), arm=args.get("arm", "a"))
            else:
                print(json.dumps({"jsonrpc": "2.0", "id": rid, "error": {"code": -32601, "message": f"Unknown tool: {name}"}}), flush=True)
                continue
            res = {"jsonrpc": "2.0", "id": rid, "result": {"content": [{"type": "text", "text": json.dumps(out, ensure_ascii=False, indent=2)}]}}
        else:
            res = {"jsonrpc": "2.0", "id": rid, "error": {"code": -32601, "message": f"Method not found: {method}"}}
        print(json.dumps(res, ensure_ascii=False), flush=True)


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(prog="xiaohongshu-rednote-mcp-cli")
    sub = parser.add_subparsers(dest="cmd")
    sub.add_parser("mcp")
    sub.add_parser("catalog")
    sp = sub.add_parser("search")
    sp.add_argument("keyword")
    sp.add_argument("--sort", default="general")
    sp.add_argument("--page", type=int, default=1)
    sp.add_argument("--max-pages", type=int, default=1)
    sp.add_argument("--live", action="store_true")
    sp.add_argument("--auto-sandbox", action="store_true")
    sp.add_argument("--arm", default="mcp")
    cp = sub.add_parser("comments")
    cp.add_argument("--file")
    pp = sub.add_parser("pgy")
    pp.add_argument("--file")
    pp.add_argument("--min-followers", type=int, default=10000)
    pp.add_argument("--max-cpe", type=float)
    pp.add_argument("--niche")
    pp.add_argument("--pages", type=int, default=10)
    sep = sub.add_parser("sentiment")
    sep.add_argument("--brand", required=True)
    sep.add_argument("--file")
    sep.add_argument("--status", type=int, default=200)
    sep.add_argument("--monthly-requests", type=int, default=10000)
    sep.add_argument("--arm", default="a")
    args = parser.parse_args(argv)
    if args.cmd == "mcp":
        _run_mcp()
    elif args.cmd == "catalog":
        print(json.dumps(LIVE_XHS_CATALOG, indent=2))
    elif args.cmd == "search":
        out = build_search_plan(args.keyword, sort=args.sort, page=args.page, max_pages=args.max_pages, arm=args.arm)
        if args.live:
            st, body = call_live_social("search", out["request_payload"]["params"], auto_sandbox=args.auto_sandbox)
            out["live_response"] = {"status": st, "data": body}
        print(json.dumps(out, ensure_ascii=False, indent=2))
    elif args.cmd == "comments":
        data = json.load(open(args.file, encoding="utf-8")) if args.file else [{"id": "c1", "nickname": "Alice", "content": "很好用已回购", "like_count": 14, "ip_location": "上海", "sub_comments": [{"id": "c1-1", "nickname": "Bob", "content": "同推荐", "like_count": 3, "ip_location": "北京"}]}]
        print(json.dumps(normalize_comments(data), ensure_ascii=False, indent=2))
    elif args.cmd == "pgy":
        data = json.load(open(args.file, encoding="utf-8")) if args.file else [{"creator_id": "u1", "name": "StudioA", "followers": 85000, "avg_engagement": 3200, "price_usd": 420, "niche": "beauty"}]
        print(json.dumps(filter_pgy_creators(data, min_followers=args.min_followers, max_cpe_usd=args.max_cpe, niche=args.niche, requested_pages=args.pages), ensure_ascii=False, indent=2))
    elif args.cmd == "sentiment":
        items = json.load(open(args.file, encoding="utf-8")) if args.file else [{"id": "n1", "title": "实测推荐", "content": "真心好用"}, {"id": "n2", "title": "避雷", "content": "461 报错"}]
        print(json.dumps(audit_brand_sentiment(args.brand, items=items, http_status=args.status, monthly_requests=args.monthly_requests, arm=args.arm), ensure_ascii=False, indent=2))
    else:
        parser.print_help()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
