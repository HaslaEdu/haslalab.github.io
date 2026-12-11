#!/usr/bin/env node
/* Turns archive-text results into problem-bank imports. Writes files only; it never touches D1 or R2.

   node tools/archive-text/build-import.mjs --out PRIVATE_DIR [results/<batch>.jsonl ...]   (default: every results file)

   PRIVATE_DIR (outside the Git checkout) receives:
     manifest.json, questions.json   store.mjs / route-import.mjs input (version 1): one source per paper PDF
                                     (origin kind "url", catalogue kind "contest"), one question per problem
     import.sql                      the same, as SQL for the question database (store.mjs writeImportSql)
     registry.sql                    bank_figure_variants + bank_asset_display_policy rows for BANK_REGISTRY
     routes.sql                      bank_source_routes rows for BANK_REGISTRY: what admits a source to the site
     search-NNN.sql                  bank_search_documents (en, ko), bank_question_catalogue and bank_question_facets
                                     rows for BANK_SEARCH (haslalab-problem-bank-search); build-search.mjs
     r2-upload.sh                    wrangler commands putting each figure at figures/<sha256>.png in the
                                     haslalab-problem-library bucket (what problem-bank/worker.mjs serves)
     summary.json                    counts
   Every file is checked first (check.mjs); any error stops the build. The import, registry, routes and search SQL
   are also applied (twice, to prove they are idempotent) to in-memory SQLite databases. Every SQL file but import.sql
   is at most 900 KB. Applying is .github/workflows/archive-text-import.yml's job, in this order:
   r2-upload.sh, import.sql, registry.sql, routes.sql (haslalab-problem-bank), search-*.sql (haslalab-problem-bank-search). */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {DatabaseSync} from 'node:sqlite';
import {normalizeImport, writeImportSql, applyImport, privateOutput, sqlLiteral, questionId} from '../problem-bank/store.mjs';
import {BANK_REGISTRY_SCHEMA} from '../../community/src/problem-bank-model.js';
import {PROBLEM_BANK_SEARCH_SCHEMA} from '../../community/src/problem-bank.js';
import {buildSearchSql} from './build-search.mjs';
import {batchIndex, checkFile} from './check.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const sha = v => crypto.createHash('sha256').update(v).digest('hex');
export const BUCKET = 'haslalab-problem-library';
/** The wrangler the deploy workflow runs (community/package-lock.json), pinned so r2-upload.sh does not drift. */
export function wranglerVersion() {
  const lock = JSON.parse(fs.readFileSync(path.join(HERE, '../../community/package-lock.json'), 'utf8'));
  const v = lock.packages?.['node_modules/wrangler']?.version;
  if (!/^\d+\.\d+\.\d+$/.test(v ?? '')) throw Error('wrangler version not found in community/package-lock.json');
  return v;
}
export const FIELD_SUBJECTS = {mechanics: 'classical_mechanics', em: 'electromagnetism', thermal: 'thermodynamics', optics: 'optics',
  modern: 'quantum_mechanics', astro: 'astronomy_astrophysics', waves: 'oscillations_waves'};
const POINTS = {en: n => `${n} ${n === 1 ? 'point' : 'points'}`, ko: n => `${n}점`, vi: n => `${n} điểm`, ru: n => `${n} балл.`,
  ja: n => `${n}点`, zh: n => `${n}分`, de: n => `${n} Pkt.`, fr: n => `${n} pt`, es: n => `${n} pts`, pt: n => `${n} pts`, pl: n => `${n} pkt`};
const FIGURE = {en: 'Figure', ko: '그림', vi: 'Hình', ru: 'Рис.', ja: '図', zh: '图', de: 'Abb.', fr: 'Figure', es: 'Figura', pt: 'Figura', pl: 'Rys.'};

/** The source identity: the paper URL without a cache-busting query (?v=1); the revision pins the bytes. */
export const originUrl = u => { const x = new URL(u); x.search = ''; x.hash = ''; return x.href; };

/** Catalogue year and round: an integer year, or a session such as "2025-1" (KPhE) split into year 2025, round "1". */
export const yearRound = y => { const m = String(y).match(/^(\d{4})(?:-(\d+))?$/); return m ? {year: Number(m[1]), ...(m[2] ? {round: m[2]} : {})} : {year: y}; };

export const problemType = code => /^E/i.test(code) ? 'experiment' : 'theory';
export const locatorOf = (rec, p) => `${problemType(rec.code)}/${rec.code}` + (rec.problems.length > 1 ? `/${p.n}` : '');

/** One language's text of a problem: blocks in order, sub-question labels in bold, points, figure markers as captions;
    then the choices of a multiple-choice question, one a line with their printed labels: "(A) …". */
