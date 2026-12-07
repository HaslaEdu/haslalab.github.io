'use strict';
/* ai-chat.js: photos in Haneul's chat (camera or album button, paste, drop; shrunk before sending; thumbnails with remove;
   at most three) and «참고한 문제» under an answer built on HaslaLab's own problems. Loaded in jsdom with a stub canvas. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const {JSDOM} = require('node:module').createRequire(path.resolve(__dirname, '../community/package.json'))('jsdom');
const SRC = fs.readFileSync(path.join(__dirname, '..', 'ai-chat.js'), 'utf8');

function page({coarse = false, webp = true, answer = {}} = {}) {
  const dom = new JSDOM('<!doctype html><html lang="ko"><head></head><body></body></html>', {url: 'https://haslalab.org/#/learn/practice?item=ap1-u1-001', runScripts: 'outside-only', pretendToBeVisual: true});
  const w = dom.window, sent = [], encoded = [];
  w.matchMedia = q => ({matches: coarse && /pointer:coarse/.test(q), addEventListener() {}, removeEventListener() {}});
  w.createImageBitmap = async () => ({width: 4032, height: 3024, close() {}});
  w.HTMLCanvasElement.prototype.getContext = () => ({fillRect() {}, drawImage() {}, fillStyle: ''});
  /* a «photo» of width × height at quality q weighs about 0.4 byte a pixel at q = 1; a browser that cannot write WebP
     hands back PNG, as Safari does */
  w.HTMLCanvasElement.prototype.toBlob = function (cb, type, q) {
    encoded.push({w: this.width, h: this.height, type, q});
    const out = type === 'image/webp' && !webp ? 'image/png' : type, n = Math.round(this.width * this.height * (q || 1) * 0.4);
    setTimeout(() => cb(new w.Blob([new Uint8Array(n)], {type: out})), 0);
  };
  w.HTMLCanvasElement.prototype.toDataURL = () => 'data:image/jpeg;base64,/9j/4AAQSkZJRg==';
  w.fetch = async (url, init = {}) => {
    sent.push({url: String(url), body: init.body ? JSON.parse(init.body) : null});
    if (/\/api\/ai\/chat$/.test(url)) return {ok: true, headers: {get: () => 'application/json'}, json: async () => ({answer: '같이 보자!', sources: [], id: null,
      refs: [{title: 'AP Physics 1 · ap1-u1-001', url: 'https://haslalab.org/#/learn/practice?item=ap1-u1-001'}, {title: 'bad', url: 'https://evil.example/x'}],
      photo: {text: '[사진 1장에서 읽은 내용]\n카트가 정지 상태에서 출발한다'}, ...answer})};
    return {ok: false, status: 404, headers: {get: () => ''}, json: async () => ({})};
  };
  w.eval(SRC);
  w.document.querySelector('.hlai-btn').click();
  const $ = s => w.document.querySelector(s);
  const file = (name = 'a.jpg', type = 'image/jpeg') => new w.File([new Uint8Array(10)], name, {type});
  const choose = async (input, files) => { Object.defineProperty(input, 'files', {value: files, configurable: true}); input.dispatchEvent(new w.Event('change')); await settle(); };
  const settle = () => new Promise(r => setTimeout(r, 30));
  return {w, $, sent, encoded, file, choose, settle};
}

test('the photo button: camera or album on a phone, the file chooser on a computer', async () => {
  const P = page({coarse: true});
  const cam = P.$('[data-in=camera]'), album = P.$('[data-in=album]');
  assert.equal(cam.getAttribute('accept'), 'image/*');
  assert.equal(cam.getAttribute('capture'), 'environment');
  assert.equal(album.getAttribute('accept'), 'image/*');
  assert.ok(album.hasAttribute('multiple') && !album.hasAttribute('capture'), 'the album is not forced to the camera');
  assert.equal(P.$('[data-a=pic]').getAttribute('aria-label'), '사진 올리기');
  let opened = '';
  cam.click = () => { opened = 'camera'; }; album.click = () => { opened = 'album'; };
  P.$('[data-a=pic]').click();
  assert.equal(P.$('.hlai-pmenu').hidden, false, 'a phone gets the menu');
  P.$('[data-a=take]').click();
  assert.equal(opened, 'camera');
  assert.equal(P.$('.hlai-pmenu').hidden, true);
  P.$('[data-a=pic]').click(); P.$('[data-a=pick]').click();
  assert.equal(opened, 'album');
  const D = page();
  let chooser = false; D.$('[data-in=album]').click = () => { chooser = true; };
  D.$('[data-a=pic]').click();
  assert.equal(chooser, true, 'a computer opens the chooser at once');
});

