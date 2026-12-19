/* Study timer and study groups (the phone and tablet home: "공부 중 / 휴식 중", today's time, and small groups that
   see who is studying now). The server keeps each member's state and today's total, so the app and the website agree
   and a group sees the same numbers. A day is a Korean calendar day (UTC+9). A single study stretch counts at most
   STUDY_CAP seconds (a timer left running overnight does not count the night).
   Routes (signed in):
     GET  /api/study/me                 → {state, since, today_sec, now, groups:[{id,name,code,owner,members,studying}]}
     POST /api/study/state {state}      → state 'study' | 'rest' | 'off'; the same shape as GET /api/study/me
     POST /api/study/groups {name}      → {group:{id,name,code}} (a new group with its invite code)
     POST /api/study/groups/join {code} → {group:{id,name,code}}
     GET  /api/study/groups/<id>        → {group, members:[{id,nickname,av,state,since,today_sec,me}]} (members only)
     POST /api/study/groups/<id>/leave  → {ok:true} (the owner leaving hands the group to the longest member; the last
                                          member leaving deletes it)
     GET  /api/study/groups/all         → the same shape as a group: everyone in any of my groups, and me ("전체")
     POST /api/study/goal {min}         → today's goal in minutes (0 = none, at most 16 hours); the same shape as /me
     POST /api/study/nudge {to}         → {ok:true} 콕 찌르기: a member who shares a group with me gets a notification in
                                          their inbox (inbox.js, kind 'nudge'); once per person every 3 hours
   Members carry week_sec too: this week's time (Monday to now, Korean days), from the banked days (study_days) and today.
   Groups that join themselves (auto_key): nobody types a code for them. GET /api/study/me puts the member in the group of
   their school (the school in their profile) and in the group of their goal in their country (learner_profile purposes
   and country), and takes them out when the profile changes. Those groups have no code, cannot be left by hand and do not
   count toward the 10 groups a member may make or join. */
