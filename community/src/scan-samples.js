/* Photos from the camera search (scan.js), kept to check and improve the search (privacy.html: "사진 검색 사진").
   Every signed-in member's photo is kept for SERVICE_KEEP_SEC (90 days): the whole photo (downscaled on the phone),
   the box the member cut out, the transcript the OCR (Gemini) made, the problems the search offered and the one the
   member opened. Only the photos of members who switched on "사진 검색 AI 학습 활용" (user_consents.scan_train_ok)
   are marked for training (train=1) and kept up to TRAIN_KEEP_SEC (a year); switching it off unmarks them at once,
   so they fall back to the 90 days. Deleting the account deletes them all.
   Files go to R2 (LAB_PAGES, under scan/); rows to D1 (scan_samples).
   Routes (signed in):
     POST  /api/scan/samples           multipart image + meta {crop:{x,y,w,h} (0–1), lang}  → {id, train}
     PATCH /api/scan/samples/:id       {ocr_text?, ocr_model?, results?:[{id,sim}], chosen?}   → {ok}
     GET   /api/scan/consent           → {train}
     POST  /api/scan/consent {train}   → {train} */
import { TERMS_VERSION, TRAIN_KEEP_SEC, ensureConsentSchema } from './consent.js';

export const SERVICE_KEEP_SEC = 90 * 86400;
export const SCAN_IMAGE_MAX = 3 * 1024 * 1024, SCAN_DAILY = 200;
export const SCAN_SCHEMA = [
  `CREATE TABLE IF NOT EXISTS scan_samples (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     user_id INTEGER NOT NULL,
     r2_key TEXT NOT NULL,
     mime TEXT NOT NULL,
     bytes INTEGER NOT NULL,
     crop TEXT,
     lang TEXT,
     ocr_text TEXT,
     ocr_model TEXT,
     results TEXT,
     chosen TEXT,
     train INTEGER NOT NULL DEFAULT 0,
     created_at INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS scan_samples_user ON scan_samples(user_id, id)`,
  `CREATE INDEX IF NOT EXISTS scan_samples_age ON scan_samples(train, created_at)`,
];
const ready = new WeakSet();
export async function ensureScanSchema(env) {
  if (ready.has(env.DB)) return;
  for (const sql of SCAN_SCHEMA) await env.DB.prepare(sql).run();
  await ensureConsentSchema(env.DB);
  try { await env.DB.prepare('ALTER TABLE user_consents ADD COLUMN scan_train_ok INTEGER NOT NULL DEFAULT 0').run(); }
  catch (e) { if (!/duplicate column/i.test(String(e?.message || e))) throw e; }
  ready.add(env.DB);
}
function imageType(b) {
  if (b.length >= 3 && b[0] === 255 && b[1] === 216 && b[2] === 255) return 'image/jpeg';
  if (b.length >= 8 && b[0] === 137 && b[1] === 80 && b[2] === 78 && b[3] === 71) return 'image/png';
  if (b.length >= 12 && String.fromCharCode(...b.subarray(0, 4)) === 'RIFF' && String.fromCharCode(...b.subarray(8, 12)) === 'WEBP') return 'image/webp';
  return null;
}
const unit = v => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 1 ? Math.round(v * 10000) / 10000 : null;
export function cleanCrop(c) {
  if (!c || typeof c !== 'object') return null;
  const out = { x: unit(c.x), y: unit(c.y), w: unit(c.w), h: unit(c.h) };
  return Object.values(out).every(v => v !== null) && out.w > 0 && out.h > 0 ? out : null;
}
export function cleanResults(list) {
  if (!Array.isArray(list)) return null;
  return list.slice(0, 20).map(x => ({ id: String(x?.id ?? '').slice(0, 80), sim: unit(x?.sim) ?? 0 })).filter(x => x.id);
}
const cleanLang = l => typeof l === 'string' && /^[a-z]{2,3}$/.test(l) ? l : null;

export async function scanTrainOn(env, userId) {
  return !!(await env.DB.prepare('SELECT 1 AS y FROM user_consents WHERE user_id=? AND terms_version=? AND scan_train_ok=1').bind(userId, TERMS_VERSION).first());
}
async function dropKeys(env, keys) {
  if (!keys.length || !env.LAB_PAGES) return;
  for (let i = 0; i < keys.length; i += 900) await env.LAB_PAGES.delete(keys.slice(i, i + 900));
}
/* account deletion: the files first, then the rows */
export async function scanForgetUser(env, userId) {
  await ensureScanSchema(env);
  const rows = (await env.DB.prepare('SELECT r2_key FROM scan_samples WHERE user_id=?').bind(userId).all()).results || [];
  await dropKeys(env, rows.map(r => r.r2_key));
  await env.DB.prepare('DELETE FROM scan_samples WHERE user_id=?').bind(userId).run();
}
/* the 15-minute sweep: service copies after 90 days, training copies after a year */
export async function scanPurge(env, t) {
  await ensureScanSchema(env);
  const old = (await env.DB.prepare('SELECT id,r2_key FROM scan_samples WHERE (train=0 AND created_at<?) OR created_at<? LIMIT 500')
    .bind(t - SERVICE_KEEP_SEC, t - TRAIN_KEEP_SEC).all()).results || [];
  if (!old.length) return 0;
  await dropKeys(env, old.map(r => r.r2_key));
  for (let i = 0; i < old.length; i += 90) {
    const ids = old.slice(i, i + 90).map(r => r.id);
    await env.DB.prepare(`DELETE FROM scan_samples WHERE id IN (${ids.map(() => '?').join(',')})`).bind(...ids).run();
  }
  return old.length;
}

