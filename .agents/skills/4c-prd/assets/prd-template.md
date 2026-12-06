# <App Name> — Starter Product Requirements Document (PRD)

**Status:** Draft *(e.g., Tier 1 Benchmark Target / Starter PRD)*  
**Scope:** Shared starter PRD for incremental User Story delivery. Detailed feature behavior, acceptance criteria, and post-v1 evolution changes are supplied separately through sequenced User Stories.

---

## 1. Overview & Purpose

**<App Name>** is <concise 1–2 sentence description of the application and its domain>.

- **<Primary Role>:** <Core user goals and workflows.>
- **<Secondary / Admin Role>:** <Core curation, moderation, or administrative goals.>

This PRD establishes shared product framing, domain vocabulary, user roles, non-negotiable invariants, and observable operational boundaries. It is intentionally **non-prescriptive about internal architecture**.

---

## 2. Users & Roles

| Role | Capabilities | Boundaries |
| --- | --- | --- |
| **Unauthenticated Visitor** | View the sign-in screen and check service health. | Cannot access protected views or invoke protected mutations; redirected to sign-in in the UI and rejected by the server. |
| **<Role 1> (`<role_id>`)** | <Allowed read/write actions across core workflows.> | <Ownership limits (e.g., may only mutate own records) and disallowed privileged actions.> |
| **<Role 2> (`<role_id>`)** | <Everything Role 1 can do, plus elevated curation/moderation actions.> | <Explicit guardrails (e.g., cannot hard-delete referenced records).> |

---

## 3. Domain Glossary

- **<Core Entity 1>:** <Plain-language definition, unique identifier, and essential attributes.>
- **<Core Entity 2>:** <Plain-language definition and relationship to Entity 1.>
- **<Lifecycle / State Concept>:** <Explicit states and brief meaning of each state:>
  - `<state-1>` — <meaning>
  - `<state-2>` — <meaning>
- **<External Service / Boundary> *(if applicable)*:** <Role of any external environment-configured service.>

---

## 4. High-Level Product Scope

<App Name> is delivered incrementally across sequenced User Stories covering:

1. **Local Authentication & Application Shell:** Seeded role accounts, session-based sign-in/sign-out, navigation shell, and health endpoint.
2. **<Core Capability Area 1>:** <High-level user capabilities (browse, search, create, edit, delete, fallback behavior).>
3. **<Core Capability Area 2>:** <Core personal/workflow lifecycle capabilities.>
4. **<Core Capability Area 3>:** <Secondary domain capabilities, calculations, or reporting views.>
5. **Post-v1 Evolution:** Subsequent User Stories will introduce realistic day-2+ enhancements and cross-cutting changes (e.g., <2–3 concrete examples>) on top of the working application.

---

## 5. Non-Negotiable Domain Invariants

These behavioral rules apply across the entire product and **must** be enforced on the server (never solely in client-side UI):

1. **<Invariant 1 — Normalization / Uniqueness>:**
   - <Exact normalization, validation, and uniqueness rules.>
2. **<Invariant 2 — External Boundary / Graceful Fallback> *(if applicable)*:**
   - <Cache-first or fallback behavior when an external dependency returns `404`, `5xx`, or times out.>
3. **<Invariant 3 — Domain-Specific Precision / Calculation Rule>:**
   - <Specific, testable domain rule (for benchmarks, include explicit rules that differ from generic CRUD defaults).>
4. **<Invariant 4 — Authorization & Row-Level Ownership>:**
   - Unauthenticated requests to protected views or actions fail cleanly.
   - Standard users cannot mutate another user's private records or invoke privileged actions.
5. **<Invariant 5 — Protected Deletion / Lifecycle Guardrail>:**
   - <Exact precondition for deletion or state transition, conflict response when violated, and post-deletion `404` behavior.>

---

## 6. Observable Boundaries & Operational Baseline

### 6.1 External <Service Name> Adapter Contract *(omit if no external service)*
To keep automated verification deterministic and offline-safe while supporting real integrations in manual development, the application must read `<SERVICE_API_BASE_URL>` from configuration and request:

- **Request:** `GET {<SERVICE_API_BASE_URL>}/<path>`
- **`200 OK` JSON response:**
  ```json
  {
    "id": "example-id"
  }
  ```
- **`404 Not Found`:** <Expected fallback behavior.>
- **`5xx` / timeout / network error:** <Expected non-blocking fallback behavior and user notice.>

### 6.2 UI & Accessibility Baseline
- **Semantic & Accessible Controls:** Pages use semantic HTML landmarks (`nav`, `main`, headings) and clear accessible labels/roles for inputs, buttons, dialogs, and status text.
- **Multi-Route Navigation & URL State:** Deep-linkable routes for primary and detail views; list search, filters, sorting, and pagination sync with URL query parameters; dedicated 404 and unauthorized states.
- **Complete Interactive States:** Loading indicators, meaningful empty states, inline/field-level validation and server error display (preserving user input on failure), submit-in-flight locking, confirmation dialogs for destructive actions, and clear mutation feedback.
- **Responsive Layout:** Usable on both desktop and mobile viewports without broken controls.

### 6.3 Local Bootstrap & Testability Hooks
- **Zero-Ceremony Local Run:** Documented commands to install dependencies, run migrations, seed data, typecheck/lint, run tests, and boot the app locally with zero paid API keys.
- **Deterministic Reset & Seed:** A single documented command (or test-mode hook) that resets the local database to a known seeded state containing at least:
  - At least two distinct standard-role accounts (so row-level ownership can be verified)
  - A seeded privileged-role account (if applicable)
  - A small initial set of domain records
- **Health Endpoint:** A documented health check endpoint (e.g., `GET /health`) returning `200 OK` when the app and database are ready.

---

## 7. Explicit Non-Goals (Out of Scope)

The following are intentionally excluded from <App Name>'s starter scope:
- <Excluded auth/signup/OAuth flows>
- <Excluded social/real-time/file-upload features>
- <Excluded AI/recommendation/billing/multi-tenancy/cloud deployment scope>

---

## 8. Intentionally Unconstrained (Left to Each Implementation)

Unless a specific evaluation run fixes the target stack externally, this PRD does **not** prescribe:
- Programming language, web framework, or UI library
- Database engine, schema layout, or ORM/query builder
- Client-server transport (REST JSON endpoints, RPC, framework server functions, etc.)
- Visual styling system or CSS framework
- Internal directory structure or module decomposition
