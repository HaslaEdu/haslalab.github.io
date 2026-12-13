import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {createPracticeRouter, updateRating, ratingStep, stepRating, mergeState, START, dailyUpdate, dailyStart, dailyBounds, dailyK, LEVEL_STEPS, DAILY_RATED_PER_DAY} from './src/practice-progress.js';
import {itemPriorReport} from './src/practice-progress.js';
import {usePriors} from './src/item-priors.js';
import {usePriorsForTest} from './src/practice-obs.js';
usePriorsForTest(new Map());
/* these tests count on the step formula: no labelled priors unless a test sets its own */
const NO_PRIORS={v:'none',n:0,p:{}};usePriors(NO_PRIORS);

class H extends Error{constructor(status,code){super(code);this.status=status;this.code=code;}}
const bad=code=>{throw new H(400,code);};
function setup(){
  const db=new DatabaseSync(':memory:');
  const D1={async batch(s){const out=[];for(const x of s)out.push(await x.all());return out;},prepare(sql){let args=[];return{bind(...a){args=a;return this;},async first(){return db.prepare(sql).get(...args)||null;},async all(){return{results:db.prepare(sql).all(...args)};},async run(){const r=db.prepare(sql).run(...args);return{meta:{last_row_id:Number(r.lastInsertRowid)}};}};}};
  let t=1_000_000;
  const route=createPracticeRouter({HttpError:H,bad,now:()=>t,needUser:u=>{if(!u)throw new H(401,'login_required');return u;},limit:async()=>{}});
  return {db,env:{DB:D1},route,tick:s=>{t+=s;}};
}
const me={id:7},other={id:8};
const fails=async(p,code)=>assert.rejects(p,e=>e.code===code);

test('ratings rise with right answers above the learner, fall with wrong ones below, and skips change nothing',()=>{
  assert.equal(stepRating(3),1300);assert.equal(ratingStep(1300),3);assert.equal(ratingStep(5000),10);assert.equal(ratingStep(0),1);
  assert.ok(updateRating(START,6,'right')-START>updateRating(START,2,'right')-START,'a harder problem gains more');
  assert.ok(updateRating(START,2,'wrong')<START);assert.equal(updateRating(START,4,'skip'),START);
  assert.ok(Math.abs(updateRating(START,3,'solved')-START)<Math.abs(updateRating(START,3,'right')-START),'a track answer right after hints ("solved") counts half');
});

test('attempts need an account, are validated, and update one rating per unit',async()=>{
  const {env,route,db}=setup();
  await fails(route('/api/practice/attempts','POST',{attempts:[]},null,env),'login_required');
  await fails(route('/api/practice/attempts','POST',{attempts:[{item_id:'x',mode:'exam',unit:'mechanics/energy',step:3,result:'right'}]},me,env),'bad_attempt');
  await fails(route('/api/practice/attempts','POST',{attempts:[{item_id:'kr-1',mode:'exam',unit:'drop table',step:3,result:'right'}]},me,env),'bad_attempt');
  const r=await route('/api/practice/attempts','POST',{attempts:[
    {item_id:'kr-1',mode:'exam',unit:'mechanics/energy',step:4,result:'right',at:999_000},
    {item_id:'kr-2',mode:'exam',unit:'mechanics/energy',step:4,result:'right'},
    {item_id:'kr-3',mode:'exam',unit:'em/induction',step:3,result:'skip'},
    {item_id:'q_abc',mode:'bank',unit:'mechanics/*',step:6,result:'missed'},
    {item_id:'eupho-2022-T3~T3',mode:'contest',unit:'contest/eupho',step:9,result:'solved'}]},me,env);
  assert.equal(r.recorded,5);
  const s=Object.fromEntries((await route('/api/practice/state','GET',{},me,env)).skills.map(x=>[x.unit,x]));
  assert.equal(s['mechanics/energy'].n,2);assert.ok(s['mechanics/energy'].rating>START);
  assert.equal(s['em/induction'],undefined,'a skip alone creates no rating');
  assert.equal(s['mechanics/*'],undefined,'a self-marked miss (book problem) moves no rating');assert.equal(s['contest/eupho'],undefined,'nor a self-marked solve');
  assert.equal(db.prepare('SELECT COUNT(*) n FROM practice_attempts WHERE user_id=7').get().n,5);
  assert.equal((await route('/api/practice/state','GET',{},other,env)).skills.length,0,'members see only their own');
});

