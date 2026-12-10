// Shared by render.ts and nav.ts — split out so neither has to import the
// other just to reach this.
export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// Inverse of escapeHtml, for the handful of entities marked's inline
// renderer actually produces — used where escaped HTML (e.g. a heading's
// parsed-inline text) needs to end up as a plain-text React child instead
// of being re-parsed as HTML, so the entities must be decoded rather than
// left literal.
export function unescapeHtml(str: string): string {
  return str
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&gt;/g, ">")
    .replace(/&lt;/g, "<")
    .replace(/&amp;/g, "&");
}
