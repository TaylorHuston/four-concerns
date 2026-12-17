# 04 — Change Proposals

## What It Is

A **Change Proposal** is a temporary, workflow-agnostic description of how existing observable behavior needs to change to achieve a desired outcome.

Because [Behavioral Truth](02-Behavioral-Truth.md) is divorced from implementation details, a Change Proposal is divorced from implementation details too. It defines the behavioral delta from State A to State B—never file paths, database migrations, function names, or step-by-step coding checkboxes.

Where Behavioral Truth and Implementation Truth are durable baselines, a Change Proposal is **intentionally ephemeral**. Once a change is executed and reconciled into Behavioral Truth, the proposal has finished its active job. Keeping a folder of old proposals around for historical context is fine, as long as nobody mistakes old proposals for current truth. A pile of completed proposals is no more a current-state spec than a pile of closed Jira tickets.

## Core Structure & Common Pitfalls

A good Change Proposal answers three plain questions at the behavioral level:

1. **What new behaviors are we adding?**
2. **What existing behaviors are we modifying (`old rule → new rule`) or retiring?**
3. **What adjacent existing behaviors must remain untouched?**

Wherever two interpretations of a rule delta could diverge (boundary math, tie-breaking, state transitions, or cross-feature interactions), add **one concrete distinguishing example** (BDD Example Mapping) and surface any unresolved product decision before coding. Concrete examples catch subtle misunderstandings far more reliably than abstract prose alone.

Using a standalone **Change Proposal** rather than editing a single user story in place solves two practical problems:

- **Changes rarely fit inside one story.** A single product change often updates rules across multiple stories or capabilities at once.
- **Proposed behavior stays separate from accepted behavior.** Keeping the proposal separate until execution and verification finish prevents half-built or abandoned ideas from polluting Behavioral Truth.

### Where Existing Workflows Trip Up

- **Bundling code plans into the proposal.** Many spec-driven workflows turn a proposal into a rigid `SPEC.md` or `PLAN.md` full of file paths and phased coding tasks. That forces engineers or agents to guess internal code changes before touching the repository, and makes non-engineering reviewers wade through architecture details just to sign off on product behavior.
- **Writing proposals in a vacuum.** Describing a new feature without checking current Behavioral Truth makes it easy to contradict or accidentally break existing rules. Grounding a proposal against existing behavior IDs makes preserved invariants explicit before any code changes.
- **Requiring ceremony when behavior has not changed.** Bug fixes (where Behavioral Truth is already right and the code is wrong) and pure internal refactors have zero behavioral delta, so they should not require writing a Change Proposal at all.

---

## Evaluating Solutions

### Risk-Proportionate Scaling Tiers

A Change Proposal format should scale smoothly with the size of the behavioral change rather than forcing heavyweight paperwork onto small work:

| Change Tier | When to Use | What Change Proposal Looks Like |
| --- | --- | --- |
| **Tier 0: Pure Bugfix or Internal Refactor** _(Zero Behavioral Delta)_ | Fixing a bug where Behavioral Truth is already accurate and the code violates it, or refactoring internals without changing observable behavior. | **No Change Proposal needed.** Identify the broken or preserved behavior IDs in Behavioral Truth and go straight to [Change Execution](05-Change-Execution.md). |
| **Tier 1: Bounded Single-Behavior Change** _(Small Behavioral Delta)_ | Adding or adjusting one rule or scenario inside an existing capability. | **Compact behavioral delta** (a short inline summary or 1-screen note) listing the changed scenario and the adjacent behaviors to preserve. |
| **Tier 2: Multi-Behavior or New Capability** _(Substantial Behavioral Delta)_ | Introducing a new workflow, altering rules across multiple capabilities, or retiring existing functionality. | **Reviewed behavioral Change Proposal** listing desired outcome, added behaviors, modified/retired behavior IDs, preserved invariants, non-goals, and open questions for sign-off before execution. |

### Requirements & Litmus Tests

| Requirement | Litmus Test & Pass Criteria |
| --- | --- |
| **Strictly Behavioral (Zero Implementation Leakage):** Written solely in the language of Behavioral Truth (outcomes, rules, scenarios, invariants) so reviewers evaluate _what_ changes without wading through code architecture. | **Non-Engineer Approval Test:** A product owner or engineer can approve the proposal solely on what observable behavior changes and what stays the same, with zero file paths, function names, or code snippets. |
| **Delta-Focused, Not Prescriptive Planning:** Explicitly states what behaviors are **added**, **modified**, **retired**, and **preserved**, without bundling phased `PLAN.md` execution checkboxes. | **Zero-`PLAN.md` Test:** The proposal specifies the behavioral delta (`add`, `modify`, `retire`, `preserve`) and stops short of dictating implementation order or file edits. |
| **Risk-Proportionate Ceremony:** Avoids unnecessary paperwork when intended behavior has not changed. | **Proportional Overhead Test:** Fixing a bug where Behavioral Truth is already right, or doing an internal refactor, requires **zero** Change Proposal (Tier 0). |
| **Grounded Against Current Behavioral Truth:** Explicitly references existing behavior IDs for modified, retired, and preserved behaviors rather than proposing changes in a vacuum. | **Lookup Readiness Test:** The proposal names existing behavior IDs precisely enough that Change Execution can immediately query [Implementation Truth](03-Implementation-Truth.md) to locate the affected code and regression guardrails. |
| **Verifiable Acceptance Checksheet:** Acts as the acceptance checksheet at completion to confirm every proposed delta was delivered and every preserved behavior still holds. | **Satisfaction Checksheet Test:** During reconciliation, every `add`, `modify`, `retire`, and `preserve` item can be checked directly against the updated Behavioral Truth and test results. |
| **Intentionally Ephemeral:** Temporary transition artifact; once executed and reconciled into Behavioral Truth, it can be archived or deleted without losing system truth. | **Clean Disposability Test:** After reconciliation, deleting or archiving the Change Proposal leaves **0%** loss of current-state behavioral truth (**target: `100%` disposable**). |
