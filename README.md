# wiki

A markdown wiki that runs on Cloudflare Workers. Put markdown files in an R2
bucket and one Worker serves them three ways:

- **Web pages** for people: navigation, breadcrumbs, previous/next links, search, table of contents, callouts, maths, copy and share menus.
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

Search is off by default. It needs a Cloudflare AI Search instance and the
`ai_search` binding uncommented in [wrangler.jsonc](wrangler.jsonc) (see
below). Everything else works locally without one.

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

Page frontmatter is optional: `title`, `description`, `published`, `updated`,
`source_url`, `review_by`, `owner`. Headings can carry an explicit anchor:
`## Setup {#setup}`. Inline maths between `\(` and `\)` renders with KaTeX.
A blockquote starting `[!NOTE]`, `[!TIP]`, `[!IMPORTANT]`, `[!WARNING]` or
`[!CAUTION]` renders as a callout. `index.yml` can also carry a one-sentence
`description`, used by `/llms.txt`.

The top level of `items` becomes the tab row and everything below it the side
nav. For one more layer, set `header_nav: true`: the top level then becomes
buttons in the site header (between the logo and search, which moves to the
far right), the second level the tabs, and the rest the side nav.

If the folder has no `attribution.md`, `/attribution` is generated from the
`attribution:` block in `index.yml`. A `theme.css` in the folder overrides the
colours for that wiki alone (see Configuration), and a `logo.png` (or `.svg`,
`.webp`, `.jpg`) becomes its header logo.

## Review due pages

```
pnpm run content:review -- path/to/my-wiki [--max-age 365] [--strict]
```

Lists pages whose `review_by` date has passed, or whose `updated` (else
`published`) date is older than `--max-age` days, grouped by `owner`.
`--strict` exits non-zero when anything is due, so it can run in CI.

## Deploy

1. Create an R2 bucket called `wiki` (or change `bucket_name` in
   [wrangler.jsonc](wrangler.jsonc)).
2. Upload your content under a prefix:
   `pnpm run content:upload -- path/to/my-wiki my-wiki`
3. Optional, for search: create an AI Search instance over that bucket, in
   your account's `default` namespace, with any name. In `wrangler.jsonc`,
   uncomment the `ai_search` binding and set `instance_name` to that name.
   The binding is remote even in `wrangler dev`, which fails to start if the
   instance doesn't exist.
4. In `wrangler.jsonc`, set `CONTENT_PREFIX` to `my-wiki`, `SITE_NAME` to your
   wiki's name, and optionally `LOGO_URL`, `HOME_URL` and a custom domain
   under `routes`.
5. `npx wrangler login`, then `pnpm run deploy`.

## Several wikis: `data/`

To run several wikis from one codebase, put each one in its own folder under
[data/](data/README.md). Every folder with an `index.yml` is a dataset, and
each dataset is uploaded to R2 under its folder name and deployed as its own
Worker, `<folder>-wiki`:

```
data/
  maths/       index.yml, pages...   ->  R2 wiki/maths/    ->  Worker maths-wiki
  science/     index.yml, pages...   ->  R2 wiki/science/  ->  Worker science-wiki
```

```
pnpm run wikis:list               # datasets and what each deploys as
pnpm run wikis:deploy             # upload every dataset, then deploy its Worker
pnpm run wikis:deploy -- maths    # just one (or several) by folder name
pnpm run wikis:upload -- maths    # content only, no deploy
pnpm run wikis:dev -- maths       # local server for one dataset
```

Uploads mirror the folder: a page deleted from a dataset is deleted from R2
on the next upload. The Worker config for each dataset is generated from
`wrangler.jsonc` (see `pnpm run wikis:deploy -- --dry-run`), so there are no
per-wiki `env` blocks to maintain. Optional per-dataset settings (site name,
logo, home link, AI Search instance, custom domain) go in
`data/<folder>/wiki.yml`; see [data/README.md](data/README.md).

No secrets are needed. Optionally, set `FEEDBACK_WEBHOOK_URL`
(`npx wrangler secret put FEEDBACK_WEBHOOK_URL`) to post every submitted
"Was this helpful?" rating and comment to a chat webhook (Slack, Google Chat or
anything that accepts a JSON `text` field). If your Cloudflare login has more than one account,
copy [.env.example](.env.example) to `.env` and set `CLOUDFLARE_ACCOUNT_ID`.

## Use as a dependency

To keep your content, branding and deploy settings in a repository of your
own and take wiki upgrades as version bumps, depend on a release tag instead
of forking:

```
pnpm add "github:easedup/wiki#v1.2.0"
pnpm add -D wrangler
```

```
your-project/
  data/<slug>/          one wiki per folder, as in "Several wikis" above
  public/               optional: logo.svg, favicon.svg, theme.css, ...
  wrangler.jsonc        optional: bucket, AI Search binding, compatibility date
  src/worker.ts         optional: your own entry point
```

Run `wiki list`, `wiki upload`, `wiki deploy`, `wiki dev <slug>` and
`wiki review data/<slug>` from the project root (or from `package.json`
scripts). They work exactly like the `wikis:*` scripts here, but read
`data/`, `wrangler.jsonc`, `.env` and `public/` from your project. Static
files are this package's `public/` with yours copied over the top, so a file
of the same name replaces ours. Anything your `wrangler.jsonc` leaves out
(entry point, the `*.md` rule, compatibility settings, bindings) comes from
ours.

Your own entry point, when you need one, is a few lines:

