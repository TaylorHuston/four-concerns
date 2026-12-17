# GitHub Spec Kit

[All approaches](README.md)

- **Category** · Specification workflow for coding agents
- **Sources** · [GitHub (`github/spec-kit`)](https://github.com/github/spec-kit)
- **Evidence** · November 2026 documentation review covering existing projects, spec persistence and project history.

GitHub Spec Kit scaffolds feature directories and branches. A developer can clarify the outcome before choosing a technical design, then ask the agent to split that design into tasks.

## How it fits

| Concern | Role | How it works |
| --- | --- | --- |
| [Behavioral Truth](../02-Behavioral-Truth.md) | Partial | Feature specs contain scenarios and acceptance criteria. The documentation discusses historical, living and reconciled spec strategies. |
| [Implementation Truth](../03-Implementation-Truth.md) | Partial | `/speckit.plan` records a technical design for the feature. Exploring current code across features requires other tools. |
| [Change Proposal](../04-Change-Proposals.md) | Primary | `/speckit.specify` and `/speckit.clarify` give the team a chance to resolve user-facing questions before planning. |
| [Change Execution](../05-Change-Execution.md) | Primary | `/speckit.tasks`, `/speckit.analyze` and `/speckit.implement` support task breakdown, review and implementation. |

## Strengths and limits

The separation between specifying and planning lets a reviewer focus on the intended behavior first. Numbered feature directories also preserve a useful history of decisions.

When the tenth feature changes the first, decide where a reader should look for the current rule. [Executable examples](bdd-cucumber.md) can check it, and a code map can help find affected paths.

## What remains untested

This project hasn’t run Spec Kit against [MyLibrary](../../benchmarks/mylibrary-spec/) or compared its documented strategies for keeping existing specifications current.
