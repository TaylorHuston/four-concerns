# Runtime observation

[All approaches](README.md)

- **Category** · Traces, logs and per-test coverage
- **Sources** · [OpenTelemetry](https://opentelemetry.io) · [Node.js inspector coverage](https://nodejs.org/api/inspector.html) · [SourceSpec observation format](https://github.com/TaylorHuston/sourcespec/blob/main/cli/README.md#cache--runtime-bridge)
- **Evidence** · Browser HTTP capture in the [MyLibrary benchmark](https://github.com/TaylorHuston/four-concerns/blob/c92dcdb498431ea0ceedf210020e2454f4a37551/benchmarks/mylibrary-spec/RESULTS.md?plain=1#L631-L632) and an earlier experiment with JavaScript coverage and SQLite hooks

Runtime observation records what a particular run exercised. A browser request can reveal a connection between a scenario and an endpoint that you wouldn’t find by following source imports.

## How it fits

| Concern | Role | How it works |
| --- | --- | --- |
| [Behavioral Truth](../02-Behavioral-Truth.md) | — | An observed outcome can disagree with the accepted rule. A trace alone can’t settle what should happen. |
| [Implementation Truth](../03-Implementation-Truth.md) | Supporting | Requests, spans and coverage connect code across boundaries for the cases exercised. |
| [Change Proposal](../04-Change-Proposals.md) | Supporting | A real interaction can supply a concrete case to discuss or preserve. |
| [Change Execution](../05-Change-Execution.md) | Supporting | Reproduce the interaction, inspect the path and verify the outcome with assertions. |

## What a browser request establishes

Suppose a scenario opens the yearly statistics page. The browser records a request to the statistics endpoint. [SourceSpec](sourcespec.md) labels that connection `[observed-runtime-http]`. It uses static analysis to follow the handler to application functions and database fields.

The request alone doesn’t show which branch ran or whether the page displayed the right average. A background request for the account or book list might also appear in dozens of unrelated scenarios. Group shared requests and keep the underlying evidence available.

The test harness writes requests per scenario to `.sourcespec/cache/runtime-edges.json`. When rerunning whole features, replace their records and retain the others. A partial run within one feature needs extra care. Replacing that feature’s entire record can discard observations for scenarios you skipped. Retained observations may also describe older code.

## What the experiments covered

The paired MyLibrary run captured requests for 72 scenarios across ten features. Combined with static analysis, these observations helped the agent trace `ShelfEntry` and `ReadSession.status` back to candidate rules. A path missing from this sample may still exist.

An earlier experiment on `example-todo` used JSDOM, V8’s `Profiler.takePreciseCoverage` and SQLite’s `setAuthorizer` around Cucumber action steps. That approach provided more detail inside one process. The browser experiment used HTTP capture to connect separate processes. The CLI doesn’t bundle the earlier instrumentation.
