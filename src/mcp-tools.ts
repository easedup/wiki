// MCP tool logic (see mcp.ts). Every function takes `env` plus the
// request's origin (used for attribution links) and returns a plain tool
// result.
//
// `env.CONTENT_PREFIX` says which wiki this deployment serves. All
// three tools read the `CONTENT` R2 bucket under a `<prefix>/` prefix, and
// `search` queries the AI Search instance bound as `env.AI_SEARCH`, scoped
// to that prefix with a `folder` metadata filter.
import type { Client } from "./client";
import { ATTRIBUTION_META_KEY, attributionText, resolveAttribution, type Attribution } from "./attribution";
import { navToMarkdown, parseNavIndex, type NavIndex } from "./nav";
import type { WikiEnv } from "./env";
import { parseFrontmatter } from "./render";

type ToolResult = {
  content: { type: "text"; text: string }[];
  isError?: true;
  _meta?: Record<string, unknown>;
};

// The wiki's index.yml — nav tree plus its `attribution:` block. A
// missing/unreadable index still yields `{}`, so `get`/`search` keep working
// and fall back to resolveAttribution's generic statement rather than fail.
async function loadNavSafe(env: WikiEnv): Promise<NavIndex> {
  try {
    const object = await env.CONTENT.get(`${env.CONTENT_PREFIX}/index.yml`);
    return object ? parseNavIndex(await object.text()) : {};
  } catch (error: unknown) {
    console.error("index.yml load error:", error);
    return {};
  }
}

// Attribution injection: every successful tool result
// carries the licence/attribution both as a trailing text block (what the
// model reads) and as machine-readable `_meta` fields (see attribution.ts).
// Error results are left alone: they carry no content to attribute.
function attributed(text: string, attribution: Attribution): ToolResult {
  return {
    content: [
      { type: "text", text },
      { type: "text", text: attributionText(attribution) },
    ],
    _meta: { [ATTRIBUTION_META_KEY]: attribution },
  };
}

// Usage events are written as one structured log line each. With
// `observability.enabled` in wrangler.jsonc, Workers Logs indexes every field
// of a logged object, so events can be filtered and aggregated with the
// Workers Observability query builder or its Telemetry API. Every event has
// `event: "usage"`, so queries can tell them apart from ordinary logs. No
// bindings or secrets are needed, so a self-hosted copy works as-is.
//
// Exported so worker.ts can log site-only events (page_view, not_found,
// markdown_view, page_copy, chatgpt_click, claude_click, feedback) with the
// same shape.
//
// `client` says who made the request (client.ts): browser, agent, crawler
// or unknown, with a short product name, network and country.
export function track(env: WikiEnv, client: Client, tool: string, target: string, durationMs: number, resultSize: number, status: "ok" | "error", error = "") {
  console.log({
    event: "usage",
    prefix: env.CONTENT_PREFIX,
    ...client,
    tool,
    target,
    duration_ms: durationMs,
    result_size: resultSize,
    status,
    error,
  });
}

export async function getAllTool(env: WikiEnv, origin: string, client: Client): Promise<ToolResult> {
  const start = Date.now();
  try {
    // The wiki's nav tree (index.yml) doubles as its index of browsable
    // content — same source the site's left-nav panel reads (nav.ts),
    // flattened here to the markdown link list get-all.md promises ("the
    // path ... is the exact string to pass to get").
    const key = `${env.CONTENT_PREFIX}/index.yml`;
    const object = await env.CONTENT.get(key);
    if (!object) throw new Error(`Not found: ${key}`);
    const nav = parseNavIndex(await object.text());
    const text = navToMarkdown(nav);
    if (!text) throw new Error(`Empty index: ${key}`);
    track(env, client, "get_all", "", Date.now() - start, text.length, "ok");
    return attributed(text, resolveAttribution(nav, origin));
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    track(env, client, "get_all", "", Date.now() - start, 0, "error", msg);
    console.error("get_all error:", error);
    return { content: [{ type: "text", text: `Error: ${msg}` }], isError: true };
  }
}

