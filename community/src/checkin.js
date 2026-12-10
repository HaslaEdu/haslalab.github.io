/* Daily check-in (출석 체크): once per UTC calendar day (the server's clock decides; the day turns at 00:00 UTC for everyone) a signed-in user checks in on the home page and gets a tenth of a
   token; every seventh day in a row adds five tenths more. One row per user and day, so a second check-in the same day pays
   nothing (the insert is the guard). */
import { giveTenths, tokensOf } from './lab-tokens.js';
const DAY = 86400;
export const dayOf = t => new Date(Math.floor(t / DAY) * DAY * 1000).toISOString().slice(0, 10);
export const nextReset = t => (Math.floor(t / DAY) + 1) * DAY;

export const CHECKIN_REWARD = 1, CHECKIN_WEEK_BONUS = 5, CHECKIN_WEEK = 7;   // tenths of a token
export const CHECKIN_SCHEMA = [
  `CREATE TABLE IF NOT EXISTS user_checkins (
     user_id INTEGER NOT NULL,
     day TEXT NOT NULL,
     streak INTEGER NOT NULL DEFAULT 1,
     reward INTEGER NOT NULL DEFAULT 0,
     created_at INTEGER NOT NULL,
     PRIMARY KEY (user_id, day))`,
];
const ready = new WeakSet();
export async function ensureCheckinSchema(env) {
  if (ready.has(env.DB)) return;
  for (const sql of CHECKIN_SCHEMA) await env.DB.prepare(sql).run();
  ready.add(env.DB);
}
export const checkinDeletion = (env, userId) => [env.DB.prepare('DELETE FROM user_checkins WHERE user_id=?').bind(userId)];

/* the reward for a check-in that makes a run of `streak` days */
export const checkinReward = streak => CHECKIN_REWARD + (streak > 0 && streak % CHECKIN_WEEK === 0 ? CHECKIN_WEEK_BONUS : 0);

async function status(env, userId, t) {
  const today = dayOf(t), yesterday = dayOf(t - 86400);
  const rows = (await env.DB.prepare('SELECT day,streak FROM user_checkins WHERE user_id=? ORDER BY day DESC LIMIT 31').bind(userId).all()).results || [];
  /* rows from before the switch to UTC carry Korean dates, up to one day ahead of the UTC date: such a row counts as today */
  const last = rows[0], done = !!last && last.day >= today;
  const streak = last && last.day >= yesterday ? last.streak : 0;
  const total = (await env.DB.prepare('SELECT COUNT(*) AS n FROM user_checkins WHERE user_id=?').bind(userId).first())?.n || 0;
  return { today, done, streak, total, days: rows.map(r => r.day), now: t, resetAt: nextReset(t), next: checkinReward(streak + 1) / 10,
    reward: CHECKIN_REWARD / 10, weekBonus: CHECKIN_WEEK_BONUS / 10, week: CHECKIN_WEEK };
}

export function createCheckinRouter({ HttpError, needUser, limit, now }) {
  return async function checkinRoute(p, m, body, me, env) {
    if (p !== '/api/me/checkin') return undefined;
    needUser(me);
    await ensureCheckinSchema(env);
    const t = now();
    if (m === 'GET') return status(env, me.id, t);
    if (m !== 'POST') throw new HttpError(405, 'method_not_allowed');
    await limit(env, 'checkin:' + me.id, 30, 3600);
    const before = await status(env, me.id, t);
    if (before.done) return { ...before, gained: 0, tokens: await tokensOf(env, me.id) };
    const streak = before.streak + 1, reward = checkinReward(streak);
    const row = await env.DB.prepare('INSERT INTO user_checkins(user_id,day,streak,reward,created_at) VALUES(?,?,?,?,?) ON CONFLICT(user_id,day) DO NOTHING RETURNING day')
      .bind(me.id, before.today, streak, reward, t).first();
    if (row) await giveTenths(env, me.id, reward, 'checkin', `${before.today} · ${streak}`, t);
    const after = await status(env, me.id, t);
    return { ...after, gained: row ? reward / 10 : 0, tokens: await tokensOf(env, me.id) };
  };
}
