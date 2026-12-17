# 04 · Change Proposals

A Change Proposal describes how the accepted behavior of the software should change. It gives reviewers a chance to agree on the outcome before anyone commits to an implementation.

Start with [Behavioral Truth](02-Behavioral-Truth.md). Identify what you want to add, modify or retire and which existing rules must still hold. Where two interpretations would produce different results, give an example that forces a choice.

## MyLibrary proposal · Let readers log rereads

Here’s a shortened proposal based on [Story 07](../benchmarks/mylibrary-spec/user-stories-behavioral/07-rereads-and-goal-semantics.md) and the [product owner’s decisions](../benchmarks/mylibrary-spec/product-owner-answers.md). It focuses on the difference between correcting a mistake and starting another read.

**Outcome.** A reader can log another attempt at a book without losing their earlier reading history.

| Decision | Rule |
| --- | --- |
| Add | A reader can start a reread and see earlier attempts in their private history. |
| Modify | A book previously contributed at most one finish. Now every completed read counts toward the goal for the year it was finished, even on the same day. |
| Preserve | Editing the current read still corrects a mistake. The reader still contributes at most one public rating per book. |
| Retire | No existing action goes away. |

### Resolve a case that could go either way

A reader finishes a book in March, gives it five stars and comes back to that book in June. What happens to the March finish?

| What the reader did in June | Finishes this year | Public rating, assuming no moderation |
| --- | --- | --- |
| Corrected the only finish because it was a mistake | 0 | Excluded |
| Started a reread and abandoned it | 1 | Still eligible |
| Started a reread and finished it instead | 2 | Still counts once |

The first two cases can leave the same status on the shelf. Asking which action the reader took changes the answer. A proposal that only says “support rereads” leaves that decision to whoever writes the code.

## A later proposal for yearly statistics

[Story 09](../benchmarks/mylibrary-spec/user-stories-behavioral/09-reading-stats-and-dnf-revisit.md) builds on the accepted reread rules. This excerpt covers the new personal rating average.

- **Add** a private annual average using the reader’s numeric rating once per distinct book finished that year. Exclude unrated books from the average.
- **Preserve** one credit per completed read. The finish count must agree with the annual goal.
- **Example.** A reader finishes a five-star book twice and a two-star book once in the same year. Their finished count is three. Their average is `(5 + 2) / 2 = 3.50`. Counting the five-star rating twice would give `4.00`.

The earlier proposal is now history. The person writing this one should be able to find the counting rule in the current spec.

## Scale the process to the change

| Scope | What to write |
| --- | --- |
| Tier 0 · Fix a bug or refactor internals | If the accepted rule is clear and stays the same, point to it and go straight to [Change Execution](05-Change-Execution.md). |
| Tier 1 · Change one rule | A short note can cover the old rule, the new rule, one example and what to preserve. |
| Tier 2 · Change several rules or add a capability | Review the outcome, affected rules, examples, exclusions and unresolved questions together. Agree on the behavior before implementing it. |

Calling something a bug doesn’t settle the question. If the existing rule is unclear, establish what the team intended first. If a fix would change an accepted guarantee, propose that change explicitly.

## Keep the proposal useful during implementation

Point to each affected rule precisely enough that a reviewer can find it. A named scenario, a link or a stable ID can all work. Keep internal file edits, migration steps and task order in the execution plan if you need one. A public API path or CLI option belongs in the proposal when changing it affects callers.

If work uncovers a product decision, bring the example back to the reviewer. Changing how the app stores attempts is an engineering decision. Removing the reader’s ability to correct one is a product decision.

After verification, update the accepted rules in place. Archive the proposal if the history is useful. Readers should be able to understand the current product without it.

## Evaluate a solution

- Can a product owner tell what will change without understanding the code?
- Can a developer find each affected rule and identify the cases to preserve?
- Could two engineers choose different implementations and still satisfy the same examples?
- Can the reviewer check every addition, modification, retirement and preserved rule against the result?
- Could you remove the proposal from the active workspace without losing any current rule?

Next · [Change Execution](05-Change-Execution.md)
