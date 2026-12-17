# 03 — Implementation Truth

## What It Is

**Implementation Truth** is a navigable, verifiable map of how the software actually works: its functions, modules, boundary contracts (HTTP, RPC, events), data models, automated tests, and the bidirectional links tying those pieces back to [Behavioral Truth](02-Behavioral-Truth.md).

Where Behavioral Truth optimizes for human judgment, Implementation Truth optimizes for **fast, high-precision navigation and blast-radius discovery** by both engineers and coding agents. Without a map, humans lose hours mentally tracing execution across files, and coding agents burn millions of tokens grepping the repository from scratch on every session.

Implementation Truth is an index and structural map, not a second copy of the source code and not proof on its own that the implementation is bug-free.

## Common Approaches & Where They Fall Short

Existing ways to map a codebase include architecture diagrams (such as C4), compiled code wikis, Language Server Protocols (LSP) and compiler indexes (SCIP), static Code Property Graphs, and runtime traces. While they are helpful, giving you some guidance once you know where in the codebase to start from, three recurring limitations keep any single one of those from solving the whole problem alone:

1. **Not mapped back to user behaviors.** Knowing that `Function A` calls `Function B` does not tell you which user-facing capability breaks if `Function B` changes, or where to start looking when a user reports a broken workflow.
2. **Manual upkeep rots quickly.** Hand-drawn diagrams and hand-written `architecture.md` files are better than nothing on day one, yet anything maintained purely by human discipline starts drifting as soon as the next pull request lands. Programmatically extracted and deterministically verified code maps should always be strongly preferred over passive prose.
3. **Cross-boundary blind spots.** A codebase looks like a graph of functions on the surface, but real behavior crosses boundaries that static single-language tools cannot easily see across. An LSP or AST parser is great at tracing calls inside one language; it is much worse at seeing that a frontend button triggers an HTTP endpoint, which updates a database column, which changes the behavior of a downstream background job. Configuration, database state, external services, and concurrency all shape what actually runs.

### Combining Static Extraction, Semantic Glue, and Runtime Tracing

Static analysis and runtime observation answer complementary questions. Static extraction shows structural definitions and possible relationships; traces, logs, and per-test coverage show what actually ran under specific inputs. Neither view is complete by itself: a runtime trace does not prove an unobserved path is impossible, and executing a line of code does not prove its output is right.

A practical Implementation Truth layer combines:

- **Derived, auto-refreshing local graphs** extracted mechanically from compilers, ASTs, schemas, Gherkin parsers, and test runners into a gitignored local cache—avoiding the diff noise and ID-reconciliation churn of committing generated YAML inventories into Git.
- **Explicit edge provenance & hub summarization** so every link states how it was derived (static AST, static HTTP, Gherkin match, or observed runtime HTTP) and high-fan-out hub endpoints do not drown out specific blast-radius paths.
- **Runtime-assisted behavior linking** where practical—for example, recording per-scenario HTTP requests during browser BDD runs so `Behavior → Endpoint → Function → Table` links are captured mechanically across network boundaries instead of typed by hand.

Implementation Truth is also **scale-proportional**: on a small codebase (~2–3k LOC), direct file inspection paired with executable BDD tests is often cheaper than running an indexer on every trivial edit. Mechanical graph and impact queries earn their keep as shared tables, route handlers, and cross-feature invariants grow.

---

## Evaluating Solutions

### Requirements & Litmus Tests

