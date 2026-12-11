// Write private rating batches for the members-only textbooks. The batches hold book text, so they go to a folder
// outside this public checkout; only the rating ledgers (book, locator, rating, field, tags, one-line reason) are
// committed, in tools/problem-bank/private-books/ratings/.
//   node tools/problem-bank/private-books/rating-batches.mjs PACK_FOLDER OUT_FOLDER [--size 100] [--release SHA]
import {mkdir, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {privateOutput} from '../store.mjs';
import {readPack, statement, figureCount} from './pack.mjs';

export function ratingBatches(pack, size = 100) {
  const out = [];
  for (const book of pack.books) {
    for (let start = 0, n = 1; start < book.rows.length; start += size, n++) {
      const name = `${book.id}-${String(n).padStart(2, '0')}`;
      out.push({name, lines: book.rows.slice(start, start + size).map(row => ({
        book: book.id, locator: row.locator, number: row.number, chapter: row.chapter || '', label: row.label || '',
        kind: row.kind || '', figures: figureCount(row), text: statement(row),
      }))});
    }
  }
  return out;
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) {
  const args = process.argv.slice(2), flag = name => { const i = args.indexOf(name); return i < 0 ? null : args.splice(i, 2)[1]; };
  const size = Number(flag('--size') ?? 100), release = flag('--release');
  const [pack, out] = args;
  if (!pack || !out || !Number.isInteger(size) || size < 10) throw Error('usage: rating-batches.mjs PACK OUT [--size N] [--release SHA]');
  const target = await privateOutput(path.join(out, 'README'));
  await mkdir(path.dirname(target), {recursive: true});
  const batches = ratingBatches(await readPack(pack, {release}), size);
  for (const b of batches) await writeFile(path.join(path.dirname(target), b.name + '.jsonl'), b.lines.map(l => JSON.stringify(l)).join('\n') + '\n');
  console.log(JSON.stringify({batches: batches.length, problems: batches.reduce((n, b) => n + b.lines.length, 0)}));
}
