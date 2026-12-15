'use strict';
/* scan.js: the auto-crop keeps the one block of text lines nearest the middle of the photo (not the paragraphs above and
   below, not a tall drawing between them), and 유사도 rates a problem's text against what was read from the photo. Runs in
   Chromium (the crop reads pixels from a canvas). */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
let chromium = null; try { ({chromium} = require('playwright')); } catch (e) {}
const SRC = fs.readFileSync(path.join(__dirname, '..', 'scan.js'), 'utf8');

test('auto-crop and similarity', {skip: !chromium && 'playwright is not installed'}, async () => {
  const b = await chromium.launch();
  try {
    const p = await b.newPage();
    await p.setContent('<!doctype html><html lang="ko"><body></body></html>');
    await p.addScriptTag({content: SRC});
    const r = await p.evaluate(() => {
      /* a page photo: three paragraphs of «text» lines, a tall scribble between the 2nd and 3rd, a grey cast */
      const c = document.createElement('canvas'); c.width = 900; c.height = 1200;
      const g = c.getContext('2d'); g.fillStyle = '#c9c4b8'; g.fillRect(0, 0, 900, 1200); g.fillStyle = '#222';
      const para = (y, n) => { for (let i = 0; i < n; i++) for (let x = 90; x < 820; x += 26) g.fillRect(x, y + i * 34, 18, 16); };
      para(120, 4); para(470, 4); para(880, 3);
      g.lineWidth = 3; g.strokeStyle = '#333'; g.beginPath(); for (let i = 0; i < 40; i++) g.lineTo(200 + i * 12, 660 + (i % 2 ? 0 : 150)); g.stroke();
      const box = window.HL_SCAN.autoCrop(c, 0.45);
      const sim = window.HL_SCAN.similarity;
      return {box, same: sim('x축을 따라 점전하 ±q가 간격 a로 번갈아 놓여 한없이 긴 사슬', 'x축을 따라 점전하 ±q가 간격 $a$로 번갈아 놓여 한없이 긴 사슬을 이룬다'),
        other: sim('x축을 따라 점전하 ±q가 간격 a로 번갈아 놓여', 'A block slides down a frictionless incline of angle θ'), empty: sim('', 'abc')};
    });
    assert.ok(r.box, 'a block was found');
    const top = r.box.y * 1200, bottom = (r.box.y + r.box.h) * 1200;
    assert.ok(top > 400 && top < 480, `starts at the middle paragraph (${top})`);
    assert.ok(bottom > 570 && bottom < 650, `ends before the drawing (${bottom})`);
    assert.ok(r.box.x * 900 < 95 && (r.box.x + r.box.w) * 900 > 815, 'keeps the whole width of the lines');
    assert.ok(r.same > 0.85, `same text rates high (${r.same})`);
    assert.ok(r.other < 0.2, `different text rates low (${r.other})`);
    assert.equal(r.empty, 0);
  } finally { await b.close(); }
});
