'use strict';
/* haneul.js: the mascot is loaded after the AI chat, its springs settle, the practice frame tells it about answers,
   and it can be turned off in Settings */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
test('loaded after ai-chat.js on the site; the practice frame posts its reactions; Settings has the switch',()=>{
  const index=read('index.html');assert.match(index,/<script src="ai-chat\.js\?v=[0-9a-f]+"><\/script>\n<script src="haneul\.js\?v=[0-9a-f]+"><\/script>/);
  const p=read('practice.js');assert.match(p,/postMessage\(\{type:'hl-haneul',mood\},location\.origin\)/);assert.match(p,/haneul\(ok\?'happy':'sad'\)/);assert.match(p,/function goalMoment\(xp\)\{haneul\('cheer'\)/);
  assert.match(read('arena.js'),/HL_HANEUL\.wireSettings\(root\.querySelector\("#hnSetting"\)\)/);
  const h=read('haneul.js');assert.match(h,/e\.origin!==location\.origin/,'messages from other origins are ignored');assert.match(h,/prefers-reduced-motion: reduce/);
});
test('a spring comes to rest at its target without blowing up at frame steps',()=>{
  global.window={};global.document={readyState:'loading',addEventListener(){}};
  delete require.cache[require.resolve('../haneul.js')];require('../haneul.js');const {Spring}=window.HL_HANEUL;
  for(const [k,c] of [[260,14],[900,48],[70,5],[90,11]]){const s=new Spring(0,k,c);s.target=1;s.v=5;let max=0;
    for(let i=0;i<600;i++){s.step(1/60);max=Math.max(max,Math.abs(s.x));}assert.ok(s.settled(),`k=${k}`);assert.ok(max<3,`k=${k} stays bounded`);}
  delete global.window;delete global.document;
});
