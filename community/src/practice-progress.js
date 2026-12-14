/* Learn section progress on the member's account: every answered, self-marked or skipped practice problem,
   one rating per unit (Elo-style, the item's difficulty step against the learner), and the small state the
   practice page keeps (levels per unit, XP, study days, solved and missed problems) so it follows the member
   across devices. Guests keep the same data in their browser only; nothing here is required to practise. */
import { leagueFromAttempts } from './league.js';
import { listRating, timeCredit, paceByRating, outcomeOf, selfMarked, shrunk, levelMove, unitMove, itemMove, effRating, expected, anomalous, replayLevel, SOURCES, ITEM_K, ITEM_SPAN, ITEM_SHRINK, ITEM_MIN_USER_N, ITEM_USER_DAY_CAP } from './practice-rating.js';
import { serverPrior } from './item-priors.js';
import { OBS_SCHEMA, obsStatements, obsItems } from './practice-obs.js';
export const PRACTICE_SCHEMA = [
  `CREATE TABLE IF NOT EXISTS practice_attempts (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     user_id INTEGER NOT NULL,
     item_id TEXT NOT NULL,
     mode TEXT NOT NULL,
     unit TEXT NOT NULL,
     step REAL NOT NULL,
     result TEXT NOT NULL,
     created_at INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS practice_attempts_user ON practice_attempts(user_id, created_at DESC)`,
  `CREATE TABLE IF NOT EXISTS practice_skills (
     user_id INTEGER NOT NULL,
     unit TEXT NOT NULL,
     rating REAL NOT NULL,
     n INTEGER NOT NULL DEFAULT 0,
     right_n INTEGER NOT NULL DEFAULT 0,
     last_at INTEGER NOT NULL,
     PRIMARY KEY (user_id, unit))`,
  `CREATE TABLE IF NOT EXISTS practice_state (
     user_id INTEGER PRIMARY KEY,
     state TEXT NOT NULL,
     updated_at INTEGER NOT NULL)`,
  /* the daily problems' difficulty, one per study level (L1-L4): worked out here from the recorded daily attempts,
     never taken from the page */
  `CREATE TABLE IF NOT EXISTS practice_daily (
     user_id INTEGER NOT NULL,
     level TEXT NOT NULL,
     rating REAL NOT NULL,
     n INTEGER NOT NULL DEFAULT 0,
     dir INTEGER NOT NULL DEFAULT 0,
     updated_at INTEGER NOT NULL,
     PRIMARY KEY (user_id, level))`,
  /* each problem's difficulty on the same scale, calibrated from learners' checked first daily answers (practice-rating.js):
     the prior (labelled in practice/item-priors.json, else from its step), raw Elo estimate, the shrunk rating that is
     used, the weighted answer count; shrink is the prior's pseudo-count and prior_src says where the prior came from */
  `CREATE TABLE IF NOT EXISTS practice_item_stats (
     item_id TEXT PRIMARY KEY,
     prior REAL NOT NULL,
     raw REAL NOT NULL,
     rating REAL NOT NULL,
     n REAL NOT NULL DEFAULT 0,
     users INTEGER NOT NULL DEFAULT 0,
     sum_s REAL NOT NULL DEFAULT 0,
     sum_p REAL NOT NULL DEFAULT 0,
     last_at INTEGER NOT NULL,
     shrink REAL,
     prior_src TEXT)`,
  /* one row per rating move (docs/daily-practice/rating-model.md §4): what was predicted, what happened, what moved.
     A written answer's move is bound to its grading (graded_id, once); an appeal replays it (replayed_at) */
  `CREATE TABLE IF NOT EXISTS practice_rating_events (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     user_id INTEGER NOT NULL,
     item_id TEXT NOT NULL,
     level TEXT,
     unit TEXT NOT NULL,
     source TEXT NOT NULL,
     hints INTEGER NOT NULL DEFAULT 0,
     graded_id INTEGER,
     verified INTEGER NOT NULL DEFAULT 0,
     s REAL NOT NULL,
     s_orig REAL NOT NULL,
     p REAL NOT NULL,
     r_eff REAL NOT NULL,
     r_item REAL NOT NULL,
     r_level_before REAL,
     r_level_after REAL,
     r_unit_before REAL NOT NULL,
     r_unit_after REAL NOT NULL,
     k REAL NOT NULL,
     kscale REAL NOT NULL,
     delta REAL NOT NULL,
     item_counted INTEGER NOT NULL DEFAULT 0,
     item_w REAL NOT NULL DEFAULT 0,
     created_at INTEGER NOT NULL,
     replayed_at INTEGER)`,
  `CREATE INDEX IF NOT EXISTS practice_rating_events_user ON practice_rating_events(user_id, id DESC)`,
  `CREATE INDEX IF NOT EXISTS practice_rating_events_item ON practice_rating_events(item_id)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS practice_rating_events_graded ON practice_rating_events(graded_id)`,
  /* how hard a problem felt, from members who tried it (-1 easier than its rating, 0 about right, 1 harder): shown
     beside the rating; it does not move any rating */
  `CREATE TABLE IF NOT EXISTS practice_item_votes (
     item_id TEXT NOT NULL,
     user_id INTEGER NOT NULL,
     vote INTEGER NOT NULL,
     created_at INTEGER NOT NULL,
     PRIMARY KEY (item_id, user_id))`
];
export const VOTE_ID = /^[A-Za-z0-9][A-Za-z0-9~._-]{0,99}$/;
/* the vote counts of some problems, [easier, about right, harder], and this member's own vote */
export async function itemVotes(DB, ids, userId) {
  if (!ids.length) return { votes: {}, mine: {} };
  const marks = ids.map(() => '?').join(',');
  const rows = (await DB.prepare(`SELECT item_id,vote,COUNT(*) AS n FROM practice_item_votes WHERE item_id IN (${marks}) GROUP BY item_id,vote`).bind(...ids).all()).results || [];
  const votes = {};
  for (const r of rows) { const v = votes[r.item_id] ||= [0, 0, 0]; if (r.vote >= -1 && r.vote <= 1) v[r.vote + 1] = r.n; }
  const mine = {};
  if (userId) for (const r of (await DB.prepare(`SELECT item_id,vote FROM practice_item_votes WHERE user_id=? AND item_id IN (${marks})`).bind(userId, ...ids).all()).results || []) mine[r.item_id] = r.vote;
  return { votes, mine };
}
/* columns added to practice_attempts after it first shipped: hints seen on the problem, where it was answered ('daily'),
   the study level of a daily answer, and the grading a written answer's attempt belongs to */
const ATTEMPT_COLUMNS = [['hints', 'INTEGER NOT NULL DEFAULT 0'], ['ctx', 'TEXT'], ['level', 'TEXT'], ['graded_id', 'INTEGER'], ['sec', 'INTEGER']];
/* columns added to practice_item_stats once its prior became server-owned: the prior's pseudo-count and its source */
const ITEM_COLUMNS = [['shrink', 'REAL'], ['prior_src', 'TEXT']];
/* columns added to practice_rating_events with the per-field ratings: the field moved and its rating before and after */
const EVENT_COLUMNS = [['area', 'TEXT'], ['r_area_before', 'REAL'], ['r_area_after', 'REAL']];
/* ── the daily rating by field: each study level keeps one row per field (practice_daily level 'L2.em'); the level's
   own row (what rankings and profiles show) is the mean of its field rows. The fields are learn-path.js RATING_AREAS
   (ratingAreaOf there is the same mapping). ── */
