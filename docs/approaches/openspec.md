# OpenSpec

[All approaches](README.md)

- **Category** · Specification and change workflow
- **Sources** · [Fission-AI/OpenSpec](https://github.com/Fission-AI/OpenSpec) · [MyLibrary comparison](../../benchmarks/mylibrary-spec/SUMMARY.md)
- **Evidence** · Documentation review and two nine-story MyLibrary runs

OpenSpec separates accepted capability specifications in `openspec/specs/` from proposed work in `openspec/changes/`. A reviewer can read the current rule and the proposed change side by side. This separation influenced [SDD Skills](sdd-skills.md).

## How it fits

| Concern | Role | How it works |
| --- | --- | --- |
| [Behavioral Truth](../02-Behavioral-Truth.md) | Primary | Capability specs describe current requirements and scenarios in Markdown. |
| [Implementation Truth](../03-Implementation-Truth.md) | Partial | Project context and archived design notes explain decisions. Following the current code still takes separate investigation. |
| [Change Proposal](../04-Change-Proposals.md) | Primary | Each change folder groups a proposal, spec changes, design notes and tasks in separate files. |
| [Change Execution](../05-Change-Execution.md) | Primary | The agent works through tasks and integrates accepted changes into the capability specs when archiving the work. |

## Strengths and limits

In MyLibrary, the explicit requirements and numeric bounds made the specs easy to skim. The design notes preserved reasons behind technical choices. [Review of the early specs](https://github.com/TaylorHuston/four-concerns/blob/c92dcdb498431ea0ceedf210020e2454f4a37551/benchmarks/mylibrary-spec/RESULTS.md?plain=1#L64-L68) also found references to placeholder views after the application had grown beyond them.

In [Story 07](https://github.com/TaylorHuston/four-concerns/blob/c92dcdb498431ea0ceedf210020e2454f4a37551/benchmarks/mylibrary-spec/RESULTS.md?plain=1#L122-L132), the Round 1 agent restricted the shelf’s status choices. Its backend tests passed. The independent browser suite caught the missing correction path. Both OpenSpec runs produced backend tests only. The agents chose that test strategy. A team can pair the same specs with [browser acceptance checks](bdd-cucumber.md).

## What the benchmark measured

| MyLibrary run | Stories passing on first attempt | Final acceptance results | Project tests | Cost |
| --- | --- | --- | --- | --- |
| Round 1, detailed requirements | 7 of 9 | 46 of 46 after two repairs | 128 Vitest | $12.27 |
| Round 2, behavioral requirements | 5 of 9 | 46 of 46 after four repairs | 107 Vitest | $8.96 |

In the [Round 2 comparison](https://github.com/TaylorHuston/four-concerns/blob/c92dcdb498431ea0ceedf210020e2454f4a37551/benchmarks/mylibrary-spec/RESULTS.md?plain=1#L600-L609), the agent asked product questions on one story. The SDD runs asked on all nine. The runs also differed in planning, verification and generated code. They don’t isolate how the spec format affected cost or correctness.
