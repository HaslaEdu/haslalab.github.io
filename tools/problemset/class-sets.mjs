#!/usr/bin/env node
/* practice/class-sets.json: the CLASS problem sets of the practice page (tab «레이팅 문제»), like solved.ac CLASS or a
   LeetCode Study Plan. Six classes, one per rating tier of that tab (practice.js rTierOf): CLASS 1 Bronze (below 1200),
   2 Silver, 3 Gold, 4 Platinum, 5 Diamond (300 points each from 1200), 6 Ruby (2400 and up). Each class is a fixed list
   of N=20 essential problems; solving all of them earns the class badge.

   The pool is the one the tab lists, read the same way from the repository's files (no network, no account):
   HaslaLab's practice tracks (practice/track/*.json) and the Korean exam problems (practice/data/*.json), rated by
   their labelled prior (practice/item-priors.json, then the step formula; practice-tools.js pickRating, shown on the
   list's scale), the olympiad archive (practice/problemset.json, only problems written out as text, as the tab shows
   them) and the textbook index (practice/book-index.json). Workshop sets are left out (they live on the server).

   The rule, in order (fully deterministic; ties end on the problem id):
   1. Only problems that show as text and have a solution: a track or exam problem with its text and written solution;
      a past-paper problem (shown as text, as the tab lists only those) with a solution PDF; a textbook question from a book of
      worked solutions (Problems and Solutions, A Guide to Physics Problems, 200 (More) Puzzling Physics Problems,
      Morin's "With Problems and Solutions", Kalda's IPhO study guides). Only a tier without twenty of these would take
      others (none does today), so a field with none of them in a tier is left out of that class. Contests that a learner may keep back for a mock exam (practice-tools.js
      KEEP_CONTESTS: IPhO, APhO, IZhO, GPhO, ISPhO) are never used, so keeping them back never blocks a class.
   2. Fields (learn-path.js RATING_AREAS, the tab's field keys) take turns: first every field that has problems in the
      tier gets one, in RATING_AREAS order; then the fields take further turns largest pool first, until 20.
   3. Each turn's source group (HaslaLab, Korean exams, past papers, textbooks) is the one least used so far in the
      class relative to its weight (past papers 2, the others 1), among the groups with problems left in that field;
      ties go HaslaLab, Korean exams, past papers, textbooks.
   4. Within that field and group: a problem whose contest, book, track or exam paper the class has not used yet
      first, then the rating closest to the turn's target, which steps through the tier's five steps (lowest + 30,
      + 90, … + 270, turn by turn), then the id.
   5. A class lists its problems from easiest to hardest (rating, then id).
   Run after the pool changes: node tools/problemset/class-sets.mjs [--check] */
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const require = createRequire(import.meta.url);
const H = require(path.join(ROOT, 'practice-tools.js')), P = require(path.join(ROOT, 'learn-path.js'));
const OUT = path.join(ROOT, 'practice/class-sets.json');
const J = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
const N = 20;
const TIERS = ['b', 's', 'g', 'p', 'd', 'r'];
const tierOf = r => { r = Math.round(r) || 0; return r < 1200 ? 0 : Math.min(5, Math.floor((r - 1200) / 300) + 1); };
const GROUPS = ['ours', 'exam', 'paper', 'book'], WEIGHT = {ours: 1, exam: 1, paper: 2, book: 1};
const SOLVED_BOOKS = /Problems and Solutions|Guide to Physics Problems|Puzzling Physics Problems|With Problems and Solutions|Study Guides for IPhO/;
const BOOK_FIELD = {classical_mechanics: 'mechanics', electromagnetism: 'em', oscillations_waves: 'mechanics', optics: 'optics', thermodynamics: 'thermal',
  statistical_mechanics: 'thermal', quantum_mechanics: 'quantum', special_relativity: 'relativity', general_relativity: 'relativity'};

/* the pool, as practice.js listHome builds it */
const priors = J('practice/item-priors.json').items;
const pool = [], seen = new Set();
const add = i => { if (seen.has(i.id)) return; seen.add(i.id); const field = P.ratingAreaOf(i.u); if (field) pool.push({...i, field}); };
for (const t of J('practice/tracks.json').tracks) {
  const f = 'practice/track/' + t.key + '.json'; if (!fs.existsSync(path.join(ROOT, f))) continue;
  for (const i of J(f).items) { const it = {id: i.id, kind: 'track', u: i.unit, s: i.step};
    add({...it, group: 'ours', from: t.key, r: H.shownRating(H.pickRating(it, {}, priors)), good: !!(i.q && i.sol)}); }
}
for (const f of fs.readdirSync(path.join(ROOT, 'practice/data')).sort()) for (const i of J('practice/data/' + f).items) {
  const it = {id: i.id, kind: 'exam', u: i.u, s: i.s};
  add({...it, group: 'exam', from: String(i.src || '').replace(/\s*\d+번$/, ''), r: H.shownRating(H.pickRating(it, {}, priors)),
    good: !!((i.b || []).some(b => b.p) && i.sol)});
}
const ps = J('practice/problemset.json'), links = J('practice/archive-links.json').links, text = J('practice/paper-text/index.json');
const hasText = id => { const m = String(id).match(/^(.*)-Q([0-9A-Za-z.]+)$/); return m ? !!text[m[1]]?.includes(m[2]) : !!text[id]; };
for (const [id, c, , , , field, , r] of ps.items) {
  const L = links[id]; if (!L || !hasText(id) || H.KEEP_CONTESTS.includes(c) || !Number.isFinite(r)) continue;
  add({id, kind: 'paper', u: field + '/*', r, group: 'paper', from: c, good: !!(L[1] || L[4])});
}
const bk = J('practice/book-index.json'), titles = bk.sources.map(([, t]) => String(t || ''));
for (const [qid, si, , f, r] of bk.items) {
  if (!BOOK_FIELD[f] || !Number.isFinite(r)) continue;
  add({id: 'bank:' + qid, kind: 'bank', u: BOOK_FIELD[f] + '/*', r, group: 'book', from: titles[si].split(' · ')[0], good: SOLVED_BOOKS.test(titles[si])});
}

