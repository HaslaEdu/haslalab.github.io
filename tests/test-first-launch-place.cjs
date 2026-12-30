'use strict';
/* the first launch, in the app and in a browser: the device's own language decides the page's; where it is decides the
   country the page fits itself to (hlCountry, marked as a place until the reader chooses or signs in); and the sign-in
   buttons follow the phone's region, so an American phone in Seoul is not offered Kakao and NAVER first. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), html = read('index.html'), form = read('learner-form.js');
const between = (a, b) => { const i = html.indexOf(a), j = html.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return html.slice(i, j); };
const start = between('const UI_LANGS =', 'let lang = uiLang'), isKorea = between('function hlIsKorea()', '/* the same once the server'),
  countries = between('const cmLF=()=>', 'let cmLearnerP=') + between('function cmKeptCountry()', 'async function cmSaveCountry');
const langs = require('../site-i18n.js').CODES;
function place({languages = [], timeZone = 'UTC', ip = '', kept = {}}) {
  const map = new Map(Object.entries(kept)), store = {getItem: k => map.get(k) ?? null, setItem: (k, v) => map.set(k, String(v)), removeItem: k => map.delete(k)};
  const Intl2 = {DateTimeFormat: () => ({resolvedOptions: () => ({timeZone})}), DisplayNames: Intl.DisplayNames};
  const r = new Function('navigator', 'window', 'Intl', 'localStorage', 'sessionStorage', 'location',
    `(function(module){${form}\n})(undefined);${start};${countries};${isKorea};return {uiLang,korea:hlIsKorea(),F:window.HL_LEARNER_FORM,cmKeptCountry,cmDeviceCountry};`)(
    {languages, language: languages[0] || '', userAgent: ''}, {HL_I18N: {CODES: langs}}, Intl2, store, {getItem: k => k === 'hlIpCountry' ? ip : null}, {search: ''});
  return {...r, map};
}
test('first launch: language, country and sign-in buttons', () => {
  const cases = [
    ['American phone at home', {languages: ['en-US'], timeZone: 'America/New_York', ip: 'US'}, 'en', 'US', false],
    ['American phone in Seoul', {languages: ['en-US'], timeZone: 'Asia/Seoul', ip: 'KR'}, 'en', 'KR', false],
    ['Thai phone at home', {languages: ['th-TH', 'en-US'], timeZone: 'Asia/Bangkok', ip: 'TH'}, 'th', 'TH', false],
    ['Thai phone in Seoul', {languages: ['th-TH'], timeZone: 'Asia/Seoul', ip: 'KR'}, 'th', 'KR', false],
    ['a language the site does not have, in Seoul', {languages: ['sw-KE'], timeZone: 'Asia/Seoul', ip: 'KR'}, 'en', 'KR', false],
    ['Korean phone', {languages: ['ko-KR'], timeZone: 'Asia/Seoul', ip: 'KR'}, 'ko', 'KR', true],
    ['Korean phone abroad', {languages: ['ko-KR', 'en-US'], timeZone: 'America/New_York', ip: 'US'}, 'ko', 'US', true],
    ['English first, Korean second', {languages: ['en-US', 'ko-KR'], timeZone: 'Asia/Seoul', ip: 'KR'}, 'en', 'KR', true],
    ['no region named, in Seoul', {languages: ['en'], timeZone: 'Asia/Seoul', ip: 'KR'}, 'en', 'KR', true],
    ['no language at all, in Seoul', {timeZone: 'Asia/Seoul'}, 'ko', 'KR', true],
    ['the country the reader chose wins', {languages: ['ko-KR'], timeZone: 'Asia/Seoul', ip: 'KR', kept: {hlCountry: 'US'}}, 'ko', 'US', false],
    ['the account\'s language and country win', {languages: ['en-US'], timeZone: 'America/New_York', ip: 'US', kept: {hlCountry: 'TH', hlLang: 'th'}}, 'th', 'TH', false],
    ['an English reader who comes back', {languages: ['en-US'], timeZone: 'America/New_York', kept: {hlPurposeAsked: '1'}}, 'en', 'US', false],
  ];
  for (const [name, at, lang, country, korea] of cases) { const r = place(at); assert.deepEqual([r.uiLang, r.cmDeviceCountry(), r.korea], [lang, country, korea], name); }
});
test('a place is corrected by the server\'s, never saved as a choice, and gives way to a choice or the account', () => {
  const r = place({languages: ['en-US'], timeZone: 'Asia/Seoul'});
  assert.equal(r.map.get('hlCountryBy'), 'place'); assert.equal(r.cmKeptCountry(), '', 'a guess is not the reader\'s own country');
  assert.equal(r.F.setPlace('JP'), true); assert.equal(r.cmDeviceCountry(), 'JP');
  for (const bad of ['', null, 'T1', 'XX']) assert.equal(r.F.setPlace(bad), false);
  assert.equal(r.F.browserGuess('en'), 'JP', 'the sign-up form opens on it');
  assert.equal(r.F.setCountry('TH'), true); assert.equal(r.cmKeptCountry(), 'TH'); assert.equal(r.map.has('hlCountryBy'), false);
  assert.equal(r.F.setPlace('KR'), false); assert.equal(r.cmDeviceCountry(), 'TH');
  assert.match(html, /cmBack\(\);cmConsentGate\(true\);/, 'signing in brings the account\'s language and country at once');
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
