#!/usr/bin/env node
/* Splits the archive problem list (tools/problemset/codex/batches/*.jsonl, ~2,321 problems) into archive-text work
   batches, in the order the work should be done:

     p1-NNN  papers with no English version (TST and national olympiads: vntst, rupho, jpho, vpho, polpho, kphe, …)
     p2-NNN  papers with English but no Korean version (IPhO, APhO, BPhO, F=ma, …)
     p3-NNN  everything else (both languages exist as PDFs; the text still has to be made)

   Every batch asks for the original text + English + Korean. Problems that share one paper PDF stay together.
   Batches are about --size problems (default 8; a "day" paper such as VNTST_2021_Q1-5.pdf counts as 5).
   The pilot ids go to batches/pilot.jsonl and are left out of the generated batches.

   node tools/archive-text/make-batches.mjs [--size 8] */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {physicsCompetitions} from '../seo/archive.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../..');
const size = Number(process.argv[process.argv.indexOf('--size') + 1]) || 8;
const OUT = path.join(HERE, 'batches');

const archive = new Map();
for (const c of physicsCompetitions()) for (const y of c.years) for (const p of y.papers)
  archive.set(`${c.key}-${y.year}-${p.key}`, {papers: p.paper || {}, original: p.original || null});

const items = [];
const dir = path.join(ROOT, 'tools/problemset/codex/batches');
for (const f of fs.readdirSync(dir).filter(f => /\.jsonl$/.test(f)).sort())
  for (const l of fs.readFileSync(path.join(dir, f), 'utf8').split('\n')) if (l.trim()) items.push(JSON.parse(l));

// Pilot: three VNTST day papers (Vietnamese) and one English IPhO problem without Korean.
const pilot = new Set(['vntst-2019-T1', 'vntst-2021-T1', 'vntst-2022-T1', 'ipho-1999-T1']);

const langOfUrl = u => (u.match(/_([A-Z]{2})\.pdf$/) || [])[1]?.toLowerCase() || null;
function line(x) {
  const a = archive.get(x.id);
  const papers = {...(a?.papers || {})};
  if (x.paper && !Object.values(papers).includes(x.paper)) papers[langOfUrl(x.paper) || a?.original || 'en'] = x.paper;
  if (x.paper_ko && !papers.ko) papers.ko = x.paper_ko;
  // The source is the original-language paper when there is one, else the English, else whatever exists.
  const original = a?.original || langOfUrl(x.paper) || null;
  const paper = x.paper || papers[original] || papers.en || x.paper_ko || Object.values(papers)[0] || '';
  const paperLang = Object.entries(papers).find(([, u]) => u === paper)?.[0] || original || 'en';
  const range = paper.match(/_Q(\d+)-(\d+)\.pdf$/);
  const refs = Object.fromEntries(Object.entries(papers).filter(([, u]) => u !== paper));
  const has = Object.keys(papers);
  return {
    id: x.id, contest: x.contest, contest_name: x.contest_name, year: x.year, code: x.code, title: x.title,
    paper, paper_language: paperLang, original_language: original || paperLang,
    ...(Object.keys(refs).length ? {refs} : {}),
    need: [...new Set([paperLang, 'en', 'ko'])],
    whole: !!x.whole,
    ...(range ? {expected_problems: Number(range[2]) - Number(range[1]) + 1} : {}),
    field: x.current?.field || null,
    phase: !has.includes('en') ? 1 : !has.includes('ko') ? 2 : 3,
  };
}

fs.mkdirSync(OUT, {recursive: true});
fs.writeFileSync(path.join(OUT, 'pilot.jsonl'), items.filter(x => pilot.has(x.id)).map(line).map(({phase, ...x}) => JSON.stringify(x)).join('\n') + '\n');
// JEE papers (jeem, jeea) have their own batches (jee.py: physics section only, jee-NNN).
const lines = items.filter(x => !pilot.has(x.id) && !['jeem', 'jeea'].includes(x.contest)).map(line).filter(x => x.paper);
const skipped = items.filter(x => !pilot.has(x.id)).length - lines.length;
const key = x => [x.contest, String(x.year).padStart(4, '0'), x.paper].join('/');
lines.sort((a, b) => a.phase - b.phase || key(a).localeCompare(key(b)) || a.code.localeCompare(b.code, 'en', {numeric: true}));

for (const f of fs.readdirSync(OUT).filter(f => /^p\d-\d{3}\.jsonl$/.test(f))) fs.unlinkSync(path.join(OUT, f));
const summary = {};
for (const phase of [1, 2, 3]) {
  const rows = lines.filter(x => x.phase === phase);
  // Group by paper so one PDF is never split across batches.
  const groups = [];
  for (const x of rows) {
    const last = groups.at(-1);
    if (last && last.paper === x.paper) last.rows.push(x); else groups.push({paper: x.paper, contest: x.contest, rows: [x]});
  }
  const batches = [];
  let cur = [], weight = 0;
  for (const g of groups) {
    const w = g.rows.reduce((s, x) => s + (x.expected_problems || 1), 0);
    if (cur.length && weight + w > size) { batches.push(cur); cur = []; weight = 0; }
    cur.push(...g.rows); weight += w;
  }
  if (cur.length) batches.push(cur);
  batches.forEach((b, i) => fs.writeFileSync(path.join(OUT, `p${phase}-${String(i + 1).padStart(3, '0')}.jsonl`),
    b.map(({phase, ...x}) => JSON.stringify(x)).join('\n') + '\n'));
  summary[`p${phase}`] = {batches: batches.length, archive_problems: rows.length, papers: groups.length,
    estimated_problems: rows.reduce((s, x) => s + (x.expected_problems || 1), 0)};
}
console.log(JSON.stringify({pilot: pilot.size, skipped_without_pdf: skipped, size, ...summary}, null, 1));
