import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {createGradeRouter, ensureGradeSchema, UNREADABLE_REFUNDS, READ_TTL, bandOf, cleanPages, cleanRubric, scoreOf, gradePolicy, gradeProvider, readPolicy, markPolicy, addedTokens, editAllowed, anchorQuote, cleanAnnotations, criteriaOf, MAX_ANNOTATIONS, rubricMessages, GRADE_RESPONSE, MARK_RESPONSE} from './src/practice-grade.js';
import {officialRubric} from './src/practice-schemes.js';
import {createLearnRouter, GRADE_FREE, GRADE_PLAN} from './src/learn-services.js';
import {usePriors} from './src/item-priors.js';
/* the ratings here count on the step formula: no labelled priors */
usePriors({v:'none',n:0,p:{}});
import {PRACTICE_SCHEMA} from './src/practice-progress.js';

class H extends Error{constructor(status,code){super(code);this.status=status;this.code=code;}}
const bad=code=>{throw new H(400,code);};
const RUBRIC='{"items":[{"id":"a","desc":"Energy conservation $mgh=\\\\frac12 mv^2$","pts":3},{"id":"b","desc":"Sets up with $h=5$ m","pts":3},{"id":"c","desc":"Final $v\\\\approx 9.9$ m/s","pts":4}]}';
function setup({ai=()=>RUBRIC,vision,schemes}={}){
  const db=new DatabaseSync(':memory:');
  db.exec("CREATE TABLE users(id INTEGER PRIMARY KEY,nickname TEXT,exam_tokens REAL NOT NULL DEFAULT 1,exam_half INTEGER NOT NULL DEFAULT 0);CREATE TABLE lab_ledger(id INTEGER PRIMARY KEY AUTOINCREMENT,user_id INTEGER,delta REAL,reason TEXT,session_id INTEGER,by_user INTEGER,note TEXT,created_at INTEGER)");
  for(let i=1;i<=40;i++)db.prepare('INSERT INTO users(id,nickname) VALUES(?,?)').run(i,'u'+i);
  const D1={async batch(s){const out=[];for(const x of s)out.push(await x.all());return out;},prepare(sql){let args=[];return{bind(...a){args=a;return this;},async first(){return db.prepare(sql).get(...args)||null;},async all(){return{results:db.prepare(sql).all(...args)};},async run(){const r=db.prepare(sql).run(...args);return{meta:{last_row_id:Number(r.lastInsertRowid)}};}};}};
  let t=1_800_000_000;const aiCalls=[],visionCalls=[],counts=new Map();
  const AI={async run(model,input){aiCalls.push(input);return{response:ai(input)};}};
  const limit=async(env,key,max)=>{if(!key.startsWith('preport'))return;const n=(counts.get(key)||0)+1;counts.set(key,n);if(n>max)throw new H(429,'rate_limited');};
  const deps={HttpError:H,bad,now:()=>t,clientIp:req=>req?.ip||'1.2.3.4',needUser:u=>{if(!u)throw new H(401,'login_required');return u;},limit};
  const fakeVision=async(env,args)=>{visionCalls.push(args);return {raw:(vision||(()=>({transcript:'$v=\\sqrt{2gh}=9.9$',legible:true,items:[{id:'a',got:3,note:'ok'},{id:'b',got:3,note:'ok'},{id:'c',got:1,note:'unit missing'}],feedback:'Good.'})))(args)};};
  const grade=createGradeRouter({...deps,vision:fakeVision,...(schemes?{schemes}:{})}),learn=createLearnRouter(deps);
  const env={DB:D1,AI,GEMINI_API_KEY:'test-dummy'};
  const route=async(p,m,b,me,req)=>{const r=await grade(p,m,b,me,req,env);return r!==undefined?r:learn(p,m,b,me,req,env);};
  return {db,env,aiCalls,visionCalls,route,tick:s=>{t+=s;},now:()=>t};
}
const me={id:7},staff={id:1,role:'admin'};
const fails=async(p,code)=>assert.rejects(p,e=>e.code===code);
/* a tiny but real JPEG header followed by padding */
const jpeg=(n=200)=>'data:image/jpeg;base64,'+Buffer.concat([Buffer.from([0xff,0xd8,0xff,0xe0]),Buffer.alloc(n)]).toString('base64');
const item=(over={})=>({id:'ap1-u1-001',source:'track',q:'A ball falls from $5$ m. Find its speed at the floor.',answer:'9.9 m/s',sol:'$v=\\sqrt{2gh}$',...over});
const body=(over={})=>({item:item(over.item),pages:[jpeg()],level:'L1',lang:'ko',...over,item:item(over.item)});

test('bands at the edges',()=>{
  assert.equal(bandOf(0.70),'pass');assert.equal(bandOf(0.69),'partial');
  assert.equal(bandOf(0.40),'partial');assert.equal(bandOf(0.39),'retry');
  const r=[{id:'a',desc:'x',pts:5},{id:'b',desc:'y',pts:5}];
  assert.equal(scoreOf(r,{items:[{id:'a',got:5},{id:'b',got:2}]}).band,'pass');
  assert.equal(scoreOf(r,{items:[{id:'a',got:4},{id:'b',got:2.9}]}).band,'partial');
  assert.equal(scoreOf(r,{items:[{id:'a',got:4}]}).band,'partial','a missing item scores 0');
  assert.equal(scoreOf(r,{items:[{id:'a',got:3.9},{id:'zz',got:99}]}).band,'retry','unknown ids are ignored');
  assert.equal(scoreOf(r,{items:[{id:'a',got:99},{id:'b',got:-3}]}).score,5,'marks are clamped to each item');
});

test('rubrics are 3-6 items scaled to the points',()=>{
  assert.equal(cleanRubric({items:[{desc:'a',pts:1},{desc:'b',pts:1}]},10),null);
  assert.equal(cleanRubric({items:[{desc:'a',pts:1},{desc:'',pts:1},{desc:'c',pts:1}]},10),null);
  const r=cleanRubric({items:[{id:'x',desc:'a',pts:1},{id:'x',desc:'b',pts:1},{desc:'c',pts:1}]},10);
  assert.equal(r.reduce((a,x)=>a+x.pts,0),10);assert.equal(new Set(r.map(x=>x.id)).size,3);
  assert.match(gradePolicy('ko'),/R13[\s\S]*Korean/);
  assert.equal(gradeProvider({}),null);assert.equal(gradeProvider({GEMINI_API_KEY:'k'}),'gemini');assert.equal(gradeProvider({DEEPSEEK_API_KEY:'k'}),'deepseek');
});

test('bad pages are rejected',async()=>{
  assert.equal(cleanPages([]),null);
  assert.equal(cleanPages(new Array(5).fill(jpeg())),null,'at most 4 pages');
  assert.equal(cleanPages(['https://example.com/a.jpg']),null,'no remote images');
  assert.equal(cleanPages(['data:image/jpeg;base64,'+Buffer.from('<svg>'+'x'.repeat(200)).toString('base64')]),null,'the bytes must be an image');
  assert.equal(cleanPages([jpeg(1.6*1024*1024)]),null,'at most 1.5 MB');
  assert.equal(cleanPages(['data:image/gif;base64,R0lGODlh']),null);
  assert.equal(cleanPages([jpeg(),jpeg()]).length,2);
  const {route,visionCalls}=setup();
  await fails(route('/api/learn/grade','POST',{...body(),pages:['nope']},me),'bad_pages');
  await fails(route('/api/learn/grade','POST',{...body(),item:{id:'x',source:'nowhere',q:'q'}},me),'bad_item');
  await fails(route('/api/learn/grade','POST',{item:{id:'ok-1',source:'track',q:''},pages:[jpeg()]},me),'bad_item');
  await fails(route('/api/learn/grade','POST',body(),null),'login_required');
  assert.equal(visionCalls.length,0);
  assert.equal((await route('/api/learn/plan','GET',null,me)).gradeLeft,GRADE_FREE,'nothing was counted');
});

