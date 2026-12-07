/* Olympiad badges (olympiad-badges.js on the page): a member who took part in an international or regional olympiad
   (IPhO, APhO, EuPhO, IOAA, IESO, IZhO, IJSO, ...) asks for a badge with the competition, the year, the
   result and a note or link as evidence. An administrator approves or rejects it with a note. The member then wears
   one approved badge, or none, and it is shown next to their name on community posts, comments and the user page.
   - the competitions are a curated list of international and regional olympiads (tools/olympiad-badge-catalogue.cjs,
     named from the archive catalogue into olympiad-badge-catalog.js); national olympiads, national finals, team
     selection tests and qualifiers are not badges, and a request for anything off the list is refused;
   - at most MAX_PENDING requests wait at once, REQUESTS_PER_DAY a day;
   - the worn badge is read with the author: a LEFT JOIN in the public post list (public-data.js) and one batched
     lookup for a post page and its comments (attachBadges), never a query per author.
   The table is made at runtime, like growth.js; until it exists every read goes on without badges. */
import { OLYMPIAD_BADGE_COMPETITIONS } from './olympiad-badge-catalog.js';

export const BADGE_RESULTS = Object.freeze(['participant', 'hm', 'bronze', 'silver', 'gold']);
export const BADGE_STATUSES = Object.freeze(['pending', 'approved', 'rejected']);
export const MAX_PENDING = 3, REQUESTS_PER_DAY = 6, MAX_BADGES = 30, EVIDENCE_MAX = 500, NOTE_MAX = 300;
export const BADGE_COMPETITIONS = new Map(OLYMPIAD_BADGE_COMPETITIONS.map(c => [c.key, c]));
const EARLIEST = 1900;

export const BADGE_SCHEMA = [
  `CREATE TABLE IF NOT EXISTS olympiad_badges (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     user_id INTEGER NOT NULL,
     comp TEXT NOT NULL,
     year INTEGER NOT NULL,
     result TEXT,
     evidence TEXT,
     status TEXT NOT NULL DEFAULT 'pending',
     worn INTEGER NOT NULL DEFAULT 0,
     review_note TEXT,
     reviewer_id INTEGER,
     created_at INTEGER NOT NULL,
     decided_at INTEGER)`,
  `CREATE INDEX IF NOT EXISTS olympiad_badges_status ON olympiad_badges(status, id)`,
  `CREATE INDEX IF NOT EXISTS olympiad_badges_user ON olympiad_badges(user_id, id DESC)`,
  /* one worn badge per member, and the index the author lookups use */
  `CREATE UNIQUE INDEX IF NOT EXISTS olympiad_badges_worn ON olympiad_badges(user_id) WHERE worn=1`
];
const ready = new WeakSet();
export async function ensureBadgeSchema(env) {
  if (ready.has(env.DB)) return;
  for (const sql of BADGE_SCHEMA) await env.DB.prepare(sql).run();
  ready.add(env.DB);
}
export function missingBadges(error) {
  for (let current = error, depth = 0; current && depth < 5; current = current.cause, depth++) {
    if (/\bno such table:\s*(?:main\.)?olympiad_badges\b/i.test(String(current.message || current))) return true;
  }
  return false;
}
/* account deletion (index.js DELETE /api/me) adds this to its batch, after ensureBadgeSchema */
export const badgeDeletion = (env, userId) => [env.DB.prepare('DELETE FROM olympiad_badges WHERE user_id=?').bind(userId)];

/* what a reader sees: the competition's short name, the year and the result; nothing about the evidence */
export function publicBadge(comp, year, result) {
  const c = BADGE_COMPETITIONS.get(comp);
  if (!c || !Number.isInteger(+year)) return null;
  return { comp, abbr: c.abbr, year: +year, ...(BADGE_RESULTS.includes(result) ? { result } : {}) };
}
/* the public post list's join (public-data.js): the author's worn badge, approved, in three columns */
export const BADGE_JOIN = " LEFT JOIN olympiad_badges ob ON ob.user_id=p.user_id AND ob.worn=1 AND ob.status='approved'";
export const BADGE_COLUMNS = ',ob.comp AS badge_comp,ob.year AS badge_year,ob.result AS badge_result';
/* folds those columns into row.badge (only on a row that has one); a deleted author shows none */
export function foldBadge(row) {
  if (!row || typeof row !== 'object') return row;
  const badge = row.badge_comp && !row.gone ? publicBadge(row.badge_comp, row.badge_year, row.badge_result) : null;
  delete row.badge_comp; delete row.badge_year; delete row.badge_result;
  if (badge) row.badge = badge;
  return row;
}
/* a post page: the worn badges of the post's author and of every commenter, in one query. rows carry user_id. */
export async function attachBadges(db, rows) {
  const list = rows.filter(r => r && Number.isInteger(r.user_id));
  const ids = [...new Set(list.map(r => r.user_id))].slice(0, 500);
  if (!ids.length) return rows;
  let found;
  try {
    found = (await db.prepare(`SELECT user_id,comp,year,result FROM olympiad_badges WHERE worn=1 AND status='approved' AND user_id IN (${ids.map(() => '?').join(',')})`)
      .bind(...ids).all()).results || [];
  } catch (error) { if (missingBadges(error)) return rows; throw error; }
  const by = new Map(found.map(b => [b.user_id, publicBadge(b.comp, b.year, b.result)]));
  for (const r of list) { const b = !r.gone && by.get(r.user_id); if (b) r.badge = b; }
  return rows;
}
/* one member's worn badge (the user page), or null */
export async function wornBadge(db, userId) {
  try {
    const b = await db.prepare("SELECT comp,year,result FROM olympiad_badges WHERE user_id=? AND worn=1 AND status='approved'").bind(userId).first();
    return b ? publicBadge(b.comp, b.year, b.result) : null;
  } catch (error) { if (missingBadges(error)) return null; throw error; }
}

