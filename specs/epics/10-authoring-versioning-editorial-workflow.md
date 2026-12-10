# Epic 10 — Content Authoring, Versioning & Editorial Workflow

**Priority:** Should
**Outcome:** Content can be created, changed, and reviewed safely, with a history to fall back on — the defining capability of a wiki in the Confluence sense, as distinct from a static docs site.
**Best-practice reference:** page creation, version history, and restore (Confluence's core model); page templates for consistent structure (Confluence, Notion, GitBook); "change requests" — a git-like proposal/review step before a content change goes live (GitBook); defined content ownership and ownership transfer.

A product may satisfy this Epic in different ways — a built-in editor, or a tightly integrated external authoring process (e.g. content authored in a separate system and synced in) — as long as every Story's outcome holds regardless of which.

---

## Story 10.1 — Create and edit a page

**As a** Content Author, **I want** to create a new page or edit an existing one, **so that** I can keep the published content accurate without needing engineering involvement for every change.

**Priority:** Should
**Acceptance criteria:**
- A page can be created and placed into the nav hierarchy without a code change or deployment.
- A page's content can be edited and republished without a code change or deployment.
- It's clear, at all times, which version of a page is currently live versus in progress.

**Tasks:**
- [ ] Support creating a new page and placing it into the nav hierarchy without a code change.
- [ ] Support editing an existing page's content without a code change.
- [ ] Make the live-versus-in-progress state of a page unambiguous to its author.

---

## Story 10.2 — Fall back to a previous version

**As a** Content Author, **I want** every published change to a page recorded as a version, with the ability to see and restore a previous one, **so that** a bad edit — mine or someone else's — is never unrecoverable.

**Priority:** Should
**Acceptance criteria:**
- Every published change to a page is retained as a distinct, timestamped, attributed version.
- Any previous version can be viewed in full.
- Any previous version can be restored as the current live version.

**Tasks:**
- [ ] Record every published change to a page as a distinct, timestamped, attributed version.
- [ ] Allow any previous version to be viewed in full.
- [ ] Allow any previous version to be restored as the current live version.

---

## Story 10.3 — Review a change before it goes live

**As a** Content Owner, **I want** a proposed change to go through review before it's published, **so that** errors are caught before readers see them, not after.

**Priority:** Should
**Acceptance criteria:**
- A content change can be proposed without immediately becoming live.
- A designated reviewer can see exactly what changed, compared to the current live version.
- A reviewer can approve (publishing the change) or request further edits before it goes live.

**Tasks:**
- [ ] Support proposing a content change that doesn't immediately go live.
- [ ] Show a reviewer a clear diff between the proposed change and the current live version.
- [ ] Support an approve-and-publish action and a request-changes action on a proposed change.

---

## Story 10.4 — Start a new page from a consistent structure

**As a** Content Author, **I want** to start a new page from a template appropriate to its content type, **so that** similar pages stay structurally consistent without me having to remember the convention by hand every time.

**Priority:** Could
**Acceptance criteria:**
- One or more templates are available when creating a new page, each pre-filled with the expected section structure for that content type.
- Using a template is optional, not forced, for content that doesn't fit any defined type.

**Tasks:**
- [ ] Define at least one page template matching a common content type in this product.
- [ ] Offer template selection at page-creation time, with a plain "start blank" option alongside it.

---

## Story 10.5 — Know who owns a page

**As a** Content Owner, **I want** every page to have a clearly assigned owner, **so that** feedback, review-due flags ([Epic 5](05-trust-provenance-freshness.md)), and update requests always have somewhere to go.

**Priority:** Should
**Acceptance criteria:**
- Every page has an assigned owner (an individual or a team), visible to whoever needs to route a question to them.
- Ownership can be reassigned without losing the page's version history.

**Tasks:**
- [ ] Assign an owner to every page, individual or team.
- [ ] Support reassigning ownership without affecting the page's retained version history.
