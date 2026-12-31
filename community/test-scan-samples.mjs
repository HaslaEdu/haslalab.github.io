// The camera search's photos: kept for every member (90 days), marked for training only with the member's own switch
// (a year), unmarked when it goes off, swept by age, and gone with the account. Real SQLite, an in-memory R2.
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import test from 'node:test';
import worker from './src/index.js';
import { scanPurge, SERVICE_KEEP_SEC, cleanProblems, wholeProblems, geminiLocate, joinReading } from './src/scan-samples.js';
import { TERMS_VERSION, TRAIN_KEEP_SEC } from './src/consent.js';

function fixture() {
  const sql = new DatabaseSync(':memory:');
  const migrations = new URL('./migrations/', import.meta.url);
  for (const name of readdirSync(migrations).filter(n => n.endsWith('.sql')).sort()) sql.exec(readFileSync(new URL(name, migrations), 'utf8'));
  const DB = {
    prepare(query) {
      const statement = sql.prepare(query), make = args => ({
        bind: (...values) => make(values),
        async first() { return statement.get(...args) || null; },
        async all() { return { results: statement.all(...args).map(row => ({ ...row })) }; },
        async run() { const r = statement.run(...args); return { success: true, meta: { changes: r.changes, last_row_id: Number(r.lastInsertRowid) } }; },
        execute() { return statement.columns().length ? this.all() : this.run(); },
      });
      return make([]);
    },
    async batch(list) { sql.exec('BEGIN'); try { const out = []; for (const s of list) out.push(await s.execute()); sql.exec('COMMIT'); return out; } catch (e) { sql.exec('ROLLBACK'); throw e; } },
  };
  const at = Math.floor(Date.now() / 1000), tokens = { a: 'a'.repeat(48), b: 'b'.repeat(48) };
  for (const [id, k] of [[1, 'a'], [2, 'b']]) {
    sql.prepare('INSERT INTO users(id,username,nickname,pw,role,created_at) VALUES(?,?,?,?,?,?)').run(id, 'u' + id, 'Member ' + id, 'h', 'user', at);
    sql.prepare('INSERT INTO sessions(token_hash,user_id,created_at,expires_at) VALUES(?,?,?,?)').run(createHash('sha256').update(tokens[k]).digest('base64url'), id, at, at + 3600);
  }
  const files = new Map();
  const LAB_PAGES = { async put(k, v) { files.set(k, v); }, async delete(k) { for (const x of [].concat(k)) files.delete(x); }, async get(k) { return files.get(k) || null; } };
  const env = { DB, LAB_PAGES, ALLOWED_ORIGINS: 'https://haslalab.org' };
  globalThis.caches = { default: { async match() { return null; }, async put() {} } };
  const req = async (path, method = 'GET', body, who, type) => {
    const headers = { 'Cache-Control': 'no-cache' }; if (who) headers.Authorization = 'Bearer ' + tokens[who];
    let payload; if (body instanceof FormData) payload = body; else if (body instanceof Uint8Array) { payload = body; headers['Content-Type'] = type || 'image/jpeg'; } else if (body) { payload = JSON.stringify(body); headers['Content-Type'] = 'application/json'; }
    return worker.fetch(new Request('https://worker.local/api' + path, { method, headers, body: payload }), env);
  };
  return { sql, req, env, files, at };
}
const JPEG = new Uint8Array([255, 216, 255, 224, 0, 16, 74, 70, 73, 70, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0, 255, 217]);
const form = (meta = { crop: { x: 0.1, y: 0.3, w: 0.8, h: 0.25 }, lang: 'ko' }, img = JPEG) => {
  const f = new FormData(); f.set('image', new File([img], 'p.jpg', { type: 'image/jpeg' })); f.set('meta', JSON.stringify(meta)); return f;
};

