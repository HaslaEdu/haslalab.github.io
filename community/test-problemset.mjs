import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {createProblemsetRouter, baseRating, psStep, psStart, problemsetDeletion, ensureProblemsetSchema, problemKind, mcItems, checkMc,
  psRateGraded, psReplayAll, replayEvents, MC_NO_KEY} from './src/problemset.js';
import {OMR_CATALOG} from './src/omr-catalog.js';
import PS from '../practice/problemset.json' with {type: 'json'};

class H extends Error{constructor(status,code){super(code);this.status=status;this.code=code;}}
const bad=code=>{throw new H(400,code);};
function setup(){
  const db=new DatabaseSync(':memory:');
  db.exec("CREATE TABLE users(id INTEGER PRIMARY KEY,nickname TEXT,avatar TEXT,deleted INTEGER DEFAULT 0)");
  db.exec("INSERT INTO users(id,nickname) VALUES(1,'ana'),(2,'bo'),(3,'cy')");
  const D1={async batch(s){for(const x of s)await x.run();},prepare(sql){let args=[];return{bind(...a){args=a;return this;},async first(){return db.prepare(sql).get(...args)||null;},
    async all(){return{results:db.prepare(sql).all(...args)};},async run(){return db.prepare(sql).run(...args);}};}};
  const hits=new Map();let t=1_800_000_000;
  const route=createProblemsetRouter({bad,HttpError:H,now:()=>t++,needUser:u=>{if(!u)throw new H(401,'login_required');return u;},
    limit:async(env,k,max)=>{const n=(hits.get(k)||0)+1;hits.set(k,n);if(n>max)throw new H(429,'rate_limited');}});
  const env={DB:D1};
  const r=(p,m,b,me,req={})=>route(p,m,b,me,req,env);r.env=env;r.db=db;r.tick=()=>t++;return r;
}
const ana={id:1},bo={id:2},cy={id:3},admin={id:9,role:'admin'};
const hard=PS.items.filter(x=>problemKind(x[0])==='written').reduce((a,b)=>b[7]>a[7]?b:a);
/* a keyed KPhE question, its answer and a wrong one */
const mcId=Object.entries(mcItems()).find(([,n])=>n===1)[0];
const omrOf=id=>{const m=/^kphe-(\d{4}-\d)-(T\d[a-d])(?:-Q(\d+))?$/.exec(id);return {exam:OMR_CATALOG[`kphe:${m[1]}:${m[2]}`],q:m[3]?+m[3]:null};};
const {exam,q}=omrOf(mcId),key=[].concat(exam.key[q-1])[0],wrong=[1,2,3,4,5].find(x=>![].concat(exam.key[q-1]).includes(x));

test('the start is the shown start of the study level; L4 when none is given', ()=>{
  assert.deepEqual(['L1','L2','L3','L4','L5'].map(psStart),[838,913,1194,1825,2450]);
  assert.equal(psStart(undefined),1825);assert.equal(psStart('L9'),1825);
});

test('an Elo step: beating a harder problem gains more; a giveup falls at least K/2', ()=>{
  const u={rating:1200,n:0};
  const up=psStep(u,{rating:2000,n:0,adj:0},1).user-1200, small=psStep(u,{rating:900,n:0,adj:0},1).user-1200;
  assert.ok(up>small&&small>0);
  assert.ok(psStep(u,{rating:2000,n:0,adj:0},1).adj<0, 'a problem someone solved gets easier');
  /* a problem far above: a plain 0 costs almost nothing, a giveup at least 24 */
  assert.ok(psStep(u,{rating:3000,n:0,adj:0},0).user>1199);
  assert.equal(psStep(u,{rating:3000,n:0,adj:0},0,{giveup:true}).user,1200-24);
});

