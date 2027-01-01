/* Achievements on the account: each one earned is worth 0.1 token, once per account (user_achievements keeps which).
   The token waits in the notifications until the member accepts it (pending=1 → POST /api/me/achievements/claim). A page
   from before that button exists (it does not send claim:true) is paid at once, as it always was; so are all old rows.
   The page (home-show.js) counts every achievement on the device; the server counts again those it can from the account's
   own records (practice attempts, community posts and comments, questions to Haneul, unit ratings) and takes those from
   its own count, never from the page. The rest live only on the device (petting Haneul, the simulators, a fast first try,
   the site language): the page reports them, and only names from DEVICE_ONLY are taken, each paid once. */
import { giveTenths, claimTenths, tokensOf } from './lab-tokens.js';
import { listRating } from './practice-rating.js';

/* Grandmaster: a branch at 2500 on the shown scale (the rated problem list's, 800-3500), the top few percent */
export const GRANDMASTER_SHOWN = 2500;

export const ACH_REWARD = 1;   // tenths of a token
export const ACH_SCHEMA = [
  `CREATE TABLE IF NOT EXISTS user_achievements (
     user_id INTEGER NOT NULL,
     ach_id TEXT NOT NULL,
     earned_at INTEGER NOT NULL,
     pending INTEGER NOT NULL DEFAULT 0,
     PRIMARY KEY (user_id, ach_id))`,
];
const ready = new WeakSet();
export async function ensureAchSchema(env) {
  if (ready.has(env.DB)) return;
  for (const sql of ACH_SCHEMA) await env.DB.prepare(sql).run();
  try { await env.DB.prepare('ALTER TABLE user_achievements ADD COLUMN pending INTEGER NOT NULL DEFAULT 0').run(); }
  catch (e) { if (!/duplicate column/i.test(String(e?.message || e))) throw e; }
  ready.add(env.DB);
}

/* what only the device sees */
export const DEVICE_ONLY = Object.freeze(['tachyon', 'rosetta_stone', 'giant_quantum_leap', 'mad_scientist', 'mind_the_gap', 'sandbox_easter_eggs',
  'pet', 'throw', 'dizzy', 'streak3', 'streak7', 'streak30', 'goal', 'kj1', 'kj10', 'jee']);
const AREAS = ['mechanics', 'em', 'thermal', 'waves', 'optics', 'modern'];
const QUANTUM = new Set(['modern/photon', 'modern/atoms', 'modern/matter_waves']);
const OTHER_SUBJECTS = /^(icho|ioaa|ieso|ibo|iao|ijso|imo|ioi|ilo|igeo)[-_]/;
const RIGHT = new Set(['right', 'solved']);

/* the ids the account's records show as earned, and the counts behind the community one */
export async function serverEarned(env, userId) {
  const DB = env.DB, all = async (sql, ...a) => { try { return (await DB.prepare(sql).bind(...a).all()).results || []; } catch { return []; } };
  const one = async (sql, ...a) => { try { return await DB.prepare(sql).bind(...a).first(); } catch { return null; } };
  const rows = await all(`SELECT item_id,unit,mode,result FROM practice_attempts WHERE user_id=? AND result IN ('right','solved','wrong','missed','giveup') ORDER BY id LIMIT 20000`, userId);
  const solved = new Map(), wrongs = new Map(), contest = new Set();
  let edison = false, run = 0, bestRun = 0;
  for (const r of rows) {
    if (RIGHT.has(r.result)) {
      if (!solved.has(r.item_id)) { solved.set(r.item_id, r.unit); if ((wrongs.get(r.item_id) || 0) >= 3) edison = true; }
      if (r.mode === 'contest' || String(r.unit).startsWith('contest/')) contest.add(r.item_id);
      run++; bestRun = Math.max(bestRun, run);
    } else {
      if (r.result === 'wrong' && !solved.has(r.item_id)) wrongs.set(r.item_id, (wrongs.get(r.item_id) || 0) + 1);
      run = 0;
    }
  }
  const ids = [...solved.keys()], units = [...solved.values()].map(String);
  const area = k => units.filter(u => u.split('/')[0] === k).length;
  const has = (...pre) => ids.some(id => pre.some(p => id.startsWith(p + '-')));
  const comp = key => [...contest].filter(id => id.startsWith(key + '-')).length;
  const earned = new Set();
  const add = (id, ok) => { if (ok) earned.add(id); };
  const n = ids.length;
  add('rank1', n >= 1); add('rank2', n >= 10); add('rank3', n >= 100); add('rank4', n >= 500);
  for (const k of AREAS) add(k === 'mechanics' ? 'mech' : k, area(k) >= 1);
  add('exp', area('experiment') >= 1);
  add('all', AREAS.every(k => area(k) >= 1));
  add('master_mechanics_newton', area('mechanics') >= 50); add('master_em_maxwell', area('em') >= 50);
  add('master_thermo_boltzmann', area('thermal') >= 50); add('master_optics_fresnel', area('optics') >= 50);
  add('master_relativity_einstein', units.filter(u => u === 'modern/special_relativity').length >= 50);
  add('master_quantum_schrodinger', units.filter(u => QUANTUM.has(u)).length >= 50);
  add('edisons_lightbulb', edison); add('quantum_computer', bestRun >= 5);
  add('past1', contest.size >= 1); add('past30', contest.size >= 30);
  add('comps3', new Set([...contest].map(id => id.split('-')[0])).size >= 3);
  add('physcup', comp('physcup') >= 1); add('eotvos', comp('eotvos') >= 1); add('eupho', comp('eupho') >= 1);
  add('ap', ids.filter(id => /^(ap1|ap2|apcm|apce)-/.test(id)).length >= 10);
  add('usa', ids.filter(id => /^(fma|usapho)-/.test(id)).length >= 10);
  add('polymath', ids.filter(id => OTHER_SUBJECTS.test(id)).length >= 5);
  add('samraman_sang', ['ipho', 'apho', 'eupho'].every(k => has(k)));
  add('ipsi_master', has('ap1', 'ap2', 'apcm', 'apce') && has('fma', 'usapho') && has('jeem', 'jeea'));
  const [p, c, ai, sk] = await Promise.all([
    one('SELECT COUNT(*) AS n FROM posts WHERE user_id=?', userId),
    one('SELECT COUNT(*) AS n FROM comments WHERE user_id=?', userId),
    one('SELECT COUNT(*) AS n FROM ai_usage WHERE user_id=? AND blocked IS NULL', userId),
    one('SELECT MAX(rating) AS r FROM practice_skills WHERE user_id=?', userId)]);
  const posts = p?.n | 0, comments = c?.n | 0, aiAsk = ai?.n | 0;
  add('friendly_neighborhood', posts >= 5 && comments >= 5);
  add('haneuls_buddy', aiAsk >= 10);
  add('grandmaster', listRating(sk?.r || 0) >= GRANDMASTER_SHOWN);
  return { earned, posts, comments, aiAsk };
}

