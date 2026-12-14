/* The daily problems' rating model (docs/daily-practice/rating-model.md): one Elo scale, S per grading outcome (partial
   credit, hints, give-up; a self-mark is no outcome), the problems' own calibration with shrinkage and its guards, appeal replays,
   and today's selection by target chance of success. The page's numbers (practice-tools.js) are the server's
   (community/src/practice-rating.js). */
const test=require('node:test'),assert=require('node:assert/strict');
const path=require('node:path');
const T=require('../practice-tools.js');
const root=path.join(__dirname,'..');
const R=()=>import(path.join(root,'community/src/practice-rating.js'));
const close=(a,b,eps=1e-9)=>assert.ok(Math.abs(a-b)<=eps,`${a} ≈ ${b}`);

test('one scale: step s is 1000 + 100 s; E is the 400-point logistic; priors from steps, competition places and stars',async()=>{
  const S=await R();
  close(S.expected(1500,1500),0.5);close(S.expected(1500,1600),1/(1+10**0.25));
  assert.equal(S.priorOf(4.5),1450);assert.equal(S.priorOf(0),1100,'never below 1100');assert.equal(S.priorOf(10),2000);
  /* a competition problem: half a step a place around the second (1: −0.5, 2: 0, 3: +0.5, 4 and later: +1) */
  assert.equal(T.itemPriorStep({kind:'contest',s:7,key:'T1'}),6.5);assert.equal(T.itemPriorStep({kind:'contest',s:7,key:'T2'}),7);
  assert.equal(T.itemPriorStep({kind:'contest',s:7,key:'P3'}),7.5);assert.equal(T.itemPriorStep({kind:'contest',s:7,key:'T6'}),8);
  assert.equal(T.itemPriorStep({kind:'contest',s:7,id:'opho-2020-T~3'}),7.5,'the place after ~ in the id');
  assert.equal(T.itemPriorStep({kind:'bank',stars:2}),5,'stars + 3');assert.equal(T.itemPrior({kind:'track',s:4}),1400);
  for(const s of [1,3,4.5,7,9.5,10])assert.equal(T.priorOf(s),S.priorOf(s));
});

test('the page and the server give the same numbers (level, unit, effective rating, targets, settings)',async()=>{
  const S=await R();
  for(const source of ['graded','mc','giveup'])for(const s of [0,0.3,0.6,1])for(const h of [0,1,2,3,4])for(const k of [48,20])for(const r of [1150,1450,1800])for(const rItem of [1200,1450,1900]){
    const o={rating:r,k,rItem,s,source,hints:h,bounds:[1100,1800]};
    assert.deepEqual(T.levelMove(o),S.levelMove(o));
    assert.equal(T.unitMove({rating:r,rItem,s,source,hints:h}),S.unitMove({rating:r,rItem,s,source,hints:h}));
  }
  for(const n of [0,3,10,40])assert.equal(T.effRating(1500,{rating:1300,n}),S.effRating(1500,{rating:1300,n}));
  assert.equal(S.effRating(1500,{rating:1300,n:0}),1500,'no answers in the unit: the level alone');
  assert.equal(S.effRating(1500,{rating:1300,n:10}),1400,'ten answers: half way');assert.equal(S.effRating(1500,{rating:1300,n:1000}),1400,'never more than half');
  assert.deepEqual(T.DIFF_P,S.DIFF_P);for(const p of [0.8,0.7,0.55])close(T.targetRating(1500,p),S.targetRating(1500,p));
  assert.equal(Math.round(S.targetRating(1500,0.8)-1500),-241);assert.equal(Math.round(S.targetRating(1500,0.7)-1500),-147);assert.equal(Math.round(S.targetRating(1500,0.55)-1500),-35);
  close(S.expected(1500,S.targetRating(1500,0.8)),0.8,1e-12);
  for(const v of [null,{},{levels:['L2','x'],formats:[],review:33,time:-4,diff:'nope'},{off:['calc','track:fma','bad key'],unitsOff:['em/induction'],units:['em/induction'],lang:'mine',at:5}])
    assert.deepEqual(T.cleanDailyPrefs(v),S.cleanDailyPrefs(v),JSON.stringify(v));
});

