/* Learn section services on the member's account:
   - the AI tutor beside a practice problem (hint first, never the answer before the learner has tried), a few free
     questions a day per member and more with a plan;
   - the member's plan (GET /api/learn/plan): what the page shows — ads or not, tutor questions left today;
   - translation of problem text into the learner's language, cached for everyone, with LaTeX kept as it is.
   Plans live in `entitlements` (one row per grant: a payment, a school, an admin). Nothing here charges anyone; a
   payment provider's webhook or an admin adds the row. */
import { generate } from './ai-assistant.js';
import { legacyJoinGate, ensureGroupSchema, canInvite } from './workshop-group-gate.js';
import { meetApis, meetAuthorizeUrl, meetReturn, meetBack, meetPlain, createProviderMeeting, randomToken, sha256, MEET_PROVIDERS, MEET_STATE_TTL, MEET_CALLBACK } from './class-live.js';

export const LEARN_SCHEMA = [
  `CREATE TABLE IF NOT EXISTS entitlements (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     user_id INTEGER NOT NULL,
     kind TEXT NOT NULL,
     starts_at INTEGER NOT NULL,
     ends_at INTEGER,
     source TEXT NOT NULL,
     ref TEXT,
     created_at INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS entitlements_user ON entitlements(user_id, kind)`,
  `CREATE TABLE IF NOT EXISTS ai_usage_daily (
     user_id INTEGER NOT NULL,
     day TEXT NOT NULL,
     kind TEXT NOT NULL,
     n INTEGER NOT NULL DEFAULT 0,
     PRIMARY KEY (user_id, day, kind))`,
  `CREATE TABLE IF NOT EXISTS classes (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     teacher_id INTEGER NOT NULL,
     name TEXT NOT NULL,
     code TEXT NOT NULL UNIQUE,
     created_at INTEGER NOT NULL,
     closed_at INTEGER)`,
  `CREATE INDEX IF NOT EXISTS classes_teacher ON classes(teacher_id)`,
  `CREATE TABLE IF NOT EXISTS class_members (
     class_id INTEGER NOT NULL,
     user_id INTEGER NOT NULL,
     joined_at INTEGER NOT NULL,
     PRIMARY KEY (class_id, user_id))`,
  `CREATE INDEX IF NOT EXISTS class_members_user ON class_members(user_id)`,
  `CREATE TABLE IF NOT EXISTS class_assignments (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     class_id INTEGER NOT NULL,
     title TEXT NOT NULL,
     items TEXT NOT NULL,
     due_at INTEGER,
     created_at INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS class_assignments_class ON class_assignments(class_id)`,
  /* the class stream (as in Google Classroom): the teacher's announcements, and the note of each assignment */
  `CREATE TABLE IF NOT EXISTS class_posts (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     class_id INTEGER NOT NULL,
     author_id INTEGER NOT NULL,
     body TEXT NOT NULL,
     assignment_id INTEGER,
     created_at INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS class_posts_class ON class_posts(class_id, id)`,
  /* the stream's class comments (members and the teacher) and each member's "turned in" mark on an assignment */
  `CREATE TABLE IF NOT EXISTS class_post_comments (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     class_id INTEGER NOT NULL,
     post_id INTEGER NOT NULL,
     user_id INTEGER NOT NULL,
     body TEXT NOT NULL,
     created_at INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS class_post_comments_post ON class_post_comments(class_id, post_id, id)`,
  `CREATE TABLE IF NOT EXISTS class_turnins (
     assignment_id INTEGER NOT NULL,
     user_id INTEGER NOT NULL,
     at INTEGER NOT NULL,
     PRIMARY KEY (assignment_id, user_id))`,
  /* a class's (or a club's: a Workshop group is a class) online meetings and lesson slots, held on Zoom, Google Meet,
     Teams or Webex: the teacher pastes the meeting link; a slot with seats is booked by members. kind 'coaching' is kept
     for HaslaLab's own coaching sessions later (a coach as host, the same booking) and is not offered yet. */
  `CREATE TABLE IF NOT EXISTS class_meetings (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     class_id INTEGER NOT NULL,
     kind TEXT NOT NULL,
     title TEXT NOT NULL,
     provider TEXT NOT NULL,
     url TEXT NOT NULL,
     starts_at INTEGER NOT NULL,
     minutes INTEGER NOT NULL,
     seats INTEGER,
     note TEXT,
     created_by INTEGER NOT NULL,
     created_at INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS class_meetings_class ON class_meetings(class_id, starts_at)`,
  `CREATE TABLE IF NOT EXISTS class_meeting_bookings (
     meeting_id INTEGER NOT NULL,
     user_id INTEGER NOT NULL,
     booked_at INTEGER NOT NULL,
     PRIMARY KEY (meeting_id, user_id))`,
  /* 귓속말: a member's private thread with the class's teacher or club leader (the owner when it was started); only
     those two read it. read_at is set when the other one opens the thread. */
  `CREATE TABLE IF NOT EXISTS class_whispers (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     class_id INTEGER NOT NULL,
     member_id INTEGER NOT NULL,
     leader_id INTEGER NOT NULL,
     from_id INTEGER NOT NULL,
     body TEXT NOT NULL,
     created_at INTEGER NOT NULL,
     read_at INTEGER)`,
  `CREATE INDEX IF NOT EXISTS class_whispers_thread ON class_whispers(class_id, leader_id, member_id, id)`,
  `CREATE INDEX IF NOT EXISTS class_whispers_member ON class_whispers(member_id)`,
  /* a meeting made through the Google Calendar or Zoom API, between /live/start and /live/finish (class-live.js) */
  `CREATE TABLE IF NOT EXISTS class_meet_states (
     state_hash TEXT PRIMARY KEY,
     user_id INTEGER NOT NULL,
     class_id INTEGER NOT NULL,
     provider TEXT NOT NULL,
     verifier TEXT NOT NULL,
     title TEXT NOT NULL,
     starts_at INTEGER,
     minutes INTEGER NOT NULL,
     return_to TEXT NOT NULL,
     created_at INTEGER NOT NULL)`,
  /* extra AI uses on top of the day's free ones (an invite reward, growth.js): spent only after the day's are used up */
  `CREATE TABLE IF NOT EXISTS ai_bonus (
     user_id INTEGER NOT NULL,
     kind TEXT NOT NULL,
     n INTEGER NOT NULL DEFAULT 0,
     PRIMARY KEY (user_id, kind))`,
  `CREATE TABLE IF NOT EXISTS content_translations (
     h TEXT NOT NULL,
     lang TEXT NOT NULL,
     text TEXT NOT NULL,
     created_at INTEGER NOT NULL,
     PRIMARY KEY (h, lang))`
];
/* the reader's languages (site-i18n.js has the same list): the site is written in Korean and English, and problem text
   is translated into the others by the cached AI translation below */
export const LANGS = ['ko', 'en', 'es', 'fr', 'de', 'pt', 'ru', 'ja', 'zh', 'vi', 'id', 'hi', 'bn', 'ar', 'th'];
export const LANG_NAMES = {ko: 'Korean', en: 'English', es: 'Spanish', fr: 'French', de: 'German', pt: 'Brazilian Portuguese', ru: 'Russian',
  ja: 'Japanese', zh: 'Simplified Chinese', vi: 'Vietnamese', id: 'Indonesian', hi: 'Hindi', bn: 'Bengali', ar: 'Arabic', th: 'Thai'};
/* free tutor questions a day; a plan's ceiling only guards against a stolen session */
export const TUTOR_FREE = 5, TUTOR_PLUS = 100, TUTOR_SCHOOL = 20;
/* photo gradings of written answers a day (practice-grade.js): a few free, more with any plan */
export const GRADE_FREE = 10, GRADE_PLAN = 60;
/* photo searches a day (problem-bank-ocr.js, scan-samples.js): each is one paid reading */
export const PHOTO_FREE = 7, PHOTO_PLUS = 50;
/* Plus passes on sale (index.js shop, plus.js): paid once for so many days, never charged again by itself */
export const PLUS_PASSES = [{id: 'plus30', kind: 'plus', days: 30, krw: 4900}];
const PLAN_KINDS = ['plus', 'teacher', 'school_seat'];
const MAX_TRANSLATE = 12, MAX_SOURCE = 6000;
/* new translations (model calls) a day: a member, a guest's address */
export const TRANSLATE_MEMBER = 1200, TRANSLATE_GUEST = 240;
/* problem variants for teachers (teach.html): a few runs a day free, more with a teacher or school plan; each run makes
   up to VARIANT_MAX problems */
