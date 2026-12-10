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
const list = items();
/* Keep the batches stable: a text already in a batch on disk stays there (its key is a hash of the text, so a changed
   text gets a new key), new texts go into new batches after the last one, and keys no longer exported are listed in
   the manifest's "retired" so import.mjs drops old translations of them instead of refusing them. Renumbering would
   orphan every result line written against the old batches. */
const oldBatch = new Map(), oldOrder = new Map();
let oldManifest = {};
try { oldManifest = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8')); } catch {}
if (fs.existsSync(dir)) for (const f of fs.readdirSync(dir).filter(f => /^batch-\d+\.jsonl$/.test(f)).sort()) {
  fs.readFileSync(path.join(dir, f), 'utf8').split('\n').filter(Boolean).forEach((l, i) => {
    const k = JSON.parse(l).k; oldBatch.set(k, f.replace('.jsonl', '')); oldOrder.set(k, i);
  });
}
const lineOf = (it, s) => JSON.stringify({ k: s.k, id: it.id, role: s.role, from: it.from, ...(it.orig ? { original: it.orig.url, original_lang: it.orig.lang, ...(it.orig.text ? { original_text: it.orig.text } : {}) } : {}), text: s.text });
const kept = new Map(), fresh = [], seen = new Set();
for (const it of list) for (const s of it.segs) {
  if (seen.has(s.k)) continue; seen.add(s.k);
  const b = oldBatch.get(s.k), row = { it, s };
  if (b) { if (!kept.has(b)) kept.set(b, []); kept.get(b).push(row); } else fresh.push(row);
}
for (const rows of kept.values()) rows.sort((a, b) => oldOrder.get(a.s.k) - oldOrder.get(b.s.k));
const num = n => 'batch-' + String(n).padStart(2, '0');
let next = Math.max(0, ...[...oldBatch.values()].map(b => +b.slice(6))) + 1, cur = [], size = 0;
const batches = new Map([...kept].sort((a, b) => a[0].localeCompare(b[0], 'en', { numeric: true })));
for (const row of fresh) {
  const n = row.s.text.length;
  if (cur.length && size + n > MAX) { batches.set(num(next++), cur); cur = []; size = 0; }
  cur.push(row); size += n;
}
if (cur.length) batches.set(num(next++), cur);
const retired = [...new Set([...(oldManifest.retired || []), ...[...oldBatch.keys()].filter(k => !seen.has(k))])]
  .filter(k => !seen.has(k)).sort();
const files = new Map(), manifest = { note: 'node tools/i18n/problem-tr/export.mjs', batches: [], retired };
for (const [name, rows] of batches) {
  const text = rows.map(r => lineOf(r.it, r.s)).join('\n') + '\n', ids = its => new Set(rows.filter(r => r.it.from === its).map(r => r.it.id)).size;
  files.set(name + '.jsonl', text);
  manifest.batches.push({ name, n: rows.length, ko: ids('ko'), en: ids('en'),
    chars: rows.reduce((a, r) => a + r.s.text.length, 0), digest: crypto.createHash('sha256').update(text).digest('hex').slice(0, 12) });
}
/* a batch whose texts are all gone is removed */
if (fs.existsSync(dir)) for (const f of fs.readdirSync(dir).filter(f => /^batch-\d+\.jsonl$/.test(f))) if (!files.has(f)) files.set(f, null);
files.set('manifest.json', JSON.stringify(manifest, null, 1) + '\n');
let stale = false;
for (const [f, t] of files) {
  const p = path.join(dir, f);
  if (t === null) { stale = true; if (!check) fs.rmSync(p); continue; }
  if (!fs.existsSync(p) || fs.readFileSync(p, 'utf8') !== t) { stale = true; if (!check) { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(p, t); } }
}
if (check) { if (stale) { console.error('problem translation batches out of date: run node tools/i18n/problem-tr/export.mjs'); process.exit(1); } console.log('problem translation batches up to date'); }
else console.log(`${seen.size} texts in ${batches.size} batches (${fresh.length} new, ${retired.length} retired keys)`);