test('the day has a quota, a plan has more, and a failure gives the grading back',async()=>{
  let mode='ok';
  const {route,db,now}=setup({vision:()=>{if(mode==='throw')throw Object.assign(new Error('x'),{code:'vision_provider_failed'});
    if(mode==='blank')return {transcript:'',legible:false,items:[],feedback:''};
    return {transcript:'v=9.9',legible:true,items:[{id:'a',got:3,note:''},{id:'b',got:3,note:''},{id:'c',got:4,note:''}],feedback:'Well done.'};}});
  const first=await route('/api/learn/grade','POST',body(),me);
  assert.equal(first.score,10);assert.equal(first.max,10);assert.equal(first.fraction,1);assert.equal(first.band,'pass');assert.equal(first.left,GRADE_FREE-1);
  assert.equal(first.items.length,3);assert.equal(first.items[2].desc.includes('9.9'),true);assert.equal(typeof first.attempt_id,'number');
  mode='throw';
  await fails(route('/api/learn/grade','POST',body(),me),'grade_failed');
  mode='blank';
  await fails(route('/api/learn/grade','POST',body(),me),'unreadable');
  assert.equal((await route('/api/learn/plan','GET',null,me)).gradeLeft,GRADE_FREE-1,'both failures were given back');
  mode='ok';
  for(let i=1;i<GRADE_FREE;i++)await route('/api/learn/grade','POST',body(),me);
  await fails(route('/api/learn/grade','POST',body(),me),'grade_limit');
  /* a grading is a tenth of a token: a token bought (or earned) pays for ten more */
  db.prepare('UPDATE users SET exam_tokens=exam_tokens+1 WHERE id=7').run();
  assert.equal((await route('/api/learn/plan','GET',null,me)).gradeLeft,10);
  assert.equal((await route('/api/learn/grade','POST',body(),me)).left,9);
  assert.ok(db.prepare("SELECT COUNT(*) n FROM lab_ledger WHERE user_id=7 AND reason='grade'").get().n>=GRADE_FREE+1,'every grading is in the token ledger');
  const rows=db.prepare('SELECT * FROM practice_graded').all();
  assert.equal(rows.length,GRADE_FREE+1,'every grading is recorded, failures are not');
  assert.ok(rows.every(r=>r.level==='L1'&&r.band==='pass'));
  assert.ok(!JSON.stringify(db.prepare("SELECT * FROM practice_rubrics").all()).includes('base64'),'no image is stored');
});

test('unreadable pages are given back only a few times a day, so blank pages are not free model calls',async()=>{
  const {route,visionCalls}=setup({vision:()=>({transcript:'',legible:false,items:[],feedback:''})});
  for(let i=0;i<UNREADABLE_REFUNDS;i++)await fails(route('/api/learn/grade','POST',body(),me),'unreadable');
  assert.equal((await route('/api/learn/plan','GET',null,me)).gradeLeft,GRADE_FREE,'the first ones are given back');
  for(let i=0;i<GRADE_FREE;i++)await fails(route('/api/learn/grade','POST',body(),me),'unreadable');
  assert.equal((await route('/api/learn/plan','GET',null,me)).gradeLeft,0,'after that each one counts');
  await fails(route('/api/learn/grade','POST',body(),me),'grade_limit');
  assert.equal(visionCalls.length,UNREADABLE_REFUNDS+GRADE_FREE);
});

test('a rubric is written once, then cached; other content under the same id gets its own',async()=>{
  const {route,aiCalls,db,visionCalls}=setup();
  const a=await route('/api/learn/grade','POST',body(),me);
  assert.equal(a.rubric_source,'generated');assert.equal(aiCalls.length,1);
  assert.match(aiCalls[0].messages[1].content,/Official answer: 9\.9 m\/s/);
  const b=await route('/api/learn/grade','POST',{...body(),rubric:[{id:'x',desc:'free marks',pts:10}]},{id:8});
  assert.equal(b.rubric_source,'cached');assert.equal(aiCalls.length,1,'the cache costs no model call');
  assert.deepEqual(b.items.map(x=>x.id),['a','b','c'],'a client cannot send its own rubric');
  assert.equal(visionCalls.at(-1).rubric.length,3);
  const c=await route('/api/learn/grade','POST',body({item:{q:'A ball falls from $20$ m. Find its speed.'}}),me);
  assert.equal(c.rubric_source,'generated');assert.equal(aiCalls.length,2);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM practice_rubrics').get().n,2);
  const d=await route('/api/learn/grade','POST',body({item:{points:20}}),me);
  assert.equal(d.max,20,'the cached rubric is scaled to the points asked');assert.equal(d.rubric_source,'cached');
  /* scores 3+3+1 of 10 → 0.7 → pass */
  assert.equal(a.score,7);assert.equal(a.band,'pass');assert.match(a.transcript,/9\.9/);
  const list=await route('/api/learn/graded','GET',null,me,{url:'https://x/api/learn/graded?item=ap1-u1-001'});
  assert.equal(list.graded.length,3);assert.ok(list.graded.every(g=>g.item_id==='ap1-u1-001'));
  assert.equal((await route('/api/learn/graded','GET',null,me,{url:'https://x/api/learn/graded?item=other-1'})).graded.length,0);
  assert.equal((await route('/api/learn/graded','GET',null,{id:8},{url:'https://x/api/learn/graded'})).graded.length,1,'only the learner\'s own');
});

test('a broken rubric is retried once, then the grading fails and is given back',async()=>{
  const {route,aiCalls}=setup({ai:()=>'no json here'});
  await fails(route('/api/learn/grade','POST',body(),me),'grade_failed');
  assert.equal(aiCalls.length,2);
  assert.equal((await route('/api/learn/plan','GET',null,me)).gradeLeft,GRADE_FREE);
});

test('a grading with a unit and step moves that unit\'s rating like an attempt',async()=>{
  const {route,db}=setup();
  for(const s of PRACTICE_SCHEMA)db.exec(s);
  await route('/api/learn/grade','POST',body({item:{unit:'mechanics/kinematics',step:3}}),me);
  const s=db.prepare('SELECT * FROM practice_skills WHERE user_id=7').get();
  assert.equal(s.unit,'mechanics/kinematics');assert.equal(s.n,1);assert.equal(s.right_n,1);assert.ok(s.rating>1300);
  assert.equal(db.prepare("SELECT result FROM practice_attempts").get().result,'right');
});

