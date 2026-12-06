# BMAD Method

Up: [Approaches](README.md)

- **Category:** Multi-Agent Spec & Persona Workflow
- **Links:** [GitHub (`bmad-code-org/BMAD-METHOD`)](https://github.com/bmad-code-org/BMAD-METHOD)
- **Evidence basis:** **Documentation & research review only** *(not installed or executed end-to-end)*

## Overview

The **BMAD Method** (*Breakthrough Method for Agile AI-Driven Development*) is an open-source multi-agent framework that mirrors a traditional Agile team using specialized LLM personas (Analyst, PM, Architect, Product Owner, Scrum Master, Developer, QA). It splits development into two heavy phases: **Agentic Planning** (generating a Project Brief, PRD, and Architecture doc up front) and **Context-Engineered Development** (sharding those planning docs into self-contained Story task files so coding agents run with bounded context).

## Four Concerns Mapping

| Concern | Coverage | Notes |
| --- | --- | --- |
| **[1. Behavioral Truth](../02-Behavioral-Truth.md)** | **Partial (upfront planning docs)** | Produces a comprehensive PRD and Epics during upfront planning, oriented primarily toward greenfield build-out rather than a single reconciled, executable current-state baseline after many post-v1 changes. |
| **[2. Implementation Truth](../03-Implementation-Truth.md)** | **Partial (prose `Architecture.md`)** | Authored top-down by the Architect persona as prose/diagrams; no mechanically extracted symbol catalog, schema inventory, or verified behavior-to-code map of the live codebase. |
| **[3. Change Proposals](../04-Change-Proposals.md)** | **Bundled into sharded Story tasks** | Rather than a lightweight behavioral delta, the Scrum Master persona shards PRD + Architecture context into detailed Story implementation files containing code-level instructions. |
| **[4. Change Execution](../05-Change-Execution.md)** | **Bundled persona pipeline** | Developer and QA personas execute and review sharded Story files step by step. While files are plain Markdown on disk, the workflow assumes following BMAD's persona handoff loop. |

## Strengths & Trade-offs

- **Where it shines:** Front-loading structured product and architecture questions prevents coding agents from inventing product requirements mid-flight, and sharding context keeps individual implementation prompts focused.
- **Where it stops or couples concerns:** High ceremony and steep learning curve; treats Requirements and Architecture like canonical phase-gate SDLC artifacts rather than programmatically maintained baselines; tightly couples proposing a change with sharding detailed implementation tasks for BMAD's execution loop.
- **Complements well with:** Teams wanting structured upfront product discovery on greenfield projects, provided post-v1 maintenance transitions into a living baseline rather than accumulating stale story shards.

## Basis of This Assessment (Docs vs. Hands-On Testing)

- **Based on documentation & secondary research:** Reviewed official `BMAD-METHOD` documentation, walkthroughs, and community reports (January and November 2026).
- **Not yet tested hands-on:** BMAD has **not** been installed or run on an application or [`benchmarks/`](../../benchmarks/) target here. Exact command layouts across newer BMAD versions and brownfield maintenance workflows were not audited firsthand.
