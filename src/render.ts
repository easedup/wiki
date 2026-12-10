// Turns a wiki's raw markdown (frontmatter + body, as stored in the
// CONTENT R2 bucket) into a full HTML page; the raw-markdown route returns
// it as-is. Kept dependency light — `marked` is the only non-Workers-builtin
// used.
import katex from "katex";
import { Marked, type RendererObject, type Tokens } from "marked";
import { renderApp } from "./app/entry-server";
import { escapeHtml, unescapeHtml } from "./html";
import type { Site } from "./site";
import { markdownClasses } from "./markdown-classes";
import { parseNavIndex, type NavIndex } from "./nav";

export type Frontmatter = Record<string, string>;

export type Heading = { depth: number; id: string; text: string };

// Only pulls out flat `key: value` lines — good enough for the fields pages
// actually use (title, source_url, published, updated). List-valued keys
// have no colon on their `- item` lines, so they're skipped rather than
// parsed.
export function parseFrontmatter(raw: string): { frontmatter: Frontmatter; body: string } {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) return { frontmatter: {}, body: raw };
  const frontmatter: Frontmatter = {};
  for (const line of match[1].split("\n")) {
    const colon = line.indexOf(":");
    if (colon < 1) continue;
    const key = line.slice(0, colon).trim();
    const value = line
      .slice(colon + 1)
      .trim()
      .replace(/^["']|["']$/g, "");
    if (value) frontmatter[key] = value;
  }
  return { frontmatter, body: match[2] };
}

// Headings may carry an explicit id, e.g. `##### Item 01
// {#item-01}`, so search results and cross-page links can point straight
// at a heading — and the id isn't always a plain prefix of the heading text
// (e.g. `## Statistics and Probability Overview {#overview}`), so it has to
// be read from the source rather than recomputed. marked has no built-in
// support for that syntax: this renderer strips the trailing `{#id}` off the
// heading and reattaches it as the element's `id`, falling back to a prefix of
// the heading text for the rare heading with none.
const HEADING_ID = /\s*\{#([a-z0-9-]+)\}\s*$/i;

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "-");
}

// Math is written as inline LaTeX, e.g. `\(5 \times 18\)`, not as markdown.
// Left alone, CommonMark's backslash-escaping rules mangle it: `\(`/`\)` are
// valid escapes and lose their backslash (becoming plain `(`/`)`), while
// `\times` isn't a valid escape (`t` isn't punctuation) and survives as
// literal backslash-text — together rendering as `(5 \times 18)`. `\[...\]`
// is deliberately NOT treated as math here even though LaTeX overloads it
// for display math too: content often uses that exact escaped syntax for
// plain "[for example, ...]" bracketed asides, so treating it as math
// would corrupt unrelated content.
//
// Math is pulled out into placeholders before marked ever sees the source
// (so its escaping/emphasis rules never touch the LaTeX), rendered to HTML
// with KaTeX, and spliced back in afterwards. Placeholders are a plain
// alphanumeric token (no markdown-meaningful characters, no control
// characters) so they pass through marked completely untouched.
const INLINE_MATH = /\\\(([\s\S]+?)\\\)/g;

function extractMath(body: string): { body: string; restore: (html: string) => string } {
  const nonce = Math.random().toString(36).slice(2);
  const rendered: string[] = [];
  const placeholder = (i: number) => `KATEXMATH${nonce}${i}ENDMATH`;
  const strippedBody = body.replace(INLINE_MATH, (_match, source: string) => {
    const i = rendered.length;
    try {
      // strict: false — source content uses plain Unicode (en dashes,
      // etc.) inside math rather than LaTeX-strict escapes; KaTeX's default
      // "warn" strict mode would console.warn on every one of those on every
      // request, which is otherwise harmless (it still renders the
      // character) but would spam Worker logs for no benefit.
      rendered.push(katex.renderToString(source, { throwOnError: false, strict: false }));
    } catch {
      // throwOnError: false already renders most bad input in-place as a
      // KaTeX error span; this only catches whatever that doesn't (e.g.
      // genuinely unparseable input) by falling back to the literal source.
      rendered.push(escapeHtml(`\\(${source}\\)`));
    }
    return placeholder(i);
  });
  const placeholderPattern = new RegExp(`KATEXMATH${nonce}(\\d+)ENDMATH`, "g");
  return {
    body: strippedBody,
    restore: (html) => html.replace(placeholderPattern, (_match, i: string) => rendered[Number(i)]),
  };
}