export function createScanRouter({ HttpError, needUser, now, limit }) {
  const bad = c => { throw new HttpError(400, c); };
  return async function scanRoute(p, m, body, me, req, env) {
    if (!p.startsWith('/api/scan/')) return undefined;
    let r;
    if (p === '/api/scan/consent') {
      needUser(me); await ensureScanSchema(env);
      if (m === 'GET') return { train: await scanTrainOn(env, me.id) };
      if (m !== 'POST') throw new HttpError(405, 'method_not_allowed');
      if (typeof body?.train !== 'boolean') bad('bad_train');
      await limit(env, 'scan-consent:' + me.id, 20, 600);
      const t = now();
      const changed = await env.DB.prepare('UPDATE user_consents SET scan_train_ok=? WHERE user_id=? AND terms_version=?').bind(body.train ? 1 : 0, me.id, TERMS_VERSION).run();
      if (!changed.meta?.changes) throw new HttpError(403, 'consent_required');
      /* off: nothing already kept is used for training any more; on: only later photos are */
      if (!body.train) await env.DB.prepare('UPDATE scan_samples SET train=0 WHERE user_id=?').bind(me.id).run();
      return { train: body.train, at: t };
    }
    if (p === '/api/scan/samples' && m === 'POST') {
      needUser(me); await ensureScanSchema(env);
      if (!env.LAB_PAGES) throw new HttpError(503, 'storage_unavailable');
      await limit(env, 'scan-sample:' + me.id, SCAN_DAILY, 86400);
      let form; try { form = await req.formData(); } catch (e) { bad('bad_form'); }
      const image = form.get('image');
      if (!image || typeof image === 'string' || typeof image.arrayBuffer !== 'function') bad('bad_image');
      if (image.size > SCAN_IMAGE_MAX) throw new HttpError(413, 'image_too_big');
      const buf = new Uint8Array(await image.arrayBuffer()), mime = imageType(buf);
      if (!mime) bad('bad_image');
      let meta = {}; try { meta = JSON.parse(String(form.get('meta') || '{}')); } catch (e) { bad('bad_meta'); }
      const t = now(), d = new Date(t * 1000).toISOString().slice(0, 7);
      const key = `scan/${d}/${crypto.randomUUID()}.${mime.split('/')[1]}`;
      await env.LAB_PAGES.put(key, buf, { httpMetadata: { contentType: mime } });
      const train = await scanTrainOn(env, me.id);
      const crop = cleanCrop(meta.crop);
      const res = await env.DB.prepare('INSERT INTO scan_samples(user_id,r2_key,mime,bytes,crop,lang,train,created_at) VALUES(?,?,?,?,?,?,?,?)')
        .bind(me.id, key, mime, buf.length, crop ? JSON.stringify(crop) : null, cleanLang(meta.lang), train ? 1 : 0, t).run();
      return { id: res.meta.last_row_id, train };
    }
    if ((r = /^\/api\/scan\/samples\/(\d+)$/.exec(p)) && m === 'PATCH') {
      needUser(me); await ensureScanSchema(env);
      const id = +r[1], row = await env.DB.prepare('SELECT user_id FROM scan_samples WHERE id=?').bind(id).first();
      if (!row) throw new HttpError(404, 'not_found');
      if (row.user_id !== me.id) throw new HttpError(403, 'forbidden');
      const sets = [], args = [];
      if (typeof body?.ocr_text === 'string') { sets.push('ocr_text=?'); args.push(body.ocr_text.slice(0, 12000)); }
      if (typeof body?.ocr_model === 'string') { sets.push('ocr_model=?'); args.push(body.ocr_model.slice(0, 80)); }
      const results = cleanResults(body?.results);
      if (results) { sets.push('results=?'); args.push(JSON.stringify(results)); }
      if (typeof body?.chosen === 'string' || body?.chosen === null) { sets.push('chosen=?'); args.push(body.chosen ? body.chosen.slice(0, 80) : null); }
      if (!sets.length) bad('nothing_to_save');
      await env.DB.prepare(`UPDATE scan_samples SET ${sets.join(',')} WHERE id=?`).bind(...args, id).run();
      return { ok: true };
    }
    return undefined;
  };
}
