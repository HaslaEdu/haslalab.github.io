# Archive problem text (archive-text-v1)

You turn competition papers of HaslaLab's olympiad archive (`#/problems`) into text: for every problem, the
original statement, an English and a Korean version, its sub-questions and points, and its figures cut out of the
PDF. The problem bank server will show this text instead of the PDF. Do all the reading, cleaning, LaTeX and
translation yourself. Do not call any model API or OCR service, and do not search the web.

The owner gives you a **batch**, for example `p1-004`.

## 1. Set up

```
git fetch origin main && git checkout -b archive-text/<batch> origin/main
WORK=$(mktemp -d)            # outside the repository: PDFs and page images stay here, never in Git
python3 tools/archive-text/extract.py --work $WORK --batch tools/archive-text/batches/<batch>.jsonl
```

Each line of `batches/<batch>.jsonl` is one archive problem: `id`, `contest`, `year`, `code`, `title`, `paper` (the
PDF to transcribe), `paper_language`, `original_language`, `need` (the languages you must write), `refs` (other
language versions of the same paper, if any), `whole` (true: the PDF is a whole exam and this archive problem is only
the problem titled `title` in it), `expected_problems` (when the file name says how many problems the paper holds).

For every id, `extract.py` makes `$WORK/<id>/`:

- `text.txt`: rough text of each page (pdftotext, or tesseract OCR for scanned pages). Formulas come out broken,
  Greek letters and sub/superscripts are often lost, and figure labels are mixed into the text.
- `p01.png`, `p02.png`, …: the pages, with a red grid at every 0.1 of the width and height.
- `figures.json`: candidate figure boxes per page (`[x0, y0, x1, y1]`, fractions of the page). Only a hint.
- `info.json`: `sha256` and `pages` of the PDF (copy them into the record).

**Look at every page image.** The page images are small; zoom into formula lines with
`python3 tools/archive-text/crop.py --work $WORK --id <id> --page N --bbox x0,y0,x1,y1 --zoom` (writes
`$WORK/<id>/zoom.png`, nothing in the repository), and use the same command to try a figure box. The text file is for wording only; the formulas, symbols, sub-question structure and
figures come from the page images. If tesseract is missing or a page is scanned badly, read the image.

## 2. Write the record

Write `tools/archive-text/results/<batch>.jsonl`: one JSON object per line, one line per batch line, in the batch's
order. A record:

```json
{"format":"archive-text-v1","id":"vntst-2021-T1","contest":"vntst","year":2021,"code":"T1",
 "paper":"<the batch line's paper URL>","paper_sha256":"<info.json sha256>","pages":4,
 "source_language":"vi","languages":["vi","en","ko"],"status":"complete","notes":"",
 "problems":[
  {"n":"I","title":{"vi":"…","en":"…","ko":"…"},"points":4,
   "spans":[{"page":1,"bbox":[0.08,0.17,0.93,0.58]}],
   "figures":["fig1a","fig1b"],
   "blocks":[
    {"label":null,"points":null,"text":{"vi":"Một đĩa tròn … vận tốc góc $\\Omega$. …","en":"A large disc … angular velocity $\\Omega$. …","ko":"반지름이 큰 원판이 … 각속도 $\\Omega$로 …"}},
    {"label":"1","points":null,"text":{"vi":"Trục quay của đĩa theo phương thẳng đứng (Hình 1a).\n{{fig:fig1a}}","en":"The rotation axis of the disc is vertical (Figure 1a).\n{{fig:fig1a}}","ko":"원판의 회전축이 연직 방향이다(그림 1a).\n{{fig:fig1a}}"}},
    {"label":"1a","points":null,"text":{"vi":"Tìm …","en":"Find …","ko":"… 구하여라."}}
   ]}],
 "figures":[{"id":"fig1a","page":1,"bbox":[0.65,0.19,0.93,0.36],"label":{"vi":"Hình 1a","en":"Figure 1a","ko":"그림 1a"},"givens_only":true}]}
```

- `source_language` is the language of the PDF you transcribe (`paper_language`). `languages` lists every language
  you wrote: at least the batch line's `need` (original + English + Korean).
- `problems`: every problem the archive problem covers. A "day" paper (`VNTST_2021_Q1-5.pdf`) has several problems; a
  `whole: true` line has only the problem named in `title`; a single-problem paper has one. `n` is the printed
  number as a short string (`"1"`, `"IV"`, `"T2"`). `title` is optional (only when the paper prints one); when given
  it needs every language. `points` is the problem's total if printed.
- `spans`: the page boxes that hold the statement (one per page it covers), `bbox` = `[x0, y0, x1, y1]` with the top
  left of the page as `0,0` and the bottom right as `1,1`, read off the grid.
