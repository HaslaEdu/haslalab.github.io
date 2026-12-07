#!/usr/bin/env node
/* Difficulty labelling, step 1 of 2: write the daily problems as batches the owner hands to Codex, and the one
   instruction file Codex follows (docs/daily-practice/rating-model.md §1, "labelled priors").

     node tools/problem-bank/export-difficulty-batches.mjs [--size 100] [--check]

   tools/problem-bank/difficulty-batches/
     batch-01.jsonl … batch-NN.jsonl   about 100 problems a batch; one JSON object a line: id, track, source, levels,
                                       unit, answer_type, prior_step, prior_r, src, title, text, choices, figures.
                                       Statements only: no answers, no solutions, no hints. Nothing personal.
     manifest.json                     the batches, their ids and a digest of each (import-difficulty.mjs checks them)
     CODEX_PROMPT.md                   how answers are scored now (rubric fraction from a photo or drawing for written
                                       problems, correct/incorrect for multiple choice and numbers), the scale (step =
                                       where a typical learner scores about half), the anchors (6-8 problems per step
                                       2-9 from this bank), the three judgments per problem and the exact output format
     HOWTO.ko.md                       the owner's steps (Korean)
   Codex writes tools/problem-bank/difficulty-results/<batch>.jsonl; import-difficulty.mjs merges them.
   --check: exit 1 if the files on disk differ from what this would write (the pool or the rubric changed). */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { root, dailyPool, priorR } = require('./daily-pool.cjs');

export const RUBRIC_VERSION = 'daily-difficulty-v2';
const args = process.argv.slice(2), check = args.includes('--check');
const size = Math.max(20, Math.min(200, Number(args[args.indexOf('--size') + 1]) || 100));
const dir = path.join(root, 'tools/problem-bank/difficulty-batches');
const digest = s => crypto.createHash('sha256').update(s).digest('hex').slice(0, 12);

/* the problems in a fixed order (source, then id); batches of about `size`, never mixing a competition across a cut
   more than needed */
const pool = dailyPool().sort((a, b) => a.source.localeCompare(b.source) || a.id.localeCompare(b.id, 'en'));
const nb = Math.ceil(pool.length / size), per = Math.ceil(pool.length / nb);
const line = i => JSON.stringify({ id: i.id, track: i.track, source: i.source, levels: i.levels, unit: i.unit, answer_type: i.answer_type,
  prior_step: i.prior_step, prior_r: priorR(i), src: i.src, ...(i.title ? { title: i.title } : {}), lang: i.lang, text: i.text,
  ...(i.choices.length ? { choices: i.choices } : {}), ...(i.image_choices ? { image_choices: true } : {}), ...(i.unit_answer ? { answer_unit: i.unit_answer } : {}),
  figures: i.figures.map(f => f.file) });
const files = new Map(), batches = [];
for (let b = 0; b < nb; b++) {
  const items = pool.slice(b * per, (b + 1) * per), name = 'batch-' + String(b + 1).padStart(2, '0'), text = items.map(line).join('\n') + '\n';
  files.set(name + '.jsonl', text);
  batches.push({ name, file: `tools/problem-bank/difficulty-batches/${name}.jsonl`, n: items.length, digest: digest(text),
    sources: [...new Set(items.map(i => i.source))], ids: items.map(i => i.id) });
}

/* anchors: for each step 2-9, problems whose current prior sits exactly on that step, a spread of sources, short ones
   first so the prompt stays readable. Their step is the bank's current label: a reference point, not a verdict */
const ANCHORS_PER_STEP = 7, EXCERPT = 420;
const excerpt = t => { const x = String(t).replace(/\s+/g, ' ').trim(); return x.length > EXCERPT ? x.slice(0, EXCERPT - 1) + '…' : x; };
const anchors = [];
for (let s = 2; s <= 9; s++) {
  const cand = pool.filter(i => i.prior_step === s && i.text.length >= 60).sort((a, b) => a.text.length - b.text.length || a.id.localeCompare(b.id));
  const bySrc = new Map();
  for (const i of cand) { if (!bySrc.has(i.track)) bySrc.set(i.track, []); bySrc.get(i.track).push(i); }
  const picked = [];
  /* round robin over the sources, the shorter half of each */
  for (let round = 0; picked.length < ANCHORS_PER_STEP && round < 20; round++)
    for (const list of bySrc.values()) { const i = list[Math.floor(round * list.length / 6)]; if (i && !picked.includes(i) && picked.length < ANCHORS_PER_STEP) picked.push(i); }
  anchors.push({ step: s, items: picked });
}
const anchorText = anchors.map(a => `### Step ${a.step} (R = ${1000 + 100 * a.step})\n\n` + a.items.map(i =>
  `- \`${i.id}\` (${i.src}; ${i.answer_type}${i.figures.length ? '; has a figure' : ''}): ${excerpt((i.title ? i.title + '. ' : '') + i.text)}${i.choices.length ? ' Choices: ' + excerpt(i.choices.join(' | ')) : ''}`).join('\n')).join('\n\n');

