'use strict';
/* workshop-agent.js: the registry the Workshop makers sign into for the AI chat's work mode, and the check every action
   of the model passes before a maker sees it; the makers and the chat are wired to it */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),vm=require('vm');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
/* loaded as the browser loads it: a classic script that sets window.HL_WORKSHOP_AGENT */
const J=v=>JSON.parse(JSON.stringify(v));   /* values from the script's own realm, compared as plain data */
function fresh(){const win={};vm.runInNewContext(read('workshop-agent.js'),{self:win,window:win});return win.HL_WORKSHOP_AGENT;}

test('every action is checked against its schema: unknown actions and fields, wrong types, ranges, required fields',()=>{
  const A=fresh();
  assert.equal(A.validate('problem',{type:'set_part',part:1,answer:'2*sqrt(g*L)',unit:'m/s',tol:2}).length,0);
  assert.match(A.validate('problem',{type:'rm_rf'})[0],/unknown action "rm_rf"/);
  assert.match(A.validate('problem',{type:'set_part'})[0],/part is required/);
  assert.match(A.validate('problem',{type:'set_part',part:8})[0],/between 0 and 7/);
  assert.match(A.validate('problem',{type:'set_part',part:1.5})[0],/whole number/);
  assert.match(A.validate('problem',{type:'set_text',q:7})[0],/q must be a string/);
  assert.match(A.validate('problem',{type:'set_text',q:'x'.repeat(4001)})[0],/longer than 4000/);
  assert.match(A.validate('problem',{type:'set_text',html:'<script>'})[0],/html is not a field/);
  assert.match(A.validate('problem',{type:'set_text',level:'impossible'})[0],/one of easy, medium, hard, olympiad/);
  assert.match(A.validate('paper',{type:'add_problems',keys:Array(13).fill('ap1:1')})[0],/more than 12/);
  assert.match(A.validate('paper',{type:'set_options',two:'yes'})[0],/true or false/);
  assert.match(A.validate('sim',{type:'set_code',code:'print(1)',language:'js'})[0],/one of python, c/);
  assert.match(A.validate('figure',{type:'add_objects',objects:[{id:'B1',type:'block'},'x']})[0],/objects\[1\] must be an object/);
  assert.equal(A.validate('figure',{type:'update_object',id:'B1',fields:{mass:2,anything:'the editor checks it'}}).length,0);
  assert.match(A.validate('nope',{type:'x'})[0],/unknown maker/);
  assert.match(A.validate('sim',null)[0],/an action is an object/);
  /* the problem makers behind the writer, asked from the chat */
  assert.equal(A.validate('problem',{type:'make_similar',count:3,mode:'numbers',level:'same',format:'mc'}).length,0);
  assert.match(A.validate('problem',{type:'make_similar',count:6})[0],/between 1 and 5/);
  assert.match(A.validate('problem',{type:'make_similar',mode:'anything'})[0],/one of numbers, context, new/);
  assert.equal(A.validate('problem',{type:'generate_problem',prompt:'운동량 보존 문제',level:'hard',count:1,format:'short',with_figure:true}).length,0);
  assert.match(A.validate('problem',{type:'generate_problem'})[0],/prompt is required/);
  assert.match(A.validate('problem',{type:'generate_problem',prompt:'x'.repeat(1501)})[0],/longer than 1500/);
  assert.match(A.validate('problem',{type:'generate_problem',prompt:'x',model:'gpt'})[0],/model is not a field/);
  assert.equal(A.validate('problem',{type:'set_part',part:0,kind:'mc',choices:['a','b','c'],correct:2}).length,0);
  assert.match(A.validate('problem',{type:'set_text',topic:'chemistry'})[0],/one of mechanics/);
});

test('the current maker is the latest active one; a refused action never reaches it; results are cut to size',async()=>{
  const A=fresh();assert.equal(A.current(),null);
  let tab='write';const applied=[];
  A.register('paper',{active:()=>tab!=='write',describe:()=>({items:[]}),apply:a=>{applied.push(a.type);return {ok:1};}});
  const offProblem=A.register('problem',{active:()=>tab==='write',describe:()=>({draft:{q:'x'.repeat(30000)}}),snapshot:()=>({q:'before'}),
    restore:s=>{applied.push('restore:'+s.q);},apply:a=>{applied.push(a.type);if(a.type==='check')throw new Error('boom');if(a.type==='remove_part')return {error:'a problem keeps at least one part'};return {big:'y'.repeat(9000)};}});
  let cur=A.current();assert.equal(cur.kind,'problem');
  assert.ok(cur.actions.some(x=>x.type==='set_figure'&&x.params.required.includes('objects')));
  assert.equal(cur.describe().truncated,true,'a long state is cut');
  const refused=await cur.run({type:'set_part',part:'a'});
  assert.equal(refused.ok,false);assert.match(refused.error,/^refused: part must be a number/);
  assert.deepEqual(applied,[],'nothing applied');
  const big=await cur.run({type:'set_text',q:'x'});assert.equal(big.ok,true);assert.equal(big.result.truncated,true);
  assert.deepEqual(J(await cur.run({type:'check'})),{type:'check',ok:false,error:'boom'});
  assert.deepEqual(J(await cur.run({type:'remove_part',part:0})),{type:'remove_part',ok:false,error:'a problem keeps at least one part'});
  const snap=cur.snapshot();await cur.restore(snap);assert.ok(applied.includes('restore:before'));
  tab='paper';cur=A.current();assert.equal(cur.kind,'paper');
  assert.equal((await cur.run({type:'set_text',q:'x'})).ok,false,'a problem action is not a paper action');
  assert.equal((await cur.run({type:'set_info',title:'Quiz'})).ok,true);
  offProblem();tab='write';assert.equal(A.current(),null,'nothing active');
  assert.throws(()=>A.register('essay',{describe(){},apply(){}}),/unknown kind/);
  assert.throws(()=>A.register('sim',{}),/describe\(\) and apply\(\)/);
});

