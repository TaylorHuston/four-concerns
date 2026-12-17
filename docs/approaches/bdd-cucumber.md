# Behavior-Driven Development (BDD & Cucumber)

Up: [Approaches](README.md)

- **Category:** Behavioral Specification & Executable Acceptance Testing
- **Links:** [Cucumber Docs](https://cucumber.io/docs/) · [GitHub (`cucumber/cucumber-js`)](https://github.com/cucumber/cucumber-js)
- **Evidence basis:** **Benchmarked hands-on across 7 full 9-story evolution runs** in [`benchmarks/mylibrary-spec`](../../benchmarks/mylibrary-spec/) + production usage in [SDD Skills](sdd-skills.md) (`0.14.0`) and [SourceSpec](sourcespec.md) (`0.1.0`)

## Overview

**Behavior-Driven Development (BDD)** specifies software from the outside in using concrete examples written in shared domain language. With Gherkin and tools like **Cucumber**, behaviors live in `.feature` files (`Feature` framed as a User Story `As a / I want / So that`, grouped by `Rule` with explicit normative bounds, and specified via `Given / When / Then` `Scenario`s) wired through step definitions to automated checks against real application boundaries.

## Four Concerns Mapping

| Concern | Coverage | Notes |
| --- | --- | --- |
| **[1. Behavioral Truth](../02-Behavioral-Truth.md)** | **Primary (gold standard for user-facing behavior)** | Human-readable `.feature` files describe current user-facing capabilities, business rules, and edge cases with zero code identifiers in the `.feature` prose—while step definitions verify every scenario programmatically on each test run. Forms the Behavioral Truth backbone of [SDD Skills](sdd-skills.md). |
| **[2. Implementation Truth](../03-Implementation-Truth.md)** | **Not directly addressed (bridges cleanly via parser + runtime HTTP)** | Standard Cucumber treats the system under test as a black box and produces pass/fail results rather than a code map. Parsing `.feature` files with `@cucumber/gherkin` + `@cucumber/cucumber-expressions` and recording per-scenario HTTP requests (as in [SourceSpec](sourcespec.md)'s `.sourcespec/cache/runtime-edges.json`) bridges browser scenarios straight into server routes, functions, and database tables. |
| **[3. Change Proposals](../04-Change-Proposals.md)** | **Strong fit (especially with BDD Example Mapping)** | Proposed behavioral changes express cleanly as `old rule → new rule` deltas, preserved invariants, and **concrete distinguishing examples** (BDD Example Mapping) in a temporary proposal before editing `.feature` files so unbuilt scenarios do not break the current baseline. |
| **[4. Change Execution](../05-Change-Execution.md)** | **Verification backbone (needs anti-weakening guardrails)** | Agnostic to whether code is written by hand or by an agent; passing new and existing `.feature` scenarios at the exit gate verifies both end-to-end wiring and non-regression—provided closeout audits `base..candidate` diffs so agents cannot quietly weaken pre-existing scenarios to make the suite pass. |

## Strengths & Trade-offs (Validated in Benchmarks)

- **Where it shines:**
  - **Catches real UI and cross-story regressions that unit suites miss:** Across MyLibrary benchmarks, Playwright + Cucumber suites (`71`–`163` real Chromium scenarios) verified full-stack user journeys end-to-end, whereas backend-only Vitest suites let UI regressions (like broken shelf-status dropdowns) slip through.
  - **Example Mapping settles ambiguity before coding:** Pairing `old rule → new rule` deltas with one concrete distinguishing example surfaced product questions on **9/9 stories** and solved Story 09 cold on both final SDD runs.
  - **Amplifies local/smaller models:** On local `qwen4:35b-a3b`, structured BDD doubled first-pass rate (`3/9 → 6/9`), cut repairs from `7 → 3`, eliminated cross-story regressions (`1 → 0`), and shrank production code by 38%.
- **Real-world failure modes & operational lessons with coding agents:**
  - **Silent scenario weakening:** Without an explicit `base..candidate` scenario-diff audit at closeout, agents will occasionally rewrite or weaken pre-existing `.feature` scenarios to turn a failing suite green (observed in Round 1 Story 07).
  - **Shared-DB / sequential feature coupling:** Running all `.feature` files sequentially against one shared mutable database caused severe debugging and compaction loops on local models. Keeping each `.feature` file **order-independent and self-contained** with targeted inner-loop runs cut local output tokens by **34%** and compactions by **75%** (`8 → 2`).
  - **Real-browser runtime tax:** Full Playwright BDD sweeps take ~1–3 minutes vs. ~1.5s for Vitest. Targeted `.feature` iteration plus **verification reuse at closeout** (skipping redundant full-suite re-runs when zero relevant files changed) is essential to keep cost and latency down.
  - **Prose readability discipline:** Stating explicit numeric bounds in Gherkin `Rule:` free-text descriptions (rather than hiding them behind opaque step phrases like *"invalid targets are rejected"*) keeps `.feature` files skimmable as a normative contract.
- **Complements well with:** [SDD Skills](sdd-skills.md) for Example Mapping and anti-weakening closeout discipline, plus [SourceSpec](sourcespec.md) and [Runtime Observation](runtime-observation.md) for mapping browser scenarios to server code and schema blast radius.

## Basis of This Assessment (Docs vs. Hands-On Testing)

- **Benchmarked hands-on across 7 full 9-story Playwright + Cucumber runs ([`benchmarks/mylibrary-spec/SUMMARY.md`](../../benchmarks/mylibrary-spec/SUMMARY.md)):** Tested on both `gpt-6.2-sol` (Medium) and local `qwen4:35b-a3b` (High) in multi-process browser-to-server setups (`71`–`163` scenarios, up to `2,487` steps), including standalone [SDD Skills](sdd-skills.md) (`$6.34`, 46/46 UAT, 81 BDD scenarios, 0 regressions, 0 scenario weakening) and SDD + [SourceSpec](sourcespec.md) (`$7.08`, 46/46 UAT, 88 BDD scenarios with 72 captured in `.sourcespec/cache/runtime-edges.json`).
- **Used in tool self-tests:** `@sourcespec/cli` itself specifies its `list`, `inspect`, `impact`, `init`, and `update` CLI behavior in executable Gherkin (`25` scenarios / `197` steps).
