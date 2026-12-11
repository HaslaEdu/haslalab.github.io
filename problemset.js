/* 문제 (#/problems): every physics olympiad theory problem in the archive, rated for difficulty and sorted by field.
   Pick by field, contest, rating band or "near my rating"; open the paper, the solution or the timed exam with AI
   grading. The member's 기출 레이팅 moves only from checked results (community/src/problemset.js): a multiple-choice
   answer checked against the key on the server, a written answer graded on the server (practice.js opens the grading
   for the problem), or "못 풀겠어요" (S = 0, on purpose). The marks 풀었다 / 일부만 / 못 풀었다 are a personal checklist and
   move nothing. A guest's checklist stays in this browser and moves to the account at sign-in. A new member starts at
   their study level's start (hlStudyLevel). Data: practice/problemset.json (tools/problemset/build.cjs). */
(function(){
  'use strict';
  const STORE='hlProblemset',PAGE=60;
  /* the rating areas (learn-path.js RATING_AREAS); the list is built with them (tools/problemset/build.cjs) */
  const AREAS=[['mechanics','역학','Mechanics'],['em','전자기','Electromagnetism'],['thermal','열·통계','Thermal and statistical'],['optics','광학','Optics'],
    ['fluids','유체역학','Fluid mechanics'],['quantum','양자역학','Quantum mechanics'],['relativity','상대론','Relativity'],['solid','고체물리','Solid-state physics'],
    ['nuclear','핵물리','Nuclear physics'],['particle','입자물리','Particle physics'],['astro','천체','Astrophysics'],['experiment','실험','Experiment']];
  const FIELDS=AREAS.map(a=>a[0]);
  let data=null,dataP=null,stats={},mcIds={},noKey=['fma','physicsbowl','kphe'],me=null,C=null,shown=PAGE,open='';
  /* a guest keeps only the checklist (no rating: results are checked on the server) */
  const local=()=>{try{const v=JSON.parse(localStorage.getItem(STORE)||'{}');return v&&typeof v==='object'?{marks:v.marks||{}}:{marks:{}};}catch(e){return{marks:{}};}};
  const saveLocal=v=>{try{localStorage.setItem(STORE,JSON.stringify(v));}catch(e){}};
  const T=(a,b)=>C&&C.ko?a:b;
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const fieldName=f=>{const a=AREAS.find(x=>x[0]===f);return a?T(a[1],a[2]):f;};
  /* rating colours and tier names: a rating is easier to read as a colour band */
  const BANDS=[[0,'r0'],[1200,'r1'],[1400,'r2'],[1600,'r3'],[1900,'r4'],[2100,'r5'],[2400,'r6'],[3000,'r7']];
  const band=r=>BANDS.filter(b=>r>=b[0]).pop()[1];
  const tier=r=>{const i=BANDS.filter(b=>r>=b[0]).length-1;
    return [T('입문','Novice'),T('기초','Learner'),T('지역 대회','Regional'),T('국가 대회','National'),T('국가대표','Team'),T('메달권','Medalist'),T('금메달권','Gold'),T('전설','Legend')][i];};
  /* the study level (practice.js and the first questions keep it): a new member's 기출 레이팅 starts at its start */
  const LEVEL_START={L1:838,L2:913,L3:1194,L4:1825,L5:2450};
  const studyLevel=()=>{try{const v=localStorage.getItem('hlStudyLevel');if(/^L[1-5]$/.test(v||''))return v;}catch(e){}return 'L4';};
  /* how a problem is rated: 'mc' checked against a key on the server, 'mc_nokey' a choice problem with no key yet
     (checklist only), 'written' rated by a server grading */
  const kindOf=p=>mcIds[p.id]?'mc':noKey.includes(p.c)?'mc_nokey':'written';

  function load(){
    if(data)return Promise.resolve(data);
    if(!dataP)dataP=fetch('practice/problemset.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw new Error('load');return r.json();}).then(j=>{
      data={contests:j.contests,items:j.items.map(([id,c,y,code,title,field,tags,r,paper])=>({id,c,y,code,title,field,tags:tags||[],base:r,r,paper:!!paper}))};
      data.byId=new Map(data.items.map(p=>[p.id,p]));return data;}).catch(e=>{dataP=null;throw e;});
    return dataP;
  }
  const params=()=>new URLSearchParams(location.hash.split('?')[1]||'');
  function setParam(k,v){const q=params();if(v&&v!=='all')q.set(k,v);else q.delete(k);const s=q.toString(),to='#/problems'+(s?'?'+s:'');try{history.replaceState(null,'',to);}catch(e){}}
  const marks=()=>me?me.marks:local().marks;
  const markOf=id=>{const m=marks()[id];return typeof m==='string'?m:m?.r||'';};
  const myRating=()=>me?me.rating:LEVEL_START[studyLevel()];

  function view(ctx){
    C=ctx;shown=PAGE;
    const q=params(),tab=q.get('tab')==='rank'?'rank':'list';
    /* an Olympiad page (the Olympiad bar marks it); practice has its own problem list of HaslaLab problems */
    return `<div class="shell ps">
      <div class="phead ps-head"><h1>${T('올림피아드 기출','Olympiad problems')}</h1>
        <p class="sub">${T('국가·국제 물리올림피아드 기출을 분야와 난이도 레이팅으로 골라 푸세요. 기출 레이팅은 확인된 결과로만 바뀝니다: 객관식은 정답 확인, 주관식은 서버 채점, 그리고 “못 풀겠어요”. 풀었다·일부만·못 풀었다 표시는 내 체크리스트일 뿐 레이팅을 바꾸지 않습니다.','National and international physics olympiad problems, sorted by field and difficulty rating. Your problem rating moves only on checked results: a multiple-choice answer checked against the key, a written answer graded on the server, or "I can\'t solve it". The marks Solved, Partly and Not solved are your own checklist and do not change the rating.')}</p></div>
      <div class="ps-me" id="psMe" aria-live="polite"></div>
      <div class="ps-tabs" role="tablist">
        <a href="#/learn/practice?mode=list" role="tab" aria-selected="${tab==='list'}" class="${tab==='list'?'on':''}">${T('문제 목록','Problem list')}</a>
        <a href="#/rating">${T('레이팅 순위','Rating ranking')} →</a></div>
      <div id="psBody"><p class="ps-note" role="status">${T('문제를 불러오는 중…','Loading problems…')}</p></div>
    </div>`;
  }

  function meHtml(){
    const r=Math.round(myRating()),n=me?me.n:0,solved=Object.values(marks()).filter(m=>(m.r||m)==='solved').length;
    return `<div class="ps-mecard"><span class="ps-mel">${T('기출 레이팅','Problem rating')}</span><b class="ps-rt ${band(r)}">${r}</b><span class="ps-tier ${band(r)}">${tier(r)}</span>
      <span class="ps-mes">${T(`확인된 결과 ${n}문제 · 체크리스트 풀었음 ${solved}`,`${n} checked · ${solved} ticked as solved`)}${me&&me.rank?` · ${T(`${me.rank}위`,`#${me.rank}`)}`:''}</span></div>
      ${me?(n?'':`<p class="ps-guest">${T('처음 확인된 결과부터 내 학습 수준의 시작 레이팅에서 출발합니다.','Your rating starts at your study level\'s start with your first checked result.')}</p>`)
        :`<p class="ps-guest">${T('로그인하지 않으면 체크리스트만 이 기기에 남고 기출 레이팅은 생기지 않습니다. 로그인하면 정답 확인과 채점으로 레이팅이 생기고 순위에 올라갑니다.','Without signing in, only your checklist stays on this device and you have no problem rating. Sign in to get a rating from checked answers and gradings, and to join the ranking.')} <a href="#/login">${T('로그인','Sign in')}</a></p>`}`;
  }

  function filtered(){
    const q=params(),f=q.get('f')||'all',c=q.get('c')||'all',lv=q.get('lv')||'all',sort=q.get('sort')||'rec',hide=q.get('hide')==='1',text=(q.get('q')||'').trim().toLowerCase();
    const [lo,hi]={a:[0,1399],b:[1400,1899],c:[1900,2399],d:[2400,9999]}[lv]||[0,9999];
    let list=data.items.filter(p=>(f==='all'||p.field===f)&&(c==='all'||p.c===c)&&p.r>=lo&&p.r<=hi&&(!hide||markOf(p.id)!=='solved')&&
      (!text||text.split(/\s+/).every(w=>(p.title+' '+p.tags.join(' ')+' '+data.contests[p.c]+' '+p.y+' '+fieldName(p.field)).toLowerCase().includes(w))));
    const target=myRating()+100;
    const by={rec:(a,b)=>(!!markOf(a.id)-!!markOf(b.id))||Math.abs(a.r-target)-Math.abs(b.r-target)||b.y-a.y,
      easy:(a,b)=>a.r-b.r||b.y-a.y,hard:(a,b)=>b.r-a.r||b.y-a.y,new:(a,b)=>b.y-a.y||a.c.localeCompare(b.c)||a.code.localeCompare(b.code,'en',{numeric:true}),
      solved:(a,b)=>((stats[b.id]?.[1]||0)-(stats[a.id]?.[1]||0))||a.r-b.r};
    list.sort(by[sort]||by.rec);
    /* a link to one problem (#/problems?open=id, from home) shows it first, opened */
    const want=q.get('open'),i=want?list.findIndex(p=>p.id===want):-1;if(i>0)list.unshift(...list.splice(i,1));
    return list;
  }

  function listHtml(){
    const q=params(),f=q.get('f')||'all',contests=Object.entries(data.contests).filter(([k])=>data.items.some(p=>p.c===k));
    const count=k=>data.items.filter(p=>k==='all'||p.field===k).length;
    const sel=(name,val,opts,label)=>`<label class="ps-sel"><span>${label}</span><select data-p="${name}">${opts.map(([v,t])=>`<option value="${v}"${v===val?' selected':''}>${esc(t)}</option>`).join('')}</select></label>`;
    return `<div class="ps-fields" role="group" aria-label="${T('분야','Field')}">${['all',...FIELDS.filter(k=>count(k))].map(k=>`<button type="button" data-f="${k}" class="${k===f?'on':''}" aria-pressed="${k===f}">${k==='all'?T('전체','All'):fieldName(k)}<small>${count(k)}</small></button>`).join('')}</div>
      <div class="ps-tools">
        <label class="ps-q"><span class="sr">${T('검색','Search')}</span><input type="search" data-p="q" value="${esc(q.get('q')||'')}" placeholder="${T('제목, 주제, 대회, 연도','Title, topic, contest, year')}"></label>
        ${sel('c',q.get('c')||'all',[['all',T('모든 대회','All contests')],...contests.map(([k,n])=>[k,n])],T('대회','Contest'))}
        ${sel('lv',q.get('lv')||'all',[['all',T('모든 난이도','Any rating')],['a','~1399'],['b','1400–1899'],['c','1900–2399'],['d','2400+']],T('레이팅','Rating'))}
        ${sel('sort',q.get('sort')||'rec',[['rec',T('내 레이팅에 맞게','Near my rating')],['easy',T('쉬운 순','Easiest first')],['hard',T('어려운 순','Hardest first')],['new',T('최신 순','Newest first')],['solved',T('많이 푼 순','Most solved')]],T('정렬','Sort'))}
        <label class="ps-hide"><input type="checkbox" data-p="hide"${q.get('hide')==='1'?' checked':''}> ${T('푼 문제 숨기기','Hide solved')}</label>
      </div>
      <div id="psList"></div>`;
  }
  function rowHtml(p){
    const m=markOf(p.id),s=stats[p.id],src=`${esc(data.contests[p.c]||p.c)} ${esc(p.y)} · ${esc(p.code)}`;
    const st={solved:['✓',T('풀었음','Solved')],partial:['◐',T('일부 풀었음','Partly solved')],unsolved:['✗',T('못 풀었음','Not solved')]}[m];
    return `<li class="ps-row${open===p.id?' open':''}${m?' m-'+m:''}" data-id="${esc(p.id)}">
      <button type="button" class="ps-main" aria-expanded="${open===p.id}" data-toggle>
        <span class="ps-st" ${st?`title="${st[1]}"`:''} aria-label="${st?st[1]:T('아직 안 풂','Not tried')}">${st?st[0]:''}</span>
        <span class="ps-name"><span class="ps-t">${esc(p.title)}</span><span class="ps-src">${src}</span></span>
        <span class="ps-fl f-${p.field}">${fieldName(p.field)}</span>
        <span class="ps-tg">${p.tags.slice(0,2).map(t=>`<span>${esc(t)}</span>`).join('')}</span>
        <span class="ps-solv" title="${T('푼 사람','Solved by')}">${s?`✓ ${s[1]}`:''}</span>
        <span class="ps-r ${band(p.r)}" title="${tier(p.r)}">${p.r}</span>
      </button>
      ${open===p.id?detailHtml(p):''}</li>`;
  }
  function detailHtml(p){
    const s=stats[p.id],m=markOf(p.id),kind=kindOf(p),done=me?.checked?.[p.id];
    const btn=(r,label)=>`<button type="button" data-mark="${r}" class="${m===r?'on':''}" aria-pressed="${m===r}">${label}</button>`;
    /* what moves the rating: checked results only */
    let rate='';
    if(!me)rate=`<p class="ps-note">${T('기출 레이팅은 로그인하고 정답을 확인하거나 채점받을 때만 바뀝니다.','Your problem rating moves only when you sign in and check an answer or have it graded.')} <a href="#/login">${T('로그인','Sign in')}</a></p>`;
    else{
      const doneLine=done?`<p class="ps-done">${done.source==='giveup'?T('“못 풀겠어요”로 반영됨 (0점)','Counted as "I can\'t solve it" (0)'):done.source==='mc'?(done.s>=1?T('정답 확인: 맞음','Checked: right'):done.s>0?T(`정답 확인: ${Math.round(done.s*100)}% 맞음`,`Checked: ${Math.round(done.s*100)}% right`):T('정답 확인: 틀림','Checked: wrong')):T(`서버 채점 반영 (S = ${done.s})`,`Graded on the server (S = ${done.s})`)}. ${T('레이팅은 처음 확인된 결과로 한 번만 바뀝니다.','The rating moves once, on the first checked result.')}</p>`:'';
      const n=mcIds[p.id]||0;
      const check=kind==='mc'?(n===1?`<div class="ps-marks ps-ans" role="group" aria-label="${T('답 고르기','Pick your answer')}"><span>${T('답','Answer')}</span>${[1,2,3,4,5].map(k=>`<button type="button" data-ans="${k}">${'①②③④⑤'[k-1]}</button>`).join('')}</div>`
          :`<div class="ps-marks ps-ans"><label><span>${T(`답 ${n}개 (1–5, 비우면 0)`,`${n} answers (1–5, 0 for blank)`)}</span> <input type="text" inputmode="numeric" maxlength="${n+20}" data-answers placeholder="${'1234512345'.repeat(3).slice(0,n)}" aria-label="${T('답안','Answers')}"></label><button type="button" data-ansall>${T('정답 확인','Check')}</button></div>`)
        :kind==='mc_nokey'?`<p class="ps-note">${T('객관식 문제지만 아직 서버에 정답 키가 없어 레이팅에 반영할 수 없습니다. 체크리스트로만 기록하세요.','A multiple-choice problem with no answer key on the server yet, so it cannot move your rating. Use the checklist.')}</p>`
        :`<p class="ps-note">${T('주관식: 풀이를 사진으로 올려 서버 채점을 받으면 레이팅에 반영됩니다. 최종 답이 맞고 70% 이상이면 통과(1), 방법은 맞고 계산 실수만 있으면 0.85, 그 밖에는 채점 비율(최대 0.7).','Written: hand in your working as photos and the server grading moves your rating. Every final answer right and 70% or more is a pass (1); a right method with only a calculation slip is 0.85; otherwise the share of the marks, at most 0.7.')}</p>
          <a class="btn" href="#/learn/practice?mode=list&open=${encodeURIComponent(p.id)}&write=1" data-grade>${T('답안 채점받기','Get my answer graded')}</a>`;
      rate=`${doneLine}${check}<div class="ps-marks"><button type="button" data-giveup class="ps-giveup">${T('못 풀겠어요','I can\'t solve it')}</button><small>${T('레이팅이 내려갑니다 (0점으로 반영)','Lowers your rating (counted as 0)')}</small></div>`;
    }
    return `<div class="ps-detail">
      <div class="ps-open" data-links><span class="ps-note">${T('여는 중…','Opening…')}</span></div>
      <p class="ps-meta">${T('분야','Field')}: ${fieldName(p.field)}${p.tags.length?' · '+p.tags.map(esc).join(', '):''}<br>
        ${T(`레이팅 ${p.r}`,`Rating ${p.r}`)}${p.r!==p.base?T(` (시작 ${p.base}, 확인된 결과로 조정)`,` (started at ${p.base}, adjusted by checked results)`):T(' (AI가 문제지를 읽고 매긴 시작 레이팅)',' (starting rating an AI gave after reading the paper)')}
        ${s?` · ${T(`체크리스트: ${s[0]}명 중 ${s[1]}명 풀었음, ${s[2]}명 일부`,`Checklists: ${s[1]} of ${s[0]} solved, ${s[2]} partly`)}`:''}</p>
      <div class="ps-rate"><b>${T('레이팅에 반영','Counts for your rating')}</b>${rate}</div>
      <div class="ps-marks ps-check" role="group" aria-label="${T('내 체크리스트','My checklist')}"><span>${T('내 체크리스트 (레이팅 변화 없음)','My checklist (no rating change)')}</span>
        ${btn('solved',T('풀었다','Solved'))}${btn('partial',T('일부만','Partly'))}${btn('unsolved',T('못 풀었다','Not solved'))}${m?`<button type="button" data-mark="clear" class="ps-clear">${T('표시 지우기','Clear')}</button>`:''}</div>
      <p class="ps-msg" role="status"></p></div>`;
  }
  function paintList(){
    const box=document.getElementById('psList');if(!box)return;
    const list=filtered(),page=list.slice(0,shown);
    box.innerHTML=`<p class="ps-count">${T(`${list.length}문제`,`${list.length} problems`)}</p>
      ${list.length?`<ol class="ps-rows">${page.map(rowHtml).join('')}</ol>`:`<p class="ps-note">${T('조건에 맞는 문제가 없습니다.','No problem matches.')}</p>`}
      ${list.length>shown?`<button type="button" class="btn ghost ps-more" data-more>${T(`더 보기 (${list.length-shown}문제 남음)`,`Show more (${list.length-shown} left)`)}</button>`:''}`;
    if(open)fillLinks();
  }
  async function fillLinks(){
    const row=document.querySelector(`.ps-row[data-id="${CSS.escape(open)}"] [data-links]`),p=data.byId.get(open);if(!row||!p)return;
    let L={};try{L=await C.links(p.c,p.y,p.code)||{};}catch(e){}
    if(!row.isConnected)return;
    const a=(href,label,main,ext)=>href?`<a class="btn${main?'':' ghost'}" href="${esc(href)}"${ext?' target="_blank" rel="noopener"':''}>${label}</a>`:'';
    row.innerHTML=(a(L.paper,T('문제지','Problem'),true,true)+a(L.sol,T('해설','Solution'),false,true)+a(L.exam,T('시간 재고 풀기 · AI 채점','Timed attempt · AI grading'),false)+a(L.year,T('이 해의 문제 모두','All problems that year'),false))||
      `<span class="ps-note">${T('문제지를 찾지 못했습니다.','No paper found.')}</span>`;
  }
  function rankHtml(rows){
    if(!rows.length)return `<p class="ps-note">${T('아직 순위에 오른 사람이 없습니다. 세 문제 이상 확인된 결과(정답 확인·채점·못 풀겠어요)가 있으면 올라갑니다.','No one is ranked yet. Three checked results (an answer checked, a grading, or "I can\'t solve it") put you here.')}</p>`;
    return `<p class="ps-count">${T('확인된 결과가 세 문제 이상인 회원','Members with at least three checked results')}</p><ol class="ps-rank">${rows.map(u=>`<li class="${me&&me.id===u.id?'me':''}"><span class="ps-rk">${u.rank}</span>
      <span class="ps-who">${C.av?C.av(u.nickname,'ps-av',u.av):''}<b>${esc(u.nickname)}</b></span><span class="ps-tier ${band(u.rating)}">${tier(u.rating)}</span>
      <span class="ps-sv">${T(`${u.solved}문제`,`${u.solved} solved`)}</span><b class="ps-rt ${band(u.rating)}">${u.rating}</b></li>`).join('')}</ol>`;
  }

  async function mount(ctx){
    C=ctx;open=params().get('open')||'';
    const body=document.getElementById('psBody'),meBox=document.getElementById('psMe');if(!body)return;
    const tab=params().get('tab')==='rank'?'rank':'list';
    let user=null;
    try{[,user]=await Promise.all([load(),C.me().catch(()=>null)]);}catch(e){if(C.here())body.innerHTML=`<p class="ps-note" role="alert">${T('문제 목록을 불러오지 못했습니다. 새로 고쳐 주세요.','The problem list could not load. Please reload.')}</p>`;return;}
    if(!C.here())return;
    if(user){try{me=await C.api('GET','/problemset/me?level='+studyLevel());me.id=user.id;me.checked=me.checked||{};await moveGuestMarks();}catch(e){me=null;}}else me=null;
    C.api('GET','/problemset/stats').then(r=>{stats=r.problems||{};mcIds=r.mc||{};if(Array.isArray(r.mc_no_key))noKey=r.mc_no_key;for(const p of data.items){p.r=stats[p.id]?.[3]||p.base;}if(C.here()&&tab==='list')paintList();},()=>{});
    if(!C.here())return;
    meBox.innerHTML=meHtml();
    /* the one rating ranking is #/rating (learners with the same goal); the old tab address goes there */
    if(tab==='rank'){location.replace('#/rating');return;}
    if(false){
      body.innerHTML=`<p class="ps-note" role="status">${T('불러오는 중…','Loading…')}</p>`;
      try{const r=await C.api('GET','/problemset/leaderboard');if(C.here())body.innerHTML=rankHtml(r.users||[]);}catch(e){if(C.here())body.innerHTML=`<p class="ps-note" role="alert">${T('순위를 불러오지 못했습니다.','The ranking could not load.')}</p>`;}
      return;
    }
    body.innerHTML=listHtml();paintList();
    let timer=0;
    body.addEventListener('input',e=>{const k=e.target.dataset.p;if(!k)return;
      const v=e.target.type==='checkbox'?(e.target.checked?'1':''):e.target.value;
      clearTimeout(timer);timer=setTimeout(()=>{setParam(k,v);shown=PAGE;paintList();},k==='q'?200:0);});
    body.addEventListener('click',async e=>{
      const f=e.target.closest('[data-f]');
      if(f){setParam('f',f.dataset.f);body.querySelectorAll('[data-f]').forEach(b=>{const on=b===f;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);});shown=PAGE;paintList();return;}
      if(e.target.closest('[data-more]')){shown+=PAGE;paintList();return;}
      const row=e.target.closest('.ps-row');if(!row)return;
      if(e.target.closest('[data-toggle]')){open=open===row.dataset.id?'':row.dataset.id;paintList();return;}
      const mk=e.target.closest('[data-mark]');if(mk){await mark(row.dataset.id,mk.dataset.mark,row);return;}
      const an=e.target.closest('[data-ans]');if(an){await checked(row,'/problemset/answer',{id:row.dataset.id,answer:+an.dataset.ans});return;}
      if(e.target.closest('[data-ansall]')){const v=(row.querySelector('[data-answers]')?.value||'').replace(/[^0-5]/g,'').split('').map(Number);
        await checked(row,'/problemset/answer',{id:row.dataset.id,answers:v});return;}
      if(e.target.closest('[data-giveup]')){
        if(!confirm(T('“못 풀겠어요”는 이 문제를 0점으로 반영해 기출 레이팅을 내립니다. 계속할까요?','"I can\'t solve it" counts this problem as 0 and lowers your problem rating. Continue?')))return;
        await checked(row,'/problemset/giveup',{id:row.dataset.id});}
    });
  }
  /* the checklist: kept on the account (or this browser for a guest), never rated */
  async function mark(id,result,row){
    const p=data.byId.get(id),msg=row.querySelector('.ps-msg');
    if(me){
      try{await C.api('POST','/problemset/mark',{id,result,level:studyLevel()});if(result==='clear')delete me.marks[id];else me.marks[id]=result;}
      catch(e){if(msg)msg.textContent=T('저장하지 못했습니다. 잠시 뒤 다시 해 주세요.','Could not save. Try again in a moment.');return;}
    }else{
      const L=local(),old=L.marks[id];
      if(result==='clear'){if(old)old.r='none';}else if(!old)L.marks[id]={r:result,t:Date.now()};else old.r=result;
      saveLocal(L);
    }
    redraw(p,row,T('체크리스트에 기록했습니다. 레이팅은 바뀌지 않습니다.','Saved to your checklist. Your rating does not change.'));
  }
  /* a checked result: an answer checked against the key, or "I can't solve it" */
  async function checked(row,path,body){
    const id=row.dataset.id,p=data.byId.get(id),msg=row.querySelector('.ps-msg'),before=Math.round(myRating());
    if(!me)return;
    let r;try{r=await C.api('POST',path,{...body,level:studyLevel()});}
    catch(e){if(msg)msg.textContent=e&&/bad_answer/.test(String(e.message||e.code||''))?T('답을 다시 확인해 주세요.','Please check your answers.'):T('저장하지 못했습니다. 잠시 뒤 다시 해 주세요.','Could not save. Try again in a moment.');return;}
    if(r.counted){me.n++;me.checked[id]={source:r.source,s:r.s};}
    else if(!me.checked[id])me.checked[id]={source:r.source,s:r.s};
    me.rating=r.rating;if(r.problem)p.r=r.problem.rating;
    const ans=r.accepted?(r.correct?T('맞았습니다. ','Right. '):T(`틀렸습니다. 정답: ${r.accepted.map(a=>a.length?a.join('/'):T('모두 정답','any')).join(', ')}. `,`Wrong. Key: ${r.accepted.map(a=>a.length?a.join('/'):'any').join(', ')}. `)):'';
    const d=Math.round(r.rating)-before;
    redraw(p,row,ans+(r.counted?T(`레이팅 ${before} → ${before+d} (${d>=0?'+':''}${d})`,`Rating ${before} → ${before+d} (${d>=0?'+':''}${d})`):T('이미 확인된 문제라 레이팅은 그대로입니다.','Already checked: your rating stays.')));
  }
  function redraw(p,row,text){
    const meBox=document.getElementById('psMe');if(meBox)meBox.innerHTML=meHtml();
    /* only this row is drawn again, so the problem stays where it is until the list is next sorted */
    const tmp=document.createElement('ol');tmp.innerHTML=rowHtml(p);const fresh=tmp.firstElementChild;
    row.replaceWith(fresh);const m2=fresh.querySelector('.ps-msg');if(m2)m2.textContent=text;fillLinks();
  }
  /* at sign-in a guest's checklist goes to the account, oldest first */
  async function moveGuestMarks(){
    const L=local(),list=Object.entries(L.marks).filter(([id,m])=>m&&m.r&&m.r!=='none'&&!me.marks[id]&&data.byId.has(id)).sort((a,b)=>(a[1].t||0)-(b[1].t||0)).slice(0,100);
    if(!list.length)return;
    for(const [id,m] of list){try{await C.api('POST','/problemset/mark',{id,result:m.r,level:studyLevel()});me.marks[id]=m.r;}catch(e){return;}}
    saveLocal({marks:{}});
  }

  window.HL_PROBLEMSET={view,mount,load,band,tier,items:()=>data?data.items:null,
    contestName:c=>data?.contests[c]||c,fieldName:(f,ko)=>{const a=AREAS.find(x=>x[0]===f);return a?a[ko?1:2]:f;},
    /* home: a few unmarked problems near the visitor's rating */
    async pick(n=5){await load();const t=myRating()+100;return data.items.filter(p=>!markOf(p.id)&&p.paper).sort((a,b)=>Math.abs(a.r-t)-Math.abs(b.r-t)).slice(0,40).sort(()=>Math.random()-.5).slice(0,n);}};
})();
