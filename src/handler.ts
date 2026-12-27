import { createMcpHandler } from "agents/mcp/server";

import { attributionMarkdown } from "./attribution";
import { classify } from "./client";
import { createServer } from "./mcp";
import { searchJson, track } from "./mcp-tools";
import { navToLlmsTxt, parseNavIndex } from "./nav";
import { renderPage } from "./render";
import type { WikiEnv } from "./env";
import { siteConfig } from "./site";
import { aiCatalog, apiCatalog, mcpServerCard, robotsTxt, sitemapXml } from "./wellknown";

const FEEDBACK_RATINGS = new Set(["yes", "not_sure", "no"]);

// Fallback content types for /content-logo.<ext>, used only if the R2
// object was stored without one.
const LOGO_TYPES: Record<string, string> = {
  svg: "image/svg+xml",
  png: "image/png",
  webp: "image/webp",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
};

// Maps a request path to its R2 object key under this deployment's
// `<prefix>/` prefix — same convention the MCP `get`/`get_all` tools use
// (mcp.ts). "/" is the wiki's index page; everything else is
// `<prefix><path>.md`, whether or not `path` itself already ends in `.md`.
function toKey(prefix: string, pathname: string): string {
  if (pathname === "/") return `${prefix}/index.md`;
  const withoutExt = pathname.endsWith(".md") ? pathname.slice(0, -3) : pathname;
  return `${prefix}${withoutExt}.md`;
}

