#!/usr/bin/env node
/* Papers that hold several problems, split by the archive text (tools/archive-text/results: one line a paper, its problems
   with the pages they sit on) → tools/problemset/text-questions.json, in booklet-questions.json's form. list.cjs adds a
   question row for each (`<code>-Q<n>`) so each problem gets its own rating; booklet-questions.json wins where both have
   a paper. Rating batches start at 201, 150 questions each (export.mjs writes them).
   --from N starts the batches of new papers at N (or after the last batch ≥ N), e.g. --from 301 so that sessions working
   in parallel do not take the same numbers.
   Run: node tools/problemset/text-questions.mjs [--from N] [--check] */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, '../..');
const RES = path.join(ROOT, 'tools/archive-text/results'), OUT = path.join(HERE, 'text-questions.json');
const BOOKLETS = JSON.parse(fs.readFileSync(path.join(HERE, 'booklet-questions.json'), 'utf8'));
/* astronomy olympiads keep their own hand-picked list (astro-questions.json, list.cjs ASTRO): not split here */
const { ASTRO } = createRequire(import.meta.url)('./list.cjs');
const PDF_BASE = 'https://haslalab-pdf.haslalab.workers.dev/pdf/';
const papers = new Map();
for (const f of fs.readdirSync(RES).filter(f => f.endsWith('.jsonl') && f !== 'pilot.jsonl').sort())
  for (const line of fs.readFileSync(path.join(RES, f), 'utf8').split('\n')) {
    if (!line.trim()) continue;
    const r = JSON.parse(line), probs = r.problems || [];
    if (probs.length < 2 || BOOKLETS[r.id] || ASTRO.has(r.contest) || papers.has(r.id)) continue;
    const seen = new Set(), questions = [];
    for (const p of probs) {
      const n = String(p.n ?? '').trim();
      if (!/^[0-9A-Za-z.]{1,8}$/.test(n) || seen.has(n)) { questions.length = 0; break; }   /* unclear numbering: leave the paper whole */
      seen.add(n);
      const pages = (p.spans || []).map(s => s.page).filter(Number.isInteger);
      questions.push({ number: /^\d+$/.test(n) ? +n : n, ...(pages.length ? { pages: [Math.min(...pages), Math.max(...pages)] } : {}) });
    }
    if (!questions.length) continue;
    const paper = String(r.paper || '');
    papers.set(r.id, { paper: paper.startsWith(PDF_BASE) ? paper.slice(PDF_BASE.length) : paper, questions });
  }
/* a paper keeps the batch it was given (Codex may be rating it); new papers fill new batches after the last one */
const prev = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {};
const ids = [...papers.keys()].sort(), out = {};
const fromArg = process.argv.indexOf('--from'), FROM = fromArg > 0 ? Number(process.argv[fromArg + 1]) : 0;
let batch = FROM ? Math.max(FROM - 1, ...Object.values(prev).map(e => e.batch | 0).filter(b => b >= FROM)) : Math.max(200, ...Object.values(prev).map(e => e.batch | 0)), inBatch = 150;
for (const id of ids) if (prev[id]?.batch) { const e = papers.get(id); out[id] = { paper: e.paper, batch: prev[id].batch, questions: e.questions }; }
for (const id of ids) {
  if (out[id]) continue;
  const e = papers.get(id);
  if (inBatch + e.questions.length > 150) { batch++; inBatch = 0; }
  out[id] = { paper: e.paper, batch, questions: e.questions };
  inBatch += e.questions.length;
}
const order = Object.keys(out).sort(), sorted = Object.fromEntries(order.map(id => [id, out[id]]));
const body = JSON.stringify(sorted, null, 1) + '\n';
if (process.argv.includes('--check')) {
  if (!fs.existsSync(OUT) || fs.readFileSync(OUT, 'utf8') !== body) { console.error('text-questions.json out of date: node tools/problemset/text-questions.mjs'); process.exit(1); }
  console.log('text questions ok', ids.length);
} else { fs.writeFileSync(OUT, body); console.log(ids.length, 'papers,', ids.reduce((n, id) => n + out[id].questions.length, 0), 'questions, last batch ' + batch); }
