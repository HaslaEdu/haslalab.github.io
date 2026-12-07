/* The class page's live meeting (link flow and the Google Calendar / Zoom API flow, src/class-live.js), 귓속말 with the
   teacher or club leader, and the invite permission (src/learn-services.js, src/workshop-groups.js), against an
   in-memory SQLite behind a D1-shaped wrapper. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {createLearnRouter} from './src/learn-services.js';
import {createWorkshopStorageRouter} from './src/workshop-storage.js';
import {meetApis, meetRedirect, meetReturn, GOOGLE_EVENTS_SCOPE} from './src/class-live.js';

class H extends Error{constructor(status,code){super(code);this.status=status;this.code=code;}}
const bad=code=>{throw new H(400,code);};
const fails=async(p,code,status)=>assert.rejects(p,e=>{assert.equal(e.code,code);if(status!=null)assert.equal(e.status,status);return true;});

function setup({env:extra={},fetchImpl=null}={}){
  const db=new DatabaseSync(':memory:');
  const D1={async batch(s){for(const x of s)await x.run();},prepare(sql){let args=[];return{bind(...a){args=a;return this;},async first(){return db.prepare(sql).get(...args)||null;},
    async all(){return{results:db.prepare(sql).all(...args)};},async run(){const r=db.prepare(sql).run(...args);return{meta:{changes:r.changes,last_row_id:Number(r.lastInsertRowid)}};}};}};
  let t=1_800_000_000;
  const windows=new Map();
  const limit=async(env,key,max,win)=>{const w=windows.get(key);if(!w||t-w.start>=win){windows.set(key,{start:t,n:1});return;}if(w.n>=max)throw new H(429,'rate_limited');w.n++;};
  const needUser=u=>{if(!u)throw new H(401,'login_required');return u;};
  db.exec(`CREATE TABLE users (id INTEGER PRIMARY KEY, nickname TEXT, avatar TEXT, deleted INTEGER NOT NULL DEFAULT 0);
    INSERT INTO users(id,nickname) VALUES (7,'박선생'),(8,'민지'),(9,'서준'),(10,'하은'),(12,'외부인');`);
  const env={DB:D1,ALLOWED_ORIGINS:'https://haslalab.org',...extra};
  const learn=createLearnRouter({HttpError:H,bad,now:()=>t,needUser,limit,clientIp:()=>'1.2.3.4',fetchImpl});
  const storage=createWorkshopStorageRouter({HttpError:H,bad,now:()=>t,needUser,limit});
  const call=(p,m,body,me)=>learn(p.split('?')[0],m,body,me,new Request('https://api.test'+p,{method:m}),env);
  const store=(p,m,body,me)=>storage(p,m,body,me,new Request('https://x.test'+p,{method:m}),env);
  return {db,env,call,store,tick:s=>{t+=s;},now:()=>t};
}
const [teacher,minji,seojun,haeun,outsider]=[7,8,9,10,12].map(id=>({id}));
async function klass(s){
  const c=await s.call('/api/learn/classes','POST',{name:'물리 동아리'},teacher);
  for(const m of [minji,seojun,haeun])await s.call('/api/learn/classes/join','POST',{code:c.code},m);
  return c;
}

test('지금 회의 시작: a pasted Meet or Zoom link becomes the live meeting, posted to the stream with its join button',async()=>{
  const s=setup(),c=await klass(s),L=`/api/learn/classes/${c.id}/live`;
  await fails(s.call(L,'POST',{url:'https://meet.google.com/abc-defg-hij'},minji),'not_teacher',403);
  await fails(s.call(L,'POST',{url:'https://evil.example/meet'},teacher),'bad_meeting_url');
  await fails(s.call(L,'POST',{url:'https://meet.google.com/abc-defg-hij',minutes:5},teacher),'bad_minutes');
  const live=await s.call(L,'POST',{url:'https://meet.google.com/abc-defg-hij',title:'질문 시간'},teacher);
  assert.equal(live.provider,'meet');assert.equal(live.minutes,60);assert.equal(live.starts_at,s.now());
  const st=await s.call(`/api/learn/classes/${c.id}/stream`,'GET',null,minji);
  assert.deepEqual(st.live.map(m=>[m.title,m.url]),[['질문 시간','https://meet.google.com/abc-defg-hij']]);
  assert.equal(st.posts[0].body,'질문 시간');assert.equal(st.posts[0].meeting.url,'https://meet.google.com/abc-defg-hij');
  assert.ok(!('meet_api' in st),'members do not see the teacher\'s API switches');
  /* it is a meeting like the scheduled ones: in the meetings tab and today's list */
  assert.equal((await s.call(`/api/learn/classes/${c.id}/meetings`,'GET',null,minji)).meetings[0].url,'https://meet.google.com/abc-defg-hij');
  assert.equal((await s.call(`/api/learn/meetings?from=${s.now()-60}&to=${s.now()+3600}`,'GET',null,seojun)).meetings.length,1);
  await fails(s.call(`/api/learn/classes/${c.id}/stream`,'GET',null,outsider),'not_member',403);
  /* a Zoom link too; the teacher ends a meeting and it leaves the live list */
  const z=await s.call(L,'POST',{url:'https://us02web.zoom.us/j/123456789?pwd=x',minutes:30},teacher);
  assert.equal(z.provider,'zoom');assert.equal(z.title,'물리 동아리','the class name when no title is given');
  s.tick(600);
  await s.call(L+'/end','POST',{meeting_id:live.meeting_id},teacher);
  const after=await s.call(`/api/learn/classes/${c.id}/stream`,'GET',null,minji);
  assert.deepEqual(after.live.map(m=>m.provider),['zoom']);
  assert.equal(after.posts.find(p=>p.meeting?.id===live.meeting_id).meeting.minutes,10);
});

