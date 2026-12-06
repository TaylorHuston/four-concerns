# Aider (`RepoMap`)

Up: [Approaches](README.md)

- **Category:** Terminal Coding Agent & Dynamic AST Map
- **Links:** [Website (`aider.chat`)](https://aider.chat) · [GitHub (`Aider-AI/aider`)](https://github.com/Aider-AI/aider)
- **Evidence basis:** **Documentation & source inspection** *(inspected `repomap.py` / `base_coder.py`; not run against [`benchmarks/`](../../benchmarks/))*

## Overview

**Aider** is an open-source terminal pair-programming agent notable in the Four Concerns context for **`RepoMap`**: an on-the-fly repository map that parses source files with `tree-sitter`, builds a file-and-symbol reference graph, and uses PageRank (weighted toward files active in the current chat) to pack the highest-signal symbol signatures and call sites into a fixed token budget.

## Four Concerns Mapping

| Concern | Coverage | Notes |
| --- | --- | --- |
| **[1. Behavioral Truth](../02-Behavioral-Truth.md)** | **Not addressed** | Maintains no behavioral specification, user stories, or product invariants. |
| **[2. Implementation Truth](../03-Implementation-Truth.md)** | **Partial (ephemeral AST neighborhood)** | `RepoMap` extracts symbol definitions and references mechanically with zero manual upkeep, giving the LLM structural awareness across files. However, it is a prompt-time ranking heuristic—not a committed, queryable map of cross-layer boundaries (HTTP ↔ DB ↔ UI) or behavior-to-code links. |
| **[3. Change Proposals](../04-Change-Proposals.md)** | **Not addressed** | Works directly from interactive chat prompts (or optional Architect-mode reasoning) without persistent behavioral change proposals. |
| **[4. Change Execution](../05-Change-Execution.md)** | **Primary** | Mature execution harness featuring Architect/Editor model splits, model-tuned edit formats (whole-file, search/replace, unified diff), automatic lint/test repair loops, and Git commit integration. |

## Strengths & Trade-offs

- **Where it shines:** Zero-ceremony, zero-maintenance structural context (`RepoMap`) that scales cleanly to a fixed token budget without requiring users to configure language servers or maintain YAML catalogs, paired with battle-tested edit/lint/test/Git orchestration.
- **Where it stops or couples concerns:** Purely syntactic `tree-sitter` matching lacks compiler type resolution and cannot bridge HTTP/RPC/database boundaries; provides no Behavioral Truth or Change Proposal layer, so Aider cannot tell whether existing code behavior is an intentional product rule or a bug unless paired with external specs.
- **Complements well with:** An external Behavioral Truth + Change Proposal workflow ([BDD](bdd-cucumber.md), [OpenSpec](openspec.md), [SourceSpec](sourcespec.md)), using Aider strictly as the Change Execution harness.

## Basis of This Assessment (Docs vs. Hands-On Testing)

- **Based on documentation & source inspection:** Inspected Aider's public documentation and a local source checkout (`aider/repomap.py`, `aider/coders/base_coder.py`, `aider/repo.py`, `aider/models.py`) to study how `RepoMap` ranks symbols and coordinates edit/lint/test loops.
- **Not yet tested hands-on in this workspace's benchmarks:** Aider has **not** been run against [`benchmarks/mylibrary-spec`](../../benchmarks/mylibrary-spec/) yet.
