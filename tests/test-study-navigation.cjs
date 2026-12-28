const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const read=file=>fs.readFileSync(path.join(root,file),'utf8');

function app(){
  const handlers={};
  const dummy={setAttribute(){},addEventListener(){},style:{},classList:{toggle(){},add(){},remove(){}},querySelectorAll(){return[]},dataset:{}};
  const context={window:{},URL,URLSearchParams,location:{hash:'#/nbpho/2026',search:''},history:{replaceState(){}},
    document:{getElementById(){return dummy},querySelectorAll(){return[]},querySelector(){return null},documentElement:{},body:dummy},
    localStorage:{getItem(){return 'thy'},setItem(){}},addEventListener(name,handler){(handlers[name]??=[]).push(handler)},matchMedia(){return{matches:false}},
    setTimeout(){},clearTimeout(){},requestAnimationFrame(){},cancelAnimationFrame(){},console};
  vm.createContext(context);
  for(const file of ['theory.js','paper-languages.js','contest-exams.js','examdur.js','rupho-selection.js','rupho-archive.js','site-design.js'])vm.runInContext(read(file),context,{filename:file});
  context.HLexam=context.window.HLexam;
  const main=[...read('index.html').matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)].find(m=>m[2].includes('const REL ='))[2];
  vm.runInContext(main.replace(/render\(\);\s*$/,''),context);
  return {context,handlers,run:code=>vm.runInContext(code,context)};
}

function sessionLinks(html){
  return [...html.matchAll(/href="(sim\/exam\.html\?[^\"]+)"/g)].map(m=>new URL(m[1].replaceAll('&amp;','&'),'https://haslalab.org/'));
}

test('learning physics opens the native studio with physics, creation and current language/theme',()=>{
  const a=app();a.context.document.documentElement.dataset={theme:'dark'};a.run("lang='ko'");
  /* the studio is for administrators only: its card shows only to them */
  assert.doesNotMatch(a.run('viewLearnSubject("physics")'),/learn\/physics\/studio/);
  a.run('cm.me={id:1,role:"admin"}');
  assert.match(a.run('viewLearnSubject("physics")'),/href="#\/learn\/physics\/studio"/);
  assert.match(a.run('viewLearnSubject("physics")'),/문제 제작소/);
  a.run('cm.me=null');
  assert.match(a.run('viewLearnSubject("chemistry")'),/learn-pending/);
  for(const language of ['ko','en']){
    a.run(`lang='${language}'`);
    const html=a.run('viewLearnStudio()'),src=/id="learnStudioFrame"[^>]*src="([^"]+)"/.exec(html)[1];
    const url=new URL(src,'https://haslalab.org/');
    assert.equal(url.origin,'https://haslalab.org');assert.equal(url.pathname,'/studio.html');
    assert.equal(url.searchParams.get('embed'),'1');assert.equal(url.searchParams.get('subject'),'physics');
    assert.equal(url.searchParams.get('mode'),'generate');assert.equal(url.searchParams.get('theme'),'dark');
    assert.equal(url.searchParams.get('lang'),language);
  }
});

test('studio resize messages only affect the current same-origin frame and have bounded heights',()=>{
  const a=app(),frame={contentWindow:{},style:{height:'1050px'}};
  a.context.location.origin='https://haslalab.org';
  a.context.document.getElementById=id=>id==='learnStudioFrame'?frame:null;
  const send=(overrides={})=>a.handlers.message.forEach(fn=>fn({origin:'https://haslalab.org',source:frame.contentWindow,data:{type:'hl-studio-height',height:900},...overrides}));
  send({origin:'https://other.invalid'});assert.equal(frame.style.height,'1050px');
  send({source:{}});assert.equal(frame.style.height,'1050px');
  send({data:{type:'hl-studio-height',height:NaN}});assert.equal(frame.style.height,'1050px');
  send();assert.equal(frame.style.height,'900px');
  send({data:{type:'hl-studio-height',height:1}});assert.equal(frame.style.height,'600px');
  send({data:{type:'hl-studio-height',height:1e9}});assert.equal(frame.style.height,'30000px');
});

