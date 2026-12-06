# SCIP / LSIF

Up: [Approaches](README.md)

- **Category:** Compiler-Backed Code Intelligence Index
- **Links:** [GitHub (`sourcegraph/scip`)](https://github.com/sourcegraph/scip)
- **Evidence basis:** **Specification & documentation review only** *(earlier local graph spike stopped before SCIP indexing)*

## Overview

**SCIP** (*Sourcegraph Code Intelligence Protocol*, successor to JSON-based **LSIF**) is a portable Protobuf index format (`index.scip`) produced by compiler-backed language indexers (`scip-typescript`, `scip-python`, `scip-go`, `rust-analyzer`). It records exact symbol definitions, cross-file references, interface implementations, and type documentation using human-readable, globally unique symbol strings.

## Four Concerns Mapping

| Concern | Coverage | Notes |
| --- | --- | --- |
| **[1. Behavioral Truth](../02-Behavioral-Truth.md)** | **Not addressed** | Indexes source symbols and type relationships with no concept of user-facing behaviors. |
| **[2. Implementation Truth](../03-Implementation-Truth.md)** | **Primary (intra-language symbol & reference graph)** | Deterministic, compiler-verified definitions, references, and interface implementations across files and packages—avoiding both the ambiguity of lexical/regex search and the startup statefulness of a live LSP daemon. Stops at HTTP, RPC, queue, and SQL boundaries. |
| **[3. Change Proposals](../04-Change-Proposals.md)** | **Not addressed** | Supplies exact symbol reference data when scoping changes, paired with an external spec layer. |
| **[4. Change Execution](../05-Change-Execution.md)** | **Fast batch re-indexing** | Indexers can run in CI or locally after edits to refresh the symbol graph deterministically. |

## Strengths & Trade-offs

- **Where it shines:** Compiler-level accuracy (resolving overloaded names, imports, and interface implementations that trip up `tree-sitter` heuristics) serialized into one fast, portable file (`index.scip`) without keeping a language server running.
- **Where it stops or couples concerns:** Coverage depends on per-language SCIP indexers and clean project builds; static symbol references are not a complete runtime dependency graph and cannot see across HTTP endpoints, database tables, or environment-driven wiring; has no link to Behavioral Truth on its own.
- **Complements well with:** Cross-boundary and behavior-binding maps (such as [SourceSpec](sourcespec.md)): SCIP can supply automatic intra-language `fn ↔ fn` reference edges underneath curated or runtime-traced entry points.

## Basis of This Assessment (Docs vs. Hands-On Testing)

- **Based on specification & documentation review:** Studied the SCIP protocol, symbol format, and language-indexer ecosystem during July and November 2026 code-graph research.
- **Not yet tested hands-on:** An earlier July 2026 local code-graph spike was shelved during SQLite bootstrap before integrating `scip-typescript` or testing agent query usefulness on a real change.
