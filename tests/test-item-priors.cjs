/* The daily problems' labelled priors (docs/daily-practice/rating-model.md §1-2): the Codex batches cover the daily pool
   exactly, the import checks what comes back, practice/item-priors.json and the Worker's compact copy agree, every value
   is in range, and the spread sets the prior's pseudo-count. Problems without a label keep the step formula. */
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),{execFileSync,spawnSync}=require('node:child_process');
const root=path.join(__dirname,'..');
const {dailyPool,priorR}=require('../tools/problem-bank/daily-pool.cjs');
const T=require('../practice-tools.js');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const pool=dailyPool(),ids=new Set(pool.map(i=>i.id));

test('the daily pool: every problem once, with a step prior in range and a statement to judge',()=>{
  assert.equal(ids.size,pool.length,'ids are unique');
  assert.ok(pool.length>1000,'calculation, track and competition problems: '+pool.length);
  for(const s of ['calc','track:ap1','track:jeem','track:usapho','contest:opho','contest:eupho'])assert.ok(pool.some(i=>i.source===s),s);
  for(const i of pool){assert.ok(i.prior_step>=1&&i.prior_step<=10,i.id);assert.ok(priorR(i)>=1100&&priorR(i)<=2000,i.id);assert.ok(i.text.length>0||i.figures.length,i.id+' has a statement');}
});

test('the batches cover the pool exactly and carry no answers or solutions',()=>{
  const r=spawnSync(process.execPath,[path.join(root,'tools/problem-bank/export-difficulty-batches.mjs'),'--check'],{encoding:'utf8'});
  assert.equal(r.status,0,'batches up to date: '+r.stderr);
  const man=JSON.parse(read('tools/problem-bank/difficulty-batches/manifest.json')),seen=new Set();
  for(const b of man.batches){
    const lines=read(b.file).trim().split('\n').map(JSON.parse);
    assert.equal(lines.length,b.n);assert.ok(b.n<=110,b.name+' about 100');
    for(const o of lines){assert.ok(ids.has(o.id),o.id);assert.ok(!seen.has(o.id),o.id+' once');seen.add(o.id);
      for(const k of ['answer','sol','solution','hints','a'])assert.ok(!(k in o),o.id+' has no '+k);
      assert.ok(['mc','numeric','written'].includes(o.answer_type));}
  }
  assert.equal(seen.size,ids.size,'every daily problem is in a batch');
  const prompt=read('tools/problem-bank/difficulty-batches/CODEX_PROMPT.md');
  for(let s=2;s<=9;s++){const sec=prompt.split('### Step '+s+' ')[1].split(/\n##/)[0];const n=(sec.match(/^- `/gm)||[]).length;assert.ok(n>=6&&n<=10,`step ${s}: ${n} anchors`);}
  for(const k of ['three independent judgments','difficulty-results/<batch>.jsonl','"judgments"','p_median','concept','computation','traps','minutes','fig_unseen'])assert.ok(prompt.includes(k),k);
  /* the scoring the labels must predict: rubric fraction (partial credit) for written work from a photo or drawing,
     correct/incorrect for mc and numeric; the step is where a typical learner scores about half */
  for(const k of ['daily-difficulty-v2','scores about 50 % of the rubric','points awarded / total','partial credit','no typing','photographs','draws it',
    'guessing floor','never more than 0.5','median score fraction','pace clock','"multi_part"'])assert.ok(prompt.includes(k),k);
  assert.doesNotMatch(prompt,/typed as a number|solves it completely|a typed number/,'nothing left from the solve-completely scale');
  const how=read('tools/problem-bank/difficulty-batches/HOWTO.ko.md');
  assert.match(how,/import-difficulty\.mjs/);assert.match(how,/HaslaEdu\/haslalab\.github\.io/);assert.match(how,/`main` 브랜치/);
  assert.match(how,/새 브랜치/);assert.match(how,/PR/);assert.match(how,/넣어줘/);assert.match(how,/main에 직접 커밋하지 마/);
  assert.equal(man.rubric_version,'daily-difficulty-v2');
  assert.match(read('tools/problem-bank/import-difficulty.mjs'),/RUBRIC_VERSION = 'daily-difficulty-v2'/,'export and import agree');
});

test('the import refuses bad lines and merges good ones: median step, spread, pseudo-count',()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'prio-')),a=pool[0],b=pool[1];
  const j=(step,p=0.5)=>({step,p_median:p,sub:{concept:3,computation:2,steps:4,traps:2,minutes:5}});
  const run=()=>spawnSync(process.execPath,[path.join(root,'tools/problem-bank/import-difficulty.mjs'),'--check','--results',dir],{encoding:'utf8'});
  fs.writeFileSync(path.join(dir,'batch-01.jsonl'),JSON.stringify({id:a.id,judgments:[j(4),j(4.5),j(6)],reason:'r',flags:[]})+'\n'+JSON.stringify({id:'not-a-problem',judgments:[j(3)]})+'\n');
  let r=run();assert.equal(r.status,1);assert.match(r.stderr,/unknown id not-a-problem/);
  fs.writeFileSync(path.join(dir,'batch-01.jsonl'),JSON.stringify({id:a.id,judgments:[j(11)]})+'\n'+JSON.stringify({id:a.id,judgments:[j(3)]})+'\n'+JSON.stringify({id:b.id,judgments:[{...j(3),sub:{concept:9}}]})+'\n');
  r=run();assert.equal(r.status,1);assert.match(r.stderr,/step 11 not/);assert.match(r.stderr,/twice in this file/);assert.match(r.stderr,/sub\.concept 9/);
  fs.writeFileSync(path.join(dir,'batch-01.jsonl'),JSON.stringify({id:a.id,judgments:[j(4),j(4.5),j(6)],reason:'r',flags:['fig_unseen']})+'\n');
  fs.writeFileSync(path.join(dir,'batch-01.run2.jsonl'),JSON.stringify({id:b.id,judgments:[j(5)]})+'\n');
  r=run();assert.equal(r.status,0,r.stderr);assert.match(r.stdout,/labelled 2 of /);assert.match(r.stdout,/still on the step formula/);assert.match(r.stdout,/--check: nothing written/);
  fs.rmSync(dir,{recursive:true});
});

