/* A problem's own link (#/learn/practice?item=...) puts the problem in the first screen on a phone: the page keeps one
   short line above it, and the practice frame hides its stats, tabs and note until the learner leaves the problem. */
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');

test('the site page drops the introduction for a problem link and keeps a way back',()=>{
  const html=read('index.html');
  const fn=html.slice(html.indexOf('function viewLearnPractice('),html.indexOf('function viewLearnPractice(')+4000);
  assert.match(fn,/if\(query\.has\("item"\)(?:\|\|query\.has\("open"\))?\)return `<div class="shell learn-studio learn-practice learn-practice-item">/);
  const item=fn.slice(fn.indexOf('if(query.has("item")'),fn.indexOf('return `<div class="shell learn-studio learn-practice">'));
  assert.doesNotMatch(item,/learn-tool-copy/,'no introduction above the problem');
  assert.match(item,/<h1 class="ds-sr">/,'the page still has its heading for screen readers');
  assert.match(item,/href="#\/learn\/practice"/,'one link back to the practice home');
  assert.match(item,/id="learnPracticeFrame"[^>]*src="practice\.html\?\$\{query\}"/,'the same frame and the same item');
});

test('the practice frame opens the problem first and brings the rest back on leaving it',()=>{
  const js=read('practice.js'),css=read('practice.css');
  assert.match(js,/classList\.add\('focus-item'\)/);
  assert.match(js,/closest\('#app \.back,#tabs \[data-mode\]'\)\)unfocus\(\)/);
  assert.match(js,/openItem\(item\)\.then\(ok=>\{if\(!ok\)unfocus\(\);\},unfocus\)/,'an unknown problem brings the tabs back');
  assert.match(css,/\.focus-item :is\(#stats,#tabbar,#note\)\{display:none\}/,"the stats, the tab row (with its search link) and the note step aside");
});
