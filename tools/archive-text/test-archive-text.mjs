// node --test tools/archive-text/test-archive-text.mjs — synthetic records only; no PDF, network or database service.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import zlib from 'node:zlib';
import {DatabaseSync} from 'node:sqlite';
import {checkRecord, mathSpans} from './check.mjs';
import {buildImport, registryStatements, renderText, locatorOf} from './build-import.mjs';
import {normalizeImport, applyImport} from '../problem-bank/store.mjs';
import {BANK_REGISTRY_SCHEMA} from '../../community/src/problem-bank-model.js';
import {PROBLEM_BANK_SEARCH_SCHEMA, problemBankRoute} from '../../community/src/problem-bank.js';
import {buildSearchSql, ratingFor, splitSql, MAX_SQL_FILE} from './build-search.mjs';

const sha = b => crypto.createHash('sha256').update(b).digest('hex');
function png(w, h) {
  const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const body = Buffer.concat([Buffer.from(type), data]); const crc = Buffer.alloc(4); crc.writeUInt32BE(zlib.crc32(body)); return Buffer.concat([len, body, crc]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 0;
  const raw = Buffer.alloc((w + 1) * h, 255); for (let y = 0; y < h; y++) raw[y * (w + 1)] = 0;
  return Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
function fixture() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'archive-text-'));
  const bytes = png(3, 2), file = 'figures/test-2020-T1/fig1.png';
  fs.mkdirSync(path.join(root, 'figures/test-2020-T1'), {recursive: true});
  fs.writeFileSync(path.join(root, file), bytes);
  const rec = {format: 'archive-text-v1', id: 'test-2020-T1', contest: 'test', year: 2020, code: 'T1', paper: 'https://example.org/Test_2020_Q1-2.pdf',
    paper_sha256: 'a'.repeat(64), pages: 2, source_language: 'vi', languages: ['vi', 'en', 'ko'], status: 'complete', notes: '',
    problems: [
      {n: '1', points: 2, spans: [{page: 1, bbox: [0, 0, 1, 0.5]}], figures: ['fig1'], blocks: [
        {label: null, points: null, text: {vi: 'Cho $m = 1.5\\ \\mathrm{kg}$.\n{{fig:fig1}}', en: 'Given $m = 1.5\\ \\mathrm{kg}$.\n{{fig:fig1}}', ko: '$m = 1.5\\ \\mathrm{kg}$이다.\n{{fig:fig1}}'}},
        {label: '1a', points: 2, text: {vi: 'Tìm $v$.', en: 'Find $v$.', ko: '$v$를 구하여라.'}}]},
      {n: '2', spans: [{page: 2, bbox: [0, 0, 1, 1]}], blocks: [{label: null, points: null, text: {vi: 'Tìm $$E=mc^2$$', en: 'Find $$E=mc^2$$', ko: '$$E=mc^2$$ 구하여라'}}]}],
    figures: [{id: 'fig1', page: 1, bbox: [0.1, 0.1, 0.5, 0.4], label: {vi: 'Hình 1', en: 'Figure 1', ko: '그림 1'}, givens_only: true, file, sha256: sha(bytes), width: 3, height: 2}]};
  const want = {id: rec.id, contest: 'test', contest_name: 'Test Olympiad', year: 2020, code: 'T1', paper: rec.paper, need: ['vi', 'en', 'ko'], expected_problems: 2, field: 'mechanics'};
  return {root, rec, want, bytes};
}

test('a correct record passes', () => {
  const {root, rec, want} = fixture();
  const r = checkRecord(rec, want, {root});
  assert.deepEqual(r.errors, []);
  assert.equal(r.problems, 2);
  assert.deepEqual(mathSpans('a $x$ b $$y$$'), ['$x$', '$$y$$']);
});

