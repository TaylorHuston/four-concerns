# Behavior-driven development and Cucumber

[All approaches](README.md)

- **Category** · Behavioral specification and acceptance testing
- **Sources** · [Cucumber documentation](https://cucumber.io/docs/) · [Cucumber for JavaScript](https://github.com/cucumber/cucumber-js)
- **Evidence** · Seven nine-story [MyLibrary runs](../../benchmarks/mylibrary-spec/SUMMARY.md) used Playwright and Cucumber. The SourceSpec CLI also uses Cucumber for its own tests.

Behavior-driven development (BDD) uses concrete examples to help people agree on how software should behave. With Cucumber, a team can write examples in Gherkin and connect each step to code that drives the application or checks an outcome.

## How it fits

| Concern | Role | How it works |
| --- | --- | --- |
| [Behavioral Truth](../02-Behavioral-Truth.md) | Primary | Maintained `.feature` files can describe accepted rules, examples and edge cases. |
| [Implementation Truth](../03-Implementation-Truth.md) | — | Matching a step to a definition gives you a starting point. Following it across services requires other evidence. |
| [Change Proposal](../04-Change-Proposals.md) | Supporting | Example Mapping helps a team compare competing interpretations and identify open questions. |
| [Change Execution](../05-Change-Execution.md) | Supporting | The runner executes steps and reports assertion results. The team chooses the system boundary and reviews changes to coverage. |

[SDD Skills](sdd-skills.md) requires an opening user story, explicit `Rule` sections and independently runnable scenarios. These are conventions of that workflow. Teams can use Cucumber with different conventions.

## What makes an example useful

“Invalid progress is rejected” leaves the reader guessing which values count as invalid. State the bounds in the rule, then give examples that exercise them. For a 688-page book, try 688 and 689. Check that rejecting the second value preserves the saved position.

Review what the steps actually assert. In [Story 07](../05-Change-Execution.md), an agent changed existing scenarios while implementing rereads. Its tests passed after the edits, but the independent suite found regressions. Comparing the old and new checks is part of reviewing the change.

## What the benchmark measured

Both final SDD runs asked product questions on all nine stories and passed the [yearly statistics example](../04-Change-Proposals.md#a-later-proposal-for-yearly-statistics) on the first attempt. Those runs combined example writing, review instructions and real browser tests.

In the [local model comparison](https://github.com/TaylorHuston/four-concerns/blob/c92dcdb498431ea0ceedf210020e2454f4a37551/benchmarks/mylibrary-spec/RESULTS.md?plain=1#L488-L511), the revised workflow isolated feature files and used focused runs during development, followed by a full suite at closeout. Output fell from 2.26 million to 1.50 million tokens and context compactions fell from eight to two. Total active time increased. Several parts of the workflow changed together, so these figures describe the combined runs.

The [SourceSpec CLI tests](https://github.com/TaylorHuston/sourcespec/tree/a50622b2fa71f45655557196b44c0773f89c3ac3/cli/features) exercise commands through a different boundary. At revision `a50622b`, 30 scenarios covering `list`, `inspect`, `impact`, `init` and `update` ran 238 steps.
