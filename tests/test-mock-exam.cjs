'use strict';
/* mock-exam.js: papers assembled from track items, graded and scored; the practice page offers the tab with no paper yet */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const M=require('../mock-exam.js');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const items=JSON.parse(read('practice/track/ap1.json')).items.map(i=>({...i,track:'ap1'}));
const mc=items.find(i=>i.type==='mc'),num=items.find(i=>i.type==='num');
test('grading: a choice index for multiple choice, a number within the tolerance for the rest',()=>{
  assert.equal(M.grade(mc,mc.answer),true);assert.equal(M.grade(mc,(mc.answer+1)%mc.choices.length),false);assert.equal(M.grade(mc,null),false);
  const v=num.answer.value;assert.equal(M.grade(num,String(v)),true);assert.equal(M.grade(num,String(v*(1+num.answer.tol/2))),true);
  assert.equal(M.grade(num,String(v*1.5+1)),false);assert.equal(M.grade(num,'abc'),false);assert.equal(M.grade(num,''),false);
  assert.equal(M.parseNum('3×10^8'),3e8);assert.equal(M.parseNum('1,200'),1200);assert.ok(Number.isNaN(M.parseNum('2+2')));
});
test('assembling: fixed questions, a seeded draw that is the same for everyone, and no paper when an item is missing',()=>{
  const def={key:'t',exam:'AP Physics 1',minutes:30,sections:[{items:[{track:'ap1',id:mc.id,points:2}],pick:{track:'ap1',count:5,syl:['u1','u2'],seed:'s1'}}],
    scale:{bands:[{min:0.8,ko:'5점',en:'5'},{min:0.5,ko:'3점',en:'3'}]}};
  const a=M.assemble(def,{ap1:items}),b=M.assemble(def,{ap1:items});
  assert.equal(a.sections[0].qs.length,6);assert.deepEqual(a.sections[0].qs.map(q=>q.item.id),b.sections[0].qs.map(q=>q.item.id));
  assert.ok(a.sections[0].qs.slice(1).every(q=>['u1','u2'].includes(q.item.syl)&&q.item.id!==mc.id));
  assert.equal(a.minutes,30);assert.equal(a.sectional,false);
  assert.equal(M.assemble({...def,sections:[{items:[{track:'ap1',id:'nope'}]}]},{ap1:items}),null);
  assert.equal(M.assemble({...def,minutes:0},{ap1:items}),null,'a paper needs a time');
  const parts=M.assemble({key:'p',sections:[{minutes:10,items:[{track:'ap1',id:mc.id}]},{minutes:20,items:[{track:'ap1',id:num.id}]}]},{ap1:items});
  assert.equal(parts.sectional,true);assert.equal(parts.minutes,30);
  /* scoring */
  const all={};a.sections[0].qs.forEach((q,i)=>{all['0.'+i]=q.item.type==='mc'?q.item.answer:String(q.item.answer.value);});
  const full=M.score(a,all);assert.equal(full.raw,7);assert.equal(full.max,7);assert.equal(full.band.en,'5');assert.deepEqual(full.weak,[]);
  const none=M.score(a,{});assert.equal(none.raw,0);assert.equal(none.band,null);assert.equal(M.unanswered(a,{}),6);
  assert.ok(none.weak.every(u=>u.n>=2&&u.right===0));
});
test('the practice page has the tab, loads the module, and no paper is published yet',()=>{
  assert.match(read('practice.html'),/<script defer src="mock-exam\.js(\?v=[0-9a-f]+)?"><\/script>\s*<script defer src="practice\.js/);
  const p=read('practice.js');assert.match(p,/\['mock',tr\('tabMock'\)\]/);assert.match(p,/mock:mockHome/);assert.match(p,/tabMock:'모의고사'/);
  const j=JSON.parse(read('practice/mocks.json'));assert.deepEqual(j.mocks,[]);
  assert.match(M.T.ko.none,/아직 공개된 모의고사가 없습니다/);
});
