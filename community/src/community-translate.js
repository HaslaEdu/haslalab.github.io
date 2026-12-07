/* Community auto-translation: every post and comment is written in the author's own language and read in the reader's.
   The server reads the text itself from the database (a caller names ids, not text), so this route can only translate
   what is already public on the boards. Each translation is cached for everyone in content_translations (learn-services.js)
   under a hash of the target language and the exact source text, so an edited post is translated again and an unchanged
   one never is. A new translation (one model call) counts against the reader's daily translation allowance; past it the
   original is returned (null) and the page shows the original. */
import { generate } from './ai-assistant.js';
import { ensureLearnSchema, keepsMath, TRANSLATE_MEMBER, TRANSLATE_GUEST } from './learn-services.js';

/* reading languages: the site's two plus the ones its readers most often bring (India, Vietnam, Indonesia, ...) */
export const READ_LANGS = Object.freeze({
  ko: 'Korean', en: 'English', vi: 'Vietnamese', hi: 'Hindi', id: 'Indonesian', th: 'Thai', zh: 'Simplified Chinese',
  ja: 'Japanese', es: 'Spanish', pt: 'Brazilian Portuguese', fr: 'French', de: 'German', ru: 'Russian', tr: 'Turkish',
  ar: 'Arabic', bn: 'Bengali', ta: 'Tamil', te: 'Telugu', mr: 'Marathi', ur: 'Urdu', fa: 'Persian', ms: 'Malay',
  fil: 'Filipino', uk: 'Ukrainian', pl: 'Polish', it: 'Italian', kk: 'Kazakh', mn: 'Mongolian', uz: 'Uzbek',
});
export const isReadLang = l => typeof l === 'string' && Object.prototype.hasOwnProperty.call(READ_LANGS, l);

/* the language a post is written in, guessed from its letters; the author's choice wins when it is a known code.
   Only used to skip translating text that is already in the reader's language. */
export function guessLang(text, fallback = 'en') {
  const s = String(text || '');
  const count = re => (s.match(re) || []).length;
  const scripts = [
    ['ko', count(/[가-힣]/g)], ['ja', count(/[぀-ヿ]/g) * 3], ['zh', count(/[一-鿿]/g)],
    ['hi', count(/[ऀ-ॿ]/g)], ['bn', count(/[ঀ-৿]/g)], ['ta', count(/[஀-௿]/g)],
    ['te', count(/[ఀ-౿]/g)], ['th', count(/[฀-๿]/g)], ['ar', count(/[؀-ۿ]/g)],
    ['ru', count(/[Ѐ-ӿ]/g)],
  ].sort((a, b) => b[1] - a[1]);
  if (scripts[0][1] >= 2) return scripts[0][0];
  if (/[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i.test(s)) return 'vi';
  return fallback;
}
export function postLang(requested, title, body) {
  /* a reading language other than Korean or English is the writer's own; otherwise the letters decide, and Latin
     letters with no other sign count as English (Korean is never written that way) */
  if (isReadLang(requested) && requested !== 'ko' && requested !== 'en') return guessLang(title + '\n' + body, requested);
  return guessLang(title + '\n' + body, 'en');
}

const LATIN = new Set(['en', 'vi', 'id', 'es', 'pt', 'fr', 'de', 'tr', 'ms', 'fil', 'pl', 'it', 'uz']);
const MAX_IDS = 40, MAX_BODY = 8000;
const SYSTEM = to => `Translate the user's text from a physics community post into ${READ_LANGS[to]}. Output only the translation.
Keep every LaTeX span ($...$, $$...$$, \\(...\\), \\[...\\]) exactly as it is, character for character. Keep code, links, numbers, units, names, line breaks and blank lines.
Keep the writer's tone (casual stays casual). Do not answer, explain, shorten or add anything. If it is already in ${READ_LANGS[to]}, output it unchanged.`;
const TITLES_SYSTEM = to => `Translate each title of a physics community post into ${READ_LANGS[to]}.
Reply with a JSON array of strings only, the same length and order as the input array. Keep LaTeX, numbers, names and units as they are.`;

async function hashOf(text) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(d)].slice(0, 16).map(b => b.toString(16).padStart(2, '0')).join('');
}
const ids = v => Array.isArray(v) ? [...new Set(v.filter(n => Number.isInteger(n) && n > 0))].slice(0, MAX_IDS) : [];

