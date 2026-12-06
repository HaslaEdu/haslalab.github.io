/* today's problems by format: the counts are kept by the settings (browser and server alike), each format is filled
   from the problems that can be shown that way, a competition problem only as written, and a short format is said */
const test=require('node:test'),assert=require('node:assert/strict');
const H=require('../practice-tools.js');
test('the mix is cleaned the same way in the browser and on the server',async()=>{
  const S=await import('../community/src/practice-rating.js');
  for(const v of [{mix:{mc:5,short:3,written:2}},{mix:{mc:-1,short:99,written:'2'}},{mix:{mc:0,short:0,written:0}},{mix:[1,2]},{}]){
    assert.deepEqual(H.cleanDailyPrefs(v),S.cleanDailyPrefs(v),JSON.stringify(v));}
  assert.deepEqual(H.cleanDailyPrefs({mix:{mc:-1,short:99,written:'2'}}).mix,{mc:0,short:20,written:2});
  assert.equal(H.cleanDailyPrefs({mix:{mc:0,short:0,written:0}}).mix,null,'nothing asked: no mix');
});
test('each format is filled from the problems that can be shown that way',()=>{
  const pool=[];for(let i=0;i<30;i++)pool.push({id:'p'+i,u:['mechanics/a','em/b','waves/c'][i%3],s:3,lv:'L1',kind:i<6?'contest':'exam',typeable:i%2===0});
  const fmt=i=>i.kind==='contest'?'written':i.typeable?'short':'mc';
  const can=(i,f)=>f==='written'?true:i.kind==='contest'?false:f==='mc'?true:f==='short'?i.typeable:false;
  const r=H.dailyPlan(pool,{prefs:{mix:{mc:4,short:3,written:2}},fmt,can,seed:'x'});
  assert.equal(r.items.length,9);
  const by=f=>r.items.filter(i=>i.dfmt===f);
  assert.equal(by('mc').length,4);assert.equal(by('short').length,3);assert.equal(by('written').length,2);
  for(const i of r.items)assert.ok(can(i,i.dfmt),i.id+' '+i.dfmt);
  assert.deepEqual(r.items.map(i=>i.dfmt),['mc','mc','mc','mc','short','short','short','written','written'],'easier formats first');
  assert.deepEqual(r.notes,[]);
  /* only competition problems: multiple choice cannot be filled, so the set is filled as written and that is said */
  const only=pool.filter(i=>i.kind==='contest'),r2=H.dailyPlan(only,{prefs:{mix:{mc:3,written:1}},fmt,can,seed:'x'});
  assert.equal(r2.items.length,4);assert.ok(r2.items.every(i=>i.dfmt==='written'));assert.ok(r2.notes.includes('mix'));
});
test('the practice page shows the set by format',()=>{
  const src=require('fs').readFileSync(require('path').join(__dirname,'../practice.js'),'utf8');
  assert.match(src,/can:canFmt/);assert.match(src,/function asWritten/);assert.match(src,/id="dm_\$\{f\}"/);
  assert.match(src,/dL_mix:'형식별 문제 수'/);
});
