/* the daily rating by field: the server's field mapping is learn-path.js's, the level is its fields' mean, and the page
   (practice-tools.js dailyApplyArea) moves a field and the level the same way */
import test from 'node:test';import assert from 'node:assert/strict';import { createRequire } from 'node:module';
import { ratingAreaOf, compositeOf, RATING_FIELDS } from './src/practice-progress.js';
const require = createRequire(import.meta.url), P = require('../learn-path.js'), H = require('../practice-tools.js');
test('the server maps units to the same fields as learn-path.js', () => {
  assert.deepEqual(RATING_FIELDS, P.RATING_AREAS.map(a => a.key));
  for (const a of P.AREAS) for (const s of a.subtopics) { const u = a.key + '/' + s.key; assert.equal(ratingAreaOf(u), P.ratingAreaOf(u), u); }
  for (const f of RATING_FIELDS) assert.equal(ratingAreaOf(f + '/*'), P.ratingAreaOf(f + '/*'));
});
test('the level is the mean of its fields', () => {
  assert.equal(compositeOf({ L2: { rating: 1500 }, 'L2.em': { rating: 1400 }, 'L2.mechanics': { rating: 1601 }, 'L3.em': { rating: 2000 } }, 'L2'), 1500.5);
  assert.equal(compositeOf({ L2: { rating: 1500 } }, 'L2'), null);
  const m = { L2: { r: 1300, n: 4, dir: 0, at: 0 }, 'L2.em': { r: 1200, n: 2, dir: 0, at: 0 }, 'L2.mechanics': { r: 1400, n: 2, dir: 0, at: 0 } };
  const mv = H.dailyApplyArea(m, 'L2', 'em', 1200, 1, 'mc', 0, 1);
  assert.ok(m['L2.em'].r > 1200); assert.equal(m['L2.mechanics'].r, 1400);
  assert.equal(m.L2.r, Math.round((m['L2.em'].r + 1400) / 2 * 10) / 10); assert.equal(mv.after, m.L2.r); assert.equal(m.L2.n, 5);
  /* a field not met yet starts at the level's rating */
  H.dailyApplyArea(m, 'L2', 'optics', 1300, 0, 'mc', 0, 2); assert.ok(m['L2.optics'].r < m.L2.r + 1000 && m['L2.optics'].n === 1);
  assert.equal(H.dailyFieldR(m, 'L2', 'quantum'), m.L2.r); assert.equal(H.dailyFieldR(m, 'L2', 'em'), m['L2.em'].r);
});