test('photos are shrunk before sending, shown as thumbnails that can be removed, at most three', async () => {
  const P = page();
  await P.choose(P.$('[data-in=album]'), [P.file()]);
  const thumbs = () => P.w.document.querySelectorAll('.hlai-pics .hlai-pv');
  assert.equal(thumbs().length, 1);
  const big = P.encoded[0];
  assert.equal(Math.max(big.w, big.h), 1600, 'long side 1600 px');
  assert.equal(big.type, 'image/webp');
  assert.equal(P.$('.hlai-pv img').getAttribute('src').startsWith('data:image/jpeg;base64,'), true);
  thumbs()[0].querySelector('button').click();
  assert.equal(thumbs().length, 0);
  assert.equal(P.$('.hlai-pics').hidden, true);
  await P.choose(P.$('[data-in=album]'), [P.file('1.jpg'), P.file('2.png', 'image/png'), P.file('3.webp', 'image/webp'), P.file('4.jpg')]);
  assert.equal(thumbs().length, 3);
  assert.match(P.$('.hlai-pics small').textContent, /3장까지/);
  await P.choose(P.$('[data-in=album]'), [P.file('note.txt', 'text/plain')]);
  assert.equal(thumbs().length, 3, 'not an image: ignored');
});

test('without WebP the photo is JPEG; a big photo is made smaller until it is under 1 MB', async () => {
  const P = page({webp: false});
  await P.choose(P.$('[data-in=album]'), [P.file()]);
  assert.ok(P.encoded.some(e => e.type === 'image/jpeg'), 'falls back to JPEG');
  const Q = page();
  Q.w.HTMLCanvasElement.prototype.toBlob = function (cb, type, q) {
    Q.encoded.push({w: this.width, h: this.height, type, q});
    setTimeout(() => cb(new Q.w.Blob([new Uint8Array(Math.round(this.width * this.height * q * 0.9))], {type})), 0);
  };
  await Q.choose(Q.$('[data-in=album]'), [Q.file()]);
  const last = Q.encoded.at(-1);
  assert.ok(last.w * last.h * last.q * 0.9 <= 950 * 1024, 'under the limit');
  assert.ok(Math.max(last.w, last.h) < 1600, 'smaller than the first try');
});

test('paste and drop add photos on a computer', async () => {
  const P = page();
  const ta = P.$('.hlai-f textarea');
  const paste = new P.w.Event('paste', {cancelable: true});
  Object.defineProperty(paste, 'clipboardData', {value: {files: [P.file('clip.png', 'image/png')]}});
  ta.dispatchEvent(paste); await P.settle();
  assert.equal(paste.defaultPrevented, true);
  const drop = new P.w.Event('drop', {cancelable: true, bubbles: true});
  Object.defineProperty(drop, 'dataTransfer', {value: {types: ['Files'], files: [P.file('d.jpg')]}});
  P.$('.hlai-log').dispatchEvent(drop); await P.settle();
  assert.equal(P.w.document.querySelectorAll('.hlai-pics .hlai-pv').length, 2);
});

test('sending: the photos and the page go to the Worker; the saved chat keeps thumbnails and the text read, and shows «참고한 문제»', async () => {
  const P = page();
  await P.choose(P.$('[data-in=album]'), [P.file()]);
  P.$('.hlai-f button[type=submit]').click();
  await P.settle(); await P.settle();
  const req = P.sent.find(s => /\/api\/ai\/chat$/.test(s.url)).body;
  assert.equal(req.images.length, 1);
  assert.match(req.images[0], /^data:image\/webp;base64,/);
  assert.equal(req.messages.at(-1).content, '사진 속 문제를 설명해 줘.', 'a photo alone still asks');
  assert.equal(req.page, '#/learn/practice?item=ap1-u1-001');
  assert.equal(P.w.document.querySelectorAll('.hlai-pics .hlai-pv').length, 0, 'sent photos leave the input');
  const saved = JSON.parse(P.w.localStorage.getItem('hlAiChats'))[0].messages;
  assert.deepEqual(saved[0].photos, ['data:image/jpeg;base64,/9j/4AAQSkZJRg==']);
  assert.match(saved[0].photoText, /카트가 정지/);
  assert.ok(!JSON.stringify(saved).includes('image/webp'), 'the full photo is not kept');
  const refs = P.$('.hlai-refs');
  assert.equal(refs.firstChild.textContent, '참고한 문제');
  assert.deepEqual([...refs.querySelectorAll('a')].map(a => a.href), ['https://haslalab.org/#/learn/practice?item=ap1-u1-001'], 'only site links');
  assert.ok(P.$('.hlai-m.u .hlai-thumbs img'));
  /* the next question sends the earlier photo as the text read from it, not the photo */
  P.$('.hlai-f textarea').value = '2번은?';
  P.$('.hlai-f button[type=submit]').click();
  await P.settle(); await P.settle();
  const next = P.sent.filter(s => /\/api\/ai\/chat$/.test(s.url)).at(-1).body;
  assert.equal(next.images, undefined);
  assert.match(next.messages[0].content, /카트가 정지/);
});

test('work mode has no photo button; English labels follow the page', async () => {
  const P = page();
  P.w.document.documentElement.lang = 'en';
  await P.settle();
  assert.equal(P.$('[data-a=pic]').getAttribute('aria-label'), 'Add a photo');
  assert.equal(P.$('[data-a=take]').textContent, 'Take a photo');
  assert.match(SRC, /refs: 'Problems used'/);
  const W = page();
  W.$('[data-a=close]').click();
  W.w.location.hash = '#/workshop/make'; await W.settle();
  W.w.document.querySelector('.hlai-btn').click();
  assert.equal(W.$('[data-a=work]').getAttribute('aria-pressed'), 'true');
  assert.equal(W.$('[data-a=pic]').hidden, true);
});
