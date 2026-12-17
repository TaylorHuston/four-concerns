# Serena

[All approaches](README.md)

- **Category** · Symbol navigation and editing for coding agents
- **Sources** · [GitHub (`oraios/serena`)](https://github.com/oraios/serena)
- **Evidence** · Documentation and source inspection of `mcp.py`, `agent.py`, `code_editor.py`, `solidlsp/ls.py` and `memory_manager.py`.

Serena exposes navigation and editing tools through the Model Context Protocol (MCP). An agent can ask a language server or JetBrains IDE backend for a symbol’s definition and references, then edit the symbol directly.

## How it fits

| Concern | Role | How it works |
| --- | --- | --- |
| [Behavioral Truth](../02-Behavioral-Truth.md) | — | Optional project memories can record notes. The team maintains any accepted rules separately. |
| [Implementation Truth](../03-Implementation-Truth.md) | Primary | `find_symbol` and `find_referencing_symbols` expose the relationships the language backend resolves. |
| [Change Proposal](../04-Change-Proposals.md) | — | The agent can investigate callers while reviewing a request. Serena doesn’t define a proposal format. |
| [Change Execution](../05-Change-Execution.md) | Supporting | Tools such as `replace_symbol_body` and `insert_after_symbol` let an agent edit by symbol instead of line number. |

## Strengths and limits

Looking up a symbol by name and scope can save a reader from sorting through unrelated text matches. The result depends on the language backend starting successfully and understanding the project configuration.

An HTTP client and server may share no source-level references. Combine symbol lookup with a route map or [request observations](runtime-observation.md) for those cases.

## What remains untested

This project hasn’t compared Serena with a [batch index](scip.md) or text search on the same [benchmark](../../benchmarks/) change. Latency, token use and missed dependencies remain open questions.
