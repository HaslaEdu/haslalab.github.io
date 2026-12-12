#!/usr/bin/env node
/* Suggested time for each past-paper problem in the rated list (practice/problemset.json), written to
   practice/paper-time.json as {version, sec: {problem id: seconds}}.

   Where the contest's written paper has a known length, that length is shared out over the paper's problems in the list,
   each in proportion to the time its rating alone would suggest (practice-tools.js PACE_R): a five-hour IPhO paper of
   three problems gives each problem about 100 minutes, split over its parts by how hard each part is. A share stays
   within 0.4–4× the rating's own time, so a paper only partly in the list cannot give one part hours.

   A paper is the contest's year, or for JEE one sitting (a code's first part: a JEE Main shift, a JEE Advanced paper, an F=ma exam A or B),
   and only the physics third of a JEE sitting counts. Contests not in PAPER_MIN keep the rating's time on the page.

   The page uses these as the starting time; learners' own solving times (GET /api/practice/items) take over as they
   accumulate. --check fails if the file is out of date. */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const LIST = join(ROOT, 'practice', 'problemset.json'), OUT = join(ROOT, 'practice', 'paper-time.json');

/* minutes of the written (theory) paper. Sources: each contest's rules as kept in examdur.js and the organisers' pages. */
export const PAPER_MIN = {
  ipho: 300, apho: 300, eupho: 300, izho: 300, gpho: 300, ispho: 300, eotvos: 300, rupho: 300,
  usapho: 180, inpho: 180, cpho: 180, plancks: 240, fma: 75, physicsbowl: 45,
  jeem: 60, jeea: 60
};
const PER_SITTING = new Set(['jeem', 'jeea', 'fma']);

/* practice-tools.js PACE_R, minutes by rating (kept the same; tests/test-paper-time.mjs checks it) */
export const PACE_R = [[0, 1.5], [800, 2], [1200, 4], [1600, 8], [2000, 15], [2400, 30], [2800, 45], [3200, 60]];
export function paceMin(r) {
  r = Math.max(0, Number(r) || 0); let k = 1;
  while (k < PACE_R.length - 1 && r > PACE_R[k][0]) k++;
  const [r0, m0] = PACE_R[k - 1], [r1, m1] = PACE_R[k];
  return r >= r1 ? m1 : m0 + (m1 - m0) * (r - r0) / (r1 - r0);
}

export function paperTimes(items) {
  const papers = new Map();
  for (const [id, c, y, code, , , , r] of items) {
    if (!PAPER_MIN[c]) continue;
    const key = PER_SITTING.has(c) ? `${c}|${y}|${String(code).split('-')[0]}` : `${c}|${y}`;
    if (!papers.has(key)) papers.set(key, { c, list: [] });
    papers.get(key).list.push({ id, own: paceMin(r) });
  }
  const sec = {};
  for (const { c, list } of [...papers.values()]) {
    const total = list.reduce((a, x) => a + x.own, 0), D = PAPER_MIN[c];
    for (const x of list) {
      const share = D * x.own / total, m = Math.max(0.4 * x.own, Math.min(4 * x.own, share));
      sec[x.id] = Math.max(60, Math.round(m * 2) * 30);
    }
  }
  return Object.fromEntries(Object.keys(sec).sort().map(k => [k, sec[k]]));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const list = JSON.parse(readFileSync(LIST, 'utf8'));
  const out = JSON.stringify({ version: 1, sec: paperTimes(list.items) }) + '\n';
  if (process.argv.includes('--check')) {
    let had = ''; try { had = readFileSync(OUT, 'utf8'); } catch {}
    if (had !== out) { console.error('practice/paper-time.json is out of date: run node tools/problemset/paper-time.mjs'); process.exit(1); }
    console.log('paper-time ok');
  } else {
    writeFileSync(OUT, out);
    const n = Object.keys(JSON.parse(out).sec).length;
    console.log(`paper-time: ${n} problems, ${(out.length / 1024).toFixed(0)} KB`);
  }
}
