---
name: 4c-prd
description: Draft or revise a standardized, method-agnostic Starter PRD from assets/prd-template.md without prescribing internal architecture. Use when creating a new benchmark target PRD under benchmarks/ or framing a new application before writing sequenced User Stories or specs.
---

# Starter PRD

Draft or revise one self-contained, behavioral **Starter PRD** using [`assets/prd-template.md`](assets/prd-template.md).

## Purpose and Boundary

- **Owns:** Producing a clear, implementation-free Starter PRD covering product framing, roles and boundaries, domain glossary, high-level incremental scope, non-negotiable domain invariants, observable operational boundaries, non-goals, and intentionally unconstrained architecture decisions.
- **Out of scope:** Sequenced User Stories (`stories/`), acceptance test suites, SQL schemas, internal REST/RPC endpoint specifications, framework/styling choices, implementation plans, or Git mutations (`init`, `commit`, `push`). Stop after drafting or saving the agreed `PRD.md`.

## Inputs

Accept inputs from either conversation or a calling skill:

- **App concept / brief:** What the application is, who uses it, and the core problem it solves.
- **Destination path:** Explicit target path (for benchmark targets, default to `benchmarks/<slug>-spec/PRD.md`).
- **Context / mode:** Whether this is a benchmark target (optional tier, anti-memorization invariants, mockable external service boundary) or a general application starter PRD.
- **Write authorization:** Whether the caller wants a draft in chat first or an immediate write/update to the target `PRD.md`.

If essential product decisions (core roles, key domain rules, or target path) are missing:
- **In conversation:** Ask concise, concrete questions before writing.
- **When composed:** Return the missing decisions to the calling workflow rather than fabricating requirements.

## Authoring Rules

Read [`assets/prd-template.md`](assets/prd-template.md) and preserve its 8-section structure:

1. **Stay behavioral, never architectural.** Define user outcomes, domain terms, authorization boundaries, and observable behavior. Do not prescribe language, web framework, database engine, SQL schema, ORM, internal REST/RPC transport, CSS framework, or folder structure.
2. **Make role boundaries explicit.** Every role in Section 2 must state both what it *can* do and what it *cannot* do (including unauthenticated visitors and row-level ownership rules).
3. **Write falsifiable, server-enforced invariants.** Section 5 should list concrete rules that apply across the whole product and must be enforced on the server (never UI-only). For benchmark targets, include 3–5 specific, testable domain quirks that counteract memorized CRUD defaults.
4. **Specify only external/observable boundaries in Section 6.**
   - If the app talks to an external service, define a minimal, environment-configured HTTP/adapter contract (including `200`, `404`, and `5xx`/timeout fallback behavior) so tests can mock it offline. Omit Section 6.1 if no external service exists.
   - Keep UI requirements at the semantic/accessibility level (landmarks, roles/labels, URL-synced list state, loading/empty/error states, confirmation on destructive actions, responsive layout).
   - Require zero-ceremony local bootstrap, a deterministic reset-and-seed command/hook (with enough seeded accounts to test ownership and role separation), and a readiness/health endpoint.
5. **Keep scope honest and self-contained.** List explicit non-goals (Section 7) and unconstrained implementation choices (Section 8). Do not reference private workspace paths, personal notes, or local secrets.

## Verification and Output

Before finishing, verify the resulting `PRD.md`:
- Every template placeholder is replaced or cleanly removed (no leftover `<...>` tokens).
- Zero internal architecture prescriptions (SQL DDL, internal API routes, framework names) leaked outside external adapter contracts.
- If writing to disk, confirm the target file path and report any open assumptions or deferred questions.

Return:
1. The drafted or saved `PRD.md` path (and whether it was written or returned for review).
2. Any unresolved product questions or assumptions.
3. The recommended next step (for example, drafting sequenced User Stories or setting up the benchmark spec folder).
