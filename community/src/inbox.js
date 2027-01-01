/* The member's inbox (the bell and the token count at the top of the phone and tablet pages). Nothing new is written
   when things happen: the list is read from what is already kept — comments on the member's posts and replies to
   their comments, posts in their classes, and their token ledger — newest first, from the last 30 days.
   What is "new" is what came after the member last opened the list (inbox_reads).
   Routes (signed in):
     GET  /api/me/inbox       → {tokens, unread, read_at, items:[{kind,at,...}]}
     kinds: comment, reply, class, assignment, notice (site notices), token,
           achievement (only one whose token still waits to be accepted, with reward: its tokens; achievements.js. It neither
           ages out nor goes with "clear all": only accepting it takes it away),
           tutor (a photo question assigned to the member as a tutor, tutor-questions.js),
           nudge (a study-group member's 콕 찌르기, study.js), study (a member of a group made with friends started studying;
           the groups everyone joins by school or goal are left out, they are too big for this)
     POST /api/me/inbox/read  → {ok:true, read_at}
     POST /api/me/inbox/hide {keys:[…]}  → {ok:true}   one notification gone for good (each item carries its key)
     POST /api/me/inbox/clear            → {ok:true, cleared_at}   every notification up to now gone (token history stays) */
import { tokensOf } from './lab-tokens.js';
import { ACH_REWARD } from './achievements.js';

export const INBOX_DAYS = 30, INBOX_MAX = 60;
export const INBOX_SCHEMA = [
  `CREATE TABLE IF NOT EXISTS inbox_reads (
     user_id INTEGER PRIMARY KEY,
     read_at INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS inbox_hidden (
     user_id INTEGER NOT NULL,
     item_key TEXT NOT NULL,
     at INTEGER NOT NULL,
     PRIMARY KEY (user_id, item_key))`,
];
export const HIDE_MAX = 60;
const ready = new WeakSet();
export async function ensureInboxSchema(env) {
  if (ready.has(env.DB)) return;
  for (const sql of INBOX_SCHEMA) await env.DB.prepare(sql).run();
  try { await env.DB.prepare('ALTER TABLE inbox_reads ADD COLUMN cleared_at INTEGER').run(); }
  catch (e) { if (!/duplicate column/i.test(String(e?.message || e))) throw e; }
  ready.add(env.DB);
}
export const inboxDeletion = (env, userId) => [env.DB.prepare('DELETE FROM inbox_reads WHERE user_id=?').bind(userId),
  env.DB.prepare('DELETE FROM inbox_hidden WHERE user_id=?').bind(userId)];
/* a notification's own name: its kind, what it points at and when (the list is computed, so this is how one is named) */
export const itemKey = x => `${x.kind}:${x.post_id ?? x.class_id ?? x.ach_id ?? x.reason ?? x.user_id ?? ''}:${x.at}`;

const snip = (s, n = 80) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, n);
/* a query that may meet a table an older database does not have yet: no rows instead of an error */
async function rows(env, sql, ...args) {
  try { return (await env.DB.prepare(sql).bind(...args).all()).results || []; }
  catch (e) { if (/no such (table|column)/i.test(String(e?.message || e))) return []; throw e; }
}
export function mergeItems(lists, readAt, hidden = new Set(), clearedAt = 0) {
  const gone = x => x.kind !== 'token' && !x.reward && (x.at <= clearedAt || hidden.has(itemKey(x)));
  const live = lists.flat().filter(x => x && Number.isFinite(x.at) && !gone(x)).sort((a, b) => b.at - a.at);
  let room = INBOX_MAX - live.filter(x => x.reward).length;
  const all = live.filter(x => x.reward || room-- > 0);
  return { items: all.map(x => ({ ...x, key: itemKey(x), new: x.at > readAt })), unread: all.filter(x => x.at > readAt && x.kind !== 'token').length };
}

