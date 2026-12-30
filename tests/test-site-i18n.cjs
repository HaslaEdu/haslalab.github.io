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
    assert.match(I.flagSvg(code),/^<img /,code);assert.ok(fs.existsSync(path.join(__dirname,"..","flags","lang",code+".svg")),code);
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
test('the Korean/English-only frames load the translator and get the reader language as tl',()=>{
  for(const f of ['studio.html','create.html','teach.html','draw.html','problem-search.html'])assert.match(fs.readFileSync(path.join(root,f),'utf8'),/src="site-i18n\.js\?v=[0-9a-f]+"/,f);
  const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
  assert.equal((html.match(/if\(uiLang!=="ko"&&uiLang!=="en"\)query\.set\("tl",uiLang\);/g)||[]).length,5);
  assert.match(fs.readFileSync(path.join(root,'site-i18n.js'),'utf8'),/p\.get\('tl'\)/);
});
test('text put together at run time is translated part by part',()=>{
  const src=fs.readFileSync(path.join(root,'site-i18n.js'),'utf8'),from=src.indexOf('  function whole('),to=src.indexOf('  const skipped=');
  assert.ok(from>0&&to>from);
  const dict={'Mechanics':'กลศาสตร์','Question {0}':'คำถาม {0}','Concept note':'โน้ตแนวคิด'};
  const fill=(v,n)=>v.replace(/\{(\d+)\}/g,(m,i)=>n[i]);
  const pieces=Function('dict','tmpl','fill','worth',src.slice(from,to)+';return pieces;')(dict,I.tmpl,fill,I.worth);
  assert.equal(pieces('OPhO 2021 · Mechanics'),'OPhO 2021 · กลศาสตร์');
  assert.equal(pieces('Question E1'),'คำถาม E1');
  assert.equal(pieces('Concept note: Mechanics'),'โน้ตแนวคิด: กลศาสตร์');
  assert.equal(pieces('HaslaLab · MinGyuSong'),null);
});
