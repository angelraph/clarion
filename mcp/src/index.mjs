#!/usr/bin/env node
// Clarion MCP server: lets AI agents check Clarion results before acting
// on them. Speaks MCP over stdio (newline-delimited JSON-RPC 2.0) with no
// dependencies, so `node src/index.mjs` is the whole install.

import { createInterface } from "node:readline";
import { verifyPrice, verifyRandomness, verifySettlement, REALMS } from "./clarion.mjs";

const VERSION = "1.0.0";

const TOOLS = [
  {
    name: "verify_randomness",
    description:
      "Check a Clarion beacon random number before using it. Fetches the revealed secrets from the chain, recomputes the result locally, and compares it with the stored one. Also reports whether cheating would have cost more than the value at stake. Only act if safe_to_act is true.",
    inputSchema: {
      type: "object",
      properties: { request_id: { type: "string", description: "Beacon request id, e.g. \"12\" (beacon v6), or \"v5/1\" for the previous generation" } },
      required: ["request_id"],
    },
  },
  {
    name: "get_verified_price",
    description:
      "Get a Clarion oracle price that has been independently recomputed. Fetches every fresh attester sample and its stake, recomputes the stake-weighted median locally, and compares it with the published price. Returns no price when the oracle lacks a fresh quorum. Only act if safe_to_act is true.",
    inputSchema: {
      type: "object",
      properties: { symbol: { type: "string", description: "Feed symbol, e.g. \"GNOT/USD\"" } },
      required: ["symbol"],
    },
  },
  {
    name: "verify_settlement",
    description:
      "Check a Clarion Settle YES/NO market resolution against the oracle's own price history before paying out on it.",
    inputSchema: {
      type: "object",
      properties: { resolution_id: { type: "string", description: "Settle resolution id" } },
      required: ["resolution_id"],
    },
  },
];

const INSTRUCTIONS =
  "Clarion results are checkable. Before acting on any Clarion random number, price, or market resolution, call the matching tool and proceed only when safe_to_act is true. If verified is false, tell the user what failed instead of acting.";

async function callTool(name, args = {}) {
  switch (name) {
    case "verify_randomness":
      return verifyRandomness(args.request_id);
    case "get_verified_price":
      return verifyPrice(args.symbol);
    case "verify_settlement":
      return verifySettlement(args.resolution_id);
    default:
      throw Object.assign(new Error(`unknown tool ${name}`), { code: -32602 });
  }
}

async function handle(msg) {
  const { id, method, params } = msg;
  switch (method) {
    case "initialize":
      return {
        protocolVersion: params?.protocolVersion ?? "2025-06-18",
        capabilities: { tools: {} },
        serverInfo: { name: "clarion", version: VERSION },
        instructions: INSTRUCTIONS,
      };
    case "ping":
      return {};
    case "tools/list":
      return { tools: TOOLS };
    case "tools/call": {
      try {
        const result = await callTool(params?.name, params?.arguments);
        return {
          content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
          structuredContent: result,
          isError: false,
        };
      } catch (err) {
        if (err.code === -32602) throw err;
        return { content: [{ type: "text", text: `Could not verify: ${err.message}` }], isError: true };
      }
    }
    default:
      if (id === undefined) return undefined; // notification, e.g. notifications/initialized
      throw Object.assign(new Error(`method not found: ${method}`), { code: -32601 });
  }
}

function send(obj) {
  process.stdout.write(JSON.stringify(obj) + "\n");
}

const rl = createInterface({ input: process.stdin });
rl.on("line", async (line) => {
  if (!line.trim()) return;
  let msg;
  try {
    msg = JSON.parse(line);
  } catch {
    send({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "parse error" } });
    return;
  }
  try {
    const result = await handle(msg);
    if (msg.id !== undefined && result !== undefined) send({ jsonrpc: "2.0", id: msg.id, result });
  } catch (err) {
    if (msg.id !== undefined) send({ jsonrpc: "2.0", id: msg.id, error: { code: err.code ?? -32603, message: err.message } });
  }
});

process.stderr.write(`clarion mcp ${VERSION} ready (beacon ${REALMS.beacon})\n`);
