/* The member's own activity for the profile page (#/me): problems done per day over the last year, counted on Korean
   days (UTC+9), and the Monthly Problems rating after each period. Read-only: nothing is written or stored here.
   - a day's count: practice problems answered right (each problem once a day), Monthly Problems sent, and exam
     sittings graded;
   - the rating after a period: the same formula as the ranking (public-data.js rateUser), over the problems solved
     (80 % of the points) in that period and every period before it. */
import { rateUser } from './public-data.js';
import { visibleMonthlySql } from './monthly-answers.js';

export const ACTIVITY_DAYS = 371;                  // 53 weeks, so a full 52-week grid always fills
const KST = 9 * 3600;
const safe = async (fn, fallback) => { try { return await fn(); } catch { return fallback; } };

export async function activityOf(env, userId, t) {
  const DB = env.DB, since = t - ACTIVITY_DAYS * 86400, counts = new Map();
  const add = rows => { for (const r of rows || []) if (r && /^\d{4}-\d{2}-\d{2}$/.test(r.d) && r.n > 0) counts.set(r.d, (counts.get(r.d) || 0) + r.n); };
  const day = col => `date(${col}+${KST},'unixepoch')`;
  add(await safe(async () => (await DB.prepare(`SELECT d, COUNT(*) AS n FROM (SELECT DISTINCT ${day('created_at')} AS d, item_id FROM practice_attempts
    WHERE user_id=? AND created_at>=? AND result IN ('right','solved')) GROUP BY d`).bind(userId, since).all()).results, []));
  add(await safe(async () => (await DB.prepare(`SELECT ${day('created_at')} AS d, COUNT(DISTINCT problem_id) AS n FROM submissions
    WHERE user_id=? AND created_at>=? GROUP BY d`).bind(userId, since).all()).results, []));
  add(await safe(async () => (await DB.prepare(`SELECT ${day('started_at')} AS d, COUNT(*) AS n FROM lab_sessions
    WHERE user_id=? AND started_at>=? AND status='graded' GROUP BY d`).bind(userId, since).all()).results, []));
  return {days: [...counts].sort((a, b) => a[0] < b[0] ? -1 : 1), since: new Date((since + KST) * 1000).toISOString().slice(0, 10),
    today: new Date((t + KST) * 1000).toISOString().slice(0, 10), tz: 'Asia/Seoul'};
}

export async function ratingHistory(env, userId) {
  const read = visible => env.DB.prepare(`SELECT p.week AS period, MIN(p.opens_at) AS opens, p.level, p.points, MAX(x.score) AS s
    FROM submissions x JOIN problems p ON p.id=x.problem_id
    WHERE x.user_id=? AND x.status='graded'${visible ? ' AND ' + visibleMonthlySql('p') : ''} GROUP BY x.problem_id`).bind(userId).all();
  /* retired problems leave the rating as they leave the ranking; before any was retired the table may not exist yet */
  const rows = await safe(async () => (await read(true)).results, null) ?? await safe(async () => (await read(false)).results, []);
  const periods = new Map();
  for (const r of rows) {
    const at = periods.get(r.period) || {period: r.period, opens: r.opens, levels: []};
    at.opens = Math.min(at.opens, r.opens);
    if (r.s >= r.points * 0.8) at.levels.push(r.level);
    periods.set(r.period, at);
  }
  const levels = [];
  return [...periods.values()].sort((a, b) => a.opens - b.opens).map(p => { levels.push(...p.levels); return {period: p.period, rating: rateUser(levels)}; });
}