export function renderText(rec, p, lang) {
  const figs = new Map((rec.figures || []).map(f => [f.id, f]));
  const fig = t => t.replace(/\{\{fig:([a-z0-9_-]+)\}\}/g, (_, id) => `[${figs.get(id)?.label?.[lang] ?? FIGURE[lang] ?? 'Figure'}]`);
  const body = p.blocks.map(b => {
    let t = fig(b.text[lang]);
    if (b.label != null) t = `**${b.label}.** ` + (b.points != null ? `(${(POINTS[lang] ?? (n => `${n} pt`))(b.points)}) ` : '') + t;
    return t;
  });
  if (p.choices?.length) body.push(p.choices.map(c => `(${c.label}) ${fig(c.text[lang])}`).join('\n'));
  return body.join('\n\n');
}
/** The problem list's id of one question of a multi-question paper (tools/problemset/list.cjs, text-questions.mjs). */
export const problemListId = (rec, p) => rec.problems.length > 1 ? `${rec.id}-Q${p.n}` : rec.id;

export function buildImport(records, index) {
  const papers = new Map();
  for (const rec of records) {
    const key = rec.paper + '\0' + rec.paper_sha256;
    if (!papers.has(key)) papers.set(key, []);
    papers.get(key).push(rec);
  }
  const sources = [], questions = [], figures = [];
  for (const recs of papers.values()) {
    const r0 = recs[0], want0 = index.get(r0.id) || {};
    const whole = recs.some(r => index.get(r.id)?.whole) || recs.length > 1;
    const subjects = new Set();
    const level = want0.level || 'olympiad', section = want0.section; // JEE: level high_school, physics section of a whole exam
    const origin = {kind: 'url', url: originUrl(r0.paper), attribution: `${want0.contest_name || r0.contest} ${r0.year}` + (want0.round ? ` ${want0.round}` : ''),
      // No reuse licence is established for competition papers; the paper URL is recorded as the reference.
      license_identifier: 'LicenseRef-NotEstablished', license_url: originUrl(r0.paper)};
    const revision = 'sha256:' + r0.paper_sha256;
    for (const rec of recs) {
      const want = index.get(rec.id) || {};
      for (const p of rec.problems) {
        const subj = p.subjects?.length ? p.subjects : [FIELD_SUBJECTS[p.rating?.field] || FIELD_SUBJECTS[want.field] || 'mixed'];
        subj.forEach(s => subjects.add(s));
        const single = rec.problems.length === 1;
        const title = k => p.title?.[k] ?? (single && k === 'en' && want.title && !/^(Day|Part|Published problems)\b/i.test(want.title) ? want.title : undefined);
        const locator = (recs.length > 1 ? `${rec.year}/` : '') + locatorOf(rec, p); // one PDF for several years (Eötvös historical reports)
        const qid = questionId({origin, revision}, locator);
        const figIds = p.figures || [];
        const assets = figIds.map(id => rec.figures.find(f => f.id === id)).map(f => ({
          asset_id: f.id, role: 'figure', private_object_key: `figures/${f.sha256}.png`, mime_type: 'image/png', sha256: f.sha256,
          spans: [{page: f.page, bbox: f.bbox}]}));
        questions.push({
          source: {origin: {kind: 'url', url: originUrl(r0.paper)}, revision}, locator, original_number: p.n, kind: 'problem', subjects: subj, level,
          spans: p.spans, review_status: 'pending', source_language: rec.source_language,
          context: {
            catalogue: {competition: rec.contest, ...yearRound(rec.year), ...(want.round ? {round: want.round} : {}), problem_type: problemType(rec.code), problem_code: single ? rec.code : `${rec.code}/${p.n}`,
              ...(title('en') ? {title_en: title('en')} : {}), ...(title('ko') ? {title_ko: title('ko')} : {}), discipline: 'physics'},
            archive_id: rec.id, problem_list_id: problemListId(rec, p), format: rec.format, points: p.points ?? null,
            ...(section ? {paper_section: section} : {}),
            ...(p.choices?.length ? {choices: p.choices.map(c => c.label)} : {}),
            // The official answer key's answer (JEE): kept with the question, never put into its text.
            ...(p.answer ? {answer: {...p.answer, source: want.answer_key ?? null}} : {}),
            parts: p.blocks.filter(b => b.label != null).map(b => ({label: b.label, points: b.points ?? null})),
            ...(rec.notes ? {transcription_notes: rec.notes.slice(0, 2000)} : {}),
            ...(rec.status === 'partial' ? {unresolved_source: true} : {}),
          },
          versions: rec.languages.map(lang => ({language: lang, role: lang === rec.source_language ? 'original' : 'translation', text: renderText(rec, p, lang), review_status: 'pending'})),
          assets, assets_complete: true,
        });
        for (const f of figIds.map(id => rec.figures.find(x => x.id === id))) {
          const assetStorageId = 'a_' + sha(qid + '\0' + f.id);
          figures.push({question_id: qid, asset_id: assetStorageId, figure: f, archive_id: rec.id, source_sha256: rec.paper_sha256, source_language: rec.source_language});
        }
      }
    }
    const complete = !whole && recs.every(r => r.status === 'complete');
    const name = `${want0.contest_name || r0.contest} ${r0.year}`;
    sources.push({origin, revision, title: section ? `${name} ${want0.round || r0.code} (${section[0].toUpperCase() + section.slice(1)})` : whole ? `${name} (${decodeURIComponent(r0.paper.split('/').pop())})` : `${name} ${r0.code}`,
      mime_type: 'application/pdf', sha256: r0.paper_sha256, page_count: r0.pages, subjects: [...subjects].sort(), level,
      source_language: r0.source_language, catalogue: {kind: 'contest', competition: r0.contest, ...yearRound(r0.year), ...(want0.round ? {round: want0.round} : {}), problem_type: problemType(r0.code), discipline: 'physics'},
      ...(complete ? {expected_question_count: recs.reduce((s, r) => s + r.problems.length, 0), extraction_complete: true} : {})});
  }
  return {manifest: {version: 1, sources}, questions: {version: 1, questions}, figures};
}

