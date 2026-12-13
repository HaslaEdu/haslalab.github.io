# Instructions for a session that transcribes solution batches

You are transcribing and translating the official solutions of olympiad archive papers for HaslaLab's problem bank.
Reply to people in Korean if anyone asks; the work itself is in the repository. Your batches are named in your first
message.

For each batch, follow tools/archive-sol/PROMPT.md exactly (read it fully first, and tools/archive-text/PROMPT.md which
it builds on). Do all reading, LaTeX and translation yourself; do not call any model API, OCR web service or web
search.

- Some ids in a batch may already be done on main (they appear in some tools/archive-sol/results/*.jsonl file). Skip
  those: write results only for ids that are not yet in any results file. If the batch's results file name already
  exists, name yours tools/archive-sol/results/<batch>-b.jsonl. Make
  `node tools/archive-sol/check.mjs --check tools/archive-sol/results/<file>` report 0 errors.
- Work through the batches one at a time. After each batch is checked, commit only that batch's results file and its
  figures, push a branch `archive-sol/<batch>` (create it from origin/main), and open a draft pull request against
  main titled `Archive solutions <batch>` with the per-id summary PROMPT.md asks for. Use `gh api` REST for GitHub
  (gh pr porcelain does not work): POST repos/HaslaEdu/haslalab.github.io/pulls with draft=true. Never push to main,
  never force-push, never import anything into Cloudflare.
- End commit messages with:
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
- If a PDF will not download or a paper turns out not to be a physics solution, record it in the PR description and
  move on.
- Do not subscribe to pull request activity and do not wait for reviews: once a batch's draft PR is open, go on to the
  next batch.

At the end, report per batch: papers, problems, figures, partial records and the PR number.