export const VARIANT_FREE = 3, VARIANT_PLAN = 40, VARIANT_MAX = 5;
/* classes: free for every teacher up to FREE_CLASSES classes of FREE_SEATS students; a teacher or school plan lifts both */
export const FREE_CLASSES = 1, FREE_SEATS = 30, PLAN_CLASSES = 30, PLAN_SEATS = 200;
/* what a post or an assignment may carry: Workshop work by its share id (a problem, a figure, a simulation or a
   computational problem, opened at #/workshop/share/<id>) or an https link; at most eight, titles kept short */
export const ATTACH_KINDS = ['problem', 'figure', 'sim', 'code', 'set', 'link'];
export function cleanAttach(list, bad) {
  if (list == null) return [];
  if (!Array.isArray(list) || list.length > 8) bad('bad_attach');
  return list.map(a => {
    const kind = ATTACH_KINDS.includes(a?.kind) ? a.kind : bad('bad_attach');
    const title = String(a?.title || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 80);
    if (kind === 'link') {
      let u; try { u = new URL(String(a.url || '')); } catch { bad('bad_attach'); }
      if (u.protocol !== 'https:' || u.username || u.password || u.href.length > 500) bad('bad_attach');
      return {kind, url: u.href, title: title || u.hostname};
    }
    const id = Number(a?.id);
    if (!Number.isInteger(id) || id <= 0 || id > 1e12) bad('bad_attach');
    return {kind, id, title};
  });
}
const jsonOr = (v, d) => { try { return v ? JSON.parse(v) : d; } catch { return d; } };
const ITEM_ID = /^[a-z0-9]+-[a-z0-9-]{1,40}$/, CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const newCode = () => [...crypto.getRandomValues(new Uint8Array(6))].map(b => CODE_CHARS[b % CODE_CHARS.length]).join('');

const ready = new WeakSet();
export async function ensureLearnSchema(env) {
  if (ready.has(env.DB)) return;
  /* one statement at a time: an index is prepared only after its table exists */
  for (const sql of LEARN_SCHEMA) await env.DB.prepare(sql).run();
  /* attachments on a post, an assignment's Workshop materials and a post's live meeting: added to older tables */
  for (const [table, column, type] of [['class_posts', 'attach', 'TEXT'], ['class_assignments', 'materials', 'TEXT'], ['class_posts', 'meeting_id', 'INTEGER']]) {
    const have = ((await env.DB.prepare(`PRAGMA table_info(${table})`).all()).results || []).map(c => c.name);
    if (!have.includes(column)) {
      try { await env.DB.prepare(`ALTER TABLE ${table} ADD COLUMN ${column} ${type}`).run(); }
      catch (e) { if (!/duplicate column/i.test(String(e?.message || e))) throw e; }
    }
  }
  ready.add(env.DB);
}
/* the learner's day in UTC: one boundary for everyone, wherever they are */
export const utcDay = (sec = Date.now() / 1000) => new Date(sec * 1000).toISOString().slice(0, 10);

export async function planOf(env, userId, t) {
  const rows = (await env.DB.prepare(`SELECT kind FROM entitlements WHERE user_id=? AND starts_at<=? AND (ends_at IS NULL OR ends_at>?)`)
    .bind(userId, t, t).all()).results || [];
  const kinds = new Set(rows.map(r => r.kind).filter(k => PLAN_KINDS.includes(k)));
  const plan = kinds.has('plus') ? 'plus' : kinds.has('school_seat') ? 'school' : kinds.has('teacher') ? 'teacher' : 'free';
  return {plan, kinds: [...kinds], ads: plan === 'free', tutorLimit: plan === 'plus' ? TUTOR_PLUS : plan === 'free' ? TUTOR_FREE : TUTOR_SCHOOL};
}
/* photo searches a day for this member; if the plan cannot be read, the free number */
export async function photoDaily(env, userId, t) {
  try { await ensureLearnSchema(env); return (await planOf(env, userId, t)).plan === 'plus' ? PHOTO_PLUS : PHOTO_FREE; } catch (e) { return PHOTO_FREE; }
}
/* a paid pass, added once per order: it starts now, or when the Plus the member already has ends */
export async function grantPass(env, order, t) {
  const pass = PLUS_PASSES.find(x => x.id === order.pack); if (!pass) return false;
  await ensureLearnSchema(env);
  await env.DB.batch([
    env.DB.prepare(`INSERT INTO entitlements(user_id,kind,starts_at,ends_at,source,ref,created_at)
      SELECT o.user_id,?1,s.at,s.at+?2,'purchase',o.order_id,?3 FROM pay_orders o,
        (SELECT MAX(?3,COALESCE((SELECT MAX(ends_at) FROM entitlements WHERE user_id=?4 AND kind=?1),0)) AS at) s
      WHERE o.order_id=?5 AND o.status='done' AND o.credited=0`).bind(pass.kind, pass.days * 86400, t, order.user_id, order.order_id),
    env.DB.prepare("UPDATE pay_orders SET credited=1 WHERE order_id=? AND status='done' AND credited=0").bind(order.order_id),
  ]);
  return true;
}
/* a refunded pass ends now; one that had not started never does */
export async function revokePass(env, order, t) {
  await ensureLearnSchema(env);
  await env.DB.batch([
    env.DB.prepare("UPDATE entitlements SET starts_at=MIN(starts_at,?1),ends_at=?1 WHERE user_id=?2 AND source='purchase' AND ref=?3 AND ends_at>?1").bind(t, order.user_id, order.order_id),
    env.DB.prepare("UPDATE pay_orders SET status='canceled',canceled_at=? WHERE order_id=? AND status='done'").bind(t, order.order_id),
  ]);
}
async function usedToday(env, userId, kind, day) {
  const row = await env.DB.prepare('SELECT n FROM ai_usage_daily WHERE user_id=? AND day=? AND kind=?').bind(userId, day, kind).first();
  return row ? row.n : 0;
}
/* counts the question only if it is still under the day's limit, in one statement, so two tabs cannot both pass */
export async function takeOne(env, userId, kind, day, max) {
  const row = await env.DB.prepare(`INSERT INTO ai_usage_daily(user_id,day,kind,n) VALUES(?,?,?,1)
    ON CONFLICT(user_id,day,kind) DO UPDATE SET n=n+1 WHERE ai_usage_daily.n<? RETURNING n`).bind(userId, day, kind, max).first();
  return row ? row.n : null;
}
export async function giveBack(env, userId, kind, day) {
  await env.DB.prepare('UPDATE ai_usage_daily SET n=MAX(0,n-1) WHERE user_id=? AND day=? AND kind=?').bind(userId, day, kind).run();
}
/* bonus uses (ai_bonus): added by an invite reward, taken one at a time in one statement, given back on a failure */
export async function addBonus(env, userId, kind, n) {
  await env.DB.prepare('INSERT INTO ai_bonus(user_id,kind,n) VALUES(?,?,?) ON CONFLICT(user_id,kind) DO UPDATE SET n=ai_bonus.n+excluded.n').bind(userId, kind, n).run();
}
export async function bonusLeft(env, userId, kind) {
  return (await env.DB.prepare('SELECT n FROM ai_bonus WHERE user_id=? AND kind=?').bind(userId, kind).first())?.n || 0;
}
export async function takeBonus(env, userId, kind) {
  const row = await env.DB.prepare('UPDATE ai_bonus SET n=n-1 WHERE user_id=? AND kind=? AND n>0 RETURNING n').bind(userId, kind).first();
  return row ? row.n : null;
}
/* one use of the day's quota, or else one bonus use: {used, bonus} or null when both are spent */
export async function takeQuota(env, userId, kind, day, max) {
  const used = await takeOne(env, userId, kind, day, max);
  if (used != null) return {used, bonus: false};
  return (await takeBonus(env, userId, kind)) == null ? null : {used: max, bonus: true};
}
export async function giveQuotaBack(env, userId, kind, day, took) {
  if (took?.bonus) await addBonus(env, userId, kind, 1);
  else await giveBack(env, userId, kind, day);
}