test('every member\'s photo is kept with its crop, transcript and results; training only with the switch on', async () => {
  const h = fixture();
  assert.equal((await h.req('/scan/samples', 'POST', form())).status, 401);
  const a = await h.req('/scan/samples', 'POST', form(), 'a');
  assert.equal(a.status, 200, await a.clone().text());
  const first = await a.json();
  assert.equal(first.train, false, 'no switch, no training');
  assert.equal(h.files.size, 1);
  const row = h.sql.prepare('SELECT * FROM scan_samples WHERE id=?').get(first.id);
  assert.deepEqual(JSON.parse(row.crop), { x: 0.1, y: 0.3, w: 0.8, h: 0.25 }); assert.equal(row.lang, 'ko'); assert.equal(row.user_id, 1);
  assert.equal((await h.req('/scan/samples', 'POST', form({}, new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])), 'a')).status, 400, 'an image only');
  // the search's transcript and results, then the problem opened
  assert.equal((await h.req(`/scan/samples/${first.id}`, 'PATCH', { ocr_text: '질량 m인 물체가', ocr_model: 'gemini', results: [{ id: 'q1', sim: 0.91 }, { id: 'q2', sim: 0.4 }] }, 'a')).status, 200);
  assert.equal((await h.req(`/scan/samples/${first.id}`, 'PATCH', { chosen: 'q1' }, 'a')).status, 200);
  assert.equal((await h.req(`/scan/samples/${first.id}`, 'PATCH', { chosen: 'q2' }, 'b')).status, 403, 'only the member');
  const saved = h.sql.prepare('SELECT ocr_text,results,chosen FROM scan_samples WHERE id=?').get(first.id);
  assert.equal(saved.ocr_text, '질량 m인 물체가'); assert.equal(saved.chosen, 'q1'); assert.equal(JSON.parse(saved.results)[0].sim, 0.91);
  // the switch needs the terms; then later photos are training copies
  assert.equal((await h.req('/scan/consent', 'POST', { train: true }, 'a')).status, 403);
  h.sql.prepare('INSERT INTO user_consents(user_id,terms_version,agreed_at) VALUES(1,?,?)').run(TERMS_VERSION, h.at);
  assert.equal((await (await h.req('/scan/consent', 'POST', { train: true }, 'a')).json()).train, true);
  assert.equal((await (await h.req('/scan/consent', 'GET', null, 'a')).json()).train, true);
  const second = await (await h.req('/scan/samples', 'POST', form(), 'a')).json();
  assert.equal(second.train, true);
  assert.equal(h.sql.prepare('SELECT train FROM scan_samples WHERE id=?').get(first.id).train, 0, 'earlier photos stay service copies');
  // switched off: nothing is used for training any more
  await h.req('/scan/consent', 'POST', { train: false }, 'a');
  assert.equal(h.sql.prepare('SELECT SUM(train) AS n FROM scan_samples').get().n, 0);
});

test('the sweep keeps service copies 90 days and training copies a year; deleting the account deletes them', async () => {
  const h = fixture();
  await h.req('/scan/consent', 'GET', null, 'a');
  h.sql.prepare('INSERT INTO user_consents(user_id,terms_version,agreed_at) VALUES(1,?,?)').run(TERMS_VERSION, h.at);
  const one = await (await h.req('/scan/samples', 'POST', form(), 'a')).json();
  await h.req('/scan/consent', 'POST', { train: true }, 'a');
  const two = await (await h.req('/scan/samples', 'POST', form(), 'a')).json();
  const three = await (await h.req('/scan/samples', 'POST', form(), 'b')).json();
  assert.equal(h.files.size, 3);
  const day = 86400, t = h.at + SERVICE_KEEP_SEC + day;
  assert.equal(await scanPurge(h.env, t), 2, 'both service copies are past 90 days');
  assert.deepEqual(h.sql.prepare('SELECT id FROM scan_samples').all().map(r => r.id), [two.id]);
  assert.equal(h.files.size, 1);
  assert.equal(await scanPurge(h.env, h.at + TRAIN_KEEP_SEC + day), 1);
  assert.equal(h.files.size, 0); void one; void three;
  // account deletion
  h.sql.prepare('UPDATE sessions SET created_at=? WHERE user_id=1').run(Math.floor(Date.now() / 1000));
  await h.req('/scan/samples', 'POST', form(), 'a');
  assert.equal(h.files.size, 1);
  const del = await h.req('/me', 'DELETE', null, 'a');
  assert.equal(del.status, 200, await del.clone().text());
  assert.equal(h.files.size, 0); assert.equal(h.sql.prepare('SELECT COUNT(*) AS n FROM scan_samples').get().n, 0);
});

