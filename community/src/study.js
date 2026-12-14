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
                                          member leaving deletes it) */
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
];
const ready = new WeakSet();
export async function ensureStudySchema(env) {
  if (ready.has(env.DB)) return;
  for (const sql of STUDY_SCHEMA) await env.DB.prepare(sql).run();
  ready.add(env.DB);
}
export const studyDeletion = (env, userId) => [
  env.DB.prepare('DELETE FROM study_state WHERE user_id=?').bind(userId),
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
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const studyCode = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), b => CODE_CHARS[b % CODE_CHARS.length]).join('');
export const cleanName = v => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, STUDY_NAME_MAX) : '');

export function createStudyRouter({ HttpError, needUser, limit, now }) {
  async function meView(env, me, t) {
    const row = await env.DB.prepare('SELECT state,since,day,day_sec FROM study_state WHERE user_id=?').bind(me.id).first();
    const groups = (await env.DB.prepare(`SELECT g.id,g.name,g.code,g.owner_id,
        (SELECT COUNT(*) FROM study_group_members x WHERE x.group_id=g.id) AS members,
        (SELECT COUNT(*) FROM study_group_members x JOIN study_state s ON s.user_id=x.user_id WHERE x.group_id=g.id AND s.state='study' AND s.since>?) AS studying
      FROM study_group_members m JOIN study_groups g ON g.id=m.group_id WHERE m.user_id=? ORDER BY m.joined_at`).bind(t - STUDY_CAP, me.id).all()).results || [];
    return { state: liveState(row, t), since: row ? row.since : null, today_sec: todaySec(row, t), now: t,
      groups: groups.map(g => ({ id: g.id, name: g.name, code: g.code, owner: g.owner_id === me.id, members: g.members, studying: g.studying })) };
  }
  return async function studyRoute(p, m, body, me, env) {
    if (p !== '/api/study/me' && p !== '/api/study/state' && !p.startsWith('/api/study/groups')) return undefined;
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
      return meView(env, me, t);
    }
    if (p === '/api/study/groups') {
      if (m !== 'POST') throw new HttpError(405, 'method_not_allowed');
      const name = cleanName(body?.name);
      if (!name) throw new HttpError(400, 'name_required');
      await limit(env, 'study-group-new:' + me.id, 10, 86400);
      const n = await env.DB.prepare('SELECT COUNT(*) n FROM study_group_members WHERE user_id=?').bind(me.id).first();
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
      const g = await env.DB.prepare('SELECT id,name,code FROM study_groups WHERE code=?').bind(code).first();
      if (!g) throw new HttpError(404, 'no_group');
      const mine = await env.DB.prepare('SELECT COUNT(*) n, SUM(group_id=?) here FROM study_group_members WHERE user_id=?').bind(g.id, me.id).first();
      if (mine?.here) return { group: g };
      if ((mine?.n || 0) >= STUDY_GROUPS_MAX) throw new HttpError(409, 'too_many_groups');
      const size = await env.DB.prepare('SELECT COUNT(*) n FROM study_group_members WHERE group_id=?').bind(g.id).first();
      if ((size?.n || 0) >= STUDY_MEMBERS_MAX) throw new HttpError(409, 'group_full');
      await env.DB.prepare('INSERT OR IGNORE INTO study_group_members(group_id,user_id,joined_at) VALUES(?,?,?)').bind(g.id, me.id, t).run();
      return { group: g };
    }
    const mm = /^\/api\/study\/groups\/(\d{1,12})(\/leave)?$/.exec(p);
    if (!mm) throw new HttpError(404, 'not_found');
    const id = Number(mm[1]);
    const member = await env.DB.prepare('SELECT 1 ok FROM study_group_members WHERE group_id=? AND user_id=?').bind(id, me.id).first();
    if (!member) throw new HttpError(404, 'no_group');
    if (mm[2]) {
      if (m !== 'POST') throw new HttpError(405, 'method_not_allowed');
      await env.DB.prepare('DELETE FROM study_group_members WHERE group_id=? AND user_id=?').bind(id, me.id).run();
      const next = await env.DB.prepare('SELECT user_id FROM study_group_members WHERE group_id=? ORDER BY joined_at LIMIT 1').bind(id).first();
      if (!next) await env.DB.prepare('DELETE FROM study_groups WHERE id=?').bind(id).run();
      else await env.DB.prepare('UPDATE study_groups SET owner_id=? WHERE id=? AND owner_id=?').bind(next.user_id, id, me.id).run();
      return { ok: true };
    }
    if (m !== 'GET') throw new HttpError(405, 'method_not_allowed');
    const g = await env.DB.prepare('SELECT id,name,code,owner_id FROM study_groups WHERE id=?').bind(id).first();
    if (!g) throw new HttpError(404, 'no_group');
    const rows = (await env.DB.prepare(`SELECT u.id,u.nickname,u.avatar AS av,s.state,s.since,s.day,s.day_sec
        FROM study_group_members m JOIN users u ON u.id=m.user_id LEFT JOIN study_state s ON s.user_id=m.user_id
        WHERE m.group_id=? AND COALESCE(u.deleted,0)=0 ORDER BY m.joined_at LIMIT ?`).bind(id, STUDY_MEMBERS_MAX).all()).results || [];
    const members = rows.map(r => ({ id: r.id, nickname: r.nickname || '', av: r.av || null, state: liveState(r.state ? r : null, t),
      since: r.since || null, today_sec: todaySec(r.state ? r : null, t), me: r.id === me.id, owner: r.id === g.owner_id }))
      .sort((a, b) => (b.state === 'study') - (a.state === 'study') || b.today_sec - a.today_sec);
    return { group: { id: g.id, name: g.name, code: g.code, owner: g.owner_id === me.id }, members, now: t };
  };
}