test('problem reports: anyone can send, the day has a limit, staff read and close, members see their own',async()=>{
  const {route,db}=setup();
  const r=await route('/api/learn/report','POST',{item_id:'ap1-u1-001',source:'track',reason:'wrong_answer',note:'answer should be 9.9',page:'/practice.html#ap1',lang:'ko'},me);
  assert.equal(typeof r.id,'number');
  const g=await route('/api/learn/report','POST',{item_id:'jeem-x-2',reason:'typo',note:''},null,{ip:'5.6.7.8'});
  const row=db.prepare('SELECT * FROM problem_reports WHERE id=?').get(g.id);
  assert.equal(row.user_id,null);assert.equal(row.status,'open');assert.ok(row.ip_hash&&!row.ip_hash.includes('5.6.7.8'));
  await fails(route('/api/learn/report','POST',{item_id:'a',reason:'spam',note:''},me),'bad_report');
  await fails(route('/api/learn/report','POST',{item_id:'a',reason:'other',note:''},me),'bad_report');
  await fails(route('/api/learn/report','POST',{item_id:'a',reason:'typo',note:'x'.repeat(1001)},me),'bad_report');
  for(let i=0;i<20;i++)await route('/api/learn/report','POST',{item_id:'a1',reason:'typo',note:''},null,{ip:'9.9.9.9'});
  await fails(route('/api/learn/report','POST',{item_id:'a1',reason:'typo',note:''},null,{ip:'9.9.9.9'}),'rate_limited');
  await fails(route('/api/learn/reports','GET',null,me,{url:'https://x/api/learn/reports'}),'staff_only');
  await fails(route('/api/learn/reports','GET',null,null,{url:'https://x/api/learn/reports'}),'login_required');
  const all=await route('/api/learn/reports','GET',null,staff,{url:'https://x/api/learn/reports?status=open'});
  assert.equal(all.reports.length,22);assert.equal(all.reports[0].item_id,'a1','newest first');
  await fails(route(`/api/learn/reports/${r.id}`,'PATCH',{status:'fixed'},me),'staff_only');
  await fails(route(`/api/learn/reports/${r.id}`,'PATCH',{status:'done'},staff),'bad_status');
  await fails(route('/api/learn/reports/99999','PATCH',{status:'fixed'},staff),'report_not_found');
  assert.equal((await route(`/api/learn/reports/${r.id}`,'PATCH',{status:'fixed'},staff)).status,'fixed');
  assert.equal((await route('/api/learn/reports','GET',null,staff,{url:'https://x/api/learn/reports?status=open'})).reports.length,21);
  const mine=await route('/api/learn/reports/mine','GET',null,me);
  assert.equal(mine.reports.length,1);assert.equal(mine.reports[0].status,'fixed');
  await fails(route('/api/learn/reports/mine','GET',null,null),'login_required');
});

test('no vision provider: the grading is unavailable and not counted',async()=>{
  const {route,env}=setup();delete env.GEMINI_API_KEY;
  await fails(route('/api/learn/grade','POST',body(),me),'ai_unavailable');
  assert.equal((await route('/api/learn/plan','GET',null,me)).gradeLeft,GRADE_FREE);
});

/* ── two steps: read, the learner fixes the transcript, then grade ── */
const readOut={transcript:'$v=\\sqrt{2gh}=9.8$ m/s [?]',legible:true,confidence:0.42};
const markOut=args=>({items:[{id:'a',got:3,note:'ok'},{id:'b',got:3,note:'ok'},{id:'c',got:args.transcript.includes('9.9')?4:1,note:''}],feedback:'Good.',confidence:0.9});
const twoStep=()=>setup({vision:args=>args.mode==='read'?readOut:args.mode==='mark'?markOut(args):{transcript:'x',legible:true,items:[],feedback:''}});
const gradeBody=(read_id,transcript,over={})=>({step:'grade',read_id,transcript,item:item(over.item),level:'L1',lang:'ko'});

test('read then grade: one vision call reads, a text-only call marks the edited transcript, the quota counts once',async()=>{
  const {route,visionCalls,db}=twoStep();
  const r=await route('/api/learn/grade','POST',{...body(),step:'read'},me);
  assert.equal(r.step,'read');assert.equal(typeof r.read_id,'number');assert.match(r.transcript,/9\.8/);
  assert.equal(r.confidence,0.42);assert.equal(r.low_confidence,true);assert.equal(r.left,GRADE_FREE-1);assert.equal(r.score,undefined,'a read is not marked');
  assert.equal(visionCalls.length,1);assert.equal(visionCalls[0].mode,'read');assert.equal(visionCalls[0].pages.length,1);
  assert.equal((await route('/api/learn/plan','GET',null,me)).gradeLeft,GRADE_FREE-1);
  const g=await route('/api/learn/grade','POST',gradeBody(r.read_id,'$v=\\sqrt{2gh}=9.9$ m/s'),me);
  assert.equal(visionCalls.length,2);const call=visionCalls[1];
  assert.equal(call.mode,'mark');assert.equal(call.pages,undefined,'no images in the marking call');
  assert.match(call.transcript,/9\.9/,'the edited transcript is marked');assert.match(call.readTranscript,/9\.8/,'the original reading goes along');
  assert.equal(g.score,10,'the fix of a misread digit earned the final mark');assert.equal(g.transcript,'$v=\\sqrt{2gh}=9.9$ m/s');
  assert.equal(g.confidence,0.9);assert.equal(g.low_confidence,false);assert.equal(g.left,GRADE_FREE-1);
  assert.equal((await route('/api/learn/plan','GET',null,me)).gradeLeft,GRADE_FREE-1,'read + grade counted once');
  const d=db.prepare('SELECT * FROM practice_graded_detail WHERE attempt_id=?').get(g.attempt_id);
  assert.match(d.transcript,/9\.9/);assert.match(d.read_transcript,/9\.8/);assert.equal(JSON.parse(d.items).length,3);
  await fails(route('/api/learn/grade','POST',gradeBody(r.read_id,'$v=9.9$'),me),'read_used');
  assert.equal(visionCalls.length,2,'a used read costs no call');
  assert.ok(!JSON.stringify(db.prepare('SELECT * FROM practice_reads').all()).includes('base64'),'no image is stored');
});

test('a read belongs to its learner and its problem, and lasts an hour',async()=>{
  const {route,tick,visionCalls}=twoStep();
  const r=await route('/api/learn/grade','POST',{...body(),step:'read'},me);
  await fails(route('/api/learn/grade','POST',gradeBody(r.read_id,readOut.transcript),{id:8}),'read_not_found');
  await fails(route('/api/learn/grade','POST',gradeBody(r.read_id,readOut.transcript,{item:{q:'Another problem entirely.'}}),me),'read_not_found');
  await fails(route('/api/learn/grade','POST',gradeBody(99999,readOut.transcript),me),'read_not_found');
  await fails(route('/api/learn/grade','POST',{...gradeBody(r.read_id,''),transcript:''},me),'bad_transcript');
  await fails(route('/api/learn/grade','POST',{...gradeBody('1',readOut.transcript)},me),'bad_read');
  await fails(route('/api/learn/grade','POST',{...body(),step:'mark'},me),'bad_step');
  /* writing the whole solution into the transcript is not a correction */
  const long=readOut.transcript+' '+Array.from({length:60},(_,i)=>'step'+i).join(' ');
  await fails(route('/api/learn/grade','POST',gradeBody(r.read_id,long),me),'transcript_changed');
  tick(READ_TTL+1);
  await fails(route('/api/learn/grade','POST',gradeBody(r.read_id,readOut.transcript),me),'read_expired');
  assert.equal(visionCalls.length,1,'none of these reached the model');
  assert.equal((await route('/api/learn/plan','GET',null,me)).gradeLeft,GRADE_FREE-1);
});

