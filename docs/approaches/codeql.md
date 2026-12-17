# CodeQL

[All approaches](README.md)

- **Category** · Semantic code database and query language
- **Sources** · [CodeQL (`codeql.github.com`)](https://codeql.github.com) · [GitHub (`github/codeql`)](https://github.com/github/codeql)
- **Evidence** · November 2026 review of documentation and static analysis comparisons. No project database was built for this assessment.

CodeQL extracts information from a codebase into a database. Developers use its query language, QL, to examine syntax, types, calls and data flow. Query results depend on which files, languages and framework relationships the extractor and libraries understand.

## How it fits

| Concern | Role | How it works |
| --- | --- | --- |
| [Behavioral Truth](../02-Behavioral-Truth.md) | — | The database records code facts. The team supplies accepted product rules. |
| [Implementation Truth](../03-Implementation-Truth.md) | Primary | Queries can relate types and calls across files and follow modeled data dependencies. |
| [Change Proposal](../04-Change-Proposals.md) | — | An impact query can inform a proposal. It doesn’t define the requested outcome. |
| [Change Execution](../05-Change-Execution.md) | Supporting | Teams can run queries during review or continuous integration to check for specific regressions. |

## Strengths and limits

A reusable query can check the same architectural condition across many changes. Creating the database and writing a query both take effort. A developer looking for one immediate caller may prefer a [language server](serena.md).

Check whether the relevant libraries model the framework boundary before relying on a negative result.

## What remains untested

The [benchmark](../../benchmarks/) hasn’t tested custom QL queries for change impact, measured extraction time or compared results with ordinary source navigation.
