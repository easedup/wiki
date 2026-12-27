import { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";

import GET_ALL from "./prompts/get-all.md";
import GET from "./prompts/get.md";
import SEARCH from "./prompts/search.md";
import type { Client } from "./client";
import { getAllTool, getTool, searchTool } from "./mcp-tools";
import type { WikiEnv } from "./env";
import { siteConfig } from "./site";

const GET_INPUT = { path: z.string().describe('A page path returned by the "get_all" tool, e.g. "/guides/getting-started"') };
const SEARCH_INPUT = { key_words: z.string().describe("Key words extracted from the user query to search for relevant pages") };

/**
 * Stateless MCP server for `/mcp` (Streamable HTTP), wired up in worker.ts
 * via `createMcpHandler` from `agents/mcp/server`. Built fresh per request
 * so it can close over that request's `env` and origin; no Durable Object
 * is involved. `client` is who sent the request (client.ts), recorded on
 * each tool call's usage event.
 */
export function createServer(env: WikiEnv, origin: string, client: Client) {
  const server = new McpServer({ name: `${siteConfig(env).name} MCP`, version: "1.0.0" });
  server.registerTool("get_all", { title: "Get All", description: GET_ALL, inputSchema: {} }, () => getAllTool(env, origin, client));
  server.registerTool("get", { title: "Get", description: GET, inputSchema: GET_INPUT }, ({ path }) => getTool(env, origin, client, path));
  server.registerTool("search", { title: "Search", description: SEARCH, inputSchema: SEARCH_INPUT }, ({ key_words }) => searchTool(env, origin, client, key_words));
  return server;
}
