'use strict';
/* scan.js: a photo of a whole page. Signed in, the reader's problems are shown as cut-outs, any of which can be picked,
   and only the picked ones are searched; a long olympiad problem is one cut-out. Signed out, the phone cuts the page
   into its blocks of print. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
let chromium = null; try { ({chromium} = require('playwright')); } catch (e) {}
const SRC = fs.readFileSync(path.join(__dirname, '..', 'scan.js'), 'utf8');
const skip = {skip: !chromium && 'playwright is not installed'};

async function open(b, problems, page) {
  const p = await b.newPage({viewport: {width: 400, height: 860}}), asked = [], errors = [];
  p.on('pageerror', e => errors.push(e.message));
  await p.route('https://site.test/**', r => r.request().url().endsWith('/') ? r.fulfill({contentType: 'text/html', body: '<!doctype html><html lang="ko"><body></body></html>'}) : r.fulfill({status: 404, body: ''}));
  await p.route(/problem-bank/, r => { const q = r.request().postDataJSON(); asked.push(q); r.fulfill({json: {items: []}, headers: {'access-control-allow-origin': '*'}}); });
  await p.goto('https://site.test/');
  await p.evaluate(([problems, page]) => {
    if (problems) localStorage.setItem('hlCmTok', 'token-of-the-test');
    window.cmApi = async (m, u) => u === '/scan/locate' ? {id: 1, problems, page} : {};
  }, [problems, page]);
  await p.addScriptTag({content: SRC});
  await p.evaluate(() => {
    window.HL_SCAN.open('find');
    const c = document.createElement('canvas'); c.width = 900; c.height = 1200;
    const g = c.getContext('2d'); g.fillStyle = '#eee'; g.fillRect(0, 0, 900, 1200); g.fillStyle = '#222';
    for (const [y, n] of [[120, 4], [470, 4], [880, 3]]) for (let i = 0; i < n; i++) for (let x = 90; x < 820; x += 26) g.fillRect(x, y + i * 34, 18, 16);
    return new Promise(ok => c.toBlob(blob => { const d = new DataTransfer(); d.items.add(new File([blob], 'a.png', {type: 'image/png'}));
      const i = document.querySelector('.hlsc input[type=file]'); i.files = d.files; i.dispatchEvent(new Event('change', {bubbles: true})); ok(); }));
  });
  await p.waitForSelector('.hlsc-cut');
  return {p, asked, errors};
}
const pb = (label, y, h) => ({label, box: {x: .1, y, w: .8, h}, text: `Problem ${label}: a block slides down an incline.`});

test('every problem of the page is a cut-out; the picked ones are searched', skip, async () => {
  const b = await chromium.launch();
  try {
    const {p, asked, errors} = await open(b, [pb('4.41', .1, .13), pb('4.42', .39, .13), pb('4.43', .73, .1)], null);
    assert.equal(await p.locator('.hlsc-cut').count(), 3); assert.equal(await p.locator('.hlsc-pb').count(), 3);
    assert.equal(await p.locator('.hlsc-guide').count(), 0, 'no small frame to aim with');
    assert.equal((await p.locator('.hlsc-big').innerText()).trim(), '모두 검색 (3)');
    await p.locator('.hlsc-pb[data-i="1"]').click(); await p.locator('.hlsc-cut[data-i="2"]').click();
    assert.deepEqual(await p.locator('.hlsc-cut').evaluateAll(x => x.map(e => e.getAttribute('aria-pressed'))), ['false', 'true', 'true']);
    await p.locator('.hlsc-big').click(); await p.waitForSelector('.hlsc-mp');
    assert.deepEqual(await p.locator('.hlsc-mph b').allInnerTexts(), ['문제 4.42', '문제 4.43']);
    assert.equal(asked.length, 3, 'every problem was searched ahead, once');
    /* back to the cut-outs, with what was picked */
    await p.locator('[data-a=cuts]').click(); assert.equal((await p.locator('.hlsc-big').innerText()).trim(), '선택한 문제 검색 (2)');
    await p.locator('[data-a=hand]').click(); await p.locator('[data-a=addcut]').click(); assert.equal(await p.locator('.hlsc-cut').count(), 4);
    assert.deepEqual(errors, []);
  } finally { await b.close(); }
});

test('a long olympiad problem is one cut-out, searched with its page heading; signed out the phone cuts the blocks', skip, async () => {
  const b = await chromium.launch();
  try {
    const one = await open(b, [{...pb('Q2', .08, .8), whole: true}], {contest: 'IPhO 2019', year: '2019', code: 'Q2'});
    assert.equal(await one.p.locator('.hlsc-cut[aria-pressed=true]').count(), 1);
    await one.p.locator('.hlsc-big').click(); await one.p.waitForSelector('.hlsc-tabs');
    assert.equal(one.asked[0].label, undefined); assert.equal(one.asked[0].page.code, 'Q2');
    const out = await open(b, null, null);
    assert.equal(await out.p.locator('.hlsc-cut').count(), 3);
    assert.deepEqual([...one.errors, ...out.errors], []);
  } finally { await b.close(); }
});

/* the server's answer in lines: the boxes can be picked while the texts are still read; a book's number and words settle a
   match the letters do not show; similar problems are made from what was picked */
