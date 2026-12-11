// Read a members-only textbook viewer release that was copied to a private local folder:
//   PACK/manifest.json, PACK/<book>/index.json, PACK/<book>/<batch>.json
// (the R2 keys under textbook-intake/2026-11-21/viewer-v1/releases/<release>/ and its inherit_from release, each
// object checked against the digest in the manifest). Never point this at a folder inside the public checkout.
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {PRIVATE_BOOKS, withLocators} from './locators.mjs';

const sha = bytes => createHash('sha256').update(bytes).digest('hex');

async function verified(file, digest) {
  const bytes = await readFile(file);
  if (sha(bytes) !== digest) throw Error('Pack object does not match its manifest digest: ' + path.basename(file));
  return JSON.parse(bytes.toString('utf8'));
}

export async function readPack(folder, {release} = {}) {
  const manifestBytes = await readFile(path.join(folder, 'manifest.json'));
  if (release && sha(manifestBytes) !== release) throw Error('manifest.json is not release ' + release);
  const manifest = JSON.parse(manifestBytes.toString('utf8'));
  if (manifest.schema !== 'haslalab-private-textbook-viewer/v1' || !Array.isArray(manifest.books)) throw Error('Not a viewer manifest');
  const books = [];
  for (const book of manifest.books) {
    if (book.kind === 'lectures') continue;
    if (!PRIVATE_BOOKS.includes(book.id)) throw Error('Unknown private textbook ' + book.id);
    const rows = [];
    for (const [i, digest] of book.batches.entries()) rows.push(...await verified(path.join(folder, book.id, i + '.json'), digest));
    if (rows.length !== book.count || rows.some((row, i) => row.ordinal !== i + 1)) throw Error('Pack rows out of order for ' + book.id);
    books.push({id: book.id, title: book.title, count: book.count, rows: withLocators(rows)});
  }
  return {release: sha(manifestBytes), books};
}

// the statement a reader is shown first: English where the pack has it, else Korean
export const statement = row => (row.en?.text || row.ko?.text || '').trim();
export const figureCount = row => (row.media || []).filter(m => m.kind === 'figure' || m.kind === 'context_figure').length;
