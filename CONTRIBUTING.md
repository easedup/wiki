# Contributing

Thanks for your interest in wiki.

Bug reports and suggestions are welcome as GitHub issues. We are not accepting
pull requests yet.

Please report security problems privately, as described in
[SECURITY.md](SECURITY.md), not in a public issue.

Everyone taking part is expected to follow the
[Code of Conduct](https://github.com/easedup/.github/blob/main/CODE_OF_CONDUCT.md).

## Before opening an issue

Run the example locally and check whether the problem happens there too:

```
pnpm install
pnpm run content:upload:local
pnpm run dev
```

Include the URL or MCP call, what you expected, and what happened.

## Maintainer checks

```
pnpm run typecheck
pnpm run dev        # check the change in the browser and at /mcp
```

Never commit `.env`, `.dev.vars`, account IDs or API tokens.

## Releasing

Versions follow [Semantic Versioning](https://semver.org/); README.md's
"Versions" section says what counts as a breaking change.

1. In CHANGELOG.md, rename `[Unreleased]` to `[x.y.z] - YYYY-MM-DD` and
   start a new empty `[Unreleased]` above it.
2. `pnpm version x.y.z` (or `patch`, `minor`, `major`). This bumps
   package.json, rebuilds `public/style.css`, commits and tags `vx.y.z`.
3. `git push --follow-tags`.

Projects that depend on wiki pick the release up by changing the tag in
their package.json.
