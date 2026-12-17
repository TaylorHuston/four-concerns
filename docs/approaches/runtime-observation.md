# Runtime Observation (Traces, Logs, & Per-Test Coverage)

Up: [Approaches](README.md)

- **Category:** Dynamic Execution Tracing & Per-Scenario Instrumentation
- **Links:** [OpenTelemetry](https://opentelemetry.io) · [Node.js `v8` Inspector Coverage](https://nodejs.org/api/inspector.html)
- **Evidence basis:** **Benchmarked hands-on (browser HTTP bridge in [SourceSpec](sourcespec.md) `0.1.0`) + earlier V8/SQLite prototype spike**

## Overview

**Runtime Observation** covers dynamic techniques that record what the software *actually executes* during real or test runs: per-scenario HTTP request capture, per-test code coverage snapshots, OpenTelemetry distributed traces, structured request logs, and database query/authorizer hooks.

In the Four Concerns model, runtime observation supplies the third distinct view (**Observed behavior**) and provides a practical mechanical bridge for generating cross-boundary `Behavior → Implementation` links (especially from browser BDD runs into server endpoints) without hand-maintaining YAML pointers.

## Four Concerns Mapping

| Concern | Coverage | Notes |
| --- | --- | --- |
| **[1. Behavioral Truth](../02-Behavioral-Truth.md)** | **Verification evidence (not the spec itself)** | Demonstrates what happened under specific inputs and versions. Must always be compared against accepted Behavioral Truth rather than treated as the spec, otherwise bugs get recorded as intended behavior. |
| **[2. Implementation Truth](../03-Implementation-Truth.md)** | **High-value cross-boundary bridge** | Captures network hops, framework routing, and dynamic dispatch that static single-language parsers miss—especially when recording observed HTTP requests per executable [BDD](bdd-cucumber.md) scenario (`[observed-runtime-http]`). |
| **[3. Change Proposals](../04-Change-Proposals.md)** | **Supplies concrete regression baselines** | Production or test traces expose real interaction paths and edge cases to preserve, though unexercised branches cannot be assumed unused. |
| **[4. Change Execution](../05-Change-Execution.md)** | **Runtime verification & automatic bridge refresh** | Running instrumented acceptance scenarios verifies end-to-end wiring and refreshes runtime `Scenario → Endpoint` edges automatically (merging by `feature` path on targeted runs so unrelated features stay intact). |

## Strengths & Trade-offs

- **Where it shines:** Sees straight across browser-to-server HTTP boundaries, middleware, and framework magic where static AST/LSP import graphs stop—connecting a Playwright scenario directly to the Express/Next.js route handlers and (via static graph traversal) the downstream functions and Prisma columns behind it.
- **Where it stops or couples concerns:**
  - **Partial coverage by definition:** Only observes paths actually exercised in a run; absence of an observed edge never proves code is unused or untested.
  - **Shared-hub noise:** Common read/bootstrap endpoints (such as `GET /api/books` or auth session checks) fire during almost every browser scenario, so downstream reverse-impact tools must summarize high-fan-out hub endpoints (as [SourceSpec](sourcespec.md)'s `impact` does by default) rather than drowning specific blast-radius paths.
  - **Targeted-run clobber risk:** When running a single `.feature` file during inner-loop development, naive trace writers overwrite the whole trace file and erase runtime links for all other features; merging updates by `feature` path avoids this cleanly.
- **Complements well with:** Static AST/schema/Gherkin graphs ([SourceSpec](sourcespec.md), [SCIP](scip.md)) and executable [BDD](bdd-cucumber.md) `.feature` suites—runtime observation bridges the browser-to-HTTP gap while static analysis walks intra-server calls and schema column touches without requiring heavy server-side V8/SQL instrumentation.

## Basis of This Assessment (Docs vs. Hands-On Testing)

- **Packaged & benchmarked hands-on in [SourceSpec](sourcespec.md) `0.1.0` ([`benchmarks/mylibrary-spec/SUMMARY.md`](../../benchmarks/mylibrary-spec/SUMMARY.md)):** Validated a lightweight, multi-process browser-to-server HTTP bridge (`.sourcespec/cache/runtime-edges.json`) across multi-story Playwright + Cucumber runs—recording per-scenario `{ method, path, status }` requests with per-feature merge on targeted runs (`72` scenarios captured across `10` features in `mylibrary-bench-sdd-sourcespec-sol62`). Combined with static TS/Prisma extraction, this powered reverse `sourcespec impact` queries (`impact ShelfEntry`, `impact ReadSession.status`) with `[observed-runtime-http]` provenance and automatic hub summarization.
- **Earlier deeper instrumentation spike (November 2026):** Also validated a local scratch spike on `example-todo` combining JSDOM + Node V8 `Profiler.takePreciseCoverage` + `node:sqlite` `setAuthorizer` hooks around each Cucumber `When` step. That deeper in-process instrumentation remains unbundled in `@sourcespec/cli` because the lighter Playwright HTTP bridge + static server AST/Prisma graph proved simpler, faster, and cleaner across multi-process browser runs.
