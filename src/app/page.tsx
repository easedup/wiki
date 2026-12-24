/** @jsxRuntime automatic */
/** @jsxImportSource react */
// The route's page component — same three-panel `.layout` render.ts used to
// build as one big template-literal string (side-nav, main, ToC), now real
// JSX consumed via useLoaderData(). No hydration happens anywhere in this
// app (see entry-server.tsx): this only ever runs through
// renderToStaticMarkup on the server, so event handlers written here would
// never fire — all interactivity stays in public/nav-toggle.js,
// public/search.js, public/copy-menu.js, and public/mcp-dialog.js, wired up
// against the same ids/data-attributes this file renders (styling is
// Tailwind utility classes now — see src/style.input.css — but those four
// scripts only ever touch ids, `hidden`, and aria-* attributes, so none of
// them needed to change class names to keep working).
import { Fragment, type ReactNode } from "react";
import { Link, useLoaderData } from "react-router";
import type { Site } from "../site";
import { breadcrumbTrail, containsPath, firstHref, pageSequence, type NavIndex, type NavItem } from "../nav";
import type { PageLoaderData } from "./entry-server";
import { markdownClasses } from "../markdown-classes";
import { SideNav } from "./side-nav";
import {
  ChatGptIcon,
  CheckCircleIcon,
  ChevronIcon,
  ClaudeIcon,
  CopyIcon,
  ExternalIcon,
  FrownIcon,
  ListIcon,
  MarkdownIcon,
  MehIcon,
  MenuIcon,
  PlugIcon,
  SearchIcon,
  SmileIcon,
} from "./icons";

const closeButtonClass =
  "flex size-7 flex-none cursor-pointer items-center justify-center rounded-full border-0 bg-paper-2 text-[0.8rem] leading-none text-mute-1 hover:bg-line hover:text-ink focus-visible:bg-line focus-visible:text-ink";

// The site logo and name sit in the site header (both from src/site.ts,
// set via wrangler.jsonc vars) rather than the left panel — see `PoweredBy`
// below for what keeps that panel non-empty instead.
function Brand({ site }: { site: Site }) {
  return (
    <Link className="flex min-w-0 items-center gap-3 no-underline px-3 text-ink" to="/">
      <img className="h-8 w-auto max-w-48 flex-none object-contain" src={site.logoUrl} alt="" />
      <span className="truncate font-bold">{site.name}</span>
    </Link>
  );
}

// `compact` (header buttons present): a fixed width at the far right of the
// header instead of filling the centred column.
function SearchTrigger({ compact = false }: { compact?: boolean }) {
  return (
    <button
      type="button"
      className={`search-open ml-auto flex size-9 flex-none items-center justify-center gap-2 rounded-md border border-line bg-paper p-0 text-left text-[0.85rem] text-mute-1 cursor-pointer hover:border-accent hover:text-ink focus-visible:border-accent focus-visible:text-ink lg:ml-0 lg:h-auto lg:justify-start lg:px-3 lg:py-2 ${compact ? "lg:w-56" : "lg:w-full"}`}
      id="search-open"
      aria-haspopup="dialog"
      aria-controls="search-dialog"
    >
      <SearchIcon className="size-[1.15rem] flex-none" />
      <span className="hidden lg:inline">Search…</span>
    </button>
  );
}

// Pinned to the bottom of the left panel (the desktop sidebar and the
// mobile drawer share this markup). Shows a "Home" link when HOME_URL is set
// (as HOME_LOGO_URL's image when that's set too, else the word "Home"; with
// HOME_LOGO_DARK_URL swapped in when the OS prefers a dark colour scheme);
// otherwise it's an empty spacer that keeps the panel's layout.
function PoweredBy({ site }: { site: Site }) {
  return (
    <div className="mt-auto flex flex-none flex-col gap-1 pt-4 px-3 text-xs text-mute-1">
      {site.homeUrl ? (
        site.homeLogoUrl ? (
          <a className="self-start no-underline opacity-80 hover:opacity-100" href={site.homeUrl} target="_blank" rel="noopener">
            <picture>
              {site.homeLogoDarkUrl ? <source srcSet={site.homeLogoDarkUrl} media="(prefers-color-scheme: dark)" /> : null}
              <img className="block h-8 w-auto max-w-40 object-contain" src={site.homeLogoUrl} alt="Home" />
            </picture>
          </a>
        ) : (
          <a className="text-mute-1 no-underline hover:text-ink" href={site.homeUrl} target="_blank" rel="noopener">
            Home
          </a>
        )
      ) : null}
    </div>
  );
}

