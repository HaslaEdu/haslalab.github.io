// Build the members-only textbook import for the problem bank. Offline: no network, no provider calls.
//
//   node tools/problem-bank/private-books/build-import.mjs --pack PACK --sources SOURCES.json --out OUT \
//        [--release SHA] [--media MEDIA_FOLDER]
//
// PACK      a private local copy of the viewer release (see pack.mjs), checked object by object.
// SOURCES   a private file with each book's verified source receipt, from the intake's verified-sources.json:
//           {"version":1,"books":{"goldstein":{"drive_id":"…","revision":"…","sha256":"…","page_count":397,
//            "source_language":"en","level":"graduate","subjects":["classical_mechanics"]}, …}}
//           (or a URL origin instead of drive_id, as store.mjs accepts). Books missing here are skipped and listed.
// MEDIA     optional folder holding the pack's media/<pack_sha256>.bin files: figure and context_figure images are
//           then imported as inline question figures with an 'inline' display policy. Without it, text only.
// OUT       a private folder outside this checkout. It receives:
//   import-manifest.json, import-questions.json  store.mjs / route-import.mjs input (sources carry visibility 'members')
//   search-documents.jsonl                       build-search-index.mjs input (the canonical bodies)
//   search-members.sql                           BANK_SEARCH: bank_source_visibility rows (the pre-pagination filter),
//                                                catalogue rows and the rated facets from the committed ledgers
//   registry-members.sql                         BANK_REGISTRY: display titles, and display policies for imported figures (with --media)
//   locators.json                                book, locator -> question_id, for review
//   report.json                                  counts; rated and unrated problems per book
// The owner applies these after review; this tool writes to no database.
import {createHash} from 'node:crypto';
import {readFile, writeFile, mkdir, readdir, open} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {normalizeImport, sqlLiteral, privateOutput, sourceId, questionId} from '../store.mjs';
import {catalogueRecords, catalogueSql} from '../catalogue.mjs';
import {readPack} from './pack.mjs';

// Pack rows whose source_page holds the English edition's page number instead of this PDF's page. Read off the scan
// (printed page = PDF page + 9 in chapter 8) and consistent with the neighbouring rows (8.05 -> 360, 8.07 -> 362 ...).
const PAGE_FIX = {
  'guopei\0-/8.04': [359], 'guopei\0-/8.06': [361], 'guopei\0-/8.10': [365],
  'guopei\0-/8.11': [366], 'guopei\0-/8.13': [367], 'guopei\0-/8.19': [374],
};

const HERE = path.dirname(fileURLToPath(import.meta.url));
const sha = x => createHash('sha256').update(x).digest('hex');
const fail = message => { throw Error(message); };

// the language each book's printed original is in; the pack's en/ko texts are translations otherwise
export const ORIGINAL_LANGUAGE = {goldstein: 'en', guopei: 'zh', savchenko: 'ru', estonian: 'en', russian: 'en',
  general: 'en', aptitude: 'en', halliday: 'en', perfect: 'ko'};
export const DEFAULT_LEVEL = {goldstein: 'graduate', guopei: 'olympiad', savchenko: 'olympiad', estonian: 'olympiad',
  russian: 'olympiad', general: 'undergraduate', aptitude: 'olympiad', halliday: 'undergraduate', perfect: 'high_school'};
// ledger field -> bank subject
export const FIELD_SUBJECT = {mechanics: 'classical_mechanics', em: 'electromagnetism', thermal: 'thermodynamics',
  optics: 'optics', waves: 'oscillations_waves', modern: 'quantum_mechanics', astro: 'astronomy_astrophysics',
  math: 'mathematical_methods'};
// the site's star bands for the problem list's scale (rerate/merge.py)
export const siteStars = r => 1 + [1100, 1400, 1700, 2000].filter(c => r >= c).length;
// the titles readers see (the pack keeps the PDF file names)
export const PRESENTATION = {
  goldstein: ['Classical Mechanics, 3rd ed.', '골드스타인 고전역학 (3판)', 'Goldstein, Poole & Safko'],
  guopei: ['International Physics Olympiad training and selection', '국제물리올림피아드 훈련과 선발', 'Zheng Yongling (Guo Pei)'],
  savchenko: ['Problems in Physics', '사브첸코 물리 문제집', 'O. Ya. Savchenko'],
  estonian: ['200 Estonian Physics Olympiad Problems 2012–2018', '에스토니아 물리올림피아드 200문제 (2012–2018)', 'Jaan Kalda et al.'],
  russian: ['Russian Physics Olympiads 2005–2021', '러시아 물리올림피아드 (2005–2021)', ''],
  general: ['Problems in General Physics', '이로도프 일반물리 문제집', 'I. E. Irodov'],
  aptitude: ['Aptitude Test Problems in Physics', '물리 적성 문제집 (Science for Everyone)', 'S. S. Krotov'],
  halliday: ['Fundamentals of Physics, 10th ed.', '할리데이 일반물리학 (10판)', 'Halliday, Resnick & Walker'],
  perfect: ['Perfect Physics', '퍼펙트물리', ''],
};
const KIND = {exercise: 'exercise', problem: 'problem', derivation: 'problem', example: 'example'};

