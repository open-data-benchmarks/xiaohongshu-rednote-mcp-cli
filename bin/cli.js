#!/usr/bin/env node
import fs from "node:fs";
import {
  LIVE_XHS_CATALOG,
  buildSearchPlan,
  normalizeComments,
  filterPgyCreators,
  auditBrandSentiment,
  callLiveSocial
} from "../src/core.js";
import { startMcpServer } from "../src/mcp.js";

function parseArgs(argv) {
  const opts = {};
  const pos = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) {
      const k = a.slice(2);
      const next = argv[i + 1];
      if (!next || next.startsWith("--")) {
        opts[k] = true;
      } else {
        opts[k] = next;
        i++;
      }
    } else {
      pos.push(a);
    }
  }
  return { cmd: pos[0] || "help", pos: pos.slice(1), opts };
}

async function main() {
  const { cmd, pos, opts } = parseArgs(process.argv.slice(2));
  if (cmd === "mcp") {
    startMcpServer();
    return;
  }
  if (cmd === "catalog") {
    console.log(JSON.stringify(LIVE_XHS_CATALOG, null, 2));
    return;
  }
  if (cmd === "search") {
    const keyword = opts.keyword || pos[0] || "camping gear";
    const plan = buildSearchPlan({
      keyword,
      sort: opts.sort || "general",
      page: Number(opts.page || 1),
      maxPages: Number(opts["max-pages"] || 1),
      arm: opts.arm || "mcp"
    });
    if (opts.live) {
      plan.live_response = await callLiveSocial({
        action: "search",
        params: plan.request_payload.params,
        autoSandbox: Boolean(opts["auto-sandbox"])
      });
    }
    console.log(JSON.stringify(plan, null, 2));
    return;
  }
  if (cmd === "comments") {
    const data = opts.file ? JSON.parse(fs.readFileSync(opts.file, "utf8")) : [
      { id: "c1", nickname: "Alice", content: "很好用已回购", like_count: 14, ip_location: "上海", sub_comments: [{ id: "c1-1", nickname: "Bob", content: "同推荐", like_count: 3, ip_location: "北京" }] }
    ];
    console.log(JSON.stringify(normalizeComments(data), null, 2));
    return;
  }
  if (cmd === "pgy") {
    const data = opts.file ? JSON.parse(fs.readFileSync(opts.file, "utf8")) : [
      { creator_id: "u1", name: "StudioA", followers: 85000, avg_engagement: 3200, price_usd: 420, niche: "beauty" },
      { creator_id: "u2", name: "StudioB", followers: 120000, avg_engagement: 6000, price_usd: 600, niche: "beauty" }
    ];
    console.log(JSON.stringify(filterPgyCreators(data, {
      minFollowers: Number(opts["min-followers"] || 10000),
      maxCpeUsd: opts["max-cpe"] ? Number(opts["max-cpe"]) : null,
      niche: opts.niche || null,
      requestedPages: Number(opts.pages || 10)
    }), null, 2));
    return;
  }
  if (cmd === "sentiment") {
    const items = opts.file ? JSON.parse(fs.readFileSync(opts.file, "utf8")) : [
      { id: "n1", title: "实测推荐", content: "真心好用，已经回购三次" },
      { id: "n2", title: "避雷预警", content: "接口 461 报错一直抓不到评论" }
    ];
    console.log(JSON.stringify(auditBrandSentiment({
      brand: opts.brand || "DemoBrand",
      items,
      httpStatus: Number(opts.status || 200),
      monthlyRequests: Number(opts["monthly-requests"] || 10000),
      arm: opts.arm || "a"
    }), null, 2));
    return;
  }
  console.log("xiaohongshu-rednote-mcp-cli v0.1.0: search | comments | pgy | sentiment | catalog | mcp");
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
