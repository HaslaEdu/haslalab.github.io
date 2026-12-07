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
const rows = L.list(window.THEORY).filter(p => ratings[p.id]).map(p => {
  const F = p.f || {}, r = ratings[p.id].prev || ratings[p.id];   /* the first pass, also after Codex's rating is merged */
  return { id: p.id, contest: p.c, contest_name: L.NAMES?.[p.c] || L.ABBR[p.c], year: +p.y || p.y, code: p.code, title: p.title.replace(/\s+/g, ' ').trim(),
    paper: url(F.papers?.en || F.paper || p.paper), paper_ko: url(F.ko?.paper), solution: url(F.sol), whole: !!p.whole,
    current: { field: r.field, tags: r.tags, rating: r.rating, src: r.src } };
}).sort((a, b) => a.contest.localeCompare(b.contest) || String(a.year).localeCompare(String(b.year)) || a.code.localeCompare(b.code, 'en', { numeric: true }));
const dir = path.join(ROOT, 'tools/problemset/codex/batches'), files = new Map(), manifest = { note: 'node tools/problemset/codex/export.mjs', batches: [] };
for (let i = 0, b = 1; i < rows.length; i += size, b++) {
  const name = 'batch-' + String(b).padStart(2, '0'), part = rows.slice(i, i + size);
  files.set(name + '.jsonl', part.map(r => JSON.stringify(r)).join('\n') + '\n');
  manifest.batches.push({ name, n: part.length, contests: [...new Set(part.map(r => r.contest))] });
}
files.set('manifest.json', JSON.stringify(manifest, null, 1) + '\n');
let stale = false;
for (const [f, t] of files) { const p = path.join(dir, f); if (!fs.existsSync(p) || fs.readFileSync(p, 'utf8') !== t) { stale = true; if (!check) { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(p, t); } } }
if (check) { if (stale) { console.error('archive rating batches out of date: node tools/problemset/codex/export.mjs'); process.exit(1); } console.log('archive rating batches up to date'); }
else console.log(`${rows.length} problems in ${manifest.batches.length} batches`);
