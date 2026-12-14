/* The daily problems' rating model (docs/daily-practice/rating-model.md): one Elo scale for learners and problems,
   one rating event per checked daily answer with its outcome S between 0 and 1 (self-marks are not rated), and the
   problems' own difficulty calibrated from learners' checked first answers. Pure numbers only: practice-progress.js and practice-grade.js store them,
   practice-tools.js has the same numbers for the page (tests/test-practice-rating.cjs checks both give the same). */

/* ── the scale: a problem at step s sits at 1000 + 100·s; E is the chance a learner at R_user gets it right ── */
export const stepR = s => 1000 + 100 * s;
export const expected = (rUser, rItem) => 1 / (1 + 10 ** ((rItem - rUser) / 400));
const round1 = x => Math.round(x * 10) / 10;
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
export const PRIOR_MIN = 1100, PRIOR_MAX = 2000;
/* a problem's starting difficulty from its step (a competition problem's position is already folded into a fractional
   step by the page: 50 points a place, see itemPriorStep in practice-tools.js) */
export const priorOf = step => { const x = Number(step); return clamp(stepR(clamp(Number.isFinite(x) && step !== null && step !== '' ? x : 3, 1, 10)), PRIOR_MIN, PRIOR_MAX); };

/* ── what learners see: the rated problem list's scale (800-3500; 2000-2400 a typical IPhO problem). The Elo above runs
   on the step scale, where its K, bounds and chances are tuned; every rating shown is mapped through these anchors (the
   ones tools/problem-bank/bank-rating-scale.py used to put the textbook problems on the list). The map only stretches
   the scale: it keeps the order, and a learner and a problem with the same shown rating still meet at 50%. ── */
export const LIST_KNOTS = Object.freeze([[1100, 800], [1300, 950], [1420, 1100], [1500, 1350], [1600, 1650], [1700, 2000],
  [1760, 2250], [1820, 2550], [1880, 2850], [1950, 3200]]);
export function listRating(r) {
  const x = Number(r), K = LIST_KNOTS;
  if (!Number.isFinite(x)) return null;
  if (x <= K[0][0]) return K[0][1];
  for (let i = 1; i < K.length; i++) if (x <= K[i][0]) return K[i - 1][1] + (K[i][1] - K[i - 1][1]) * (x - K[i - 1][0]) / (K[i][0] - K[i - 1][0]);
  const [[x0, y0], [x1, y1]] = K.slice(-2);
  return Math.min(3500, y1 + (y1 - y0) * (x - x1) / (x1 - x0));
}
/* a shown change: the difference of the shown ratings, whole points */
export const listDelta = (before, after) => Math.round(listRating(after) - listRating(before));

/* ── the learner: one rating per study level (practice_daily) and one per unit (practice_skills); selection and the
   predicted chance use the level's, pulled towards the unit's as the unit gathers answers (at most half way) ── */
export const unitAlpha = n => Math.min(0.5, Math.max(0, Number(n) || 0) / ((Number(n) || 0) + 10));
export const effRating = (rLevel, unit) => (unit && Number.isFinite(unit.rating) ? rLevel + unitAlpha(unit.n) * (unit.rating - rLevel) : rLevel);

/* ── where an outcome comes from: its weight on the learner's K and on the problem's calibration. A self-mark (an
   unmarked "I solved it" or "I missed it") is no outcome: it moves no rating and teaches the problem nothing ── */
export const SOURCES = Object.freeze({
  graded: { kscale: 1, w: 1 },       /* a written answer marked on the server against its rubric: S = points / total */
  mc: { kscale: 1, w: 0.75 },        /* a choice or a typed answer checked in the browser: S = 1 or 0 (client-reported) */
  giveup: { kscale: 1, w: 0.75 }     /* "I can't solve this": S = 0, the level falls at least K/2 */
});
/* the recorded result of a daily attempt → its source and S (hints, skips and self-marks are no outcome) */
export function outcomeOf(result) {
  if (result === 'right') return { source: 'mc', s: 1 };
  if (result === 'wrong') return { source: 'mc', s: 0 };
  if (result === 'giveup') return { source: 'giveup', s: 0 };
  return null;
}
/* an attempt the learner marked themselves, with no checking: "solved" or "missed" not bound to a server grading. A track
   problem's "solved" is a checked answer that needed hints (outside the daily problems), so it is not one */
export const selfMarked = a => !!a && !a.graded && (a.result === 'solved' || a.result === 'missed') && (a.mode !== 'track' || a.ctx === 'daily');
/* hints shrink a rise by a third each (three or more: none) and never touch a fall */
export const hintShrink = (delta, hints) => (delta > 0 ? delta * Math.max(0, 1 - Math.max(0, Math.min(5, Math.floor(Number(hints) || 0))) / 3) : delta);

