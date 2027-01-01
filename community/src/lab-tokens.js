// Token arithmetic uses integer tenths. Existing SQLite INTEGER-affinity columns
// accept a fractional token balance; no schema conversion or remote migration is needed.
// A legacy exam_half is added exactly once when a balance is next changed.
export const TOKEN_SCALE = 10;
export function tokenUnits(value) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null;
  const units = Math.round(value * TOKEN_SCALE);
  return Number.isSafeInteger(units) && Math.abs(value * TOKEN_SCALE - units) < 1e-7 ? units : null;
}
export function tokenBalance(row) {
  const units = Math.round((Number(row?.exam_tokens) || 0) * TOKEN_SCALE) + (row?.exam_half ? 5 : 0);
  return Math.max(0, units) / TOKEN_SCALE;
}
export const tokenSql = (half, prefix = '') => `(CAST(ROUND(COALESCE(${prefix}exam_tokens,0)*10) AS INTEGER)${half ? `+CASE WHEN ${prefix}exam_half<>0 THEN 5 ELSE 0 END` : ''})`;
export const tokenSet = (units, half) => `exam_tokens=(${units})/10.0${half ? ',exam_half=0' : ''}`;

/* Spending and giving tenths of a token outside an exam (a written-answer grading costs one tenth; an achievement adds
   one). The balance moves and its lab_ledger line are one batch; a spend only happens while the balance covers it. */
let halfCol = null;
async function hasHalf(env) {
  if (halfCol === null) { try { await env.DB.prepare('SELECT exam_half FROM users LIMIT 0').all(); halfCol = true; } catch (e) { halfCol = false; } }
  return halfCol;
}
export async function tokensOf(env, userId) {
  const half = await hasHalf(env);
  return tokenBalance(await env.DB.prepare(`SELECT exam_tokens${half ? ',exam_half' : ''} FROM users WHERE id=?`).bind(userId).first() || {});
}
export async function spendTenths(env, userId, units, reason, note, t) {
  const half = await hasHalf(env), bal = tokenSql(half);
  const rows = await env.DB.batch([
    env.DB.prepare(`UPDATE users SET ${tokenSet(`${bal}-?`, half)} WHERE id=? AND ${bal}>=? RETURNING id`).bind(units, userId, units),
    env.DB.prepare(`INSERT INTO lab_ledger(user_id,delta,reason,note,created_at) SELECT ?,?,?,?,? WHERE changes()>0`).bind(userId, -units / TOKEN_SCALE, reason, note || null, t),
  ]);
  return (rows[0]?.results?.length || 0) > 0;
}
/* tenths for things that wait to be accepted: mark(key) is the UPDATE that takes one (RETURNING a row only when it was
   still waiting). Taking, paying and the ledger line are one batch, each step running only when the one before changed a
   row, so a second tap or a second device pays nothing. → the keys paid */
export async function claimTenths(env, userId, units, reason, keys, t, mark) {
  const half = await hasHalf(env), bal = tokenSql(half);
  const out = await env.DB.batch(keys.flatMap(k => [
    mark(k),
    env.DB.prepare(`UPDATE users SET ${tokenSet(`${bal}+?`, half)} WHERE id=? AND changes()>0`).bind(units, userId),
    env.DB.prepare(`INSERT INTO lab_ledger(user_id,delta,reason,note,created_at) SELECT ?,?,?,?,? WHERE changes()>0`).bind(userId, units / TOKEN_SCALE, reason, k, t),
  ]));
  return keys.filter((k, i) => (out[i * 3]?.results?.length || 0) > 0);
}
export async function giveTenths(env, userId, units, reason, note, t) {
  const half = await hasHalf(env), bal = tokenSql(half);
  await env.DB.batch([
    env.DB.prepare(`UPDATE users SET ${tokenSet(`${bal}+?`, half)} WHERE id=?`).bind(units, userId),
    env.DB.prepare(`INSERT INTO lab_ledger(user_id,delta,reason,note,created_at) VALUES(?,?,?,?,?)`).bind(userId, units / TOKEN_SCALE, reason, note || null, t),
  ]);
}