test('locate keeps the photo like /samples and gives problems only from the reader; boxes are cleaned', async () => {
  const h = fixture();
  assert.equal((await h.req('/scan/locate', 'POST', form())).status, 401);
  const r = await h.req('/scan/locate', 'POST', form(), 'a');
  assert.equal(r.status, 200, await r.clone().text());
  const out = await r.json();
  assert.equal(out.problems, null, 'no reader key: the phone cuts by hand');
  assert.ok(out.id); assert.equal(h.files.size, 1);
  const p = cleanProblems([
    { box_2d: [400, 100, 520, 900], label: '4.37', text: 'Find the potential inside the sphere.' },
    { box_2d: [10, 10, 12, 12], text: 'tiny box' },
    { box_2d: [100, 100, 300], text: 'three numbers' },
    { box_2d: [600, 50, 1400, 950], text: 'past the edge' },
    { box_2d: [700, 100, 800, 900], text: ' a ' },
  ]);
  assert.equal(p.length, 2);
  assert.deepEqual(p[0].box, { x: 0.1, y: 0.4, w: 0.8, h: 0.12 }); assert.equal(p[0].label, '4.37');
  assert.equal(p[1].box.y + p[1].box.h, 1, 'clamped to the photo');
  assert.equal(cleanProblems('x'), null);
});

test('a member finds problems in at most 7 photos a day, counted with the photo reading', async () => {
  const h = fixture(); h.env.GEMINI_API_KEY = 'test';
  const realFetch = globalThis.fetch; globalThis.fetch = async () => new Response('{}', { status: 500 });
  try {
    for (let i = 0; i < 7; i++) assert.equal((await h.req('/scan/locate', 'POST', form(), 'a')).status, 200);
    const over = await h.req('/scan/locate', 'POST', form(), 'a');
    assert.equal(over.status, 429);
    assert.equal(h.sql.prepare("SELECT n FROM ratelimits WHERE k='bank-ocr:1'").get().n, 7, 'the same allowance as the photo reading');
    assert.equal((await h.req('/scan/locate', 'POST', form(), 'b')).status, 200, 'per member');
  } finally { globalThis.fetch = realFetch; }
});

