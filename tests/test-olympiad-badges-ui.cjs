/* The olympiad badge on the page (olympiad-badges.js): the chip next to an author's name, the settings section,
   the admin review route, and their wiring in index.html and arena.js. */
'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
function load(language='ko',api=async()=>({})){
  const head={appended:[],append(x){this.appended.push(x);}};
  const ctx={lang:language,LX:s=>s,cmApi:api,cmToast(){},console,
    document:{head,getElementById:id=>id==='hlOlyStyle'?(head.appended.length?{}:null):null,createElement:()=>({})}};
  ctx.window=ctx;vm.createContext(ctx);vm.runInContext(read('olympiad-badges.js'),ctx);return ctx.window.HL_OLYBADGE;
}
test('the chip shows the competition and year, with the result and the administrator check in its tooltip',()=>{
  const ko=load('ko'),en=load('en');
  const silver={comp:'ipho',abbr:'IPhO',year:2025,result:'silver'};
  const k=ko.chip(silver);
  assert.match(k,/^<span class="hl-oly" data-r="silver" title="IPhO 2025 은메달 · 관리자 확인">IPhO 2025<span class="hl-oly-sr">/);
  assert.equal(ko.tooltip(silver),'IPhO 2025 은메달 · 관리자 확인');
  assert.equal(en.tooltip(silver),'IPhO 2025 Silver medal · Verified by an administrator');
  assert.equal(ko.tooltip({abbr:'IOAA',year:2024}),'IOAA 2024 · 관리자 확인','no result stated');
  assert.doesNotMatch(ko.chip({abbr:'IESO',year:2023}),/data-r/);
  for(const none of [null,undefined,{},{abbr:'IPhO'},{abbr:'IPhO',year:'twenty'}])assert.equal(ko.chip(none),'');
  const evil=ko.chip({abbr:'<img src=x onerror=alert(1)>',year:2025,result:'"><script>'});
  assert.doesNotMatch(evil,/<img|<script|onerror=alert\(1\)>/);
});
test('the chip is readable in light and dark mode',()=>{
  const src=read('olympiad-badges.js');
  for(const r of ['gold','silver','bronze','hm'])assert.match(src,new RegExp('html\\[data-theme="dark"\\] \\.hl-oly\\[data-r="'+r+'"\\]\\{[^}]*color:'),r);
  assert.match(src,/html\[data-theme="dark"\] \.hl-oly\{[^}]*background:/);
});
test('the settings section lists only the competitions the server offers and lets the member choose the worn badge',async()=>{
  const calls=[];
  const api=async(m,p,b)=>{calls.push([m,p,b]);return {badges:[{id:7,comp:'ipho',abbr:'IPhO',year:2025,result:'gold',status:'approved',worn:true,note:'',created_at:1},
    {id:8,comp:'apho',abbr:'APhO',year:2024,result:null,status:'pending',worn:false,note:'',created_at:2}],worn:7,
    competitions:[{key:'ipho',abbr:'IPhO',ko:'국제물리올림피아드',en:'International Physics Olympiad'},{key:'ieso',abbr:'IESO',ko:'국제지구과학올림피아드',en:'International Earth Science Olympiad'}],
    results:['participant','hm','bronze','silver','gold'],limits:{pending:3,evidence:500}};};
  const B=load('ko',api);
  const el={classList:{add(){}},innerHTML:'',querySelectorAll:()=>[],querySelector:()=>null};
  await B.mountSettings(el,()=>true);
  assert.deepEqual(calls[0],['GET','/badges/mine',undefined]);
  assert.match(el.innerHTML,/올림피아드 배지/);
  assert.match(el.innerHTML,/<option value="ipho">IPhO<\/option>/); // initials only, except OPhO, WoPhO and Physics Cup
  assert.match(el.innerHTML,/<option value="ieso">/);
  assert.doesNotMatch(el.innerHTML,/usapho|kpho|tst/i,'no national or selection contest');
  assert.match(el.innerHTML,/name="hlOlyWear" value="7" checked/);
  assert.match(el.innerHTML,/name="hlOlyWear" value=""/,'wearing none');
  assert.doesNotMatch(el.innerHTML,/name="hlOlyWear" value="8"/,'a pending badge cannot be worn');
  assert.match(el.innerHTML,/검토 중/);
  assert.match(el.innerHTML,/maxlength="500"/);
});
test('the admin review route and the community names are wired in',()=>{
  const B=load('ko');
  assert.equal(B.owns('admin','badges'),true);assert.equal(B.owns('admin','teachers'),false);assert.equal(B.owns('community','badges'),false);
  assert.match(B.view(),/id="hlOlyAdmin"/);
  const html=read('index.html'),arena=read('arena.js');
  assert.match(html,/<script src="olympiad-badges\.js\?v=[a-f0-9]{12}"><\/script>/);
  assert.match(html,/const cmName = o => o\.gone \? CMT\[lang\]\.gone : `<a class="cmuser"[^`]*<\/a>\$\{cmBadge\(o\)\}`;/);
  assert.match(html,/const cmBadge = o => !o\.gone&&o\.badge&&window\.HL_OLYBADGE \? HL_OLYBADGE\.chip\(o\.badge\) : "";/);
  assert.match(html,/\$\{profile\.school\?` · \$\{esc\(profile\.school\)\}`:""\}\$\{cmBadge\(profile\)\}<\/p><\/div>/,'the user page, beside the name');
  assert.ok(html.indexOf('HL_OLYBADGE.owns(first,second)')<html.indexOf('HL_GROWTH.owns(first,second)'),'routed before growth.js claims admin pages');
  assert.match(html,/HL_OLYBADGE\.afterRender\(first,second\)/);
  assert.match(arena,/<div class="set-item" id="hlOlyBadge"><\/div>/);
  assert.match(arena,/HL_OLYBADGE\.mountSettings\(oly, alive\)/);
  assert.match(arena,/\["#\/admin\/badges", lang === "en" \? "Olympiad badge review" : "올림피아드 배지 심사"\]/);
  assert.match(read('tools/i18n/collect.cjs'),/'olympiad-badges\.js'/);
});