test('step read: unreadable pages and failures follow the one-call rules; step grade failures keep the read',async()=>{
  let mode='blank';
  const {route}=setup({vision:args=>{if(args.mode==='read')return mode==='blank'?{transcript:'',legible:false,confidence:0}:readOut;
    throw Object.assign(new Error('x'),{code:'vision_provider_failed'});}});
  await fails(route('/api/learn/grade','POST',{...body(),step:'read'},me),'unreadable');
  assert.equal((await route('/api/learn/plan','GET',null,me)).gradeLeft,GRADE_FREE,'given back like the one-call path');
  mode='ok';
  const r=await route('/api/learn/grade','POST',{...body(),step:'read'},me);
  await fails(route('/api/learn/grade','POST',gradeBody(r.read_id,readOut.transcript),me),'grade_failed');
  assert.equal((await route('/api/learn/plan','GET',null,me)).gradeLeft,GRADE_FREE-1,'a failed marking neither counts again nor refunds');
  await fails(route('/api/learn/grade','POST',gradeBody(r.read_id,readOut.transcript),me),'grade_failed');
});

test('the one-call path still works and reports confidence when the model gives it',async()=>{
  const {route}=setup({vision:()=>({transcript:'v=9.9',legible:true,confidence:0.3,items:[{id:'a',got:3,note:''},{id:'b',got:3,note:''},{id:'c',got:4,note:''}],feedback:''})});
  const g=await route('/api/learn/grade','POST',body(),me);
  assert.equal(g.score,10);assert.equal(g.confidence,0.3);assert.equal(g.low_confidence,true);
  const {route:r2}=setup();assert.equal((await r2('/api/learn/grade','POST',body(),me)).confidence,null,'no confidence given: none shown');
  assert.match(readPolicy(),/do not mark it/);assert.match(markPolicy('ko'),/Korean/);assert.match(markPolicy('en'),/no trace in read_transcript/);
});

test('transcript edits: fixing misreadings is fine, adding new work is not',()=>{
  assert.equal(addedTokens('a b c','a b c'),0);assert.equal(addedTokens('v = 9.8 [?]','v = 9.9'),1);
  assert.ok(editAllowed('F = m a , a = 2','F = m a , a = 3'));
  const base=Array.from({length:100},(_,i)=>'t'+i).join(' ');
  assert.ok(editAllowed(base,base+' '+Array.from({length:35},(_,i)=>'n'+i).join(' ')));
  assert.ok(!editAllowed(base,base+' '+Array.from({length:36},(_,i)=>'n'+i).join(' ')));
});

test('appeals: the owner, once per attempt; staff list with overturn counts and resolve; the learner sees the status',async()=>{
  const {route,db}=setup();
  const g=await route('/api/learn/grade','POST',body(),me);
  assert.equal(g.score,7);
  await fails(route('/api/learn/grade/appeal','POST',{attempt_id:g.attempt_id},{id:8}),'attempt_not_found');
  await fails(route('/api/learn/grade/appeal','POST',{attempt_id:g.attempt_id},null),'login_required');
  await fails(route('/api/learn/grade/appeal','POST',{attempt_id:'x'},me),'bad_attempt');
  await fails(route('/api/learn/grade/appeal','POST',{attempt_id:g.attempt_id,note:'x'.repeat(501)},me),'bad_note');
  const a=await route('/api/learn/grade/appeal','POST',{attempt_id:g.attempt_id},me);
  assert.equal(a.status,'open');assert.equal(a.old_score,7);assert.equal(a.max,10);assert.equal(a.note,'');
  await fails(route('/api/learn/grade/appeal','POST',{attempt_id:g.attempt_id,note:'again'},me),'appeal_exists');
  const g2=await route('/api/learn/grade','POST',body(),me);
  const a2=await route('/api/learn/grade/appeal','POST',{attempt_id:g2.attempt_id,note:'I wrote the unit on line 3.'},me);
  assert.equal(a2.note,'I wrote the unit on line 3.');
  await fails(route('/api/learn/grade/appeals','GET',null,me,{url:'https://x/api/learn/grade/appeals'}),'staff_only');
  const list=await route('/api/learn/grade/appeals','GET',null,staff,{url:'https://x/api/learn/grade/appeals?status=open'});
  assert.equal(list.appeals.length,2);assert.match(list.appeals[0].transcript,/9\.9/);assert.equal(list.appeals[0].items.length,3);
  await fails(route(`/api/learn/grade/appeals/${a.id}`,'PATCH',{status:'changed',score:9},me),'staff_only');
  await fails(route(`/api/learn/grade/appeals/${a.id}`,'PATCH',{status:'changed',score:11},staff),'bad_score');
  await fails(route(`/api/learn/grade/appeals/${a.id}`,'PATCH',{status:'open'},staff),'bad_status');
  await fails(route('/api/learn/grade/appeals/9999','PATCH',{status:'upheld'},staff),'appeal_not_found');
  const c=await route(`/api/learn/grade/appeals/${a.id}`,'PATCH',{status:'changed',score:9,reply:'The unit is on line 3.'},staff);
  assert.equal(c.status,'changed');assert.equal(c.new_score,9);assert.equal(c.reply,'The unit is on line 3.');
  assert.equal(db.prepare('SELECT score,band FROM practice_graded WHERE id=?').get(g.attempt_id).score,9,'the grading itself changes');
  assert.equal((await route(`/api/learn/grade/appeals/${a2.id}`,'PATCH',{status:'upheld'},staff)).new_score,null);
  const after=await route('/api/learn/grade/appeals','GET',null,staff,{url:'https://x/api/learn/grade/appeals'});
  assert.deepEqual({...after.by_item[0]},{item_id:'ap1-u1-001',appeals:2,changed:1,open:0},'overturns per problem');
  const mine=await route('/api/learn/grade/appeals/mine','GET',null,me);
  assert.deepEqual(mine.appeals.map(x=>x.status),['upheld','changed']);
  assert.equal((await route('/api/learn/grade/appeals/mine','GET',null,{id:8})).appeals.length,0);
  const graded=await route('/api/learn/graded','GET',null,me,{url:'https://x/api/learn/graded'});
  assert.deepEqual(graded.graded.map(x=>x.appeal),['upheld','changed']);
});

/* ── the phone hand-off (daily problems on a computer): a QR for one problem, the phone sends photos with no sign-in,
   the pages are read for the owner, and the computer gets the reading to check and mark ── */
