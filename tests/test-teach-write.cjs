/* The Workshop's problem writer (teach-write.js): drafts kept as a list, the five steps, sub-parts, the checklist that
   gates publishing, the problem it hands to the paper and the Showcase (and the server's own check of it), the answer
   preview's verdicts (math-input.js verdict), and the agent API. Run in a vm with a stand-in box, no DOM library. */
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const plain=x=>JSON.parse(JSON.stringify(x));

function load(store={}){
  const context={console,JSON,Math,Date,Promise,Number,String,Array,Object,Map,Set,WeakMap,Error,
    setTimeout:f=>{f();return 0;},clearTimeout(){},confirm:()=>true,alert(){},
    localStorage:{getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=String(v);},removeItem:k=>{delete store[k];}}};
  context.window=context;vm.createContext(context);
  vm.runInContext(read('math-input.js'),context,{filename:'math-input.js'});
  vm.runInContext(read('teach-write.js'),context,{filename:'teach-write.js'});
  return {W:context.HL_TEACH_WRITE,M:context.HL_MATH,store,context};
}
/* a stand-in for the panel: keeps the markup and the listeners, finds nothing */
function fakeBox(){
  const on={};
  return {innerHTML:'',dataset:{},on,querySelector:()=>null,querySelectorAll:()=>[],contains:()=>true,
    addEventListener(t,f){(on[t]||=[]).push(f);},
    click(dataset,at={}){const b={dataset,tagName:'BUTTON',closest:s=>s==='[data-act]'?b:s==='[data-pi]'&&at.pi!=null?{dataset:{pi:String(at.pi)}}:s==='[data-si]'&&at.si!=null?{dataset:{si:String(at.si)}}:null};
      for(const f of on.click||[])f({target:b,preventDefault(){}});}};
}
function mounted(opts={}){
  const env=load(opts.store),box=fakeBox(),calls={paper:[],share:[],cloud:[]};
  env.W.mount(box,{ko:!!opts.ko,esc,LX:s=>s,M:env.M,textHtml:t=>'<p>'+esc(t)+'</p>',typeset(){},edit:opts.edit,
    addToPaper:(own,key)=>{calls.paper.push({own,key});return key||'own:new';},saveToStorage(){},
    shareOne:(own,say,o)=>{calls.share.push({own,o});o.onShared(41);},
    cloud:opts.cloud||{on:()=>false}});
  return {...env,box,calls};
}
const FULL={title:'Falling ball',setup:'A ball of mass $m$ is dropped from height $h$.',
  parts:[{q:'How fast does it land?',kind:'expr',answer:'sqrt(2*g*h)',conds:'h>0'},
    {q:'Timing',subs:[{q:'How long does it fall from 10 m?',kind:'num',answer:'1.43',unit:'s',tol:2},{q:'Which graph?',kind:'mc',choices:['a line','a parabola'],correct:1}]}],
  sol:'Energy: $mgh=\\tfrac12 mv^2$.',hints:['Use energy.'],rating:1450,topic:'mechanics',rights:true};

test('the writer opens on the list of drafts; a new problem opens the five steps, Back returns to the list',()=>{
  const {box,store}=mounted();
  assert.match(box.innerHTML,/My problem drafts/);assert.match(box.innerHTML,/data-act="new"/);assert.match(box.innerHTML,/No drafts yet/);
  box.click({act:'new'});
  for(const s of ['Question','Answer','Worked solution','Details','Review'])assert.ok(box.innerHTML.includes(`<span class="tw-sl">${s}</span>`),s);
  assert.match(box.innerHTML,/Back to drafts/);assert.match(box.innerHTML,/id="twStatus"/);
  assert.match(box.innerHTML,/Main setup \(optional\)/);assert.match(box.innerHTML,/data-act="fig-editor"/);assert.match(box.innerHTML,/accept="image\/png,image\/jpeg,image\/webp,image\/gif"/);
  const saved=JSON.parse(store.hlTeachWriteDrafts);assert.equal(saved.items.length,1);assert.equal(saved.open,saved.items[0].id);
  box.click({act:'back'});assert.match(box.innerHTML,/Untitled problem/);assert.match(box.innerHTML,/data-act="dup"/);
  assert.equal(JSON.parse(store.hlTeachWriteDrafts).open,null);
});

