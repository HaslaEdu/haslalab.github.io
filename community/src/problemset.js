/* The rated problem list (#/problems, problemset.js on the site): a member marks an archive problem solved, partly
   solved or not solved; the first mark of each problem moves the member's rating and the problem's rating, Elo-style.
   Changing a mark later updates the counts only, so marking and unmarking cannot farm rating.
   Starting ratings come from practice/problemset.json (tools/problemset/rate.mjs); the server keeps only the offset. */
import PS from '../../practice/problemset.json' with {type: 'json'};

export const PS_START = 1200;
export const RESULTS = {solved: 1, partial: 0.5, unsolved: 0};
const BASE = new Map(PS.items.map(r => [r[0], r[7]]));
export const baseRating = id => BASE.get(id);
const ADJ_MAX = 500;

export const PS_SCHEMA = [
  `CREATE TABLE IF NOT EXISTS ps_marks(user_id INTEGER NOT NULL, problem_id TEXT NOT NULL, result TEXT NOT NULL,
     delta REAL NOT NULL DEFAULT 0, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, PRIMARY KEY(user_id, problem_id))`,
  `CREATE TABLE IF NOT EXISTS ps_users(user_id INTEGER PRIMARY KEY, rating REAL NOT NULL, n INTEGER NOT NULL DEFAULT 0,
     solved INTEGER NOT NULL DEFAULT 0, updated_at INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS ps_users_rating ON ps_users(rating DESC)`,
  `CREATE TABLE IF NOT EXISTS ps_problems(problem_id TEXT PRIMARY KEY, adj REAL NOT NULL DEFAULT 0, n INTEGER NOT NULL DEFAULT 0,
     solved INTEGER NOT NULL DEFAULT 0, partial INTEGER NOT NULL DEFAULT 0)`
];
const ready = new WeakSet();
export async function ensureProblemsetSchema(env) {
  if (ready.has(env.DB)) return;
  for (const sql of PS_SCHEMA) await env.DB.prepare(sql).run();
  ready.add(env.DB);
}

/* one result against one problem: the member's new rating and the problem's new offset */
export function psStep(user, problem, score) {
  const expect = 1 / (1 + 10 ** ((problem.rating - user.rating) / 400));
  const ku = user.n < 15 ? 48 : user.n < 40 ? 32 : 20, kp = problem.n < 10 ? 24 : 12;
  return {user: user.rating + ku * (score - expect), adj: Math.max(-ADJ_MAX, Math.min(ADJ_MAX, problem.adj - kp * (score - expect))), expect};
}
const round = x => Math.round(x);
const ID_RE = /^[a-z]{3,12}-\d{4}(?:-\d)?-[A-Za-z0-9]{1,6}(?:-[A-Za-z0-9]{1,8}){0,2}$/;

