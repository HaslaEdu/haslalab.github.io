import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {createLearnRouter, keepsMath, tutorMessages, TUTOR_FREE, TUTOR_PLUS, TRANSLATE_GUEST, utcDay, PLUS_PASSES, grantPass, revokePass, photoDaily, PHOTO_FREE, PHOTO_PLUS} from './src/learn-services.js';

class H extends Error{constructor(status,code){super(code);this.status=status;this.code=code;}}
const bad=code=>{throw new H(400,code);};
function setup({ai,limit=async()=>{}}={}){
  const db=new DatabaseSync(':memory:');
  db.exec("CREATE TABLE users(id INTEGER PRIMARY KEY,nickname TEXT,exam_tokens REAL NOT NULL DEFAULT 3,exam_half INTEGER NOT NULL DEFAULT 0);CREATE TABLE lab_ledger(id INTEGER PRIMARY KEY AUTOINCREMENT,user_id INTEGER,delta REAL,reason TEXT,session_id INTEGER,by_user INTEGER,note TEXT,created_at INTEGER)");
  for(let i=1;i<=40;i++)db.prepare('INSERT INTO users(id,nickname) VALUES(?,?)').run(i,'u'+i);
  const D1={async batch(s){const out=[];for(const x of s)out.push(await x.all());return out;},prepare(sql){let args=[];return{bind(...a){args=a;return this;},async first(){return db.prepare(sql).get(...args)||null;},async all(){return{results:db.prepare(sql).all(...args)};},async run(){const r=db.prepare(sql).run(...args);return{meta:{last_row_id:Number(r.lastInsertRowid)}};}};}};
  let t=1_800_000_000;const calls=[];
  const AI={async run(model,input){calls.push(input);return{response:ai?ai(input):'ok'};}};
  const route=createLearnRouter({HttpError:H,bad,now:()=>t,clientIp:()=>'1.2.3.4',needUser:u=>{if(!u)throw new H(401,'login_required');return u;},limit});
  return {db,env:{DB:D1,AI},calls,route:(p,m,b,me)=>route(p,m,b,me,null,{DB:D1,AI}),tick:s=>{t+=s;},now:()=>t};
}
const me={id:7};
const fails=async(p,code)=>assert.rejects(p,e=>e.code===code);

test('a guest has no tutor, a member gets the free questions a day, a plan gets more',async()=>{
  const {route,db,now,tick}=setup({ai:()=>'Think about energy: what is conserved?'});
  assert.deepEqual(await route('/api/learn/plan','GET',null,null),{plan:'guest',ads:true,tutorLimit:0,tutorLeft:0,gradeLeft:0});
  await fails(route('/api/learn/tutor','POST',{problem:'p',question:'q'},null),'login_required');
  const p=await route('/api/learn/plan','GET',null,me);
  assert.equal(p.plan,'free');assert.equal(p.ads,true);assert.equal(p.tutorLeft,TUTOR_FREE);
  for(let i=0;i<TUTOR_FREE;i++){const r=await route('/api/learn/tutor','POST',{problem:'A ball falls 5 m.',question:'how?',lang:'es'},me);assert.equal(r.tutorLeft,TUTOR_FREE-1-i);}
  await fails(route('/api/learn/tutor','POST',{problem:'A ball',question:'how?'},me),'tutor_limit');
  db.prepare('INSERT INTO entitlements(user_id,kind,starts_at,ends_at,source,created_at) VALUES(?,?,?,?,?,?)').run(7,'plus',now()-10,now()+86400*30,'test',now());
  const plus=await route('/api/learn/plan','GET',null,me);
  assert.equal(plus.plan,'plus');assert.equal(plus.ads,false);assert.equal(plus.tutorLeft,TUTOR_PLUS-TUTOR_FREE);
  tick(86400*31);
  const after=await route('/api/learn/plan','GET',null,me);
  assert.equal(after.plan,'free','an ended plan no longer counts');assert.equal(after.tutorLeft,TUTOR_FREE,'a new day starts afresh');
  await fails(route('/api/learn/tutor','POST',{problem:'',question:'x'},me),'bad_tutor');
});

