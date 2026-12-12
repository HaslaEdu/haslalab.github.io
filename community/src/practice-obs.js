/* Past-paper and textbook problems (the rated problem list, practice/problemset.json, and the problem bank's books,
   practice/book-index.json): their difficulty and their solving time, corrected by learners' answers.

   Each problem starts at the rating it was given by reading it (its prior, from the two files the site publishes, never
   from the page). A learner's FIRST answer to it moves an Elo estimate against the learner's rating in the problem's
   field (practice_skills), only when that rating has some answers behind it (OBS_MIN_USER_N), at most OBS_USER_DAY_CAP
   problems a learner a day. A checked answer weighs 1, a self-mark ("solved" / "missed") OBS_SELF_W, each hint seen
   lowers the weight. The rating used is shrunk to the prior by OBS_SHRINK pseudo-answers and stays within OBS_SPAN of it.

   Time: a first answer marked solved or right carries the seconds the problem was open (sec); the log of it is summed.
   The suggested time is the geometric mean × OBS_TIME_MARGIN, reported once OBS_TIME_MIN answers are behind it; the
   page blends it with the starting time (practice-tools.js blendPace).

   The Elo runs on the daily ratings' internal scale (practice-rating.js), where the list's numbers are listRating of it. */
import { LIST_KNOTS, listRating, expected } from './practice-rating.js';

export const OBS_K = 24, OBS_SHRINK = 15, OBS_SPAN = 500, OBS_MIN_USER_N = 5, OBS_USER_DAY_CAP = 30, OBS_SELF_W = 0.5;
export const OBS_TIME_MIN = 3, OBS_TIME_MARGIN = 1.25, OBS_SEC_MIN = 10, OBS_SEC_MAX = 6 * 3600;
export const OBS_MODES = ['contest', 'bank'];

export const OBS_SCHEMA = [
  `CREATE TABLE IF NOT EXISTS practice_item_obs (
     item_id TEXT PRIMARY KEY,
     prior REAL NOT NULL,
     raw REAL NOT NULL,
     n REAL NOT NULL DEFAULT 0,
     users INTEGER NOT NULL DEFAULT 0,
     sum_s REAL NOT NULL DEFAULT 0,
     sum_p REAL NOT NULL DEFAULT 0,
     t_n INTEGER NOT NULL DEFAULT 0,
     t_log REAL NOT NULL DEFAULT 0,
     last_at INTEGER NOT NULL)`
];

/* the list's number back to the internal scale (inverse of listRating, linear between the same knots) */
export function internalOf(listR) {
  const y = Number(listR), K = LIST_KNOTS;
  if (!Number.isFinite(y)) return null;
  if (y <= K[0][1]) return K[0][0];
  for (let i = 1; i < K.length; i++) if (y <= K[i][1]) return K[i - 1][0] + (K[i][0] - K[i - 1][0]) * (y - K[i - 1][1]) / (K[i][1] - K[i - 1][1]);
  const [[x0, y0], [x1, y1]] = K.slice(-2);
  return x1 + (x1 - x0) * (Math.min(3500, y) - y1) / (y1 - y0);
}
const round1 = x => Math.round(x * 10) / 10;
/* the rating shown for a row: the prior moved by n/(n+shrink) of the way to the estimate, on the list's scale */
export function obsRating(row) {
  const p = internalOf(row.prior), est = p + (row.n / (row.n + OBS_SHRINK)) * (row.raw - p);
  return Math.round(listRating(est));
}
export function obsTime(row) {
  return row.t_n >= OBS_TIME_MIN ? Math.round(Math.exp(row.t_log / row.t_n) * OBS_TIME_MARGIN / 30) * 30 : null;
}
/* one answer's move: s 1 or 0, w its weight, rUser the learner's internal rating. Returns the raw estimate after it */
export function obsMove(row, rUser, s, w) {
  const p = internalOf(row.prior), pr = expected(rUser, row.raw);
  const raw = Math.max(p - OBS_SPAN, Math.min(p + OBS_SPAN, row.raw + OBS_K * w * (pr - s)));
  return { raw: round1(raw), p: pr };
}
export const obsWeight = (a, checked) => (checked ? 1 : OBS_SELF_W) / (1 + Math.max(0, a.hints | 0));
const S_OF = { right: [1, 1], solved: [1, 0], wrong: [0, 1], giveup: [0, 1], missed: [0, 0] };

