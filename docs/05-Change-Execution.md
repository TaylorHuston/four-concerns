# 05 — Change Execution

## What It Is

**Change Execution** is the act of taking the behavioral goal from a [Change Proposal](04-Change-Proposals.md) (or a failing behavior ID for a bugfix), using [Implementation Truth](03-Implementation-Truth.md) to find what code and tests need to change without breaking existing behaviors, making and verifying the changes, and reconciling both baselines before completion.

Change Execution optimizes for **workflow freedom on the inside, paired with strict scoping at entry and strict reconciliation at exit**.

## Why Decouple Execution from Proposals

Many spec-driven AI frameworks couple planning and execution into one mandatory pipeline: generate a spec, shard it into rigid task files, and hand those task files to a framework-specific agent loop. Even when that pipeline encodes good habits (TDD, code review, small commits), baking one execution loop into the spec causes real friction:

1. **Unknowns surface mid-flight.** Real repositories hide edge cases in legacy schemas, third-party APIs, and concurrency paths that only show up once you start editing and running tests. Rigid upfront file plans go stale halfway through the work.
2. **Tools and models keep changing.** Different models excel at different tasks, and different coding harnesses work better in different styles.
3. **Different tasks call for different workflows.** On one change, you might want to write a detailed `PLAN.md` and pair-program step by step with a small local model. On another, you might hand the Change Proposal straight to an autonomous frontier-model agent. On a third, you might prefer writing the code yourself by hand.

With Change Proposals and Implementation Truth cleanly separated from Change Execution, all of those workflows become interchangeable. The Change Proposal tells you _what_ outcome to hit, and Implementation Truth gives you the _map_ of where to work. How you get from start to finish is up to you.

### Why Compiling + Passing Tests Is Not the Finish Line

The one hard rule of Change Execution is at the exit gate: **a change is not finished just because the code compiles and the tests pass.**

Before a change is considered complete, Behavioral Truth and Implementation Truth must be reconciled with what was actually built:

- If user-facing behavior was added, modified, or retired, Behavioral Truth is updated in place.
- If functions, routes, database tables, or tests were added, renamed, or rewired, Implementation Truth is refreshed and checked for broken links.

Skipping that step is what causes documentation to rot one pull request at a time until the next developer or agent session is back to starting in the dark.

---

## Evaluating Solutions

### The 3-Phase Execution Boundary

1. **Entry Boundary — Proportional Implementation Scoping:** Start from the approved Change Proposal (or the broken behavior ID for a Tier 0 bugfix). On shared or complex surfaces, query Implementation Truth (top-down structure + bottom-up impact) to identify affected code, endpoints, data models, and candidate rules at risk; on small, clear changes, direct file and test inspection is enough. Pair significant technical hazards with their failure mode and exposing check (`Risk → Failure mode → Check`) without prescribing brittle file-by-file checklists.
2. **Flexible Interior — Code & Test Execution:** Implement and verify the change using whatever workflow fits the task and developer (hand-coding, local-model pair programming, TDD, a local implementation plan, multi-agent implementation/review split, or an autonomous agent loop), adapting freely as technical discoveries arise. Use fast targeted checks while iterating. If a technical constraint or failing pre-existing scenario reveals a conflict with agreed user behavior, stop and return to the Change Proposal for agreement rather than silently altering or weakening existing specs.
3. **Exit Boundary — Mandatory Audit & Reconciliation Gate:** Before declaring completion:
   - **Audit pre-existing specs across `base..candidate`:** Inspect every edit to pre-existing executable scenarios and assertions from the starting revision through the final candidate so no prior guarantee was quietly weakened or dropped.
   - **Verify on the final candidate (with reuse):** Confirm a full-suite verification pass covers the exact final candidate—reusing a valid local or CI full pass when zero relevant files changed rather than paying for redundant re-runs.
   - **Reconcile baselines:** Update Behavioral Truth in place for satisfied deltas (leaving it unchanged for Tier 0 bugfixes and refactors) and let derived Implementation Truth caches refresh automatically (updating any authored cross-boundary contracts or ADRs only when warranted).

### Requirements & Litmus Tests

| Requirement | Litmus Test & Pass Criteria |
| --- | --- |
| **Workflow, Harness, and Model Freedom:** Decoupled from Change Proposal format so any human or agent workflow can fulfill the same proposal. | **Workflow Freedom Test:** The exact same Change Proposal can be fulfilled via hand-coding, TDD, a local step-by-step plan, or an autonomous agent without modifying the Change Proposal format. |
| **Map-Guided Localization:** Uses Implementation Truth up front to locate affected modules and regression risks instead of blind repository search. | **Blast-Radius Localization Test:** Querying Implementation Truth at entry accurately identifies the affected code, shared data models, and preserved behaviors at risk of side effects. |
| **End-to-End Wiring Verification:** Confirms new logic is actually connected to its external entry points (UI control, route, CLI command, background job) rather than only passing isolated unit tests. | **Unwired Feature Test:** If a newly written domain function passes unit tests in isolation but is never wired to its UI button or API route, the exit gate catches the missing integration or end-to-end verification. |
| **Mandatory Baseline Sync:** Treats refreshing both baselines as part of the definition of done. | **Zero-Residual-Drift Exit Test:** At completion, both Behavioral Truth and Implementation Truth checks pass with `0` stale pointers and `0` unmapped public surfaces. |
| **Directional Reconciliation & Anti-Weakening Guardrail:** Never silently weakens or rewrites specs to legitimize accidental bugs. | **Bug-vs-Spec Guardrail Test:** If execution breaks a preserved behavior or edits a pre-existing executable scenario without authorization, the `base..candidate` exit audit fails closed as a regression instead of letting the weakened spec pass. |
| **Low Maintenance Friction:** Reconciliation must be fast enough that engineers and agents actually run it on every change. | **Reconciliation Tax Test:** Mechanical refresh plus scoped map and spec updates at the end of a change stay fast (**target: `< 30 seconds` for mechanical refresh + scoped updates**). |
