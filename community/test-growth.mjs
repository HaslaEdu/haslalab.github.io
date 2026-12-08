// The growth routes (src/growth.js) through the real Worker and in-memory SQLite: class links, the teacher entitlement
// (admin only), verified-teacher requests, invites (rules, self-invites, the monthly cap) and the opt-in public profile.
// Run: node --test test-growth.mjs   (never calls a model, a remote database or a production URL)
import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, readdirSync } from 'node:fs';
import worker from './src/index.js';
import { PRACTICE_SCHEMA } from './src/practice-progress.js';
import { GRADE_SCHEMA } from './src/practice-grade.js';
import { LEAGUE_SCHEMA } from './src/league.js';
import { LEARN_SCHEMA, takeQuota, giveQuotaBack, addBonus, GRADE_FREE } from './src/learn-services.js';
import { streakOf, milestones, REFERRAL_BONUS, REFERRAL_MONTH_CAP, monthOf, growthDeletion, GROWTH_SCHEMA } from './src/growth.js';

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
const T0 = Math.floor(Date.now() / 1000);
const users = { admin: 1, teacher: 2, student: 3, invitee: 4, other: 5, fresh: 6, old: 7, sameip: 8, unverified: 9 };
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
const plan = async who => (await call(who, 'GET', '/api/learn/plan')).data;

test('a class link: the member sees which class and teacher before joining, then joins; the assignment comes with it', async () => {
  const made = await call('teacher', 'POST', '/api/learn/classes', { name: '2학년 3반 물리' });
  assert.equal(made.status, 200);
  const code = made.data.code;
  const as = await call('teacher', 'POST', `/api/learn/classes/${made.data.id}/assignments`, { title: 'Kinematics set', items: ['ap1-u1-001', 'ap1-u1-002'] });
  assert.equal(as.status, 200);
  assert.equal((await call(null, 'GET', '/api/growth/class?code=' + code)).status, 401, 'a guest is sent to sign in first');
  assert.equal((await call('student', 'GET', '/api/growth/class?code=abc')).data.error, 'bad_code');
  assert.equal((await call('student', 'GET', '/api/growth/class?code=ZZZZZZ')).status, 404);
  const before = await call('student', 'GET', `/api/growth/class?code=${code.toLowerCase()}&a=${as.data.id}`);
  assert.equal(before.status, 200);
  assert.deepEqual({ ...before.data, id: 0 }, { id: 0, name: '2학년 3반 물리', teacher: 'Nick teacher', own: false, member: false,
    assignment: { id: as.data.id, title: 'Kinematics set', due_at: null } });
  assert.equal((await call('student', 'POST', '/api/learn/classes/join', { code })).status, 200);
  const after = await call('student', 'GET', '/api/growth/class?code=' + code);
  assert.equal(after.data.member, true);
  assert.equal(after.data.assignment, null, 'no assignment asked, none returned');
  assert.equal((await call('teacher', 'GET', '/api/growth/class?code=' + code)).data.own, true);
  /* an assignment id of another class is not shown */
  const other = await call('admin', 'POST', '/api/learn/classes', { name: 'Other' });
  assert.equal((await call('student', 'GET', `/api/growth/class?code=${other.data.code}&a=${as.data.id}`)).data.assignment, null);
  const listed = await call('student', 'GET', '/api/learn/classes');
  assert.ok(listed.data.assignments.some(a => a.id === as.data.id), 'the joined class lists the shared assignment');
});

