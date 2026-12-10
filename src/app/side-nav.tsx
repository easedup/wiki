/** @jsxRuntime automatic */
/** @jsxImportSource react */
// The left panel's primary navigation, rendered as real JSX instead of
// nav.ts's old renderNav/renderItem HTML-string builders (those are gone —
// this is the only consumer of nav.ts's parsed NavIndex tree for HTML; the
// MCP `get_all` tool reads the same tree via nav.ts's still-string-based
// `navToMarkdown` instead). Same auto-expand-current-branch behavior: no
// client JS drives expand/collapse here, it's native <details>/<summary>,
// same as before.
import type { CSSProperties } from "react";
import { Link } from "react-router";
import { containsPath, type NavIndex, type NavItem } from "../nav";
import { ChevronIcon } from "./icons";

// Each nesting level's text is 10% lighter than its parent's (rather than
// indenting siblings), so depth reads through colour instead of layout.
function textStyle(depth: number): CSSProperties | undefined {
  if (depth === 0) return undefined;
  return { color: `color-mix(in oklch, var(--color-ink) ${Math.pow(0.9, depth) * 100}%, var(--color-paper))` };
}

function NavItemNode({ item, currentPath, depth = 0 }: { item: NavItem; currentPath: string; depth?: number }) {
  const children = item.items ?? [];
  const style = textStyle(depth);

  if (children.length > 0) {
    // Auto-expand whichever branch holds the page currently being viewed,
    // so landing on a page never leaves its own nav entry hidden.
    const open = containsPath(item, currentPath);
    const summary = item.href ? (
      <Link to={item.href} className="[&:hover]:bg-transparent [&:hover]:underline">
        {item.name}
      </Link>
    ) : (
      item.name
    );
    return (
      <li>
        <details open={open} className="group">
          <summary
            className="flex list-none items-center justify-between gap-1.5 rounded px-3 py-2 cursor-pointer hover:bg-paper-2 [&::-webkit-details-marker]:hidden marker:hidden [&_a]:rounded-none [&_a]:p-0 uppercase"
            style={style}
          >
            <span className="min-w-0 flex-1 truncate font-semibold">{summary}</span>
            <ChevronIcon className="size-3.5 shrink-0 text-mute-1 transition-transform duration-150 -rotate-90 group-open:rotate-0" />
          </summary>
          <ul className="mt-1">
            {children.map((child, i) => (
              <NavItemNode key={child.href ?? i} item={child} currentPath={currentPath} depth={depth + 1} />
            ))}
          </ul>
        </details>
      </li>
    );
  }

  if (item.href) {
    const current = item.href === currentPath;
    return (
      <li>
        <Link
          to={item.href}
          className={
            current
              ? "block truncate rounded px-3 py-2 font-bold text-accent bg-accent/10"
              : "block truncate rounded px-3 py-2 text-ink hover:bg-paper-2"
          }
          style={current ? undefined : style}
          aria-current={current ? "page" : undefined}
        >
          {item.name}
        </Link>
      </li>
    );
  }

  return (
    <li>
      <span className="block truncate m-0 px-3 py-2" style={style}>
        {item.name}
      </span>
    </li>
  );
}

// "" -> render nothing, so callers can drop the column entirely rather than
// leave an empty panel in the layout (missing/empty index.yml).
export function SideNav({ nav, currentPath }: { nav: NavIndex; currentPath: string }) {
  const items = nav.items ?? [];
  if (items.length === 0) return null;
  return (
    <nav
      className="side-nav min-h-0 flex-1 overflow-y-auto [scrollbar-gutter:stable] [&_li+li]:mt-1.5 [&_ul]:m-0 [&_ul]:list-none [&_ul]:p-0"
      aria-label="Site navigation"
    >
      <ul>
        {items.map((item, i) => (
          <NavItemNode key={item.href ?? i} item={item} currentPath={currentPath} />
        ))}
      </ul>
    </nav>
  );
}
