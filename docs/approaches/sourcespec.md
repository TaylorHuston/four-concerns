# SourceSpec

[All approaches](README.md)

- **Category** · Local code navigation and change impact analysis
- **Sources** · [Repository](https://github.com/TaylorHuston/sourcespec) · [Worked example](https://taylorhuston.me/sourcespec/) · [CLI reference](https://github.com/TaylorHuston/sourcespec/blob/main/cli/README.md)
- **Evidence** · Hands-on development, CLI tests and [MyLibrary runs](https://github.com/TaylorHuston/four-concerns/blob/c92dcdb498431ea0ceedf210020e2454f4a37551/benchmarks/mylibrary-spec/RESULTS.md?plain=1#L574-L581). The paired run used revision `14e1478` of the `0.1.0` CLI.

SourceSpec lets a developer start with a familiar name and find related code in a TypeScript or JavaScript project. You can explore functions, routes, tables and tests without behavior specs. With Gherkin scenarios, you can also look for behaviors to recheck when code changes.

## How it fits

| Concern | Role | How it works |
| --- | --- | --- |
| [Behavioral Truth](../02-Behavioral-Truth.md) | Consumer | Reads existing Gherkin features, rules and scenarios. Matches steps to definitions. The team decides what behavior to accept. |
| [Implementation Truth](../03-Implementation-Truth.md) | Primary | Maps calls, test declarations, supported Express and Next.js App Router routes, Prisma schemas and supported decorator-based models. |
| [Change Proposal](../04-Change-Proposals.md) | — | The team can use any proposal format or workflow. |
| [Change Execution](../05-Change-Execution.md) | Supporting | `list` finds names, `inspect` follows relationships and `impact` suggests rules to recheck. The developer or agent makes and verifies the change. |

## What a link tells you

A static call or HTTP reference shows a possible path. A Gherkin match connects wording to a step definition. A request recorded during a browser scenario shows that the request occurred. The remaining path from server code to a database field may still come from static analysis.

The [browser test harness](runtime-observation.md) must record requests in `.sourcespec/cache/runtime-edges.json`. The CLI reads them when available. Shared requests can appear in many scenarios, so `impact` groups those results by default. Use `--all` to expand them.

A missing link can hide a real dependency. In [the page-count example](../03-Implementation-Truth.md#follow-a-change-in-the-other-direction), `inspect` found the shelf and statistics code. Even with `--all`, the reverse query returned only statistics rules. Check where the path stops before ruling out an effect.

## What the benchmark measured

The [first prototype](https://github.com/TaylorHuston/four-concerns/blob/c92dcdb498431ea0ceedf210020e2454f4a37551/benchmarks/mylibrary-spec/RESULTS.md?plain=1#L74) committed a 4,664-line function catalog. Anonymous callbacks made up 283 of its 384 entries. The later CLI derives a local graph in `.sourcespec/cache/graph.json`, so renames don’t require committed catalog updates. Its optional agent skill installs with `sourcespec init --skill`.

In [the paired comparison](https://github.com/TaylorHuston/four-concerns/blob/c92dcdb498431ea0ceedf210020e2454f4a37551/benchmarks/mylibrary-spec/RESULTS.md?plain=1#L600-L609), each setup completed nine stories on a roughly 3,300-line application. Both passed six stories on the first attempt and all 46 independent checks after repairs.

| Metric | SDD alone | SDD with SourceSpec |
| --- | --- | --- |
| Cost | $6.34 | $7.08 |
| Active time | 148 min 10 s | 139 min 44 s |
| Uncached input tokens | 777.5 thousand | 822.2 thousand |
| Cache-read tokens | 24.78 million | 30.34 million |
| Output tokens | 231 thousand | 240 thousand |

The paired run used more tokens in all three categories and cost $0.74 more. It finished 8 minutes 26 seconds sooner. The agent [used the CLI on three stories](https://github.com/TaylorHuston/four-concerns/blob/c92dcdb498431ea0ceedf210020e2454f4a37551/benchmarks/mylibrary-spec/RESULTS.md?plain=1#L631-L632). On Story 07 the paired run took 17 fewer turns and cost $0.13 less. One run per setup can’t isolate how much the tool contributed to those differences.

## What remains untested

A larger codebase with shared data and many callers might give the map more opportunities to help. The benchmark didn’t test that hypothesis or measure how quickly humans understood unfamiliar code. The [proposed comprehension test](../03-Implementation-Truth.md#how-to-test-whether-the-map-helps) measures time, missed dependencies and false leads.

The [CLI’s own scenarios](https://github.com/TaylorHuston/sourcespec/tree/a50622b2fa71f45655557196b44c0773f89c3ac3/cli/features) check command behavior separately from MyLibrary. At revision `a50622b` the suite contained 30 scenarios and 238 steps.