export async function getTool(env: WikiEnv, origin: string, client: Client, path: string): Promise<ToolResult> {
  const start = Date.now();
  try {
    const [object, nav] = await Promise.all([env.CONTENT.get(`${env.CONTENT_PREFIX}${path}.md`), loadNavSafe(env)]);
    if (!object) throw new Error(`Not found: ${env.CONTENT_PREFIX}${path}.md`);
    const text = await object.text();
    // The page's own frontmatter narrows source_url/content_version/statement
    // to this document (source_url, updated, title).
    const { frontmatter } = parseFrontmatter(text);
    track(env, client, "get", path, Date.now() - start, text.length, "ok");
    return attributed(text, resolveAttribution(nav, origin, frontmatter));
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    track(env, client, "get", path, Date.now() - start, 0, "error", msg);
    console.error("get error:", error);
    return { content: [{ type: "text", text: `Error: ${msg}` }], isError: true };
  }
}

// `anchor` is the id of the chunk's most specific heading (the last one
// before its prose starts) — set only when that heading carried an explicit
// `{#id}` (see render.ts's HEADING_ID), which is exactly when render.ts
// actually attaches an `id` to the corresponding `<h#>` in the rendered
// page, i.e. exactly when `${path}#${anchor}` is a real, scrollable link
// rather than a guess.
export type SearchHit = { path: string; anchor?: string; preview: string; score: number };

// A matched chunk is a raw slice of the source .md file — sometimes that's
// prose, but it can just as easily be the frontmatter block (a chunk
// starting `---\ntitle: ...`) or a bare heading + one paragraph (`#### AC9M5N09
// {#ac9m5n09}\n\nuse mathematical modelling...`). Dumped as-is that reads as
// source code, not a search result, so `summarize` turns whichever shape it
// gets into one readable line: frontmatter's `title` when present, a " › "
// breadcrumb of any headings the chunk opens with, and the following prose
// with inline markdown syntax stripped — joined into the closest thing to a
// caption a truncated chunk can offer. It also carries the deepest heading's
// id along for the caller to link straight to that heading.
const HEADING_LINE = /^#{1,6}\s+(.*)$/;
const HEADING_ID_SUFFIX = /\s*\{#([a-z0-9-]+)\}\s*$/i;

function stripInlineMarkdown(text: string): string {
  return text
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/^[-*]\s+/gm, "")
    .replace(/\s+/g, " ")
    .trim();
}

// Splits a chunk's body into its leading run of headings (if any — a chunk
// can open mid-section, e.g. "## Strands" then "### Number" then the actual
// heading its content sits under) and the prose that follows. `anchor` is
// the last (most specific) heading's id, when it had one explicitly.
function summarizeBody(body: string): { headings: string[]; anchor?: string; prose: string } {
  const headings: string[] = [];
  let anchor: string | undefined;
  const proseLines: string[] = [];
  let sawProse = false;
  for (const line of body.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const heading = !sawProse && HEADING_LINE.exec(trimmed);
    if (heading) {
      const id = HEADING_ID_SUFFIX.exec(heading[1]);
      if (id) anchor = id[1]; // later headings are more specific, so the last id wins
      headings.push(heading[1].replace(HEADING_ID_SUFFIX, "").trim());
      continue;
    }
    sawProse = true;
    proseLines.push(trimmed);
  }
  return { headings, anchor, prose: stripInlineMarkdown(proseLines.join(" ")) };
}

function summarize(chunkText: string): { preview: string; anchor?: string } {
  const { frontmatter, body } = parseFrontmatter(chunkText);
  const { headings, anchor, prose } = summarizeBody(body);
  // A chunk that opens with the page's own H1 repeats the frontmatter
  // title verbatim (every page's body starts `# <title>`) — drop that
  // leading heading rather than show it twice.
  if (headings[0] && frontmatter.title && headings[0].toLowerCase() === frontmatter.title.toLowerCase()) {
    headings.shift();
  }
  const breadcrumb = headings.filter(Boolean).join(" › ");
  const summary = [frontmatter.title, breadcrumb, prose].filter(Boolean).join(": ");
  const preview = summary.length <= 220 ? summary : summary.slice(0, 220).replace(/\s+\S*$/, "") + "…"; // cut at a word boundary
  return { preview, anchor };
}