export const STUDY_CAP = 6 * 3600, STUDY_GROUPS_MAX = 10, STUDY_MEMBERS_MAX = 50, STUDY_NAME_MAX = 30;
export const STUDY_SCHEMA = [
  `CREATE TABLE IF NOT EXISTS study_state (
     user_id INTEGER PRIMARY KEY,
     state TEXT NOT NULL DEFAULT 'off',
     since INTEGER NOT NULL DEFAULT 0,
     day TEXT NOT NULL DEFAULT '',
     day_sec INTEGER NOT NULL DEFAULT 0,
     updated_at INTEGER NOT NULL DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS study_groups (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     name TEXT NOT NULL,
     owner_id INTEGER NOT NULL,
     code TEXT NOT NULL UNIQUE,
     created_at INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS study_group_members (
     group_id INTEGER NOT NULL,
     user_id INTEGER NOT NULL,
     joined_at INTEGER NOT NULL,
     PRIMARY KEY (group_id, user_id))`,
  `CREATE INDEX IF NOT EXISTS study_group_members_user ON study_group_members(user_id)`,
  /* each day's banked seconds, kept for the weekly ranking (today's live time comes from study_state) */
  `CREATE TABLE IF NOT EXISTS study_days (
     user_id INTEGER NOT NULL,
     day TEXT NOT NULL,
     sec INTEGER NOT NULL DEFAULT 0,
     PRIMARY KEY (user_id, day))`,
  `CREATE TABLE IF NOT EXISTS study_nudges (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     from_id INTEGER NOT NULL,
     to_id INTEGER NOT NULL,
     at INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS study_nudges_to ON study_nudges(to_id, at)`,
];
export const NUDGE_GAP = 3 * 3600, GOAL_MAX = 16 * 60;
const ready = new WeakSet();
export async function ensureStudySchema(env) {
  if (ready.has(env.DB)) return;
  for (const sql of STUDY_SCHEMA) await env.DB.prepare(sql).run();
  try { await env.DB.prepare('ALTER TABLE study_groups ADD COLUMN auto_key TEXT').run(); } catch { /* already there */ }
  try { await env.DB.prepare('ALTER TABLE study_state ADD COLUMN goal_min INTEGER NOT NULL DEFAULT 0').run(); } catch { /* already there */ }
  await env.DB.prepare('CREATE UNIQUE INDEX IF NOT EXISTS study_groups_auto ON study_groups(auto_key)').run();
  ready.add(env.DB);
}
const GOALS = ['olympiad', 'contest', 'ap', 'jee', 'univ', 'school'];
export const schoolKey = v => String(v || '').normalize('NFKC').toLowerCase().replace(/[\s·.,()\-]/g, '').slice(0, 60);
/* the groups a member belongs in by their profile: [{key, name}] */
export async function autoGroups(env, userId) {
  let row = null;
  try { row = await env.DB.prepare('SELECT country,purposes,school FROM learner_profile WHERE user_id=?').bind(userId).first(); } catch { return []; }
  if (!row) return [];
  const out = [], school = String(row.school || '').trim(), sk = schoolKey(school);
  if (sk.length >= 2) out.push({ key: 'school:' + sk, name: school.slice(0, STUDY_NAME_MAX) });
  let goals = [];
  try { goals = JSON.parse(row.purposes || '[]'); } catch { goals = []; }
  const goal = Array.isArray(goals) ? GOALS.find(k => goals.includes(k)) : null;
  const country = /^[A-Z]{2}$/.test(String(row.country || '')) ? row.country : '';
  if (goal) out.push({ key: 'goal:' + goal + (country ? ':' + country : ''), name: 'goal:' + goal + (country ? ':' + country : '') });
  return out;
}
export async function syncAutoGroups(env, userId, t) {
  const want = await autoGroups(env, userId);
  for (const w of want) {
    let g = await env.DB.prepare('SELECT id FROM study_groups WHERE auto_key=?').bind(w.key).first();
    if (!g) {
      try { await env.DB.prepare('INSERT INTO study_groups(name,owner_id,code,created_at,auto_key) VALUES(?,?,?,?,?)').bind(w.name, 0, 'A' + studyCode() + studyCode(), t, w.key).run(); }
      catch (e) { if (!/UNIQUE/i.test(String(e?.message || e))) throw e; }
      g = await env.DB.prepare('SELECT id FROM study_groups WHERE auto_key=?').bind(w.key).first();
    }
    if (g) await env.DB.prepare('INSERT OR IGNORE INTO study_group_members(group_id,user_id,joined_at) VALUES(?,?,?)').bind(g.id, userId, t).run();
  }
  const keys = want.map(w => w.key);
  await env.DB.prepare(`DELETE FROM study_group_members WHERE user_id=? AND group_id IN (SELECT id FROM study_groups WHERE auto_key IS NOT NULL${keys.length ? ` AND auto_key NOT IN (${keys.map(() => '?').join(',')})` : ''})`)
    .bind(userId, ...keys).run();
}
export const studyDeletion = (env, userId) => [
  env.DB.prepare('DELETE FROM study_state WHERE user_id=?').bind(userId),
  env.DB.prepare('DELETE FROM study_days WHERE user_id=?').bind(userId),
  env.DB.prepare('DELETE FROM study_nudges WHERE from_id=? OR to_id=?').bind(userId, userId),
  env.DB.prepare('DELETE FROM study_group_members WHERE user_id=?').bind(userId),
];

/* the Korean calendar day of a time in seconds */
export const kstDay = t => new Date((t + 9 * 3600) * 1000).toISOString().slice(0, 10);
/* today's seconds of a state row at time t: what was banked today, plus the running stretch while studying (the part of
   it after midnight when it started yesterday) */
export function todaySec(row, t) {
  if (!row) return 0;
  const today = kstDay(t);
  let s = row.day === today ? Number(row.day_sec) || 0 : 0;
  if (row.state === 'study') {
    const since = Number(row.since) || t, end = Math.min(t, since + STUDY_CAP), mid = Date.parse(today + 'T00:00:00+09:00') / 1000;
    s += Math.max(0, end - Math.max(since, mid));
  }
  return s;
}
/* the state a running stretch is in at t: a study stretch past the cap has ended */
export const liveState = (row, t) => (!row ? 'off' : row.state === 'study' && t - (Number(row.since) || t) > STUDY_CAP ? 'off' : row.state || 'off');
/* the row after moving to `next` at t: the stretch that ends is banked into its day (split at midnight) */
export function moveState(row, next, t) {
  const cur = row || { state: 'off', since: t, day: kstDay(t), day_sec: 0 };
  const today = kstDay(t);
  /* the same state again (a second tap, another device) changes nothing */
  if (next === cur.state && liveState(cur, t) === cur.state && cur.day === today) return { ...cur, updated_at: t };
  let day_sec = cur.day === today ? Number(cur.day_sec) || 0 : 0;
  if (cur.state === 'study') day_sec = todaySec(cur, t);
  return { state: next, since: t, day: today, day_sec: Math.min(24 * 3600, day_sec), updated_at: t };
}
/* the seconds a row had banked in its own day, counting a study stretch up to that day's midnight (or the cap) */
export function rowDaySec(row) {
  if (!row || !row.day) return 0;
  let s = Number(row.day_sec) || 0;
  if (row.state === 'study') {
    const since = Number(row.since) || 0, end = Date.parse(row.day + 'T00:00:00+09:00') / 1000 + 86400;
    s += Math.max(0, Math.min(end, since + STUDY_CAP) - since);
  }
  return Math.min(86400, s);
}
/* the Monday (Korean day) of the week of t */
export function weekStart(t) {
  const d = new Date((t + 9 * 3600) * 1000), back = (d.getUTCDay() + 6) % 7;
  return new Date(d.getTime() - back * 86400000).toISOString().slice(0, 10);
}
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const studyCode = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), b => CODE_CHARS[b % CODE_CHARS.length]).join('');
export const cleanName = v => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, STUDY_NAME_MAX) : '');

