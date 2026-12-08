/* Growth features on the member's account (growth.js on the page):
   - class links: a preview of the class a link or QR code points to, before the member joins it (the join itself is
     POST /api/learn/classes/join in learn-services.js);
   - teachers: a member asks to be a verified teacher (school, role, an optional school address); an administrator
     approves it, or grants or revokes the 'teacher' entitlement by nickname, with an optional end date. The
     entitlements table (learn-services.js) is the store, so a grant lifts the class and AI limits as any plan does;
   - the public learner profile: off unless the member turns it on; then the nickname, the daily-problem rating per
     level, the streak, the solved count and the badges are shown on the community user page. Nothing else: no school,
     no country, no real name;
   - invites: a member's invite link. When the invited member has a verified address (or a social sign-in), and a
     first photo-graded solution, both get REFERRAL_BONUS extra gradings (ai_bonus, spent after the day's free ones).
     At most REFERRAL_MONTH_CAP rewarded invites a month per inviter; nothing for an invite from the inviter's own
     device or network address (compared as hashes; the address itself is never stored).
   Tables are made at runtime, one statement at a time, like learn-services.js. */
import { ensureLearnSchema, addBonus, bonusLeft } from './learn-services.js';
import { activityOf, ratingHistory } from './profile-activity.js';
/* the daily rating is shown on the rated problem list's scale, as on the practice page */
import { listRating } from './practice-rating.js';

export const GROWTH_SCHEMA = [
  `CREATE TABLE IF NOT EXISTS teacher_requests (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     user_id INTEGER NOT NULL,
     school TEXT NOT NULL,
     role TEXT NOT NULL,
     school_email TEXT,
     note TEXT,
     status TEXT NOT NULL DEFAULT 'pending',
     created_at INTEGER NOT NULL,
     decided_at INTEGER,
     decided_by INTEGER)`,
  `CREATE INDEX IF NOT EXISTS teacher_requests_status ON teacher_requests(status, id)`,
  `CREATE INDEX IF NOT EXISTS teacher_requests_user ON teacher_requests(user_id, id DESC)`,
  `CREATE TABLE IF NOT EXISTS public_profiles (
     user_id INTEGER PRIMARY KEY,
     visible INTEGER NOT NULL DEFAULT 0,
     updated_at INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS referral_codes (
     user_id INTEGER PRIMARY KEY,
     code TEXT NOT NULL UNIQUE,
     device_hash TEXT,
     ip_hash TEXT,
     created_at INTEGER NOT NULL,
     seen_at INTEGER)`,
  `CREATE TABLE IF NOT EXISTS referrals (
     invitee_id INTEGER PRIMARY KEY,
     inviter_id INTEGER NOT NULL,
     status TEXT NOT NULL,
     device_hash TEXT,
     ip_hash TEXT,
     inviter_rewarded INTEGER NOT NULL DEFAULT 0,
     invitee_rewarded INTEGER NOT NULL DEFAULT 0,
     month TEXT,
     created_at INTEGER NOT NULL,
     settled_at INTEGER)`,
  `CREATE INDEX IF NOT EXISTS referrals_inviter ON referrals(inviter_id, month, inviter_rewarded)`
];
/* the invite reward: extra photo gradings for both members, a monthly cap per inviter, and how long after sign-up an
   invite can still be claimed */
