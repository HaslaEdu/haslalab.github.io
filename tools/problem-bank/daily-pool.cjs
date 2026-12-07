/* Every problem the daily set ("오늘의 문제") can draw from, as practice.js levelItems builds it for L1-L5 (the archive's PDF-only papers are not here):
   the Korean exams' calculation problems (practice/data/*.json), the track problems (practice/track/*.json) and the
   transcribed competition problems listed in practice/contests.json (practice/contest/*.json). Each comes with the id the
   page and the server use, the step prior (practice-tools.js itemPriorStep), its statement as text (no answers, no
   solutions) and its figures. Used by export-difficulty-batches.mjs, import-difficulty.mjs and tests/test-item-priors.cjs. */
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..','..');
const T=require(path.join(root,'practice-tools.js'));
const json=f=>JSON.parse(fs.readFileSync(path.join(root,f),'utf8'));
const seg=p=>(p||[]).map(x=>x.m!==undefined?'$'+x.m+'$':(x.t||'')).join('');
/* the Korean exams' blocks: paragraphs, display math, figures (named) */
const examText=b=>(b||[]).map(x=>x.p?seg(x.p):x.mb!==undefined?'$$'+x.mb+'$$':x.f?'[그림'+(x.alt?': '+x.alt:'')+']':'').filter(Boolean).join('\n').replace(/[ \t]*\n[ \t]*/g,'\n').trim();
const choiceText=c=>(c.c||[]).map(x=>x.p?seg(x.p):x.mb!==undefined?'$$'+x.mb+'$$':x.f?'[그림]':'').join(' ').replace(/\s+/g,' ').trim();
const levelsOf=(test)=>T.STUDY_LEVELS.filter(test).map(L=>L.key);

function dailyPool(){
  const out=[],seen=new Set();
  const push=i=>{if(!seen.has(i.id)){seen.add(i.id);out.push(i);}};
  /* calculation problems from the Korean exams (every area shard, as the page's allExamItems) */
  const areas=[...new Set(Object.keys(json('practice/index.json').counts).map(u=>u.split('/')[0]))].sort();
  const calcLv=levelsOf(L=>L.calc);
  for(const area of areas){
    const file='practice/data/'+area+'.json';if(!fs.existsSync(path.join(root,file)))continue;
    for(const i of json(file).items){
      const figs=(i.b||[]).filter(b=>b.f).map(b=>({file:'practice/fig/'+b.f,w:b.w,h:b.h,alt:b.alt||''}));
      const imageChoices=(i.ch||[]).every(c=>!(c.c||[]).length);
      push({id:i.id,source:'calc',track:'kr-exam',file,levels:calcLv,unit:i.u,step:Number(i.s),prior_step:T.itemPriorStep({kind:'exam',s:i.s}),
        answer_type:'mc',src:i.src||'',text:examText(i.b),choices:imageChoices?[]:(i.ch||[]).map(c=>choiceText(c)),image_choices:imageChoices,figures:figs,lang:'ko'});
    }
  }
  /* tracks */
  for(const t of json('practice/tracks.json').tracks){
    const file='practice/track/'+t.key+'.json';if(!fs.existsSync(path.join(root,file)))continue;
    const lv=levelsOf(L=>L.tracks.includes(t.key)||(L.tracksIn||[]).includes(t.key));if(!lv.length)continue;
    for(const i of json(file).items){
      push({id:i.id,source:'track:'+t.key,track:t.key,file,levels:lv,unit:i.unit,step:Number(i.step),prior_step:T.itemPriorStep({kind:'track',s:i.step}),
        answer_type:i.type==='num'?'numeric':'mc',src:(t.name&&(t.name.en||t.name.ko))||t.key,text:String(i.q||''),choices:Array.isArray(i.choices)?i.choices.map(String):[],
        unit_answer:i.type==='num'&&i.answer&&i.answer.unit?String(i.answer.unit):'',figures:(i.fig?[{file:'practice/fig/'+i.fig}]:[]),lang:'en'});
    }
  }
  /* transcribed competition problems of the papers practice/contests.json lists */
  for(const c of json('practice/contests.json').contests){
    const file='practice/contest/'+c.key+'.json';if(!fs.existsSync(path.join(root,file)))continue;
    const lv=levelsOf(L=>L.contests.includes(c.key));if(!lv.length)continue;
    for(const i of json(file).items){
      if(!c.problems.some(p=>p.id===i.pdf))continue;
      const figs=(i.b||[]).filter(b=>b.f).map(b=>({file:'practice/contest/fig/'+b.f,w:b.w,h:b.h}));
      push({id:i.id,source:'contest:'+c.key,track:c.key,file,levels:lv,unit:'contest/'+c.key,step:Number(c.step),prior_step:T.itemPriorStep({kind:'contest',s:c.step,key:i.key,id:i.id}),
        answer_type:'written',src:`${(c.name&&(c.name.en||c.name.ko))||c.key} ${i.year} · ${i.key}`,title:i.title||'',text:(i.b||[]).filter(b=>b.t).map(b=>b.t).join('\n'),choices:[],figures:figs,lang:'ko'});
    }
  }
  return out;
}
const priorR=i=>T.priorOf(i.prior_step);
module.exports={root,dailyPool,priorR};
if(require.main===module){
  const pool=dailyPool(),by={};for(const i of pool)by[i.source.split(':')[0]]=(by[i.source.split(':')[0]]||0)+1;
  console.log(pool.length,'items',by);
}
