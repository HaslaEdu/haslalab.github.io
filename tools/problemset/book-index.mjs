#!/usr/bin/env node
/* practice/book-index.json: every public textbook question in the problem bank with its rating, for practice's rated
   problem list (the "Textbooks" source: PNS, Guide to Physics Problems, 200 Puzzling Physics Problems, Kalda, …).
   Read from the bank's public search API without a token, so members-only books never land in this file.
   {version, sources:[[source_id, title]], items:[[question_id, source index, number, subject, rating]]}
   The question opens in practice from the bank by its id (bookShow), so only the list lives here.
   Run after a bank import: node tools/problemset/book-index.mjs [--check] */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = path.join(ROOT, 'practice/book-index.json');
const API = process.env.BANK_API || 'https://haslalab-problem-bank.haslalab.workers.dev/api/problem-bank/search';
const sources = new Map(), items = [];
let cursor = null, pages = 0;
do {
  const q = new URLSearchParams({kind: 'book', collection: 'physics', limit: '30', lang: 'en', sort: 'source', summary: '1'});
  if (cursor) q.set('cursor', cursor);
  let j = null;
  for (let i = 0; i < 4 && !j; i++) {
    const r = await fetch(API + '?' + q).catch(() => null);
    if (r?.ok) j = await r.json(); else await new Promise(s => setTimeout(s, 2000 * (i + 1)));
  }
  if (!j) { console.error('bank search failed after page', pages); process.exit(1); }
  for (const it of j.items || []) {
    const rating = Number(it.rating);
    if (it.source_kind !== 'book' || it.visibility === 'members' || !Number.isFinite(rating)) continue;
    if (!sources.has(it.source_id)) sources.set(it.source_id, [sources.size, String(it.source_title || '')]);
    items.push([it.id, sources.get(it.source_id)[0], String(it.original_number || ''), (it.subjects || [])[0] || '', rating]);
  }
  cursor = j.has_more ? j.next_cursor : null; pages++;
} while (cursor);
const body = JSON.stringify({version: 1, sources: [...sources].map(([id, [, title]]) => [id, title]), items}).replace(/\],\[/g, '],\n[') + '\n';
if (process.argv.includes('--check')) {
  if (!fs.existsSync(OUT) || fs.readFileSync(OUT, 'utf8') !== body) { console.error('practice/book-index.json is out of date: node tools/problemset/book-index.mjs'); process.exit(1); }
  console.log('book index ok', items.length);
} else { fs.writeFileSync(OUT, body); console.log(items.length, 'textbook questions from', sources.size, 'books,', pages, 'pages'); }
