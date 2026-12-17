# 02 · Behavioral Truth

Behavioral Truth is the current, accepted description of what the software is supposed to do for its users and external callers. It covers capabilities, business rules, observable outcomes and system guarantees.

A reader should be able to spot a wrong rule without opening the code. When a test disagrees with an accepted rule, you have something to investigate. Copying the test result into the spec could turn a bug into a requirement.

## MyLibrary before rereads

In [Story 05](../benchmarks/mylibrary-spec/user-stories-behavioral/05-reading-goal-and-my-library.md), readers could already track progress toward an annual goal. Before adding rereads, pin down what a correction means.

> A finish counts toward the reader’s goal for the year they finished the book. A book they’re still reading or did not finish (DNF) contributes nothing to that goal.

Here’s a concrete example of the rule, based on the [product owner’s answers](../benchmarks/mylibrary-spec/product-owner-answers.md).

```gherkin
Scenario: Correcting a finish removes its credit
  Given I have finished one book this year
  And my annual goal shows one finish
  When I correct the status of that book to "Did not finish"
  And I provide a valid stopping point and reason
  Then my annual goal shows zero finishes
```

That example tells us what to preserve. It leaves a different question open. If the reader really did finish the book, then abandoned a second attempt, should the original finish still count? [The proposal](04-Change-Proposals.md) is where we settle that distinction.

## Decide what belongs in the record

Describe anything a caller can rely on. For an API, that may include a request path, a response field or an error code. For a command-line tool, the location and contents of an output file may be part of the contract. A private helper name or storage table usually belongs in [Implementation Truth](03-Implementation-Truth.md).

Try a refactor as a test. If the team replaces a database or renames an internal function without changing anything observable, the accepted rule should read exactly as it did before.

A product requirements document can explain the original motivation. Tickets and pull requests can explain individual changes. A reader shouldn’t have to replay that history to discover today’s rule. Update the rule in place and keep the history available separately.

## Choose a format a reviewer can use

Organize behavior around the questions your readers ask. A user reports that their reading goal is wrong. They may have no idea which service calculates it.

| Format | Where it helps | Example of a precise reference |
| --- | --- | --- |
| User stories, rules and scenarios | User workflows and concrete outcomes | Annual goal → Correcting a finish removes its credit |
| Normative requirements | API contracts, security and privacy | Account access → Reject expired credentials |
| Use cases | Main flows and exceptions across roles | Billing → Pay invoice → Card declined |
| State transitions | Protocols and lifecycles | Paid order → Refund approved → Refunded |
| Properties and invariants | Libraries and calculations | Ledger → Debits and credits balance after every transfer |

A proposal or a test needs to point to one rule unambiguously. A unique feature and scenario name may be enough. Use a stable identifier when references need to survive renames or move across systems. Check for broken or ambiguous references whenever you change the names.

## Make the rules testable

[Behavior-driven development (BDD)](approaches/bdd-cucumber.md) pairs readable examples with checks a test runner can execute. With Cucumber, step definitions connect the text above to actions and assertions in the application. Other teams might check a contract against API responses or generate inputs to test an invariant.

A passing example tells you only what its steps exercised and asserted. A test that checks the success banner can pass even when the goal count stays wrong. A change to the step definition can also weaken the check while the scenario text stays identical.

### What tools can check

- Resolve references and flag duplicate names, missing tests and links that no longer point anywhere.
- Flag a rule for review when a change touches its linked code or tests. Report newly exposed operations that lack a mapping.
- Run the relevant checks and report failures, skipped cases and missing evidence separately.

### What needs judgment

- Decide whether an exposed detail is a promise to callers or an implementation choice.
- Compare revised scenarios and assertions with the approved change. A weaker check needs an explanation even when the suite passes.
- When an existing feature has no agreed spec, compare what the code suggests, what tests demonstrate and what the product owner intends. Record unresolved disagreements before adopting a baseline.

[Change Execution](05-Change-Execution.md) covers what to do when those sources disagree.

## Evaluate a solution

| Test | What to look for |
| --- | --- |
| Readability | Give a new reader one minute with a rule. Can they explain who can do what and what happens on invalid input? |
| Independence | Rename internal functions and split a table. Unchanged behavior should require no edits to the rule. |
| Reviewability | Loosen a permission check in a proposed rule. Can a reviewer spot the change in the diff? |
| Precision | Give an engineer only the spec. Can they write a black-box acceptance test for a valid case and a boundary case? |
| Currency | After ten changes, can a reader find the current rule without opening closed tickets? |
| Addressability | Can a proposal point to one scenario? Does a renamed or missing target produce a useful warning? |

Next · [Implementation Truth](03-Implementation-Truth.md)