const RATING_UNIT = { 'mechanics/fluids': 'fluids', 'modern/special_relativity': 'relativity', 'modern/general_relativity': 'relativity', 'modern/solids': 'solid', 'modern/nuclear': 'nuclear' };
const RATING_FROM = { mechanics: 'mechanics', waves: 'mechanics', em: 'em', thermal: 'thermal', optics: 'optics', modern: 'quantum', experiment: 'experiment' };
export const RATING_FIELDS = ['mechanics', 'em', 'thermal', 'optics', 'fluids', 'quantum', 'relativity', 'solid', 'nuclear', 'particle', 'astro', 'experiment'];
export function ratingAreaOf(unit) {
  const u = String(unit || ''), a = u.split('/')[0];
  if (RATING_UNIT[u]) return RATING_UNIT[u];
  if (u.endsWith('/*') && RATING_FIELDS.includes(a)) return a;
  return RATING_FROM[a] || null;
}
/* the level's rating as the mean of its field rows (none yet: unchanged) */
export function compositeOf(daily, level) {
  const rs = Object.entries(daily).filter(([k]) => k.startsWith(level + '.')).map(([, d]) => d.rating);
  return rs.length ? Math.round(rs.reduce((x, y) => x + y, 0) / rs.length * 10) / 10 : null;
}
/* the rows of a level to write: its own and its fields' */
const levelKeys = (daily, level) => Object.keys(daily).filter(k => k === level || k.startsWith(level + '.'));
export const MODES = ['exam', 'bank', 'contest', 'track', 'diag'];
/* 'place': the placement test's verdict for a unit — the rating starts at that step if the unit has none yet;
   'hint': a hint was shown (recorded the moment it is shown, so the league knows of it whatever the answer says later);
   'giveup': "I can't solve this" on a daily problem — a miss that also lowers the daily difficulty */
export const RESULTS = ['right', 'wrong', 'solved', 'missed', 'skip', 'place', 'hint', 'giveup'];
export const CONTEXTS = ['daily', 'placement'];
export const STUDY_LEVELS = ['L1', 'L2', 'L3', 'L4', 'L5'];
export const MAX_HINTS = 5;
export const UNIT_RE = /^(?:[a-z]+\/[a-z_]+|[a-z]+\/\*|contest\/[a-z]+)$/;
const ITEM = /^[\w~.:-]{3,120}$/;
const MAX_BATCH = 50, MAX_STATE = 200000, RECENT_MAX = 60, RECENT_DAYS = 60;

/* rating scale: a problem at step s sits at 1000 + 100·s; a learner starts at step 3 (1300) */
export const START = 1300;
export const stepRating = step => 1000 + 100 * step;
export const ratingStep = rating => Math.max(1, Math.min(10, Math.round((rating - 1000) / 100)));
export function updateRating(rating, step, result) {
  if (result === 'skip' || result === 'place' || result === 'hint') return rating;
  /* checked answers count fully; a track problem got right with hints ("solved") counts half. A self-mark never reaches
     here (the attempts route skips it) */
  return updateRatingBy(rating, step, result === 'right' || result === 'solved' ? 1 : 0, result === 'right' || result === 'wrong' ? 32 : 16);
}
/* the same move for a result between 0 and 1 (a photo-graded written answer: the fraction of its marks) */
export function updateRatingBy(rating, step, won, k = 32) {
  const expected = 1 / (1 + 10 ** ((stepRating(step) - rating) / 400));
  return Math.round((rating + k * (Math.max(0, Math.min(1, won)) - expected)) * 10) / 10;
}

/* ── the daily problems' difficulty (practice-tools.js has the same numbers for the page; the tests check both).
   One rating per study level, on the same scale as the problems (step s = 1000 + 100 s). A new learner starts in the
   middle of the level's steps ("medium"). Elo against the problem's step: K = 48 for the first 10 rated answers, 20
   after; right or solved goes up, wrong, missed or "I can't solve this" goes down (the last at least K/2, so the next
   problems are easier); hints shrink a rise by a third each (three or more: no change) and never turn it into a fall.
   Kept inside the level's steps widened by one. A problem moves the rating once a day, and at most 60 a day. ── */
/* five levels since 2026-12: high school, AP, competitions, olympiad, university (practice-tools.js STUDY_LEVELS) */
export const LEVEL_STEPS = Object.freeze({ L1: [2, 7], L2: [3, 7], L3: [5, 8], L4: [6, 9], L5: [7, 10] });
/* olympiad and university share a range and differ in where a new learner starts (practice-tools.js LEVEL_START) */
export const LEVEL_START = Object.freeze({ L1: 1.5, L2: 2.5, L3: 4.5, L4: 6.5, L5: 8 });
export const DAILY_K_FIRST = 48, DAILY_K = 20, DAILY_FIRST_N = 10, DAILY_RATED_PER_DAY = 60;
const levelKey = level => (LEVEL_STEPS[level] ? level : 'L1');
export const dailyBounds = level => { const [lo, hi] = LEVEL_STEPS[levelKey(level)]; return [stepRating(Math.max(1, lo - 1)), stepRating(Math.min(10, hi + 1))]; };
/* a new learner starts just below the level's easiest step (practice-tools.js dailyStart, the same) */
export const dailyStart = level => stepRating(LEVEL_START[levelKey(level)]);
export const dailyK = n => (n < DAILY_FIRST_N ? DAILY_K_FIRST : DAILY_K);
export const DAILY_RESULTS = ['right', 'solved', 'wrong', 'missed', 'giveup'];
export function dailyUpdate(rating, n, step, result, hints = 0, level = 'L1') {
  if (!DAILY_RESULTS.includes(result)) return rating;
  const won = result === 'right' || result === 'solved' ? 1 : 0, h = Math.max(0, Math.min(MAX_HINTS, Math.floor(Number(hints) || 0)));
  const k = dailyK(n), expected = 1 / (1 + 10 ** ((stepRating(Math.max(1, Math.min(10, Number(step) || 3))) - rating) / 400));
  let delta = k * (won - expected);
  if (won) delta *= Math.max(0, 1 - h / 3);
  if (result === 'giveup') delta = Math.min(delta, -k / 2);
  const [lo, hi] = dailyBounds(level);
  return Math.round(Math.max(lo, Math.min(hi, rating + delta)) * 10) / 10;
}

const ready = new WeakSet();
export async function ensurePracticeSchema(env) {
  if (ready.has(env.DB)) return;
  /* one statement at a time: an index is prepared only after its table exists */
  for (const sql of [...PRACTICE_SCHEMA, ...OBS_SCHEMA]) await env.DB.prepare(sql).run();
  for (const [table, columns] of [['practice_attempts', ATTEMPT_COLUMNS], ['practice_item_stats', ITEM_COLUMNS], ['practice_rating_events', EVENT_COLUMNS]]) {
    const have = new Set(((await env.DB.prepare(`PRAGMA table_info(${table})`).all()).results || []).map(c => c.name));
    for (const [name, type] of columns) if (!have.has(name)) {
      try { await env.DB.prepare(`ALTER TABLE ${table} ADD COLUMN ${name} ${type}`).run(); }
      catch (e) { if (!/duplicate column/i.test(String(e?.message || e))) throw e; }
    }
  }
  ready.add(env.DB);
}

