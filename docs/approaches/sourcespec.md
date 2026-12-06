# SourceSpec

Up: [Approaches](README.md)

- **Category:** Implementation-Map CLI & Planning Skills *(active playground experiment in this project)*
- **Links:** [GitHub (`TaylorHuston/sourcespec-dev`)](https://github.com/TaylorHuston/sourcespec-dev)
- **Evidence basis:** **Built & tested hands-on (playground scale)** *(TS/JS + SQLite)*

## Overview

**SourceSpec** started from the main gap exposed by [`sdd-skills`](sdd-skills.md): Behavioral Truth on its own still leaves engineers and coding agents grepping around to figure out where behavior actually lives in the code.

SourceSpec focuses first on deterministic **Implementation Truth**—generating and fail-closed checking function, test, and physical database-schema catalogs alongside lightweight operation and data-model maps—paired with thin, process-agnostic skills for behavioral Change Proposals, Implementation Briefs, and ADRs that stop short of prescribing how code is written.

## Four Concerns Mapping

| Concern | Coverage | Notes |
| --- | --- | --- |
| **[1. Behavioral Truth](../02-Behavioral-Truth.md)** | **Supported (executable `.feature` or YAML)** | Reference app (`example-todo`) uses executable Cucumber/Gherkin `.feature` files (`Feature` User Stories → `Rule`s → `Scenario`s) free of code identifiers. Also retains schema-checked YAML `SHALL` Requirements (`sspc-requirements check`) for projects that prefer normative requirement files. |
| **[2. Implementation Truth](../03-Implementation-Truth.md)** | **Primary focus** | `@sourcespec/cli` mechanically generates and fail-closed checks lexical function inventories (`sspc-functions`), static test inventories (`sspc-tests`), and physical SQLite schema catalogs (`sspc-data-models` against a disposable schema DB), paired with authored HTTP operation and data-model maps. |
| **[3. Change Proposals](../04-Change-Proposals.md)** | **Supported (`sspc-change` skill)** | Planning-only skill and template that inspects current Behavioral Truth and drafts a temporary `add / modify / remove / preserve` behavioral delta without prescribing file edits or coding phases. |
| **[4. Change Execution](../05-Change-Execution.md)** | **Entry & exit primitives only (no coding loop)** | Intentionally omits an implementation loop. Provides `sspc-implementation-brief` (pre-coding touchpoint/blast-radius handoff) and `sspc-adr` at entry, plus deterministic CLI `check` / `write` commands for refreshing catalogs at exit. |

## Current Strengths & Known Gaps

### What is working so far

- **Zero hand-typed inventories with fail-closed drift checks.** Function, test, and SQLite schema catalogs are 100% CLI-generated using readable lexical IDs (`fn:<file>#<owner.fn>`, `test:<file>#<suite.title>`), and normal refreshes fail closed if IDs disappear or collide rather than silently breaking links.
- **Cross-boundary glue without duplicating authoritative contracts.** OpenAPI stays authoritative for HTTP shapes and SQL DDL stays authoritative for tables; SourceSpec's operation and data-model maps only supply the cross-layer links (`OpenAPI operation ↔ route handler ↔ store ↔ table ↔ tests`) that static single-language tools miss.
- **Clean boundary between proposing and executing changes.** Splitting `sspc-change` (pure behavioral delta) from `sspc-implementation-brief` (code touchpoint handoff) lets any developer workflow or agent harness handle actual coding.

### Current limitations & unbuilt pieces

- **Narrow stack coverage today.** Current CLI extractors only target TypeScript/JavaScript source/tests and SQLite schemas.
- **Behavior-to-code trace generation is not wired into the CLI yet.** While Gherkin `.feature` scenarios run via Cucumber, automatically capturing per-scenario `Behavior → Implementation` links (for example via runtime coverage during each scenario's `When` phase) is still an unintegrated spike rather than a CLI command.
- **No single-command `trace` / `impact` query or automated spec reconciliation.** Agents currently read the YAML catalogs and maps directly when preparing an Implementation Brief, and post-change Behavioral Truth updates remain human/agent-reviewed rather than CLI-driven.

## Basis of This Assessment (Docs vs. Hands-On Testing)

- **Built & tested hands-on:** Validated locally on its bundled loopback `example-todo` app and on `@sourcespec/cli` itself.
- **Standardized benchmarks:** Not yet run end-to-end against [`benchmarks/mylibrary-spec`](../../benchmarks/mylibrary-spec/); a key upcoming question to test is how much blast-radius accuracy and token savings curated + extracted SourceSpec maps add over plain source search or live LSP queries on multi-story changes.
