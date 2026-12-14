# Solutions written by HaslaLab

Some official solutions print nothing for a problem, or break off at a page edge. For those problems HaslaLab writes
its own solution. It goes in `authored/*.jsonl`, never into `results/`, so the transcriptions stay exactly as
printed. The site build (`tools/archive-text/site-text.mjs --sol`) lays these blocks over the record and marks them
`by: "haslalab"`. On the give-up screen they show the line "하슬라랩이 쓴 풀이입니다. 공식 풀이가 아닙니다." /
"Written by HaslaLab, not the official solution."

## Line format

One JSON object per line:

```json
{"id":"izho-2010-T3","n":"3","mode":"replace","reason":"The solution PDF prints no solution of Question 3.",
 "blocks":[
  {"label":null,"points":null,"text":{"en":"…","ko":"…","ru":"…"}},
  {"label":"1","points":null,"text":{"en":"…","ko":"…","ru":"…"}}
 ]}
```

### Fields

- `id` and `n`: the record and the problem, exactly as written in `results/*.jsonl`.
- `mode`: which way the blocks go in.
  - `"replace"`: the problem holds only the "No official solution is printed" block, or nothing usable. The new
    blocks take its place.
  - `"append"`: the printed solution is there but breaks off or leaves parts out. The new blocks go after it and
    say which part they complete, for example "Completion of part iii (cut off in the PDF): …".
- `labels`: the statement record's sub-question labels (`tools/archive-text/results/*.jsonl`, same `id`). Give each
  part its own block.
- `text`: one entry for every language in the record's `languages`. If the record has
  `"languages":["ru","en","ko"]`, give `ru`, `en` and `ko`. Use the statement's terminology in each language.
  - Math is in LaTeX, `$…$` inline and `$$…$$` displayed, as in the records.
  - Korean uses the records' style (…이다, …이므로, …를 얻는다).
- `points`: always `null`. HaslaLab does not invent a marking scheme.
- `reason`: one English sentence on what the official PDF lacks.

## How to write one

1. Solve the problem in full from the statement. Read the statement record, and the problem PDF if a figure
   matters. In `append` mode, also read the printed part of the official solution, so the completion continues
   its notation.
2. Check the result:
   - Units and limiting cases.
   - Every number, computed in Python.
   - Where you can, a second method or a quick simulation.
   - Agreement with the official answer key or the problem's given hints when they exist.
3. If a problem cannot be solved from what is given, write no line for it. This covers a missing figure, missing
   data, or an experiment that needs measured values. Report why instead.
   - For an experimental problem: the method, the expected relation and how to analyse the data may be written.
     Never make up measured numbers; a block states plainly that the values depend on the measurement.
4. Keep it the length of a good official solution: the key steps and the final answers. Not a textbook chapter.

## Checks

Run `node tools/archive-sol/check-authored.mjs`. It checks:
- that each line names an existing record and problem;
- the modes;
- that every block has every language of the record.