test('the one draft from before the list becomes the first draft of the list',()=>{
  const store={hlTeachWrite:JSON.stringify({key:'own:k1',own:{q:'Find $v$.',sol:'',parts:[{q:'',answer:'3',unit:'m/s',tol:1,pts:3}],level:'hard',source:{kind:'own',text:''}}})};
  const {W,box}=mounted({store});
  assert.equal(store.hlTeachWrite,undefined);
  const saved=JSON.parse(store.hlTeachWriteDrafts).items;assert.equal(saved.length,1);assert.equal(saved[0].paperKey,'own:k1');
  assert.equal(saved[0].draft.setup,'Find $v$.');assert.equal(saved[0].draft.parts[0].answer,'3');assert.equal(saved[0].draft.rating,1600,'a level becomes its starting rating');
  assert.match(box.innerHTML,/In the paper/);assert.equal(W.autoTitle(saved[0].draft),'Find v');
});

test('every step draws, and moving between steps keeps the draft',()=>{
  const {W,box}=mounted();
  box.click({act:'new'});W.agent.apply(FULL);
  box.click({act:'step',step:'1'});
  assert.match(box.innerHTML,/Answer preview \(only you see this\)/);assert.match(box.innerHTML,/<h3>\(a\)<\/h3>/);assert.match(box.innerHTML,/<h3>b\(i\)<\/h3>/);assert.match(box.innerHTML,/<h3>b\(ii\)<\/h3>/);
  assert.match(box.innerHTML,/Graded as/);assert.match(box.innerHTML,/<code>g<\/code> <code>h<\/code>/,'the symbols of the answer are listed');
  assert.match(box.innerHTML,/role="radiogroup"/);assert.match(box.innerHTML,/Number and unit/);assert.match(box.innerHTML,/Multiple choice/);
  box.click({act:'step',step:'2'});assert.match(box.innerHTML,/Worked solution \(required\)/);assert.match(box.innerHTML,/Hint 1/);
  box.click({act:'step',step:'3'});assert.match(box.innerHTML,/Difficulty/);assert.match(box.innerHTML,/<span class="tw-band" data-band>Intermediate<\/span>/);
  assert.match(box.innerHTML,/value="mechanics" selected/);assert.match(box.innerHTML,/data-f="rights" checked/);
  box.click({act:'step',step:'4'});
  assert.match(box.innerHTML,/Everything is filled in/);assert.match(box.innerHTML,/What solvers will see/);assert.match(box.innerHTML,/Check answer/);
  assert.match(box.innerHTML,/<span class="tw-tag">Community<\/span>/);assert.doesNotMatch(box.innerHTML,/data-act="publish" disabled/);
  assert.equal(W.agent.describe().title,'Falling ball');
});

test('parts and sub-parts: only lettered parts take sub-parts; removing a part removes its sub-parts; an answer moves to the first sub-part',()=>{
  const {W,box}=mounted();
  box.click({act:'new'});
  assert.doesNotMatch(box.innerHTML,/data-act="add-sub"/,'a single unlettered part has no sub-parts');
  W.agent.apply({parts:[{q:'one',answer:'2'},{q:'two',answer:'3'}]});
  assert.match(box.innerHTML,/<b>\(a\)<\/b>/);assert.match(box.innerHTML,/\+ Sub-part a\(i\)/);
  const leaves=d=>plain(W.leaves(d)).map(l=>l.label);
  const d=W.agent.describe();assert.deepEqual(leaves(d),['a','b']);
  W.agent.apply({parts:[{q:'one',subs:[{answer:'1'},{answer:'2',label:'x'}]},{q:'two',answer:'3'}]});
  assert.deepEqual(leaves(W.agent.describe()),['a(i)','a(x)','b']);
  assert.ok(W.agent.apply({parts:[{q:'p',subs:[{q:'s',subs:[{}]}]}]}).some(p=>p.code==='nested_subs'),'a sub-part has no sub-parts');
  W.agent.apply({parts:[{q:'one',kind:'num',answer:'4',unit:'m'},{q:'two',subs:[{answer:'1'},{answer:'2'}]}]});
  box.click({act:'add-sub'},{pi:0});
  let p=W.agent.describe().parts[0];assert.equal(p.answer,'');assert.deepEqual([p.subs[0].answer,p.subs[0].unit],['4','m'],'the part\'s answer moved to a(i)');
  box.click({act:'del-part'},{pi:1});
  assert.equal(W.agent.describe().parts.length,1,'(b) and both of its sub-parts are gone');
  box.click({act:'del-sub'},{pi:0,si:0});assert.equal(W.agent.describe().parts[0].subs.length,0);
});

