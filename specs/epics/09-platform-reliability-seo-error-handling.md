# Epic 9 — Platform Reliability, SEO & Error Handling

**Priority:** Must
**Outcome:** The product stays fast and available, is actually findable by conventional search engines (not just AI agents), and never leaves a reader stranded on a broken or empty page.
**Best-practice reference:** fast, cached delivery (standard for any serious docs platform); rich search-engine metadata — meta description, Open Graph/social preview cards, structured data (standard SEO practice that agent-native products can easily under-serve for traditional search); a helpful, on-brand 404 (every mature docs platform — a bare "Not Found" is an anti-pattern).

---

## Story 9.1 — Get pages quickly, from anywhere

**As a** Reader, **I want** pages to load fast regardless of where I am, **so that** reading content doesn't feel like waiting on a slow, unoptimised website.

**Priority:** Must
**Acceptance criteria:**
- Content is served with low latency regardless of the reader's location, not solely from a single regional origin.
- Responses are cacheable and carry explicit cache lifetimes, so repeat requests don't re-fetch unnecessarily.

**Tasks:**
- [ ] Serve content with consistently low latency across the product's expected reader geography.
- [ ] Set explicit, sensible cache lifetimes on every cacheable response.

---

## Story 9.2 — Show something useful when a page doesn't exist

**As a** Reader, **I want** a helpful page when I follow a broken or outdated link, **so that** I'm not left on a bare "Not Found" with no way forward.

**Priority:** Should
**Acceptance criteria:**
- A missing page renders the product's normal shell (header, search, nav) around a clear "page not found" message, not a bare text response.
- The not-found page offers at least one way forward: search, or a link back to the relevant space's home.

**Tasks:**
- [ ] Render a missing page inside the normal product shell instead of a bare text response.
- [ ] Offer a clear next step (search, or a link to the space home) from the not-found page.

---

## Story 9.3 — Be found through a conventional search engine, not just an AI agent

**As a** Reader using a conventional search engine, **I want** pages to appear with an accurate title, description, and preview, **so that** I can find and recognize the right result before clicking through.

**Priority:** Should — a product that invests heavily in agent-facing discovery (Epic 3) can easily under-invest here by comparison; both are expected.
**Acceptance criteria:**
- Every page has a meta description summarizing its actual content, derived per page rather than repeated sitewide.
- Every page carries Open Graph metadata so a shared link previews sensibly in chat apps and social platforms.
- Structured data identifies the content type where a relevant schema exists.

**Tasks:**
- [ ] Derive a per-page meta description from each page's own content, not a single sitewide string.
- [ ] Add Open Graph metadata so shared links preview correctly.
- [ ] Evaluate and, if useful, add structured data identifying the content's type.

---

## Story 9.4 — Get a usable landing page even where there's no overview written yet

**As a** Reader landing on a space that has no hand-authored overview page, **I want** a friendly placeholder instead of an empty or broken page, **so that** the product still works as an entry point into the content tree.

**Priority:** Should
**Acceptance criteria:**
- A space with no root content still renders the full product shell with a short explanatory placeholder, not a 404 or a blank panel.
- The placeholder links out to the space's own original source, where one is known.

**Tasks:**
- [ ] Render the full product shell with a placeholder message when a space has no root content.
- [ ] Link the placeholder to the space's known original source, where available.

---

## Story 9.5 — Keep working when search is having a bad day

**As a** Reader, **I want** the rest of the product to keep working even if the search backend is degraded, **so that** one subsystem's outage doesn't take the whole product down with it.

**Priority:** Must
**Acceptance criteria:**
- A search failure returns a clear error/empty result rather than crashing the page or any agent-facing tool call.
- Browsing, reading, and every other feature remain unaffected by a search outage.

**Tasks:**
- [ ] Return a clear error or empty result from both the agent-facing search tool and the on-site search on a backend failure.
- [ ] Confirm a search failure never affects any other page or feature.

---

## Story 9.6 — Keep public endpoints from being abused

**As a** Content Owner, **I want** every endpoint that accepts input from the public (feedback, interaction tracking, search) to reject malformed or oversized input, **so that** they can't be used to flood analytics with junk, inject arbitrary data into reports, or run up costs.

**Priority:** Should
**Acceptance criteria:**
- Each public input endpoint accepts only the fields and values it expects (e.g. event names and ratings from a fixed list), and rejects anything else.
- Free-text inputs are length-capped before they're stored or forwarded.
- Anything forwarded to a notification channel (Story 5.4) is escaped so a reader can't inject mentions, links or formatting into it.
- Abusive request volumes are rate-limited without affecting normal reading.

**Tasks:**
- [ ] Validate every public input endpoint against an allow-list of fields and values.
- [ ] Cap the length of every free-text input.
- [ ] Escape reader-supplied text before forwarding it to any notification channel.
- [ ] Rate-limit public input endpoints.