| Requirement | Litmus Test & Pass Criteria |
| --- | --- |
| **Bidirectional Traversability:** Supports top-down lookup (`behaviorId → entry points, domain logic, data models, tests`) and bottom-up blast radius (`changed symbol/column/schema → callers, tests, affected behaviorIds`). | **Bug Localization Hop Test:** Starting only from a user bug report and a Behavioral Truth ID, locate the exact handler, persistence logic, data model, and verifying test in **1 lookup (0 blind repo-wide greps)**. |
| **Cross-Boundary Awareness:** Bridges serialization and layer boundaries where static import graphs stop (frontend call ↔ HTTP/RPC contract ↔ handler ↔ persistence schema). | **Cross-Boundary Rename Test:** Rename or change the type of a persisted field; Implementation Truth identifies every layer where that field appears (database schema, backend model, API contract, client type). |
| **Fail-Closed Referential Integrity:** Every mapped symbol, contract, schema, test, and behavior link is deterministically verified against the current repository. | **Deleted/Renamed Symbol Test:** Rename an internal function or test without updating the map. The integrity check catches the broken reference with exact ID and location (**target: `100%` catch rate**). |
| **Derived Local Index, Zero Catalog Churn:** Everything compilers, ASTs, test runners, or schemas know deterministically is extracted into an auto-refreshing local cache rather than hand-typed or committed as noisy generated YAML. | **Zero-Reconciliation-Churn Test:** Rename or move 20 internal functions or test steps. The derived index refreshes automatically with **0 lines of committed catalog diff** and **0 manual ID remaps**. |
| **Public-Surface Completeness Guardrail:** Detects newly added external boundaries or tests that have not yet been connected to the map. | **Unmapped Public Surface Test:** Add a new public route, operation, table, or end-to-end test; the check flags it as unmapped until connected or explicitly scoped out. |
| **Epistemic Honesty & Context Efficiency:** Distinguishes verified mechanical facts, curated links, and unmapped gaps; surfaces the 3–5 relevant files/ranges rather than forcing 50-file reads. | **False-Confidence Test:** When an indirect consumer (dynamic dispatch, external webhook, unindexed client) is outside the map, Implementation Truth makes that boundary explicit instead of claiming complete call-graph coverage. |

### Core Query & Verification Capabilities

Any Implementation Truth setup—whether one tool or several composed together—should be able to answer four questions:

1. **Inventory Resolution:** What implementation nodes (functions, modules, external operations, data models, tests) exist, and where do they live in the repo?
2. **Top-Down Trace (`behaviorId → implementation`):** Given a behavior ID from Behavioral Truth, which operations, functions, data models, and tests implement and verify it—and how was that link established (explicit map, static call graph, runtime trace, or hybrid)?
3. **Bottom-Up Impact (`changed files/nodes → blast radius`):** Given a set of modified files or symbols, which behavior IDs, operations, data models, and tests are affected, and which touched files are unmapped?
4. **Integrity Check:** After refreshing mechanical inventories, are there any broken references, unmapped public surfaces, or out-of-date catalogs?

### Composable Implementation Families

Because no single static or dynamic technique sees across every boundary, Implementation Truth works best as a composable layer:

| Implementation Family | Examples | How It Contributes | Best Role in the Stack |
| --- | --- | --- | --- |
| **Derived Behavior ↔ Code Graph (Local Cache)** | AST/schema/Gherkin extractors + optional runtime HTTP bridge | Mechanically builds a gitignored local graph connecting `.feature` rules, tests, HTTP routes, functions, and tables with explicit provenance and hub summarization. | **Zero-churn local index** for bidirectional `inspect` and reverse `impact` queries without committed catalog diffs. |
| **Live Compiler / LSP / SCIP Graph** | SCIP / Sourcegraph, LSP servers, Tree-sitter | Queries intra-language call chains and type references on demand. | **Automatic intra-language call-edge provider** so internal helpers do not need manual listing. |
| **Runtime Trace / Per-Test Coverage** | Per-scenario coverage snapshots, OpenTelemetry spans, AppMap | Records which functions, endpoints, and queries execute during a scenario's action and verification phases. | **Automatic behavior-to-code discovery & verification**, catching dynamic dispatch and proving exercised paths. |
| **Architectural / Module Boundary Graph** | Monorepo package graphs (Nx, Turborepo), C4/Structurizr, dependency linters | Maps coarse package and service dependencies. | **Coarse-grained starting layer** for large monorepos before fine-grained maps exist. |
