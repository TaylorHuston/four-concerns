# Story-Driven Development (SDD Skills)

[All approaches](README.md)

- **Category** · Agent skills for discovery, behavior-driven development and review
- **Sources** · [Repository](https://github.com/TaylorHuston/sdd-skills) · [Worked example](https://taylorhuston.me/sdd-skills/)
- **Evidence** · Hands-on development and [MyLibrary runs](https://github.com/TaylorHuston/four-concerns/blob/c92dcdb498431ea0ceedf210020e2454f4a37551/benchmarks/mylibrary-spec/RESULTS.md?plain=1#L574-L581) with revision `a9f75b3`. The package described below is `0.14.0`.

SDD Skills helps a team agree on a change, turn examples into executable checks and review the final diff. The package contains nine Markdown skills. Install them with `npx skills add TaylorHuston/sdd-skills` or copy them into `.agents/skills/`. A standalone repository needs no configuration. The optional `.sdd/ideas.yaml` map connects private planning or multiple repositories.

## How it fits

| Concern | Role | How it works |
| --- | --- | --- |
| [Behavioral Truth](../02-Behavioral-Truth.md) | Primary | `sdd-behavior` uses a user story, explicit rules and independently runnable scenarios in `features/*.feature`. The project supplies the runner and step definitions. |
| [Implementation Truth](../03-Implementation-Truth.md) | External | Read the code and tests directly or use an index such as [SourceSpec](sourcespec.md), [Serena](serena.md) or [SCIP](scip.md). `sdd-adr` records lasting decisions. |
| [Change Proposal](../04-Change-Proposals.md) | Primary | `sdd-change` records old and new rules, examples, promises to preserve and unanswered questions. Use `sdd-reconcile` to resolve uncertain existing behavior. |
| [Change Execution](../05-Change-Execution.md) | Primary | `sdd-implementation` offers an optional risk assessment. `sdd-close` directs the agent to review existing checks, verify the final candidate and archive the change. |

The three optional discovery skills, `sdd-idea-brief`, `sdd-explore` and `sdd-prd`, keep product planning separate from accepted behavior.

## Strengths and limits

A reviewer can see the rule change before reading the code. In the reread example, the proposal can distinguish a correction from a new attempt before the team chooses a storage design.

The skills give instructions to an agent. A reviewer still has to judge whether a changed assertion weakens a guarantee. Running a real browser suite also adds setup and verification time.

## What the benchmark measured

In [Round 2](https://github.com/TaylorHuston/four-concerns/blob/c92dcdb498431ea0ceedf210020e2454f4a37551/benchmarks/mylibrary-spec/RESULTS.md?plain=1#L600-L609), both SDD runs used the same nine stories and `gpt-6.2-sol` at medium reasoning effort. Both passed six stories on the first attempt and all 46 independent checks after repairs. The benchmark classified two repairs as interface or test-harness issues and one as a functional miss.

| Run | Cost | Active time | Project tests |
| --- | --- | --- | --- |
| Unguided control | $2.69 | 43 min 47 s | 32 Vitest tests, 0 browser scenarios |
| SDD alone | $6.34 | 148 min 10 s | 44 Vitest tests and 81 browser scenarios |
| SDD with SourceSpec | $7.08 | 139 min 44 s | 55 Vitest tests and 88 browser scenarios |

The unguided control run finished much faster and cheaper and passed all 46 acceptance checks after two repairs, without asking product questions or producing living behavioral specs or browser tests. Both SDD runs raised product questions on all nine stories and passed Story 09 on the first attempt. Review found no cross-story regressions or unauthorized weakening of scenarios in these two runs. The experiment didn’t isolate the effect of the review instructions.

The [proposal and technical brief phases](https://github.com/TaylorHuston/four-concerns/blob/c92dcdb498431ea0ceedf210020e2454f4a37551/benchmarks/mylibrary-spec/RESULTS.md?plain=1#L611-L619) cost $1.28 in the standalone run, about 39% below the earlier $2.10 baseline. Several skills changed between runs. Both SDD runs [used an installer CLI](https://github.com/TaylorHuston/four-concerns/blob/c92dcdb498431ea0ceedf210020e2454f4a37551/benchmarks/mylibrary-spec/RESULTS.md?plain=1#L578-L580). Its [later removal](https://github.com/TaylorHuston/sdd-skills/blob/main/CHANGELOG.md) cannot explain the difference.
