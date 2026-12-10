# Wiki / Documentation Product — Spec

**What this is:** a product requirements spec for a wiki/documentation product in general — a browsable, searchable, citable publication of reference content, built for both human readers and AI agents. It is written for product management: problems and desired outcomes stated as Epics → Stories → Tasks, not designs or code.

**What this is not:** a description of any particular codebase. This document deliberately sits above any one implementation. A team building or evolving a wiki/documentation product should treat it as a requirements source of truth and a benchmark — adopting Stories as they build them, tracking in their *own* engineering docs which part of their system satisfies which Story. As an implementation matures, it should move toward this spec, not the other way around.

## 1. Problem statement

Most valuable reference content — technical documentation, internal knowledge, policy, standards, product docs — ends up published somewhere that's hard to browse, hard to search, hard to cite precisely, and effectively invisible to AI agents. Meanwhile the best developer documentation products (and, for different reasons, the best government information services) have converged on a much higher bar: fast navigation, instant search, visible provenance and currency, and content that's as easy for software to consume as for a person to read.

A wiki/documentation product exists to close that gap for whatever content it publishes, regardless of who authors it or what it's about.

## 2. Product vision

> A reader should be able to browse, search, and cite a specific piece of content as quickly as in the best documentation products available today — and an AI agent should be able to do the same without scraping HTML.

## 3. Who this is for (personas)

| Persona | Role | Primary need |
|---|---|---|
| **Reader** | Anyone consuming the published content | Find the exact piece of content they need, fast, and trust that it's accurate and current. |
| **AI Agent** | A chat assistant, an MCP client, a search-engine crawler, or any other software consumer | Discover, fetch, and cite content programmatically, without scraping rendered HTML. |
| **Content Author / Owner** | Whoever creates and maintains the published content | Keep content accurate and current, and see where it's unclear, missing, or disputed. |
| **Product Analyst** | Whoever measures usage and prioritizes improvements | Understand what's being read, searched for, and found useful. |
| **Source of Record** *(context only — not a direct user)* | An external authority the content may be sourced from (a standards body, a regulator, an upstream system), when one exists | Not a user of the product, but every Story involving provenance/licensing exists so the product stays answerable to this source when one applies. |

## 4. Scope

**In scope:** everything a reader or an AI agent experiences when browsing, searching, citing, or contributing to the published content, plus the operational and editorial capabilities needed to keep that content trustworthy over time.

**Explicit non-goals, by default:**
- Payments, paywalls, or gated/subscription content.
- Native/offline apps — this spec assumes a web product.
- Real-time co-editing (multiple authors editing the same page simultaneously) — asynchronous authoring with review (Epic 10) is in scope; live multiplayer editing is not assumed.
- Unifying search across unrelated, independently-branded tenants/spaces by default (see Epic 6) — treat that as a separate initiative decision if it comes up, not a baseline requirement.

## 5. How to read this spec

Each file under [`epics/`](epics/) is one **Epic**: a problem + desired outcome, broken into **Stories** (`As a <persona>, I want <goal>, so that <benefit>`) with acceptance criteria, each broken into **Tasks** — atomic, checklist-tracked requirements.

**Priority** is tracked at Epic, Story, and Task level, using MoSCoW:

| Priority | Meaning |
|---|---|
| **Must** | Required for the product to function as a credible wiki/documentation product at all. |
| **Should** | Strongly expected by current best practice; its absence is a real, visible gap. |
| **Could** | Valuable, but situational — depends on the audience, content type, or organization's priorities. |
| **Won't (for now)** | Explicitly out of scope, with a stated reason — usually because it belongs to a different product surface, or needs a prioritization decision this spec doesn't own. |

Tasks are written as requirement checklists (`- [ ]`), not progress trackers — a team adopting a Story checks off its Tasks as *their own* implementation satisfies them, in their own tooling, not in this document.

## 6. Best practice sources cross-checked

| Source | What it contributes here |
|---|---|
| **Developer documentation platforms** (Mintlify, GitBook, ReadMe, Docusaurus) | Markdown-first content, "copy page" / "ask ChatGPT" handoffs, on-page table of contents, previous/next pagination, callout/admonition blocks, instant search, branded multi-tenant deploys, change-request-style content review, `llms.txt`-style agent manifests. |
| **Enterprise wiki** (Confluence) | Page-tree navigation with breadcrumbs, info/warning/note panels, page version history and restore, templates, page metadata (last updated/owner), "was this helpful" feedback, space-level branding and permissions. |
| **Government information & services** (e.g. GOV.UK content design, Australian DTA Digital Service Standard) | Plain-language content, one-topic-per-page, visible published/updated/next-review dates, mandatory accessibility conformance (WCAG 2.1 AA), "was this page useful" feedback, traceability back to an authoritative source. |
| **AI-agent access standards** (MCP and comparable agent-tool protocols, markdown content negotiation, RFC 9727 API catalogs, agent-resource-discovery manifests) | Machine-readable content access as a first-class requirement, not an afterthought bolted onto a human-facing site. |

## 7. Epic index

| # | Epic | Priority | Outcome |
|---|---|---|---|
| 1 | [Content Discovery & Navigation](epics/01-content-discovery-navigation.md) | Must | A reader always knows where they are and can get anywhere else in one or two clicks. |
| 2 | [Readable Content Rendering & Structured Content Blocks](epics/02-readable-content-rendering.md) | Must | Content reads like well-typeset documentation, on any device, including print. |
| 3 | [AI & Agent-Native Access](epics/03-ai-agent-native-access.md) | Should | Any AI agent can discover, fetch, and cite content without scraping HTML. |
| 4 | [Search & Findability](epics/04-search-and-findability.md) | Must | A reader or agent can find the right page by meaning, not just exact keywords. |
| 5 | [Trust, Provenance & Freshness](epics/05-trust-provenance-freshness.md) | Must | Every page is traceable to its source and visibly current. |
| 6 | [Multi-Space Branding & Tenant Isolation](epics/06-multi-tenant-branding-platform.md) | Should | Each content space/tenant feels like its own product, safely isolated from the others. |
| 7 | [Accessibility & Inclusive Design](epics/07-accessibility-inclusive-design.md) | Must | Every reader, including those using assistive technology or a second language, can use the product. |
| 8 | [Analytics, Feedback & Continuous Improvement](epics/08-analytics-feedback-continuous-improvement.md) | Should | The team knows what's working, what's missing, and what's broken — without guessing. |
| 9 | [Platform Reliability, SEO & Error Handling](epics/09-platform-reliability-seo-error-handling.md) | Must | The product stays fast, findable by search engines, and degrades gracefully. |
| 10 | [Content Authoring, Versioning & Editorial Workflow](epics/10-authoring-versioning-editorial-workflow.md) | Should | Content can be created, changed, and reviewed safely, with a history to fall back on. |

## 8. Using this spec against a real implementation

This document intentionally says nothing about any specific codebase. A team adopting it should:

1. Keep a separate engineering map (architecture doc, README) that cross-references which part of their system satisfies which Story — kept out of this document so the requirement and the implementation detail don't blend.
2. Treat an unmet **Must** as a defect, an unmet **Should** as a prioritized gap, and an unmet **Could** as a backlog candidate — not all gaps are equally urgent.
3. Revisit this spec's priorities periodically; what's a **Could** for one audience (e.g. multilingual content, Epic 7) may be a **Must** for another.