test('a failed model call gives the question back',async()=>{
  const {route}=setup({ai:()=>''});
  await fails(route('/api/learn/tutor','POST',{problem:'p',question:'q'},me),'ai_failed');
  assert.equal((await route('/api/learn/plan','GET',null,me)).tutorLeft,TUTOR_FREE);
});

test('the tutor never gives the answer before the learner has tried, and speaks the learner\'s language',()=>{
  const m=tutorMessages({problem:'P',choices:['1 m','2 m'],question:'answer?',lang:'hi',solved:false,hintsSeen:2});
  assert.match(m[0].content,/Hindi/);assert.match(m[0].content,/never state the final/);assert.match(m[1].content,/\(B\) 2 m/);
  assert.match(tutorMessages({problem:'P',question:'q',lang:'xx',solved:true}).at(0).content,/English[\s\S]*full solution/);
});

test('each new translation counts against the reader, not each request',async()=>{
  const counts=new Map(),limit=async(env,key,max)=>{const n=(counts.get(key)||0)+1;counts.set(key,n);if(n>max)throw new H(429,'rate_limited');};
  const {route,calls}=setup({ai:input=>input.messages[1].content+' (ko)',limit});
  const batch=k=>Array.from({length:7},(_,i)=>`text ${k}-${i}`);
  let k=0;
  while(calls.length+7<=TRANSLATE_GUEST)await route('/api/learn/translate','POST',{to:'ko',texts:batch(k++)},null);
  const part=await route('/api/learn/translate','POST',{to:'ko',texts:batch(k++)},null);
  assert.equal(calls.length,TRANSLATE_GUEST,'a guest gets TRANSLATE_GUEST model calls a day, not TRANSLATE_GUEST requests of 12');
  assert.ok(part.texts.some(x=>x===null),'past the limit the rest stay in the original');
  await fails(route('/api/learn/translate','POST',{to:'ko',texts:batch(k++)},null),'rate_limited');
  assert.equal(calls.length,TRANSLATE_GUEST);
  assert.deepEqual((await route('/api/learn/translate','POST',{to:'ko',texts:batch(0)},null)).texts,batch(0).map(x=>x+' (ko)'),'cached text is still free');
});

test('translations keep the math, are cached for everyone and fall back to the original',async()=>{
  assert.ok(keepsMath('Find $v$ and $$E=mc^2$$.','Encuentra $v$ y $$E=mc^2$$.'));
  assert.ok(!keepsMath('Find $v$.','Encuentra $w$.'));
  let n=0;
  const {route,calls}=setup({ai:input=>{n++;const s=input.messages[1].content;return s.includes('broken')?'수식 없음':s.replace('Find','구하라');}});
  const r=await route('/api/learn/translate','POST',{to:'ko',texts:['Find $v_0$.','A broken $x$ here','']},null);
  assert.deepEqual(r.texts,['구하라 $v_0$.',null,null]);
  const again=await route('/api/learn/translate','POST',{to:'ko',texts:['Find $v_0$.']},me);
  assert.deepEqual(again.texts,['구하라 $v_0$.']);assert.equal(calls.length,2,'the cached text costs no second call');
  await fails(route('/api/learn/translate','POST',{to:'xx',texts:['a']},null),'bad_lang','only the site\'s reader languages');
  await fails(route('/api/learn/translate','POST',{to:'ko',texts:new Array(13).fill('a')},null),'bad_texts');
  assert.match(utcDay(0),/^1970-01-01$/);
});

