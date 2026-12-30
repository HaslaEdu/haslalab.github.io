/* The texts of the daily problems exactly as practice.js sends them to /api/learn/translate (localizeExam,
   localizeTrack and the contest view), so a translation written ahead of time is found by the page under the same
   key: the first 32 hex digits of SHA-256 of the source text. Used by export.mjs and import.mjs. */
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {root,dailyPool}=require('../../problem-bank/daily-pool.cjs');
const LANGS=['ko','en','es','fr','de','pt','ru','ja','zh','vi','id','hi','bn','ar','th'];
const keyOf=t=>crypto.createHash('sha256').update(t,'utf8').digest('hex').slice(0,32);
const segText=p=>(p||[]).map(x=>x.m!==undefined?'$'+x.m+'$':(x.t||'')).join('');
const words=t=>/[^\s\d.,()+\-=]/.test(t.replace(/\$[^$]*\$/g,''));
const cache=new Map(),load=f=>{if(!cache.has(f))cache.set(f,JSON.parse(fs.readFileSync(path.join(root,f),'utf8')));return cache.get(f);};
/* [{id, source, from, segs:[{k, role, text}]}] in the difficulty batches' order */
/* the original paper of a transcribed competition problem: English when the archive has it, else the original language */
function originals(){
  const m=new Map();
  for(const c of load('practice/contests.json').contests)for(const p of c.problems){const pp=p.papers||{};const l=pp.en?'en':Object.keys(pp).find(k=>k!=='ko');if(!l)continue;const t='tools/i18n/problem-tr/originals/'+p.id+'.'+l+'.txt';m.set(p.id,{lang:l,url:pp[l],...(fs.existsSync(path.join(root,t))?{text:t}:{})});}
  return m;
}
function items(){
  const orig=originals();
  const pool=dailyPool().sort((a,b)=>a.source.localeCompare(b.source)||a.id.localeCompare(b.id,'en')),out=[];
  for(const p of pool){
    const raw=load(p.file).items.find(i=>i.id===p.id);if(!raw)continue;
    let segs=[],from,o;
    if(p.source==='calc'){from='ko';
      segs=[...(raw.b||[]).filter(b=>b.p).map(b=>({role:'para',text:segText(b.p)})),
        ...(raw.ch||[]).map(c=>(c.c||[]).filter(b=>b.p).map(b=>segText(b.p)).join(' ')).filter(words).map(t=>({role:'choice',text:t}))];
    }else if(p.source.startsWith('track:')){from='en';
      segs=[{role:'q',text:raw.q},...(raw.choices||[]).map(t=>({role:'choice',text:String(t)})),...(raw.hints||[]).map(t=>({role:'hint',text:t})),{role:'solution',text:raw.sol}];
    }else{from='ko';segs=(raw.b||[]).filter(b=>b.t).map(b=>({role:'para',text:b.t}));o=orig.get(raw.pdf);}
    const seen=new Set();segs=segs.filter(s=>typeof s.text==='string'&&s.text.trim()&&!seen.has(s.text)&&seen.add(s.text)).map(s=>({k:keyOf(s.text),...s}));
    if(segs.length)out.push({id:p.id,source:p.source,from,segs,...(p.source.startsWith('contest:')&&o?{orig:o}:{})});
  }
  return out;
}
/* English exams (AP, JEE): their problems stay in English, so no other language needs them (Korean was done before
   this). Olympiads and contests, F=ma and USAPhO included, are translated. */
const EN_EXAM=/^(ap1|ap2|apce|apcm|jeem|jeea)-/;
module.exports={root,LANGS,keyOf,items,EN_EXAM};
if(require.main===module){const I=items();let n=0,c={ko:0,en:0};for(const i of I)for(const s of i.segs){n++;c[i.from]+=s.text.length;}console.log(I.length,'items',n,'segments',c);}
