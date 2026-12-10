---
title: Writing pages
description: How to write wiki pages in markdown, with frontmatter, heading anchors, callouts and maths.
updated: 2026-12-10
review_by: 2027-12-10
owner: Docs team
---

# Writing pages

Pages are plain markdown with optional frontmatter:

| Key | Used for |
|---|---|
| `title` | Page title |
| `published`, `updated` | Shown under the page title |
| `description` | Search-engine and link-preview summary (defaults to the first paragraph) |
| `source_url` | "Original source" link under the page, and MCP attribution |
| `review_by`, `owner` | When the page is due for review, and who reviews it (`pnpm run content:review`) |

## Heading anchors {#anchors}

Add `{#id}` after a heading to give it a stable anchor, like this section's `#anchors`.

## Maths

Inline LaTeX between `\(` and `\)` is rendered with KaTeX: \(a^2 + b^2 = c^2\).

## Callouts

Start a blockquote with `[!NOTE]`, `[!TIP]`, `[!IMPORTANT]`, `[!WARNING]` or `[!CAUTION]`:

> [!TIP]
> In raw markdown, a callout is still a readable blockquote.

> [!WARNING]
> Don't put secrets in page content: every page is public.
