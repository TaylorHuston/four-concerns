# `ast-grep`

Up: [Approaches](README.md)

- **Category:** Structural AST Search, Linting, & Codemods
- **Links:** [Website (`ast-grep.github.io`)](https://ast-grep.github.io) · [GitHub (`ast-grep/ast-grep`)](https://github.com/ast-grep/ast-grep)
- **Evidence basis:** **Documentation review** *(not benchmarked as a standalone Four Concerns component)*

## Overview

**`ast-grep`** (`sg`) is a fast, Rust-based `tree-sitter` CLI and library that lets developers and coding agents search, lint, and rewrite code using structural AST pattern templates (such as `$OBJ.fetch($URL)` with relational rules like `inside` or `has`) instead of brittle regular expressions, with zero pre-indexing step.

## Four Concerns Mapping

| Concern | Coverage | Notes |
| --- | --- | --- |
| **[1. Behavioral Truth](../02-Behavioral-Truth.md)** | **Not addressed** | Operates purely on source syntax trees. |
| **[2. Implementation Truth](../03-Implementation-Truth.md)** | **Supporting discovery & lint tool** | Finds structural patterns (route registrations, SQL queries, API calls) accurately on the fly with zero index staleness, though it is file-local syntax matching rather than a persistent cross-file call graph or behavior map. |
| **[3. Change Proposals](../04-Change-Proposals.md)** | **Not addressed** | Useful during technical scoping to count or locate structural call sites. |
| **[4. Change Execution](../05-Change-Execution.md)** | **Deterministic codemods & architectural lints** | Applies safe multi-file syntactic refactors and enforces custom YAML lint rules (for example, banning direct DB imports in UI layers) at the exit gate. |

## Strengths & Trade-offs

- **Where it shines:** Instant execution with zero daemon or index maintenance, far more accurate than `grep`/regex on multi-line syntax, and great for enforcing custom architectural guardrails or running deterministic mechanical refactors instead of spending LLM tokens editing 40 files by hand.
- **Where it stops or couples concerns:** File-local syntax matching only—cannot resolve imported types, trace multi-hop call chains across modules, or connect code back to Behavioral Truth.
- **Complements well with:** Change Execution harnesses (for fast discovery and codemods) and Behavioral/Implementation Truth lint gates (enforcing structural boundaries in CI).

## Basis of This Assessment (Docs vs. Hands-On Testing)

- **Based on documentation review:** Reviewed `ast-grep` pattern syntax, rule configuration, and agent/MCP integrations during November 2026 tooling comparisons.
- **Not yet benchmarked here:** Not evaluated as a standalone workflow condition in [`benchmarks/`](../../benchmarks/).