const byId = (a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
const AREAS = P.RATING_AREAS.map(a => a.key);
function pickClass(k) {
  const lo = k === 0 ? 900 : 900 + 300 * k, inTier = pool.filter(i => tierOf(i.r) === k);
  const used = {ours: 0, exam: 0, paper: 0, book: 0}, from = new Set(), picked = [], taken = new Set();
  let cand;
  const turn = (f, n) => {
    const left = cand.get(f).filter(i => !taken.has(i.id)); if (!left.length) return false;
    /* rule 3 */
    const g = GROUPS.filter(x => left.some(i => i.group === x)).sort((a, b) => used[a] / WEIGHT[a] - used[b] / WEIGHT[b] || GROUPS.indexOf(a) - GROUPS.indexOf(b))[0];
    /* rule 4 */
    const target = lo + 30 + 60 * (n % 5), key = i => i.group + ':' + i.from;
    const best = left.filter(i => i.group === g).sort((a, b) => from.has(key(a)) - from.has(key(b)) || Math.abs(a.r - target) - Math.abs(b.r - target) || byId(a, b))[0];
    picked.push(best); taken.add(best.id); used[g]++; from.add(key(best)); return true;
  };
  /* rule 1: the good problems first; only a tier without twenty of them takes others (none does today) */
  for (const goodOnly of [true, false]) {
    cand = new Map();
    for (const f of AREAS) { const list = inTier.filter(i => i.field === f && (i.good || !goodOnly)); if (list.length) cand.set(f, list); }
    /* rule 2: the order the fields take their turns in */
    const first = AREAS.filter(f => cand.has(f)), rest = [...first].sort((a, b) => cand.get(b).length - cand.get(a).length || AREAS.indexOf(a) - AREAS.indexOf(b));
    if (!picked.length) for (const f of first) if (picked.length < N) turn(f, picked.length);
    for (let progress = true; picked.length < N && progress;) { progress = false; for (const f of rest) if (picked.length < N && turn(f, picked.length)) progress = true; }
  }
  /* rule 5 */
  picked.sort((a, b) => a.r - b.r || byId(a, b));
  const weak = picked.filter(i => !i.good).map(i => i.id); if (weak.length && !process.argv.includes('--check')) console.log(`CLASS ${k + 1}: without a solution (too few with one):`, weak.join(' '));
  return {n: k + 1, tier: TIERS[k], lo: k === 0 ? 0 : lo, hi: k === 5 ? null : 1199 + 300 * k,
    items: picked.map(i => [i.id, i.field, i.group, i.r])};
}
const classes = TIERS.map((_, k) => pickClass(k));
/* one class a block, one problem a line: [id, field, source group, rating] */
const body = '{"version":1,"rule":"tools/problemset/class-sets.mjs","n":' + N + ',"classes":[\n' + classes.map(c =>
  '{"n":' + c.n + ',"tier":"' + c.tier + '","lo":' + c.lo + ',"hi":' + JSON.stringify(c.hi) + ',"items":[\n' + c.items.map(x => JSON.stringify(x)).join(',\n') + ']}').join(',\n') + ']}\n';
if (process.argv.includes('--check')) {
  if (!fs.existsSync(OUT) || fs.readFileSync(OUT, 'utf8') !== body) { console.error('practice/class-sets.json is out of date: node tools/problemset/class-sets.mjs'); process.exit(1); }
  console.log('class sets ok');
} else {
  fs.writeFileSync(OUT, body);
  for (const c of classes) {
    const cnt = (k) => Object.entries(c.items.reduce((m, it) => (m[it[k]] = (m[it[k]] || 0) + 1, m), {})).map(([x, n]) => x + ' ' + n).join(', ');
    console.log(`CLASS ${c.n} (${c.tier}): ${c.items.length} · fields: ${cnt(1)} · sources: ${cnt(2)}`);
  }
}
