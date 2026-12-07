#!/usr/bin/env node
/* Builds practice/problemset.json, the rated problem list (#/problems), from the archive catalogue (titles, which
   problems have a paper) and tools/problemset/ratings.json (field, tags, starting rating; tools/problemset/rate.mjs).
   One row per problem: [id, contest, year, code, title, field, tags, rating, hasPaper].
   Run: node tools/problemset/build.cjs [--check] */
'use strict';
const fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'..','..');
const OUT=path.join(ROOT,'practice/problemset.json');
const {ABBR,list}=require('./list.cjs');
global.window={};
for(const f of fs.readdirSync(path.join(ROOT,'catalogue')))if(f.startsWith('theory-'))eval(fs.readFileSync(path.join(ROOT,'catalogue',f),'utf8'));
const ratings=JSON.parse(fs.readFileSync(path.join(__dirname,'ratings.json'),'utf8')).items;
const rows=[];
for(const p of list(window.THEORY)){
  const r=ratings[p.id];if(!r)continue;
  rows.push([p.id,p.c,+p.y||p.y,p.code,p.title.replace(/\s+/g,' ').trim(),r.field,r.tags,r.rating,p.f.paper||p.f.papers?1:0]);
}
rows.sort((a,b)=>(b[2]-a[2])||a[1].localeCompare(b[1])||a[3].localeCompare(b[3],'en',{numeric:true}));
const used=new Set(rows.map(r=>r[1]));
const body=JSON.stringify({version:1,contests:Object.fromEntries(Object.entries(ABBR).filter(([k])=>used.has(k))),fields:['mechanics','em','thermal','optics','waves','modern','astro'],
  items:rows}).replace(/\],\[/g,'],\n[');
if(process.argv.includes('--check')){
  if(!fs.existsSync(OUT)||fs.readFileSync(OUT,'utf8')!==body+'\n'){console.error('practice/problemset.json is out of date: node tools/problemset/build.cjs');process.exit(1);}
  console.log('problemset ok',rows.length);
}else{fs.writeFileSync(OUT,body+'\n');console.log(rows.length,'problems');}