export function createProblemsetRouter({needUser, limit, now, bad}) {
  async function userRow(env, id) {
    return await env.DB.prepare('SELECT rating,n,solved FROM ps_users WHERE user_id=?').bind(id).first() || {rating: PS_START, n: 0, solved: 0};
  }
  async function rankOf(env, rating) {
    const r = await env.DB.prepare('SELECT COUNT(*) AS c FROM ps_users WHERE rating>? AND n>=3').bind(rating).first();
    return (r?.c || 0) + 1;
  }
  return async function problemsetRoute(p, m, body, me, req, env) {
    if (!p.startsWith('/api/problemset/')) return undefined;
    await ensureProblemsetSchema(env);
    /* everyone: how often each problem was solved and how its rating moved */
    if (p === '/api/problemset/stats' && m === 'GET') {
      const rows = (await env.DB.prepare('SELECT problem_id,adj,n,solved,partial FROM ps_problems WHERE n>0').all()).results;
      return {problems: Object.fromEntries(rows.filter(r => BASE.has(r.problem_id)).map(r => [r.problem_id, [r.n, r.solved, r.partial, round(BASE.get(r.problem_id) + r.adj)]]))};
    }
    if (p === '/api/problemset/leaderboard' && m === 'GET') {
      const rows = (await env.DB.prepare(`SELECT u.id,u.nickname,u.avatar AS av,r.rating,r.n,r.solved FROM ps_users r JOIN users u ON u.id=r.user_id
        WHERE r.n>=3 AND COALESCE(u.deleted,0)=0 ORDER BY r.rating DESC LIMIT 100`).all()).results;
      return {users: rows.map((r, i) => ({rank: i + 1, id: r.id, nickname: r.nickname, av: r.av || '', rating: round(r.rating), n: r.n, solved: r.solved}))};
    }
    needUser(me);
    if (p === '/api/problemset/me' && m === 'GET') {
      const u = await userRow(env, me.id);
      const marks = (await env.DB.prepare('SELECT problem_id,result,delta FROM ps_marks WHERE user_id=? AND result!=\'none\'').bind(me.id).all()).results;
      return {rating: round(u.rating), n: u.n, solved: u.solved, rank: u.n >= 3 ? await rankOf(env, u.rating) : null,
        marks: Object.fromEntries(marks.map(r => [r.problem_id, r.result])), deltas: Object.fromEntries(marks.map(r => [r.problem_id, round(r.delta)]))};
    }
    if (p === '/api/problemset/mark' && m === 'POST') {
      const id = String(body?.id || ''), result = String(body?.result || '');
      if (!ID_RE.test(id) || !BASE.has(id)) bad('bad_problem');
      if (result !== 'clear' && !(result in RESULTS)) bad('bad_result');
      await limit(env, 'ps-mark:' + me.id, 300, 3600);
      const t = now();
      const old = await env.DB.prepare('SELECT result,delta FROM ps_marks WHERE user_id=? AND problem_id=?').bind(me.id, id).first();
      const prob = await env.DB.prepare('SELECT adj,n,solved,partial FROM ps_problems WHERE problem_id=?').bind(id).first() || {adj: 0, n: 0, solved: 0, partial: 0};
      const u = await userRow(env, me.id);
      const count = (r, sign) => ({solved: r === 'solved' ? sign : 0, partial: r === 'partial' ? sign : 0});
      const ops = [];
      let delta = old ? old.delta : 0;
      if (result === 'clear') {
        /* the mark goes; the rating it moved stays where it is */
        /* the row stays as 'none': marking again later does not count a second time */
        if (!old || old.result === 'none') return {rating: round(u.rating), delta: 0, cleared: true, problem: {rating: round(BASE.get(id) + prob.adj), n: prob.n}};
        const c = count(old.result, -1);
        ops.push(env.DB.prepare("UPDATE ps_marks SET result='none',updated_at=? WHERE user_id=? AND problem_id=?").bind(t, me.id, id),
          env.DB.prepare('UPDATE ps_problems SET solved=MAX(0,solved+?),partial=MAX(0,partial+?) WHERE problem_id=?').bind(c.solved, c.partial, id),
          env.DB.prepare('UPDATE ps_users SET solved=MAX(0,solved+?) WHERE user_id=?').bind(c.solved, me.id));
        await env.DB.batch(ops);
        return {rating: round(u.rating), delta: 0, cleared: true, problem: {rating: round(BASE.get(id) + prob.adj), n: prob.n}};
      }
      if (!old) {
        const step = psStep(u, {rating: BASE.get(id) + prob.adj, n: prob.n, adj: prob.adj}, RESULTS[result]);
        delta = step.user - u.rating;
        const c = count(result, 1);
        ops.push(env.DB.prepare('INSERT INTO ps_marks(user_id,problem_id,result,delta,created_at,updated_at) VALUES(?,?,?,?,?,?)').bind(me.id, id, result, delta, t, t),
          env.DB.prepare(`INSERT INTO ps_problems(problem_id,adj,n,solved,partial) VALUES(?,?,1,?,?)
            ON CONFLICT(problem_id) DO UPDATE SET adj=excluded.adj,n=n+1,solved=solved+excluded.solved,partial=partial+excluded.partial`).bind(id, step.adj, c.solved, c.partial),
          env.DB.prepare(`INSERT INTO ps_users(user_id,rating,n,solved,updated_at) VALUES(?,?,1,?,?)
            ON CONFLICT(user_id) DO UPDATE SET rating=excluded.rating,n=n+1,solved=solved+excluded.solved,updated_at=excluded.updated_at`).bind(me.id, step.user, c.solved, t));
        await env.DB.batch(ops);
        return {rating: round(step.user), delta: round(delta), first: true, problem: {rating: round(BASE.get(id) + step.adj), n: prob.n + 1}};
      }
      if (old.result !== result) {
        const a = count(old.result, -1), b = count(result, 1);
        ops.push(env.DB.prepare('UPDATE ps_marks SET result=?,updated_at=? WHERE user_id=? AND problem_id=?').bind(result, t, me.id, id),
          env.DB.prepare('UPDATE ps_problems SET solved=MAX(0,solved+?),partial=MAX(0,partial+?) WHERE problem_id=?').bind(a.solved + b.solved, a.partial + b.partial, id),
          env.DB.prepare('UPDATE ps_users SET solved=MAX(0,solved+?),updated_at=? WHERE user_id=?').bind(a.solved + b.solved, t, me.id));
        await env.DB.batch(ops);
      }
      return {rating: round(u.rating), delta: round(delta), first: false, problem: {rating: round(BASE.get(id) + prob.adj), n: prob.n}};
    }
    return undefined;
  };
}

export function problemsetDeletion(env, userId) {
  return [env.DB.prepare('DELETE FROM ps_marks WHERE user_id=?').bind(userId), env.DB.prepare('DELETE FROM ps_users WHERE user_id=?').bind(userId)];
}
