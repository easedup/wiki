// The left panel's primary navigation — parsed from a wiki's
// `<prefix>/index.yml` (in the same R2 bucket as the content itself) and rendered as a collapsible tree.
//
// Schema (see example/index.yml): an `items`
// list of nodes, each with a `name`, an optional `href`, and an optional
// nested `items` — a node is collapsible exactly when it has `items`.
import { parse } from "yaml";

import type { ContentAttribution } from "./attribution";

export type NavItem = {
  name: string;
  href?: string;
  items?: NavItem[];
};

export type NavIndex = {
  organisation?: { name?: string; link?: string };
  /** Optional title, used for the home page and the get_all heading. */
  title?: string;
  /** Optional one-sentence summary: /llms.txt and the home page's meta description. */
  description?: string;
  /** Optional original source of the content, linked from the home page. */
  source?: { name?: string; link?: string };
  // Licence/attribution for MCP responses — see attribution.ts.
  attribution?: ContentAttribution;
  /**
   * Optional extra nav layer. When true, top-level `items` become buttons in
   * the site header (between the logo and search), their children become
   * the tab row and the level below that the side nav. Default false: the
   * top level is the tab row.
   */
  header_nav?: boolean;
  items?: NavItem[];
};

// YAML content comes from the site owner, not visitors, but this still only trusts the shape it needs — anything
// unexpected just falls out of the recursion below rather than throwing.
export function parseNavIndex(raw: string): NavIndex {
  return (parse(raw) as NavIndex) ?? {};
}

// HTML rendering of this tree (side-nav auto-expand, `.active` marking)
// lives in src/app/side-nav.tsx and page.tsx's SiteHeader tab row as real
// JSX — the only consumers of that shape; navToMarkdown below is the other,
// for the MCP `get_all` tool.

// Shared by side-nav.tsx (auto-expand the branch holding the current page)
// and page.tsx's SiteHeader (mark the header button and tab holding it as active).
export function containsPath(item: NavItem, currentPath: string): boolean {
  if (item.href === currentPath) return true;
  return (item.items ?? []).some((child) => containsPath(child, currentPath));
}

// Ancestor items from a tab's own items down to (but excluding) the leaf
// item whose own href is currentPath — page.tsx renders these as a
// breadcrumb above the page title, prefixed with the tab containsPath
// already resolves separately.
export function breadcrumbTrail(items: NavItem[], currentPath: string): NavItem[] {
  for (const item of items) {
    if (item.href === currentPath) return [];
    if (containsPath(item, currentPath)) {
      return [item, ...breadcrumbTrail(item.items ?? [], currentPath)];
    }
  }
  return [];
}

// Every item with its own href in a subtree, depth-first — the reading
// order the nav tree shows. Used for previous/next links (within one
// top-level section) and /llms.txt.
export function flattenLinks(item: NavItem): { name: string; href: string }[] {
  const own = item.href ? [{ name: item.name, href: item.href }] : [];
  return [...own, ...(item.items ?? []).flatMap(flattenLinks)];
}

// Previous/next pages for currentPath, in nav-tree order within its own
// top-level section. Either side is absent at the start/end of the section
// rather than looping or crossing into another section.
export function pageSequence(
  section: NavItem | undefined,
  currentPath: string,
): { prev?: { name: string; href: string }; next?: { name: string; href: string } } {
  if (!section) return {};
  const seen = new Set<string>();
  const links = flattenLinks(section).filter((link) => !seen.has(link.href) && seen.add(link.href));
  const i = links.findIndex((link) => link.href === currentPath);
  if (i === -1) return {};
  return { prev: links[i - 1], next: links[i + 1] };
}

// The first leaf href in an item's subtree, depth-first — a promoted
// top-level tab (every wiki's top level is promoted, see page.tsx's
// Page()) has no href of its own, so this is what it links to.
export function firstHref(item: NavItem): string | undefined {
  if (item.href) return item.href;
  for (const child of item.items ?? []) {
    const found = firstHref(child);
    if (found) return found;
  }
  return undefined;
}

function itemToMarkdown(item: NavItem, depth: number): string {
  const indent = "  ".repeat(depth);
  const label = item.href ? `[${item.name}](${item.href})` : item.name;
  const line = `${indent}- ${label}`;
  const children = item.items ?? [];
  if (children.length === 0) return line;
  return [line, ...children.map((child) => itemToMarkdown(child, depth + 1))].join("\n");
}

// The MCP `get_all` tool's response (mcp.ts): the same tree as `renderNav`,
// flattened to a markdown list of links instead of an HTML `<details>` tree
// — per get-all.md's contract, "the link text names the page and
// the path ... is the exact string to pass to get". "" when there's nothing
// to show (missing/empty index.yml).
export function navToMarkdown(nav: NavIndex): string {
  const items = nav.items ?? [];
  if (items.length === 0) return "";
  const heading = nav.title ? `# ${nav.title}\n\n` : "";
  return heading + items.map((item) => itemToMarkdown(item, 0)).join("\n") + "\n";
}

function mdUrl(origin: string, href: string): string {
  if (/^https?:\/\//.test(href)) return href;
  return `${origin}${href === "/" ? "/index" : href}.md`;
}

// /llms.txt (llmstxt.org): a one-screen manifest of the wiki, built from the
// same index.yml as the side nav, the sitemap's pages and `get_all`, so it
// can't drift from them. Top-level pages come first, then one section per
// top-level group, every link pointing at the page's markdown form.
export function navToLlmsTxt(nav: NavIndex, siteName: string, origin: string): string {
  const items = nav.items ?? [];
  const title = nav.title ?? siteName;
  const summary =
    nav.description ??
    `${title}. Every page is plain markdown: add .md to any page URL. AI agents can also connect to the MCP server at ${origin}/mcp.`;
  const lines = [`# ${title}`, "", `> ${summary}`, ""];
  const leaves = items.filter((item) => !item.items?.length && item.href);
  if (leaves.length) {
    lines.push(...leaves.map((item) => `- [${item.name}](${mdUrl(origin, item.href!)})`), "");
  }
  for (const group of items.filter((item) => item.items?.length)) {
    lines.push(`## ${group.name}`, "", ...flattenLinks(group).map((link) => `- [${link.name}](${mdUrl(origin, link.href)})`), "");
  }
  return lines.join("\n");
}
