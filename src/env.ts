// The bindings and vars a wiki Worker needs. Declared here rather than taken
// from the `Env` that `wrangler types` generates, so a project that depends
// on this package can pass its own generated `Env` (which only has to be
// assignable to this) without the two clashing.
export interface WikiEnv {
  /** R2 bucket holding the markdown, under `<CONTENT_PREFIX>/`. */
  CONTENT: R2Bucket;
  /**
   * Optional. AI Search instance used by the search box and the MCP `search`
   * tool. Without it both report that search isn't configured.
   */
  AI_SEARCH?: AiSearchInstance;
  /** The R2 prefix this deployment serves. */
  CONTENT_PREFIX: string;
  /** Header, page titles and MCP server name. Empty uses the prefix. */
  SITE_NAME?: string;
  /** Header logo URL. Empty uses /logo.svg. */
  LOGO_URL?: string;
  /** Adds a "Home" link to the sidebar footer. */
  HOME_URL?: string;
  /** Image shown as the sidebar's "Home" link instead of text. Needs HOME_URL. */
  HOME_LOGO_URL?: string;
  /** HOME_LOGO_URL's variant for when the OS is in dark mode. Needs HOME_LOGO_URL. */
  HOME_LOGO_DARK_URL?: string;
  /** Secret. Webhook that receives each final "Was this helpful?" submission. */
  FEEDBACK_WEBHOOK_URL?: string;
}
