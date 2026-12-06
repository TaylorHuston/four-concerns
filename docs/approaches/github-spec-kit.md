# GitHub Spec Kit

Up: [Approaches](README.md)

- **Category:** LLM Spec Workflow
- **Links:** [GitHub (`github/spec-kit`)](https://github.com/github/spec-kit)
- **Evidence basis:** **Documentation review only** *(not installed or executed end-to-end)*

## Overview

**GitHub Spec Kit** (`Specify`) is GitHub's open-source toolkit for structured, spec-driven AI coding across multiple coding agents. It scaffolds numbered feature directories and branches with helper scripts, guiding work through sequential slash commands: `/speckit.specify` and `/speckit.clarify` (user outcomes and edge cases), `/speckit.plan` (tech stack and feature design), and `/speckit.tasks`, `/speckit.analyze`, and `/speckit.implement` (ordered task breakdown and agent execution).

## Four Concerns Mapping

| Concern | Coverage | Notes |
| --- | --- | --- |
| **[1. Behavioral Truth](../02-Behavioral-Truth.md)** | **Partial (per-feature specs)** | `/speckit.specify` captures clear user scenarios and acceptance criteria per feature, and Spec Kit's docs explicitly discuss historical, living, and reconciled spec strategies—though numbered per-feature folders do not automatically enforce one unified, code-free behavioral baseline as later features modify earlier ones. |
| **[2. Implementation Truth](../03-Implementation-Truth.md)** | **Partial (per-feature plans)** | `/speckit.plan` produces feature-scoped technical design docs; Spec Kit itself does not extract or check a repository-wide function, contract, or schema map. |
| **[3. Change Proposals](../04-Change-Proposals.md)** | **Primary (feature-scoped)** | `/speckit.specify` + `/speckit.clarify` focus cleanly on *what* is being built and surface ambiguities before `/speckit.plan` introduces technical architecture. Supports both greenfield and brownfield work. |
| **[4. Change Execution](../05-Change-Execution.md)** | **Bundled default pipeline** | `/speckit.tasks` and `/speckit.implement` decompose the plan into ordered tasks and execute them. Artifacts are plain Markdown so manual coding is possible, though post-change baseline reconciliation is not mechanically enforced. |

## Strengths & Trade-offs

- **Where it shines:** Explicit separation between `/specify` (what + clarification flags) and `/plan` (how) inside a feature cycle is cleaner than jumping straight into a single `PLAN.md`, and official guidance explicitly covers adopting Spec Kit on existing brownfield projects.
- **Where it stops or couples concerns:** Organizing specs as numbered per-feature directories risks the "10-Change Accretion" problem unless teams actively reconcile older feature specs; lacks a mechanical Implementation Truth map for discovering cross-cutting blast radius before `/plan`.
- **Complements well with:** Executable acceptance suites ([BDD](bdd-cucumber.md)) and mechanical code maps ([SourceSpec](sourcespec.md), [SCIP](scip.md), [Serena](serena.md)) so `/speckit.plan` does not rely on blind repo search.

## Basis of This Assessment (Docs vs. Hands-On Testing)

- **Based on documentation review:** Directly reviewed official `github/spec-kit` documentation (including its existing-projects adoption guide, persisting-specs guide, and project history) in November 2026.
- **Not yet tested hands-on:** No Spec Kit workflow has been executed on an application or [`benchmarks/`](../../benchmarks/) target yet.
