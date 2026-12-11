/* The rest of what a contest source needs to be listed and read on the problem-bank site, besides its question rows
   (import.sql) and figures (registry.sql). Writes SQL text only; it never touches D1.

   routes.sql   (BANK_REGISTRY, haslalab-problem-bank)  bank_source_routes: one row per paper. The Worker admits a source
                only through this table (DATABASES[database_name]); source_json is the normalized source without
                local_path, the same shape tools/problem-bank/route-import.mjs registrySql writes.
   search-NNN.sql (BANK_SEARCH, haslalab-problem-bank-search)
                bank_search_documents  one row per question and language, en and ko only (build-search-index.mjs rules)
                bank_question_catalogue one row per question (catalogue.mjs: kind contest, competition, year, code, titles)
                bank_question_facets   one row per question: collection physics, subjects, rating on the 800-3500 list
                                       scale (archive Codex rating, else practice/problemset.json, else 1500) and stars
                                       from the rating bands; difficulty_status provisional.
   Every statement is an upsert keyed by the archive question's own id; nothing else is deleted or changed. A facet
   that someone already reviewed (difficulty_status other than provisional) keeps its difficulty. */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {sqlLiteral} from '../problem-bank/store.mjs';
import {indexDocument} from '../problem-bank/build-search-index.mjs';
import {catalogueRecords, catalogueSql} from '../problem-bank/catalogue.mjs';
import {estimateDifficulty, starsFromRating, RATING_MIN, RATING_MAX} from '../../community/src/problem-bank-model.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const REGISTRY_DATABASE = 'haslalab-problem-bank';
export const SEARCH_DATABASE = 'haslalab-problem-bank-search';
export const MAX_SQL_FILE = 900 * 1024;
export const DEFAULT_RATING = 1500;
export const FACET_METHOD = 'archive-rating-v1';
export const ROUTES_DDL = 'CREATE TABLE IF NOT EXISTS bank_source_routes(source_id TEXT PRIMARY KEY,source_json TEXT NOT NULL CHECK(json_valid(source_json)),database_name TEXT NOT NULL,database_id TEXT NOT NULL,proof_json TEXT NOT NULL CHECK(json_valid(proof_json)),updated_at TEXT NOT NULL);';

/** The registry database's id, from the problem-bank Worker's own wrangler.toml (binding BANK_REGISTRY). */
export function registryDatabaseId(toml = fs.readFileSync(path.join(ROOT, 'problem-bank/wrangler.toml'), 'utf8')) {
  for (const block of toml.split(/\[\[d1_databases\]\]/).slice(1)) {
    const get = k => block.match(new RegExp(`^${k}\\s*=\\s*"([^"]+)"`, 'm'))?.[1];
    if (get('binding') === 'BANK_REGISTRY' && get('database_name') === REGISTRY_DATABASE && /^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/.test(get('database_id') ?? '')) return get('database_id');
  }
  throw Error('BANK_REGISTRY database id not found in problem-bank/wrangler.toml');
}

/** Ratings: the archive's Codex rating, else the problem list's rating, else 1500; kept on the 800-3500 scale. */
export function loadRatings() {
  const codex = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/problemset/ratings.json'), 'utf8')).items ?? {};
  const list = new Map(JSON.parse(fs.readFileSync(path.join(ROOT, 'practice/problemset.json'), 'utf8')).items.map(i => [i[0], i[7]]));
  return {codex, list};
}
export function ratingFor(archiveId, {codex = {}, list = new Map()} = {}, problemListId = null) {
  const ok = r => Number.isFinite(r) && r > 0;
  // One question of a multi-question paper (JEE, booklets) has its own row: <archive id>-Q<n>.
  if (problemListId && problemListId !== archiveId && (codex[problemListId] || list.has(problemListId))) archiveId = problemListId;
  const c = codex[archiveId], l = list.get(archiveId);
  const [raw, basis] = c?.by === 'codex' && ok(c.rating) ? [c.rating, 'codex'] : ok(l) ? [l, 'problem_list'] : [DEFAULT_RATING, 'default'];
  const rating = Math.round(Math.min(RATING_MAX, Math.max(RATING_MIN, raw)));
  return {rating, stars: starsFromRating(rating), basis};
}

export function routeStatements(normalized, {databaseId = registryDatabaseId(), timestamp = new Date().toISOString()} = {}) {
  return normalized.sources.map(s => {
    const {local_path, ...source} = s;
    const values = [s.id, JSON.stringify(source), REGISTRY_DATABASE, databaseId, JSON.stringify({existing_registry_database: true, importer: 'archive-text'}), timestamp];
    return `INSERT INTO bank_source_routes(source_id,source_json,database_name,database_id,proof_json,updated_at) VALUES(${values.map(sqlLiteral).join(',')}) ON CONFLICT(source_id) DO UPDATE SET source_json=excluded.source_json,database_name=excluded.database_name,database_id=excluded.database_id,proof_json=excluded.proof_json,updated_at=excluded.updated_at;`;
  });
}

