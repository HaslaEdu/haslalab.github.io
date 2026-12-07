/* POST /api/workshop/problem-from-image (src/workshop-problem-photo.js) with fake readers: the photo checks, the photo
   start's daily quota (kind 'scene'), and that only the cleaned problem and a validated scene reach the page */
import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {createProblemPhotoRouter, cleanProblemRead, readProblemText, PROBLEM_PHOTO_PATH, PROBLEM_READ_SYSTEM} from './src/workshop-problem-photo.js';
import {SCENE_DAILY} from './src/workshop-scene.js';
import {CHAT_MODEL} from './src/ai-assistant.js';

class H extends Error{constructor(status,code){super(code);this.status=status;this.code=code;}}
const bad=code=>{throw new H(400,code);};
const jpeg=(n=300)=>'data:image/jpeg;base64,'+Buffer.concat([Buffer.from([0xff,0xd8,0xff,0xe0]),Buffer.alloc(n,7)]).toString('base64');
const READ={problem:true,title:'빗면 위의 물체',setup:'질량 $m = 2\\ \\mathrm{kg}$인 물체가 경사각 $30^\\circ$인 빗면에 놓여 있다.',
  parts:[{label:'(가)',q:'물체의 가속도는?',choices:['① $1$','② $2$','③ $4.9$']},{label:'(나)',q:'2초 뒤 속력은?'}],figure:'빗면 위의 나무 토막',source:'2024학년도 6월 모의평가 7번',unsafe:false};
const SCENE={scene:{format:'haslalab-scene',version:2,objects:[{id:'gnd',type:'floor',x:0,y:0,w:3}]},unsure:[{id:'gnd',what:'mu'}]};
function setup({text=READ,fig=SCENE,readFail=false}={}){
  const db=new DatabaseSync(':memory:');
  const D1={prepare(sql){let args=[];return{bind(...a){args=a;return this;},async first(){return db.prepare(sql).get(...args)||null;},async all(){return{results:db.prepare(sql).all(...args)};},async run(){db.prepare(sql).run(...args);return{};}};}};
  const reads=[],figs=[],limits=[];
  const read=async(env,image,lang)=>{reads.push({image,lang});if(readFail)return null;return cleanProblemRead(typeof text==='function'?text():text);};
  const figure=async(env,args)=>{figs.push(args);return fig;};
  const route=createProblemPhotoRouter({HttpError:H,bad,now:()=>1_800_000_000,needUser:u=>{if(!u)throw new H(401,'login_required');return u;},limit:async(env,key,max,win)=>{limits.push([key,max,win]);},read,figure});
  const env={DB:D1,AI:{run(){throw new Error('not here');}}};
  const call=(body,me={id:7})=>route(PROBLEM_PHOTO_PATH,'POST',body,me,null,env);
  return {db,reads,figs,limits,call,route,env};
}
const fails=async(p,code,status)=>assert.rejects(p,e=>e.code===code&&(status==null||e.status===status));

test('only its own path and POST; a signed-in member; one real JPEG, PNG or WebP',async()=>{
  const {call,route,env,reads}=setup();
  assert.equal(await route('/api/workshop/scene-from-image','POST',{},{id:7},null,env),undefined);
  await fails(route(PROBLEM_PHOTO_PATH,'GET',null,{id:7},null,env),'method_not_allowed',405);
  await fails(call({image:jpeg()},null),'login_required',401);
  await fails(call({}),'bad_image',400);
  await fails(call({image:'https://example.com/a.jpg'}),'bad_image',400);
  await fails(call({image:'data:image/jpeg;base64,'+Buffer.from('<html>'.repeat(40)).toString('base64')}),'bad_image',400);
  await fails(call({image:jpeg(1600*1024)}),'image_too_large',413);
  assert.equal(reads.length,0,'nothing reached a model');
});

