const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
const root=path.join(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const dir='tools/problemset/codex/recalibration';
const manifest=JSON.parse(read(dir+'/manifest.json'));
const steps=manifest.steps.map(s=>({name:s.name,...JSON.parse(read(dir+'/'+s.file))}));
const ratings=JSON.parse(read('tools/problemset/ratings.json')).items;
const info=new Map();
for(const f of fs.readdirSync(path.join(root,'tools/problemset/codex/batches')).filter(f=>/^batch-\d+\.jsonl$/.test(f)))
  for(const l of read('tools/problemset/codex/batches/'+f).split('\n').filter(Boolean)){const x=JSON.parse(l);info.set(x.id,{contest:x.contest,year:parseInt(x.year,10),batch:parseInt(f.slice(6),10)});}

test('the recalibration files pass import.mjs --check',()=>{
  execFileSync('node',[path.join(root,'tools/problemset/codex/import.mjs'),'--check'],{cwd:root,stdio:'pipe'});
});

test('manifest steps have unique names and files',()=>{
  assert.ok(manifest.steps.length>=1);
  assert.equal(new Set(manifest.steps.map(s=>s.name)).size,manifest.steps.length);
  for(const s of steps)for(const o of s.offsets||[])assert.equal(Math.abs(o.add%100),0,s.name+' '+o.contest);
});

test('ratings.json holds the Codex median moved by every step (import.mjs was rerun)',()=>{
  let moved=0;
  for(const [id,it] of Object.entries(ratings)){
    const base=it.base??it.rating,c=info.get(id)||{};let r=base;
    for(const s of steps){
      if(!(c.batch<=s.max_batch))continue;
      let t=r;const o=(s.offsets||[]).find(o=>o.contest===c.contest&&(!o.years||(c.year>=o.years[0]&&c.year<=o.years[1])));
      if(o)t+=o.add;if(s.set&&s.set[id]!=null)t=s.set[id];
      r=Math.min(3500,Math.max(800,Math.round(t/100)*100));
    }
    assert.equal(it.rating,r,id);assert.ok(it.rating%100===0&&it.rating>=800&&it.rating<=3500,id);
    if(it.base!=null){moved++;assert.notEqual(it.base,it.rating,id);}
  }
  assert.ok(moved>0);
});

test('the scale keeps the contest order the recalibration found',()=>{
  const med=c=>{const a=Object.entries(ratings).filter(([id])=>{const x=info.get(id);return x&&c(x);}).map(([,v])=>v.rating).sort((a,b)=>a-b);return a[Math.floor((a.length-1)/2)];};
  const iphoNew=med(x=>x.contest==='ipho'&&x.year>=2007),iphoOld=med(x=>x.contest==='ipho'&&x.year<=1989);
  assert.ok(med(x=>x.contest==='cpho')>iphoNew,'CPhO final above recent IPhO');
  assert.ok(med(x=>x.contest==='physcup')>iphoNew,'Physics Cup above recent IPhO');
  assert.ok(iphoOld<iphoNew,'old IPhO below recent IPhO');
  assert.ok(med(x=>x.contest==='cphoprelim')<med(x=>x.contest==='cphosemi')&&med(x=>x.contest==='cphosemi')<med(x=>x.contest==='cpho'),'CPhO rounds in order');
});