test('the API flow is off until the owner configures it, and then makes the meeting through Google Calendar or Zoom',async()=>{
  assert.deepEqual(meetApis({}),{google:false,zoom:false});
  assert.deepEqual(meetApis({GOOGLE_CLIENT_ID:'g',GOOGLE_CLIENT_SECRET:'s'}),{google:false,zoom:false},'the sign-in client alone does not turn Meet on');
  assert.deepEqual(meetApis({GOOGLE_CLIENT_ID:'g',GOOGLE_CLIENT_SECRET:'s',CLASS_MEET_GOOGLE:'1',ZOOM_CLIENT_ID:'z',ZOOM_CLIENT_SECRET:'zs'}),{google:true,zoom:true});
  assert.equal(meetRedirect({},'zoom'),'https://haslalab-community.haslalab.workers.dev/api/learn/meet/callback/zoom');
  assert.equal(meetRedirect({CLASS_MEET_ORIGIN:'https://api.haslalab.org'},'google'),'https://api.haslalab.org/api/learn/meet/callback/google');
  assert.equal(meetReturn({ALLOWED_ORIGINS:'https://haslalab.org'},'https://evil.example/'),null);
  const off=setup(),oc=await klass(off);
  await fails(off.call(`/api/learn/classes/${oc.id}/live/start`,'POST',{provider:'google',return:'https://haslalab.org/'},teacher),'meet_api_off',503);
  assert.equal((await off.call(`/api/learn/classes/${oc.id}/stream`,'GET',null,teacher)).meet_api.google,false);

  const seen=[];
  const fetchImpl=async(url,init={})=>{
    seen.push([String(url),init.method||'GET',String(init.body||''),init.headers?.Authorization||'']);
    if(String(url).startsWith('https://oauth2.googleapis.com/token'))return Response.json({access_token:'gtok',scope:'openid '+GOOGLE_EVENTS_SCOPE,expires_in:3600});
    if(String(url).startsWith('https://www.googleapis.com/calendar/v3/calendars/primary/events'))return Response.json({id:'ev1',hangoutLink:'https://meet.google.com/xyz-abcd-efg'});
    if(String(url).startsWith('https://zoom.us/oauth/token'))return Response.json({access_token:'ztok',refresh_token:'zref'});
    if(String(url)==='https://api.zoom.us/v2/users/me/meetings')return Response.json({join_url:'https://us05web.zoom.us/j/987?pwd=k',start_url:'https://us05web.zoom.us/s/987?zak=host'});
    return new Response('',{status:200});
  };
  const s=setup({env:{GOOGLE_CLIENT_ID:'gid',GOOGLE_CLIENT_SECRET:'gsecret',CLASS_MEET_GOOGLE:'1',ZOOM_CLIENT_ID:'zid',ZOOM_CLIENT_SECRET:'zsecret'},fetchImpl});
  const c=await klass(s),B=`/api/learn/classes/${c.id}/live`;
  assert.deepEqual((await s.call(`/api/learn/classes/${c.id}/stream`,'GET',null,teacher)).meet_api,{google:true,zoom:true});
  await fails(s.call(B+'/start','POST',{provider:'google',return:'https://haslalab.org/'},minji),'not_teacher',403);
  await fails(s.call(B+'/start','POST',{provider:'google',return:'https://evil.example/'},teacher),'bad_return');
  await fails(s.call(B+'/start','POST',{provider:'teams',return:'https://haslalab.org/'},teacher),'bad_provider');
  const {url}=await s.call(B+'/start','POST',{provider:'google',title:'월요 모임',minutes:45,return:'https://haslalab.org/'},teacher);
  const auth=new URL(url);
  assert.equal(auth.origin+auth.pathname,'https://accounts.google.com/o/oauth2/v2/auth');
  assert.equal(auth.searchParams.get('scope'),GOOGLE_EVENTS_SCOPE);assert.equal(auth.searchParams.get('client_id'),'gid');
  assert.equal(auth.searchParams.get('code_challenge_method'),'S256');
  const state=auth.searchParams.get('state');
  assert.ok(!JSON.stringify(s.db.prepare('SELECT * FROM class_meet_states').all()).includes(state),'only the hash of the state is kept');
  /* Google comes back: the state and code go on to the class page, nothing is made yet */
  const back=await s.call(`/api/learn/meet/callback/google?state=${state}&code=c0de`,'GET',null,null);
  assert.equal(back.status,302);
  const loc=new URL(back.headers.get('location'));
  assert.equal(loc.origin+loc.pathname,'https://haslalab.org/');
  const q=new URLSearchParams(loc.hash.split('?')[1]);
  assert.deepEqual([q.get('class'),q.get('meet'),q.get('mstate'),q.get('mcode')],[String(c.id),'google',state,'c0de']);
  assert.equal(seen.length,0);
  assert.equal((await s.call('/api/learn/meet/callback/google?state=nope-nope-nope-nope-nope&code=x','GET',null,null)).status,400);
  /* only the member who started it can finish, once */
  await fails(s.call(B+'/finish','POST',{provider:'google',state,code:'c0de'},minji),'not_teacher',403);
  const made=await s.call(B+'/finish','POST',{provider:'google',state,code:'c0de'},teacher);
  assert.equal(made.url,'https://meet.google.com/xyz-abcd-efg');assert.equal(made.provider,'meet');assert.equal(made.title,'월요 모임');assert.equal(made.minutes,45);
  const ev=seen.find(x=>x[0].includes('/calendar/v3/'));
  assert.match(ev[0],/conferenceDataVersion=1/);assert.equal(ev[3],'Bearer gtok');
  assert.equal(JSON.parse(ev[2]).conferenceData.createRequest.conferenceSolutionKey.type,'hangoutsMeet');
  assert.match(seen.find(x=>x[0].startsWith('https://oauth2.googleapis.com/token'))[2],/code_verifier=/);
  assert.ok(seen.some(x=>x[0].startsWith('https://oauth2.googleapis.com/revoke')),'the token is revoked at once');
  await fails(s.call(B+'/finish','POST',{provider:'google',state,code:'c0de'},teacher),'meet_state_invalid');
  assert.equal((await s.call(`/api/learn/classes/${c.id}/stream`,'GET',null,haeun)).live[0].url,'https://meet.google.com/xyz-abcd-efg');

  /* Zoom: a scheduled one, the host link to the teacher only, both tokens revoked; a stale state fails */
  const zs=new URL((await s.call(B+'/start','POST',{provider:'zoom',starts_at:s.now()+86400,return:'https://haslalab.org/'},teacher)).url);
  assert.equal(zs.origin+zs.pathname,'https://zoom.us/oauth/authorize');
  assert.equal(zs.searchParams.get('redirect_uri'),'https://haslalab-community.haslalab.workers.dev/api/learn/meet/callback/zoom');
  const zm=await s.call(B+'/finish','POST',{provider:'zoom',state:zs.searchParams.get('state'),code:'zc'},teacher);
  assert.equal(zm.url,'https://us05web.zoom.us/j/987?pwd=k');assert.equal(zm.start_url,'https://us05web.zoom.us/s/987?zak=host');assert.equal(zm.starts_at,s.now()+86400);
  assert.equal(seen.find(x=>x[0]==='https://zoom.us/oauth/token')[3],'Basic '+btoa('zid:zsecret'));
  assert.equal(seen.filter(x=>x[0]==='https://zoom.us/oauth/revoke').length,2);
  const st=await s.call(`/api/learn/classes/${c.id}/stream`,'GET',null,minji);
  assert.ok(!JSON.stringify(st).includes('zak='),'members never get the host link');
  const old=new URL((await s.call(B+'/start','POST',{provider:'zoom',return:'https://haslalab.org/'},teacher)).url).searchParams.get('state');
  s.tick(601);
  await fails(s.call(B+'/finish','POST',{provider:'zoom',state:old,code:'zc'},teacher),'meet_state_invalid');
});

