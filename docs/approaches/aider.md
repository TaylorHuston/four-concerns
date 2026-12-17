# Aider (`RepoMap`)

[All approaches](README.md)

- **Category** · Terminal coding agent and repository map
- **Sources** · [Website (`aider.chat`)](https://aider.chat) · [GitHub (`Aider-AI/aider`)](https://github.com/Aider-AI/aider)
- **Evidence** · Documentation and source inspection of `aider/repomap.py`, `aider/coders/base_coder.py`, `aider/repo.py` and `aider/models.py`.

Aider lets a developer discuss and edit code from the terminal. Its `RepoMap` uses `tree-sitter` to extract definitions and references, then ranks them with PageRank. Files active in the conversation influence which symbols fit into the available token budget.

## How it fits

| Concern | Role | How it works |
| --- | --- | --- |
| [Behavioral Truth](../02-Behavioral-Truth.md) | — | The project supplies the accepted rules and examples. |
| [Implementation Truth](../03-Implementation-Truth.md) | Partial | The agent receives a selection of relevant symbols and references. The selection changes with the conversation. |
| [Change Proposal](../04-Change-Proposals.md) | — | A prompt can describe the desired change. Aider has no dedicated format for maintaining the proposal. |
| [Change Execution](../05-Change-Execution.md) | Primary | Architect and Editor modes can split reasoning from editing. The agent can apply edits, run lint and test commands, and integrate with Git. |

## Strengths and limits

Ranking gives the agent a starting point without indexing every symbol by hand. Syntax matching can miss type relationships. A useful reference in the prompt also says little about which browser action uses a database field.

Use [SDD Skills](sdd-skills.md) or [OpenSpec](openspec.md) to record the intended change. [SourceSpec](sourcespec.md) can help trace the relevant code. Aider can carry out the edits.

## What remains untested

The [MyLibrary benchmark](../../benchmarks/mylibrary-spec/) hasn’t compared Aider’s ranked context with targeted source search on the same change.
