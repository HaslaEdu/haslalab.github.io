import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {createCheckinRouter, checkinReward} from './src/checkin.js';

class H extends Error{constructor(status,code){super(code);this.status=status;this.code=code;}}
function setup(){
  const db=new DatabaseSync(':memory:');
  db.exec(`CREATE TABLE users(id INTEGER PRIMARY KEY,exam_tokens REAL DEFAULT 3,exam_half INTEGER DEFAULT 0);
    CREATE TABLE lab_ledger(id INTEGER PRIMARY KEY,user_id INTEGER,delta REAL,reason TEXT,note TEXT,created_at INTEGER);
    INSERT INTO users(id) VALUES(1),(2);`);
  const D1={async batch(s){const out=[];for(const x of s)out.push(await x.all());return out;},prepare(sql){let args=[];return{bind(...a){args=a;return this;},
    async first(){return db.prepare(sql).get(...args)||null;},async all(){return{results:db.prepare(sql).all(...args)};},async run(){const r=db.prepare(sql).run(...args);return{meta:{changes:Number(r.changes)}};}};}};
  const env={DB:D1},clock={t:1_800_000_000};
  const route=createCheckinRouter({HttpError:H,needUser:u=>{if(!u)throw new H(401,'login_required');return u;},limit:async()=>{},now:()=>clock.t});
  return {db,clock,call:(m,me)=>route('/api/me/checkin',m,{},me,env)};
}
const bal=(db,id)=>db.prepare('SELECT exam_tokens AS b FROM users WHERE id=?').get(id).b;

test('rewards: a tenth on every third day in a row, three tenths more for a full month',()=>{
  assert.equal(checkinReward(1),0);assert.equal(checkinReward(2),0);assert.equal(checkinReward(3),1);assert.equal(checkinReward(6),1);
  assert.equal(checkinReward(31,true),3);assert.equal(checkinReward(30,true),1+3);assert.equal(checkinReward(31,true),checkinReward(31)+3);
});
test('once a day; every third day in a row pays; a missed day restarts the run',async()=>{
  const {db,clock,call}=setup(),me={id:1};
  clock.t=Date.UTC(2026,10,3,12)/1000;
  await assert.rejects(call('POST',null),{status:401});
  const a=await call('POST',me);assert.equal(a.gained,0);assert.equal(a.streak,1);assert.equal(a.done,true);assert.equal(bal(db,1),3);
  for(let d=2;d<=6;d++){clock.t+=86400;const r=await call('POST',me);assert.equal(r.streak,d);assert.equal(r.gained,d%3?0:0.1);}
  assert.equal((await call('POST',me)).gained,0);
  assert.equal(Math.round(bal(db,1)*10),32);
  clock.t+=2*86400;const g=await call('GET',me);assert.equal(g.done,false);assert.equal(g.streak,0);
  const r=await call('POST',me);assert.equal(r.streak,1);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM lab_ledger WHERE reason='checkin'").get().n,2);
  assert.equal(bal(db,2),3);
});
test('checking in on every day of a month pays the month bonus on its last day',async()=>{
  const {db,clock,call}=setup(),me={id:1};
  clock.t=Date.UTC(2026,10,1,8)/1000;   // November: 30 days
  for(let d=1;d<=29;d++){await call('POST',me);clock.t+=86400;}
  const g=await call('GET',me);assert.equal(g.month,29);assert.equal(g.monthDays,30);assert.equal(g.next,0.1+0.3);
  const last=await call('POST',me);assert.equal(last.gained,0.4);assert.equal(last.fullMonth,true);
  assert.equal(Math.round(bal(db,1)*10),30+10+3);   // ten third-days and the month bonus
  clock.t+=86400;const dec=await call('GET',me);assert.equal(dec.month,0);assert.equal(dec.fullMonth,false);
});
test('the day turns at 00:00 UTC, decided by the server clock; the status says when the next day starts',async()=>{
  const {clock,call}=setup(),me={id:1};
  clock.t=Date.UTC(2026,11,10,23,59,0)/1000;
  const a=await call('POST',me);assert.equal(a.today,'2026-12-10');assert.equal(a.resetAt,Date.UTC(2026,11,11)/1000);assert.equal(a.gained,0);
  clock.t+=30;assert.equal((await call('POST',me)).gained,0);           // 23:59:30 UTC, still the same day
  clock.t=Date.UTC(2026,11,11,0,0,1)/1000;                              // one second past midnight UTC
  const b=await call('POST',me);assert.equal(b.today,'2026-12-11');assert.equal(b.gained,0);assert.equal(b.streak,2);
});
test('a row dated by the old Korean calendar, a day ahead of the UTC date, counts as today',async()=>{
  const {db,clock,call}=setup(),me={id:1};
  clock.t=Date.UTC(2026,11,10,20,0,0)/1000;   // 05:00 on the 11th in Korea, still the 10th in UTC
  await call('GET',me);   // creates the table
  db.prepare("INSERT INTO user_checkins(user_id,day,streak,reward,created_at) VALUES(1,'2026-12-11',3,1,?)").run(clock.t-60);
  const g=await call('GET',me);assert.equal(g.done,true);assert.equal(g.streak,3);
  assert.equal((await call('POST',me)).gained,0);
});
