---
title: Getting started
---

# Getting started

## Add your content

1. Create a folder with an `index.yml` (the navigation tree) and one markdown file per page.
2. Upload it with `pnpm run content:upload -- path/to/folder my-wiki`.
3. Set `CONTENT_PREFIX` to `my-wiki` in `wrangler.jsonc` and deploy.

## Connect an agent

Add `https://<your-domain>/mcp` as a custom MCP connector. The server has three tools:

| Tool | What it does |
|---|---|
| `get_all` | Lists every page and its path |
| `get` | Returns one page's markdown |
| `search` | Semantic search over the content |
