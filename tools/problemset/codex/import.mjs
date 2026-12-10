#!/usr/bin/env node
/* Archive difficulty by Codex, step 2 of 2: check tools/problemset/codex/results/batch-NN*.jsonl and merge them into
   tools/problemset/ratings.json (then node tools/problemset/build.cjs).

     node tools/problemset/codex/import.mjs [--check]

   A line: {"id","field","tags":[1-3],"rating":800-3500 (multiple of 100),"why","read":"paper"|"paper+solution"|"title"}.
   Refused: unknown id, id of another batch, field not in the list, rating out of range, no tags. Any refused line stops
   the import. A problem with several runs gets the median rating. Merged items keep the first pass under "prev".

   Then the recalibration steps of tools/problemset/codex/recalibration/manifest.json are applied in order (README.md
   there): per-contest (and per-era) offsets fitted from blind cross-contest comparisons, then per-problem ratings. The
   Codex median stays under "base" and the steps that changed a problem under "recal". */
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
console.log(`${got.size} / ${batchOf.size} archive problems rated by Codex`);
/* recalibration steps (append-only manifest) */
const cdir = path.join(ROOT, 'tools/problemset/codex/recalibration'), steps = [];
const infoOf = new Map();
for (const f of fs.readdirSync(bdir).filter(f => /^batch-\d+\.jsonl$/.test(f)))
  for (const l of fs.readFileSync(path.join(bdir, f), 'utf8').split('\n').filter(Boolean)) { const x = JSON.parse(l); infoOf.set(x.id, { contest: x.contest, year: parseInt(x.year, 10) }); }
if (fs.existsSync(path.join(cdir, 'manifest.json'))) {
  const contests = new Set([...infoOf.values()].map(x => x.contest)), seen = new Set();
  for (const s of JSON.parse(fs.readFileSync(path.join(cdir, 'manifest.json'), 'utf8')).steps || []) {
    const at = `recalibration/${s.file}`;
    if (!s.name || seen.has(s.name) || !fs.existsSync(path.join(cdir, s.file || '-'))) { errors.push(`${at}: missing file or duplicate name ${s.name}`); continue; }
    seen.add(s.name);
    const x = JSON.parse(fs.readFileSync(path.join(cdir, s.file), 'utf8'));
    for (const o of x.offsets || []) {
      if (!contests.has(o.contest)) errors.push(`${at}: unknown contest ${o.contest}`);
      if (!Number.isInteger(o.add) || o.add % 100) errors.push(`${at}: ${o.contest} add ${o.add} is not a multiple of 100`);
      if (o.years && !(Array.isArray(o.years) && o.years.length === 2 && o.years.every(Number.isInteger))) errors.push(`${at}: ${o.contest} years`);
    }
    for (const [id, r] of Object.entries(x.set || {})) {
      if (!infoOf.has(id)) errors.push(`${at}: unknown id ${id}`);
      if (!(r >= 800 && r <= 3500 && r % 100 === 0)) errors.push(`${at}: ${id} rating ${r}`);
    }
    if (!Number.isInteger(x.max_batch)) errors.push(`${at}: max_batch (the last batch rated on the old scale) missing`);
    steps.push({ name: s.name, maxBatch: x.max_batch, offsets: x.offsets || [], set: x.set || {} });
  }
}
const recal = (id, base) => {
  const info = infoOf.get(id) || {}; let r = base; const applied = [];
  const bn = parseInt(String(batchOf.get(id) || '').replace('batch-', ''), 10);
  for (const s of steps) {
    if (!(bn <= s.maxBatch)) continue;   /* batches rated after the step already use the new scale */
    let t = r;
    for (const o of s.offsets) if (o.contest === info.contest && (!o.years || (info.year >= o.years[0] && info.year <= o.years[1]))) { t += o.add; break; }
    if (s.set[id] != null) t = s.set[id];
    t = Math.min(3500, Math.max(800, Math.round(t / 100) * 100));
    if (t !== r) { applied.push(s.name); r = t; }
  }
  return { rating: r, applied };
};
if (errors.length) { console.error(errors.length + ' refused line(s); nothing written:\n' + errors.slice(0, 200).join('\n')); process.exit(1); }
if (check) process.exit(0);
for (const [id, runs] of got) {
  const rs = runs.map(r => r.rating).sort((a, b) => a - b), med = Math.round(rs[Math.floor((rs.length - 1) / 2)] / 100) * 100, last = runs[runs.length - 1];
  const prev = R.items[id]?.prev || (R.items[id] && R.items[id].by !== 'codex' ? { field: R.items[id].field, tags: R.items[id].tags, rating: R.items[id].rating, src: R.items[id].src, model: R.model } : undefined);
  const rc = recal(id, med);
  R.items[id] = { field: last.field, tags: last.tags, rating: rc.rating, why: last.why, src: last.read.startsWith('paper') ? 'paper' : 'title', by: 'codex', ...(rc.applied.length ? { base: med, recal: rc.applied } : {}), ...(prev ? { prev } : {}) };
}
R.items = Object.fromEntries(Object.entries(R.items).sort());
fs.writeFileSync(RPATH, JSON.stringify(R, null, 0).replace(/\},"/g, '},\n"'));
console.log('merged into tools/problemset/ratings.json; next: node tools/problemset/build.cjs');