export async function readLedgers(folder = path.join(HERE, 'ratings')) {
  const out = new Map();
  for (const f of (await readdir(folder)).filter(f => f.endsWith('.jsonl')).sort()) {
    for (const line of (await readFile(path.join(folder, f), 'utf8')).split('\n')) {
      if (!line.trim()) continue;
      const x = JSON.parse(line), key = x.book + '\0' + x.locator;
      if (out.has(key)) fail('Duplicate rating for ' + x.book + ' ' + x.locator);
      if (!Number.isInteger(x.rating) || x.rating % 50 || x.rating < 800 || x.rating > 3500 || !FIELD_SUBJECT[x.field]) fail('Bad rating line in ' + f);
      out.set(key, x);
    }
  }
  return out;
}

async function mediaBytes(folder, m) {
  const handle = await open(path.join(folder, m.pack_sha256 + '.bin'), 'r');
  try {
    const bytes = Buffer.alloc(m.length);
    const {bytesRead} = await handle.read(bytes, 0, m.length, m.offset);
    if (bytesRead !== m.length || sha(bytes) !== m.sha256) fail('Media bytes do not match the pack: ' + m.sha256);
    if (bytes.subarray(0, 4).toString('latin1') !== 'RIFF' || bytes.subarray(8, 12).toString('latin1') !== 'WEBP') fail('Pack figure is not WebP');
    return bytes;
  } finally { await handle.close(); }
}

