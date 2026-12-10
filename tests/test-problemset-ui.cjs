/* The rated olympiad list (problemset.js, #/problems): which actions move the 기출 레이팅 and which are a checklist. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {JSDOM} = require('../community/node_modules/jsdom');
const ROOT = path.join(__dirname, '..');
const PS = JSON.parse(fs.readFileSync(path.join(ROOT, 'practice/problemset.json'), 'utf8'));
const src = fs.readFileSync(path.join(ROOT, 'problemset.js'), 'utf8');

const written = PS.items.find(r => r[1] === 'ipho')[0];
const mc = PS.items.find(r => /^kphe-2025-2-T2a-Q\d+$/.test(r[0]))[0];
const nokey = PS.items.find(r => r[1] === 'fma')[0];

async function page({open, signedIn = true, level = 'L3', ko = true}) {
  const dom = new JSDOM('<!doctype html><body><div id="app"></div></body>', {url: 'https://haslalab.test/#/problems?open=' + encodeURIComponent(open), runScripts: 'outside-only'});
  const w = dom.window, calls = [];
  w.localStorage.setItem('hlStudyLevel', level);
  w.fetch = async () => ({ok: true, json: async () => PS});
  w.confirm = () => true;
  w.CSS = {escape: s => String(s).replace(/["\\]/g, '\\$&')};
  w.eval(src);
  const me = {rating: 1194, n: 0, solved: 0, level, marks: {}, checked: {}, deltas: {}};
  const ctx = {ko, here: () => true, me: async () => (signedIn ? {id: 5} : null), links: async () => ({}),
    api: async (m, p, b) => {
      calls.push([m, p, b]);
      if (p.startsWith('/problemset/me')) return me;
      if (p === '/problemset/stats') return {problems: {}, mc: {[mc]: 1}, mc_no_key: ['fma', 'physicsbowl', 'kphe']};
      if (p === '/problemset/mark') return {rating: 1194, delta: 0, rated: false};
      if (p === '/problemset/answer') return {counted: true, s: 1, source: 'mc', rating: 1220, correct: true, right: [true], accepted: [[3]], problem: {rating: 1500, n: 1}};
      if (p === '/problemset/giveup') return {counted: true, s: 0, source: 'giveup', rating: 1170, problem: {rating: 1500, n: 1}};
      return {};
    }};
  w.document.getElementById('app').innerHTML = w.HL_PROBLEMSET.view(ctx);
  await w.HL_PROBLEMSET.mount(ctx);
  await new Promise(r => setTimeout(r, 20));
  const row = () => w.document.querySelector(`.ps-row[data-id="${open}"]`);
  return {w, calls, row, me: () => w.document.getElementById('psMe').textContent};
}

test('a written problem: the rating moves from a server grading or "I can\'t solve it"; the marks are a checklist', async () => {
  const P = await page({open: written});
  const html = P.row().innerHTML;
  assert.match(html, /답안 채점받기/);
  assert.ok(P.row().querySelector(`a[data-grade][href="#/learn/practice?mode=list&open=${encodeURIComponent(written)}&write=1"]`));
  assert.match(html, /0\.85/);assert.match(html, /최대 0\.7/);
  assert.match(html, /못 풀겠어요/);assert.match(html, /내 체크리스트 \(레이팅 변화 없음\)/);
  assert.equal(P.row().querySelectorAll('[data-ans]').length, 0, 'no answer buttons on a written problem');
  P.row().querySelector('[data-mark="solved"]').click();
  await new Promise(r => setTimeout(r, 10));
  const post = P.calls.filter(c => c[0] === 'POST');
  assert.deepEqual(post.map(c => c[1]), ['/problemset/mark']);
  assert.match(P.row().querySelector('.ps-msg').textContent, /레이팅은 바뀌지 않습니다/);
  assert.match(P.me(), /1194/, 'the rating is unchanged');
  P.row().querySelector('[data-giveup]').click();
  await new Promise(r => setTimeout(r, 10));
  const g = P.calls.find(c => c[1] === '/problemset/giveup');
  assert.deepEqual(JSON.parse(JSON.stringify(g[2])), {id: written, level: 'L3'}, 'the level goes with the checked result');
  assert.match(P.row().querySelector('.ps-msg').textContent, /1194 → 1170/);
});

test('a keyed multiple-choice problem: 맞음/틀림 checked on the server', async () => {
  const P = await page({open: mc, level: 'L2'});
  assert.equal(P.row().querySelectorAll('[data-ans]').length, 5);
  assert.equal(P.row().querySelector('[data-grade]'), null, 'no grading for a choice problem');
  P.row().querySelector('[data-ans="3"]').click();
  await new Promise(r => setTimeout(r, 10));
  assert.deepEqual(JSON.parse(JSON.stringify(P.calls.find(c => c[1] === '/problemset/answer')[2])), {id: mc, answer: 3, level: 'L2'});
  assert.match(P.row().querySelector('.ps-msg').textContent, /맞았습니다/);
});

test('a choice problem with no key yet (F=ma) stays a checklist; a guest has no rating, only the checklist', async () => {
  const P = await page({open: nokey, ko: false});
  assert.match(P.row().innerHTML, /no answer key on the server yet/);
  assert.equal(P.row().querySelectorAll('[data-ans]').length, 0);
  const G = await page({open: written, signedIn: false, level: 'L5'});
  assert.match(G.row().innerHTML, /로그인하고 정답을 확인하거나 채점받을 때만/);
  assert.equal(G.row().querySelector('[data-giveup]'), null);
  assert.match(G.me(), /2450/, 'a guest sees the start of their level');
  G.row().querySelector('[data-mark="partial"]').click();
  await new Promise(r => setTimeout(r, 10));
  assert.equal(G.calls.filter(c => c[0] === 'POST').length, 0, 'a guest checklist stays in the browser');
  assert.equal(JSON.parse(G.w.localStorage.getItem('hlProblemset')).marks[written].r, 'partial');
});
