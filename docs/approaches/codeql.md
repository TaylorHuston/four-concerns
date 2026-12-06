# CodeQL

Up: [Approaches](README.md)

- **Category:** Relational Semantic Code Database & Query Engine
- **Links:** [CodeQL (`codeql.github.com`)](https://codeql.github.com) · [GitHub (`github/codeql`)](https://github.com/github/codeql)
- **Evidence basis:** **Documentation review only** *(not evaluated hands-on as a codebase-navigation index)*

## Overview

**CodeQL** (developed by Semmle, now part of GitHub) extracts a codebase during build or parsing into a relational snapshot database containing AST nodes, type hierarchies, call graphs, control flow, and local/global data flow, queried with an object-oriented logic programming language (`QL`).

## Four Concerns Mapping

| Concern | Coverage | Notes |
| --- | --- | --- |
| **[1. Behavioral Truth](../02-Behavioral-Truth.md)** | **Not addressed** | Models code semantics and security invariants, not user-facing stories or product behavior. |
| **[2. Implementation Truth](../03-Implementation-Truth.md)** | **Primary (deep static semantic database)** | Provides compiler-grade type hierarchy, call-graph, and taint/data-flow queries across a repository, within the coverage of its language extractors and framework models. |
| **[3. Change Proposals](../04-Change-Proposals.md)** | **Not addressed** | Can answer custom impact queries if authored in QL, without any product-change proposal model. |
| **[4. Change Execution](../05-Change-Execution.md)** | **CI / PR verification gate** | Widely used in CI to enforce structural rules and catch security/data-flow regressions after code changes are written. |

## Strengths & Trade-offs

- **Where it shines:** Expressive logic queries over compiler-accurate types, call graphs, and multi-hop data flow, backed by mature extractors for mainstream languages.
- **Where it stops or couples concerns:** Database extraction is slow for rapid inner-loop agent edits, writing custom `QL` queries has a steep learning curve, licensing restricts certain commercial uses outside GitHub, and cross-service/database hops still require custom framework modeling.
- **Complements well with:** CI security and architectural invariant gates during Change Execution, while lighter tools ([SCIP](scip.md), [Serena](serena.md), [SourceSpec](sourcespec.md)) handle fast inner-loop navigation.

## Basis of This Assessment (Docs vs. Hands-On Testing)

- **Based on documentation review:** Evaluated conceptually from CodeQL documentation and static-analysis comparisons (November 2026).
- **Not tested hands-on for agent navigation:** No custom CodeQL databases or `QL` blast-radius queries have been built or tested on [`benchmarks/`](../../benchmarks/) targets here.
