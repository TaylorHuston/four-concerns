# Isolated Implementations

Each subdirectory under `implementations/<name>/` is a **separate, independent Git repository** stamped out from the pinned Outline baseline (`48db71c`) for one methodology trial (gitignored by `four-concerns`).

## Isolation & Anti-Contamination Protocol

To keep methodology comparisons fair and prevent agents from leaking context across runs:

1. **Own directory & Git root:** Initialize each `implementations/<name>/` via `benchmarks/scripts/init-run.mjs` as its own standalone Git repository. Run metadata is stored outside the run repository in `.run-logs/<name>.md`.
2. **Launch agents inside the implementation directory:** Start LLM coding sessions with their working directory rooted directly at `implementations/<name>/` (or an external `--out` directory)—not at `outline-spec/` or any parent workspace—so the agent cannot browse sibling runs, future unpublished stories, or parent notes.
3. **Feed inputs incrementally:** `init-run.mjs` places `PRD.md` at the root of the run repository and relaxes Outline's blanket markdown file restriction in `AGENTS.md` so spec/workflow directories are allowed. Feed one User Story from `../user-stories/` at a time in sequence, starting a fresh session per story.
4. **No cross-peeking:** Never symlink or reference sibling `implementations/*` folders from inside a run, and keep the external acceptance suite outside the run repository.
