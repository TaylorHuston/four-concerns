# Behavior-Driven Development (BDD & Cucumber)

Up: [Approaches](README.md)

- **Category:** Behavioral Specification & Executable Acceptance Testing
- **Links:** [Cucumber Docs](https://cucumber.io/docs/) · [GitHub (`cucumber/cucumber-js`)](https://github.com/cucumber/cucumber-js)
- **Evidence basis:** **Documentation review + hands-on usage in [SourceSpec](sourcespec.md)**

## Overview

**Behavior-Driven Development (BDD)** specifies software from the outside in using concrete examples written in shared domain language. With Gherkin and tools like **Cucumber**, behaviors live in `.feature` files (`Feature` framed as a User Story `As a / I want / So that`, grouped by `Rule`, and specified via `Given / When / Then` `Scenario`s) wired through step definitions to automated checks against the application.

## Four Concerns Mapping

| Concern | Coverage | Notes |
| --- | --- | --- |
| **[1. Behavioral Truth](../02-Behavioral-Truth.md)** | **Primary (gold standard for user-facing behavior)** | Human-readable `.feature` files describe current user-facing capabilities, business rules, and edge cases with zero code identifiers in the `.feature` prose—while step definitions verify every scenario programmatically on each test run. |
| **[2. Implementation Truth](../03-Implementation-Truth.md)** | **Not directly addressed (bridges cleanly via tracing)** | Standard Cucumber treats the system under test as a black box and produces pass/fail results rather than a code map. However, instrumenting scenario runs (see below) provides a clean mechanical bridge into Implementation Truth. |
| **[3. Change Proposals](../04-Change-Proposals.md)** | **Strong conceptual fit** | Proposed behavioral changes naturally express as added, modified, retired, or preserved `Rule`s and `Scenario`s—kept in a temporary proposal until implemented so unbuilt scenarios do not break the current baseline. |
| **[4. Change Execution](../05-Change-Execution.md)** | **Verification backbone** | Agnostic to whether code is written by hand or by an agent; passing new and existing `.feature` scenarios at the exit gate verifies both delivery and non-regression. |

## Strengths & Trade-offs

- **Where it shines:** Solves the core Behavioral Truth dilemma—humans author and read clean domain prose (`Feature / Rule / Scenario`), while CI executes every scenario deterministically so spec drift fails the build instead of rotting silently like a hand-maintained `some_story.md`.
- **Where it stops or couples concerns:** Poorly written `.feature` files can leak UI implementation details ("When the user clicks `#submit-btn-2`") or suffer from brittle, feature-coupled step definitions; BDD also provides no code-navigation map on its own, and non-functional system invariants sometimes fit normative `SHALL` statements better than user-journey scenarios.
- **Complements well with:** Mechanical Implementation Truth tools ([SourceSpec](sourcespec.md), [Runtime Observation](runtime-observation.md)) that capture which functions, APIs, and database tables run during each scenario.

## Basis of This Assessment (Docs vs. Hands-On Testing)

- **Tested hands-on:** Implemented Gherkin `.feature` baselines (`Feature → Rule → Scenario`) with `@cucumber/cucumber` in [SourceSpec](sourcespec.md)'s full-stack `example-todo` app and CLI self-tests, replacing earlier passive Markdown Stories + YAML Requirements. Also validated a local prototype combining Cucumber step hooks with Node V8 coverage and SQLite authorizer hooks (clearing instrumentation right before `When` and snapshotting right after `When`) to auto-generate 4-layer `Scenario → UI → HTTP → Handler → SQLite` maps.
- **Not yet tested at larger scale:** Not yet benchmarked across multi-story evolution runs in [`benchmarks/mylibrary-spec`](../../benchmarks/mylibrary-spec/) or across multi-process browser-to-server deployments.