test('history and the note: my searches only, the read text, feedback and saved; a saved one keeps its text past 90 days', async () => {
  const h = fixture();
  const id = (await (await h.req('/scan/samples', 'POST', form(), 'a')).json()).id;
  const other = (await (await h.req('/scan/samples', 'POST', form(), 'b')).json()).id;
  h.sql.prepare("UPDATE scan_samples SET ocr_model='gemini-locate', ocr_text=? WHERE id=?").run(JSON.stringify([{ box: {}, label: '2.40', text: '전하를 띠지 않은 도체 속에 점전하 q가 있다.' }, { box: {}, label: '2.41', text: 'other' }]), id);
  assert.equal((await h.req('/scan/samples/' + id, 'PATCH', { results: [{ id: 'q_a', sim: 0.9 }], feedback: 'right', label: '2.40' }, 'a')).status, 200);
  assert.equal((await h.req('/scan/samples/' + id, 'PATCH', { feedback: 'maybe' }, 'a')).status, 400, 'right, wrong or null only');
  let list = await (await h.req('/scan/history', 'GET', null, 'a')).json();
  assert.equal(list.items.length, 1); assert.equal(list.admin, false);
  assert.deepEqual({ ...list.items[0], at: 0 }, { id, at: 0, label: '2.40', text: '전하를 띠지 않은 도체 속에 점전하 q가 있다.', chosen: null, top: { id: 'q_a', sim: 0.9 }, feedback: 'right', saved: false, image: true });
  assert.equal((await (await h.req('/scan/history?saved=1', 'GET', null, 'a')).json()).items.length, 0);
  assert.equal((await h.req('/scan/samples/' + id + '/image', 'GET', null, 'a')).status, 200);
  assert.equal((await h.req('/scan/samples/' + id + '/image', 'GET', null, 'b')).status, 404, 'not someone else\'s photo');
  assert.equal((await h.req('/scan/samples/' + other + '/image', 'GET', null, 'a')).status, 404);
  assert.equal((await h.req('/scan/misses', 'GET', null, 'a')).status, 403, 'admins only');
  await h.req('/scan/samples/' + id, 'PATCH', { saved: true }, 'a');
  assert.equal((await (await h.req('/scan/history?saved=1', 'GET', null, 'a')).json()).items.length, 1);
  /* past 90 days: the photo goes, the saved row stays as text */
  h.sql.prepare('UPDATE scan_samples SET created_at=created_at-? ').run(SERVICE_KEEP_SEC + 10);
  await scanPurge(h.env, h.at);
  const row = h.sql.prepare('SELECT r2_key, saved FROM scan_samples WHERE id=?').get(id);
  assert.equal(row.r2_key, ''); assert.equal(row.saved, 1);
  assert.equal(h.sql.prepare('SELECT count(*) n FROM scan_samples WHERE id=?').get(other).n, 0, 'an unsaved one goes whole');
  list = await (await h.req('/scan/history?saved=1', 'GET', null, 'a')).json();
  assert.equal(list.items[0].image, false);
  assert.equal((await h.req('/scan/samples/' + id + '/image', 'GET', null, 'a')).status, 404);
});

test('a reader that says it could not read gives no problem', () => {
  assert.deepEqual(cleanProblems([{ box_2d: [200, 250, 830, 860], text: 'The image is too blurry to read the text or identify the problem number.' }]), []);
});

test('the reader\'s page heading and the last look are cleaned; the last look sees only the member\'s own photo', async () => {
  const { cleanPage, cleanVerdict, createScanRouter } = await import('./src/scan-samples.js');
  assert.equal(cleanPage({ contest: '', year: '' }), null); assert.equal(cleanPage('x'), null);
  assert.deepEqual(cleanPage({ contest: ' IPhO 2019 ', year: 2019, code: 'Q2-3', setup: 'a'.repeat(5000) }), { contest: 'IPhO 2019', year: '2019', code: 'Q2-3', title: '', setup: 'a'.repeat(1200) });
  const ids = [1, 2, 3].map(n => ({ id: 'q_' + String(n).repeat(64) }));
  assert.deepEqual(cleanVerdict({ same: 2, similar: [3, 2, 9, 3] }, ids), { same: ids[1].id, similar: [ids[2].id] });
  assert.deepEqual(cleanVerdict({ same: 0 }, ids), { same: null, similar: [] });
  assert.equal(cleanVerdict({ same: 7 }, ids), null); assert.equal(cleanVerdict(null, ids), null);
  const h = fixture(), id = (await (await h.req('/scan/samples', 'POST', form(), 'a')).json()).id;
  for (const [k, v] of h.files) h.files.set(k, { arrayBuffer: async () => new Uint8Array(v).buffer });
  class HttpError extends Error { constructor(s, c) { super(c); this.status = s; } }
  const seen = [], limits = [];
  const route = createScanRouter({ HttpError, needUser: u => { if (!u) throw new HttpError(401, 'login_required'); return u; }, now: () => h.at, limit: async (e, k, n) => limits.push([k, n]),
    match: async (env, photo, q, list) => { seen.push({ photo: !!photo, q, n: list.length }); return { same: list[0].id, similar: [] }; } });
  const env = { ...h.env, GEMINI_API_KEY: 'test' }, body = { sample: id, text: 'Find the critical field.', candidates: [...ids, { id: 'bad', text: 'x' }].map(c => ({ ...c, title: 'T', text: 'statement' })) };
  const ask = (me, b = body, e = env) => route('/api/scan/match', 'POST', b, me, new Request('https://x/'), e);
  await assert.rejects(ask(null), e => e.status === 401);
  assert.equal((await ask({ id: 1, role: 'user' })).verdict.same, ids[0].id);
  assert.deepEqual([seen[0].photo, seen[0].n, limits[0]], [true, 3, ['scan-match:1', 21]]);
  await ask({ id: 2, role: 'user' }); assert.equal(seen[1].photo, false, 'another member\'s photo is never read');
  assert.deepEqual(await ask({ id: 1, role: 'user' }, body, { ...env, GEMINI_API_KEY: '' }), { verdict: null });
  await assert.rejects(ask({ id: 1, role: 'user' }, { text: 'abcdef', candidates: [] }));
});