test('the teacher entitlement: only an administrator grants or revokes it, by nickname, with an optional end date', async () => {
  assert.equal((await plan('other')).plan, 'free');
  for (const who of ['student', 'teacher', null]) {
    const r = await call(who, 'POST', '/api/growth/admin/teachers/grant', { nickname: 'Nick other' });
    assert.equal(r.status, who ? 403 : 401, `${who || 'a guest'} cannot grant`);
    assert.equal((await call(who, 'POST', '/api/growth/admin/teachers/revoke', { nickname: 'Nick other' })).status, who ? 403 : 401);
    assert.equal((await call(who, 'GET', '/api/growth/admin/teachers')).status, who ? 403 : 401);
  }
  assert.equal((await plan('other')).plan, 'free', 'refused grants changed nothing');
  assert.equal((await call('admin', 'POST', '/api/growth/admin/teachers/grant', { nickname: 'Nobody here' })).status, 404);
  assert.equal((await call('admin', 'POST', '/api/growth/admin/teachers/grant', { nickname: 'Nick other', ends_at: T0 - 10 })).data.error, 'bad_end');
  const end = T0 + 30 * 86400;
  const g = await call('admin', 'POST', '/api/growth/admin/teachers/grant', { nickname: 'Nick other', ends_at: end, note: 'school pilot' });
  assert.equal(g.status, 200);
  assert.equal(g.data.ends_at, end);
  assert.equal((await plan('other')).plan, 'teacher');
  const row = sql.prepare("SELECT kind,source,ref,ends_at FROM entitlements WHERE user_id=?").get(users.other);
  assert.deepEqual({ ...row }, { kind: 'teacher', source: 'admin', ref: 'school pilot', ends_at: end });
  /* a second grant replaces the first one's end: one open grant at a time */
  await call('admin', 'POST', '/api/growth/admin/teachers/grant', { nickname: 'Nick other' });
  assert.equal(sql.prepare("SELECT COUNT(*) n FROM entitlements WHERE user_id=? AND kind='teacher' AND (ends_at IS NULL OR ends_at>?)").get(users.other, T0 + 5).n, 1);
  const listed = await call('admin', 'GET', '/api/growth/admin/teachers');
  assert.ok(listed.data.teachers.some(x => x.nickname === 'Nick other' && x.ends_at === null));
  const rv = await call('admin', 'POST', '/api/growth/admin/teachers/revoke', { nickname: 'Nick other' });
  assert.equal(rv.status, 200);
  assert.equal((await plan('other')).plan, 'free', 'revoked at once');
  assert.ok(sql.prepare("SELECT COUNT(*) n FROM entitlements WHERE user_id=?").get(users.other).n >= 2, 'history is kept: rows are ended, not deleted');
});

test('a verified-teacher request: one pending at a time, the queue is for administrators, approval grants the entitlement', async () => {
  assert.equal((await call('student', 'POST', '/api/growth/teacher', { school: 'Hasla High', role: 'wizard' })).data.error, 'bad_role');
  assert.equal((await call('student', 'POST', '/api/growth/teacher', { school: 'H', role: 'teacher' })).data.error, 'bad_school');
  assert.equal((await call('student', 'POST', '/api/growth/teacher', { school: 'Hasla High', role: 'teacher', school_email: 'not-an-email' })).data.error, 'bad_email');
  const sent = await call('student', 'POST', '/api/growth/teacher', { school: 'Hasla High School', role: 'teacher', school_email: 'kim@hasla-high.example', note: 'physics, grade 11' });
  assert.equal(sent.status, 200);
  assert.equal(sent.data.status, 'pending');
  assert.equal((await call('student', 'POST', '/api/growth/teacher', { school: 'Hasla High School', role: 'teacher' })).status, 409);
  const mine = await call('student', 'GET', '/api/growth/teacher');
  assert.equal(mine.data.request.status, 'pending');
  assert.equal(mine.data.teacher.active, false);
  assert.equal((await call('student', 'GET', '/api/growth/admin/teachers')).status, 403);
  const q = await call('admin', 'GET', '/api/growth/admin/teachers');
  const item = q.data.pending.find(r => r.id === sent.data.id);
  assert.equal(item.nickname, 'Nick student');
  assert.equal(item.school_email, 'kim@hasla-high.example');
  assert.equal((await call('student', 'POST', '/api/growth/admin/teachers/decide', { id: sent.data.id, decision: 'approve' })).status, 403);
  const ok = await call('admin', 'POST', '/api/growth/admin/teachers/decide', { id: sent.data.id, decision: 'approve', ends_at: T0 + 365 * 86400 });
  assert.equal(ok.status, 200);
  assert.equal((await call('admin', 'POST', '/api/growth/admin/teachers/decide', { id: sent.data.id, decision: 'reject' })).status, 404, 'decided once');
  assert.equal((await plan('student')).plan, 'teacher');
  const now = await call('student', 'GET', '/api/growth/teacher');
  assert.equal(now.data.request.status, 'approved');
  assert.equal(now.data.teacher.active, true);
  assert.equal((await call('student', 'POST', '/api/growth/teacher', { school: 'Hasla High School', role: 'teacher' })).data.error, 'already_teacher');
  const e = sql.prepare("SELECT source,ref FROM entitlements WHERE user_id=? AND kind='teacher'").get(users.student);
  assert.deepEqual({ ...e }, { source: 'verified', ref: 'request:' + sent.data.id });
  /* a rejected request grants nothing */
  const r2 = await call('fresh', 'POST', '/api/growth/teacher', { school: 'Club X', role: 'club' });
  await call('admin', 'POST', '/api/growth/admin/teachers/decide', { id: r2.data.id, decision: 'reject' });
  assert.equal((await plan('fresh')).plan, 'free');
});

