# Epic 2 — Readable Content Rendering & Structured Content Blocks

**Priority:** Must
**Outcome:** Content reads like well-typeset documentation — not a document pasted into HTML — on any device, and still makes sense on paper.
**Best-practice reference:** capped reading width + per-element typography (every modern docs platform); callout/admonition panels for asides (Confluence info/warning/note macros; GitBook/Mintlify callout components); print-friendly output (government content design practice — a page should still work if someone prints it).

---

## Story 2.1 — Read comfortably at any screen width

**As a** Reader, **I want** running text to stay at a comfortable reading width and scale sensibly with screen size, **so that** long pages of text aren't exhausting to read on a wide monitor or illegible on a phone.

**Priority:** Must
**Acceptance criteria:**
- Paragraphs, headings, and lists are capped at a comfortable reading width regardless of how much screen space is available.
- Tables, code blocks, and images are allowed to use the full available width.
- Heading sizes scale sensibly with the actual reading column's width, not just the raw browser window.

**Tasks:**
- [ ] Cap running text (headings, paragraphs, lists, blockquotes) at a fixed comfortable reading width.
- [ ] Let tables, code blocks, and images use the full available width.
- [ ] Scale heading sizes against the reading column's own width rather than only the viewport.

---

## Story 2.2 — Render domain-specific notation correctly

**As a** Reader, **I want** any domain-specific notation the content relies on (mathematical notation, chemical formulas, code syntax, etc.) to render correctly, **so that** I'm not reading raw markup or escape sequences in the middle of a sentence.

**Priority:** Could — depends entirely on whether the content domain needs it.
**Acceptance criteria:**
- Where the content domain requires specialised notation, it renders as properly typeset output, not literal source syntax.
- A piece of notation that fails to parse falls back to showing its original source rather than breaking the page.

**Tasks:**
- [ ] Identify whether the content domain needs any specialised notation rendering at all before scoping this further.
- [ ] Render specialised notation as typeset output where it's needed.
- [ ] Fall back to showing the original source, unrendered, for anything that can't be parsed — never break page rendering.
- [ ] Choose notation delimiters that can't collide with ordinary content syntax used in the same corpus (e.g. bracketed asides), so plain prose is never misread as notation.

---

## Story 2.3 — Get a usable printed page

**As a** Reader, **I want** to print a page and get just the content, **so that** a printed reference doesn't come out full of navigation chrome and buttons.

**Priority:** Should
**Acceptance criteria:**
- Printing a page omits all navigational and interactive chrome (header, nav tree, on-page outline, breadcrumb, action menus, feedback widgets).
- The content column expands to use the full printable width once that chrome is removed.

**Tasks:**
- [ ] Hide all navigational and interactive chrome when printing.
- [ ] Expand the content column to the full printable width once chrome is hidden.

---

## Story 2.4 — Call out important asides

**As a** Content Author, **I want** a way to mark a passage as a note, tip, or warning, **so that** readers notice caveats without them getting lost in a wall of body text.

**Priority:** Should — present in Confluence (info/warning/note panels) and in Mintlify/GitBook (callout components); its absence is a common, visible gap versus either.
**Acceptance criteria:**
- An author can mark a block as a note, tip, or warning using plain, learnable syntax — not a change requiring engineering involvement per use.
- Each variant is visually distinct (colour/icon) from plain body text and from each other.
- A callout degrades to legible plain text when the content is served or read as raw/plain text, rather than showing broken syntax.

**Tasks:**
- [ ] Decide the authoring syntax used to mark a note/tip/warning block in source content.
- [ ] Define the callout variants and how each should read visually.
- [ ] Confirm a callout degrades to legible plain text outside the styled rendering path (raw text, agent consumption, print).

---

## Story 2.5 — Get the right layout on my device

**As a** Reader, **I want** a multi-panel layout (nav / content / on-page outline) to adapt to my screen size rather than just shrink, **so that** the product is usable on a phone, not just smaller.

**Priority:** Must
**Acceptance criteria:**
- Below a defined width, the least essential panel (typically the on-page outline) is dropped first.
- Below a narrower defined width, the nav tree becomes an off-canvas or otherwise collapsible control instead of a fixed column.
- The reading column always gets priority for whatever width is available.

**Tasks:**
- [ ] Define a drop order for secondary panels as width narrows, prioritising the reading column throughout.
- [ ] Convert the nav tree to a collapsible control below a defined breakpoint.
- [ ] Verify the reading column's width is prioritised over every other panel at every breakpoint.