// Footer on the right (ToC) panel, mirroring PoweredBy's role on the left —
// pinned to the bottom via mt-auto so it reads as a footer whether or not
// this page has headings/metaParts above it (see Toc, below). Static markup
// only (this app never hydrates): public/feedback.js does the actual
// rating/comment/submit state-switching by toggling `hidden` and
// `aria-pressed` on these same ids, then POSTs to /api/feedback.
function Feedback() {
  const ratingButtonClass =
    "feedback-rating flex size-9 flex-none cursor-pointer items-center justify-center rounded-full border-0 bg-transparent text-mute-2 aria-pressed:bg-paper-2 aria-pressed:text-ink hover:bg-paper-2 hover:text-ink focus-visible:bg-paper-2 focus-visible:text-ink";
  return (
    <div id="feedback" className="mt-auto flex-none pt-4 text-sm print:hidden">
      <div className="flex items-center justify-between gap-2">
        <p className="m-0 font-bold text-mute-1">Was this helpful?</p>
        <div id="feedback-ratings" className="inline-flex items-center gap-1">
          <button type="button" className={ratingButtonClass} data-rating="yes" aria-pressed="false">
            <span className="sr-only">Yes, this was helpful</span>
            <SmileIcon className="size-[1.1rem]" aria-hidden="true" />
          </button>
          <button type="button" className={ratingButtonClass} data-rating="not_sure" aria-pressed="false">
            <span className="sr-only">Not sure</span>
            <MehIcon className="size-[1.1rem]" aria-hidden="true" />
          </button>
          <button type="button" className={ratingButtonClass} data-rating="no" aria-pressed="false">
            <span className="sr-only">No, this was not helpful</span>
            <FrownIcon className="size-[1.1rem]" aria-hidden="true" />
          </button>
        </div>
      </div>
      <div id="feedback-form" className="mt-3 rounded-[10px] border border-line bg-paper p-3" hidden>
        <textarea
          id="feedback-comment"
          rows={3}
          placeholder="Anything you'd like to add?"
          className="w-full resize-none border-0 bg-transparent text-[0.85rem] text-ink outline-none placeholder:text-mute-2"
        ></textarea>
        <div className="mt-2 flex justify-end">
          <button
            type="button"
            id="feedback-submit"
            className="cursor-pointer rounded-md border-0 bg-paper-2 px-3 py-[0.4rem] text-[0.8rem] font-bold text-ink hover:bg-line"
          >
            Submit
          </button>
        </div>
      </div>
      <p id="feedback-thanks" className="mt-3 flex items-center gap-1.5 text-[0.85rem] font-bold text-accent" hidden>
        <CheckCircleIcon className="size-4 flex-none" aria-hidden="true" />
        Thank you!
      </p>
      <p id="feedback-error" className="mt-3 text-[0.8rem] text-mute-1" hidden>
        Couldn't send feedback — please try again.
      </p>
    </div>
  );
}

// GitBook-style "Copy" dropdown: "Copy page" (public/copy-menu.js fetches
// the raw markdown and writes it to the clipboard), "View as Markdown" (a
// plain link to the same mdHref), "Open in ChatGPT"/"Open in Claude" (hand
// the page's absolute markdown URL to each as a chat prompt so the
// assistant can fetch it itself), and "Connect with MCP" (opens McpDialog,
// below, instead of navigating anywhere). Pinned to the top-right corner of
// <main> (only ever rendered there, hence the plain `absolute` rather than
// a `main .copy-menu` descendant rule) — `top-8` matches main's own top
// padding so it lines up with the first line of content.
function CopyMenu({ mdHref, mdUrl, sourceUrl }: { mdHref: string; mdUrl: string; sourceUrl?: string }) {
  const askPrompt = encodeURIComponent(`Read ${mdUrl} so you can answer questions about this page.`);
  const chatgptHref = `https://chatgpt.com/?hints=search&q=${askPrompt}`;
  const claudeHref = `https://claude.ai/new?q=${askPrompt}`;

  const itemClass =
    "flex w-full cursor-pointer items-start gap-2.5 rounded border-0 bg-transparent px-2.5 py-2 text-left text-ink no-underline hover:bg-paper-2 focus-visible:bg-paper-2";
  const itemIconClass = "mt-0.5 size-[1.1rem] flex-none text-mute-1";
  const itemTitleClass = "flex items-center gap-1.5 text-[0.85rem] font-bold";
  const itemDescClass = "text-[0.78rem] text-mute-1";
  const externalIconClass = "mt-0! size-[0.7rem]! text-mute-2!";

  return (
    <div className="absolute top-8 right-0 inline-block text-[0.9rem] print:hidden">
      <button
        type="button"
        className="group flex items-center gap-1.5 rounded-md border border-line bg-paper px-3 py-[0.45rem] text-[0.85rem] text-ink cursor-pointer hover:border-accent focus-visible:border-accent"
        id="copy-menu-open"
        aria-haspopup="menu"
        aria-expanded="false"
        aria-controls="copy-menu-list"
      >
        <CopyIcon className="size-4 flex-none" />
        <span>Copy</span>
        <ChevronIcon className="size-4 flex-none transition-transform duration-150 group-aria-expanded:rotate-180" />
      </button>
      <div
        className="absolute top-[calc(100%+0.5rem)] right-0 z-20 w-72 rounded-[10px] border border-line bg-background p-1.5 shadow-[0_0.75rem_2rem_rgba(0,0,0,0.15)]"
        id="copy-menu-list"
        role="menu"
        hidden
      >
        {sourceUrl && (
          <>
            <a className={itemClass} role="menuitem" href={sourceUrl} target="_blank" rel="noopener">
              <ExternalIcon className={itemIconClass} />
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="copy-menu-item-title text-[0.85rem] font-bold">Original source</span>
                <span className={itemDescClass}>View this page on the official site</span>
              </span>
            </a>
            <div className="mx-1.5 my-1.5 h-px bg-line" role="separator"></div>
          </>
        )}
        <button type="button" className={itemClass} role="menuitem" id="copy-menu-copy" data-md-href={mdHref}>
          <CopyIcon className={itemIconClass} />
          <span className="flex min-w-0 flex-col gap-0.5">
            <span className="copy-menu-item-title text-[0.85rem] font-bold">Copy page</span>
            <span className={itemDescClass}>Copy page as Markdown for LLMs</span>
          </span>
        </button>
        <a className={itemClass} role="menuitem" href={mdHref}>
          <MarkdownIcon className={itemIconClass} />
          <span className="flex min-w-0 flex-col gap-0.5">
            <span className={itemTitleClass}>
              View as Markdown
              <ExternalIcon className={externalIconClass} />
            </span>
            <span className={itemDescClass}>View this page as plain text</span>
          </span>
        </a>
        <div className="mx-1.5 my-1.5 h-px bg-line" role="separator"></div>
        <a id="copy-menu-chatgpt" className={itemClass} role="menuitem" href={chatgptHref} target="_blank" rel="noopener">
          <ChatGptIcon className={itemIconClass} />
          <span className="flex min-w-0 flex-col gap-0.5">
            <span className={itemTitleClass}>
              Open in ChatGPT
              <ExternalIcon className={externalIconClass} />
            </span>
            <span className={itemDescClass}>Ask ChatGPT about this page</span>
          </span>
        </a>
        <a id="copy-menu-claude" className={itemClass} role="menuitem" href={claudeHref} target="_blank" rel="noopener">
          <ClaudeIcon className={itemIconClass} />
          <span className="flex min-w-0 flex-col gap-0.5">
            <span className={itemTitleClass}>
              Open in Claude
              <ExternalIcon className={externalIconClass} />
            </span>
            <span className={itemDescClass}>Ask Claude about this page</span>
          </span>
        </a>
        <div className="mx-1.5 my-1.5 h-px bg-line" role="separator"></div>
        <button type="button" className={itemClass} role="menuitem" id="mcp-dialog-open" aria-haspopup="dialog" aria-controls="mcp-dialog">
          <PlugIcon className={itemIconClass} />
          <span className="flex min-w-0 flex-col gap-0.5">
            <span className="copy-menu-item-title text-[0.85rem] font-bold">Connect with MCP</span>
            <span className={itemDescClass}>Add this MCP to any compatible client</span>
          </span>
        </button>
      </div>
    </div>
  );
}

