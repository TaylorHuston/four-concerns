# OpenSpec

Up: [Approaches](README.md)

- **Category:** LLM Spec Workflow
- **Links:** [GitHub (`Fission-AI/OpenSpec`)](https://github.com/Fission-AI/OpenSpec)
- **Evidence basis:** **Documentation & research review only** *(not installed or executed end-to-end)*

## Overview

**OpenSpec** is an open-source, file-based Spec-Driven Development framework created by Fission-AI, designed explicitly for brownfield modifications (`1 → n`) rather than only greenfield project generation (`0 → 1`). It separates current-state capability specifications (`openspec/specs/`) from temporary, isolated change folders (`openspec/changes/<name>/`), folding approved spec deltas back into the main capability specs once a change is finished.

## Four Concerns Mapping

| Concern | Coverage | Notes |
| --- | --- | --- |
| **[1. Behavioral Truth](../02-Behavioral-Truth.md)** | **Primary (prose Markdown)** | Capability-level Markdown specs under `openspec/specs/` serve as the current-state behavioral baseline, edited via merged deltas rather than left as frozen PRDs. Stored as passive Markdown rather than directly executable `.feature` tests. |
| **[2. Implementation Truth](../03-Implementation-Truth.md)** | **Minimal (high-level prose)** | Uses a top-level `project.md` for stack and convention context; does not generate or verify a function-level catalog, contract map, or call graph. |
| **[3. Change Proposals](../04-Change-Proposals.md)** | **Primary** | Isolates each proposed modification in `openspec/changes/<name>/` (`proposal.md`, spec deltas, and `tasks.md`), keeping work-in-flight separate from accepted specs. *(Directly inspired the temporary `Change` separation in [`sdd-skills`](sdd-skills.md).)* |
| **[4. Change Execution](../05-Change-Execution.md)** | **Lightweight prompt + merge step** | Uses slash commands / `AGENTS.md` instructions across multiple coding harnesses to work through `tasks.md`, followed by an archive/merge step that reconciles the spec delta into `openspec/specs/`. |

## Strengths & Trade-offs

- **Where it shines:** Cleanly solves the "frozen PRD" problem with minimal setup—separating durable capability specs (`openspec/specs/`) from temporary change deltas (`openspec/changes/`) in plain files that work across different coding agents.
- **Where it stops or couples concerns:** Behavioral Truth remains passive Markdown (relying on agent/human discipline rather than executable scenario checks to catch behavioral drift), `tasks.md` bundles task checklists alongside the proposal folder, and there is no mechanical Implementation Truth map to locate affected code without agent search.
- **Complements well with:** Mechanical code-mapping or LSP tools (such as [SourceSpec](sourcespec.md), [Serena](serena.md), or [SCIP](scip.md)) to supply Implementation Truth, and executable acceptance suites ([BDD](bdd-cucumber.md)) to verify specs programmatically.

## Basis of This Assessment (Docs vs. Hands-On Testing)

- **Based on documentation & community research:** Reviewed repository documentation, workflow design, and secondary comparisons (January and November 2026). OpenSpec's `specs/` vs. `changes/` split was studied conceptually when redesigning [`sdd-skills`](sdd-skills.md).
- **Not yet tested hands-on:** OpenSpec has **not** been installed, adopted on an application, or run against [`benchmarks/`](../../benchmarks/). Current CLI ergonomics and delta-merge behavior on complex multi-capability edits have not been verified firsthand.
