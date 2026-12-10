# Epic 4 — Search & Findability

**Priority:** Must
**Outcome:** A reader or an agent can find the right page by describing what they need, not just by typing the exact words the page uses.
**Best-practice reference:** instant on-site search (every modern docs platform — Mintlify/GitBook/ReadMe's quick-open-style dialog); semantic/meaning-based retrieval over plain keyword match; search parity between the human UI and any agent-facing API (a pattern many products get wrong by only exposing search to one side or the other).

---

## Story 4.1 — Search from any page

**As a** Reader, **I want** an always-available search entry point, **so that** I don't have to navigate the tree if I already know roughly what I'm looking for.

**Priority:** Must
**Acceptance criteria:**
- A search trigger is reachable from every page.
- Typing a query returns ranked results with enough preview text to judge relevance before clicking through.
- Results link straight to the matching page, and to the specific heading within it when one is identifiable.

**Tasks:**
- [ ] Provide a search entry point reachable from every page.
- [ ] (Could) Open search from a keyboard shortcut on any page, without stealing the key while the reader is typing in a field.
- [ ] Return ranked results with a relevance-judging preview, not just a bare link.
- [ ] Link each result to the specific heading it matched, when the source content identifies one.

---

## Story 4.2 — Find content by meaning, not just exact words

**As a** Reader, **I want** search to understand what I mean even if I don't use the content's exact wording, **so that** a natural-language query still finds the right page even though no page literally contains that phrase.

**Priority:** Must
**Acceptance criteria:**
- Search ranks by relevance to the query's meaning, not only literal keyword overlap.
- Results are correctly scoped to whichever space/tenant the search was run from — never returning a match that belongs to an unrelated space.

**Tasks:**
- [ ] Rank results by meaning/relevance to the query, not literal keyword match alone.
- [ ] Scope every search to its originating space/tenant, with no cross-space leakage.

---

## Story 4.3 — Let an agent search exactly like a human would

**As an** AI Agent, **I want** the same search capability available as a callable tool, **so that** I can find relevant content the same way a human reader would, without needing a browser.

**Priority:** Should
**Acceptance criteria:**
- The agent-facing search tool returns the same ranking and the same scope as the on-site search.
- Results come back as plain readable text (identifier, preview, relevance) rather than a UI-specific format.

**Tasks:**
- [ ] Expose search to agents as a callable tool, backed by the same ranking logic as the on-site search.
- [ ] Return results as plain readable text (identifier, preview, score) rather than any UI-specific format.

---

## Story 4.4 — Get something useful when nothing matches

**As a** Reader, **I want** a search with no good matches to tell me that clearly and suggest what to do next, **so that** I'm not left staring at an empty result list wondering if search is broken.

**Priority:** Should
**Acceptance criteria:**
- A zero-result query shows an explicit "nothing found" state, consistently, in both the on-site search and any agent-facing tool.
- The empty state suggests a next step (e.g. browse the section nav, or rephrase the query).

**Tasks:**
- [ ] Return an explicit "no relevant content found" result on a zero-result query, from both the on-site search and the agent-facing tool.
- [ ] Suggest a next step in the empty state, rather than leaving the reader with nothing.

---

## Story 4.5 — Search across multiple content spaces at once

**As a** Reader working across several related spaces, **I want** to search all of them in one place, **so that** I don't have to know in advance which space has what I'm looking for.

**Priority:** Won't (for now) — each space is, by default, independently scoped and branded (see Epic 6). A unified cross-space search is a legitimate need in some products, but it's a separate initiative decision — not a baseline requirement of a wiki/documentation product — and should be scoped deliberately if an organization running multiple spaces decides it wants one.
**Tasks:**
- [ ] If this is prioritized, scope it as a deliberate, separate initiative — not an assumed extension of per-space search.