const prompt = `# Difficulty labels for the daily problems (${RUBRIC_VERSION})

You are labelling how hard physics problems are, on one fixed scale, for a practice app. Work only from the files named
here. Do not search the web. Do not change any file other than the result files described in "Output".

## What to do

1. The owner tells you which batch to do (for example \`batch-03\`). Read
   \`tools/problem-bank/difficulty-batches/<batch>.jsonl\`. Each line is one problem: \`id\`, \`source\`/\`track\` (where it
   comes from), \`levels\` (L1 high school: Korean exams, JEE in India; L2 AP; L3 competitions: F=ma, Physics Bowl, BPhO; L4 olympiad: IPhO, APhO, USAPhO; L5 university: EuPhO, OPhO, Physics Cup), \`answer_type\` (\`mc\`
   multiple choice, \`numeric\` a number entered as the answer, \`written\` a full solution handed in as a photo or a
   drawing and marked against a rubric), \`prior_step\` (the bank's current
   guess), \`text\` (the statement; Korean or English; LaTeX in \`$…$\`), \`choices\`, \`figures\` (paths of figure images
   in this repository).
2. For **every** problem in the batch, make **three independent judgments** (see "Three judgments").
3. Write the result file (see "Output"), one line per problem, in the same order as the batch.
4. At the end, say how many problems you labelled and list any you could not (they will keep their current prior).

Figures: if a problem has \`figures\` and the statement depends on the figure, open the image file(s) and look at them.
If you cannot open or read a figure, judge from the text and add the flag \`"fig_unseen"\` (see "Figures" below).

## How an answer is scored in the app (what your label must predict)

The rating moves from the **outcome** of one attempt, a number S from 0 to 1:

- \`written\`: the learner photographs their working on paper, or draws it on the screen with a pen or finger, and
  hands it in. There is **no typing** of the solution. The pages are read, the learner checks the reading, and the
  working is marked against a rubric of 3-6 criteria (setup and principle, derivation, computation, final answer with
  unit, presentation; or the official part-by-part scheme for competition problems). **S = points awarded / total
  points**: partial credit counts. A correct setup with an algebra slip still earns a good share of the marks.
- \`mc\`: one choice, checked at once. S = 1 or 0. A learner who guesses among k choices is right 1/k of the time.
- \`numeric\`: a number (with its unit where asked) entered as the final answer, checked against the official value
  with a small tolerance. S = 1 or 0. No partial credit and no guessing.

Your label is about this outcome, not about whether a perfect solution is likely.

## The scale

One Elo scale for problems and students: a problem at step *s* has rating **R = 1000 + 100·s**. One step is 100 Elo.
**The step of a problem is the level at which a typical learner scores about 50 % of the rubric** (for \`written\`), or
answers correctly about half the time (for \`mc\` and \`numeric\`). Steps may be decimals (one decimal place). Use
2.0–9.5 for almost everything; 1.0–1.9 and 9.6–10.0 only for truly extreme problems.

| step | who solves it about half the time | typical problems |
|---|---|---|
| 2 | a student who has just met the topic (high-school intro) | one formula, one substitution: AP Physics 1 easiest multiple choice, Korean 물리학 I/II easy items (1–5번) |
| 3 | a solid high-school student | one idea plus a short calculation, or a reading-the-graph question: AP Physics 1/2 typical MC, Physics Bowl early items |
| 4 | a strong high-school student | two linked ideas or a ratio argument; Korean 물리학 II mid items, AP Physics C easy, F=ma early items |
| 5 | an F=ma / JEE Main median candidate | multi-step mechanics or circuits, a trap or two; F=ma middle, JEE Main typical, AP C free response parts |
| 6 | a strong F=ma qualifier, JEE Advanced level | non-routine setup, calculus or a clever frame; F=ma hardest, JEE Advanced, Korean 물리학 II killer items, USAPhO easiest |
| 7 | a USAPhO / national olympiad medallist-level student | a full olympiad problem part needing a model; USAPhO typical, Online PhO open-round, Eötvös |
| 8 | an IPhO-team-level student | long olympiad problems with modelling and approximation; USAPhO hard, WoPhO, OPhO hard, BAUPC typical |
| 9 | an IPhO/EuPhO medallist | the hardest olympiad problems: EuPhO, Physics Cup, BAUPC hardest, research-like insight |

What makes a problem harder (score these as sub-scores, then decide the step as a whole):

- **concept** (1–5): depth of the physics. 1 a single textbook law; 3 two laws combined or a non-obvious principle;
  5 a subtle idea (a conserved quantity nobody mentions, a clever reference frame, a limit that must be argued).
- **computation** (1–5): mathematical load. 1 arithmetic; 3 algebra with several unknowns or a simple integral or
  derivative; 5 differential equations, series, careful approximations or heavy integrals.
- **steps** (integer 1–15): the number of distinct reasoning or calculation steps in a clean solution.
- **traps** (1–5): how likely a capable student makes a plausible mistake (sign, units, a hidden force, a tempting wrong
  choice). 1 none; 5 the obvious approach is wrong.
- **minutes** (integer 1–90): the time a student at the problem's own step needs for a complete answer.

### Partial credit (\`written\`)

Because S is the share of the rubric, a learner reaches 50 % before they can finish the problem. Ask: at which level
does a typical learner get the setup and roughly half of the derivation and computation right? That is the step.
Long multi-part competition problems are one attempt marked over all parts: their early parts are usually routine and
earn marks at a lower level, so the step is roughly that of the harder middle parts, **not** the hardest final part.
A short problem whose single idea is either seen or not (little to earn without it) gets little help from partial
credit: rate it close to the level that finds the idea. Flag \`"multi_part"\` when the parts differ a lot.

### Answer type

- \`mc\`: the guessing floor (1/k) and elimination lift weak learners, so the 50 % point is reached a little earlier
  than for the same physics asked as a number. Apply a **small** offset only: about 0.2–0.5 step below the same problem
  as \`numeric\`; never more than 0.5, and less for hard problems where guessing is the only help. A tempting wrong
  choice (a designed trap) can cancel the offset.
- \`numeric\`: all or nothing; a sign, unit or factor-of-2 slip scores 0. Traps weigh more here than in \`written\`.
- \`written\`: see partial credit. Clear handwriting is not your concern; a solution that needs a diagram (free-body
  diagram, ray diagram, circuit, graph sketch) is fine on paper or on the drawing pad.

### Figures

Learners see every figure. If the figure carries data the text does not (a graph to read, a geometry, a circuit), the
problem is as hard as with the figure: open it. If you could not see a figure that matters, judge from the text, add
\`"fig_unseen"\`, and let your three judgments differ honestly rather than agree on a guess (the import treats a wide
spread as an uncertain label). If the figure only illustrates the text, no flag.

### Time

The app shows a pace clock (about 1.5 minutes at step 2, 4 minutes at step 6, 8 minutes at step 10) but never stops
the learner. Still, a problem whose clean solution takes much longer than a practice sitting (over 30–40 minutes) is
harder in practice: learners stop early and hand in partial work, which lowers S. Give \`sub.minutes\` as the time a
learner at the problem's own step needs for a complete answer, and let a very long problem's \`p_median\` fall.

**p_median**: the **median score fraction** (0.05–0.95) for the median student of the problem's own level (from
\`levels\`: L1 high school (Korean exams, JEE), L2 AP, L3 competitions (F=ma, Physics Bowl), L4 olympiad, L5 university); if several levels are listed, use the
lowest. For \`written\` it is the expected share of the rubric (partial credit counts); for \`mc\` and \`numeric\` it
is the chance of a correct answer (for \`mc\` including lucky guesses).

## Anchors from this bank

These are problems from this same bank at the step they currently sit at. Use them to keep the scale steady: a problem
clearly harder than a step's anchors belongs above that step. The anchors' steps are the bank's own estimates, not
perfect; if an anchor shows up in your batch, judge it afresh like any other problem.

${anchorText}

## Three judgments

For each problem, judge it three times, independently:

1. **Judgment A, the solver**: sketch the solution path (in your head, not in the output) and count the steps; rate from that.
2. **Judgment B, the examiner**: compare the problem with the anchors and the table; where would it sit in a real exam paper?
3. **Judgment C, the student**: think about what a student at the candidate step would find hard (traps, setup, time),
   and how many of the rubric's marks they would still collect (for \`written\`) or how guessing helps (for \`mc\`).

Do not copy one judgment into the next; if they differ, keep them different. The label is the median of the three
(the import script computes it); the spread between them tells us how sure the label is.

## Output

Write \`tools/problem-bank/difficulty-results/<batch>.jsonl\` (create the folder if needed), one JSON object per line,
one line per problem, same order as the batch, nothing else in the file (no Markdown, no comments):

\`\`\`json
{"id":"<id from the batch>","judgments":[{"step":5.5,"p_median":0.55,"sub":{"concept":3,"computation":2,"steps":4,"traps":3,"minutes":6}},{"step":5.0,"p_median":0.6,"sub":{"concept":3,"computation":2,"steps":4,"traps":2,"minutes":5}},{"step":6.0,"p_median":0.5,"sub":{"concept":3,"computation":3,"steps":5,"traps":3,"minutes":7}}],"reason":"Energy conservation with a moving incline; the normal force does work in the ground frame, a common trap.","flags":[]}
\`\`\`

- \`id\`: exactly as in the batch. Every id of the batch once; no ids from elsewhere.
- \`judgments\`: exactly three objects. \`step\` a number 1.0–10.0 with at most one decimal (the level scoring about
  50 %); \`p_median\` 0.05–0.95 (the median score fraction at the problem's own level);
  \`sub.concept\`, \`sub.computation\`, \`sub.traps\` integers 1–5; \`sub.steps\` integer 1–15; \`sub.minutes\` integer 1–90.
- \`reason\`: one or two sentences in English: what drives the difficulty (and, for \`written\`, where the partial
  marks come from). No solution, no final answer.
- \`flags\`: any of \`"fig_unseen"\` (a figure mattered but you could not see it), \`"unclear"\` (the statement is
  incomplete or garbled), \`"multi_part"\` (several parts of quite different difficulty), \`"answer_in_text"\`
  (the statement gives the answer away). Empty list if none.

If you stop part way, the lines already written are kept; the import script reports the missing ids.
`;