test('invites: both members get the bonus once the invited member is verified and has a first graded solution', async () => {
  const mine = await call('teacher', 'GET', '/api/growth/referral?device=deviceTeacherAAAAAA', null, { ip: '203.0.113.5' });
  assert.equal(mine.status, 200);
  assert.match(mine.data.code, /^[A-Z2-9]{8}$/);
  assert.equal((await call('teacher', 'GET', '/api/growth/referral')).data.code, mine.data.code, 'one code per member');
  const code = mine.data.code;
  assert.equal((await call('teacher', 'POST', '/api/growth/referral/claim', { code })).data.error, 'own_code');
  assert.equal((await call('invitee', 'POST', '/api/growth/referral/claim', { code: 'NOPE2345' })).status, 404);
  const c = await call('invitee', 'POST', '/api/growth/referral/claim', { code, device: 'deviceInviteeBBBBBB' }, { ip: '198.51.100.7' });
  assert.equal(c.status, 200);
  assert.equal(c.data.status, 'pending', 'no graded solution yet');
  assert.equal((await call('invitee', 'POST', '/api/growth/referral/claim', { code })).status, 409, 'one invite per member');
  assert.equal((await call('invitee', 'GET', '/api/growth/referral')).data.grade_bonus, 0);
  /* no address or IP is stored in the clear */
  const stored = JSON.stringify(sql.prepare('SELECT * FROM referrals').all()) + JSON.stringify(sql.prepare('SELECT * FROM referral_codes').all());
  for (const v of ['198.51.100.7', '203.0.113.5', 'deviceInviteeBBBBBB', 'deviceTeacherAAAAAA']) assert.ok(!stored.includes(v));
  /* the first graded solution: settled the next time either member looks */
  sql.prepare("INSERT INTO practice_graded(user_id,item_id,source,score,max,band,rubric_h,created_at) VALUES(?,?,?,?,?,?,?,?)").run(users.invitee, 'ap1-u1-001', 'track', 3, 4, 'pass', 'h', T0);
  const after = await call('invitee', 'GET', '/api/growth/referral');
  assert.deepEqual(after.data.invited_by, { status: 'rewarded' });
  assert.equal(after.data.grade_bonus, REFERRAL_BONUS);
  const inviter = await call('teacher', 'GET', '/api/growth/referral', null, { ip: '203.0.113.5' });
  assert.equal(inviter.data.grade_bonus, REFERRAL_BONUS);
  assert.equal(inviter.data.rewarded, 1);
  assert.equal(inviter.data.month_rewarded, 1);
  assert.equal((await plan('invitee')).gradeBonus, REFERRAL_BONUS, 'the plan shows the bonus beside the day’s gradings');
  /* settled once: looking again pays nothing more */
  await call('invitee', 'GET', '/api/growth/referral');
  assert.equal((await call('invitee', 'GET', '/api/growth/referral')).data.grade_bonus, REFERRAL_BONUS);
});

