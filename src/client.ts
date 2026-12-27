// Who made a request, recorded on every usage event (see track() in
// mcp-tools.ts) so reports can tell people from AI agents and crawlers.
//
//   browser  a person using a web browser
//   agent    an AI assistant fetching on a person's behalf: MCP clients,
//            and user-triggered fetchers such as ChatGPT-User or Claude-User
//   crawler  automated traffic nobody asked for in the moment: search and
//            AI training crawlers, link previews, scripts and HTTP libraries
//   unknown  nothing to go on (no user-agent, or a browser-like one without
//            the headers real browsers send)
//
// Mostly guessed from the user-agent, which callers can set to anything, so
// treat the split as an estimate. Cloudflare's own bot signals are used when
// the zone has them (`verifiedBot` and the score need Bot Management).
// Nothing here identifies a person: no IP address, no full user-agent.

export type ClientKind = "browser" | "agent" | "crawler" | "unknown";

export interface Client {
  client: ClientKind;
  /** A short product name, e.g. "Chrome", "Claude-User", "GPTBot", "python-httpx". */
  client_name: string;
  /** Network the request came from (0 when unknown). */
  asn: number;
  /** ISO country code, or "" when unknown. */
  country: string;
  /** Cloudflare verified bot (Bot Management only; otherwise false). */
  verified_bot: boolean;
  /** Cloudflare bot score 1-99, lower is more bot-like (Bot Management only; otherwise 0). */
  bot_score: number;
}

// First match wins, so more specific names come before broader ones.
const KNOWN: [RegExp, string, ClientKind][] = [
  // AI assistants fetching because a person asked.
  [/ChatGPT-User/i, "ChatGPT-User", "agent"],
  [/Claude-User/i, "Claude-User", "agent"],
  [/claude-code/i, "Claude Code", "agent"],
  [/Perplexity-User/i, "Perplexity-User", "agent"],
  [/MistralAI-User/i, "MistralAI-User", "agent"],
  [/Google-Agent|Gemini-Deep-Research/i, "Google-Agent", "agent"],
  [/meta-externalfetcher/i, "Meta-ExternalFetcher", "agent"],
  [/DuckAssistBot/i, "DuckAssistBot", "agent"],
  [/openai-mcp/i, "OpenAI MCP", "agent"],
  [/Cursor/i, "Cursor", "agent"],
  // AI crawlers.
  [/GPTBot/i, "GPTBot", "crawler"],
  [/OAI-SearchBot/i, "OAI-SearchBot", "crawler"],
  [/Claude-SearchBot/i, "Claude-SearchBot", "crawler"],
  [/ClaudeBot|anthropic-ai/i, "ClaudeBot", "crawler"],
  [/PerplexityBot/i, "PerplexityBot", "crawler"],
  [/Google-Extended/i, "Google-Extended", "crawler"],
  [/Applebot-Extended/i, "Applebot-Extended", "crawler"],
  [/meta-externalagent/i, "Meta-ExternalAgent", "crawler"],
  [/Bytespider/i, "Bytespider", "crawler"],
  [/CCBot/i, "CCBot", "crawler"],
  [/Amazonbot/i, "Amazonbot", "crawler"],
  [/cohere-ai/i, "cohere-ai", "crawler"],
  // Search engines, SEO tools and link previews.
  [/Googlebot|Google-InspectionTool|GoogleOther/i, "Googlebot", "crawler"],
  [/bingbot/i, "Bingbot", "crawler"],
  [/Applebot/i, "Applebot", "crawler"],
  [/DuckDuckBot/i, "DuckDuckBot", "crawler"],
  [/YandexBot/i, "YandexBot", "crawler"],
  [/Baiduspider/i, "Baiduspider", "crawler"],
  [/AhrefsBot/i, "AhrefsBot", "crawler"],
  [/SemrushBot/i, "SemrushBot", "crawler"],
  [/facebookexternalhit/i, "Facebook preview", "crawler"],
  [/Slackbot/i, "Slackbot", "crawler"],
  [/Twitterbot/i, "Twitterbot", "crawler"],
  [/LinkedInBot/i, "LinkedInBot", "crawler"],
  [/Discordbot/i, "Discordbot", "crawler"],
  [/HeadlessChrome|PhantomJS|Puppeteer|Playwright/i, "Headless browser", "crawler"],
];

// HTTP libraries and command-line tools: scripts on the site, but the usual
// way MCP clients and agent platforms call /mcp.
const LIBRARY = /^(curl|wget|python-requests|python-httpx|python-urllib|aiohttp|axios|node-fetch|node|undici|got|okhttp|Go-http-client|Java|Apache-HttpClient|libwww-perl|Ruby|Deno|Bun|reqwest|httpie)\b/i;

const GENERIC_BOT = /bot\b|crawl|spider|slurp|scrape|fetcher|monitor|uptime|preview/i;

function browserName(ua: string): string {
  if (/Edg\//.test(ua)) return "Edge";
  if (/OPR\/|Opera/.test(ua)) return "Opera";
  if (/Firefox\//.test(ua)) return "Firefox";
  if (/Chrome\/|CriOS\//.test(ua)) return "Chrome";
  if (/Safari\//.test(ua)) return "Safari";
  return "Browser";
}

// The first product token, e.g. "python-httpx/0.28.1 ..." -> "python-httpx".
function productName(ua: string): string {
  return ua.trim().split(/[\s/;(]/)[0].slice(0, 40) || "(none)";
}

/**
 * Classifies a request. Pass `mcp: true` for requests to the MCP endpoint:
 * whatever calls it is an MCP client, so anything that isn't a named crawler
 * counts as an agent.
 */
export function classify(request: Request, { mcp = false } = {}): Client {
  const ua = request.headers.get("user-agent") ?? "";
  const cf = ((request as { cf?: Record<string, unknown> }).cf ?? {}) as Record<string, any>;
  const bm = (cf.botManagement ?? {}) as { verifiedBot?: boolean; score?: number };
  const base = {
    asn: typeof cf.asn === "number" ? cf.asn : 0,
    country: typeof cf.country === "string" ? cf.country : "",
    verified_bot: bm.verifiedBot === true,
    bot_score: typeof bm.score === "number" ? bm.score : 0,
  };

  const known = KNOWN.find(([pattern]) => pattern.test(ua));
  if (known) return { client: known[2], client_name: known[1], ...base };
  if (base.verified_bot) return { client: "crawler", client_name: productName(ua), ...base };
  if (mcp) return { client: "agent", client_name: ua ? productName(ua) : "(none)", ...base };
  if (!ua) return { client: "unknown", client_name: "(none)", ...base };
  if (LIBRARY.test(ua)) return { client: "crawler", client_name: productName(ua), ...base };
  if (GENERIC_BOT.test(ua)) return { client: "crawler", client_name: productName(ua), ...base };

  if (/^Mozilla\//.test(ua)) {
    // Real browsers send fetch metadata (all current engines) or client
    // hints; most scripts that borrow a browser user-agent send neither.
    const looksReal = request.headers.has("sec-fetch-mode") || request.headers.has("sec-ch-ua") || request.headers.has("accept-language");
    if (base.bot_score > 0 && base.bot_score < 30) return { client: "crawler", client_name: browserName(ua), ...base };
    return { client: looksReal ? "browser" : "unknown", client_name: browserName(ua), ...base };
  }
  return { client: "unknown", client_name: productName(ua), ...base };
}
