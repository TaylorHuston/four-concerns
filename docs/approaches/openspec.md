# OpenSpec

Up: [Approaches](README.md)

- **Category:** LLM Spec Workflow
- **Links:** [GitHub (`Fission-AI/OpenSpec`)](https://github.com/Fission-AI/OpenSpec)
- **Evidence basis:** **Benchmarked hands-on end-to-end** against [`benchmarks/mylibrary-spec`](../../benchmarks/mylibrary-spec/) (Rounds 1 and 2, Stories 01–09)

## Overview

**OpenSpec** is an open-source, file-based Spec-Driven Development framework created by Fission-AI, designed explicitly for brownfield modifications (`1 → n`) rather than only greenfield project generation (`0 → 1`). It separates current-state capability specifications (`openspec/specs/`) from temporary, isolated change folders (`openspec/changes/<name>/`), folding approved spec deltas back into the main capability specs once a change is finished.

## Four Concerns Mapping

| Concern | Coverage | Notes |
| --- | --- | --- |
| **[1. Behavioral Truth](../02-Behavioral-Truth.md)** | **Primary (prose Markdown)** | Capability-level Markdown specs under `openspec/specs/` serve as the current-state behavioral baseline, edited via merged deltas rather than left as frozen PRDs. Easy to skim as normative `SHALL` contracts, though stored as passive Markdown rather than directly executable `.feature` tests. |
| **[2. Implementation Truth](../03-Implementation-Truth.md)** | **Minimal (high-level prose + per-change `design.md`)** | Uses top-level project context and archived per-change `design.md` files capturing crisp point-in-time rationale ("why"), but does not build a living function, endpoint, or data-model graph. |
| **[3. Change Proposals](../04-Change-Proposals.md)** | **Primary (bundled with `design.md` & `tasks.md`)** | Isolates each proposed modification in `openspec/changes/<name>/` (`proposal.md`, `design.md`, spec deltas, and `tasks.md`), keeping work-in-flight separate from accepted specs. *(Directly inspired the temporary `Change` separation in [`sdd-skills`](sdd-skills.md).)* |
| **[4. Change Execution](../05-Change-Execution.md)** | **Guided apply + archive/merge loop** | Uses slash commands (`/opsx-propose`, apply, archive) across multiple coding harnesses to work through `tasks.md`, then merges spec deltas into `openspec/specs/` and archives the change folder. |

## Strengths & Trade-offs (Observed in Benchmarks)

- **Where it shines:**
  - **Low-friction guided flow:** Bundling proposal, design, spec deltas, and tasks with immediate handoff prompts made the workflow smooth to drive interactively.
  - **Readable specs & technical rationale:** Capability specs (`openspec/specs/`) were easy to skim as normative `SHALL` rules, and mandatory per-change `design.md` consistently captured technical rationale ("why") even on early stories.
- **Where it struggled in MyLibrary benchmarks:**
  - **Passive Markdown drift & zero browser verification:** Without executable `.feature` specs, OpenSpec relied purely on backend Vitest tests (`107`–`128` tests, **0 browser/UI tests**). In both Round 1 and Round 2, UI regressions slipped past its own test suite (such as restricting the shelf status dropdown on Story 07), and independent review caught stale early prose in `openspec/specs/` (e.g., lingering placeholder wording and benchmark section references).
  - **Highest token/cost overhead and lowest first-pass rate in Round 2:** On de-hinted behavioral stories (`gpt-6.2-sol` Medium, Stories 01–09), OpenSpec cost **`$8.96`** (`573` turns, `39.86M` cache read, `1.30M` uncached input)—**41% more expensive than standalone SDD (`$6.34`)** and **3.3× more expensive than unguided prompting (`$2.69`)**—while passing **5/9** stories on first pass (`4` UAT repairs across Stories 04 and 07–09) and asking PO clarifying questions on only **1/9** stories (vs. **9/9** for SDD).
  - **No mechanical Implementation Truth map:** Agents still searched files ad-hoc across changes because there is no extracted symbol or behavior-to-code graph.
- **Complements well with:** Mechanical code-mapping tools (such as [SourceSpec](sourcespec.md), [Serena](serena.md), or [SCIP](scip.md)) for Implementation Truth, and executable acceptance suites ([BDD](bdd-cucumber.md)) to verify specs against real UI/API boundaries.

## Basis of This Assessment (Docs vs. Hands-On Testing)

- **Benchmarked hands-on ([`benchmarks/mylibrary-spec/RESULTS.md`](../../benchmarks/mylibrary-spec/RESULTS.md)):**
  - **Round 1 (guided PRD, `openspec-sol62`, Stories 01–09):** Reached 46/46 UAT with 2 repairs (Story 01, Story 07), 128 backend-only Vitest tests (0 browser), and highest token/cost footprint among Round 1 arms.
  - **Round 2 (de-hinted behavioral PRD, `openspec-r2-sol62`, `gpt-6.2-sol` Medium, Stories 01–09):** Reached **46/46 UAT** after **4 repairs** (**5/9 first-pass**: S4, S7, S8, S9), **1/9 PO questions**, **107 Vitest tests (0 browser)**, **`$8.96`** (`573` turns / `119m 10s`), `3,648` prod LOC.