test('outcomes: partial credit, hints shrink only a rise, a give-up falls at least K/2, a self-mark moves nothing',async()=>{
  const S=await R(),even={rating:1450,k:48,rItem:1450,bounds:[1100,1800]};
  assert.equal(S.levelMove({...even,s:0.6,source:'graded'}).delta,4.8,'6/10 on an even problem: +48·0.1');
  assert.equal(S.levelMove({...even,s:0.3,source:'graded'}).delta,-9.6);
  assert.equal(S.levelMove({...even,s:0.6,source:'graded',hints:1}).delta,3.2,'one hint: two thirds of the rise');
  assert.equal(S.levelMove({...even,s:0.3,source:'graded',hints:2}).delta,-9.6,'a fall is never shrunk');
  assert.equal(S.levelMove({...even,s:1,source:'mc',hints:3}).delta,0,'three hints: no rise');
  assert.equal(S.levelMove({...even,s:1,source:'mc'}).delta,24);
  assert.equal(S.SOURCES.self,undefined,'no self-mark source');assert.equal(T.SOURCES.self,undefined);
  assert.equal(S.outcomeOf('solved'),null,'"I solved it" with no marking: no outcome');assert.equal(S.outcomeOf('missed'),null);assert.equal(T.outcomeOf('solved'),null);
  for(const [a,want] of [[{result:'solved',mode:'contest'},true],[{result:'missed',mode:'bank'},true],[{result:'solved',mode:'contest',graded:4},false],
    [{result:'solved',mode:'track'},false],[{result:'solved',mode:'track',ctx:'daily'},true],[{result:'right',mode:'contest'},false]]){assert.equal(S.selfMarked(a),want,JSON.stringify(a));assert.equal(T.selfMarked(a),want);}
  /* an event logged before self-marks were dropped replays with its own recorded scale */
  assert.equal(S.levelMove({...even,s:1,source:'self',kscale:0.5}).delta,12);assert.deepEqual(T.levelMove({...even,s:1,source:'self',kscale:0.5}),S.levelMove({...even,s:1,source:'self',kscale:0.5}));
  assert.equal(S.replayLevel([{id:1,r_item:1450,k:48,s:1,source:'self',kscale:0.5,hints:0}],1450,[1100,1800])[0].delta,12);
  assert.equal(S.levelMove({...even,rItem:1900,s:0,source:'giveup'}).delta,-24,'a give-up on a hard problem still falls K/2');
  assert.ok(S.levelMove({...even,rItem:1100,s:0,source:'giveup'}).delta<-24,'and on an easy one like a miss');
  /* the old step-and-result function is this with the problem at its step: the existing behaviour is kept */
  const P=await import(path.join(root,'community/src/practice-progress.js'));
  for(const [result,source] of [['right','mc'],['wrong','mc'],['giveup','giveup']])for(const h of [0,1,3])for(const step of [3,4.5,8])for(const n of [0,12])
    assert.equal(P.dailyUpdate(1450,n,step,result,h,'L1'),S.levelMove({rating:1450,k:P.dailyK(n),rItem:S.stepR(step),s:result==='right'?1:0,source,hints:h,bounds:P.dailyBounds('L1')}).after);
  assert.deepEqual(S.outcomeOf('right'),{source:'mc',s:1});assert.deepEqual(S.outcomeOf('giveup'),{source:'giveup',s:0});assert.equal(S.outcomeOf('hint'),null);assert.equal(S.outcomeOf('skip'),null);
  /* the page's level state */
  const d=T.dailyApplyS({r:1450,n:0,dir:0,at:0},'L1',1450,0.6,'graded',0,9);assert.equal(d.r,1454.8);assert.equal(d.dir,1);assert.equal(d.n,1);assert.equal(d.delta,4.8);
});

test('the problem\'s difficulty: small K, pulled to the prior until about 20 answers, hints soften an easy-making win',async()=>{
  const S=await R();
  let st={prior:1500,raw:1500,rating:1500,n:0,users:0,sum_s:0,sum_p:0};
  st=S.itemMove(st,{p:0.5,s:0,w:1});
  assert.equal(st.raw,1508,'a miss at even odds: +K/2 on the raw estimate');assert.equal(st.rating,1500.4,'shown: 1/21 of it');assert.equal(st.n,1);
  for(let i=0;i<19;i++)st=S.itemMove(st,{p:0.5,s:0,w:1});
  assert.equal(st.n,20);close(st.rating,1500+(st.raw-1500)/2,0.051);
  assert.ok(st.raw<=1500+S.ITEM_SPAN);
  for(let i=0;i<200;i++)st=S.itemMove(st,{p:0.9,s:0,w:1});assert.equal(st.raw,2100,'kept within 600 of the prior');
  const a=S.itemMove({prior:1500,raw:1500,n:0},{p:0.5,s:1,w:1}),h=S.itemMove({prior:1500,raw:1500,n:0},{p:0.5,s:1,w:1,hints:1});
  assert.equal(a.raw,1492);assert.equal(h.raw,1494.7,'a hinted win makes it easier by two thirds as much');
  assert.equal(S.itemMove({prior:1500,raw:1500,n:0},{p:0.5,s:0,w:0.5}).raw,1504,'an outcome of weight 0.5 moves it half as far');
  /* made-up runs are not used */
  const run=(s,p,n)=>Array.from({length:n},()=>({s,p}));
  assert.equal(S.anomalous(run(1,0.3,14)),false,'too few to tell');assert.equal(S.anomalous(run(1,0.3,20)),true,'all right where misses were expected');
  assert.equal(S.anomalous(run(0,0.8,20)),true,'all wrong where right was expected');assert.equal(S.anomalous(run(1,0.8,20)),false,'right where expected is fine');
  assert.equal(S.anomalous([...run(1,0.3,19),{s:0,p:0.3}]),false);
});

