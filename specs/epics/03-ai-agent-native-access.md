# Epic 3 — AI & Agent-Native Access

**Priority:** Should
**Outcome:** Any AI agent — a chat assistant, an MCP client, a search-engine crawler — can discover, fetch, and cite content on its own terms, without scraping rendered HTML. This is the area where most legacy wiki products lag furthest behind current expectations.
**Best-practice reference:** content negotiation for markdown (the emerging "markdown for agents" convention); remote agent-callable tool servers (MCP and comparable protocols) as the agent-facing API surface; `.well-known` discovery manifests (RFC 9727 API catalogs, agent-resource-discovery manifests); "copy page"/"open in ChatGPT" handoffs (GitBook, Mintlify — the newest competitive pattern in developer docs); root-level `llms.txt`-style manifests (Mintlify, and an emerging cross-platform convention).

---

## Story 3.1 — Fetch any page as plain markdown (or other machine-readable form)

**As an** AI Agent, **I want** every page available as plain structured text, on request, **so that** I can read its content directly instead of parsing rendered HTML.

**Priority:** Should
**Acceptance criteria:**
- Every page is available in a plain, structured form (e.g. markdown) at a predictable URL, or at its normal URL via content negotiation (e.g. an `Accept` header).
- The machine-readable response is the actual source content, not a lossy re-serialization of the rendered HTML.
- The rendered page links to its own machine-readable equivalent, so an agent that first sees the HTML can still find it.

**Tasks:**
- [ ] Serve every page's source content in a plain, structured form at a predictable URL.
- [ ] Serve the same content at the page's normal URL when the request negotiates for it.
- [ ] Advertise each page's machine-readable equivalent via a discoverable link, not an undocumented URL convention.
- [ ] Mark responses whose form depends on content negotiation as varying by that header, so shared caches never serve markdown to a browser or HTML to an agent.
- [ ] (Could) Advertise an approximate size of the machine-readable response (e.g. a token estimate), so an agent can budget its context before reading.

---

## Story 3.2 — Call structured tools instead of fetching pages one at a time

**As an** AI Agent, **I want** a callable interface exposing "list everything," "get one page," and "search," **so that** I can work with the content as structured tool calls instead of crawling it.

**Priority:** Should
**Acceptance criteria:**
- An agent can list the full index of published content and get back exact, fetchable identifiers (paths/IDs).
- An agent can retrieve one page's full content by that identifier.
- An agent can search by topic/keyword and get back ranked, citable results.
- Behaviour is identical across every transport/protocol the product supports, so none can drift from another.

**Tasks:**
- [ ] Expose a tool that returns the complete content index with exact, reusable identifiers.
- [ ] Expose a tool that returns one page's full content by identifier.
- [ ] Expose a tool that searches by topic/keyword and returns ranked, citable results.
- [ ] Keep every supported transport's tool behaviour identical.

---

## Story 3.3 — Be found by agents and registries without being told the URL

**As an** AI Agent or agent registry, **I want** standards-based discovery metadata at well-known locations, **so that** I can find out this product exposes agent-facing tools, what they do, and how to reach them, without a human pasting me a URL.

**Priority:** Should
**Acceptance criteria:**
- A crawling policy explicitly addresses AI/agent crawlers, distinct from (or alongside) a generic crawling policy.
- A machine-readable description of the agent-facing tool server (name, transport, tools) is published at a well-known location.
- Any published discovery/catalog manifests describe the same server consistently, so none can drift from what's actually running.

**Tasks:**
- [ ] Publish a crawling policy that explicitly addresses AI/agent crawlers.
- [ ] Publish a machine-readable description of the agent-facing tool server at a well-known location.
- [ ] Keep every published discovery manifest in sync with the actual running server.
- [ ] State the content's AI usage preferences (e.g. training, search indexing, use as model input) in a machine-readable form alongside the crawling policy, set to match the content's licence.
- [ ] Serve registry-facing discovery manifests with cross-origin access, since registries fetch them from other origins.

---

## Story 3.4 — Hand a page straight to my AI assistant

**As a** Reader, **I want** to hand the page I'm looking at to an AI assistant in one click, **so that** I can ask follow-up questions about it without manually copying a URL or pasting text.

**Priority:** Should
**Acceptance criteria:**
- A single, discoverable action offers "copy this page" (as machine-readable text, for pasting anywhere) and direct handoff links to common AI assistants that give the assistant the page's URL to fetch itself.
- Where the runtime environment supports it, the page can also register itself as an in-browser agent-callable tool, as a discovery path independent of the menu.

**Tasks:**
- [ ] Offer a one-click "copy this page" action, in a machine-readable form.
- [ ] Offer direct handoff links to common AI assistants, passing them this page's URL.
- [ ] Where supported, register an in-browser agent-callable tool as an additional discovery path.

---

## Story 3.5 — Get one manifest describing the whole space

**As an** AI Agent, **I want** a single root-level manifest listing what a content space is and how to read all of it, **so that** I don't have to crawl the nav tree or guess at well-known paths to get oriented.

**Priority:** Could — an emerging convention, not yet a hard requirement, but increasingly expected by LLM-facing tooling.
**Acceptance criteria:**
- A plain-text manifest at the space's root describes it in a sentence and links to its key pages/sections.
- It's generated from the same underlying source as other navigation surfaces (sitemap, tool index), so it can't drift from them.

**Tasks:**
- [ ] Decide whether this manifest is generated from the same nav-tree source as the sitemap and tool index, so it can't drift.
- [ ] Define what "key pages/sections" means for a space with a large number of leaf pages.
- [ ] Publish the manifest at the space's root alongside other discovery surfaces.

---

## Story 3.6 — Connect my own AI client to the content

**As a** Reader who uses an AI client of my own (a desktop assistant, an IDE agent, a custom integration), **I want** the product to tell me how to connect that client to its agent-facing tool server, **so that** I can work with the whole space from my own tools rather than one page at a time.

**Priority:** Should
**Acceptance criteria:**
- From any content page, a reader can find the tool server's name and address without reading developer documentation.
- Each value can be copied in one action.
- The name and address shown are the same ones the published discovery manifests describe (Story 3.3).

**Tasks:**
- [ ] Offer a "connect" action alongside the page's other AI handoffs (Story 3.4), showing the tool server's name and address.
- [ ] Make each value copyable in one action, with visible confirmation.
- [ ] Derive the shown values from the same source as the discovery manifests, so they can't drift.
