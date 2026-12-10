# Contributing

Thanks for your interest in wiki.

Bug reports and suggestions are welcome as GitHub issues. We are not accepting
pull requests yet.

Please report security problems privately, using GitHub's
"Report a vulnerability" button on the Security tab, not in a public issue.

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
