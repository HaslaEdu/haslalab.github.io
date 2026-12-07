#!/usr/bin/env node
/* Builds practice/problemset.json, the rated problem list (#/problems), from the archive catalogue (titles, which
   problems have a paper) and tools/problemset/ratings.json (field, tags, starting rating; tools/problemset/rate.mjs).
   One row per problem: [id, contest, year, code, title, field, tags, rating, hasPaper].
   Run: node tools/problemset/build.cjs [--check] */
'use strict';
const fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'..','..');
const OUT=path.join(ROOT,'practice/problemset.json');
const CONTESTS=['ipho','apho','eupho','nbpho','opho','physcup','ruphox','ruphoy','ruphow','wopho','gpho','ispho','rmph','plancks','izho','inpho','oibf'];
const ABBR={ipho:'IPhO',apho:'APhO',eupho:'EuPhO',nbpho:'NBPhO',opho:'OPhO',physcup:'Physics Cup',ruphox:'RusPhO Final',ruphoy:'Moscow PhO',ruphow:'St Petersburg PhO',
  wopho:'WoPhO',gpho:'GPhO',ispho:'ISPhO',rmph:'RMPh',plancks:'PLANCKS',izho:'IZhO',inpho:'INPhO',oibf:'OIbF'};
global.window={};
for(const f of fs.readdirSync(path.join(ROOT,'catalogue')))if(f.startsWith('theory-'))eval(fs.readFileSync(path.join(ROOT,'catalogue',f),'utf8'));
const ratings=JSON.parse(fs.readFileSync(path.join(__dirname,'ratings.json'),'utf8')).items;
const rows=[];
for(const c of CONTESTS)for(const [y,v] of Object.entries(window.THEORY[c]||{}))for(const [code,title] of v.p||[]){
  const id=`${c}-${y}-${code}`,r=ratings[id];if(!r)continue;
  const f=v.f?.[code]||v.f?.T||{};
  rows.push([id,c,+y||y,code,String(title).replace(/\s+/g,' ').trim(),r.field,r.tags,r.rating,f.paper||f.papers?1:0]);
}
rows.sort((a,b)=>(b[2]-a[2])||a[1].localeCompare(b[1])||a[3].localeCompare(b[3],'en',{numeric:true}));
const body=JSON.stringify({version:1,contests:ABBR,fields:['mechanics','em','thermal','optics','waves','modern','astro'],
  items:rows}).replace(/\],\[/g,'],\n[');
if(process.argv.includes('--check')){
  if(!fs.existsSync(OUT)||fs.readFileSync(OUT,'utf8')!==body+'\n'){console.error('practice/problemset.json is out of date: node tools/problemset/build.cjs');process.exit(1);}
  console.log('problemset ok',rows.length);
}else{fs.writeFileSync(OUT,body+'\n');console.log(rows.length,'problems');}