test('the checklist names what is missing, step by step, and blocks publishing until it is empty',()=>{
  const {W,M}=load();
  const codes=d=>plain(W.check(W.normalize(d),M)).map(x=>x.code+':'+x.step);
  assert.deepEqual(codes({}),['question:question','title:question','answer:answer','solution:solution','rating:details','topic:details','rights:details']);
  const fig={src:'data:image/png;base64,iVBORw0KGgo=',w:100,h:80};
  assert.ok(codes({...FULL,fig}).includes('alt:question'),'a picture needs alt text');
  assert.ok(!codes({...FULL,fig:{...fig,alt:'a ball above the floor'}}).includes('alt:question'));
  assert.ok(codes({...FULL,source:{kind:'cited',text:''}}).includes('source:details'),'adapted from needs a name');
  assert.ok(codes({...FULL,parts:[{q:'x',kind:'num',answer:'2*g'}]}).includes('answer:answer'),'a number answer with a symbol');
  assert.ok(codes({...FULL,parts:[{q:'x',kind:'mc',choices:['only one','']}]}).includes('answer:answer'),'two filled choices');
  assert.ok(codes({...FULL,parts:[{q:'x',kind:'expr',answer:'m g',conds:'m >> 0'}]}).includes('conds:question'));
  assert.deepEqual(codes(FULL),[]);
  assert.equal(W.bandOf(0)[2],'Novice');assert.equal(W.bandOf(1450)[2],'Intermediate');assert.equal(W.bandOf(2450)[2],'Olympiad');assert.equal(W.bandOf(4000)[2],'Beyond olympiad');
  assert.equal(W.levelOf(1000),'easy');assert.equal(W.levelOf(2600),'olympiad');
});

test('the problem it hands over: flattened parts with labels, and the server keeps it, checks it again and refuses an incomplete one',async()=>{
  const {W}=load();
  const own=plain(W.toOwn(W.normalize(FULL),{community:true}));
  assert.equal(own.title,'Falling ball');assert.equal(own.q,FULL.setup);assert.equal(own.community,true);assert.equal(own.level,'hard');
  assert.deepEqual(own.parts.map(p=>p.label),['a','b(i)','b(ii)']);assert.equal(own.parts[1].lead,'Timing');
  assert.equal(own.parts[0].conds,'h>0');assert.equal(own.parts[1].unit,'s');assert.equal(own.parts[1].tol,2);
  assert.deepEqual([own.parts[2].kind,own.parts[2].correct,own.parts[2].answer],['mc',1,'a parabola']);
  /* back in the writer, a(i)… go under their part again */
  const back=plain(W.fromOwn(own));assert.equal(back.parts.length,2);assert.equal(back.parts[1].subs.length,2);assert.equal(back.parts[1].q,'Timing');assert.equal(back.rating,1450);
  const {cleanSet,communityProblems,cleanPart}=await import('../community/src/workshop-share.js');
  const set=cleanSet({items:[{key:'own:1',pts:5,own}]});
  assert.ok(set&&set.items[0].own.community);assert.deepEqual(communityProblems(set.items[0].own),[]);
  assert.deepEqual(set.items[0].own.hints,['Use energy.']);assert.equal(set.items[0].own.rating,1450);assert.equal(set.items[0].own.topic,'mechanics');
  const half=cleanSet({items:[{key:'own:1',own:{...own,sol:'',rights:false}}]});
  assert.deepEqual(communityProblems(half.items[0].own),['solution','rights']);
  assert.equal(cleanPart({answer:'1',kind:'mc',choices:['x']}),null,'a choice part needs two choices and a right one');
  assert.equal(cleanSet({items:[{key:'own:1',own:{...own,rating:5000}}]}),null,'a rating is 0–4000');
});