// Answers one request for the wiki in `env.CONTENT_PREFIX`. The default
// Worker (worker.ts) and `createWiki()` (index.ts) both end up here.
export async function handleRequest(request: Request, env: WikiEnv, ctx: ExecutionContext): Promise<Response> {
  const url = new URL(request.url);
  const pathname = decodeURIComponent(url.pathname);
  const client = classify(request);

  // MCP over Streamable HTTP: a stateless server built per request.
  if (pathname === "/mcp") {
    return createMcpHandler(() => createServer(env, url.origin, classify(request, { mcp: true })))(request, env, ctx);
  }

  // Agent-discovery metadata (see wellknown.ts). robots.txt and the MCP
  // Server Card are static per deployment; sitemap.xml is generated from
  // a live R2 listing so it never drifts from what's actually published.
  if (pathname === "/robots.txt") {
    return new Response(robotsTxt(url.origin), {
      headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=3600" },
    });
  }

  if (pathname === "/sitemap.xml") {
    const xml = await sitemapXml(env.CONTENT, env.CONTENT_PREFIX, url.origin);
    return new Response(xml, {
      headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=3600" },
    });
  }

  if (pathname === "/.well-known/mcp/server-card.json") {
    return new Response(mcpServerCard(url.origin, env.CONTENT_PREFIX, siteConfig(env)), {
      headers: { "content-type": "application/json; charset=utf-8", "cache-control": "public, max-age=3600" },
    });
  }

  // RFC 9727 API catalog — see wellknown.ts for what it points at.
  if (pathname === "/.well-known/api-catalog") {
    return new Response(apiCatalog(url.origin), {
      headers: { "content-type": "application/linkset+json", "cache-control": "public, max-age=3600" },
    });
  }

  // ARD capability manifest — served with CORS since registries fetch it
  // cross-origin (unlike the same-origin pages/tools above).
  if (pathname === "/.well-known/ai-catalog.json") {
    return new Response(aiCatalog(url.origin, env.CONTENT_PREFIX, siteConfig(env)), {
      headers: {
        "content-type": "application/json; charset=utf-8",
        "cache-control": "public, max-age=3600",
        "access-control-allow-origin": "*",
      },
    });
  }

  // llms.txt (llmstxt.org): a root manifest of the whole wiki for LLM
  // tooling, generated from index.yml like the nav, sitemap and get_all.
  if (pathname === "/llms.txt") {
    const navObject = await env.CONTENT.get(`${env.CONTENT_PREFIX}/index.yml`);
    const nav = navObject ? parseNavIndex(await navObject.text()) : {};
    return new Response(navToLlmsTxt(nav, siteConfig(env).name, url.origin), {
      headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=3600" },
    });
  }

  // Per-wiki colour overrides: `<prefix>/theme.css` in R2, linked after
  // /style.css and /theme.css (page.tsx). Lets several wikis deployed from
  // one codebase (and so sharing public/theme.css) each carry their own
  // colours, changed by uploading a file rather than redeploying. Empty
  // when the wiki has none.
  if (pathname === "/content-theme.css") {
    const theme = await env.CONTENT.get(`${env.CONTENT_PREFIX}/theme.css`);
    return new Response(theme ? await theme.text() : "", {
      headers: { "content-type": "text/css; charset=utf-8", "cache-control": "public, max-age=3600" },
    });
  }

  // Per-wiki header logo: `<prefix>/logo.<ext>` in R2, uploaded with the
  // content like theme.css above, so each wiki carries its own logo rather
  // than every deployment shipping every logo in public/. `wiki deploy`
  // points LOGO_URL here when the dataset folder has a logo file.
  const logo = pathname.match(/^\/content-logo\.(svg|png|webp|jpe?g)$/);
  if (logo) {
    const object = await env.CONTENT.get(`${env.CONTENT_PREFIX}/logo.${logo[1]}`);
    if (!object) return new Response("Not Found", { status: 404 });
    return new Response(object.body, {
      headers: {
        "content-type": object.httpMetadata?.contentType ?? LOGO_TYPES[logo[1]],
        "cache-control": "public, max-age=3600",
        etag: object.httpEtag,
      },
    });
  }

  // The content's own licence, stored in R2 as a plain-text
  // `<prefix>/LICENSE` object and served verbatim (not through
  // toKey/renderPage).
  if (pathname === "/LICENSE") {
    const license = await env.CONTENT.get(`${env.CONTENT_PREFIX}/LICENSE`);
    if (!license) return new Response("Not Found", { status: 404 });
    return new Response(await license.text(), {
      headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=3600" },
    });
  }

  // Backs the side-nav search dialog (render.ts / public/search.js) — same
  // AI Search query the MCP `search` tool runs (mcp-tools.ts's shared
  // `runSearch`), just returned as JSON for the browser instead of
  // markdown for an LLM. Not cached: results should always reflect the
  // live index, and per-query caching isn't worth the key-space churn.
  // A backend failure answers 503 so the dialog can say search is down
  // rather than showing a misleading "No results".
  if (pathname === "/api/search") {
    const q = url.searchParams.get("q")?.trim() ?? "";
    const headers = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" };
    try {
      const results = q ? await searchJson(env, client, q) : [];
      return new Response(JSON.stringify({ results }), { headers });
    } catch {
      return new Response(JSON.stringify({ results: [], error: "Search is unavailable" }), { status: 503, headers });
    }
  }

  // Beacon target for the copy-menu's "Open in ChatGPT"/"Open in Claude"
  // links (public/copy-menu.js) — the only two site interactions that
  // navigate straight off-domain, so unlike everything else here (search,
  // page copy, markdown views) this worker never otherwise sees them.
  // `sendBeacon` fires this before the new tab's navigation can race it.
  // Event name is checked against an allow-list so this can't be used to
  // write arbitrary labels into the usage logs.
  if (pathname === "/api/track" && request.method === "POST") {
    const CLICK_EVENTS = new Set(["chatgpt_click", "claude_click"]);
    try {
      const body = (await request.json()) as { event?: unknown; path?: unknown };
      const event = typeof body.event === "string" ? body.event : "";
      const path = typeof body.path === "string" ? body.path.slice(0, 200) : "";
      if (CLICK_EVENTS.has(event)) track(env, client, event, path, 0, 0, "ok");
    } catch {
      // Malformed beacon payload — nothing to log, nothing to fail.
    }
    return new Response(null, { status: 204 });
  }

  // Backs the "Was this helpful?" widget (public/feedback.js /
  // page.tsx's Feedback component), submitted in two parts so a rating
  // survives even if the visitor never adds a comment. Part 1 fires the
  // instant a face is clicked (`stage: "rating"`, no comment yet). Part 2
  // fires on Submit (`stage: "final"`, comment included, possibly empty).
  // Both are logged as usage events under different tool labels so the two
  // stages can be told apart; the rating rides in track()'s `error` field
  // (status is always "ok"). The final stage also logs a separate
  // `event: "feedback"` line carrying the comment, for reporting, and,
  // when FEEDBACK_WEBHOOK_URL is set, posts it to that webhook so the
  // content owner hears about it straight away.
  if (pathname === "/api/feedback" && request.method === "POST") {
    try {
      const body = (await request.json()) as { rating?: unknown; comment?: unknown; path?: unknown; stage?: unknown };
      const rating = typeof body.rating === "string" ? body.rating : "";
      if (!FEEDBACK_RATINGS.has(rating)) return new Response("Bad Request", { status: 400 });
      const feedbackPath = typeof body.path === "string" ? body.path.slice(0, 200) : pathname;
      const isFinal = body.stage === "final";
      const comment = isFinal && typeof body.comment === "string" ? body.comment.trim().slice(0, 2000) : "";

      track(env, client, isFinal ? "feedback" : "feedback_rating", feedbackPath, 0, 0, "ok", rating);

      if (isFinal) {
        const pageUrl = `${url.origin}${feedbackPath}`;
        console.log({ event: "feedback", prefix: env.CONTENT_PREFIX, path: feedbackPath, url: pageUrl, rating, comment });
        if (env.FEEDBACK_WEBHOOK_URL) ctx.waitUntil(notifyFeedback(env.FEEDBACK_WEBHOOK_URL, siteConfig(env).name, pageUrl, rating, comment));
      }
    } catch {
      return new Response("Bad Request", { status: 400 });
    }
    return new Response(null, { status: 204 });
  }

  // Everything else is content served straight from the CONTENT R2
  // bucket — as rendered HTML by default, or raw markdown when the path
  // ends in `.md` *or* the request asks for it via `Accept: text/markdown`
  // (Cloudflare's "Markdown for Agents" convention — see
  // developers.cloudflare.com/fundamentals/reference/markdown-for-agents).
  // Static files under public/ (currently just /style.css) never reach
  // this handler — the `assets` binding in wrangler.jsonc serves those
  // directly.
  const accept = request.headers.get("accept") ?? "";
  const wantsMarkdown = pathname.endsWith(".md") || accept.includes("text/markdown");

  // The left-nav tree (index.yml) is only needed for rendered HTML pages,
  // never for the raw-markdown route — fetched alongside the content
  // object rather than after it so the two R2 reads overlap.
  const key = toKey(env.CONTENT_PREFIX, pathname);
  const [object, navObject] = await Promise.all([
    env.CONTENT.get(key),
    wantsMarkdown ? Promise.resolve(null) : env.CONTENT.get(`${env.CONTENT_PREFIX}/index.yml`),
  ]);

  // /attribution always exists: when the content has no attribution.md,
  // it's generated from index.yml's `attribution:` block, since every MCP
  // response links to it as `attribution_url`.
  let raw: string | undefined = object ? await object.text() : undefined;
  if (raw === undefined && key === `${env.CONTENT_PREFIX}/attribution.md`) {
    const navText = await (navObject ?? (await env.CONTENT.get(`${env.CONTENT_PREFIX}/index.yml`)))?.text();
    raw = attributionMarkdown(navText ? parseNavIndex(navText) : {}, url.origin);
    if (!wantsMarkdown) {
      const html = await renderPage({ raw, prefix: env.CONTENT_PREFIX, site: siteConfig(env), pathname, navYaml: navText, origin: url.origin });
      track(env, client, "page_view", pathname, 0, raw.length, "ok");
      return htmlResponse(html, pathname);
    }
  }

  if (raw === undefined) {
    if (wantsMarkdown) return new Response("Not Found", { status: 404, headers: { "content-type": "text/plain; charset=utf-8" } });
    const navYaml = (await navObject?.text()) ?? undefined;
    // Not every wiki has a hand-authored index.md — some are pure
    // nav-tree + leaf content. Rather than 404 the homepage, render the
    // same shell with an empty body (page.tsx fills in a landing
    // placeholder from the nav's metadata) so "/" always works as an
    // entry point into the nav.
    if (pathname === "/") {
      const html = await renderPage({ raw: "", prefix: env.CONTENT_PREFIX, site: siteConfig(env), pathname, navYaml, origin: url.origin });
      track(env, client, "page_view", pathname, 0, 0, "ok");
      return htmlResponse(html, pathname);
    }
    // Any other missing page: the normal shell (header, search, nav)
    // around a "page not found" message, with a 404 status. Logged under
    // its own label so broken links can be reported without counting as
    // server errors.
    const html = await renderPage({ raw: "", prefix: env.CONTENT_PREFIX, site: siteConfig(env), pathname, navYaml, origin: url.origin, notFound: true });
    track(env, client, "not_found", pathname, 0, 0, "ok");
    return new Response(html, {
      status: 404,
      headers: { "content-type": "text/html; charset=utf-8", "cache-control": "public, max-age=60", vary: "Accept" },
    });
  }

  if (wantsMarkdown) {
    // Two very different callers land here: public/copy-menu.js's "Copy
    // page" fetches this same URL from JS to fill the clipboard
    // (sec-fetch-dest: "empty"), while an actual navigation — a person
    // following "View as Markdown", or an agent crawling raw markdown —
    // sends "document", or omits the header entirely (most non-browser
    // clients, e.g. curl). Bucket the former as page_copy and everything
    // else as a real markdown_view so the two don't get folded together.
    const isJsFetch = request.headers.get("sec-fetch-dest") === "empty";
    track(env, client, isJsFetch ? "page_copy" : "markdown_view", pathname, 0, raw.length, "ok");
    return new Response(raw, {
      headers: {
        "content-type": "text/markdown; charset=utf-8",
        "cache-control": "public, max-age=300",
        // Same response varies by path (`.md` suffix) and by header
        // (Accept) — callers/caches need both to key on the right thing.
        vary: "Accept",
        "x-markdown-tokens": String(Math.ceil(raw.length / 4)),
      },
    });
  }

  const navYaml = (await navObject?.text()) ?? undefined;
  const html = await renderPage({ raw, prefix: env.CONTENT_PREFIX, site: siteConfig(env), pathname, navYaml, origin: url.origin });
  track(env, client, "page_view", pathname, 0, raw.length, "ok");
  return htmlResponse(html, pathname);
}