// Mirrors marked's own internal `cleanUrl` (not exported): percent-encodes
// a raw markdown href/src, falling back to `null` on the rare malformed URI
// `encodeURI` throws on — the one thing worth keeping from marked's default
// link/image renderers now that the rest of those renderers below are
// hand-written for class injection.
function cleanHref(href: string): string | null {
  try {
    return encodeURI(href).replace(/%25/g, "%");
  } catch {
    return null;
  }
}

// Every element type marked can produce, stamped with the matching class
// from markdown-classes.ts — replaces the old `@tailwindcss/typography`
// `prose` cascade so each tag's styling lives as an editable Tailwind
// utility string in one file instead of a CSS override layer. Stateless
// (no closure over a given render call), so it's built once and merged with
// the per-call `heading` override inside renderMarkdown below. `html`,
// `text`, and `checkbox` are left at marked's defaults: `html`/`text` just
// pass content through (nothing to class), and checkboxes need no
// extra classes.
const markdownRenderer: RendererObject = {
  code({ text, lang, escaped }: Tokens.Code) {
    const langToken = lang?.match(/\S+/)?.[0];
    const body = text.replace(/\n$/, "") + "\n";
    const content = escaped ? body : escapeHtml(body);
    const langClass = langToken ? ` language-${escapeHtml(langToken)}` : "";
    return `<pre class="${markdownClasses.pre}"><code class="${langClass.trim()}">${content}</code></pre>\n`;
  },
  blockquote(this, { tokens }: Tokens.Blockquote) {
    return `<blockquote class="${markdownClasses.blockquote}">\n${this.parser.parse(tokens)}</blockquote>\n`;
  },
  hr() {
    return `<hr class="${markdownClasses.hr}">\n`;
  },
  list(this, token: Tokens.List) {
    const { ordered, start, items } = token;
    const body = items.map((item) => this.listitem(item)).join("");
    const tag = ordered ? "ol" : "ul";
    const startAttr = ordered && start !== 1 ? ` start="${start}"` : "";
    const tagClass = ordered ? markdownClasses.ol : markdownClasses.ul;
    return `<${tag}${startAttr} class="${tagClass}">\n${body}</${tag}>\n`;
  },
  listitem(this, item: Tokens.ListItem) {
    return `<li class="${markdownClasses.li}">${this.parser.parse(item.tokens, item.loose)}</li>\n`;
  },
  paragraph(this, { tokens }: Tokens.Paragraph) {
    return `<p class="${markdownClasses.p}">${this.parser.parseInline(tokens)}</p>\n`;
  },
  table(this, token: Tokens.Table) {
    const header = `<tr>${token.header.map((cell) => this.tablecell(cell)).join("")}</tr>\n`;
    const rows = token.rows
      .map((row) => `<tr class="${markdownClasses.tr}">${row.map((cell) => this.tablecell(cell)).join("")}</tr>\n`)
      .join("");
    return (
      `<table class="${markdownClasses.table}">\n<thead class="${markdownClasses.thead}">\n${header}</thead>\n` +
      (rows ? `<tbody>\n${rows}</tbody>\n` : "") +
      `</table>\n`
    );
  },
  tablecell(this, token: Tokens.TableCell) {
    const content = this.parser.parseInline(token.tokens);
    const tag = token.header ? "th" : "td";
    const tagClass = token.header ? markdownClasses.th : markdownClasses.td;
    const align = token.align ? ` style="text-align:${token.align}"` : "";
    return `<${tag} class="${tagClass}"${align}>${content}</${tag}>\n`;
  },
  strong(this, { tokens }: Tokens.Strong) {
    return `<strong class="${markdownClasses.strong}">${this.parser.parseInline(tokens)}</strong>`;
  },
  em(this, { tokens }: Tokens.Em) {
    return `<em class="${markdownClasses.em}">${this.parser.parseInline(tokens)}</em>`;
  },
  codespan({ text }: Tokens.Codespan) {
    return `<code class="${markdownClasses.code}">${escapeHtml(text)}</code>`;
  },
  del(this, { tokens }: Tokens.Del) {
    return `<del class="${markdownClasses.del}">${this.parser.parseInline(tokens)}</del>`;
  },
  link(this, { href, title, tokens }: Tokens.Link) {
    const text = this.parser.parseInline(tokens);
    const cleanedHref = cleanHref(href);
    if (cleanedHref === null) return text;
    let out = `<a class="${markdownClasses.a}" href="${cleanedHref}"`;
    if (title) out += ` title="${escapeHtml(title)}"`;
    out += `>${text}</a>`;
    return out;
  },
  image({ href, title, text }: Tokens.Image) {
    const cleanedHref = cleanHref(href);
    if (cleanedHref === null) return escapeHtml(text);
    let out = `<img class="${markdownClasses.img}" src="${cleanedHref}" alt="${escapeHtml(text)}"`;
    if (title) out += ` title="${escapeHtml(title)}"`;
    out += ">";
    return out;
  },
};

