#!/usr/bin/env node
/* Prints the exam items of a batch as text: node tools/exam-sol/show.mjs e-01
   Figures are practice/fig/<file> (webp); the official paper is the item's pdf. */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, '../..');
const ids = fs.readFileSync(path.join(HERE, 'batches', process.argv[2] + '.txt'), 'utf8').split('\n').filter(Boolean);
const dataDir = path.join(ROOT, 'practice/data');
const byId = new Map(fs.readdirSync(dataDir).flatMap(f => JSON.parse(fs.readFileSync(path.join(dataDir, f), 'utf8')).items.map(i => [i.id, i])));
const txt = bs => bs.map(b => b.p ? b.p.map(x => x.m !== undefined ? `$${x.m}$` : x.t).join('') : b.mb !== undefined ? `$$${b.mb}$$` : b.f ? `[figure practice/fig/${b.f}${b.alt ? ' — ' + b.alt : ''}]` : '').join('\n');
for (const id of ids) {
  const i = byId.get(id);
  console.log(`=== ${id}\n${i.src} (${i.by}) · unit ${i.u} · paper ${i.pdf}\n${txt(i.b)}`);
  for (const c of i.ch) console.log(`${'①②③④⑤'[c.n - 1]} ${txt(c.c).trim() || '[choice is a picture: see the paper]'}`);
  console.log(`answer key: ${'①②③④⑤'[i.a - 1]}\n`);
}
