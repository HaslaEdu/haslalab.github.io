#!/usr/bin/env node
/* Difficulty labelling, step 2 of 2: check what Codex wrote and merge it into the problems' priors.

     node tools/problem-bank/import-difficulty.mjs [--model codex] [--check] [--results <dir>]

   Reads every tools/problem-bank/difficulty-results/*.jsonl (one JSON object a line, CODEX_PROMPT.md "Output"). Several
   files for one batch (batch-03.jsonl, batch-03.run2.jsonl) add judgments: all of a problem's judgments are pooled.
   Checks: the id is a daily problem, each judgment's numbers are in range, no id twice in one file. Any error: nothing
   is written and the errors are listed (exit 1).
   Then for each labelled problem: step = median of its judgments' steps, r = 1000 + 100·step kept within 1100-2000,
   spread = (max − min step) × 100 Elo, p_median and sub-scores = medians, k = the prior's pseudo-count from the spread
   (practice-rating.js shrinkOf: 40 when the judgments agree within 50 Elo, 10 at 300 or more). Writes
     practice/item-priors.json          {version, model, rubric_version, created, items: {id: {r, step, spread, k, n,
                                         p_median, sub, flags}}} — the page reads r
     community/src/item-priors-data.js  {v, n, p: {id: [r, k]}} — the Worker's priors (item-priors.js)
   and prints the step distribution, the problems with the widest spread and the problems still unlabelled (they keep
   the step formula). --check: validate and report only. */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { root, dailyPool, priorR } = require('./daily-pool.cjs');
const { shrinkOf, PRIOR_MIN, PRIOR_MAX } = await import(path.join(root, 'community/src/practice-rating.js'));

/* v2: step = the level scoring about 50 % (rubric fraction for written work handed in as a photo or drawing, correct
   answers for mc/numeric); p_median = the median score fraction. Same fields as v1, so v1 result files still import */
export const RUBRIC_VERSION = 'daily-difficulty-v2';
const args = process.argv.slice(2), opt = k => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined; };
const check = args.includes('--check'), model = String(opt('--model') || 'codex').slice(0, 60);
const resDir = path.resolve(root, opt('--results') || 'tools/problem-bank/difficulty-results');
const outJson = path.join(root, 'practice/item-priors.json'), outMod = path.join(root, 'community/src/item-priors-data.js');