test('the tasks of one long olympiad problem come back as one cut-out; textbook problems stay apart', () => {
  const page = { code: 'Q2', setup: 'A thin rod of length L hangs from a pivot.' };
  const task = (n, y0, y1) => ({ box_2d: [y0, 120, y1, 900], label: n, text: `Find the quantity ${n}.`, part_of: 'Q2', figure: '' });
  const one = wholeProblems(cleanProblems([task('A.1', 400, 450), task('A.2', 600, 680)]), page, [80, 100, 700, 930]);
  assert.equal(one.length, 1);
  assert.deepEqual(one[0].box, { x: 0.1, y: 0.08, w: 0.83, h: 0.62 });
  assert.equal(one[0].label, 'Q2'); assert.equal(one[0].whole, true);
  assert.equal(one[0].text, 'A thin rod of length L hangs from a pivot.\nA.1 Find the quantity A.1.\nA.2 Find the quantity A.2.');
  /* another problem on the same page stays its own, and a whole-page box that would swallow it is not used */
  const two = wholeProblems(cleanProblems([task('A.1', 100, 200), task('A.2', 250, 400), { box_2d: [600, 100, 900, 900], label: '3', text: 'A ball rolls down.' }]), page, [50, 50, 950, 950]);
  assert.equal(two.length, 2); assert.equal(two[0].box.h, 0.3); assert.deepEqual([two[1].label, two[1].whole], ['3', undefined]);
  const book = cleanProblems([{ box_2d: [100, 100, 300, 900], label: '4.42', text: 'First problem.' }, { box_2d: [320, 100, 500, 900], label: '4.43', text: 'Second problem.' }]);
  assert.deepEqual(wholeProblems(book, null, undefined), book);
  assert.equal(wholeProblems(null, null), null);
});