- `blocks`: the statement in reading order. A block with `label: null` is shared text (introduction, data, notes
  between sub-questions). A sub-question gets its own block with `label`: the printed numbering written as one short
  id, including its parents (`"1"`, `"1a"`, `"2b"`, `"A.3"`, `"3.1"`). `points` when the paper prints the
  sub-question's marks. Every block has `text` in every language of `languages`.
- Leave out: cover pages and general exam instructions, answer sheets, solutions and marking schemes, page headers,
  footers and page numbers. Keep: data tables, "given" constants, hints and notes that belong to the problem (a
  general constants sheet the problem refers to may go in a last block).
- `status`: `"complete"`, or `"partial"` with `notes` saying exactly what is missing (an unreadable scan, a missing
  page). Do not guess unreadable text: write `[illegible]` and mark the record partial.
- `notes`: anything the reviewer should know (what you left out, doubtful readings, a printed error you kept).

### Text and LaTeX

- Transcribe the original faithfully: its words, its order, its numbering. Fix only extraction damage (broken lines,
  hyphenation, lost symbols). Keep printed errors (typos, a wrong constant, a repeated problem number) in the original
  text and add a note; the translations say what is clearly meant. If a problem number is printed twice, use the
  position in the paper as `n` and note it. Labels keep the paper's letters, also non-Latin ones (`"2đ"`).
- Italic or boxed notes ("Cho biết", "Given") become plain paragraphs; `**bold**` only for printed headings.
- **Every** formula, symbol, variable and number-with-unit goes in LaTeX math: `$R$`, `$\Omega$`, `$v_0$`,
  `$T_1 = 4500\ \mathrm{K}$`, `$2r = 100\ \mathrm{mm}$`, `$\rho = 1.3\ \mathrm{kg/m^3}$`, `$6.02\times 10^{23}$`.
  Display equations go in `$$…$$` on their own line. Units upright with `\mathrm{}`; vectors as the paper prints them
  (`\vec v` or `\mathbf v`).
- Use a decimal **point** inside math even when the paper uses a decimal comma (`4,5 eV` → `$4.5\ \mathrm{eV}$`).
  The math must be identical in every language, so it cannot follow each language's typography.
- **Math is byte-for-byte the same in every language.** Each block's `$…$` and `$$…$$` spans must appear in the same
  order, the same number of times and with identical content in all its languages. Write the original's math first and
  copy it. The **order** counts too: in Korean (and other verb-final languages) build the sentence so the formulas
  come in the original's order, e.g. split it or use "…이고, …이다". Do not put a word that changes by language inside math (`$v_{\mathrm{max}}$` is fine; a Vietnamese word in
  `\text{}` is not); keep words outside the dollar signs.
- Plain text otherwise. Paragraphs are separated by a blank line (`\n\n`), lines inside a list by `\n`. `**bold**` for
  printed headings inside a problem (such as `**Data**`). A simple table can be a Markdown table with the same math in
  every language; a complex one is a figure.
- JSON-escape: `\n`, `\"`, and `\\` for a backslash (`$\frac{1}{2}$` is written `$\\frac{1}{2}$` in the file).

### Translation

- Translate from the original paper, not from another translation. A `refs` version (for example an existing Korean
  PDF) may be read for terminology but is not the source.
- Keep the meaning exactly: no added explanation, no simplification, no hints, no answers. Same paragraphs, same
  sub-questions, same order. Use standard physics terms as a high-school or university textbook would.
- English: neutral exam register ("Find …", "Determine …", "Assume that …").
- Korean: the usual exam style (…이다, …하여라, …는 얼마인가?). Sub-question labels keep their printed form.
- Figure labels inside the text follow the language (`Hình 1a` → `Figure 1a` → `그림 1a`); the labels inside the image
  stay as they are.

### Figures

- Figures are the original paper's figures, cropped as they are (`crop.py`, pdftoppm + bbox). Never redraw a figure
  or edit or translate the words inside it; translation is for the body text only. When a label inside a figure is
  needed to understand the text, add a note in the body text instead: `[Figure: …]` (`[그림: …]` in Korean).
- Cut out every drawing, graph, circuit or photo of the statement. One figure = one printed figure (with its printed
  caption if it sits right under it). A table that is hard to write as text is also a figure.
- `id`: `fig` + problem + letter/number, lower case (`fig1a`, `fig3`, `fig4b`). `page` and `bbox` from the grid;
  `figures.json` may already hold a good box. A slightly generous box is fine: white margins are trimmed.
- `label`: the printed caption in every language, if the paper has one. `givens_only`: `true` when the figure shows only
  what the problem gives; `false` when it shows a result or answer (rare in statements).
- List each figure in its problem's `figures`. Put a marker `{{fig:<id>}}` on its own line in the block where the figure
  belongs (after the paragraph that first refers to it), the same in every language.
