import type { Site } from "./site";
// Agent-discovery surface: robots.txt, sitemap.xml, and the MCP Server
// Card. Kept out of worker.ts for readability — these three are all "here's
// how to find/crawl this wiki" metadata, as opposed to worker.ts's job of
// serving the wiki's actual content.
//
// Policy baked in here (robots + Content-Signal): this site exists to be
// read by agents — it ships its own markdown format and MCP server — so the
// default posture is permissive. /mcp is disallowed not for policy
// reasons but because it's a protocol endpoint, not a crawlable page.
// Change the Content-Signal line if your content's licence doesn't allow
// AI training.

export function robotsTxt(origin: string): string {
  const aiBots = ["GPTBot", "OAI-SearchBot", "ChatGPT-User", "ClaudeBot", "Claude-Web", "Google-Extended", "CCBot"];
  const aiBlocks = aiBots.map((bot) => `User-agent: ${bot}\nAllow: /`).join("\n\n");

  return `User-agent: *
Allow: /
Disallow: /mcp

${aiBlocks}

Content-Signal: ai-train=yes, search=yes, ai-input=yes

Sitemap: ${origin}/sitemap.xml
`;
}

function escapeXml(str: string): string {
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

// Lists every `<prefix>/**.md` object in the CONTENT bucket for this
// deployment and turns each into a page URL — same key<->path convention as
// worker.ts's `toKey` (index.md -> "/", everything else drops the ".md").
export async function sitemapXml(bucket: R2Bucket, prefix: string, origin: string): Promise<string> {
  const urls: { loc: string; lastmod?: string }[] = [];
  let cursor: string | undefined;
  do {
    const listing: R2Objects = await bucket.list({ prefix: `${prefix}/`, cursor });
    for (const obj of listing.objects) {
      if (!obj.key.endsWith(".md")) continue;
      const rest = obj.key.slice(prefix.length); // "/index.md" or "/guides/intro.md"
      const path = rest === "/index.md" ? "/" : rest.slice(0, -3);
      urls.push({ loc: origin + path, lastmod: obj.uploaded.toISOString().slice(0, 10) });
    }
    cursor = listing.truncated ? listing.cursor : undefined;
  } while (cursor);

  const body = urls
    .map((u) => `  <url>\n    <loc>${escapeXml(u.loc)}</loc>\n    <lastmod>${u.lastmod}</lastmod>\n  </url>`)
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`;
}

// API catalog (RFC 9727) — points agents at the one real API surface this
// deployment exposes (the MCP endpoint) and its two descriptive documents:
// the MCP Server Card as its machine-readable description (`service-desc`;
// there's no OpenAPI spec here, MCP is the API contract) and the site root
// as human docs (`service-doc`). No `status` link — there's no dedicated
// health endpoint to point it at, and pointing it at "/" would just
// duplicate `service-doc` under a misleading label.
export function apiCatalog(origin: string): string {
  const catalog = {
    linkset: [
      {
        anchor: `${origin}/mcp`,
        links: [
          { rel: "service-desc", href: `${origin}/.well-known/mcp/server-card.json`, type: "application/json" },
          { rel: "service-doc", href: `${origin}/` },
        ],
      },
    ],
  };
  return JSON.stringify(catalog, null, 2);
}

// ARD (Agentic Resource Discovery) capability manifest — a registry-facing
// sibling of the MCP Server Card below: same underlying server, but in the
// shape agenticresourcediscovery.org registries expect (urn identifier,
// representativeQueries for their semantic index).
export function aiCatalog(origin: string, prefix: string, site: Site): string {
  const host = new URL(origin).host;
  const catalog = {
    specVersion: "1.0",
    host: { displayName: site.name, identifier: site.homeUrl || origin },
    entries: [
      {
        identifier: `urn:air:${host}:server:${prefix}`,
        displayName: `${site.name} MCP`,
        type: "application/mcp-server-card+json",
        url: `${origin}/.well-known/mcp/server-card.json`,
        representativeQueries: [
          `List every page in ${site.name}`,
          `Search ${site.name} for a topic or keyword`,
          `Retrieve a specific page from ${site.name}`,
        ],
      },
    ],
  };
  return JSON.stringify(catalog, null, 2);
}

// MCP Server Card (SEP-1649, schema still stabilizing) — a static
// description of the MCP server worker.ts serves at /mcp (see src/mcp.ts).
export function mcpServerCard(origin: string, prefix: string, site: Site): string {
  const card = {
    $schema: "https://modelcontextprotocol.io/schemas/server-card/draft",
    serverInfo: { name: `${site.name} MCP`, version: "1.0.0" },
    description: `MCP server exposing the "${prefix}" content of ${site.name} for AI agents.`,
    transport: [{ type: "streamable-http", url: `${origin}/mcp` }],
    capabilities: { tools: true },
    tools: [
      { name: "get_all", description: "Returns the index of every page in this wiki, with the exact paths needed for \"get\"." },
      { name: "get", description: "Retrieves the full markdown content of one page (path as returned by \"get_all\")." },
      { name: "search", description: "Semantic search (Cloudflare AI Search) over this wiki's content for a topic or keyword." },
    ],
  };
  return JSON.stringify(card, null, 2);
}
