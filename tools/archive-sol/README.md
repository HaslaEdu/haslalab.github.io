# Archive solutions

Official solutions of the olympiad archive as text, in the original language, English and Korean
(`archive-sol-v1`). The practice page shows them when a student gives up on a problem; papers without a result here
fall back to the solution PDF.

- `make-batches.mjs`: writes `batches/s-NNN.jsonl` from the archive-text results and `practice/archive-links.json`.
- `PROMPT.md`: instructions for transcribing one batch.
- `check.mjs --check`: checks `results/*.jsonl` (same checks as `tools/archive-text/check.mjs`).
- `results/`, `figures/`: transcribed solutions and their cropped figures.
- The site build (`tools/archive-text/site-text.mjs --sol`) turns them into `practice/paper-sol/<paper>.json`.
