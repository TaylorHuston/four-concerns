# Code Property Graphs (Joern)

[All approaches](README.md)

- **Category** · Static program analysis
- **Sources** · [Joern (`joern.io`)](https://joern.io) · [GitHub (`joernio/joern`)](https://github.com/joernio/joern)
- **Evidence** · September to November 2026 review of Joern documentation, code property graph literature and research on code graphs for language models.

A code property graph combines an abstract syntax tree, a control flow graph and a program dependence graph. A tool such as Joern lets a developer query how statements, branches and data dependencies relate to one another.

## How it fits

| Concern | Role | How it works |
| --- | --- | --- |
| [Behavioral Truth](../02-Behavioral-Truth.md) | — | The graph describes source relationships. Product intent comes from elsewhere. |
| [Implementation Truth](../03-Implementation-Truth.md) | Primary | Follow calls, branch conditions and modeled data dependencies within the coverage of the language frontend. |
| [Change Proposal](../04-Change-Proposals.md) | — | A developer can investigate a proposed change using reachability queries. |
| [Change Execution](../05-Change-Execution.md) | Supporting | After an edit, rerun a structural check to see whether a relevant path changed. |

## Strengths and limits

When a reference list is too broad, data flow can help distinguish functions that use a value from functions that only pass it along. This requires a suitable language frontend and familiarity with Joern’s query language.

Dynamic dispatch, service calls and database operations can interrupt the modeled path. Compare specific cases with [runtime observations](runtime-observation.md).

## What remains untested

This project hasn’t run Joern against the [benchmark](../../benchmarks/). Setup cost and the accuracy of cross-module results remain unmeasured.
