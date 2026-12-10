---
title: Writing pages
updated: 2026-12-10
---

# Writing pages

Pages are plain markdown with optional frontmatter:

| Key | Used for |
|---|---|
| `title` | Page title |
| `published`, `updated` | Shown under the page title |
| `source_url` | "Original source" link in the page menu, and MCP attribution |

## Heading anchors {#anchors}

Add `{#id}` after a heading to give it a stable anchor, like this section's `#anchors`.

## Maths

Inline LaTeX between `\(` and `\)` is rendered with KaTeX: \(a^2 + b^2 = c^2\).
