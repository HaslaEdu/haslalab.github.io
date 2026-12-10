/* The rated problem list (#/problems, problemset.js on the site): the member's 기출 레이팅 and each problem's rating move,
   Elo-style, only from CHECKED results (the same rule as the daily problems, practice-rating.js):
   - a multiple-choice problem with an answer key on the server (KPhE, omr-catalog.js): the chosen answer is checked
     here, S = 1 or 0 (a whole paper: S = right / questions). The key is never sent before the answer;
   - a written problem: a server grading (practice-grade.js, source 'contest') calls psRateGraded with its S
     (gradeS: 1 a pass, 0.85 a slip-only wrong final answer, else the rubric fraction capped at 0.7);
   - "못 풀겠어요" (POST /api/problemset/giveup): S = 0 and the rating falls at least K/2, on purpose.
   Only a member's first checked result on a problem moves anything, so answering again cannot farm the rating.
   The self-marks "풀었다 / 일부만 / 못 풀었다" (POST /api/problemset/mark) are a personal checklist: kept, counted and shown,
   never rated. A new member starts at the shown start of their study level (psStart: round(listRating(dailyStart(level))),
   L1 838 · L2 912 · L3 1194 · L4 1825 · L5 2450); the page sends the level with the first checked result (default L4).
   Every checked result is an event (ps_events), so psReplayAll can work every rating out again from scratch
   (POST /api/problemset/admin/replay; docs/daily-practice/problemset-rating.md says when and how).
   Starting problem ratings come from practice/problemset.json (tools/problemset/rate.mjs); the server keeps only the offset. */
import PS from '../../practice/problemset.json' with {type: 'json'};
import { OMR_CATALOG } from './omr-catalog.js';
import { listRating } from './practice-rating.js';
import { dailyStart } from './practice-progress.js';

export const PS_LEVELS = ['L1', 'L2', 'L3', 'L4', 'L5'];
export const PS_DEFAULT_LEVEL = 'L4';
export const psLevel = v => (PS_LEVELS.includes(v) ? v : PS_DEFAULT_LEVEL);
/* a new member's start: the shown start of their study level, the same as the goal ratings */
export const psStart = level => Math.round(listRating(dailyStart(psLevel(level))));
/* the old fixed start, kept for rows made before the level start (psReplayAll moves them) */
export const PS_START = 1200;
/* the checklist marks (no rating) */
export const RESULTS = {solved: 1, partial: 0.5, unsolved: 0};
export const SOURCES = ['mc', 'graded', 'giveup'];
const BASE = new Map(PS.items.map(r => [r[0], r[7]]));
export const baseRating = id => BASE.get(id);
export const isListProblem = id => BASE.has(id);
const ADJ_MAX = 500;

/* ── answer keys: the KPhE papers' OMR keys (omr-catalog.js 'kphe:<year>-<round>:<course>') onto the list's ids
   'kphe-<year>-<round>-<course>' (the whole paper) and '…-Q<n>' (one question). A question under review has no key;
   a full-credit question accepts any answer. Contests whose problems are multiple choice but whose keys are not here
   (F=ma, Physics Bowl, older KPhE papers) are MC_NO_KEY: their marks stay a checklist until a key is added ── */