test('invites: nothing for the inviter’s own device or network, an unverified member, or an old account', async () => {
  const code = (await call('teacher', 'GET', '/api/growth/referral?device=deviceTeacherAAAAAA', null, { ip: '203.0.113.5' })).data.code;
  const same = await call('fresh', 'POST', '/api/growth/referral/claim', { code, device: 'deviceTeacherAAAAAA' }, { ip: '192.0.2.44' });
  assert.equal(same.data.status, 'self', 'same device');
  const ip = await call('sameip', 'POST', '/api/growth/referral/claim', { code, device: 'deviceOtherCCCCCCCC' }, { ip: '203.0.113.5' });
  assert.equal(ip.data.status, 'self', 'same network address');
  for (const id of [users.fresh, users.sameip]) sql.prepare("INSERT INTO practice_graded(user_id,item_id,source,score,max,band,rubric_h,created_at) VALUES(?,?,?,?,?,?,?,?)").run(id, 'x-1', 'track', 1, 1, 'pass', 'h', T0);
  assert.equal((await call('fresh', 'GET', '/api/growth/referral')).data.grade_bonus, 0);
  assert.equal((await call('sameip', 'GET', '/api/growth/referral')).data.grade_bonus, 0);
  assert.equal((await call('teacher', 'GET', '/api/growth/referral', null, { ip: '203.0.113.5' })).data.grade_bonus, REFERRAL_BONUS, 'still only the one reward');
  assert.equal((await call('old', 'POST', '/api/growth/referral/claim', { code })).data.error, 'too_late');
  const un = await call('unverified', 'POST', '/api/growth/referral/claim', { code, device: 'deviceUnverifiedDDD' }, { ip: '192.0.2.99' });
  assert.equal(un.data.status, 'pending');
  sql.prepare("INSERT INTO practice_graded(user_id,item_id,source,score,max,band,rubric_h,created_at) VALUES(?,?,?,?,?,?,?,?)").run(users.unverified, 'x-1', 'track', 1, 1, 'pass', 'h', T0);
  assert.equal((await call('unverified', 'GET', '/api/growth/referral')).data.invited_by.status, 'pending', 'waits for a verified address or a social sign-in');
  /* a social sign-in counts as verified */
  sql.prepare("INSERT INTO identities(provider,sub,user_id,created_at) VALUES('google','g-9',?,?)").run(users.unverified, T0);
  assert.equal((await call('unverified', 'GET', '/api/growth/referral')).data.invited_by.status, 'rewarded');
  /* and the invitee cannot invite the inviter back */
  const back = (await call('unverified', 'GET', '/api/growth/referral', null, { ip: '192.0.2.99' })).data.code;
  sql.prepare('UPDATE users SET created_at=? WHERE id=?').run(T0 - 60, users.teacher);
  assert.equal((await call('teacher', 'POST', '/api/growth/referral/claim', { code: back })).data.error, 'own_code');
});

