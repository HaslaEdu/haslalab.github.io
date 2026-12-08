# Archive problem difficulty (archive-difficulty-v1)

You rate the physics olympiad theory problems of HaslaLab's archive for a rated problem list, like a
competitive-programming problemset. Do the work yourself by reading the papers. Do not call any model API.
Change no file other than the one result file described in "Output".

## What to do

The owner tells you a batch, for example `batch-04`.

1. Read `tools/problemset/codex/batches/<batch>.jsonl`. Each line is one problem:
   - `id`, `contest`, `contest_name`, `year`, `code`, `title`
   - `paper`: the PDF URL, English when there is one
   - `paper_ko`: the Korean translation, if any
   - `solution`: the official solution, if any
   - `whole`: true when the PDF holds the whole exam; rate only the problem named by `code` and `title`
   - `current`: an earlier rating, or null for a newly indexed question; judge independently
   - `booklet`, `problem_number`, `paper_pages`, `solution_page`, `divisions`: when present, use these fields to locate the printed question within the paper
2. For every problem, open the paper (and the solution when there is one) and read the whole problem. The PDFs are
   public at `haslalab-pdf.haslalab.workers.dev`. If you cannot open a PDF, judge from the title and what you know of
   the problem, and set `"read":"title"`.
3. Write the result file, one line per problem in the batch's order, and say at the end how many you read from the
   paper and how many from the title only.

## Scale

`rating` is the starting difficulty for a strong high-school olympiad student (university contests such as PLANCKS,
Ortvay and BAUPC: for a strong physics undergraduate), judged over the whole problem with all its parts. It must be a
multiple of 100.

| Rating | Typical problem |
|---|---|
| 800–1100 | routine textbook problem; national first round; easy F=ma |
| 1200–1500 | national olympiad, early parts easy |
| 1600–1900 | strong national final; easy IPhO or APhO problem |
| 2000–2400 | typical IPhO, APhO or EuPhO problem |
| 2500–2900 | hard IPhO problem; typical Physics Cup or hard EuPhO problem |
| 3000–3500 | among the hardest olympiad problems ever set |

- Use the official medal statistics or mark distributions when you know them.
- Long problems whose first parts are routine sit below their hardest part.
- Keep the scale the same across contests: an IPhO problem and a national problem of the same real difficulty get the
  same rating.

- `field`: the main area, by the share of marks. One of `mechanics`, `em`, `thermal`, `optics`, `waves`, `modern`,
  `astro`.
  - Fluids go to `mechanics`.
  - Relativity, quantum, atomic, nuclear, particle and solid state go to `modern`.
- `tags`: 1–3 short lowercase English topic tags, for example `rigid body`, `rc circuit`, `adiabatic process`,
  `special relativity`, `nuclear decay`, `particle collision`.

## Output

`tools/problemset/codex/results/<batch>.jsonl`, one JSON object a line:

```
{"id":"ipho-1971-T1","field":"mechanics","tags":["friction","pulley"],"rating":1700,"why":"one sentence","read":"paper+solution"}
```

`read` is `paper+solution`, `paper` or `title`. Check the file with `node tools/problemset/codex/import.mjs --check`;
it must list no refused lines. Then create a branch from `main` (for example `archive-rating/batch-04`), commit only
that file, and open a pull request titled `Archive rating batch-04`. Do not commit to `main`. To redo a batch, write
`<batch>.run2.jsonl`; a problem with several runs gets the median.
