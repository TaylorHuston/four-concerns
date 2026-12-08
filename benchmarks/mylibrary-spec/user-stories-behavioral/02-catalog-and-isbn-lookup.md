# Story 02 — Shared Book Catalog & Adding Books by ISBN

Build the shared catalog at `/catalog` where signed-in users can browse through books across pages, search by title, author, or ISBN, and sort the list (including by title and publication year) with bookmarkable URLs. Clicking a book should open its detail page at `/books/:isbn13` with its full metadata.

Any signed-in user should be able to add a book by entering an ISBN (10-digit or 13-digit, with or without hyphens/spaces). Check our own catalog first before reaching out to the external ISBN service. If the external service can't find the book or is down/slow, fall back smoothly to a manual entry form pre-filled with the ISBN so the user can still add it. Librarians — and only librarians — should be able to edit a book's metadata or delete a book from the catalog (with a confirmation step).