test('the saved state merges with what another device sent, never losing progress',async()=>{
  const {env,route}=setup();
  await route('/api/practice/state','POST',{state:{xp:120,days:['2026-11-20'],level:{'em/induction':4},solved:{a:'em/induction'},bank:{done:{q1:1},stars:{optics:2}}}},me,env);
  const r=await route('/api/practice/state','POST',{state:{xp:80,days:['2026-11-21'],level:{'em/induction':3,'optics/lenses':2},solved:{b:'optics/lenses'},contest:{done:{'x~1':1}}}},me,env);
  assert.equal(r.state.xp,120);assert.deepEqual(r.state.days,['2026-11-20','2026-11-21']);
  assert.deepEqual(r.state.level,{'em/induction':4,'optics/lenses':2});
  assert.deepEqual(Object.keys(r.state.solved).sort(),['a','b']);assert.equal(r.state.bank.done.q1,1);assert.equal(r.state.contest.done['x~1'],1);
  await fails(route('/api/practice/state','POST',{state:'x'},me,env),'bad_state');
  assert.deepEqual(mergeState(null,{days:['bad']}).days,[]);
});

test('the placement test sets a starting rating only for units with no answers yet, and track and diagnostic attempts count',async()=>{
  const {env,route}=setup();
  await route('/api/practice/attempts','POST',{attempts:[{item_id:'kr-9',mode:'exam',unit:'waves/shm',step:3,result:'right'}]},me,env);
  const before=Object.fromEntries((await route('/api/practice/state','GET',{},me,env)).skills.map(x=>[x.unit,x]))['waves/shm'].rating;
  const r=await route('/api/practice/attempts','POST',{attempts:[
    {item_id:'diag-mechanics',mode:'diag',unit:'mechanics/kinematics',step:6,result:'place'},
    {item_id:'diag-waves',mode:'diag',unit:'waves/shm',step:8,result:'place'},
    {item_id:'ap1-u3-007',mode:'track',unit:'mechanics/energy',step:4,result:'right'}]},me,env);
  assert.equal(r.recorded,3);assert.ok(r.skills.every(s=>!('placed' in s)));
  const s=Object.fromEntries((await route('/api/practice/state','GET',{},me,env)).skills.map(x=>[x.unit,x]));
  assert.equal(s['mechanics/kinematics'].rating,stepRating(6));assert.equal(s['mechanics/kinematics'].n,0);
  assert.equal(s['waves/shm'].rating,before,'a unit with answers keeps its earned rating');
  assert.equal(s['mechanics/energy'].n,1);
  assert.equal(updateRating(START,9,'place'),START);
});

test('the first-visit profile follows the account: the newer answers win and anything else is dropped',()=>{
  const old={region:'kr',level:'high1',goal:'school',oly:0,daily:10,at:100},neu={region:'us',level:'high2',goal:'olympiad',oly:1,daily:20,at:200};
  assert.deepEqual(mergeState({profile:old},{profile:neu}).profile,neu);
  assert.deepEqual(mergeState({profile:neu},{profile:old}).profile,neu);
  assert.deepEqual(mergeState({},{profile:{...old,extra:'x',oly:9,daily:7}}).profile,{...old,oly:2,daily:10});
  assert.equal(mergeState({profile:{region:'mars',level:'high1',goal:'school',at:1}},{}).profile,undefined);
  assert.deepEqual(mergeState({profile:{region:'mars',at:999}},{profile:old}).profile,old,'a bad newer profile never replaces a good one');
});

