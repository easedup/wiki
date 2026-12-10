/// <reference path="./md.d.ts" />
// Public API, for projects that depend on this package rather than fork it:
//
//   import { createWiki } from "wiki";
//   export default createWiki();
//
// Everything else in src/ is internal and may change in any release.
import type { WikiEnv } from "./env";
import { handleRequest } from "./handler";

export type { WikiEnv } from "./env";
export type { Site } from "./site";

export type WikiOptions<E extends WikiEnv = WikiEnv> = {
  /**
   * Runs before the wiki's own routes. Return a Response to answer the
   * request yourself (an extra route, a redirect), or nothing to let the
   * wiki handle it.
   */
  before?: (request: Request, env: E, ctx: ExecutionContext) => Response | null | undefined | Promise<Response | null | undefined>;
};

/** A Worker that serves one wiki: HTML pages, raw markdown and an MCP server. */
export function createWiki<E extends WikiEnv = WikiEnv>(options: WikiOptions<E> = {}): ExportedHandler<E> {
  return {
    async fetch(request, env, ctx) {
      const own = await options.before?.(request as Request, env, ctx);
      return own ?? handleRequest(request as Request, env, ctx);
    },
  };
}
