# OpenWiki

[All approaches](README.md)

- **Category** · Generated documentation with source citations
- **Sources** · [GitHub (`langchain-ai/openwiki`)](https://github.com/langchain-ai/openwiki)
- **Evidence** · November 2026 review of LangChain engineering material and inspection of a local `langchain-ai/openwiki` checkout.

OpenWiki uses coding agents to turn a repository into linked Markdown pages. Claims cite source ranges and content hashes. Its `locate` and `expand` tools help a reader move between an explanation and the underlying code.

## How it fits

| Concern | Role | How it works |
| --- | --- | --- |
| [Behavioral Truth](../02-Behavioral-Truth.md) | — | A generated summary describes what the code appears to do. A product owner still has to decide whether that behavior is correct. |
| [Implementation Truth](../03-Implementation-Truth.md) | Primary | Source citations connect architectural explanations to specific lines. Readers can follow those references without regenerating the prose. |
| [Change Proposal](../04-Change-Proposals.md) | — | The wiki helps with orientation. It doesn’t record a proposed change in behavior. |
| [Change Execution](../05-Change-Execution.md) | Supporting | Changes to cited source can flag pages for review after an edit. |

## Strengths and limits

A developer can begin with a subsystem explanation and inspect the cited code when a detail matters. Checking a hash tells you whether the cited text changed. An unchanged passage may still be wrong if the original summary misread the code or another dependency changed.

Pair the wiki with [accepted behavior examples](bdd-cucumber.md) to distinguish observed implementation from product intent.

## What remains untested

The [benchmark](../../benchmarks/) hasn’t measured generation cost, refresh effort or how frequently citation checks flag pages that still read correctly.