```ts
import { createWiki } from "wiki";

export default createWiki<Env>({
  // Optional: answer some requests yourself; return nothing to fall through.
  before: (request) => (new URL(request.url).pathname === "/old" ? Response.redirect("/new", 301) : undefined),
});
```

`createWiki`, `WikiOptions`, `WikiEnv` and `Site` are the public API.
Everything else under `src/` is internal and can change in any release.

### Versions

Releases are git tags (`v1.2.0`) and follow [Semantic Versioning](https://semver.org/).
A **major** version changes something a dependent project relies on:

- the content format: `index.yml`, frontmatter, `wiki.yml`, file layout
- binding and var names (`CONTENT`, `AI_SEARCH`, `CONTENT_PREFIX`, ...)
- routes, MCP tool names or their input schemas, usage-log fields
- the exported API above, or the `wiki` command's arguments

A **minor** version adds to any of these; a **patch** fixes bugs. Each
release is listed in [CHANGELOG.md](CHANGELOG.md).

## Configuration

| Var (`wrangler.jsonc`) | Default | What it does |
|---|---|---|
| `CONTENT_PREFIX` | `example` | The folder in R2 this deployment serves |
| `SITE_NAME` | the prefix | Header, page titles, MCP server name |
| `LOGO_URL` | `/logo.svg` | Header logo |
| `HOME_URL` | none | Adds a "Home" link to the sidebar |
| `HOME_LOGO_URL` | none | Shows this image as the "Home" link instead of the word (`home_logo_url` in `wiki.yml`) |
| `HOME_LOGO_DARK_URL` | none | `HOME_LOGO_URL`'s variant when the OS is in dark mode (`home_logo_dark_url` in `wiki.yml`) |

| Binding | What it is |
|---|---|
| `CONTENT` | R2 bucket holding the markdown |
| `AI_SEARCH` | Optional. AI Search instance used by the search box and the MCP `search` tool |

**Colours:** edit [public/theme.css](public/theme.css) to override any
`--color-*` token from [src/style.input.css](src/style.input.css). No rebuild
is needed. When several wikis deploy from one codebase they share
`public/theme.css`, so upload a `theme.css` with the wiki's content instead:
it is served at `/content-theme.css` and loaded last.

| Secret | What it does |
|---|---|
| `FEEDBACK_WEBHOOK_URL` | Optional. Receives each submitted feedback rating and comment |

**Logo and favicon:** replace [public/logo.svg](public/logo.svg) and
[public/favicon.svg](public/favicon.svg), or set `LOGO_URL`. To give each of
several wikis its own logo, put `logo.png` (or `.svg`, `.webp`, `.jpg`) in the
wiki's content folder: it is uploaded to R2 with the pages and served at
`/content-logo.<ext>`, and `wiki deploy` sets `LOGO_URL` to it unless
`wiki.yml` sets `logo_url`.

## Routes

| Route | Serves |
|---|---|
| `GET /`, `GET /<path>` | The page as HTML (or markdown, with `Accept: text/markdown`) |
| `GET /<path>.md`, `GET /index.md` | The page's raw markdown |
| `POST /mcp` | MCP server (Streamable HTTP): `get_all`, `get`, `search` |
| `GET /LICENSE` | The content's `LICENSE` file, if present |
| `GET /attribution` | The content's `attribution.md`, or a page generated from `index.yml` |
| `GET /llms.txt` | A manifest of every page, built from `index.yml` |
| `GET /content-theme.css` | The content's own `theme.css`, or an empty stylesheet |
| `GET /content-logo.<ext>` | The content's own `logo.<ext>` (svg, png, webp, jpg), or 404 |
| `GET /api/search?q=` | Search results as JSON (used by the search box); 503 if search is down |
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
  "duration_ms": 41, "result_size": 18234, "status": "ok", "error": "",
  "client": "agent", "client_name": "Claude-User", "asn": 13335, "country": "AU",
  "verified_bot": false, "bot_score": 0 }
```

`client` says who made the request, guessed mostly from the user-agent
(`src/client.ts`): `browser` (a person), `agent` (an AI assistant fetching for
a person: every MCP call, plus fetchers such as `ChatGPT-User`), `crawler`
(search and AI crawlers, link previews, scripts) or `unknown`. `client_name` is
a short product name such as `Chrome`, `GPTBot` or `python-httpx`. `asn` and
`country` come from Cloudflare's `request.cf`; `verified_bot` and `bot_score`
are only filled in on zones with Bot Management. No IP address or full
user-agent is logged. User-agents can be faked, so treat the split as an
estimate.

With `observability.enabled` (on by default) these go to
[Workers Logs](https://developers.cloudflare.com/workers/observability/logs/workers-logs/),
where you can filter and group them in the Cloudflare dashboard. `tool` is one
of `get_all`, `get`, `search`, `search_web`, `page_view`, `not_found`,
`markdown_view`, `page_copy`, `chatgpt_click`, `claude_click`,
`feedback_rating` or `feedback`. Feedback comments are logged as a separate
`{ "event": "feedback", ... }` line.

Useful queries in the Workers Logs query builder, filtered on `event = usage`
(add `prefix = <wiki>` for one wiki):

- Most read pages: `tool = page_view`, group by `target`.
- People, agents and crawlers: group by `client` (and `client_name`).
- Searches that found nothing: `tool` in `search`, `search_web` and
  `result_size = 0`, group by `target`.
- Broken links: `tool = not_found`, group by `target`.
- Errors: `status = error`, group by `tool` and `error`.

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

See [CONTRIBUTING.md](CONTRIBUTING.md), [SECURITY.md](SECURITY.md) and
[CHANGELOG.md](CHANGELOG.md).
