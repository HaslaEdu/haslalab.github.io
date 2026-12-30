/* The learner's country and daily goal: asked once at sign-up (or the first visit to Learn after it); the member can
   change them in Settings (arena.js, #/me/settings?section=learning) and the goal on the practice page. The page uses
   the goal as its daily target and the country for its default exams; the league ranking shows the country's flag.
   One small table, made at runtime one statement at a time; the users table is not altered. It also keeps the member's
   settings for the daily problems ("오늘의 문제 설정", practice-rating.js cleanDailyPrefs), added as a column at runtime. */
import { cleanDailyPrefs } from './practice-rating.js';

/* ISO 3166-1 alpha-2, every officially assigned code (the same list as learner-form.js in the site's root) */
export const COUNTRIES = Object.freeze(('AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ '
  + 'CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR '
  + 'GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP '
  + 'KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT '
  + 'MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW '
  + 'SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG '
  + 'UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW').split(' '));
const COUNTRY_SET = new Set(COUNTRIES);
/* any whole number of problems from 1 to 50; the page suggests 10 and offers 1, 5, 10, 20 and 30 as quick picks */
export const GOAL_MIN = 1, GOAL_MAX = 50, DEFAULT_GOAL = 10;
export const GOAL_PICKS = Object.freeze([1, 5, 10, 20, 30]);
export const isDailyGoal = g => Number.isInteger(g) && g >= GOAL_MIN && g <= GOAL_MAX;
export const LEARNER_SAVES_PER_DAY = 20, DAILY_PREFS_SAVES_PER_DAY = 60, PURPOSE_SAVES_PER_DAY = 30;
/* what the member uses the site for (purpose.js on the page): several may be chosen; the home page leads with them */
/* who the member is and what they study or teach (purpose.js on the site): one role, then any of the goals.
   The older 'prof' is read as 'teacher' (teachers and professors are one role now). */
export const PURPOSE_ROLES = Object.freeze(['student', 'teacher']);
export const PURPOSE_GOALS = Object.freeze(['olympiad', 'contest', 'ap', 'jee', 'univ', 'school']);
/* the subjects the member studies or teaches (the olympiad section's subjects): any of them, after the goals */
export const PURPOSE_SUBJECTS = Object.freeze(['phys', 'chem', 'bio', 'earth', 'astro', 'math', 'info', 'sci']);
export const PURPOSES = Object.freeze([...PURPOSE_ROLES, ...PURPOSE_GOALS, ...PURPOSE_SUBJECTS]);
export const cleanPurposes = v => {
  if (!Array.isArray(v) || v.length > 20 || !v.every(k => typeof k === 'string')) return null;
  const list = v.map(k => k === 'prof' ? 'teacher' : k), goals = PURPOSE_GOALS.filter(k => list.includes(k));
  const subjects = PURPOSE_SUBJECTS.filter(k => list.includes(k));
  const role = list.find(k => PURPOSE_ROLES.includes(k)) || (goals.length || subjects.length ? 'student' : null);
  return role ? [role, ...goals, ...subjects] : [];
};

export const LEARNER_SCHEMA = [
  `CREATE TABLE IF NOT EXISTS learner_profile (
     user_id INTEGER PRIMARY KEY,
     country TEXT,
     daily_goal INTEGER,
     updated_at INTEGER)`
];
const ready = new WeakSet();
export async function ensureLearnerSchema(env) {
  if (ready.has(env.DB)) return;
  for (const sql of LEARNER_SCHEMA) await env.DB.prepare(sql).run();
  const have = new Set(((await env.DB.prepare('PRAGMA table_info(learner_profile)').all()).results || []).map(c => c.name));
  for (const column of ['daily_prefs', 'purposes', 'role', 'school', 'school_public', 'ui_lang']) if (!have.has(column)) {
    try { await env.DB.prepare(`ALTER TABLE learner_profile ADD COLUMN ${column} ${column === 'school_public' ? 'INTEGER DEFAULT 0' : 'TEXT'}`).run(); }
    catch (e) { if (!/duplicate column/i.test(String(e?.message || e))) throw e; }
  }
  ready.add(env.DB);
}
const prefsOf = text => { try { return text ? cleanDailyPrefs(JSON.parse(text)) : null; } catch { return null; } };

/* who the member says they are (settings → profile): a role, and a school if they want; the school is shown on the public
   profile only when they say so. Self-declared, unlike the verified teacher grant (growth.js) that opens class tools. */