export const MC_CHOICES = 5;
const KEYS = new Map();
for (const exam of Object.values(OMR_CATALOG)) {
  const m = /^kphe:(\d{4}-\d):(T\d[a-d])$/.exec(exam.id || '');
  if (!m) continue;
  const paper = `kphe-${m[1]}-${m[2]}`;
  const qs = exam.key.map((k, i) => ({n: i + 1, accepted: (exam.fullCredit || []).includes(i + 1) ? 'any' : Array.isArray(k) ? k : [k],
    review: (exam.reviewQuestions || []).includes(i + 1)}));
  for (const q of qs) if (!q.review && BASE.has(`${paper}-Q${q.n}`)) KEYS.set(`${paper}-Q${q.n}`, [q]);
  if (BASE.has(paper) && qs.every(q => !q.review)) KEYS.set(paper, qs);
}
export const MC_NO_KEY = ['fma', 'physicsbowl', 'kphe'];
/* 'mc' (checked here), 'mc_nokey' (a choice problem with no key yet: checklist only) or 'written' (rated by grading) */
export function problemKind(id) {
  if (KEYS.has(id)) return 'mc';
  const c = PS.items.find(r => r[0] === id)?.[1];
  return MC_NO_KEY.includes(c) ? 'mc_nokey' : 'written';
}
/* the keyed problems and how many answers each takes (1 a question, n a whole paper); never the key itself */
export const mcItems = () => Object.fromEntries([...KEYS].map(([id, qs]) => [id, qs.length]));
const okAnswer = (q, a) => q.accepted === 'any' || q.accepted.includes(a);
/* answers: one per question (1-5, or 0 for a blank); S = the share right */
export function checkMc(id, answers) {
  const qs = KEYS.get(id);
  if (!qs || !Array.isArray(answers) || answers.length !== qs.length) return null;
  if (answers.some(a => !Number.isInteger(a) || a < 0 || a > MC_CHOICES)) return null;
  const right = qs.map((q, i) => answers[i] > 0 && okAnswer(q, answers[i]));
  return {s: right.filter(Boolean).length / qs.length, right, accepted: qs.map(q => (q.accepted === 'any' ? [] : q.accepted))};
}

export const PS_SCHEMA = [
  `CREATE TABLE IF NOT EXISTS ps_marks(user_id INTEGER NOT NULL, problem_id TEXT NOT NULL, result TEXT NOT NULL,
     delta REAL NOT NULL DEFAULT 0, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, PRIMARY KEY(user_id, problem_id))`,
  `CREATE TABLE IF NOT EXISTS ps_users(user_id INTEGER PRIMARY KEY, rating REAL NOT NULL, n INTEGER NOT NULL DEFAULT 0,
     solved INTEGER NOT NULL DEFAULT 0, updated_at INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS ps_users_rating ON ps_users(rating DESC)`,
  `CREATE TABLE IF NOT EXISTS ps_problems(problem_id TEXT PRIMARY KEY, adj REAL NOT NULL DEFAULT 0, n INTEGER NOT NULL DEFAULT 0,
     solved INTEGER NOT NULL DEFAULT 0, partial INTEGER NOT NULL DEFAULT 0)`,
  /* one row per checked result; counted = the member's first on the problem, the one that moved the ratings */
  `CREATE TABLE IF NOT EXISTS ps_events(id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, problem_id TEXT NOT NULL,
     source TEXT NOT NULL, s REAL NOT NULL, graded_id INTEGER UNIQUE, level TEXT, counted INTEGER NOT NULL DEFAULT 0,
     r_before REAL, r_after REAL, adj_before REAL, adj_after REAL, k REAL, kp REAL, e REAL, created_at INTEGER NOT NULL, replayed_at INTEGER)`,
  `CREATE INDEX IF NOT EXISTS ps_events_user ON ps_events(user_id, problem_id)`,
  `CREATE INDEX IF NOT EXISTS ps_events_order ON ps_events(created_at, id)`
];
/* columns added after the tables went out: the member's level (their start) and the problem's checked-result count */
const PS_COLUMNS = [['ps_users', 'level TEXT'], ['ps_problems', 'rn INTEGER NOT NULL DEFAULT 0']];
const ready = new WeakSet();
export async function ensureProblemsetSchema(env) {
  if (ready.has(env.DB)) return;
  for (const sql of PS_SCHEMA) await env.DB.prepare(sql).run();
  for (const [t, col] of PS_COLUMNS) {
    try { await env.DB.prepare(`ALTER TABLE ${t} ADD COLUMN ${col}`).run(); }
    catch (e) { if (!/duplicate column/i.test(String(e?.message || e))) throw e; }
  }
  ready.add(env.DB);
}

