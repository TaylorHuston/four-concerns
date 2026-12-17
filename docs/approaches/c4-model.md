# C4 Model & Structurizr

[All approaches](README.md)

- **Category** · Architecture diagrams and models
- **Sources** · [C4 Model (`c4model.com`)](https://c4model.com) · [Structurizr (`structurizr.com`)](https://structurizr.com)
- **Evidence** · February and November 2026 review of C4, Structurizr and secondary engineering assessments.

Simon Brown’s C4 model organizes architecture at four levels. System context shows people and neighboring systems. Containers show applications and data stores. Components describe responsibilities inside a container. The code level can show individual classes or functions. A dynamic diagram can follow one interaction across them.

## How it fits

| Concern | Role | How it works |
| --- | --- | --- |
| [Behavioral Truth](../02-Behavioral-Truth.md) | Partial | Context and dynamic diagrams illustrate actors and selected flows. A flow rarely captures all the rules for a feature. |
| [Implementation Truth](../03-Implementation-Truth.md) | Partial | Container and component diagrams give a newcomer an overview of intended boundaries. |
| [Change Proposal](../04-Change-Proposals.md) | — | A diagram can help discuss a boundary change. The proposed behavior belongs in a separate record. |
| [Change Execution](../05-Change-Execution.md) | — | The team decides how to check and update diagrams when the system changes. |

## Strengths and limits

The Structurizr domain-specific language lets a reviewer compare model changes in version control. For a new developer, that overview can make it easier to decide which service to investigate first.

To check the code behind a diagram, compare its boundaries against package dependencies or follow references with [SCIP](scip.md). An unchanged diagram can conceal a new dependency.

## What remains untested

This project hasn’t maintained a Structurizr model through successive [benchmark](../../benchmarks/) changes or measured how much it helps a new developer.
