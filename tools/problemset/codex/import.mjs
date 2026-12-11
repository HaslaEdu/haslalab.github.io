#!/usr/bin/env node
/* Archive difficulty by Codex, step 2 of 2: check tools/problemset/codex/results/batch-NN*.jsonl and merge them into
   tools/problemset/ratings.json (then node tools/problemset/build.cjs).

     node tools/problemset/codex/import.mjs [--check]

   A line: {"id","field","tags":[1-3],"rating":800-3500 (multiple of 100),"why","read":"paper"|"paper+solution"|"title"}.
   Refused: unknown id, id of another batch, field not in the list, rating out of range, no tags. Any refused line stops
   the import. A problem with several runs gets the median rating. Merged items keep the first pass under "prev".
   tools/problemset/codex/fields.jsonl ({"id","field","was","why"}, one line a problem) corrects a field by review and wins
   over every run. */
import fs from 'node:fs';
import path from 'node:path';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..', '..');
const check = process.argv.includes('--check');
const FIELDS = ['mechanics', 'em', 'thermal', 'optics', 'waves', 'modern', 'astro'];
const bdir = path.join(ROOT, 'tools/problemset/codex/batches'), rdir = path.join(ROOT, 'tools/problemset/codex/results');
const RPATH = path.join(ROOT, 'tools/problemset/ratings.json'), R = JSON.parse(fs.readFileSync(RPATH, 'utf8'));
const batchOf = new Map();
for (const f of fs.readdirSync(bdir).filter(f => /^batch-\d+\.jsonl$/.test(f)))
  for (const l of fs.readFileSync(path.join(bdir, f), 'utf8').split('\n').filter(Boolean)) batchOf.set(JSON.parse(l).id, f.replace('.jsonl', ''));
const errors = [], got = new Map();
if (fs.existsSync(rdir)) for (const f of fs.readdirSync(rdir).filter(f => /^batch-\d+.*\.jsonl$/.test(f)).sort()) {
  const batch = f.match(/^batch-\d+/)[0];
  fs.readFileSync(path.join(rdir, f), 'utf8').split('\n').forEach((l, i) => {
    if (!l.trim()) return;
    const at = `${f}:${i + 1}`;
    let x; try { x = JSON.parse(l); } catch (e) { errors.push(at + ': not JSON'); return; }
    if (!batchOf.has(x.id)) { errors.push(`${at}: unknown id ${x.id}`); return; }
    if (batchOf.get(x.id) !== batch) { errors.push(`${at}: ${x.id} belongs to ${batchOf.get(x.id)}`); return; }
    if (!FIELDS.includes(x.field)) { errors.push(`${at}: field ${x.field}`); return; }
    const r = Number(x.rating);
    if (!(r >= 800 && r <= 3500 && r % 100 === 0)) { errors.push(`${at}: rating ${x.rating}`); return; }
    const tags = Array.isArray(x.tags) ? x.tags.map(t => String(t).toLowerCase().trim()).filter(Boolean).slice(0, 3) : [];
    if (!tags.length) { errors.push(`${at}: no tags`); return; }
    if (!got.has(x.id)) got.set(x.id, []);
    got.get(x.id).push({ field: x.field, tags, rating: r, why: String(x.why || '').slice(0, 300), read: String(x.read || '') });
  });
}
const FPATH = path.join(ROOT, 'tools/problemset/codex/fields.jsonl'), fixes = new Map();
if (fs.existsSync(FPATH)) fs.readFileSync(FPATH, 'utf8').split('\n').forEach((l, i) => {
  if (!l.trim()) return;
  let x; try { x = JSON.parse(l); } catch (e) { errors.push(`fields.jsonl:${i + 1}: not JSON`); return; }
  if (!batchOf.has(x.id)) errors.push(`fields.jsonl:${i + 1}: unknown id ${x.id}`);
  else if (!FIELDS.includes(x.field)) errors.push(`fields.jsonl:${i + 1}: field ${x.field}`);
  else fixes.set(x.id, x.field);
});
console.log(`${got.size} / ${batchOf.size} archive problems rated by Codex; ${fixes.size} fields corrected by review`);
if (errors.length) { console.error(errors.length + ' refused line(s); nothing written:\n' + errors.slice(0, 200).join('\n')); process.exit(1); }
if (check) process.exit(0);
for (const [id, runs] of got) {
  const rs = runs.map(r => r.rating).sort((a, b) => a - b), med = Math.round(rs[Math.floor((rs.length - 1) / 2)] / 100) * 100, last = runs[runs.length - 1];
  const prev = R.items[id]?.prev || (R.items[id] && R.items[id].by !== 'codex' ? { field: R.items[id].field, tags: R.items[id].tags, rating: R.items[id].rating, src: R.items[id].src, model: R.model } : undefined);
  R.items[id] = { field: last.field, tags: last.tags, rating: med, why: last.why, src: last.read.startsWith('paper') ? 'paper' : 'title', by: 'codex', ...(prev ? { prev } : {}) };
}
for (const [id, field] of fixes) if (R.items[id]) R.items[id].field = field;
R.items = Object.fromEntries(Object.entries(R.items).sort());
fs.writeFileSync(RPATH, JSON.stringify(R, null, 0).replace(/\},"/g, '},\n"'));
console.log('merged into tools/problemset/ratings.json; next: node tools/problemset/build.cjs');
