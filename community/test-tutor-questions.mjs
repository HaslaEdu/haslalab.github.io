// Photo questions go to a tutor (verified teacher or olympiad medalist) who reads the asker's language; with no tutor
// in that language the question waits in that language's open list. Real SQLite.
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import test from 'node:test';
import worker from './src/index.js';
import { readerLang, readerLangs, pickTutor } from './src/tutor-questions.js';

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
  const at = Math.floor(Date.now() / 1000), tokens = { a: 'a'.repeat(48), b: 'b'.repeat(48), c: 'c'.repeat(48), d: 'd'.repeat(48), e: 'e'.repeat(48) };
  for (const [id, k] of [[1, 'a'], [2, 'b'], [3, 'c'], [4, 'd'], [5, 'e']]) {
    sql.prepare('INSERT INTO users(id,username,nickname,pw,role,created_at) VALUES(?,?,?,?,?,?)').run(id, 'u' + id, 'Member ' + id, 'h', 'user', at);
    sql.prepare('INSERT INTO sessions(token_hash,user_id,created_at,expires_at) VALUES(?,?,?,?)').run(createHash('sha256').update(tokens[k]).digest('base64url'), id, at, at + 3600);
  }
  const env = { DB, ALLOWED_ORIGINS: 'https://haslalab.org' };
  globalThis.caches = { default: { async match() { return null; }, async put() {} } };
  const req = async (path, method = 'GET', body, who, type) => {
    const headers = { 'Cache-Control': 'no-cache' }; if (who) headers.Authorization = 'Bearer ' + tokens[who];
    let payload; if (body instanceof Uint8Array) { payload = body; headers['Content-Type'] = type || 'image/jpeg'; } else if (body) { payload = JSON.stringify(body); headers['Content-Type'] = 'application/json'; }
    return worker.fetch(new Request('https://worker.local/api' + path, { method, headers, body: payload }), env);
  };
  return { sql, req, at };
}

function setup() {
  const h = fixture(), { sql, at } = h;
  sql.exec(`CREATE TABLE IF NOT EXISTS entitlements(id INTEGER PRIMARY KEY AUTOINCREMENT,user_id INTEGER NOT NULL,kind TEXT NOT NULL,starts_at INTEGER NOT NULL,ends_at INTEGER,source TEXT NOT NULL,ref TEXT,created_at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS olympiad_badges(id INTEGER PRIMARY KEY AUTOINCREMENT,user_id INTEGER NOT NULL,comp TEXT NOT NULL,year INTEGER NOT NULL,result TEXT,evidence TEXT,status TEXT NOT NULL DEFAULT 'pending',worn INTEGER NOT NULL DEFAULT 0,review_note TEXT,reviewer_id INTEGER,created_at INTEGER NOT NULL,decided_at INTEGER);
    CREATE TABLE IF NOT EXISTS learner_profile(user_id INTEGER PRIMARY KEY,country TEXT,daily_goal INTEGER,updated_at INTEGER,ui_lang TEXT);`);
  // 2: Korean teacher; 3: English-reading gold medalist; 4: Korean bronze medalist; 5: a pending (not yet approved) badge
  sql.prepare("INSERT INTO entitlements(user_id,kind,starts_at,ends_at,source,created_at) VALUES(2,'teacher',?,NULL,'admin',?)").run(at - 10, at);
  sql.prepare("INSERT INTO olympiad_badges(user_id,comp,year,result,status,created_at) VALUES(3,'ipho',2025,'gold','approved',?)").run(at);
  sql.prepare("INSERT INTO olympiad_badges(user_id,comp,year,result,status,created_at) VALUES(4,'kpho',2024,'bronze','approved',?)").run(at);
  sql.prepare("INSERT INTO olympiad_badges(user_id,comp,year,result,status,created_at) VALUES(5,'ipho',2025,'gold','pending',?)").run(at);
  sql.prepare("INSERT INTO learner_profile(user_id,country,ui_lang) VALUES(2,'KR','ko'),(3,'US','en'),(4,'KR',NULL)").run();
  return h;
}
const ask = async (h, who, title, body, lang) => {
  const post = await (await h.req('/posts', 'POST', { board: 'qna', title, body, lang }, who)).json();
  const res = await h.req('/tutor/ask', 'POST', { post_id: post.id }, who);
  return { id: post.id, status: res.status, out: await res.json() };
};

test('a tutor reads the language they chose and their country\'s; English when neither is known', () => {
  assert.deepEqual(readerLangs({ ui_lang: 'en', country: 'KR' }), ['en', 'ko']);
  assert.deepEqual(readerLangs({ country: 'JP' }), ['ja']);
  assert.deepEqual(readerLangs({ ui_lang: 'es', country: 'MX' }), ['es']);
  assert.deepEqual(readerLangs({ country: 'NG' }), ['en']);
  assert.equal(readerLang({}), 'en');
  const ts = [{ id: 1, ui_lang: 'ko', load: 0 }, { id: 2, ui_lang: 'ko', load: 3 }, { id: 3, ui_lang: 'en', load: 0 }, { id: 4, ui_lang: 'ko', load: 0 }];
  assert.equal(pickTutor(ts, 'ko', 1, 0).id, 4, 'not the asker, fewest questions');
  assert.equal(pickTutor(ts, 'en', 1, 0.9).id, 3);
  assert.equal(pickTutor(ts, 'es', 1), null);
});