test('phone hand-off: a code per problem; the phone sends pages with no account; the computer gets the reading and marks it',async()=>{
  const {route,db,visionCalls,tick}=twoStep();
  await fails(route('/api/learn/grade/handoff','POST',{item:item()},null),'login_required');
  await fails(route('/api/learn/grade/handoff','POST',{item:{id:'x'}},me),'bad_item');
  const h=await route('/api/learn/grade/handoff','POST',{item:item(),level:'L1',lang:'ko'},me);
  assert.match(h.code,/^[A-HJ-NP-Z2-9]{8}$/);assert.equal(typeof h.id,'number');
  assert.ok(!JSON.stringify(db.prepare('SELECT * FROM practice_handoffs').all()).includes(h.code),'only the code\'s hash is kept');
  const phone=`/api/learn/grade/handoff/${h.code}`;
  /* the phone: the problem's text and the state, no account */
  const info=await route(phone,'GET',null,null,{ip:'5.5.5.5'});
  assert.equal(info.status,'waiting');assert.match(info.q,/ball falls/);assert.equal(info.lang,'ko');
  await fails(route('/api/learn/grade/handoff/ABCDEFGH','GET',null,null,{}),'handoff_not_found');
  /* the computer polls: waiting; another member cannot see it */
  assert.equal((await route('/api/learn/grade/handoff','GET',null,me,{url:'https://x/api/learn/grade/handoff?id='+h.id})).status,'waiting');
  await fails(route('/api/learn/grade/handoff','GET',null,{id:8},{url:'https://x/api/learn/grade/handoff?id='+h.id}),'handoff_not_found');
  /* the phone sends: one read, on the owner's quota */
  await fails(route(phone,'POST',{pages:['nope']},null,{}),'bad_pages');
  const sent=await route(phone,'POST',{pages:[jpeg(),jpeg()]},null,{});
  assert.equal(sent.status,'read');assert.equal(sent.pages,2);assert.equal(sent.transcript,undefined,'the phone does not get the reading');
  assert.equal(visionCalls.length,1);assert.equal(visionCalls[0].mode,'read');
  assert.equal((await route('/api/learn/plan','GET',null,me)).gradeLeft,GRADE_FREE-1,'the owner\'s marking was used');
  const got=await route('/api/learn/grade/handoff','GET',null,me,{url:'https://x/api/learn/grade/handoff?id='+h.id});
  assert.equal(got.status,'read');assert.equal(got.pages,2);assert.match(got.transcript,/9\.8/);assert.equal(typeof got.read_id,'number');
  /* the computer marks it exactly as a read it sent itself */
  const g=await route('/api/learn/grade','POST',gradeBody(got.read_id,'$v=\\sqrt{2gh}=9.9$ m/s'),me);
  assert.equal(g.score,10);
  assert.equal((await route('/api/learn/grade/handoff','GET',null,me,{url:'https://x/api/learn/grade/handoff?id='+h.id})).status,'graded');
  /* three sends per code, then a new QR */
  await route(phone,'POST',{pages:[jpeg()]},null,{});await route(phone,'POST',{pages:[jpeg()]},null,{});
  await fails(route(phone,'POST',{pages:[jpeg()]},null,{}),'handoff_used');
  /* a code lasts 20 minutes */
  const h2=await route('/api/learn/grade/handoff','POST',{item:item()},me);
  tick(1201);
  await fails(route(`/api/learn/grade/handoff/${h2.code}`,'POST',{pages:[jpeg()]},null,{}),'handoff_expired');
});

test('graded league XP counts the hints the server recorded on the problem (25 % each)',async()=>{
  const {route,db,env}=setup();
  const {createPracticeRouter}=await import('./src/practice-progress.js');
  const practice=createPracticeRouter({HttpError:H,bad,now:()=>1_800_000_000,needUser:u=>u,limit:async()=>{}});
  await practice('/api/practice/attempts','POST',{attempts:[{item_id:'ap1-u1-001',mode:'track',unit:'mechanics/kinematics',step:5,result:'hint',ctx:'daily',level:'L1'},
    {item_id:'ap1-u1-001',mode:'track',unit:'mechanics/kinematics',step:5,result:'hint',ctx:'daily',level:'L1'}]},me,env);
  const r=await route('/api/learn/grade','POST',body({item:{unit:'mechanics/kinematics',step:5}}),me);
  /* 7/10 → pass: base 20 × 1 × 50 % for two hints */
  assert.equal(r.band,'pass');assert.equal(r.league_xp,10);
  assert.equal(db.prepare("SELECT xp FROM league_xp_items WHERE user_id=7 AND item_id='ap1-u1-001'").get().xp,10);
});

test('a daily written answer: one rating move from its grading (S = 6/10), "I solved it" after it moves nothing, an appeal replays it',async()=>{
  const six=()=>({transcript:'$v=\\sqrt{2gh}$',legible:true,items:[{id:'a',got:3,note:'ok'},{id:'b',got:3,note:'ok'},{id:'c',got:0,note:'no final value'}],feedback:'Close.'});
  const {route,db,env}=setup({vision:six});
  const {createPracticeRouter}=await import('./src/practice-progress.js');
  const practice=createPracticeRouter({HttpError:H,bad,now:()=>1_800_000_000,needUser:u=>u,limit:async()=>{}});
  const g=await route('/api/learn/grade','POST',{...body({item:{unit:'mechanics/kinematics',step:1.5}}),ctx:'daily'},me);
  assert.equal(g.score,6);
  assert.deepEqual({level:g.rating.level,source:g.rating.source,s:g.rating.s,p:g.rating.p,before:g.rating.before,after:g.rating.after,delta:g.rating.delta},
    {level:'L1',source:'graded',s:0.6,p:0.5,before:1150,after:1154.8,delta:4.8},'+48 × (0.6 − 0.5)');
  const ev=db.prepare('SELECT * FROM practice_rating_events').get();
  assert.equal(ev.graded_id,g.attempt_id);assert.equal(ev.verified,1);assert.equal(ev.s_orig,0.6);
  assert.deepEqual({...db.prepare("SELECT rating,n FROM practice_daily WHERE user_id=7 AND level='L1'").get()},{rating:1154.8,n:1});
  /* the page then settles the problem, bound to the grading: recorded, no second move */
  const pa=x=>practice('/api/practice/attempts','POST',{attempts:[{item_id:'ap1-u1-001',mode:'track',unit:'mechanics/kinematics',step:1.5,ctx:'daily',level:'L1',...x}]},me,env);
  let r=await pa({result:'missed',graded:g.attempt_id});
  assert.equal(r.daily.L1.rating,1154.8);assert.equal(r.daily.L1.n,1);
  const unit=db.prepare("SELECT rating,n FROM practice_skills WHERE unit='mechanics/kinematics'").get();
  assert.equal(unit.n,1,'the unit moved once too');
  /* an older page that does not bind it: the problem has moved the level today already */
  r=await pa({result:'solved'});assert.equal(r.daily.L1.n,1);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM practice_rating_events').get().n,1);
  db.prepare("UPDATE practice_skills SET rating=?,n=1 WHERE unit='mechanics/kinematics'").run(unit.rating);
  /* graded again the same day: recorded, no move */
  const g2=await route('/api/learn/grade','POST',{...body({item:{unit:'mechanics/kinematics',step:1.5}}),ctx:'daily'},me);
  assert.equal(g2.rating?.rated,false);assert.equal(db.prepare('SELECT COUNT(*) AS n FROM practice_rating_events').get().n,1);
  /* the appeal raises it to 9/10 but the final answer is still wrong (the grading's flag): S is capped at 0.7 */
  const a=await route('/api/learn/grade/appeal','POST',{attempt_id:g.attempt_id},me);
  const c=await route(`/api/learn/grade/appeals/${a.id}`,'PATCH',{status:'changed',score:9},staff);
  assert.equal(c.s,0.7);assert.equal(c.rating.changed,true);assert.equal(c.rating.daily.rating,1159.6,'+48 × (0.7 − 0.5)');
  /* staff also correct the flag: every final answer right, 9/10 → a pass, S = 1 */
  const c2=await route(`/api/learn/grade/appeals/${a.id}`,'PATCH',{status:'changed',score:9,final_ok:true},staff);
  assert.equal(c2.s,1);assert.equal(c2.rating.daily.rating,1174,'+48 × (1 − 0.5)');
  assert.equal(db.prepare("SELECT rating FROM practice_daily WHERE level='L1'").get().rating,1174);
  assert.equal(db.prepare('SELECT band,final_ok,s FROM practice_graded WHERE id=?').get(g.attempt_id).band,'pass');
  const ev2=db.prepare('SELECT * FROM practice_rating_events').get();
  assert.equal(ev2.s,1);assert.equal(ev2.s_orig,0.6);assert.equal(ev2.replayed_at,1_800_000_000);assert.equal(ev2.r_level_after,1174);
  const unit2=db.prepare("SELECT rating FROM practice_skills WHERE unit='mechanics/kinematics'").get().rating;
  assert.ok(Math.abs(unit2-(unit.rating+(ev2.r_unit_after-ev.r_unit_after)))<0.051);assert.ok(unit2>unit.rating);
  /* the same score and flags again: nothing changes */
  const again=await route(`/api/learn/grade/appeals/${a.id}`,'PATCH',{status:'changed',score:9},staff);
  assert.equal(again.rating.changed,false);assert.equal(db.prepare("SELECT rating FROM practice_daily WHERE level='L1'").get().rating,1174);
});

