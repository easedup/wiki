# Epic 6 — Multi-Space Branding & Tenant Isolation

**Priority:** Should
**Outcome:** Each content space/tenant feels like its own product with its own identity, while running on shared infrastructure and staying operationally isolated from every other space. Only relevant to products that host more than one distinct content space; a single-space product can treat this Epic as not applicable.
**Best-practice reference:** space-level branding and independent spaces (Confluence); per-project branded, custom-domain docs sites from one shared platform (Mintlify, GitBook, ReadMe's multi-project model).

---

## Story 6.1 — Give every space its own visual identity

**As a** Reader, **I want** the space I'm looking at to carry its own branding, **so that** it reads as its own product, not as one generic product with a label swapped.

**Priority:** Should
**Acceptance criteria:**
- Each space can show its own logo/branding.
- Each space can use its own accent colour and related visual tokens throughout the UI, applied without requiring a full rebuild/redeploy of the shared platform.

**Tasks:**
- [ ] Allow each space to show its own logo/branding.
- [ ] Allow each space to override shared theme tokens (colour, etc.) independently, without a rebuild.

---

## Story 6.2 — Give every space its own address

**As a** Reader or AI Agent, **I want** each space reachable on its own domain, **so that** a link or a bookmark unambiguously identifies which space I'm looking at.

**Priority:** Could — depends on whether spaces need to present as independent destinations, versus sub-paths of one shared domain.
**Acceptance criteria:**
- Each space can, where needed, answer on its own dedicated domain rather than only a shared-domain sub-path.

**Tasks:**
- [ ] Decide, per deployment, whether spaces need dedicated domains or can live as sub-paths of a shared domain.
- [ ] Support dedicated domains per space where that decision calls for it.

---

## Story 6.3 — Credit the platform without crowding the space's own identity

**As a** Reader, **I want** a subtle platform credit, **so that** I can find out what this product is built on if I'm curious, without it competing with the space's own branding.

**Priority:** Could
**Acceptance criteria:**
- A small, consistently-placed attribution is present even on a space whose own content tree is otherwise empty.

**Tasks:**
- [ ] Show a small, consistent platform credit, including on a space with no content tree of its own.

---

## Story 6.4 — Keep one space's problems from affecting another's

**As a** Content Owner, **I want** each space to deploy and run as its own independent unit, **so that** a traffic spike, an outage, or a bad change on one space can't take another one down with it.

**Priority:** Should
**Acceptance criteria:**
- Each space is independently deployable and independently scaled.
- A new space can be added without modifying the behaviour of any existing one.

**Tasks:**
- [ ] Deploy every space as its own independent unit on shared infrastructure.
- [ ] Support adding a new space without changing any existing space's deployment or behaviour.
