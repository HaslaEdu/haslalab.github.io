#!/usr/bin/env node
/* Which archive papers have no English or no Korean version yet (the Codex translation work list):
   docs/codex/paper-language-gaps.csv — competition, year, paper, title, languages present, original, missing.
   node tools/seo/paper-language-gaps.mjs */
import fs from 'node:fs';
import path from 'node:path';
import {physicsCompetitions} from './archive.mjs';
import {root} from './shell.mjs';
const rows = [['competition', 'year', 'paper', 'title', 'has', 'original', 'missing', 'source_pdf']];
const cell = s => /[",\n]/.test(s) ? '"' + String(s).replace(/"/g, '""') + '"' : String(s);
for (const c of physicsCompetitions()) for (const y of c.years) for (const p of y.papers) {
  const L = Object.keys(p.paper || {});
  if (!L.length) continue;
  const miss = ['en', 'ko'].filter(l => !L.includes(l));
  if (!miss.length) continue;
  const src = p.paper[p.original] || p.paper.en || p.paper[L[0]];
  rows.push([c.key, y.year, p.key, p.title?.en || p.title?.ko || '', L.join(' '), p.original || '', miss.join(' '), src]);
}
const out = path.join(root, 'docs/codex/paper-language-gaps.csv');
fs.mkdirSync(path.dirname(out), {recursive: true});
fs.writeFileSync(out, rows.map(r => r.map(cell).join(',')).join('\n') + '\n');
console.log(rows.length - 1, 'papers missing English or Korean →', path.relative(root, out));