export const PROFILE_ROLES = Object.freeze(['student', 'teacher', 'professor']);
export function cleanIdentity(data, bad) {
  const role = data?.role == null || data.role === '' ? null : PROFILE_ROLES.includes(data.role) ? data.role : bad('bad_role');
  const raw = typeof data?.school === 'string' ? data.school.replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim() : '';
  if (raw.length > 60) bad('bad_school');
  return { role, school: raw || null, school_public: !!data?.school_public && !!raw };
}
/* the site's languages (site-i18n.js): the one the member reads in, kept with the account so the web and the app agree */
export const UI_LANGS = Object.freeze(['ko', 'en', 'es', 'fr', 'de', 'pt', 'ru', 'ja', 'zh', 'vi', 'id', 'hi', 'bn', 'ar', 'th']);
export const isCountry = c => typeof c === 'string' && COUNTRY_SET.has(c);
/* the two fields as the page sends them; anything else is refused with the field's own error code */
export function cleanLearner(body, bad) {
  if (!body || typeof body !== 'object') bad('bad_learner');
  const country = typeof body.country === 'string' ? body.country.trim().toUpperCase() : '';
  if (!isCountry(country)) bad('bad_country');
  const goal = typeof body.daily_goal === 'number' || (typeof body.daily_goal === 'string' && /^\d{1,2}$/.test(body.daily_goal)) ? Number(body.daily_goal) : NaN;
  if (!isDailyGoal(goal)) bad('bad_daily_goal');
  return { country, daily_goal: goal };
}

export async function listLearnerCountries(env, {query = '', before = 0} = {}) {
  await ensureLearnerSchema(env);
  const needle = String(query).trim().slice(0,64).toLowerCase();
  const cursor = Number.isSafeInteger(before) && before > 0 ? before : 0;
  const matches = needle ? ' AND (instr(lower(u.username),?)>0 OR instr(lower(u.nickname),?)>0 OR CAST(u.id AS TEXT)=?)' : '';
  const rows = (await env.DB.prepare(`SELECT u.id,u.username,u.nickname,l.country
    FROM users u LEFT JOIN learner_profile l ON l.user_id=u.id
    WHERE u.deleted=0${cursor ? ' AND u.id<?' : ''}${matches}
    ORDER BY u.id DESC LIMIT 51`).bind(...(cursor ? [cursor] : []), ...(needle ? [needle,needle,needle] : [])).all()).results || [];
  const users = rows.slice(0,50).map(row => ({...row,country:isCountry(row.country) ? row.country : null}));
  return {users,next:rows.length>50 ? users.at(-1).id : null};
}

export async function readLearner(env, userId) {
  await ensureLearnerSchema(env);
  const row = await env.DB.prepare('SELECT country,daily_goal,updated_at,daily_prefs,purposes,role,school,school_public,ui_lang FROM learner_profile WHERE user_id=?').bind(userId).first();
  const purposes = row?.purposes ? (() => { try { return cleanPurposes(JSON.parse(row.purposes)); } catch { return null; } })() : null;
  return row ? { country: row.country, daily_goal: row.daily_goal, updated_at: row.updated_at, daily_prefs: prefsOf(row.daily_prefs), purposes,
      role: PROFILE_ROLES.includes(row.role) ? row.role : null, school: row.school || null, school_public: !!row.school_public, ui_lang: UI_LANGS.includes(row.ui_lang) ? row.ui_lang : null }
    : { country: null, daily_goal: null, updated_at: null, daily_prefs: null, purposes: null, role: null, school: null, school_public: false, ui_lang: null };
}

/* account deletion (index.js DELETE /api/me) adds this to its batch */
export const learnerDeletion = (env, userId) => env.DB.prepare('DELETE FROM learner_profile WHERE user_id=?').bind(userId);

