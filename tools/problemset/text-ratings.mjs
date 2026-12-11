#!/usr/bin/env node
/* Starting ratings written by the transcriber of an archive-text paper (tools/archive-text/results: a problem's
   "rating": {rating, field, tags, why}, required for JEE papers) → tools/problemset/ratings.json, one item per question
   under its problem-list id (<paper id>-Q<n>, as text-questions.mjs and list.cjs name it), by "transcriber". A later
   Codex rating (by "codex", tools/problemset/codex/import.mjs) wins and is never overwritten here.
   Then: node tools/problemset/text-questions.mjs && node tools/problemset/build.cjs
   Run: node tools/problemset/text-ratings.mjs [--check] */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, '../..');
const RES = path.join(ROOT, 'tools/archive-text/results'), OUT = path.join(HERE, 'ratings.json');
const R = JSON.parse(fs.readFileSync(OUT, 'utf8'));
const want = new Map();
for (const f of fs.readdirSync(RES).filter(f => f.endsWith('.jsonl')).sort())
  for (const line of fs.readFileSync(path.join(RES, f), 'utf8').split('\n')) {
    if (!line.trim()) continue;
    const r = JSON.parse(line), probs = r.problems || [];
    for (const p of probs) {
      if (!p.rating) continue;
      const id = probs.length > 1 ? `${r.id}-Q${p.n}` : r.id;
      want.set(id, {field: p.rating.field, tags: p.rating.tags, rating: p.rating.rating, why: p.rating.why, src: 'paper', by: 'transcriber'});
    }
  }
let changed = 0, kept = 0;
for (const [id, item] of want) {
  if (R.items[id]?.by === 'codex') { kept++; continue; }
  if (JSON.stringify(R.items[id]) !== JSON.stringify(item)) { changed++; R.items[id] = item; }
}
if (process.argv.includes('--check')) {
  if (changed) { console.error(`${changed} transcriber ratings missing from ratings.json: node tools/problemset/text-ratings.mjs`); process.exit(1); }
  console.log('text ratings ok', want.size);
} else {
  if (changed) fs.writeFileSync(OUT, JSON.stringify(R, null, 0).replace(/\},"/g, '},\n"'));   /* codex/import.mjs's layout */
  console.log(`${want.size} transcriber ratings, ${changed} written, ${kept} kept (Codex)`);
}
