// Photo questions from the camera search: a Q&A post's author adds one photo; it is served publicly with the post,
// refused on other boards, from other members and for non-images, and removed with the post. Real SQLite.
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import test from 'node:test';
import worker from './src/index.js';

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
  const env = { DB, ALLOWED_ORIGINS: 'https://haslalab.org' };
  globalThis.caches = { default: { async match() { return null; }, async put() {} } };
  const req = async (path, method = 'GET', body, who, type) => {
    const headers = { 'Cache-Control': 'no-cache' }; if (who) headers.Authorization = 'Bearer ' + tokens[who];
    let payload; if (body instanceof Uint8Array) { payload = body; headers['Content-Type'] = type || 'image/jpeg'; } else if (body) { payload = JSON.stringify(body); headers['Content-Type'] = 'application/json'; }
    return worker.fetch(new Request('https://worker.local/api' + path, { method, headers, body: payload }), env);
  };
  return { sql, req };
}
const JPEG = new Uint8Array([255, 216, 255, 224, 0, 16, 74, 70, 73, 70, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0, 255, 217]);

test('a Q&A post carries one photo from its author, shown with the post and gone with it', async () => {
  const h = fixture();
  try {
    const post = await (await h.req('/posts', 'POST', { board: 'qna', title: '사진 질문', body: '어디서 막혔는지' }, 'a')).json();
    assert.ok(Number.isSafeInteger(post.id));
    assert.equal((await h.req(`/posts/${post.id}/photo`, 'PUT', JPEG)).status, 401);
    assert.equal((await h.req(`/posts/${post.id}/photo`, 'PUT', JPEG, 'b')).status, 403, 'only the author');
    assert.equal((await h.req(`/posts/${post.id}/photo`, 'PUT', new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]), 'a')).status, 400, 'an image only');
    assert.equal((await h.req(`/posts/${post.id}/photo`, 'PUT', new Uint8Array(900 * 1024 + 10).fill(255), 'a')).status, 400, 'not too large');
    const put = await h.req(`/posts/${post.id}/photo`, 'PUT', JPEG, 'a');
    assert.equal(put.status, 200, await put.clone().text());
    const view = await (await h.req(`/posts/${post.id}`)).json();
    assert.equal(view.post.photo, true);
    const img = await h.req(`/posts/${post.id}/photo`);
    assert.equal(img.status, 200); assert.equal(img.headers.get('Content-Type'), 'image/jpeg');
    assert.deepEqual(new Uint8Array(await img.arrayBuffer()), JPEG);
    const free = await (await h.req('/posts', 'POST', { board: 'free', title: 't', body: 'b' }, 'a')).json();
    assert.equal((await h.req(`/posts/${free.id}/photo`, 'PUT', JPEG, 'a')).status, 400, 'Q&A posts only');
    assert.equal((await h.req(`/posts/${post.id}`, 'DELETE', undefined, 'a')).status, 200);
    assert.equal((await h.req(`/posts/${post.id}/photo`)).status, 404);
    assert.equal(h.sql.prepare('SELECT COUNT(*) n FROM post_photos').get().n, 0);
  } finally { h.sql.close(); }
});
