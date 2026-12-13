#!/usr/bin/env node
/* Checks archive-solution result files (format archive-sol-v1): the archive-text checks (languages, identical math in
   every language, KaTeX, figures under tools/archive-sol/figures, page boxes) on the solution PDF, with the problem
   numbers of the paper's text record (the batch line's `numbers`).
   node tools/archive-sol/check.mjs --check [results/<batch>.jsonl ...] */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {batchIndex, checkRecord} from '../archive-text/check.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const argv = process.argv.slice(2);
if (!argv.includes('--check')) { console.error('Usage: node tools/archive-sol/check.mjs --check [files]'); process.exit(2); }
let files = argv.filter(a => a !== '--check');
const RES = path.join(HERE, 'results');
if (!files.length) files = fs.readdirSync(RES).filter(f => f.endsWith('.jsonl')).sort().map(f => path.join(RES, f));
const index = batchIndex(path.join(HERE, 'batches'));
let bad = 0, recs = 0, probs = 0;
for (const f of files) {
  const batch = path.basename(f).split('.')[0].replace(/-b$/, ''), seen = new Set();   /* <batch>-b.jsonl: a second file for the same batch */
  fs.readFileSync(f, 'utf8').split('\n').forEach((l, i) => {
    if (!l.trim()) return;
    let rec; try { rec = JSON.parse(l); } catch { console.log(`ERROR ${batch}:${i + 1}: not JSON`); bad++; return; }
    const want = index.get(rec.id);
    const errs = [];
    if (!want) errs.push(`${rec.id}: not in any batch`); else if (want.batch !== batch) errs.push(`${rec.id}: belongs to ${want.batch}`);
    if (seen.has(rec.id)) errs.push(`${rec.id}: appears twice`); seen.add(rec.id);
    const r = checkRecord(rec, want, {root: HERE, format: 'archive-sol-v1'});
    errs.push(...r.errors); recs++; probs += r.problems;
    console.log(`${rec.id}: ${r.problems} problems, ${r.figures} figures, ${r.math} math spans, ${rec.languages?.join('+')}, ${rec.status}`);
    for (const w of r.warnings) console.log(`warning ${w}`);
    for (const e of errs) console.log(`ERROR ${e}`);
    bad += errs.length;
  });
  const missing = [...index.values()].filter(x => x.batch === batch && !seen.has(x.id)).map(x => x.id);
  if (missing.length) console.log(`${batch}: not done yet (${missing.length}): ${missing.join(' ')}`);
}
console.log(`${files.length} files, ${recs} papers, ${probs} problems, ${bad} errors`);
process.exit(bad ? 1 : 0);
