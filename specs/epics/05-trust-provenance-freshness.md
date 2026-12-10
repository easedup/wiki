# Epic 5 — Trust, Provenance & Freshness

**Priority:** Must
**Outcome:** Every page is visibly traceable to its source (when one exists), visibly dated, and gives a reader an easy way to flag when something seems wrong.
**Best-practice reference:** visible published/updated dates and traceability to an authoritative source (government content design — a reader must be able to verify currency and provenance); "was this page helpful" feedback (a pattern common to both government content design and Confluence's page-feedback macro); content review/staleness signalling distinguishing "last updated" from "next review due" (government content lifecycle practice).

---

## Story 5.1 — Verify a page against its source

**As a** Reader, **I want** a direct link from a page back to where that content was originally published, when it came from somewhere else, **so that** I can verify it myself rather than taking the product's word for it.

**Priority:** Should — depends on whether the content has an external source of record at all; when it does, this is expected.
**Acceptance criteria:**
- Where a page's metadata identifies an original source, a link to it is clearly surfaced on the page.
- The link is clearly labelled as external/original-source, not blended into the page's own content.

**Tasks:**
- [ ] Surface a link to a page's original source, where the content's own metadata identifies one.
- [ ] Label it clearly as an external, original-source link rather than an in-product page.

---

## Story 5.2 — Know how current a page is

**As a** Reader, **I want** to see when a page's content was originally published and last updated, **so that** I know whether I'm looking at something current or something that might have since changed.

**Priority:** Must
**Acceptance criteria:**
- Where the content carries published/updated dates, both are shown on the page.
- Neither is shown for content with no such metadata, rather than a misleading blank or placeholder date.

**Tasks:**
- [ ] Show a page's published date, where its metadata carries one.
- [ ] Show a page's last-updated date, where its metadata carries one.
- [ ] Show neither when there's no such metadata, rather than a placeholder.

---

## Story 5.3 — Know the usage terms

**As a** Reader, **I want** to see the license or usage terms the content is published under, **so that** I know what I'm allowed to do with it.

**Priority:** Should
**Acceptance criteria:**
- Licensing/usage terms are available as a readable, linkable page wherever they apply.

**Tasks:**
- [ ] Publish applicable licensing/usage terms as a readable, linkable page.
- [ ] Link to it from wherever a reader would reasonably look for it (e.g. page footer or metadata panel).

---

## Story 5.4 — Tell the team when something's wrong or unclear

**As a** Reader, **I want** a quick way to say whether a page was helpful, and optionally say why, **so that** inaccurate or confusing content gets noticed without me having to find a separate support channel.

**Priority:** Must
**Acceptance criteria:**
- A simple rating is available on every content page, and submitting it alone is enough to be recorded — a reader shouldn't have to write a comment just to register a negative rating.
- An optional free-text comment can be added before final submission.
- The rating is recorded even if the reader never adds a comment or leaves immediately after rating.
- A content owner is notified in near-real-time when a final rating/comment is submitted.

**Tasks:**
- [ ] Offer a simple rating control on every content page.
- [ ] Record the rating as soon as it's picked, independent of whether a comment follows.
- [ ] Allow an optional comment before final submission.
- [ ] Notify a content owner when a final rating is submitted.

---

## Story 5.5 — Know when a page is due for review

**As a** Content Author, **I want** pages to carry a review-due signal, not just a last-updated date, **so that** content doesn't quietly go stale without anyone being prompted to re-check it.

**Priority:** Should — a core distinction in government content lifecycle practice, and in Confluence's own page-expiry patterns, that most docs platforms skip.
**Acceptance criteria:**
- Content that hasn't been re-verified within a defined review window is flagged to its owner.
- A reader-visible "this may be outdated" signal is a separate, later decision — it should not ship ahead of a working review process behind it.

**Tasks:**
- [ ] Define what "due for review" means (a fixed interval, or tied to the source's own revision cadence, where one exists).
- [ ] Surface a review-due flag to the content owner before considering any reader-facing treatment.

---

## Story 5.6 — Keep attribution attached when an agent reuses content

**As a** Content Owner (and, indirectly, the Source of Record), **I want** every piece of content an AI agent retrieves to carry its licence and attribution with it, **so that** attribution survives into whatever the agent produces, rather than living only on a web page the agent never shows its user.

**Priority:** Should — expected wherever the content's licence requires attribution (e.g. Creative Commons BY licences); situational otherwise.
**Acceptance criteria:**
- Every successful agent-facing tool result carries the licence, an attribution statement, any reuse conditions, the original source and the content's version, where known.
- The attribution is present both as text the model actually reads and as structured fields a client can process programmatically.
- A single-page result narrows the attribution to that page (its own source and dates) where its metadata allows; multi-page results carry the space-level attribution.
- A space with no attribution configured still returns a sensible statement pointing to its usage terms, never a blank.
- The attribution points to a human-readable terms page that always exists (Story 5.3).

**Tasks:**
- [ ] Define one space-level source of attribution data (licence, statement, conditions, source, version), maintained with the content.
- [ ] Attach attribution to every successful agent-facing tool result, as readable text and as structured fields.
- [ ] Narrow attribution to the page for single-page results, filling any per-page statement only when every value it needs is known.
- [ ] Fall back to a generic statement and terms link when no attribution is configured.
- [ ] Ensure the linked terms page exists for every space, generating it from the attribution data when no hand-written page exists.