/* ── the level rating's move (practice-progress.js dailyUpdate is this with the problem at its step and S from the
   result). k: the level's K (48 for the first ten, then 20); bounds: the level's [lo, hi] ── */
export function levelMove({ rating, k, rItem, s, source, hints = 0, bounds, kscale }) {
  /* kscale: an event's recorded scale wins (events logged before self-marks were dropped replay as they were) */
  const src = SOURCES[source] || SOURCES.mc, ks = Number.isFinite(kscale) ? kscale : src.kscale, e = expected(rating, rItem), S = clamp(Number(s) || 0, 0, 1);
  let delta = hintShrink(k * ks * (S - e), hints);
  if (source === 'giveup') delta = Math.min(delta, -k / 2);
  const after = round1(bounds ? clamp(rating + delta, bounds[0], bounds[1]) : rating + delta);
  return { after, e, delta: round1(after - rating), kscale: ks };
}
/* the unit rating's move on a daily answer: K 32, the same hint rule, no floor and no bounds */
export const UNIT_K = 32;
export function unitMove({ rating, rItem, s, source, hints = 0, kscale }) {
  const src = SOURCES[source] || SOURCES.mc, ks = Number.isFinite(kscale) ? kscale : src.kscale, S = clamp(Number(s) || 0, 0, 1);
  return round1(rating + hintShrink(UNIT_K * ks * (S - expected(rating, rItem)), hints));
}

/* ── the problem's difficulty: learners' graded first answers move a raw Elo estimate with a small K; what is shown and
   used is pulled towards the prior until enough answers have come in (weight n / (n + k)). k is the prior's pseudo-count:
   20 for a prior from the step formula; for a labelled prior (practice/item-priors.json) it follows how much the three
   independent judgments agreed: spread ≤ 50 Elo → 40, spread ≥ 300 → 10, straight in between ── */
export const ITEM_K = 16, ITEM_SHRINK = 20, ITEM_SPAN = 600, ITEM_MIN_USER_N = 5, ITEM_USER_DAY_CAP = 20;
export const SHRINK_MIN = 10, SHRINK_MAX = 40, SPREAD_TIGHT = 50, SPREAD_WIDE = 300;
export const shrinkOf = spread => {
  const x = Number(spread);
  if (!Number.isFinite(x) || spread === null || spread === '') return ITEM_SHRINK;
  const f = clamp((x - SPREAD_TIGHT) / (SPREAD_WIDE - SPREAD_TIGHT), 0, 1);
  return Math.round(SHRINK_MAX - f * (SHRINK_MAX - SHRINK_MIN));
};
const shrinkK = k => (Number.isFinite(Number(k)) && Number(k) > 0 && k !== null ? Number(k) : ITEM_SHRINK);
export const shrunk = (prior, raw, n, k) => round1(prior + (n / (n + shrinkK(k))) * (raw - prior));
/* time: a right answer that took much longer than the problem's suggested time (the same minutes-by-rating table as the
   page, practice-tools.js paceByRating) counts a little less for the problem: up to twice the time, full; then 0.1 less
   for each further multiple, never under 0.8. Only the problem's difficulty uses this, not the learner's rating */
export const PACE_R = Object.freeze([[0, 1.5], [800, 2], [1200, 4], [1600, 8], [2000, 15], [2400, 30], [2800, 45], [3200, 60]]);
export const paceByRating = r => {
  r = Math.max(0, Number(r) || 0); let k = 1; while (k < PACE_R.length - 1 && r > PACE_R[k][0]) k++;
  const [r0, m0] = PACE_R[k - 1], [r1, m1] = PACE_R[k], m = r >= r1 ? m1 : m0 + (m1 - m0) * (r - r0) / (r1 - r0);
  return Math.round(m * 60 / 30) * 30;
};
export const TIME_FULL = 2, TIME_STEP = 0.1, TIME_FLOOR = 0.8;
export function timeCredit(s, sec, pace) {
  const S = clamp(Number(s) || 0, 0, 1), t = Number(sec), q = Number(pace);
  if (S < 1 || !(t > 0) || !(q > 0)) return S;
  const x = t / q;
  return x <= TIME_FULL ? S : Math.round(Math.max(TIME_FLOOR, 1 - TIME_STEP * (x - TIME_FULL)) * 1e4) / 1e4;
}
export function itemMove(stats, { p, s, w, hints = 0 }) {
  const st = stats && Number.isFinite(stats.prior) ? stats : { prior: PRIOR_MIN, raw: PRIOR_MIN, n: 0, users: 0, sum_s: 0, sum_p: 0 };
  const S = clamp(Number(s) || 0, 0, 1);
  /* the learner winning makes the problem easier: that part shrinks with hints, as the learner's rise does */
  let d = ITEM_K * w * (p - S);
  if (S > p) d *= Math.max(0, 1 - Math.max(0, Math.min(5, Math.floor(Number(hints) || 0))) / 3);
  const raw = clamp(st.raw + d, st.prior - ITEM_SPAN, st.prior + ITEM_SPAN), n = Math.round((st.n + w) * 1000) / 1000;
  return { ...st, raw: round1(raw), n, users: (st.users | 0) + 1, sum_s: (st.sum_s || 0) + S, sum_p: (st.sum_p || 0) + p, rating: shrunk(st.prior, raw, n, st.shrink) };
}
/* a learner whose last answers look made up: every one right on problems they were expected to miss, or every one wrong
   on problems they were expected to get (at least 15 of the last 20) */