test('a teacher makes a free class, students join with its code, and the teacher sees assignments done',async()=>{
  const {route,db,now}=setup();
  db.exec("UPDATE users SET nickname='teacher' WHERE id=7;UPDATE users SET nickname='ana' WHERE id=8;UPDATE users SET nickname='bo' WHERE id=9");
  const {PRACTICE_SCHEMA}=await import('./src/practice-progress.js');for(const s of PRACTICE_SCHEMA)db.exec(s);
  const t={id:7},a={id:8},b={id:9};
  await fails(route('/api/learn/classes','POST',{name:''},t),'bad_name');
  const c=await route('/api/learn/classes','POST',{name:'Physics 11B'},t);
  assert.match(c.code,/^[A-Z2-9]{6}$/);
  await fails(route('/api/learn/classes','POST',{name:'Second'},t),'class_limit');
  await fails(route('/api/learn/classes/join','POST',{code:'ZZZZZZ'},a),'class_not_found');
  await fails(route('/api/learn/classes/join','POST',{code:c.code},t),'own_class');
  assert.equal((await route('/api/learn/classes/join','POST',{code:c.code.toLowerCase()},a)).name,'Physics 11B');
  await route('/api/learn/classes/join','POST',{code:c.code},b);
  await fails(route(`/api/learn/classes/${c.id}`,'GET',null,a),'not_teacher');
  await fails(route(`/api/learn/classes/${c.id}/assignments`,'POST',{title:'HW1',items:['drop table']},t),'bad_items');
  const as=await route(`/api/learn/classes/${c.id}/assignments`,'POST',{title:'Kinematics',items:['ap1-u1-001','ap1-u1-002'],due_at:now()+86400},t);
  db.prepare("INSERT INTO practice_attempts(user_id,item_id,mode,unit,step,result,created_at) VALUES(8,'ap1-u1-001','track','mechanics/kinematics',3,'right',1)").run();
  db.prepare("INSERT INTO practice_skills(user_id,unit,rating,n,right_n,last_at) VALUES(8,'mechanics/kinematics',1320,1,1,1)").run();
  const view=await route(`/api/learn/classes/${c.id}`,'GET',null,t);
  const ana=view.members.find(m=>m.id===8);
  assert.equal(ana.assignments[as.id],1);assert.equal(ana.answered,1);assert.equal(ana.units[0].unit,'mechanics/kinematics');
  assert.equal(view.members.find(m=>m.id===9).assignments[as.id],0);
  const mine=await route('/api/learn/classes','GET',null,a);
  assert.equal(mine.joined[0].teacher,'teacher');assert.equal(mine.assignments[0].done,1);assert.deepEqual(mine.assignments[0].items,['ap1-u1-001','ap1-u1-002']);
  /* the stream: the teacher announces, an assignment with a note shows in it, members read it, others cannot */
  await fails(route(`/api/learn/classes/${c.id}/posts`,'POST',{body:'Hi'},a),'not_teacher');
  await fails(route(`/api/learn/classes/${c.id}/posts`,'POST',{body:'  '},t),'bad_post');
  const post=await route(`/api/learn/classes/${c.id}/posts`,'POST',{body:'Quiz on Friday'},t);
  const as2=await route(`/api/learn/classes/${c.id}/assignments`,'POST',{title:'Energy',items:['ap1-u3-001'],note:'Show your work'},t);
  const st=await route(`/api/learn/classes/${c.id}/stream`,'GET',null,a);
  assert.equal(st.role,'student');assert.equal(st.teacher,'teacher');assert.equal(st.code,undefined,'a student does not get the code');
  assert.deepEqual(st.posts.map(x=>[x.body,x.assignment_id]),[['Show your work',as2.id],['Quiz on Friday',null],['',as.id]]);
  assert.equal(st.assignments.find(x=>x.id===as.id).done,1);
  const ts=await route(`/api/learn/classes/${c.id}/stream`,'GET',null,t);
  assert.equal(ts.role,'teacher');assert.equal(ts.code,c.code);assert.equal(ts.n,2);assert.equal(ts.assignments.find(x=>x.id===as.id).finished,0);
  await fails(route(`/api/learn/classes/${c.id}/stream`,'GET',null,{id:99}),'not_member');
  await route(`/api/learn/classes/${c.id}/posts/${post.id}`,'DELETE',null,t);
  assert.equal((await route(`/api/learn/classes/${c.id}/stream`,'GET',null,a)).posts.length,2);
  await route(`/api/learn/classes/${c.id}/leave`,'POST',{},b);
  assert.equal((await route(`/api/learn/classes/${c.id}`,'GET',null,t)).members.length,1);
  await route(`/api/learn/classes/${c.id}`,'DELETE',null,t);
  assert.equal((await route('/api/learn/classes','GET',null,t)).teaching.length,0);
});