/* ── one checked result against one problem: the member's new rating and the problem's new offset. K by the member's
   checked results so far (48 / 32 / 20), the problem's by its own (24 / 12); a giveup falls at least K/2 ── */
export const userK = n => (n < 15 ? 48 : n < 40 ? 32 : 20);
export const problemK = n => (n < 10 ? 24 : 12);
const clampAdj = x => Math.max(-ADJ_MAX, Math.min(ADJ_MAX, x));
export function psStep(user, problem, score, opts = {}) {
  const s = Math.max(0, Math.min(1, Number(score) || 0));
  const expect = 1 / (1 + 10 ** ((problem.rating - user.rating) / 400));
  const ku = userK(user.n), kp = problemK(problem.n);
  let du = ku * (s - expect);
  if (opts.giveup) du = Math.min(du, -ku / 2);
  return {user: user.rating + du, adj: clampAdj(problem.adj - kp * (s - expect)), expect, ku, kp};
}
const round = x => Math.round(x);
const r1 = x => Math.round(x * 10) / 10;
const ID_RE = /^[a-z]{3,12}-\d{4}(?:-\d)?-[A-Za-z0-9]{1,6}(?:-[A-Za-z0-9]{1,8}){0,2}$/;

async function userRow(env, id) {
  return await env.DB.prepare('SELECT rating,n,solved,level FROM ps_users WHERE user_id=?').bind(id).first();
}
async function problemRow(env, id) {
  return await env.DB.prepare('SELECT adj,n,solved,partial,rn FROM ps_problems WHERE problem_id=?').bind(id).first() || {adj: 0, n: 0, solved: 0, partial: 0, rn: 0};
}
/* one checked result, recorded; the first on the problem moves the member and the problem. ev: {id, s, source,
   gradedId, level, t}. Returns what the page shows */
export async function psRateChecked(env, userId, ev) {
  if (!BASE.has(ev.id) || !SOURCES.includes(ev.source)) return null;
  await ensureProblemsetSchema(env);
  const DB = env.DB, t = ev.t, s = Math.max(0, Math.min(1, Number(ev.s) || 0));
  if (ev.gradedId != null && await DB.prepare('SELECT id FROM ps_events WHERE graded_id=?').bind(ev.gradedId).first()) return null;
  let u = await userRow(env, userId);
  const level = psLevel(u?.level || ev.level), fresh = !u;
  if (!u) u = {rating: psStart(level), n: 0, solved: 0, level};
  const prob = await problemRow(env, ev.id);
  const before = await DB.prepare('SELECT id FROM ps_events WHERE user_id=? AND problem_id=? AND counted=1').bind(userId, ev.id).first();
  const ops = [];
  if (fresh) ops.push(DB.prepare('INSERT OR IGNORE INTO ps_users(user_id,rating,n,solved,updated_at,level) VALUES(?,?,0,0,?,?)').bind(userId, u.rating, t, level));
  else if (!u.level) ops.push(DB.prepare('UPDATE ps_users SET level=? WHERE user_id=?').bind(level, userId));
  if (before) {
    /* answered before: recorded, nothing moves */
    ops.push(DB.prepare('INSERT INTO ps_events(user_id,problem_id,source,s,graded_id,level,counted,created_at) VALUES(?,?,?,?,?,?,0,?)')
      .bind(userId, ev.id, ev.source, s, ev.gradedId ?? null, level, t));
    await DB.batch(ops);
    return {counted: false, s, source: ev.source, rating: round(u.rating), delta: 0, problem: {rating: round(BASE.get(ev.id) + prob.adj), n: prob.rn || 0}};
  }
  const st = psStep(u, {rating: BASE.get(ev.id) + prob.adj, n: prob.rn || 0, adj: prob.adj}, s, {giveup: ev.source === 'giveup'});
  ops.push(DB.prepare(`INSERT INTO ps_events(user_id,problem_id,source,s,graded_id,level,counted,r_before,r_after,adj_before,adj_after,k,kp,e,created_at)
      VALUES(?,?,?,?,?,?,1,?,?,?,?,?,?,?,?)`).bind(userId, ev.id, ev.source, s, ev.gradedId ?? null, level, u.rating, st.user, prob.adj, st.adj, st.ku, st.kp, st.expect, t),
    DB.prepare('UPDATE ps_users SET rating=?,n=n+1,updated_at=? WHERE user_id=?').bind(st.user, t, userId),
    DB.prepare(`INSERT INTO ps_problems(problem_id,adj,n,solved,partial,rn) VALUES(?,?,0,0,0,1)
      ON CONFLICT(problem_id) DO UPDATE SET adj=excluded.adj,rn=rn+1`).bind(ev.id, st.adj));
  await DB.batch(ops);
  return {counted: true, s, source: ev.source, rating: round(st.user), delta: round(st.user) - round(u.rating), expect: Math.round(st.expect * 1000) / 1000,
    ...(fresh ? {start: u.rating, level} : {}), problem: {rating: round(BASE.get(ev.id) + st.adj), n: (prob.rn || 0) + 1}};
}
/* a written grading's result (practice-grade.js), once per grading */
export const psRateGraded = (env, userId, g) => psRateChecked(env, userId, {id: g.id, s: g.s, source: 'graded', gradedId: g.gradedId, level: g.level, t: g.t});
/* an appeal changed a grading: its event takes the new S; the member and the problem take the difference of the one
   step (later results moved them too). The same S again changes nothing */
