#!/usr/bin/env node
/* Problem translation by Codex, step 2 of 2: check Codex's results and write the files the page reads.

     node tools/i18n/problem-tr/import.mjs [--check]

   Reads tools/i18n/problem-tr/results/<lang>/batch-NN*.jsonl ({"k": key, "t": translation} a line). A line is refused
   when the key is not in that batch, the language is the text's own, the translation is empty, or its math is not the
   source's math ($…$ and $$…$$ spans, the same and in the same order: the server's keepsMath rule). Any refused line
   stops the import (nothing is written) and is listed. Otherwise writes practice/tr/<lang>/<0-f>.json ({key: text},
   sharded by the key's first hex digit) and practice/tr/index.json ({lang: count}); practice.js looks there before it
   asks /api/learn/translate. Keys no longer in the batches (a problem changed) are dropped.
   --check: report only. */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { root, LANGS, EN_EXAM } = require('./segments.cjs');
const check = process.argv.includes('--check');
const bdir = path.join(root, 'tools/i18n/problem-tr/batches'), rdir = path.join(root, 'tools/i18n/problem-tr/results'), out = path.join(root, 'practice/tr');
const spans = t => String(t).match(/\$\$[\s\S]+?\$\$|\$[^$\n]+?\$/g) || [];
const sameMath = (a, b) => { const x = spans(a), y = spans(b); return x.length === y.length && x.every((s, i) => s === y[i]); };
const src = new Map(), batchOf = new Map();
let retired = new Set();
try { retired = new Set(JSON.parse(fs.readFileSync(path.join(bdir, 'manifest.json'), 'utf8')).retired || []); } catch {}
for (const f of fs.readdirSync(bdir).filter(f => /^batch-\d+\.jsonl$/.test(f))) {
  const name = f.replace('.jsonl', '');
  for (const l of fs.readFileSync(path.join(bdir, f), 'utf8').split('\n').filter(Boolean)) { const x = JSON.parse(l); src.set(x.k, x); batchOf.set(x.k, name); }
}
const errors = [], tr = {};
if (fs.existsSync(rdir)) for (const lang of fs.readdirSync(rdir).sort()) {
  const d = path.join(rdir, lang);
  if (!fs.statSync(d).isDirectory()) continue;
  if (!LANGS.includes(lang)) { errors.push(`${lang}/: not a site language (${LANGS.join(', ')})`); continue; }
  tr[lang] = new Map();
  for (const f of fs.readdirSync(d).filter(f => /^batch-\d+.*\.jsonl$/.test(f)).sort()) {
    const batch = f.match(/^batch-\d+/)[0];
    fs.readFileSync(path.join(d, f), 'utf8').split('\n').forEach((l, i) => {
      if (!l.trim()) return;
      const at = `${lang}/${f}:${i + 1}`;
      let x; try { x = JSON.parse(l); } catch (e) { errors.push(`${at}: not JSON`); return; }
      const s = src.get(x?.k);
      if (!s && retired.has(x?.k)) return; // the text changed or left the problem set: its old translation is dropped
      if (!s) { errors.push(`${at}: unknown key ${x?.k}`); return; }
      if (batchOf.get(x.k) !== batch) { errors.push(`${at}: key ${x.k} belongs to ${batchOf.get(x.k)}`); return; }
      if (s.from === lang) { errors.push(`${at}: ${x.k} is already ${lang}`); return; }
      if (typeof x.t !== 'string' || !x.t.trim()) { errors.push(`${at}: empty translation`); return; }
      if (!sameMath(s.text, x.t)) { errors.push(`${at}: math differs from the source (${x.k})`); return; }
      tr[lang].set(x.k, x.t);
    });
  }
}
const need = lang => [...src.values()].filter(s => s.from !== lang && (lang === 'ko' || !EN_EXAM.test(s.id || ''))).length;   /* AP and JEE stay English */
for (const [lang, m] of Object.entries(tr)) console.log(`${lang}: ${m.size} / ${need(lang)} texts`);
if (errors.length) { console.error(errors.length + ' refused line(s); nothing written:\n' + errors.slice(0, 200).join('\n')); process.exit(1); }
if (check) process.exit(0);
const index = {};
for (const [lang, m] of Object.entries(tr)) {
  if (!m.size) continue;
  const shards = {};
  for (const [k, t] of [...m].sort()) (shards[k[0]] ||= {})[k] = t;
  fs.rmSync(path.join(out, lang), { recursive: true, force: true });
  fs.mkdirSync(path.join(out, lang), { recursive: true });
  for (const [h, o] of Object.entries(shards)) fs.writeFileSync(path.join(out, lang, h + '.json'), JSON.stringify(o) + '\n');
  index[lang] = m.size;
}
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, 'index.json'), JSON.stringify(index) + '\n');
console.log('wrote practice/tr/', index);