test('the checker refuses changed math, missing languages, wrong counts and stale figures', () => {
  const cases = [
    [rec => { rec.problems[0].blocks[1].text.ko = '$v_0$를 구하여라.'; }, /ko math differs/],
    [rec => { delete rec.problems[0].blocks[1].text.en; }, /en text missing/],
    [rec => { rec.problems.pop(); }, /1 problems, the paper's file name says 2/],
    [rec => { rec.figures[0].sha256 = 'b'.repeat(64); }, /sha256 does not match/],
    [rec => { rec.problems[0].figures = []; }, /not used by any problem|not in this problem's figures/],
    [rec => { rec.problems[0].blocks[0].text.en = 'Given \\frac{1}{2} $m = 1.5\\ \\mathrm{kg}$.\n{{fig:fig1}}'; }, /LaTeX outside/],
    [rec => { rec.problems[1].spans[0].page = 3; }, /outside 1..2/],
    [rec => { rec.languages = ['vi', 'en']; }, /language ko is required/],
    [rec => { rec.status = 'partial'; rec.notes = ''; }, /partial record needs notes/],
  ];
  for (const [mutate, message] of cases) {
    const {root, rec, want} = fixture();
    mutate(rec);
    assert.match(checkRecord(rec, want, {root, katexCheck: false}).errors.join('\n'), message);
  }
});

test('build makes one contest source, one question per problem and figure registry rows that load', async () => {
  const {rec, want, bytes} = fixture();
  const index = new Map([[rec.id, want]]);
  const {manifest, questions, figures} = buildImport([rec], index);
  assert.equal(manifest.sources.length, 1);
  assert.equal(manifest.sources[0].catalogue.kind, 'contest');
  assert.equal(manifest.sources[0].expected_question_count, 2);
  assert.deepEqual(questions.questions.map(q => q.locator), ['theory/T1/1', 'theory/T1/2']);
  assert.equal(locatorOf({...rec, problems: [rec.problems[0]]}, rec.problems[0]), 'theory/T1');
  const ko = renderText(rec, rec.problems[0], 'ko');
  assert.match(ko, /\*\*1a\.\*\* \(2점\) \$v\$를 구하여라\./);
  assert.match(ko, /\[그림 1\]/);
  const normalized = normalizeImport(manifest, questions);
  const db = new DatabaseSync(':memory:');
  try {
    await applyImport(db, normalized);
    assert.equal(db.prepare("SELECT COUNT(*) n FROM bank_question_versions WHERE role='original' AND language='vi'").get().n, 2);
    assert.equal(db.prepare('SELECT COUNT(*) n FROM bank_assets').get().n, 1);
  } finally { db.close(); }
  figures.forEach(x => { x.figure.byte_length = bytes.length; });
  const reg = new DatabaseSync(':memory:');
  try {
    reg.exec(BANK_REGISTRY_SCHEMA);
    for (const s of registryStatements(normalized, figures)) reg.prepare(s.sql).run(...s.params);
    const row = reg.prepare('SELECT * FROM bank_figure_variants').get();
    assert.match(row.id, /^f_[a-f0-9]{64}$/);
    assert.equal(row.object_key, `figures/${sha(bytes)}.png`);
    assert.equal(row.parent_asset_id, normalized.questions[0].assets[0].id);
    assert.equal(reg.prepare('SELECT placement FROM bank_asset_display_policy').get().placement, 'inline');
  } finally { reg.close(); }
});

test('routes and search SQL: canonical ids, en+ko documents, ratings in range, idempotent, and the site lists and reads the source', async () => {
  const {rec, want} = fixture();
  const {manifest, questions} = buildImport([rec], new Map([[rec.id, want]]));
  const normalized = normalizeImport(manifest, questions);
  const databaseId = '00000000-0000-4000-8000-000000000000';
  const ratings = {codex: {[rec.id]: {rating: 4200, by: 'codex'}}, list: new Map()};
  const out = buildSearchSql(normalized, {databaseId, ratings});
  assert.deepEqual([out.counts.routes, out.counts.search_documents, out.counts.catalogue, out.counts.facets], [1, 4, 2, 2]);
  for (const f of [...out.routes, ...out.search]) assert.ok(Buffer.byteLength(f) <= MAX_SQL_FILE);
  assert.ok(![...out.routes, ...out.search].join('\n').match(/\b(?:DELETE|DROP|ALTER)\b/i));
  assert.equal(ratingFor('none', {codex: {}, list: new Map()}).rating, 1500);
  assert.deepEqual(ratingFor('x', {codex: {x: {rating: 2100, by: 'gemini'}}, list: new Map([['x', 1050]])}), {rating: 1050, stars: 1, basis: 'problem_list'});
  assert.deepEqual(splitSql(['a;', 'b;', 'c;'], '-- h\n', 12), ['-- h\na;\nb;\n', '-- h\nc;\n']);

  const registry = new DatabaseSync(':memory:'), search = new DatabaseSync(':memory:');
  try {
    await applyImport(registry, normalized);
    registry.exec(BANK_REGISTRY_SCHEMA);
    registry.exec('CREATE TABLE bank_solution_routes(solution_id TEXT PRIMARY KEY,question_id TEXT,database_name TEXT); CREATE TABLE bank_context_graph_edges(question_id TEXT,target_question_id TEXT,relation TEXT,metadata_json TEXT,proof_json TEXT,updated_at TEXT);');
    search.exec(PROBLEM_BANK_SEARCH_SCHEMA);
    // A production row that is not ours must survive, and a reviewed facet keeps its difficulty.
    search.prepare("INSERT INTO bank_question_facets VALUES('q_other','src_other','physics','[]',2,'reviewed','high','[]','{}','x','m','{}','t',1200)").run();
    for (let pass = 0; pass < 2; pass++) { out.routes.forEach(f => registry.exec(f)); out.search.forEach(f => search.exec(f)); }
    const qids = normalized.questions.map(q => q.id);
    const route = registry.prepare('SELECT * FROM bank_source_routes').get();
    assert.equal(route.source_id, normalized.sources[0].id);
    assert.match(route.source_id, /^src_[a-f0-9]{64}$/);
    assert.equal(route.database_name, 'haslalab-problem-bank');
    assert.equal(route.database_id, databaseId);
    assert.equal(JSON.parse(route.source_json).catalogue.kind, 'contest');
    assert.equal(JSON.parse(route.source_json).local_path, undefined);
    const docs = search.prepare('SELECT question_id,source_id,language,locator FROM bank_search_documents ORDER BY question_id,language').all();
    assert.equal(docs.length, 4);
    for (const d of docs) assert.equal(d.question_id, 'q_' + sha(d.source_id + '\0' + d.locator));
    for (const id of qids) assert.deepEqual(docs.filter(d => d.question_id === id).map(d => d.language), ['en', 'ko']);
    const facets = search.prepare("SELECT * FROM bank_question_facets WHERE question_id!='q_other'").all();
    assert.equal(facets.length, 2);
    for (const f of facets) { assert.ok(f.rating >= 800 && f.rating <= 3500); assert.equal(f.rating, 3500); assert.equal(f.stars, 5); assert.equal(f.collection, 'physics'); assert.equal(f.difficulty_status, 'provisional'); assert.equal(f.confidence, 'medium'); }
    assert.equal(search.prepare("SELECT stars FROM bank_question_facets WHERE question_id='q_other'").get().stars, 2);
    search.prepare("UPDATE bank_question_facets SET difficulty_status='reviewed',stars=3 WHERE question_id=?").run(qids[0]);
    out.search.forEach(f => search.exec(f));
    assert.equal(search.prepare('SELECT stars FROM bank_question_facets WHERE question_id=?').get(qids[0]).stars, 3);
    const cat = search.prepare('SELECT * FROM bank_question_catalogue ORDER BY sort_key').all();
    assert.deepEqual(cat.map(c => [c.source_kind, c.competition, c.year, c.problem_type, c.problem_code, c.discipline]), [['contest', 'test', 2020, 'theory', 'T1/1', 'physics'], ['contest', 'test', 2020, 'theory', 'T1/2', 'physics']]);
    search.exec("INSERT INTO bank_search_fts(bank_search_fts) VALUES('integrity-check')");

    // The Worker's own routes, against these databases, as the site calls them.
    const d1 = db => ({prepare: sql => ({bind: (...args) => ({first: async () => db.prepare(sql).get(...args) ?? null, all: async () => ({results: db.prepare(sql).all(...args)}), run: async () => db.prepare(sql).run(...args)})})});
    const env = {BANK_REGISTRY: d1(registry), BANK_SEARCH: d1(search)};
    const call = async p => { const url = new URL('https://bank.test/api/problem-bank' + p); const r = await problemBankRoute(new Request(url), env, url, {user: null}); assert.equal(r.status, 200, await r.clone().text()); return r.json(); };
    const listed = await call('/sources?kind=contest&collection=physics&lang=ko');
    assert.deepEqual(listed.sources.map(s => [s.id, s.kind, s.competition, s.question_count]), [[route.source_id, 'contest', 'test', 2]]);
    const found = await call('/search?kind=contest&collection=physics&lang=en&sort=source&limit=10');
    assert.deepEqual(found.items.map(x => x.id), cat.map(c => c.question_id));
    assert.ok(found.items.every(x => x.rating >= 800 && x.source_kind === 'contest'));
    const q = await call(`/questions/${qids[0]}?lang=ko&kind=contest&collection=physics`);
    assert.match(JSON.stringify(q), /구하여라/);
  } finally { registry.close(); search.close(); }
});

function jeeFixture() {
  const rating = {rating: 1050, field: 'mechanics', tags: ['work-energy'], why: 'One energy balance with a rolling constraint.'};
  const choice = (label, m) => ({label, text: {en: `$${m}$`, ko: `$${m}$`}});
  const rec = {format: 'archive-text-v1', id: 'jeem-2025-T12', contest: 'jeem', year: 2025, code: 'T12', paper: 'https://nta.ac.in/Download/ExamPaper/Paper_X.pdf',
    paper_sha256: 'c'.repeat(64), pages: 66, source_language: 'en', languages: ['en', 'ko'], status: 'complete', notes: '',
    problems: [
      {n: '26', spans: [{page: 20, bbox: [0, 0, 1, 0.5]}], blocks: [{label: null, points: null, text: {en: 'Find the speed $v$.', ko: '속력 $v$는 얼마인가?'}}],
        choices: [choice('1', 'v = 1'), choice('2', 'v = 2'), choice('3', 'v = 3'), choice('4', 'v = 4')],
        answer: {kind: 'choice', key: '6034213147', accepted: [['2']]}, rating},
      {n: '27', spans: [{page: 21, bbox: [0, 0, 1, 0.5]}], blocks: [{label: null, points: null, text: {en: 'Find $x$ in $\\mathrm{cm}$.', ko: '$x$를 $\\mathrm{cm}$ 단위로 구하여라.'}}],
        answer: {kind: 'numeric', key: '25', accepted: [{value: 25}]}, rating: {...rating, rating: 1200}}],
    figures: []};
  const want = {id: rec.id, contest: 'jeem', contest_name: 'JEE Main', year: 2025, code: 'T12', round: 'Apr 2 · Shift 1', paper: rec.paper, need: ['en', 'ko'],
    whole: true, section: 'physics', level: 'high_school', section_pages: [20, 41], numbers: ['26', '27'], expected_problems: 2,
    answers: {26: rec.problems[0].answer, 27: rec.problems[1].answer}, answer_key: 'https://cdnbbsr.s3waas.gov.in/key.pdf'};
  return {rec, want};
}

test('a JEE record: printed numbers, choices, the official answer and a rating are checked', () => {
  const {rec, want} = jeeFixture();
  assert.deepEqual(checkRecord(rec, want, {katexCheck: false}).errors, []);
  const cases = [
    [rec => { rec.problems[0].answer = {kind: 'choice', key: 'x', accepted: [['3']]}; }, /official key/],
    [rec => { rec.problems[0].choices[1].text.ko = '$v = 5$'; }, /choice \(2\): ko math differs/],
    [rec => { rec.problems[0].choices.pop(); rec.problems[0].answer.accepted = [['4']]; }, /official key|not a choice label/],
    [rec => { delete rec.problems[1].rating; }, /rating/],
    [rec => { rec.problems[1].rating.rating = 1234; }, /multiple of 10/],
    [rec => { rec.problems[1].n = '28'; }, /differ from the paper's/],
    [rec => { rec.problems[1].spans[0].page = 50; }, /outside the physics section/],
  ];
  for (const [mutate, message] of cases) {
    const {rec, want} = jeeFixture();
    mutate(rec);
    assert.match(checkRecord(rec, want, {katexCheck: false}).errors.join('\n'), message);
  }
});

test('a JEE paper becomes bank questions with competition, year, round, number, choices and the official answer', async () => {
  const {rec, want} = jeeFixture();
  const {manifest, questions} = buildImport([rec], new Map([[rec.id, want]]));
  const src = manifest.sources[0];
  assert.equal(src.title, 'JEE Main 2025 Apr 2 · Shift 1 (Physics)');
  assert.equal(src.level, 'high_school');
  assert.equal(src.expected_question_count, undefined); // the PDF also holds chemistry and mathematics
  assert.deepEqual(src.catalogue, {kind: 'contest', competition: 'jeem', year: 2025, round: 'Apr 2 · Shift 1', problem_type: 'theory', discipline: 'physics'});
  const [q1, q2] = questions.questions;
  assert.equal(q1.original_number, '26');
  assert.equal(q1.locator, 'theory/T12/26');
  assert.deepEqual(q1.context.catalogue, {competition: 'jeem', year: 2025, round: 'Apr 2 · Shift 1', problem_type: 'theory', problem_code: 'T12/26', discipline: 'physics'});
  assert.deepEqual(q1.context.answer, {kind: 'choice', key: '6034213147', accepted: [['2']], source: want.answer_key});
  assert.deepEqual(q1.context.choices, ['1', '2', '3', '4']);
  assert.equal(q1.context.problem_list_id, 'jeem-2025-T12-Q26');
  assert.deepEqual(q1.subjects, ['classical_mechanics']);
  assert.match(q1.versions.find(v => v.language === 'en').text, /^Find the speed \$v\$\.\n\n\(1\) \$v = 1\$\n\(2\) \$v = 2\$/);
  assert.doesNotMatch(JSON.stringify(q1.versions), /6034213147/);
  assert.deepEqual(q2.context.answer.accepted, [{value: 25}]);
  const normalized = normalizeImport(manifest, questions);
  assert.equal(normalized.questions[0].context.catalogue.round, 'Apr 2 · Shift 1');
  const db = new DatabaseSync(':memory:');
  try { await applyImport(db, normalized); assert.equal(db.prepare('SELECT COUNT(*) n FROM bank_questions').get().n, 2); } finally { db.close(); }
  const list = new Map([['jeem-2025-T12-Q26', 1050], ['jeem-2025-T12', 1800]]);
  assert.equal(ratingFor('jeem-2025-T12', {codex: {}, list}, 'jeem-2025-T12-Q26').rating, 1050);
  assert.equal(ratingFor('jeem-2025-T12', {codex: {}, list}, 'jeem-2025-T12-Q99').rating, 1800);
  const out = buildSearchSql(normalized, {databaseId: '00000000-0000-4000-8000-000000000000', ratings: {codex: {}, list}});
  assert.equal(out.counts.facets, 2);
});
