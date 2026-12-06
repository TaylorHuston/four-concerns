# Serena

Up: [Approaches](README.md)

- **Category:** MCP Server for LSP Symbol Retrieval & Editing
- **Links:** [GitHub (`oraios/serena`)](https://github.com/oraios/serena)
- **Evidence basis:** **Documentation & source inspection** *(inspected source checkout; not benchmarked end-to-end)*

## Overview

**Serena** is an open-source Python Model Context Protocol (MCP) server that gives coding agents IDE-grade symbol navigation and editing (`find_symbol`, `find_referencing_symbols`, `replace_symbol_body`, `insert_after_symbol`) backed by live Language Server Protocol (LSP) servers or JetBrains IDE backends, plus lightweight Markdown project memories.

## Four Concerns Mapping

| Concern | Coverage | Notes |
| --- | --- | --- |
| **[1. Behavioral Truth](../02-Behavioral-Truth.md)** | **Not addressed** | Optional Markdown memory files store freeform project notes, not a structured or verifiable behavioral baseline. |
| **[2. Implementation Truth](../03-Implementation-Truth.md)** | **Primary (live intra-language LSP queries)** | Resolves exact symbol definitions and cross-file references live through language servers with zero static catalog files to maintain. Stops at language-server boundaries (cannot inherently trace a frontend `fetch` to an HTTP route handler or SQL table, or map symbols back to user behaviors). |
| **[3. Change Proposals](../04-Change-Proposals.md)** | **Not addressed** | Agents query references on demand while investigating a prompt; Serena defines no change-proposal artifact. |
| **[4. Change Execution](../05-Change-Execution.md)** | **Supporting MCP toolset** | Exposes semantic symbol-level read/edit tools to any MCP-compatible agent harness (Claude Code, Codex, Cursor, etc.), avoiding line-number drift on large files. |

## Strengths & Trade-offs

- **Where it shines:** Gives any MCP-capable coding agent compiler-accurate "go to definition" and "find all references" inside a language without maintaining static function inventories by hand.
- **Where it stops or couples concerns:** Depends on per-language LSP server startup, environment configuration, and toolchain health; LSP references are intra-language static references (not cross-service HTTP/SQL/queue hops and not behavior-to-code bindings); provides no Behavioral Truth or post-change baseline reconciliation.
- **Complements well with:** Lightweight cross-boundary contract/behavior maps (such as [SourceSpec](sourcespec.md)): let curated/runtime maps bridge `Behavior ↔ API ↔ DB`, and let Serena handle intra-language helper call chains underneath each entry point.

## Basis of This Assessment (Docs vs. Hands-On Testing)

- **Based on documentation & source inspection:** Inspected Serena's repository source (`mcp.py`, `agent.py`, `code_editor.py`, `solidlsp/ls.py`, `memory_manager.py`) and architecture to evaluate how it wraps LSP servers and Markdown memories for MCP clients.
- **Not yet tested in standardized benchmarks:** Serena has **not** been evaluated in controlled [`benchmarks/`](../../benchmarks/) runs comparing token cost, latency, and blast-radius accuracy against static catalogs or plain search.