export const REFERRAL_BONUS = 5, REFERRAL_MONTH_CAP = 10, REFERRAL_CLAIM_DAYS = 14;
export const TEACHER_ROLES = ['teacher', 'lecturer', 'professor', 'club', 'tutor', 'other'];
export const REQUEST_STATUSES = ['pending', 'approved', 'rejected'];
/* a grant ends at most this far ahead; no end date means until revoked */
const MAX_GRANT_SEC = 5 * 366 * 86400;
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', REF_CODE = /^[A-Z2-9]{8}$/, CLASS_CODE = /^[A-Z0-9]{6}$/;
const EMAIL = /^[^\s@<>"']{1,64}@[A-Za-z0-9.-]{1,120}\.[A-Za-z]{2,24}$/;
const DEVICE = /^[A-Za-z0-9_-]{16,64}$/;
const LEVEL_KEYS = ['L1', 'L2', 'L3', 'L4', 'L5'];
export const SOLVED_MILESTONES = [10, 50, 100, 250, 500, 1000], STREAK_MILESTONES = [7, 30, 100, 365];

const ready = new WeakSet();
export async function ensureGrowthSchema(env) {
  if (ready.has(env.DB)) return;
  for (const sql of GROWTH_SCHEMA) await env.DB.prepare(sql).run();
  ready.add(env.DB);
}
/* account deletion (index.js DELETE /api/me) adds these to its batch, after ensureGrowthSchema */
export const growthDeletion = (env, userId) => [
  env.DB.prepare('DELETE FROM teacher_requests WHERE user_id=?').bind(userId),
  env.DB.prepare('DELETE FROM public_profiles WHERE user_id=?').bind(userId),
  env.DB.prepare('DELETE FROM referral_codes WHERE user_id=?').bind(userId),
  env.DB.prepare('DELETE FROM referrals WHERE invitee_id=? OR inviter_id=?').bind(userId, userId),
  env.DB.prepare('DELETE FROM ai_bonus WHERE user_id=?').bind(userId)
];

export const monthOf = t => new Date(t * 1000).toISOString().slice(0, 7);
const newCode = n => [...crypto.getRandomValues(new Uint8Array(n))].map(b => CODE_CHARS[b % CODE_CHARS.length]).join('');
/* device ids and network addresses are compared, never kept: a short one-way hash of each */
export async function shortHash(kind, value) {
  if (!value) return null;
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('haslalab-referral:' + kind + ':' + value));
  return [...new Uint8Array(d)].slice(0, 12).map(b => b.toString(16).padStart(2, '0')).join('');
}

/* the streak as the practice page counts it (practice-tools.js streakInfo): consecutive study days back from today or
   yesterday, one missed day a week covered. Pauses are kept on the learner's device, so they are not counted here. */
