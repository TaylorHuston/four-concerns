# Story-Driven Development (`sdd-skills`)

Up: [Approaches](README.md)

- **Category:** LLM Spec & Skill Toolchain *(earlier attempt in this project; currently paused)*
- **Links:** [GitHub (`TaylorHuston/sdd-skills`)](https://github.com/TaylorHuston/sdd-skills) · [One-page overview](https://taylorhuston.me/sdd-skills/)
- **Evidence basis:** **Built & tested hands-on across multiple projects** *(currently paused)*

## Overview

`sdd-skills` is an earlier CLI and portable agent-skill suite built around **Story-Driven Development (SDD)**. Rather than treating User Stories as disposable sprint tickets, SDD keeps durable Markdown Epics and Stories (with Requirements and Scenarios) in the repository as a current-state behavioral baseline, paired with temporary `Change` folders for planning, implementing, reviewing, and reconciling updates across one or more Stories.

Work on `sdd-skills` is currently paused because using it across several applications exposed where one all-in-one spec workflow helps and where tighter separation of concerns is needed.

## Four Concerns Mapping

| Concern | Coverage | Notes |
| --- | --- | --- |
| **[1. Behavioral Truth](../02-Behavioral-Truth.md)** | **Primary (prose-based)** | Durable Markdown Epics and User Stories containing Requirements and `Given / When / Then` Scenarios. Readable to humans, though stored as passive custom Markdown rather than directly executable `.feature` files, and mixed with `implementedBy` / `verifiedBy` file pointers. |
| **[2. Implementation Truth](../03-Implementation-Truth.md)** | **Partial (manual pointers)** | Relies on `implementedBy` and `verifiedBy` file links maintained inside Story files. Helpful as a starting hint, not a mechanically extracted or verifiable map of functions, boundary contracts, data models, and tests. |
| **[3. Change Proposals](../04-Change-Proposals.md)** | **Primary (coupled to design/tasks)** | Temporary `Change` folders (`change.md`, `design.md`, `tasks.md`) capable of spanning multiple Stories. Cleanly separated temporary changes from durable Stories, while still bundling behavioral deltas together with technical design and task breakdowns. |
| **[4. Change Execution](../05-Change-Execution.md)** | **Primary (bundled default pipeline)** | Provides `/sdd-apply` composing implementation, `/sdd-review`, `/sdd-epic-update`, and `/sdd-commit`. Later iterations made Review and Epic Update independently callable so humans or external workflows could implement code and still reconcile Stories, though overall toolchain ceremony remained high. |

## What Worked & What Led to Pausing It

### What worked (carried forward into Four Concerns)

- **Outside-in, living User Stories.** Organizing Behavioral Truth around what a user wants to accomplish—and editing those Stories in place instead of letting closed tickets pile up—proved much easier for humans to read and reason about than module-by-module requirement lists.
- **Separating durable Stories from temporary Changes.** Early SDD tried implementing one Story file at a time, which broke down as soon as a real change touched three existing Stories at once. Introducing temporary `Change` records (influenced by OpenSpec) solved cross-Story changes cleanly.
- **Independently callable reconciliation.** Decoupling `/sdd-review` and `/sdd-epic-update` from `/sdd-apply` showed that baseline updates belong at the exit gate regardless of whether code was written by an autonomous skill loop or by hand.

### What caused friction (why it is paused)

- **Passive Markdown + manual code pointers drifted easily.** Keeping `implementedBy` and `verifiedBy` file lists inside Markdown Stories meant internal refactors dirtied behavioral specs, and accuracy depended on agent/human bookkeeping rather than executable `.feature` checks and mechanical code extraction.
- **File pointers were not enough for Implementation Truth.** Listing a few related files per Story did not stop agents from burning tokens searching across routes, schemas, and helpers to figure out true blast radius. Implementation Truth needed its own dedicated, mechanically maintained layer.
- **Too much bundled workflow machinery.** Packaging 18 skills, workspace/repo config schemas, Change state transitions, task ledgers, and review gates into one opinionated toolchain created friction whenever a task called for a simpler workflow or a different coding harness. Even after simplifying the skill set, maintaining the workflow machinery competed with building actual applications.

## Basis of This Assessment (Docs vs. Hands-On Testing)

- **Built & tested hands-on:** Observations above come directly from authoring `sdd-skills` and using it across multiple multi-week web application projects prior to defining the Four Concerns split.
- **Standardized benchmarks:** Not yet run against [`benchmarks/mylibrary-spec`](../../benchmarks/mylibrary-spec/).
