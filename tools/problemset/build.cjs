#!/usr/bin/env node
/* Builds practice/problemset.json, the rated problem list (#/problems), from the archive catalogue (titles, which
   problems have a paper) and tools/problemset/ratings.json (field, tags, starting rating; tools/problemset/rate.mjs).
   One row per problem: [id, contest, year, code, title, field, tags, rating, hasPaper]; the field is the rating area
   (learn-path.js paperArea: the rater's field moved by its tags).
   Run: node tools/problemset/build.cjs [--check] */
'use strict';
const fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'..','..');
const OUT=path.join(ROOT,'practice/problemset.json');
const {ABBR,list}=require('./list.cjs');
const {paperArea,RATING_AREAS}=require('../../learn-path.js');   /* the rating areas (mechanics … experiment) */
global.window={};
for(const f of fs.readdirSync(path.join(ROOT,'catalogue')))if(f.startsWith('theory-'))eval(fs.readFileSync(path.join(ROOT,'catalogue',f),'utf8'));
const ratings=JSON.parse(fs.readFileSync(path.join(__dirname,'ratings.json'),'utf8')).items;
const rows=[],links={};
/* papers that hold the same questions as other papers of the year, listed once under those */
const SAME_AS={'vpho-2026-T3':'vpho-2026-T1 and T2 (the official PDF with both days)'};
/* where each problem's paper and solution are (practice/archive-links.json, for practice's problem list and the olympiad
   level of today's problems): the same rule as index.html's thyUrl, without its cache versions */
const PDF_BASE='https://haslalab-pdf.haslalab.workers.dev/pdf/';
const url=f=>{f=typeof f==='string'?f:f&&(f.en||Object.values(f)[0]);if(!f)return '';return /^https?:/.test(f)?f:/^pdfx\//.test(f)?PDF_BASE+f.replace(/^pdfx\/(?:([a-z]+)\/)?/,(m,d)=>'l/'+(d?d+'/':'')):PDF_BASE+f;};
const atPage=(link,page)=>link&&page?`${link.split('#')[0]}#page=${page}`:link;
const all=list(window.THEORY),split=new Set(all.filter(p=>p.parentId).map(p=>p.parentId)),ids=new Set(all.map(p=>p.id));
for(const p of all){
  /* a paper or problem split into its questions (list.cjs's children) is listed only as those questions, each with its
     own rating; the whole-paper row would count the same problems twice under one rating */
  if(split.has(p.id))continue;
  /* a question the catalogue already lists as its own problem (PLANCKS T-Q3 = T3, with its own translation) */
  if(p.parentId&&ids.has(p.parentId+String(p.question.number)))continue;
  if(SAME_AS[p.parentId||p.id])continue;
  const r=ratings[p.id];if(!r)continue;
  /* a problem the organisers struck from the contest (OPhO's "(removed from the test)") is not rated or listed */
  if(/removed from the (?:test|contest|exam)/i.test(p.title||'')||(r.tags||[]).includes('removed'))continue;
  const F=p.f||{},paper=atPage(url(F.papers?.en||F.paper||p.paper),p.question?.pages?.[0]),
    sol=atPage(url(F.sol),p.question?.solutionPage),kp=url(F.ko?.paper),ks=url(F.ko?.sol);
  if(paper||kp)links[p.id]=[paper,sol,p.whole?1:0,kp,ks].map(x=>x===''?0:typeof x==='string'&&x.startsWith(PDF_BASE)?x.slice(PDF_BASE.length):x);   /* paths are under PDF_BASE unless they start with https */
  rows.push([p.id,p.c,+p.y||p.y,p.code,p.title.replace(/\s+/g,' ').trim(),paperArea(r.field,r.tags),r.tags,r.rating,p.f.paper||p.f.papers?1:0]);
}
rows.sort((a,b)=>(b[2]-a[2])||a[1].localeCompare(b[1])||a[3].localeCompare(b[3],'en',{numeric:true}));
const used=new Set(rows.map(r=>r[1]));
const body=JSON.stringify({version:1,contests:Object.fromEntries(Object.entries(ABBR).filter(([k])=>used.has(k))),fields:RATING_AREAS.map(a=>a.key).filter(k=>rows.some(r=>r[5]===k)),
  items:rows}).replace(/\],\[/g,'],\n[');
const LINKS=path.join(ROOT,'practice/archive-links.json'),linksBody=JSON.stringify({version:1,links}).replace(/\],"/g,'],\n"');
if(process.argv.includes('--check')){
  if(!fs.existsSync(LINKS)||fs.readFileSync(LINKS,'utf8')!==linksBody+'\n'){console.error('practice/archive-links.json is out of date: node tools/problemset/build.cjs');process.exit(1);}
  if(!fs.existsSync(OUT)||fs.readFileSync(OUT,'utf8')!==body+'\n'){console.error('practice/problemset.json is out of date: node tools/problemset/build.cjs');process.exit(1);}
  console.log('problemset ok',rows.length);
}else{fs.writeFileSync(OUT,body+'\n');fs.writeFileSync(LINKS,linksBody+'\n');console.log(rows.length,'problems');}
/* each problem's starting time from its paper's official length (paper-time.mjs), kept in step with the list */
import('./paper-time.mjs').then(({paperTimes})=>{
  const PT=path.join(ROOT,'practice/paper-time.json'),ptBody=JSON.stringify({version:1,sec:paperTimes(rows)})+'\n';
  if(process.argv.includes('--check')){if(!fs.existsSync(PT)||fs.readFileSync(PT,'utf8')!==ptBody){console.error('practice/paper-time.json is out of date: node tools/problemset/build.cjs');process.exit(1);}}
  else fs.writeFileSync(PT,ptBody);
});
