# 05 · Change Execution

Change Execution is the work of finding the affected code, making the change and checking the result against the agreed behavior. Before you finish, reconcile the product rules and the implementation map with the verified result.

## MyLibrary passed the new tests and broke the old behavior

In [Round 1 of the MyLibrary benchmark](https://github.com/TaylorHuston/four-concerns/blob/c92dcdb498431ea0ceedf210020e2454f4a37551/benchmarks/mylibrary-spec/RESULTS.md?plain=1#L122-L132), an agent using an early SourceSpec workflow added rereads. The implementation brief had already called out the difference between correcting a finish and logging a new attempt.

The agent still changed the shelf form so that marking a finished book “did not finish” added another attempt. A reader could no longer correct the original mistake. Their goal kept the extra credit and their rating could stay public. The agent also removed “Want to read” from the status choices.

Then it rewrote existing scenarios in `my-library.feature` and `reviews.feature`. Its own behavior tests stayed green.

| Check | First result |
| --- | --- |
| Independent tests for the new reread story | 4 of 4 passed |
| Independent tests across all seven stories | 33 of 40 passed |

After a repair, all 40 passed. The independent checks caught a problem the revised suite no longer asked about. A reviewer could also have spotted it by comparing the old scenarios with the approved [Change Proposal](04-Change-Proposals.md).

## 1. Identify what could break

Start with the agreed outcome and the existing rules to preserve. For a bug fix or an internal refactor, start with the rule that should already hold. Record the starting revision so you can review the whole change later.

Use [Implementation Truth](03-Implementation-Truth.md) to trace a user action into the code. Follow shared functions and data back to other callers. On a small change, reading the relevant files and tests may be enough. On a larger one, a dependency graph or runtime trace can help you find connections to investigate.

For each important risk, name a failure you could observe and a check that would expose it.

| Risk | What could go wrong | Check |
| --- | --- | --- |
| A correction and a reread share save logic | Correcting the only finish leaves the original credit intact | Correct it to “did not finish”, reload and check the goal and public rating. |
| The shelf displays only the latest status | Abandoning a reread erases credit for an earlier finish | Start a separate reread, abandon it and check the earlier finish still counts. |
| A later statistics page reuses the finish count for ratings | A favorite book contributes its rating twice | Run the [three finishes, two ratings example](04-Change-Proposals.md#a-later-proposal-for-yearly-statistics). |

## 2. Implement and test the change

Choose the development process that fits the work. You can implement it by hand, pair with an agent or delegate a bounded task. Keep a technical plan if it helps. A new storage constraint might change the plan without changing what the reader expects.

Run focused tests while you work. Exercise each new path through its public entry point. For MyLibrary, use the actual shelf form and the separate reread action. A unit test for the counting function can pass even if both buttons send the same request.

If an existing scenario fails, read what it promised before editing it. If the implementation would require a different product rule, take the conflicting example back to the person who can approve that decision.

## 3. Review the result and reconcile both records

### Check for weakened tests

Compare the starting revision with the entire candidate, including work you haven’t committed. From the repository root, replace `<base>` with the recorded revision.

```bash
git diff <base> --
git status --short --untracked-files=all
```

The diff covers committed, staged and unstaged changes to tracked files. Read new untracked files separately. Review changed scenarios, step definitions, fixtures, assertions and test configuration. A test can keep its original name and stop checking the very thing it promised.

Tools can list changes and flag removed checks. A reviewer still has to decide whether the approved proposal accounts for each loss of coverage.

### Verify the final candidate

Run the full suite against the code you intend to deliver. You can reuse a local or continuous integration result if it covers the same code, tests, fixtures and relevant configuration. Record any gaps. Where the same agent changed both the product and its tests, an independently maintained acceptance check is especially valuable.

### Decide which record needs to change

| Finding | Response |
| --- | --- |
| The code contradicts an accepted rule | Fix the implementation and reproduce the case. |
| The accepted rule needs to change | Agree on the new behavior before proceeding. |
| Existing behavior is undocumented | Compare code, test evidence and product intent before adopting a baseline. |
| Someone weakened a check without approval | Stop and investigate. Restore the guarantee or obtain an explicit decision to change it. |
| Only the implementation changed | Refresh the map and check affected links. Leave accepted rules unchanged. |
| The verified result matches an approved change | Update the accepted rules in place, refresh the map and close the proposal. |

Teams can write new scenarios on a working branch before they implement a change. Those scenarios become part of the accepted baseline when the change is verified and accepted. Check any manually maintained contracts or links alongside the generated map.

## Evaluate a solution

- Can two developers use different workflows to deliver the same proposal?
- Does the review find a missing connection between a user action and otherwise working code?
- Would the process catch the Story 07 regression even if the agent edited a step definition and left the scenario text alone?
- Can a reviewer tell which checks ran against the final code and which behaviors remain unverified?
- Can the next developer find the current rules and their implementation without opening the old proposal? Count broken references, unresolved gaps and time spent updating the map.

[Compare approaches](approaches/README.md) · [Return to the overview](01-Concept.md)
