# 02 — Behavioral Truth

## What It Is

**Behavioral Truth** is a durable, current-state representation of what the software does _right now_ from the perspective of its users and external callers: its capabilities, business rules, and observable outcomes under both valid and invalid inputs.

More than any other concern, Behavioral Truth optimizes for **human judgment**. Tools and agents can extract ASTs and call graphs mechanically, whereas only a human can decide whether the software _should_ behave a certain way. If a person cannot read Behavioral Truth quickly and spot an incorrect business rule, the format has failed its primary job.

## Common Approaches & Where They Fall Short

Teams try to capture what software does in many ways: PRDs, design docs, Use Cases, EARS (`WHEN ... SHALL ...`) requirements, BDD `.feature` files, and various spec-driven Markdown formats. Across most of them, four recurring problems show up:

1. **Point-in-time snapshots instead of living state.** PRDs and design docs are usually written once to get a project approved. Ten features later, nobody updates the original PRD, so it reflects what was pitched months ago rather than what the app does today.
2. **Implementation leakage.** Mixing database column names, internal function names, or framework specifics into behavioral specs means internal refactors constantly break or dirty the spec, even when nothing changed for the user.
3. **Written for engineers instead of users.** Organizing specs strictly around internal modules ("auth service", "queue worker") misses how users actually interact with and report issues in software. Users do not report that the authentication module failed; they report that clicking the login button showed a strange error.
4. **Treating a ticket backlog as a spec.** Jira tickets, Linear issues, and merged PRs are an event stream of historical deltas, not a current baseline. Figuring out what an application does today by reading 400 closed tickets is like trying to work out your current bank balance by reading five years of receipts.

### Outside-In Formats & Why Executable Specs Win

Starting from the user's desired outcome and working backwards makes **living User Stories** a strong default for end-user software—not in the ticket-tracker sense where a story is closed and forgotten at the end of a sprint, but as a permanent, in-place description of what a user can currently do. Different systems can pair or swap in normative Requirements (for cross-cutting guarantees like privacy, security, and rate limits) or state machines for complex backend lifecycles.

Across any of those paradigms, **mechanically verified specs are strongly preferred over passive prose.** Humans still need to author and approve Behavioral Truth (auto-generating specs from source code just documents bugs as intended behavior), so the goal is programmatic *verification*, not blind generation. A hand-written `some_story.md` file is better than nothing on day one, yet nothing stops the codebase from drifting away from it silently. In BDD tools like Cucumber, a Gherkin `.feature` file (`Feature` framed as `As a / I want / So that`, broken into `Rule`s and concrete `Given / When / Then` `Scenario`s) reads just as clearly to a human while wiring each scenario directly to executable checks that fail the build as soon as behavior drifts.

---

## Evaluating Solutions

### Requirements & Litmus Tests

| Requirement | Litmus Test & Pass Criteria |
| --- | --- |
| **Implementation-Opaque:** Speaks strictly in actors, domain concepts, inputs, observable outputs, and invariants; zero file paths, function names, table names, or UI component identifiers. | **Pure Refactor Diff Test:** Rename 20 internal functions, split a database table, or swap web frameworks without changing user-facing behavior. **Target: `0 lines` changed in Behavioral Truth.** |
| **Human-First Readability & Skimmability:** Reads like clear product/domain prose with a zoomable hierarchy from high-level capabilities down to concrete rules and edge cases. | **Cold Reader 60-Second Test:** A reader unfamiliar with the code reads one spec unit in 60 seconds and accurately states _(a)_ the actor, _(b)_ what they can do, and _(c)_ what happens on invalid input. |
| **High Signal-to-Noise in Diffs:** Business rules are not buried inside code-pointer arrays or noisy serialization metadata. | **Subtle Bug in PR Test:** A PR subtly weakens a business rule (such as allowing empty titles or loosening a permission check). The rule change stands out immediately in the spec's `git diff`. |
| **Falsifiable & Concrete:** Every claim is backed by concrete happy-path and rejection/boundary conditions (`GIVEN / WHEN / THEN` or equivalent input-to-outcome rules). | **Test-Gen Blindfold Test:** Hand _only_ Behavioral Truth (zero source-code access) to an engineer or LLM. They can write an accurate black-box acceptance test suite covering happy paths and edge cases. |
| **Present-Tense, State-Integrated:** Describes what the software does _today_; edited in place rather than accumulating chronological ticket history. | **10-Change Accretion Test:** After 10 separate feature changes over 6 months, Behavioral Truth still reads like a unified product manual rather than a graveyard of ticket-named micro-files. |
| **Granularly Addressable:** Individual rules and scenarios expose stable, predictable identifiers so Implementation Truth and Change Proposals can target one behavior precisely. | **Pointer Precision Test:** Implementation Truth or a Change Proposal can reference one specific rule or scenario (e.g., `manage-tasks#empty-task-list`) and validate mechanically that the target exists and is not orphaned. |

