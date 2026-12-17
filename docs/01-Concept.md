# 01 · Four Concerns

You inherit a reading tracker that a coding agent wrote. A reader wants to log a second reading of the same book. You find a form that lets them change the date they finished it. Should changing the date count as another finish? What else uses that count?

Four Concerns applies separation of concerns to software development. Ask two questions about your software. *What should it do? How does it work?* Then separate your record of the current system from the work of changing it.

| | What | How |
| --- | --- | --- |
| Current state | [Behavioral Truth](02-Behavioral-Truth.md) | [Implementation Truth](03-Implementation-Truth.md) |
| Work in progress | [Change Proposal](04-Change-Proposals.md) | [Change Execution](05-Change-Execution.md) |

The first row should still be useful long after a change ships. The second has a shorter life. Once you’ve updated the software and reconciled both records, a new developer should be able to understand the result without reading the proposal or reconstructing the work.

## Why separate them?

A new developer can spend hours following a request from a button to a database and still have no idea whether the result is intentional. A product owner might know exactly what the button should do and have no idea where to start looking for a bug.

Coding agents make that handover problem more apparent. You can end up responsible for a large application without having written much of it. An agent starting a new session faces a similar problem. [More room for source code in the context window](https://www.youtube.com/watch?v=k2qls2LiBRc) can help with navigation. It won’t explain which of two plausible rules the team agreed to.

The same separation applies when you change the software. A product owner can decide how a reread should count before an engineer knows whether the app needs a new storage model. If the engineer discovers a better way to store reading history, the agreement about counting still holds. Keeping the proposal separate from execution also leaves the workflow open: the same proposal works whether you hand it to a frontier agent, pair-program, guide a smaller local model or write the code by hand.

## Follow one change through the four concerns

The examples in these chapters follow [MyLibrary](../benchmarks/mylibrary-spec/), a reading tracker built several times from the same requirements. [Story 07](../benchmarks/mylibrary-spec/user-stories-behavioral/07-rereads-and-goal-semantics.md) introduced rereads. [Story 09](../benchmarks/mylibrary-spec/user-stories-behavioral/09-reading-stats-and-dnf-revisit.md) later used that history to calculate yearly statistics.

1. **Behavioral Truth.** A reader can correct a finish they logged by mistake. If they abandon the book instead, that finish no longer counts toward their goal.
2. **Implementation Truth.** Locate the shelf form, where the app saves a reading session, how it counts finishes and which tests check those outcomes.
3. **Change Proposal.** Let a reader log another attempt without losing the original. Keep the ability to correct a mistake. A second finish counts toward the goal, but the reader still contributes only one public rating for the book.
4. **Change Execution.** Build the new path and check both actions. Confirm that logging a reread adds a session and correcting an existing read still changes that session. Review the changes to the tests as well as the application.

A bug fix can take a shorter path. If the accepted rule already says a correction removes a finish and the app keeps counting it, go straight to the code and tests. A proposal is useful when someone wants to change the rule itself.

## Keep three views of the same behavior distinct

| View | What you know | Example |
| --- | --- | --- |
| Accepted behavior | What the team agrees the product should do today | Correcting the only finish to “did not finish” should remove one credit. |
| Implementation | What the current source and configuration appear to do | The shelf handler appears to append a new attempt whenever the status changes. |
| Observed behavior | What happened under specific conditions | A browser test corrected one finish and the goal still showed one credit. |

The disagreement is useful. The test gives you a case to reproduce. The code suggests where to look. The accepted rule tells you which result to expect. If nobody can establish what the product should do, ask before turning the current behavior into a requirement.

Observations give you evidence to check against the accepted rule. You can observe a bug just as readily as a feature.

## How the concerns connect

Start with an accepted rule and follow its links to the implementation. In the other direction, start with a shared field and look for behaviors worth rechecking. A tool can reproduce the same lookup every time and still miss a dependency. Keep the evidence behind each link available to the reader.

```mermaid
flowchart TD
    subgraph Current["Current state"]
        BT["Behavioral Truth"]
        IT["Implementation Truth"]
        BT <-->|"1. Trace rules to code and tests"| IT
    end
    subgraph Work["Work in progress"]
        CP["Change Proposal"]
        CE["Change Execution"]
        CP -->|"2. Define scope"| CE
        CE -->|"3. Check the result against the proposal"| CP
    end
    BT -->|"Start from accepted rules"| CP
    IT -->|"Find code and risks"| CE
    CE -->|"4. Refresh the implementation map"| IT
    CE -->|"5. Update accepted rules after verification"| BT
```

A proposal can be approved and then abandoned. Only a verified, accepted change updates the behavioral baseline. The diagram shows a change to the rules. An internal refactor can leave them untouched.

## Use the model to evaluate a workflow

One tool can cover several concerns. Several tools can also share one job. A small repository might need only searchable tests and direct source inspection. A larger application might benefit from a compiler index, an architecture diagram and runtime traces.

Prefer checks you can repeat. Run an example against the real application, regenerate code references after a rename and review the assertions that changed. Keep links to implementation details outside the behavioral prose so a refactor doesn’t force a rewrite of the product rules.

Each chapter ends with ways to evaluate a solution. Adapt the suggested tests to your project. The [approaches directory](approaches/README.md) compares tools, workflows and common engineering documents.

Next · [Behavioral Truth](02-Behavioral-Truth.md)