/* ── rating events (docs/daily-practice/rating-model.md; the numbers are practice-rating.js). Every daily answer that
   moves a rating is one event: the level's rating, the unit's, and — on a learner's first answer to the problem, when
   they qualify — the problem's own difficulty. A written answer's event is made by its grading (rateGraded), once. ── */
const marks = n => Array.from({ length: n }, () => '?').join(',');
/* what a batch of events needs first: the problems this learner answered before, those problems' difficulty, the
   learner's last 20 outcomes and how many problem updates they made in the last day */
async function eventContext(env, userId, itemIds, t) {
  const DB = env.DB, ids = [...new Set(itemIds)];
  const answered = new Set(ids.length ? (await DB.prepare(`SELECT DISTINCT item_id FROM practice_attempts WHERE user_id=? AND result NOT IN ('hint','skip','place') AND item_id IN (${marks(ids.length)})`)
    .bind(userId, ...ids).all()).results.map(r => r.item_id) : []);
  const stats = new Map(ids.length ? (await DB.prepare(`SELECT item_id,prior,raw,rating,n,users,sum_s,sum_p,last_at,shrink,prior_src FROM practice_item_stats WHERE item_id IN (${marks(ids.length)})`)
    .bind(...ids).all()).results.map(r => [r.item_id, r]) : []);
  const recent = (await DB.prepare('SELECT s,p FROM practice_rating_events WHERE user_id=? ORDER BY id DESC LIMIT 20').bind(userId).all()).results || [];
  const counted = (await DB.prepare('SELECT COUNT(*) AS n FROM practice_rating_events WHERE user_id=? AND item_counted=1 AND created_at>=?').bind(userId, t - 86400).first())?.n || 0;
  return { answered, stats, recent, counted };
}
/* one event. ev: {item_id, unit, step, level (null: not a daily answer), source, s, hints, graded_id, at}. daily and
   skills are the learner's current ratings and are moved in place; returns the statements to run and the event */
