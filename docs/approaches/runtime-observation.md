# Runtime Observation (Traces, Logs, & Per-Test Coverage)

Up: [Approaches](README.md)

- **Category:** Dynamic Execution Tracing & Per-Scenario Instrumentation
- **Links:** [OpenTelemetry](https://opentelemetry.io) · [Node.js `v8` Inspector Coverage](https://nodejs.org/api/inspector.html)
- **Evidence basis:** **Documentation review + hands-on full-stack prototype spike**

## Overview

**Runtime Observation** covers dynamic techniques that record what the software *actually executes* during real or test runs: per-test/per-scenario code coverage snapshots, OpenTelemetry distributed traces, structured request logs, and database query/authorizer hooks.

In the Four Concerns model, runtime observation supplies the third distinct view (**Observed behavior**) and offers a promising mechanical bridge for generating `Behavior → Implementation` links without hand-maintaining YAML pointers.

## Four Concerns Mapping

| Concern | Coverage | Notes |
| --- | --- | --- |
| **[1. Behavioral Truth](../02-Behavioral-Truth.md)** | **Verification evidence (not the spec itself)** | Demonstrates what happened under specific inputs and versions. Must always be compared against accepted Behavioral Truth rather than treated as the spec, otherwise bugs get recorded as intended behavior. |
| **[2. Implementation Truth](../03-Implementation-Truth.md)** | **High-value cross-boundary bridge** | Captures dynamic dispatch, framework middleware, HTTP hops, and database access that static single-language parsers miss—especially when scoped per executable [BDD](bdd-cucumber.md) scenario. |
| **[3. Change Proposals](../04-Change-Proposals.md)** | **Supplies concrete regression baselines** | Production or test traces expose real interaction paths and edge cases to preserve, though unexercised branches cannot be assumed unused. |
| **[4. Change Execution](../05-Change-Execution.md)** | **Runtime verification & trace refresh** | Re-running instrumented acceptance scenarios at the exit gate both verifies end-to-end wiring and refreshes `Behavior → Implementation` trace maps mechanically. |

## Strengths & Trade-offs

- **Where it shines:** Sees straight across framework magic, dynamic callbacks, HTTP boundaries, and SQL queries that defeat static AST/LSP analysis—proving that a UI interaction actually hit the route handler and touched the database table rather than just passing an isolated unit test.
- **Where it stops or couples concerns:** Only observes paths actually exercised in a run (missing rare error branches or unexecuted dead code); requires clean per-scenario isolation or correlation IDs (`traceparent` / scenario headers) across multi-process servers so background noise does not pollute the trace.
- **Complements well with:** Static symbol/schema catalogs ([SourceSpec](sourcespec.md), [SCIP](scip.md)) and executable [BDD](bdd-cucumber.md) `.feature` suites—static tools inventory *all* symbols that exist, while per-scenario runtime traces record *which* cataloged symbols each behavior exercises.

## Basis of This Assessment (Docs vs. Hands-On Testing)

- **Tested hands-on in a bounded prototype (November 2026):** Built and ran a scratch spike against [SourceSpec](sourcespec.md)'s full-stack `example-todo` app that reset instrumentation right before each Cucumber scenario's `When` step and snapshotted right after `When`. Combining JSDOM + V8 `Profiler.takePreciseCoverage`, `fetch` OpenAPI matching, and Node `node:sqlite` `setAuthorizer` hooks automatically produced accurate 4-layer `Scenario → Frontend UI → HTTP Operation → Backend Store → SQLite Table` maps with zero hand-typed links.
- **Known gaps not yet built or tested at scale:** Matching V8 byte ranges + source maps is needed to catch anonymous inline JSX callbacks reliably, multi-process Playwright-to-API runs need per-scenario trace headers, and the spike has not yet been packaged into `@sourcespec/cli` or tested on [`benchmarks/mylibrary-spec`](../../benchmarks/mylibrary-spec/).
