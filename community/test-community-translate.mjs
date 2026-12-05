import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, readdirSync } from 'node:fs';
import worker from './src/index.js';
import { PRACTICE_SCHEMA } from './src/practice-progress.js';
import { GRADE_SCHEMA } from './src/practice-grade.js';
import { LEAGUE_SCHEMA } from './src/league.js';
import { LEARN_SCHEMA, takeQuota, giveQuotaBack, addBonus, GRADE_FREE } from './src/learn-services.js';
import { guessLang, postLang, translateWith, plausible } from './src/community-translate.js';

globalThis.caches = { default: { async match() {}, async put() {} } };
const sql = new DatabaseSync(':memory:');
for (const f of readdirSync(new URL('./migrations/', import.meta.url)).filter(f => /^\d{4}_.*\.sql$/.test(f)).sort())
  sql.exec(readFileSync(new URL('./migrations/' + f, import.meta.url), 'utf8'));
for (const s of [...PRACTICE_SCHEMA, ...GRADE_SCHEMA, ...LEAGUE_SCHEMA, ...LEARN_SCHEMA]) sql.exec(s);
const DB = {
  prepare(query) {
    const st = sql.prepare(query);
    const make = args => ({
      bind: (...v) => make(v),
      async first() { return st.get(...args) || null; },
      async all() { return { results: st.all(...args) }; },
      async run() { const r = st.run(...args); return { success: true, meta: { changes: r.changes, last_row_id: Number(r.lastInsertRowid) } }; },
      exec() { if (st.columns().length) return { results: st.all(...args) }; const r = st.run(...args); return { results: [], meta: { changes: r.changes, last_row_id: Number(r.lastInsertRowid) } }; },
    });
    return make([]);
  },
  async batch(list) { sql.exec('BEGIN'); try { const out = list.map(s => s.exec()); sql.exec('COMMIT'); return out; } catch (e) { sql.exec('ROLLBACK'); throw e; } },
};
const modelCalls = [];
/* a stand-in model: titles come back as a JSON array with a prefix, other text with a prefix; no network */
const AI = { async run(model, input) {
  const sys = input.messages[0].content, user = input.messages.at(-1).content; modelCalls.push({ sys, user });
  if (/JSON array/.test(sys)) return { response: JSON.stringify(JSON.parse(user).map(t => '[ko] ' + t)) };
  return { response: '[ko] ' + user };
} };
const env = { DB, AI, ALLOWED_ORIGINS: 'http://localhost:8765', LAB_KEEP_HOURS: 'off' };
const T0 = Math.floor(Date.now() / 1000);
const users = { admin: 1, writer: 2, reader: 3 };
const tokens = {};
for (const [name, id] of Object.entries(users)) {
  const created = name === 'old' ? T0 - 40 * 86400 : T0 - 3600;
  sql.prepare('INSERT INTO users(id,username,nickname,pw,role,created_at) VALUES(?,?,?,?,?,?)').run(id, name + '_login', 'Nick ' + name, 'x', name === 'admin' ? 'admin' : 'user', created);
  const token = (name + 'tok').padEnd(40, 'z');
  tokens[name] = token;
  const h = Buffer.from(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token))).toString('base64url');
  sql.prepare('INSERT INTO sessions(token_hash,user_id,created_at,expires_at) VALUES(?,?,?,?)').run(h, id, T0, T0 + 86400);
  if (name !== 'unverified') sql.prepare('INSERT INTO account_emails(user_id,email,verified_at) VALUES(?,?,?)').run(id, name + '@example.test', T0 - 3000);
}
async function call(who, method, path, body, { ip = '10.0.0.' + (users[who] || 99) } = {}) {
  const headers = { 'CF-Connecting-IP': ip };
  if (who && tokens[who]) headers.Authorization = 'Bearer ' + tokens[who];
  if (body) headers['Content-Type'] = 'application/json';
  const r = await worker.fetch(new Request('http://worker.local' + path, { method, headers, body: body ? JSON.stringify(body) : undefined }), env);
  return { status: r.status, data: await r.json() };
}

// The community's machine translation (src/community-translate.js) and the one feed in every language (public-data.js),
// through the real Worker and in-memory SQLite with a stand-in model. Run: node --test test-community-translate.mjs
const post = async (who, title, body, lang) => (await call(who, 'POST', '/api/posts', { board: 'free', tag: 'gen', title, body, lang })).data.id;

test('the letters decide a post\'s language; a reader language other than Korean or English is the writer\'s own', () => {
  assert.equal(guessLang('회전 좌표계에서 코리올리 힘 질문'), 'ko');
  assert.equal(guessLang('लेंस का फोकस दूरी कैसे निकालें'), 'hi');
  assert.equal(guessLang('Làm sao tính lực Coriolis?'), 'vi');
  assert.equal(guessLang('ベクトルの問題です'), 'ja');
  assert.equal(guessLang('How do I find $v_0$?'), 'en');
  assert.equal(postLang('ko', 'How do I find v?', ''), 'en', 'English written on the Korean page is English');
  assert.equal(postLang('es', '¿Cómo calculo la velocidad?', ''), 'es');
  assert.equal(postLang('vi', '질문 있어요', ''), 'ko');
  assert.equal(postLang('xx', 'hello', ''), 'en');
});

