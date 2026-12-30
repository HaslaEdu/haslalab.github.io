/* Photo questions for tutors (the camera search's 질문하기 → 선생님·메달리스트). A tutor is a member with an active
   'teacher' entitlement (growth.js, verified teacher) or an approved olympiad medal (olympiad-badges.js: gold, silver
   or bronze). A question goes to a tutor who reads the asker's language: the post's language (posts.lang, any of the
   site's languages) against the tutor's languages: the one they read the site in (learner_profile.ui_lang) and the
   main language of their country (the same table as purpose.js on the site), English when neither is known.
   Among those, the one with the fewest questions in the last 7 days; ties at random.
   With nobody in that language the question waits in the language's open list, which every tutor of that language
   sees; a question nobody answered in a day goes to the open list too.
   Routes (signed in):
     POST /api/tutor/ask {post_id}  → {lang, tutor:{nickname}|null, tutors}   (the asker, once per Q&A post)
     GET  /api/tutor/queue          → {tutor:false} | {tutor:true, lang, langs, items:[{post_id,title,at,lang,mine,n_comments,answered}]}
   The tutor's inbox (inbox.js) shows the questions assigned to them. */
export const TUTOR_SCHEMA = [
  `CREATE TABLE IF NOT EXISTS tutor_assign (
     post_id INTEGER PRIMARY KEY,
     asker_id INTEGER NOT NULL,
     tutor_id INTEGER,
     lang TEXT NOT NULL,
     assigned_at INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS tutor_assign_tutor ON tutor_assign(tutor_id, assigned_at)`,
  `CREATE INDEX IF NOT EXISTS tutor_assign_lang ON tutor_assign(lang, assigned_at)`,
];
export const MEDALS = ['gold', 'silver', 'bronze'];
export const OPEN_AFTER = 86400, LOAD_DAYS = 7, QUEUE_MAX = 40, ASKS_PER_DAY = 20;
const ready = new WeakSet();
export async function ensureTutorSchema(env) {
  if (ready.has(env.DB)) return;
  for (const sql of TUTOR_SCHEMA) await env.DB.prepare(sql).run();
  ready.add(env.DB);
}
export const tutorDeletion = (env, userId) => [
  env.DB.prepare('DELETE FROM tutor_assign WHERE asker_id=?').bind(userId),
  env.DB.prepare('UPDATE tutor_assign SET tutor_id=NULL WHERE tutor_id=?').bind(userId),
];
/* a country's main language among the site's (purpose.js COUNTRY_LANG); English elsewhere */
export const COUNTRY_LANG = Object.freeze({KR:'ko',ES:'es',MX:'es',AR:'es',CO:'es',CL:'es',PE:'es',VE:'es',EC:'es',GT:'es',CU:'es',BO:'es',DO:'es',HN:'es',PY:'es',SV:'es',NI:'es',CR:'es',PA:'es',UY:'es',
  FR:'fr',BE:'fr',SN:'fr',CI:'fr',DE:'de',AT:'de',CH:'de',LI:'de',BR:'pt',PT:'pt',AO:'pt',MZ:'pt',RU:'ru',BY:'ru',KZ:'ru',KG:'ru',JP:'ja',CN:'zh',SG:'en',TW:'zh',HK:'zh',MO:'zh',
  VN:'vi',ID:'id',IN:'en',BD:'bn',SA:'ar',AE:'ar',EG:'ar',JO:'ar',QA:'ar',KW:'ar',BH:'ar',OM:'ar',MA:'ar',DZ:'ar',TN:'ar',IQ:'ar',LB:'ar',TH:'th'});
/* the languages a member reads: the site language they chose and their country's; English when neither is known */
export function readerLangs(row) {
  const out = new Set(), l = String(row?.ui_lang || '').toLowerCase().split('-')[0], c = String(row?.country || '').toUpperCase();
  if (l) out.add(l);
  if (c) out.add(COUNTRY_LANG[c] || 'en');
  if (!out.size) out.add('en');
  return [...out];
}
export const readerLang = row => readerLangs(row)[0];
/* the tutor to ask: same language, fewest recent questions, ties by the random number given (0 ≤ rnd < 1) */
export function pickTutor(tutors, lang, askerId, rnd = Math.random()) {
  const same = tutors.filter(x => x.id !== askerId && readerLangs(x).includes(lang));
  if (!same.length) return null;
  const least = Math.min(...same.map(x => x.load | 0));
  const tied = same.filter(x => (x.load | 0) === least);
  return tied[Math.min(tied.length - 1, Math.floor(rnd * tied.length))];
}

