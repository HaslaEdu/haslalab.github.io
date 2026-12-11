// The members-only textbook import (private-books/): stable locators, checked pack objects, sources marked
// visibility 'members', the search database's visibility rows written before anything else, and ratings taken from
// the committed ledgers. Synthetic pack only; no book text in this repository.
import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp, mkdir, writeFile, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {withLocators} from './private-books/locators.mjs';
import {readPack} from './private-books/pack.mjs';
import {buildImport, siteStars} from './private-books/build-import.mjs';
import {ratingBatches} from './private-books/rating-batches.mjs';
import {questionId} from './store.mjs';

const sha = x => createHash('sha256').update(x).digest('hex');
const row = (ordinal, number, chapter = 'Chapter 1', extra = {}) => ({ordinal, number, chapter, label: '', kind: 'exercise',
  en: {text: 'A synthetic exercise ' + ordinal, review_status: 'source_compared'}, ko: {text: '합성 연습 문제 ' + ordinal, review_status: 'source_compared'},
  media: [{id: 1, kind: 'source_page', page: ordinal + 1}], ...extra});

async function packFolder(t, books) {
  const dir = await mkdtemp(path.join(tmpdir(), 'private-books-'));
  t.after(() => rm(dir, {recursive: true, force: true}));
  const manifest = {schema: 'haslalab-private-textbook-viewer/v1', books: [{id: 'feynman', kind: 'lectures', count: 1, korean_count: 0, volumes: []}]};
  for (const [id, rows] of Object.entries(books)) {
    await mkdir(path.join(dir, id));
    const body = JSON.stringify(rows);
    await writeFile(path.join(dir, id, '0.json'), body);
    manifest.books.push({id, title: id + '.pdf', count: rows.length, korean_count: rows.length, batches: [sha(body)], index_sha256: sha('i')});
  }
  const bytes = JSON.stringify(manifest);
  await writeFile(path.join(dir, 'manifest.json'), bytes);
  return {dir, release: sha(bytes)};
}

test('locators are chapter/number, with ~k for a number repeated in pack order', () => {
  const rows = withLocators([row(3, '1', ''), row(1, '1', ''), row(2, '2', ''), row(4, '1', 'Appendix')]);
  assert.deepEqual(rows.map(r => r.locator), ['-/1', '-/2', '-/1~2', 'Appendix/1']);
  assert.throws(() => withLocators([row(1, ' ')]), /printed number/);
});

test('the pack reader checks every object against the manifest and skips the lectures', async t => {
  const {dir, release} = await packFolder(t, {goldstein: [row(1, '1'), row(2, '2')]});
  const pack = await readPack(dir, {release});
  assert.deepEqual(pack.books.map(b => b.id), ['goldstein']);
  await assert.rejects(readPack(dir, {release: sha('other')}), /not release/);
  await writeFile(path.join(dir, 'goldstein', '0.json'), JSON.stringify([row(1, '1')]));
  await assert.rejects(readPack(dir), /digest/);
});

