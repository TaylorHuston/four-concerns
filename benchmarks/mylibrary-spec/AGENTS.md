# MyLibrary Spec Repository Guide

This repository holds the method-agnostic behavioral specification (Starter PRD, sequenced User Stories, and future black-box verification fixtures) for the **MyLibrary** benchmark target.

## Operating Rules

1. **Keep specifications behavioral, not architectural.** Define observable user outcomes, domain invariants, accessible UI expectations, and external adapter boundaries (`ISBN_API_BASE_URL`). Do not add prescriptive SQL schemas, forced REST payload contracts, or framework-specific component trees.
2. **Keep implementations strictly isolated.** Candidate implementations live under `implementations/<name>/` as separate, gitignored standalone Git repositories (never tracked inside `mylibrary-spec`). Always launch coding agents directly inside an implementation's own directory so they cannot glean context from sibling implementations, future stories, or parent workspaces.
3. **Keep scope honest.** Do not mark stories, mock servers, or acceptance suites as implemented until they exist and are verified in this repository.
4. **Stay self-contained.** Do not reference private workspace paths, vault notes, or local environment state inside this specification repository.
5. **Respect Git authority.** Do not initialize Git, commit, branch, or push without explicit authorization.
