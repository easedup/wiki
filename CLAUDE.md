# wiki

A markdown wiki on Cloudflare Workers: content in R2 under a `<CONTENT_PREFIX>/` prefix, served as HTML, raw markdown and an MCP server. See [README.md](README.md) for routes and config.

- `src/index.ts` — public API for dependent projects: `createWiki(options)`, `WikiEnv` (`src/env.ts`), `Site`. Changing it, or anything under "Versions" in the README, is a semver-major change. `src/worker.ts` is this repo's two-line entry point.
- `src/handler.ts` — `handleRequest`. Routes `/mcp`, well-known files, `/api/*`, `/LICENSE`; everything else is an R2 key (`toKey`) rendered as HTML or returned as markdown (`.md` suffix or `Accept: text/markdown`).
- `src/mcp.ts` / `src/mcp-tools.ts` — stateless MCP server built per request (`createMcpHandler`), and the tool logic. `track()` logs usage events as structured `console.log` objects for Workers Logs.
- `src/render.ts` — frontmatter, `marked` renderer (explicit `{#id}` heading anchors, KaTeX for `\(...\)` only — never treat `\[...\]` as maths). Hands off to `src/app/entry-server.tsx`.
- `src/app/` — page shell as React Router JSX, rendered server-only (no hydration). Every `.tsx` file starts with `/** @jsxRuntime automatic */` and `/** @jsxImportSource react */`: dependents bundle wiki from `node_modules`, where esbuild ignores our tsconfig.json. Interactivity lives in `public/*.js`, which bind to the ids and classes rendered here.
- `src/markdown-classes.ts` — every Tailwind class on the markdown body. Theme tokens are in `src/style.input.css`; `public/theme.css` overrides them at runtime.
- `src/nav.ts` — parses `index.yml` (title, source, attribution, items). `src/attribution.ts` — attribution on every MCP result under `_meta["wiki/attribution"]`.
- `src/site.ts` — site name, logo and home link from `wrangler.jsonc` vars. Internal code takes `WikiEnv`, never the generated `Env`, so dependents' own `Env` fits.
- `src/wellknown.ts` — robots.txt, sitemap.xml (live from R2), MCP Server Card, API catalog, ARD manifest.
- `data/<slug>/` — one wiki per folder; `scripts/wikis.mjs` uploads each to R2 under `<slug>/` and deploys it as Worker `<slug>-wiki` from a config generated off `wrangler.jsonc` (written to `.wrangler/wikis/<slug>/`). Optional `wiki.yml` per folder, never uploaded. `data/*` is git-ignored apart from its README. It reads `data/`, `wrangler.jsonc`, `.env` and `public/` from the cwd, so dependents run it as `wiki <command>` (`scripts/cli.mjs`); their `public/` is layered over ours.
- `public/style.css` is committed (built by `pnpm version`, see CONTRIBUTING.md) because dependents don't build CSS.
- `example/` — sample content; `scripts/upload-content.mjs` uploads a single folder to R2; `scripts/review-due.mjs` lists pages due for review.
- `specs/` — product requirements spec (CC BY 4.0), not a description of this code.

Keep the code generic: no organisation-specific names, domains or content assumptions. Never commit account IDs, tokens, `.env` or `.dev.vars`. Run `pnpm run typecheck` before committing.