// The actual AI Search call, shared by the MCP `search` tool (markdown
// output, below) and the site's `/api/search` route (json.ts) behind the
// side-nav search dialog — same query, same ranking, same result shape,
// just formatted differently for an LLM vs. a browser.
async function runSearch(env: WikiEnv, key_words: string): Promise<SearchHit[]> {
  // Search is optional (the `ai_search` binding in wrangler.jsonc). Callers
  // already turn a throw into a 503 (/api/search) or an MCP tool error.
  if (!env.AI_SEARCH) {
    throw new Error('Search isn\'t configured for this wiki. Call "get_all" to browse every page instead.');
  }
  const results = await env.AI_SEARCH.search({
    query: key_words,
    ai_search_options: {
      query_rewrite: { enabled: true },
      retrieval: {
        max_num_results: 5,
        // Same folder-prefix-range trick as before, just in Vectorize's
        // native filter shape filter shape — "docs/" <= folder < "docs0" matches every object under
        // docs/ without also matching a sibling prefix like "docs-extra".
        filters: {
          folder: { $gte: `${env.CONTENT_PREFIX}/`, $lt: `${env.CONTENT_PREFIX}0` },
        },
      },
      // No `reranking` — measured against this wiki's real index, the
      // `@cf/baai/bge-reranker-base` reranker scores genuinely relevant
      // hits below even a 0.1 match_threshold for a lot of realistic
      // queries (a single word like "math", or a full question like
      // "where are fractions taught" — both come back empty with
      // reranking on, despite plain retrieval finding the right maths
      // pages at 0.4-0.6 similarity). Plain retrieval + query_rewrite
      // alone was reliable across every query pattern tried, so that's
      // what ships; revisit reranking if a future model/threshold proves
      // less trigger-happy.
    },
  });

  return (results.chunks ?? [])
    // AI Search indexes the whole `<prefix>/` prefix, so index.yml (nav
    // metadata, not a page) can surface as a low-score match on a vague
    // query — filtering to `.md` keeps only chunks that actually resolve
    // to a real path (worker.ts's `toKey`).
    .filter((match) => match.item.key.endsWith(".md"))
    .map((match) => {
      const { preview, anchor } = match.text ? summarize(match.text) : { preview: "", anchor: undefined };
      return {
        // "docs/guides/intro.md" -> "/guides/intro"
        path: "/" + match.item.key.replace(new RegExp(`^${env.CONTENT_PREFIX}/`), "").replace(/\.md$/, ""),
        anchor,
        preview,
        score: match.score,
      };
    });
}

export async function searchTool(env: WikiEnv, origin: string, client: Client, key_words: string): Promise<ToolResult> {
  const start = Date.now();
  try {
    const [hits, nav] = await Promise.all([runSearch(env, key_words), loadNavSafe(env)]);

    let resultText = `Search results for "${key_words}":\n\n`;
    if (hits.length > 0) {
      for (const hit of hits) {
        resultText += `**${hit.path}**\n`;
        if (hit.preview) resultText += `Preview: ${hit.preview}\n`;
        resultText += `Score: ${hit.score.toFixed(3)}\n---\n`;
      }
    } else {
      resultText += 'No relevant pages found for this query. Try different or broader key words, or call "get_all" to browse every page.';
    }

    track(env, client, "search", key_words, Date.now() - start, hits.length, "ok");
    // Wiki-level: hits span several pages, and `get` on any of them
    // returns that page's own, narrower attribution.
    return attributed(resultText, resolveAttribution(nav, origin));
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    track(env, client, "search", key_words, Date.now() - start, 0, "error", msg);
    console.error("search error:", error);
    return { content: [{ type: "text", text: `Error: ${msg}` }], isError: true };
  }
}

// JSON form of the same search, for the site's `/api/search` route
// (worker.ts) — the side-nav search dialog's fetch target. Tracked under a
// distinct usage label ("search_web") so on-site usage doesn't get
// folded into the MCP tool's numbers. Rethrows on a backend failure so the
// route can answer with an error rather than an empty "no results" list.
export async function searchJson(env: WikiEnv, client: Client, key_words: string): Promise<SearchHit[]> {
  const start = Date.now();
  try {
    const hits = await runSearch(env, key_words);
    track(env, client, "search_web", key_words, Date.now() - start, hits.length, "ok");
    return hits;
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    track(env, client, "search_web", key_words, Date.now() - start, 0, "error", msg);
    console.error("search error:", error);
    throw error;
  }
}
