# Story 08 — Review Flagging & Librarian Moderation

Let signed-in users flag another reader's community review on `/books/:isbn13` with a reason when they think it violates community guidelines. Add a librarian-only moderation queue at `/moderation` (linked from the nav only for librarians) where librarians can review open flags and either dismiss a flag or hide the review with a reason.

When a review is hidden, other readers shouldn't see its content and its rating shouldn't count toward the book's public rating summary anymore. The author should see a clear notice that their review was hidden by moderation.
