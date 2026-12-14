const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process');
const T=require('../practice-tools.js'),P=require('../learn-path.js');
const root=path.join(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const sets=JSON.parse(read('practice/class-sets.json'));
/* practice.js rTierOf: Bronze below 1200, then 300 points a tier, Ruby from 2400 */
const tierOf=r=>{r=Math.round(r)||0;return ['b','s','g','p','d','r'][r<1200?0:Math.min(5,Math.floor((r-1200)/300)+1)];};

test('CLASS sets: six classes, one per rating tier, twenty problems each, rated inside their tier',()=>{
  assert.deepEqual(sets.classes.map(c=>c.n),[1,2,3,4,5,6]);
  assert.deepEqual(sets.classes.map(c=>c.tier),['b','s','g','p','d','r']);
  const all=new Set();
  for(const c of sets.classes){
    assert.equal(c.items.length,sets.n,'CLASS '+c.n);assert.equal(sets.n,20);
    for(const [id,field,group,r] of c.items){
      assert.ok(!all.has(id),id);all.add(id);
      assert.equal(tierOf(r),c.tier,id+' '+r);
      assert.ok(P.RATING_AREAS.some(a=>a.key===field),field);
      assert.ok(['ours','exam','paper','book'].includes(group),group);
    }
    const rs=c.items.map(x=>x[3]);assert.deepEqual(rs,[...rs].sort((a,b)=>a-b),'easiest first');
  }
});

test('CLASS sets: each class spreads over the fields and mixes the sources; no problem a learner may keep back',()=>{
  for(const c of sets.classes){
    const fields=new Set(c.items.map(x=>x[1])),groups=c.items.reduce((m,x)=>(m[x[2]]=(m[x[2]]||0)+1,m),{});
    assert.ok(fields.size>=9,`CLASS ${c.n}: ${fields.size} fields`);
    for(const f of ['mechanics','em','thermal','optics','quantum','relativity'])assert.ok(fields.has(f),`CLASS ${c.n} lacks ${f}`);
    assert.ok(Math.max(...[...fields].map(f=>c.items.filter(x=>x[1]===f).length))<=3,`CLASS ${c.n}: one field takes too many`);
    assert.ok(Object.keys(groups).length>=3,`CLASS ${c.n}: ${JSON.stringify(groups)}`);
    assert.ok(Math.max(...Object.values(groups))<=14,`CLASS ${c.n}: one source takes too many`);
    for(const [id,,group] of c.items)if(group==='paper')assert.ok(!T.KEEP_CONTESTS.includes(id.split('-')[0]),id);
  }
  assert.ok(sets.classes.some(c=>c.items.some(x=>x[1]==='experiment')),'the experiment field is covered where it has problems');
  for(const f of ['fluids','solid','astro'])assert.ok(sets.classes.filter(c=>c.items.some(x=>x[1]===f)).length>=5,f);
});

test('CLASS sets: every problem is in the rated list, shows as text and has a solution',()=>{
  const ps=JSON.parse(read('practice/problemset.json')),links=JSON.parse(read('practice/archive-links.json')).links,text=JSON.parse(read('practice/paper-text/index.json'));
  const papers=new Set(ps.items.map(x=>x[0])),books=new Set(JSON.parse(read('practice/book-index.json')).items.map(x=>'bank:'+x[0]));
  const graded=new Map();
  for(const f of fs.readdirSync(path.join(root,'practice/data')))for(const i of JSON.parse(read('practice/data/'+f)).items)graded.set(i.id,{text:(i.b||[]).some(b=>b.p),sol:!!i.sol});
  for(const f of fs.readdirSync(path.join(root,'practice/track')))for(const i of JSON.parse(read('practice/track/'+f)).items)graded.set(i.id,{text:!!i.q,sol:!!i.sol});
  for(const c of sets.classes)for(const [id,,group] of c.items){
    if(group==='paper'){assert.ok(papers.has(id),id);const L=links[id],m=id.match(/^(.*)-Q([0-9A-Za-z.]+)$/);
      assert.ok(L&&(L[1]||L[4]),id+' has a solution');assert.ok(m?text[m[1]]?.includes(m[2]):text[id],id+' shows as text');}
    else if(group==='book')assert.ok(books.has(id),id);
    else{const g=graded.get(id);assert.ok(g&&g.text&&g.sol,id);}
  }
});

test('CLASS sets: the file is what tools/problemset/class-sets.mjs writes (the choice is reproducible)',()=>{
  const out=execFileSync(process.execPath,[path.join(root,'tools/problemset/class-sets.mjs'),'--check'],{encoding:'utf8'});
  assert.match(out,/class sets ok/);
});

test('CLASS progress: solved problems and past papers marked solved count; a full class earns its badge',()=>{
  const c={n:2,tier:'s',items:[['a','em','ours',1300],['b','em','paper',1350],['c','optics','book',1400]]};
  assert.deepEqual(T.classIds(c),['a','b','c']);
  assert.deepEqual(T.classProgress(c,{},{}),{n:0,total:3,complete:false,left:['a','b','c']});
  assert.deepEqual(T.classRun(c,{},{}),['a','b','c'],'start: the whole class in order');
  let p=T.classProgress(c,{a:'em/*'},{b:0});
  assert.equal(p.n,1);assert.deepEqual(p.left,['b','c'],'a paper marked missed is not solved');
  assert.deepEqual(T.classRun(c,{a:'em/*'},{b:0}),['b','c'],'continue: only the unsolved ones');
  p=T.classProgress(c,{a:'em/*',c:'optics/*'},{b:1});
  assert.equal(p.complete,true);assert.equal(p.n,3);
  assert.deepEqual(T.classRun(c,{a:1,c:1},{b:1}),['a','b','c'],'a complete class runs again in full');
  assert.deepEqual(T.classesEarned({classes:[c,{n:3,tier:'g',items:[['d']]}]},{a:1,c:1},{b:1}),[2]);
  assert.deepEqual(T.classesEarned(null,{},{}),[]);assert.deepEqual(T.classesEarned({classes:[{n:1,items:[]}]},{},{}),[],'an empty class earns nothing');
  assert.equal(T.classProgress(null,null,null).total,0);
  /* the real file: nothing solved, nothing earned; everything solved, all six */
  assert.deepEqual(T.classesEarned(sets,{},{}),[]);
  const everything=Object.fromEntries(sets.classes.flatMap(x=>x.items.map(i=>[i[0],i[1]])));
  assert.deepEqual(T.classesEarned(sets,everything,{}),[1,2,3,4,5,6]);
});

test('the page draws the CLASS cards on the rated list, its badges in the stats, in Korean and English, and loads current files',()=>{
  const js=read('practice.js'),html=read('practice.html'),css=read('practice.css');
  assert.match(js,/fetch\('practice\/class-sets\.json'\)/);
  assert.match(js,/\$\{cxRow\(\)\}/);assert.match(js,/\$\{cxStat\(\)\}/);
  assert.match(js,/runSet\(\{items:run,label:tr\('cxName'\)/);
  for(const k of ['cxTitle','cxIntro','cxName','cxStart','cxContinue','cxAgain','cxDone','cxSolved','cxEarned']){
    const n=(js.match(new RegExp('[,{]'+k+':\'','g'))||[]).length;assert.equal(n,2,k+' in copy.ko and copy.en');}
  assert.match(css,/\.cxrow\{/);assert.match(css,/@media\(max-width:520px\)\{\.cxrow\{grid-template-columns:repeat\(2/);
  const digest=f=>crypto.createHash('sha256').update(read(f)).digest('hex').slice(0,12);
  for(const f of ['practice.js','practice-tools.js','practice.css'])assert.ok(html.includes(f+'?v='+digest(f)),f+' version stamp');
});
