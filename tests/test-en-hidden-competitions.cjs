'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

test('CPhO (and its preliminary and semifinal rounds) is kept off the English site: no card, no count, a direct link goes to the subject list', () => {
  const html = read('index.html');
  assert.match(html, /const EN_HIDDEN=new Set\(\["cpho"(?:,"cpho\w+")*\]\);/);
  assert.match(html, /const compShown=key=>!\(lang==="en"&&EN_HIDDEN\.has\(key\)\);/);
  /* the lists go through archiveListed, which keeps compShown (and also leaves out rounds listed under a parent) */
  assert.match(html, /const archiveListed=key=>!Object\.hasOwn\(CONTEST_PARENT,key\)&&compShown\(key\);/);
  assert.match(html, /const list=cur\.comps\.filter\(k=>DATA\[k\]&&archiveListed\(k\)/);
  assert.match(html, /x\.comps\.filter\(k=>DATA\[k\]&&archiveListed\(k\)[^;]*\.length/);
  assert.match(html, /else if\(first && DATA\[first\] && !compShown\(first\)\)\{ const to="#\/comps\/"\+subjOf\(first\);/);
  /* the update feed follows the same rule */
  const design = read('site-design.js');
  assert.match(design, /const olyRecent=\(n=4\)=>SITE_UPDATES\.filter\(updateShown\)/, 'the Olympiad home\'s recent papers');
  assert.match(design, /SITE_UPDATES\.forEach\(\(item,index\)=>updateShown\(item\)&&items\.push/);
});