test('the recent answers (the weekly set reads them): newest first, own only, no skips or placements, within 60 days and 60 rows',async()=>{
  const {env,route,tick}=setup();
  await fails(route('/api/practice/recent','GET',{},null,env),'login_required');
  await route('/api/practice/attempts','POST',{attempts:[
    {item_id:'opho-2020-T~1',mode:'contest',unit:'contest/opho',step:7,result:'solved',at:999_000},
    {item_id:'usapho-u1-001',mode:'track',unit:'mechanics/energy',step:7,result:'wrong',at:999_500},
    {item_id:'usapho-u1-002',mode:'track',unit:'mechanics/momentum',step:8,result:'skip',at:999_600},
    {item_id:'diag-waves',mode:'diag',unit:'waves/shm',step:8,result:'place',at:999_700}]},me,env);
  await route('/api/practice/attempts','POST',{attempts:[{item_id:'kr-1',mode:'exam',unit:'mechanics/energy',step:4,result:'right'}]},other,env);
  const r=await route('/api/practice/recent','GET',{},me,env);
  assert.deepEqual(r.attempts.map(a=>[a.item_id,a.result,a.at]),[['usapho-u1-001','wrong',999_500],['opho-2020-T~1','solved',999_000]]);
  assert.deepEqual(Object.keys(r.attempts[0]).sort(),['at','item_id','mode','result','step','unit']);
  const many=Array.from({length:50},(_,i)=>({item_id:'usapho-u2-'+String(i).padStart(3,'0'),mode:'track',unit:'waves/shm',step:6,result:'right'}));
  await route('/api/practice/attempts','POST',{attempts:many},me,env);await route('/api/practice/attempts','POST',{attempts:many},me,env);
  assert.equal((await route('/api/practice/recent','GET',{},me,env)).attempts.length,60);
  tick(61*86400);
  assert.equal((await route('/api/practice/recent','GET',{},me,env)).attempts.length,0,'older than 60 days: left out');
});

/* ── the daily problems' difficulty: one rating per study level, worked out here from the recorded answers ── */
test('daily difficulty math: medium start, up when right, down when wrong or given up, hints shrink a rise, bigger steps at first',()=>{
  assert.deepEqual(LEVEL_STEPS,{L1:[2,7],L2:[3,7],L3:[5,8],L4:[6,9],L5:[7,10]});
  assert.equal(dailyStart('L1'),1150);assert.equal(dailyStart('L3'),1450);assert.equal(dailyStart('L4'),1650);assert.equal(dailyStart('nope'),1150);
  const r=1450,step=4.5;
  const up=dailyUpdate(r,0,step,'right',0,'L1'),down=dailyUpdate(r,0,step,'wrong',0,'L1');
  assert.equal(up,r+24);assert.equal(down,r-24,'an even problem moves K/2 either way');
  assert.equal(dailyUpdate(r,0,step,'solved',0,'L1'),up,'a passed written answer counts as right');
  assert.equal(dailyUpdate(r,0,step,'skip',0,'L1'),r);assert.equal(dailyUpdate(r,0,step,'hint',0,'L1'),r);
  assert.equal(dailyUpdate(r,0,step,'right',1,'L1'),r+16,'one hint: two thirds of the rise');
  assert.equal(dailyUpdate(r,0,step,'right',3,'L1'),r,'three hints: no change');
  assert.ok(dailyUpdate(r,0,step,'right',5,'L1')>=r,'hints never turn a right answer into a fall');
  /* "I can't solve this" on a much easier problem falls like a miss; on a much harder one still at least K/2 */
  assert.ok(dailyUpdate(r,0,9,'wrong',0,'L1')>r-24);assert.equal(dailyUpdate(r,0,9,'giveup',0,'L1'),r-24);
  assert.equal(dailyK(0),48);assert.equal(dailyK(9),48);assert.equal(dailyK(10),20);
  assert.ok(Math.abs(dailyUpdate(r,20,step,'right',0,'L1')-r)<Math.abs(up-r),'smaller steps after ten answers');
  const [lo,hi]=dailyBounds('L1');assert.deepEqual([lo,hi],[1100,1800]);
  assert.equal(dailyUpdate(hi,0,10,'right',0,'L1'),hi);assert.equal(dailyUpdate(lo,0,1,'giveup',0,'L1'),lo,'kept inside the level');
});

