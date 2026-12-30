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
    assert.deepEqual(asked.map(x => x.label).sort(), ['4.42', '4.43']);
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
