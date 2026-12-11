# Members-only textbooks in the problem bank

The ten members-only textbooks (`problem-bank/private-textbooks.mjs`) enter the problem bank as **members-only**
sources: verified members get their problems in search, the rated problem list and today's set like any other
textbook; nobody else gets them anywhere: not in search, listings, counts, recommendations, photo search or by id.
Feynman is lectures (volumes and chapters, no problems), so it stays in the viewer only.

## How admission works

- **Authority:** each source's registry `source_json` has `"visibility": "members"` (store.mjs accepts it; route-import
  copies it into `bank_source_routes`). The bank API (`community/src/problem-bank.js`) reads it on every path that
  resolves a source: a members-only source is a 404 for everyone else, exactly like an unknown id, and search drops its
  rows after the query even if the search database were missing the filter below.
- **Fast filter:** the search database's `bank_source_visibility` table lists the members-only sources, so search,
  the rated list, counts and listings exclude them in SQL before pagination for non-members.
- **Who is a member:** the Worker (`problem-bank/worker.mjs`) confirms the bearer session with the community service
  (`/api/me`) and applies `isVerifiedMember` from `private-textbooks.mjs`, the same check as the private textbook viewer
  (a signed-in account that has finished sign-up). It passes `member: true` to the bank route only then; the route
  never infers membership from `user` itself, and any other caller (service bindings, tests) sees public sources only.
  Source/search reads with a bearer are now authenticated (anonymous ones still never are); a session that cannot be
  confirmed is served as a guest. Member answers carry `X-Robots-Tag: noindex` and `Vary: Authorization`.
- **Frontend:** `practice.js` sends the learner's session with bank reads, so `bookItems()` picks the members-only
  books up for members with no client-side rule.
- **Static site:** no sitemap, SEO builder or static page reads the bank (`tests/test-private-books-not-public.cjs`).

## Ratings

Every problem is rated by reading it, on the problem list's scale (see `RATING.md`). The ledgers in `ratings/` are
keyed by book and locator (chapter/number, `~k` for a repeated number; `locators.mjs`), not by question id, so they
survive pack corrections and do not depend on the source receipts. They contain no book text.
`python3 tools/problem-bank/private-books/check.py` checks them.

## Owner's import (after review; nothing here writes to D1 or R2)

1. Copy the viewer release (manifest, `<book>/index.json`, `<book>/<n>.json`, from the release and its
   `inherit_from`) to a private folder. Optionally copy `media/<pack_sha256>.bin` for the figure packs (Savchenko).
2. Write the private `SOURCES.json` from the intake's `verified-sources.json` (Drive ID and revision, or URL origin;
   PDF SHA-256; page count; subjects; level). A book left out is skipped and listed in the report.
3. `node tools/problem-bank/private-books/build-import.mjs --pack PACK --sources SOURCES.json --out OUT --release SHA [--media MEDIA]`
4. Apply in this order:
   1. `OUT/search-members.sql` to `haslalab-problem-bank-search` first. It creates `bank_source_visibility` and hides
      the sources before any document exists, then adds catalogue rows and the rated facets.
   2. The question import: `import-manifest.json` / `import-questions.json` through `route-import.mjs` and the usual
      copy receipts and registry SQL.
   3. `OUT/registry-members.sql` to the registry (display titles, figure policies).
   4. `search-documents.jsonl` through `build-search-index.mjs`.
   The Worker needs no new secret or variable; `keep_vars` stays on.
5. Check: anonymous `GET /api/problem-bank/search?kind=book&collection=physics` shows none of the new sources; a
   member's does; `/status` differs by the imported count.