// Renders the markdown body and, alongside it, the flat list of headings
// (in document order, with the ids actually attached to the HTML) that
// render.ts's caller turns into the right-hand "on this page" panel.
export function renderMarkdown(body: string): { html: string; headings: Heading[] } {
  // Per-call id-collision counter — a fresh Marked instance per render also
  // keeps this out of any module-level state the Worker isolate might reuse
  // across requests.
  const seen = new Map<string, number>();
  const headings: Heading[] = [];
  const { body: mathBody, restore } = extractMath(body);
  const heading: RendererObject["heading"] = function (this, { tokens, depth }: Tokens.Heading) {
    const html = this.parser.parseInline(tokens);
    const explicit = HEADING_ID.exec(html);
    const text = explicit ? html.slice(0, explicit.index) : html;
    let id = explicit?.[1] ?? slugify(text.replace(/<[^>]+>/g, ""));
    const count = seen.get(id) ?? 0;
    seen.set(id, count + 1);
    if (count > 0) id = `${id}-${count}`;
    // restore() so a heading containing math (none today, but the id/prefix
    // computed above deliberately still runs against the raw placeholder —
    // stable ids shouldn't shift if a future edit adds inline math nearby)
    // reports its real text to the ToC/page title, not the placeholder.
    headings.push({ depth, id, text: unescapeHtml(restore(text.replace(/<[^>]+>/g, ""))) });
    const tagClass = markdownClasses[`h${depth}` as "h1" | "h2" | "h3" | "h4" | "h5" | "h6"] ?? "";
    // `group` + `items-baseline` so the "#" permalink anchor (invisible by
    // default — see markdownClasses.headingAnchor) sits on the same line as
    // the heading text and reveals only on hover/focus of this <h*>. The two
    // spans swap via `group-target:` (CSS `:target`, matched when the URL
    // hash is this heading's own id) so a "#" link visiting straight to
    // "#some-heading" lands on a "←" instead — flagging which section the
    // link actually selected, with no JS (this app never hydrates).
    return (
      `<h${depth} id="${id}" class="group flex items-baseline gap-2 ${tagClass}">` +
      `<span>${text}</span>` +
      `<a href="#${id}" class="${markdownClasses.headingAnchor}" aria-label="Link to this section">` +
      `<span class="group-target:hidden">#</span>` +
      `<span class="hidden group-target:inline" aria-hidden="true">←</span>` +
      `</a>` +
      `</h${depth}>\n`
    );
  };
  const marked = new Marked({ renderer: { ...markdownRenderer, heading } });
  const html = marked.parse(mathBody, { async: false }) as string;
  return { html: restore(html), headings };
}

// Turns a resolved page's raw markdown + nav.yml into the final HTML
// document. The three-panel `.layout` itself (side-nav, main, ToC) is built
// as real JSX in src/app/ — see entry-server.tsx's renderApp, which this
// hands off to once the markdown/frontmatter/nav parsing below is done.
export async function renderPage(opts: { raw: string; prefix: string; site: Site; pathname: string; navYaml?: string; origin: string }): Promise<string> {
  const { frontmatter, body } = parseFrontmatter(opts.raw);
  const nav: NavIndex = opts.navYaml ? parseNavIndex(opts.navYaml) : {};
  const title = frontmatter.title || nav.title || opts.site.name;
  const { html: bodyHtml, headings } = renderMarkdown(body);
  const mdHref = opts.pathname === "/" ? "/index.md" : `${opts.pathname}.md`;
  // Absolute, not relative — ChatGPT/Claude need a URL they can actually
  // fetch from a fresh chat, not a path relative to a page they've never
  // seen.
  const mdUrl = `${opts.origin}${mdHref}`;
  // Same name/transport this deployment's own MCP Server Card reports
  // (wellknown.ts's mcpServerCard) — kept in sync so the dialog never
  // describes a server different from the one actually listening at /mcp.
  const mcpName = `${opts.site.name} MCP`;
  const mcpUrl = `${opts.origin}/mcp`;

  return renderApp({
    title,
    prefix: opts.prefix,
    site: opts.site,
    pathname: opts.pathname,
    origin: opts.origin,
    frontmatter,
    bodyHtml,
    headings,
    nav,
    mdHref,
    mdUrl,
    mcpName,
    mcpUrl,
  });
}