test('the makers register, their pages load the registry first, and the chat talks to /api/ai/agent',()=>{
  for(const [page,maker] of [['teach.html','teach.js'],['create.html','workshop-compute.js'],['draw.html','draw.js']]){
    const html=read(page),a=html.indexOf('src="workshop-agent.js?v='),b=html.indexOf(`src="${maker}?v=`);
    assert.ok(a>0&&b>a,`${page} loads workshop-agent.js before ${maker}`);
  }
  assert.match(read('teach.js'),/AG\.register\('problem',[\s\S]*AG\.register\('paper',/);
  assert.match(read('workshop-compute.js'),/HL_WORKSHOP_AGENT\?\.register\('sim',/);
  assert.match(read('draw.js'),/HL_WORKSHOP_AGENT\?\.register\('figure',/);
  const chat=read('ai-chat.js');
  assert.match(chat,/\/api\/ai\/agent/);
  assert.match(chat,/const WORK_ROUNDS = 6/);
  assert.match(chat,/#\\\/workshop\\\/\(\?:make\|draw\|create\)/,'on by default on the makers');
  /* the sim maker's code only runs through its own sandboxed launcher */
  const sim=read('workshop-compute.js').split("register('sim'")[1].split('}) || (() => {});')[0];
  assert.doesNotMatch(sim,/\beval\(|new Function|import\(/);assert.match(sim,/await run\(\{fromAI: true\}\)/);
});

/* the simulation maker's registration: code and language in, a run through its own sandboxed runtime frame read back */
test('the simulation maker sets the code, runs it in its runtime frame and reports the error, and undoes',async t=>{
  const {createRequire}=require('node:module');
  const {JSDOM}=createRequire(path.join(__dirname,'../community/package.json'))('jsdom');
  const dom=new JSDOM('<!doctype html><main></main>',{url:'https://haslalab.org/create.html?view=compute',runScripts:'outside-only'});
  t.after(()=>dom.window.close());
  const w=dom.window,root=w.document.querySelector('main');
  w.HL_WORKSHOP_PROJECTS={client:()=>({}),panelHandle:()=>'',panelTab:()=>'',protectDraft:()=>()=>{},showGuide(){},bindPanels:()=>({reveal(){}}),
    providerSelect:()=>w.document.createElement('select'),library:()=>({heading:{focus(){}}})};
  w.eval(read('workshop-agent.js'));w.eval(read('workshop-compute.js'));
  const studio=w.HL_WORKSHOP_COMPUTE.open({root,apiBase:'https://worker.test',token:()=>'t',height(){},lang:'ko',esc:x=>x,api:async()=>({})},{});
  const cur=w.HL_WORKSHOP_AGENT.current();assert.equal(cur.kind,'sim');
  const before=cur.snapshot();
  const set=await cur.run({type:'set_code',code:'print(1/0)\n',language:'python'});
  assert.equal(set.ok,true);assert.equal(root.querySelector('#cpCode').value,'print(1/0)\n');assert.equal(cur.describe().code,'print(1/0)\n');
  assert.equal((await cur.run({type:'set_title',title:'감쇠 진자'})).ok,true);assert.equal(root.querySelector('#cpTitle').value,'감쇠 진자');
  /* the runtime frame answers as workshop-runtime.html does: ready, then done with the program's error */
  const ran=cur.run({type:'run'});
  const frame=root.querySelector('.compute-runtime-frame');assert.ok(frame,'the sandboxed runtime frame');assert.equal(frame.getAttribute('sandbox'),'allow-scripts');
  const say=data=>w.dispatchEvent(new w.MessageEvent('message',{data,origin:'null',source:frame.contentWindow}));
  say({phase:'ready'});say({phase:'running'});say({phase:'done',stage:'program',stdout:'',stderr:'',error:'ZeroDivisionError: division by zero',plots:[]});
  const r=await ran;
  assert.equal(r.ok,true);assert.equal(r.result.status,'error');assert.match(r.result.failure,/ZeroDivisionError/);
  assert.match(cur.describe().last_run.error,/ZeroDivisionError/,'the next round sees the error');
  await cur.restore(before);assert.equal(root.querySelector('#cpCode').value,before.sources.python);assert.equal(root.querySelector('#cpTitle').value,'');
  studio.stop();assert.equal(w.HL_WORKSHOP_AGENT.current(),null,'closing the maker signs it out');
});

/* the chat's work mode end to end in a page: on a maker page it opens in work mode, sends the maker's state, applies the
   actions one by one (✓/✗ per step), sends the results back, stops when the AI is done, and undoes the whole run */
test('work mode runs the rounds, shows each step and undoes the run',async t=>{
  const {createRequire}=require('node:module');
  const {JSDOM}=createRequire(path.join(__dirname,'../community/package.json'))('jsdom');
  const dom=new JSDOM('<!doctype html><html lang="ko"><head></head><body></body></html>',{url:'https://haslalab.org/#/workshop/create',runScripts:'outside-only'});
  t.after(()=>dom.window.close());
  const w=dom.window;w.matchMedia=()=>({matches:false});w.localStorage.setItem('hlCmTok','tok');
  w.eval(read('workshop-agent.js'));
  const sim={language:'python',code:'',runs:0};const restored=[];
  w.HL_WORKSHOP_AGENT.register('sim',{describe:()=>({...sim}),snapshot:()=>({...sim}),restore:s=>{restored.push(s);Object.assign(sim,s);},
    apply:async a=>{if(a.type==='set_code'){sim.code=a.code;return {lines:1};}if(a.type==='run'){sim.runs++;return sim.code.includes('1/0')?{status:'error',failure:'ZeroDivisionError: division by zero'}:{status:'finished',stdout:'T = 2.0'};}return {error:'no'};}});
  const replies=[
    {say:'감쇠 진자를 만들어 볼게!',actions:[{type:'set_code',code:'print(1/0)'},{type:'run'},{type:'eval',code:'alert(1)'}],done:false},
    {say:'오류를 고쳤어.',actions:[{type:'set_code',code:'print("T = 2.0")'},{type:'run'}],done:false},
    {say:'다 됐어!',actions:[],done:true}];
  const sent=[];
  w.fetch=async(url,init)=>{sent.push({url:String(url),body:JSON.parse(init.body)});const data=replies.shift();return {ok:true,status:200,headers:{get:()=>'application/json'},json:async()=>data};};
  w.eval(read('ai-chat.js'));
  const doc=w.document,flush=async(n=20)=>{for(let i=0;i<n;i++)await new Promise(r=>setImmediate(r));};
  doc.querySelector('.hlai-btn').click();
  const sw=doc.querySelector('[data-a=work]');
  assert.equal(sw.hidden,false);assert.equal(sw.getAttribute('aria-pressed'),'true','on by default on a maker page');
  const ta=doc.querySelector('.hlai-f textarea');ta.value='감쇠가 있는 진자 시뮬레이션 만들어 줘';
  doc.querySelector('.hlai-f').dispatchEvent(new w.Event('submit',{cancelable:true}));
  await flush(60);
  assert.equal(sent.length,3);
  assert.ok(sent.every(x=>x.url.endsWith('/api/ai/agent')&&x.body.kind==='sim'));
  assert.equal(sent[0].body.round,0);assert.equal(sent[0].body.steps.length,0);
  const back=sent[1].body.steps[0].results;
  assert.equal(back[1].result.status,'error');assert.equal(back[2].ok,false);assert.match(back[2].error,/unknown action "eval"/);
  assert.equal(sent[2].body.state.code,'print("T = 2.0")','the state is read again each round');
  const steps=[...doc.querySelectorAll('.hlai-steps li')].map(li=>li.className+' '+li.firstChild.textContent);
  assert.deepEqual(steps,['ok ✓ 코드를 썼어','bad ✗ 실행했는데 오류가 났어','bad ✗ eval','ok ✓ 코드를 썼어','ok ✓ 실행했어']);
  assert.match(doc.querySelector('.hlai-log').textContent,/다 됐어!/);
  const undo=[...doc.querySelectorAll('.hlai-wact button')].find(b=>b.textContent==='되돌리기');
  assert.ok(undo,'an undo button');undo.click();await flush();
  assert.equal(restored.length,1);assert.equal(sim.code,'','back to how it was');
  assert.match(doc.querySelector('.hlai-log').textContent,/처음 상태로 되돌렸어/);
  /* off the Workshop (no maker in the page) the switch goes away and the chat is the normal chat */
  w.HL_WORKSHOP_AGENT.current=()=>null;w.location.hash='#/learn';w.dispatchEvent(new w.HashChangeEvent('hashchange'));
  assert.equal(sw.hidden,true);
});