test('boxes and texts come from two readings at once: the boxes first, then the same problems with their texts', async () => {
  const cuts = { problems: [{ box_2d: [100, 50, 300, 950], label: '3.8', start: '유전체 속의 구형 공동' }, { box_2d: [320, 50, 500, 950], label: '', start: '반복된 전기용량 부호가 반대이고' }, { box_2d: [520, 50, 700, 950], label: '3.20', start: '아무도 읽지 못한' }] };
  const read = { problems: [{ box_2d: [300, 0, 480, 900], label: '3.18', text: '반복된 전기용량 (Stony Brook) 부호가 반대이고 크기가 다른 두 점전하' }, { box_2d: [90, 0, 290, 900], label: '문제 3.8', text: '유전체 속의 구형 공동 (Princeton) 반지름 R인 공동', figure: 'a cavity' }], page: { contest: '', year: '' } };
  let early = null, readDone = false, sawEarly = false;
  const ask = { cuts: async () => ({ raw: cuts }), read: () => new Promise(ok => setTimeout(() => { readDone = true; ok({ raw: read }); }, 20)) };
  const out = await geminiLocate({}, JPEG, 'image/jpeg', c => { early = c; sawEarly = !readDone; }, ask);
  assert.ok(sawEarly, 'the boxes do not wait for the texts'); assert.equal(early.length, 3); assert.equal(early[0].text, undefined);
  assert.deepEqual(out.map(p => p.box), early.map(p => p.box));
  assert.match(out[0].text, /Princeton/); assert.equal(out[0].figure, 'a cavity'); assert.match(out[1].text, /Stony Brook/, 'by its first words'); assert.equal(out[2].text, '', 'read when it is searched');
  /* either reading alone still serves */
  assert.equal((await geminiLocate({}, JPEG, 'image/jpeg', null, { ...ask, cuts: async () => { throw new Error('x'); } })).length, 2);
  assert.equal((await geminiLocate({}, JPEG, 'image/jpeg', null, { ...ask, read: async () => { throw new Error('x'); } })).length, 3);
  assert.equal(await geminiLocate({}, JPEG, 'image/jpeg', null, { cuts: async () => { throw new Error('x'); }, read: async () => { throw new Error('x'); } }), null);
  /* a long problem is one cut in both lines */
  const long = await geminiLocate({}, JPEG, 'image/jpeg', c => { early = c; }, { cuts: async () => ({ raw: { problems: ['B.1', 'B.2'].map((label, i) => ({ box_2d: [300 + 100 * i, 100, 380 + 100 * i, 900], label, start: 'a', part_of: 'Q1' })), page: { code: 'Q1', long_box_2d: [100, 80, 600, 920] } } }),
    read: async () => ({ raw: { problems: ['B.1', 'B.2'].map(label => ({ box_2d: [300, 100, 380, 900], label, text: 'Find the pressure at ' + label, part_of: 'Q1' })), page: { contest: 'ISPhO 2026', year: '2026', code: 'Q1', setup: 'Grains fill a tube.' } } }) });
  assert.equal(early.length, 1); assert.equal(early[0].whole, true); assert.equal(long.length, 1); assert.deepEqual(long[0].box, early[0].box);
  assert.match(long[0].text, /Grains fill a tube[\s\S]*B\.1[\s\S]*B\.2/); assert.equal(long.page.contest, 'ISPhO 2026');
  assert.deepEqual(joinReading([{ box: 1, label: '1', start: '' }], []).map(x => x.text), ['']);
});

test('the phone may take the answer in lines: the boxes, then everything', async () => {
  const h = fixture(); h.env.GEMINI_API_KEY = 'test';
  const realFetch = globalThis.fetch, say = o => Response.json({ candidates: [{ content: { parts: [{ text: JSON.stringify(o) }] }, finishReason: 'STOP' }], usageMetadata: { promptTokenCount: 1, candidatesTokenCount: 1, totalTokenCount: 2 } });
  globalThis.fetch = async (url, init) => /first six words/.test(init.body) ? say({ problems: [{ box_2d: [100, 100, 300, 900], label: '1.1', start: 'A chain of mass' }] }) : say({ problems: [{ box_2d: [90, 90, 300, 900], label: '1.1', text: 'A chain of mass M falls on a scale.' }] });
  try {
    const r = await worker.fetch(new Request('https://worker.local/api/scan/locate', { method: 'POST', headers: { Authorization: 'Bearer ' + 'a'.repeat(48), Accept: 'application/x-ndjson' }, body: form() }), h.env);
    assert.equal(r.status, 200); assert.match(r.headers.get('Content-Type'), /ndjson/);
    const lines = (await r.text()).trim().split('\n').map(l => JSON.parse(l));
    assert.equal(lines.length, 2); assert.equal(lines[0].cuts[0].label, '1.1'); assert.equal(lines[1].problems[0].text, 'A chain of mass M falls on a scale.'); assert.ok(lines[1].id);
    assert.match(h.sql.prepare('SELECT ocr_text FROM scan_samples WHERE id=?').get(lines[1].id).ocr_text, /falls on a scale/);
  } finally { globalThis.fetch = realFetch; }
});
