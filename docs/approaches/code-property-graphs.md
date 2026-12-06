# Code Property Graphs (Joern)

Up: [Approaches](README.md)

- **Category:** Static Program Analysis Graph
- **Links:** [Joern (`joern.io`)](https://joern.io) · [GitHub (`joernio/joern`)](https://github.com/joernio/joern)
- **Evidence basis:** **Documentation & literature review only** *(not installed or executed on project apps)*

## Overview

A **Code Property Graph (CPG)**—popularized by **Joern** for security and vulnerability research—merges three classic compiler representations into one queryable property graph: the **Abstract Syntax Tree (AST)**, **Control Flow Graph (CFG)**, and **Program Dependence Graph (PDG)**. Functions, statements, variables, and call sites become nodes connected by syntax, control-flow, and data-dependency edges.

## Four Concerns Mapping

| Concern | Coverage | Notes |
| --- | --- | --- |
| **[1. Behavioral Truth](../02-Behavioral-Truth.md)** | **Not addressed** | Extracted purely from source code with no concept of user-facing outcomes or intended business rules. |
| **[2. Implementation Truth](../03-Implementation-Truth.md)** | **Primary (intra-language control & data flow)** | Mechanically builds a deep graph of syntax, call chains, branching paths, and data dependencies across files. Coverage and precision depend on each language frontend and still stop at unmodeled HTTP, RPC, or SQL boundaries. |
| **[3. Change Proposals](../04-Change-Proposals.md)** | **Not addressed** | Can answer upstream/downstream reachability queries during scoping, paired with an external behavioral proposal layer. |
| **[4. Change Execution](../05-Change-Execution.md)** | **Optional post-edit analysis** | Can run structural or taint/reachability checks after edits; does not perform code changes or spec reconciliation. |

## Strengths & Trade-offs

- **Where it shines:** Goes deeper than AST-only or symbol-reference indexes by capturing actual control-flow and data-flow dependencies (for example, tracing how a value flows through transformations to a sink).
- **Where it stops or couples concerns:** Heavy setup and query learning curve (Scala-based Joern DSL) compared to lightweight AST/LSP tools; static analysis over- or under-approximates dynamic dispatch and cross-service HTTP/database boundaries; has zero awareness of Behavioral Truth.
- **Complements well with:** High-assurance codebases needing deep static data-flow reachability underneath a separate Behavioral Truth and cross-boundary contract map.

## Basis of This Assessment (Docs vs. Hands-On Testing)

- **Based on documentation & academic/industry literature:** Reviewed CPG papers, Joern documentation, and recent LLM + code-graph research while exploring Implementation Truth designs (September–November 2026).
- **Not tested hands-on:** Joern has **not** been installed or run against an application or [`benchmarks/`](../../benchmarks/) target in this project.