/* the translator: Gemini Flash-Lite when the server has its key (better at Hindi, Vietnamese, Tamil, ... than the
   small open model), else the site's own chat model on Workers AI. The model is a setting (COMMUNITY_TRANSLATE_MODEL). */
export async function translateWith(env, system, text, maxTokens) {
  /* Grok (xAI) when the model setting names it and the server has an xAI key; otherwise Gemini, then Workers AI */
  const model = env.COMMUNITY_TRANSLATE_MODEL || '';
  if (/^grok-/.test(model) && env.XAI_API_KEY) {
    try {
      const r = await fetch(env.XAI_BASE || 'https://api.x.ai/v1/chat/completions', {
        method: 'POST', signal: AbortSignal.timeout(25000), headers: {'Content-Type': 'application/json', Authorization: 'Bearer ' + env.XAI_API_KEY},
        body: JSON.stringify({model, temperature: 0.1, max_tokens: maxTokens, messages: [{role: 'system', content: system}, {role: 'user', content: text}]})});
      if (r.ok) { const out = ((await r.json()).choices?.[0]?.message?.content || '').trim(); if (out) return out; }
    } catch (e) { /* Gemini below */ }
  }
  if (env.GEMINI_API_KEY) {
    try {
      const model = /^gemini-/.test(env.COMMUNITY_TRANSLATE_MODEL || '') ? env.COMMUNITY_TRANSLATE_MODEL : 'gemini-3.1-flash-lite';
      const r = await fetch(`${env.GEMINI_BASE || 'https://generativelanguage.googleapis.com/v1beta/models'}/${model}:generateContent`, {
        method: 'POST', signal: AbortSignal.timeout(25000), headers: {'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY},
        body: JSON.stringify({systemInstruction: {parts: [{text: system}]}, contents: [{role: 'user', parts: [{text}]}],
          generationConfig: {temperature: 0.1, maxOutputTokens: maxTokens}})});
      if (r.ok) {
        const j = await r.json(), out = (j.candidates?.[0]?.content?.parts || []).map(x => x.text || '').join('').trim();
        if (out) return out;
      }
    } catch (e) { /* the Workers AI model below */ }
  }
  if (!env.AI) return '';
  return (await generate(env, 'CHAT', [{role: 'system', content: system}, {role: 'user', content: text}], maxTokens)).trim();
}
/* a sanity check on top of the math check: a translation is not wildly shorter or longer than its source */
export const plausible = (src, out) => { const a = [...src].length, b = [...out].length; return b >= Math.min(4, a) && b <= a * 6 + 40 && b >= a * 0.15; };

export function createCommunityTranslate({HttpError, limit, now, bad, clientIp}) {
  return async function communityTranslate(p, m, body, me, req, env) {
    if (p !== '/api/community/translate') return undefined;
    if (m !== 'POST') throw new HttpError(405, 'method');
    const to = isReadLang(body?.to) ? body.to : bad('bad_lang');
    const titleIds = ids(body.titles), postIds = ids(body.posts), commentIds = ids(body.comments);
    if (!titleIds.length && !postIds.length && !commentIds.length) return {to, titles: {}, posts: {}, comments: {}};
    if (postIds.length > 2 || commentIds.length > 30) bad('too_many');
    await ensureLearnSchema(env);
    await limit(env, 'trc-flood:' + (me ? me.id : clientIp(req)), 60, 60);
    const t = now();
    const q = (sql, list) => list.length ? env.DB.prepare(sql.replace('?*', list.map(() => '?').join(','))).bind(...list).all().then(r => r.results || []) : [];
    const [postRows, commentRows] = await Promise.all([
      q("SELECT id,lang,title,body FROM posts WHERE board NOT LIKE 'n-%' AND id IN (?*)", [...new Set([...titleIds, ...postIds])]),
      q("SELECT c.id,c.body,p.lang FROM comments c JOIN posts p ON p.id=c.post_id WHERE p.board NOT LIKE 'n-%' AND c.id IN (?*)", commentIds),
    ]);
    const byPost = new Map(postRows.map(r => [r.id, r]));
    /* each piece: where it goes, its text, and whether it is already in the reader's language */
    const pieces = [];
    const add = (slot, id, field, text, lang) => {
      const s = String(text || '').slice(0, MAX_BODY);
      /* Latin letters cannot be Korean, Hindi, ...: under such a post they count as English */
      if (!s.trim() || guessLang(s, LATIN.has(lang) ? lang : 'en') === to) return;
      pieces.push({slot, id, field, s});
    };
    for (const id of titleIds) { const r = byPost.get(id); if (r) add('titles', id, 'title', r.title, r.lang); }
    for (const id of postIds) { const r = byPost.get(id); if (r) { add('posts', id, 'title', r.title, r.lang); add('posts', id, 'body', r.body, r.lang); } }
    for (const r of commentRows) add('comments', r.id, 'body', r.body, r.lang);
    for (const x of pieces) x.h = await hashOf(to + '\n' + x.s);
    const found = new Map();
    for (const h of [...new Set(pieces.map(x => x.h))]) {
      const row = await env.DB.prepare('SELECT text FROM content_translations WHERE h=? AND lang=?').bind(h, to).first();
      if (row) found.set(h, row.text);
    }
    const store = (h, out) => { found.set(h, out); return env.DB.prepare('INSERT OR IGNORE INTO content_translations(h,lang,text,created_at) VALUES(?,?,?,?)').bind(h, to, out, t).run(); };
    const allowance = async n => {
      try { for (let i = 0; i < n; i++) await limit(env, me ? 'tr:m:' + me.id : 'tr:g:' + clientIp(req), me ? TRANSLATE_MEMBER : TRANSLATE_GUEST, 86400); return true; }
      catch (e) { if (e?.status === 429) return false; throw e; }
    };
    const missing = pieces.filter(x => !found.has(x.h));
    if (missing.length && (env.AI || env.GEMINI_API_KEY)) {
      /* the list's titles go in one model call; bodies and comments one call each */
      const titles = [...new Map(missing.filter(x => x.slot === 'titles').map(x => [x.h, x])).values()];
      if (titles.length && await allowance(1)) {
        try {
          const raw = await translateWith(env, TITLES_SYSTEM(to), JSON.stringify(titles.map(x => x.s)), 2000);
          const a = raw.indexOf('['), b = raw.lastIndexOf(']');
          const arr = a >= 0 && b > a ? JSON.parse(raw.slice(a, b + 1)) : null;
          if (Array.isArray(arr) && arr.length === titles.length)
            for (const [i, x] of titles.entries()) { const out = typeof arr[i] === 'string' ? arr[i].trim().slice(0, 300) : ''; if (out && keepsMath(x.s, out) && plausible(x.s, out)) await store(x.h, out); }
        } catch (e) { /* the originals are shown */ }
      }
      const rest = [...new Map(missing.filter(x => x.slot !== 'titles' && !found.has(x.h)).map(x => [x.h, x])).values()];
      for (const x of rest) {
        if (!await allowance(1)) break;
        let out = '';
        try { out = await translateWith(env, SYSTEM(to), x.s, x.field === 'title' ? 400 : 4000); } catch (e) { out = ''; }
        if (out && keepsMath(x.s, out) && plausible(x.s, out)) await store(x.h, out);
      }
    }
    const result = {to, titles: {}, posts: {}, comments: {}};
    for (const x of pieces) {
      const out = found.get(x.h); if (out == null) continue;
      if (x.slot === 'posts') (result.posts[x.id] ||= {})[x.field] = out;
      else result[x.slot][x.id] = out;
    }
    return result;
  };
}