export function createInboxRouter({ HttpError, needUser, now }) {
  return async function inboxRoute(p, m, body, me, env) {
    if (!['/api/me/inbox', '/api/me/inbox/read', '/api/me/inbox/hide', '/api/me/inbox/clear'].includes(p)) return undefined;
    needUser(me);
    await ensureInboxSchema(env);
    const t = now();
    if (p === '/api/me/inbox/read') {
      if (m !== 'POST') throw new HttpError(405, 'method_not_allowed');
      await env.DB.prepare('INSERT INTO inbox_reads(user_id,read_at) VALUES(?,?) ON CONFLICT(user_id) DO UPDATE SET read_at=excluded.read_at').bind(me.id, t).run();
      return { ok: true, read_at: t };
    }
    if (p === '/api/me/inbox/hide') {
      if (m !== 'POST') throw new HttpError(405, 'method_not_allowed');
      const keys = Array.isArray(body?.keys) ? [...new Set(body.keys.filter(k => typeof k === 'string' && k.length <= 120))].slice(0, HIDE_MAX) : [];
      if (!keys.length) throw new HttpError(400, 'bad_keys');
      await env.DB.batch(keys.map(k => env.DB.prepare('INSERT OR IGNORE INTO inbox_hidden(user_id,item_key,at) VALUES(?,?,?)').bind(me.id, k, t)));
      /* what is older than the list's 30 days can no longer show: forget it */
      await env.DB.prepare('DELETE FROM inbox_hidden WHERE user_id=? AND at<?').bind(me.id, t - (INBOX_DAYS + 1) * 86400).run();
      return { ok: true };
    }
    if (p === '/api/me/inbox/clear') {
      if (m !== 'POST') throw new HttpError(405, 'method_not_allowed');
      await env.DB.prepare('INSERT INTO inbox_reads(user_id,read_at,cleared_at) VALUES(?,?,?) ON CONFLICT(user_id) DO UPDATE SET read_at=excluded.read_at,cleared_at=excluded.cleared_at').bind(me.id, t, t).run();
      await env.DB.prepare('DELETE FROM inbox_hidden WHERE user_id=?').bind(me.id).run();
      return { ok: true, cleared_at: t };
    }
    if (m !== 'GET') throw new HttpError(405, 'method_not_allowed');
    const from = t - INBOX_DAYS * 86400;
    const readRow = await env.DB.prepare('SELECT read_at,cleared_at FROM inbox_reads WHERE user_id=?').bind(me.id).first();
    const readAt = readRow ? readRow.read_at : from;
    const hidden = new Set((await env.DB.prepare('SELECT item_key FROM inbox_hidden WHERE user_id=?').bind(me.id).all()).results?.map(r => r.item_key) || []);
    const [comments, replies, classes, ledger, notices, achs, asked, nudges, studying] = await Promise.all([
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
      rows(env, `SELECT ach_id,earned_at AS at FROM user_achievements WHERE user_id=? AND pending=1 ORDER BY earned_at DESC LIMIT 60`, me.id),
      rows(env, `SELECT ta.assigned_at AS at,ta.post_id,ta.lang,p.title FROM tutor_assign ta JOIN posts p ON p.id=ta.post_id
        WHERE ta.tutor_id=? AND ta.assigned_at>? ORDER BY ta.post_id DESC LIMIT 20`, me.id, from),
      rows(env, `SELECT n.at,n.from_id,u.nickname FROM study_nudges n JOIN users u ON u.id=n.from_id
        WHERE n.to_id=? AND n.at>? AND COALESCE(u.deleted,0)=0 ORDER BY n.at DESC LIMIT 20`, me.id, from),
      rows(env, `SELECT s.since AS at,s.user_id,u.nickname FROM study_state s JOIN users u ON u.id=s.user_id
        WHERE s.state='study' AND s.since>? AND s.user_id<>? AND COALESCE(u.deleted,0)=0 AND s.user_id IN (
          SELECT b.user_id FROM study_group_members a JOIN study_group_members b ON b.group_id=a.group_id
          JOIN study_groups g ON g.id=a.group_id WHERE a.user_id=? AND g.auto_key IS NULL)
        ORDER BY s.since DESC LIMIT 10`, t - 6 * 3600, me.id, me.id),
    ]);
    const lists = [
      comments.map(r => ({ kind: 'comment', at: r.at, post_id: r.post_id, board: r.board, title: snip(r.title, 60), text: snip(r.body), who: r.nickname || '' })),
      replies.map(r => ({ kind: 'reply', at: r.at, post_id: r.post_id, board: r.board, title: snip(r.title, 60), text: snip(r.body), who: r.nickname || '' })),
      classes.map(r => ({ kind: r.assignment_id ? 'assignment' : 'class', at: r.at, class_id: r.class_id, title: snip(r.name, 60), text: snip(r.body) })),
      notices.map(r => ({ kind: 'notice', at: r.at, post_id: r.id, board: r.board, title: snip(r.title, 80) })),
      asked.map(r => ({ kind: 'tutor', at: r.at, post_id: r.post_id, lang: String(r.lang || ''), title: snip(r.title, 60) })),
      nudges.map(r => ({ kind: 'nudge', at: r.at, user_id: r.from_id, who: r.nickname || '' })),
      studying.map(r => ({ kind: 'study', at: r.at, user_id: r.user_id, who: r.nickname || '' })),
      achs.map(r => ({ kind: 'achievement', at: r.at, ach_id: String(r.ach_id || '').slice(0, 40), reward: ACH_REWARD / 10 })),
      ledger.map(r => ({ kind: 'token', at: r.at, delta: Math.round((Number(r.delta) || 0) * 10) / 10, reason: String(r.reason || '').slice(0, 24) })),
    ];
    const { items, unread } = mergeItems(lists, readAt, hidden, readRow?.cleared_at || 0);
    return { tokens: await tokensOf(env, me.id), unread, read_at: readAt, items };
  };
}