function htmlResponse(html: string, pathname: string): Response {
  const mdHref = pathname === "/" ? "/index.md" : `${pathname}.md`;
  return new Response(html, {
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "public, max-age=300",
      vary: "Accept",
      // Points agents at this same page's markdown form and at the MCP
      // Server Card describing this deployment's /mcp server (RFC 8288).
      link: `<${mdHref}>; rel="alternate"; type="text/markdown", </.well-known/mcp/server-card.json>; rel="service-desc"`,
    },
  });
}

const RATING_LABELS: Record<string, string> = { yes: "Helpful", not_sure: "Not sure", no: "Not helpful" };

// Posts a final feedback submission to FEEDBACK_WEBHOOK_URL. The body has a
// `text` field, which Slack, Google Chat and most chat "incoming webhook"
// endpoints accept as-is, plus the raw fields for anything else. `<`, `>`
// and `&` are escaped in `text` so a comment can't inject mentions or links.
async function notifyFeedback(webhookUrl: string, siteName: string, pageUrl: string, rating: string, comment: string): Promise<void> {
  const escape = (str: string) => str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const text = `${siteName} feedback: ${RATING_LABELS[rating] ?? rating} on ${pageUrl}${comment ? `\n> ${escape(comment).replace(/\n/g, "\n> ")}` : ""}`;
  try {
    const res = await fetch(webhookUrl, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ text, page: pageUrl, rating, comment }),
    });
    if (!res.ok) console.error("feedback webhook error:", res.status);
  } catch (error: unknown) {
    console.error("feedback webhook error:", error);
  }
}