export function anomalous(recent) {
  const list = (recent || []).slice(0, 20);
  if (list.length < 15) return false;
  const meanP = list.reduce((a, x) => a + (Number(x.p) || 0), 0) / list.length;
  if (list.every(x => x.s >= 0.99) && meanP <= 0.5) return true;
  if (list.every(x => x.s <= 0.01) && meanP >= 0.6) return true;
  return false;
}

/* ── choosing problems: the target chance per difficulty preference, and the rating that gives it ── */
export const DIFF_P = Object.freeze({ easy: 0.8, mid: 0.7, hard: 0.55 });
export const targetRating = (rEff, p) => rEff + 400 * Math.log10(1 / clamp(p, 0.05, 0.95) - 1);
/* the problem said relative to the learner: easy, medium or hard from its predicted chance */
export const diffBand = p => (p >= 0.75 ? 'easy' : p >= 0.5 ? 'mid' : 'hard');

/* ── replaying a level's events after an appeal changed one outcome: each event keeps its problem rating, K, source
   and hints; the ratings after it follow from the new S ── */
export function replayLevel(events, start, bounds) {
  let r = start;
  return events.map(ev => {
    const m = levelMove({ rating: r, k: ev.k, rItem: ev.r_item, s: ev.s, source: ev.source, hints: ev.hints, bounds, kscale: ev.kscale });
    const out = { id: ev.id, before: r, after: m.after, delta: m.delta };
    r = m.after;
    return out;
  });
}

/* ── the learner's settings for the daily problems ("오늘의 문제 설정"): stored on the account (learner-profile.js) and
   in the browser; anything out of shape is dropped ── */
export const PREF_LEVELS = ['L1', 'L2', 'L3', 'L4', 'L5'], PREF_FORMATS = ['mc', 'short', 'written'], PREF_DIFFS = ['easy', 'mid', 'hard'], PREF_LANGS = ['any', 'mine'];
const SOURCE_KEY = /^(?:calc|track:[a-z0-9]{1,16}|contest:[a-z0-9]{1,16})$/, UNIT_KEY = /^[a-z]+\/[a-z_]+$/;
export function cleanDailyPrefs(v) {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return null;
  const list = (x, ok, max) => (Array.isArray(x) ? [...new Set(x.filter(y => typeof y === 'string' && ok(y)))].slice(0, max) : []);
  const levels = list(v.levels, x => PREF_LEVELS.includes(x), 4);
  const formats = list(v.formats, x => PREF_FORMATS.includes(x), 3);
  const units = list(v.units, x => UNIT_KEY.test(x), 60), unitsOff = list(v.unitsOff, x => UNIT_KEY.test(x) && !units.includes(x), 60);
  const review = Number.isFinite(Number(v.review)) ? clamp(Math.round(Number(v.review) / 5) * 5, 0, 50) : 20;
  const time = Number.isFinite(Number(v.time)) ? clamp(Math.round(Number(v.time)), 0, 30) : 0;
  /* the set by format: how many multiple-choice, short-answer and written problems, 0-20 each; none set, null */
  const mix = v.mix && typeof v.mix === 'object' && !Array.isArray(v.mix)
    ? Object.fromEntries(PREF_FORMATS.map(f => [f, clamp(Math.floor(Number(v.mix[f]) || 0), 0, 20)])) : null;
  return {
    levels, off: list(v.off, x => SOURCE_KEY.test(x), 30), units, unitsOff,
    formats: formats.length ? formats : [...PREF_FORMATS],
    mix: mix && PREF_FORMATS.some(f => mix[f] > 0) ? mix : null,
    diff: PREF_DIFFS.includes(v.diff) ? v.diff : 'mid', review, time, lang: PREF_LANGS.includes(v.lang) ? v.lang : 'any',
    at: Math.max(0, Math.floor(Number(v.at) || 0))
  };
}
