# Epic 8 — Analytics, Feedback & Continuous Improvement

**Priority:** Should
**Outcome:** The team knows what's actually being read, searched for, found useful, and broken, without having to guess or ship a separate analytics product.
**Best-practice reference:** usage analytics tied to specific content, not just raw pageviews (Mintlify, ReadMe); proactive stakeholder reporting rather than dashboards nobody opens; search-query mining as a content-gap signal (common developer-docs practice: "what are people searching for that returns nothing?").

---

## Story 8.1 — Track what's actually being used

**As a** Product Analyst, **I want** every meaningful interaction — not just pageviews — tracked, **so that** I can tell the difference between "someone viewed a page," "an agent fetched it," "someone copied it to hand to an AI assistant," and "someone searched and found nothing."

**Priority:** Should
**Acceptance criteria:**
- Every agent-facing tool call (list/get/search) is tracked, with outcome and timing.
- On-site interactions that a generic pageview count wouldn't distinguish — raw-content views, "copy page," clicks through to an AI assistant, feedback ratings — are each tracked under their own distinguishable label.
- Every tracked event is attributable to its space/tenant, so cross-space and single-space reporting are the same underlying data.

**Tasks:**
- [ ] Track every agent-facing tool call with its outcome and timing.
- [ ] Track raw-content views, content-copy actions, and off-site AI-assistant clicks as distinct, labelled events.
- [ ] Track feedback ratings and comments as distinct events.
- [ ] Attribute every tracked event to its space/tenant, so reporting can run with or without a scope filter.

---

## Story 8.2 — Get told what's happening, not have to go look for it

**As a** Product Analyst or Content Owner, **I want** a recurring digest of usage delivered to the team, **so that** I don't have to remember to check a dashboard to know whether anything's changed.

**Priority:** Should
**Acceptance criteria:**
- A recurring digest (e.g. daily, weekly, monthly) is delivered automatically to the team's existing communication channel.
- Each digest breaks usage down by interaction type and gives a total.

**Tasks:**
- [ ] Deliver a recurring usage digest automatically to the team's communication channel.
- [ ] Support multiple cadences (e.g. daily, weekly, monthly) as appropriate.
- [ ] Break each digest down by interaction type, with a total.

---

## Story 8.3 — Dig into a specific question on demand

**As a** Product Analyst, **I want** to run an ad hoc report (most-used interaction type, most-fetched page, most common search query, recent errors) for one space or all of them, **so that** I can answer a specific question without waiting for the next scheduled digest.

**Priority:** Should
**Acceptance criteria:**
- A report can be run for all spaces combined or filtered to one.
- Reports cover: interaction volume and latency, most-fetched pages, most common search queries, and recent errors.

**Tasks:**
- [ ] Support running any report filtered to a single space or across all spaces.
- [ ] Report interaction volume and average latency.
- [ ] Report the most-fetched pages.
- [ ] Report the most common search queries.
- [ ] Report recent errors.

---

## Story 8.4 — Turn "nobody found this" into a backlog item

**As a** Content Owner, **I want** searches that return nothing surfaced as an actionable list, **so that** repeated zero-result queries become a prioritized content gap instead of invisible failed searches.

**Priority:** Could
**Acceptance criteria:**
- A report lists the most common queries that returned zero or low-relevance results, per space, over a chosen time window.
- The report is reviewable on a regular cadence, not a one-off.

**Tasks:**
- [ ] Define "zero or low-relevance" as a concrete, queryable threshold against tracked search events.
- [ ] Add a report that surfaces the most common queries meeting that threshold, per space.

---

## Story 8.5 — Get alerted when something's actually broken

**As a** Content Owner, **I want** to be proactively notified when error volume spikes, **so that** I find out from an alert, not from a reader's feedback comment or a manual report run.

**Priority:** Should
**Acceptance criteria:**
- The recurring digest calls out error volume distinctly, not folded into total interaction counts.
- A standalone alert fires when error volume crosses a defined threshold, independent of the next scheduled digest.

**Tasks:**
- [ ] Support pulling recent errors for a space on demand.
- [ ] Break out error volume distinctly within the recurring digest, rather than folding it into total counts.
- [ ] Define an error-volume threshold that triggers a standalone alert outside the normal digest cadence.