const clip = (s, n) => String(s ?? '').slice(0, n);
export function tutorMessages({problem, choices, attempt, solved, hintsSeen, question, lang, history}) {
  const language = LANG_NAMES[lang] || 'English';
  const system = `You are HaslaLab's physics tutor beside one practice problem. Reply in ${language}, in at most 150 words, with math as $...$ (KaTeX).
Teach, do not just answer: find what the learner is missing, ask one guiding question or give one next step.
${solved ? 'The learner has already answered this problem, so you may walk through the full solution if they ask.' : 'The learner has NOT finished this problem: never state the final numerical answer or the correct choice, even if asked; give the next step instead.'}
Stay on this problem and on physics. If the problem statement itself looks wrong, say so plainly.`;
  const ctx = `Problem:\n${clip(problem, 4000)}${choices?.length ? '\nChoices:\n' + choices.map((c, i) => `(${String.fromCharCode(65 + i)}) ${clip(c, 300)}`).join('\n') : ''}`
    + `${attempt ? `\nLearner's attempt: ${clip(attempt, 300)}` : ''}\nHints already shown: ${Math.max(0, Math.min(5, hintsSeen | 0))}`;
  const past = (Array.isArray(history) ? history : []).slice(-6)
    .filter(m => (m?.role === 'user' || m?.role === 'assistant') && typeof m.content === 'string')
    .map(m => ({role: m.role, content: clip(m.content, 1500)}));
  return [{role: 'system', content: system}, {role: 'user', content: ctx}, {role: 'assistant', content: 'Understood. What would you like help with?'}, ...past,
    {role: 'user', content: clip(question, 1500)}];
}

export const TRANSLATE_SYSTEM = to => `Translate the user's physics text into ${LANG_NAMES[to]}. Output only the translation.
Keep every LaTeX span ($...$, $$...$$, \\(...\\), \\[...\\]) exactly as it is, character for character. Keep numbers, units, variable names, line breaks and blank lines.
Do not solve, explain, shorten or add anything.`;
async function hashOf(text) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(d)].slice(0, 16).map(b => b.toString(16).padStart(2, '0')).join('');
}
/* a translation must keep the math: the same $-spans in the same order, or it is not stored */
export function mathSpans(text) { return (String(text).match(/\$\$[\s\S]+?\$\$|\$[^$\n]+?\$/g) || []); }
export function keepsMath(src, out) {
  const a = mathSpans(src), b = mathSpans(out);
  return a.length === b.length && a.every((s, i) => s === b[i]);
}

/* A teacher's variant request: the model writes new problems from one source problem and states, for each, an
   arithmetic expression that computes the answer from the numbers in the problem (`calc`). The page evaluates `calc`
   with its own parser (math-input.js) and a second, independent solve (`check`) must agree before a variant is marked
   as checked. Nothing here is trusted as correct; the teacher sees which checks passed. */
export const VARIANT_MODES = ['numbers', 'context', 'new'], VARIANT_LEVELS = ['easier', 'same', 'harder'], VARIANT_FORMATS = ['free', 'mc'];
export function variantMessages({source, n, mode, level, format, lang}) {
  const language = LANG_NAMES[lang] || 'English';
  const how = {numbers: 'Keep the situation and the question; change only the given numbers (choose values that give a clean but not trivial answer).',
    context: 'Keep the physics and the solution method; change the situation, the objects and the numbers.',
    new: 'Test the same idea with a different kind of question (for example ask for a different quantity, or reverse the question).'}[mode];
  const lv = {easier: 'Make it a little easier than the source.', same: 'Keep the same difficulty.', harder: 'Make it a little harder: one more step, but the same topic.'}[level];
  const system = `You write physics problems for a teacher's test, in ${language}. Math in LaTeX as $...$; units upright with \\mathrm{}.
${how} ${lv}
Write ${n} problem(s). Each must be self-contained, solvable with the data given, and have one numerical answer (or one formula answer if the source asks for a formula).
Reply with JSON only, no prose and no code fence:
{"variants":[{"q":"problem text","answer":"the answer as a plain number or a formula in ASCII, e.g. 4.9 or sqrt(2*g*h)","unit":"SI unit of the answer, ASCII, or empty",
"calc":"an arithmetic expression with the problem's numbers that evaluates to the answer, ASCII: + - * / ^ sqrt sin cos tan exp ln pi (angles in radians), e.g. sqrt(2*9.8*1.5)",
"sol":"a short worked solution, 2-6 sentences, with LaTeX"${format === 'mc' ? `,
"choices":["4 or 5 choice texts, one of them the answer; build each wrong choice from a real mistake (sign, missing factor 2, wrong unit conversion, using the wrong formula)"],"correct":0,"why":["one short line per wrong choice: the mistake it comes from"]` : ''}}]}`;
  const src = `Source problem:\n${clip(source.q, 4000)}${source.choices?.length ? '\nChoices: ' + source.choices.map((c, i) => `(${i + 1}) ${clip(c, 300)}`).join(' ') : ''}`
    + `${source.answer ? '\nSource answer: ' + clip(source.answer, 300) : ''}${source.sol ? '\nSource solution: ' + clip(source.sol, 2000) : ''}`;
  return [{role: 'system', content: system}, {role: 'user', content: src}];
}
export function checkMessages(q, lang) {
  return [{role: 'system', content: `Solve the physics problem. Reply with JSON only: {"answer":"the final answer as a plain number (SI units) or an ASCII formula"}. ${lang === 'ko' ? 'The problem is in Korean.' : ''}`},
    {role: 'user', content: clip(q, 4000)}];
}
export function parseJson(text) {
  const s = String(text || '').replace(/^```(?:json)?\s*|\s*```$/g, '').trim();
  const a = s.indexOf('{'), b = s.lastIndexOf('}');
  if (a < 0 || b <= a) return null;
  try { return JSON.parse(s.slice(a, b + 1)); } catch { return null; }
}
const str = (v, n) => typeof v === 'string' ? v.slice(0, n) : '';
export function cleanVariant(v, format) {
  if (!v || typeof v !== 'object') return null;
  const out = {q: str(v.q, 4000).trim(), answer: str(v.answer, 200).trim(), unit: str(v.unit, 24).trim(), calc: str(v.calc, 400).trim(), sol: str(v.sol, 3000).trim()};
  if (!out.q || !out.answer) return null;
  if (format === 'mc') {
    const ch = Array.isArray(v.choices) ? v.choices.filter(c => typeof c === 'string' && c.trim()).slice(0, 5).map(c => c.slice(0, 400)) : [];
    const k = Number.isInteger(v.correct) && v.correct >= 0 && v.correct < ch.length ? v.correct : -1;
    if (ch.length < 3 || k < 0) return null;
    out.choices = ch; out.correct = k; out.why = Array.isArray(v.why) ? v.why.filter(w => typeof w === 'string').slice(0, 5).map(w => w.slice(0, 300)) : [];
  }
  return out;
}

/* a meeting link: https on a known video service only (no other address goes out to a class) */
const MEETING_HOSTS = [[/^(?:[a-z0-9-]+\.)*zoom\.us$/, 'zoom'], [/^meet\.google\.com$/, 'meet'], [/^teams\.(?:microsoft|live)\.com$/, 'teams'], [/^(?:[a-z0-9-]+\.)*webex\.com$/, 'webex']];
export const MEETING_KINDS = Object.freeze(['meeting', 'lesson']);
export function meetingLink(value) {
  let u; try { u = new URL(String(value || '').trim()); } catch (e) { return null; }
  if (u.protocol !== 'https:' || u.username || u.password || u.port) return null;
  const hit = MEETING_HOSTS.find(([re]) => re.test(u.hostname.toLowerCase()));
  return hit && u.href.length <= 500 ? {url: u.href, provider: hit[1]} : null;
}
import { tokensOf } from './lab-tokens.js';
export const WHISPER_MAX = 1000;
/* the unread whispers of a member in a class: the leader's from every member, a member's from the leader */
const unreadSql = `(SELECT COUNT(*) FROM class_whispers w WHERE w.class_id=c.id AND w.from_id<>?1 AND w.read_at IS NULL
  AND ((c.teacher_id=?1 AND w.leader_id=?1) OR (c.teacher_id<>?1 AND w.member_id=?1 AND w.leader_id=c.teacher_id)))`;