test('daily difficulty on the server: worked out from recorded answers, once per problem a day, never taken from the page',async()=>{
  const {env,route,tick,db}=setup();
  const a=(item_id,result,over={})=>({item_id,mode:'track',unit:'mechanics/energy',step:1.5,result,ctx:'daily',level:'L1',...over});
  await fails(route('/api/practice/attempts','POST',{attempts:[a('ap1-u1-001','right',{hints:9})]},me,env),'bad_attempt');
  await fails(route('/api/practice/attempts','POST',{attempts:[a('ap1-u1-001','right',{ctx:'evil'})]},me,env),'bad_attempt');
  await fails(route('/api/practice/attempts','POST',{attempts:[a('ap1-u1-001','right',{level:'L9'})]},me,env),'bad_attempt');
  /* a new learner: the first answer starts from the level's start, an even problem */
  let r=await route('/api/practice/attempts','POST',{attempts:[a('ap1-u1-001','right')]},me,env);
  assert.deepEqual(r.daily.L1,{rating:1174,n:1,dir:1,updated_at:1_000_000});
  /* the same problem again today, a hint, a skip: nothing moves */
  r=await route('/api/practice/attempts','POST',{attempts:[a('ap1-u1-001','right'),a('ap1-u1-002','hint'),a('ap1-u1-003','skip')]},me,env);
  assert.equal(r.daily.L1.rating,1174);assert.equal(r.daily.L1.n,1);
  /* "I can't solve this" lowers it; the page's own numbers are never read */
  r=await route('/api/practice/attempts','POST',{attempts:[a('ap1-u1-002','giveup',{rating:9999})]},me,env);
  assert.ok(r.daily.L1.rating<1174);assert.equal(r.daily.L1.dir,-1);
  await route('/api/practice/state','POST',{state:{dailyR:{L1:{r:2000,n:99}}}},me,env);
  const st=await route('/api/practice/state','GET',{},me,env);
  assert.equal(st.daily.L1.rating,r.daily.L1.rating);assert.equal(st.state.dailyR,undefined,'the state does not carry a rating');
  /* not daily: no rating */
  r=await route('/api/practice/attempts','POST',{attempts:[{item_id:'kr-5',mode:'exam',unit:'mechanics/energy',step:4,result:'right'}]},me,env);
  assert.equal(r.daily.L1.n,2);assert.equal(r.daily.L2,undefined);
  /* each level has its own; the next day the same problem counts again */
  tick(86401);
  r=await route('/api/practice/attempts','POST',{attempts:[a('ap1-u1-001','right'),a('jeem-u1-001','wrong',{level:'L2'})]},me,env);
  assert.equal(r.daily.L1.n,3);assert.equal(r.daily.L2.n,1);assert.ok(r.daily.L2.rating<dailyStart('L2'));
  /* at most DAILY_RATED_PER_DAY a day */
  const many=Array.from({length:50},(_,i)=>a('ap1-x-'+i,'right'));
  await route('/api/practice/attempts','POST',{attempts:many},me,env);r=await route('/api/practice/attempts','POST',{attempts:many.map(x=>({...x,item_id:x.item_id+'b'}))},me,env);
  assert.equal(r.daily.L1.n,3+DAILY_RATED_PER_DAY-2,'two of today\'s were rated already');
  /* hints and give-ups are kept on the attempts; the recent list leaves hints out and reads a give-up as a miss */
  assert.equal(db.prepare("SELECT hints FROM practice_attempts WHERE result='giveup'").get().hints,0);
  const rec=(await route('/api/practice/recent','GET',{},me,env)).attempts;
  assert.ok(!rec.some(x=>x.result==='hint'||x.result==='giveup'));
});