test('an appeal replays the level from the changed event; the same score again changes nothing',async()=>{
  const S=await R(),b=[1100,1800];
  const evs=[{id:1,r_item:1450,k:48,s:0.3,source:'graded',hints:0},{id:2,r_item:1500,k:48,s:1,source:'mc',hints:0},{id:3,r_item:1400,k:48,s:0,source:'giveup',hints:0}];
  const before=S.replayLevel(evs,1450,b),after=S.replayLevel([{...evs[0],s:0.8},...evs.slice(1)],1450,b);
  assert.equal(before[0].delta,-9.6);assert.equal(after[0].delta,14.4);
  assert.ok(after[2].after>before[2].after,'the later ratings follow');
  assert.deepEqual(S.replayLevel(evs,1450,b),before,'replaying is deterministic');
});

test('today\'s selection: reviews first, problems near the target chance, filters with fallbacks, variety, the same all day',()=>{
  const units=['mechanics/energy','mechanics/momentum','em/induction','waves/shm'];
  const pool=[];for(let s=2;s<=8;s++)for(const [k,u] of units.entries())for(const f of ['mc','short'])pool.push({id:`p${s}-${k}-${f}`,u,s,from:'track:ap1',kind:'track',lv:'L1',fmt:f});
  pool.push({id:'c1',u:'contest/opho',s:7,from:'contest',c:'opho',kind:'contest',lv:'L1',key:'T1'});
  const fmt=i=>i.kind==='contest'?'written':i.fmt;
  const base={count:6,rLevel:()=>1500,skills:{},fmt,seed:'u|2026-12-02',lang:'ko'};
  const plan=T.dailyPlan(pool,{...base,prefs:{diff:'mid'}});
  assert.equal(plan.items.length,6);assert.deepEqual(plan.notes,[]);
  /* p ≈ 0.70 ↔ about 147 below the learner: step 3.5 problems for a 1500 learner */
  for(const i of plan.items)assert.ok(Math.abs(i.r-(1500-147))<=110,i.id+' '+i.r);
  for(const i of plan.items)assert.ok(i.p>0.6&&i.p<0.82,i.id+' '+i.p);
  assert.ok(new Set(plan.items.map(i=>i.u)).size>=4,'units are mixed');
  assert.ok(new Set(plan.items.map(fmt)).size>=2,'formats are mixed');
  assert.deepEqual(T.dailyPlan(pool,{...base,prefs:{diff:'mid'}}).items.map(i=>i.id),plan.items.map(i=>i.id),'the same all day');
  assert.notDeepEqual(T.dailyPlan(pool,{...base,seed:'u|2026-12-03',prefs:{diff:'mid'}}).items.map(i=>i.id),plan.items.map(i=>i.id),'another day, another mix');
  const avg=p=>T.dailyPlan(pool,{...base,prefs:{diff:p}}).items.reduce((a,i)=>a+i.r,0)/6;
  assert.ok(avg('easy')<avg('mid')&&avg('mid')<avg('hard'),'easier, just right, challenge');
  /* a calibrated rating moves a problem in or out */
  const itemR=i=>i.id==='p8-0-mc'?1350:T.itemPrior(i);
  assert.ok(T.dailyPlan(pool,{...base,itemR,prefs:{diff:'mid'}}).items.some(i=>i.id==='p8-0-mc'),'a step-8 problem that learners find easy is picked');
  /* reviews first: due ones (a hint's "again tomorrow" kept even at 0 %), then old misses */
  const r0=T.dailyPlan(pool,{...base,due:['p8-1-mc'],once:new Set(['p8-1-mc']),wrong:{'p2-2-mc':5},prefs:{review:0}});
  assert.equal(r0.items[0].id,'p8-1-mc');assert.equal(r0.items[0].why,'review');assert.ok(!r0.items.some(i=>i.id==='p2-2-mc'),'0 %: only the promised one');
  const r50=T.dailyPlan(pool,{...base,due:['p8-1-mc'],wrong:{'p2-2-mc':5},prefs:{review:50}});
  assert.deepEqual(r50.items.filter(i=>i.why==='review').map(i=>i.id),['p8-1-mc','p2-2-mc']);
  /* weak units come first */
  const weak=T.dailyPlan(pool,{...base,skills:{'em/induction':{rating:1250,n:8},'mechanics/energy':{rating:1600,n:8},'mechanics/momentum':{rating:1550,n:8},'waves/shm':{rating:1550,n:8}},prefs:{}});
  assert.equal(weak.items.filter(i=>i.u==='em/induction').length>=2,true);assert.equal(weak.items.find(i=>i.u==='em/induction').why,'weak');
  /* filters, and their fallbacks said on the screen */
  const only=T.dailyPlan(pool,{...base,prefs:{formats:['short'],unitsOff:['waves/shm']}});
  assert.ok(only.items.every(i=>fmt(i)==='short'&&i.u!=='waves/shm'));assert.deepEqual(only.notes,[]);
  const w=T.dailyPlan(pool,{...base,prefs:{formats:['written']}});
  assert.deepEqual(w.notes,['formats'],'one written problem only: the formats are loosened');assert.equal(w.items.length,6);
  const off=T.dailyPlan(pool,{...base,prefs:{off:['track:ap1']}});
  assert.deepEqual(off.notes,['formats','units','sources']);
  assert.equal(T.dailyPlan(pool,{...base,count:50,prefs:{}}).items.length,50,'a daily goal up to 50');
  assert.ok(T.dailyPlan(pool,{...base,recent:{[plan.items[0].id]:Math.floor(Date.now()/1000)},prefs:{diff:'mid'}}).items.every(i=>i.id!==plan.items[0].id),'seen this fortnight: later');
  /* the label said relative to the learner */
  assert.deepEqual(T.probLabel(0.68,'ko'),{band:'mid',word:'보통',pct:68});assert.equal(T.probLabel(0.8,'en').word,'easy');assert.equal(T.probLabel(0.4,'ko').word,'어려움');
});

