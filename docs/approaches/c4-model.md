# C4 Model & Structurizr

Up: [Approaches](README.md)

- **Category:** Hierarchical Architecture Modeling & Diagrams-as-Code
- **Links:** [C4 Model (`c4model.com`)](https://c4model.com) · [Structurizr (`structurizr.com`)](https://structurizr.com)
- **Evidence basis:** **Documentation & research review only** *(not maintained via Structurizr on project apps)*

## Overview

The **C4 Model** (created by Simon Brown) organizes software architecture diagrams into four zoom levels—**System Context**, **Container** (deployable units like web apps, APIs, databases), **Component** (major logical modules inside a container), and **Code** (classes/functions, usually omitted unless auto-generated)—supplemented by **Dynamic Diagrams** for scenario walkthroughs and often authored as text in **Structurizr DSL**, Mermaid, or PlantUML.

## Four Concerns Mapping

| Concern | Coverage | Notes |
| --- | --- | --- |
| **[1. Behavioral Truth](../02-Behavioral-Truth.md)** | **Minimal (high-level visual context)** | Level 1 (System Context) and Dynamic Diagrams illustrate external actors and selected user flows, not a comprehensive or verifiable behavioral inventory. |
| **[2. Implementation Truth](../03-Implementation-Truth.md)** | **Partial (high-level logical topology)** | Strong human-friendly map at the Container and Component levels (`Level 2–3`). However, Structurizr DSL models *intended* boundaries authored by humans rather than mechanically extracted code reality, and stops above the function/schema/test granularity needed for exact blast-radius lookup. |
| **[3. Change Proposals](../04-Change-Proposals.md)** | **Not addressed** | Useful visual aid during architecture discussions, not a behavioral delta format. |
| **[4. Change Execution](../05-Change-Execution.md)** | **Not addressed** | Diagrams require manual or custom CI updates after structural changes land. |

## Strengths & Trade-offs

- **Where it shines:** Clear, shared visual vocabulary for onboarding humans quickly onto system boundaries (`Context → Container`) without heavyweight UML ceremony, and text-based DSLs keep diagrams diffable in Git.
- **Where it stops or couples concerns:** Even diagrams-as-code drift silently from actual source code unless verified against an extracted dependency graph; deliberately omits Level 4 (`Code`) in practice because hand-maintaining function-level diagrams does not scale.
- **Complements well with:** Mechanical Implementation Truth tools ([SourceSpec](sourcespec.md), [SCIP](scip.md))—use C4 for coarse `Context / Container` orientation and mechanical extractors for `Component / Function / Schema / Test` truth.

## Basis of This Assessment (Docs vs. Hands-On Testing)

- **Based on documentation & literature review:** Reviewed official C4 Model and Structurizr documentation and secondary engineering assessments (February and November 2026).
- **Not tested hands-on as an active repo baseline:** Structurizr DSL has **not** been maintained across iterative changes on an application or [`benchmarks/`](../../benchmarks/) target here.