test('which problems are checked here: KPhE questions with a key; F=ma and Physics Bowl wait for one', ()=>{
  assert.equal(problemKind(mcId),'mc');
  const fma=PS.items.find(x=>x[1]==='fma')[0],pb=PS.items.find(x=>x[1]==='physicsbowl')[0];
  assert.equal(problemKind(fma),'mc_nokey');assert.equal(problemKind(pb),'mc_nokey');
  assert.ok(MC_NO_KEY.includes('fma'));
  assert.equal(problemKind(hard[0]),'written');
  assert.ok(Object.keys(mcItems()).length>500);
  /* a question under review has no key */
  for(const e of Object.values(OMR_CATALOG))for(const n of e.reviewQuestions||[]){const m=/^kphe:(\d{4}-\d):(T\d[a-d])$/.exec(e.id);assert.notEqual(problemKind(`kphe-${m[1]}-${m[2]}-Q${n}`),'mc');}
  assert.equal(checkMc(mcId,[key]).s,1);assert.equal(checkMc(mcId,[wrong]).s,0);assert.equal(checkMc(mcId,[9]),null);assert.equal(checkMc(mcId,[1,2]),null);
});

test('self-marks are a checklist: kept and counted, no rating moves', async ()=>{
  const r=setup();
  await assert.rejects(r('/api/problemset/mark','POST',{id:hard[0],result:'solved'},null),e=>e.code==='login_required');
  await assert.rejects(r('/api/problemset/mark','POST',{id:'nope-2020-T1',result:'solved'},ana),e=>e.code==='bad_problem');
  await assert.rejects(r('/api/problemset/mark','POST',{id:hard[0],result:'aced'},ana),e=>e.code==='bad_result');
  const a=await r('/api/problemset/mark','POST',{id:hard[0],result:'solved',level:'L2'},ana);
  assert.equal(a.rated,false);assert.equal(a.delta,0);assert.equal(a.rating,psStart('L2'));assert.equal(a.problem.rating,baseRating(hard[0]));
  await r('/api/problemset/mark','POST',{id:hard[0],result:'unsolved'},ana);
  await r('/api/problemset/mark','POST',{id:hard[0],result:'clear'},ana);
  await r('/api/problemset/mark','POST',{id:hard[0],result:'solved'},ana);
  const me=await r('/api/problemset/me','GET',null,ana);
  assert.equal(me.marks[hard[0]],'solved');assert.equal(me.solved,1);assert.equal(me.n,0,'no checked result');assert.equal(me.rating,psStart('L2'));
  const stats=await r('/api/problemset/stats','GET',null,null);
  assert.deepEqual(stats.problems[hard[0]].slice(0,2),[1,1]);assert.equal(stats.problems[hard[0]][3],baseRating(hard[0]));
  assert.equal(stats.mc[mcId],1);assert.equal(JSON.stringify(stats).includes('accepted'),false,'the key is never listed');
});

test('a multiple-choice answer is checked against the key, once; the first moves the rating from the level start', async ()=>{
  const r=setup();
  await assert.rejects(r('/api/problemset/answer','POST',{id:hard[0],answer:1},ana),e=>e.code==='no_key');
  await assert.rejects(r('/api/problemset/answer','POST',{id:mcId,answer:7},ana),e=>e.code==='bad_answer');
  const a=await r('/api/problemset/answer','POST',{id:mcId,answer:key,level:'L3'},ana);
  assert.equal(a.correct,true);assert.equal(a.counted,true);assert.equal(a.start,psStart('L3'));assert.ok(a.rating>psStart('L3'));
  const b=await r('/api/problemset/answer','POST',{id:mcId,answer:wrong},ana);
  assert.equal(b.correct,false);assert.equal(b.counted,false);assert.equal(b.rating,a.rating,'answering again moves nothing');
  const c=await r('/api/problemset/answer','POST',{id:mcId,answer:wrong,level:'L1'},bo);
  assert.equal(c.correct,false);assert.ok(c.rating<psStart('L1'));assert.deepEqual(c.accepted,[[].concat(exam.key[q-1])].map(x=>x));
  const me=await r('/api/problemset/me','GET',null,ana);
  assert.equal(me.n,1);assert.equal(me.level,'L3');assert.deepEqual(me.checked[mcId],{source:'mc',s:1});assert.equal(me.deltas[mcId],a.delta);
  /* the level is kept from the first checked result */
  const d=await r('/api/problemset/giveup','POST',{id:hard[0],level:'L5'},ana);
  assert.ok(d.rating<a.rating);assert.equal((await r('/api/problemset/me','GET',null,ana)).level,'L3');
});