// A dialog naming the MCP server this same Worker serves at mcpUrl (see
// worker.ts's /mcp route), so a person can add it to a client by hand
// instead of via the ChatGPT/Claude deep links above. Both fields are
// readonly text inputs rather than plain text specifically so a click
// copies them (public/mcp-dialog.js) — no separate "Copy" button to hunt
// for. `.mcp-dialog-field`/`.mcp-dialog-label` stay as real class names
// (not just Tailwind utilities) since mcp-dialog.js queries them by class
// to find each field's label for the "Copied!" swap.
function McpDialog({ mcpName, mcpUrl }: { mcpName: string; mcpUrl: string }) {
  return (
    <dialog
      id="mcp-dialog"
      className="mx-auto w-[min(28rem,calc(100vw-3rem))] rounded-[10px] border border-line bg-background p-[1.35rem] text-ink shadow-[0_1rem_3rem_rgba(0,0,0,0.2)] backdrop:bg-ink/50"
      style={{ marginTop: "6rem" }}
      aria-label="Connect with MCP"
    >
      <div className="mb-1 flex items-center justify-between">
        <p className="m-0 text-[1.05rem] font-bold">Connect with MCP</p>
        <button type="button" className={closeButtonClass} id="mcp-dialog-close" aria-label="Close">
          ✕
        </button>
      </div>
      <p className="mt-1 mb-[1.1rem] text-[0.85rem] text-mute-1">Add this remote MCP server to any compatible client.</p>
      <label className="mcp-dialog-field mb-4 block last:mb-0">
        <span className="mcp-dialog-label mb-1.5 block text-[0.78rem] font-bold text-mute-1">Name</span>
        <span className="relative block">
          <input
            type="text"
            className="w-full cursor-pointer rounded-md border border-line bg-paper-2 py-[0.55rem] pr-9 pl-3 text-[0.85rem] text-ink hover:border-accent focus-visible:border-accent"
            value={mcpName}
            readOnly
            data-copy
          />
          <CopyIcon className="pointer-events-none absolute top-1/2 right-[0.65rem] size-[0.95rem] -translate-y-1/2 text-mute-2" />
        </span>
      </label>
      <label className="mcp-dialog-field mb-4 block last:mb-0">
        <span className="mcp-dialog-label mb-1.5 block text-[0.78rem] font-bold text-mute-1">Remote MCP server URL</span>
        <span className="relative block">
          <input
            type="text"
            className="w-full cursor-pointer rounded-md border border-line bg-paper-2 py-[0.55rem] pr-9 pl-3 text-[0.85rem] text-ink hover:border-accent focus-visible:border-accent"
            value={mcpUrl}
            readOnly
            data-copy
          />
          <CopyIcon className="pointer-events-none absolute top-1/2 right-[0.65rem] size-[0.95rem] -translate-y-1/2 text-mute-2" />
        </span>
      </label>
    </dialog>
  );
}

