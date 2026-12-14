#!/usr/bin/env node
/* Checks tools/archive-sol/authored/*.jsonl (AUTHORED.md): each line names a record and problem in results/, has a
   known mode, and gives every block in every language of that record. Exit 1 on any error. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
/* ARCHIVE_SOL_RESULTS: another copy of results/ (a checkout of main), when this one is incomplete */
const RES = process.env.ARCHIVE_SOL_RESULTS || path.join(HERE, 'results');
const recs = new Map();
for (const f of fs.readdirSync(RES).filter(f => f.endsWith('.jsonl')).sort())
  for (const line of fs.readFileSync(path.join(RES, f), 'utf8').split('\n')) {
    if (!line.trim()) continue;
    try { const r = JSON.parse(line); if (r?.id) recs.set(r.id, r); } catch {}
  }
const AUTH = path.join(HERE, 'authored');
let lines = 0, errors = 0;
const seen = new Set();
const err = (where, msg) => { errors++; console.error(`${where}: ${msg}`); };
for (const f of fs.existsSync(AUTH) ? fs.readdirSync(AUTH).filter(f => f.endsWith('.jsonl')).sort() : []) {
  fs.readFileSync(path.join(AUTH, f), 'utf8').split('\n').forEach((line, i) => {
    if (!line.trim()) return;
    const where = `${f}:${i + 1}`;
    let a;
    try { a = JSON.parse(line); } catch (e) { return err(where, 'not JSON: ' + e.message); }
    lines++;
    const r = recs.get(a.id);
    if (!r) return err(where, `no record ${a.id}`);
    const p = r.problems?.find(p => String(p.n) === String(a.n));
    if (!p) return err(where, `${a.id} has no problem ${a.n}`);
    const key = a.id + '#' + a.n;
    if (seen.has(key)) err(where, `${key} given twice`);
    seen.add(key);
    if (!['replace', 'append'].includes(a.mode)) err(where, `mode must be replace or append, not ${a.mode}`);
    if (typeof a.reason !== 'string' || !a.reason.trim()) err(where, 'reason missing');
    if (!Array.isArray(a.blocks) || !a.blocks.length) return err(where, 'no blocks');
    const langs = [...new Set([...(r.languages || []), 'en', 'ko'])];
    a.blocks.forEach((b, j) => {
      if (b.points != null) err(where, `block ${j}: points must be null`);
      for (const l of langs)
        if (typeof b.text?.[l] !== 'string' || !b.text[l].trim()) err(where, `block ${j}: no ${l} text`);
      for (const [l, t] of Object.entries(b.text || {}))
        if (((t.match(/\$\$/g) || []).length) % 2) err(where, `block ${j} ${l}: unbalanced $$`);
    });
  });
}
console.log(`authored: ${lines} lines, ${errors} errors`);
process.exit(errors ? 1 : 0);
