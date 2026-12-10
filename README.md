# wiki

A markdown wiki that runs on Cloudflare Workers. Put markdown files in an R2
bucket and one Worker serves them three ways:

- **Web pages** for people: navigation, search, table of contents, maths, copy and share menus.
- **Raw markdown** for tools: add `.md` to any URL, or send `Accept: text/markdown`.
- **An MCP server** for AI agents at `/mcp`, with `get_all`, `get` and `search` tools.

There's no build step for content and no database. Changing the wiki means
uploading files.

## Quick start

You need Node.js 22+, pnpm and a Cloudflare account.

```
pnpm install
pnpm run content:upload:local   # copy example/ into the local R2 simulator
pnpm run dev                    # http://localhost:8787
```

Search needs a Cloudflare AI Search instance (see below). Everything else works
locally without one.

## Add your own content

A wiki is a folder of markdown files plus an `index.yml` navigation file. See
[example/](example/) for a working one.

```
my-wiki/
  index.yml              navigation tree, title, optional attribution
  index.md               home page (optional)
  guides/intro.md        served at /guides/intro
  LICENSE                content licence, served at /LICENSE (optional)
```

`index.yml`:

```yaml
title: My Wiki
items:
  - name: Guides
    items:
      - name: Introduction
        href: /guides/intro
```

Page frontmatter is optional: `title`, `published`, `updated`, `source_url`.
Headings can carry an explicit anchor: `## Setup {#setup}`. Inline maths
between `\(` and `\)` renders with KaTeX.

## Deploy

1. Create an R2 bucket called `wiki` (or change `bucket_name` in
   [wrangler.jsonc](wrangler.jsonc)).
2. Upload your content under a prefix:
   `pnpm run content:upload -- path/to/my-wiki my-wiki`
3. Optional, for search: create an AI Search instance called `wiki` over that
   bucket (or change `instance_name`).
4. In `wrangler.jsonc`, set `CONTENT_PREFIX` to `my-wiki`, `SITE_NAME` to your
   wiki's name, and optionally `LOGO_URL`, `HOME_URL` and a custom domain
   under `routes`.
5. `npx wrangler login`, then `pnpm run deploy`.

To run several wikis from one codebase, add a named environment per wiki
under `env` in `wrangler.jsonc` and deploy each with
`npx wrangler deploy --env <name>`.

No secrets are needed. If your Cloudflare login has more than one account,
copy [.env.example](.env.example) to `.env` and set `CLOUDFLARE_ACCOUNT_ID`.

## Configuration

| Var (`wrangler.jsonc`) | Default | What it does |
|---|---|---|
| `CONTENT_PREFIX` | `example` | The folder in R2 this deployment serves |
| `SITE_NAME` | the prefix | Header, page titles, MCP server name |
| `LOGO_URL` | `/logo.svg` | Header logo |
| `HOME_URL` | none | Adds a "Home" link to the sidebar |

| Binding | What it is |
|---|---|
| `CONTENT` | R2 bucket holding the markdown |
| `AI_SEARCH` | AI Search instance used by the search box and the MCP `search` tool |

**Colours:** edit [public/theme.css](public/theme.css) to override any
`--color-*` token from [src/style.input.css](src/style.input.css). No rebuild
is needed.

**Logo and favicon:** replace [public/logo.svg](public/logo.svg) and
[public/favicon.svg](public/favicon.svg), or set `LOGO_URL`.

## Routes

| Route | Serves |
|---|---|
| `GET /`, `GET /<path>` | The page as HTML (or markdown, with `Accept: text/markdown`) |
| `GET /<path>.md`, `GET /index.md` | The page's raw markdown |
| `POST /mcp` | MCP server (Streamable HTTP): `get_all`, `get`, `search` |
| `GET /LICENSE` | The content's `LICENSE` file, if present |
| `GET /api/search?q=` | Search results as JSON (used by the search box) |
| `POST /api/feedback`, `POST /api/track` | "Was this helpful?" widget and outbound-link clicks |
| `GET /robots.txt`, `/sitemap.xml` | Crawler metadata; the sitemap is built live from R2 |
| `GET /.well-known/mcp/server-card.json`, `/.well-known/api-catalog`, `/.well-known/ai-catalog.json` | Agent discovery metadata for the MCP server |

`robots.txt` allows AI crawlers and sends
`Content-Signal: ai-train=yes, search=yes, ai-input=yes`. Change it in
[src/wellknown.ts](src/wellknown.ts) if your content's licence doesn't allow that.

## Attribution

If `index.yml` has an `attribution:` block, every MCP tool response carries
it: as a "Source and licence" text block the model reads, and as structured
fields under `_meta["wiki/attribution"]`. See
[src/attribution.ts](src/attribution.ts) for the fields.

## Usage logs

Every MCP call and site interaction is written as one structured log line,
for example:

```json
{ "event": "usage", "prefix": "my-wiki", "tool": "get", "target": "/guides/intro",
  "duration_ms": 41, "result_size": 18234, "status": "ok", "error": "" }
```

With `observability.enabled` (on by default) these go to
[Workers Logs](https://developers.cloudflare.com/workers/observability/logs/workers-logs/),
where you can filter and group them in the Cloudflare dashboard. `tool` is one
of `get_all`, `get`, `search`, `search_web`, `markdown_view`, `page_copy`,
`chatgpt_click`, `claude_click`, `feedback_rating` or `feedback`. Feedback
comments are logged as a separate `{ "event": "feedback", ... }` line.

Search terms and feedback comments are logged as typed, so they may contain
personal information. Turn off `observability` if you don't want them kept.

## Product spec

[specs/](specs/SPEC.md) is a product requirements spec for wiki and
documentation products in general, written as epics and stories. This codebase
is one implementation of it.

## Development

```
pnpm run dev          # local server
pnpm run typecheck
pnpm run css:watch    # rebuild Tailwind CSS on change
```

## Licence

Code: [Apache License 2.0](LICENSE). The spec and example content:
[CC BY 4.0](LICENSES/CC-BY-4.0.txt). Bundled fonts and KaTeX keep their own
licences; see [NOTICE](NOTICE).

See [CONTRIBUTING.md](CONTRIBUTING.md) and [CHANGELOG.md](CHANGELOG.md).