export function registryStatements(normalized, figures, timestamp = new Date().toISOString()) {
  const sources = new Map(normalized.questions.map(q => [q.id, q.source_id]));
  const out = [];
  for (const x of figures) {
    const f = x.figure, label = f.label?.en ?? f.label?.[x.source_language] ?? null;
    const proof = {method: 'archive-text crop: pdftoppm render of the source PDF region, white margins trimmed', archive_id: x.archive_id,
      figure_id: f.id, ...(label ? {figure_label: label} : {}), source_page: f.page, source_bbox: f.bbox, givens_only_by: 'transcriber'};
    out.push({sql: `INSERT INTO bank_asset_display_policy(asset_id,question_id,sha256,placement,review_status,proof_json,updated_at) VALUES(?,?,?,?,?,?,?)
  ON CONFLICT(asset_id) DO UPDATE SET question_id=excluded.question_id,sha256=excluded.sha256,placement=excluded.placement,review_status=excluded.review_status,proof_json=excluded.proof_json,updated_at=excluded.updated_at`,
      params: [x.asset_id, x.question_id, f.sha256, f.givens_only ? 'inline' : 'blocked', 'pending', JSON.stringify(proof), timestamp]});
    if (!f.givens_only) continue;
    const id = 'f_' + sha('archive-text\0' + x.asset_id + '\0' + f.sha256);
    out.push({sql: `INSERT INTO bank_figure_variants(id,question_id,source_id,source_sha256,parent_asset_id,parent_asset_sha256,spans_json,object_key,mime_type,sha256,byte_length,width,height,verified_givens_only,proof_json,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
  ON CONFLICT(id) DO UPDATE SET spans_json=excluded.spans_json,width=excluded.width,height=excluded.height,proof_json=excluded.proof_json,updated_at=excluded.updated_at`,
      params: [id, x.question_id, sources.get(x.question_id), x.source_sha256, x.asset_id, f.sha256, JSON.stringify([{page: f.page, bbox: f.bbox}]),
        `figures/${f.sha256}.png`, 'image/png', f.sha256, f.byte_length, f.width, f.height, 1, JSON.stringify(proof), timestamp]});
  }
  return out;
}
const bind = ({sql, params}) => { let i = 0; const s = sql.replace(/\?/g, () => sqlLiteral(params[i++])); if (i !== params.length) throw Error('SQL parameter mismatch'); return s + ';'; };

