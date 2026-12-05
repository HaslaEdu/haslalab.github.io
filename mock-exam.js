/* Mock exams on the practice page (the "모의고사" tab): a timed paper made of the site's own practice items, taken in one
   sitting like the real exam, then scored with an estimated exam score, a breakdown by section and unit, the weakest
   units to practise next, and every question with its solution.

   The papers themselves are data (practice/mocks.json); none is published yet, so the tab says they are coming.
   A paper:
     { key, exam:'AP Physics 1', title:{ko,en}, minutes:90, status:'live'|'draft',
       sections:[ { title:{ko,en}, minutes:45,            // with minutes on every section: timed one by one, no going back
                    items:[ {track:'ap1', id:'ap1-u1-001', points:1}, ... ],          // fixed questions, or
                    pick:{track:'ap1', count:20, syl:['u1','u2'], steps:[2,5], seed:'2027-1'} } ],   // drawn the same way for everyone
       scale:{ bands:[ {min:0.7, ko:'5점', en:'5'}, {min:0.55, ko:'4점', en:'4'}, ... ], note:{ko,en} } }
   Drafts show only with ?mock=draft (for whoever writes the papers).

   The timer runs on the clock, not on the page: closing the tab does not stop it, and an attempt left open is picked up
   where it was (this device only). Nothing here changes the practice rating: a mock is a measurement, not practice.
   The engine (assemble, grade, score) has no DOM and is tested in tests/test-mock-exam.cjs. */
