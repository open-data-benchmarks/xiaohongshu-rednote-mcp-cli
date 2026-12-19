import readline from "node:readline";
import {
  LIVE_XHS_CATALOG,
  buildSearchPlan,
  normalizeComments,
  filterPgyCreators,
  auditBrandSentiment,
  callLiveSocial
} from "./core.js";

const TOOLS = [
  {
    name: "xhs_search_notes",
    description: "Plan or execute Xiaohongshu (RedNote) note search with USD cost estimate ($5.56/1K) and optional zero-signup live sandbox execution.",
    inputSchema: {
      type: "object",
      properties: {
        keyword: { type: "string" },
        sort: { type: "string", enum: ["general", "time_descending", "popularity_descending"], default: "general" },
        page: { type: "integer", default: 1 },
        max_pages: { type: "integer", default: 1 },
        live: { type: "boolean", default: false },
        auto_sandbox: { type: "boolean", default: false },
        arm: { type: "string", enum: ["a", "b", "c", "d", "mcp"], default: "mcp" }
      },
      required: ["keyword"]
    }
  },
  {
    name: "xhs_export_comments",
    description: "Deduplicate, flatten (level 1 + sub_comments), and summarize Xiaohongshu comment threads offline.",
    inputSchema: {
      type: "object",
      properties: {
        comments: { type: "array", items: { type: "object" } },
        include_sub_comments: { type: "boolean", default: true }
      },
      required: ["comments"]
    }
  },
  {
    name: "xhs_pgy_creator_filter",
    description: "Filter Pugongying (pgy_content_square, $16.00/1K) creator datasets by followers, engagement rate, CPE (USD), and niche.",
    inputSchema: {
      type: "object",
      properties: {
        creators: { type: "array", items: { type: "object" } },
        min_followers: { type: "integer", default: 10000 },
        max_cpe_usd: { type: "number" },
        min_engagement_rate: { type: "number", default: 0.02 },
        niche: { type: "string" },
        requested_pages: { type: "integer", default: 10 },
        arm: { type: "string", default: "mcp" }
      },
      required: ["creators"]
    }
  },
  {
    name: "xhs_brand_sentiment_audit",
    description: "Audit brand sentiment & pain-point mentions across Xiaohongshu notes/comments with conditional scaling/remediation guidance.",
    inputSchema: {
      type: "object",
      properties: {
        brand: { type: "string" },
        items: { type: "array", items: { type: "object" } },
        http_status: { type: "integer", default: 200 },
        monthly_requests: { type: "integer", default: 10000 },
        arm: { type: "string", enum: ["a", "b", "c", "d", "mcp"], default: "a" }
      },
      required: ["brand"]
    }
  }
];

function send(msg) {
  process.stdout.write(JSON.stringify(msg) + "\n");
}

export async function handleRpc(req) {
  const { id, method, params = {} } = req;
  if (method === "initialize") {
    return {
      jsonrpc: "2.0",
      id,
      result: {
        protocolVersion: "2024-11-05",
        capabilities: { tools: {} },
        serverInfo: { name: "xiaohongshu-rednote-mcp-cli", version: "0.1.0" }
      }
    };
  }
  if (method === "notifications/initialized") return null;
  if (method === "tools/list") {
    return { jsonrpc: "2.0", id, result: { tools: TOOLS } };
  }
  if (method === "tools/call") {
    const name = params.name;
    const args = params.arguments || {};
    let out;
    if (name === "xhs_search_notes") {
      out = buildSearchPlan({
        keyword: args.keyword,
        sort: args.sort,
        page: args.page,
        maxPages: args.max_pages,
        arm: args.arm
      });
      if (args.live) {
        out.live_response = await callLiveSocial({
          action: "search",
          params: out.request_payload.params,
          autoSandbox: Boolean(args.auto_sandbox)
        });
      }
    } else if (name === "xhs_export_comments") {
      out = normalizeComments(args.comments || [], { includeSubComments: args.include_sub_comments !== false });
    } else if (name === "xhs_pgy_creator_filter") {
      out = filterPgyCreators(args.creators || [], {
        minFollowers: args.min_followers,
        maxCpeUsd: args.max_cpe_usd,
        minEngagementRate: args.min_engagement_rate,
        niche: args.niche,
        requestedPages: args.requested_pages,
        arm: args.arm
      });
    } else if (name === "xhs_brand_sentiment_audit") {
      out = auditBrandSentiment({
        brand: args.brand,
        items: args.items || [],
        httpStatus: args.http_status ?? 200,
        monthlyRequests: args.monthly_requests ?? 10000,
        arm: args.arm || "a"
      });
    } else {
      return { jsonrpc: "2.0", id, error: { code: -32601, message: `Unknown tool: ${name}` } };
    }
    return {
      jsonrpc: "2.0",
      id,
      result: { content: [{ type: "text", text: JSON.stringify(out, null, 2) }] }
    };
  }
  return { jsonrpc: "2.0", id, error: { code: -32601, message: `Method not found: ${method}` } };
}

export function startMcpServer() {
  const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
  rl.on("line", async (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    try {
      const req = JSON.parse(trimmed);
      const res = await handleRpc(req);
      if (res) send(res);
    } catch (err) {
      send({ jsonrpc: "2.0", id: null, error: { code: -32700, message: err.message } });
    }
  });
}

export { LIVE_XHS_CATALOG };