async function main(argv) {
  const at = argv.indexOf('--out');
  if (at < 0 || !argv[at + 1]) { console.error('Usage: node tools/archive-text/build-import.mjs --out PRIVATE_DIR [results/<batch>.jsonl ...]'); process.exit(2); }
  const outDir = argv[at + 1];
  let files = argv.filter((_, i) => i !== at && i !== at + 1);
  if (!files.length) files = fs.readdirSync(path.join(HERE, 'results')).filter(f => /\.jsonl$/.test(f)).sort().map(f => path.join(HERE, 'results', f));
  const index = batchIndex(), records = [], errors = [];
  for (const f of files) {
    const r = checkFile(path.resolve(f), index);
    errors.push(...r.errors);
    for (const l of fs.readFileSync(f, 'utf8').split('\n')) if (l.trim()) records.push(JSON.parse(l));
  }
  if (errors.length) { console.error(errors.join('\n')); console.error(`${errors.length} check errors: nothing written`); process.exit(1); }
  // The latest file wins when one id appears in several files (<batch>.run2.jsonl).
  const byId = new Map(records.map(r => [r.id, r]));
  const {manifest, questions, figures} = buildImport([...byId.values()], index);
  for (const x of figures) x.figure.byte_length = fs.statSync(path.join(HERE, x.figure.file)).size;
  const normalized = normalizeImport(manifest, questions);
  const db = new DatabaseSync(':memory:');
  try { await applyImport(db, normalized); } finally { db.close(); }
  const statements = registryStatements(normalized, figures);
  const searchSql = buildSearchSql(normalized);
  const reg = new DatabaseSync(':memory:');
  try {
    reg.exec(BANK_REGISTRY_SCHEMA);
    for (let pass = 0; pass < 2; pass++) { for (const s of statements) reg.prepare(s.sql).run(...s.params); searchSql.routes.forEach(f => reg.exec(f)); }
    const n = reg.prepare('SELECT COUNT(*) n FROM bank_source_routes').get().n;
    if (n !== manifest.sources.length) throw Error(`routes proof: ${n} rows for ${manifest.sources.length} sources`);
  } finally { reg.close(); }
  const idx = new DatabaseSync(':memory:');
  try {
    idx.exec(PROBLEM_BANK_SEARCH_SCHEMA);
    for (let pass = 0; pass < 2; pass++) searchSql.search.forEach(f => idx.exec(f));
    const c = t => idx.prepare(`SELECT COUNT(*) n FROM ${t}`).get().n;
    if (c('bank_search_documents') !== searchSql.counts.search_documents || c('bank_question_catalogue') !== searchSql.counts.catalogue || c('bank_question_facets') !== searchSql.counts.facets)
      throw Error('search proof: row counts differ after re-applying');
    idx.exec("INSERT INTO bank_search_fts(bank_search_fts) VALUES('integrity-check')");
  } finally { idx.close(); }

  const file = async name => privateOutput(path.join(outDir, name));
  fs.writeFileSync(await file('manifest.json'), JSON.stringify(manifest, null, 1));
  fs.writeFileSync(await file('questions.json'), JSON.stringify(questions, null, 1));
  await writeImportSql(normalized, path.join(outDir, 'import.sql'));
  fs.writeFileSync(await file('registry.sql'), '-- archive-text figures for BANK_REGISTRY (haslalab-problem-bank). Apply after import.sql and r2-upload.sh.\n' + BANK_REGISTRY_SCHEMA + '\n' + statements.map(bind).join('\n') + '\n');
  const numbered = (prefix, list) => list.length === 1 ? [`${prefix}.sql`] : list.map((_, i) => `${prefix}-${String(i + 1).padStart(3, '0')}.sql`);
  const routeFiles = numbered('routes', searchSql.routes), searchFiles = searchSql.search.map((_, i) => `search-${String(i + 1).padStart(3, '0')}.sql`);
  // Old numbered files from an earlier, longer build must not be applied with this one.
  for (const f of fs.readdirSync(outDir)) if (/^(?:routes|search)(?:-\d{3})?\.sql$/.test(f)) fs.unlinkSync(await file(f));
  for (const [i, name] of routeFiles.entries()) fs.writeFileSync(await file(name), searchSql.routes[i]);
  for (const [i, name] of searchFiles.entries()) fs.writeFileSync(await file(name), searchSql.search[i]);
  const uploads = new Map(), wrangler = `npx --yes wrangler@${wranglerVersion()}`;
  for (const x of figures) uploads.set(x.figure.sha256, path.join(HERE, x.figure.file));
  fs.writeFileSync(await file('r2-upload.sh'), '#!/bin/sh\n# Upload archive-text figures to R2 (content-addressed; re-running is harmless).\nset -e\n' +
    [...uploads].map(([h, p]) => `${wrangler} r2 object put ${BUCKET}/figures/${h}.png --file '${p.replaceAll("'", "'\\''")}' --content-type image/png --remote`).join('\n') + '\n', {mode: 0o755});
  const summary = {files: files.length, papers: manifest.sources.length, records: byId.size, questions: normalized.questions.length,
    language_versions: normalized.questions.reduce((s, q) => s + q.versions.length, 0), figures: figures.length, figure_uploads: uploads.size,
    registry_rows: statements.length, ...searchSql.counts, route_files: routeFiles, search_files: searchFiles,
    output: path.resolve(outDir), server_imported: false};
  fs.writeFileSync(await file('summary.json'), JSON.stringify(summary, null, 1));
  console.log(JSON.stringify(summary));
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main(process.argv.slice(2)).catch(e => { console.error(e.message); process.exitCode = 1; });