- Then crop them all; this writes `tools/archive-text/figures/<id>/<fig>.png` and fills `file`, `sha256`, `width`,
  `height` in your result file:

  ```
  python3 tools/archive-text/crop.py --work $WORK --apply tools/archive-text/results/<batch>.jsonl
  ```

  Open each PNG and check that it shows the whole figure and nothing of the body text. Fix the bbox and run it again.

## JEE papers (batches `jee-NNN`)

JEE Main (`jeem`) and JEE Advanced (`jeea`) papers are whole exams (physics, chemistry, mathematics); only the
**physics** questions are transcribed. Their batches are made by `jee.py` from the official papers only (NTA for JEE
Main, jeeadv.ac.in for JEE Advanced; `jee-sources.json` lists what exists and what was left out). A batch line is one
paper or shift and adds:

- `section_pages` [first, last]: the physics pages (`extract.py` renders only these, one page either side). `null`:
  the PDF has no text layer; find the physics section on the page images and say where in `notes`.
- `numbers`: the printed physics question numbers, in order. The record has one problem per question, `n` = that
  number, in that order (`check.mjs` refuses any other numbering). `null`: number them as printed.
- `answers`: the official answer key, read from the key PDF by `jee.py` (never by you). Copy `answers[n]` into the
  problem's `answer` exactly as it is. Do not solve the questions and do not write an answer the line does not have.
  Answers never go into the text.
- `questions` (JEE Main): the NTA question and option IDs. An NTA paper prints every question twice, English and
  then Hindi: transcribe the English printing (its page box is the span) and leave the Hindi out. Its options are
  printed with option IDs (`6034213146.`) instead of letters; label them `"1"` to `"4"` in printed order (the order of
  `option_ids`), which is what `answers` refers to. JEE Advanced keeps its printed `(A)`–`(D)`.

Per question:

```json
{"n":"26","spans":[{"page":20,"bbox":[0.05,0.1,0.95,0.42]}],"figures":[],
 "blocks":[{"label":null,"points":null,"text":{"en":"A uniform ring of mass $m$ …","ko":"질량이 $m$인 균일한 고리가 …"}}],
 "choices":[{"label":"1","text":{"en":"$\\frac{1}{2}mv^2$","ko":"$\\frac{1}{2}mv^2$"}}, …],
 "answer":{"kind":"choice","key":"6034213147","accepted":[["2"]]},
 "rating":{"rating":1050,"field":"mechanics","tags":["rotational dynamics","work-energy"],"why":"One energy balance, but the rim's moment of inertia must be recognised."}}
```

- `choices`: every option of a multiple-choice question, in printed order, with its printed label; text in every
  language with the same math, like a block. An option that is a picture is a figure (`fig26a` …) and its text is
  the marker alone (`{{fig:fig26a}}`). Numerical-answer questions have no choices. List-I/List-II matching: the lists as
  a Markdown table (or a figure when they are drawings), then the four printed choices.
- Leave out the section instructions and marking schemes ("Full Marks: +3 …"), question IDs, and the answer lines
  printed in a key paper.
- `rating`: the question's starting difficulty on the problem list's scale (800–3500, a multiple of 10; see
  `tools/problem-bank/bank-rating-scale.py`): about 850–950 for a one-formula JEE Main question, 1000–1150 for a typical
  one, 1200–1400 for a long or tricky one; JEE Advanced about 1250–1400 for its easiest, 1500–1700 typical, up to
  about 2000 for its hardest. Rate by reading the question (and the official answer) yourself, like the archive's
  ratings (`tools/problemset/ratings.json`): `field` one of mechanics, em, thermal, optics, waves, modern, astro;
  1–3 lower-case topic `tags`; one sentence `why`. `tools/problemset/text-ratings.mjs` copies them into the problem
  list (`<paper id>-Q<n>`).
- `source_language` `en`, `languages` `["en","ko"]`. Korean in the usual exam style (…은 얼마인가?, …을 구하여라.).

## 3. Check

```
node tools/archive-text/check.mjs --check tools/archive-text/results/<batch>.jsonl
```

It must report 0 errors. It checks the problem count against the file name, the required languages in every block,
identical math spans across languages, KaTeX syntax, figure files and hashes, and the page boxes. It cannot check the
physics or the translation: before you finish, re-read each problem against its page image once more, especially
numbers, exponents, signs and units.

## 4. Hand in

Commit only `tools/archive-text/results/<batch>.jsonl` and `tools/archive-text/figures/<id>/` of this batch's ids.
Never commit a PDF, a page image or the work directory. Push the branch and open a pull request titled
`Archive text <batch>`, listing per id: problems, figures, `complete`/`partial` and notes. Do not commit to `main` and
do not import anything into a database: the owner's side does that.

At the end, report how many papers and problems you did, how many figures, and any partial records.
