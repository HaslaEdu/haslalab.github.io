// Turn build-import.mjs output into apply-ready SQL, numbered in the order the README requires. Offline.
//   node tools/problem-bank/private-books/stage.mjs OUT
// writes OUT/apply/:
//   1-search/00-members.sql            haslalab-problem-bank-search  visibility rows first, then catalogue and rated facets
//   2-registry/10-<book>.sql           haslalab-problem-bank         one book's questions, versions and figures (its own transaction)
//   2-registry/20-routes.sql           haslalab-problem-bank         bank_source_routes (source_json carries visibility 'members')
//   2-registry/30-members.sql          haslalab-problem-bank         display titles and figure display policies
//   3-search/batch-NNN.sql             haslalab-problem-bank-search  the search documents (build-search-index.mjs), applied last
//   verify/registry.sql + verify/search.sql                          read-only counts per source, compared with summary.expected
//                                                                    (route-import's copy receipts need crops on every question;
//                                                                    these books are text-first, and nothing leaves the registry)
//   summary.json                                                     per-book counts and file digests; no book text
// Every question is routed to the registry database itself, so no cross-database copy receipt is needed.
import {createHash} from 'node:crypto';
import {readFile, writeFile, mkdir, readdir, rm} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {normalizeImport, writeImportSql, privateOutput} from '../store.mjs';
import {registrySql} from '../route-import.mjs';
import {buildSearchIndex} from '../build-search-index.mjs';

const REGISTRY = {name: 'haslalab-problem-bank', id: 'c2aacdf3-d96a-42dc-8dab-7d4b150d743d'};
const sha = x => createHash('sha256').update(x).digest('hex');

export async function stage(out) {
  const base = path.dirname(await privateOutput(path.join(out, 'report.json')));
  const json = async name => JSON.parse(await readFile(path.join(base, name), 'utf8'));
  const report = await json('report.json'), normalized = normalizeImport(await json('import-manifest.json'), await json('import-questions.json'));
  const apply = path.join(base, 'apply');
  await rm(apply, {recursive: true, force: true});
  for (const dir of ['1-search', '2-registry', '3-search', 'verify']) await mkdir(path.join(apply, dir), {recursive: true});
  const bookOf = new Map(Object.entries(report.books).map(([book, v]) => [v.source_id, book]));
  const plan = {version: 1, registry_database: REGISTRY.name, databases: [REGISTRY],
    source_routes: normalized.sources.map(s => ({source_id: s.id, database: REGISTRY.name,
      question_count: normalized.questions.filter(q => q.source_id === s.id).length}))};
  if (normalized.sources.some(s => s.visibility !== 'members')) throw Error('Every staged source must be members-only');

  await writeFile(path.join(apply, '1-search', '00-members.sql'), await readFile(path.join(base, 'search-members.sql')));
  for (const s of normalized.sources) {
    const one = {version: 1, sources: [s], questions: normalized.questions.filter(q => q.source_id === s.id)};
    await writeImportSql(one, path.join(apply, '2-registry', `10-${bookOf.get(s.id)}.sql`));
  }
  await writeFile(path.join(apply, '2-registry', '20-routes.sql'), registrySql(normalized, plan));
  await writeFile(path.join(apply, '2-registry', '30-members.sql'), await readFile(path.join(base, 'registry-members.sql')));
  const ids = normalized.sources.map(s => "'" + s.id + "'").join(',');
  await writeFile(path.join(apply, 'verify', 'registry.sql'), `SELECT q.source_id,count(DISTINCT q.id) AS questions,` +
    `(SELECT count(*) FROM bank_question_versions v JOIN bank_questions q2 ON q2.id=v.question_id WHERE q2.source_id=q.source_id AND v.active=1) AS versions,` +
    `(SELECT count(*) FROM bank_assets a JOIN bank_questions q3 ON q3.id=a.question_id WHERE q3.source_id=q.source_id) AS figures,` +
    `(SELECT json_extract(source_json,'$.visibility') FROM bank_source_routes r WHERE r.source_id=q.source_id) AS visibility ` +
    `FROM bank_questions q WHERE q.source_id IN (${ids}) GROUP BY q.source_id ORDER BY q.source_id;\n`);
  await writeFile(path.join(apply, 'verify', 'search.sql'), `SELECT d.source_id,count(DISTINCT d.question_id) AS questions,count(*) AS documents,` +
    `(SELECT count(*) FROM bank_question_facets f WHERE f.source_id=d.source_id AND f.rating IS NOT NULL) AS rated,` +
    `(SELECT count(*) FROM bank_source_visibility v WHERE v.source_id=d.source_id) AS hidden ` +
    `FROM bank_search_documents d WHERE d.source_id IN (${ids}) GROUP BY d.source_id ORDER BY d.source_id;\n`);

  const index = path.join(base, 'search-index');
  await rm(index, {recursive: true, force: true});
  const built = await buildSearchIndex(path.join(base, 'search-documents.jsonl'), index);
  for (const f of (await readdir(index)).filter(f => f.endsWith('.sql.gz')).sort())
    await writeFile(path.join(apply, '3-search', f.replace(/\.gz$/, '')), gunzipSync(await readFile(path.join(index, f))));

  const files = {};
  for (const dir of ['1-search', '2-registry', '3-search'])
    for (const f of (await readdir(path.join(apply, dir))).sort()) files[dir + '/' + f] = sha(await readFile(path.join(apply, dir, f)));
  const summary = {release: report.release, sources: normalized.sources.length, questions: normalized.questions.length,
    rated: report.rated, figures: report.figures, search_documents: built.language_counts, skipped: report.skipped,
    books: Object.fromEntries(Object.entries(report.books).map(([book, v]) => [book, {source_id: v.source_id,
      imported: v.rated + v.unrated, rated: v.rated, figures: v.figures, held: v.held ?? []}])),
    expected: Object.fromEntries(normalized.sources.map(s => { const qs = normalized.questions.filter(q => q.source_id === s.id);
      return [s.id, {questions: qs.length, rated: report.books[bookOf.get(s.id)].rated, versions: qs.reduce((n, q) => n + q.versions.length, 0), figures: qs.reduce((n, q) => n + q.assets.length, 0),
        documents: qs.reduce((n, q) => n + q.versions.filter(v => v.language === 'en' || v.language === 'ko').length, 0)}]; })),
    import_questions_sha256: sha(await readFile(path.join(base, 'import-questions.json'))), files};
  await writeFile(path.join(apply, 'summary.json'), JSON.stringify(summary, null, 1));
  return summary;
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) {
  const [out] = process.argv.slice(2);
  if (!out) throw Error('usage: stage.mjs OUT');
  const summary = await stage(out);
  console.log(JSON.stringify({...summary, files: Object.keys(summary.files).length}));
}
