#!/usr/bin/env node
/* Problem translation by Codex, step 1 of 2: write the daily problems' texts as batches (about 40,000 source
   characters each; the same batches for every language).

     node tools/i18n/problem-tr/export.mjs [--check]

   tools/i18n/problem-tr/batches/batch-NN.jsonl   one line a text: k (key), id (problem), role, from (ko|en), text
   tools/i18n/problem-tr/batches/manifest.json   batches, their keys and a digest
   Codex writes tools/i18n/problem-tr/results/<lang>/batch-NN.jsonl ({"k","t"} a line); import.mjs builds the files the
   page reads (practice/tr/<lang>/<0-f>.json). --check: exit 1 if the batches on disk are out of date. */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { root, items } = require('./segments.cjs');
const check = process.argv.includes('--check'), dir = path.join(root, 'tools/i18n/problem-tr/batches'), MAX = 40000;
const list = items(), batches = [];
let cur = [], size = 0;
for (const it of list) {
  const n = it.segs.reduce((a, s) => a + s.text.length, 0);
  if (cur.length && size + n > MAX) { batches.push(cur); cur = []; size = 0; }
  cur.push(it); size += n;
}
if (cur.length) batches.push(cur);
const files = new Map(), manifest = { note: 'node tools/i18n/problem-tr/export.mjs', batches: [] }, seen = new Set();
batches.forEach((b, i) => {
  const name = 'batch-' + String(i + 1).padStart(2, '0'), lines = [];
  for (const it of b) for (const s of it.segs) { if (seen.has(s.k)) continue; seen.add(s.k); lines.push(JSON.stringify({ k: s.k, id: it.id, role: s.role, from: it.from, ...(it.orig ? { original: it.orig.url, original_lang: it.orig.lang, ...(it.orig.text ? { original_text: it.orig.text } : {}) } : {}), text: s.text })); }
  const text = lines.join('\n') + '\n';
  files.set(name + '.jsonl', text);
  manifest.batches.push({ name, n: lines.length, ko: b.filter(x => x.from === 'ko').length, en: b.filter(x => x.from === 'en').length,
    chars: b.reduce((a, it) => a + it.segs.reduce((x, s) => x + s.text.length, 0), 0), digest: crypto.createHash('sha256').update(text).digest('hex').slice(0, 12) });
});
files.set('manifest.json', JSON.stringify(manifest, null, 1) + '\n');
let stale = false;
for (const [f, t] of files) { const p = path.join(dir, f); if (!fs.existsSync(p) || fs.readFileSync(p, 'utf8') !== t) { stale = true; if (!check) { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(p, t); } } }
if (check) { if (stale) { console.error('problem translation batches out of date: run node tools/i18n/problem-tr/export.mjs'); process.exit(1); } console.log('problem translation batches up to date'); }
else console.log(`${seen.size} texts in ${batches.length} batches`);