test('invites: at most the monthly cap of rewarded invites per inviter; past it only the invited member is rewarded', async () => {
  const code = (await call('other', 'GET', '/api/growth/referral?device=deviceOtherInviterX', null, { ip: '198.18.0.1' })).data.code;
  const month = monthOf(T0);
  for (let k = 0; k < REFERRAL_MONTH_CAP; k++) sql.prepare("INSERT INTO referrals(invitee_id,inviter_id,status,inviter_rewarded,invitee_rewarded,month,created_at) VALUES(?,?,?,1,1,?,?)").run(1000 + k, users.other, 'rewarded', month, T0);
  /* last month's rewards do not count against this month */
  sql.prepare("INSERT INTO referrals(invitee_id,inviter_id,status,inviter_rewarded,invitee_rewarded,month,created_at) VALUES(?,?,?,1,1,?,?)").run(2000, users.other, 'rewarded', '1999-01', T0);
  sql.prepare('INSERT INTO users(id,username,nickname,created_at) VALUES(50,?,?,?)').run('late_login', 'Nick late', T0 - 100);
  const token = 'latetok'.padEnd(40, 'z');
  sql.prepare('INSERT INTO sessions(token_hash,user_id,created_at,expires_at) VALUES(?,?,?,?)').run(Buffer.from(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token))).toString('base64url'), 50, T0, T0 + 86400);
  sql.prepare('INSERT INTO account_emails(user_id,email,verified_at) VALUES(50,?,?)').run('late@example.test', T0);
  sql.prepare("INSERT INTO practice_graded(user_id,item_id,source,score,max,band,rubric_h,created_at) VALUES(50,'x-1','track',1,1,'pass','h',?)").run(T0);
  tokens.late = token; users.late = 50;
  const c = await call('late', 'POST', '/api/growth/referral/claim', { code, device: 'deviceLateEEEEEEEEE' }, { ip: '192.0.2.200' });
  assert.equal(c.data.status, 'capped');
  assert.equal((await call('late', 'GET', '/api/growth/referral')).data.grade_bonus, REFERRAL_BONUS, 'the invited member still gets theirs');
  const inv = await call('other', 'GET', '/api/growth/referral', null, { ip: '198.18.0.1' });
  assert.equal(inv.data.grade_bonus, 0, 'the inviter gets nothing past the cap');
  assert.equal(inv.data.month_rewarded, REFERRAL_MONTH_CAP);
});

test('the bonus is spent only after the day’s free gradings, and given back on a failure', async () => {
  const day = '2030-01-01', uid = 77;
  for (let i = 0; i < GRADE_FREE; i++) assert.deepEqual(await takeQuota(env, uid, 'grade', day, GRADE_FREE), { used: i + 1, bonus: false });
  assert.equal(await takeQuota(env, uid, 'grade', day, GRADE_FREE), null, 'no bonus: the day is over');
  await addBonus(env, uid, 'grade', 2);
  const took = await takeQuota(env, uid, 'grade', day, GRADE_FREE);
  assert.deepEqual(took, { used: GRADE_FREE, bonus: true });
  await giveQuotaBack(env, uid, 'grade', day, took);
  assert.ok(await takeQuota(env, uid, 'grade', day, GRADE_FREE));
  assert.ok(await takeQuota(env, uid, 'grade', day, GRADE_FREE));
  assert.equal(await takeQuota(env, uid, 'grade', day, GRADE_FREE), null);
});

