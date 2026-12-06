# OpenWiki

Up: [Approaches](README.md)

- **Category:** LLM-Compiled Codebase Wiki with Source Citations
- **Links:** [GitHub (`langchain-ai/openwiki`)](https://github.com/langchain-ai/openwiki)
- **Evidence basis:** **Documentation & source inspection** *(inspected source checkout + technical writeups; not benchmarked end-to-end)*

## Overview

**OpenWiki** is a local-first CLI and MCP-capable tool that uses coding agents to compile a repository into linked Markdown wiki pages where architectural and feature claims cite exact source file line ranges and content hashes, backed by a lightweight citation graph (`locate` and `expand` tools) and incremental staleness detection when underlying source lines change.

## Four Concerns Mapping

| Concern | Coverage | Notes |
| --- | --- | --- |
| **[1. Behavioral Truth](../02-Behavioral-Truth.md)** | **Partial (reverse-engineered from code)** | Generates readable feature and module summaries from the codebase, which helps onboarding—though bottom-up summarization from code cannot tell whether current code behavior is intended or a bug. |
| **[2. Implementation Truth](../03-Implementation-Truth.md)** | **Primary (citation-anchored prose + graph)** | Links prose architectural explanations to exact source line ranges and content hashes, exposing model-free local search and citation traversal via MCP. |
| **[3. Change Proposals](../04-Change-Proposals.md)** | **Not addressed** | Read-only orientation layer; does not structure pre-coding behavioral deltas. |
| **[4. Change Execution](../05-Change-Execution.md)** | **Post-change staleness detection** | Content-hash tracking deterministically flags which wiki claims went stale after source lines changed so pages can be incrementally refreshed. |

## Strengths & Trade-offs

- **Where it shines:** Directly attacks the biggest weakness of prose `architecture.md` docs—silent rot—by tethering every statement to hashed source line ranges so drift is detected mechanically when code moves or changes.
- **Where it stops or couples concerns:** A matching source hash only proves the cited lines have not changed, not that the LLM's prose claim was accurate to begin with or that an indirect dependency elsewhere did not alter runtime behavior; reverse-engineering docs from code also blurs Implementation Truth with Behavioral Truth.
- **Complements well with:** Human-authored, executable Behavioral Truth ([BDD](bdd-cucumber.md)) so product intent comes from humans while OpenWiki handles bottom-up subsystem orientation.

## Basis of This Assessment (Docs vs. Hands-On Testing)

- **Based on documentation, technical articles, & source inspection:** Reviewed LangChain's OpenWiki engineering posts/videos and inspected a local checkout of `langchain-ai/openwiki` (November 2026).
- **Not yet tested hands-on on project apps:** OpenWiki has **not** been run to generate or maintain a wiki across multi-story changes on [`benchmarks/`](../../benchmarks/) targets yet, so LLM generation/refresh token costs and false-positive staleness rates in daily development remain untested firsthand.
