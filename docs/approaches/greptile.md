# Greptile

[All approaches](README.md)

- **Category** · Hosted code search and pull request review
- **Sources** · [Website (`greptile.com`)](https://www.greptile.com)
- **Evidence** · November 2026 review of public documentation and engineering articles. No connected repository or hands-on run.

Greptile indexes a repository and uses cross-file context to answer questions and review pull requests. A reviewer might ask which other callers rely on a function changed in a pull request.

## How it fits

| Concern | Role | How it works |
| --- | --- | --- |
| [Behavioral Truth](../02-Behavioral-Truth.md) | — | Code, comments and past reviews can suggest intent. The team still needs an accepted rule to judge a change. |
| [Implementation Truth](../03-Implementation-Truth.md) | Partial | The hosted index supports questions about symbols and their relationships across files. |
| [Change Proposal](../04-Change-Proposals.md) | — | An impact question can inform a proposed change. It doesn’t establish what the product should do. |
| [Change Execution](../05-Change-Execution.md) | Supporting | Pull request comments can identify callers and assumptions worth checking after an edit. |

## Strengths and limits

Reviewing a change with repository context can draw attention to code outside the diff. The reviewer still has to decide whether a changed result is intentional. Include the agreed rule in the pull request and pair review with independent tests.

Public descriptions alone don’t establish how accurately the service resolves cross-service dependencies.

## What remains untested

This project hasn’t measured the service’s findings or false positives on a [benchmark](../../benchmarks/) pull request. The review didn’t inspect the proprietary index implementation.
