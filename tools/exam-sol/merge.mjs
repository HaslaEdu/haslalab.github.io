#!/usr/bin/env node
/* Hints and worked solutions for the Korean exam items (practice/data/<area>.json), written by hand per batch in
   tools/exam-sol/results/*.json as {"<item id>": {"hints": ["…"], "sol": "…"}} (Korean, math in $…$).
   node tools/exam-sol/merge.mjs --check   checks the results
   node tools/exam-sol/merge.mjs           checks, then writes hints and sol into practice/data/*.json
   tools/practice/build-practice.mjs calls apply() too, so a rebuild keeps them.
   tools/exam-sol/fixes.json corrects items whose text the PDF extraction garbled, checked against the PDF by hand:
   {"<item id>": {"b": [blocks], "ch": [choices], "note": "what was wrong"}} replaces b and/or ch whole. Figures
   re-cropped from the PDF live in tools/exam-sol/fig/ and are copied over practice/fig/ under the same name. */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, '../..');
const MARK = '①②③④⑤';
export function load() {
  const dir = path.join(HERE, 'results'), all = {};
  for (const f of fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => f.endsWith('.json')).sort() : []) {
    const j = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    for (const [id, v] of Object.entries(j)) all[id] = {...v, file: f};
  }
  return all;
}
const dollars = t => (String(t).replace(/\\\$/g, '').match(/\$/g) || []).length % 2 === 0;
export function check(item, v) {
  const e = [];
  if (!v || typeof v.sol !== 'string' || v.sol.trim().length < 20) e.push('sol missing or too short');
  else {
    if (!dollars(v.sol)) e.push('sol: unbalanced $');
    if (v.sol.length > 2500) e.push('sol longer than 2500 characters');
    const said = [...v.sol.matchAll(/정답은\s*([①②③④⑤])/g)].map(m => m[1]);
    if (!said.length) e.push('sol must end with "정답은 ③이다."');
    else if (said.at(-1) !== MARK[item.a - 1]) e.push(`sol says ${said.at(-1)}, the answer key says ${MARK[item.a - 1]}`);
  }
  if (!Array.isArray(v?.hints) || v.hints.length < 1 || v.hints.length > 3) e.push('hints: 1 to 3');
  else for (const h of v.hints) {
    if (typeof h !== 'string' || !h.trim() || h.length > 300) e.push('hint empty or longer than 300 characters');
    else if (!dollars(h)) e.push('hint: unbalanced $');
    else if (/정답|[①②③④⑤]/.test(h)) e.push('hint gives away the answer');
  }
  return e;
}
export function loadFixes() {
  const f = path.join(HERE, 'fixes.json');
  return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {};
}
export function checkFix(it, fx) {
  const e = [];
  if (fx.b !== undefined && (!Array.isArray(fx.b) || !fx.b.length)) e.push('fix b must be a non-empty array');
  if (fx.ch !== undefined && (!Array.isArray(fx.ch) || fx.ch.length !== (it.ch || []).length)) e.push('fix ch must keep the number of choices');
  const figs = [...JSON.stringify([fx.b, fx.ch]).matchAll(/"f":"([^"]+)"/g)].map(m => m[1]);
  for (const f of figs) if (!fs.existsSync(path.join(HERE, 'fig', f)) && !fs.existsSync(path.join(ROOT, 'practice/fig', f))) e.push(`figure ${f} missing`);
  if (typeof fx.note !== 'string' || !fx.note.trim()) e.push('fix needs a note');
  return e;
}
export function applyFixes(itemsByArea, fixes = loadFixes(), figDir = path.join(ROOT, 'practice/fig')) {
  let n = 0;
  for (const items of Object.values(itemsByArea)) for (const it of items) {
    const fx = fixes[it.id]; if (!fx || checkFix(it, fx).length) continue;
    if (fx.b) it.b = fx.b; if (fx.ch) it.ch = fx.ch; n++;
  }
  const own = path.join(HERE, 'fig');
  if (fs.existsSync(own)) for (const f of fs.readdirSync(own).filter(f => f.endsWith('.webp'))) fs.copyFileSync(path.join(own, f), path.join(figDir, f));
  return n;
}
export function apply(itemsByArea, all = load()) {
  let n = 0;
  applyFixes(itemsByArea);
  for (const items of Object.values(itemsByArea)) for (const it of items) {
    const v = all[it.id]; if (!v || check(it, v).length) continue;
    it.hints = v.hints; it.sol = v.sol; n++;
  }
  return n;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dataDir = path.join(ROOT, 'practice/data'), areas = {};
  for (const f of fs.readdirSync(dataDir).filter(f => f.endsWith('.json'))) areas[f] = JSON.parse(fs.readFileSync(path.join(dataDir, f), 'utf8'));
  const byId = new Map(Object.values(areas).flatMap(d => d.items.map(i => [i.id, i])));
  const all = load(); let bad = 0;
  for (const [id, v] of Object.entries(all)) {
    const it = byId.get(id);
    const e = it ? check(it, v) : ['not an exam item'];
    for (const x of e) console.log(`ERROR ${v.file} ${id}: ${x}`);
    bad += e.length;
  }
  for (const [id, fx] of Object.entries(loadFixes())) {
    const it = byId.get(id), e = it ? checkFix(it, fx) : ['not an exam item'];
    for (const x of e) console.log(`ERROR fixes.json ${id}: ${x}`);
    bad += e.length;
  }
  console.log(`${Object.keys(all).length} of ${byId.size} items have a solution, ${bad} errors`);
  if (process.argv.includes('--check')) process.exit(bad ? 1 : 0);
  const n = apply(Object.fromEntries(Object.entries(areas).map(([f, d]) => [f, d.items])), all);
  for (const [f, d] of Object.entries(areas)) fs.writeFileSync(path.join(dataDir, f), JSON.stringify(d));
  console.log(`wrote hints and solutions for ${n} items`);
}