export async function psReplayGraded(env, gradedId, newS, t) {
  await ensureProblemsetSchema(env);
  const DB = env.DB, ev = await DB.prepare('SELECT * FROM ps_events WHERE graded_id=?').bind(gradedId).first();
  if (!ev) return null;
  const S = Math.max(0, Math.min(1, Number(newS) || 0));
  if (Math.abs(S - ev.s) < 1e-9) return {changed: false};
  if (!ev.counted) { await DB.prepare('UPDATE ps_events SET s=?,replayed_at=? WHERE id=?').bind(S, t, ev.id).run(); return {changed: true, counted: false}; }
  const du = ev.k * (S - ev.e), after = ev.r_before + du, adj = clampAdj(ev.adj_before - ev.kp * (S - ev.e));
  const dUser = after - ev.r_after, dAdj = adj - ev.adj_after;
  await DB.batch([DB.prepare('UPDATE ps_events SET s=?,r_after=?,adj_after=?,replayed_at=? WHERE id=?').bind(S, after, adj, t, ev.id),
    DB.prepare('UPDATE ps_users SET rating=rating+?,updated_at=? WHERE user_id=?').bind(dUser, t, ev.user_id),
    DB.prepare('UPDATE ps_problems SET adj=MAX(?,MIN(?,adj+?)) WHERE problem_id=?').bind(-ADJ_MAX, ADJ_MAX, dAdj, ev.problem_id)]);
  return {changed: true, counted: true, delta: r1(dUser)};
}

/* ── every rating worked out again from the events, in event order, with the current base ratings
   (practice/problemset.json as deployed) and the rules above. Only checked results count (self-marks are a checklist
   and their old rating moves are dropped: ps_marks.delta becomes 0); a member starts at their level's start. The result
   depends only on the events, so running it twice gives the same ratings. Pure part first (tested), then the writes ── */
