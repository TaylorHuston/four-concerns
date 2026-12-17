# `ast-grep`

[All approaches](README.md)

- **Category** · Structural search, linting and code changes
- **Sources** · [Website (`ast-grep.github.io`)](https://ast-grep.github.io) · [GitHub (`ast-grep/ast-grep`)](https://github.com/ast-grep/ast-grep)
- **Evidence** · November 2026 documentation review of pattern syntax, rule configuration and agent integrations.

`ast-grep` parses source with `tree-sitter` and matches patterns against the resulting syntax trees. For example, `$OBJ.fetch($URL)` looks for a particular call shape. Rules such as `inside` and `has` narrow the match by its surrounding structure.

## How it fits

| Concern | Role | How it works |
| --- | --- | --- |
| [Behavioral Truth](../02-Behavioral-Truth.md) | — | A syntax pattern doesn’t establish a product rule. |
| [Implementation Truth](../03-Implementation-Truth.md) | Partial | Find route registrations, queries and calls directly in source files. No persistent index is required. |
| [Change Proposal](../04-Change-Proposals.md) | — | Search results can inform technical scoping. They don’t describe the intended change. |
| [Change Execution](../05-Change-Execution.md) | Supporting | Apply a rewrite across matching files or enforce a structural rule in continuous integration. |

## Strengths and limits

A structural rule can find multiline calls despite formatting differences. A team could also flag direct database imports from UI modules. Review the matches and test the rewrite, since two calls with the same shape may refer to different implementations.

Use a [compiler index](scip.md) when the question depends on symbol identity across files.

## What remains untested

The [benchmark](../../benchmarks/) hasn’t compared its match accuracy or editing effort with text search for a specific refactor.