test('a Korean question goes to a Korean tutor, an English one to the English tutor, the inbox tells them', async () => {
  const h = setup();
  const ko = await ask(h, 'a', '운동량 질문', '이 문제에서 운동량 보존이 왜 성립하나요?', 'ko');
  assert.equal(ko.status, 200, JSON.stringify(ko.out));
  assert.equal(ko.out.lang, 'ko'); assert.equal(ko.out.tutors, 2, 'the teacher and the bronze medalist read Korean');
  assert.ok(['Member 2', 'Member 4'].includes(ko.out.tutor?.nickname), JSON.stringify(ko.out));
  const en = await ask(h, 'a', 'Momentum question', 'Why is momentum conserved in this collision problem?', 'en');
  assert.equal(en.out.lang, 'en'); assert.equal(en.out.tutor?.nickname, 'Member 3');
  // the same post again: the same tutor, no second assignment
  const again = await (await h.req('/tutor/ask', 'POST', { post_id: en.id }, 'a')).json();
  assert.equal(again.tutor?.nickname, 'Member 3');
  // the second Korean question goes to the other Korean tutor (fewest questions)
  const ko2 = await ask(h, 'a', '전기장 질문', '이 도체 구 안의 전기장은 왜 0인가요?', 'ko');
  assert.notEqual(ko2.out.tutor?.nickname, ko.out.tutor?.nickname);
  const inbox = await (await h.req('/me/inbox', 'GET', null, 'c')).json();
  assert.deepEqual(inbox.items.filter(x => x.kind === 'tutor').map(x => x.post_id), [en.id]);
  const queue = await (await h.req('/tutor/queue', 'GET', null, 'c')).json();
  assert.equal(queue.tutor, true); assert.equal(queue.lang, 'en');
  assert.deepEqual(queue.items.map(x => [x.post_id, x.mine]), [[en.id, true]], 'only English questions');
  const koQueue = await (await h.req('/tutor/queue', 'GET', null, 'b')).json();
  assert.equal(koQueue.lang, 'ko'); assert.ok(koQueue.items.every(x => x.post_id !== en.id));
  assert.equal((await (await h.req('/tutor/queue', 'GET', null, 'e')).json()).tutor, false, 'a pending badge is not a tutor yet');
  assert.equal((await (await h.req('/tutor/queue', 'GET', null, 'a')).json()).tutor, false);
});

test('only the asker, only Q&A, and a language with no tutor waits in the open list', async () => {
  const h = setup();
  const post = await (await h.req('/posts', 'POST', { board: 'qna', title: 'q', body: '질문입니다 운동량' }, 'a')).json();
  assert.equal((await h.req('/tutor/ask', 'POST', { post_id: post.id })).status, 401);
  assert.equal((await h.req('/tutor/ask', 'POST', { post_id: post.id }, 'b')).status, 403);
  const free = await (await h.req('/posts', 'POST', { board: 'free', title: 't', body: 'b' }, 'a')).json();
  assert.equal((await h.req('/tutor/ask', 'POST', { post_id: free.id }, 'a')).status, 400);
  h.sql.exec("DELETE FROM entitlements; DELETE FROM olympiad_badges WHERE user_id=4");
  const ko = await ask(h, 'a', '질문', '한국어 튜터가 없는 경우의 질문입니다', 'ko');
  assert.equal(ko.out.tutor, null); assert.equal(ko.out.tutors, 0);
  // a Korean tutor who joins later sees it in the open list
  h.sql.prepare("INSERT INTO entitlements(user_id,kind,starts_at,ends_at,source,created_at) VALUES(2,'teacher',?,NULL,'admin',?)").run(h.at - 10, h.at);
  const queue = await (await h.req('/tutor/queue', 'GET', null, 'b')).json();
  assert.deepEqual(queue.items.map(x => [x.post_id, x.mine]), [[ko.id, false]]);
  // a Japanese question: none of the tutors reads Japanese, so it waits; a Japanese-reading tutor then sees it
  const ja = await ask(h, 'a', '運動量の質問', 'この衝突でなぜ運動量が保存されるのですか', 'ja');
  assert.equal(ja.out.lang, 'ja'); assert.equal(ja.out.tutor, null);
  assert.ok(!(await (await h.req('/tutor/queue', 'GET', null, 'b')).json()).items.some(x => x.post_id === ja.id));
  h.sql.exec("UPDATE learner_profile SET ui_lang='ja' WHERE user_id=2");
  const jq = await (await h.req('/tutor/queue', 'GET', null, 'b')).json();
  assert.deepEqual(jq.langs, ['ja', 'ko']); assert.ok(jq.items.some(x => x.post_id === ja.id && x.lang === 'ja'));
  // a Spanish question goes to the tutor in Mexico
  h.sql.exec("INSERT INTO learner_profile(user_id,country) VALUES(5,'MX')");
  h.sql.exec("UPDATE olympiad_badges SET status='approved' WHERE user_id=5");
  const es = await ask(h, 'a', 'Pregunta de momento', '¿Por qué se conserva el momento en este choque?', 'es');
  assert.equal(es.out.lang, 'es'); assert.equal(es.out.tutor?.nickname, 'Member 5');
  // deleting the post removes the question
  assert.equal((await h.req(`/posts/${ko.id}`, 'DELETE', null, 'a')).status, 200);
  assert.ok(!(await (await h.req('/tutor/queue', 'GET', null, 'b')).json()).items.some(x => x.post_id === ko.id));
});