export function createLearnerRouter({ HttpError, needUser, limit, now, bad }) {
  return async function learnerRoute(p, m, body, me, req, env) {
    /* the daily problems' settings: their own call, so saving them never needs a country or a goal */
    if (p === '/api/me/learner/daily') {
      needUser(me);
      if (m !== 'PUT' && m !== 'POST') throw new HttpError(405, 'method_not_allowed');
      let data = body;
      if (m === 'PUT' && (!data || !Object.keys(data).length) && req?.json) data = await req.json().catch(() => null);
      const prefs = cleanDailyPrefs(data?.prefs);
      if (!prefs || JSON.stringify(prefs).length > 4000) bad('bad_daily_prefs');
      await limit(env, 'learner-daily:' + me.id, DAILY_PREFS_SAVES_PER_DAY, 86400);
      await ensureLearnerSchema(env);
      const t = now(), stored = { ...prefs, at: t };
      await env.DB.prepare('INSERT INTO learner_profile(user_id,daily_prefs,updated_at) VALUES(?,?,?) ON CONFLICT(user_id) DO UPDATE SET daily_prefs=excluded.daily_prefs')
        .bind(me.id, JSON.stringify(stored), t).run();
      return { daily_prefs: stored };
    }
    /* the purposes: their own call too, so a guest's choice can be saved after sign-up without a country or a goal */
    if (p === '/api/me/learner/purposes') {
      needUser(me);
      if (m !== 'PUT' && m !== 'POST') throw new HttpError(405, 'method_not_allowed');
      let data = body;
      if (m === 'PUT' && (!data || !Object.keys(data).length) && req?.json) data = await req.json().catch(() => null);
      const purposes = cleanPurposes(data?.purposes) || bad('bad_purposes');
      await limit(env, 'learner-purpose:' + me.id, PURPOSE_SAVES_PER_DAY, 86400);
      await ensureLearnerSchema(env);
      const t = now();
      await env.DB.prepare('INSERT INTO learner_profile(user_id,purposes,updated_at) VALUES(?,?,?) ON CONFLICT(user_id) DO UPDATE SET purposes=excluded.purposes')
        .bind(me.id, JSON.stringify(purposes), t).run();
      return { purposes };
    }
    /* role and school (optional): their own call, like the purposes */
    if (p === '/api/me/learner/identity') {
      needUser(me);
      if (m !== 'PUT' && m !== 'POST') throw new HttpError(405, 'method_not_allowed');
      let data = body;
      if (m === 'PUT' && (!data || !Object.keys(data).length) && req?.json) data = await req.json().catch(() => null);
      const id = cleanIdentity(data, bad);
      await limit(env, 'learner-identity:' + me.id, PURPOSE_SAVES_PER_DAY, 86400);
      await ensureLearnerSchema(env);
      const t = now();
      await env.DB.prepare('INSERT INTO learner_profile(user_id,role,school,school_public,updated_at) VALUES(?,?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET role=excluded.role,school=excluded.school,school_public=excluded.school_public')
        .bind(me.id, id.role, id.school, id.school_public ? 1 : 0, t).run();
      return id;
    }
    /* the language the member reads in (settings, or the first choice on a new device): kept with the account */
    if (p === '/api/me/learner/lang') {
      needUser(me);
      if (m !== 'PUT' && m !== 'POST') throw new HttpError(405, 'method_not_allowed');
      let data = body;
      if (m === 'PUT' && (!data || !Object.keys(data).length) && req?.json) data = await req.json().catch(() => null);
      const lang = typeof data?.lang === 'string' ? data.lang.trim().toLowerCase() : '';
      if (!UI_LANGS.includes(lang)) bad('bad_lang');
      await limit(env, 'learner-lang:' + me.id, PURPOSE_SAVES_PER_DAY, 86400);
      await ensureLearnerSchema(env);
      await env.DB.prepare('INSERT INTO learner_profile(user_id,ui_lang,updated_at) VALUES(?,?,?) ON CONFLICT(user_id) DO UPDATE SET ui_lang=excluded.ui_lang')
        .bind(me.id, lang, now()).run();
      return { ui_lang: lang };
    }
    /* the country alone: account information, asked once on the first visit and carried into the account at sign-up */
    if (p === '/api/me/learner/country') {
      needUser(me);
      if (m !== 'PUT' && m !== 'POST') throw new HttpError(405, 'method_not_allowed');
      let data = body;
      if (m === 'PUT' && (!data || !Object.keys(data).length) && req?.json) data = await req.json().catch(() => null);
      const country = typeof data?.country === 'string' ? data.country.trim().toUpperCase() : '';
      if (!isCountry(country)) bad('bad_country');
      await limit(env, 'learner:' + me.id, LEARNER_SAVES_PER_DAY, 86400);
      await ensureLearnerSchema(env);
      const t = now();
      await env.DB.prepare('INSERT INTO learner_profile(user_id,country,updated_at) VALUES(?,?,?) ON CONFLICT(user_id) DO UPDATE SET country=excluded.country,updated_at=excluded.updated_at')
        .bind(me.id, country, t).run();
      return { country, updated_at: t };
    }
    if (p !== '/api/me/learner') return undefined;
    needUser(me);
    if (m === 'GET') return readLearner(env, me.id);
    if (m === 'PUT' || m === 'POST') {
      /* index.js parses POST and PATCH bodies only; a PUT is read here */
      let data = body;
      if (m === 'PUT' && (!data || !Object.keys(data).length) && req?.json) data = await req.json().catch(() => null);
      const clean = cleanLearner(data, bad);
      await limit(env, 'learner:' + me.id, LEARNER_SAVES_PER_DAY, 86400);
      await ensureLearnerSchema(env);
      const t = now();
      await env.DB.prepare('INSERT INTO learner_profile(user_id,country,daily_goal,updated_at) VALUES(?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET country=excluded.country,daily_goal=excluded.daily_goal,updated_at=excluded.updated_at')
        .bind(me.id, clean.country, clean.daily_goal, t).run();
      return { ...clean, updated_at: t };
    }
    throw new HttpError(405, 'method_not_allowed');
  };
}