test('the import marks every source members-only, hides it first and rates from the ledgers', async t => {
  const {dir, release} = await packFolder(t, {
    goldstein: [row(1, '1'), row(2, '2'), row(3, '3', 'Chapter 1', {en: null})],
    halliday: [row(1, '1.1')],
  });
  const pack = await readPack(dir, {release});
  const receipts = {version: 1, books: {goldstein: {drive_id: 'synthetic-goldstein', revision: 'r1', sha256: sha('g'), page_count: 50, subjects: ['classical_mechanics']}}};
  const ledgers = new Map([['goldstein\0Chapter 1/1', {book: 'goldstein', locator: 'Chapter 1/1', rating: 1650, field: 'mechanics', tags: ['lagrangian'], why: 'x', read: 'text'}]]);
  const out = await buildImport(pack, receipts, ledgers, {timestamp: '2026-12-11T00:00:00Z'});
  assert.deepEqual(out.report.skipped, ['halliday'], 'a book without a receipt is left out and listed');
  const [source] = out.normalized.sources;
  assert.equal(source.visibility, 'members');
  assert.deepEqual(source.catalogue, {kind: 'book', discipline: 'physics'});
  assert.equal(source.expected_question_count, 2, 'the Korean-only row is held back');
  assert.equal(source.extraction_complete, false);
  assert.deepEqual(out.normalized.questions.map(q => q.locator), ['Chapter 1/1', 'Chapter 1/2']);
  const rated = questionId(source.id, 'Chapter 1/1');
  assert.deepEqual(out.locators.map(l => [l.locator, l.question_id === questionId(source.id, l.locator), l.rating]), [['Chapter 1/1', true, 1650], ['Chapter 1/2', true, null]]);
  const sql = out.searchSql;
  assert.ok(sql.indexOf('INSERT INTO bank_source_visibility') < sql.indexOf('INSERT INTO bank_question_catalogue'), 'hidden before anything is searchable');
  assert.match(sql, new RegExp(`INSERT INTO bank_source_visibility\\(source_id,visibility,updated_at\\) VALUES\\('${source.id}','members'`));
  assert.equal((sql.match(/INSERT INTO bank_question_facets/g) || []).length, 1, 'only rated questions enter the rated list');
  assert.match(sql, new RegExp(`'${rated}','${source.id}','physics','\\["classical_mechanics"\\]',${siteStars(1650)},'reviewed'.*,1650\\) ON CONFLICT`));
  assert.match(out.registrySql, /INSERT INTO bank_source_presentations.*'Classical Mechanics, 3rd ed\.'/);
  assert.equal(out.documents.length, 4);
  assert.ok(out.documents.every(d => d.source_id === source.id));
});

test('rating batches carry the locator the ledgers are keyed by', async t => {
  const {dir, release} = await packFolder(t, {russian: [row(1, '1', ''), row(2, '1', '')]});
  const [batch] = ratingBatches(await readPack(dir, {release}), 10);
  assert.equal(batch.name, 'russian-01');
  assert.deepEqual(batch.lines.map(l => l.locator), ['-/1', '-/1~2']);
});

test('the import workflow reads wrangler --json output even with a banner or warnings before it', async () => {
  const {wranglerJson, wranglerRows, compareCounts} = await import('./private-books/verify-counts.mjs');
  const rows = [{source_id: 'src_a', questions: 2, versions: 4, figures: 1, visibility: 'members'}];
  const body = JSON.stringify([{results: rows, success: true, meta: {duration: 1}}], null, 2);
  for (const noise of ['', ' ⛅️ wrangler 4.42.0\n───────────────────\n', '▲ [WARNING] Processing wrangler.toml configuration:\n\n    - "unsafe" fields are experimental\n\n',
    '🌀 Executing on remote database haslalab-problem-bank (c2aacdf3):\n🌀 To execute on your local development database, remove the --remote flag.\n'])
    assert.deepEqual(wranglerRows(noise + body + '\n'), rows, JSON.stringify(noise));
  assert.throws(() => wranglerJson('🚣 Executed 1 queries in 0.2ms\n'), /no JSON/);
  assert.throws(() => wranglerRows(JSON.stringify([{success: false, results: []}])), /failed query/);
  assert.throws(() => wranglerRows('[warning] something [1]\n'), /no JSON/, 'a bracket inside a log line is not the result');

  const summary = {expected: {src_a: {questions: 2, versions: 4, figures: 1, documents: 4, rated: 2}}};
  const search = [{source_id: 'src_a', questions: 2, documents: 4, rated: 2, hidden: 1}];
  assert.deepEqual(compareCounts(summary, rows, search), []);
  assert.deepEqual(compareCounts(summary, rows, [{...search[0], hidden: 0}]), [{source_id: 'src_a', field: 'search.hidden', want: 1, got: 0}]);
  assert.deepEqual(compareCounts(summary, [{...rows[0], visibility: null}], search), [{source_id: 'src_a', field: 'registry.visibility', want: 'members', got: null}]);
  assert.deepEqual(compareCounts(summary, [], search), [{source_id: 'src_a', missing: 'registry'}]);
  assert.deepEqual(compareCounts(summary, rows, [...search, {source_id: 'src_b'}]), [{source_id: 'src_b', unexpected: true}]);
  assert.deepEqual(compareCounts({}, [], []), [{missing: 'summary.expected'}]);
});
