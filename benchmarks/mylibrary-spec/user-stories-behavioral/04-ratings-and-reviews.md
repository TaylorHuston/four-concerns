# Story 04 — Quarter-Star Ratings & Community Reviews

Let signed-in users rate books using quarter-star precision (like StoryGraph: `0.25` up to `5.00`) and optionally write a review on `/books/:isbn13`, with the ability to edit or delete their own review. Each reader should only be able to leave one rating/review per book, and nobody should be able to modify someone else's review.

Show community reviews along with the book's public average rating and rating count on both `/books/:isbn13` and `/catalog` cards. If a reader abandoned a book (`dnf`), don't let their rating affect the book's public rating summary.