test('a written answer outside the daily problems moves only its unit, once, bound to its grading',async()=>{
  const {route,db}=setup();
  const g=await route('/api/learn/grade','POST',body({item:{unit:'contest/opho',step:7.5,source:'contest',id:'opho-2020-T~3'}}),me);
  assert.equal(g.rating.level,null);assert.equal(db.prepare('SELECT COUNT(*) AS n FROM practice_daily').get().n,0);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM practice_item_stats').get().n,0,'only daily first answers calibrate problems');
  assert.equal(db.prepare('SELECT source FROM practice_rating_events').get().source,'graded');
});

/* ── the rubric result: criteria, the red pen's annotations, typed answers refused, and official schemes ── */
test('marks are validated: each criterion clamped to its points, the total is their sum, labels for old rubrics',()=>{
  const rubric=[{id:'a',desc:'Energy conservation $mgh=\\frac12mv^2$',pts:3,label:'Setup',kind:'setup'},{id:'b',desc:'Final $v$ with unit',pts:2}];
  const r=scoreOf(rubric,{items:[{id:'a',got:7,note:'all there'},{id:'b',got:'x'},{id:'b',got:-1,note:'no unit'},{id:'zz',got:5}]});
  assert.equal(r.items[0].got,3,'awarded ≤ max');assert.equal(r.items[1].got,0,'never below 0; a bad number is 0');
  assert.equal(r.score,3);assert.equal(r.max,5);
  const c=criteriaOf(r.items);
  assert.deepEqual(c[0],{id:'a',label:'Setup',kind:'setup',max:3,awarded:3,comment:'all there'});
  assert.equal(c[1].label,'Final … with unit','a rubric kept from before labels is named by its description');
  assert.equal(c.reduce((a,x)=>a+x.awarded,0),r.score);assert.ok(c.every(x=>x.awarded<=x.max&&x.awarded>=0));
  /* labels and kinds survive the rubric clean-up; an unknown kind is dropped */
  const k=cleanRubric({items:[{id:'s',label:'Setup',kind:'setup',desc:'a',pts:2},{id:'d',kind:'magic',desc:'b',pts:2},{id:'f',label:' Final answer ',kind:'final',desc:'c',pts:1}]},10);
  assert.equal(k[0].label,'Setup');assert.equal(k[0].kind,'setup');assert.equal(k[1].kind,undefined);assert.equal(k[2].label,'Final answer');
  /* the scheme writer asks for the general physics rubric, or the olympiad parts for a competition problem */
  assert.match(rubricMessages({...item(),points:10,choices:[]})[0].content,/"setup"[\s\S]*"derivation"[\s\S]*"computation"[\s\S]*"final"[\s\S]*"presentation"/);
  assert.match(rubricMessages({...item(),source:'contest',points:10,choices:[]})[0].content,/APhO and IPhO marking schemes/);
  for(const sc of [GRADE_RESPONSE,MARK_RESPONSE]){assert.ok(sc.properties.annotations,'annotations in the schema');assert.ok(!sc.required.includes('annotations'),'an older answer without them still parses');}
  assert.match(markPolicy('ko'),/annotations[\s\S]*character for character/);assert.match(gradePolicy('en'),/"page" is the page/);
  assert.doesNotMatch(markPolicy('en'),/typed/);assert.match(markPolicy('en'),/read_transcript/);
});

test('annotations: kept only where the quote is in the learner\'s text, no overlaps, at most twelve',()=>{
  const text='$F=ma$ so $a = F/m = 2$ m/s and then  v = a t = 10';
  assert.deepEqual(anchorQuote(text,'v = a  t'),[text.indexOf('v = a t'),text.indexOf('v = a t')+7],'runs of spaces match');
  assert.equal(anchorQuote(text,'E=mc^2'),null);assert.equal(anchorQuote('','x'),null);assert.equal(anchorQuote(text,'  '),null);
  const rubric=[{id:'a'},{id:'b'}];
  const out=cleanAnnotations([
    {quote:'v = a t = 10',kind:'error',text:'units missing',item:'b',page:1},
    {quote:'$F=ma$',kind:'good',text:'right law',item:'a'},
    {quote:'not in the work',kind:'error',text:'invented place'},
    {quote:'',kind:'note',text:'state the direction',item:'zz',page:9},
    {quote:'F=ma',kind:'weird',text:'overlaps the first note'},
    {quote:'x',kind:'note',text:''},null,'junk'],text,rubric,2);
  assert.equal(out[0].quote,'$F=ma$');assert.equal(out[0].start,0);assert.equal(out[0].kind,'good');assert.equal(out[0].item,'a');
  assert.equal(out[1].quote,'v = a t = 10');assert.equal(out[1].page,1);assert.equal(text.slice(out[1].start,out[1].end),out[1].quote);
  const loose=out.slice(2);
  assert.ok(loose.every(a=>a.start===undefined&&a.quote===undefined),'a quote not in the text keeps no place');
  assert.equal(loose.find(a=>a.text==='state the direction').item,null,'an unknown rubric item is dropped');
  assert.equal(loose.find(a=>a.text==='state the direction').page,undefined,'a page beyond those sent is dropped');
  assert.equal(loose.find(a=>a.text==='overlaps the first note').kind,'note','an unknown kind is a note');
  assert.equal(out.length,5,'an empty note is dropped');
  /* the same quote twice takes the next place it occurs */
  const two=cleanAnnotations([{quote:'x=1',kind:'error',text:'a'},{quote:'x=1',kind:'error',text:'b'}],'x=1, then x=1 again',[]);
  assert.deepEqual(two.map(a=>a.start),[0,10]);
  assert.equal(cleanAnnotations(Array.from({length:30},(_,i)=>({quote:'',kind:'note',text:'n'+i})),'t',[]).length,MAX_ANNOTATIONS);
  assert.deepEqual(cleanAnnotations(undefined,'t',[]),[]);
});