const addDays = (day, n) => { const [y, m, d] = day.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10); };
const weekOf = day => { const [y, m, d] = day.split('-').map(Number), dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay(); return addDays(day, -((dow + 6) % 7)); };
const DAY = /^\d{4}-\d{2}-\d{2}$/;
export function streakOf(days, today) {
  const set = new Set((Array.isArray(days) ? days : []).filter(x => typeof x === 'string' && DAY.test(x)));
  const run = from => {
    let d = from, n = 0; const weeks = new Set();
    for (let i = 0; i < 1000; i++, d = addDays(d, -1)) {
      if (set.has(d)) { n++; continue; }
      const w = weekOf(d); if (weeks.has(w)) break; weeks.add(w);
    }
    return n;
  };
  /* the learner's own day may be a day ahead of the server's (time zones) */
  const start = set.has(addDays(today, 1)) ? addDays(today, 1) : set.has(today) ? today : addDays(today, -1);
  const current = run(start);
  let best = current;
  const sorted = [...set].sort();
  for (let i = 0; i < sorted.length; i++) {
    const d = sorted[i];
    if (set.has(addDays(d, 1))) continue;            /* only from the last day of each run */
    best = Math.max(best, run(d));
  }
  return {current, best, days: set.size};
}
export function milestones({solved = 0, best = 0} = {}) {
  const top = (list, v) => list.filter(x => v >= x).pop();
  const out = [], s = top(SOLVED_MILESTONES, solved), k = top(STREAK_MILESTONES, best);
  if (s) out.push({k: 'solved', n: s});
  if (k) out.push({k: 'streak', n: k});
  return out;
}
/* what a public profile shows: only learning numbers under the nickname */
export async function learningProfile(env, userId, t) {
  const DB = env.DB, safe = async (fn, fallback) => { try { return await fn(); } catch { return fallback; } };
  const levels = await safe(async () => ((await DB.prepare('SELECT level,rating,n FROM practice_daily WHERE user_id=? ORDER BY level').bind(userId).all()).results || [])
    .filter(r => LEVEL_KEYS.includes(r.level) && r.n > 0).map(r => ({level: r.level, rating: Math.round(listRating(r.rating)), n: r.n})), []);
  const solved = await safe(async () => (await DB.prepare(`SELECT COUNT(*) AS n FROM (SELECT item_id FROM practice_attempts WHERE user_id=? AND result IN ('right','solved')
    UNION SELECT item_id FROM practice_graded WHERE user_id=? AND band='pass')`).bind(userId, userId).first())?.n || 0,
    await safe(async () => (await DB.prepare(`SELECT COUNT(DISTINCT item_id) AS n FROM practice_attempts WHERE user_id=? AND result IN ('right','solved')`).bind(userId).first())?.n || 0, 0));
  const state = await safe(async () => JSON.parse((await DB.prepare('SELECT state FROM practice_state WHERE user_id=?').bind(userId).first())?.state || 'null'), null);
  const streak = streakOf(state?.days, new Date(t * 1000).toISOString().slice(0, 10));
  const league = await safe(async () => { const r = await DB.prepare('SELECT tier,rebirths FROM league_state WHERE user_id=?').bind(userId).first(); return r ? {tier: r.tier, rebirths: r.rebirths} : null; }, null);
  return {levels, solved, streak: {current: streak.current, best: streak.best}, league, badges: milestones({solved, best: streak.best})};
}

/* the invite reward for one invited member, once: called after their first grading (practice-grade.js), when either
   member opens the invite panel, and when the invite is claimed. Each step is one statement, so two tabs cannot both
   pay it out. */
export async function settleReferral(env, inviteeId, t) {
  const DB = env.DB;
  await ensureGrowthSchema(env);
  const ref = await DB.prepare("SELECT inviter_id,device_hash,ip_hash FROM referrals WHERE invitee_id=? AND status='pending'").bind(inviteeId).first();
  if (!ref) return null;
  const verified = await DB.prepare(`SELECT (EXISTS(SELECT 1 FROM account_emails WHERE user_id=? AND verified_at IS NOT NULL)
    OR EXISTS(SELECT 1 FROM identities WHERE user_id=?)) AS ok`).bind(inviteeId, inviteeId).first().catch(() => null);
  if (!verified?.ok) return 'pending';
  const graded = await DB.prepare('SELECT 1 AS y FROM practice_graded WHERE user_id=? LIMIT 1').bind(inviteeId).first().catch(() => null);
  if (!graded) return 'pending';
  /* the inviter's own device or network, seen when the inviter last opened the invite panel */
  const inviter = await DB.prepare('SELECT device_hash,ip_hash FROM referral_codes WHERE user_id=?').bind(ref.inviter_id).first();
  const own = inviter && ((ref.device_hash && ref.device_hash === inviter.device_hash) || (ref.ip_hash && ref.ip_hash === inviter.ip_hash));
  if (own) {
    await DB.prepare("UPDATE referrals SET status='self',settled_at=?,device_hash=NULL,ip_hash=NULL WHERE invitee_id=? AND status='pending'").bind(t, inviteeId).run();
    return 'self';
  }
  const month = monthOf(t);
  const won = await DB.prepare(`UPDATE referrals SET status='rewarded',inviter_rewarded=1,invitee_rewarded=1,month=?,settled_at=?,device_hash=NULL,ip_hash=NULL
    WHERE invitee_id=? AND status='pending'
    AND (SELECT COUNT(*) FROM referrals r WHERE r.inviter_id=? AND r.month=? AND r.inviter_rewarded=1)<? RETURNING inviter_id`)
    .bind(month, t, inviteeId, ref.inviter_id, month, REFERRAL_MONTH_CAP).first();
  if (won) {
    await addBonus(env, won.inviter_id, 'grade', REFERRAL_BONUS);
    await addBonus(env, inviteeId, 'grade', REFERRAL_BONUS);
    return 'rewarded';
  }
  /* over the inviter's monthly cap: the invited member still gets theirs */
  const capped = await DB.prepare(`UPDATE referrals SET status='capped',invitee_rewarded=1,month=?,settled_at=?,device_hash=NULL,ip_hash=NULL
    WHERE invitee_id=? AND status='pending' RETURNING invitee_id`).bind(month, t, inviteeId).first();
  if (capped) { await addBonus(env, inviteeId, 'grade', REFERRAL_BONUS); return 'capped'; }
  return null;
}

