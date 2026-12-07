import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {createProblemsetRouter, baseRating, psStep, problemsetDeletion, ensureProblemsetSchema} from './src/problemset.js';
import PS from '../practice/problemset.json' with {type: 'json'};

class H extends Error{constructor(status,code){super(code);this.status=status;this.code=code;}}
const bad=code=>{throw new H(400,code);};
function setup(){
  const db=new DatabaseSync(':memory:');
  db.exec("CREATE TABLE users(id INTEGER PRIMARY KEY,nickname TEXT,avatar TEXT,deleted INTEGER DEFAULT 0)");
  db.exec("INSERT INTO users(id,nickname) VALUES(1,'ana'),(2,'bo')");
  const D1={async batch(s){for(const x of s)await x.run();},prepare(sql){let args=[];return{bind(...a){args=a;return this;},async first(){return db.prepare(sql).get(...args)||null;},
    async all(){return{results:db.prepare(sql).all(...args)};},async run(){return db.prepare(sql).run(...args);}};}};
  const hits=new Map();
  const route=createProblemsetRouter({bad,now:()=>1_800_000_000,needUser:u=>{if(!u)throw new H(401,'login_required');return u;},
    limit:async(env,k,max)=>{const n=(hits.get(k)||0)+1;hits.set(k,n);if(n>max)throw new H(429,'rate_limited');}});
  const env={DB:D1};
  const r=(p,m,b,me)=>route(p,m,b,me,{},env);r.env=env;r.db=db;return r;
}
const ana={id:1},bo={id:2};
const [easy,hard]=[PS.items.reduce((a,b)=>b[7]<a[7]?b:a),PS.items.reduce((a,b)=>b[7]>a[7]?b:a)];

test('an Elo step: beating a harder problem gains more than an easier one', () => {
  const u={rating:1200,n:0};
  const up=psStep(u,{rating:2000,n:0,adj:0},1).user-1200, small=psStep(u,{rating:900,n:0,adj:0},1).user-1200;
  assert.ok(up>small&&small>0);
  assert.ok(psStep(u,{rating:900,n:0,adj:0},0).user<1200);
  assert.ok(psStep(u,{rating:2000,n:0,adj:0},1).adj<0, 'a problem someone solved gets easier');
});

test('marks move the rating once; changing or clearing a mark cannot farm it', async () => {
  const r=setup();
  await assert.rejects(r('/api/problemset/mark','POST',{id:hard[0],result:'solved'},null),e=>e.code==='login_required');
  await assert.rejects(r('/api/problemset/mark','POST',{id:'nope-2020-T1',result:'solved'},ana),e=>e.code==='bad_problem');
  await assert.rejects(r('/api/problemset/mark','POST',{id:hard[0],result:'aced'},ana),e=>e.code==='bad_result');
  const a=await r('/api/problemset/mark','POST',{id:hard[0],result:'solved'},ana);
  assert.ok(a.first&&a.delta>0&&a.rating>1200);
  assert.ok(a.problem.rating<baseRating(hard[0]));
  const again=await r('/api/problemset/mark','POST',{id:hard[0],result:'unsolved'},ana);
  assert.equal(again.rating,a.rating);assert.equal(again.first,false);
  await r('/api/problemset/mark','POST',{id:hard[0],result:'clear'},ana);
  const re=await r('/api/problemset/mark','POST',{id:hard[0],result:'solved'},ana);
  assert.equal(re.rating,a.rating,'clearing and marking again does not count twice');
  const me=await r('/api/problemset/me','GET',null,ana);
  assert.equal(me.marks[hard[0]],'solved');assert.equal(me.solved,1);assert.equal(me.n,1);
  const stats=await r('/api/problemset/stats','GET',null,null);
  assert.deepEqual(stats.problems[hard[0]].slice(0,2),[1,1]);
});

test('the leaderboard lists members with at least three marks, best first', async () => {
  const r=setup();
  const pick=PS.items.slice(0,4).map(x=>x[0]);
  for(const id of pick.slice(0,3))await r('/api/problemset/mark','POST',{id,result:'solved'},ana);
  for(const id of pick.slice(0,3))await r('/api/problemset/mark','POST',{id,result:'unsolved'},bo);
  await r('/api/problemset/mark','POST',{id:easy[0],result:'partial'},bo);
  const lb=(await r('/api/problemset/leaderboard','GET',null,null)).users;
  assert.deepEqual(lb.map(u=>u.nickname),['ana','bo']);
  assert.ok(lb[0].rating>lb[1].rating);
  assert.equal((await r('/api/problemset/me','GET',null,ana)).rank,1);
  for(const s of problemsetDeletion(r.env,1))await s.run();
  assert.deepEqual((await r('/api/problemset/leaderboard','GET',null,null)).users.map(u=>u.nickname),['bo']);
});

test('schema can be ensured before any route ran (account deletion path)', async () => {
  const r=setup();await ensureProblemsetSchema(r.env);
  for(const s of problemsetDeletion(r.env,2))await s.run();
});
