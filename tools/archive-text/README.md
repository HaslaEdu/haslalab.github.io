# Archive problem text (archive-text-v1)

The olympiad archive (`#/problems`, about 2,321 problems in `tools/problemset/codex/batches/`) exists only as paper
PDFs. This pipeline turns each paper into per-problem text (original + English + Korean, LaTeX math), sub-questions,
points and cropped figures, and loads them into the existing private problem bank as **contest** sources, so the
problem-bank worker can serve text and figures instead of the PDF. It adds no new storage format: the bank's own
import (`tools/problem-bank/store.mjs`) and figure registry (`bank_figure_variants`, R2 `figures/<sha256>.png`) are
used as they are.

| File | What it does |
| --- | --- |
| `PROMPT.md` | Instructions for one agent doing one batch (read this for the record format). |
| `batches/` | Work batches. `pilot.jsonl`; `p1-NNN` papers without English (TST and national olympiads); `p2-NNN` papers without Korean; `p3-NNN` the rest. Made by `make-batches.mjs`. |
| `extract.py` | Downloads a batch's PDFs into a work directory outside Git; rough text per page (pdftotext, tesseract for scans), page images with a coordinate grid, candidate figure boxes. |
| `crop.py` | Cuts figures by page + normalized bbox (pdftoppm, margins trimmed) into `figures/<id>/<fig>.png` and records their hash and size in the result file. |
| `relabel.py` | Replaces foreign-language words inside cropped figures (`relabel/<set>.json`: pixel boxes and text) and records the new hashes. A `{lang: text}` text draws `<fig>_<lang>.png` for every site language, recorded as `figures[].variants`; the practice page shows the reader's language, else English. Needs `apt-get install fonts-noto-cjk fonts-noto-core`. Run it again after any re-crop. |
| `check.mjs --check` | Validates result files: problem count, required languages, identical math spans across languages, KaTeX, figure files and references, page boxes. |
| `build-import.mjs` | Results → private import files (see below). Writes files only. |
| `jee.py`, `jee-sources.json` | JEE Main and JEE Advanced: the official papers and answer keys (`inventory`: what exists and is reachable) and their physics-only batches `jee-NNN` (`batches`: one paper or shift a line, with the physics pages, the question numbers and the official answers read from the key). See PROMPT.md, "JEE papers". |
| `results/<batch>.jsonl` | One record per archive problem (committed). |
| `figures/<id>/*.png` | Cropped figures (committed, like the daily problems' figures). Source PDFs are never committed. |

Tools: poppler (`pdftotext`, `pdftoppm`, `pdfinfo`), Python 3 with Pillow and numpy (optional, for grid, trimming and
figure candidates), `tesseract` with the paper's language data for scanned papers (`apt-get install tesseract-ocr
tesseract-ocr-vie …`), Node 22. No model API: cleaning, LaTeX and translation are done by the agent.

## Record → problem bank

`build-import.mjs` maps records onto the bank's version-1 import:

- **Source** = one paper PDF: `origin {kind: "url", url: <paper URL>, attribution: "<contest name> <year>",
  license_identifier: "LicenseRef-NotEstablished", license_url: <paper URL>}` (no reuse licence is claimed),
  `revision: "sha256:<PDF hash>"`, `catalogue {kind: "contest", competition, year, problem_type, discipline}`,
  `level: "olympiad"`. Single papers get `expected_question_count` and `extraction_complete` when every record is
  complete; whole-exam PDFs split over many archive ids do not.
- **Question** = one problem: locator `theory/<code>` (one problem in the paper) or `theory/<code>/<n>`
  (`experiment/…` for E codes), `original_number` = printed number, `subjects` from the problem or the archive field,
  `context.catalogue` (competition, year, problem code, titles), `context.parts` (sub-question labels and points),
  `context.points`, `context.archive_id`, transcription notes; `unresolved_source` for partial records.
- **Versions**: one per language; the paper's language is `original`, the others `translation`; all `pending`. The
  text is the blocks in order, sub-questions as `**1a.** (2 points) …`, figure markers as `[Figure 1a]`.
- **JEE** (batch lines with `section`): the source is the whole exam PDF (`whole`), titled `JEE Main 2025 Apr 2 · Shift 1
  (Physics)`; `level` `high_school`; catalogue `round` = the shift or paper (`Apr 2 · Shift 1`, `Paper 1`),
  `problem_code` `T12/26` (paper code / printed question number), `original_number` the printed number. A question's
  printed choices follow its text (`(1) …`, `(A) …`) and `context.choices` lists their labels; the official key's answer
  is `context.answer` (`{kind, accepted, key, source}`), never part of the text. Its rating is the problem list's row
  `<paper id>-Q<n>` (`context.problem_list_id`), written by the transcriber (`rating` in the record,
  `tools/problemset/text-ratings.mjs`).
- **Assets**: each figure is a `figure` asset with key `figures/<sha256>.png` and its page box; `assets_complete`.
- **Registry**: per figure a `bank_asset_display_policy` row (`inline`, or `blocked` when it shows an answer) and, for
  givens-only figures, a `bank_figure_variants` row pointing at `figures/<sha256>.png`, which
  `problem-bank/worker.mjs` serves at `/api/problem-bank/figures/f_…`.

```
node tools/archive-text/build-import.mjs --out PRIVATE_DIR [tools/archive-text/results/<batch>.jsonl …]
```

writes `manifest.json`, `questions.json`, `import.sql`, `registry.sql`, `routes.sql`, `search-NNN.sql`,
`r2-upload.sh` and `summary.json` to PRIVATE_DIR (refused inside the checkout). It checks every file first and loads
all the SQL, twice, into in-memory SQLite databases. `routes.sql` (`bank_source_routes`, which admits a source to the
site) and `search-NNN.sql` (`bank_search_documents` en/ko, `bank_question_catalogue`, `bank_question_facets`; made by
`build-search.mjs`, at most 900 KB a file) are what make the questions listed and searchable. Facet ratings: the
archive's Codex rating in `tools/problemset/ratings.json`, else `practice/problemset.json`, else 1500; stars from the
rating bands. Applying is `.github/workflows/archive-text-import.yml` (manual; `dry_run` by default), in this order:
`r2-upload.sh` (bucket `haslalab-problem-library`), `import.sql`, `registry.sql` and `routes.sql` on
`haslalab-problem-bank`, then `search-*.sql` on `haslalab-problem-bank-search`. Re-running is idempotent; a corrected record replaces the current language versions and
keeps the old ones as inactive history.

## Running the work

```
node tools/archive-text/make-batches.mjs            # regenerate batches (default about 8 problems each)
node --test tools/archive-text/test-archive-text.mjs
node tools/archive-text/check.mjs --check           # every results file
```

Give each agent one batch and `PROMPT.md`; it returns one pull request with `results/<batch>.jsonl` and
`figures/<id>/`. Work through `p1-*` first (English for TST and national papers), then `p2-*` (Korean for IPhO, APhO,
…), then `p3-*`.
