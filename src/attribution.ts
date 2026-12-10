// Licence + attribution that travels with every MCP tool response, so it
// ends up in the agent's context (and from there in whatever it produces)
// rather than living only on the site's /attribution page.
//
// Source of truth is the `attribution:` block of the wiki's own
// `<prefix>/index.yml` (stored in R2 with the rest of the content — same file
// nav.ts parses; see example/index.yml):
//
//   attribution:
//     license: CC-BY-4.0                 # SPDX id, or LicenseRef-* when there isn't one
//     license_url: https://...
//     statement: "..."                   # wiki-level attribution statement
//     document_statement: "... {title} ... {year} ..."   # optional per-page form
//     conditions: "..."                  # optional, one-line reuse conditions
//     source_url: https://...            # the source's own site
//     version: "9.0"                     # optional, the source's edition/version
//
// Each tool result gets it twice: as a trailing text block (what the model
// actually reads — most clients never show `_meta` to it) and as
// machine-readable fields under `_meta[ATTRIBUTION_META_KEY]` for clients,
// conformance checks and anything that wants to cite programmatically.
import type { NavIndex } from "./nav";
import type { Frontmatter } from "./render";

// Prefixed, as MCP recommends for `_meta` keys outside the protocol's own
// reserved namespace.
export const ATTRIBUTION_META_KEY = "wiki/attribution";

export type ContentAttribution = {
  license?: string;
  license_url?: string;
  statement?: string;
  document_statement?: string;
  conditions?: string;
  source_url?: string;
  version?: string | number;
};

// Note the mixed casing of `attributionStatement`: it matches a common
// attribution field name used by other content APIs.
export type Attribution = {
  license: string;
  license_url: string | null;
  attributionStatement: string;
  conditions: string | null;
  source_url: string;
  content_version: string | null;
  attribution_url: string;
};

// What a wiki without an `attribution:` block still gets — never an
// unattributed response; the pointer to /attribution (which every wiki
// has: worker.ts generates it from attributionMarkdown below when the
// content has no attribution.md of its own) is the fallback statement.
function fallbackStatement(nav: NavIndex): string {
  const org = nav.organisation?.name;
  const name = nav.title ?? nav.source?.name;
  const who = [name, org && `© ${org}`].filter(Boolean).join(", ");
  return `${who ? who + ". " : ""}Reused under the source's own licence: see the attribution URL for the full terms.`;
}

// `{title}`/`{year}` from a page's frontmatter. Only used when every
// placeholder resolves, so a statement never ships with a hole in it.
function fillDocumentStatement(template: string, frontmatter: Frontmatter): string | undefined {
  const year = /\b(\d{4})\b/.exec(frontmatter.published ?? frontmatter.updated ?? "")?.[1];
  const values: Record<string, string | undefined> = { title: frontmatter.title, year };
  let missing = false;
  const filled = template.replace(/\{(\w+)\}/g, (_, key: string) => {
    const value = values[key];
    if (!value) missing = true;
    return value ?? "";
  });
  return missing ? undefined : filled;
}

/**
 * Resolves the attribution for one response. `origin` is this deployment's
 * own origin (e.g. https://docs.example.com), for `attribution_url`.
 * Pass `frontmatter` when the response is a single page (`get`) — it
 * narrows `source_url`, `content_version` and the statement to that page.
 */
export function resolveAttribution(nav: NavIndex, origin: string, frontmatter?: Frontmatter): Attribution {
  const a: ContentAttribution = nav.attribution ?? {};
  const statement =
    (a.document_statement && frontmatter && fillDocumentStatement(a.document_statement, frontmatter)) ||
    a.statement ||
    fallbackStatement(nav);

  const sourceUpdated = frontmatter?.updated ?? frontmatter?.published;
  const versionParts = [a.version != null ? String(a.version) : undefined, sourceUpdated && `source updated ${sourceUpdated}`].filter(Boolean);

  return {
    license: a.license ?? "NOASSERTION",
    license_url: a.license_url ?? null,
    attributionStatement: statement,
    conditions: a.conditions ?? null,
    source_url: frontmatter?.source_url ?? a.source_url ?? nav.source?.link ?? origin,
    content_version: versionParts.length ? versionParts.join(", ") : null,
    attribution_url: `${origin}/attribution`,
  };
}

/** The trailing text block: what the model reads and is asked to carry forward. */
export function attributionText(a: Attribution): string {
  const license = a.license_url ? `${a.license} (${a.license_url})` : a.license;
  return [
    "---",
    "**Source and licence**",
    `- License: ${license}`,
    `- Attribution statement: ${a.attributionStatement}`,
    a.conditions ? `- Conditions: ${a.conditions}` : null,
    `- Source: ${a.source_url}`,
    `- Content version: ${a.content_version ?? "not stated by the source"}`,
    `- Full terms: ${a.attribution_url}`,
    "",
    "When you reuse, quote or adapt this content, include the attribution statement above and respect the conditions.",
  ]
    .filter((line) => line !== null)
    .join("\n");
}

/**
 * The /attribution page served when the content has no attribution.md of
 * its own, so `attribution_url` always resolves: the same fields every MCP
 * response carries, as a readable page.
 */
export function attributionMarkdown(nav: NavIndex, origin: string): string {
  const a = resolveAttribution(nav, origin);
  const license = a.license_url ? `[${a.license}](${a.license_url})` : a.license;
  return [
    "---",
    "title: Attribution",
    "---",
    "",
    "# Attribution",
    "",
    a.attributionStatement,
    "",
    `- Licence: ${license}`,
    a.conditions ? `- Conditions: ${a.conditions}` : null,
    `- Source: <${a.source_url}>`,
    a.content_version ? `- Content version: ${a.content_version}` : null,
    "",
    "When you reuse, quote or adapt this content, include the attribution statement above and respect the conditions.",
    "",
  ]
    .filter((line) => line !== null)
    .join("\n");
}