const howto = `# 문제 난이도 라벨링 (Codex) — 사용 순서

휴대폰이나 Codex 웹에서 할 수 있도록 정리한 순서입니다. API 키는 필요 없습니다.

채점 방식이 바뀌었습니다: 서술형은 사진·그리기로 낸 풀이를 루브릭으로 채점해 **부분 점수(득점/만점)** 로 레이팅을
움직이고, 객관식·숫자 답은 맞음/틀림입니다. 라벨의 step은 "보통 학생이 루브릭의 약 50 %를 받는 레벨",
p_median은 "그 레벨 중앙 학생의 점수 비율"입니다 (\`CODEX_PROMPT.md\`, ${RUBRIC_VERSION}).

## 준비 (한 번)

- Codex에 저장소 **HaslaEdu/haslalab.github.io** 를 연결하고 **\`main\` 브랜치**에서 작업하게 합니다
  (이 라벨링 도구는 main에 합쳐져 있습니다).
- 문제 묶음은 \`tools/problem-bank/difficulty-batches/batch-01.jsonl\` … \`batch-${String(nb).padStart(2, '0')}.jsonl\` 입니다
  (모두 ${pool.length}문제, 묶음당 약 ${per}문제). 풀이·정답은 들어 있지 않습니다.

## 묶음 하나 라벨링하기 (묶음마다 반복)

1. Codex에 새 작업을 열고(저장소 HaslaEdu/haslalab.github.io, 브랜치 \`main\`) 아래를 붙여 넣습니다.
   \`batch-01\` 부분만 바꿉니다.

   \`\`\`
   main 브랜치에서 tools/problem-bank/difficulty-batches/CODEX_PROMPT.md 를 읽고 그대로 따라서 batch-01 을 라벨링해 줘. 결과는 tools/problem-bank/difficulty-results/batch-01.jsonl 에 저장하고, main에서 새 브랜치(예: difficulty/batch-01)를 만들어 그 파일만 커밋한 뒤 PR을 열어 줘. main에 직접 커밋하지 마.
   \`\`\`

2. Codex가 끝나면 PR에 \`tools/problem-bank/difficulty-results/batch-01.jsonl\` 하나만 들어 있는지 확인합니다.
   한 줄이 한 문제입니다. 다른 파일은 바뀌지 않아야 합니다.
3. PR(또는 브랜치) 이름을 Claude에게 알려 주고 **"넣어줘"** 라고 하면 됩니다. Claude가 결과를 가져와 검사하고
   (\`import-difficulty.mjs\`) 사이트에 반영합니다. PR을 직접 main에 합치지 않아도 됩니다.
4. 같은 묶음을 한 번 더 돌리고 싶으면 결과 파일 이름을 \`batch-01.run2.jsonl\` 처럼 바꿔 저장하게 하세요.
   가져오기 스크립트가 같은 문제의 판정을 모두 모아 중앙값을 씁니다.

한 번에 여러 묶음을 맡기지 마세요. 묶음 하나가 한 작업에 알맞은 크기입니다.

## 결과 가져오기 (보통은 Claude가 "넣어줘"로 합니다)

결과 파일이 모이면 (일부만 있어도 됩니다) 컴퓨터에서 직접 할 때는:

\`\`\`
node tools/problem-bank/import-difficulty.mjs --model "codex"
\`\`\`

- 잘못된 줄(모르는 id, 범위 밖 값, 중복)을 먼저 알려 주고, 오류가 있으면 아무것도 쓰지 않습니다.
  고친 뒤 다시 실행하세요. \`--check\` 를 붙이면 검사만 합니다.
- 통과하면 \`practice/item-priors.json\` 과 \`community/src/item-priors-data.js\` 를 씁니다.
  단계 분포, 판정이 많이 갈린 문제, 아직 라벨이 없는 문제를 출력합니다.
- 라벨이 없는 문제는 지금처럼 단계 공식(1000 + 100·step)을 그대로 씁니다.
- 그다음 \`node tools/build-site-catalogue.cjs\` 와 테스트(\`node --test tests/test-item-priors.cjs\`)를 돌리고 커밋합니다.
  main에 올리면 배포 워크플로가 Worker와 페이지를 함께 배포합니다.

## 문제 목록이 바뀌었을 때

문제가 추가·수정되면 \`node tools/problem-bank/export-difficulty-batches.mjs\` 로 묶음을 다시 만듭니다.
이미 받은 결과는 id로 합쳐지므로 그대로 두면 됩니다. 새 문제만 라벨이 없다고 나옵니다.
`;

