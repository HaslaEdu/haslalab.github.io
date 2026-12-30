# Problem translation (problem-tr-v1)

You translate the statements, choices, hints and solutions of HaslaLab's daily physics problems into one language,
for a practice app. Do the work yourself, reading the files. Do not call any model API, do not search the web, and do
not change any file other than the one result file described in "Output".

## What to do

The owner tells you a **language** and a **batch**, for example `ja` and `batch-04`.

1. Read `tools/i18n/problem-tr/batches/<batch>.jsonl`. Each line is one text:
   - `k`: its key (copy it unchanged)
   - `id`: the problem it belongs to
   - `role`: `para` (a paragraph of the statement), `q` (the whole statement), `choice`, `hint` or `solution`
   - `from`: the text's language, `ko` (Korean exams and transcribed competition papers) or `en` (HaslaLab's own problems)
   - `text`: the source text
2. Skip every line whose `from` is the target language (a Korean text is not translated into Korean).
   Also skip every line whose `id` starts with `ap1-`, `ap2-`, `apce-`, `apcm-`, `jeem-` or `jeea-`: AP and JEE are
   English exams (JEE is sat only in India), so their problems stay in English. Olympiad and contest problems,
   F=ma (`fma-`) and USAPhO (`usapho-`) included, are translated.
   A batch with only such lines left needs no result file.
3. Translate every other line into the target language and write the result file (see "Output"), one line per
   translated text, in the batch's order.
4. Run `node tools/i18n/problem-tr/import.mjs --check`. It must print no refused lines. Fix any it lists and run it again.
5. At the end, say how many texts you translated and list any you left out.

Languages: `ko` Korean, `en` English, `es` Spanish, `fr` French, `de` German, `pt` Portuguese (Brazil), `ru` Russian,
`ja` Japanese, `zh` Simplified Chinese, `vi` Vietnamese, `id` Indonesian, `hi` Hindi, `bn` Bengali, `th` Thai, `ar` Arabic (Modern Standard Arabic; keep math and Latin symbols left-to-right as they are).

## Competition problems: use the original paper

Lines with an `original` field are competition problems (OPhO, EuPhO, Physics Cup, WoPhO, BAUPC, Eötvös). Their `text`
is HaslaLab's Korean transcription of the paper at `original` (language `original_lang`), one paragraph per line.
`original_text` is the paper's text, already extracted into this repository: read that file. You do not need the
internet. It was taken from the PDF with pdftotext, and with OCR for scanned papers, so its formulas are broken and its
line breaks are the page's. Use it for the wording only; the math comes from `text`. Open `original` only when a
paragraph cannot be found in the text file.

- **Target `en` and `original_lang` is `en`:** open the original PDF and write the paper's own English wording for that
  paragraph. Do not translate the Korean back. Keep the math spans of `text` unchanged (the import checks them), even
  where the paper typesets a formula slightly differently.
- **Target `en` and the original is not English** (Eötvös, Hungarian): translate from the original paper. Use the
  Korean text to see where the paragraph starts and ends.
- **Other targets:** translate from the English original where you can open it, else from the Korean text.

If a PDF cannot be opened, translate the Korean text and list the keys at the end.

## Rules

- **Math stays byte-for-byte.** Every `$…$` and `$$…$$` span must appear in the translation exactly as in the source,
  in the same order, with the same count. Do not translate, reformat, add or remove anything inside the dollar signs,
  and do not put new math in dollar signs. The import refuses a line whose math spans differ.
- Plain numbers, units and symbols outside math (`5 m/s`, `R`, `f`, `cm`, `N`) stay as written.
- Bracketed figure notes such as `[그림: …]`, `[3점]` and `[그림 속 표기]`: translate the words inside the brackets and
  keep the brackets (`[Figure: …]`, `[3 points]`). Labels such as (가), (나), (다) and ㄱ, ㄴ, ㄷ become (a), (b), (c)
  in Latin-script languages and stay as they are in Korean; keep them consistent within one problem.
- Keep line breaks (`\n`) where the source has them. Keep the meaning exactly: no added explanation, no simplification,
  no answers. Use the standard physics terms of the target language as a high-school or university textbook would.
- Some Korean exam texts were extracted from PDFs and have broken word order or stray characters. Translate what the
  text says as faithfully as you can; do not invent missing parts. If a text is too broken to translate, leave it out
  and list its key at the end.
- Write in a neutral textbook register. For Korean, use the usual exam style (…이다, …는?).

## Output

`tools/i18n/problem-tr/results/<lang>/<batch>.jsonl`, one JSON object a line:

```
{"k":"<the key from the batch>","t":"<the translation>"}
```

JSON-escape the text (`\n`, `\"`, and `\\` for a backslash, so `$\frac{1}{2}$` is written `$\\frac{1}{2}$`). Nothing
else in the file. To redo part of a batch, write `<batch>.run2.jsonl`; for a key in both, the later file wins.

Then create a new branch from `main` (for example `tr/<lang>-<batch>`), commit only that result file, and open a pull
request titled `Problem translation <lang> <batch>`. Do not commit to `main`, and do not run `import.mjs` without
`--check` (the owner's side builds the site files).