test('a teacher asks for variants: JSON is cleaned, each gets an independent check, the day has a limit',async()=>{
  const {route,calls}=await import('./src/learn-services.js').then(()=>setup({ai:input=>{
    const sys=input.messages[0].content;
    if(sys.startsWith('Solve'))return '{"answer":"5.42"}';
    return '<think>plan</think>```json\n{"variants":[{"q":"A ball falls from $1.5\\\\,\\\\mathrm{m}$. Speed at the floor?","answer":"5.42","unit":"m/s","calc":"sqrt(2*9.8*1.5)","sol":"$v=\\\\sqrt{2gh}$"},{"q":""}]}\n```';
  }}));
  await fails(route('/api/learn/variants','POST',{source:{q:'x'},n:1,mode:'numbers'},null),'login_required');
  await fails(route('/api/learn/variants','POST',{source:{q:'x'},n:9,mode:'numbers'},me),'bad_n');
  await fails(route('/api/learn/variants','POST',{source:{q:''},n:1,mode:'numbers'},me),'bad_source');
  const r=await route('/api/learn/variants','POST',{source:{q:'A ball falls from 2.0 m. Find its speed at the floor.',answer:'6.3'},n:2,mode:'numbers',lang:'en'},me);
  assert.equal(r.variants.length,1,'the empty variant is dropped');
  assert.equal(r.variants[0].calc,'sqrt(2*9.8*1.5)');
  assert.equal(r.variants[0].check,'5.42');
  assert.ok(!('choices' in r.variants[0]));
  assert.ok(calls.some(c=>c.messages?.[0]?.content.startsWith('Solve')),'the check does not see the answer');
  assert.ok(!calls.find(c=>c.messages?.[0]?.content.startsWith('Solve')).messages[1].content.includes('5.42'));
  await route('/api/learn/variants','POST',{source:{q:'q'},n:1,mode:'context'},me);
  await route('/api/learn/variants','POST',{source:{q:'q'},n:1,mode:'new'},me);
  await fails(route('/api/learn/variants','POST',{source:{q:'q'},n:1,mode:'new'},me),'variant_limit');
  assert.equal((await route('/api/learn/plan','GET',null,me)).variantLeft,0);
});

test('multiple-choice variants need a valid correct index and keep the reasons for wrong choices',async()=>{
  const {cleanVariant,parseJson}=await import('./src/learn-services.js');
  assert.equal(cleanVariant({q:'q',answer:'1',choices:['1','2'],correct:0},'mc'),null);
  assert.equal(cleanVariant({q:'q',answer:'1',choices:['1','2','3'],correct:3},'mc'),null);
  const v=cleanVariant({q:'q',answer:'1',choices:['1','2','4','0.5'],correct:0,why:['double','squared','half']},'mc');
  assert.deepEqual(v.why,['double','squared','half']);
  assert.equal(parseJson('nothing'),null);
  assert.deepEqual(parseJson('text {"a":1} more'),{a:1});
});

