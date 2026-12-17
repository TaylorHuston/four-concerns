# Amazon Kiro

[All approaches](README.md)

- **Category** · Specification workflow in an IDE
- **Sources** · [Kiro Specs Docs](https://kiro.dev/docs/specs/) · [Community port (`gotalab/cc-sdd`)](https://github.com/gotalab/cc-sdd)
- **Evidence** · November 2026 review of the Kiro Specs documentation, marked updated October 2026. No hands-on run.

Kiro organizes feature work around `requirements.md`, `design.md` and `tasks.md`. Its requirements-first, design-first, Quick Spec and bugfix workflows give teams several places to start. The community `cc-sdd` project adapts parts of this approach to other coding agents.

## How it fits

| Concern | Role | How it works |
| --- | --- | --- |
| [Behavioral Truth](../02-Behavioral-Truth.md) | Partial | User stories and structured requirements describe individual features. Bugfix specs distinguish observed, expected and unchanged behavior. |
| [Implementation Truth](../03-Implementation-Truth.md) | Partial | Steering files in `.kiro/steering/` and per-feature designs explain intended structure and interfaces. |
| [Change Proposal](../04-Change-Proposals.md) | Primary | Requirements can specify the trigger and expected outcome before a developer plans the implementation. |
| [Change Execution](../05-Change-Execution.md) | Primary | The agent works through tasks in the IDE. Hooks can trigger checks when files change. |

## Strengths and limits

The bugfix format gives a reviewer a place to ask which existing behavior must survive a fix. The Easy Approach to Requirements Syntax (EARS) gives conditions and responses a predictable structure.

A series of feature folders still needs a way to keep earlier rules current. A team could use hooks to run acceptance tests and refresh a code index after edits.

## What remains untested

Neither Kiro nor the community port has been through the [MyLibrary benchmark](../../benchmarks/mylibrary-spec/). How well the two workflows preserve earlier requirements across changes remains open.