// pack + receipts + ledgers -> the import, without touching disk
export async function buildImport(pack, receipts, ledgers, {media = null, fixes = {}, timestamp = new Date().toISOString()} = {}) {
  if (receipts?.version !== 1 || !receipts.books || typeof receipts.books !== 'object') fail('SOURCES must be {version:1, books:{…}}');
  const sources = [], questions = [], skipped = [], books = {};
  for (const book of pack.books) {
    const receipt = receipts.books[book.id];
    if (!receipt) { skipped.push(book.id); continue; }
    const language = receipt.source_language ?? ORIGINAL_LANGUAGE[book.id];
    const source = {...receipt, title: receipt.title ?? book.title, source_language: language,
      level: receipt.level ?? DEFAULT_LEVEL[book.id], subjects: receipt.subjects ?? ['mixed'],
      expected_question_count: book.count, extraction_complete: true, visibility: 'members',
      catalogue: {kind: 'book', discipline: 'physics'}};
    const ref = source.origin ? {origin: {kind: source.origin.kind, url: source.origin.url}, revision: source.revision}
      : {drive_id: source.drive_id, revision: source.revision};
    if (source.origin?.kind === 'repository_asset') ref.origin = source.origin;
    sources.push(source);
    const id = sourceId(source);
    books[book.id] = {source_id: id, questions: book.count, rated: 0, unrated: 0, figures: 0, english: 0, korean: 0};
    for (const original of book.rows) {
      // a text fix replaces a placeholder statement with one typed from the scan (intake text-fixes.json, private)
      const fix = fixes[book.id + '\0' + original.locator], row = fix
        ? {...original, en: fix.en ? {text: fix.en, review_status: 'pending'} : original.en, ko: fix.ko ? {text: fix.ko, review_status: 'pending'} : original.ko}
        : original;
      const rating = ledgers.get(book.id + '\0' + row.locator), versions = [];
      for (const lang of ['en', 'ko']) {
        const body = row[lang]?.text?.trim();
        if (body) versions.push({language: lang, role: lang === language ? 'original' : 'translation', text: body, review_status: 'pending'});
      }
      if (!versions.some(v => v.language === 'en')) {
        // the catalogue needs an English basis; a Korean-only row (one 퍼펙트물리 item) stays out until translated
        (books[book.id].held ??= []).push(row.locator); continue;
      }
      // Spans cite this source's own pages: crops and page images. english_page media belong to a separately archived
      // translation (Guo Pei) and figure pages to the figure edition (Savchenko), so neither is a page of this PDF.
      // A row whose pages all fall outside the receipted PDF is held back and listed rather than given a made-up span.
      const pages = PAGE_FIX[book.id + '\0' + row.locator] ?? [...new Set((row.media || []).filter(m => m.kind === 'question_crop' || m.kind === 'source_page')
        .map(m => m.page).filter(p => Number.isSafeInteger(p) && p > 0 && p <= source.page_count))].sort((a, b) => a - b);
      if (!pages.length) { (books[book.id].held ??= []).push(row.locator); continue; }
      const spans = pages.slice(0, 100).map(page => ({page, bbox: [0, 0, 1, 1]}));
      const assets = [];
      if (media) for (const m of row.media || []) {
        if (m.kind !== 'figure' && m.kind !== 'context_figure') continue;
        const bytes = await mediaBytes(media, m);
        assets.push({asset_id: 'pack-media-' + m.id, role: 'figure', mime_type: 'image/webp', sha256: m.sha256,
          inline_base64: bytes.toString('base64'), byte_length: bytes.length, spans: [{page: pages[0], bbox: [0, 0, 1, 1]}]});
      }
      books[book.id].figures += assets.length;
      books[book.id].english += versions.some(v => v.language === 'en');
      books[book.id].korean += versions.some(v => v.language === 'ko');
      questions.push({source: ref, locator: row.locator, original_number: String(row.number), chapter: row.chapter || null,
        kind: KIND[row.kind] ?? 'problem', subjects: rating ? [FIELD_SUBJECT[rating.field]] : undefined,
        level: source.level, spans, review_status: 'pending', versions, assets, ...(media ? {assets_complete: true} : {}),
        context: {source_image_checked: /source|editorial/.test(row.en?.review_status ?? ''),
          review_notes: ['members-only textbook pack ' + pack.release.slice(0, 12) + ' (' + book.id + ' #' + row.ordinal + ')'],
          ...(row.label ? {topics: [String(row.label).slice(0, 200)]} : {})}});
      books[book.id][rating ? 'rated' : 'unrated']++;
    }
    // the source is complete only when every pack row came in; its expected count is what was actually imported
    const imported = books[book.id].rated + books[book.id].unrated;
    source.expected_question_count = imported;
    source.extraction_complete = imported === book.count;
  }
  const manifest = {version: 1, sources}, questionFile = {version: 1, questions};
  const normalized = sources.length ? normalizeImport(manifest, questionFile) : {version: 1, sources: [], questions: []};
  const byId = new Map(normalized.sources.map(s => [s.id, s]));
  const documents = [], facets = [], policies = [], locators = [], presentations = [];
  const bookOf = new Map(Object.entries(books).map(([b, v]) => [v.source_id, b]));
  for (const s of normalized.sources) {
    const [en, ko, author] = PRESENTATION[bookOf.get(s.id)];
    presentations.push([s.id, en, ko, author ? en + ' · ' + author : en, author, author ? 'author' : '', null, 'physics', s.sha256,
      JSON.stringify({members_only: true, pack: pack.release}), timestamp]);
  }
  for (const q of normalized.questions) {
    const s = byId.get(q.source_id), book = bookOf.get(q.source_id), rating = ledgers.get(book + '\0' + q.locator);
    locators.push({book, locator: q.locator, question_id: q.id, rating: rating?.rating ?? null});
    for (const v of q.versions) documents.push({question_id: q.id, source_id: q.source_id, language: v.language, text: v.text,
      text_sha256: v.text_sha256, subjects_json: JSON.stringify(q.subjects), locator: q.locator, original_number: q.original_number,
      chapter: q.chapter, level: q.level, source_title: s.title, review_status: v.review_status, unresolved_source: 0});
    if (rating) {
      const basis = q.versions.find(v => v.language === 'en');
      facets.push([q.id, q.source_id, 'physics', JSON.stringify([FIELD_SUBJECT[rating.field]]), siteStars(rating.rating), 'reviewed', 'medium',
        JSON.stringify(rating.tags), '{}', basis.text_sha256, 'claude-private-books-v1',
        JSON.stringify({ledger: 'tools/problem-bank/private-books/ratings', locator: q.locator, read: rating.read}), timestamp, rating.rating]);
    }
    for (const a of q.assets) policies.push([a.id, q.id, a.sha256, 'inline', 'source_verified', JSON.stringify({pack: pack.release, members_only: true}), timestamp]);
  }
  const visibility = normalized.sources.map(s => `INSERT INTO bank_source_visibility(source_id,visibility,updated_at) VALUES(${sqlLiteral(s.id)},'members',${sqlLiteral(timestamp)}) ON CONFLICT(source_id) DO UPDATE SET visibility=excluded.visibility,updated_at=excluded.updated_at;`);
  const facetSql = facets.map(f => `INSERT INTO bank_question_facets(question_id,source_id,collection,subjects_json,stars,difficulty_status,confidence,reason_codes_json,rubric_json,basis_text_sha256,method_version,classification_proof_json,updated_at,rating) VALUES(${f.map(sqlLiteral).join(',')}) ON CONFLICT(question_id) DO UPDATE SET source_id=excluded.source_id,collection=excluded.collection,subjects_json=excluded.subjects_json,stars=excluded.stars,difficulty_status=excluded.difficulty_status,confidence=excluded.confidence,reason_codes_json=excluded.reason_codes_json,basis_text_sha256=excluded.basis_text_sha256,method_version=excluded.method_version,classification_proof_json=excluded.classification_proof_json,updated_at=excluded.updated_at,rating=excluded.rating;`);
  const presentationSql = presentations.map(p => `INSERT INTO bank_source_presentations(source_id,title_en,title_ko,display_title,primary_author,credit_role,edition_label,collection,source_sha256,proof_json,updated_at) VALUES(${p.map(sqlLiteral).join(',')}) ON CONFLICT(source_id) DO UPDATE SET title_en=excluded.title_en,title_ko=excluded.title_ko,display_title=excluded.display_title,primary_author=excluded.primary_author,credit_role=excluded.credit_role,collection=excluded.collection,source_sha256=excluded.source_sha256,proof_json=excluded.proof_json,updated_at=excluded.updated_at;`);
  const policySql = policies.map(p => `INSERT INTO bank_asset_display_policy(asset_id,question_id,sha256,placement,review_status,proof_json,updated_at) VALUES(${p.map(sqlLiteral).join(',')}) ON CONFLICT(asset_id) DO UPDATE SET question_id=excluded.question_id,sha256=excluded.sha256,placement=excluded.placement,review_status=excluded.review_status,proof_json=excluded.proof_json,updated_at=excluded.updated_at;`);
  // The visibility rows come first: once a document exists, it must already be hidden from guests.
  const searchSql = ['-- PRIVATE: members-only textbooks. DO NOT COMMIT.',
    'CREATE TABLE IF NOT EXISTS bank_source_visibility(source_id TEXT PRIMARY KEY,visibility TEXT NOT NULL CHECK(visibility IN (\'members\')),updated_at TEXT NOT NULL);',
    ...visibility, catalogueSql(catalogueRecords(normalized, {timestamp}), {insertOnly: false}), ...facetSql].join('\n') + '\n';
  return {manifest, questionFile, normalized, documents, searchSql, registrySql: ['-- PRIVATE: members-only textbooks. DO NOT COMMIT.', ...presentationSql, ...policySql].join('\n') + '\n',
    locators, report: {release: pack.release, books, skipped, sources: normalized.sources.length, questions: normalized.questions.length,
      rated: facets.length, figures: policies.length}};
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) {
  const args = process.argv.slice(2), flag = name => { const i = args.indexOf(name); return i < 0 ? null : args.splice(i, 2)[1]; };
  const packDir = flag('--pack'), sourcesFile = flag('--sources'), out = flag('--out'), release = flag('--release'), media = flag('--media');
  if (!packDir || !sourcesFile || !out || args.length) fail('usage: build-import.mjs --pack PACK --sources SOURCES.json --out OUT [--release SHA] [--media FOLDER]');
  // optional text fixes, fetched by fetch-intake.py next to the pack: {"rows": [{book, locator, en, ko}]}
  const fixFile = path.join(path.dirname(path.resolve(packDir)), 'text-fixes.json'), fixes = {};
  try { for (const f of JSON.parse(await readFile(fixFile, 'utf8')).rows) fixes[f.book + '\0' + f.locator] = f; } catch (e) { if (e.code !== 'ENOENT') throw e; }
  const result = await buildImport(await readPack(packDir, {release}), JSON.parse(await readFile(sourcesFile, 'utf8')), await readLedgers(), {media, fixes});
  const first = await privateOutput(path.join(out, 'import-manifest.json'));
  await mkdir(path.dirname(first), {recursive: true});
  const write = (name, body) => writeFile(path.join(path.dirname(first), name), body, {mode: 0o600});
  await write('import-manifest.json', JSON.stringify(result.manifest));
  await write('import-questions.json', JSON.stringify(result.questionFile));
  await write('search-documents.jsonl', result.documents.map(d => JSON.stringify(d)).join('\n') + '\n');
  await write('search-members.sql', result.searchSql);
  await write('registry-members.sql', result.registrySql);
  await write('locators.json', JSON.stringify(result.locators));
  await write('report.json', JSON.stringify(result.report, null, 1));
  console.log(JSON.stringify(result.report));
}