const str = (v, max) => typeof v === 'string' ? v.replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max) : '';

export function createGrowthRouter({HttpError, needUser, limit, now, bad, clientIp, isAdmin, cleanNick = s => String(s ?? '').trim()}) {
  const needAdmin = me => { needUser(me); if (!isAdmin(me)) throw new HttpError(403, 'forbidden'); return me; };
  return async function growthRoute(p, m, body, me, req, env, url) {
    if (!p.startsWith('/api/growth/')) return undefined;
    await ensureLearnSchema(env);
    await ensureGrowthSchema(env);
    const t = now(), DB = env.DB;
    const one = (sql, ...a) => DB.prepare(sql).bind(...a).first(), all = async (sql, ...a) => (await DB.prepare(sql).bind(...a).all()).results || [];
    const query = url ? url.searchParams : new URLSearchParams();
    const userByNick = async raw => {
      const nickname = cleanNick(raw);
      if (!nickname || nickname.length > 32) bad('bad_nickname');
      const u = await one('SELECT id,nickname FROM users WHERE nickname=? AND deleted=0', nickname);
      if (!u) throw new HttpError(404, 'user_not_found');
      return u;
    };
    const activeTeacher = async userId => one(`SELECT id,ends_at,source FROM entitlements WHERE user_id=? AND kind='teacher' AND starts_at<=? AND (ends_at IS NULL OR ends_at>?)
      ORDER BY (ends_at IS NULL) DESC, ends_at DESC LIMIT 1`, userId, t, t);

    /* ── a class link (#/join/CODE): what the member is about to join ── */
    if (p === '/api/growth/class' && m === 'GET') {
      needUser(me);
      const code = String(query.get('code') || '').trim().toUpperCase();
      if (!CLASS_CODE.test(code)) bad('bad_code');
      await limit(env, 'class-look:' + me.id, 60, 3600);
      const c = await one(`SELECT c.id,c.name,c.teacher_id,u.nickname AS teacher FROM classes c LEFT JOIN users u ON u.id=c.teacher_id WHERE c.code=? AND c.closed_at IS NULL`, code);
      if (!c) throw new HttpError(404, 'class_not_found');
      const member = !!(await one('SELECT 1 AS y FROM class_members WHERE class_id=? AND user_id=?', c.id, me.id));
      const aid = Number(query.get('a'));
      const a = Number.isInteger(aid) && aid > 0 ? await one('SELECT id,title,due_at FROM class_assignments WHERE id=? AND class_id=?', aid, c.id) : null;
      return {id: c.id, name: c.name, teacher: c.teacher || null, own: c.teacher_id === me.id, member, assignment: a || null};
    }

    /* ── verified teachers ── */
    if (p === '/api/growth/teacher' && m === 'GET') {
      needUser(me);
      const request = await one('SELECT id,school,role,school_email,status,created_at,decided_at FROM teacher_requests WHERE user_id=? ORDER BY id DESC LIMIT 1', me.id);
      const grant = await activeTeacher(me.id);
      return {request: request || null, teacher: grant ? {active: true, ends_at: grant.ends_at} : {active: false}};
    }
    if (p === '/api/growth/teacher' && m === 'POST') {
      needUser(me);
      const school = str(body?.school, 100), role = TEACHER_ROLES.includes(body?.role) ? body.role : bad('bad_role');
      if (school.length < 2) bad('bad_school');
      const email = str(body?.school_email, 160);
      if (email && !EMAIL.test(email)) bad('bad_email');
      const note = str(body?.note, 300);
      await limit(env, 'teacher-req:' + me.id, 5, 86400);
      if (await one("SELECT 1 AS y FROM teacher_requests WHERE user_id=? AND status='pending'", me.id)) throw new HttpError(409, 'request_pending');
      if (await activeTeacher(me.id)) throw new HttpError(409, 'already_teacher');
      const r = await DB.prepare('INSERT INTO teacher_requests(user_id,school,role,school_email,note,status,created_at) VALUES(?,?,?,?,?,?,?)')
        .bind(me.id, school, role, email || null, note || null, 'pending', t).run();
      return {id: r.meta.last_row_id, status: 'pending'};
    }
    if (p === '/api/growth/admin/teachers' && m === 'GET') {
      needAdmin(me);
      const pending = await all(`SELECT r.id,r.user_id,u.nickname,r.school,r.role,r.school_email,r.note,r.created_at FROM teacher_requests r LEFT JOIN users u ON u.id=r.user_id
        WHERE r.status='pending' ORDER BY r.id LIMIT 200`);
      const decided = await all(`SELECT r.id,u.nickname,r.school,r.role,r.status,r.decided_at FROM teacher_requests r LEFT JOIN users u ON u.id=r.user_id
        WHERE r.status<>'pending' ORDER BY r.decided_at DESC LIMIT 30`);
      const teachers = await all(`SELECT e.user_id,u.nickname,e.source,e.starts_at,e.ends_at FROM entitlements e LEFT JOIN users u ON u.id=e.user_id
        WHERE e.kind='teacher' AND e.starts_at<=? AND (e.ends_at IS NULL OR e.ends_at>?) ORDER BY e.id DESC LIMIT 300`, t, t);
      return {pending, decided, teachers};
    }
    const endOf = v => {
      if (v == null || v === '') return null;
      if (!Number.isInteger(v) || v <= t || v > t + MAX_GRANT_SEC) bad('bad_end');
      return v;
    };
    const grant = async (userId, endsAt, source, ref) => {
      /* one open grant at a time: a new one replaces the end date of the current */
      await DB.prepare("UPDATE entitlements SET ends_at=? WHERE user_id=? AND kind='teacher' AND (ends_at IS NULL OR ends_at>?)").bind(t, userId, t).run();
      await DB.prepare('INSERT INTO entitlements(user_id,kind,starts_at,ends_at,source,ref,created_at) VALUES(?,?,?,?,?,?,?)')
        .bind(userId, 'teacher', t, endsAt, source, ref, t).run();
    };
    if (p === '/api/growth/admin/teachers/decide' && m === 'POST') {
      needAdmin(me);
      const id = Number.isInteger(body?.id) && body.id > 0 ? body.id : bad('bad_id');
      const decision = body?.decision === 'approve' ? 'approved' : body?.decision === 'reject' ? 'rejected' : bad('bad_decision');
      const endsAt = decision === 'approved' ? endOf(body?.ends_at) : null;
      const row = await one("UPDATE teacher_requests SET status=?,decided_at=?,decided_by=? WHERE id=? AND status='pending' RETURNING user_id", decision, t, me.id, id);
      if (!row) throw new HttpError(404, 'request_not_found');
      if (decision === 'approved') await grant(row.user_id, endsAt, 'verified', 'request:' + id);
      return {ok: true, status: decision};
    }
    if (p === '/api/growth/admin/teachers/grant' && m === 'POST') {
      needAdmin(me);
      const u = await userByNick(body?.nickname), endsAt = endOf(body?.ends_at);
      await grant(u.id, endsAt, 'admin', str(body?.note, 120) || null);
      return {ok: true, user_id: u.id, nickname: u.nickname, ends_at: endsAt};
    }
    if (p === '/api/growth/admin/teachers/revoke' && m === 'POST') {
      needAdmin(me);
      const u = await userByNick(body?.nickname);
      const r = await DB.prepare("UPDATE entitlements SET ends_at=? WHERE user_id=? AND kind='teacher' AND starts_at<=? AND (ends_at IS NULL OR ends_at>?)").bind(t, u.id, t, t).run();
      return {ok: true, nickname: u.nickname, revoked: r.meta?.changes ?? null};
    }

    /* ── the public learner profile: opt-in ── */
    if (p === '/api/growth/profile/me') {
      needUser(me);
      if (m === 'GET') return {visible: !!(await one('SELECT visible FROM public_profiles WHERE user_id=?', me.id))?.visible};
      if (m !== 'POST') throw new HttpError(405, 'method_not_allowed');
      if (typeof body?.visible !== 'boolean') bad('bad_visible');
      await limit(env, 'profile-vis:' + me.id, 30, 86400);
      await DB.prepare('INSERT INTO public_profiles(user_id,visible,updated_at) VALUES(?,?,?) ON CONFLICT(user_id) DO UPDATE SET visible=excluded.visible,updated_at=excluded.updated_at')
        .bind(me.id, body.visible ? 1 : 0, t).run();
      return {visible: body.visible};
    }
    /* the member's own activity for the profile page: days and rating history, never another member's */
    if (p === '/api/growth/activity' && m === 'GET') {
      needUser(me);
      await limit(env, 'activity:' + me.id, 120, 3600);
      const [activity, rating_history] = await Promise.all([activityOf(env, me.id, t), ratingHistory(env, me.id)]);
      return {...activity, rating_history};
    }
    if (p === '/api/growth/profile' && m === 'GET') {
      await limit(env, 'profile-read:' + clientIp(req), 300, 3600);
      const nickname = cleanNick(query.get('nickname'));
      if (!nickname || nickname.length > 32) bad('bad_nickname');
      const u = await one('SELECT u.id,u.nickname,p.visible FROM users u LEFT JOIN public_profiles p ON p.user_id=u.id WHERE u.nickname=? AND u.deleted=0', nickname);
      /* a private profile answers exactly as a missing one */
      if (!u || !u.visible) throw new HttpError(404, 'profile_private');
      /* the role they chose, and the school only when they made it public (learner-profile.js) */
      let who = null;
      try { who = await one('SELECT role,school,school_public FROM learner_profile WHERE user_id=?', u.id); } catch { /* an older table without the columns */ }
      const role = ['student', 'teacher', 'professor'].includes(who?.role) ? who.role : null;
      const school = who?.school_public ? who.school || null : null;
      return {nickname: u.nickname, ...(role ? {role} : {}), ...(school ? {school} : {}), ...(await learningProfile(env, u.id, t))};
    }

    /* ── invites ── */
    if (p === '/api/growth/referral' && m === 'GET') {
      needUser(me);
      const device = DEVICE.test(query.get('device') || '') ? query.get('device') : '';
      const [dh, ih] = [await shortHash('device', device), await shortHash('ip', clientIp(req))];
      let row = await one('SELECT code FROM referral_codes WHERE user_id=?', me.id);
      if (!row) {
        await limit(env, 'ref-code:' + me.id, 5, 86400);
        for (let k = 0; k < 5 && !row; k++) {
          const code = newCode(8);
          try { await DB.prepare('INSERT INTO referral_codes(user_id,code,device_hash,ip_hash,created_at,seen_at) VALUES(?,?,?,?,?,?)').bind(me.id, code, dh, ih, t, t).run(); row = {code}; }
          catch (e) { if (!/UNIQUE/i.test(String(e?.message))) throw e; row = await one('SELECT code FROM referral_codes WHERE user_id=?', me.id); }
        }
        if (!row) throw new HttpError(503, 'try_again');
      } else {
        await DB.prepare('UPDATE referral_codes SET device_hash=COALESCE(?,device_hash),ip_hash=COALESCE(?,ip_hash),seen_at=? WHERE user_id=?').bind(dh, ih, t, me.id).run();
      }
      /* settle what is due: this member's own invite, and those of the members they invited */
      await settleReferral(env, me.id, t);
      for (const r of await all("SELECT invitee_id FROM referrals WHERE inviter_id=? AND status='pending' LIMIT 20", me.id)) await settleReferral(env, r.invitee_id, t);
      const month = monthOf(t);
      const counts = await one(`SELECT COUNT(*) AS invited, SUM(status='pending') AS pending, SUM(inviter_rewarded) AS rewarded,
        SUM(CASE WHEN month=? AND inviter_rewarded=1 THEN 1 ELSE 0 END) AS this_month FROM referrals WHERE inviter_id=?`, month, me.id);
      const mine = await one('SELECT status FROM referrals WHERE invitee_id=?', me.id);
      return {code: row.code, invited: counts?.invited || 0, pending: counts?.pending || 0, rewarded: counts?.rewarded || 0,
        month_rewarded: counts?.this_month || 0, month_cap: REFERRAL_MONTH_CAP, bonus_each: REFERRAL_BONUS,
        grade_bonus: await bonusLeft(env, me.id, 'grade'), invited_by: mine ? {status: mine.status} : null};
    }
    if (p === '/api/growth/referral/claim' && m === 'POST') {
      needUser(me);
      const code = String(body?.code || '').trim().toUpperCase();
      if (!REF_CODE.test(code)) bad('bad_code');
      await limit(env, 'ref-claim:' + me.id, 10, 86400);
      const u = await one('SELECT created_at FROM users WHERE id=?', me.id);
      if (!u || u.created_at < t - REFERRAL_CLAIM_DAYS * 86400) throw new HttpError(403, 'too_late');
      const owner = await one('SELECT r.user_id,r.device_hash,r.ip_hash FROM referral_codes r JOIN users u ON u.id=r.user_id AND u.deleted=0 WHERE r.code=?', code);
      if (!owner) throw new HttpError(404, 'code_not_found');
      if (owner.user_id === me.id) bad('own_code');
      if (await one('SELECT 1 AS y FROM referrals WHERE invitee_id=?', me.id)) throw new HttpError(409, 'already_claimed');
      /* the inviter invited by this member cannot invite them back for a second reward */
      if (await one('SELECT 1 AS y FROM referrals WHERE invitee_id=? AND inviter_id=?', owner.user_id, me.id)) bad('own_code');
      const device = DEVICE.test(body?.device || '') ? body.device : '';
      const [dh, ih] = [await shortHash('device', device), await shortHash('ip', clientIp(req))];
      const self = (dh && dh === owner.device_hash) || (ih && ih === owner.ip_hash);
      try {
        await DB.prepare('INSERT INTO referrals(invitee_id,inviter_id,status,device_hash,ip_hash,created_at,settled_at) VALUES(?,?,?,?,?,?,?)')
          .bind(me.id, owner.user_id, self ? 'self' : 'pending', self ? null : dh, self ? null : ih, t, self ? t : null).run();
      } catch (e) { if (/UNIQUE|PRIMARY/i.test(String(e?.message))) throw new HttpError(409, 'already_claimed'); throw e; }
      const status = self ? 'self' : (await settleReferral(env, me.id, t)) || 'pending';
      return {status, bonus_each: REFERRAL_BONUS};
    }
    throw new HttpError(404, 'not_found');
  };
}
