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

## Owner's import (nothing here writes to D1 or R2; the workflow does, when the owner runs it)

The workflow **Private books import** (`.github/workflows/private-books-import.yml`, manual) does everything on the
runner from the private bucket, read only. Nothing is uploaded or staged by hand, and no book text reaches the
checkout, the logs or an artifact.

1. Run it with `dry_run` on (the default) and the release to import. It fetches the pack, the intake receipts and the
   figure media packs (`fetch-intake.py`, every object checked against its digest), builds (`build-import.mjs`) and
   stages (`stage.mjs`). It prints per-book counts, the held and skipped books, `import_questions_sha256` and the
   SHA-256 of every apply file.
2. Run it again with `dry_run` off and `confirm_questions` set to the count the dry run printed. It applies:
   1. `1-search/00-members.sql` to `haslalab-problem-bank-search`: the `bank_source_visibility` rows first, so the
      sources are hidden from guests before any document exists, then catalogue rows and the rated facets. The run
      stops here if the visibility rows are not there.
   2. `2-registry/10-<book>.sql` (one transaction per book), `20-routes.sql` (`source_json` carries
      `visibility: "members"`) and `30-members.sql` (display titles, figure policies) to `haslalab-problem-bank`.
      Every source is routed to the registry database itself, so no cross-database copy is involved.
   3. `3-search/batch-*.sql` (the search documents) to `haslalab-problem-bank-search`.
   Then it compares per-source counts (questions, versions, figures, documents, rated facets, visibility) with the
   staged ones and fails on any difference. Every file is an upsert, so a re-run is harmless.

To re-check an import without applying anything, run it with `verify_only` on (and `dry_run` either way). It runs only
the read-only count check. The checks parse wrangler's `--json` output with `verify-counts.mjs`, which tolerates the
banner and warnings wrangler can print before the JSON, and run their SELECTs through `--command`.

The same steps run locally:
`python3 -I fetch-intake.py --release SHA --out DIR`, then
`node build-import.mjs --pack DIR/pack --sources DIR/SOURCES.json --media DIR/media --out OUT --release SHA`, then
`node stage.mjs OUT`; apply `OUT/apply` in the numbered order.

Receipts: `fetch-intake.py` takes each book's Drive ID, PDF SHA-256, byte length and key from the intake's
`verified-sources.json`. It reads the page count from the PDF itself and uses `revision: "sha256:<pdf sha>"`. A book
with no receipt is skipped. To add one later (Halliday and 퍼펙트물리 have none yet), upload its PDF to
`sources/<sha256>.pdf` and add its receipt, in the same format, to `textbook-intake/2026-11-21/verified-sources-extra.json`.
Ratings for both books are already in `ratings/`.

Held back by the converter, listed in `report.json` / `summary.json`:
- rows with no English text (the catalogue needs an English basis);
- rows whose crop/page references all fall outside the receipted PDF. Six Guo Pei rows (8.04, 8.06, 8.10, 8.11,
  8.13, 8.19) point to pages 479–498 of a 478-page scan.
