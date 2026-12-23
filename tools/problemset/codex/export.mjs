#!/usr/bin/env node
/* Archive difficulty by Codex, step 1 of 2: every problem of the rated list (#/problems, tools/problemset/list.cjs) as
   batches Codex rates by reading the paper itself (no model API).

     node tools/problemset/codex/export.mjs [--size 150] [--check]

   tools/problemset/codex/batches/batch-NN.jsonl  one problem a line: id, contest, contest_name, year, code, title,
                                                  paper (PDF URL, English if there is one), paper_ko, solution, whole
                                                  (the paper holds several problems: rate only this one), current
                                                  ({field, tags, rating, src} from the first, model-made pass)
   tools/problemset/codex/batches/manifest.json
   Codex writes tools/problemset/codex/results/<batch>.jsonl; import.mjs merges them into tools/problemset/ratings.json. */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..', '..');
const L = require(path.join(ROOT, 'tools/problemset/list.cjs'));
global.window = {};
for (const f of fs.readdirSync(path.join(ROOT, 'catalogue'))) if (f.startsWith('theory-')) eval(fs.readFileSync(path.join(ROOT, 'catalogue', f), 'utf8'));
const args = process.argv.slice(2), check = args.includes('--check');
const size = Math.max(50, Math.min(300, Number(args[args.indexOf('--size') + 1]) || 150));
const ratings = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/problemset/ratings.json'), 'utf8')).items;
const PDF_BASE = 'https://haslalab-pdf.haslalab.workers.dev/pdf/';
const url = f => { f = typeof f === 'string' ? f : f && (f.en || Object.values(f)[0]); if (!f) return ''; return /^https?:/.test(f) ? f : /^pdfx\//.test(f) ? PDF_BASE + f.replace(/^pdfx\/(?:([a-z]+)\/)?/, (m, d) => 'l/' + (d ? d + '/' : '')) : PDF_BASE + f; };
const problems = L.list(window.THEORY);
const compare = (a, b) => a.contest.localeCompare(b.contest) || String(a.year).localeCompare(String(b.year)) || a.code.localeCompare(b.code, 'en', { numeric: true });
function toRow(p) {
  const F = p.f || {}, record = p.parentId ? undefined : ratings[p.id], r = record?.prev || record;
  const row = { id: p.id, contest: p.c, contest_name: L.NAMES?.[p.c] || L.ABBR[p.c], year: +p.y || p.y, code: p.code, title: p.title.replace(/\s+/g, ' ').trim(),
    paper: url(F.papers?.en || F.paper || p.paper), paper_ko: url(F.ko?.paper), solution: url(F.sol), whole: !!p.whole,
    current: r ? { field: r.field, tags: r.tags, rating: r.rating, src: r.src } : null };
  if (p.parentId) {
    row.booklet = p.parentId;
    row.problem_number = p.question.number;
    if (p.question.pages) row.paper_pages = p.question.pages;
    if (p.question.solutionPage) row.solution_page = p.question.solutionPage;
    if (p.question.divisions) row.divisions = p.question.divisions;
  }
  return row;
}
const rows = problems.filter(p => !p.parentId && ratings[p.id]).map(toRow).sort(compare);
const dir = path.join(ROOT, 'tools/problemset/codex/batches'), files = new Map(), manifest = { note: 'node tools/problemset/codex/export.mjs', batches: [] };
function addBatch(number, part) {
  const name = 'batch-' + String(number).padStart(2, '0');
  if (files.has(name + '.jsonl')) throw new Error(`Archive batch number already in use: ${name}`);
  files.set(name + '.jsonl', part.map(r => JSON.stringify(r)).join('\n') + '\n');
  manifest.batches.push({ name, n: part.length, contests: [...new Set(part.map(r => r.contest))] });
}
/* A problem keeps the batch it was first given, so ratings already done still match their batch when a contest is added:
   only problems in no batch yet go into new batches, numbered after the last one. */
const placed = new Map();
if (fs.existsSync(dir)) for (const f of fs.readdirSync(dir)) {
  const m = /^batch-(\d+)\.jsonl$/.exec(f); if (!m) continue;
  for (const line of fs.readFileSync(path.join(dir, f), 'utf8').split('\n')) { if (!line.trim()) continue; const r = JSON.parse(line); if (!r.booklet) placed.set(r.id, +m[1]); }
}
const kept = new Map(), fresh = [];
for (const r of rows) { const n = placed.get(r.id); if (n) { if (!kept.has(n)) kept.set(n, []); kept.get(n).push(r); } else fresh.push(r); }
for (const [n, part] of [...kept].sort(([a], [b]) => a - b)) addBatch(n, part);
const bookletNumbers = problems.filter(p => p.parentId).map(p => +p.batch || 0);
let next = Math.max(0, ...placed.values(), ...bookletNumbers) + 1;
for (let i = 0; i < fresh.length; i += size) addBatch(next++, fresh.slice(i, i + size));

// Numbering for existing results stays independent of the booklet assignments.
const split = new Map();
for (const p of problems) {
  if (!p.parentId) continue;
  if (!split.has(p.batch)) split.set(p.batch, []);
  split.get(p.batch).push(toRow(p));
}
for (const [number, part] of [...split].sort(([a], [b]) => a - b)) addBatch(number, part.sort(compare));
files.set('manifest.json', JSON.stringify(manifest, null, 1) + '\n');
let stale = false;
for (const [f, t] of files) { const p = path.join(dir, f); if (!fs.existsSync(p) || fs.readFileSync(p, 'utf8') !== t) { stale = true; if (!check) { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(p, t); } } }
if (check) { if (stale) { console.error('archive rating batches out of date: node tools/problemset/codex/export.mjs'); process.exit(1); } console.log('archive rating batches up to date'); }
else console.log(`${problems.filter(p => p.parentId).length + rows.length} entries in ${manifest.batches.length} batches`);
