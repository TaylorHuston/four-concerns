# BMAD Method

[All approaches](README.md)

- **Category** · Planning and delivery with specialized agent roles
- **Sources** · [GitHub (`bmad-code-org/BMAD-METHOD`)](https://github.com/bmad-code-org/BMAD-METHOD)
- **Evidence** · January and November 2026 review of official documentation, walkthroughs and community reports. No hands-on run.

The BMAD workflow reviewed here assigns planning, architecture, development and quality assurance to different agent roles. The team develops a project brief, product requirements and an architecture document. It then splits that material into stories for implementation.

## How it fits

| Concern | Role | How it works |
| --- | --- | --- |
| [Behavioral Truth](../02-Behavioral-Truth.md) | Partial | Requirements and epics capture intended capabilities during planning. Maintaining current rules across releases needs a separate review. |
| [Implementation Truth](../03-Implementation-Truth.md) | Partial | The architecture document explains intended boundaries and major design choices. |
| [Change Proposal](../04-Change-Proposals.md) | Partial | Story files combine the requested outcome with implementation context from earlier planning. |
| [Change Execution](../05-Change-Execution.md) | Primary | Developer and quality assurance roles implement and review individual stories. |

## Strengths and limits

Giving each story relevant design context can reduce the material an agent has to read. It also gives the reviewer more to reconcile when a later decision changes an earlier story.

For a project that already exists, check how the chosen workflow distinguishes old behavior from a new request before adopting its planning stages.

## What remains untested

The project hasn’t run BMAD against [MyLibrary](../../benchmarks/mylibrary-spec/). The review didn’t verify command layouts across versions or compare maintenance workflows on an existing application.
