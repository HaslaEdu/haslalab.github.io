import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {createStudyRouter, STUDY_CAP, todaySec, kstDay} from './src/study.js';
import {createInboxRouter} from './src/inbox.js';

class H extends Error{constructor(status,code){super(code);this.status=status;this.code=code;}}
function setup(){
  const db=new DatabaseSync(':memory:');
  db.exec(`CREATE TABLE users(id INTEGER PRIMARY KEY,nickname TEXT,avatar TEXT,deleted INTEGER DEFAULT 0,exam_tokens REAL DEFAULT 0);
    INSERT INTO users(id,nickname,exam_tokens) VALUES(1,'a',2.5),(2,'b',0),(3,'c',0);`);
  const D1={async batch(s){const out=[];for(const x of s)out.push(await x.all());return out;},prepare(sql){let args=[];return{bind(...a){args=a;return this;},
    async first(){return db.prepare(sql).get(...args)||null;},async all(){return{results:db.prepare(sql).all(...args)};},async run(){const r=db.prepare(sql).run(...args);return{meta:{changes:Number(r.changes)}};}};}};
  const env={DB:D1},clock={t:Date.parse('2026-12-14T10:00:00+09:00')/1000};
  const opts={HttpError:H,needUser:u=>{if(!u)throw new H(401,'login_required');return u;},limit:async()=>{},now:()=>clock.t};
  const study=createStudyRouter(opts),inbox=createInboxRouter(opts);
  const call=(m,path,body,me)=>study(path,m,body||{},me,env);
  const box=(m,path,me,body={})=>inbox(path,m,body,me,env);
  return {db,clock,call,box};
}
const A={id:1},B={id:2},C={id:3};

