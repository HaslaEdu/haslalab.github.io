import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {createAchievementRouter, serverEarned, DEVICE_ONLY, ACH_REWARD} from './src/achievements.js';

class H extends Error{constructor(status,code){super(code);this.status=status;this.code=code;}}
function setup(){
  const db=new DatabaseSync(':memory:');
  db.exec(`CREATE TABLE users(id INTEGER PRIMARY KEY,nickname TEXT,exam_tokens REAL DEFAULT 3,exam_half INTEGER DEFAULT 0);
    CREATE TABLE lab_ledger(id INTEGER PRIMARY KEY,user_id INTEGER,delta REAL,reason TEXT,note TEXT,created_at INTEGER);
    CREATE TABLE practice_attempts(id INTEGER PRIMARY KEY AUTOINCREMENT,user_id INTEGER,item_id TEXT,mode TEXT,unit TEXT,step REAL,result TEXT,created_at INTEGER);
    CREATE TABLE posts(id INTEGER PRIMARY KEY,user_id INTEGER,board TEXT);
    CREATE TABLE comments(id INTEGER PRIMARY KEY,user_id INTEGER,post_id INTEGER);
    INSERT INTO users(id,nickname) VALUES(1,'a'),(2,'b');`);
  const D1={/* one transaction, as D1 runs a batch: nothing comes between its statements */batch(s){return Promise.all(s.map(x=>x.all()));},prepare(sql){let args=[];return{bind(...a){args=a;return this;},
    async first(){return db.prepare(sql).get(...args)||null;},async all(){return{results:db.prepare(sql).all(...args)};},async run(){const r=db.prepare(sql).run(...args);return{meta:{changes:Number(r.changes),last_row_id:Number(r.lastInsertRowid)}};}};}};
  const env={DB:D1};let t=1_800_000_000;
  const route=createAchievementRouter({HttpError:H,needUser:u=>{if(!u)throw new H(401,'login_required');return u;},limit:async()=>{},now:()=>t});
  const att=(user,item,unit,result,mode='exam')=>db.prepare('INSERT INTO practice_attempts(user_id,item_id,mode,unit,step,result,created_at) VALUES(?,?,?,?,?,?,?)').run(user,item,mode,unit,3,result,t);
  return {db,env,att,call:(m,body,me)=>route('/api/me/achievements',m,body,me,null,env),claim:(body,me)=>route('/api/me/achievements/claim','POST',body,me,null,env)};
}
const bal=(db,id)=>db.prepare('SELECT exam_tokens AS b FROM users WHERE id=?').get(id).b;

test('the server counts from the account\'s records: wrong tries before a right one, a run of five, the three olympiads, the three exams',async()=>{
  const {env,att}=setup();
  for(let i=0;i<3;i++)att(1,'ap1-q1','mechanics/kinematics','wrong');
  att(1,'ap1-q1','mechanics/kinematics','right');
  for(const id of ['fma-1','jeem-2','ipho-2019-t1','apho-2018-t2']) att(1,id,'mechanics/energy','right');
  att(1,'eupho-2020-t1','contest/eupho','right','contest');
  const {earned}=await serverEarned(env,1);
  for(const id of ['rank1','mech','edisons_lightbulb','quantum_computer','samraman_sang','ipsi_master','past1','eupho'])assert.ok(earned.has(id),id);
  for(const id of ['rank2','master_mechanics_newton','friendly_neighborhood','haneuls_buddy','grandmaster'])assert.ok(!earned.has(id),id);
  assert.equal((await serverEarned(env,2)).earned.size,0,'another member\'s records are not theirs');
});