export function replayEvents(events, levels, base = BASE) {
  const users = new Map(), probs = new Map(), done = new Set(), out = [];
  for (const ev of events) {
    const level = psLevel(levels.get(ev.user_id) || ev.level);
    if (!users.has(ev.user_id)) users.set(ev.user_id, {rating: psStart(level), n: 0, level});
    const u = users.get(ev.user_id), key = ev.user_id + '\u0000' + ev.problem_id;
    if (!base.has(ev.problem_id) || !SOURCES.includes(ev.source) || done.has(key)) { out.push({id: ev.id, counted: 0}); continue; }
    done.add(key);
    const p = probs.get(ev.problem_id) || {adj: 0, rn: 0};
    const st = psStep(u, {rating: base.get(ev.problem_id) + p.adj, n: p.rn, adj: p.adj}, ev.s, {giveup: ev.source === 'giveup'});
    out.push({id: ev.id, counted: 1, r_before: u.rating, r_after: st.user, adj_before: p.adj, adj_after: st.adj, k: st.ku, kp: st.kp, e: st.expect});
    u.rating = st.user; u.n++;
    probs.set(ev.problem_id, {adj: st.adj, rn: p.rn + 1});
  }
  return {users, probs, events: out};
}
export async function psReplayAll(env, {dryRun = false, now = Math.floor(Date.now() / 1000)} = {}) {
  await ensureProblemsetSchema(env);
  const DB = env.DB;
  const events = (await DB.prepare('SELECT id,user_id,problem_id,source,s,level FROM ps_events ORDER BY created_at,id').all()).results || [];
  const rows = (await DB.prepare('SELECT user_id,level FROM ps_users').all()).results || [];
  const levels = new Map(rows.filter(r => r.level).map(r => [r.user_id, r.level]));
  /* a member's level: the one stored, else the first event's */
  for (const ev of events) if (!levels.has(ev.user_id) && ev.level) levels.set(ev.user_id, ev.level);
  const r = replayEvents(events, levels);
  const summary = {events: events.length, counted: r.events.filter(e => e.counted).length, users: new Set([...rows.map(x => x.user_id), ...r.users.keys()]).size, problems: r.probs.size, dry_run: !!dryRun};
  if (dryRun) return {...summary, ratings: Object.fromEntries([...r.users].slice(0, 50).map(([id, u]) => [id, round(u.rating)]))};
  const ops = [
    DB.prepare('UPDATE ps_marks SET delta=0'),
    DB.prepare('UPDATE ps_problems SET adj=0,rn=0')];
  for (const e of r.events) ops.push(e.counted
    ? DB.prepare('UPDATE ps_events SET counted=1,r_before=?,r_after=?,adj_before=?,adj_after=?,k=?,kp=?,e=?,replayed_at=? WHERE id=?')
      .bind(e.r_before, e.r_after, e.adj_before, e.adj_after, e.k, e.kp, e.e, now, e.id)
    : DB.prepare('UPDATE ps_events SET counted=0,r_before=NULL,r_after=NULL,adj_before=NULL,adj_after=NULL,replayed_at=? WHERE id=?').bind(now, e.id));
  /* members with no checked result go back to their level's start */
  for (const row of rows) if (!r.users.has(row.user_id)) ops.push(DB.prepare('UPDATE ps_users SET rating=?,n=0,level=?,updated_at=? WHERE user_id=?').bind(psStart(row.level), psLevel(row.level), now, row.user_id));
  for (const [id, u] of r.users) ops.push(DB.prepare(`INSERT INTO ps_users(user_id,rating,n,solved,updated_at,level) VALUES(?,?,?,0,?,?)
    ON CONFLICT(user_id) DO UPDATE SET rating=excluded.rating,n=excluded.n,level=excluded.level,updated_at=excluded.updated_at`).bind(id, u.rating, u.n, now, u.level));
  for (const [id, p] of r.probs) ops.push(DB.prepare(`INSERT INTO ps_problems(problem_id,adj,n,solved,partial,rn) VALUES(?,?,0,0,0,?)
    ON CONFLICT(problem_id) DO UPDATE SET adj=excluded.adj,rn=excluded.rn`).bind(id, p.adj, p.rn));
  for (let i = 0; i < ops.length; i += 50) await DB.batch(ops.slice(i, i + 50));
  return summary;
}

