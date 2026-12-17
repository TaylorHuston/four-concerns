# SCIP / LSIF

[All approaches](README.md)

- **Category** · Portable code intelligence index
- **Sources** · [GitHub (`sourcegraph/scip`)](https://github.com/sourcegraph/scip)
- **Evidence** · July and November 2026 review of the protocol, symbol format and language indexers.

The Sourcegraph Code Intelligence Protocol (SCIP) defines a portable index format. A language indexer writes symbol information to an `index.scip` file. Tools can then look up definitions, references and implementations without keeping a language server running.

## How it fits

| Concern | Role | How it works |
| --- | --- | --- |
| [Behavioral Truth](../02-Behavioral-Truth.md) | — | The index describes symbols and references. It has no record of accepted user outcomes. |
| [Implementation Truth](../03-Implementation-Truth.md) | Primary | Language indexers such as `scip-typescript` and `scip-python` resolve references across files and packages. |
| [Change Proposal](../04-Change-Proposals.md) | — | The team can use symbol references to investigate a separate proposal. |
| [Change Execution](../05-Change-Execution.md) | Supporting | Re-indexing refreshes the available references after changes. The team owns verification. |

## Strengths and limits

Type information can distinguish unrelated symbols that share a name. The precision and coverage depend on the language indexer, the project’s build configuration and the age of the index.

An HTTP request can connect two services without a shared symbol. Use contracts or [runtime observations](runtime-observation.md) to investigate those connections.

## What remains untested

An earlier local experiment stopped during SQLite setup before integrating `scip-typescript`. No [benchmark](../../benchmarks/) has measured the effect on navigation time or missed dependencies here.