test('the answer preview gives the solver\'s verdicts: correct, close, sign, power of ten, symbol with a guess, brackets, undecided, unreadable',()=>{
  const {W,M}=load();
  const v=(p,x)=>plain(W.verdictFor(W.normalize({parts:[p]}).parts[0],x,M));
  const num={kind:'num',answer:'9.8',unit:'m/s^2'},ex={kind:'expr',answer:'sqrt(2*g*h)'};
  assert.equal(v(num,'9.8').state,'correct');assert.equal(v(num,'9.75').state,'correct','within 1%');assert.equal(v(num,'9.5').state,'close');
  assert.equal(v(num,'-9.8').state,'sign');assert.equal(v(num,'98').state,'units');assert.equal(v(num,'(').state,'form');
  assert.equal(v(ex,'sqrt(2 h g)').state,'correct');assert.equal(v(ex,'-sqrt(2gh)').state,'sign');
  const sym=v(ex,'sqrt(2 g H)');assert.equal(sym.state,'vars');assert.deepEqual(sym.meant,{H:'h'});
  assert.match(W.verdictText(sym,false,M),/Did you mean h for H\?/);
  const amb=v({kind:'expr',answer:'1/(2*m)'},'1/2m');assert.equal(amb.state,'ambiguous');assert.equal(amb.suggest,'1 / (2 m)');
  assert.match(W.verdictText(amb,false,M),/Add brackets/);
  assert.equal(v({kind:'expr',answer:'sqrt(-x)'},'sqrt(-x)').state,'undecided');
  assert.equal(v({kind:'expr',answer:'-m',conds:'m<0'},'sqrt(m^2)').state,'correct','conditions on symbols decide where formulas are compared');
  assert.equal(v({kind:'mc',choices:['a','b'],correct:1},'1').state,'correct');assert.equal(v({kind:'mc',choices:['a','b'],correct:1},'0').state,'wrong');
  for(const k of ['ambiguous','undecided'])assert.ok(M.STATES[k],k);
});

test('publishing re-checks, sends the community problem and remembers where it went; the paper gets the same problem',()=>{
  const {W,box,calls}=mounted();
  box.click({act:'new'});W.agent.apply({...FULL,rights:false});
  box.click({act:'step',step:'4'});assert.match(box.innerHTML,/data-act="publish" disabled/);
  box.click({act:'publish'});assert.equal(calls.share.length,0,'nothing is sent while something is missing');
  W.agent.apply({rights:true});box.click({act:'publish'});
  assert.equal(calls.share.length,1);assert.equal(calls.share[0].own.community,true);assert.equal(calls.share[0].o.topic,'mechanics');assert.equal(calls.share[0].o.title,'Falling ball');
  box.click({act:'step',step:'4'});assert.match(box.innerHTML,/Update it in the Showcase/);
  box.click({act:'paper'});assert.equal(calls.paper.length,1);assert.equal(calls.paper[0].own.parts.length,3);assert.equal(calls.paper[0].own.community,undefined);
  box.click({act:'back'});assert.match(box.innerHTML,/Published/);assert.match(box.innerHTML,/In the paper/);
});

test('signed in, a draft is also saved to the account and drafts only in the account are listed',async()=>{
  const puts=[];
  const cloud={on:()=>true,list:async()=>[{id:'f1',name:'Old one.json',folder:'Problem drafts',updated_at:1},{id:'f2',name:'paper.json',folder:'Papers'}],
    get:async()=>({format:'haslalab-problem',draft:FULL}),put:async f=>{puts.push(f);return{id:'f9',updated_at:2};}};
  const {box,store}=mounted({cloud});
  await new Promise(r=>setImmediate(r));
  assert.match(box.innerHTML,/Drafts only in your account/);assert.match(box.innerHTML,/Old one/);assert.doesNotMatch(box.innerHTML,/paper/);
  box.click({act:'new'});await new Promise(r=>setImmediate(r));
  assert.ok(puts.length>=1);assert.equal(puts.at(-1).folder,'Problem drafts');assert.equal(puts.at(-1).data.format,'haslalab-problem');assert.ok(puts.at(-1).data.draft&&puts.at(-1).data.item.own);
  assert.equal(JSON.parse(store.hlTeachWriteDrafts).items[0].cloud.id,'f9');
  box.click({act:'back'});box.click({act:'open-cloud',file:'f1'});await new Promise(r=>setImmediate(r));
  assert.match(box.innerHTML,/Back to drafts/);assert.equal(JSON.parse(store.hlTeachWriteDrafts).items[0].draft.title,'Falling ball');
});