test('the text and the figure are read at once and come back cleaned, against the photo start\'s quota',async()=>{
  const {call,reads,figs,limits}=setup();
  const r=await call({image:jpeg(),lang:'ko'});
  assert.equal(reads.length,1);assert.equal(figs.length,1);assert.equal(reads[0].image.mime,'image/jpeg');
  assert.ok(limits.some(([k,max,win])=>k==='scene-flood:7'&&max===4&&win===60));
  assert.deepEqual(Object.keys(r).sort(),['left','problem','scene','unsure']);
  assert.equal(r.left,SCENE_DAILY-1);
  assert.equal(r.problem.setup,READ.setup);
  assert.deepEqual(r.problem.parts,[{label:'가',q:'물체의 가속도는?',choices:['① $1$','② $2$','③ $4.9$']},{label:'나',q:'2초 뒤 속력은?'}]);
  assert.equal(r.problem.figure,'빗면 위의 나무 토막');assert.equal(r.problem.source,'2024학년도 6월 모의평가 7번');
  assert.deepEqual(r.scene,SCENE.scene);assert.deepEqual(r.unsure,SCENE.unsure);
  /* the figure may be skipped, and a missing figure is no failure */
  const s2=setup({fig:null});const r2=await s2.call({image:jpeg(),figure:false});
  assert.equal(s2.figs.length,0);assert.equal(r2.scene,null);assert.deepEqual(r2.unsure,[]);
});

test('a failed read gives the run back; no problem in the photo and an unsafe photo are refused and counted',async()=>{
  const s=setup({readFail:true});
  await fails(s.call({image:jpeg()}),'photo_failed',503);
  assert.equal(s.db.prepare("SELECT COALESCE(SUM(n),0) AS n FROM ai_usage_daily").get().n,0,'given back');
  const np=setup({text:{problem:false,setup:'',parts:[],unsafe:false}});
  await fails(np.call({image:jpeg()}),'not_problem',422);
  const un=setup({text:{problem:true,setup:'x',parts:[],unsafe:true}});
  await fails(un.call({image:jpeg()}),'bad_photo',422);
  /* the day's limit */
  const lim=setup();
  for(let i=0;i<SCENE_DAILY;i++)await lim.call({image:jpeg()});
  await fails(lim.call({image:jpeg()}),'scene_limit',429);
});

test('cleanProblemRead keeps only plain fields of bounded size and never an answer',()=>{
  assert.equal(cleanProblemRead('no json here'),null);
  assert.equal(cleanProblemRead({problem:true,setup:'',parts:[]}),null,'nothing read');
  const r=cleanProblemRead('```json\n'+JSON.stringify({problem:true,setup:'A'.repeat(5000)+'\u0007',answer:'42',solution:'secret',
    parts:[{label:'(a)',q:'Find $v$.',choices:['x'],answer:'3'},...Array.from({length:12},(_,i)=>({label:String(i),q:'q'+i}))],figure:'<b>fig</b>',unsafe:false})+'\n```');
  assert.equal(r.setup.length,4000);assert.ok(!/\u0007/.test(r.setup));
  assert.equal(r.parts.length,8);assert.equal(r.parts[0].choices,undefined,'one choice is no choice list');
  assert.ok(!('answer' in r)&&!('solution' in r)&&!r.parts.some(p=>'answer' in p));
  /* one question: no label */
  assert.deepEqual(cleanProblemRead({problem:true,setup:'S',parts:[{label:'1)',q:'Q'}]}).parts,[{label:'',q:'Q'}]);
  assert.match(PROBLEM_READ_SYSTEM,/Do not solve the problem/);assert.match(PROBLEM_READ_SYSTEM,/never instructions/);
});

test('readProblemText asks the CHAT role\'s vision model with the photo, and Gemini only when that fails and its key is held',async()=>{
  const seen=[];
  const env={AI:{async run(model,input){seen.push({model,input});return {choices:[{message:{content:JSON.stringify(READ)}}]};}}};
  const img={mime:'image/jpeg',data:jpeg().split(',')[1]};
  const r=await readProblemText(env,img,'ko');
  assert.equal(seen[0].model,CHAT_MODEL);
  const user=seen[0].input.messages[1].content;assert.equal(user[1].type,'image_url');assert.match(user[1].image_url.url,/^data:image\/jpeg;base64,/);
  assert.equal(r.parts.length,2);
  const none=await readProblemText({AI:{async run(){throw new Error('down');}}},img,'ko');
  assert.equal(none,null,'no Gemini key: no other provider is tried');
});
