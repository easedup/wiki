/** @jsxRuntime automatic */
/** @jsxImportSource react */
// Turns one resolved page's data into a full HTML document string, via
// React Router's framework-agnostic static-rendering API (the same one its
// own "manual usage"/custom-backend SSR guide documents) rather than its
// Vite-based framework mode — this Worker has no build step beyond
// wrangler's own bundling, and every page path here is dynamic (an
// arbitrary R2 key, not a fixed route list), so "the app" is one splat
// route rather than a multi-route tree.
//
// No hydration anywhere: renderToStaticMarkup (not renderToString or
// renderToReadableStream) is react-dom's non-hydrating, synchronous,
// string-returning render — there is no client bundle, and
// public/nav-toggle.js, public/search.js, public/copy-menu.js, and
// public/mcp-dialog.js keep driving all interactivity exactly as they did
// against render.ts's old string-templated HTML.
import { renderToStaticMarkup } from "react-dom/server";
import { createStaticHandler, createStaticRouter, StaticRouterProvider, type RouteObject } from "react-router";
import type { Frontmatter, Heading } from "../render";
import type { NavIndex } from "../nav";
import type { Site } from "../site";
import { Page } from "./page";

export type PageLoaderData = {
  title: string;
  prefix: string;
  site: Site;
  pathname: string;
  origin: string;
  frontmatter: Frontmatter;
  bodyHtml: string;
  headings: Heading[];
  nav: NavIndex;
  mdHref: string;
  mdUrl: string;
  mcpName: string;
  mcpUrl: string;
  /** Meta/Open Graph description: frontmatter `description`, else the first paragraph. */
  description: string;
  /** Render the "page not found" body inside the normal shell. */
  notFound: boolean;
};

export async function renderApp(data: PageLoaderData): Promise<string> {
  // Built fresh per call, closing over this request's already-resolved
  // data — same "no shared per-isolate state" shape as mcp.ts's
  // createServer(env) building a fresh McpServer per request. The loader
  // does no I/O of its own: worker.ts already fetched the R2 object and
  // index.yml before calling renderPage (render.ts), so this is a splat
  // route purely to get a real React Router render pipeline, not because
  // there's routing left to do.
  const routes: RouteObject[] = [{ path: "*", Component: Page, loader: () => data }];
  const { query, dataRoutes } = createStaticHandler(routes);

  const request = new Request(new URL(data.pathname, data.origin));
  const context = await query(request);
  // A loader here never redirects or returns a Response — this only
  // triggers if react-router itself hits an internal error building the
  // match (e.g. no route matched, which can't happen with a "*" route).
  if (context instanceof Response) throw context;

  const router = createStaticRouter(dataRoutes, context);
  const html = renderToStaticMarkup(<StaticRouterProvider router={router} context={context} />);
  return `<!doctype html>\n${html}\n`;
}