test('귓속말: a member writes to the teacher, the teacher answers; only those two see it, with unread counts',async()=>{
  const s=setup(),c=await klass(s),W=`/api/learn/classes/${c.id}/whispers`;
  await fails(s.call(W,'POST',{body:'안녕하세요'},outsider),'not_member',403);
  await fails(s.call(W,'POST',{body:'  '},minji),'bad_whisper');
  await fails(s.call(W,'POST',{body:'x'.repeat(1001)},minji),'bad_whisper');
  await s.call(W,'POST',{body:'숙제 질문이 있어요'},minji);
  await s.call(W,'POST',{body:'저도요'},seojun);
  await s.call(W,'POST',{body:'2번 문제요'},minji);
  /* the teacher's inbox: a thread per member, unread counts */
  const inbox=await s.call(W,'GET',null,teacher);
  assert.deepEqual(inbox.threads.map(x=>[x.nickname,x.unread,x.last.body]),[['민지',2,'2번 문제요'],['서준',1,'저도요']]);
  assert.equal((await s.call('/api/learn/classes','GET',null,teacher)).teaching[0].whispers,3);
  assert.equal((await s.call(`/api/learn/classes/${c.id}/stream`,'GET',null,teacher)).whispers,3);
  /* opening a thread reads it; the answer goes to that member only */
  const th=await s.call(`${W}/${minji.id}`,'GET',null,teacher);
  assert.deepEqual(th.messages.map(m=>[m.body,m.mine]),[['숙제 질문이 있어요',false],['2번 문제요',false]]);assert.equal(th.with,'민지');
  assert.equal((await s.call(W,'GET',null,teacher)).threads[0].unread,0);
  await s.call(`${W}/${minji.id}`,'POST',{body:'수업 끝나고 봐요'},teacher);
  await fails(s.call(`${W}/${outsider.id}`,'POST',{body:'hi'},teacher),'member_not_found',404);
  await fails(s.call(`${W}/${teacher.id}`,'POST',{body:'hi'},teacher),'bad_whisper');
  assert.equal((await s.call(`/api/learn/classes/${c.id}/stream`,'GET',null,minji)).whispers,1);
  assert.equal((await s.call('/api/learn/classes','GET',null,minji)).joined[0].whispers,1);
  const mine=await s.call(W,'GET',null,minji);
  assert.deepEqual(mine.messages.map(m=>[m.body,m.mine]),[['숙제 질문이 있어요',true],['2번 문제요',true],['수업 끝나고 봐요',false]]);
  assert.equal(mine.with,'박선생');assert.ok(mine.messages[0].read,'the teacher read it');
  assert.equal((await s.call(`/api/learn/classes/${c.id}/stream`,'GET',null,minji)).whispers,0);
  /* another member sees only their own thread, and cannot open someone else's */
  const other=await s.call(W,'GET',null,seojun);
  assert.deepEqual(other.messages.map(m=>m.body),['저도요']);
  await fails(s.call(`${W}/${minji.id}`,'GET',null,seojun),'not_found',404);
  assert.equal((await s.call(W,'GET',null,haeun)).messages.length,0);
  /* a burst is limited like the neighbouring routes */
  for(let i=0;i<10;i++)await s.call(W,"POST",{body:"q"+i},haeun);
  await fails(s.call(W,'POST',{body:'one more'},haeun),'rate_limited',429);
});

