# Translating the KPhE / KPhC papers into another language

The 39 Korean-only physics papers (KPhE / KPhC) are transcribed in `tools/archive-text/results` with each block's
text in Korean (`ko`, the original) and English (`en`, checked). `tools/kphe-translate/build.cjs` typesets a
translated PDF from them. For a language other than English the text comes from an overlay file:

    tools/kphe-translate/text/<lang>/<id>.json      {"<problem n>": ["block 0 text", "block 1 text", …], …}

Source files for translators (one per paper, `{"<n>": [{"ko": …, "en": …}, …]}`) are written by

    node -e "require('./tools/kphe-translate/check.cjs').dump('<dir>')"

## How to translate

- Translate the meaning of the Korean original; the English text is a checked translation to lean on. Physics
  terms as a textbook in the target language says them. Natural exam language, not word-for-word.
- One output string per input block, same order, same number of blocks per problem, same problem keys.
- Keep exactly, character for character:
  - all mathematics: every `$…$` and `$$…$$` segment as written in the English text (including any `\text{렌즈}`
    inside it: the build translates those itself);
  - figure markers `{{fig:…}}`, each on its own line, where they are;
  - answer-choice markers ① ② ③ ④ ⑤ and the lines they start; the content of a choice is translated (a choice that
    is only letters/maths stays as it is);
  - the statement letters ㄱ ㄴ ㄷ ㄹ ㅁ wherever the English has them (the build turns them into A B C …);
  - the panel labels (가) (나) (다) (라) (the figures print them);
  - `**bold**`, Markdown tables (`| … |` rows, translate the cells), blank lines and line breaks;
  - shared-stem prefixes like `[7-9]` at the start of a block.
- `<보기>`: keep it as `<보기>` (the build replaces it). `<Passage>`, `<Examples>` and similar: translate.
- A bracketed figure gloss like `[Figure: 도르래 1 = pulley 1, …]`: keep the Korean words, translate the rest
  (`[Figura: 도르래 1 = polea 1, …]`).
- No notes, no comments, nothing added or left out. Numbers, units and symbols as in the original.

## Check

    node tools/kphe-translate/check.cjs <lang>

must report every paper clean (same figures, maths, choices, letters and panels per block as the English text,
no Korean words left outside maths and glosses). Then `node tools/kphe-translate/build.cjs --lang <lang>`.

## Review (second pass)

A reviewer reads every block of a translation beside the Korean original (and the English) and corrects, in
place, anything that changes the physics or the question: a dropped clause or condition (the "(단, …)"
parentheses), a reversed comparison or negation, a wrong quantity, direction, sign or unit, a statement that is
true in one version and false in the other, a term that means something else in the target language's physics
textbooks, a missing or extra sentence. Style alone is not changed. The check must stay clean afterwards (it also
compares the numbers in the running text: "twice" and "2 kali" agree).
