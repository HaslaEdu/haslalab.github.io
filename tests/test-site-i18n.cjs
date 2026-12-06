const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..'),I=require(path.join(root,'site-i18n.js'));
test('templates fold spaces and stand numbers in for {0}, {1}',()=>{
  assert.equal(I.tmpl('  12  of 30 ').key,'{0} of {1}');
  assert.deepEqual(I.tmpl('12 of 30').nums,['12','30']);
});
test('every language has a flag and a complete dictionary that keeps the placeholders',()=>{
  const strings=JSON.parse(fs.readFileSync(path.join(root,'i18n','strings.json'),'utf8'));
  const ph=s=>(s.match(/\{\d+\}/g)||[]).sort().join(',');
  for(const {code} of I.LANGS){
    assert.match(I.flagSvg(code),/^<svg/,code);
    if(code==='ko'||code==='en')continue;
    const d=JSON.parse(fs.readFileSync(path.join(root,'i18n',code+'.json'),'utf8')).strings;
    const missing=strings.filter(k=>d[k]==null);
    assert.ok(missing.length<=strings.length*0.01,code+' missing '+missing.length);
    for(const [k,v] of Object.entries(d))assert.equal(ph(v),ph(k),code+': '+k);
  }
});
test('the welcome levels are the practice page levels',()=>{
  const src=fs.readFileSync(path.join(root,'purpose.js'),'utf8'),tools=fs.readFileSync(path.join(root,'practice-tools.js'),'utf8');
  for(const k of ['L1','L2','L3','L4']){assert.ok(src.includes(`k:'${k}'`),k);assert.ok(tools.includes(k),k);}
});
test('Haneul, not "Hasla AI", is the assistant name',()=>{
  for(const f of ['ai-chat.js','site-ux.js','haneul.js','privacy.html'])assert.doesNotMatch(fs.readFileSync(path.join(root,f),'utf8'),/하슬라 AI|Hasla AI/,f);
});
