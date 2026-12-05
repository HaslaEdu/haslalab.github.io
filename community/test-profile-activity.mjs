// The profile's activity route (src/profile-activity.js through src/growth.js) on the real Worker and in-memory SQLite:
// per-day counts on Korean days, the rating after each period by the ranking's formula, only for the signed-in member.
// Run: node --test test-profile-activity.mjs   (never calls a model, a remote database or a production URL)
import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, readdirSync } from 'node:fs';
import worker from './src/index.js';
import { PRACTICE_SCHEMA } from './src/practice-progress.js';
import { GRADE_SCHEMA } from './src/practice-grade.js';
import { LEAGUE_SCHEMA } from './src/league.js';
import { LEARN_SCHEMA } from './src/learn-services.js';
import { rateUser } from './src/public-data.js';
import { activityOf, ratingHistory, ACTIVITY_DAYS } from './src/profile-activity.js';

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
const env = { DB, ALLOWED_ORIGINS: 'http://localhost:8765', LAB_KEEP_HOURS: 'off' };
const T0 = Math.floor(Date.now() / 1000), tokens = {};
for (const [name, id] of Object.entries({ amy: 1, ben: 2 })) {
  sql.prepare('INSERT INTO users(id,username,nickname,pw,role,created_at) VALUES(?,?,?,?,?,?)').run(id, name, 'Nick ' + name, 'x', 'user', T0 - 400 * 86400);
  const token = (name + 'tok').padEnd(40, 'z'); tokens[name] = token;
  const h = Buffer.from(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token))).toString('base64url');
  sql.prepare('INSERT INTO sessions(token_hash,user_id,created_at,expires_at) VALUES(?,?,?,?)').run(h, id, T0, T0 + 86400);
}
const call = async (who, path) => { const headers = { 'CF-Connecting-IP': '10.0.0.' + (who ? who.length : 9) }; if (who) headers.Authorization = 'Bearer ' + tokens[who];
  const r = await worker.fetch(new Request('http://worker.local' + path, { headers }), env); return { status: r.status, data: await r.json() }; };
const attempt = sql.prepare('INSERT INTO practice_attempts(user_id,item_id,mode,unit,step,result,created_at) VALUES(?,?,?,?,?,?,?)');
const kstDay = t => new Date((t + 9 * 3600) * 1000).toISOString().slice(0, 10);

/* a Korean day: 2026-12-03 runs from 2026-12-02T15:00Z to 2026-12-03T15:00Z */
const D = Date.UTC(2026, 11, 3) / 1000;   // 2026-12-03T00:00Z = 09:00 KST on the 3rd
test('a day counts each practice problem answered right once, plus monthly sends and graded sittings, on Korean days', async () => {
  const t = D + 2 * 86400;
  attempt.run(1, 'ap1-a', 'unit', 'u1', 0, 'right', D);              // 12-03 KST
  attempt.run(1, 'ap1-a', 'unit', 'u1', 0, 'right', D + 60);         // the same problem again: once
  attempt.run(1, 'ap1-b', 'unit', 'u1', 0, 'wrong', D + 120);        // wrong: not counted
  attempt.run(1, 'ap1-c', 'unit', 'u1', 0, 'solved', D - 10 * 3600); // 2026-12-02T14:00Z = 23:00 KST on the 2nd
  attempt.run(1, 'ap1-d', 'unit', 'u1', 0, 'right', D - 8 * 3600);   // 2026-12-02T16:00Z = 01:00 KST on the 3rd
  attempt.run(2, 'ap1-a', 'unit', 'u1', 0, 'right', D);              // another member
  attempt.run(1, 'ap1-old', 'unit', 'u1', 0, 'right', t - (ACTIVITY_DAYS + 3) * 86400); // older than the window
  sql.prepare("INSERT INTO problems(id,week,no,kind,level,points,title_ko,title_en,body_ko,body_en,opens_at,closes_at,created_at) VALUES(91,'2026-11',1,'short',3,10,'가','A','b','b',?,?,?)").run(D - 40 * 86400, D + 20 * 86400, D - 40 * 86400);
  sql.prepare("INSERT INTO submissions(problem_id,user_id,answer,status,score,created_at) VALUES(91,1,'1','graded',9,?)").run(D + 3600);
  const a = await activityOf(env, 1, t);
  assert.deepEqual(a.days, [['2026-12-02', 1], ['2026-12-03', 3]]);
  assert.equal(a.tz, 'Asia/Seoul'); assert.equal(a.today, kstDay(t)); assert.equal(a.since, kstDay(t - ACTIVITY_DAYS * 86400));
});

test('the rating after each period follows the ranking formula over problems solved up to then', async () => {
  const P = (id, week, level, opens) => sql.prepare("INSERT INTO problems(id,week,no,kind,level,points,title_ko,title_en,body_ko,body_en,opens_at,closes_at,created_at) VALUES(?,?,1,'short',?,10,'가','A','b','b',?,?,?)").run(id, week, level, opens, opens + 86400 * 30, opens);
  const S = (pid, score, status = 'graded') => sql.prepare("INSERT INTO submissions(problem_id,user_id,answer,status,score,created_at) VALUES(?,2,'1',?,?,?)").run(pid, status, score, D);
  P(101, '2026-09', 2, D - 90 * 86400); P(102, '2026-10', 4, D - 60 * 86400); P(103, '2026-10', 5, D - 60 * 86400); P(104, '2026-11', 3, D - 30 * 86400);
  S(101, 10); S(102, 7); S(102, 9); S(103, 5); S(104, null, 'pending');
  assert.deepEqual(await ratingHistory(env, 2), [{ period: '2026-09', rating: rateUser([2]) }, { period: '2026-10', rating: rateUser([2, 4]) }],
    'a best score of 9/10 solves 102, 5/10 does not solve 103, a pending one is not a period yet');
  assert.deepEqual(await ratingHistory(env, 1), [{ period: '2026-11', rating: rateUser([3]) }]);
});

test('the route answers the signed-in member only, with both parts', async () => {
  assert.equal((await call(null, '/api/growth/activity')).status, 401);
  const r = await call('amy', '/api/growth/activity');
  assert.equal(r.status, 200);
  assert.ok(Array.isArray(r.data.days) && Array.isArray(r.data.rating_history));
  assert.equal(r.data.tz, 'Asia/Seoul');
  assert.deepEqual(Object.keys(r.data).sort(), ['days', 'rating_history', 'since', 'today', 'tz'], 'nothing else about the member');
});