test('a picture\'s reading is marked with criteria and red-pen notes anchored in the reading (never coordinates)',async()=>{
  const reading='Energy: $mgh=\\frac12mv^2$\n$v=\\sqrt{2gh}=9.9$';
  const {route,visionCalls,db}=setup({vision:args=>args.mode==='read'?{transcript:reading,legible:true,confidence:0.9}
    :{items:[{id:'a',got:3,note:'law'},{id:'b',got:2,note:'h not stated'},{id:'c',got:4,note:'ok'}],
      annotations:[{quote:'$v=\\sqrt{2gh}=9.9$',item:'c',kind:'error',text:'no unit',page:1},{quote:'$mgh=\\frac12mv^2$',item:'a',kind:'good',text:'right'},{quote:'',kind:'note',text:'state h',page:1,x:10,y:20}],feedback:'Nice.',confidence:0.8}});
  const r=await route('/api/learn/grade','POST',{...body(),step:'read'},me);
  const g=await route('/api/learn/grade','POST',{step:'grade',read_id:r.read_id,transcript:reading,item:item(),level:'L1',lang:'ko'},me);
  assert.equal(visionCalls.length,2);assert.equal(visionCalls[1].mode,'mark');assert.equal(visionCalls[1].pages,undefined,'no images in the marking');
  assert.equal(g.schema,2);assert.equal(g.transcript_kind,'read');assert.equal(g.transcript,reading);
  assert.equal(g.score,9);assert.equal(g.criteria.length,3);assert.deepEqual(g.criteria.map(c=>c.awarded),[3,2,4]);
  assert.equal(g.criteria.reduce((a,c)=>a+c.max,0),g.max);
  assert.deepEqual(g.annotations.map(a=>a.kind),['good','error','note'],'spans in the order of the text, then page notes');
  for(const a of g.annotations.filter(a=>a.start!=null))assert.equal(g.transcript.slice(a.start,a.end),a.quote);
  assert.ok(g.annotations.every(a=>!('x' in a)&&!('y' in a)&&!('box' in a)),'no coordinates on a photo');
  assert.equal(g.annotations[2].page,undefined,'a step-grade has no pages of its own to point at');
  assert.equal((await route('/api/learn/plan','GET',null,me)).gradeLeft,GRADE_FREE-1);
  const d=db.prepare('SELECT * FROM practice_graded_detail WHERE attempt_id=?').get(g.attempt_id);
  assert.equal(JSON.parse(d.annotations).length,3);
  /* the appeal view shows staff the same notes */
  const ap=await route('/api/learn/grade/appeal','POST',{attempt_id:g.attempt_id},me);
  const list=await route('/api/learn/grade/appeals','GET',null,staff,{url:'https://x/api/learn/grade/appeals'});
  assert.equal(list.appeals.find(a=>a.id===ap.id).annotations.length,3);
});

test('typed working is gone: step \'text\' from an old cached page is a clear 400 that costs no quota and no model call',async()=>{
  const {route,visionCalls,aiCalls,db}=setup();
  for(const b of [{step:'text',text:'v = 9.9 m/s',item:item(),level:'L1',lang:'ko'},{step:'text',text:' ',item:item()},{step:'text'}]){
    await assert.rejects(route('/api/learn/grade','POST',b,me),e=>e.status===400&&e.code==='typed_removed');
  }
  await fails(route('/api/learn/grade','POST',{step:'text',text:'v'},null),'login_required');
  await fails(route('/api/learn/grade','POST',{step:'nope',text:'abc',item:item()},me),'bad_step');
  assert.equal(visionCalls.length,0);assert.equal(aiCalls.length,0);
  assert.equal((await route('/api/learn/plan','GET',null,me)).gradeLeft,GRADE_FREE,'nothing was counted');
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM practice_graded').get().n,0);
});

test('a typed grading stored before typing was removed still lists',async()=>{
  const {route,db}=setup();
  await route('/api/learn/graded','GET',null,me,{url:'https://x/api/learn/graded?item=ap1-u1-001'});
  const ins=db.prepare('INSERT INTO practice_graded(user_id,item_id,source,level,score,max,band,rubric_h,created_at) VALUES(?,?,?,?,?,?,?,?,?)').run(7,'ap1-u1-001','track','L1',9,10,'pass','h',1_800_000_000);
  const id=Number(ins.lastInsertRowid);
  db.prepare('INSERT INTO practice_graded_detail(attempt_id,transcript,read_transcript,items,confidence,annotations) VALUES(?,?,?,?,?,?)')
    .run(id,'typed $v=9.9$',null,JSON.stringify([{id:'a',desc:'x',max:10,got:9,note:''}]),0.8,JSON.stringify([{kind:'error',text:'unit',quote:'$v=9.9$',start:6,end:13}]));
  const list=await route('/api/learn/graded','GET',null,me,{url:'https://x/api/learn/graded?item=ap1-u1-001'});
  const row=(list.graded||list.items||list.list||[]).find(x=>x.id===id||x.attempt_id===id);
  assert.ok(row,'the old typed grading is listed: '+JSON.stringify(list).slice(0,300));
  assert.equal(row.score,9);
});

test('an official marking scheme is used as it is: its own parts and points, no model-written rubric',async()=>{
  const schemes={'opho-2020-T~1':{points:3,items:[{id:'A.1',label:'A.1 spring energy',desc:'$\\frac12k\\Delta x^2$',pts:1},{id:'A.2',desc:'launch speed',pts:0.5},{id:'B',label:'B range',desc:'$\\Delta d$ within 2 %',pts:1.5}]}};
  assert.equal(officialRubric({id:'opho-2020-T~1'},schemes).length,3);assert.equal(officialRubric({id:'other'},schemes),null);
  assert.equal(officialRubric({id:'x'},{x:{points:5,items:[{id:'a',desc:'d',pts:1}]}}),null,'points must add up to the total');
  assert.equal(officialRubric({id:'x'},{x:{items:[{id:'a',desc:'d',pts:1},{id:'a',desc:'e',pts:1}]}}),null,'ids are unique');
  assert.equal(officialRubric({id:'toString'},{}),null,'only the scheme\'s own keys');
  const {route,aiCalls,visionCalls}=setup({schemes,vision:()=>({items:[{id:'A.1',got:1,note:''},{id:'A.2',got:0.5,note:''},{id:'B',got:9,note:''}],annotations:[],feedback:'ok'})});
  const g=await route('/api/learn/grade','POST',{pages:[jpeg()],item:{id:'opho-2020-T~1',source:'contest',q:'Find the range.'}},me);
  assert.equal(g.rubric_source,'official');assert.equal(aiCalls.length,0,'no rubric was written');
  assert.equal(g.max,3,'the paper\'s own points');assert.equal(g.score,3,'B clamped to 1.5');
  assert.deepEqual(g.criteria.map(c=>c.label),['A.1 spring energy','A.2','B range']);
  assert.equal(visionCalls[0].rubric[0].id,'A.1');
});

