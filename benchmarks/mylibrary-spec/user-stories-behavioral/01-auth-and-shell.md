# Story 01 — Sign-In & App Shell

MyLibrary is a private app — people should have to sign in with one of the seeded local accounts before browsing the catalog or viewing their personal library. Once signed in, their session should stick across refreshes, and every page should show who they're signed in as (along with their role), links to Catalog (`/catalog`) and My Library (`/my-library`), and a way to sign out.

Make sure sign-in handles mistakes gracefully (wrong password, blank fields, accidental double-clicks while signing in) and that unknown pages or unauthorized views show clear error states instead of crashing.
