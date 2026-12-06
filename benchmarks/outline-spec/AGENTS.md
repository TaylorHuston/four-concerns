# Outline Spec Repository Guide

This directory holds the method-agnostic brownfield specification (Initiative PRD, sequenced User Stories, and future black-box Vitest API acceptance suite) for the **Outline — Knowledge Verification & Freshness Governance** benchmark target.

## Operating Rules

1. **Keep specifications behavioral and boundary-focused.** Define observable RPC API contracts (endpoints, request inputs, presented fields, status codes, policy abilities) and domain invariants so external API acceptance tests can run identically across every trial. Do not prescribe internal SQL DDL, Sequelize hook layout, helper class decomposition, or internal file structure.
2. **Keep implementations strictly isolated.** Candidate implementations live under `implementations/<name>/` (or an external `--out` directory) as separate, gitignored standalone Git repositories. Always launch coding agents directly inside an implementation's own directory so they cannot glean context from sibling implementations, future stories, or parent workspaces.
3. **Keep scope honest.** Do not mark stories or acceptance suites as implemented until they exist and are verified in this repository.
4. **Stay self-contained.** Do not commit machine-specific paths, private vault notes, or local environment secrets inside this specification directory.
5. **Respect Git authority.** Do not initialize Git, commit, branch, or push without explicit authorization.
