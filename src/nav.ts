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
  /** Optional original source of the content, linked from the home page. */
  source?: { name?: string; link?: string };
  // Licence/attribution for MCP responses — see attribution.ts.
  attribution?: ContentAttribution;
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
// and page.tsx's SiteHeader (mark the tab holding it as active).
export function containsPath(item: NavItem, currentPath: string): boolean {
  if (item.href === currentPath) return true;
  return (item.items ?? []).some((child) => containsPath(child, currentPath));
}

// Ancestor group names from a tab's own items down to (but excluding) the
// leaf item whose own href is currentPath — page.tsx renders these as a
// breadcrumb above the page title, prefixed with the tab name containsPath
// already resolves separately.
export function breadcrumbTrail(items: NavItem[], currentPath: string): string[] {
  for (const item of items) {
    if (item.href === currentPath) return [];
    if (containsPath(item, currentPath)) {
      return [item.name, ...breadcrumbTrail(item.items ?? [], currentPath)];
    }
  }
  return [];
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
