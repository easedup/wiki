import type { WikiEnv } from "./env";

// Site identity, read from wrangler.jsonc `vars` so a deployment can brand
// itself without code changes. Every field has a neutral default.
export type Site = {
  /** Shown in the header, page titles and MCP server name. */
  name: string;
  /** Header logo. Defaults to the neutral /logo.svg in public/. */
  logoUrl: string;
  /** Optional link for the footer's "Home" link. Empty hides it. */
  homeUrl: string;
};

export function siteConfig(env: WikiEnv): Site {
  return {
    name: env.SITE_NAME || env.CONTENT_PREFIX,
    logoUrl: env.LOGO_URL || "/logo.svg",
    homeUrl: env.HOME_URL || "",
  };
}
