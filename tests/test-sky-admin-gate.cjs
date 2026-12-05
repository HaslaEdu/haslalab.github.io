/* The sky observation beta (#/learn/sky) is admin-only: no lab entry and only "coming soon" for everyone else, and
   the sky scripts and catalogues are not even requested unless /me reports an admin. */
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const Runtime=require('../site-runtime.js');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
const main=[...read('index.html').matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)].find(match=>match[1].includes('const REL ='))[1];

function app({role=null,token=''}={}){
  const appended=[],box={innerHTML:'',isConnected:true};
  const node={dataset:{},style:{},classList:{toggle(){},add(){},remove(){}},setAttribute(){},addEventListener(){},querySelector(){return null},querySelectorAll(){return[]}};
  const head={append:el=>appended.push(el)};
  const context={window:{HL_RUNTIME:Runtime},URL,URLSearchParams,console,
    location:{hash:'#/learn/sky',search:''},history:{replaceState(){}},
    document:{getElementById:id=>id==='skyRoot'?box:node,querySelector:()=>null,querySelectorAll:()=>[],documentElement:{dataset:{theme:'light'}},body:node,head,
      createElement:tag=>({tag,dataset:{},set src(v){this._src=v;},get src(){return this._src;}})},
    localStorage:{getItem:key=>key==='hlCmTok'?token||null:null,setItem(){}},sessionStorage:{getItem:()=>null,setItem(){}},
    addEventListener(){},matchMedia:()=>({matches:false}),setTimeout(){},clearTimeout(){},requestAnimationFrame(){},cancelAnimationFrame(){},
    fetch:async()=>{throw Error('the gate tests must not fetch');}};
  vm.createContext(context);
  for(const file of ['site-catalogue.js','paper-languages.js','examdur.js','rupho-archive.js','site-design.js'])vm.runInContext(read(file),context,{filename:file});
  context.HLexam=context.window.HLexam;
  vm.runInContext(main.replace(/render\(\);\s*$/,''),context,{filename:'index-main.js'});
  const run=code=>vm.runInContext(code,context);
  run(`cm.me=${role?JSON.stringify({id:1,role,nickname:'Tester'}):'null'};cm.meChecked=true;cmLoadMe=async()=>cm.me;siteRenderSeq=7;`);
  return{run,box,appended,context};
}
const flush=()=>new Promise(r=>setImmediate(r));

test('the lab shows the sky card to admins only, in Korean and English',()=>{
  for(const language of ['ko','en']){
    for(const role of [null,'user','moderator']){
      const a=app({role,token:role?'t':''});a.run(`lang=${JSON.stringify(language)}`);
      const html=a.run('viewLearnLab()');
      assert.doesNotMatch(html,/#\/learn\/sky|천문 관측|Sky observation/,`${role||'guest'} sees no sky entry`);
    }
    const admin=app({role:'admin',token:'t'});admin.run(`lang=${JSON.stringify(language)}`);
    const html=admin.run('viewLearnLab()');
    assert.match(html,/<a class="lab-card" href="#\/learn\/sky" data-lab-sky>/);
    assert.match(html,language==='ko'?/천문 관측 \(베타\)/:/Sky observation \(beta\)/);
  }
});

test('non-admins who open #/learn/sky see only "coming soon" and nothing is loaded',async()=>{
  for(const language of ['ko','en']){
    for(const [role,token] of [[null,''],['user','t']]){
      const a=app({role,token});a.run(`lang=${JSON.stringify(language)}`);
      const html=a.run('viewLearnSky()');
      assert.doesNotMatch(html,/베타|beta|sky-app|<canvas/i);
      if(!token)assert.match(html,language==='ko'?/준비 중/:/Coming soon/);
      a.run('mountLearnSky(7)');await flush();await flush();
      assert.match(a.box.innerHTML,language==='ko'?/준비 중/:/Coming soon/);
      assert.match(a.box.innerHTML,/data-sky-soon/);
      assert.equal(a.appended.length,0,'no sky script or stylesheet requested');
      assert.equal(a.run('typeof window.HL_SKY'),'undefined');
      assert.match(a.run('(setDocTitle("learn","sky"),document.title)'),language==='ko'?/천문 관측/:/Sky observation/);
      assert.doesNotMatch(a.run('document.title'),/베타|beta/i);
    }
  }
});

test('admins get the sky app, loaded on demand with one version stamp',async()=>{
  const a=app({role:'admin',token:'t'});a.run('lang="ko"');
  assert.match(a.run('viewLearnSky()'),/천문 관측 \(베타\)/);
  a.run('globalThis.__mounted=null;loadSkyAssets=()=>Promise.resolve();window.HL_SKY={app:{mount:(box,o)=>{globalThis.__mounted=o;box.innerHTML="SKY";return{destroy(){}};}}};');
  a.run('mountLearnSky(7)');await flush();await flush();
  const o=a.run('__mounted');
  assert.equal(o.isAdmin,true);assert.equal(o.lang,'ko');assert.match(o.version,/^[a-f0-9]{12}$/);
  assert.equal(a.box.innerHTML,'SKY');
  /* a stale render generation does not mount */
  const b=app({role:'admin',token:'t'});b.run('globalThis.__mounted=null;loadSkyAssets=()=>Promise.resolve();window.HL_SKY={app:{mount:o=>{globalThis.__mounted=o;}}};');
  b.run('mountLearnSky(6)');await flush();await flush();
  assert.equal(b.run('__mounted'),null);
  /* the real loader appends the stylesheet and the five scripts in order, all with the stamp */
  const c=app({role:'admin',token:'t'});c.run('loadSkyAssets()');await flush();
  assert.equal(c.appended[0].href,'sky/sky.css?v='+c.run('SKY_VERSION'));
  assert.equal(c.appended[1].src,'sky/sky-engine.js?v='+c.run('SKY_VERSION'));
});

test('the sky app itself refuses to start for a non-admin',()=>{
  const host={innerHTML:'',classList:{add(){},remove(){}},dataset:{}};
  const ctx={console};ctx.self=ctx;vm.createContext(ctx);
  for(const f of ['sky/sky-engine.js','sky/sky-catalog.js','sky/sky-exam.js','sky/sky-app.js'])vm.runInContext(read(f),ctx,{filename:f});
  for(const lang of ['ko','en']){
    ctx.HL_SKY.app.mount(host,{lang,isAdmin:false});
    assert.match(host.innerHTML,lang==='ko'?/준비 중/:/Coming soon/);
    assert.doesNotMatch(host.innerHTML,/canvas|sky-tabs/);
  }
});

test('the version stamp covers the sky files (tools/build-site-catalogue.cjs --check keeps it current)',()=>{
  const src=read('tools/build-site-catalogue.cjs');
  for(const f of ['sky/sky-engine.js','sky/sky-app.js','sky/sky.css','sky/data/stars.json','sky/items/seed.json'])assert.ok(src.includes("'"+f+"'"),f);
  assert.match(read('index.html'),/const SKY_VERSION="[a-f0-9]{12}";/);
});
