/* the goal's estimated score from the topic ratings (profile-view.js goalEstimate) */
const test=require('node:test'),assert=require('node:assert/strict');
global.window=global.window||{};
const PV=require('../profile-view.js');
const V=PV.goalEstimate?PV:window.HL_PROFILE_VIEW||Object.values(window).find(v=>v&&v.goalEstimate);
const map=(r,rd,n)=>[{rows:[{k:{n}}],sum:{rating:r,rd,measured:1}}];
test('AP score with a range from ±',()=>{
  assert.equal(V.goalEstimate(map(1600,40,20),'L2','US','ko').text,'AP 4점');
  assert.equal(V.goalEstimate(map(1540,60,20),'L2','US','ko').text,'AP 3~4점');
});
test('CSAT grade for Korean high school; none elsewhere',()=>{
  assert.equal(V.goalEstimate(map(1570,10,30),'L1','KR','ko').text,'물리학Ⅰ 3등급');
  assert.equal(V.goalEstimate(map(1560,60,30),'L1','KR','ko').text,'물리학Ⅰ 2~4등급');
  assert.equal(V.goalEstimate(map(1560,60,30),'L1','IN','ko').kind,'jee','India: JEE Main instead');
});
test('too few answers: measuring',()=>{
  const e=V.goalEstimate(map(1800,200,4),'L4','KR','ko');assert.equal(e.text,null);assert.match(V.goalHtml(e,'ko'),/6문제 더/);
});
test('JEE Main physics for India: a range out of 100 that grows with the rating, and where the marks are',()=>{
  const lp=(()=>{global.window=global;const m=require('../learn-path.js');return m&&m.AREAS?m:Object.values(global).find(v=>v&&typeof v==='object'&&Array.isArray(v.AREAS)&&v.AREAS[0]?.subtopics);})();
  const skills=r=>Object.keys(V.JEE_SHARE).map(unit=>({unit,rating:r,n:6,rd:60,at:Date.now()/1000}));
  const est=r=>V.goalEstimate(V.skillMap(skills(r),lp,{level:'L1'}),'L1','IN','ko');
  const a=est(1500),b=est(1800);
  assert.equal(a.kind,'jee');assert.ok(a.lo<=a.mid&&a.mid<=a.hi&&a.hi<=100&&a.lo>=0);
  assert.ok(b.mid>a.mid+15,`${a.mid} → ${b.mid}`);assert.equal(a.gains.length,3);assert.ok(a.cover>0.99);
  assert.match(V.goalHtml(a,'ko'),/JEE Main 물리 예상 점수/);
  assert.equal(V.goalEstimate(V.skillMap(skills(1500),lp,{level:'L1'}),'L1','KR','ko').kind,'csat');
});
