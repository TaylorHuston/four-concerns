# Approaches

Use the [Four Concerns](../01-Concept.md) to find gaps in a development workflow. Start with the job you need help with. Open a page for the evidence, limits and examples behind each assessment.

Read each column independently. The labels describe responsibilities.

- **Primary** · The approach directly handles this work.
- **Partial** · It covers part of the concern.
- **Supporting** · It helps someone else do the work.
- **Consumer** · It reads an existing record.
- **External** · The workflow explicitly leaves the job to the team or another tool.
- **—** · The approach has no direct role here.

## Workflows and techniques

| Approach | Evidence | [Behavior](../02-Behavioral-Truth.md) | [Implementation](../03-Implementation-Truth.md) | [Proposal](../04-Change-Proposals.md) | [Execution](../05-Change-Execution.md) |
| --- | --- | --- | --- | --- | --- |
| [SDD Skills](sdd-skills.md) | Benchmarked | Primary | External | Primary | Primary |
| [SourceSpec](sourcespec.md) | Benchmarked | Consumer | Primary | — | Supporting |
| [OpenSpec](openspec.md) | Benchmarked | Primary | Partial | Primary | Primary |
| [BMAD Method](bmad-method.md) | Docs review | Partial | Partial | Partial | Primary |
| [GitHub Spec Kit](github-spec-kit.md) | Docs review | Partial | Partial | Primary | Primary |
| [Amazon Kiro](amazon-kiro.md) | Docs review | Partial | Partial | Primary | Primary |
| [Aider](aider.md) | Source & docs | — | Partial | — | Primary |
| [Serena](serena.md) | Source & docs | — | Primary | — | Supporting |
| [Greptile](greptile.md) | Docs review | — | Partial | — | Supporting |
| [OpenWiki](openwiki.md) | Source & docs | — | Primary | — | Supporting |
| [C4 and Structurizr](c4-model.md) | Docs review | Partial | Partial | — | — |
| [Code property graphs](code-property-graphs.md) | Docs review | — | Primary | — | Supporting |
| [CodeQL](codeql.md) | Docs review | — | Primary | — | Supporting |
| [SCIP](scip.md) | Docs review | — | Primary | — | Supporting |
| [`ast-grep`](ast-grep.md) | Docs review | — | Partial | — | Supporting |
| [Behavior-driven development](bdd-cucumber.md) | Benchmarked | Primary | — | Supporting | Supporting |
| [Runtime observation](runtime-observation.md) | Benchmarked | — | Supporting | Supporting | Supporting |

A primary role says what the tool is for. It doesn’t imply complete coverage. For instance, a compiler index can answer detailed questions about symbol references while leaving a browser request’s destination unresolved.

## How to read the evidence

The [MyLibrary benchmark](../../benchmarks/mylibrary-spec/SUMMARY.md) includes runs with SDD Skills, SourceSpec and OpenSpec. It also gives examples of executable scenarios and runtime observation. Each run combines a particular agent, workflow, test setup and application. A result for that combination doesn’t predict what every team will see.

Other pages draw on source inspection or documentation. Each identifies the basis of the assessment and what remains untested. The [template](_template.md) explains how to add a comparison.

## Where everyday documents fit

A project may already answer part of a question in a document it maintains for another purpose.

| Artifact | What it helps you find | What you still need to check |
| --- | --- | --- |
| Product requirements and briefs | Who needs the product and what the team proposed | Which rules still apply after later releases |
| Decision records and design proposals | Why the team chose one approach over another | Where the implementation lives today |
| Architecture diagrams | Services, boundaries and selected interactions | The code and tests behind a particular interaction |
| API contracts and database schemas | Public operations, payload shapes and storage constraints | Which business rules use those fields and which clients depend on them |
| Tickets, pull requests and commits | What changed at a point in time | How those changes combine into the current behavior |
| `AGENTS.md`, `CLAUDE.md` and repository guides | How to work in a project and run its checks | The specific behavior a change must preserve |
| Comments and docstrings | Local assumptions and reasons for surprising code | The complete path across modules or services |