(function(){
  'use strict';
  const T={
    ko:{tab:'모의고사',none:'아직 공개된 모의고사가 없습니다. 준비되는 대로 여기에 올라옵니다.',noneSub:'실제 시험처럼 시간을 재고, 끝나면 예상 점수와 약한 단원을 알려 드립니다.',
      min:'분',qs:'문항',start:'시작하기',resume:'이어서 풀기',resumeLine:'풀던 모의고사가 있습니다',discard:'그만두기',discardAsk:'풀던 답안을 지울까요?',
      rules:['시작하면 시간이 흐르고, 창을 닫아도 멈추지 않습니다.','답을 고르거나 적은 뒤 다음 문항으로 넘어가세요. 헷갈리는 문항은 표시해 두고 나중에 돌아올 수 있습니다.','시간이 끝나면 자동으로 제출됩니다.','모의고사는 연습 레이팅에 반영되지 않습니다.'],
      sectional:'이 시험은 파트별로 시간이 따로 있고, 다음 파트로 넘어가면 앞 파트로 돌아갈 수 없습니다.',
      left:'남은 시간',section:'파트',prev:'이전',next:'다음',flag:'표시',flagged:'표시됨',submit:'제출',nextSection:'다음 파트로',
      submitAsk:n=>n?`아직 답하지 않은 문항이 ${n}개 있습니다. 제출할까요?`:'제출할까요?',sectionAsk:n=>`${n?`답하지 않은 문항이 ${n}개 있습니다. `:''}다음 파트로 넘어가면 이 파트로 돌아올 수 없습니다. 넘어갈까요?`,
      answer:'답',numHint:'숫자로 적으세요 (예: 2.5, 3e8)',unit:'단위',timeUp:'시간이 끝나 제출했습니다.',
      result:'결과',raw:'원점수',est:'예상 점수',estNote:'하슬라랩 문항으로 낸 추정치이며, 실제 시험 점수와 다를 수 있습니다.',bySection:'파트별',byUnit:'단원별',
      weak:'먼저 볼 단원',practise:'이 단원 연습',review:'문항 다시 보기',yours:'내 답',right:'정답',blank:'(답 없음)',sol:'풀이',again:'목록으로',history:'지난 기록',loading:'불러오는 중…',failed:'불러오지 못했습니다.',
      used:'걸린 시간'},
    en:{tab:'Mock exams',none:'No mock exam is published yet. They will appear here as they are ready.',noneSub:'Timed like the real exam; at the end you get an estimated score and your weakest units.',
      min:'min',qs:'questions',start:'Start',resume:'Resume',resumeLine:'You have a mock exam in progress',discard:'Discard',discardAsk:'Discard your answers so far?',
      rules:['Once you start, the clock runs, even if you close the window.','Answer and move on; flag a question to come back to it.','The paper is submitted when the time is up.','Mock exams do not change your practice rating.'],
      sectional:'Each part of this exam has its own time; once you move to the next part you cannot go back.',
      left:'Time left',section:'Part',prev:'Back',next:'Next',flag:'Flag',flagged:'Flagged',submit:'Submit',nextSection:'Next part',
      submitAsk:n=>n?`${n} question${n>1?'s are':' is'} unanswered. Submit?`:'Submit?',sectionAsk:n=>`${n?`${n} unanswered. `:''}You cannot come back to this part. Move on?`,
      answer:'Answer',numHint:'Type a number (e.g. 2.5, 3e8)',unit:'Unit',timeUp:'Time is up; your paper was submitted.',
      result:'Result',raw:'Raw score',est:'Estimated score',estNote:'Estimated from HaslaLab questions; the real exam may differ.',bySection:'By part',byUnit:'By unit',
      weak:'Units to work on first',practise:'Practise this unit',review:'Review the questions',yours:'Your answer',right:'Answer',blank:'(blank)',sol:'Solution',again:'Back to the list',history:'Past attempts',loading:'Loading…',failed:'Could not load.',
      used:'Time used'}
  };
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const nm=(o,lang)=>o&&typeof o==='object'?(o[lang]||o.en||o.ko||''):String(o||'');

  /* ── the engine ── */
  function seeded(seed){let h=1779033703^String(seed).length;for(const ch of String(seed)){h=Math.imul(h^ch.charCodeAt(0),3432918353);h=h<<13|h>>>19;}
    return()=>{h=Math.imul(h^h>>>16,2246822507);h=Math.imul(h^h>>>13,3266489909);h^=h>>>16;return(h>>>0)/4294967296;};}
  /* a paper with its questions in place; null when a referenced item is missing (the paper is then not offered) */
  function assemble(def,itemsByTrack){
    if(!def||!Array.isArray(def.sections)||!def.sections.length)return null;
    const used=new Set(),sections=[];
    for(const s of def.sections){
      const qs=[];
      for(const ref of s.items||[]){const it=(itemsByTrack[ref.track]||[]).find(i=>i.id===ref.id);if(!it)return null;used.add(it.id);qs.push({item:it,points:ref.points>0?ref.points:1});}
      if(s.pick){const p=s.pick,rnd=seeded(p.seed??def.key);
        const pool=(itemsByTrack[p.track]||[]).filter(i=>!used.has(i.id)&&(!p.syl||p.syl.includes(i.syl))&&(!p.steps||(i.step>=p.steps[0]&&i.step<=p.steps[1])));
        if(pool.length<p.count)return null;
        const order=pool.map(i=>[rnd(),i]).sort((a,b)=>a[0]-b[0]).slice(0,p.count).map(x=>x[1]);
        for(const it of order){used.add(it.id);qs.push({item:it,points:p.points>0?p.points:1});}}
      if(!qs.length)return null;
      sections.push({title:s.title||null,minutes:s.minutes>0?s.minutes:0,qs});
    }
    const sectional=sections.every(s=>s.minutes>0);
    const minutes=sectional?sections.reduce((a,s)=>a+s.minutes,0):def.minutes>0?def.minutes:0;
    return minutes?{key:def.key,exam:def.exam||'',title:def.title,minutes,sectional,sections,scale:def.scale||null}:null;
  }
  const parseNum=raw=>{const s=String(raw??'').trim().replace(/\s+/g,'').replace(/,/g,'').replace(/[×x]10\^?\(?(-?\d+)\)?/i,'e$1').replace(/−/g,'-');return /^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(s)?Number(s):NaN;};
  /* right or wrong for one answer: a choice index for multiple choice, typed text for a number */
  function grade(item,given){
    if(given==null||given==='')return false;
    if(item.type==='mc')return Number(given)===item.answer;
    if(item.type==='num'){const v=parseNum(given),a=item.answer.value,tol=item.answer.tol??0.01;return Number.isFinite(v)&&(a===0?Math.abs(v)<1e-9:Math.abs(v-a)<=tol*Math.abs(a)+1e-12);}
    return false;
  }
  function score(paper,answers){
    let raw=0,max=0;const bySection=[],byUnit={};
    paper.sections.forEach((s,si)=>{let r=0,m=0;s.qs.forEach((q,qi)=>{const ok=grade(q.item,answers[si+'.'+qi]);m+=q.points;if(ok)r+=q.points;
      const u=byUnit[q.item.unit]||(byUnit[q.item.unit]={unit:q.item.unit,track:q.item.track,syl:q.item.syl,right:0,n:0});u.n++;if(ok)u.right++;});
      raw+=r;max+=m;bySection.push({raw:r,max:m});});
    const frac=max?raw/max:0,bands=(paper.scale?.bands||[]).slice().sort((a,b)=>b.min-a.min),band=bands.find(b=>frac>=b.min)||null;
    /* the weakest units: at least two questions, below 70 %, lowest first */
    const weak=Object.values(byUnit).filter(u=>u.n>=2&&u.right/u.n<0.7).sort((a,b)=>a.right/a.n-b.right/b.n||b.n-a.n).slice(0,3);
    return{raw,max,frac,band,bySection,byUnit:Object.values(byUnit),weak};
  }
  const unanswered=(paper,answers,si)=>paper.sections.reduce((n,s,i)=>si!=null&&i!==si?n:n+s.qs.filter((q,qi)=>answers[i+'.'+qi]==null||answers[i+'.'+qi]==='').length,0);

  /* ── storage (this device) ── */
  const CUR='hlMockCur',HIST='hlMockHist';
  const load=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k)||'null');return v??d;}catch(e){return d;}};
  const keep=(k,v)=>{try{if(v==null)localStorage.removeItem(k);else localStorage.setItem(k,JSON.stringify(v));}catch(e){}};

  /* ── the page ── */
  function mount(el,ctx){
    const lang=ctx.lang==='ko'?'ko':'en',t=T[lang],now=ctx.now||(()=>Date.now());
    let tick=0,defs=null;
    const done=()=>{ctx.typeset?.(el);ctx.height?.();};
    const stop=()=>{clearInterval(tick);tick=0;};
    const clock=ms=>{const s=Math.max(0,Math.ceil(ms/1000)),h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;return(h?h+':'+String(m).padStart(2,'0'):m)+':'+String(x).padStart(2,'0');};

    async function papers(){
      if(!defs){const r=await fetch('practice/mocks.json');if(!r.ok)throw new Error('mocks');const j=await r.json();
        const drafts=ctx.drafts===true;defs=(j.mocks||[]).filter(m=>m&&m.key&&(m.status==='live'||drafts&&m.status==='draft'));}
      return defs;
    }
    async function build(def){const tracks=new Set();for(const s of def.sections||[]){for(const r of s.items||[])tracks.add(r.track);if(s.pick)tracks.add(s.pick.track);}
      const by={};for(const k of tracks)by[k]=await ctx.loadItems(k);return assemble(def,by);}

    async function list(){
      stop();el.innerHTML=`<p>${t.loading}</p>`;
      let ps;try{ps=await papers();}catch(e){el.innerHTML=`<p>${t.failed}</p>`;done();return;}
      const cur=load(CUR,null),hist=load(HIST,[]),mine=ps.find(p=>p.key===cur?.key);
      const resume=mine?`<div class="mk-resume ds-card"><p><b>${t.resumeLine}</b> · ${esc(nm(mine.title,lang))}</p><p><button type="button" class="primary" data-mk="resume">${t.resume}</button> <button type="button" class="quiet" data-mk="discard">${t.discard}</button></p></div>`:'';
      const cards=ps.map(p=>{const n=(p.sections||[]).reduce((a,s)=>a+(s.items?.length||0)+(s.pick?.count||0),0),mins=(p.sections||[]).every(s=>s.minutes>0)?p.sections.reduce((a,s)=>a+s.minutes,0):p.minutes,last=hist.find(h=>h.key===p.key);
        return`<li class="mk-card"><button type="button" data-mk-open="${esc(p.key)}"><span class="mk-exam">${esc(p.exam)}</span><b>${esc(nm(p.title,lang))}</b><small>${mins} ${t.min} · ${n} ${t.qs}${last?` · ${t.history}: ${last.raw}/${last.max}${last.label?' ('+esc(last.label)+')':''}`:''}</small></button></li>`;}).join('');
      el.innerHTML=`<div class="mk">${resume}${ps.length?`<ul class="mk-list">${cards}</ul>`:`<div class="mk-empty"><p><b>${t.none}</b></p><p>${t.noneSub}</p></div>`}</div>`;
      el.querySelector('[data-mk="resume"]')?.addEventListener('click',()=>resumeRun(mine));
      el.querySelector('[data-mk="discard"]')?.addEventListener('click',()=>{if(confirm(t.discardAsk)){keep(CUR,null);list();}});
      el.querySelectorAll('[data-mk-open]').forEach(b=>b.onclick=()=>intro(ps.find(p=>p.key===b.dataset.mkOpen)));
      done();
    }
    async function intro(def){
      el.innerHTML=`<p>${t.loading}</p>`;let paper;try{paper=await build(def);}catch(e){paper=null;}
      if(!paper){el.innerHTML=`<p>${t.failed}</p><button type="button" data-mk="back">${t.again}</button>`;el.querySelector('[data-mk="back"]').onclick=list;done();return;}
      const n=paper.sections.reduce((a,s)=>a+s.qs.length,0);
      el.innerHTML=`<div class="mk mk-intro"><p class="eyebrow">${esc(paper.exam)}</p><h2>${esc(nm(paper.title,lang))}</h2><p>${paper.minutes} ${t.min} · ${n} ${t.qs}</p>
        ${paper.sections.length>1?`<ol class="mk-parts">${paper.sections.map((s,i)=>`<li>${esc(nm(s.title,lang)||t.section+' '+(i+1))} · ${s.qs.length} ${t.qs}${s.minutes?` · ${s.minutes} ${t.min}`:''}</li>`).join('')}</ol>`:''}
        <ul class="mk-rules">${t.rules.map(r=>`<li>${r}</li>`).join('')}${paper.sectional&&paper.sections.length>1?`<li>${t.sectional}</li>`:''}</ul>
        <p><button type="button" class="primary" data-mk="go">${t.start}</button> <button type="button" class="quiet" data-mk="back">${t.again}</button></p></div>`;
      el.querySelector('[data-mk="back"]').onclick=list;
      el.querySelector('[data-mk="go"]').onclick=()=>{const at=now(),cur={key:def.key,at,si:0,qi:0,answers:{},flags:{},ends:paper.sectional?[at+paper.sections[0].minutes*60000]:[at+paper.minutes*60000]};keep(CUR,cur);run(paper,cur);};
      done();
    }
    async function resumeRun(def){el.innerHTML=`<p>${t.loading}</p>`;let paper;try{paper=await build(def);}catch(e){paper=null;}const cur=load(CUR,null);
      if(!paper||!cur){keep(CUR,null);list();return;}run(paper,cur);}

    function run(paper,cur){
      stop();
      const deadline=()=>cur.ends[paper.sectional?cur.si:0];
      const save=()=>keep(CUR,cur);
      /* a part that ran out moves on to the next, timed from when the last one ended (so time away is not given back) */
      const timeUp=()=>{while(paper.sectional&&cur.si<paper.sections.length-1&&deadline()<=now()){const end=deadline();cur.si++;cur.qi=0;cur.ends[cur.si]=end+paper.sections[cur.si].minutes*60000;}
        if(deadline()<=now()){finish(true);return;}save();paint();};
      function paint(){
        const s=paper.sections[cur.si],q=s.qs[cur.qi],it=q.item,key=cur.si+'.'+cur.qi,given=cur.answers[key],last=cur.qi===s.qs.length-1,lastSection=cur.si===paper.sections.length-1;
        const grid=paper.sections.map((x,si)=>(!paper.sectional||si===cur.si)?x.qs.map((y,qi)=>{const k=si+'.'+qi,a=cur.answers[k]!=null&&cur.answers[k]!=='';
          return`<button type="button" class="mk-dot${a?' on':''}${cur.flags[k]?' fl':''}${si===cur.si&&qi===cur.qi?' cur':''}" data-go="${si}.${qi}" aria-label="${qi+1}${a?' ✓':''}${cur.flags[k]?' ⚑':''}">${qi+1}</button>`;}).join(''):'').join('');
        const body=it.type==='mc'?`<div class="mk-choices" role="radiogroup" aria-label="${t.answer}">${it.choices.map((c,i)=>`<label class="mk-ch${String(given)===String(i)?' on':''}"><input type="radio" name="mkc" value="${i}"${String(given)===String(i)?' checked':''}><span class="mk-l">${String.fromCharCode(65+i)}</span><span>${esc(c)}</span></label>`).join('')}</div>`
          :`<label class="mk-num"><span>${t.answer}</span><input type="text" inputmode="decimal" autocomplete="off" id="mkNum" value="${esc(given??'')}" placeholder="${t.numHint}">${it.answer?.unit?`<span class="mk-u">${esc(it.answer.unit)}</span>`:''}</label>`;
        el.innerHTML=`<div class="mk mk-run"><div class="mk-bar"><span class="mk-name">${esc(paper.exam)}${paper.sections.length>1?` · ${esc(nm(s.title,lang)||t.section+' '+(cur.si+1))}`:''}</span><span class="mk-time" role="timer" aria-label="${t.left}"><b id="mkClock">${clock(deadline()-now())}</b></span></div>
          <div class="mk-grid">${grid}</div>
          <section class="mk-q"><p class="mk-no">${cur.qi+1} / ${s.qs.length}${q.points>1?` · ${q.points}pt`:''}</p><div class="mk-text">${esc(it.q).replace(/\n/g,'<br>')}</div>${body}</section>
          <div class="mk-nav"><button type="button" data-mk="prev"${cur.qi===0?' disabled':''}>${t.prev}</button><button type="button" class="quiet" data-mk="flag" aria-pressed="${!!cur.flags[key]}">${cur.flags[key]?t.flagged:t.flag}</button>
            ${last?(lastSection||!paper.sectional?`<button type="button" class="primary" data-mk="submit">${t.submit}</button>`:`<button type="button" class="primary" data-mk="nextSection">${t.nextSection}</button>`):`<button type="button" class="primary" data-mk="next">${t.next}</button>`}</div>
          ${!last||!paper.sectional?`<p class="mk-foot"><button type="button" class="quiet" data-mk="submit">${t.submit}</button></p>`:''}</div>`;
        el.querySelectorAll('input[name=mkc]').forEach(r=>r.onchange=()=>{cur.answers[key]=Number(r.value);save();paint();});
        const num=el.querySelector('#mkNum');if(num)num.oninput=()=>{cur.answers[key]=num.value;save();};
        el.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{const[si,qi]=b.dataset.go.split('.').map(Number);cur.si=si;cur.qi=qi;save();paint();});
        const on=(k,f)=>el.querySelectorAll(`[data-mk="${k}"]`).forEach(b=>b.onclick=f);
        on('prev',()=>{cur.qi=Math.max(0,cur.qi-1);save();paint();});
        on('next',()=>{cur.qi=Math.min(s.qs.length-1,cur.qi+1);save();paint();});
        on('flag',()=>{cur.flags[key]=!cur.flags[key];save();paint();});
        on('nextSection',()=>{if(confirm(t.sectionAsk(unanswered(paper,cur.answers,cur.si)))){cur.si++;cur.qi=0;cur.ends[cur.si]=now()+paper.sections[cur.si].minutes*60000;save();paint();}});
        on('submit',()=>{if(confirm(t.submitAsk(unanswered(paper,cur.answers,paper.sectional?cur.si:null))))finish(false);});
        done();
      }
      paint();
      tick=setInterval(()=>{const left=deadline()-now(),c=el.querySelector('#mkClock');if(!c){stop();return;}c.textContent=clock(left);c.parentElement.classList.toggle('low',left<5*60000);if(left<=0)timeUp();},1000);
      if(deadline()-now()<=0)timeUp();
      function finish(auto){
        stop();const r=score(paper,cur.answers),label=r.band?nm(r.band,lang):'',used=Math.round((now()-cur.at)/60000);
        const hist=load(HIST,[]);hist.unshift({key:paper.key,at:cur.at,raw:r.raw,max:r.max,label});keep(HIST,hist.slice(0,30));keep(CUR,null);
        result(paper,cur,r,auto,used);
      }
    }
    function result(paper,cur,r,auto,used){
      const pct=Math.round(r.frac*100),unitName=u=>ctx.unitName?.(u)||u;
      el.innerHTML=`<div class="mk mk-result">${auto?`<p class="mk-note">${t.timeUp}</p>`:''}<p class="eyebrow">${esc(paper.exam)} · ${t.result}</p><h2>${esc(nm(paper.title,lang))}</h2>
        <div class="mk-score"><div><small>${t.raw}</small><b>${r.raw} / ${r.max}</b><span>${pct}%</span></div>${r.band?`<div class="mk-est"><small>${t.est}</small><b>${esc(nm(r.band,lang))}</b></div>`:''}<div><small>${t.used}</small><b>${used} ${t.min}</b></div></div>
        ${r.band?`<p class="mk-note">${esc(nm(paper.scale?.note,lang)||t.estNote)}</p>`:''}
        ${paper.sections.length>1?`<h3>${t.bySection}</h3><ul class="mk-bars">${paper.sections.map((s,i)=>`<li><span>${esc(nm(s.title,lang)||t.section+' '+(i+1))}</span><span class="mk-meter"><i style="width:${r.bySection[i].max?Math.round(100*r.bySection[i].raw/r.bySection[i].max):0}%"></i></span><b>${r.bySection[i].raw}/${r.bySection[i].max}</b></li>`).join('')}</ul>`:''}
        ${r.weak.length?`<h3>${t.weak}</h3><ul class="mk-weak">${r.weak.map(u=>`<li><span>${esc(unitName(u.unit))} · ${u.right}/${u.n}</span>${ctx.practise?`<button type="button" class="mini" data-pr="${esc(u.track)}|${esc(u.syl)}">${t.practise}</button>`:''}</li>`).join('')}</ul>`:''}
        <h3>${t.byUnit}</h3><ul class="mk-bars">${r.byUnit.map(u=>`<li><span>${esc(unitName(u.unit))}</span><span class="mk-meter"><i style="width:${Math.round(100*u.right/u.n)}%"></i></span><b>${u.right}/${u.n}</b></li>`).join('')}</ul>
        <details class="mk-review"><summary>${t.review}</summary><ol>${paper.sections.map((s,si)=>s.qs.map((q,qi)=>{const it=q.item,g=cur.answers[si+'.'+qi],ok=grade(it,g);
          const show=v=>v==null||v===''?t.blank:it.type==='mc'?String.fromCharCode(65+Number(v))+'. '+it.choices[Number(v)]:String(v)+(it.answer?.unit?' '+it.answer.unit:'');
          return`<li class="${ok?'ok':'no'}"><div class="mk-text">${esc(it.q).replace(/\n/g,'<br>')}</div><p><b>${t.yours}</b> ${esc(show(g))} ${ok?'✓':'✗'} · <b>${t.right}</b> ${esc(show(it.type==='mc'?it.answer:it.answer.value))}</p><div class="mk-sol"><b>${t.sol}</b> ${esc(it.sol||'')}</div></li>`;}).join('')).join('')}</ol></details>
        <p><button type="button" class="primary" data-mk="back">${t.again}</button></p></div>`;
      el.querySelector('[data-mk="back"]').onclick=list;
      el.querySelectorAll('[data-pr]').forEach(b=>b.onclick=()=>{const[track,syl]=b.dataset.pr.split('|');ctx.practise(track,syl);});
      el.querySelector('.mk-review')?.addEventListener('toggle',done);
      done();
    }
    list();
    return{stop};
  }

  const api={T,assemble,grade,score,parseNum,unanswered,seeded,mount};
  if(typeof window!=='undefined')window.HL_MOCK=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})();
