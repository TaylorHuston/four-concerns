# Greptile

Up: [Approaches](README.md)

- **Category:** Hosted Codebase Graph & AI PR Review
- **Links:** [Website (`greptile.com`)](https://www.greptile.com)
- **Evidence basis:** **Documentation & secondary-article review only** *(not used or tested hands-on)*

## Overview

**Greptile** is a commercial AI code-intelligence API and pull-request review service that indexes repositories into a searchable graph of files, functions, classes, and cross-file relationships combined with semantic embeddings, using that index to answer codebase questions and flag cross-file bugs on pull requests.

## Four Concerns Mapping

| Concern | Coverage | Notes |
| --- | --- | --- |
| **[1. Behavioral Truth](../02-Behavioral-Truth.md)** | **Not addressed (inferred only)** | Infers intent from source code, comments, and PR history; maintains no authored or human-approved behavioral baseline. |
| **[2. Implementation Truth](../03-Implementation-Truth.md)** | **Partial (hosted codebase index)** | Maintains a hosted index of repository symbols and cross-file relationships for agent retrieval and Q&A. *(Exact internal graph construction and cross-boundary precision are proprietary and unverified here.)* |
| **[3. Change Proposals](../04-Change-Proposals.md)** | **Not addressed** | Can answer ad-hoc impact questions via chat/API, without structured pre-coding behavioral change proposals. |
| **[4. Change Execution](../05-Change-Execution.md)** | **Post-coding PR review gate** | Evaluates pull requests after code is written to catch regressions, missed callers, and broken assumptions across files. |

## Strengths & Trade-offs

- **Where it shines:** Zero-authoring post-coding safety net on pull requests, catching cross-file side effects that single-file diff reviewers miss without requiring developers to change how they write code.
- **Where it stops or couples concerns:** Hosted/proprietary black box; operates primarily *after* code is written rather than scoping changes up front; because it has no Behavioral Truth baseline, it cannot reliably distinguish an intentional product rule change from a bug unless explained in the PR description.
- **Complements well with:** Any Change Execution workflow as an automated PR review gate alongside deterministic tests and spec checks.

## Basis of This Assessment (Docs vs. Hands-On Testing)

- **Based on public docs & technical articles only:** Summarized from public product documentation and engineering writeups (reviewed November 2026). Greptile's exact internal graph semantics were not audited and should not be assumed equivalent to formal compiler/CPG data-flow analysis.
- **Not tested hands-on:** Greptile has **not** been connected to a repository or tested in this project.
