# Archive solutions (archive-sol-v1)

You turn the **official solutions** of HaslaLab's olympiad archive into text: for every problem, the solution as
printed, an English and a Korean version, split by sub-question, with its figures cut out of the solution PDF. When a
student gives up on a problem, the practice page shows this text in their language instead of the solution PDF. Do
all the reading, cleaning, LaTeX and translation yourself. Do not call any model API or OCR service, and do not search
the web.

This is the same work as `tools/archive-text/PROMPT.md` (the problem statements), on the solution PDFs. **Read that
file first**: its rules for text, LaTeX, identical math in every language, translation and figures all apply here.
Only the differences are below.

The owner gives you a **batch**, for example `s-004`.

## 1. Set up

```
git fetch origin main && git checkout -b archive-sol/<batch> origin/main
WORK=$(mktemp -d)            # outside the repository: PDFs and page images stay here, never in Git
python3 tools/archive-text/extract.py --work $WORK --batch tools/archive-sol/batches/<batch>.jsonl
```

Each line of `batches/<batch>.jsonl` is one archive paper: `id`, `contest`, `year`, `code`, `paper` (the **solution**
PDF to transcribe), `paper_language`, `need` (the languages you must write), `refs` (other language versions of the
solution, for terminology only), `problem_paper` (the problem statement PDF, for reference), `numbers` (the problem
numbers of the paper's text record, in order), `whole_pdf` (true: the solution PDF covers more than this paper; take
only the solutions of `numbers`).

Several lines can share one solution PDF (a day's solutions for several archive papers); they are always in the same
batch. `extract.py` makes `$WORK/<id>/` as for the statements (`text.txt`, gridded `pNN.png`, `figures.json`,
`info.json`). Zoom with `python3 tools/archive-text/crop.py --work $WORK --id <id> --page N --bbox x0,y0,x1,y1 --zoom`.

The statement text of the same problems is already in `tools/archive-text/results/*.jsonl` (search for the id): use
its sub-question labels and its English and Korean terminology, so the solution reads with the statement.

## 2. Write the record

Write `tools/archive-sol/results/<batch>.jsonl`: one JSON object per line, one line per batch line, in the batch's
order. The record has the shape of an archive-text record with `"format":"archive-sol-v1"`:

```json
{"format":"archive-sol-v1","id":"apho-2000-T1","contest":"apho","year":2000,"code":"T1",
 "paper":"<the batch line's paper URL (the solution PDF)>","paper_sha256":"<info.json sha256>","pages":6,
 "source_language":"en","languages":["en","ko"],"status":"complete","notes":"",
 "problems":[
  {"n":"1","spans":[{"page":1,"bbox":[0.07,0.08,0.94,0.97]},{"page":2,"bbox":[0.07,0.05,0.94,0.6]}],
   "figures":["sol1a"],
   "blocks":[
    {"label":null,"points":null,"text":{"en":"Take the $x$-axis along …","ko":"$x$축을 … 방향으로 잡는다. …"}},
    {"label":"a","points":2,"text":{"en":"Energy conservation gives\n$$\\frac{1}{2}mv^2 = mgh$$\nso $v = \\sqrt{2gh}$.","ko":"에너지 보존에 의해\n$$\\frac{1}{2}mv^2 = mgh$$\n이므로 $v = \\sqrt{2gh}$이다."}}
   ]}],
 "figures":[{"id":"sol1a","page":2,"bbox":[0.55,0.1,0.93,0.35],"label":{"en":"Figure 3","ko":"그림 3"},"givens_only":false}]}
```

- `problems`: one per entry of `numbers`, with `n` exactly equal to it, in that order (`check.mjs` refuses any other
  numbering). If the PDF holds no solution for one of them, still give the problem with one block saying so
  (`"No official solution is printed for this problem."` / `"공식 풀이가 실려 있지 않다."`), and mark the record
  `partial` with a note.
- `spans`: the boxes in the **solution** PDF that hold this problem's solution.
- `blocks`: the solution in reading order. Shared text has `label: null`; the solution of a sub-question gets the
  sub-question's label as the statement record writes it (`"1a"`, `"A.3"`). `points` when the marking scheme prints
  the marks. Keep derivations, final answers, tables of results, and the marking scheme's point breakdown when it is
  part of the solution (as a short list or a Markdown table). Leave out page headers, footers and cover pages.
- An answer-key-only PDF (multiple choice, as PhysicsBowl): one block per question, `"Answer: (C)"` /
  `"정답: (C)"`, plus any explanation printed with it.
- Leave out the statement when the solution PDF repeats it; give only the solution. A short "Question:" line that the
  solution needs may stay.
- Figure ids start with `sol` (`sol1a`, `sol2`); `givens_only` is normally `false`. Crop them with

  ```
  ARCHIVE_DIR=tools/archive-sol python3 tools/archive-text/crop.py --work $WORK --apply tools/archive-sol/results/<batch>.jsonl
  ```

  which writes `tools/archive-sol/figures/<id>/<fig>.png` and fills `file`, `sha256`, `width`, `height`. Open each
  PNG and check it.
- Translation: same register as the statements. Korean solutions in the usual style (…이다, …이므로, …를 얻는다).
  Do not add steps, explanations or corrections; keep printed errors in the original and add a note.

### Cases the pilot met

- **A sub-question with no printed solution:** keep the record `complete`, add a block for that label saying so
  (`"No solution is printed for this part."` / `"이 소문항의 풀이는 실려 있지 않다."`) and a note.
- **Labels:** use the statement record's labels. If the solution prints another label (`h)` for the statement's
  `(g)`), use the statement's and say so in `notes`. Sub-parts the statement keeps under one label stay in that
  label's block. An alternative solution printed after the main one goes in a last block with `label: null`,
  starting `**Alternative solution**` / `**다른 풀이**`.
- **Missing fonts:** run `pdffonts <pdf>` (the PDF is in `$WORK/<id>/`) and watch `pdftoppm`'s warnings. When a font is
  not embedded, symbols such as `+ − · = ½` can vanish from both the page images and the text. Restore one only where
  the derivation allows a single reading, and list every restored place in `notes`; if a step cannot be read, write
  `[illegible]` and mark the record `partial`.
- **Marks:** points printed beside a step go after it, outside math, as `[0.5 pt]` / `[0.5점]`. Printed equation
  numbers go in the display math as `\tag{3}`.
- **Punctuation and math:** the math must be identical in every language, so leave a sentence's full stop or comma
  out of display math (`$$…$$`) and out of the end of inline math; put it in the text after it.
- **Figures:** a figure without a printed caption has no `label`. Re-run `crop.py --apply` after every edit of the
  results file: rewriting the file drops the `file`, `sha256`, `width` and `height` it filled in.
- Install nothing into the repository folder (no `pip download` or `.whl` files there); use a temp directory.

## 3. Check

```
node tools/archive-sol/check.mjs --check tools/archive-sol/results/<batch>.jsonl
```

It must report 0 errors. Before you finish, re-read each solution against its page images once more, especially
numbers, exponents, signs and units.

## 4. Hand in

Commit only `tools/archive-sol/results/<batch>.jsonl` and `tools/archive-sol/figures/<id>/` of this batch's ids.
Never commit a PDF, a page image or the work directory. Push the branch and open a pull request titled
`Archive solutions <batch>`, listing per id: problems, figures, `complete`/`partial` and notes. Do not commit to
`main` and do not import anything into a database: the owner's side does that.

At the end, report how many papers and problems you did, how many figures, and any partial records.
