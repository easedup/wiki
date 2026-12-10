// Every Tailwind class applied to the markdown body, in one
// place. render.ts's custom `marked` renderer (see `markdownRenderer` there)
// stamps these straight onto each generated tag, so — unlike the old
// `@tailwindcss/typography` `prose` cascade this replaced — every element
// type here is independently editable without touching a CSS file: e.g.
// bump `h2` alone, or restyle `table`/`th`/`td` for a denser look, without
// any of it leaking onto `h1` or `p`.
//
// Colours reference the same design tokens as the rest of the app
// (src/style.input.css's `@theme` block) so a wiki's `public/theme.css`
// override still reaches this content — e.g. `text-accent-dark` here resolves
// against whatever `--color-accent-dark` that wiki set.
// Reading width for running text (headings, paragraphs, lists, blockquote) —
// matches Frends' docs (docs.frends.com), which caps prose at `max-w-3xl`
// (48rem) even on a much wider column, rather than letting it stretch to
// fill whatever's left of the grid. Tables/code/images stay unconstrained
// (see below) so they can use the extra width when they need it.
const proseWidth = "max-w-3xl";

// h2's three-tier size ladder (`text-xl @xs:text-2xl @lg:text-3xl`) comes
// from a common documentation-site type scale. `@xs`/`@lg` are Tailwind v4's built-in
// container-query variants: they respond to the width of the nearest
// `@container` ancestor (markdownClasses.root, below) rather than the
// viewport, which is what Frends does and is arguably more correct for us
// too — this reading column's width depends on whether the side-nav/ToC
// panels are showing, not just window size. h1/h3–h6 aren't confirmed
// against Frends (that markup only showed one heading level); they're
// extrapolated by shifting the same three-tier ladder one Tailwind size
// step per heading level, same pattern h2 itself follows.
export const markdownClasses = {
  h1: `mt-16 mb-4 ${proseWidth} text-2xl @xs:text-3xl @lg:text-4xl font-bold text-ink first:mt-0 scroll-mt-6`,
  h2: `mt-12 mb-4 ${proseWidth} text-xl @xs:text-2xl @lg:text-3xl font-semibold text-ink first:mt-0 scroll-mt-6`,
  h3: `mt-8 mb-4 ${proseWidth} text-lg @xs:text-xl @lg:text-2xl font-semibold text-ink first:mt-0 scroll-mt-6`,
  h4: `mt-6 mb-4 ${proseWidth} text-base @xs:text-lg @lg:text-xl font-semibold text-ink first:mt-0 scroll-mt-6`,
  h5: `mt-6 mb-4 ${proseWidth} text-base @lg:text-lg font-semibold text-ink first:mt-0 scroll-mt-6`,
  h6: `mt-6 mb-4 ${proseWidth} text-base font-semibold text-ink first:mt-0 scroll-mt-6`,
  // The "#" permalink icon render.ts's heading renderer appends after the
  // heading text — invisible until the heading (or the link itself, for
  // keyboard focus) is hovered, so it never crowds the running text. When
  // the URL hash matches this heading's id (CSS `:target`, via Tailwind's
  // `group-target:` — no JS, this app never hydrates), it stays visible
  // and swaps for a "←" (see render.ts) to flag the section the link
  // actually landed on.
  headingAnchor:
    "shrink-0 text-[0.7em] font-normal text-mute-2 no-underline opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100 group-target:opacity-100 hover:text-accent-dark",

  p: `my-4 ${proseWidth} text-ink leading-relaxed`,
  a: "text-accent-dark underline underline-offset-2 hover:text-ink",
  strong: "font-bold text-ink",
  em: "italic",
  del: "line-through",

  ul: `my-4 ${proseWidth} ml-6 list-disc space-y-1.5 marker:text-line`,
  ol: `my-4 ${proseWidth} ml-6 list-decimal space-y-1.5 marker:text-mute-1`,
  li: "text-ink leading-relaxed [&>p]:my-1.5",

  blockquote: `my-4 ${proseWidth} border-l-2 border-accent pl-4 text-mute-1 not-italic [&>p]:my-2`,

  // Callouts (`> [!NOTE]` etc., see render.ts's blockquote renderer). Each
  // variant is a full literal so Tailwind's scanner finds it.
  callout: {
    base: `my-4 ${proseWidth} rounded-md border-l-4 px-4 py-3 [&>p]:my-2 [&>p:last-child]:mb-0`,
    label: "text-[0.85rem] font-bold uppercase tracking-wide",
    note: { box: "border-accent bg-accent/5", label: "text-accent" },
    tip: { box: "border-tip bg-tip/5", label: "text-tip" },
    important: { box: "border-important bg-important/5", label: "text-important" },
    warning: { box: "border-warning bg-warning/5", label: "text-warning" },
    caution: { box: "border-caution bg-caution/5", label: "text-caution" },
  },

  hr: "my-8 border-t border-line",

  code: "rounded bg-paper-2 px-1.5 py-0.5 font-mono text-[0.85em] font-normal text-ink",
  pre: "my-4 overflow-x-auto rounded-md bg-paper-2 p-4 font-mono text-sm leading-relaxed text-ink [&_code]:bg-transparent [&_code]:p-0",

  table: "my-4 w-full border-collapse text-left text-[0.9rem]",
  thead: "border-b border-line",
  th: "px-3 py-2 font-bold text-ink",
  tr: "border-b border-line last:border-0",
  td: "px-3 py-2 align-top text-ink",

  img: "my-4 max-w-full rounded-md",

  // Applied to the wrapping element the markdown body is rendered into
  // (see page.tsx) — layout-only, no typography of its own, since every
  // element above already carries its own spacing/color. `@container`
  // establishes the query container the heading sizes above (`@xs:`/`@lg:`)
  // measure against.
  root: "max-w-none @container",
} as const;