test('an older practice_attempts table gets the new columns',async()=>{
  const {env,route,db}=setup();
  db.exec('CREATE TABLE practice_attempts (id INTEGER PRIMARY KEY AUTOINCREMENT,user_id INTEGER NOT NULL,item_id TEXT NOT NULL,mode TEXT NOT NULL,unit TEXT NOT NULL,step REAL NOT NULL,result TEXT NOT NULL,created_at INTEGER NOT NULL)');
  db.prepare("INSERT INTO practice_attempts(user_id,item_id,mode,unit,step,result,created_at) VALUES(7,'old-1','exam','mechanics/energy',3,'right',1)").run();
  await route('/api/practice/attempts','POST',{attempts:[{item_id:'ap1-u1-001',mode:'track',unit:'mechanics/energy',step:4,result:'right',hints:2,ctx:'daily',level:'L1'}]},me,env);
  const cols=db.prepare('PRAGMA table_info(practice_attempts)').all().map(c=>c.name);
  assert.ok(cols.includes('hints')&&cols.includes('ctx'));
  assert.deepEqual({...db.prepare("SELECT hints,ctx FROM practice_attempts WHERE item_id='ap1-u1-001'").get()},{hints:2,ctx:'daily'});
  assert.equal(db.prepare("SELECT hints FROM practice_attempts WHERE item_id='old-1'").get().hints,0);
});

/* ── the rating model (docs/daily-practice/rating-model.md): events, self-marks (not rated), problem calibration and its guards ── */
test('every daily rating move is logged: server time, ratings before and after, problem rating, prediction, S, K, source, hints',async()=>{
  const {env,route,db}=setup();
  const a=(item_id,result,over={})=>({item_id,mode:'track',unit:'mechanics/energy',step:1.5,result,ctx:'daily',level:'L1',at:999_000,...over});
  let r=await route('/api/practice/attempts','POST',{attempts:[a('ap1-u1-001','hint'),a('ap1-u1-001','right',{hints:0})]},me,env);
  const e=db.prepare('SELECT * FROM practice_rating_events').get();
  assert.equal(e.created_at,1_000_000,'the server\'s clock, not the page\'s');
  assert.deepEqual([e.item_id,e.level,e.unit,e.source,e.hints,e.verified,e.s,e.p,e.r_item,e.r_eff,e.r_level_before,e.k,e.kscale],['ap1-u1-001','L1','mechanics/energy','mc',1,0,1,0.5,1150,1150,1150,48,1]);
  assert.equal(e.r_level_after,1150+16,'the hint recorded before the answer shrinks the rise');assert.equal(e.delta,16);
  assert.deepEqual(r.events.map(x=>[x.item_id,x.delta,x.source]),[['ap1-u1-001',16,'mc']]);
  assert.equal(db.prepare("SELECT level FROM practice_attempts WHERE result='right'").get().level,'L1','the attempt keeps its level');
  /* "I solved it" or "I missed it" without a marking: recorded, no rating event, no level, unit or problem move, no XP */
  const unitBefore=db.prepare("SELECT rating,n FROM practice_skills WHERE user_id=7 AND unit='mechanics/energy'").get();
  r=await route('/api/practice/attempts','POST',{attempts:[a('ap1-u1-002','solved',{mode:'contest',unit:'mechanics/energy'}),a('ap1-u1-003','missed',{mode:'contest',unit:'mechanics/energy'})]},me,env);
  assert.equal(r.events,undefined,'a self-mark is no rating event');assert.equal(r.recorded,2);assert.equal(r.league_xp,0,'and earns no league XP in the daily problems');
  assert.equal(r.daily.L1.rating,1166);assert.equal(r.daily.L1.n,1,'the level does not move');
  assert.deepEqual(db.prepare("SELECT rating,n FROM practice_skills WHERE user_id=7 AND unit='mechanics/energy'").get(),unitBefore,'nor the unit');
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM practice_item_stats WHERE item_id IN ('ap1-u1-002','ap1-u1-003')").get().n,0,'nor the problem');
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM practice_attempts WHERE result IN ('solved','missed')").get().n,2,'the attempts are kept');
  /* and it does not use up the problem's one rated answer of the day: a checked answer later still counts */
  r=await route('/api/practice/attempts','POST',{attempts:[a('ap1-u1-002','right')]},me,env);assert.equal(r.events.length,1);
  /* the problem's prior is fixed the first time it is seen */
  await route('/api/practice/attempts','POST',{attempts:[a('opho-2020-T~3','giveup',{mode:'contest',unit:'contest/opho',step:7.5})]},me,env);
  assert.equal(db.prepare("SELECT prior FROM practice_item_stats WHERE item_id='opho-2020-T~3'").get().prior,1750);
  const own=await route('/api/practice/rating-events','GET',{},me,env);
  assert.deepEqual(own.events.map(x=>x.source),['giveup','mc','mc']);assert.equal((await route('/api/practice/rating-events','GET',{},other,env)).events.length,0);
});

