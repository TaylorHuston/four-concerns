# Story 01 — Local Authentication & Application Shell

**Phase:** v1 Build-Up  
**Builds on:** Baseline starter (running app + `GET /health` + `db:reset`) and `PRD.md`

## Goal
Add seeded local authentication and the authenticated application shell so visitors must sign in before using MyLibrary, and signed-in users can see their active identity/role and navigate between primary sections.

## Required Behavior
- **Deterministic seeded accounts:** Running the documented reset/seed command initializes the pinned local accounts from `PRD.md`:
  - `reader1@mylibrary.local` / `password123` (`reader`)
  - `reader2@mylibrary.local` / `password123` (`reader`)
  - `librarian@mylibrary.local` / `password123` (`librarian`)
- **Route & server protection:** Unauthenticated visitors attempting to open protected views (such as `/catalog` or `/my-library`) are redirected to `/login`. Unauthenticated requests to protected server operations are rejected (`401`).
- **Sign in & sign out:**
  - Submitting valid credentials establishes a session that survives full page reloads and lands the user on `/catalog`.
  - Submitting invalid credentials displays a clear inline error message and preserves the entered email/username without crashing.
  - Submitting while a sign-in request is in flight disables duplicate submission.
  - Signing out clears the session on the server and returns the user to `/login`, after which navigating back to protected routes redirects to `/login`.
- **Authenticated navigation shell:** All authenticated pages render semantic landmarks (`nav` and `main`) displaying the signed-in user's identity and role, links to Catalog (`/catalog`) and My Library (`/my-library`), and a Sign Out control.
- **Error states:** Visiting an unknown route renders a clear `404` Not Found state; attempting a forbidden action or view renders a clear unauthorized/forbidden state rather than an unhandled error page.

## Edge Cases
- An already signed-in user visiting `/login` is redirected to `/catalog`.
- Submitting the sign-in form with blank fields displays field-level validation errors without triggering a server crash.
- `GET /health` remains accessible without authentication and returns `200 OK` when the app and database are ready.

## Observable UI & Route Contract
- Routes: `/login`, `/catalog`, `/my-library`, and unauthenticated `GET /health`.
- Accessible form controls for credentials and submit action on `/login`, plus accessible navigation links (`Catalog`, `My Library`) and a `Sign Out` button inside `<nav>`.
- Usable on both desktop and mobile viewports.