test('a whole keyed paper: S = the share of right answers', async ()=>{
  const r=setup();
  const paper=Object.entries(mcItems()).find(([,n])=>n>1);
  const {exam:e}=omrOf(paper[0]);
  const answers=e.key.map((k,i)=>i%2?[].concat(k)[0]:0);
  const out=await r('/api/problemset/answer','POST',{id:paper[0],answers},ana);
  assert.equal(out.right.length,paper[1]);assert.ok(Math.abs(out.s-out.right.filter(Boolean).length/paper[1])<1e-9);
});

test('"못 풀겠어요" is S = 0 with the giveup floor', async ()=>{
  const r=setup();
  const g=await r('/api/problemset/giveup','POST',{id:hard[0],level:'L1'},ana);
  assert.equal(g.source,'giveup');assert.equal(g.s,0);assert.ok(g.delta<=-24,'at least K/2 = 24');
});

test('the leaderboard lists members with at least three checked results', async ()=>{
  const r=setup();
  const ids=Object.keys(mcItems()).filter(id=>mcItems()[id]===1).slice(0,3);
  const keyOf=id=>{const o=omrOf(id);return [].concat(o.exam.key[o.q-1])[0];};
  for(const id of ids)await r('/api/problemset/answer','POST',{id,answer:keyOf(id),level:'L3'},ana);
  for(const id of ids)await r('/api/problemset/giveup','POST',{id,level:'L3'},bo);
  for(const id of PS.items.slice(0,5).map(x=>x[0]))await r('/api/problemset/mark','POST',{id,result:'solved'},cy);
  const lb=(await r('/api/problemset/leaderboard','GET',null,null)).users;
  assert.deepEqual(lb.map(u=>u.nickname),['ana','bo'],'self-marks alone never rank');
  assert.ok(lb[0].rating>lb[1].rating);
  assert.equal((await r('/api/problemset/me','GET',null,ana)).rank,1);
  for(const s of problemsetDeletion(r.env,1))await s.run();
  assert.deepEqual((await r('/api/problemset/leaderboard','GET',null,null)).users.map(u=>u.nickname),['bo']);
});