test('the invite permission: only the owner and members granted it get the code, the link and the invite codes',async()=>{
  const s=setup(),c=await klass(s),S=`/api/learn/classes/${c.id}/stream`,G='/api/workshop/storage/groups';
  const st=await s.call(S,'GET',null,minji);
  assert.equal(st.code,undefined);assert.equal(st.can_invite,false);
  assert.equal((await s.call('/api/learn/classes','GET',null,minji)).joined[0].code,undefined);
  await fails(s.store(`${G}/${c.id}/invites`,'POST',{expires:'7d',max_uses:10},minji),'forbidden',403);
  assert.ok(!('invites' in await s.store(`${G}/${c.id}`,'GET',null,minji)),'no invite codes listed');
  assert.ok(!('class_code' in (await s.store(`${G}/${c.id}`,'GET',null,minji)).group));
  /* only the owner grants it */
  await fails(s.call(`/api/learn/classes/${c.id}/members/${seojun.id}`,'PATCH',{can_invite:true},minji),'not_teacher',403);
  await fails(s.call(`/api/learn/classes/${c.id}/members/${minji.id}`,'PATCH',{can_invite:'yes'},teacher),'bad_permission');
  await fails(s.call(`/api/learn/classes/${c.id}/members/${outsider.id}`,'PATCH',{can_invite:true},teacher),'member_not_found',404);
  await s.call(`/api/learn/classes/${c.id}/members/${minji.id}`,'PATCH',{can_invite:true},teacher);
  assert.equal((await s.call(`/api/learn/classes/${c.id}`,'GET',null,teacher)).members.find(m=>m.id===minji.id).can_invite,true);
  const granted=await s.call(S,'GET',null,minji);
  assert.equal(granted.code,c.code);assert.equal(granted.can_invite,true);
  assert.equal((await s.call('/api/learn/classes','GET',null,minji)).joined[0].code,c.code);
  const inv=await s.store(`${G}/${c.id}/invites`,'POST',{expires:'7d',max_uses:10},minji);
  assert.match(inv.code,/^[A-Z2-9]{4}-[A-Z2-9]{4}$/);
  assert.equal((await s.store(`${G}/${c.id}`,'GET',null,minji)).group.class_code,c.code);
  assert.equal((await s.call(S,'GET',null,seojun)).code,undefined,'others still do not');
  /* the groups' member list: the owner toggles it there too; an admin gets it, back to member loses it */
  await s.store(`${G}/${c.id}/members/${encodeURIComponent('서준')}`,'PATCH',{can_invite:true},teacher);
  assert.equal((await s.call(S,'GET',null,seojun)).can_invite,true);
  await fails(s.store(`${G}/${c.id}/members/${encodeURIComponent('하은')}`,'PATCH',{can_invite:true},minji),'forbidden',403);
  await s.store(`${G}/${c.id}/members/${encodeURIComponent('하은')}`,'PATCH',{role:'admin'},teacher);
  assert.equal((await s.call(S,'GET',null,haeun)).can_invite,true);
  await s.store(`${G}/${c.id}/members/${encodeURIComponent('하은')}`,'PATCH',{role:'member'},teacher);
  assert.equal((await s.call(S,'GET',null,haeun)).can_invite,false);
  /* taking it back closes the codes route at once; a new class code retires the old one */
  await s.call(`/api/learn/classes/${c.id}/members/${minji.id}`,'PATCH',{can_invite:false},teacher);
  await fails(s.store(`${G}/${c.id}/invites`,'POST',{expires:'1d',max_uses:1},minji),'forbidden',403);
  assert.equal((await s.call(S,'GET',null,minji)).code,undefined);
  await fails(s.call(`/api/learn/classes/${c.id}/code`,'POST',{},minji),'not_teacher',403);
  const {code}=await s.call(`/api/learn/classes/${c.id}/code`,'POST',{},teacher);
  assert.notEqual(code,c.code);
  await fails(s.call('/api/learn/classes/join','POST',{code:c.code},outsider),'class_not_found',404);
  assert.equal((await s.call('/api/learn/classes/join','POST',{code},outsider)).id,c.id);
});
