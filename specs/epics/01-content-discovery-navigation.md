# Epic 1 — Content Discovery & Navigation

**Priority:** Must
**Outcome:** A reader always knows where they are inside the content and can get to any other page in one or two clicks, without relying on search.
**Best-practice reference:** page-tree navigation + breadcrumbs (Confluence); persistent top nav + sticky "on this page" outline + previous/next pagination (Mintlify, GitBook, ReadMe, Docusaurus); a sitemap that can never drift from what's actually published (general SEO/crawler convention).

---

## Story 1.1 — Browse the full content tree

**As a** Reader, **I want** a persistent navigation tree scoped to the space/section I'm in, **so that** I can browse to any related page without knowing its URL.

**Priority:** Must
**Acceptance criteria:**
- The tree mirrors the content's actual hierarchy, to any depth.
- The page I'm currently on is visibly marked as current.
- The branch containing my current page is open by default; everything else starts collapsed.
- On a phone or tablet, the tree is reachable from a single control rather than permanently occupying screen width.

**Tasks:**
- [ ] Render the navigation tree to unlimited depth, mirroring the content's own hierarchy.
- [ ] Mark the current page's entry as current, distinct from every other entry.
- [ ] Auto-expand the branch that contains the page currently being viewed; leave every other branch collapsed.
- [ ] Collapse the tree into an off-canvas or otherwise space-efficient control below a defined narrow-screen breakpoint.

---

## Story 1.2 — Jump between top-level sections

**As a** Reader, **I want** the top-level sections exposed as persistent tabs or an equivalent always-visible control, **so that** I always know which section I'm in and can switch sections in one click, independent of how deep I am in the tree.

**Priority:** Should
**Acceptance criteria:**
- Top-level sections render as a persistent, always-reachable control (e.g. a tab row) distinct from the detailed nav tree.
- The control for my current section is visibly marked active.
- On small screens, the same section list is still reachable, even if it moves into a collapsed menu.

**Tasks:**
- [ ] Expose top-level sections as a persistent, always-visible control separate from the detailed tree.
- [ ] Mark the section containing the current page as active in that control.
- [ ] Keep the section list reachable on small screens, even if its presentation changes.

---

## Story 1.3 — See where I am in the hierarchy

**As a** Reader, **I want** a breadcrumb trail above the page content, **so that** I understand how the page I'm reading relates to the section it belongs to, and can step back up a level.

**Priority:** Must
**Acceptance criteria:**
- The breadcrumb shows the ancestor trail down to (but not repeating) the current page's own title.
- The breadcrumb is omitted on a page with no meaningful ancestor (e.g. a space's own home page).
- The breadcrumb is excluded from printed output.

**Tasks:**
- [ ] Compute and render the ancestor trail from the top of the hierarchy down to the current page's immediate parent.
- [ ] Suppress the breadcrumb on pages with no meaningful ancestor.
- [ ] Exclude the breadcrumb from printed output.

---

## Story 1.4 — Jump to a subsection of a long page

**As a** Reader, **I want** a sticky outline of the current page's headings, **so that** I can jump straight to the subsection I need without scrolling through the whole page.

**Priority:** Must
**Acceptance criteria:**
- The outline lists every heading on the page, indented by depth.
- Clicking an entry moves me straight to that heading.
- The outline is hidden on pages with no headings, and hidden on narrower screens where there isn't room for it without crowding the reading column or the main nav.

**Tasks:**
- [ ] Build a depth-indented outline of every heading on the current page.
- [ ] Make each outline entry a working jump link to its heading.
- [ ] Hide the outline when the page has no headings, and below whatever breakpoint would otherwise crowd the reading column.

---

## Story 1.5 — Read a section in order

**As a** Reader, **I want** "previous" and "next" links at the end of a page, **so that** I can work through a section sequentially without returning to the nav tree after every page.

**Priority:** Should
**Acceptance criteria:**
- Every content page (except the first/last in its sequence) shows a link to the previous and next page in its section, in the same order they appear in the nav tree.
- Either side is simply absent at the start/end of a section, rather than linking somewhere misleading or looping.

**Tasks:**
- [ ] Define "previous/next" as sibling order within whichever part of the nav tree a page sits in.
- [ ] Render previous/next links at the end of the content column.
- [ ] Omit whichever side has no sibling, rather than looping or linking out of section.

---

## Story 1.6 — Let a crawler or agent discover every page

**As an** AI Agent or search-engine crawler, **I want** a sitemap enumerating every published page, **so that** I can discover and index content without guessing URLs or crawling the nav tree link by link.

**Priority:** Must
**Acceptance criteria:**
- The sitemap is generated from the actual published content, so it can never list a page that doesn't exist or omit one that does.
- Each entry carries a last-modified date.

**Tasks:**
- [ ] Generate the sitemap live from the published content store, not from a hand-maintained list.
- [ ] Include a last-modified date per entry.

---

## Story 1.7 — Link straight to a section of a page

**As a** Reader, **I want** to copy a link that opens a page at one specific section, **so that** when I share or cite something, the person I send it to lands on the exact passage rather than the top of a long page.

**Priority:** Should
**Acceptance criteria:**
- Every heading has an anchor that a link can target.
- An author can give a heading an explicit, stable anchor, so links survive the heading's wording being edited.
- A reader can find and copy a heading's link without reading the page source (e.g. a link icon revealed on hover and keyboard focus).
- Arriving through a section link visibly indicates which section was targeted.

**Tasks:**
- [ ] Give every heading an anchor, generated from its text when the author hasn't set one, and unique within the page.
- [ ] Support an author-set explicit anchor that takes precedence over the generated one.
- [ ] Expose a per-heading permalink control, reachable by pointer and keyboard.
- [ ] Mark the targeted section when a page is opened through a section link.