test('replay: worked out again from the events gives the live ratings, drops old self-mark moves, and is idempotent', async ()=>{
  const r=setup();
  /* a member from before: rated by self-marks at the old 1200 start */
  await ensureProblemsetSchema(r.env);
  r.db.prepare("INSERT INTO ps_users(user_id,rating,n,solved,updated_at) VALUES(3,1350,4,4,1)").run();
  r.db.prepare("INSERT INTO ps_marks(user_id,problem_id,result,delta,created_at,updated_at) VALUES(3,?,'solved',40,1,1)").run(hard[0]);
  const legacy=PS.items.find(x=>problemKind(x[0])==='written'&&x[0]!==hard[0])[0];
  r.db.prepare("INSERT INTO ps_problems(problem_id,adj,n,solved,partial) VALUES(?,-30,1,1,0)").run(legacy);
  const ids=Object.keys(mcItems()).filter(id=>mcItems()[id]===1).slice(0,4);
  const keyOf=id=>{const o=omrOf(id);return [].concat(o.exam.key[o.q-1])[0];};
  await r('/api/problemset/answer','POST',{id:ids[0],answer:keyOf(ids[0]),level:'L4'},ana);
  await r('/api/problemset/answer','POST',{id:ids[0],answer:keyOf(ids[0])===1?2:1,level:'L2'},bo);
  await r('/api/problemset/giveup','POST',{id:ids[1]},ana);
  await psRateGraded(r.env,2,{id:hard[0],s:0.85,gradedId:77,level:'L2',t:r.tick()});
  await r('/api/problemset/answer','POST',{id:ids[0],answer:keyOf(ids[0])},ana);   /* again: not counted */
  const live=Object.fromEntries(r.db.prepare('SELECT user_id,rating FROM ps_users').all().map(x=>[x.user_id,x.rating]));
  const liveAdj=Object.fromEntries(r.db.prepare('SELECT problem_id,adj FROM ps_problems').all().map(x=>[x.problem_id,x.adj]));
  await assert.rejects(r('/api/problemset/admin/replay','POST',{dry_run:false},ana),e=>e.code==='staff_only');
  const dry=await r('/api/problemset/admin/replay','POST',{},admin);
  assert.equal(dry.dry_run,true);assert.equal(dry.events,5);assert.equal(dry.counted,4);
  assert.equal(r.db.prepare('SELECT rating FROM ps_users WHERE user_id=3').get().rating,1350,'a dry run writes nothing');
  const run=await r('/api/problemset/admin/replay','POST',{dry_run:false},admin);
  assert.equal(run.dry_run,false);
  const after=Object.fromEntries(r.db.prepare('SELECT user_id,rating,n FROM ps_users').all().map(x=>[x.user_id,[x.rating,x.n]]));
  assert.ok(Math.abs(after[1][0]-live[1])<1e-6);assert.ok(Math.abs(after[2][0]-live[2])<1e-6);assert.equal(after[1][1],2);
  assert.deepEqual(after[3],[psStart('L4'),0],'a self-marks-only member goes back to the start');
  assert.equal(r.db.prepare('SELECT delta FROM ps_marks WHERE user_id=3').get().delta,0);
  /* the old self-mark offset (−30) is gone; the checklist count stays */
  assert.deepEqual({...r.db.prepare('SELECT adj,n,solved FROM ps_problems WHERE problem_id=?').get(legacy)},{adj:0,n:1,solved:1});
  for(const [id,adj] of Object.entries(liveAdj))if(id!==legacy)assert.ok(Math.abs(r.db.prepare('SELECT adj FROM ps_problems WHERE problem_id=?').get(id).adj-adj)<1e-6,id);
  const snap=JSON.stringify(r.db.prepare('SELECT user_id,rating,n,level FROM ps_users ORDER BY user_id').all())+JSON.stringify(r.db.prepare('SELECT * FROM ps_problems ORDER BY problem_id').all());
  await r('/api/problemset/admin/replay','POST',{dry_run:false},admin);
  const snap2=JSON.stringify(r.db.prepare('SELECT user_id,rating,n,level FROM ps_users ORDER BY user_id').all())+JSON.stringify(r.db.prepare('SELECT * FROM ps_problems ORDER BY problem_id').all());
  assert.equal(snap2,snap,'running it twice changes nothing');
});

test('replayEvents uses the base ratings it is given (the recalibrated list)', ()=>{
  const ev=[{id:1,user_id:1,problem_id:'x-2000-T1',source:'mc',s:1}];
  const a=replayEvents(ev,new Map([[1,'L3']]),new Map([['x-2000-T1',1000]])),b=replayEvents(ev,new Map([[1,'L3']]),new Map([['x-2000-T1',2500]]));
  assert.ok(b.users.get(1).rating>a.users.get(1).rating);
  assert.equal(replayEvents(ev,new Map(),new Map()).events[0].counted,0,'a problem no longer listed is not counted');
});

test('schema can be ensured before any route ran (account deletion path)', async ()=>{
  const r=setup();await ensureProblemsetSchema(r.env);
  for(const s of problemsetDeletion(r.env,2))await s.run();
});
