# Security

## Reporting a vulnerability

Please don't report security problems in public issues. Use GitHub's private
vulnerability reporting instead: open the **Security** tab of this repository
and choose **Report a vulnerability**.

Include what an attacker could do, the steps to reproduce it, and the wiki
version (release tag or commit). Leave out account IDs, tokens and personal
information.

Only the latest release receives security fixes.

## What wiki trusts

When you run your own copy, it helps to know where the trust boundaries are.

- **Content is trusted.** Everything in the R2 bucket is published as is.
  Markdown can contain raw HTML and links of any scheme, and wiki renders them
  without sanitising them. Only give upload access to the bucket to people you
  would let edit the site itself.
- **Everything is public.** Every page, its raw markdown, the MCP server and
  `/sitemap.xml` need no login. Don't upload anything you wouldn't publish.
- **Visitor input is logged.** Search terms and feedback comments go to
  Workers Logs as typed, and feedback comments go to `FEEDBACK_WEBHOOK_URL`
  if you set it. They may contain personal information.
- **`/api/feedback` and `/api/track` are unauthenticated.** Anyone can post
  to them. If you set `FEEDBACK_WEBHOOK_URL`, consider a
  [rate limiting rule](https://developers.cloudflare.com/waf/rate-limiting-rules/)
  on `/api/feedback`.