test('boxes first, texts later; a match by number; similar problems with a second solve', skip, async () => {
  const b = await chromium.launch();
  try {
    const p = await b.newPage({viewport: {width: 400, height: 860}}), errors = [], made = []; p.on('pageerror', e => errors.push(e.message));
    const Q = 'q_' + 'a'.repeat(64), CORS = {'access-control-allow-origin': '*', 'access-control-allow-headers': '*'};
    await p.route('https://site.test/**', r => { const u = new URL(r.request().url()); if (u.pathname === '/math-input.js') return r.fulfill({contentType: 'text/javascript', body: fs.readFileSync(path.join(__dirname, '..', 'math-input.js'), 'utf8')});
      return u.pathname === '/' ? r.fulfill({contentType: 'text/html', body: '<!doctype html><html lang="ko" data-theme="dark"><body></body></html>'}) : r.fulfill({status: 404, body: ''}); });
    await p.route(/problem-bank/, r => { if (r.request().method() === 'OPTIONS') return r.fulfill({status: 204, headers: CORS}); const q = r.request().postDataJSON();
      r.fulfill({json: {items: [{id: Q, match: .22, label_match: true, number_match: q.label === '3.18', score: 16, snippet: '등전위면이 구면임을 보여라', source_title: 'A Guide to Physics Problems, Part 1', original_number: '3.18'}]}, headers: CORS}); });
    await p.goto('https://site.test/');
    await p.evaluate(() => {
      localStorage.setItem('hlCmTok', 'token-of-the-test'); window.cmBase = () => 'https://api.test'; window.asked = [];
      const real = window.fetch;
      window.fetch = (u, o) => String(u) !== 'https://api.test/api/scan/locate' ? real(u, o) : Promise.resolve(new Response(new ReadableStream({start(c) {
        const say = x => c.enqueue(new TextEncoder().encode(JSON.stringify(x) + '\n')), box = y => ({x: .1, y, w: .8, h: .13});
        say({cuts: [{box: box(.1), label: '3.18'}, {box: box(.39), label: '3.19'}]});
        window.finish = () => { say({id: 5, problems: [{box: box(.1), label: '3.18', text: '반복된 전기용량 (Stony Brook) 두 점전하의 등퍼텐셜면이 구임을 보여라.'}, {box: box(.39), label: '3.19', text: '두 도체 사이의 저항을 구하라. 전도도는 일정하다.'}]}); c.close(); };
      }}), {headers: {'Content-Type': 'application/x-ndjson'}}));
      window.cmApi = async (m, u, body) => { if (u === '/learn/variants') { window.asked.push(body); return {left: 1, variants: [{q: 'A new problem', answer: '4.9', unit: 'm', sol: 'half g', check: '4.905'}, {q: 'Another one', answer: '10', check: '12'}]}; } return u === '/scan/match' ? {verdict: null} : {}; };
    });
    await p.addScriptTag({content: SRC});
    await p.evaluate(() => { window.HL_SCAN.open('find'); const c = document.createElement('canvas'); c.width = 900; c.height = 1200; c.getContext('2d').fillRect(0, 0, 10, 10);
      c.toBlob(blob => { const d = new DataTransfer(); d.items.add(new File([blob], 'a.png', {type: 'image/png'})); const i = document.querySelector('.hlsc input[type=file]'); i.files = d.files; i.dispatchEvent(new Event('change', {bubbles: true})); }); });
    await p.waitForSelector('.hlsc-cut'); assert.equal(await p.locator('.hlsc-cut').count(), 2, 'before any text was read');
    await p.locator('.hlsc-cut[data-i="0"]').click(); await p.locator('.hlsc-big').click(); await p.waitForSelector('.hlsc-wt');
    await p.evaluate(() => window.finish()); await p.waitForSelector('.hlsc-item');
    assert.match(await p.locator('.hlsc-item .meta').first().innerText(), /같은 문제[\s\S]*번호와 내용이 같아요/);
    /* dark theme: no light text on a white card */
    const lum = await p.evaluate(() => [...document.querySelectorAll('.hlsc-head,.hlsc-item,.hlsc-item .txt,.hlsc-item .meta b')].map(e => { const c = getComputedStyle(e), n = v => (v.match(/[\d.]+/g) || []).slice(0, 3).reduce((a, x) => a + +x, 0); return [n(c.color), c.backgroundColor === 'rgba(0, 0, 0, 0)' ? null : n(c.backgroundColor)]; }));
    for (const [ink, paper] of lum) { assert.ok(ink > 500); if (paper !== null) assert.ok(paper < 200); }
    await p.locator('[data-a=cuts]').click(); await p.locator('.hlsc-cut[data-i="1"]').click(); await p.locator('.hlsc-big').click(); await p.waitForSelector('.hlsc-mp');
    assert.match(await p.locator('.hlsc-mph').first().innerText(), /문제 3\.18 · Stony Brook 기출/); assert.match(await p.locator('.hlsc-item .src').first().innerText(), /Guide to Physics Problems/);
    /* similar problems from both */
    await p.locator('[data-a=make]').click(); await p.locator('[data-how=mode][data-v=context]').click(); await p.locator('[data-how=n][data-v="2"]').click(); await p.locator('[data-a=makego]').click();
    await p.waitForSelector('[data-a=makeagain]');
    const sent = await p.evaluate(() => window.asked); assert.equal(sent.length, 2); assert.equal(sent[0].mode, 'context'); assert.equal(sent[0].n, 2); assert.match(sent[0].source.q, /Stony Brook/);
    assert.equal(await p.locator('.hlsc-made').count(), 4); assert.equal(await p.locator('.hlsc-made .chk.no').count(), 2, 'a second solve that disagrees is said so');
    await p.locator('[data-a=list]').click(); await p.waitForSelector('.hlsc-item');
    assert.deepEqual(errors, []);
  } finally { await b.close(); }
});