/* record what is new; its token waits for the member (wait), or is paid at once when the row was new */
export async function claimAchievements(env, userId, deviceIds, t, wait = false) {
  await ensureAchSchema(env);
  const counted = await serverEarned(env, userId);
  const device = (Array.isArray(deviceIds) ? deviceIds : []).filter(id => typeof id === 'string' && DEVICE_ONLY.includes(id));
  const want = [...new Set([...counted.earned, ...device])].slice(0, 120);
  const fresh = [];
  for (const id of want) {
    const r = await env.DB.prepare('INSERT OR IGNORE INTO user_achievements(user_id,ach_id,earned_at,pending) VALUES(?,?,?,?) RETURNING ach_id').bind(userId, id, t, wait ? 1 : 0).all();
    if ((r.results || []).length) { fresh.push(id); if (!wait) await giveTenths(env, userId, ACH_REWARD, 'achievement', id, t); }
  }
  const have = ((await env.DB.prepare('SELECT ach_id FROM user_achievements WHERE user_id=? ORDER BY earned_at').bind(userId).all()).results || []).map(r => r.ach_id);
  return { earned: have, new: fresh, pending: wait, reward: ACH_REWARD / 10, posts: counted.posts, comments: counted.comments, ai_asks: counted.aiAsk };
}

/* the waiting tokens accepted: the named achievements, or all of them (ids = null); each is paid once however often it is asked */
export async function acceptRewards(env, userId, ids, t) {
  await ensureAchSchema(env);
  const waiting = ((await env.DB.prepare('SELECT ach_id FROM user_achievements WHERE user_id=? AND pending=1 ORDER BY earned_at').bind(userId).all()).results || []).map(r => r.ach_id);
  const want = ids === null ? waiting : waiting.filter(id => ids.includes(id));
  const accepted = want.length ? await claimTenths(env, userId, ACH_REWARD, 'achievement', want, t, id => env.DB.prepare('UPDATE user_achievements SET pending=0 WHERE user_id=? AND ach_id=? AND pending=1 RETURNING ach_id').bind(userId, id)) : [];
  return { accepted, added: accepted.length * ACH_REWARD / 10, left: waiting.length - want.length, tokens: await tokensOf(env, userId) };
}

export function createAchievementRouter({ HttpError, needUser, limit, now }) {
  return async function achievementRoute(p, m, body, me, req, env) {
    if (p !== '/api/me/achievements' && p !== '/api/me/achievements/claim') return undefined;
    needUser(me);
    if (p.endsWith('/claim')) {
      if (m !== 'POST') throw new HttpError(405, 'method_not_allowed');
      const ids = body?.all === true ? null : Array.isArray(body?.ids) ? body.ids.filter(x => typeof x === 'string').slice(0, 120) : [];
      if (ids && !ids.length) throw new HttpError(400, 'bad_ids');
      await limit(env, 'ach-claim:' + me.id, 120, 3600);
      return acceptRewards(env, me.id, ids, now());
    }
    if (m === 'GET') {
      await ensureAchSchema(env);
      const have = ((await env.DB.prepare('SELECT ach_id FROM user_achievements WHERE user_id=? ORDER BY earned_at').bind(me.id).all()).results || []).map(r => r.ach_id);
      return { earned: have, reward: ACH_REWARD / 10 };
    }
    if (m !== 'POST') throw new HttpError(405, 'method_not_allowed');
    await limit(env, 'ach:' + me.id, 60, 3600);
    return claimAchievements(env, me.id, body?.device, now(), body?.claim === true);
  };
}
