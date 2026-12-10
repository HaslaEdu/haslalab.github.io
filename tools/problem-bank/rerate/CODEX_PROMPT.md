# Problem-bank difficulty, reviewed pass (bank-rerate-v1)

About 4,400 problems in the problem bank (textbooks, university problem sets and national olympiad papers) have only a
provisional rating worked out from their source's level. You read each problem and give it a real rating on the same
scale as the rest of the site. Do the work yourself by reading the text. Do not call any model API. Change no file
other than your result file.

## What to do

The owner tells you a batch, for example `batch-03`.

1. Read `tools/problem-bank/rerate/batches/<batch>.jsonl`. Each line is one problem:
   - `id` (q_…), `source` (book or paper title), `locator`, `number`, `kind` (book, contest, course…), `level`,
     `subjects`
   - `text`: the statement (English when the bank has it; sub-questions as `**1a.**`; figure markers `[Figure …]`)
   - `figures`: how many figures it has (you cannot see them; judge from the text)
   - `provisional_rating`: the old estimate from the source level only. Judge independently.
2. Rate every line. If the text is empty or unreadable, judge from the source, chapter and number, and set
   `"read":"source"`.
3. Write the result file, one line per problem in the batch's order.

## Scale

`rating` is the difficulty for the reader the source is written for, placed on the site's common scale (the same one
as the olympiad archive). A multiple of 50, from 800 to 3500.

| Rating | Typical problem |
|---|---|
| 800–1000 | one-formula plug-in; school exercise |
| 1050–1300 | routine textbook problem in one or two steps; national first round |
| 1350–1600 | a standard multi-step textbook problem; good school exam's hardest item; national olympiad early part |
| 1650–1900 | hard end-of-chapter problem in an undergraduate text; strong national final; easy IPhO problem |
| 1950–2400 | graduate-text problem with real modelling; typical IPhO / APhO problem |
| 2450–2900 | hard graduate or research-style problem; hard IPhO, Physics Cup |
| 3000–3500 | among the hardest problems anywhere |

- Rate the whole problem with all its parts; routine first parts pull a long problem below its hardest part.
- A derivation ("show that …") that follows the chapter's text closely is easier than one that needs a new idea.
- Keep the scale the same across books: an astrophysics order-of-magnitude estimate and a mechanics exercise of the
  same real difficulty get the same rating.

`field`: one of `mechanics`, `em`, `thermal`, `optics`, `waves`, `modern`, `astro`, `math` (pure mathematical methods).
`tags`: 1–3 short lowercase English topic tags.

## Output

`tools/problem-bank/rerate/results/<batch>.jsonl`, one JSON object a line:

```
{"id":"q_…","rating":1450,"field":"astro","tags":["stellar structure","scaling"],"why":"one sentence","read":"text"}
```

`read` is `text` or `source`. Check the file with `python3 tools/problem-bank/rerate/check.py <batch>`; it must report
no errors. Commit only that file on your working branch and open a pull request titled `Bank rerate <batch>`.