test('meetings: the teacher schedules Zoom/Meet links (weekly too), members see today\'s, a lesson slot is booked up to its seats',async()=>{
  const {route,now,db}=setup();const t={id:1},a={id:2},b={id:3},x={id:4};
  db.exec("UPDATE users SET nickname='선생' WHERE id=1");
  const c=await route('/api/learn/classes','POST',{name:'물리 동아리'},t);
  const code=(await route('/api/learn/classes','GET',null,t)).teaching[0].code;
  for(const u of [a,b])await route('/api/learn/classes/join','POST',{code},u);
  const at=now()+3600,P=`/api/learn/classes/${c.id}/meetings`;
  await fails(route(P,'POST',{kind:'meeting',title:'정기 모임',url:'https://evil.example/zoom',starts_at:at,minutes:60},t),'bad_meeting_url');
  await fails(route(P,'POST',{kind:'meeting',title:'정기 모임',url:'http://zoom.us/j/1',starts_at:at,minutes:60},t),'bad_meeting_url');
  await fails(route(P,'POST',{kind:'coaching',title:'x',url:'https://meet.google.com/abc-defg-hij',starts_at:at,minutes:60},t),'bad_kind');
  await fails(route(P,'POST',{kind:'meeting',title:'x',url:'https://meet.google.com/abc-defg-hij',starts_at:at,minutes:60},a),'not_teacher');
  const weekly=await route(P,'POST',{kind:'meeting',title:'정기 모임',url:'https://us02web.zoom.us/j/123?pwd=x',starts_at:at,minutes:60,repeat_weeks:4},t);
  assert.equal(weekly.ids.length,4);assert.equal(weekly.provider,'zoom');
  const slot=await route(P,'POST',{kind:'lesson',title:'1:1 질문',url:'https://meet.google.com/abc-defg-hij',starts_at:at+7200,minutes:30,seats:1},t);
  assert.equal(slot.provider,'meet');
  const today=await route('/api/learn/meetings','GET',{from:now(),to:now()+86400},a);
  assert.deepEqual(today.meetings.map(m=>[m.title,m.kind,!!m.url]),[['정기 모임','meeting',true],['1:1 질문','lesson',false]],'a slot\'s link shows once booked');
  await fails(route('/api/learn/meetings','GET',{from:now(),to:now()+86400*40},a),'bad_range');
  assert.equal((await route('/api/learn/meetings','GET',{from:now(),to:now()+86400},x)).meetings.length,0,'not a member: nothing');
  await fails(route(P,'GET',null,x),'not_member');
  const sid=slot.ids[0];
  assert.equal((await route(`${P}/${sid}/book`,'POST',{},a)).mine,true);
  await fails(route(`${P}/${sid}/book`,'POST',{},b),'meeting_full');
  const mine=(await route(P,'GET',null,a)).meetings.find(m=>m.id===sid);assert.ok(mine.mine&&mine.url&&mine.booked===1);
  await route(`${P}/${sid}/book`,'POST',{book:false},a);
  assert.equal((await route(`${P}/${sid}/book`,'POST',{},b)).mine,true,'a freed seat can be taken');
  await fails(route(`${P}/${weekly.ids[0]}/book`,'POST',{},a),'not_bookable');
  await route(`${P}/${weekly.ids[1]}`,'DELETE',null,t);
  assert.equal((await route(P,'GET',null,t)).meetings.length,4);
});

test('the class stream as in Classroom: attachments from the Workshop, class comments, Workshop-only assignments and turn-ins',async()=>{
  const {route,db}=setup();
  const {PRACTICE_SCHEMA}=await import('./src/practice-progress.js');for(const s of PRACTICE_SCHEMA)db.exec(s);
  const t={id:7},a={id:8},out={id:9};
  const c=await route('/api/learn/classes','POST',{name:'Club'},t);
  await route('/api/learn/classes/join','POST',{code:c.code},a);
  const base=`/api/learn/classes/${c.id}`;
  await fails(route(base+'/posts','POST',{body:'x',attach:[{kind:'link',url:'javascript:alert(1)'}]},t),'bad_attach');
  await fails(route(base+'/posts','POST',{body:'x',attach:[{kind:'sim',id:'1;drop'}]},t),'bad_attach');
  await fails(route(base+'/posts','POST',{body:'x',attach:Array.from({length:9},(_,i)=>({kind:'sim',id:i+1}))},t),'bad_attach');
  const p=await route(base+'/posts','POST',{body:'Read before Friday',attach:[{kind:'figure',id:12,title:'Free-body <b>'},{kind:'link',url:'https://example.org/notes',title:''}]},t);
  await fails(route(base+'/posts','POST',{body:'hi'},a),'not_teacher');
  /* a Workshop-only assignment: no practice items, only materials */
  const as=await route(base+'/assignments','POST',{title:'Build a pendulum',materials:[{kind:'sim',id:44,title:'Pendulum'}]},t);
  await fails(route(base+'/assignments','POST',{title:'Empty',items:[],materials:[]},t),'bad_items');
  /* comments by a member and the teacher; an outsider cannot */
  await fails(route(`${base}/posts/${p.id}/comments`,'POST',{body:'?'},out),'not_member');
  await fails(route(`${base}/posts/${p.id}/comments`,'POST',{body:''},a),'bad_comment');
  const k=await route(`${base}/posts/${p.id}/comments`,'POST',{body:'Is it due Friday night?'},a);
  await route(`${base}/posts/${p.id}/comments`,'POST',{body:'Yes, 23:59.'},t);
  /* the member turns the Workshop assignment in */
  await fails(route(`${base}/assignments/${as.id}/turnin`,'POST',{},t),'not_student');
  await route(`${base}/assignments/${as.id}/turnin`,'POST',{},a);
  let s=await route(base+'/stream','GET',null,a);
  const post=s.posts.find(x=>x.id===p.id);
  assert.deepEqual(post.attach,[{kind:'figure',id:12,title:'Free-body b'},{kind:'link',url:'https://example.org/notes',title:'example.org'}]);
  assert.equal(post.comments.length,2);assert.equal(post.comments[0].mine,true);assert.equal(post.comments[1].mine,false);assert.equal(post.by_teacher,true);
  const sa=s.assignments.find(x=>x.id===as.id);assert.deepEqual(sa.materials,[{kind:'sim',id:44,title:'Pendulum'}]);assert.equal(sa.turned_in,true);
  const st=await route(base+'/stream','GET',null,t);
  const ta=st.assignments.find(x=>x.id===as.id);assert.equal(ta.turned_in,1);assert.equal(ta.finished,1,'a materials-only assignment is finished by turning it in');
  /* undo, and the writer takes a comment down; the teacher can take any down */
  await route(`${base}/assignments/${as.id}/turnin`,'POST',{done:false},a);
  assert.equal((await route(base+'/stream','GET',null,a)).assignments.find(x=>x.id===as.id).turned_in,false);
  await route(`${base}/comments/${k.id}`,'DELETE',null,a);
  s=await route(base+'/stream','GET',null,a);assert.equal(s.posts.find(x=>x.id===p.id).comments.length,1);
  await route(`${base}/posts/${p.id}`,'DELETE',null,t);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM class_post_comments WHERE post_id=?').get(p.id).n,0,'a post\'s comments go with it');
});

