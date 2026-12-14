/* 하늘 chat history kept with the account, so the app and the website show the same chats (ai-chat.js syncs them).
   One row per chat: its id (made by the device), when it last changed, and its messages as JSON — text only: the photo
   thumbnails stay on the device that took them (a «사진» count is kept). A deleted chat leaves a row with no messages
   (a tombstone) for 60 days so another device that still holds it drops it instead of sending it back.
   Routes (signed in):
     GET    /api/me/ai-chats          → {chats:[{id,at,messages}], deleted:[{id,at}]}
     POST   /api/me/ai-chats/<id>     {at, messages} → saved unless the account already holds a newer copy
     DELETE /api/me/ai-chats/<id>?at= → tombstone */
export const AI_CHAT_MAX = 40, AI_CHAT_TURNS = 20, AI_CHAT_BYTES = 120_000, AI_CHAT_TOMB_DAYS = 60;
export const AI_CHATS_SCHEMA = [
  `CREATE TABLE IF NOT EXISTS ai_chats (
     user_id INTEGER NOT NULL,
     id TEXT NOT NULL,
     at INTEGER NOT NULL,
     body TEXT,
     PRIMARY KEY (user_id, id))`,
  `CREATE INDEX IF NOT EXISTS ai_chats_user_at ON ai_chats(user_id, at)`,
];
const ready = new WeakSet();
export async function ensureAiChatsSchema(env) {
  if (ready.has(env.DB)) return;
  for (const sql of AI_CHATS_SCHEMA) await env.DB.prepare(sql).run();
  ready.add(env.DB);
}
export const aiChatsDeletion = (env, userId) => [env.DB.prepare('DELETE FROM ai_chats WHERE user_id=?').bind(userId)];

const ID = /^c[a-z0-9]{4,30}$/;
const str = (v, n) => (typeof v === 'string' ? v.slice(0, n) : '');
/* the messages as they are stored: role and text, an answer's sources and refs, and how many photos a question had */
export function cleanMessages(list) {
  if (!Array.isArray(list)) return null;
  const out = [];
  for (const m of list.slice(-AI_CHAT_TURNS)) {
    if (!m || (m.role !== 'user' && m.role !== 'assistant') || typeof m.content !== 'string') continue;
    const x = {role: m.role, content: str(m.content, 12000)};
    if (m.role === 'user' && Array.isArray(m.photos) && m.photos.length) x.photos = Math.min(3, m.photos.length);
    if (m.role === 'user' && Number.isInteger(m.photos) && m.photos > 0) x.photos = Math.min(3, m.photos);
    if (m.role === 'assistant') {
      if (Array.isArray(m.sources)) x.sources = m.sources.slice(0, 8).map(s => (s && typeof s === 'object' ? {title: str(s.title, 200), url: /^https:\/\//.test(s.url || '') || /^#\//.test(s.url || '') ? str(s.url, 500) : ''} : null)).filter(Boolean);
      if (Array.isArray(m.refs)) x.refs = m.refs.slice(0, 4).filter(r => r && typeof r === 'object' && JSON.stringify(r).length <= 2000);
    }
    out.push(x);
  }
  return out;
}

export function createAiChatsRouter({HttpError, needUser, limit, now}) {
  return async function aiChatsRoute(p, m, body, me, env, url) {
    if (p !== '/api/me/ai-chats' && !p.startsWith('/api/me/ai-chats/')) return undefined;
    needUser(me);
    await ensureAiChatsSchema(env);
    const t = now();
    if (p === '/api/me/ai-chats') {
      if (m !== 'GET') throw new HttpError(405, 'method_not_allowed');
      await env.DB.prepare('DELETE FROM ai_chats WHERE user_id=? AND body IS NULL AND at<?').bind(me.id, (t - AI_CHAT_TOMB_DAYS * 86400) * 1000).run();
      const rows = (await env.DB.prepare('SELECT id,at,body FROM ai_chats WHERE user_id=? ORDER BY at DESC LIMIT 200').bind(me.id).all()).results || [];
      const chats = [], deleted = [];
      for (const r of rows) {
        if (r.body == null) { deleted.push({id: r.id, at: r.at}); continue; }
        if (chats.length >= AI_CHAT_MAX) continue;
        try { chats.push({id: r.id, at: r.at, messages: JSON.parse(r.body)}); } catch {}
      }
      return {chats, deleted};
    }
    const id = p.slice('/api/me/ai-chats/'.length);
    if (!ID.test(id)) throw new HttpError(400, 'bad_id');
    await limit(env, 'aichats:' + me.id, 600, 3600);
    const nowMs = t * 1000;
    if (m === 'POST' || m === 'PUT') {
      const at = Number(body?.at);
      if (!Number.isFinite(at) || at <= 0) throw new HttpError(400, 'bad_at');
      const messages = cleanMessages(body?.messages);
      if (!messages || !messages.length) throw new HttpError(400, 'bad_messages');
      const text = JSON.stringify(messages);
      if (text.length > AI_CHAT_BYTES) throw new HttpError(413, 'too_large');
      const stamp = Math.min(Math.round(at), nowMs + 60_000);
      await env.DB.prepare(`INSERT INTO ai_chats(user_id,id,at,body) VALUES(?,?,?,?)
        ON CONFLICT(user_id,id) DO UPDATE SET at=excluded.at, body=excluded.body WHERE excluded.at>=ai_chats.at`).bind(me.id, id, stamp, text).run();
      /* only the newest AI_CHAT_MAX chats are kept */
      await env.DB.prepare(`DELETE FROM ai_chats WHERE user_id=? AND body IS NOT NULL AND id NOT IN
        (SELECT id FROM ai_chats WHERE user_id=? AND body IS NOT NULL ORDER BY at DESC LIMIT ${AI_CHAT_MAX})`).bind(me.id, me.id).run();
      const row = await env.DB.prepare('SELECT at,body FROM ai_chats WHERE user_id=? AND id=?').bind(me.id, id).first();
      return {ok: true, id, at: row?.at ?? stamp, kept: row?.body != null && row.at === stamp};
    }
    if (m === 'DELETE') {
      const asked = Number(url?.searchParams?.get('at'));
      const stamp = Number.isFinite(asked) && asked > 0 ? Math.min(Math.round(asked), nowMs + 60_000) : nowMs;
      await env.DB.prepare(`INSERT INTO ai_chats(user_id,id,at,body) VALUES(?,?,?,NULL)
        ON CONFLICT(user_id,id) DO UPDATE SET at=excluded.at, body=NULL WHERE excluded.at>=ai_chats.at`).bind(me.id, id, stamp).run();
      return {ok: true, id};
    }
    throw new HttpError(405, 'method_not_allowed');
  };
}