function rateOne(DB, cx, userId, ev, daily, skills, t) {
  const statements = [], src = SOURCES[ev.source] || SOURCES.mc, at = Number.isFinite(ev.at) ? ev.at : t;
  let st = cx.stats.get(ev.item_id);
  /* the prior is the server's: the labelled one (practice/item-priors.json) when the problem has one, else the step
     formula from the step the page sends */
  const sp = serverPrior(ev.item_id, ev.step);
  if (!st && ev.level) {
    st = { item_id: ev.item_id, prior: sp.prior, raw: sp.prior, rating: sp.prior, n: 0, users: 0, sum_s: 0, sum_p: 0, last_at: t, shrink: sp.shrink, prior_src: sp.src };
    cx.stats.set(ev.item_id, st);
    statements.push(DB.prepare('INSERT OR IGNORE INTO practice_item_stats(item_id,prior,raw,rating,n,users,sum_s,sum_p,last_at,shrink,prior_src) VALUES(?,?,?,?,0,0,0,0,?,?,?)').bind(ev.item_id, sp.prior, sp.prior, sp.prior, t, sp.shrink, sp.src));
  } else if (st && sp.src === 'label' && (Math.abs(st.prior - sp.prior) > 0.05 || st.shrink !== sp.shrink || st.prior_src !== 'label')) {
    /* a label arrived (or changed) for a problem already seen: the prior moves to it and the evidence gathered so far
       moves with it (raw keeps its distance from the prior) */
    const shift = sp.prior - st.prior, raw = Math.round((st.raw + shift) * 10) / 10;
    st = { ...st, prior: sp.prior, raw, shrink: sp.shrink, prior_src: 'label', rating: shrunk(sp.prior, raw, st.n, sp.shrink) };
    cx.stats.set(ev.item_id, st);
    statements.push(DB.prepare('UPDATE practice_item_stats SET prior=?,raw=?,rating=?,shrink=?,prior_src=? WHERE item_id=?').bind(st.prior, st.raw, st.rating, st.shrink, 'label', ev.item_id));
  }
  const rItem = st ? st.rating : sp.prior;
  const u = skills.get(ev.unit) || { unit: ev.unit, rating: START, n: 0, right_n: 0, last_at: at };
  const d = ev.level ? daily[ev.level] || { rating: dailyStart(ev.level), n: 0, dir: 0, updated_at: at } : null;
  /* the field's rating moves (a field not met yet starts at the level's); the level becomes the mean of its fields */
  const area = d ? ratingAreaOf(ev.unit) : null, akey = area ? ev.level + '.' + area : null;
  const fa = akey ? daily[akey] || { rating: d.rating, n: 0, dir: 0, updated_at: at } : null;
  const rEff = d ? effRating((fa || d).rating, u) : u.rating, p = expected(rEff, rItem);
  let lv = null, ar = null;
  if (d) {
    const base = fa || d, k = dailyK(base.n), m = levelMove({ rating: base.rating, k, rItem, s: ev.s, source: ev.source, hints: ev.hints, bounds: dailyBounds(ev.level) });
    if (fa) { daily[akey] = { rating: m.after, n: fa.n + 1, dir: m.after > fa.rating ? 1 : m.after < fa.rating ? -1 : 0, updated_at: Math.max(fa.updated_at || 0, at) }; ar = { before: fa.rating, after: m.after }; }
    const after = fa ? compositeOf(daily, ev.level) : m.after;
    lv = { before: d.rating, after, k, delta: Math.round((after - d.rating) * 10) / 10 };
    daily[ev.level] = { rating: after, n: d.n + 1, dir: after > d.rating ? 1 : after < d.rating ? -1 : 0, updated_at: Math.max(d.updated_at || 0, at) };
  }
  const uAfter = unitMove({ rating: u.rating, rItem, s: ev.s, source: ev.source, hints: ev.hints });
  const { placed, ...uRest } = u;
  skills.set(ev.unit, { ...uRest, rating: uAfter, n: u.n + 1, right_n: u.right_n + (ev.s >= 0.7 ? 1 : 0), last_at: Math.max(u.last_at || 0, at) });
  /* the problem learns only from first answers of learners with some history, a few a day each, and not from made-up runs */
  let counted = 0, w = 0;
  if (d && st && !cx.answered.has(ev.item_id) && d.n >= ITEM_MIN_USER_N && cx.counted < ITEM_USER_DAY_CAP && !anomalous(cx.recent)) {
    counted = 1; w = src.w; cx.counted++;
    const sItem = timeCredit(ev.s, ev.sec, paceByRating(rItem)), next = itemMove(st, { p, s: sItem, w, hints: ev.hints });
    statements.push(DB.prepare('UPDATE practice_item_stats SET raw=MAX(prior-?,MIN(prior+?,raw+?)),n=n+?,users=users+1,sum_s=sum_s+?,sum_p=sum_p+?,last_at=? WHERE item_id=?')
      .bind(ITEM_SPAN, ITEM_SPAN, next.raw - st.raw, w, sItem, p, t, ev.item_id),
      DB.prepare('UPDATE practice_item_stats SET rating=ROUND((prior+n/(n+COALESCE(shrink,?))*(raw-prior))*10)/10 WHERE item_id=?').bind(ITEM_SHRINK, ev.item_id));
    cx.stats.set(ev.item_id, next);
  }
  cx.answered.add(ev.item_id);
  cx.recent.unshift({ s: ev.s, p }); cx.recent.length = Math.min(cx.recent.length, 20);
  const k = lv ? lv.k : 32, round4 = x => Math.round(x * 1e4) / 1e4;
  const event = { item_id: ev.item_id, level: ev.level || null, unit: ev.unit, source: ev.source, hints: ev.hints | 0, graded_id: ev.graded_id || null,
    verified: ev.source === 'graded' ? 1 : 0, s: round4(ev.s), p: round4(p), r_eff: Math.round(rEff * 10) / 10, r_item: rItem,
    r_level_before: lv ? lv.before : null, r_level_after: lv ? lv.after : null, r_unit_before: u.rating, r_unit_after: uAfter,
    k, kscale: src.kscale, delta: lv ? lv.delta : Math.round((uAfter - u.rating) * 10) / 10, item_counted: counted, item_w: w, created_at: t,
    area: ar ? area : null, r_area_before: ar ? ar.before : null, r_area_after: ar ? ar.after : null };
  statements.push(DB.prepare(`INSERT INTO practice_rating_events(user_id,item_id,level,unit,source,hints,graded_id,verified,s,s_orig,p,r_eff,r_item,r_level_before,r_level_after,r_unit_before,r_unit_after,k,kscale,delta,item_counted,item_w,created_at,area,r_area_before,r_area_after)
    VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).bind(userId, event.item_id, event.level, event.unit, event.source, event.hints, event.graded_id, event.verified, event.s, event.s, event.p,
    event.r_eff, event.r_item, event.r_level_before, event.r_level_after, event.r_unit_before, event.r_unit_after, event.k, event.kscale, event.delta, event.item_counted, event.item_w, t,
    event.area, event.r_area_before, event.r_area_after));
  return { statements, event };
}
/* what the page is told about an event: enough to say "medium ↑ +4.8" */
export const eventView = e => ({ item_id: e.item_id, level: e.level, area: e.area || null, area_before: e.r_area_before ?? null, area_after: e.r_area_after ?? null, source: e.source, s: e.s, p: e.p, r_item: e.r_item,
  before: e.r_level_before ?? e.r_unit_before, after: e.r_level_after ?? e.r_unit_after, delta: e.delta, unit_before: e.r_unit_before, unit_after: e.r_unit_after });
const skillWrite = (DB, userId, s) => DB.prepare('INSERT INTO practice_skills(user_id,unit,rating,n,right_n,last_at) VALUES(?,?,?,?,?,?) ON CONFLICT(user_id,unit) DO UPDATE SET rating=excluded.rating,n=excluded.n,right_n=excluded.right_n,last_at=excluded.last_at')
  .bind(userId, s.unit, s.rating, s.n, s.right_n, s.last_at);
const dailyWrite = (DB, userId, level, d) => DB.prepare('INSERT INTO practice_daily(user_id,level,rating,n,dir,updated_at) VALUES(?,?,?,?,?,?) ON CONFLICT(user_id,level) DO UPDATE SET rating=excluded.rating,n=excluded.n,dir=excluded.dir,updated_at=excluded.updated_at')
  .bind(userId, level, d.rating, d.n, d.dir, d.updated_at);
/* {L1: {rating, n, dir, updated_at}, …} for the levels this member has answered daily problems in */
async function dailyRows(env, userId) {
  const rows = (await env.DB.prepare('SELECT level,rating,n,dir,updated_at FROM practice_daily WHERE user_id=?').bind(userId).all()).results || [];
  return Object.fromEntries(rows.map(r => [r.level, { rating: r.rating, n: r.n, dir: r.dir, updated_at: r.updated_at }]));
}
/* the daily problems already rated in the last day (a problem moves the rating once a day, at most DAILY_RATED_PER_DAY).
   Only checked outcomes count: a grading is recorded as right or wrong; a self-mark ("solved"/"missed" with no grading)
   and the page's follow-up of a grading ("solved"/"missed" bound to it) rate nothing */
export const RATED_RESULTS = ['right', 'wrong', 'giveup'];
async function ratedToday(env, userId, t) {
  return (await env.DB.prepare(`SELECT item_id FROM practice_attempts WHERE user_id=? AND ctx='daily' AND created_at>=? AND result IN (${marks(RATED_RESULTS.length)})`)
    .bind(userId, t - 86400, ...RATED_RESULTS).all()).results.map(r => r.item_id);
}

/* a written answer graded on the server (practice-grade.js): the one rating move for it, bound to the grading's id.
   S = points / total; a daily answer also moves the level and the problem. The page's later "I solved it" for the same
   grading carries {graded: id} and moves nothing. g: {item:{id, source, unit, step}, level, daily, gradedId, s, hints, t} */
export async function rateGraded(env, userId, g) {
  if (!MODES.includes(g.item?.source) || !UNIT_RE.test(g.item?.unit || '') || !(g.item.step >= 1 && g.item.step <= 10)) return null;
  await ensurePracticeSchema(env);
  const DB = env.DB, t = g.t, item = g.item, s = Math.max(0, Math.min(1, Number(g.s) || 0)), hints = Math.max(0, Math.min(MAX_HINTS, g.hints | 0));
  if (await DB.prepare('SELECT id FROM practice_rating_events WHERE graded_id=?').bind(g.gradedId).first()) return null;
  const level = g.daily && STUDY_LEVELS.includes(g.level) ? g.level : null;
  let rated = !level;
  if (level) { const today = await ratedToday(env, userId, t); rated = !today.includes(item.id) && today.length < DAILY_RATED_PER_DAY; }
  const attempt = DB.prepare('INSERT INTO practice_attempts(user_id,item_id,mode,unit,step,result,created_at,hints,ctx,level,graded_id) VALUES(?,?,?,?,?,?,?,?,?,?,?)')
    .bind(userId, item.id, item.source, item.unit, item.step, s >= 0.7 ? 'right' : 'wrong', t, hints, level ? 'daily' : null, level, g.gradedId);
  /* the same problem graded again today: recorded, no second move */
  if (!rated) { await DB.batch([attempt]); return { rated: false }; }
  const cx = await eventContext(env, userId, [item.id], t), daily = await dailyRows(env, userId);
  const skills = new Map(((await DB.prepare('SELECT unit,rating,n,right_n,last_at FROM practice_skills WHERE user_id=? AND unit=?').bind(userId, item.unit).all()).results || []).map(x => [x.unit, x]));
  const { statements, event } = rateOne(DB, cx, userId, { item_id: item.id, unit: item.unit, step: item.step, level, source: 'graded', s, hints, graded_id: g.gradedId }, daily, skills, t);
  statements.unshift(attempt);
  statements.push(skillWrite(DB, userId, skills.get(item.unit)));
  if (level) for (const k of levelKeys(daily, level)) statements.push(dailyWrite(DB, userId, k, daily[k]));
  await DB.batch(statements);
  return { rated: true, ...eventView(event), ...(level ? { daily: Object.fromEntries(levelKeys(daily, level).map(k => [k, daily[k]])) } : {}) };
}

/* an appeal changed a grading's score: the event takes the new S and the ratings are worked out again. The level is
   replayed exactly from that event on (every later daily move is an event); the unit and the problem take the
   difference, since other answers move them too. Changing to the same score again changes nothing */
export async function replayGraded(env, gradedId, newS, t) {
  await ensurePracticeSchema(env);
  const DB = env.DB, ev = await DB.prepare('SELECT * FROM practice_rating_events WHERE graded_id=?').bind(gradedId).first();
  if (!ev) return null;
  const S = Math.round(Math.max(0, Math.min(1, Number(newS) || 0)) * 1e4) / 1e4;
  if (Math.abs(S - ev.s) < 1e-9) return { changed: false };
  const statements = [];
  let daily = null;
  if (ev.level && ev.area && Number.isFinite(ev.r_area_before)) {
    /* a field's move: the field takes the difference (later answers moved it too), the level is its fields' mean again */
    const m = levelMove({ rating: ev.r_area_before, k: ev.k, rItem: ev.r_item, s: S, source: ev.source, hints: ev.hints, kscale: ev.kscale, bounds: dailyBounds(ev.level) });
    const [lo, hi] = dailyBounds(ev.level), diff = m.after - ev.r_area_after, akey = ev.level + '.' + ev.area;
    statements.push(DB.prepare('UPDATE practice_daily SET rating=ROUND(MAX(?,MIN(?,rating+?))*10)/10,updated_at=? WHERE user_id=? AND level=?').bind(lo, hi, diff, t, ev.user_id, akey),
      DB.prepare("UPDATE practice_daily SET rating=(SELECT ROUND(AVG(rating)*10)/10 FROM practice_daily WHERE user_id=? AND level LIKE ?),updated_at=? WHERE user_id=? AND level=?").bind(ev.user_id, ev.level + '.%', t, ev.user_id, ev.level),
      DB.prepare('UPDATE practice_rating_events SET r_area_after=?,r_level_after=(SELECT rating FROM practice_daily WHERE user_id=? AND level=?) WHERE id=?').bind(m.after, ev.user_id, ev.level, ev.id));
    daily = { area: ev.area, area_delta: Math.round(diff * 10) / 10 };
  } else if (ev.level) {
    const list = (await DB.prepare('SELECT id,r_item,k,kscale,s,source,hints,r_level_before FROM practice_rating_events WHERE user_id=? AND level=? AND id>=? ORDER BY id').bind(ev.user_id, ev.level, ev.id).all()).results;
    list[0] = { ...list[0], s: S };
    const out = replayLevel(list, ev.r_level_before, dailyBounds(ev.level));
    for (const [i, o] of out.entries()) statements.push(DB.prepare('UPDATE practice_rating_events SET r_level_before=?,r_level_after=?,delta=? WHERE id=?').bind(o.before, o.after, o.delta, list[i].id));
    const last = out[out.length - 1];
    daily = { rating: last.after, dir: last.delta > 0 ? 1 : last.delta < 0 ? -1 : 0 };
    statements.push(DB.prepare('UPDATE practice_daily SET rating=?,dir=?,updated_at=? WHERE user_id=? AND level=?').bind(daily.rating, daily.dir, t, ev.user_id, ev.level));
  }
  const uNew = unitMove({ rating: ev.r_unit_before, rItem: ev.r_item, s: S, source: ev.source, hints: ev.hints, kscale: ev.kscale });
  statements.push(DB.prepare('UPDATE practice_skills SET rating=ROUND((rating+?)*10)/10 WHERE user_id=? AND unit=?').bind(uNew - ev.r_unit_after, ev.user_id, ev.unit));
  if (ev.item_counted) {
    const d = s => { let x = ITEM_K * ev.item_w * (ev.p - s); if (s > ev.p) x *= Math.max(0, 1 - Math.min(5, ev.hints) / 3); return x; };
    statements.push(DB.prepare('UPDATE practice_item_stats SET raw=MAX(prior-?,MIN(prior+?,raw+?)),sum_s=sum_s+? WHERE item_id=?').bind(ITEM_SPAN, ITEM_SPAN, d(S) - d(ev.s), S - ev.s, ev.item_id),
      DB.prepare('UPDATE practice_item_stats SET rating=ROUND((prior+n/(n+COALESCE(shrink,?))*(raw-prior))*10)/10 WHERE item_id=?').bind(ITEM_SHRINK, ev.item_id));
  }
  statements.push(DB.prepare('UPDATE practice_rating_events SET s=?,r_unit_after=?,replayed_at=? WHERE id=?').bind(S, uNew, t, ev.id));
  await DB.batch(statements);
  if (daily?.area) {
    daily.rating = (await DB.prepare('SELECT rating FROM practice_daily WHERE user_id=? AND level=?').bind(ev.user_id, ev.level).first())?.rating ?? null;
    daily.dir = daily.area_delta > 0 ? 1 : daily.area_delta < 0 ? -1 : 0;
  }
  return { changed: true, level: ev.level, daily, unit: ev.unit, unit_delta: Math.round((uNew - ev.r_unit_after) * 10) / 10 };
}

/* how far the learners' graded answers have moved each labelled prior (GET /api/admin/practice/item-priors; the same
   numbers as the SQL in docs/daily-practice/rating-model.md §2): problems with at least minN weighted answers, the
   mean bias (calibrated − prior), its RMSE, the correlation of prior and calibrated rating, and the largest moves */
export async function itemPriorReport(env, { minN = 20 } = {}) {
  await ensurePracticeSchema(env);
  const n0 = Math.max(1, Math.min(1000, Number(minN) || 20));
  const counts = (await env.DB.prepare("SELECT COALESCE(prior_src,'step') AS src,COUNT(*) AS items,SUM(n>0) AS answered,SUM(n>=?) AS converged FROM practice_item_stats GROUP BY 1").bind(n0).all()).results || [];
  const rows = (await env.DB.prepare("SELECT item_id,prior,raw,rating,n,users,sum_s,sum_p,shrink FROM practice_item_stats WHERE prior_src='label' AND n>=? ORDER BY ABS(rating-prior) DESC").bind(n0).all()).results || [];
  const k = rows.length, mean = f => (k ? rows.reduce((a, r) => a + f(r), 0) / k : null), r1 = x => (x == null ? null : Math.round(x * 10) / 10);
  const mp = mean(r => r.prior), mr = mean(r => r.rating);
  let corr = null;
  if (k >= 3) {
    const sxy = rows.reduce((a, r) => a + (r.prior - mp) * (r.rating - mr), 0), sxx = rows.reduce((a, r) => a + (r.prior - mp) ** 2, 0), syy = rows.reduce((a, r) => a + (r.rating - mr) ** 2, 0);
    corr = sxx > 0 && syy > 0 ? Math.round(1000 * sxy / Math.sqrt(sxx * syy)) / 1000 : null;
  }
  return {
    min_n: n0, sources: counts, items: k,
    bias: r1(mean(r => r.rating - r.prior)), raw_bias: r1(mean(r => r.raw - r.prior)), rmse: k ? r1(Math.sqrt(mean(r => (r.rating - r.prior) ** 2))) : null, corr,
    /* observed minus predicted success on these problems: negative means learners did worse than the model expected */
    surprise: k ? Math.round(1000 * rows.reduce((a, r) => a + (r.sum_s - r.sum_p), 0) / Math.max(1, rows.reduce((a, r) => a + r.users, 0))) / 1000 : null,
    largest: rows.slice(0, 20).map(r => ({ id: r.item_id, prior: r.prior, rating: r.rating, raw: r.raw, n: Math.round(r.n * 100) / 100, shrink: r.shrink }))
  };
}

/* the learner's answers to the first questions (learn-path.js): kept only in this shape, the newer one wins */
const PROFILE = {region: ['kr', 'in', 'us', 'global'], level: ['middle', 'high1', 'high2', 'uni', 'L1', 'L2', 'L3', 'L4', 'L5'], goal: ['school', 'exam', 'olympiad', 'curious', 'ap', 'contest']};
function profileOf(p) {
  if (!p || typeof p !== 'object' || Object.entries(PROFILE).some(([k, ok]) => !ok.includes(p[k]))) return undefined;
  return {region: p.region, level: p.level, goal: p.goal, oly: Math.max(0, Math.min(2, p.oly | 0)), daily: [5, 10, 15, 20].includes(p.daily) ? p.daily : 10, at: Math.floor(Number(p.at) || 0)};
}
/* the placement test part-way through (practice.js diagKeep), or its end mark ({lv, done, at}): it travels with the account so
   a learner who stops and comes back the next day, or on another device, carries on where they were. The newer one wins */
const DIAG_ID = /^[\w.:~/-]{1,120}$/;
export function diagOf(g) {
  if (!g || typeof g !== 'object' || !/^L[1-5]$/.test(g.lv) || !(Number(g.at) > 0)) return undefined;
  const at = Math.floor(Number(g.at));
  if (g.done) return { lv: g.lv, done: 1, at };
  const num = (v, lo, hi) => Number.isFinite(Number(v)) ? Math.max(lo, Math.min(hi, Number(v))) : undefined;
  const areas = Array.isArray(g.areas) ? g.areas.filter(a => typeof a === 'string' && DIAG_ID.test(a)).slice(0, 20) : [];
  const res = {};
  for (const [k, v] of Object.entries(g.res && typeof g.res === 'object' ? g.res : {}).slice(0, 20)) if (DIAG_ID.test(k) && Number.isFinite(Number(v))) res[k] = Math.round(Number(v));
  const base = num(g.base, 0, 4000), r = num(g.r, 0, 4000);
  /* the adaptive test (practice-tools.js diagInit): each field's rating, spread and count */
  const st = {};
  if (g.st && typeof g.st === 'object') for (const a of areas) { const v = g.st[a];
    if (v && typeof v === 'object' && num(v.r, 0, 4000) !== undefined) st[a] = { r: Math.round(num(v.r, 0, 4000) * 10) / 10, rd: Math.round(num(v.rd, 40, 400) ?? 300), n: num(v.n, 0, 50) | 0 }; }
  const adaptive = Object.keys(st).length > 0;
  if (!areas.length || base === undefined || (r === undefined && !adaptive)) return undefined;
  if (adaptive) return { lv: g.lv, base, areas, st, total: num(g.total, 0, 100) | 0, area: typeof g.area === 'string' && areas.includes(g.area) ? g.area : null,
    seen: Array.isArray(g.seen) ? g.seen.filter(x => typeof x === 'string' && DIAG_ID.test(x)).slice(-200) : [],
    n: num(g.n, 0, 1000) | 0, right: num(g.right, 0, 1000) | 0, at };
  return { lv: g.lv, base, areas, i: num(g.i, 0, 20) | 0, k: num(g.k, 0, 20) | 0, r, res,
    seen: Array.isArray(g.seen) ? g.seen.filter(x => typeof x === 'string' && DIAG_ID.test(x)).slice(-200) : [],
    n: num(g.n, 0, 1000) | 0, right: num(g.right, 0, 1000) | 0, at };
}
const newerDiag = (a, b) => { const x = diagOf(a), y = diagOf(b); return !x ? y : !y ? x : y.at > x.at ? y : x; };
const newerProfile = (a, b) => (profileOf(b) && (Number(b.at) || 0) > (Number(a?.at) || 0)) || !profileOf(a) ? b : a;
/* the browser's state and the account's are merged so neither device loses progress */
export function mergeState(a, b) {
  const A = a && typeof a === 'object' ? a : {}, B = b && typeof b === 'object' ? b : {};
  const obj = (x, y, pick) => { const out = { ...(x || {}) }; for (const [k, v] of Object.entries(y || {})) out[k] = k in out ? pick(out[k], v) : v; return out; };
  return {
    profile: profileOf(newerProfile(A.profile, B.profile)),
    xp: Math.max(Number(A.xp) || 0, Number(B.xp) || 0),
    days: [...new Set([...(A.days || []), ...(B.days || [])])].filter(d => /^\d{4}-\d{2}-\d{2}$/.test(d)).sort().slice(-400),
    level: obj(A.level, B.level, (x, y) => Math.max(Number(x) || 0, Number(y) || 0)),
    solved: obj(A.solved, B.solved, x => x),
    wrong: obj(A.wrong, B.wrong, (x, y) => Math.max(Number(x) || 0, Number(y) || 0)),
    bank: { done: obj(A.bank?.done, B.bank?.done, (x, y) => Math.max(Number(x) || 0, Number(y) || 0)), stars: obj(A.bank?.stars, B.bank?.stars, (x, y) => y ?? x) },
    contest: { done: obj(A.contest?.done, B.contest?.done, (x, y) => Math.max(Number(x) || 0, Number(y) || 0)) },
    ...(newerDiag(A.diagProg, B.diagProg) ? { diagProg: newerDiag(A.diagProg, B.diagProg) } : {}),
    /* an admin reset of this account's progress: devices that have not seen it yet are not merged back in */
    ...(Number(A.resetAt) || Number(B.resetAt) ? { resetAt: Math.max(Number(A.resetAt) || 0, Number(B.resetAt) || 0) } : {})
  };
}

/* ── the rating ranking by goal: each study level (L1 school … L5 university) ranks its own learners by that level's
   daily rating, shown on the problem-list scale. A member is listed under one goal only, the one practised most recently
   (the level row updated last), so the goals never overlap; a few rated answers first (RANK_MIN_N). ── */
export const RANK_MIN_N = 5;
const RANK_SQL = `SELECT d.user_id,u.nickname,u.avatar AS av,d.rating,d.n FROM practice_daily d JOIN users u ON u.id=d.user_id
  WHERE d.level=? AND d.n>=? AND COALESCE(u.deleted,0)=0
    AND NOT EXISTS (SELECT 1 FROM practice_daily o WHERE o.user_id=d.user_id AND instr(o.level,'.')=0 AND o.level<>d.level AND o.n>0
      AND (o.updated_at>d.updated_at OR (o.updated_at=d.updated_at AND o.level>d.level)))
  ORDER BY d.rating DESC,d.n DESC,d.user_id LIMIT 300`;
export async function goalRanking(env, level, meId = null) {
  const rows = (await env.DB.prepare(RANK_SQL).bind(level, RANK_MIN_N).all()).results || [];
  const users = rows.slice(0, 100).map((r, i) => ({ rank: i + 1, nickname: r.nickname, av: r.av || '', rating: Math.round(listRating(r.rating)), n: r.n, me: meId != null && r.user_id === meId }));
  const at = meId == null ? -1 : rows.findIndex(r => r.user_id === meId);
  return { level, min_n: RANK_MIN_N, users, mine: at >= 0 ? { rank: at + 1, rating: Math.round(listRating(rows[at].rating)), n: rows[at].n } : null };
}

export function createPracticeRouter({ HttpError, needUser, limit, now, bad }) {
  async function skills(env, userId) {
    return (await env.DB.prepare('SELECT unit,rating,n,right_n,last_at FROM practice_skills WHERE user_id=?').bind(userId).all()).results;
  }
  return async function practiceRoute(p, m, body, me, env) {
    if (!p.startsWith('/api/practice/')) return undefined;
    /* the rating ranking of one goal (study level): public, one list per level */
    const rk = /^\/api\/practice\/ranking\/(L[1-5])$/.exec(p);
    if (rk && m === 'GET') { await ensurePracticeSchema(env); return goalRanking(env, rk[1], me?.id ?? null); }
    needUser(me);
    await ensurePracticeSchema(env);
    /* difficulty votes: POST /votes {ids: [...]} (at most 50) reads them; POST /vote {item_id, vote: -1|0|1} once the
       member has tried the problem */
    if (p === '/api/practice/votes' && m === 'POST') {
      await limit(env, 'practice-votes:' + me.id, 600, 3600);
      const ids = [...new Set((Array.isArray(body?.ids) ? body.ids : []).map(String).filter(id => VOTE_ID.test(id)))].slice(0, 50);
      return itemVotes(env.DB, ids, me.id);
    }
    if (p === '/api/practice/vote' && m === 'POST') {
      await limit(env, 'practice-vote:' + me.id, 300, 3600);
      const id = String(body?.item_id || ''), vote = Number(body?.vote);
      if (!VOTE_ID.test(id) || ![-1, 0, 1].includes(vote)) bad('bad_vote');
      const tried = await env.DB.prepare("SELECT 1 FROM practice_attempts WHERE user_id=? AND item_id=? AND result NOT IN ('skip','place','hint') LIMIT 1").bind(me.id, id).first();
      if (!tried) throw new HttpError(403, 'not_tried');
      await env.DB.prepare('INSERT INTO practice_item_votes (item_id,user_id,vote,created_at) VALUES (?,?,?,?) ON CONFLICT(item_id,user_id) DO UPDATE SET vote=excluded.vote,created_at=excluded.created_at')
        .bind(id, me.id, vote, now()).run();
      return itemVotes(env.DB, [id], me.id);
    }
    if (p === '/api/practice/state' && m === 'GET') {
      const row = await env.DB.prepare('SELECT state FROM practice_state WHERE user_id=?').bind(me.id).first();
      let state = {}; try { state = row ? JSON.parse(row.state) : {}; } catch (e) { state = {}; }
      return { state, skills: await skills(env, me.id), daily: await dailyRows(env, me.id) };
    }
    /* the latest answers, newest first: what the Olympiad home's weekly set reads for recent accuracy and recent misses
       (weekly-set.js). Read-only, the last 60 answers of the last 60 days, skips and placements left out */
    if (p === '/api/practice/recent' && m === 'GET') {
      /* a hint shown is not an answer; "I can't solve this" reads as a miss */
      const rows = (await env.DB.prepare("SELECT item_id,mode,unit,step,CASE result WHEN 'giveup' THEN 'missed' ELSE result END AS result,created_at AS at FROM practice_attempts WHERE user_id=? AND created_at>=? AND result NOT IN ('skip','place','hint') ORDER BY created_at DESC, id DESC LIMIT ?")
        .bind(me.id, now() - RECENT_DAYS * 86400, RECENT_MAX).all()).results;
      return { attempts: rows };
    }
    if (p === '/api/practice/state' && m === 'POST') {
      const text = JSON.stringify(body?.state ?? null);
      if (!body || typeof body.state !== 'object' || body.state === null || text.length > MAX_STATE) bad('bad_state');
      await limit(env, 'practice-state:' + me.id, 120, 3600);
      const row = await env.DB.prepare('SELECT state FROM practice_state WHERE user_id=?').bind(me.id).first();
      let old = {}; try { old = row ? JSON.parse(row.state) : {}; } catch (e) { old = {}; }
      /* a device still holding progress from before a reset: its copy is dropped, and it wipes itself on reading the state */
      if ((Number(old.resetAt) || 0) > (Number(body.state.resetSeen) || 0)) return { state: old };
      const { resetSeen, ...sent } = body.state;
      const merged = mergeState(old, sent), out = JSON.stringify(merged);
      if (out.length > MAX_STATE) bad('bad_state');
      await env.DB.prepare('INSERT INTO practice_state(user_id,state,updated_at) VALUES(?,?,?) ON CONFLICT(user_id) DO UPDATE SET state=excluded.state,updated_at=excluded.updated_at').bind(me.id, out, now()).run();
      return { state: merged };
    }
    if (p === '/api/practice/attempts' && m === 'POST') {
      const list = Array.isArray(body?.attempts) ? body.attempts : bad('bad_attempts');
      if (!list.length || list.length > MAX_BATCH) bad('bad_attempts');
      await limit(env, 'practice-attempts:' + me.id, 600, 3600);
      const t = now(), clean = list.map(a => {
        if (!a || !ITEM.test(a.item_id || '') || !MODES.includes(a.mode) || !RESULTS.includes(a.result) || !UNIT_RE.test(a.unit || '')) bad('bad_attempt');
        const step = Number(a.step); if (!(step >= 1 && step <= 10)) bad('bad_attempt');
        /* the browser's own clock, within the last two weeks and never ahead of the server */
        const at = Number.isFinite(a.at) ? Math.min(t, Math.max(t - 14 * 86400, Math.floor(a.at))) : t;
        /* optional: hints seen (0-5), a daily problem's context and study level, and the grading it belongs to */
        if (a.hints != null && !(Number.isInteger(a.hints) && a.hints >= 0 && a.hints <= MAX_HINTS)) bad('bad_attempt');
        if (a.ctx != null && !CONTEXTS.includes(a.ctx)) bad('bad_attempt');
        if (a.level != null && !STUDY_LEVELS.includes(a.level)) bad('bad_attempt');
        if (a.graded != null && !(Number.isInteger(a.graded) && a.graded > 0)) bad('bad_attempt');
        /* optional: how long the problem was open before this answer, in seconds (practice-obs.js times) */
        if (a.sec != null && !(Number.isInteger(a.sec) && a.sec >= 0 && a.sec <= 86400)) bad('bad_attempt');
        return { item_id: a.item_id, mode: a.mode, unit: a.unit, step, result: a.result, at, hints: a.hints || 0, ctx: a.ctx || null, level: a.ctx ? a.level || 'L1' : null, graded: a.graded || null, sec: a.sec ?? null };
      });
      const current = new Map((await skills(env, me.id)).map(s => [s.unit, s]));
      /* past-paper and textbook problems learn from first answers against the field ratings as they were before this batch */
      const obs = await obsStatements(env, me.id, clean, new Map([...current].map(([k, v]) => [k, { rating: v.rating, n: v.n }])), t);
      /* what the server already has for these problems over the last day: daily answers that moved the rating (a problem
         moves it once a day; at most DAILY_RATED_PER_DAY a day), and the hints shown */
      const dayAgo = t - 86400, DB = env.DB;
      const today = await ratedToday(env, me.id, t), rated = new Set(today);
      let ratedN = today.length;
      const daily = await dailyRows(env, me.id), dailyMoved = new Set(), events = [];
      const ids = [...new Set(clean.map(a => a.item_id))];
      const seen = new Map((await DB.prepare(`SELECT item_id,COUNT(*) AS n FROM practice_attempts WHERE user_id=? AND result='hint' AND created_at>=? AND item_id IN (${marks(ids.length)}) GROUP BY item_id`)
        .bind(me.id, Math.min(dayAgo, ...clean.map(a => a.at)), ...ids).all()).results.map(r => [r.item_id, r.n]));
      /* a daily answer with a checked outcome (a choice, a typed answer, "I can't solve this"); a self-mark is recorded and
         moves nothing (docs/daily-practice/rating-model.md §3) */
      const rateable = a => a.ctx === 'daily' && !!outcomeOf(a.result) && !a.graded;
      const cx = clean.some(rateable) ? await eventContext(env, me.id, clean.filter(rateable).map(a => a.item_id), t) : null;
      const statements = [];
      for (const a of clean) {
        statements.push(DB.prepare('INSERT INTO practice_attempts(user_id,item_id,mode,unit,step,result,created_at,hints,ctx,level,graded_id,sec) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)')
          .bind(me.id, a.item_id, a.mode, a.unit, a.step, a.result, a.at, a.hints, a.ctx, a.level, a.graded, a.sec));
        /* hints however the answer reports them: at least those recorded for the problem over the last day, this batch included */
        if (a.result === 'hint') { seen.set(a.item_id, (seen.get(a.item_id) || 0) + 1); continue; }
        a.hints = Math.min(MAX_HINTS, Math.max(a.hints, seen.get(a.item_id) || 0));
        /* an answer whose grading already moved the ratings (practice-grade.js rateGraded): recorded, nothing moves again */
        if (a.graded) continue;
        if (rateable(a) && !rated.has(a.item_id) && ratedN < DAILY_RATED_PER_DAY) {
          rated.add(a.item_id); ratedN++;
          const o = outcomeOf(a.result);
          const r = rateOne(DB, cx, me.id, { item_id: a.item_id, unit: a.unit, step: a.step, level: a.level, source: o.source, s: o.s, hints: a.hints, at: a.at, sec: a.sec }, daily, current, t);
          statements.push(...r.statements); events.push(r.event); dailyMoved.add(a.level);
          continue;
        }
        if (a.result === 'skip' || selfMarked(a)) continue;
        /* the placement test's verdict for a study level's daily difficulty: the rating found (as a step), within the
           level's bounds; the answers already counted stay counted */
        if (a.result === 'place' && a.ctx === 'placement') {
          const [lo, hi] = dailyBounds(a.level), r = Math.round(Math.max(lo, Math.min(hi, stepRating(a.step))) * 10) / 10;
          /* 'diag-daily-<field>': that field's rating; the level is then its fields' mean */
          const field = /^diag-daily-([a-z]+)$/.exec(a.item_id)?.[1];
          if (field && RATING_FIELDS.includes(field)) {
            const key = a.level + '.' + field, wasF = daily[key];
            daily[key] = { rating: r, n: wasF?.n | 0, dir: 0, updated_at: a.at };
            const was = daily[a.level];
            daily[a.level] = { rating: compositeOf(daily, a.level), n: was?.n | 0, dir: 0, updated_at: a.at };
          } else {
            const was = daily[a.level];
            daily[a.level] = { rating: r, n: was?.n | 0, dir: 0, updated_at: a.at };
          }
          dailyMoved.add(a.level);
          continue;
        }
        if (a.result === 'place') {
          const had = current.get(a.unit);
          if (!had || !had.n) current.set(a.unit, { unit: a.unit, rating: stepRating(a.step), n: 0, right_n: 0, last_at: a.at, placed: true });
          continue;
        }
        const s = current.get(a.unit) || { unit: a.unit, rating: START, n: 0, right_n: 0, last_at: a.at };
        s.rating = updateRating(s.rating, a.step, a.result); s.n++; if (a.result === 'right' || a.result === 'solved') s.right_n++; s.last_at = Math.max(s.last_at, a.at);
        delete s.placed; current.set(a.unit, s);
      }
      for (const s of current.values()) if (clean.some(a => a.unit === s.unit && !a.graded && !selfMarked(a) && !['skip', 'hint'].includes(a.result) && (a.result !== 'place' || s.placed)))
        statements.push(skillWrite(DB, me.id, s));
      for (const level of dailyMoved) for (const k of levelKeys(daily, level)) statements.push(dailyWrite(DB, me.id, k, daily[k]));
      statements.push(...obs);
      await DB.batch(statements);
      /* weekly league XP from these recorded attempts (league.js attemptXp): right ones, and outside the daily problems
         self-marked solved ones at half; less for hints, capped per day; an answer bound to a grading was paid by the grading */
      const league = await leagueFromAttempts(env, me.id, clean.filter(a => !a.graded), t);
      return { recorded: clean.length, league_xp: league.xp, goal_bonus: league.bonus, ...(league.today ? { league_today: league.today } : {}), skills: [...current.values()].map(({ placed, ...s }) => s), daily,
        ...(events.length ? { events: events.map(eventView) } : {}) };
    }
    /* the problems' calibrated difficulty for the page's picks: only problems with answers behind them (the rest sit at
       their prior, which the page works out itself) */
    if (p === '/api/practice/items' && m === 'GET') {
      await limit(env, 'practice-items:' + me.id, 60, 3600);
      const rows = (await env.DB.prepare('SELECT item_id,rating,n FROM practice_item_stats WHERE n>0 ORDER BY last_at DESC LIMIT 5000').all()).results || [];
      /* obs: past-paper and textbook problems, on the list's scale, with the suggested time (practice-obs.js) */
      return { items: Object.fromEntries(rows.map(r => [r.item_id, [r.rating, Math.round(r.n * 100) / 100]])), obs: await obsItems(env) };
    }
    /* the member's own rating moves, newest first: what was predicted and what happened */
    if (p === '/api/practice/rating-events' && m === 'GET') {
      const rows = (await env.DB.prepare('SELECT id,item_id,level,unit,source,hints,graded_id,s,s_orig,p,r_eff,r_item,r_level_before,r_level_after,r_unit_before,r_unit_after,k,kscale,delta,item_counted,created_at,replayed_at FROM practice_rating_events WHERE user_id=? ORDER BY id DESC LIMIT 50')
        .bind(me.id).all()).results || [];
      return { events: rows };
    }
    throw new HttpError(404, 'not_found');
  };
}