test('problem calibration: first answers only, learners with history, a daily cap, no made-up runs; shrunk to the prior',async()=>{
  const {env,route,db,tick}=setup();
  const a=(item_id,result,over={})=>({item_id,mode:'track',unit:'mechanics/energy',step:5,result,ctx:'daily',level:'L1',...over});
  const counted=()=>db.prepare('SELECT COALESCE(SUM(item_counted),0) AS n FROM practice_rating_events').get().n;
  /* a new learner: their first five answers do not move any problem */
  await route('/api/practice/attempts','POST',{attempts:[1,2,3,4,5].map(i=>a('warm-'+i,i%2?'right':'wrong'))},me,env);
  assert.equal(counted(),0);
  assert.deepEqual({...db.prepare("SELECT n,rating,prior FROM practice_item_stats WHERE item_id='warm-1'").get()},{n:0,rating:1500,prior:1500});
  r0:{
    const r=await route('/api/practice/attempts','POST',{attempts:[a('target','wrong')]},me,env);
    const st=db.prepare("SELECT * FROM practice_item_stats WHERE item_id='target'").get(),ev=r.events[0];
    assert.equal(ev.source,'mc');assert.equal(counted(),1);
    const d=16*0.75*(ev.p-0);assert.equal(st.raw,Math.round((1500+d)*10)/10,'client-checked answers weigh 0.75');
    assert.equal(st.n,0.75);assert.equal(st.rating,Math.round((1500+0.75/20.75*(st.raw-1500))*10)/10,'shown rating pulled to the prior');
  }
  /* the same learner on the same problem another day: not a first answer */
  tick(86401);
  await route('/api/practice/attempts','POST',{attempts:[a('target','right')]},me,env);
  assert.equal(db.prepare("SELECT users FROM practice_item_stats WHERE item_id='target'").get().users,1);
  /* a learner who answered it outside the daily problems first: not a first answer either */
  await route('/api/practice/attempts','POST',{attempts:[{item_id:'seen-before',mode:'track',unit:'mechanics/energy',step:5,result:'right'}]},me,env);
  await route('/api/practice/attempts','POST',{attempts:[a('seen-before','right')]},me,env);
  assert.equal(db.prepare("SELECT n FROM practice_item_stats WHERE item_id='seen-before'").get().n,0);
  /* at most 20 problem updates a day per learner */
  tick(86401);
  await route('/api/practice/attempts','POST',{attempts:Array.from({length:30},(_,i)=>a('cap-'+i,i%2?'right':'wrong'))},me,env);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM practice_item_stats WHERE item_id LIKE 'cap-%' AND n>0").get().n,20);
  /* made-up runs: every answer right on problems far above the learner */
  const cheat={id:9};
  await route('/api/practice/attempts','POST',{attempts:Array.from({length:20},(_,i)=>a('hard-'+i,'right',{step:9}))},cheat,env);
  tick(86401);
  await route('/api/practice/attempts','POST',{attempts:[a('hard-x','right',{step:9})]},cheat,env);
  assert.equal(db.prepare("SELECT n FROM practice_item_stats WHERE item_id='hard-x'").get().n,0,'an anomalous run teaches the problem nothing');
  /* the calibrated ratings, for the page */
  await fails(route('/api/practice/items','GET',{},null,env),'login_required');
  const items=(await route('/api/practice/items','GET',{},me,env)).items;
  assert.ok(items.target&&items.target[1]===0.75);assert.equal(items['warm-1'],undefined,'problems with no answers behind them are left to their prior');
});