const pool = dailyPool(), byId = new Map(pool.map(i => [i.id, i]));
const median = a => { const s = [...a].sort((x, y) => x - y), n = s.length; return n ? (n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : null; };
const r1 = x => Math.round(x * 10) / 10, r2 = x => Math.round(x * 100) / 100;
const FLAGS = ['fig_unseen', 'unclear', 'multi_part', 'answer_in_text'];
const SUB = { concept: [1, 5], computation: [1, 5], steps: [1, 15], traps: [1, 5], minutes: [1, 90] };
const isInt = (x, lo, hi) => Number.isInteger(x) && x >= lo && x <= hi;

/* ── read and check ── */
const errors = [], judged = new Map(), files = fs.existsSync(resDir) ? fs.readdirSync(resDir).filter(f => f.endsWith('.jsonl')).sort() : [];
for (const f of files) {
  const lines = fs.readFileSync(path.join(resDir, f), 'utf8').split(/\r?\n/), inFile = new Set();
  lines.forEach((text, n) => {
    if (!text.trim()) return;
    const at = `${f}:${n + 1}`;
    let o; try { o = JSON.parse(text); } catch (e) { errors.push(`${at}: not JSON`); return; }
    if (!o || typeof o !== 'object' || typeof o.id !== 'string') { errors.push(`${at}: no id`); return; }
    if (!byId.has(o.id)) { errors.push(`${at}: unknown id ${o.id}`); return; }
    if (inFile.has(o.id)) { errors.push(`${at}: ${o.id} twice in this file`); return; }
    inFile.add(o.id);
    const js = Array.isArray(o.judgments) ? o.judgments : null;
    if (!js || !js.length || js.length > 5) { errors.push(`${at}: ${o.id}: judgments must be a list of 1-5 (3 asked)`); return; }
    const ok = [];
    js.forEach((j, k) => {
      const where = `${at}: ${o.id} judgment ${k + 1}`;
      if (!j || typeof j !== 'object') { errors.push(where + ': not an object'); return; }
      if (!(typeof j.step === 'number' && j.step >= 1 && j.step <= 10 && Math.abs(j.step * 10 - Math.round(j.step * 10)) < 1e-6)) { errors.push(where + `: step ${JSON.stringify(j.step)} not 1.0-10.0 with one decimal`); return; }
      if (!(typeof j.p_median === 'number' && j.p_median >= 0.05 && j.p_median <= 0.95)) { errors.push(where + `: p_median ${JSON.stringify(j.p_median)} not 0.05-0.95`); return; }
      const sub = j.sub && typeof j.sub === 'object' ? j.sub : null;
      if (!sub) { errors.push(where + ': no sub-scores'); return; }
      for (const [key, [lo, hi]] of Object.entries(SUB)) if (!isInt(sub[key], lo, hi)) { errors.push(where + `: sub.${key} ${JSON.stringify(sub[key])} not an integer ${lo}-${hi}`); return; }
      ok.push({ step: j.step, p: j.p_median, sub: Object.fromEntries(Object.keys(SUB).map(key => [key, sub[key]])) });
    });
    if (ok.length !== js.length) return;
    const flags = Array.isArray(o.flags) ? o.flags : [];
    const badFlag = flags.find(x => !FLAGS.includes(x));
    if (badFlag !== undefined) { errors.push(`${at}: ${o.id}: unknown flag ${JSON.stringify(badFlag)}`); return; }
    const cur = judged.get(o.id) || { judgments: [], flags: new Set(), reasons: [], files: [] };
    cur.judgments.push(...ok); flags.forEach(x => cur.flags.add(x)); if (typeof o.reason === 'string' && o.reason.trim()) cur.reasons.push(o.reason.trim().slice(0, 400)); cur.files.push(f);
    judged.set(o.id, cur);
  });
}
if (errors.length) {
  console.error(`${errors.length} error(s) in ${resDir}; nothing written:`);
  for (const e of errors.slice(0, 60)) console.error('  ' + e);
  if (errors.length > 60) console.error(`  … and ${errors.length - 60} more`);
  process.exit(1);
}

/* ── merge ── */
const items = {};
for (const i of pool) {
  const j = judged.get(i.id);
  if (!j) continue;
  const steps = j.judgments.map(x => x.step), step = r1(median(steps)), spread = Math.round((Math.max(...steps) - Math.min(...steps)) * 100);
  const flags = [...j.flags].sort();
  if (j.judgments.length < 3) flags.push('few_judgments');
  /* fewer than three judgments: the spread says little, so the prior gets the formula's weight at most */
  const k = j.judgments.length < 3 ? Math.min(20, shrinkOf(spread)) : shrinkOf(spread);
  items[i.id] = {
    r: Math.max(PRIOR_MIN, Math.min(PRIOR_MAX, Math.round(1000 + 100 * step))), step, spread, k, n: j.judgments.length,
    p_median: r2(median(j.judgments.map(x => x.p))),
    sub: Object.fromEntries(Object.keys(SUB).map(key => [key, median(j.judgments.map(x => x.sub[key]))])),
    flags, ...(j.reasons[0] ? { reason: j.reasons[0] } : {})
  };
}
const ids = Object.keys(items), missing = pool.filter(i => !items[i.id]);
const version = crypto.createHash('sha256').update(JSON.stringify(items)).digest('hex').slice(0, 12);
const doc = { version, model, rubric_version: RUBRIC_VERSION, created: new Date().toISOString().slice(0, 10), items };

/* ── report ── */
const pct = (a, b) => (b ? Math.round(1000 * a / b) / 10 : 0);
console.log(`labelled ${ids.length} of ${pool.length} daily problems (${pct(ids.length, pool.length)} %) from ${files.length} result file(s); ${missing.length} still on the step formula`);
if (ids.length) {
  const hist = {};
  for (const id of ids) { const s = Math.floor(items[id].step); hist[s] = (hist[s] || 0) + 1; }
  console.log('step distribution (floor of the median step):');
  for (const s of Object.keys(hist).map(Number).sort((a, b) => a - b)) console.log(`  ${String(s).padStart(2)}: ${String(hist[s]).padStart(4)} ${'█'.repeat(Math.ceil(60 * hist[s] / ids.length))}`);
  const sp = ids.map(id => items[id].spread).sort((a, b) => a - b);
  console.log(`spread (Elo, max − min of the judgments): median ${median(sp)}, p90 ${sp[Math.floor(sp.length * 0.9)]}, max ${sp[sp.length - 1]}; pseudo-count k: ${[10, 20, 30, 40].map(k => `≤${k}: ${ids.filter(id => items[id].k <= k).length}`).join(', ')}`);
  const shift = ids.map(id => items[id].r - priorR(byId.get(id)));
  console.log(`against the step formula: mean ${r1(shift.reduce((a, x) => a + x, 0) / shift.length)} Elo, |shift| ≥ 200: ${shift.filter(x => Math.abs(x) >= 200).length}`);
  const wide = ids.filter(id => items[id].spread >= 150).sort((a, b) => items[b].spread - items[a].spread);
  console.log(`widest spread (≥ 150 Elo): ${wide.length}`);
  for (const id of wide.slice(0, 15)) console.log(`  ${id}: step ${items[id].step}, spread ${items[id].spread}${items[id].flags.length ? ' [' + items[id].flags.join(', ') + ']' : ''}`);
  const flagged = ids.filter(id => items[id].flags.length);
  if (flagged.length) console.log(`flagged: ${flagged.length} (${FLAGS.concat('few_judgments').map(f => `${f} ${flagged.filter(id => items[id].flags.includes(f)).length}`).join(', ')})`);
}
if (missing.length) {
  const bySrc = {};
  for (const i of missing) bySrc[i.source] = (bySrc[i.source] || 0) + 1;
  console.log('unlabelled by source: ' + Object.entries(bySrc).map(([k, v]) => `${k} ${v}`).join(', '));
  const man = path.join(root, 'tools/problem-bank/difficulty-batches/manifest.json');
  if (fs.existsSync(man)) {
    const need = new Set(missing.map(i => i.id));
    const left = JSON.parse(fs.readFileSync(man, 'utf8')).batches.map(b => [b.name, b.ids.filter(id => need.has(id)).length, b.n]).filter(([, n]) => n);
    console.log('batches with unlabelled problems: ' + left.map(([b, n, all]) => `${b} (${n}/${all})`).join(', '));
  }
}

if (check) { console.log('--check: nothing written'); process.exit(0); }
fs.writeFileSync(outJson, JSON.stringify(doc) + '\n');
const compact = Object.fromEntries(ids.map(id => [id, [items[id].r, items[id].k]]));
fs.writeFileSync(outMod, `/* Generated by tools/problem-bank/import-difficulty.mjs from practice/item-priors.json; do not edit.
   p: {item id: [prior rating, pseudo-count]}.${ids.length ? '' : ' No labels imported yet: every problem uses the step formula.'} */
export default ${JSON.stringify({ v: ids.length ? version : null, n: ids.length, p: compact })};
`);
console.log(`wrote ${path.relative(root, outJson)} (${fs.statSync(outJson).size} bytes) and ${path.relative(root, outMod)} (${fs.statSync(outMod).size} bytes), version ${version}`);
