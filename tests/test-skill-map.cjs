const test=require('node:test'),assert=require('node:assert/strict');
const P=require('../profile-view.js'),L=require('../learn-path.js');
const now=1_800_000_000;
test('the spread narrows with answers and widens with weeks away',()=>{
  assert.equal(P.skillRD({n:0},now),350);
  const a=P.skillRD({n:4,last_at:now},now),b=P.skillRD({n:20,last_at:now},now);
  assert.ok(a>b&&b>=50);
  assert.ok(P.skillRD({n:20,last_at:now-10*604800},now)>b);
  assert.equal(P.skillRD({n:20,last_at:(now-604800)*1000},now),P.skillRD({n:20,last_at:now-604800},now));   // ms or s
});
test('the stage is measured against the goal',()=>{
  const k={n:12,rating:1700};
  assert.equal(P.skillStage({n:2,rating:2000},1700,60),0);
  assert.equal(P.skillStage(k,P.goalTarget('L1'),100),4);       // school goal: 1700 reaches the top
  assert.equal(P.skillStage(k,P.goalTarget('L4'),100),3);       // olympiad: 1900 target, within 200
  assert.equal(P.skillStage({n:12,rating:1300},P.goalTarget('L4'),100),1);
  assert.equal(P.skillStage(k,P.goalTarget('L1'),220),3);       // still unsure: not mastered yet
});
test('the map lists every topic, joins an area by how sure each topic is, and marks the untried',()=>{
  const skills=[{unit:'mechanics/newton',rating:1600,n:20,last_at:now},{unit:'mechanics/momentum',rating:1400,n:2,last_at:now}];
  const map=P.skillMap(skills,L,{level:'L4',nowSec:now});
  const mech=map[0];assert.equal(mech.key,'mechanics');assert.equal(mech.sum.measured,2);
  assert.ok(mech.sum.rating>1500&&mech.sum.rating<1600);   // the surer topic weighs more
  assert.equal(map.reduce((n,a)=>n+a.rows.length,0),L.AREAS.reduce((n,a)=>n+a.subtopics.length,0));
  const html=P.skillMapHtml(map,'ko');
  assert.match(html,/1600 ±\d+/);assert.match(html,/아직 모름/);assert.match(html,/unit=mechanics%2Fkinematics/);
  assert.equal(P.skillMap([],L,{}).every(a=>a.sum===null),true);
});