function SearchDialog() {
  return (
    <dialog
      id="search-dialog"
      className="mx-auto w-[min(40rem,calc(100vw-3rem))] rounded-[10px] border border-line bg-background p-0 text-ink shadow-[0_1rem_3rem_rgba(0,0,0,0.2)] backdrop:bg-ink/50"
      style={{ marginTop: "4rem" }}
      aria-label="Search"
    >
      <div className="flex items-center gap-3.5 border-b border-line px-5 py-[1.15rem]">
        <SearchIcon className="size-[1.15rem] flex-none text-mute-2" />
        <input
          type="text"
          id="search-query"
          className="min-w-0 flex-1 border-0 bg-transparent text-[1.1rem] text-ink outline-none"
          placeholder="Search…"
          autoComplete="off"
          aria-label="Search query"
        />
        <button type="button" className={closeButtonClass} id="search-close" aria-label="Close search">
          ✕
        </button>
      </div>
      <ul id="search-results" className="m-0 max-h-[min(28rem,60vh)] list-none overflow-y-auto p-3" aria-live="polite"></ul>
    </dialog>
  );
}

// One header for every viewport, sticky above the three-panel `.layout`:
// site logo on the left, search centered — the burger button (only ever
// shown below the `lg` breakpoint) opens `.side-panel` as an off-canvas
// drawer (public/nav-toggle.js). The empty spacer div matches the logo's
// grid track so `.search-trigger` lands in the true center regardless of
// the logo's width; search.js binds every `.search-open` trigger. When a
// wiki's top level is always promoted to tabs (see Page()), the tab row
// renders inside this same sticky <header> rather than as its own
// independently-sticky element, so the two rows scroll and stick as one
// block with a single border along the bottom of whichever row is last —
// but only at `lg` and up; below that it's hidden (max-width means too
// little room for a scrolling tab strip) and the same items reappear as a
// plain vertical list at the top of the mobile drawer instead (see the
// `<aside>` in Page()). drawerTopClass (passed down from Page(), and itself
// responsive for the same reason) keeps the mobile drawer and its backdrop
// starting right below the full header, only adding the tab row's height at
// `lg` where that row actually renders.
//
// With index.yml's `header_nav: true` there's one more layer above the tabs:
// `headerItems` render as buttons in the logo row, between the logo and
// search, and search moves to the far right instead of the centre. Like the
// tab row they're `lg`-only; below that they lead the mobile drawer.
function SiteHeader({
  site,
  drawerTopClass,
  headerItems,
  activeHeaderItem,
  topItems,
  activeTopItem,
}: {
  site: Site;
  drawerTopClass: string;
  headerItems: NavItem[];
  activeHeaderItem: NavItem | undefined;
  topItems: NavItem[];
  activeTopItem: NavItem | undefined;
}) {
  const hasHeaderNav = headerItems.length > 0;
  return (
    <>
      <header className="sticky top-0 z-30 border-b border-line bg-background print:hidden ">
        <div
          className={`grid h-header grid-cols-[auto_1fr] items-center gap-3 px-5 lg:gap-4 lg:px-8 mx-auto max-w-[110rem] ${
            hasHeaderNav ? "lg:grid-cols-[auto_minmax(0,1fr)_auto]" : "lg:grid-cols-[1fr_minmax(0,20rem)_1fr]"
          }`}
        >
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              className="hidden size-9 flex-none cursor-pointer items-center justify-center rounded-md border border-line bg-transparent p-0 text-ink max-lg:flex hover:border-accent focus-visible:border-accent"
              id="mobile-nav-open"
              aria-expanded="false"
              aria-controls="side-panel"
              aria-label="Open navigation"
            >
              <MenuIcon className="size-[1.15rem]" />
            </button>
            <Brand site={site} />
          </div>
          {hasHeaderNav ? (
            <>
              <nav className="hidden min-w-0 items-center gap-1 overflow-x-auto lg:flex" aria-label="Main">
                {headerItems.map((item, i) => {
                  const href = firstHref(item);
                  const active = item === activeHeaderItem;
                  const linkClass = active
                    ? "flex-none rounded-md px-3 py-1.5 text-[0.9rem] font-semibold whitespace-nowrap text-accent no-underline bg-accent/10"
                    : "flex-none rounded-md px-3 py-1.5 text-[0.9rem] font-semibold whitespace-nowrap text-mute-1 no-underline hover:text-ink hover:bg-paper-2";
                  return href ? (
                    <Link key={href} to={href} className={linkClass} aria-current={active ? "page" : undefined}>
                      {item.name}
                    </Link>
                  ) : (
                    <span key={i} className="flex-none px-3 py-1.5 text-[0.9rem] font-bold whitespace-nowrap text-mute-1">
                      {item.name}
                    </span>
                  );
                })}
              </nav>
              <SearchTrigger compact />
            </>
          ) : (
            <>
              <SearchTrigger />
              <div className="max-lg:hidden" aria-hidden="true"></div>
            </>
          )}
        </div>
        {topItems.length > 0 && (
          <nav className="hidden items-center gap-1 overflow-x-auto px-5 lg:flex lg:px-8 mx-auto max-w-[110rem]" aria-label="Sections">
            {topItems.map((item, i) => {
              const href = firstHref(item);
              const active = item === activeTopItem;
              const linkClass = active
                ? "flex-none border-b-2 border-accent px-3 py-3 text-[0.9rem] font-semibold whitespace-nowrap text-accent no-underline bg-paper-2"
                : "flex-none border-b-2 border-transparent px-3 py-3 text-[0.9rem] font-semibold whitespace-nowrap text-mute-2 no-underline hover:text-ink hover:bg-paper-2";
              return href ? (
                <Link key={href} to={href} className={linkClass} aria-current={active ? "page" : undefined}>
                  {item.name}
                </Link>
              ) : (
                <span key={i} className="flex-none px-3 py-3 text-[0.9rem] font-bold whitespace-nowrap text-mute-1">
                  {item.name}
                </span>
              );
            })}
          </nav>
        )}
      </header>
      {/* Starts below the full header (see drawerTopClass in Page()), so
          the tab row (when present) stays visible/usable above the dimmed
          backdrop while the mobile drawer is open. */}
      <div id="nav-backdrop" className={`fixed inset-x-0 ${drawerTopClass} bottom-0 z-[35] hidden bg-ink/50 lg:hidden`}></div>
    </>
  );
}

