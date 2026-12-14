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
  assert.equal(V.goalEstimate(map(1560,60,30),'L1','IN','ko'),null);
});
test('too few answers: measuring',()=>{
  const e=V.goalEstimate(map(1800,200,4),'L4','KR','ko');assert.equal(e.text,null);assert.match(V.goalHtml(e,'ko'),/6문제 더/);
});