const autoKind = k => !k ? null : String(k).startsWith('school:') ? 'school' : 'goal';
const customCount = (env, userId) => env.DB.prepare('SELECT COUNT(*) n FROM study_group_members m JOIN study_groups g ON g.id=m.group_id WHERE m.user_id=? AND g.auto_key IS NULL').bind(userId).first();
export function createStudyRouter({ HttpError, needUser, limit, now }) {
  async function meView(env, me, t) {
    const row = await env.DB.prepare('SELECT state,since,day,day_sec,goal_min FROM study_state WHERE user_id=?').bind(me.id).first();
    try { await syncAutoGroups(env, me.id, t); } catch (e) { console.warn('study auto groups', e?.message || e); }
    const groups = (await env.DB.prepare(`SELECT g.id,g.name,g.code,g.owner_id,g.auto_key,
        (SELECT COUNT(*) FROM study_group_members x WHERE x.group_id=g.id) AS members,
        (SELECT COUNT(*) FROM study_group_members x JOIN study_state s ON s.user_id=x.user_id WHERE x.group_id=g.id AND s.state='study' AND s.since>?) AS studying
      FROM study_group_members m JOIN study_groups g ON g.id=m.group_id WHERE m.user_id=? ORDER BY g.auto_key IS NULL, g.auto_key, m.joined_at`).bind(t - STUDY_CAP, me.id).all()).results || [];
    const wk = await env.DB.prepare('SELECT COALESCE(SUM(sec),0) s FROM study_days WHERE user_id=? AND day>=? AND day<?').bind(me.id, weekStart(t), kstDay(t)).first();
    const today = todaySec(row, t);
    return { state: liveState(row, t), since: row ? row.since : null, today_sec: today, week_sec: (Number(wk?.s) || 0) + today, goal_min: Number(row?.goal_min) || 0, now: t,
      groups: groups.map(g => ({ id: g.id, name: g.name, code: g.auto_key ? null : g.code, owner: !g.auto_key && g.owner_id === me.id, auto: autoKind(g.auto_key), members: g.members, studying: g.studying })) };
  }
  return async function studyRoute(p, m, body, me, env) {
    if (!['/api/study/me', '/api/study/state', '/api/study/goal', '/api/study/nudge'].includes(p) && !p.startsWith('/api/study/groups')) return undefined;
    needUser(me);
    await ensureStudySchema(env);
    const t = now();
    if (p === '/api/study/me') {
      if (m !== 'GET') throw new HttpError(405, 'method_not_allowed');
      return meView(env, me, t);
    }
    if (p === '/api/study/state') {
      if (m !== 'POST') throw new HttpError(405, 'method_not_allowed');
      const next = body?.state;
      if (!['study', 'rest', 'off'].includes(next)) throw new HttpError(400, 'bad_state');
      await limit(env, 'study-state:' + me.id, 240, 3600);
      const row = await env.DB.prepare('SELECT state,since,day,day_sec FROM study_state WHERE user_id=?').bind(me.id).first();
      const n = moveState(row, next, t);
      await env.DB.prepare(`INSERT INTO study_state(user_id,state,since,day,day_sec,updated_at) VALUES(?,?,?,?,?,?)
        ON CONFLICT(user_id) DO UPDATE SET state=excluded.state,since=excluded.since,day=excluded.day,day_sec=excluded.day_sec,updated_at=excluded.updated_at`)
        .bind(me.id, n.state, n.since, n.day, n.day_sec, t).run();
      /* bank the days for the weekly ranking: the day that ended (when the last change was on an earlier day) and today */
      const days = [env.DB.prepare('INSERT INTO study_days(user_id,day,sec) VALUES(?,?,?) ON CONFLICT(user_id,day) DO UPDATE SET sec=MAX(sec,excluded.sec)').bind(me.id, n.day, n.day_sec)];
      if (row && row.day && row.day !== n.day) days.push(env.DB.prepare('INSERT INTO study_days(user_id,day,sec) VALUES(?,?,?) ON CONFLICT(user_id,day) DO UPDATE SET sec=MAX(sec,excluded.sec)').bind(me.id, row.day, rowDaySec(row)));
      await env.DB.batch(days);
      return meView(env, me, t);
    }
    if (p === '/api/study/goal') {
      if (m !== 'POST') throw new HttpError(405, 'method_not_allowed');
      const min = Number(body?.min);
      if (!Number.isInteger(min) || min < 0 || min > GOAL_MAX) throw new HttpError(400, 'bad_goal');
      await env.DB.prepare(`INSERT INTO study_state(user_id,state,since,day,day_sec,updated_at,goal_min) VALUES(?,'off',?,?,0,?,?)
        ON CONFLICT(user_id) DO UPDATE SET goal_min=excluded.goal_min`).bind(me.id, t, kstDay(t), t, min).run();
      return meView(env, me, t);
    }
    if (p === '/api/study/nudge') {
      if (m !== 'POST') throw new HttpError(405, 'method_not_allowed');
      const to = Number(body?.to);
      if (!Number.isInteger(to) || to <= 0 || to === me.id) throw new HttpError(400, 'bad_member');
      const shared = await env.DB.prepare(`SELECT 1 ok FROM study_group_members a JOIN study_group_members b ON a.group_id=b.group_id
        JOIN users u ON u.id=b.user_id WHERE a.user_id=? AND b.user_id=? AND COALESCE(u.deleted,0)=0 LIMIT 1`).bind(me.id, to).first();
      if (!shared) throw new HttpError(404, 'no_member');
      const last = await env.DB.prepare('SELECT at FROM study_nudges WHERE from_id=? AND to_id=? ORDER BY at DESC LIMIT 1').bind(me.id, to).first();
      if (last && t - last.at < NUDGE_GAP) throw new HttpError(429, 'nudged_recently');
      await limit(env, 'study-nudge:' + me.id, 40, 86400);
      await env.DB.prepare('INSERT INTO study_nudges(from_id,to_id,at) VALUES(?,?,?)').bind(me.id, to, t).run();
      await env.DB.prepare('DELETE FROM study_nudges WHERE at<?').bind(t - 31 * 86400).run();
      return { ok: true };
    }
    if (p === '/api/study/groups') {
      if (m !== 'POST') throw new HttpError(405, 'method_not_allowed');
      const name = cleanName(body?.name);
      if (!name) throw new HttpError(400, 'name_required');
      await limit(env, 'study-group-new:' + me.id, 10, 86400);
      const n = await customCount(env, me.id);
      if ((n?.n || 0) >= STUDY_GROUPS_MAX) throw new HttpError(409, 'too_many_groups');
      for (let i = 0; i < 5; i++) {
        const code = studyCode();
        try {
          const g = await env.DB.prepare('INSERT INTO study_groups(name,owner_id,code,created_at) VALUES(?,?,?,?) RETURNING id').bind(name, me.id, code, t).first();
          await env.DB.prepare('INSERT INTO study_group_members(group_id,user_id,joined_at) VALUES(?,?,?)').bind(g.id, me.id, t).run();
          return { group: { id: g.id, name, code } };
        } catch (e) { if (!/UNIQUE/i.test(String(e?.message || e))) throw e; }
      }
      throw new HttpError(503, 'try_again');
    }
    if (p === '/api/study/groups/join') {
      if (m !== 'POST') throw new HttpError(405, 'method_not_allowed');
      const code = String(body?.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (code.length !== 6) throw new HttpError(400, 'bad_code');
      await limit(env, 'study-join:' + me.id, 30, 3600);
      const g = await env.DB.prepare('SELECT id,name,code FROM study_groups WHERE code=? AND auto_key IS NULL').bind(code).first();
      if (!g) throw new HttpError(404, 'no_group');
      const here = await env.DB.prepare('SELECT 1 ok FROM study_group_members WHERE group_id=? AND user_id=?').bind(g.id, me.id).first();
      if (here) return { group: g };
      const mine = await customCount(env, me.id);
      if ((mine?.n || 0) >= STUDY_GROUPS_MAX) throw new HttpError(409, 'too_many_groups');
      const size = await env.DB.prepare('SELECT COUNT(*) n FROM study_group_members WHERE group_id=?').bind(g.id).first();
      if ((size?.n || 0) >= STUDY_MEMBERS_MAX) throw new HttpError(409, 'group_full');
      await env.DB.prepare('INSERT OR IGNORE INTO study_group_members(group_id,user_id,joined_at) VALUES(?,?,?)').bind(g.id, me.id, t).run();
      return { group: g };
    }
    const order = `ORDER BY (s.state='study' AND s.since>?) DESC, CASE WHEN s.day=? THEN s.day_sec ELSE 0 END DESC LIMIT ?`;
    const wkFrom = weekStart(t), wkTo = kstDay(t);
    const weekSql = `(SELECT COALESCE(SUM(d.sec),0) FROM study_days d WHERE d.user_id=u.id AND d.day>='${wkFrom}' AND d.day<'${wkTo}') AS wk`;
    const people = rows => rows.map(r => { const today = todaySec(r.state ? r : null, t);
      return { id: r.id, nickname: r.nickname || '', av: r.av || null, state: liveState(r.state ? r : null, t),
        since: r.since || null, today_sec: today, week_sec: (Number(r.wk) || 0) + today, me: r.id === me.id, owner: !!r.owner }; })
      .sort((a, b) => (b.state === 'study') - (a.state === 'study') || b.today_sec - a.today_sec);
    if (p === '/api/study/groups/all') {
      if (m !== 'GET') throw new HttpError(405, 'method_not_allowed');
      const rows = (await env.DB.prepare(`SELECT u.id,u.nickname,u.avatar AS av,s.state,s.since,s.day,s.day_sec,0 AS owner,${weekSql} FROM users u LEFT JOIN study_state s ON s.user_id=u.id
          WHERE COALESCE(u.deleted,0)=0 AND (u.id=? OR u.id IN (SELECT x.user_id FROM study_group_members x WHERE x.group_id IN (SELECT group_id FROM study_group_members WHERE user_id=?)))
          ${order}`).bind(me.id, me.id, t - STUDY_CAP, kstDay(t), 60).all()).results || [];
      return { group: { id: 'all', name: '', code: null, owner: false, auto: 'all' }, members: people(rows), now: t };
    }
    const mm = /^\/api\/study\/groups\/(\d{1,12})(\/leave)?$/.exec(p);
    if (!mm) throw new HttpError(404, 'not_found');
    const id = Number(mm[1]);
    const member = await env.DB.prepare('SELECT 1 ok FROM study_group_members WHERE group_id=? AND user_id=?').bind(id, me.id).first();
    if (!member) throw new HttpError(404, 'no_group');
    if (mm[2]) {
      if (m !== 'POST') throw new HttpError(405, 'method_not_allowed');
      const ag = await env.DB.prepare('SELECT auto_key FROM study_groups WHERE id=?').bind(id).first();
      if (ag?.auto_key) throw new HttpError(409, 'auto_group');
      await env.DB.prepare('DELETE FROM study_group_members WHERE group_id=? AND user_id=?').bind(id, me.id).run();
      const next = await env.DB.prepare('SELECT user_id FROM study_group_members WHERE group_id=? ORDER BY joined_at LIMIT 1').bind(id).first();
      if (!next) await env.DB.prepare('DELETE FROM study_groups WHERE id=?').bind(id).run();
      else await env.DB.prepare('UPDATE study_groups SET owner_id=? WHERE id=? AND owner_id=?').bind(next.user_id, id, me.id).run();
      return { ok: true };
    }
    if (m !== 'GET') throw new HttpError(405, 'method_not_allowed');
    const g = await env.DB.prepare('SELECT id,name,code,owner_id,auto_key FROM study_groups WHERE id=?').bind(id).first();
    if (!g) throw new HttpError(404, 'no_group');
    const rows = (await env.DB.prepare(`SELECT u.id,u.nickname,u.avatar AS av,s.state,s.since,s.day,s.day_sec,(u.id=?) AS owner,${weekSql}
        FROM study_group_members m JOIN users u ON u.id=m.user_id LEFT JOIN study_state s ON s.user_id=m.user_id
        WHERE m.group_id=? AND COALESCE(u.deleted,0)=0 ${order}`).bind(g.auto_key ? -1 : g.owner_id, id, t - STUDY_CAP, kstDay(t), 60).all()).results || [];
    return { group: { id: g.id, name: g.name, code: g.auto_key ? null : g.code, owner: !g.auto_key && g.owner_id === me.id, auto: autoKind(g.auto_key) }, members: people(rows), now: t };
  };
}
