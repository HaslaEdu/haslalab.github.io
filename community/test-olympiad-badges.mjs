// Olympiad badges (olympiad-badges.js): requests, the administrators' review, the worn badge next to author names.
// Real SQLite, the existing Worker binding and no production service access.
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import test from 'node:test';
import worker from './src/index.js';
import { readPublicPosts } from './src/public-data.js';
import { selectOnly } from './src/public-consistency.js';
import { BADGE_COMPETITIONS, BADGE_RESULTS, MAX_PENDING, publicBadge, foldBadge } from './src/olympiad-badges.js';
import { OLYMPIAD_BADGE_COMPETITIONS } from './src/olympiad-badge-catalog.js';

function fixture() {
  const sql = new DatabaseSync(':memory:'), queries = [];
  const migrations = new URL('./migrations/', import.meta.url);
  for (const name of readdirSync(migrations).filter(n => /^\d{4}_.*\.sql$/.test(n)).sort()) sql.exec(readFileSync(new URL(name, migrations), 'utf8'));
  const DB = {
    prepare(query) {
      queries.push(query);
      const statement = sql.prepare(query), make = args => ({
        bind: (...values) => make(values),
        async first() { return statement.get(...args) || null; },
        async all() { return { results: statement.all(...args).map(row => ({ ...row })) }; },
        async run() { const result = statement.run(...args); return { success: true, meta: { changes: result.changes, last_row_id: Number(result.lastInsertRowid) } }; },
        execute() { return statement.columns().length ? this.all() : this.run(); },
      });
      return make([]);
    },
    async batch(statements) {
      sql.exec('BEGIN');
      try { const result = []; for (const statement of statements) result.push(await statement.execute()); sql.exec('COMMIT'); return result; }
      catch (error) { sql.exec('ROLLBACK'); throw error; }
    },
  };
  const at = Math.floor(Date.now() / 1000);
  const people = [[1, 'admin', 'Admin'], [2, 'user', 'Minji'], [3, 'user', 'Joon'], [4, 'user', 'Sora']];
  for (const [id, role, nick] of people) sql.prepare('INSERT INTO users(id,username,nickname,pw,role,created_at) VALUES(?,?,?,?,?,?)').run(id, 'u' + id + 'name', nick, 'privateHash', role, at);
  sql.prepare("INSERT INTO posts(id,user_id,board,tag,lang,title,body,created_at) VALUES(1,2,'free','gen','ko','Minji post','Body',?)").run(at - 50);
  sql.prepare("INSERT INTO posts(id,user_id,board,tag,lang,title,body,created_at) VALUES(2,3,'free','gen','ko','Joon post','Body',?)").run(at - 40);
  for (let i = 0; i < 6; i++) sql.prepare('INSERT INTO comments(post_id,user_id,body,created_at) VALUES(2,?,?,?)').run([2, 3, 4][i % 3], 'Comment ' + i, at - 30 + i);
  sql.prepare('UPDATE posts SET n_comments=6 WHERE id=2').run();
  const tokens = { 1: 'a'.repeat(48), 2: 'b'.repeat(48), 3: 'c'.repeat(48), 4: 'd'.repeat(48) };
  for (const [id, token] of Object.entries(tokens)) {
    const hash = createHash('sha256').update(token).digest('base64url');
    sql.prepare('INSERT INTO sessions(token_hash,user_id,created_at,expires_at) VALUES(?,?,?,?)').run(hash, +id, at, at + 3600);
  }
  const env = { DB, ALLOWED_ORIGINS: 'https://haslalab.org' };
  globalThis.caches = { default: { async match() { return null; }, async put() {} } };
  return { sql, DB, queries, async request(path, method = 'GET', body, who) {
    const response = await worker.fetch(new Request('https://worker.local/api' + path, { method, headers: { 'Cache-Control': 'no-cache',
      ...(who ? { Authorization: 'Bearer ' + tokens[who] } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) }), env);
    return { status: response.status, data: await response.json() };
  } };
}
const ok = (r, label) => { assert.equal(r.status, 200, (label || '') + ' ' + JSON.stringify(r.data)); return r.data; };

test('only international and regional olympiads are badges: national rounds, finals and team selection tests are not', async () => {
  const keys = OLYMPIAD_BADGE_COMPETITIONS.map(c => c.key);
  for (const key of ['ipho', 'apho', 'eupho', 'ioaa', 'ieso', 'izho', 'ijso', 'ispho', 'icho', 'ibo', 'imo', 'ioi', 'nbpho', 'rmph', 'iao', 'apao'])
    assert.ok(keys.includes(key), key);
  assert.equal(new Set(keys).size, keys.length, 'one row per competition');
  for (const key of ['usapho', 'kpho', 'kphe', 'cpho', 'jpho', 'rupho', 'ruphox', 'inpho', 'fma', 'bpho', 'kmo', 'usamo', 'jeea', 'vntst', 'sphotst', 'soif', 'physicsbowl'])
    assert.ok(!keys.includes(key), 'national or selection: ' + key);
  assert.ok(!keys.some(key => /tst$/.test(key)), 'no team selection test');
  assert.equal(BADGE_COMPETITIONS.get('ioaa').abbr, 'IOAA');
  for (const c of OLYMPIAD_BADGE_COMPETITIONS) assert.ok(c.abbr && c.ko && c.en, c.key);
  /* the names are the archive catalogue's */
  globalThis.window = {};
  new Function('window', readFileSync(new URL('../site-catalogue.js', import.meta.url), 'utf8'))(globalThis.window);
  const catalogue = globalThis.window.HL_CATALOGUE.competitions;
  for (const c of OLYMPIAD_BADGE_COMPETITIONS) if (catalogue[c.key]) assert.equal(c.abbr, catalogue[c.key].data.abbr, c.key);
  assert.deepEqual(BADGE_RESULTS, ['participant', 'hm', 'bronze', 'silver', 'gold']);
  assert.deepEqual(publicBadge('ipho', 2025, 'silver'), { comp: 'ipho', abbr: 'IPhO', year: 2025, result: 'silver' });
  assert.equal(publicBadge('usapho', 2025, 'gold'), null);
  assert.deepEqual(foldBadge({ id: 1, badge_comp: null, badge_year: null, badge_result: null }), { id: 1 });
  /* and the server refuses them */
  const h = fixture();
  try {
    for (const comp of ['usapho', 'kpho', 'vntst', 'sphotst', 'cpho', 'fma']) {
      const r = await h.request('/badges', 'POST', { comp, year: 2024, result: 'gold' }, 2);
      assert.equal(r.status, 400, comp); assert.equal(r.data.error || r.data.code, 'bad_competition', comp);
    }
    assert.equal(h.sql.prepare("SELECT COUNT(*) n FROM sqlite_master WHERE name='olympiad_badges'").get().n, 0, 'refused before anything is written');
  } finally { h.sql.close(); }
});

test('a member asks for a badge; the server checks the competition, year, result and evidence, and caps pending requests', async () => {
  const h = fixture();
  try {
    assert.equal((await h.request('/badges', 'POST', { comp: 'ipho', year: 2025 })).status, 401);
    const bad = async (body, code) => { const r = await h.request('/badges', 'POST', body, 2); assert.equal(r.status, 400, JSON.stringify(body)); assert.equal(r.data.error || r.data.code, code); };
    await bad({ comp: 'madeup', year: 2025 }, 'bad_competition');
    await bad({ comp: 'ipho', year: 1950 }, 'bad_year');            // before IPhO began
    await bad({ comp: 'ipho', year: new Date().getUTCFullYear() + 1 }, 'bad_year');
    await bad({ comp: 'ipho', year: 2025, result: 'platinum' }, 'bad_result');
    await bad({ comp: 'ipho', year: 2025, evidence: 'x'.repeat(501) }, 'bad_evidence');
    const first = ok(await h.request('/badges', 'POST', { comp: 'IPhO', year: '2025', result: 'silver', evidence: 'https://ipho2025.fr/results  ' }, 2)).badge;
    assert.deepEqual([first.comp, first.abbr, first.year, first.result, first.status, first.worn, first.evidence], ['ipho', 'IPhO', 2025, 'silver', 'pending', false, 'https://ipho2025.fr/results']);
    assert.equal((await h.request('/badges', 'POST', { comp: 'ipho', year: 2025, result: 'gold' }, 2)).status, 409, 'the same olympiad and year twice');
    ok(await h.request('/badges', 'POST', { comp: 'apho', year: 2024 }, 2));
    ok(await h.request('/badges', 'POST', { comp: 'ioaa', year: 2023, result: 'hm' }, 2));
    const over = await h.request('/badges', 'POST', { comp: 'ieso', year: 2023 }, 2);
    assert.equal(over.status, 409); assert.equal(MAX_PENDING, 3);
    const mine = ok(await h.request('/badges/mine', 'GET', undefined, 2));
    assert.equal(mine.badges.length, 3); assert.equal(mine.worn, null);
    assert.ok(mine.competitions.some(c => c.key === 'ieso'));
    assert.equal(ok(await h.request('/badges/mine', 'GET', undefined, 3)).badges.length, 0, 'only one\'s own requests');
    /* withdrawing a request frees a place */
    assert.equal((await h.request('/badges/' + first.id, 'DELETE', undefined, 3)).status, 404);
    ok(await h.request('/badges/' + first.id, 'DELETE', undefined, 2));
    ok(await h.request('/badges', 'POST', { comp: 'izho', year: 2022, result: 'bronze' }, 2));
    /* the daily request limit */
    for (const comp of ['eupho', 'nbpho']) await h.request('/badges', 'POST', { comp, year: 2021 }, 4);
    h.sql.prepare("UPDATE ratelimits SET n=99 WHERE k='badge-req:4'").run();
    assert.equal((await h.request('/badges', 'POST', { comp: 'rmph', year: 2021 }, 4)).status, 429);
  } finally { h.sql.close(); }
});

test('administrators list pending requests and approve or reject them with a note; members cannot', async () => {
  const h = fixture();
  try {
    const a = ok(await h.request('/badges', 'POST', { comp: 'ipho', year: 2025, result: 'gold', evidence: 'team list' }, 2)).badge;
    const b = ok(await h.request('/badges', 'POST', { comp: 'apho', year: 2025 }, 3)).badge;
    assert.equal((await h.request('/admin/badges', 'GET', undefined, 2)).status, 403);
    assert.equal((await h.request('/admin/badges/' + a.id, 'POST', { decision: 'approve' }, 2)).status, 403);
    assert.equal((await h.request('/admin/badges', 'GET')).status, 401);
    const list = ok(await h.request('/admin/badges', 'GET', undefined, 1));
    assert.deepEqual(list.pending.map(x => [x.id, x.nickname, x.abbr, x.evidence]), [[a.id, 'Minji', 'IPhO', 'team list'], [b.id, 'Joon', 'APhO', '']]);
    assert.equal((await h.request('/admin/badges/' + a.id, 'POST', { decision: 'maybe' }, 1)).status, 400);
    const approved = ok(await h.request('/admin/badges/' + a.id, 'POST', { decision: 'approve', result: 'silver', note: '명단 확인' }, 1)).badge;
    assert.deepEqual([approved.status, approved.result, approved.note], ['approved', 'silver', '명단 확인'], 'the administrator corrects the result');
    const rejected = ok(await h.request('/admin/badges/' + b.id, 'POST', { decision: 'reject', note: 'No evidence' }, 1)).badge;
    assert.equal(rejected.status, 'rejected');
    const after = ok(await h.request('/admin/badges', 'GET', undefined, 1));
    assert.equal(after.pending.length, 0);
    assert.deepEqual(after.decided.map(x => [x.id, x.status, x.reviewer]).sort(), [[a.id, 'approved', 'Admin'], [b.id, 'rejected', 'Admin']].sort());
    const mine = ok(await h.request('/badges/mine', 'GET', undefined, 3)).badges[0];
    assert.equal(mine.note, 'No evidence', 'the member sees why');
    /* a rejected request does not block asking again */
    ok(await h.request('/badges', 'POST', { comp: 'apho', year: 2025, evidence: 'certificate link' }, 3));
  } finally { h.sql.close(); }
});

test('the worn badge comes back with the author on lists, post pages, comments and the user page, in one lookup', async () => {
  const h = fixture();
  try {
    /* before the table exists everything reads as before */
    const reader = selectOnly(h.DB);
    const plain = await readPublicPosts(reader, new URL('https://local/api/posts?lang=ko'));
    assert.equal(plain.posts.length, 2); assert.ok(plain.posts.every(p => !('badge' in p) && !('badge_comp' in p)));
    assert.equal(ok(await h.request('/posts/2')).comments.length, 6);

    const a = ok(await h.request('/badges', 'POST', { comp: 'ipho', year: 2025, result: 'silver' }, 2)).badge;
    const a2 = ok(await h.request('/badges', 'POST', { comp: 'ioaa', year: 2024, result: 'gold' }, 2)).badge;
    const c = ok(await h.request('/badges', 'POST', { comp: 'ieso', year: 2023 }, 3)).badge;
    assert.equal((await h.request('/badges/worn', 'POST', { id: a.id }, 2)).status, 409, 'a pending badge cannot be worn');
    for (const id of [a.id, a2.id, c.id]) ok(await h.request('/admin/badges/' + id, 'POST', { decision: 'approve' }, 1));
    assert.equal((await h.request('/badges/worn', 'POST', { id: c.id }, 2)).status, 404, 'someone else\'s badge');
    ok(await h.request('/badges/worn', 'POST', { id: a.id }, 2));
    ok(await h.request('/badges/worn', 'POST', { id: c.id }, 3));
    const ipho = { comp: 'ipho', abbr: 'IPhO', year: 2025, result: 'silver' }, ieso = { comp: 'ieso', abbr: 'IESO', year: 2023 };

    h.queries.length = 0;
    const list = ok(await h.request('/posts?lang=ko'));
    assert.deepEqual(list.posts.map(p => [p.nickname, p.badge || null]), [['Joon', ieso], ['Minji', ipho]]);
    assert.ok(h.queries.filter(q => /olympiad_badges/.test(q)).every(q => /FROM posts p JOIN users u/.test(q)), 'the list joins the badge in its own queries');
    assert.ok(list.posts.every(p => !('badge_comp' in p)));
    const viaReader = await readPublicPosts(reader, new URL('https://local/api/posts?lang=ko'));
    assert.deepEqual(viaReader.posts[1].badge, ipho, 'the SELECT-only public reader too');

    h.queries.length = 0;
    const page = ok(await h.request('/posts/2'));
    assert.deepEqual(page.post.badge, ieso);
    assert.deepEqual(page.comments.map(x => [x.nickname, x.badge || null]),
      [['Minji', ipho], ['Joon', ieso], ['Sora', null], ['Minji', ipho], ['Joon', ieso], ['Sora', null]]);
    assert.equal(h.queries.filter(q => /olympiad_badges/.test(q)).length, 1, 'one lookup for the post and all its comments');
    assert.doesNotMatch(JSON.stringify(page), /user_id|evidence|review_note/);

    const comment = ok(await h.request('/posts/1/comments', 'POST', { body: 'Hello' }, 2)).comment;
    assert.deepEqual(comment.badge, ipho);
    const profile = ok(await h.request('/users?nickname=Minji')).profile;
    assert.deepEqual(profile.badge, ipho);
    assert.equal('badge' in ok(await h.request('/users?nickname=Sora')).profile, false);

    /* one worn badge at a time; switching and taking it off */
    ok(await h.request('/badges/worn', 'POST', { id: a2.id }, 2));
    assert.equal(h.sql.prepare('SELECT COUNT(*) n FROM olympiad_badges WHERE user_id=2 AND worn=1').get().n, 1);
    assert.deepEqual(ok(await h.request('/users?nickname=Minji')).profile.badge, { comp: 'ioaa', abbr: 'IOAA', year: 2024, result: 'gold' });
    assert.equal(ok(await h.request('/badges/mine', 'GET', undefined, 2)).worn, a2.id);
    ok(await h.request('/badges/worn', 'POST', { id: null }, 2));
    assert.equal(ok(await h.request('/posts?lang=ko')).posts.find(p => p.nickname === 'Minji').badge, undefined);

    /* an administrator revoking a worn badge takes it off at once */
    ok(await h.request('/admin/badges/' + c.id, 'POST', { decision: 'reject', note: 'withdrawn' }, 1));
    assert.equal(ok(await h.request('/posts/2')).post.badge, undefined);
    /* a deleted author shows no badge */
    ok(await h.request('/badges/worn', 'POST', { id: a.id }, 2));
    h.sql.prepare('UPDATE users SET deleted=1 WHERE id=2').run();
    assert.equal(ok(await h.request('/posts?lang=ko')).posts.find(p => p.id === 1).badge, undefined);
  } finally { h.sql.close(); }
});