test('settings travel in the backup file and the newer copy wins',()=>{
  const a={levels:['L1'],diff:'easy',at:10},b={levels:['L3'],diff:'hard',at:20};
  assert.equal(T.newerPrefs(a,b).diff,'hard');assert.equal(T.newerPrefs(b,a).diff,'hard');assert.equal(T.newerPrefs(null,a).diff,'easy');
  const v=T.validateBackup(T.exportOf({dailyPrefs:b}));assert.ok(v.ok);assert.deepEqual(v.state.dailyPrefs.levels,['L3']);
  assert.equal(T.mergeBackup({dailyPrefs:b},{dailyPrefs:a}).dailyPrefs.diff,'hard');
  assert.deepEqual(T.gradeItem({id:'x',source:'contest',q:'q',unit:'contest/opho',step:7.5}).step,7.5,'a grading carries the unit and prior step');
  assert.equal(T.gradeItem({id:'x',source:'track',q:'q',unit:'drop table',step:3}).unit,undefined);
});

test('shown ratings: the daily Elo (1000 + 100 step) is shown on the problem-list scale (800–3500), the same map on page and server, monotonic',async()=>{
  const S=await R();
  for(let r=900;r<=2300;r+=7){close(T.listRating(r),S.listRating(r));assert.ok(S.listRating(r+7)>=S.listRating(r));}
  assert.equal(S.listRating(1100),800);assert.equal(S.listRating(1300),950);assert.equal(S.listRating(1700),2000);
  assert.ok(S.listRating(5000)<=3500);assert.equal(S.listRating(500),800);
  assert.equal(T.shownRating(1550),1500);assert.equal(S.listDelta(1500,1600),300);assert.equal(T.listDelta(1600,1500),-300);
});

test('time: a slow right answer counts a little less for the problem only', async () => {
  const S = await import('../community/src/practice-rating.js');
  assert.equal(S.paceByRating(1600), 480);
  assert.equal(S.timeCredit(1, 900, 480), 1, 'under twice the time: full');
  assert.equal(S.timeCredit(1, 480 * 3, 480), 0.9);
  assert.equal(S.timeCredit(1, 480 * 10, 480), 0.8, 'never under 0.8');
  assert.equal(S.timeCredit(0, 4800, 480), 0, 'a wrong answer stays 0');
  assert.equal(S.timeCredit(1, null, 480), 1, 'no time recorded: full');
});
