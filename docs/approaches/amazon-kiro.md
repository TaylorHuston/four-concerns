# Amazon Kiro

Up: [Approaches](README.md)

- **Category:** Spec-Driven AI IDE & Workflow
- **Links:** [Kiro Specs Docs](https://kiro.dev/docs/specs/) · [Community port (`gotalab/cc-sdd`)](https://github.com/gotalab/cc-sdd)
- **Evidence basis:** **Documentation review only** *(not installed or executed end-to-end)*

## Overview

**Amazon Kiro** is AWS's AI IDE built around structured per-feature specifications (`requirements.md`, `design.md`, and `tasks.md`), workspace-wide steering files (`.kiro/steering/`), and event-driven agent hooks. Kiro supports requirements-first, design-first, Quick Spec, and dedicated bugfix spec workflows, using EARS syntax (`WHEN ... THE SYSTEM SHALL ...`) to keep behavioral acceptance criteria structured. *(Community projects like `cc-sdd` adapt Kiro-style spec commands to other CLI agents as a separate implementation.)*

## Four Concerns Mapping

| Concern | Coverage | Notes |
| --- | --- | --- |
| **[1. Behavioral Truth](../02-Behavioral-Truth.md)** | **Partial (EARS `requirements.md`)** | Uses structured user stories + EARS (`WHEN / IF / THE SYSTEM SHALL`) statements per feature, and its bugfix workflow explicitly separates current, expected, and unchanged behavior. Stored as passive Markdown per feature rather than one unified executable baseline. |
| **[2. Implementation Truth](../03-Implementation-Truth.md)** | **Partial (steering + per-feature `design.md`)** | `.kiro/steering/structure.md` provides high-level repo orientation and `design.md` captures feature-level sequence diagrams and interfaces, without a mechanically extracted/verified codebase-wide symbol or schema map. |
| **[3. Change Proposals](../04-Change-Proposals.md)** | **Primary (coupled to `design.md` / `tasks.md`)** | Requirements-first and bugfix specs cleanly express desired behavioral outcomes and preserved behavior before coding starts, paired in the same feature folder with `design.md` and `tasks.md`. |
| **[4. Change Execution](../05-Change-Execution.md)** | **IDE-integrated task loop + hooks** | Executes discrete steps from `tasks.md` inside Kiro's agent environment, with file-save hooks capable of triggering test or doc checks. |

## Strengths & Trade-offs

- **Where it shines:** Using EARS syntax makes prose requirements much less ambiguous than freeform PRDs; dedicated bugfix specs (explicitly naming current broken behavior, expected behavior, and unchanged behavior) align closely with Four Concerns' preservation rules; hooks offer a practical trigger mechanism for keeping docs/tests in sync.
- **Where it stops or couples concerns:** Ties the primary workflow to a specific IDE (unless using third-party ports), keeps requirements as passive Markdown per feature folder rather than executable checks, and relies on prose steering/design docs rather than a deterministic Implementation Truth index.
- **Complements well with:** Deterministic schema/symbol extractors and executable acceptance runners wired into Kiro's save/completion hooks.

## Basis of This Assessment (Docs vs. Hands-On Testing)

- **Based on documentation review:** Directly read official Kiro Specs documentation (marked updated October 2026) during the November 2026 comparison review.
- **Not yet tested hands-on:** Neither Amazon Kiro nor the community `cc-sdd` port has been run on a project or [`benchmarks/`](../../benchmarks/) target here.