test('the agent API: describe gives plain JSON, apply merges, saves and returns what is still missing',()=>{
  const {W,store}=load();
  assert.equal(W.agent.describe(),null);
  let probs=plain(W.agent.apply({setup:'A cart of mass $M$ rolls.',parts:[{q:'Speed?',kind:'expr',answer:'v_0'}],colour:'red',rating:9000}));
  assert.ok(probs.some(p=>p.code==='unknown_field'&&p.where==='colour'));assert.ok(probs.some(p=>p.code==='bad_rating'));
  assert.ok(probs.some(p=>p.code==='solution'&&p.step==='solution'));
  const d=W.agent.describe();assert.equal(d.title,'A cart of mass M rolls');assert.equal(d.parts[0].answer,'v_0');assert.equal(d.rating,null);
  assert.ok(JSON.parse(store.hlTeachWriteDrafts).items.length===1);
  probs=plain(W.agent.apply({sol:'Momentum.',rating:900,topic:'mechanics',rights:true,source:{kind:'own'}}));
  assert.deepEqual(probs,[]);assert.equal(W.agent.describe().setup,'A cart of mass $M$ rolls.','merged, not replaced');
  W.agent.apply({setup:'New'},{merge:false});assert.equal(W.agent.describe().sol,'','merge:false starts over');
  assert.match(read('teach-write.js'),/window\.HL_TEACH_WRITE\.agent = \{describe\(\), apply\(draft/,'the shape is documented at the top');
});

test('teach.html loads the writer\'s style sheet, the catalogue stamps it, and teach.js gives the writer the account store',()=>{
  const html=read('teach.html');assert.match(html,/href="teach-write\.css\?v=/);assert.match(read('tools/build-site-catalogue.cjs'),/'teach-write\.css'/);
  const js=read('teach.js');assert.match(js,/cloud:\{on:\(\)=>!!token\(\)/);assert.match(js,/kind:'problem'/);
  const css=read('teach-write.css');assert.match(css,/@media\(max-width:600px\)/);assert.match(css,/:root\[data-theme=dark\]/);assert.match(css,/var\(--surface\)/);
});

test('agent.add opens the first new draft and lists the others; snapshot and restore take the list and the open draft back',()=>{
  const {W,store}=load();
  W.agent.apply({setup:'Original problem.',parts:[{kind:'num',answer:'2',unit:'m'}]});
  const snap=plain(W.agent.snapshot());assert.equal(snap.ids.length,1);assert.equal(snap.draft.setup,'Original problem.');
  const ids=W.agent.add([W.fromOwn({q:'Variant one.',answer:'3',unit:'m'}),W.fromOwn({q:'Variant two.',choices:['a','b','c'],correct:1})]);
  assert.equal(ids.length,2);
  const s=JSON.parse(store.hlTeachWriteDrafts);assert.equal(s.items.length,3);assert.equal(s.open,ids[0],'the first is opened');
  assert.equal(W.agent.describe().setup,'Variant one.');
  assert.equal(s.items.find(x=>x.id===ids[1]).draft.parts[0].kind,'mc');
  W.agent.restore(snap);
  const back=JSON.parse(store.hlTeachWriteDrafts);assert.equal(back.items.length,1,'the drafts added since are gone');assert.equal(W.agent.describe().setup,'Original problem.');
  assert.equal(typeof W.readImage,'function');assert.equal(W.guessKind('9.8'),'num');assert.equal(W.guessKind('2*sqrt(g*h)'),'expr');
});

test('문제 제작 is one writer: no tabs and no class button; problems come in from the bank, storage or a photo, and the AI chat makes similar or new ones',()=>{
  const js=read('teach.js');
  assert.doesNotMatch(js,/data-class|tabClass|PROBLEM_TABS|paintVary|paintTpl|paintAi\b|role="tablist">\$\{tabs/,'the old tabs are gone');
  assert.match(js,/id="imLoad"/);assert.match(js,/id="imPhoto"/);assert.match(js,/'\/api\/workshop\/problem-from-image'/);
  assert.match(js,/'hl-ai-open'/);assert.match(read('ai-chat.js'),/addEventListener\('hl-ai-open'/);
  assert.match(js,/비슷한 문제나 새 문제는 하늘 AI에게 말하면 바로 만들어 넣어 줍니다\./);
  /* the chat's two makers, behind the work mode's actions, with the endpoints the tabs used */
  assert.match(js,/'\/api\/learn\/variants'/);assert.match(js,/'\/api\/workshop\/ai\/problem'/);
  assert.match(js,/a\.type==='make_similar'/);assert.match(js,/a\.type==='generate_problem'/);
  /* a figure goes to the figure editor once through sessionStorage */
  assert.match(js,/sessionStorage\.setItem\('hlDrawOpenScene'/);assert.match(read('draw.js'),/sessionStorage\.getItem\('hlDrawOpenScene'/);
  const css=read('teach.css');assert.match(css,/\.imbar\{/);assert.match(css,/dialog\.imdlg\{/);
});
