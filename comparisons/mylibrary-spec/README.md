# MyLibrary Specification (`mylibrary-spec`)

A self-contained, contamination-resistant **Tier 1 web application specification** for evaluating software development workflows and LLM-assisted methodologies apples-to-apples.

## Current Maturity

- [x] Starter PRD drafted ([PRD.md](PRD.md))
- [ ] Sequenced User Stories (`stories/`, build-up + post-v1 evolution)
- [ ] Local mock ISBN API server fixture
- [ ] Story-tagged black-box Playwright acceptance suite

## How This Spec Is Used

Rather than handing an implementation team a monolithic upfront architecture plan, MyLibrary emulates realistic iterative delivery:

1. Start from the shared [PRD.md](PRD.md) (roles, glossary, non-negotiable domain invariants, and observable boundaries).
2. Implement sequenced **User Stories** one by one (initial v1 build-up stories followed by post-v1 evolution stories).
3. Verify each story against an independent, story-tagged black-box acceptance suite (running all prior stories alongside the new story to detect regressions).

Internal architecture (database layout, REST vs. RPC/server actions, folder structure, styling) is intentionally left unconstrained by this specification.

## Repository Layout

- [PRD.md](PRD.md) — Shared Starter PRD
- `implementations/` — Directory for isolated, standalone Git repositories (one per methodology run; gitignored by `mylibrary-spec`). See [implementations/README.md](implementations/README.md) for isolation rules.
- `stories/` *(planned)* — Sequenced User Stories
- `acceptance/` *(planned)* — Local mock ISBN server fixture and story-tagged Playwright suite