test('practice/item-priors.json and the Worker\'s copy agree; every value in range; unlabelled problems use the formula',async()=>{
  const doc=JSON.parse(read('practice/item-priors.json'));
  for(const k of ['version','model','rubric_version','created','items'])assert.ok(k in doc,k);
  const mod=(await import(path.join(root,'community/src/item-priors-data.js'))).default;
  const items=Object.entries(doc.items);
  assert.equal(mod.n,items.length);assert.deepEqual(Object.keys(mod.p).sort(),items.map(([id])=>id).sort(),'the same ids');
  const spreads=[];
  for(const [id,o] of items){
    assert.ok(ids.has(id),id+' is a daily problem');
    assert.ok(o.r>=1100&&o.r<=2000,id+' r');assert.ok(o.step>=1&&o.step<=10,id+' step');
    assert.equal(o.r,Math.max(1100,Math.min(2000,Math.round(1000+100*o.step))),id+' r from step');
    assert.ok(o.spread>=0&&o.spread<=900,id+' spread');assert.ok(o.k>=10&&o.k<=40,id+' k');
    assert.ok(o.p_median>=0.05&&o.p_median<=0.95,id+' p_median');assert.ok(Array.isArray(o.flags));
    for(const k of ['concept','computation','steps','traps','minutes'])assert.ok(Number.isFinite(o.sub[k]),id+' sub.'+k);
    assert.deepEqual(mod.p[id],[o.r,o.k],id+' compact copy');spreads.push(o.spread);
  }
  const s=[...spreads].sort((x,y)=>x-y);
  console.log(`# labelled priors: ${items.length} of ${pool.length}${items.length?`; spread median ${s[s.length>>1]}, max ${s[s.length-1]}`:' (none imported yet: all on the step formula)'}`);
  /* the server's prior and the page's pick */
  const P=await import(path.join(root,'community/src/item-priors.js'));
  const free=pool.find(i=>!doc.items[i.id]);
  if(free)assert.deepEqual(P.serverPrior(free.id,free.prior_step),{prior:priorR(free),shrink:20,src:'step'});
  P.usePriors({v:'t',n:1,p:{x1:[1730,35]}});
  assert.deepEqual(P.serverPrior('x1',3),{prior:1730,shrink:35,src:'label'},'a labelled problem ignores the page\'s step');
  assert.deepEqual(P.serverPrior('x2',3),{prior:1300,shrink:20,src:'step'});
  P.usePriors(null);
  assert.equal(T.pickRating({id:'x1',kind:'track',s:3},{x1:[1500,22]},{x1:{r:1730}}),1500,'calibrated first');
  assert.equal(T.pickRating({id:'x1',kind:'track',s:3},{},{x1:{r:1730}}),1730,'then the label');
  assert.equal(T.pickRating({id:'x1',kind:'track',s:3},{},{}),1300,'then the formula');
});

test('the spread sets the prior\'s pseudo-count: agreeing judgments hold the prior longer',async()=>{
  const S=await import(path.join(root,'community/src/practice-rating.js'));
  assert.equal(S.shrinkOf(0),40);assert.equal(S.shrinkOf(50),40);assert.equal(S.shrinkOf(175),25);assert.equal(S.shrinkOf(300),10);assert.equal(S.shrinkOf(900),10);
  assert.equal(S.shrinkOf(null),20,'no label: the formula prior\'s 20');
  /* with k = 40 the same 20 answers move the rating a third of the way, with k = 10 two thirds */
  assert.equal(S.shrunk(1500,1800,20,40),1600);assert.equal(S.shrunk(1500,1800,20,10),1700);assert.equal(S.shrunk(1500,1800,20),1650);
  const st=S.itemMove({prior:1500,raw:1500,n:0,shrink:40},{p:0.5,s:0,w:1});assert.equal(st.rating,1500.2,'uses the problem\'s own pseudo-count (8/41, not 8/21)');
});

test('the page loads the labelled priors after the server\'s calibrated ratings',()=>{
  const js=read('practice.js');
  assert.match(js,/const itemRating=i=>H\.pickRating\(i,state\.itemR,state\.itemPriors\);/);
  assert.match(js,/fetch\('practice\/item-priors\.json',\{cache:'no-cache'\}\)/,'revalidated: a new import shows at once');
});