test('the annotations column is added to a database from before it, once',async()=>{
  const db=new DatabaseSync(':memory:');
  db.exec('CREATE TABLE practice_graded_detail (attempt_id INTEGER PRIMARY KEY, transcript TEXT NOT NULL, read_transcript TEXT, items TEXT NOT NULL, confidence REAL)');
  db.prepare('INSERT INTO practice_graded_detail VALUES(1,?,NULL,?,NULL)').run('old','[{"id":"a","desc":"x","max":2,"got":1,"note":""}]');
  const mk=()=>({prepare(sql){let args=[];return{bind(...a){args=a;return this;},async first(){return db.prepare(sql).get(...args)||null;},async run(){db.prepare(sql).run(...args);return{meta:{}};}};}});
  await ensureGradeSchema({DB:mk()});await ensureGradeSchema({DB:mk()});
  const row=db.prepare('SELECT * FROM practice_graded_detail WHERE attempt_id=1').get();
  assert.equal(row.annotations,null,'an old grading has no notes and still reads');assert.equal(JSON.parse(row.items)[0].got,1);
});

/* ── the outcome S of a written grading (gradeS): pass 1, slip-only 0.85, else the fraction capped at 0.7 ── */
test('gradeS: a pass, a slip, a wrong method, and the flags the grader is asked for', async () => {
  const {gradeS, bandOfS, gradeFlags, SLIP_S, CAP_S} = await import('./src/practice-grade.js');
  assert.deepEqual(gradeS(0.9, true, false), {s: 1, verdict: 'pass'});
  assert.deepEqual(gradeS(0.7, true, false), {s: 1, verdict: 'pass'});
  assert.equal(gradeS(0.69, true, false).s, 0.69, 'below 70 % is never a pass, final answer or not');
  assert.deepEqual(gradeS(0.9, false, true), {s: SLIP_S, verdict: 'slip'});
  assert.equal(gradeS(0.6, false, true).s, 0.6, 'a slip under 70 % is the fraction');
  assert.equal(gradeS(0.95, false, false).s, CAP_S, 'a wrong final answer that is no slip is capped');
  assert.ok(gradeS(1, true).s > gradeS(1, false, true).s && gradeS(1, false, true).s > gradeS(1, false, false).s);
  assert.equal(bandOfS(1), 'pass');assert.equal(bandOfS(0.85), 'partial');assert.equal(bandOfS(0.7), 'partial');assert.equal(bandOfS(0.39), 'retry');
  /* a flag the model left out: read from the rubric's final items */
  const res = {fraction: 0.8, items: [{kind: 'setup', got: 4, max: 4}, {kind: 'final', got: 4, max: 4}]};
  assert.equal(gradeFlags({}, res).finalOk, true);
  assert.equal(gradeFlags({final_ok: false, slip_only: true}, res).slipOnly, true);
  assert.equal(gradeFlags({final_ok: true, slip_only: true}, res).slipOnly, false, 'no slip when the final answer is right');
  for (const sch of [GRADE_RESPONSE, MARK_RESPONSE]) for (const f of ['final_ok', 'slip_only']) { assert.equal(sch.properties[f].type, 'boolean'); assert.ok(sch.required.includes(f)); }
  for (const pol of [gradePolicy('ko'), markPolicy('en')]) assert.match(pol, /"final_ok"[\s\S]*"slip_only"/);
});

test('a slip-only grading rates S = 0.85 and shows as partial; a clean pass rates 1', async () => {
  const slip = () => ({transcript: '$v=\\sqrt{2gh}=9.0$', legible: true, final_ok: false, slip_only: true,
    items: [{id: 'a', got: 3, note: 'ok'}, {id: 'b', got: 3, note: 'ok'}, {id: 'c', got: 2, note: 'arithmetic slip'}], feedback: 'Check the arithmetic.'});
  const {route, db} = setup({vision: slip});
  const g = await route('/api/learn/grade', 'POST', body({item: {unit: 'mechanics/kinematics', step: 1.5}}), me);
  assert.equal(g.fraction, 0.8);assert.equal(g.s, 0.85);assert.equal(g.verdict, 'slip');assert.equal(g.band, 'partial');
  assert.equal(g.rating.s, 0.85);
  assert.deepEqual({...db.prepare('SELECT final_ok,slip_only,s,band FROM practice_graded').get()}, {final_ok: 0, slip_only: 1, s: 0.85, band: 'partial'});
  assert.equal(db.prepare("SELECT result FROM practice_attempts").get().result, 'right', 'a slip keeps the method: counted right');
  const pass = setup({vision: () => ({...slip(), final_ok: true, slip_only: false})});
  const g2 = await pass.route('/api/learn/grade', 'POST', body({item: {unit: 'mechanics/kinematics', step: 1.5}}), me);
  assert.equal(g2.s, 1);assert.equal(g2.band, 'pass');
});

test('a list problem graded as a competition problem moves the 기출 레이팅 once, from the level start; an appeal replays it', async () => {
  const PS = (await import('../practice/problemset.json', {with: {type: 'json'}})).default;
  const {psStart} = await import('./src/problemset.js');
  const id = PS.items.find(r => r[1] === 'ipho')[0];
  const ok = () => ({transcript: 'work', legible: true, final_ok: true, slip_only: false, items: [{id: 'a', got: 3, note: ''}, {id: 'b', got: 3, note: ''}, {id: 'c', got: 4, note: ''}], feedback: 'Good.'});
  const {route, db} = setup({vision: ok});
  const g = await route('/api/learn/grade', 'POST', {...body({item: {id, source: 'contest', unit: 'mechanics/*', step: 8}}), level: 'L3'}, me);
  assert.equal(g.problemset.counted, true);assert.equal(g.problemset.start, psStart('L3'));assert.equal(g.problemset.s, 1);
  assert.ok(g.problemset.rating > psStart('L3'));
  const ev = db.prepare('SELECT * FROM ps_events').get();
  assert.equal(ev.source, 'graded');assert.equal(ev.graded_id, g.attempt_id);
  /* graded again: recorded, nothing moves */
  const g2 = await route('/api/learn/grade', 'POST', {...body({item: {id, source: 'contest', unit: 'mechanics/*', step: 8}}), level: 'L3'}, me);
  assert.equal(g2.problemset.counted, false);assert.equal(g2.problemset.rating, g.problemset.rating);
  /* an appeal down to 3/10: the list rating takes the difference */
  const a = await route('/api/learn/grade/appeal', 'POST', {attempt_id: g.attempt_id}, me);
  const c = await route(`/api/learn/grade/appeals/${a.id}`, 'PATCH', {status: 'changed', score: 3}, staff);
  assert.equal(c.s, 0.3);assert.equal(c.problemset.changed, true);assert.ok(c.problemset.delta < 0);
  assert.ok(db.prepare('SELECT rating FROM ps_users WHERE user_id=7').get().rating < g.problemset.rating);
  /* the same problem as a track item (not 'contest') does not touch the list */
  const other = setup({vision: ok});
  const g3 = await other.route('/api/learn/grade', 'POST', body({item: {id, source: 'track', unit: 'mechanics/kinematics', step: 3}}), me);
  assert.equal(g3.problemset, undefined);
});
