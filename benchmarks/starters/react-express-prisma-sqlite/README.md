# React + Express + Prisma + SQLite Starter

Minimal, domain-free starter template for [Four Concerns benchmarks](../../README.md).

## What Is Included (Plumbing Only)

- **Backend:** Node.js + Express + TypeScript (`server/`)
- **Database:** SQLite via Prisma ORM (`prisma/schema.prisma`, zero domain models)
- **Frontend:** React + Vite + TypeScript (`src/`, empty semantic shell)
- **Quality & Test Plumbing:** TypeScript typechecking, ESLint flat config, Vitest + Supertest health test
- **Operational Hooks:** `GET /health` (verifies Express + SQLite connectivity) and deterministic `db:reset` / `db:seed` scripts

Contains **zero** domain features and **zero** methodology files.

## Commands

```bash
npm ci                 # Install pinned dependencies
npm run db:generate    # Generate Prisma client
npm run db:reset       # Reset SQLite DB, apply schema, and run prisma/seed.ts
npm run dev            # Run Express API (3001) + Vite dev server (3000)
npm run typecheck      # Typecheck client and server
npm run lint           # Run ESLint
npm test               # Run Vitest suite
npm run build          # Build client + server into dist/
npm start              # Serve built client + API from one Node process (PORT=3000)
```

## Starting a Benchmark Run from This Starter

Copy this directory into `benchmarks/<app>-spec/implementations/<run-name>/` (excluding `node_modules/`, `dist/`, and `.data/`), initialize a fresh Git repo inside that directory, record the starter commit hash in your initial commit or `RUN.md`, and launch your coding agent directly inside `implementations/<run-name>/`.
