# data

One folder per wiki. Each folder that contains an `index.yml` is deployed as
its own Worker, serving that folder's content from R2.

```
data/
  <slug>/
    index.yml      navigation, title, attribution (required)
    index.md       home page (optional)
    **/*.md        pages, served at their path without .md
    theme.css      colour overrides for this wiki (optional)
    logo.png       header logo for this wiki (optional; .svg, .webp and
                   .jpg also work), served at /content-logo.<ext>
    LICENSE        content licence, served at /LICENSE (optional;
                   LICENCE, LICENSE.txt and LICENSE.md are renamed to LICENSE)
    wiki.yml       deploy settings (optional, never uploaded)
```

`<slug>` is lower-case letters, digits and hyphens. It becomes the R2 prefix
(`CONTENT_PREFIX`) and, by default, the Worker name `<slug>-wiki`. See
[../example/](../example/) for a complete wiki folder.

## `wiki.yml`

Every field is optional.

```yaml
worker: my-wiki             # Worker name              (default <slug>-wiki)
site_name: My Wiki          # header, titles, MCP name (default index.yml title)
logo_url: https://...       # header logo              (default the folder's logo, else /logo.svg)
home_url: https://...       # sidebar "Home" link      (default none)
search: my-wiki-search      # AI Search instance       (default <slug>-wiki, if search is on)
routes: [docs.example.com]  # custom domains           (default workers.dev only)
```

## Commands

Run from the repository root. Leave out the slugs to act on every dataset.

```
pnpm run wikis:list   [-- slug...]
pnpm run wikis:upload [-- slug...] [--local]
pnpm run wikis:deploy [-- slug...] [--skip-upload] [--dry-run]
pnpm run wikis:dev    -- slug
```

`deploy` uploads the content first, then deploys, so a Worker never goes live
ahead of its content. Each upload also writes `_manifests/<slug>.json` to the
bucket and uses the previous one to delete pages that no longer exist.

Search is on only if the `ai_search` binding is uncommented in
`wrangler.jsonc`. Each dataset then needs its own AI Search instance, in the
account's `default` namespace, indexing the bucket: `<slug>-wiki` unless
`search:` names another. Everything else works without one.

Everything in this folder except this README is git-ignored.