test('the public learner profile is private by default, opt-in, and shows only learning numbers under the nickname', async () => {
  const nick = encodeURIComponent('Nick student');
  assert.equal((await call(null, 'GET', '/api/growth/profile?nickname=' + nick)).status, 404);
  assert.equal((await call(null, 'GET', '/api/growth/profile?nickname=' + encodeURIComponent('No such person'))).status, 404, 'private and missing look the same');
  assert.deepEqual((await call('student', 'GET', '/api/growth/profile/me')).data, { visible: false });
  assert.equal((await call('student', 'POST', '/api/growth/profile/me', { visible: 'yes' })).data.error, 'bad_visible');
  assert.equal((await call(null, 'POST', '/api/growth/profile/me', { visible: true })).status, 401);
  /* learning data, plus things that must never show */
  sql.prepare("INSERT INTO practice_daily(user_id,level,rating,n,dir,updated_at) VALUES(?,?,?,?,?,?)").run(users.student, 'L1', 1234.6, 12, 1, T0);
  sql.prepare("INSERT INTO practice_daily(user_id,level,rating,n,dir,updated_at) VALUES(?,?,?,?,?,?)").run(users.student, 'L3', 1500, 0, 0, T0);
  for (const [i, r] of ['right', 'solved', 'wrong', 'right'].entries())
    sql.prepare("INSERT INTO practice_attempts(user_id,item_id,mode,unit,step,result,created_at) VALUES(?,?,?,?,?,?,?)").run(users.student, 'ap1-u1-00' + (i % 3), 'daily', 'mechanics/kinematics', 3, r, T0);
  const today = new Date(T0 * 1000).toISOString().slice(0, 10), back = n => new Date((T0 - n * 86400) * 1000).toISOString().slice(0, 10);
  sql.prepare('INSERT INTO practice_state(user_id,state,updated_at) VALUES(?,?,?)').run(users.student, JSON.stringify({ days: [back(2), back(1), today], profile: { region: 'kr', school: 'secret school' } }), T0);
  sql.prepare('INSERT INTO league_state(user_id,tier,rebirths,total_xp,updated_at) VALUES(?,?,?,?,?)').run(users.student, 3, 0, 500, T0);
  sql.exec("CREATE TABLE IF NOT EXISTS learner_profile(user_id INTEGER PRIMARY KEY,country TEXT,daily_goal INTEGER,updated_at INTEGER)");
  sql.prepare("INSERT OR REPLACE INTO learner_profile(user_id,country,daily_goal,updated_at) VALUES(?,?,?,?)").run(users.student, 'KR', 10, T0);
  assert.deepEqual((await call('student', 'POST', '/api/growth/profile/me', { visible: true })).data, { visible: true });
  const pub = await call(null, 'GET', '/api/growth/profile?nickname=' + nick);
  assert.equal(pub.status, 200);
  assert.deepEqual(Object.keys(pub.data).sort(), ['badges', 'league', 'levels', 'nickname', 'solved', 'streak']);
  assert.deepEqual(pub.data.levels, [{ level: 'L1', rating: 901, n: 12 }], 'a level never played is left out; Elo 1235 is shown on the list scale (901)');
  assert.equal(pub.data.solved, 2);
  assert.deepEqual(pub.data.streak, { current: 3, best: 3 });
  assert.deepEqual(pub.data.league, { tier: 3, rebirths: 0 });
  const text = JSON.stringify(pub.data);
  for (const no of ['KR', 'secret school', 'kr', 'student_login', 'example.test', '"id"', 'user_id', 'Hasla High']) assert.ok(!text.includes(no), 'must not show ' + no);
  await call('student', 'POST', '/api/growth/profile/me', { visible: false });
  assert.equal((await call(null, 'GET', '/api/growth/profile?nickname=' + nick)).status, 404, 'turned off: private again');
});

test('streaks and badges are counted as the practice page counts them', () => {
  assert.deepEqual(streakOf(['2026-12-01', '2026-12-02', '2026-12-03'], '2026-12-04'), { current: 3, best: 3, days: 3 }, 'yesterday still counts');
  assert.deepEqual(streakOf(['2026-11-30', '2026-12-02', '2026-12-03'], '2026-12-03'), { current: 3, best: 3, days: 3 }, 'one missed day a week is covered');
  assert.equal(streakOf(['2026-11-01'], '2026-12-03').current, 0);
  assert.equal(streakOf(['2026-11-01', '2026-11-02', '2026-11-03', '2026-11-04'], '2026-12-03').best, 4);
  assert.deepEqual(streakOf('nonsense', '2026-12-03'), { current: 0, best: 0, days: 0 });
  assert.deepEqual(milestones({ solved: 120, best: 31 }), [{ k: 'solved', n: 100 }, { k: 'streak', n: 30 }]);
  assert.deepEqual(milestones({ solved: 3, best: 2 }), []);
});

test('account deletion removes the growth rows', async () => {
  const st = growthDeletion(env, users.student);
  assert.equal(st.length, 5);
  await DB.batch(st);
  for (const [table, col] of [['teacher_requests', 'user_id'], ['public_profiles', 'user_id'], ['referral_codes', 'user_id'], ['ai_bonus', 'user_id']])
    assert.equal(sql.prepare(`SELECT COUNT(*) n FROM ${table} WHERE ${col}=?`).get(users.student).n, 0, table);
  assert.ok(GROWTH_SCHEMA.length >= 5);
});
