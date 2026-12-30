#!/usr/bin/env node
/* Lists every piece of English interface text the site shows, for site-i18n.js's dictionaries (tools/i18n/translate.mjs
   translates the list). Two passes, both needed:
   1. the sources: the English half of each Korean/English pair (ko?"…":"…", {ko:'…',en:'…'}, tr('…','…')), every
      LX("…") and each page's English string table (index.html UI.en, practice.js copy.en);
   2. the pages drawn in English in a headless browser (Playwright), so text that is put together at run time is caught.
   Each string is kept as site-i18n.js looks it up: whitespace folded, numbers as {0}, {1}, … Output: i18n/strings.json.
   Run: node tools/i18n/collect.cjs [--no-browser] */
'use strict';
const fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'..','..');
const I=require(path.join(ROOT,'site-i18n.js'));
const read=f=>fs.readFileSync(path.join(ROOT,f),'utf8');
const out=new Map();   /* key → where it was seen first */
const HANGUL=/[ㄱ-ㆎ가-힣]/;
function add(s,from,table=false){
  if(typeof s!=='string')return;
  /* a template literal's ${…} is a value the page fills in: as a number it matches {n} */
  const t=s.replace(/\$\{[^}]*\}/g,'0').replace(/\\n/g,' ').replace(/\\(['"`\\])/g,'$1');
  if(!I.worth(t))return;
  if(/<[a-z][\s\S]*>/i.test(t)){for(const piece of t.split(/<[^>]+>/))add(piece,from);return;}
  if(/\$\{|=>|\)\?|\]\.|\bfunction\b|&&|\|\|/.test(s))return;   /* code caught by the pair pattern */
  if(/^[\w.-]+\.(js|css|json|png|svg|html|pdf)$/i.test(t)||/^(https?:|#\/|\.\.?\/)/.test(t)||(!table&&/^[a-z0-9_-]+$/.test(t)))return;   /* file names, links, ids (a word from a string table is a label) */
  const {key}=I.tmpl(t);if(!out.has(key))out.set(key,from);
}

/* ── 1. the sources ── */
const SOURCES=['index.html','purpose.js','learner-form.js','home-show.js','site-ux.js','site-tour.js','haneul.js','ai-chat.js','guides.js','guide.js',
  'hpho.js','hpho-exam.js','hpho-phone.js','growth.js','olympiad-badges.js','profile-view.js','league-view.js','share-card.js','share-publish.js','workshop-share.js',
  'workshop-projects.js','workshop-compute.js','workshop-connectors.js','workshop-class-storage.js','practice.js','practice-tools.js','learn-path.js',
  'concepts.js','compute.js','mock-exam.js','studio.js','create.js','create-studio.js','teach.js','teach-write.js','math-editor.js','problemset.js','math-input.js','teach-tools.js','draw.js','problem-search.js','share-makers.js','sim-templates.js','account-page.js','account-ui.js','archive-library.js','archive-navigation.js','weekly-set.js','site-design.js',
  'arena.js','app-bridge.js','plus.js','study-room.js','scan.js','scan-history.js','inbox-ui.js','monthly-figures.js','rupho-archive.js'];
const LIT=String.raw`(?:"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|\`(?:[^\`\\]|\\.)*\`)`;
const unq=s=>s.slice(1,-1);
for(const f of SOURCES){
  if(!fs.existsSync(path.join(ROOT,f)))continue;
  const src=read(f);
  /* a Korean literal followed closely by an English one: ternaries, ko/en objects, tr(ko,en) */
  const pair=new RegExp('('+LIT+')\\s*(?:,|:|\\)\\s*:|,\\s*en\\s*:|,\\s*\\w{1,8}En\\s*:)\\s*('+LIT+')','g');
  for(const m of src.matchAll(pair)){const a=unq(m[1]),b=unq(m[2]);if(HANGUL.test(a)&&!HANGUL.test(b))add(b,f);}
  for(const m of src.matchAll(new RegExp('\\bLX\\(\\s*('+LIT+')','g')))add(unq(m[1]),f);
  for(const m of src.matchAll(new RegExp('\\btx\\(\\s*('+LIT+')','g')))add(unq(m[1]),f);
}
/* each page's English table: strings only (a function makes its text at run time and is caught in pass 2) */
const walkObj=(o,from,table=false)=>{if(typeof o==='string')add(o,from,table);else if(Array.isArray(o))o.forEach(x=>walkObj(x,from,table));else if(o&&typeof o==='object')for(const v of Object.values(o))walkObj(v,from,table);};
/* the end of the object literal that opens at src[i] ('{'), skipping strings */
function objEnd(src,i){let depth=0,q=null;
  for(let j=i;j<src.length;j++){const c=src[j];
    if(q){if(c==='\\'){j++;continue;}if(c===q)q=null;continue;}
    if(c==='"'||c==="'"||c==='`'){q=c;continue;}
    if(c==='{')depth++;else if(c==='}'){depth--;if(!depth)return j;}}
  return -1;}
/* a table may use the page's variables (a count, a limit): every free name is a stand-in that prints as 0, which the
   template turns into {0} like any number */
const STANDIN=new Proxy(function(){},{get:(t,k)=>k===Symbol.toPrimitive?()=>'0':k==='toString'||k==='valueOf'?()=>'0':STANDIN,apply:()=>STANDIN});
const SCOPE=new Proxy({},{has:()=>true,get:(t,k)=>k===Symbol.unscopables?undefined:STANDIN});
function table(src,i,from){const j=objEnd(src,i);if(j<0)return -1;
  try{walkObj(Function('scope','with(scope){return ('+src.slice(i,j+1)+')}')(SCOPE),from,true);}catch(e){console.warn('table',from,e.message);}return j;}
/* each page's English strings: an "en: {…}" table, or the second half of "T = ko ? {…} : {…}" */
function enTables(src,from){
  for(const m of src.matchAll(/\n\s*en\s*:\s*\{/g))table(src,m.index+m[0].length-1,from+' en');
  for(const m of src.matchAll(/\bko\s*\?\s*\{/g)){const j=objEnd(src,m.index+m[0].length-1);if(j<0)continue;
    const rest=/^\s*:\s*\{/.exec(src.slice(j+1));if(rest)table(src,j+1+rest[0].length-1,from+' en');}
}
for(const f of SOURCES)if(fs.existsSync(path.join(ROOT,f)))enTables(read(f),f);
{const P=require(path.join(ROOT,'purpose.js'));for(const p of P.PURPOSES){add(p.en,'purpose');add(p.subEn,'purpose');for(const l of p.links)add(l[2],'purpose');}}
{const H=require(path.join(ROOT,'practice-tools.js'));for(const L of H.STUDY_LEVELS){add(L.name.en,'levels');walkObj(L.has.en,'levels');walkObj(L.soon.en,'levels');}}
const staticN=out.size;

/* ── 2. the pages, drawn in English ── */
async function crawl(){
  let chromium;try{({chromium}=require('playwright'));}catch(e){console.warn('no playwright: sources only');return;}
  const types={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2'};
  const b=await chromium.launch();
  const ctx=await b.newContext({viewport:{width:1280,height:900}});
  await ctx.route('http://site.test/**',r=>{const u=new URL(r.request().url());let f=path.join(ROOT,decodeURIComponent(u.pathname));if(u.pathname==='/')f=path.join(ROOT,'index.html');
    if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory())return r.fulfill({status:404,body:''});
    r.fulfill({status:200,contentType:types[path.extname(f)]||'application/octet-stream',body:fs.readFileSync(f)});});
  await ctx.route(/^https?:\/\/(?!site\.test)/,r=>r.abort());
  const harvest=async(p,from)=>{for(const fr of p.frames()){try{
    const list=await fr.evaluate(({SKIP,ATTRS})=>{const got=[];const tw=document.createTreeWalker(document.body||document.documentElement,1|4,{acceptNode:x=>x.nodeType===1&&x.matches(SKIP+',.q,.choices,.choice,.solution,.hints,.hint,#sol,#phq,.stem')?2:1});
      for(let x=tw.nextNode();x;x=tw.nextNode()){if(x.nodeType===3)got.push(x.nodeValue);else for(const a of ATTRS){const v=x.getAttribute(a);if(v)got.push(v);}}got.push(document.title);return got;},{SKIP:I.SKIP,ATTRS:I.ATTRS});
    list.forEach(s=>add(s,from));}catch(e){}}};
  const p=await ctx.newPage();
  /* the first visit: the welcome sheet in English */
  await p.goto('http://site.test/?lang=en#/');await p.waitForTimeout(2500);await harvest(p,'welcome');
  /* index.html's English table, read from the page itself */
  try{walkObj(JSON.parse(await p.evaluate(()=>JSON.stringify(UI.en,(k,v)=>typeof v==='function'?undefined:v))),'index.html UI.en');}catch(e){console.warn('UI.en',e.message);}
  await p.evaluate(()=>{localStorage.setItem('hlPurposeAsked','1');localStorage.setItem('hlHaneulHello','1');localStorage.setItem('hlTourDone','1');});
  const routes=['/','/learn','/learn/roadmap','/learn/roadmap?view=units','/learn/courses','/learn/guide','/learn/lab','/learn/practice','/olympiad','/olympiad/schedule',
    '/archive/contests','/ipho','/apho','/eupho','/ipho/2023','/monthly','/hpho','/workshop','/workshop/make','/workshop/draw','/workshop/create','/workshop/share','/workshop/storage',
    '/community','/me','/me/settings','/login','/signup','/about','/teachers','/ranking','/lab','/plus','/courses','/problems','/study'];
  for(const r of routes){try{await p.goto('http://site.test/?lang=en#'+r);await p.waitForTimeout(r.includes('practice')?4000:1800);await harvest(p,'#'+r);}catch(e){console.warn(r,e.message);}}
  /* the tour and the AI chat */
  try{await p.goto('http://site.test/?lang=en#/');await p.waitForTimeout(1500);await p.click('[data-tour]');await p.waitForTimeout(600);
    for(let i=0;i<8;i++){await harvest(p,'tour');const n=await p.$('.tour-next,[data-tour-next]');if(!n)break;await n.click().catch(()=>{});await p.waitForTimeout(500);}}catch(e){}
  try{await p.evaluate(()=>localStorage.setItem('hlTourDone','1'));await p.goto('http://site.test/?lang=en#/');await p.waitForTimeout(1500);
    const ai=await p.$('#aiChatBtn,.ai-fab,[data-ai-open]');if(ai){await ai.click();await p.waitForTimeout(600);await harvest(p,'ai-chat');}}catch(e){}
  /* the practice page on its own, every tab */
  for(const m of ['','?mode=tracks','?mode=exam','?mode=set','?mode=custom','?mode=review','?mode=league','?mode=class','?mode=bank','?mode=contest','?mode=diag','?mode=start']){
    try{await p.goto('http://site.test/practice.html?lang=en'+(m?'&'+m.slice(1):''));await p.waitForTimeout(2500);await harvest(p,'practice'+m);}catch(e){}}
  for(const pg of ['concepts.html','compute.html','studio.html','create.html','teach.html','draw.html','problem-search.html']){try{await p.goto('http://site.test/'+pg+'?lang=en');await p.waitForTimeout(2000);await harvest(p,pg);}catch(e){}}
  await b.close();
}
(async()=>{
  if(!process.argv.includes('--no-browser'))await crawl();
  const keys=[...out.keys()].sort();
  fs.writeFileSync(path.join(ROOT,'i18n','strings.json'),JSON.stringify(keys,null,0).replace(/","/g,'",\n"')+'\n');
  console.log(`${keys.length} strings (${staticN} from the sources, ${keys.length-staticN} more from the pages)`);
})();
