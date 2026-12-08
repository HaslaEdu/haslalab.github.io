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