// Published/updated dates, the original-source link and the licence link.
// Shown in the right panel at `xl` and up (see Toc) and, because that panel
// is hidden below `xl` and in print, again at the foot of the content
// column there — so every reader, on any screen or on paper, can see how
// current a page is and where it came from.
function metaParts(frontmatter: PageLoaderData["frontmatter"], nav: NavIndex): ReactNode[] {
  const parts: ReactNode[] = [];
  if (frontmatter.published) parts.push(`Published ${frontmatter.published}`);
  if (frontmatter.updated) parts.push(`Updated ${frontmatter.updated}`);
  if (frontmatter.source_url) {
    parts.push(
      <a className="text-accent-dark underline underline-offset-2 hover:text-ink" href={frontmatter.source_url} target="_blank" rel="noopener">
        Original source<span className="sr-only"> (external site, opens in a new tab)</span>
        <ExternalIcon className="ml-1 inline size-3 align-baseline" aria-hidden="true" />
      </a>,
    );
  }
  if (nav.attribution?.license) {
    parts.push(
      <a className="text-accent-dark underline underline-offset-2 hover:text-ink" href="/attribution">
        Licence: {nav.attribution.license}
      </a>,
    );
  }
  return parts;
}

function MetaLine({ parts, className }: { parts: ReactNode[]; className: string }) {
  if (parts.length === 0) return null;
  return (
    <p className={className}>
      {parts.map((part, i) => (
        <Fragment key={i}>
          {i > 0 && " · "}
          {part}
        </Fragment>
      ))}
    </p>
  );
}

// Previous/next links at the end of the content column, in nav-tree order
// within the current top-level section (nav.ts's pageSequence). Either side
// is simply absent at the start/end of the section.
function PrevNext({ prev, next }: ReturnType<typeof pageSequence>) {
  if (!prev && !next) return null;
  const linkClass =
    "flex min-w-0 flex-1 flex-col gap-0.5 rounded-md border border-line px-4 py-3 no-underline hover:border-accent focus-visible:border-accent";
  return (
    <nav aria-label="Previous and next pages" className="mt-12 flex max-w-3xl gap-4 print:hidden">
      {prev ? (
        <Link to={prev.href} rel="prev" className={linkClass}>
          <span className="text-xs text-mute-1">Previous</span>
          <span className="truncate font-semibold text-ink">{prev.name}</span>
        </Link>
      ) : (
        <span className="flex-1" />
      )}
      {next ? (
        <Link to={next.href} rel="next" className={`${linkClass} items-end text-right`}>
          <span className="text-xs text-mute-1">Next</span>
          <span className="max-w-full truncate font-semibold text-ink">{next.name}</span>
        </Link>
      ) : (
        <span className="flex-1" />
      )}
    </nav>
  );
}