test('each achievement pays 0.1 token once; the page may add only device-only ones; a second claim pays nothing',async()=>{
  const {db,env,att,call}=setup();
  att(1,'ap1-q1','mechanics/kinematics','right');
  await assert.rejects(call('POST',{},null),e=>e.code==='login_required');
  const before=bal(db,1);
  const r=await call('POST',{device:['pet','tachyon','grandmaster','rank4','<script>',42]},{id:1});
  assert.deepEqual(r.new.sort(),['mech','pet','rank1','tachyon'].sort(),'server-counted ones come from the records, the rest only from DEVICE_ONLY');
  assert.equal(ACH_REWARD,1);assert.equal(r.reward,0.1);
  assert.ok(Math.abs(bal(db,1)-(before+0.4))<1e-9);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM lab_ledger WHERE user_id=1 AND reason='achievement'").get().n,4);
  const again=await call('POST',{device:['pet','tachyon']},{id:1});
  assert.deepEqual(again.new,[]);assert.ok(Math.abs(bal(db,1)-(before+0.4))<1e-9,'paid once');
  assert.deepEqual((await call('GET',{},{id:1})).earned.sort(),['mech','pet','rank1','tachyon'].sort());
  assert.ok(DEVICE_ONLY.includes('sandbox_easter_eggs')&&!DEVICE_ONLY.includes('rank4')&&!DEVICE_ONLY.includes('grandmaster'));
});

test('community and Haneul counts: five posts and five replies; ten questions to Haneul',async()=>{
  const {db,env}=setup();
  db.exec('CREATE TABLE ai_usage(id INTEGER PRIMARY KEY,user_id INTEGER,blocked TEXT)');
  for(let i=0;i<5;i++)db.exec(`INSERT INTO posts(user_id,board) VALUES(1,'free');INSERT INTO comments(user_id,post_id) VALUES(1,1)`);
  for(let i=0;i<10;i++)db.exec('INSERT INTO ai_usage(user_id,blocked) VALUES(1,NULL)');
  const r=await serverEarned(env,1);
  assert.ok(r.earned.has('friendly_neighborhood')&&r.earned.has('haneuls_buddy'));assert.equal(r.posts,5);assert.equal(r.comments,5);
});

test('with the accept button the token waits: one accepted, then all, never twice; rows from before are not paid again',async()=>{
  const {db,env,att,call,claim}=setup(),me={id:1},near=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,`${a} ≠ ${b}`);
  db.exec("CREATE TABLE user_achievements(user_id INTEGER NOT NULL,ach_id TEXT NOT NULL,earned_at INTEGER NOT NULL,PRIMARY KEY(user_id,ach_id));INSERT INTO user_achievements VALUES(1,'dizzy',5)");
  att(1,'ap1-q1','mechanics/kinematics','right');const before=bal(db,1);
  const r=await call('POST',{device:['pet','throw','dizzy'],claim:true},me);
  assert.deepEqual(r.new.sort(),['mech','pet','rank1','throw']);assert.equal(r.pending,true);near(bal(db,1),before);
  await assert.rejects(claim({},me),e=>e.code==='bad_ids');await assert.rejects(claim({all:true},null),e=>e.code==='login_required');
  let c=await claim({ids:['pet','dizzy','grandmaster']},me);
  assert.deepEqual(c.accepted,['pet'],'only what waits: not the one paid long ago, not one never earned');near(c.added,.1);assert.equal(c.left,3);near(c.tokens,before+.1);near(bal(db,1),before+.1);
  assert.deepEqual((await claim({ids:['pet']},me)).accepted,[]);near(bal(db,1),before+.1);
  assert.deepEqual((await claim({all:true},{id:2})).accepted,[],'another member gets nothing');
  const two=await Promise.all([claim({all:true},me),claim({all:true},me)]);
  assert.equal(two[0].accepted.length+two[1].accepted.length,3,'two devices at once: each paid once');near(bal(db,1),before+.4);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM lab_ledger WHERE user_id=1 AND reason='achievement'").get().n,4);
  assert.deepEqual((await call('POST',{device:['pet'],claim:true},me)).new,[]);near(bal(db,1),before+.4);
});
