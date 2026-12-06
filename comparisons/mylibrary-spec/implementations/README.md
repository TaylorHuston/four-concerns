# Isolated Implementations

Each subdirectory under `implementations/<name>/` is a **separate, independent Git repository** representing one methodology's implementation of MyLibrary (gitignored by `mylibrary-spec`).

## Isolation & Anti-Contamination Protocol

To keep methodology comparisons fair and prevent agents from leaking context across runs:

1. **Own directory & Git root:** Initialize each `implementations/<name>/` as its own standalone Git repository (with its own `AGENTS.md` if applicable to that methodology).
2. **Launch agents inside the implementation directory:** Start LLM coding sessions with their workspace / working directory rooted directly at `implementations/<name>/`—not at `mylibrary-spec/` or any parent workspace—so the agent cannot browse sibling implementations, future unpublished stories, or unrelated notes.
3. **Feed inputs incrementally:** Copy or provide only `PRD.md` at start, then feed one User Story at a time in sequence. Keep the shared black-box acceptance suite external to the implementation repo.
4. **No cross-peeking:** Do not symlink or reference sibling `implementations/*` folders from inside an implementation.