test('a Plus pass: 4,900 won for 30 days, added once per order, after the one before it, and ended by a refund',async()=>{
  assert.deepEqual(PLUS_PASSES,[{id:'plus30',kind:'plus',days:30,krw:4900}]);
  const {env,db,route,now,tick}=setup();
  db.exec("CREATE TABLE pay_orders(order_id TEXT PRIMARY KEY,user_id INTEGER,pack TEXT,status TEXT,credited INTEGER DEFAULT 0,canceled_at INTEGER)");
  const order=(id,pack='plus30',status='done')=>{db.prepare('INSERT INTO pay_orders(order_id,user_id,pack,status) VALUES(?,?,?,?)').run(id,7,pack,status);return {order_id:id,user_id:7,pack};};
  const rows=()=>db.prepare("SELECT starts_at s,ends_at e,ref FROM entitlements ORDER BY id").all().map(x=>({...x}));
  assert.equal(await photoDaily(env,7,now()),PHOTO_FREE);
  assert.equal(await grantPass(env,order('T','t5'),now()),false,'a token pack is not a pass');
  await grantPass(env,order('R','plus30','ready'),now());assert.equal(rows().length,0,'an unpaid order gives nothing');
  const a=order('A'),t0=now();await grantPass(env,a,t0);await grantPass(env,a,t0);
  assert.deepEqual(rows(),[{s:t0,e:t0+30*86400,ref:'A'}]);
  assert.equal((await route('/api/learn/plan','GET',null,me)).tutorLimit,TUTOR_PLUS);assert.equal(await photoDaily(env,7,now()),PHOTO_PLUS);
  const b=order('B');await grantPass(env,b,t0+5);assert.deepEqual(rows()[1],{s:t0+30*86400,e:t0+60*86400,ref:'B'},'the second starts when the first ends');
  await revokePass(env,b,t0+10);await revokePass(env,a,t0+10);tick(20);
  assert.equal((await route('/api/learn/plan','GET',null,me)).plan,'free');
  assert.equal(db.prepare("SELECT COUNT(*) n FROM pay_orders WHERE status='canceled'").get().n,2);
  tick(35*86400);assert.equal((await route('/api/learn/plan','GET',null,me)).plan,'free','a refunded later pass never starts');
});
