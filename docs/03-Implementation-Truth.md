# 03 · Implementation Truth

Implementation Truth is a navigable account of how the current software works. It connects entry points, functions, data, configuration and tests to each other and, where possible, to [accepted behavior](02-Behavioral-Truth.md).

A useful map gives you a place to start reading and a way to check what you find. It should also show where the evidence runs out.

## MyLibrary from the shelf to the annual goal

You’re reviewing the reread change. The shelf lets a reader correct a mistake or record another attempt. How can you tell whether those actions leave different histories?

Here’s how to follow the [completed benchmark implementation](https://github.com/TaylorHuston/mylibrary-bench-sdd-sourcespec-sol62/tree/c41fe7d73761b182122b18302ec4cb08f3869484). The links point to one revision so you can check each step.

1. Start with the [reread scenarios](https://github.com/TaylorHuston/mylibrary-bench-sdd-sourcespec-sol62/blob/c41fe7d73761b182122b18302ec4cb08f3869484/features/re-reads.feature#L4-L15). A correction edits the current read. A reread adds a session.
2. Follow the [two routes](https://github.com/TaylorHuston/mylibrary-bench-sdd-sourcespec-sol62/blob/c41fe7d73761b182122b18302ec4cb08f3869484/server/catalog.ts#L97-L100). Updating the shelf calls `saveShelf`. Adding a session calls `addReadSession`.
3. Both handlers use [`writeShelf`](https://github.com/TaylorHuston/mylibrary-bench-sdd-sourcespec-sol62/blob/c41fe7d73761b182122b18302ec4cb08f3869484/server/shelf.ts#L115-L171). The operation determines whether the app updates an existing session or creates one.
4. Check how the [annual goal](https://github.com/TaylorHuston/mylibrary-bench-sdd-sourcespec-sol62/blob/c41fe7d73761b182122b18302ec4cb08f3869484/server/library.ts#L71-L79) counts sessions. The [yearly statistics](https://github.com/TaylorHuston/mylibrary-bench-sdd-sourcespec-sol62/blob/c41fe7d73761b182122b18302ec4cb08f3869484/server/reading-stats.ts#L9-L36) use the same filter for finishes, then group ratings by book.

You can now explain why an edit to one handler could change a reader’s goal, even if nobody touched the goal page. You also know where to check whether the two totals agree.

## Follow a change in the other direction

Start with the field `Book.pageCount`. Before changing how missing page counts work, find the rules you might break. These results come from running two [SourceSpec](approaches/sourcespec.md) queries against the revision above with browser observations from the benchmark.

```bash
sourcespec inspect Book.pageCount
sourcespec impact Book.pageCount --all
```

| Query | What it found |
| --- | --- |
| `inspect` | Two readers of the field, `writeShelf` and `loadReadingStats` |
| `impact --all` | Four candidate rules covering five scenarios, all in `yearly-reading-stats.feature` |

The second result missed an important use. The [shelf rule](https://github.com/TaylorHuston/mylibrary-bench-sdd-sourcespec-sol62/blob/c41fe7d73761b182122b18302ec4cb08f3869484/features/personal-reading-shelves.feature#L59-L69) limits progress to the book’s length. A reader can enter a percentage when the length is unknown. The [validation code](https://github.com/TaylorHuston/mylibrary-bench-sdd-sourcespec-sol62/blob/c41fe7d73761b182122b18302ec4cb08f3869484/server/shelf.ts#L92-L101) uses that same field.

A deterministic lookup can return the same incomplete answer every time. Compare the list of readers with the behaviors you found. Investigate any reader whose path stops short of a rule. In SourceSpec, `--all` expands grouped results. It can’t recover a missing link. A fresh checkout without recorded browser requests may also yield different results.

## Help a developer get their bearings

Someone maintaining an application written largely by agents may recognize the screens and know very little about the code behind them. A list of hundreds of functions gives that person another search problem. Start with the parts they recognize and let them follow one interaction at a time.

For MyLibrary, the useful explanation is that the shelf records attempts, the goal counts finishes and the average counts distinct rated books. Once you know that, you can predict what should happen when a reader finishes the same book twice. Links to the relevant functions and tests let you check your prediction.

### How to test whether the map helps

Give developers unfamiliar with an application the same revision and a bounded question. For example, ask what would change if readers could record page progress without a known book length. Have one group use ordinary search and source inspection, and give the other group the map as well.

Ask each developer to explain the path, name the affected behaviors and propose checks before editing. Compare their answers against the source, tests and an independently reviewed change. Record time, missed dependencies, false leads and help needed. Count setup and maintenance separately.

This is a proposed experiment. The [MyLibrary runs](../benchmarks/mylibrary-spec/SUMMARY.md) measured agent work. They didn’t measure how quickly a developer understood an unfamiliar codebase. Token usage alone can’t answer that question.

## Choose evidence for each link

| Evidence | What you can learn | What to check next |
| --- | --- | --- |
| [Architecture diagram](approaches/c4-model.md) | Which systems and modules should interact | Whether the deployed system still follows that design |
| [Compiler index](approaches/scip.md) or [language server](approaches/serena.md) | Definitions, references and calls the tool can resolve | Dynamic dispatch, generated code and calls across services |
| Routes, schemas and contracts | Which requests and data shapes the software accepts | Which clients depend on them and how the app uses the data |
| [Runtime observation](approaches/runtime-observation.md) | Which requests or functions ran during a particular interaction | What the test asserted, what ran in the background and which cases went untested |
| A reviewed link between a rule and a test | Why someone believes the test covers that rule | Whether the assertion still checks the promised outcome |

On a small project you may be able to answer these questions by reading a handful of files. As the connections get harder to follow, automate the lookups you repeat. Regenerate facts you can derive from code. Keep human explanations for decisions and relationships the tools can’t infer.

## Evaluate a solution

| Test | What to look for |
| --- | --- |
| Human comprehension | Can a new developer explain an unfamiliar workflow, its dependencies and its tests? Measure time and accuracy. |
| Navigation in both directions | Start with a bug report and locate the handler, data and relevant check. Start with a field and identify candidate behaviors. Record misses and false leads. |
| Cross-boundary lookup | Rename a field that crosses an API. Which storage, server and client references does the tool find? |
| Broken links | Rename a referenced function. The map should refresh derived links and report unresolved manual ones. |
| Maintenance | Move twenty helpers. Count manual repairs, review effort and unrelated changes to generated files. |
| Unmapped behavior | Add a public route. Can a reviewer see that it has no known behavior or test, or that it falls outside the tool’s scope? |
| Uncertainty | For an indirect caller, can the reader distinguish a possible call, an observed request and a verified outcome? |

Next · [Change Proposals](04-Change-Proposals.md)