const missing = e => /no such (table|column)/i.test(String(e?.message || e));
async function all(env, sql, ...args) {
  try { return (await env.DB.prepare(sql).bind(...args).all()).results || []; }
  catch (e) { if (missing(e)) return null; throw e; }
}
/* every tutor with their reading language and recent load; the parts whose tables a database lacks are left out */
async function tutors(env, t) {
  const since = t - LOAD_DAYS * 86400, medals = MEDALS.map(() => '?').join(',');
  const teacher = `EXISTS(SELECT 1 FROM entitlements e WHERE e.user_id=u.id AND e.kind='teacher' AND e.starts_at<=? AND (e.ends_at IS NULL OR e.ends_at>?))`;
  const medal = `EXISTS(SELECT 1 FROM olympiad_badges b WHERE b.user_id=u.id AND b.status='approved' AND b.result IN (${medals}))`;
  const load = `(SELECT COUNT(*) FROM tutor_assign ta WHERE ta.tutor_id=u.id AND ta.assigned_at>?)`;
  const tries = [
    [`${teacher} OR ${medal}`, [t, t, ...MEDALS]],
    [teacher, [t, t]],
    [medal, MEDALS],
  ];
  for (const [where, args] of tries) {
    for (const lp of [true, false]) {
      const sql = `SELECT u.id,u.nickname,${lp ? 'lp.ui_lang,lp.country' : 'NULL AS ui_lang,NULL AS country'},${load} AS load
        FROM users u ${lp ? 'LEFT JOIN learner_profile lp ON lp.user_id=u.id' : ''} WHERE u.deleted=0 AND (${where}) LIMIT 2000`;
      const r = await all(env, sql, since, ...args);
      if (r) return r;
    }
  }
  return [];
}
export async function isTutor(env, userId, t) {
  return (await tutors(env, t)).find(x => x.id === userId) || null;
}

export function createTutorRouter({ HttpError, needUser, now, limit }) {
  const bad = c => { throw new HttpError(400, c); };
  return async function tutorRoute(p, m, body, me, env) {
    if (p !== '/api/tutor/ask' && p !== '/api/tutor/queue') return undefined;
    needUser(me);
    await ensureTutorSchema(env);
    const t = now();
    if (p === '/api/tutor/ask') {
      if (m !== 'POST') throw new HttpError(405, 'method_not_allowed');
      const id = Number(body?.post_id);
      if (!Number.isInteger(id) || id < 1) bad('bad_post');
      const post = await env.DB.prepare('SELECT id,user_id,board,lang FROM posts WHERE id=?').bind(id).first();
      if (!post) throw new HttpError(404, 'not_found');
      if (post.user_id !== me.id) throw new HttpError(403, 'forbidden');
      if (post.board !== 'qna') bad('bad_board');
      const lang = String(post.lang || 'ko');
      const list = await tutors(env, t), same = list.filter(x => x.id !== me.id && readerLangs(x).includes(lang)).length;
      const had = await env.DB.prepare('SELECT ta.tutor_id,u.nickname FROM tutor_assign ta LEFT JOIN users u ON u.id=ta.tutor_id WHERE ta.post_id=?').bind(id).first();
      if (had) return { lang, tutor: had.nickname ? { nickname: had.nickname } : null, tutors: same };
      await limit(env, 'tutor-ask:' + me.id, ASKS_PER_DAY, 86400);
      const who = pickTutor(list, lang, me.id);
      await env.DB.prepare('INSERT OR IGNORE INTO tutor_assign(post_id,asker_id,tutor_id,lang,assigned_at) VALUES(?,?,?,?,?)')
        .bind(id, me.id, who ? who.id : null, lang, t).run();
      return { lang, tutor: who ? { nickname: who.nickname } : null, tutors: same };
    }
    if (m !== 'GET') throw new HttpError(405, 'method_not_allowed');
    const mine = await isTutor(env, me.id, t);
    if (!mine) return { tutor: false };
    const langs = readerLangs(mine), marks = langs.map(() => '?').join(',');
    const items = await all(env, `SELECT ta.post_id,ta.assigned_at AS at,ta.tutor_id,ta.lang,p.title,p.n_comments,
        EXISTS(SELECT 1 FROM comments c WHERE c.post_id=p.id AND c.user_id=?) AS answered
      FROM tutor_assign ta JOIN posts p ON p.id=ta.post_id
      WHERE (ta.tutor_id=? OR (ta.lang IN (${marks}) AND (ta.tutor_id IS NULL OR ta.assigned_at<?))) AND ta.asker_id<>?
      ORDER BY (ta.tutor_id=?) DESC, (p.n_comments=0) DESC, ta.post_id DESC LIMIT ?`,
      me.id, me.id, ...langs, t - OPEN_AFTER, me.id, me.id, QUEUE_MAX) || [];
    return { tutor: true, lang: langs[0], langs, items: items.map(x => ({ post_id: x.post_id, title: String(x.title || '').slice(0, 100), at: x.at, lang: x.lang,
      mine: x.tutor_id === me.id, n_comments: x.n_comments | 0, answered: !!x.answered })) };
  };
}