### Decoupling via Addressable Behaviors + External Mapping

Behavioral Truth stays clean when it exposes stable behavioral addresses (an ID, scope, preconditions, trigger, and expected outcomes) while keeping code and test pointers in a separate **traceability/binding map** owned on the [Implementation Truth](03-Implementation-Truth.md) side.

Because every behavioral unit reduces to **Address + Scope + Condition/Trigger + Expected Outcome**, different paradigms plug into the same boundary cleanly:

| Behavioral Paradigm | Best For | How It Organizes Behavior | Example Address |
| --- | --- | --- | --- |
| **Living User Stories + Scenarios** _(e.g., Gherkin `.feature`)_ | End-user apps, SaaS workflows | Actor → Outcome → Rules → `GIVEN / WHEN / THEN` Scenarios | `story:manage-tasks#complete-task` |
| **Normative Requirements** _(`SHALL` / EARS / RFC-style)_ | Systems software, APIs, security/privacy invariants | System Invariant → `WHEN <trigger>, SHALL <response>` | `req:auth-tokens#expired-jwt-rejected` |
| **Domain Capability / Use-Case Spec** _(DDD / Cockburn)_ | Multi-domain backends, enterprise platforms | Domain / Capability → Main Success Flow + Extensions | `domain:billing/invoice#card-declined` |
| **State Machine / Protocol Spec** _(TLA+, XState, state tables)_ | Order lifecycles, workflow engines, protocols | State + Event → Guard → Next State + Side Effect | `state:order-lifecycle#paid-to-refunded` |
| **Property / Algebraic Invariants** | Compilers, parsers, cryptography, pure libraries | Formal invariant (`parse(format(ast)) == ast`, conservation laws) | `prop:ledger#double-entry-zero-sum` |

### Self-Maintenance & Drift Tripwires

If Behavioral Truth were generated purely from code, it could never catch a bug; it would simply document the bug as intended behavior. If maintained purely by hand without guardrails, it drifts out of date. Separating **deterministic drift detection** from **intent-checked updates** avoids both traps:

1. **Structural & Purity Checks:** Mechanically verify unique stable behavior IDs, complete condition/outcome clauses, valid internal links, and a **zero-implementation-leakage lint** that rejects file paths, symbol IDs, or code blocks inside behavioral specs.
2. **Drift Tripwires (via Implementation Truth bindings & tests):**
   - _Touched-Behavior Tripwire:_ When a diff modifies code or tests mapped to a behavior ID, flag that behavior as _"Implementation changed — behavioral check required."_
   - _Unmapped-Surface Tripwire:_ When a diff introduces a new public route, external operation, or end-to-end test not mapped to any behavior ID, fail closed until mapped or explicitly scoped out.
   - _Verification Tripwire:_ Every accepted behavior links to verification evidence; if its verifying test is deleted or fails, verification fails.
3. **Three-Way Reconciliation (`Baseline + Proposal + Actual Diff & Test Evidence`):**
   - _Pure refactor:_ Code changed, tests pass, observable behavior unchanged → `0` edits to Behavioral Truth.
   - _Intentional behavioral change:_ Actual diff and test evidence match the approved [Change Proposal](04-Change-Proposals.md) → update Behavioral Truth in place for human review.
   - _Unintended regression or silent weakening:_ Actual behavior contradicts Behavioral Truth without an approved Change Proposal, or a `base..candidate` diff weakens/deletes a pre-existing executable scenario to make the suite pass → fail closed and surface the conflict rather than rewriting the spec to legalize a bug.
   - _Un-specced brownfield baseline:_ Before changing legacy code that lacks behavioral specs, run a three-way audit (observed code vs. existing tests vs. product owner intent) so legacy bugs are flagged as suspicious rather than canonized as intended behavior.