export function createLearnRouter({HttpError, needUser, limit, now, bad, clientIp, fetchImpl = null}) {
  return async function learnRoute(p, m, body, me, req, env) {
    if (!p.startsWith('/api/learn/')) return undefined;
    await ensureLearnSchema(env);
    const t = now();
    /* Google or Zoom sends the browser back here (no bearer): the state and code go on to the class page */
    if (p.startsWith(MEET_CALLBACK) && m === 'GET') return meetCallback(p.slice(MEET_CALLBACK.length), req, env, t);
    if (p === '/api/learn/plan' && m === 'GET') {
      if (!me) return {plan: 'guest', ads: true, tutorLimit: 0, tutorLeft: 0, gradeLeft: 0};
      const plan = await planOf(env, me.id, t);
      const vmax = plan.plan === 'free' ? VARIANT_FREE : VARIANT_PLAN;
      return {...plan, tutorLeft: Math.max(0, plan.tutorLimit - await usedToday(env, me.id, 'tutor', utcDay(t))),
        variantLeft: Math.max(0, vmax - await usedToday(env, me.id, 'variant', utcDay(t))),
        /* a written-answer grading costs a tenth of a token (practice-grade.js GRADE_COST): how many the balance pays for */
        gradeLeft: Math.floor(await tokensOf(env, me.id) * 10 + 1e-9), tokens: await tokensOf(env, me.id),
        gradeBonus: await bonusLeft(env, me.id, 'grade')};
    }
    if (p === '/api/learn/tutor' && m === 'POST') {
      needUser(me);
      if (!env.AI) throw new HttpError(503, 'ai_unavailable');
      if (!body || typeof body.problem !== 'string' || !body.problem.trim() || typeof body.question !== 'string' || !body.question.trim()) bad('bad_tutor');
      await limit(env, 'tutor-flood:' + me.id, 10, 60);
      const plan = await planOf(env, me.id, t), day = utcDay(t);
      const n = await takeOne(env, me.id, 'tutor', day, plan.tutorLimit);
      if (n == null) throw new HttpError(429, 'tutor_limit');
      const lang = LANGS.includes(body.lang) ? body.lang : 'en';
      let answer = '';
      try {
        answer = await generate(env, 'CHAT', tutorMessages({...body, lang, choices: Array.isArray(body.choices) ? body.choices.slice(0, 6) : []}), 700);
      } catch (e) { await giveBack(env, me.id, 'tutor', day); throw new HttpError(503, 'ai_failed'); }
      if (!answer) { await giveBack(env, me.id, 'tutor', day); throw new HttpError(503, 'ai_failed'); }
      return {answer, tutorLeft: Math.max(0, plan.tutorLimit - n), plan: plan.plan};
    }
    if (p === '/api/learn/translate' && m === 'POST') {
      const to = LANGS.includes(body?.to) ? body.to : bad('bad_lang');
      const texts = Array.isArray(body?.texts) ? body.texts : bad('bad_texts');
      if (!texts.length || texts.length > MAX_TRANSLATE || texts.some(s => typeof s !== 'string' || s.length > MAX_SOURCE)) bad('bad_texts');
      const hashes = await Promise.all(texts.map(s => hashOf(to + '\n' + s)));
      const found = new Map();
      for (const h of [...new Set(hashes)]) {
        const row = await env.DB.prepare('SELECT text FROM content_translations WHERE h=? AND lang=?').bind(h, to).first();
        if (row) found.set(h, row.text);
      }
      const missing = texts.map((s, i) => ({s, h: hashes[i]})).filter(x => !found.has(x.h) && x.s.trim());
      if (missing.length) {
        if (!env.AI) throw new HttpError(503, 'ai_unavailable');
        /* cached text is free for everyone; each new translation (one model call) counts against the reader, so a
           request of 12 texts costs 12; past the day's limit the rest are shown in the original */
        for (const [k, x] of missing.entries()) {
          if (found.has(x.h)) continue;
          try { await limit(env, me ? 'tr:m:' + me.id : 'tr:g:' + clientIp(req), me ? TRANSLATE_MEMBER : TRANSLATE_GUEST, 86400); }
          catch (e) { if (k === 0 || e?.status !== 429) throw e; break; }
          let out = '';
          try { out = (await generate(env, 'CHAT', [{role: 'system', content: TRANSLATE_SYSTEM(to)}, {role: 'user', content: x.s}], 2000)).trim(); } catch (e) { out = ''; }
          if (!out || !keepsMath(x.s, out)) continue;   /* the original is shown instead */
          found.set(x.h, out);
          await env.DB.prepare('INSERT OR IGNORE INTO content_translations(h,lang,text,created_at) VALUES(?,?,?,?)').bind(x.h, to, out, t).run();
        }
      }
      return {to, texts: texts.map((s, i) => found.get(hashes[i]) ?? null)};
    }
    if (p === '/api/learn/variants' && m === 'POST') {
      needUser(me);
      if (!env.AI) throw new HttpError(503, 'ai_unavailable');
      const src = body?.source;
      if (!src || typeof src.q !== 'string' || !src.q.trim() || src.q.length > MAX_SOURCE) bad('bad_source');
      const n = Number.isInteger(body.n) && body.n >= 1 && body.n <= VARIANT_MAX ? body.n : bad('bad_n');
      const mode = VARIANT_MODES.includes(body.mode) ? body.mode : bad('bad_mode');
      const level = VARIANT_LEVELS.includes(body.level) ? body.level : 'same', format = VARIANT_FORMATS.includes(body.format) ? body.format : 'free';
      const lang = LANGS.includes(body.lang) ? body.lang : 'en';
      await limit(env, 'variant-flood:' + me.id, 4, 60);
      const plan = await planOf(env, me.id, t), day = utcDay(t), max = plan.plan === 'free' ? VARIANT_FREE : VARIANT_PLAN;
      const used = await takeOne(env, me.id, 'variant', day, max);
      if (used == null) throw new HttpError(429, 'variant_limit');
      const source = {q: src.q, answer: str(src.answer, 300), sol: str(src.sol, 2000),
        choices: Array.isArray(src.choices) ? src.choices.filter(c => typeof c === 'string').slice(0, 6) : []};
      let variants = [];
      try {
        const out = parseJson(await generate(env, 'SOLVER', variantMessages({source, n, mode, level, format, lang}), 12000, null, {reasoning: true}));
        variants = (Array.isArray(out?.variants) ? out.variants : []).map(v => cleanVariant(v, format)).filter(Boolean).slice(0, n);
      } catch (e) { variants = []; }
      if (!variants.length) { await giveBack(env, me.id, 'variant', day); throw new HttpError(503, 'ai_failed'); }
      /* a second solve that does not see the answer; all of them at once */
      await Promise.all(variants.map(async v => {
        try { v.check = str(parseJson(await generate(env, 'SOLVER', checkMessages(v.q + (v.choices ? '\n' + v.choices.map((c, i) => `(${i + 1}) ${c}`).join(' ') : ''), lang), 8000, null, {reasoning: true}))?.answer, 200); }
        catch (e) { v.check = ''; }
      }));
      return {variants, left: Math.max(0, max - used), plan: plan.plan};
    }
    if (p === '/api/learn/meetings') return classRoute(p, m, req?.url ? Object.fromEntries(new URL(req.url).searchParams) : body || {}, me, env, t);
    if (p.startsWith('/api/learn/classes')) return classRoute(p, m, body, me, env, t);
    throw new HttpError(404, 'not_found');
  };
  async function meetCallback(prov, req, env, t) {
    if (!MEET_PROVIDERS.includes(prov) || !req?.url) throw new HttpError(404, 'not_found');
    const url = new URL(req.url), state = url.searchParams.get('state') || '';
    const row = /^[A-Za-z0-9_-]{20,100}$/.test(state)
      ? await env.DB.prepare('SELECT class_id,return_to,created_at FROM class_meet_states WHERE state_hash=? AND provider=?').bind(await sha256(state), prov).first() : null;
    if (!row || row.created_at < t - MEET_STATE_TTL) return meetPlain(400, 'This link has expired or was already used. Start the meeting again from the HaslaLab class page.');
    const code = url.searchParams.get('code') || '';
    if (!code || code.length > 2048 || url.searchParams.get('error')) return meetBack(row.return_to, {class: row.class_id, meet_error: 'cancelled'});
    return meetBack(row.return_to, {class: row.class_id, meet: prov, mstate: state, mcode: code});
  }
  /* 귓속말 between a member and the class's leader (the owner): the leader has a thread per member, a member one thread */
  async function whisperRoute(c, leader, other, m, body, me, env, t) {
    const DB = env.DB, one = (sql, ...a) => DB.prepare(sql).bind(...a).first(), all = async (sql, ...a) => (await DB.prepare(sql).bind(...a).all()).results || [];
    if (!leader && other != null) throw new HttpError(404, 'not_found');
    const leaderId = leader ? me.id : c.teacher_id;
    if (m === 'GET' && leader && other == null) {
      const threads = await all(`SELECT w.member_id,u.nickname,MAX(w.id) AS last_id,SUM(CASE WHEN w.from_id<>? AND w.read_at IS NULL THEN 1 ELSE 0 END) AS unread
        FROM class_whispers w LEFT JOIN users u ON u.id=w.member_id WHERE w.class_id=? AND w.leader_id=? GROUP BY w.member_id ORDER BY last_id DESC LIMIT 200`, me.id, c.id, me.id);
      const ids = threads.map(r => r.last_id), lasts = ids.length ? new Map((await all(`SELECT id,body,from_id,created_at FROM class_whispers WHERE id IN (${ids.map(() => '?').join(',')})`, ...ids)).map(r => [r.id, r])) : new Map();
      return {role: 'leader', threads: threads.map(r => { const l = lasts.get(r.last_id) || {};
        return {member_id: r.member_id, nickname: r.nickname || '', unread: r.unread || 0, last: {body: String(l.body || '').slice(0, 120), created_at: l.created_at || 0, mine: l.from_id === me.id}}; })};
    }
    const memberId = leader ? other : me.id;
    if (m === 'GET') {
      const rows = await all('SELECT id,body,from_id,created_at,read_at FROM class_whispers WHERE class_id=? AND leader_id=? AND member_id=? ORDER BY id DESC LIMIT 200', c.id, leaderId, memberId);
      await DB.prepare('UPDATE class_whispers SET read_at=? WHERE class_id=? AND leader_id=? AND member_id=? AND from_id<>? AND read_at IS NULL').bind(t, c.id, leaderId, memberId, me.id).run();
      const who = await one('SELECT nickname FROM users WHERE id=?', leader ? memberId : leaderId);
      return {role: leader ? 'leader' : 'member', with: who?.nickname || '', member_id: memberId,
        messages: rows.reverse().map(r => ({id: r.id, body: r.body, created_at: r.created_at, mine: r.from_id === me.id, read: !!r.read_at}))};
    }
    if (m !== 'POST') throw new HttpError(405, 'method_not_allowed');
    const text = typeof body?.body === 'string' ? body.body.trim() : '';
    if (!text || text.length > WHISPER_MAX) bad('bad_whisper');
    const target = leader ? Number(other ?? body?.to) : me.id;
    if (!Number.isSafeInteger(target) || target <= 0 || target === leaderId) bad('bad_whisper');
    if (leader && !await one('SELECT 1 AS y FROM class_members WHERE class_id=? AND user_id=?', c.id, target)) throw new HttpError(404, 'member_not_found');
    await limit(env, 'class-whisper-flood:' + me.id, 10, 60);
    await limit(env, 'class-whisper:' + me.id, 200, 86400);
    const r = await DB.prepare('INSERT INTO class_whispers(class_id,member_id,leader_id,from_id,body,created_at) VALUES(?,?,?,?,?,?)').bind(c.id, target, leaderId, me.id, text, t).run();
    return {id: r.meta.last_row_id};
  }
  async function classRoute(p, m, body, me, env, t) {
    needUser(me);
    await ensureGroupSchema(env);
    const DB = env.DB, one = (sql, ...a) => DB.prepare(sql).bind(...a).first(), all = async (sql, ...a) => (await DB.prepare(sql).bind(...a).all()).results || [];
    if (p === '/api/learn/classes' && m === 'GET') {
      const teaching = await all(`SELECT c.id,c.name,c.code,c.created_at,(SELECT COUNT(*) FROM class_members x WHERE x.class_id=c.id) AS n,${unreadSql} AS whispers
        FROM classes c WHERE c.teacher_id=?1 AND c.closed_at IS NULL ORDER BY c.id DESC`, me.id);
      /* a member granted the invite permission gets the class code too */
      const joined = (await all(`SELECT c.id,c.name,u.nickname AS teacher,x.can_invite,c.code,${unreadSql} AS whispers FROM class_members x JOIN classes c ON c.id=x.class_id LEFT JOIN users u ON u.id=c.teacher_id
        WHERE x.user_id=?1 AND c.closed_at IS NULL ORDER BY x.joined_at DESC`, me.id)).map(({can_invite, code, ...c}) => ({...c, ...(can_invite ? {code, can_invite: true} : {})}));
      const ids = joined.map(c => c.id);
      const assignments = ids.length ? await all(`SELECT id,class_id,title,items,due_at,created_at FROM class_assignments WHERE class_id IN (${ids.map(() => '?').join(',')}) ORDER BY id DESC LIMIT 100`, ...ids) : [];
      const mine = new Map((await all(`SELECT item_id,MAX(CASE WHEN result IN ('right','solved') THEN 1 ELSE 0 END) AS ok FROM practice_attempts WHERE user_id=? AND result<>'skip' GROUP BY item_id`, me.id).catch(() => [])).map(r => [r.item_id, r.ok]));
      return {teaching, joined, assignments: assignments.map(a => { const items = JSON.parse(a.items); return {...a, items, done: items.filter(i => mine.get(i) === 1).length}; })};
    }
    if (p === '/api/learn/classes' && m === 'POST') {
      const name = typeof body?.name === 'string' && body.name.trim().length >= 1 && body.name.trim().length <= 60 ? body.name.trim() : bad('bad_name');
      await limit(env, 'class-new:' + me.id, 10, 86400);
      const plan = await planOf(env, me.id, t), max = plan.plan === 'free' ? FREE_CLASSES : PLAN_CLASSES;
      const have = await one('SELECT COUNT(*) AS n FROM classes WHERE teacher_id=? AND closed_at IS NULL', me.id);
      if (have.n >= max) throw new HttpError(403, 'class_limit');
      for (let k = 0; k < 5; k++) {
        const code = newCode();
        try {
          const r = await DB.prepare('INSERT INTO classes(teacher_id,name,code,created_at) VALUES(?,?,?,?)').bind(me.id, name, code, t).run();
          return {id: r.meta.last_row_id, name, code};
        } catch (e) { if (!/UNIQUE/i.test(String(e?.message))) throw e; }
      }
      throw new HttpError(503, 'try_again');
    }
    if (p === '/api/learn/classes/join' && m === 'POST') {
      const code = String(body?.code || '').trim().toUpperCase();
      if (!/^[A-Z0-9]{6}$/.test(code)) bad('bad_code');
      await limit(env, 'class-join:' + me.id, 20, 3600);
      const c = await one('SELECT id,teacher_id,name FROM classes WHERE code=? AND closed_at IS NULL', code);
      if (!c) throw new HttpError(404, 'class_not_found');
      if (c.teacher_id === me.id) bad('own_class');
      /* a removed member, a group that turned its class code off or asks for approval (workshop-group-gate.js) */
      const refused = await legacyJoinGate(env, c.id, me.id, t);
      if (refused) throw new HttpError(refused === 'class_not_found' ? 404 : 403, refused);
      const plan = await planOf(env, c.teacher_id, t), seats = plan.plan === 'free' ? FREE_SEATS : PLAN_SEATS;
      const n = await one('SELECT COUNT(*) AS n FROM class_members WHERE class_id=?', c.id);
      const already = await one('SELECT 1 AS y FROM class_members WHERE class_id=? AND user_id=?', c.id, me.id);
      if (!already && n.n >= seats) throw new HttpError(403, 'class_full');
      await DB.prepare('INSERT OR IGNORE INTO class_members(class_id,user_id,joined_at) VALUES(?,?,?)').bind(c.id, me.id, t).run();
      return {id: c.id, name: c.name};
    }
    /* meetings: every class the member teaches or belongs to, in a window (today's, this week's) */
    const view = (r, mine, isTeacher) => ({id: r.id, class_id: r.class_id, class_name: r.class_name, kind: r.kind, title: r.title, provider: r.provider,
      url: !r.seats || isTeacher || mine ? r.url : null, starts_at: r.starts_at, minutes: r.minutes, seats: r.seats, booked: r.booked || 0,
      mine: !!mine, note: r.note || '', role: isTeacher ? 'teacher' : 'student'});
    const MEET_COLS = `m.id,m.class_id,m.kind,m.title,m.provider,m.url,m.starts_at,m.minutes,m.seats,m.note,
      (SELECT COUNT(*) FROM class_meeting_bookings b WHERE b.meeting_id=m.id) AS booked,
      EXISTS(SELECT 1 FROM class_meeting_bookings b WHERE b.meeting_id=m.id AND b.user_id=?) AS mine`;
    if (p === '/api/learn/meetings' && m === 'GET') {
      const from = Math.floor(Number(body?.from)), to = Math.floor(Number(body?.to));
      if (!Number.isFinite(from) || !Number.isFinite(to) || to <= from || to - from > 32 * 86400) bad('bad_range');
      const rows = await all(`SELECT ${MEET_COLS},c.name AS class_name,c.teacher_id FROM class_meetings m JOIN classes c ON c.id=m.class_id AND c.closed_at IS NULL
        WHERE m.starts_at+m.minutes*60>? AND m.starts_at<? AND (c.teacher_id=? OR EXISTS(SELECT 1 FROM class_members x WHERE x.class_id=c.id AND x.user_id=?))
        ORDER BY m.starts_at LIMIT 100`, me.id, from, to, me.id, me.id);
      return {meetings: rows.map(r => view(r, r.mine, r.teacher_id === me.id))};
    }
    const mt = /^\/api\/learn\/classes\/(\d+)\/meetings(?:\/(\d+)(\/book)?)?$/.exec(p);
    if (mt) {
      const c = await one('SELECT id,teacher_id,name FROM classes WHERE id=? AND closed_at IS NULL', +mt[1]);
      if (!c) throw new HttpError(404, 'class_not_found');
      const isTeacher = c.teacher_id === me.id;
      if (!isTeacher && !await one('SELECT 1 AS y FROM class_members WHERE class_id=? AND user_id=?', c.id, me.id)) throw new HttpError(403, 'not_member');
      if (!mt[2] && m === 'GET') {
        const rows = await all(`SELECT ${MEET_COLS} FROM class_meetings m WHERE m.class_id=? AND m.starts_at+m.minutes*60>? ORDER BY m.starts_at LIMIT 60`, me.id, c.id, t - 86400);
        return {meetings: rows.map(r => view({...r, class_name: c.name}, r.mine, isTeacher))};
      }
      if (mt[3] && m === 'POST') {
        const id = +mt[2], row = await one('SELECT id,seats,starts_at FROM class_meetings WHERE id=? AND class_id=?', id, c.id);
        if (!row) throw new HttpError(404, 'not_found');
        if (!row.seats) bad('not_bookable');
        if (body?.book === false) { await DB.prepare('DELETE FROM class_meeting_bookings WHERE meeting_id=? AND user_id=?').bind(id, me.id).run(); return {ok: true, mine: false}; }
        if (row.starts_at <= t) bad('meeting_started');
        await limit(env, 'meet-book:' + me.id, 60, 86400);
        const r = await DB.prepare(`INSERT OR IGNORE INTO class_meeting_bookings(meeting_id,user_id,booked_at)
          SELECT ?,?,? WHERE (SELECT COUNT(*) FROM class_meeting_bookings WHERE meeting_id=?)<?`).bind(id, me.id, t, id, row.seats).run();
        const mine = await one('SELECT 1 AS y FROM class_meeting_bookings WHERE meeting_id=? AND user_id=?', id, me.id);
        if (!mine) throw new HttpError(409, 'meeting_full');
        return {ok: true, mine: true, changed: !!r?.meta?.changes};
      }
      if (!isTeacher) throw new HttpError(403, 'not_teacher');
      if (!mt[2] && m === 'POST') {
        const kind = MEETING_KINDS.includes(body?.kind) ? body.kind : bad('bad_kind');
        const title = typeof body?.title === 'string' && body.title.trim() && body.title.trim().length <= 80 ? body.title.trim() : bad('bad_title');
        const link = meetingLink(body?.url) || bad('bad_meeting_url');
        const start = Math.floor(Number(body?.starts_at));
        if (!Number.isFinite(start) || start < t - 3600 || start > t + 366 * 86400) bad('bad_time');
        const minutes = Number.isInteger(body?.minutes) && body.minutes >= 10 && body.minutes <= 480 ? body.minutes : bad('bad_minutes');
        const seats = body?.seats == null || body.seats === 0 ? null : Number.isInteger(body.seats) && body.seats >= 1 && body.seats <= 200 ? body.seats : bad('bad_seats');
        const weeks = body?.repeat_weeks == null ? 1 : Number.isInteger(body.repeat_weeks) && body.repeat_weeks >= 1 && body.repeat_weeks <= 12 ? body.repeat_weeks : bad('bad_repeat');
        const note = typeof body?.note === 'string' ? body.note.trim().slice(0, 500) : '';
        await limit(env, 'meet-new:' + me.id, 60, 86400);
        const ids = [];
        for (let k = 0; k < weeks; k++) {
          const r = await DB.prepare('INSERT INTO class_meetings(class_id,kind,title,provider,url,starts_at,minutes,seats,note,created_by,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)')
            .bind(c.id, kind, title, link.provider, link.url, start + k * 7 * 86400, minutes, seats, note || null, me.id, t).run();
          ids.push(r.meta.last_row_id);
        }
        return {ids, provider: link.provider};
      }
      if (mt[2] && !mt[3] && m === 'DELETE') {
        await DB.batch([DB.prepare('DELETE FROM class_meeting_bookings WHERE meeting_id IN (SELECT id FROM class_meetings WHERE id=? AND class_id=?)').bind(+mt[2], c.id),
          DB.prepare('DELETE FROM class_meetings WHERE id=? AND class_id=?').bind(+mt[2], c.id)]);
        return {ok: true};
      }
      throw new HttpError(405, 'method');
    }
    /* the live meeting (the teacher starts it on the class page) and 귓속말 */
    const lw = /^\/api\/learn\/classes\/(\d+)\/(?:live(?:\/(start|finish|end))?|(whispers)(?:\/(\d+))?)$/.exec(p);
    if (lw) {
      const c = await one('SELECT id,teacher_id,name FROM classes WHERE id=? AND closed_at IS NULL', +lw[1]);
      if (!c) throw new HttpError(404, 'class_not_found');
      const isTeacher = c.teacher_id === me.id;
      if (!isTeacher && !await one('SELECT 1 AS y FROM class_members WHERE class_id=? AND user_id=?', c.id, me.id)) throw new HttpError(403, 'not_member');
      if (lw[3]) return whisperRoute(c, isTeacher, lw[4] ? +lw[4] : null, m, body, me, env, t);
      if (!isTeacher) throw new HttpError(403, 'not_teacher');
      if (m !== 'POST') throw new HttpError(405, 'method_not_allowed');
      const title = (typeof body?.title === 'string' ? body.title.trim().slice(0, 80) : '') || c.name;
      const minutes = body?.minutes == null ? 60 : Number.isInteger(body.minutes) && body.minutes >= 10 && body.minutes <= 480 ? body.minutes : bad('bad_minutes');
      /* a meeting row (in the meetings tab, today's list and the calendar link) and a stream post with its join button */
      const save = async (link, start, title, minutes) => {
        await limit(env, 'meet-new:' + me.id, 60, 86400);
        const r = await DB.prepare('INSERT INTO class_meetings(class_id,kind,title,provider,url,starts_at,minutes,seats,note,created_by,created_at) VALUES(?,?,?,?,?,?,?,NULL,NULL,?,?)')
          .bind(c.id, 'meeting', title, link.provider, link.url, start, minutes, me.id, t).run();
        const id = r.meta.last_row_id;
        const post = await DB.prepare('INSERT INTO class_posts(class_id,author_id,body,created_at,meeting_id) VALUES(?,?,?,?,?)').bind(c.id, me.id, title, t, id).run();
        return {meeting_id: id, post_id: post.meta.last_row_id, provider: link.provider, url: link.url, starts_at: start, minutes, title};
      };
      if (!lw[2]) return save(meetingLink(body?.url) || bad('bad_meeting_url'), t, title, minutes);
      if (lw[2] === 'end') {
        const id = Number(body?.meeting_id);
        if (!Number.isSafeInteger(id) || id <= 0) bad('bad_meeting');
        await DB.prepare('UPDATE class_meetings SET minutes=MAX(1,CAST((?-starts_at+59)/60 AS INTEGER)) WHERE id=? AND class_id=? AND starts_at<=? AND starts_at+minutes*60>?').bind(t, id, c.id, t, t).run();
        return {ok: true};
      }
      const prov = MEET_PROVIDERS.includes(body?.provider) ? body.provider : bad('bad_provider');
      if (!meetApis(env)[prov]) throw new HttpError(503, 'meet_api_off');
      if (lw[2] === 'start') {
        const ret = meetReturn(env, body?.return) || bad('bad_return');
        const start = body?.starts_at == null ? null : Math.floor(Number(body.starts_at));
        if (start != null && (!Number.isFinite(start) || start < t - 3600 || start > t + 366 * 86400)) bad('bad_time');
        await limit(env, 'meet-api:' + me.id, 20, 3600);
        const state = randomToken(32), verifier = randomToken(48);
        await DB.prepare('DELETE FROM class_meet_states WHERE created_at<?').bind(t - MEET_STATE_TTL).run();
        await DB.prepare('INSERT INTO class_meet_states(state_hash,user_id,class_id,provider,verifier,title,starts_at,minutes,return_to,created_at) VALUES(?,?,?,?,?,?,?,?,?,?)')
          .bind(await sha256(state), me.id, c.id, prov, verifier, title, start, minutes, ret, t).run();
        return {url: await meetAuthorizeUrl(env, prov, state, verifier)};
      }
      /* finish: the state once, only for the member who started it, then the provider makes the meeting */
      const state = typeof body?.state === 'string' && /^[A-Za-z0-9_-]{20,100}$/.test(body.state) ? body.state : bad('meet_state_invalid');
      const code = typeof body?.code === 'string' && body.code.length >= 1 && body.code.length <= 2048 ? body.code : bad('meet_state_invalid');
      const row = await one('DELETE FROM class_meet_states WHERE state_hash=? AND user_id=? AND class_id=? AND provider=? RETURNING verifier,title,starts_at,minutes,created_at', await sha256(state), me.id, c.id, prov);
      if (!row || row.created_at < t - MEET_STATE_TTL) bad('meet_state_invalid');
      let made;
      try { made = await createProviderMeeting(env, prov, {code, verifier: row.verifier, title: row.title, start: row.starts_at ?? t, minutes: row.minutes}, fetchImpl || fetch); }
      catch (e) { throw new HttpError(502, /^meet_[a-z_]+$/.test(e?.code || '') ? e.code : 'meet_api_failed'); }
      const link = meetingLink(made.url);
      if (!link) throw new HttpError(502, 'meet_api_failed');
      const out = await save(link, row.starts_at ?? t, row.title, row.minutes);
      return {...out, ...(made.start_url && meetingLink(made.start_url) ? {start_url: made.start_url} : {})};
    }
    /* the class comments and the turn-in marks, for the teacher and members */
    const cm = /^\/api\/learn\/classes\/(\d+)\/(?:posts\/(\d+)\/comments|comments\/(\d+)|assignments\/(\d+)\/turnin)$/.exec(p);
    if (cm) {
      const c = await one('SELECT id,teacher_id FROM classes WHERE id=? AND closed_at IS NULL', +cm[1]);
      if (!c) throw new HttpError(404, 'class_not_found');
      const teacher = c.teacher_id === me.id;
      if (!teacher && !await one('SELECT 1 AS y FROM class_members WHERE class_id=? AND user_id=?', c.id, me.id)) throw new HttpError(403, 'not_member');
      if (cm[2] && m === 'POST') {
        const text = typeof body?.body === 'string' ? body.body.trim() : '';
        if (!text || text.length > 1000) bad('bad_comment');
        if (!await one('SELECT 1 AS y FROM class_posts WHERE id=? AND class_id=?', +cm[2], c.id)) throw new HttpError(404, 'not_found');
        await limit(env, 'class-comment:' + me.id, 120, 86400);
        const r = await DB.prepare('INSERT INTO class_post_comments(class_id,post_id,user_id,body,created_at) VALUES(?,?,?,?,?)').bind(c.id, +cm[2], me.id, text, t).run();
        return {id: r.meta.last_row_id};
      }
      if (cm[3] && m === 'DELETE') {
        /* the writer, or the teacher, takes a comment down */
        await DB.prepare(`DELETE FROM class_post_comments WHERE id=? AND class_id=?${teacher ? '' : ' AND user_id=?'}`).bind(+cm[3], c.id, ...(teacher ? [] : [me.id])).run();
        return {ok: true};
      }
      if (cm[4] && m === 'POST') {
        if (teacher) throw new HttpError(403, 'not_student');
        if (!await one('SELECT 1 AS y FROM class_assignments WHERE id=? AND class_id=?', +cm[4], c.id)) throw new HttpError(404, 'not_found');
        if (body?.done === false) await DB.prepare('DELETE FROM class_turnins WHERE assignment_id=? AND user_id=?').bind(+cm[4], me.id).run();
        else await DB.prepare('INSERT OR IGNORE INTO class_turnins(assignment_id,user_id,at) VALUES(?,?,?)').bind(+cm[4], me.id, t).run();
        return {ok: true, done: body?.done !== false};
      }
      throw new HttpError(405, 'method_not_allowed');
    }
    const mm = /^\/api\/learn\/classes\/(\d+)(?:\/(leave|assignments|stream|posts|code|members\/(\d+)|posts\/(\d+)))?$/.exec(p);
    if (!mm) throw new HttpError(404, 'not_found');
    const c = await one('SELECT id,teacher_id,name,code FROM classes WHERE id=? AND closed_at IS NULL', +mm[1]);
    if (!c) throw new HttpError(404, 'class_not_found');
    const teacher = c.teacher_id === me.id;
    if (mm[2] === 'leave' && m === 'POST') { await DB.prepare('DELETE FROM class_members WHERE class_id=? AND user_id=?').bind(c.id, me.id).run(); return {ok: true}; }
    /* the stream, for the teacher and the class's members: announcements and assignment notes, newest first, and the
       assignments (a student's own progress; the teacher's count of students who finished each) */
    if (mm[2] === 'stream' && m === 'GET') {
      if (!teacher && !await one('SELECT 1 AS y FROM class_members WHERE class_id=? AND user_id=?', c.id, me.id)) throw new HttpError(403, 'not_member');
      const head = await one('SELECT u.nickname AS teacher,(SELECT COUNT(*) FROM class_members x WHERE x.class_id=?) AS n FROM users u WHERE u.id=?', c.id, c.teacher_id).catch(() => null);
      const posts = (await all(`SELECT p.id,p.body,p.assignment_id,p.meeting_id,p.created_at,p.attach,p.author_id,u.nickname AS author FROM class_posts p LEFT JOIN users u ON u.id=p.author_id WHERE p.class_id=? ORDER BY p.id DESC LIMIT 60`, c.id))
        .map(({attach, author_id, ...x}) => ({...x, attach: jsonOr(attach, []), by_teacher: author_id === c.teacher_id}));
      /* a live meeting's post carries the meeting (its join button); the meetings on now head the stream */
      const MCOLS = 'id,title,provider,url,starts_at,minutes';
      const mids = posts.map(x => x.meeting_id).filter(Boolean);
      const meetRows = mids.length ? new Map((await all(`SELECT ${MCOLS} FROM class_meetings WHERE class_id=? AND seats IS NULL AND id IN (${mids.map(() => '?').join(',')})`, c.id, ...mids)).map(r => [r.id, r])) : new Map();
      for (const x of posts) { if (x.meeting_id) x.meeting = meetRows.get(x.meeting_id) || null; delete x.meeting_id; }
      const live = await all(`SELECT ${MCOLS} FROM class_meetings WHERE class_id=? AND seats IS NULL AND starts_at<=? AND starts_at+minutes*60>? ORDER BY starts_at DESC LIMIT 5`, c.id, t + 300, t);
      const inviter = await canInvite(env, c, me.id);
      const whispers = (await one(`SELECT ${unreadSql} AS n FROM classes c WHERE c.id=?2`, me.id, c.id))?.n || 0;
      const comments = posts.length ? await all(`SELECT k.id,k.post_id,k.body,k.created_at,k.user_id,u.nickname AS author FROM class_post_comments k LEFT JOIN users u ON u.id=k.user_id
        WHERE k.class_id=? AND k.post_id>=? ORDER BY k.id LIMIT 600`, c.id, posts[posts.length - 1].id).catch(() => []) : [];
      for (const x of posts) x.comments = comments.filter(k => k.post_id === x.id).slice(-50).map(({user_id, post_id, ...k}) => ({...k, mine: user_id === me.id}));
      const assignments = (await all('SELECT id,title,items,due_at,created_at,materials FROM class_assignments WHERE class_id=? ORDER BY id DESC LIMIT 50', c.id))
        .map(a => ({...a, items: JSON.parse(a.items), materials: jsonOr(a.materials, [])}));
      const aids = assignments.map(a => a.id), aq = aids.map(() => '?').join(',');
      const turned = aids.length ? await all(`SELECT assignment_id,user_id FROM class_turnins WHERE assignment_id IN (${aq})${teacher ? '' : ' AND user_id=?'}`, ...aids, ...(teacher ? [] : [me.id])).catch(() => []) : [];
      for (const a of assignments) { const n = turned.filter(r => r.assignment_id === a.id); if (teacher) a.turned_in = n.length; else a.turned_in = n.length > 0; }
      const wanted = [...new Set(assignments.flatMap(a => a.items))], qs = wanted.map(() => '?').join(',');
      if (teacher) {
        const rows = wanted.length ? await all(`SELECT a.user_id,a.item_id FROM practice_attempts a JOIN class_members x ON x.user_id=a.user_id AND x.class_id=? WHERE a.item_id IN (${qs}) AND a.result IN ('right','solved') GROUP BY a.user_id,a.item_id`, c.id, ...wanted).catch(() => []) : [];
        const by = new Map();for (const r of rows) (by.get(r.user_id) || by.set(r.user_id, new Set()).get(r.user_id)).add(r.item_id);
        for (const a of assignments) a.finished = a.items.length ? [...by.values()].filter(set => a.items.every(i => set.has(i))).length : a.turned_in;
      } else {
        const rows = wanted.length ? await all(`SELECT item_id FROM practice_attempts WHERE user_id=? AND item_id IN (${qs}) AND result IN ('right','solved') GROUP BY item_id`, me.id, ...wanted).catch(() => []) : [];
        const set = new Set(rows.map(r => r.item_id));
        for (const a of assignments) a.done = a.items.filter(i => set.has(i)).length;
      }
      return {id: c.id, name: c.name, teacher: head?.teacher || '', n: head?.n || 0, role: teacher ? 'teacher' : 'student', ...(inviter ? {code: c.code} : {}), can_invite: inviter,
        whispers, live, ...(teacher ? {meet_api: meetApis(env)} : {}), posts, assignments};
    }
    if (!teacher) throw new HttpError(403, 'not_teacher');
    if (mm[2] === 'posts' && m === 'POST') {
      const text = typeof body?.body === 'string' ? body.body.trim() : '';
      const attach = cleanAttach(body?.attach, bad);
      if ((!text && !attach.length) || text.length > 2000) bad('bad_post');
      await limit(env, 'class-post:' + me.id, 60, 86400);
      const r = await DB.prepare('INSERT INTO class_posts(class_id,author_id,body,created_at,attach) VALUES(?,?,?,?,?)').bind(c.id, me.id, text, t, attach.length ? JSON.stringify(attach) : null).run();
      return {id: r.meta.last_row_id};
    }
    if (mm[4] && m === 'DELETE') {
      await DB.batch([DB.prepare('DELETE FROM class_posts WHERE id=? AND class_id=?').bind(+mm[4], c.id),
        DB.prepare('DELETE FROM class_post_comments WHERE post_id=? AND class_id=?').bind(+mm[4], c.id)]);
      return {ok: true};
    }
    if (!mm[2] && m === 'GET') {
      /* what the teacher sees: each student's units (rating, answers) and how far each assignment is done — only for
         students in this class, and only their Learn practice */
      const members = await all(`SELECT x.user_id AS id,u.nickname,x.joined_at,x.can_invite FROM class_members x LEFT JOIN users u ON u.id=x.user_id WHERE x.class_id=? ORDER BY u.nickname`, c.id);
      const assignments = (await all('SELECT id,title,items,due_at,created_at FROM class_assignments WHERE class_id=? ORDER BY id DESC LIMIT 50', c.id)).map(a => ({...a, items: JSON.parse(a.items)}));
      const ids = members.map(x => x.id), q = ids.map(() => '?').join(',');
      const skills = ids.length ? await all(`SELECT user_id,unit,rating,n,right_n,last_at FROM practice_skills WHERE user_id IN (${q})`, ...ids).catch(() => []) : [];
      const wanted = [...new Set(assignments.flatMap(a => a.items))];
      const done = ids.length && wanted.length ? await all(`SELECT user_id,item_id FROM practice_attempts WHERE user_id IN (${q}) AND item_id IN (${wanted.map(() => '?').join(',')}) AND result IN ('right','solved') GROUP BY user_id,item_id`, ...ids, ...wanted).catch(() => []) : [];
      const doneBy = new Map();
      for (const r of done) (doneBy.get(r.user_id) || doneBy.set(r.user_id, new Set()).get(r.user_id)).add(r.item_id);
      return {id: c.id, name: c.name, code: c.code, members: members.map(x => {
        const ks = skills.filter(k => k.user_id === x.id), set = doneBy.get(x.id) || new Set();
        return {...x, can_invite: !!x.can_invite, units: ks.map(({user_id, ...k}) => k), answered: ks.reduce((a, k) => a + k.n, 0), lastAt: ks.reduce((a, k) => Math.max(a, k.last_at), 0),
          assignments: Object.fromEntries(assignments.map(a => [a.id, a.items.filter(i => set.has(i)).length]))};
      }), assignments};
    }
    if (!mm[2] && m === 'DELETE') { await DB.prepare('UPDATE classes SET closed_at=? WHERE id=?').bind(t, c.id).run(); return {ok: true}; }
    if (mm[2] === 'assignments' && m === 'POST') {
      const title = typeof body?.title === 'string' && body.title.trim() && body.title.trim().length <= 80 ? body.title.trim() : bad('bad_title');
      const items = body?.items == null ? [] : Array.isArray(body.items) ? [...new Set(body.items)] : bad('bad_items');
      const materials = cleanAttach(body?.materials, bad);
      /* practice problems, Workshop materials (problems, figures, simulations), or both */
      if ((!items.length && !materials.length) || items.length > 40 || items.some(i => typeof i !== 'string' || !ITEM_ID.test(i))) bad('bad_items');
      const due = body.due_at == null ? null : Number.isInteger(body.due_at) && body.due_at > t && body.due_at < t + 400 * 86400 ? body.due_at : bad('bad_due');
      await limit(env, 'class-assign:' + me.id, 60, 86400);
      const note = typeof body?.note === 'string' ? body.note.trim() : '';
      if (note.length > 2000) bad('bad_post');
      const r = await DB.prepare('INSERT INTO class_assignments(class_id,title,items,due_at,created_at,materials) VALUES(?,?,?,?,?,?)').bind(c.id, title, JSON.stringify(items), due, t, materials.length ? JSON.stringify(materials) : null).run();
      /* every assignment shows in the stream; its note (what to do, how) is the post's text */
      await DB.prepare('INSERT INTO class_posts(class_id,author_id,body,assignment_id,created_at) VALUES(?,?,?,?,?)').bind(c.id, me.id, note, r.meta.last_row_id, t).run();
      return {id: r.meta.last_row_id};
    }
    /* the invite permission: the owner grants or takes it back; a new class code stops the old one (and its links) */
    if (mm[3] && m === 'PATCH') {
      if (typeof body?.can_invite !== 'boolean') bad('bad_permission');
      await limit(env, 'class-perm:' + me.id, 120, 3600);
      const r = await DB.prepare('UPDATE class_members SET can_invite=? WHERE class_id=? AND user_id=?').bind(body.can_invite ? 1 : 0, c.id, +mm[3]).run();
      if (!await one('SELECT 1 AS y FROM class_members WHERE class_id=? AND user_id=?', c.id, +mm[3])) throw new HttpError(404, 'member_not_found');
      return {ok: true, can_invite: body.can_invite, changed: !!r?.meta?.changes};
    }
    if (mm[2] === 'code' && m === 'POST') {
      await limit(env, 'class-code:' + me.id, 10, 3600);
      for (let k = 0; k < 5; k++) {
        const code = newCode();
        try { await DB.prepare('UPDATE classes SET code=? WHERE id=?').bind(code, c.id).run(); return {code}; }
        catch (e) { if (!/UNIQUE/i.test(String(e?.message))) throw e; }
      }
      throw new HttpError(503, 'try_again');
    }
    if (mm[3] && m === 'DELETE') { await DB.prepare('DELETE FROM class_members WHERE class_id=? AND user_id=?').bind(c.id, +mm[3]).run(); return {ok: true}; }
    throw new HttpError(404, 'not_found');
  }
}
