// The camera search's photos: kept for every member (90 days), marked for training only with the member's own switch
// (a year), unmarked when it goes off, swept by age, and gone with the account. Real SQLite, an in-memory R2.
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import test from 'node:test';
import worker from './src/index.js';
import { scanPurge, SERVICE_KEEP_SEC, cleanProblems } from './src/scan-samples.js';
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
