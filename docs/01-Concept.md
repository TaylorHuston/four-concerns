# 01 — Four Concerns: Concept & Overview

## The Problem

Software projects routinely outgrow anyone's understanding of them. A codebase starts out solving one clear problem, has new features bolted onto it over time, and leaves half-deprecated paths behind as requirements shift. Specs and design docs, if they existed at all, freeze at the moment they were written. Issue trackers pile up into hundreds of closed deltas. Eventually a new developer inherits the project and discovers there is no reliable record of _how_ the code works, or even _what_ the software is supposed to do today.

That handover problem has existed for as long as software has existed, and coding agents make it sharper. Agents allow code to be produced faster than the people maintaining it can build a mental model of it. Worse, it affects the agents too: a human engineer gradually builds intuition about a repository over months of working in it, while every new LLM session starts cold. Doubling context windows does not solve this on its own ([why code growth outpaces context windows](https://www.youtube.com/watch?v=k2qls2LiBRc)); reading more raw code per turn is expensive, noisy, and still cannot tell an agent whether an odd piece of logic is an intentional business rule or an accidental bug.

## Applying Separation of Concerns

**Separation of concerns** is already a foundational principle inside software architecture: split a system into distinct parts with clear jobs and clean interfaces so changes in one part do not force rewrites in the others.

**Four Concerns** applies that same principle to how software is specified, navigated, and changed:

1. **[Behavioral Truth](02-Behavioral-Truth.md) (What the software does):** A durable, current-state record of accepted user-facing outcomes and system guarantees. Edited in place as the product changes, and kept free of internal code details.
2. **[Implementation Truth](03-Implementation-Truth.md) (How the software does it):** A navigable map of functions, boundary contracts, data models, and tests. Extracted mechanically wherever possible so humans and agents can locate code and check blast radius without grepping blindly.
3. **[Change Proposals](04-Change-Proposals.md) (Describing changes to the software):** A temporary, workflow-agnostic delta defining what observable behaviors are being added, modified, or retired, and which existing behaviors must stay untouched.
4. **[Change Execution](05-Change-Execution.md) (Making changes to the software):** Using the Change Proposal and Implementation Truth to locate the affected code, making and verifying the change with whatever workflow or coding harness fits best, and reconciling both baselines before calling the work finished.

These four concerns form a 2×2 split along two axes: **what vs. how**, and **durable current state vs. temporary change work**:

|  | What (Behavior) | How (Implementation) |
| --- | --- | --- |
| **Current state (durable)** | [Behavioral Truth](02-Behavioral-Truth.md) | [Implementation Truth](03-Implementation-Truth.md) |
| **Change work (temporary)** | [Change Proposals](04-Change-Proposals.md) | [Change Execution](05-Change-Execution.md) |

### Five Relationships

The four concerns connect through five core relationships:

1. `BEHAVIORS map to IMPLEMENTATION`
2. `PROPOSALS update BEHAVIORS`
3. `PROPOSALS scope EXECUTIONS`
4. `EXECUTIONS update IMPLEMENTATIONS`
5. `EXECUTIONS satisfy PROPOSALS`

### Three Views to Keep Distinct

Within those concerns, three things are easy to conflate and must stay separate:

1. **Accepted behavior:** What the software is _supposed_ to do right now, according to maintained specs, stories, and contracts.
2. **Implementation:** What the current source code and configuration _appear_ to implement.
3. **Observed behavior:** What automated tests and runtime evidence _actually demonstrate_ under specific inputs and environments.

A current-state spec is still a claim, not proof that the code behaves that way. Reading source code can miss runtime configuration or concurrency bugs, and a passing test only proves what it actually exercised and asserted. Keeping these three views distinct makes disagreements visible instead of documenting a bug as intended behavior or assuming a spec is wired up just because it is written down.

---

## Idealized Workflow

For a new feature or behavioral change, the loop runs like this:

1. **Describe the desired outcome** from the user's or caller's perspective.
2. **Draft a Change Proposal against Behavioral Truth** to identify which behaviors are being added, modified, or removed, and which adjacent behaviors must remain unchanged. No code paths or file-by-file plans yet.
3. **Scope the work via Implementation Truth** to locate the functions, contracts, data models, and tests tied to those behaviors.
4. **Execute and verify the change** using whatever development workflow, IDE, or agent harness fits the job, making sure the new behavior works without regressing preserved behaviors.
5. **Reconcile Behavioral Truth and Implementation Truth** so both baselines match the new reality. Once reconciled, the temporary Change Proposal has done its job.

When intended behavior has _not_ changed, such as fixing a bug ("clicked login and got a weird error") or refactoring internals, you skip the Change Proposal altogether. Find the affected behavior in Behavioral Truth, follow its mapping into Implementation Truth to locate the code and tests, fix the implementation in Change Execution, and verify everything matches again.

---

## Why Separate Them?

Each concern has a different job, a different lifecycle, and often a different audience.

### Behavioral Truth vs. Implementation Truth

This split mirrors the difference between Behavior-Driven Development (BDD) and Test-Driven Development (TDD). BDD looks at the system from the outside in, describing what a user experiences in plain language without caring how the code is wired. TDD works from the inside, testing individual functions, modules, and interfaces. Put another way: you should be able to heavily refactor or re-architect your internals without changing a single line of Behavioral Truth.

The two baselines are also driven by completely different inputs:

- **Behavioral Truth** is shaped by product goals, UX design, domain rules, user feedback, and feature requests.
- **Implementation Truth** is shaped by language and framework choices, infrastructure constraints, latency budgets, and storage trade-offs.

### Separate, Not Disconnected: Why Mapping Multiplies Their Value

Having accurate, up-to-date Behavioral Truth and accurate, up-to-date Implementation Truth is already useful on its own. They work far better together, however, when you can **programmatically and deterministically tie a specific behavior to where it is implemented in the code** (`BEHAVIORS map to IMPLEMENTATION`).

Without a deterministic bridge between the two, every bug fix or feature still begins with a human or coding agent guessing and grepping across the repo to connect _"what the user sees"_ to _"which files implement it."_ With a deterministic mapping layer—stored outside the behavioral prose so internal refactors do not dirty the spec—you can navigate cleanly in both directions:

- **Top-down:** Start at a user-facing behavior and jump straight to the handlers, domain functions, database tables, and tests behind it.
- **Bottom-up:** Touch a shared function or database column and immediately see every user-facing behavior that depends on it.

### Change Proposals vs. Change Execution

Changes split along the same boundary as baselines, and for similar reasons: _what_ needs to change and _how_ the code gets written are often decided by different people, at different times, using different tools.

Many "spec-driven" AI coding workflows bundle these two concerns together into a single `SPEC.md` or `PLAN.md` containing both the behavioral change and a rigid, phased checklist of file edits. That creates two problems:

1. **Upfront code plans are brittle.** Planning exact file edits before touching the code breaks down as soon as implementation uncovers an unexpected constraint in the repository.
2. **It locks you into one execution loop.** Models, harnesses, and developer preferences vary by task. Sometimes you want an autonomous agent or subagent swarm; sometimes you want interactive pair-programming with a smaller local model; sometimes you want to write the code by hand. How you document a behavioral change should never dictate the workflow you must use to implement it.

---

## Guidelines, Not Laws

Four Concerns is a lens for evaluating tools and workflows, not a rigid rule requiring four separate tools that never touch. One tool might store both Behavioral Truth and Implementation Truth as long as it keeps behavioral prose separate from implementation details. A large codebase will almost always combine multiple complementary tools to cover Implementation Truth.

### Strongly Prefer Programmatic Truth Over Passive Prose

Hand-written docs like `some_story.md` or `architecture.md` are still better than having nothing at all, especially early in a project. Under deadline pressure, though, any baseline that relies on human discipline alone to stay updated will eventually drift. Solutions that are programmatically maintained or deterministically verified should always be strongly preferred:

- **In Behavioral Truth, prefer executable verification over passive Markdown** (for example, runnable BDD `.feature` files over a hand-maintained `some_story.md`). Humans still author and approve *what* the software should do—auto-generating behavioral specs from code just turns bugs into specs—while executable checks fail the build immediately when code and spec diverge.
- **In Implementation Truth, prefer programmatic extraction and checks over prose** (for example, AST/schema/trace-extracted maps with deterministic integrity checks over a hand-written `architecture.md`).

Keeping the boundaries clear also means you can swap out how you handle any one concern without throwing away the rest:

- Behavioral Truth does not care whether your backend is Node or Python.
- Implementation Truth does not care whether behaviors are written as BDD User Stories, EARS `SHALL` statements, or state machines, as long as each behavior has a stable ID it can link to.
- A Change Proposal does not care whether a developer turns it into a detailed step-by-step plan for a small local model or hands the proposal straight to a frontier model.

```mermaid
flowchart TD
    subgraph Baselines["Persistent Current-State Baselines"]
        BT["Behavioral Truth (WHAT) — Living specs, rules, scenarios"]
        Bind["Traceability Mapping — 1. BEHAVIORS map to IMPLEMENTATION"]
        IT["Implementation Truth (HOW) — Derived code graphs, indexes & semantic maps"]
        BT <--> Bind
        Bind <--> IT
    end

    subgraph Transition["Per-Change Loop (Temporary)"]
        CP["Change Proposal — Behavioral delta: Add / Modify / Retire / Preserve"]
        CE["Change Execution — 1. Scope via map / 2. Execute (any workflow) / 3. Reconcile baselines"]
    end

    BT -->|"Current behaviors"| CP
    CP -->|"3. PROPOSALS scope EXECUTIONS"| CE
    IT -->|"Locate affected code & blast radius"| CE
    CE -->|"4. EXECUTIONS update IMPLEMENTATIONS"| IT
    CE -->|"5. EXECUTIONS satisfy PROPOSALS"| CP
    CP -->|"2. PROPOSALS update BEHAVIORS (once satisfied)"| BT
```
