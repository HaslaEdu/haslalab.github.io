# Members-only textbook ratings (private-books-v1)

The members-only textbooks (Goldstein, Guo Pei, Savchenko, Estonian, Russian, General Physics, Aptitude Test,
Halliday, 퍼펙트물리) are rated on the problem list's scale, the same scale as `tools/problem-bank/rerate/`
(bank-rerate-v1). Each problem is rated by reading it; no model API is called.

## Input (private)

`node tools/problem-bank/private-books/rating-batches.mjs PACK OUT` writes batches of 100 problems to a folder outside
this checkout. A line holds `book`, `locator`, `number`, `chapter`, `label`, `kind`, `figures` (how many figures the
pack has for it) and `text` (English where the pack has it, else Korean). The batches contain book text and are never
committed.

## Scale

`rating` is the difficulty for the reader the book is written for, on the site's common scale. A multiple of 50,
from 800 to 3500.

| Rating | Typical problem |
|---|---|
| 800–1000 | one-formula plug-in; school exercise |
| 1050–1300 | routine textbook problem in one or two steps; national first round |
| 1350–1600 | a standard multi-step textbook problem; good school exam's hardest item; national olympiad early part |
| 1650–1900 | hard end-of-chapter problem in an undergraduate text; strong national final; easy IPhO problem |
| 1950–2400 | graduate-text problem with real modelling; typical IPhO / APhO problem |
| 2450–2900 | hard graduate or research-style problem; hard IPhO, Physics Cup |
| 3000–3500 | among the hardest problems anywhere |

Rate the whole problem with all its parts; a "show that" that follows the chapter closely is easier than one that
needs a new idea. Keep the scale the same across books.

## Output (committed)

`tools/problem-bank/private-books/ratings/<batch>.jsonl`, one line per problem of the batch:

```
{"book":"goldstein","locator":"Chapter 1/1","rating":1300,"field":"mechanics","tags":["work-energy"],"why":"one sentence","read":"text"}
```

`field` is one of `mechanics`, `em`, `thermal`, `optics`, `waves`, `modern`, `astro`, `math`; `tags` 1–3 short
lowercase English topic tags; `why` one sentence on what drives the difficulty, **never** a quotation of the
statement, its numbers or its answer (the ledger is public, the books are not); `read` is `text`, or `source` when the
text was empty or garbled and the rating comes from the book, chapter and number.

`python3 tools/problem-bank/private-books/check.py [batch ...] --batches OUT` checks the ledgers against the private
batches; without `--batches` it checks the ledgers alone.