export function createProblemsetRouter({needUser, limit, now, bad, HttpError, isStaff = u => u?.role === 'admin'}) {
  async function rankOf(env, rating) {
    const r = await env.DB.prepare('SELECT COUNT(*) AS c FROM ps_users WHERE rating>? AND n>=3').bind(rating).first();
    return (r?.c || 0) + 1;
  }
  const problemOut = (id, prob) => ({rating: round(BASE.get(id) + prob.adj), n: prob.rn || 0});
  return async function problemsetRoute(p, m, body, me, req, env) {
    if (!p.startsWith('/api/problemset/')) return undefined;
    await ensureProblemsetSchema(env);
    /* everyone: how often each problem was marked and solved, its rating, and which problems are checked here */
    if (p === '/api/problemset/stats' && m === 'GET') {
      const rows = (await env.DB.prepare('SELECT problem_id,adj,n,solved,partial,rn FROM ps_problems WHERE n>0 OR rn>0').all()).results;
      return {problems: Object.fromEntries(rows.filter(r => BASE.has(r.problem_id)).map(r => [r.problem_id, [r.n, r.solved, r.partial, round(BASE.get(r.problem_id) + r.adj), r.rn || 0]])),
        mc: mcItems(), mc_no_key: MC_NO_KEY};
    }
    if (p === '/api/problemset/leaderboard' && m === 'GET') {
      const rows = (await env.DB.prepare(`SELECT u.id,u.nickname,u.avatar AS av,r.rating,r.n,r.solved FROM ps_users r JOIN users u ON u.id=r.user_id
        WHERE r.n>=3 AND COALESCE(u.deleted,0)=0 ORDER BY r.rating DESC LIMIT 100`).all()).results;
      return {users: rows.map((r, i) => ({rank: i + 1, id: r.id, nickname: r.nickname, av: r.av || '', rating: round(r.rating), n: r.n, solved: r.solved}))};
    }
    needUser(me);
    if (p === '/api/problemset/me' && m === 'GET') {
      const u = await userRow(env, me.id);
      const url = req?.url ? new URL(req.url) : null, level = psLevel(u?.level || url?.searchParams.get('level'));
      const marks = (await env.DB.prepare('SELECT problem_id,result FROM ps_marks WHERE user_id=? AND result!=\'none\'').bind(me.id).all()).results;
      const evs = (await env.DB.prepare('SELECT problem_id,source,s,counted,r_before,r_after FROM ps_events WHERE user_id=? ORDER BY id').bind(me.id).all()).results;
      const checked = {}, deltas = {};
      for (const e of evs) {
        if (!checked[e.problem_id] || e.counted) checked[e.problem_id] = {source: e.source, s: Math.round(e.s * 1000) / 1000};
        if (e.counted) deltas[e.problem_id] = round(e.r_after) - round(e.r_before);
      }
      const rating = u ? u.rating : psStart(level);
      return {rating: round(rating), n: u?.n || 0, solved: u?.solved || 0, level, rank: u && u.n >= 3 ? await rankOf(env, u.rating) : null,
        marks: Object.fromEntries(marks.map(r => [r.problem_id, r.result])), checked, deltas};
    }
    /* the checklist: a self-mark is kept and counted, and moves no rating */
    if (p === '/api/problemset/mark' && m === 'POST') {
      const id = String(body?.id || ''), result = String(body?.result || '');
      if (!ID_RE.test(id) || !BASE.has(id)) bad('bad_problem');
      if (result !== 'clear' && !(result in RESULTS)) bad('bad_result');
      await limit(env, 'ps-mark:' + me.id, 300, 3600);
      const t = now(), DB = env.DB;
      const old = await DB.prepare('SELECT result FROM ps_marks WHERE user_id=? AND problem_id=?').bind(me.id, id).first();
      const prob = await problemRow(env, id);
      const u = await userRow(env, me.id);
      const count = (r, sign) => ({solved: r === 'solved' ? sign : 0, partial: r === 'partial' ? sign : 0});
      const was = old && old.result !== 'none' ? old.result : null, now2 = result === 'clear' ? null : result;
      const view = {rating: round(u ? u.rating : psStart(body?.level)), delta: 0, rated: false, problem: problemOut(id, prob)};
      if (was === now2) return {...view, ...(result === 'clear' ? {cleared: true} : {})};
      const a = count(was, -1), b = count(now2, 1), ds = a.solved + b.solved, dp = a.partial + b.partial;
      const ops = [];
      if (!old) ops.push(DB.prepare('INSERT INTO ps_marks(user_id,problem_id,result,delta,created_at,updated_at) VALUES(?,?,?,0,?,?)').bind(me.id, id, now2, t, t));
      else ops.push(DB.prepare('UPDATE ps_marks SET result=?,updated_at=? WHERE user_id=? AND problem_id=?').bind(now2 || 'none', t, me.id, id));
      /* n: members who ever marked it (a first mark only) */
      ops.push(DB.prepare(`INSERT INTO ps_problems(problem_id,adj,n,solved,partial,rn) VALUES(?,0,?,MAX(0,?),MAX(0,?),0)
        ON CONFLICT(problem_id) DO UPDATE SET n=n+excluded.n,solved=MAX(0,solved+?),partial=MAX(0,partial+?)`).bind(id, old ? 0 : 1, ds, dp, ds, dp));
      if (u) ops.push(DB.prepare('UPDATE ps_users SET solved=MAX(0,solved+?),updated_at=? WHERE user_id=?').bind(ds, t, me.id));
      else ops.push(DB.prepare('INSERT INTO ps_users(user_id,rating,n,solved,updated_at,level) VALUES(?,?,0,?,?,?)').bind(me.id, psStart(body?.level), Math.max(0, ds), t, psLevel(body?.level)));
      await DB.batch(ops);
      return {...view, ...(result === 'clear' ? {cleared: true} : {first: !old})};
    }
    /* a multiple-choice answer, checked against the key: {id, answer: 1-5} for a question, {id, answers: [...]} for a paper */
    if (p === '/api/problemset/answer' && m === 'POST') {
      const id = String(body?.id || '');
      if (!ID_RE.test(id) || !BASE.has(id)) bad('bad_problem');
      if (!KEYS.has(id)) bad('no_key');
      const answers = Array.isArray(body?.answers) ? body.answers : [body?.answer];
      const c = checkMc(id, answers.map(Number));
      if (!c) bad('bad_answer');
      await limit(env, 'ps-check:' + me.id, 300, 3600);
      const r = await psRateChecked(env, me.id, {id, s: c.s, source: 'mc', level: body?.level, t: now()});
      return {...r, correct: c.right.every(Boolean), right: c.right, accepted: c.accepted};
    }
    /* "못 풀겠어요": S = 0, the rating falls at least K/2 (on the first checked result only, like any other) */
    if (p === '/api/problemset/giveup' && m === 'POST') {
      const id = String(body?.id || '');
      if (!ID_RE.test(id) || !BASE.has(id)) bad('bad_problem');
      await limit(env, 'ps-check:' + me.id, 300, 3600);
      return await psRateChecked(env, me.id, {id, s: 0, source: 'giveup', level: body?.level, t: now()});
    }
    /* staff: every 기출 레이팅 and problem offset worked out again from the events (dry_run: only the summary) */
    if (p === '/api/problemset/admin/replay' && m === 'POST') {
      if (!isStaff(me)) { if (HttpError) throw new HttpError(403, 'staff_only'); const e = new Error('staff_only'); e.status = 403; e.code = 'staff_only'; throw e; }
      return await psReplayAll(env, {dryRun: body?.dry_run !== false, now: now()});
    }
    return undefined;
  };
}

export function problemsetDeletion(env, userId) {
  return [env.DB.prepare('DELETE FROM ps_marks WHERE user_id=?').bind(userId), env.DB.prepare('DELETE FROM ps_users WHERE user_id=?').bind(userId),
    env.DB.prepare('DELETE FROM ps_events WHERE user_id=?').bind(userId)];
}