// Right panel: a flat, depth-indented list of every heading the body
// actually carried an id for (see render.ts's HEADING_ID), plus the meta
// line and the Feedback footer (below) — always rendered now that Feedback
// lives here even on pages with neither headings nor metaParts, and hidden
// below `xl` well before the left nav folds into the mobile drawer, so the
// reading column gets the reclaimed width for as long as three columns
// don't comfortably fit.
function Toc({
  headings,
  hasTopNav,
  metaParts,
}: {
  headings: PageLoaderData["headings"];
  hasTopNav: boolean;
  metaParts: ReactNode[];
}) {
  // The sticky offset and height both have to grow by the tab row's own
  // height (3rem, see SiteHeader above) whenever it renders, or this would
  // stick underneath the tab row and overflow past the viewport bottom. A
  // real height (not max-height) matters here: it's what gives Feedback's
  // mt-auto (below) somewhere to push into, the same way the left panel's
  // own fixed height is what pins PoweredBy to its bottom.
  const stickyClass = hasTopNav
    ? "xl:top-[calc(var(--spacing-header)+3rem+1.5rem)] xl:h-[calc(100vh-var(--spacing-header)-3rem-3rem)]"
    : "xl:top-[calc(var(--spacing-header)+1.5rem)] xl:h-[calc(100vh-var(--spacing-header)-3rem)]";
  return (
    <aside className={`hidden text-sm print:hidden xl:sticky xl:flex xl:w-[19.2rem] xl:shrink-0 xl:flex-col ${stickyClass}`}>
      {headings.length > 0 && (
        // min-h-0 lets this shrink below its content height inside the
        // flex column, so a long heading list scrolls in its own box
        // instead of pushing metaParts (a flex-none sibling, below) off
        // the bottom of the viewport.
        <nav aria-label="On this page" className="min-h-0 overflow-y-auto">
          {/* href="#" (no matching element) triggers native scroll-to-top —
              this app never hydrates, so a button + onClick would be inert. */}
          <a
            href="#"
            className="mb-3 flex items-center gap-1.5 text-xs font-bold tracking-wide text-mute-1 uppercase no-underline hover:text-ink"
          >
            <ListIcon className="size-3.5 flex-none" />
            On This Page
          </a>
          <ul className="m-0 list-none p-0">
            {headings.map((h) => {
              const indent = h.depth >= 4 ? "pl-9 text-[0.8rem]" : h.depth === 3 ? "pl-6" : "pl-3";
              return (
                <li key={h.id}>
                  <a
                    href={`#${h.id}`}
                    className={`block truncate border-l-2 border-transparent py-[0.3rem] text-mute-1 no-underline hover:border-accent hover:text-ink ${indent}`}
                  >
                    {h.text}
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>
      )}
      <MetaLine parts={metaParts} className={`flex-none text-[0.85rem] text-mute-1 ${headings.length > 0 ? "pt-4" : ""}`} />
      <hr className="my-4 border-line" />
      <Feedback />
    </aside>
  );
}

// Below `lg` the header buttons and tab row are hidden (see SiteHeader);
// their items reappear as plain lists at the top of the mobile drawer, so
// switching sections is still possible there. At `lg`+ they're redundant,
// so they're dropped entirely.
function DrawerSections({ label, items, activeItem }: { label: string; items: NavItem[]; activeItem: NavItem | undefined }) {
  return (
    <nav aria-label={label} className="mb-4 flex-none border-b border-line pb-4 lg:hidden">
      <ul className="m-0 list-none p-0 [&_li+li]:mt-1.5">
        {items.map((item, i) => {
          const href = firstHref(item);
          const active = item === activeItem;
          return (
            <li key={href ?? i}>
              {href ? (
                <Link
                  to={href}
                  className={
                    active
                      ? "block truncate rounded px-3 py-2 font-bold text-accent bg-accent/10"
                      : "block truncate rounded px-3 py-2 text-ink hover:bg-paper-2"
                  }
                  aria-current={active ? "page" : undefined}
                >
                  {item.name}
                </Link>
              ) : (
                <span className="block truncate rounded px-3 py-2 font-bold text-mute-1">{item.name}</span>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function Page() {
  const data = useLoaderData<PageLoaderData>();
  const { title, site, frontmatter, bodyHtml, headings, nav, mdHref, mdUrl, mcpName, mcpUrl, description, notFound } = data;

  const meta = notFound ? [] : metaParts(frontmatter, nav);

  // Root pages have no hand-authored markdown in every wiki (some
  // wikis are pure nav-tree + leaf content) — render.ts passes an empty
  // body in that case rather than 404ing "/", so give it a friendly
  // placeholder instead of a blank panel.
  const hasBody = bodyHtml.trim().length > 0;

  // Every wiki's top level is promoted to header tabs, with the side
  // tree rooted one level down — whichever tab holds the current page —
  // instead of at the top every page shares, so every wiki gets both a
  // top nav and a secondary aside nav. Built as a synthetic NavIndex so
  // SideNav itself needs no top-nav-vs-plain branching.
  //
  // With `header_nav: true` the top level moves up into header buttons
  // instead, and the tabs (and everything below) are rooted at whichever
  // button holds the current page — the first one on pages no button
  // holds, the same fallback the tabs use.
  const hasHeaderNav = nav.header_nav === true && (nav.items ?? []).length > 0;
  const headerItems = hasHeaderNav ? (nav.items ?? []) : [];
  const matchedHeaderItem = headerItems.find((item) => containsPath(item, data.pathname));
  const activeHeaderItem = hasHeaderNav ? (matchedHeaderItem ?? headerItems[0]) : undefined;
  // The tab row always shows when there is one: a header button with no
  // children of its own (e.g. a "Home" page) stands in as its own single
  // tab, rather than the row vanishing and the header changing height
  // between sections.
  const headerOwnTab = hasHeaderNav && activeHeaderItem && !activeHeaderItem.items?.length;
  const topItems = hasHeaderNav
    ? headerOwnTab
      ? [activeHeaderItem]
      : (activeHeaderItem?.items ?? [])
    : (nav.items ?? []);
  const hasTopNav = topItems.length > 0;
  // Root paths ("/") never match any tab's own subtree, so `matchedTopItem`
  // is undefined there — `activeTopItem` still falls back to the first tab
  // for the side nav's sake (it has to root its tree somewhere), but the
  // breadcrumb below stays keyed off the real match so it renders nothing
  // rather than a misleading "we're inside this tab" trail.
  const matchedTopItem = hasTopNav ? topItems.find((item) => containsPath(item, data.pathname)) : undefined;
  const activeTopItem = hasTopNav ? (matchedTopItem ?? topItems[0]) : undefined;
  const sideNavIndex = activeTopItem
    ? { source: { name: activeTopItem.name, link: nav.source?.link }, items: activeTopItem.items ?? [] }
    : hasHeaderNav
      ? { items: [] } // a header button with no children of its own: nothing to show
      : nav;
  // Empty on a top-level page of its own (e.g. a "Home" tab whose href is
  // "/"), so the trail never just repeats the current page.
  const tabTrail =
    matchedTopItem && matchedTopItem.href !== data.pathname
      ? [matchedTopItem, ...breadcrumbTrail(matchedTopItem.items ?? [], data.pathname)]
      : [];
  const breadcrumb =
    matchedHeaderItem && matchedHeaderItem.href !== data.pathname ? [matchedHeaderItem, ...tabTrail] : tabTrail;
  const sequence = notFound ? {} : pageSequence(matchedTopItem, data.pathname);

  const pageTitle = title === site.name ? title : `${title} — ${site.name}`;
  const canonical = `${data.origin}${data.pathname}`;
  // schema.org structured data: a page within the wiki as a website.
  const jsonLd = notFound
    ? undefined
    : JSON.stringify({
        "@context": "https://schema.org",
        "@type": "WebPage",
        name: title,
        headline: title,
        description,
        url: canonical,
        ...(frontmatter.published && { datePublished: frontmatter.published }),
        ...(frontmatter.updated && { dateModified: frontmatter.updated }),
        ...(nav.attribution?.license_url && { license: nav.attribution.license_url }),
        ...(frontmatter.source_url && { isBasedOn: frontmatter.source_url }),
        isPartOf: { "@type": "WebSite", name: site.name, url: `${data.origin}/` },
      }).replace(/</g, "\\u003c");

  // The tab row's own height (3rem — see SiteHeader above) has to be added
  // into every other sticky/fixed panel's offset whenever it renders, or
  // they'd sit underneath the tab row instead of below it — but only at
  // `lg` and up, since the tab row itself is `lg:flex`-only (hidden below
  // that, its items move into the mobile drawer instead).
  const drawerTopClass = hasTopNav ? "top-header lg:top-[calc(var(--spacing-header)+3rem)]" : "top-header";
  const panelStickyClass = hasTopNav
    ? "lg:top-[calc(var(--spacing-header)+3rem+1.5rem)] lg:h-[calc(100vh-var(--spacing-header)-3rem-3rem)]"
    : "lg:top-[calc(var(--spacing-header)+1.5rem)] lg:h-[calc(100vh-var(--spacing-header)-3rem)]";

  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        {/* React DOM's <title> hoisting only handles a single text-node
            child — anything else (multiple children, e.g. `{title} —
            {prefix}`) silently renders as empty, so this has to be one
            template-literal string. */}
        <title>{pageTitle}</title>
        <meta name="description" content={description} />
        {notFound ? (
          <meta name="robots" content="noindex" />
        ) : (
          <>
            <link rel="canonical" href={canonical} />
            <link rel="alternate" type="text/markdown" href={mdHref} />
          </>
        )}
        <meta property="og:type" content={data.pathname === "/" ? "website" : "article"} />
        <meta property="og:site_name" content={site.name} />
        <meta property="og:title" content={title} />
        <meta property="og:description" content={description} />
        <meta property="og:url" content={canonical} />
        <meta name="twitter:card" content="summary" />
        {jsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />}
        <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
        <link rel="stylesheet" href="/katex.min.css" />
        <link rel="stylesheet" href="/style.css" />
        {/* Colour overrides — public/theme.css, loaded after style.css so it
            can redefine any --color-* custom property from
            src/style.input.css's @theme block and every Tailwind utility
            built from it (bg-accent, text-ink, …) picks up the new value —
            no CSS rebuild. */}
        <link rel="stylesheet" href="/theme.css" />
        {/* This wiki's own overrides, from <prefix>/theme.css in R2 (worker.ts). */}
        <link rel="stylesheet" href="/content-theme.css" />
      </head>
      <body className="m-0 bg-background font-sans text-base text-ink">
        {/* First focusable element: lets keyboard and screen-reader users
            jump past the header and navigation. */}
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-background focus:px-4 focus:py-2 focus:font-bold focus:text-accent-dark focus:shadow-lg focus:outline-2 focus:outline-accent"
        >
          Skip to main content
        </a>
        <SiteHeader
          site={site}
          drawerTopClass={drawerTopClass}
          headerItems={headerItems}
          activeHeaderItem={activeHeaderItem}
          topItems={topItems}
          activeTopItem={activeTopItem}
        />
        {/* Frends' docs (docs.frends.com) lays its two asides + main out as
            flex siblings (lg:flex-row) rather than a CSS grid — each aside
            carries its own lg/xl width + shrink-0 and the reading column is
            flex-1, instead of a grid-template-columns track list. Their
            markup also wraps the right aside + main in a `.contents` div so
            an `order-last` on the aside can reorder it after main despite
            coming first in the DOM; that trick is unneeded here since Toc
            already renders after <main>, i.e. already in visual order. */}
        <div className="flex flex-col gap-12 px-5 print:block print:max-w-none print:px-0 lg:flex-row lg:items-start lg:px-8 mx-auto max-w-[110rem]">
          <aside
            id="side-panel"
            className={`fixed ${drawerTopClass} bottom-0 left-0 z-40 flex w-full max-h-none -translate-x-full flex-col overflow-hidden border-r border-line bg-background p-6 text-sm transition-transform duration-200 ease-out print:hidden lg:sticky lg:bottom-auto lg:left-auto lg:z-auto lg:w-[20.655rem] lg:shrink-0 lg:translate-x-0 lg:border-r-0 lg:bg-transparent lg:p-0 lg:transition-none ${panelStickyClass}`}
          >
            {/* At full width the drawer completely covers `#nav-backdrop`,
                so the usual tap-the-backdrop-to-close no longer reaches
                anything below `lg` — this button is the only pointer-based
                way to close it there (Escape still works too). */}
            <button
              type="button"
              className={`${closeButtonClass} mb-4 ml-auto flex-none lg:hidden`}
              id="mobile-nav-close"
              aria-label="Close navigation"
            >
              ✕
            </button>
            {hasHeaderNav && <DrawerSections label="Main" items={headerItems} activeItem={activeHeaderItem} />}
            {/* A header button standing in as its own tab would only repeat the list above. */}
            {hasTopNav && !headerOwnTab && <DrawerSections label="Sections" items={topItems} activeItem={activeTopItem} />}
            <SideNav nav={sideNavIndex} currentPath={data.pathname} />
            <PoweredBy site={site} />
          </aside>
          <main
            id="main"
            tabIndex={-1}
            className="relative min-h-[500px] min-w-0 flex-1 pt-[4.5rem] pb-12 outline-none sm:pt-8 sm:pb-[4cm] print:max-w-none print:p-0"
          >
            {/* The breadcrumb row also sets the space beside the Copy menu, so
                it keeps its height (as a plain div) when there's no trail. */}
            {breadcrumb.length > 0 ? (
              <nav aria-label="Breadcrumb" className="mb-4 py-[0.45rem] print:hidden">
                <ol className="m-0 flex list-none items-center gap-1.5 p-0 text-[0.85rem] text-accent">
                  {breadcrumb.map((item, i) => {
                    const href = item.href ?? firstHref(item);
                    return (
                      <li key={i} className="flex min-w-0 items-center gap-1.5">
                        {i > 0 && <ChevronIcon className="size-3 flex-none -rotate-90 text-mute-2" aria-hidden="true" />}
                        {href ? (
                          <Link to={href} className="truncate text-accent no-underline hover:underline">
                            {item.name}
                          </Link>
                        ) : (
                          <span className="truncate">{item.name}</span>
                        )}
                      </li>
                    );
                  })}
                </ol>
              </nav>
            ) : (
              <div className="mb-4 h-[2.175rem] print:hidden" aria-hidden="true"></div>
            )}
            {!notFound && <CopyMenu mdHref={mdHref} mdUrl={mdUrl} sourceUrl={frontmatter.source_url} />}
            <div className={markdownClasses.root}>
              {notFound ? (
                <>
                  <h1 className={markdownClasses.h1}>Page not found</h1>
                  <p className={markdownClasses.p}>
                    There's no page at <code className={markdownClasses.code}>{data.pathname}</code>. It may have moved, or the link may be
                    wrong.
                  </p>
                  <p className={markdownClasses.p}>
                    <button type="button" className={`search-open cursor-pointer border-0 bg-transparent p-0 text-base ${markdownClasses.a}`}>
                      Search this wiki
                    </button>
                    {", browse the navigation, or go to the "}
                    <Link className={markdownClasses.a} to="/">
                      home page
                    </Link>
                    .
                  </p>
                </>
              ) : hasBody ? (
                // The one place raw HTML is injected — bodyHtml is render.ts's
                // marked+KaTeX output, not user input. Every element in it
                // already carries its own Tailwind classes (see
                // markdown-classes.ts, applied by render.ts's custom `marked`
                // renderer), so this wrapper just needs somewhere to attach
                // dangerouslySetInnerHTML — no styling of its own beyond
                // `markdownClasses.root` (layout-only).
                <div dangerouslySetInnerHTML={{ __html: bodyHtml }} />
              ) : (
                <>
                  <h1 className={markdownClasses.h1}>{title}</h1>
                  <p className={markdownClasses.p}>Select a page from the navigation to get started.</p>
                  {nav.source?.link && (
                    <p className={markdownClasses.p}>
                      <a className={markdownClasses.a} href={nav.source.link}>
                        {nav.source.name ?? "Original source"}
                      </a>
                    </p>
                  )}
                </>
              )}
            </div>
            <PrevNext prev={sequence.prev} next={sequence.next} />
            <MetaLine parts={meta} className="mt-12 max-w-3xl border-t border-line pt-4 text-[0.85rem] text-mute-1 xl:hidden print:block" />
          </main>
          {!notFound && <Toc headings={headings} hasTopNav={hasTopNav} metaParts={meta} />}
        </div>
        <SearchDialog />
        <McpDialog mcpName={mcpName} mcpUrl={mcpUrl} />
        <script src="/search.js" defer></script>
        <script src="/copy-menu.js" defer></script>
        <script src="/mcp-dialog.js" defer></script>
        <script src="/nav-toggle.js" defer></script>
        <script src="/webmcp.js" defer></script>
        <script src="/feedback.js" defer></script>
      </body>
    </html>
  );
}
