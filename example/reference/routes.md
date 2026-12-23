---
title: Routes
description: The URLs every wiki serves, for people and for AI agents.
---

# Routes

| Route | Serves |
|---|---|
| `/<path>` | The page as HTML, or markdown with `Accept: text/markdown` |
| `/<path>.md` | The page's raw markdown |
| `/mcp` | The MCP server: `get_all`, `get` and `search` |
| `/llms.txt` | A manifest of every page, built from `index.yml` |
| `/attribution` | The content's `attribution.md`, or a page generated from `index.yml` |
| `/sitemap.xml` | Every page, built live from the bucket |