/* { badge } for a response that may carry one, or {} */
export const badgeOf = async (env, userId) => { const badge = await wornBadge(env.DB, userId); return badge ? { badge } : {}; };

const own = r => ({ id: r.id, comp: r.comp, abbr: BADGE_COMPETITIONS.get(r.comp)?.abbr || r.comp, year: r.year, result: r.result || null,
  evidence: r.evidence || '', status: r.status, worn: !!r.worn, note: r.review_note || '', created_at: r.created_at, decided_at: r.decided_at || null });

export function createBadgeRouter({ HttpError, needUser, limit, now, bad, isAdmin, invalidate = () => {} }) {
  const cleanText = (v, max, code) => {
    if (v === undefined || v === null || v === '') return '';
    if (typeof v !== 'string') bad(code);
    const s = v.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim();
    if (s.length > max) bad(code);
    return s;
  };
  const cleanResult = v => v === undefined || v === null || v === '' ? null : BADGE_RESULTS.includes(v) ? v : bad('bad_result');
  const cleanYear = (v, comp, t) => {
    const y = typeof v === 'string' && /^\d{4}$/.test(v.trim()) ? +v.trim() : v;
    const last = new Date(t * 1000).getUTCFullYear();
    if (!Number.isInteger(y) || y < Math.max(EARLIEST, comp.since || EARLIEST) || y > last) bad('bad_year');
    return y;
  };
  const competitions = () => OLYMPIAD_BADGE_COMPETITIONS;
  return async function badgeRoute(p, m, body, me, req, env) {
    if (!p.startsWith('/api/badges') && !p.startsWith('/api/admin/badges')) return undefined;
    let r;
    /* the competition list and the results, for the request form */
    if (p === '/api/badges/competitions' && m === 'GET') return { competitions: competitions(), results: BADGE_RESULTS };
    /* the member's own requests and badges */
    if (p === '/api/badges/mine' && m === 'GET') {
      needUser(me); await ensureBadgeSchema(env);
      const rows = (await env.DB.prepare('SELECT * FROM olympiad_badges WHERE user_id=? ORDER BY id DESC LIMIT ?').bind(me.id, MAX_BADGES).all()).results || [];
      const badges = rows.map(own);
      return { badges, worn: badges.find(b => b.worn)?.id || null, competitions: competitions(), results: BADGE_RESULTS,
        limits: { pending: MAX_PENDING, evidence: EVIDENCE_MAX } };
    }
    if (p === '/api/badges' && m === 'POST') {
      needUser(me);
      const comp = BADGE_COMPETITIONS.get(typeof body.comp === 'string' ? body.comp.trim().toLowerCase() : '') || bad('bad_competition');
      const t = now(), year = cleanYear(body.year, comp, t), result = cleanResult(body.result);
      const evidence = cleanText(body.evidence, EVIDENCE_MAX, 'bad_evidence');
      await ensureBadgeSchema(env);
      await limit(env, 'badge-req:' + me.id, REQUESTS_PER_DAY, 86400);
      const counts = await env.DB.prepare(`SELECT SUM(status='pending') AS pending, COUNT(*) AS n,
          SUM(comp=? AND year=? AND status<>'rejected') AS same FROM olympiad_badges WHERE user_id=?`).bind(comp.key, year, me.id).first();
      if (counts?.same) throw new HttpError(409, 'badge_exists');
      if ((counts?.pending || 0) >= MAX_PENDING) throw new HttpError(409, 'too_many_pending');
      if ((counts?.n || 0) >= MAX_BADGES) throw new HttpError(409, 'too_many_badges');
      const row = await env.DB.prepare(`INSERT INTO olympiad_badges(user_id,comp,year,result,evidence,status,created_at) VALUES(?,?,?,?,?,'pending',?) RETURNING *`)
        .bind(me.id, comp.key, year, result, evidence || null, t).first();
      return { badge: own(row) };
    }
    /* wear one approved badge, or none (id null) */
    if (p === '/api/badges/worn' && m === 'POST') {   /* POST: the Worker reads a JSON body on POST and PATCH only */
      needUser(me); await ensureBadgeSchema(env);
      const id = body.id === null || body.id === undefined || body.id === '' ? null : Number(body.id);
      if (id !== null && !Number.isInteger(id)) bad('bad_id');
      if (id !== null) {
        const row = await env.DB.prepare('SELECT status FROM olympiad_badges WHERE id=? AND user_id=?').bind(id, me.id).first();
        if (!row) throw new HttpError(404, 'not_found');
        if (row.status !== 'approved') throw new HttpError(409, 'not_approved');
      }
      const statements = [env.DB.prepare('UPDATE olympiad_badges SET worn=0 WHERE user_id=? AND worn=1').bind(me.id)];
      if (id !== null) statements.push(env.DB.prepare("UPDATE olympiad_badges SET worn=1 WHERE id=? AND user_id=? AND status='approved'").bind(id, me.id));
      await env.DB.batch(statements);
      invalidate(env);
      return { ok: true, worn: id };
    }
    /* withdraw a request, or take an approved badge off the account */
    if ((r = /^\/api\/badges\/(\d+)$/.exec(p)) && m === 'DELETE') {
      needUser(me); await ensureBadgeSchema(env);
      const row = await env.DB.prepare('DELETE FROM olympiad_badges WHERE id=? AND user_id=? RETURNING worn').bind(+r[1], me.id).first();
      if (!row) throw new HttpError(404, 'not_found');
      if (row.worn) invalidate(env);
      return { ok: true };
    }
    if (p.startsWith('/api/admin/badges')) {
      needUser(me);
      if (!isAdmin(me)) throw new HttpError(403, 'forbidden');
      await ensureBadgeSchema(env);
      /* the requests waiting, oldest first, and the latest decisions */
      if (p === '/api/admin/badges' && m === 'GET') {
        const cols = `b.id,b.user_id,u.nickname,b.comp,b.year,b.result,b.evidence,b.status,b.worn,b.review_note,b.created_at,b.decided_at,r.nickname AS reviewer`;
        const [pending, decided] = await env.DB.batch([
          env.DB.prepare(`SELECT ${cols} FROM olympiad_badges b LEFT JOIN users u ON u.id=b.user_id LEFT JOIN users r ON r.id=b.reviewer_id
            WHERE b.status='pending' ORDER BY b.id LIMIT 200`),
          env.DB.prepare(`SELECT ${cols} FROM olympiad_badges b LEFT JOIN users u ON u.id=b.user_id LEFT JOIN users r ON r.id=b.reviewer_id
            WHERE b.status<>'pending' ORDER BY b.decided_at DESC, b.id DESC LIMIT 100`)]);
        const view = row => ({ ...own(row), user_id: row.user_id, nickname: row.nickname || null, reviewer: row.reviewer || null });
        return { pending: (pending.results || []).map(view), decided: (decided.results || []).map(view), competitions: competitions(), results: BADGE_RESULTS };
      }
      /* approve or reject, with a note the member sees; an administrator may correct the result when approving.
         A decided badge can be decided again (an approved one revoked); a rejected badge is taken off. */
      if ((r = /^\/api\/admin\/badges\/(\d+)$/.exec(p)) && m === 'POST') {
        const decision = body.decision === 'approve' ? 'approved' : body.decision === 'reject' ? 'rejected' : bad('bad_decision');
        const note = cleanText(body.note, NOTE_MAX, 'bad_note');
        const result = body.result === undefined ? undefined : cleanResult(body.result);
        const row = await env.DB.prepare(`UPDATE olympiad_badges SET status=?,review_note=?,reviewer_id=?,decided_at=?,
            result=CASE WHEN ? THEN ? ELSE result END,worn=CASE WHEN ?='rejected' THEN 0 ELSE worn END WHERE id=? RETURNING *`)
          .bind(decision, note || null, me.id, now(), result === undefined ? 0 : 1, result ?? null, decision, +r[1]).first();
        if (!row) throw new HttpError(404, 'not_found');
        invalidate(env);
        return { badge: own(row) };
      }
      throw new HttpError(404, 'not_found');
    }
    return undefined;
  };
}