test('an answer bound to a grading is recorded but moves nothing (the grading moved it once)',async()=>{
  const {env,route,db}=setup();
  const r=await route('/api/practice/attempts','POST',{attempts:[{item_id:'opho-2020-T~1',mode:'contest',unit:'contest/opho',step:6.5,result:'solved',ctx:'daily',level:'L3',graded:42}]},me,env);
  assert.equal(r.daily.L3,undefined);assert.equal(r.events,undefined);assert.equal(r.league_xp,0);
  assert.equal(db.prepare('SELECT graded_id FROM practice_attempts').get().graded_id,42);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM practice_skills').get().n,0);
  await fails(route('/api/practice/attempts','POST',{attempts:[{item_id:'opho-2020-T~1',mode:'contest',unit:'contest/opho',step:7,result:'solved',graded:'x'}]},me,env),'bad_attempt');
});

test('labelled priors are the server\'s: the page\'s step is ignored for a labelled problem, a late label re-bases, the report compares',async()=>{
  const {env,route,db}=setup();
  usePriors({v:'t',n:2,p:{'lab-1':[1720,40],'lab-2':[1300,10]}});
  try{
    const a=(item_id,result,over={})=>({item_id,mode:'track',unit:'mechanics/energy',step:4,result,ctx:'daily',level:'L1',...over});
    await route('/api/practice/attempts','POST',{attempts:[a('lab-1','right'),a('free-1','right')]},me,env);
    const row=id=>({...db.prepare('SELECT prior,raw,rating,shrink,prior_src FROM practice_item_stats WHERE item_id=?').get(id)});
    assert.deepEqual(row('lab-1'),{prior:1720,raw:1720,rating:1720,shrink:40,prior_src:'label'},'the label, not the page\'s step 4');
    assert.deepEqual(row('free-1'),{prior:1400,raw:1400,rating:1400,shrink:20,prior_src:'step'},'no label: the step formula');
    /* a problem first seen on the formula, labelled later: the prior moves to the label and the evidence moves with it */
    db.prepare("INSERT INTO practice_item_stats(item_id,prior,raw,rating,n,users,sum_s,sum_p,last_at,shrink,prior_src) VALUES('lab-2',1500,1560,1530,20,20,10,10,1,20,'step')").run();
    await route('/api/practice/attempts','POST',{attempts:[a('lab-2','wrong',{step:5})]},me,env);
    const r2=row('lab-2');assert.equal(r2.prior,1300);assert.equal(r2.raw,1360);assert.equal(r2.shrink,10);assert.equal(r2.prior_src,'label');
    assert.equal(r2.rating,Math.round((1300+20/30*60)*10)/10,'rating from the new prior with the label\'s pseudo-count');
    /* the report: labelled problems with enough graded answers, bias and correlation */
    db.prepare("UPDATE practice_item_stats SET n=25,users=25,rating=1760,raw=1800,sum_s=10,sum_p=12 WHERE item_id='lab-1'").run();
    db.prepare("UPDATE practice_item_stats SET n=30,users=30,rating=1340,raw=1360 WHERE item_id='lab-2'").run();
    db.prepare("INSERT INTO practice_item_stats(item_id,prior,raw,rating,n,users,sum_s,sum_p,last_at,shrink,prior_src) VALUES('lab-3',1500,1520,1510,22,22,11,11,1,30,'label')").run();
    const rep=await itemPriorReport(env,{minN:20});
    assert.equal(rep.items,3);assert.equal(rep.bias,Math.round((40+40+10)/3*10)/10);assert.ok(rep.corr>0.99,'priors and calibrated ratings line up');
    assert.equal(rep.largest[0].id,'lab-1');assert.ok(rep.sources.some(x=>x.src==='step'&&x.items===1));
    assert.equal((await itemPriorReport(env,{minN:100})).items,0);
  }finally{usePriors(NO_PRIORS);}
});

