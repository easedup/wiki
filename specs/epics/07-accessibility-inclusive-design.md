# Epic 7 — Accessibility & Inclusive Design

**Priority:** Must
**Outcome:** Every reader — including someone using a screen reader, navigating by keyboard only, or reading in a second language — can actually use the product, not just view it.
**Best-practice reference:** WCAG 2.1 AA as a baseline expectation for any public-facing information product, and a legal requirement for many government and education contexts (e.g. the UK Public Sector Bodies Accessibility Regulations 2018, the Australian DTA Digital Service Standard); plain-language content and defined reading-age targets (government content design); multilingual access to public-interest information (a common requirement across government information services).

Nothing in this Epic should be marked as met on the strength of markup alone (e.g. the presence of `aria-*` attributes) — every Story here requires actual verification (a screen-reader pass, a contrast check, a formal audit), not an assumption from how the markup looks.

---

## Story 7.1 — Navigate and operate the product without a mouse

**As a** Reader using a screen reader or keyboard-only navigation, **I want** every interactive element to be reachable and correctly labelled, **so that** I can use search, navigation, menus, and feedback controls without a mouse.

**Priority:** Must
**Acceptance criteria:**
- A "skip to main content" link is the first focusable element on every page.
- Every interactive control has been verified usable end-to-end with a screen reader and with keyboard-only navigation — not just inspected in markup.
- Focus order through the page matches visual/reading order.

**Tasks:**
- [ ] Add a "skip to main content" link as the first focusable element on every page.
- [ ] Run and record a screen-reader pass across navigation, search, and every interactive control.
- [ ] Run and record a keyboard-only pass across the same surfaces, confirming focus order matches visual order.

---

## Story 7.2 — Read content with sufficient colour contrast

**As a** Reader with low vision or colour-vision deficiency, **I want** text and interactive elements to meet minimum contrast requirements, **so that** I can read the content regardless of any per-space branding choices.

**Priority:** Must
**Acceptance criteria:**
- Every theme/branding variant is checked against WCAG 2.1 AA contrast minimums for text and for meaningful UI elements (links, active states, focus indicators) before it ships.
- A contrast failure in one space's theme blocks that specific theme, not the whole product.

**Tasks:**
- [ ] Define the contrast-check step a new or changed theme goes through before it ships.
- [ ] Audit every live theme/branding variant against WCAG 2.1 AA contrast minimums.

---

## Story 7.3 — Get a formal accessibility conformance statement

**As a** Content Owner (and, indirectly, anyone holding the product accountable), **I want** a documented accessibility conformance level, **so that** the team can state clearly what's been verified rather than claiming compliance informally.

**Priority:** Should
**Acceptance criteria:**
- A target conformance level (WCAG 2.1 AA is the recommended baseline for a public-facing information product) is explicitly chosen.
- An audit against that target is completed and documented, including known gaps and a remediation plan for each.

**Tasks:**
- [ ] Choose and document the target WCAG conformance level.
- [ ] Commission or run a full audit against that target.
- [ ] Document every known gap found, with an owner and a remediation plan.

---

## Story 7.4 — Read content in my own language

**As a** Reader whose first language isn't the content's source language, **I want** content available in translation, **so that** I'm not excluded from understanding it.

**Priority:** Could — a real requirement in many government-information contexts (where public-interest information is often legally required to be multilingual), but situational elsewhere. Needs a deliberate scoping decision per deployment rather than being assumed as a baseline.
**Tasks:**
- [ ] Decide, per deployment, whether multilingual content is in scope at all, before scoping any platform-side work (language switcher, per-locale routing, translated-content storage, etc.).

---

## Story 7.5 — Read content at an appropriate reading level

**As a** Reader who isn't a specialist in the content's subject matter, **I want** content written in plain language, **so that** I can understand it without needing specialist vocabulary.

**Priority:** Should — a core government content-design principle. Note that this is primarily a content-authoring concern (see [Epic 10](10-authoring-versioning-editorial-workflow.md)), not something rendering alone can fix — listed here because readability is ultimately what the reader experiences, regardless of which part of the system is responsible for it.
**Tasks:**
- [ ] Define a plain-language / reading-level standard for authors to write against.
- [ ] Decide whether reading-level is checked at the editorial-review stage ([Epic 10](10-authoring-versioning-editorial-workflow.md)) before publishing.