const manifest = JSON.stringify({ rubric_version: RUBRIC_VERSION, items: pool.length, batch_size: per, batches: batches.map(({ ids, ...b }) => ({ ...b, ids })) }, null, 1) + '\n';
files.set('manifest.json', manifest);
files.set('CODEX_PROMPT.md', prompt);
files.set('HOWTO.ko.md', howto);

if (check) {
  const bad = [...files].filter(([f, t]) => !fs.existsSync(path.join(dir, f)) || fs.readFileSync(path.join(dir, f), 'utf8') !== t).map(([f]) => f);
  const extra = fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => /^batch-\d+\.jsonl$/.test(f) && !files.has(f)) : [];
  if (bad.length || extra.length) { console.error('difficulty batches out of date:', [...bad, ...extra].join(', ')); process.exit(1); }
  console.log(`difficulty batches up to date (${pool.length} items, ${nb} batches)`);
} else {
  fs.mkdirSync(dir, { recursive: true });
  for (const f of fs.readdirSync(dir)) if (/^batch-\d+\.jsonl$/.test(f) && !files.has(f)) fs.unlinkSync(path.join(dir, f));
  for (const [f, t] of files) fs.writeFileSync(path.join(dir, f), t);
  console.log(`wrote ${nb} batches (${pool.length} items, ~${per} each), manifest.json, CODEX_PROMPT.md, HOWTO.ko.md in ${path.relative(root, dir)}`);
  for (const a of anchors) console.log(`  anchors step ${a.step}: ${a.items.length} (${[...new Set(a.items.map(i => i.track))].join(', ')})`);
}
