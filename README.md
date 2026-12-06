# Four Concerns

**Four Concerns** applies separation of concerns to how software is specified, navigated, and changed.

Most codebases end up with the same problem: nobody has a reliable record of what the software actually does today, or where any given behavior lives in the code. Docs freeze at launch, issue trackers pile up as a history of past deltas, and every new change starts with someone grepping through the repo to reconstruct context. Coding agents make this worse because they produce code faster than humans can keep up, and every new agent session starts cold.

This mental model attempts to break that problem into four separate concerns, inspired by the [Separation of Concerns computer science design principle](https://en.wikipedia.org/wiki/Separation_of_concerns). It is meant for modern software development in general, whether the code is written by hand, with an agent, or a mix of both.

## The Four Concerns

The four concerns split along two axes: **what vs. how**, and **current baseline vs. temporary change work**.

|                             | What (Behavior)                             | How (Implementation)                              |
| --------------------------- | ------------------------------------------- | ------------------------------------------------- |
| **Current state (durable)** | [Behavioral Truth](docs/02-Behavioral-Truth.md) | [Implementation Truth](docs/03-Implementation-Truth.md) |
| **Change work (temporary)** | [Change Proposal](docs/04-Change-Proposals.md)  | [Change Execution](docs/05-Change-Execution.md)   |

1. **Behavioral Truth (What the software does):** A current-state record of accepted user-facing behavior and system guarantees. Edited in place as the software evolves, kept free of internal code details, and separate from historical PRDs or closed tickets.
2. **Implementation Truth (How the software works):** A navigable map of functions, contracts, data models, and tests. Extracted mechanically wherever possible so humans and agents can locate code and check blast radius without reading half the repository.
3. **Change Proposal (What should change):** A temporary behavioral delta describing what to add, modify, remove, and leave untouched. Once the change lands and Behavioral Truth is updated, the proposal is done.
4. **Change Execution (Making the change):** Taking a Change Proposal, using Implementation Truth to find the relevant code and regression risks, making and verifying the change with whatever workflow fits best, and reconciling both baselines before finishing.

## Key Ideas

- **Separate, not disconnected.** Accurate Behavioral Truth and Implementation Truth are useful on their own, and far more useful when a deterministic mapping layer ties a specific behavior to the code and tests behind it. That lets you jump from a bug report straight to the relevant code, or edit a function and see which user-facing behaviors might be affected.
- **Prefer programmatic maintenance and verification over passive prose.** Hand-written files like `some_story.md` or `architecture.md` are better than nothing, yet anything relying on human discipline alone eventually drifts. Strongly prefer artifacts kept honest by tooling: executable `.feature` files for Behavioral Truth, and programmatically extracted, CLI-checked code maps for Implementation Truth.
- **Baselines vs. work in flight.** Behavioral Truth and Implementation Truth represent the software right now. Change Proposals and Change Execution are the temporary loop used to move from one state to the next. (For a bugfix or internal refactor where intended behavior does not change, you can skip the Change Proposal altogether.)
- **Keep workflows swappable.** Decoupling how you describe a change from how you execute it means the same Change Proposal can be implemented by hand, pair-programmed with a local model, planned out step by step, or handed to an autonomous agent.
- **Guidelines, not laws.** A single tool can cover more than one concern as long as it keeps the boundaries clear, and complex codebases will often combine multiple tools for Implementation Truth. The model is a rubric for evaluating a workflow stack, not a rigid prescription.

## Repository Layout

- `docs/`: Public documentation for the model and how to evaluate solutions for each concern:
  - [01 — Concept & Overview](docs/01-Concept.md)
  - [02 — Behavioral Truth](docs/02-Behavioral-Truth.md)
  - [03 — Implementation Truth](docs/03-Implementation-Truth.md)
  - [04 — Change Proposals](docs/04-Change-Proposals.md)
  - [05 — Change Execution](docs/05-Change-Execution.md)
  - [Approaches](docs/approaches/README.md): How existing workflows, tools, and documentation formats map onto the Four Concerns.
- `solutions/`: Standalone repositories for solutions, tools, and experiments explored under this model (gitignored here; each manages its own Git history).
- `benchmarks/`: Method-agnostic application specs (such as [MyLibrary](benchmarks/mylibrary-spec/)) for testing different workflows and tools against the same requirements.