test('study time adds up across study and rest, and the same tap twice changes nothing',async()=>{
  const {call,clock}=setup();
  await assert.rejects(call('GET','/api/study/me',null,null),{status:401});
  let r=await call('POST','/api/study/state',{state:'study'},A);assert.equal(r.state,'study');assert.equal(r.today_sec,0);
  clock.t+=600;r=await call('POST','/api/study/state',{state:'study'},A);assert.equal(r.today_sec,600);
  clock.t+=600;r=await call('POST','/api/study/state',{state:'rest'},A);assert.equal(r.state,'rest');assert.equal(r.today_sec,1200);
  clock.t+=300;r=await call('GET','/api/study/me',null,A);assert.equal(r.today_sec,1200,'rest does not count');
  await call('POST','/api/study/state',{state:'study'},A);clock.t+=60;
  r=await call('GET','/api/study/me',null,A);assert.equal(r.today_sec,1260);
  await assert.rejects(call('POST','/api/study/state',{state:'sleep'},A),{status:400});
});
test('a timer left running stops counting at the cap; a new day starts at zero',async()=>{
  const {call,clock}=setup();
  await call('POST','/api/study/state',{state:'study'},A);
  clock.t+=STUDY_CAP+3600;
  let r=await call('GET','/api/study/me',null,A);assert.equal(r.state,'off');
  clock.t+=86400;r=await call('GET','/api/study/me',null,A);assert.equal(r.today_sec,0);
  const t=Date.parse('2026-12-14T23:30:00+09:00')/1000;
  assert.equal(todaySec({state:'study',since:t,day:kstDay(t),day_sec:0},t+3600),1800,'only the part after midnight');
});
test('groups: create, join by code, members see each other, leaving hands over and deletes the last',async()=>{
  const {call,clock}=setup();
  await assert.rejects(call('POST','/api/study/groups',{name:'  '},A),{status:400});
  const g=(await call('POST','/api/study/groups',{name:'물리 스터디'},A)).group;assert.match(g.code,/^[A-Z2-9]{6}$/);
  await assert.rejects(call('GET','/api/study/groups/'+g.id,null,B),{status:404});
  await assert.rejects(call('POST','/api/study/groups/join',{code:'ZZZZZZ'},B),{status:404});
  await call('POST','/api/study/groups/join',{code:g.code.toLowerCase()},B);
  await call('POST','/api/study/state',{state:'study'},B);clock.t+=120;
  let r=await call('GET','/api/study/groups/'+g.id,null,A);
  assert.equal(r.members.length,2);assert.equal(r.members[0].nickname,'b');assert.equal(r.members[0].state,'study');assert.equal(r.members[0].today_sec,120);
  const me=await call('GET','/api/study/me',null,A);assert.equal(me.groups[0].members,2);assert.equal(me.groups[0].studying,1);assert.equal(me.groups[0].owner,true);
  await call('POST','/api/study/groups/'+g.id+'/leave',null,A);
  r=await call('GET','/api/study/groups/'+g.id,null,B);assert.equal(r.group.owner,true);
  await call('POST','/api/study/groups/'+g.id+'/leave',null,B);
  await assert.rejects(call('POST','/api/study/groups/join',{code:g.code},C),{status:404});
});
test('inbox: comments, replies and tokens, new until read',async()=>{
  const {db,clock,box}=setup(),t=clock.t;
  db.exec(`CREATE TABLE posts(id INTEGER PRIMARY KEY,board TEXT,user_id INTEGER,title TEXT,body TEXT,created_at INTEGER);
    CREATE TABLE comments(id INTEGER PRIMARY KEY,post_id INTEGER,parent_id INTEGER,user_id INTEGER,body TEXT,created_at INTEGER);
    CREATE TABLE lab_ledger(id INTEGER PRIMARY KEY,user_id INTEGER,delta REAL,reason TEXT,created_at INTEGER);
    INSERT INTO posts VALUES(1,'free',1,'질문','본문',${t-500}),(2,'free',2,'다른 글','x',${t-500});
    INSERT INTO comments VALUES(1,1,NULL,2,'답글입니다',${t-400}),(2,1,NULL,1,'내 댓글',${t-300}),(3,2,NULL,1,'내 댓글2',${t-300}),(4,2,3,3,'대댓글',${t-200});
    INSERT INTO lab_ledger VALUES(1,1,0.1,'achievement',${t-100});`);
  await assert.rejects(box('GET','/api/me/inbox',null),{status:401});
  let r=await box('GET','/api/me/inbox',A);
  assert.equal(r.tokens,2.5);assert.deepEqual(r.items.map(x=>x.kind),['token','reply','comment']);assert.equal(r.unread,2,'token history is not a notification');
  assert.equal(r.items[1].who,'c');assert.equal(r.items[0].delta,0.1);
  await box('POST','/api/me/inbox/read',A);clock.t+=10;
  r=await box('GET','/api/me/inbox',A);assert.equal(r.unread,0);assert.equal(r.items.length,3);
  assert.equal((await box('GET','/api/me/inbox',B)).items.length,2,'comments on b\'s post');assert.equal((await box('GET','/api/me/inbox',C)).items.length,0,'only the member\'s own');
});
test('inbox: one notification hidden, then all cleared; token history and the tokens that wait stay',async()=>{
  const {db,clock,box}=setup(),t=clock.t;
  db.exec(`CREATE TABLE posts(id INTEGER PRIMARY KEY,board TEXT,tag TEXT,user_id INTEGER,title TEXT,body TEXT,created_at INTEGER);
    CREATE TABLE user_achievements(user_id INTEGER,ach_id TEXT,earned_at INTEGER,pending INTEGER NOT NULL DEFAULT 1);
    CREATE TABLE lab_ledger(id INTEGER PRIMARY KEY,user_id INTEGER,delta REAL,reason TEXT,created_at INTEGER);
    INSERT INTO posts VALUES(1,'free','notice',9,'점검 안내','x',${t-50}),(2,'free','notice',9,'새 기능','x',${t-60});
    INSERT INTO user_achievements VALUES(1,'rank1',${t-90*86400},1),(1,'rank2',${t-20},1),(1,'paid',${t-20},0);
    INSERT INTO lab_ledger VALUES(1,1,0.1,'achievement',${t-10});`);
  const names=r=>r.items.map(x=>x.ach_id||x.title||x.kind);
  let r=await box('GET','/api/me/inbox',A);
  assert.deepEqual(names(r),['token','rank2','점검 안내','새 기능','rank1'],'what waits is listed however old; what was paid is not');
  assert.equal(r.items[1].reward,0.1);
  await assert.rejects(box('POST','/api/me/inbox/hide',A,{keys:[]}),{status:400});
  await box('POST','/api/me/inbox/hide',A,{keys:[r.items[1].key,r.items[2].key]});
  assert.deepEqual(names(await box('GET','/api/me/inbox',A)),['token','rank2','새 기능','rank1'],'a waiting token cannot be hidden away');
  assert.equal((await box('GET','/api/me/inbox',B)).items.length,2,'another member still sees the notices');
  clock.t+=5;await box('POST','/api/me/inbox/clear',A);
  r=await box('GET','/api/me/inbox',A);
  assert.deepEqual(names(r),['token','rank2','rank1']);assert.equal(r.unread,0);
  db.exec(`UPDATE user_achievements SET pending=0;INSERT INTO posts VALUES(3,'free','notice',9,'다음 안내','x',${clock.t+10})`);clock.t+=20;
  assert.deepEqual(names(await box('GET','/api/me/inbox',A)),['다음 안내','token'],'accepted ones leave, later notices still come');
});
test('inbox: site notices and earned achievements',async()=>{
  const {db,clock,box}=setup(),t=clock.t;
  db.exec(`CREATE TABLE posts(id INTEGER PRIMARY KEY,board TEXT,tag TEXT,user_id INTEGER,title TEXT,body TEXT,created_at INTEGER);
    CREATE TABLE user_achievements(user_id INTEGER,ach_id TEXT,earned_at INTEGER,pending INTEGER NOT NULL DEFAULT 1);
    INSERT INTO posts VALUES(1,'free','notice',9,'점검 안내','x',${t-50}),(2,'free','gen',9,'보통 글','x',${t-40});
    INSERT INTO user_achievements(user_id,ach_id,earned_at) VALUES(1,'rank1',${t-30}),(2,'rank2',${t-30});`);
  const r=await box('GET','/api/me/inbox',A);
  assert.deepEqual(r.items.map(x=>x.kind),['achievement','notice']);
  assert.equal(r.items[0].ach_id,'rank1');assert.equal(r.items[1].title,'점검 안내');
});
test('groups by profile: school and goal groups join themselves, leave on change, and "전체" shows everyone in my groups',async()=>{
  const {db,call,clock}=setup();
  db.exec(`CREATE TABLE learner_profile(user_id INTEGER PRIMARY KEY,country TEXT,purposes TEXT,school TEXT);
    INSERT INTO learner_profile VALUES(1,'KR','["student","olympiad"]','현암고등학교'),(2,'KR','["student","olympiad"]','현암 고등학교'),(3,'US','["student","ap"]',NULL);`);
  let a=await call('GET','/api/study/me',null,A);
  assert.deepEqual(a.groups.map(g=>g.auto).sort(),['goal','school']);
  assert.ok(a.groups.every(g=>g.code===null));
  await call('GET','/api/study/me',null,B);await call('GET','/api/study/me',null,C);
  a=await call('GET','/api/study/me',null,A);
  assert.equal(a.groups.find(g=>g.auto==='school').members,2,'the same school however it is spaced');
  assert.equal(a.groups.find(g=>g.auto==='goal').name,'goal:olympiad:KR');
  await call('POST','/api/study/state',{state:'study'},B);clock.t+=300;
  const all=await call('GET','/api/study/groups/all',null,A);
  assert.deepEqual(all.members.map(m=>m.id),[2,1]);assert.equal(all.members[0].today_sec,300);
  const sid=a.groups.find(g=>g.auto==='school').id;
  await assert.rejects(call('POST','/api/study/groups/'+sid+'/leave',null,A),{status:409});
  db.exec(`UPDATE learner_profile SET school=NULL WHERE user_id=1`);
  a=await call('GET','/api/study/me',null,A);
  assert.deepEqual(a.groups.map(g=>g.auto),['goal']);
  for(let i=0;i<10;i++)await call('POST','/api/study/groups',{name:'g'+i},A);
  await assert.rejects(call('POST','/api/study/groups',{name:'x'},A),{status:409});
});
test('weekly time, today’s goal, 콕 찌르기 and the inbox items for nudges and friends who started',async()=>{
  const {call,clock,box}=setup();
  const g=(await call('POST','/api/study/groups',{name:'주간'},A)).group;
  await call('POST','/api/study/groups/join',{code:g.code},B);
  /* Monday 10:00: A studies an hour; Tuesday: half an hour, still running */
  await call('POST','/api/study/state',{state:'study'},A);clock.t+=3600;await call('POST','/api/study/state',{state:'off'},A);
  clock.t+=86400;await call('POST','/api/study/state',{state:'study'},A);clock.t+=1800;
  let me=await call('GET','/api/study/me',null,A);assert.equal(me.today_sec,1800);assert.equal(me.week_sec,5400);
  let r=await call('GET','/api/study/groups/'+g.id,null,B);const a=r.members.find(x=>x.id===1);assert.equal(a.week_sec,5400);
  await call('POST','/api/study/state',{state:'off'},A);
  /* a study stretch over midnight banks the part before midnight into its own day */
  clock.t=Date.parse('2026-12-16T23:00:00+09:00')/1000;await call('POST','/api/study/state',{state:'off'},A);
  await call('POST','/api/study/state',{state:'study'},A);clock.t+=7200;await call('POST','/api/study/state',{state:'off'},A);
  me=await call('GET','/api/study/me',null,A);assert.equal(me.today_sec,3600);assert.equal(me.week_sec,5400+3600+3600);
  /* the next Monday starts a new week */
  clock.t=Date.parse('2026-12-21T09:00:00+09:00')/1000;me=await call('GET','/api/study/me',null,A);assert.equal(me.week_sec,0);
  /* goal */
  await assert.rejects(call('POST','/api/study/goal',{min:2000},A),{status:400});
  me=await call('POST','/api/study/goal',{min:120},A);assert.equal(me.goal_min,120);
  me=await call('POST','/api/study/goal',{min:90},C);assert.equal(me.goal_min,90);assert.equal(me.state,'off');
  /* nudge: only people in a shared group, once per 3 hours */
  await assert.rejects(call('POST','/api/study/nudge',{to:3},A),{status:404});
  await assert.rejects(call('POST','/api/study/nudge',{to:1},A),{status:400});
  assert.deepEqual(await call('POST','/api/study/nudge',{to:2},A),{ok:true});
  await assert.rejects(call('POST','/api/study/nudge',{to:2},A),{status:429});
  clock.t+=3*3600+1;await call('POST','/api/study/nudge',{to:2},A);
  await call('POST','/api/study/state',{state:'study'},A);clock.t+=60;
  const ib=await box('GET','/api/me/inbox',B);
  assert.equal(ib.items.filter(x=>x.kind==='nudge').length,2);assert.equal(ib.items.find(x=>x.kind==='nudge').who,'a');
  const st=ib.items.find(x=>x.kind==='study');assert.equal(st.who,'a');assert.equal(st.user_id,1);
  assert.equal((await box('GET','/api/me/inbox',C)).items.filter(x=>x.kind==='study'||x.kind==='nudge').length,0);
});