const DOC_COLUMNS = 'question_id,source_id,language,text,search_text,text_sha256,subjects_json,locator,original_number,chapter,level,source_title,review_status,unresolved_source';
const FACET_COLUMNS = 'question_id,source_id,collection,subjects_json,stars,difficulty_status,confidence,reason_codes_json,rubric_json,basis_text_sha256,method_version,classification_proof_json,updated_at,rating';

export function searchRecords(normalized, {ratings = loadRatings(), timestamp = new Date().toISOString()} = {}) {
  const sources = new Map(normalized.sources.map(s => [s.id, s]));
  const documents = [], facets = [];
  for (const q of normalized.questions) {
    const s = sources.get(q.source_id);
    for (const lang of ['en', 'ko']) {
      const v = q.versions.find(x => x.language === lang);
      if (!v) throw Error(`${q.context.archive_id ?? q.id}: no ${lang} version`);
      documents.push(indexDocument({question_id: q.id, source_id: q.source_id, language: lang, text: v.text, text_sha256: v.text_sha256,
        subjects_json: JSON.stringify(q.subjects), locator: q.locator, original_number: q.original_number, chapter: q.chapter, level: q.level,
        source_title: s.title, review_status: v.review_status, unresolved_source: q.context.unresolved_source === true}));
    }
    const en = q.versions.find(x => x.language === 'en');
    const {rating, stars, basis} = ratingFor(q.context.archive_id, ratings, q.context.problem_list_id);
    const est = estimateDifficulty({text: en.text, level: q.level, subjects: q.subjects, unresolved_source: q.context.unresolved_source === true});
    facets.push([q.id, q.source_id, 'physics', JSON.stringify(q.subjects), stars, 'provisional', basis === 'codex' ? 'medium' : 'low',
      JSON.stringify(est.reason_codes), JSON.stringify(est.rubric), en.text_sha256, FACET_METHOD,
      JSON.stringify({method: 'archive-text', archive_id: q.context.archive_id ?? null, rating_basis: basis, star_bands: 'rating'}), timestamp, rating]);
  }
  return {documents, facets, catalogue: catalogueRecords(normalized, {timestamp})};
}

export function searchStatements({documents, facets, catalogue}) {
  const docUpdate = DOC_COLUMNS.split(',').filter(x => !['question_id', 'language'].includes(x)).map(x => `${x}=excluded.${x}`).join(',');
  const facetUpdate = FACET_COLUMNS.split(',').filter(x => x !== 'question_id').map(x => `${x}=excluded.${x}`).join(',');
  return [
    ...documents.map(v => `INSERT INTO bank_search_documents(${DOC_COLUMNS}) VALUES(${v.map(sqlLiteral).join(',')}) ON CONFLICT(question_id,language) DO UPDATE SET ${docUpdate};`),
    ...catalogueSql(catalogue, {insertOnly: false}).trim().split('\n'),
    ...facets.map(v => `INSERT INTO bank_question_facets(${FACET_COLUMNS}) VALUES(${v.map(sqlLiteral).join(',')}) ON CONFLICT(question_id) DO UPDATE SET ${facetUpdate} WHERE bank_question_facets.difficulty_status='provisional';`),
  ];
}

/** Statements into files of at most `max` bytes each (one statement per line, never split). */
export function splitSql(statements, header, max = MAX_SQL_FILE) {
  const files = [];
  let cur = header, n = 0;
  for (const st of statements) {
    const line = st + '\n', size = Buffer.byteLength(line);
    if (Buffer.byteLength(header) + size > max) throw Error(`One statement is ${size} bytes, over the ${max}-byte file limit`);
    if (n && Buffer.byteLength(cur) + size > max) { files.push(cur); cur = header; n = 0; }
    cur += line; n++;
  }
  if (n) files.push(cur);
  return files;
}

export function buildSearchSql(normalized, options = {}) {
  const timestamp = options.timestamp ?? new Date().toISOString();
  const routes = splitSql(routeStatements(normalized, {...options, timestamp}),
    `-- archive-text source routes for BANK_REGISTRY (${REGISTRY_DATABASE}). Apply after import.sql and registry.sql.\n${ROUTES_DDL}\n`);
  const records = searchRecords(normalized, {...options, timestamp});
  const search = splitSql(searchStatements(records), `-- archive-text search rows for BANK_SEARCH (${SEARCH_DATABASE}). Upserts only.\n`);
  return {routes, search, counts: {routes: normalized.sources.length, search_documents: records.documents.length, catalogue: records.catalogue.length,
    facets: records.facets.length, rating_basis: records.facets.reduce((m, f) => { const b = JSON.parse(f[11]).rating_basis; m[b] = (m[b] ?? 0) + 1; return m; }, {})}};
}