/* the priors: problem id → list rating, from the site's published files; kept for six hours in the isolate */
let priors = null, priorsAt = 0;
export function usePriorsForTest(map) { priors = map; priorsAt = map ? Date.now() + 1e12 : 0; }
async function loadPriors(env) {
  if (priors && Date.now() - priorsAt < 6 * 3600e3) return priors;
  const site = (env.SITE_ORIGIN || 'https://haslalab.org').replace(/\/$/, ''), map = new Map();
  try {
    const ps = await (await fetch(site + '/practice/problemset.json', { cf: { cacheTtl: 3600 } })).json();
    for (const row of ps.items || []) if (Number.isFinite(row[7])) map.set(row[0], row[7]);
  } catch {}
  try {
    const bk = await (await fetch(site + '/practice/book-index.json', { cf: { cacheTtl: 3600 } })).json();
    for (const row of bk.items || []) if (Number.isFinite(row[4])) map.set('bank:' + row[0], row[4]);
  } catch {}
  if (map.size) { priors = map; priorsAt = Date.now(); }
  return priors || map;
}
const keyOf = id => (/^q_/.test(id) ? 'bank:' + id : id);

/* the statements recording what a batch of attempts says about past-paper and textbook problems. skills: the learner's
   field ratings before this batch (unit → {rating, n}). clean: the batch as the attempts route checked it */
export async function obsStatements(env, userId, clean, skills, t) {
  const DB = env.DB, firsts = new Map();
  for (const a of clean) if (OBS_MODES.includes(a.mode) && S_OF[a.result] && !a.graded && !firsts.has(keyOf(a.item_id))) firsts.set(keyOf(a.item_id), a);
  if (!firsts.size) return [];
  const pri = await loadPriors(env), ids = [...firsts.keys()].filter(id => pri.has(id));
  if (!ids.length) return [];
  const marks = ids.map(() => '?').join(','), raws = ids.flatMap(id => (id.startsWith('bank:') ? [id, id.slice(5)] : [id]));
  const answered = new Set((await DB.prepare(`SELECT DISTINCT item_id FROM practice_attempts WHERE user_id=? AND result NOT IN ('hint','skip','place') AND item_id IN (${raws.map(() => '?').join(',')})`)
    .bind(userId, ...raws).all()).results.map(r => keyOf(r.item_id)));
  const dayN = (await DB.prepare(`SELECT COUNT(DISTINCT item_id) AS n FROM practice_attempts WHERE user_id=? AND created_at>=? AND mode IN ('contest','bank') AND result IN ('right','solved','wrong','giveup','missed')`)
    .bind(userId, t - 86400).first())?.n || 0;
  const rows = new Map(((await DB.prepare(`SELECT * FROM practice_item_obs WHERE item_id IN (${marks})`).bind(...ids).all()).results || []).map(r => [r.item_id, r]));
  const out = [];
  let counted = dayN;
  for (const id of ids) {
    if (answered.has(id) || counted >= OBS_USER_DAY_CAP) continue;
    const a = firsts.get(id), [s, checked] = S_OF[a.result], prior = pri.get(id);
    let row = rows.get(id);
    if (!row) {
      row = { item_id: id, prior, raw: round1(internalOf(prior)), n: 0, users: 0, sum_s: 0, sum_p: 0, t_n: 0, t_log: 0 };
      out.push(DB.prepare('INSERT OR IGNORE INTO practice_item_obs(item_id,prior,raw,n,users,sum_s,sum_p,t_n,t_log,last_at) VALUES(?,?,?,0,0,0,0,0,0,?)').bind(id, prior, row.raw, t));
    } else if (row.prior !== prior) {
      /* the prior was re-rated: the evidence keeps its distance from it */
      const shift = internalOf(prior) - internalOf(row.prior);
      row = { ...row, prior, raw: round1(row.raw + shift) };
      out.push(DB.prepare('UPDATE practice_item_obs SET prior=?,raw=? WHERE item_id=?').bind(prior, row.raw, id));
    }
    const sk = skills.get(a.unit);
    if (sk && sk.n >= OBS_MIN_USER_N) {
      const w = obsWeight(a, checked), mv = obsMove(row, sk.rating, s, w);
      out.push(DB.prepare('UPDATE practice_item_obs SET raw=?,n=n+?,users=users+1,sum_s=sum_s+?,sum_p=sum_p+?,last_at=? WHERE item_id=?').bind(mv.raw, w, s, mv.p, t, id));
    }
    const sec = Number(a.sec);
    if (s === 1 && Number.isFinite(sec) && sec >= OBS_SEC_MIN && sec <= OBS_SEC_MAX && !(a.hints > 0))
      out.push(DB.prepare('UPDATE practice_item_obs SET t_n=t_n+1,t_log=t_log+?,last_at=? WHERE item_id=?').bind(Math.log(sec), t, id));
    counted++;
  }
  return out;
}

/* for the page: {id: [list rating, weighted answers, suggested seconds or null, timed answers]} for problems with answers */
export async function obsItems(env) {
  const rows = (await env.DB.prepare('SELECT item_id,prior,raw,n,t_n,t_log FROM practice_item_obs WHERE n>0 OR t_n>0 ORDER BY last_at DESC LIMIT 20000').all()).results || [];
  return Object.fromEntries(rows.map(r => [r.item_id, [obsRating(r), Math.round(r.n * 100) / 100, obsTime(r), r.t_n]]));
}
