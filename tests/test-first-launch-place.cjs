'use strict';
/* the phone app's first launch: the phone's own language decides the page's, and its region decides whether Kakao and
   NAVER sign-in are the first buttons. Someone with an American phone in Seoul reads English and is not offered them first. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const between = (a, b) => { const i = html.indexOf(a), j = html.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return html.slice(i, j); };
const appLang = between('const appLang=', 'if(!UI_LANGS.includes(uiLang))'), isKorea = between('function hlIsKorea()', '/* the same once the server');
function place({languages, timeZone, ip = '', country = ''}) {
  const Intl2 = {DateTimeFormat: () => ({resolvedOptions: () => ({timeZone})})}, store = o => ({getItem: k => o[k] || null});
  return new Function('navigator', 'window', 'Intl', 'localStorage', 'sessionStorage',
    `const UI_LANGS=['ko','en','es','ja','zh','ar'];${appLang};const uiLang=appLang;${isKorea};return {lang:appLang,korea:hlIsKorea()};`)(
    {languages, language: languages[0] || '', userAgent: 'HaslaLabApp'}, {}, Intl2, store({hlCountry: country}), store({hlIpCountry: ip}));
}
test('first launch: language and sign-in buttons', () => {
  const cases = [
    ['American phone at home', {languages: ['en-US'], timeZone: 'America/New_York', ip: 'US'}, 'en', false],
    ['American phone in Seoul', {languages: ['en-US'], timeZone: 'Asia/Seoul', ip: 'KR'}, 'en', false],
    ['Japanese phone in Seoul', {languages: ['ja-JP'], timeZone: 'Asia/Seoul', ip: 'KR'}, 'ja', false],
    ['a language the site does not have, in Seoul', {languages: ['th-TH'], timeZone: 'Asia/Seoul', ip: 'KR'}, 'en', false],
    ['Korean phone', {languages: ['ko-KR'], timeZone: 'Asia/Seoul', ip: 'KR'}, 'ko', true],
    ['Korean phone abroad', {languages: ['ko-KR', 'en-US'], timeZone: 'America/New_York', ip: 'US'}, 'ko', true],
    ['English first, Korean second', {languages: ['en-US', 'ko-KR'], timeZone: 'Asia/Seoul', ip: 'KR'}, 'en', true],
    ['English with a Korean region', {languages: ['en-KR'], timeZone: 'Asia/Seoul', ip: 'KR'}, 'en', true],
    ['no region named, in Seoul', {languages: ['en'], timeZone: 'Asia/Seoul', ip: 'KR'}, 'en', true],
    ['no language at all, in Seoul', {languages: [], timeZone: 'Asia/Seoul'}, 'ko', true],
    ['the country the reader chose wins', {languages: ['ko-KR'], timeZone: 'Asia/Seoul', ip: 'KR', country: 'US'}, 'ko', false],
  ];
  for (const [name, at, lang, korea] of cases) assert.deepEqual(place(at), {lang, korea}, name);
});
test('every start-screen line and reminder is translated', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'app-bridge.js'), 'utf8');
  const lines = [...src.matchAll(/\b(?:tr|say)\(\s*"(?:[^"\\]|\\.)*",\s*("(?:[^"\\]|\\.)*")/g), ...src.matchAll(/\ben: ("(?:[^"\\]|\\.)*")/g)].map(m => JSON.parse(m[1]));
  assert.ok(lines.length > 25);
  for (const f of fs.readdirSync(path.join(__dirname, '..', 'i18n')).filter(f => f !== 'strings.json')) {
    const have = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'i18n', f), 'utf8')).strings;
    assert.deepEqual(lines.filter(l => !have[l]), [], f);
  }
});