test('the rating ranking is kept per goal: each member listed once, under the goal practised last, after a few answers',async()=>{
  const {env,route,db}=setup();
  db.exec("CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY,nickname TEXT,avatar TEXT,deleted INTEGER DEFAULT 0)");
  assert.deepEqual((await route('/api/practice/ranking/L1','GET',{},null,env)).users,[],'public: no account needed, and it makes the tables');
  db.exec("INSERT INTO users(id,nickname) VALUES(1,'a'),(2,'b'),(3,'c'),(4,'d')");
  const put=(u,lv,r,n,at)=>db.prepare('INSERT INTO practice_daily(user_id,level,rating,n,dir,updated_at) VALUES(?,?,?,?,0,?)').run(u,lv,r,n,at);
  put(1,'L4',1900,12,100);put(1,'L4.mechanics',1900,12,100);
  put(2,'L4',1700,8,50);put(2,'L1',1500,20,200);   /* moved to L1 later: listed under L1 only */
  put(3,'L4',1800,2,300);                          /* too few answers yet */
  put(4,'L5',1850,6,10);
  const l4=await route('/api/practice/ranking/L4','GET',{},me,env);
  assert.deepEqual(l4.users.map(u=>u.nickname),['a']);assert.equal(l4.users[0].rank,1);assert.equal(l4.users[0].rating,2950,'on the problem-list scale');
  assert.deepEqual((await route('/api/practice/ranking/L1','GET',{},{id:2},env)).users.map(u=>[u.nickname,u.me]),[['b',true]]);
  assert.equal((await route('/api/practice/ranking/L1','GET',{},{id:2},env)).mine.rank,1);
  assert.deepEqual((await route('/api/practice/ranking/L5','GET',{},null,env)).users.map(u=>u.nickname),['d']);
  await fails(route('/api/practice/ranking/L9','GET',{},null,env),'login_required');
});

test('placement progress travels with the account: the newer copy wins and the end mark is kept', () => {
  const mid = { lv: 'L2', base: 1300, areas: ['mechanics', 'em'], i: 1, k: 2, r: 1350, res: { mechanics: 1400 }, seen: ['a1', 'b2'], n: 7, right: 4, at: 100 };
  assert.deepEqual(mergeState({}, { diagProg: mid }).diagProg, mid);
  assert.deepEqual(mergeState({ diagProg: mid }, {}).diagProg, mid, 'a device without it does not drop the account copy');
  const done = { lv: 'L2', done: 1, at: 200 };
  assert.deepEqual(mergeState({ diagProg: done }, { diagProg: mid }).diagProg, done, 'a finished test is not brought back by an older copy');
  assert.deepEqual(mergeState({ diagProg: mid }, { diagProg: { ...mid, n: 9, at: 150 } }).diagProg.n, 9);
  assert.equal(mergeState({}, { diagProg: { lv: 'L9', at: 1 } }).diagProg, undefined);
});

test('difficulty votes: only after trying the problem, one per member, counted as easier / about right / harder',async()=>{
  const {env,route}=setup();
  await fails(route('/api/practice/vote','POST',{item_id:'kr-1',vote:1},me,env),'not_tried');
  await route('/api/practice/attempts','POST',{attempts:[{item_id:'kr-1',mode:'exam',unit:'mechanics/energy',step:4,result:'wrong'}]},me,env);
  await route('/api/practice/attempts','POST',{attempts:[{item_id:'kr-1',mode:'exam',unit:'mechanics/energy',step:4,result:'right'}]},other,env);
  await fails(route('/api/practice/vote','POST',{item_id:'kr-1',vote:2},me,env),'bad_vote');
  let r=await route('/api/practice/vote','POST',{item_id:'kr-1',vote:1},me,env);
  assert.deepEqual(r.votes['kr-1'],[0,0,1]);assert.equal(r.mine['kr-1'],1);
  r=await route('/api/practice/vote','POST',{item_id:'kr-1',vote:-1},me,env);
  assert.deepEqual(r.votes['kr-1'],[1,0,0],'a second vote replaces the first');
  await route('/api/practice/vote','POST',{item_id:'kr-1',vote:0},other,env);
  r=await route('/api/practice/votes','POST',{ids:['kr-1','kr-9','bad id']},other,env);
  assert.deepEqual(r.votes,{'kr-1':[1,1,0]});assert.deepEqual(r.mine,{'kr-1':0});
});
