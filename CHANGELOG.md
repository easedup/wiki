# Changelog

All notable changes to this project are listed here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow
[Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added

- Usage events say who made the request: `client` (`browser`, `agent`,
  `crawler` or `unknown`), `client_name`, `asn`, `country`, `verified_bot`
  and `bot_score`. See "Usage logs" in the README.

## [1.5.0] - 2026-12-24

### Added

- Optional `HOME_LOGO_DARK_URL` var (`home_logo_dark_url` in `wiki.yml`):
  shown instead of `HOME_LOGO_URL` when the OS prefers a dark colour scheme.

## [1.4.0] - 2026-12-24

### Added

- Optional `HOME_LOGO_URL` var (`home_logo_url` in `wiki.yml`): an image shown
  as the sidebar footer's "Home" link instead of the word "Home". Only used
  when `HOME_URL` is set.

## [1.3.0] - 2026-12-24

### Added

- Optional `header_nav: true` in `index.yml`: the top level of `items` becomes
  buttons in the site header, between the logo and search, adding a nav layer
  above the tabs. Search moves to the far right of the header. A header button
  with no nested `items` shows as its own single tab, so the tab row stays put.
  On small screens both layers lead the navigation drawer.
- The example wiki uses `header_nav`, with a new Reference tab documenting
  navigation and routes.

### Changed

- Search is off by default: the `ai_search` binding in `wrangler.jsonc` is
  commented out, because `wrangler dev` fails when the named instance doesn't
  exist. To turn it on, uncomment it and set `instance_name` to an AI Search
  instance in your account's `default` namespace. `wikis:deploy` only binds
  each dataset's `search:` instance when the binding is present.
- `AI_SEARCH` is optional in `WikiEnv`. Without it, `/api/search` answers 503
  and the MCP `search` tool returns an error saying search isn't configured.

## [1.2.0] - 2026-12-17

### Added

- Per-wiki logos from a `logo.png` (or `.svg`, `.webp`, `.jpg`) uploaded with
  the content, served at `/content-logo.<ext>`. `wiki deploy` uses it as
  `LOGO_URL` when `wiki.yml` sets no `logo_url`.

## [1.1.1] - 2026-12-11

### Fixed

- Pages failed with "React is not defined" when wiki was installed as a
  dependency: esbuild ignores `tsconfig.json` inside `node_modules`, so the
  JSX settings now sit in each `.tsx` file as `@jsxRuntime` and
  `@jsxImportSource` comments.

## [1.1.0] - 2026-12-11

### Added

- Skip to main content link.
- Previous/next links within a section, and breadcrumbs that link back up.
- Callouts from `> [!NOTE]`, `[!TIP]`, `[!IMPORTANT]`, `[!WARNING]`, `[!CAUTION]`.
- Meta description, canonical link, Open Graph tags and schema.org data on
  every page; `description` frontmatter.
- Page dates, original source and licence shown at the foot of the page on
  narrow screens and in print, not only in the right-hand panel.
- A "page not found" page inside the normal layout, with a 404 status.
- `/llms.txt`, generated from `index.yml`.
- `/attribution` generated from `index.yml` when there's no `attribution.md`.
- Per-wiki colours from a `theme.css` uploaded with the content.
- `FEEDBACK_WEBHOOK_URL` secret to post feedback to a chat webhook.
- `page_view` and `not_found` usage events.
- `pnpm run content:review` to list pages due for review, by owner.
- `data/` for several wikis: `pnpm run wikis:deploy` uploads each folder to
  R2 (deleting pages removed since the last upload) and deploys it as its own
  Worker. Optional `wiki.yml` per folder for name, logo, search and domain.
- Use as a dependency: `createWiki()` and the `WikiEnv` type are exported
  from the package, and a `wiki` command (`list`, `upload`, `deploy`, `dev`,
  `review`) runs from the depending project, layering its `public/` over
  this package's. See "Use as a dependency" in the README.
- `public/style.css` is committed, so every release ships it built.

### Changed

- Search says when it's unavailable instead of showing "No results", and
  empty results suggest what to try next (site and MCP `search` tool).
- `src/worker.ts` is now a two-line entry point; request handling moved to
  `src/handler.ts`. Internal code takes `WikiEnv` instead of the generated
  `Env`, and `src/env.d.ts` is gone (`FEEDBACK_WEBHOOK_URL` is on `WikiEnv`).

## [1.0.0] - 2026-12-10

First release.

### Added

- Markdown wiki served from R2 as web pages, raw markdown and an MCP server
  (`get_all`, `get`, `search`).
- Site name, logo, home link and colours set by config, with no code changes.
- Attribution from `index.yml` on every MCP response.
- Usage events written to Workers Logs.
- Example content (`example/`) and an upload script.
- Product spec for wiki and documentation products (`specs/`).

[Unreleased]: https://github.com/easedup/wiki/compare/v1.5.0...HEAD
[1.5.0]: https://github.com/easedup/wiki/compare/v1.4.0...v1.5.0
[1.4.0]: https://github.com/easedup/wiki/compare/v1.3.0...v1.4.0
[1.3.0]: https://github.com/easedup/wiki/compare/v1.2.0...v1.3.0
[1.2.0]: https://github.com/easedup/wiki/compare/v1.1.1...v1.2.0
[1.1.1]: https://github.com/easedup/wiki/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/easedup/wiki/releases/tag/v1.1.0
[1.0.0]: https://github.com/easedup/wiki/commit/bae55a3