test('NBPhO mode switches retain selected year and theory track shows its combined sitting',()=>{
  const a=app();
  for(const track of ['thy','exp']){
    a.run(`lang='en';track='${track}'`);
    const practice=a.run('viewYear("nbpho",2026)');
    assert.match(practice,/href="#\/nbpho\/2026\/exam"/);
    assert.match(practice,/href="#\/nbpho\/2026\/review"/);
    const exam=a.run('viewYear("nbpho",2026,"exam")');
    assert.match(exam,/href="#\/nbpho\/2026"/);
    assert.match(exam,/data-year="2026"/);
    assert.match(exam,/<option value="2026" selected>/);
    const links=sessionLinks(exam);
    assert.ok(links.length>0,`${track} needs a combined NBPhO sitting`);
    for(const link of links){
      assert.equal(link.searchParams.get('y'),'2026');
      assert.match(link.searchParams.get('e'),/E1.*E2.*T/);
      assert.equal(link.searchParams.get('review'),null);
    }
    const review=a.run('viewYear("nbpho",2026,"review")');
    assert.match(review,/No time limit/);
    for(const link of sessionLinks(review)){
      assert.equal(link.searchParams.get('y'),'2026');
      assert.equal(link.searchParams.get('review'),'1');
    }
  }
});

test('year selection routes the selected competition, mode and year together',()=>{
  const a=app();
  a.run('selectPortalYear("nbpho","exam","2025")');
  assert.equal(a.context.location.hash,'#/nbpho/2025/exam');
  a.run('selectPortalYear("nbpho","review","")');
  assert.equal(a.context.location.hash,'#/nbpho/review');
  a.run('selectPortalYear("ruphox","review","2025")');
  assert.equal(a.context.location.hash,'#/rupho/2025/review?stage=x');
});

for(const key of ['physcup','ortvay','opho','wopho'])
test(`${key} legacy exam entry routes to untimed grading only`,()=>{
    const a=app();a.run("lang='en';track='thy'");
    const html=a.run(`viewComp(${JSON.stringify(key)},"exam")`);
    assert.equal(/Grading &amp; feedback|Grading & feedback/.test(html),true,key+' needs a grading tab');
    assert.equal(/class="ex /.test(html),false,key+' must not offer timed mode');
    const links=sessionLinks(html);
    assert.ok(links.length>0,key+' must offer grading entries');
    for(const link of links)assert.equal(link.searchParams.get('review'),'1',key);
});

test('verified Eötvös sittings offer the English translation with the Hungarian original in an English timed interface',()=>{
  const a=app();a.run("lang='en';track='thy'");
  for(const year of [2014,2015,2016,2020]){
    const html=a.run(`viewYear("eotvos",${year},"exam")`),links=sessionLinks(html);
    assert.equal(links.length,1,`${year} must offer its one verified paper`);
    const q=links[0].searchParams;
    assert.equal(q.get('lang'),'en');
    assert.equal(q.get('pl'),'en');
    assert.equal(q.get('p'),`pdfx/eotvos/Eotvos_${year}_T_EN.pdf`);
    assert.deepEqual(JSON.parse(q.get('papers')).hu,[`pdfx/eotvos/Eotvos_${year}_T_HU.pdf`]);
    assert.equal(q.get('s'),a.context.window.THEORY.eotvos[String(year)].f.T.sol);
    assert.equal(q.get('review'),null);
    assert.equal(a.context.HLexam.sec('eotvos',year,1,true),300*60);
    assert.ok(html.includes('5:00 + 0:30'));
  }
  assert.equal(a.run('theoryGroups("eotvos",compOf("eotvos").years.find(y=>y.y===2026)).length'),0,'A recent paper without its verified solution must not become a timed scored sitting.');
});

test('new physics archives show PLANCKS finals and preserve context for old Eotvos reports',()=>{
  const a=app();a.run("lang='en';track='thy'");
  assert.equal(a.run('subjOf("plancks")'),'phys');
  assert.match(a.run('viewComps("phys")'),/href="#\/plancks"/);
  const modern=a.run('viewYear("plancks",2026,"exam")');
  assert.match(modern,/4:00 \+ 0:30/);
  const link=sessionLinks(modern)[0];
  assert.equal(link.searchParams.get('p'),'pdfx/plancks/PLANCKS_2026_T_EN.pdf');
  assert.match(a.run('viewYear("plancks",2021,"exam")'),/16:00 \+ 0:30/);
  const historical=a.run('viewYear("eotvos",1988)');
  assert.match(historical,/Journal \/ competition report/);
  assert.match(historical,/\.pdf#page=\d+/);
  assert.equal(a.run('theoryGroups("eotvos",compOf("eotvos").years.find(y=>y.y===1996)).length'),0,'A recovered English translation must not silently create an unverified historic sitting.');
  const translated=a.run('viewYear("eotvos",1996)');
  assert.match(translated,/Unofficial English translation/);
  assert.match(translated,/Problems & solutions · Magyar/);
  assert.match(a.run('viewYear("eotvos",2018)'),/corrected final temperature/,'The source translator’s substantive correction must remain visible.');
});