test('one feed in every language: lang=all lists them all with their language, and boards count them all', async () => {
  const a = await post('writer', '코리올리 힘 질문', '회전 좌표계에서 $F=-2m\\omega\\times v$ 가 왜 나오나요?', 'ko');
  const b = await post('writer', 'Làm sao tính lực Coriolis?', 'Tôi không hiểu $\\omega$.', 'vi');
  const c = await post('writer', 'Lens question', 'What is the focal length?', 'ko');
  const ko = (await call(null, 'GET', '/api/posts?lang=ko')).data.posts.map(p => p.id);
  assert.deepEqual(ko, [a]);
  const all = (await call(null, 'GET', '/api/posts?lang=all&nl=ko')).data.posts;
  assert.deepEqual(all.map(p => [p.id, p.lang]), [[c, 'en'], [b, 'vi'], [a, 'ko']]);
  const boards = (await call(null, 'GET', '/api/boards?lang=all')).data.boards;
  assert.equal(boards.find(x => x.board === 'free').n, 3);
});

test('translation: titles in one model call, text already in the reader\'s language is left alone, math is kept, and the cache is shared', async () => {
  const ids = (await call(null, 'GET', '/api/posts?lang=all&nl=ko')).data.posts.map(p => p.id);
  modelCalls.length = 0;
  const r = (await call('reader', 'POST', '/api/community/translate', { to: 'ko', titles: ids })).data;
  assert.equal(modelCalls.length, 1, 'one call for every title on the page');
  const [c, b, a] = ids;
  assert.equal(r.titles[a], undefined, 'a Korean title is not sent to Korean readers');
  assert.equal(r.titles[b], '[ko] Làm sao tính lực Coriolis?');
  assert.equal(r.titles[c], '[ko] Lens question');
  const again = (await call(null, 'POST', '/api/community/translate', { to: 'ko', titles: ids }, { ip: '10.9.9.9' })).data;
  assert.deepEqual(again.titles, r.titles); assert.equal(modelCalls.length, 1, 'a guest reads the cached translation without a model call');
  const p = (await call(null, 'POST', '/api/community/translate', { to: 'ko', posts: [b] })).data.posts[b];
  assert.equal(p.title, '[ko] Làm sao tính lực Coriolis?'); assert.equal(p.body, '[ko] Tôi không hiểu $\\omega$.');
  const toEn = (await call(null, 'POST', '/api/community/translate', { to: 'en', posts: [a] })).data.posts[a];
  assert.match(toEn.body, /\$F=-2m\\omega\\times v\$/, 'LaTeX is kept as it was');
});

test('comments are translated by id; unknown languages, ids and oversized requests are refused or ignored', async () => {
  const id = (await call(null, 'GET', '/api/posts?lang=all&nl=ko')).data.posts.at(-1).id;
  const cm = (await call('writer', 'POST', `/api/posts/${id}/comments`, { body: 'Thanks, that helped a lot' })).data;
  const cid = cm.comment?.id || cm.id;
  const r = (await call('reader', 'POST', '/api/community/translate', { to: 'ko', comments: [cid, 999999] })).data;
  assert.equal(r.comments[cid], '[ko] Thanks, that helped a lot');
  assert.equal(r.comments[999999], undefined);
  assert.equal((await call('reader', 'POST', '/api/community/translate', { to: 'klingon', titles: [id] })).status, 400);
  assert.equal((await call('reader', 'POST', '/api/community/translate', { to: 'ko', posts: [1, 2, 3] })).status, 400);
  assert.equal((await call('reader', 'GET', '/api/community/translate')).status, 405);
  const none = (await call('reader', 'POST', '/api/community/translate', { to: 'ko', texts: ['free text is never translated here'] })).data;
  assert.deepEqual(none, { to: 'ko', titles: {}, posts: {}, comments: {} });
});

test('Gemini translates when the server has its key, the Workers AI model when it fails, and a wild output is refused', async () => {
  const seen = [], realFetch = globalThis.fetch;
  globalThis.fetch = async (url, init) => { seen.push({ url: String(url), body: JSON.parse(init.body), key: init.headers['x-goog-api-key'] });
    return seen.length === 1 ? new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: '코리올리 힘' }] } }] }), { status: 200 }) : new Response('{}', { status: 503 }); };
  try {
    const e = { AI, GEMINI_API_KEY: 'test-key', GEMINI_BASE: 'http://gemini.local' };
    assert.equal(await translateWith(e, 'sys', 'Coriolis force', 100), '코리올리 힘');
    assert.match(seen[0].url, /^http:\/\/gemini\.local\/gemini-3\.1-flash-lite:generateContent$/); assert.equal(seen[0].key, 'test-key');
    assert.equal(seen[0].body.systemInstruction.parts[0].text, 'sys');
    assert.equal(await translateWith(e, 'sys', 'Coriolis force', 100), '[ko] Coriolis force', 'a Gemini failure falls back to Workers AI');
  } finally { globalThis.fetch = realFetch; }
  assert.equal(plausible('Coriolis force', '코리올리 힘'), true);
  assert.equal(plausible('A long question about rotating frames and the sign of the Coriolis term', '네'), false);
  assert.equal(plausible('Hi', 'x'.repeat(200)), false);
});
