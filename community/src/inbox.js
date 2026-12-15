/* The member's inbox (the bell and the token count at the top of the phone and tablet pages). Nothing new is written
   when things happen: the list is read from what is already kept — comments on the member's posts and replies to
   their comments, posts in their classes, and their token ledger — newest first, from the last 30 days.
   What is "new" is what came after the member last opened the list (inbox_reads).
   Routes (signed in):
     GET  /api/me/inbox       → {tokens, unread, read_at, items:[{kind,at,...}]}
     kinds: comment, reply, class, assignment, notice (site notices), achievement, token,
           tutor (a photo question assigned to the member as a tutor, tutor-questions.js)
     POST /api/me/inbox/read  → {ok:true, read_at} */
import { tokensOf } from './lab-tokens.js';

export const INBOX_DAYS = 30, INBOX_MAX = 60;
export const INBOX_SCHEMA = [
  `CREATE TABLE IF NOT EXISTS inbox_reads (
     user_id INTEGER PRIMARY KEY,
     read_at INTEGER NOT NULL)`,
];
const ready = new WeakSet();
export async function ensureInboxSchema(env) {
  if (ready.has(env.DB)) return;
  for (const sql of INBOX_SCHEMA) await env.DB.prepare(sql).run();
  ready.add(env.DB);
}
export const inboxDeletion = (env, userId) => [env.DB.prepare('DELETE FROM inbox_reads WHERE user_id=?').bind(userId)];

const snip = (s, n = 80) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, n);
/* a query that may meet a table an older database does not have yet: no rows instead of an error */
async function rows(env, sql, ...args) {
  try { return (await env.DB.prepare(sql).bind(...args).all()).results || []; }
  catch (e) { if (/no such (table|column)/i.test(String(e?.message || e))) return []; throw e; }
}
export function mergeItems(lists, readAt) {
  const all = lists.flat().filter(x => x && Number.isFinite(x.at)).sort((a, b) => b.at - a.at).slice(0, INBOX_MAX);
  return { items: all.map(x => ({ ...x, new: x.at > readAt })), unread: all.filter(x => x.at > readAt).length };
}

export function createInboxRouter({ HttpError, needUser, now }) {
  return async function inboxRoute(p, m, body, me, env) {
    if (p !== '/api/me/inbox' && p !== '/api/me/inbox/read') return undefined;
    needUser(me);
    await ensureInboxSchema(env);
    const t = now();
    if (p === '/api/me/inbox/read') {
      if (m !== 'POST') throw new HttpError(405, 'method_not_allowed');
      await env.DB.prepare('INSERT INTO inbox_reads(user_id,read_at) VALUES(?,?) ON CONFLICT(user_id) DO UPDATE SET read_at=excluded.read_at').bind(me.id, t).run();
      return { ok: true, read_at: t };
    }
    if (m !== 'GET') throw new HttpError(405, 'method_not_allowed');
    const from = t - INBOX_DAYS * 86400;
    const readRow = await env.DB.prepare('SELECT read_at FROM inbox_reads WHERE user_id=?').bind(me.id).first();
    const readAt = readRow ? readRow.read_at : from;
    const [comments, replies, classes, ledger, notices, achs, asked] = await Promise.all([
      rows(env, `SELECT c.created_at AS at,c.post_id,p.board,p.title,substr(c.body,1,120) AS body,u.nickname
        FROM comments c JOIN posts p ON p.id=c.post_id JOIN users u ON u.id=c.user_id
        WHERE p.user_id=? AND c.user_id<>? AND c.created_at>? ORDER BY c.id DESC LIMIT 30`, me.id, me.id, from),
      rows(env, `SELECT c.created_at AS at,c.post_id,p.board,p.title,substr(c.body,1,120) AS body,u.nickname
        FROM comments c JOIN comments mine ON mine.id=c.parent_id JOIN posts p ON p.id=c.post_id JOIN users u ON u.id=c.user_id
        WHERE mine.user_id=? AND c.user_id<>? AND p.user_id<>? AND c.created_at>? ORDER BY c.id DESC LIMIT 30`, me.id, me.id, me.id, from),
      rows(env, `SELECT cp.created_at AS at,cp.class_id,cl.name,substr(cp.body,1,120) AS body,cp.assignment_id
        FROM class_posts cp JOIN class_members cm ON cm.class_id=cp.class_id AND cm.user_id=? JOIN classes cl ON cl.id=cp.class_id
        WHERE cp.author_id<>? AND cp.created_at>? ORDER BY cp.id DESC LIMIT 20`, me.id, me.id, from),
      rows(env, `SELECT created_at AS at,delta,reason FROM lab_ledger WHERE user_id=? AND created_at>? ORDER BY id DESC LIMIT 30`, me.id, from),
      rows(env, `SELECT id,created_at AS at,board,title FROM posts WHERE tag='notice' AND created_at>? ORDER BY id DESC LIMIT 10`, from),
      rows(env, `SELECT ach_id,earned_at AS at FROM user_achievements WHERE user_id=? AND earned_at>? ORDER BY earned_at DESC LIMIT 20`, me.id, from),
      rows(env, `SELECT ta.assigned_at AS at,ta.post_id,ta.lang,p.title FROM tutor_assign ta JOIN posts p ON p.id=ta.post_id
        WHERE ta.tutor_id=? AND ta.assigned_at>? ORDER BY ta.post_id DESC LIMIT 20`, me.id, from),
    ]);
    const lists = [
      comments.map(r => ({ kind: 'comment', at: r.at, post_id: r.post_id, board: r.board, title: snip(r.title, 60), text: snip(r.body), who: r.nickname || '' })),
      replies.map(r => ({ kind: 'reply', at: r.at, post_id: r.post_id, board: r.board, title: snip(r.title, 60), text: snip(r.body), who: r.nickname || '' })),
      classes.map(r => ({ kind: r.assignment_id ? 'assignment' : 'class', at: r.at, class_id: r.class_id, title: snip(r.name, 60), text: snip(r.body) })),
      notices.map(r => ({ kind: 'notice', at: r.at, post_id: r.id, board: r.board, title: snip(r.title, 80) })),
      asked.map(r => ({ kind: 'tutor', at: r.at, post_id: r.post_id, lang: String(r.lang || ''), title: snip(r.title, 60) })),
      achs.map(r => ({ kind: 'achievement', at: r.at, ach_id: String(r.ach_id || '').slice(0, 40) })),
      ledger.map(r => ({ kind: 'token', at: r.at, delta: Math.round((Number(r.delta) || 0) * 10) / 10, reason: String(r.reason || '').slice(0, 24) })),
    ];
    const { items, unread } = mergeItems(lists, readAt);
    return { tokens: await tokensOf(env, me.id), unread, read_at: readAt, items };
  };
}
