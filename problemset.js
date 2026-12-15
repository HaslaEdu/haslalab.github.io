/* 문제 (#/problems): every physics olympiad theory problem in the archive, rated for difficulty and sorted by field.
   Pick by field, contest, rating band or "near my rating"; open the paper, the solution or the timed exam with AI
   grading; mark the result and the member's rating moves (community/src/problemset.js). A guest's marks stay in this
   browser and move to the account at sign-in. Data: practice/problemset.json (tools/problemset/build.cjs). */
(function(){
  'use strict';
  const STORE='hlProblemset',PAGE=60;
  /* the rating areas (learn-path.js RATING_AREAS); the list is built with them (tools/problemset/build.cjs) */
  const AREAS=[['mechanics','역학','Mechanics'],['em','전자기','Electromagnetism'],['thermal','열·통계','Thermal and statistical'],['optics','광학','Optics'],
    ['fluids','유체역학','Fluid mechanics'],['quantum','양자역학','Quantum mechanics'],['relativity','상대론','Relativity'],['solid','고체물리','Solid-state physics'],
    ['nuclear','핵물리','Nuclear physics'],['particle','입자물리','Particle physics'],['astro','천체','Astrophysics'],['experiment','실험','Experiment']];
  const FIELDS=AREAS.map(a=>a[0]);
  let data=null,dataP=null,stats={},me=null,C=null,shown=PAGE,open='';
  const local=()=>{try{const v=JSON.parse(localStorage.getItem(STORE)||'{}');return v&&typeof v==='object'?{marks:v.marks||{},rating:Number(v.rating)||1200,n:v.n|0}:{marks:{},rating:1200,n:0};}catch(e){return{marks:{},rating:1200,n:0};}};
  const saveLocal=v=>{try{localStorage.setItem(STORE,JSON.stringify(v));}catch(e){}};
  const T=(a,b)=>C&&C.ko?a:b;
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const fieldName=f=>{const a=AREAS.find(x=>x[0]===f);return a?T(a[1],a[2]):f;};
  /* rating colours and tier names: a rating is easier to read as a colour band */
  const BANDS=[[0,'r0'],[1200,'r1'],[1400,'r2'],[1600,'r3'],[1900,'r4'],[2100,'r5'],[2400,'r6'],[3000,'r7']];
  const band=r=>BANDS.filter(b=>r>=b[0]).pop()[1];
  const tier=r=>{const i=BANDS.filter(b=>r>=b[0]).length-1;
    return [T('입문','Novice'),T('기초','Learner'),T('지역 대회','Regional'),T('국가 대회','National'),T('국가대표','Team'),T('메달권','Medalist'),T('금메달권','Gold'),T('전설','Legend')][i];};
  const RESULTS={solved:1,partial:0.5,unsolved:0};
  /* the same step as the server, for a guest's marks kept in the browser */
  function step(u,p,s){const e=1/(1+10**((p-u.rating)/400)),k=u.n<15?48:u.n<40?32:20;return u.rating+k*(s-e);}

  const indian=()=>{try{return localStorage.getItem('hlCountry')==='IN';}catch(e){return false;}};
  /* the papers each goal (purpose.js) practises with: contest prep the high-school contests, a physics major the student
     contests, JEE its own papers (India only), the olympiad every olympiad; AP and school use the contest set as the
     nearest step up. No goal chosen: the olympiads. */
  const GOAL_CONTESTS={contest:['fma','physicsbowl','bpho','cphoprelim','kphe'],ap:['fma','physicsbowl','bpho'],school:['fma','physicsbowl','bpho','kphe'],
    univ:['plancks','ortvay','baupc','physcup','capphysics'],jee:['jeem','jeea','inpho']};
  const NOT_OLY=new Set(['fma','physicsbowl','bpho','cphoprelim','kphe','plancks','ortvay','baupc','capphysics','jeem','jeea']);
  function goals(){try{const v=JSON.parse(localStorage.getItem('hlPurposes')||'[]');return Array.isArray(v)?v.filter(k=>typeof k==='string'):[];}catch(e){return [];}}
  function goalFilter(list){
    const g=list.filter(k=>k==='olympiad'||GOAL_CONTESTS[k]);if(!g.length)g.push('olympiad');
    const sets=g.map(k=>k==='olympiad'?(c=>!NOT_OLY.has(c)):(c=>GOAL_CONTESTS[k].includes(c)));
    return {goals:g,test:c=>sets.some(f=>f(c))};
  }
  function load(){
    if(data)return Promise.resolve(data);
    if(!dataP)dataP=fetch('practice/problemset.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw new Error('load');return r.json();}).then(j=>{
      /* JEE papers are for learners in India only (the country kept on this device, hlCountry) */
      const jeeOk=indian(),jee=c=>c==='jeem'||c==='jeea';
      data={contests:Object.fromEntries(Object.entries(j.contests).filter(([c])=>jeeOk||!jee(c))),
        items:j.items.filter(([,c])=>jeeOk||!jee(c)).map(([id,c,y,code,title,field,tags,r,paper])=>({id,c,y,code,title,field,tags:tags||[],base:r,r,paper:!!paper}))};
      data.byId=new Map(data.items.map(p=>[p.id,p]));return data;}).catch(e=>{dataP=null;throw e;});
    return dataP;
  }
  const params=()=>new URLSearchParams(location.hash.split('?')[1]||'');
  function setParam(k,v){const q=params();if(v&&v!=='all')q.set(k,v);else q.delete(k);const s=q.toString(),to='#/problems'+(s?'?'+s:'');try{history.replaceState(null,'',to);}catch(e){}}
  const marks=()=>me?me.marks:local().marks;
  const markOf=id=>{const m=marks()[id];return typeof m==='string'?m:m?.r||'';};
  const myRating=()=>me?me.rating:local().rating;

  function view(ctx){
    C=ctx;shown=PAGE;
    const q=params(),tab=q.get('tab')==='rank'?'rank':'list';
    /* an Olympiad page (the Olympiad bar marks it); practice has its own problem list of HaslaLab problems */
    return `<div class="shell ps">
      <div class="phead ps-head"><h1>${T('올림피아드 기출','Olympiad problems')}</h1>
        <p class="sub">${T('국가·국제 물리올림피아드 기출을 분야와 난이도 레이팅으로 골라 푸세요. 결과를 표시하면 내 레이팅이 바뀝니다.','National and international physics olympiad problems, sorted by field and difficulty rating. Mark how it went and your rating moves.')}</p></div>
      <div class="ps-me" id="psMe" aria-live="polite"></div>
      <div class="ps-tabs" role="tablist">
        <a href="#/learn/practice?mode=list" role="tab" aria-selected="${tab==='list'}" class="${tab==='list'?'on':''}">${T('문제 목록','Problem list')}</a>
        <a href="#/rating">${T('레이팅 순위','Rating ranking')} →</a></div>
      <div id="psBody"><p class="ps-note" role="status">${T('문제를 불러오는 중…','Loading problems…')}</p></div>
    </div>`;
  }

  function meHtml(){
    const r=Math.round(myRating()),n=me?me.n:local().n,solved=Object.values(marks()).filter(m=>(m.r||m)==='solved').length;
    return `<div class="ps-mecard"><span class="ps-mel">${T('내 레이팅','My rating')}</span><b class="ps-rt ${band(r)}">${r}</b><span class="ps-tier ${band(r)}">${tier(r)}</span>
      <span class="ps-mes">${T(`표시 ${n}문제 · 푼 문제 ${solved}`,`${n} marked · ${solved} solved`)}${me&&me.rank?` · ${T(`${me.rank}위`,`#${me.rank}`)}`:''}</span></div>
      ${me?'':`<p class="ps-guest">${T('로그인하지 않으면 결과가 이 기기에만 남습니다. 로그인하면 계정으로 옮기고 순위에 올라갑니다.','Without signing in, your marks stay on this device. Sign in to keep them on your account and join the ranking.')} <a href="#/login">${T('로그인','Sign in')}</a></p>`}`;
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
    const s=stats[p.id],m=markOf(p.id);
    const btn=(r,label)=>`<button type="button" data-mark="${r}" class="${m===r?'on':''}" aria-pressed="${m===r}">${label}</button>`;
    return `<div class="ps-detail">
      <div class="ps-open" data-links><span class="ps-note">${T('여는 중…','Opening…')}</span></div>
      <p class="ps-meta">${T('분야','Field')}: ${fieldName(p.field)}${p.tags.length?' · '+p.tags.map(esc).join(', '):''}<br>
        ${T(`레이팅 ${p.r}`,`Rating ${p.r}`)}${p.r!==p.base?T(` (시작 ${p.base}, 푼 사람 결과로 조정)`,` (started at ${p.base}, adjusted by solvers' results)`):T(' (AI가 문제지를 읽고 매긴 시작 레이팅)',' (starting rating an AI gave after reading the paper)')}
        ${s?` · ${T(`${s[0]}명 중 ${s[1]}명이 풀었고 ${s[2]}명이 일부 풀었습니다`,`${s[1]} of ${s[0]} solved, ${s[2]} partly`)}`:''}</p>
      <div class="ps-marks" role="group" aria-label="${T('결과 표시','Mark your result')}"><span>${T('어땠나요?','How did it go?')}</span>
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
    if(!rows.length)return `<p class="ps-note">${T('아직 순위에 오른 사람이 없습니다. 세 문제 이상 결과를 표시하면 올라갑니다.','No one is ranked yet. Mark three problems to appear here.')}</p>`;
    return `<p class="ps-count">${T('세 문제 이상 결과를 표시한 회원','Members with at least three marked problems')}</p><ol class="ps-rank">${rows.map(u=>`<li class="${me&&me.id===u.id?'me':''}"><span class="ps-rk">${u.rank}</span>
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
    if(user){try{me=await C.api('GET','/problemset/me');me.id=user.id;await moveGuestMarks();}catch(e){me=null;}}else me=null;
    C.api('GET','/problemset/stats').then(r=>{stats=r.problems||{};for(const p of data.items){p.r=stats[p.id]?.[3]||p.base;}if(C.here()&&tab==='list')paintList();},()=>{});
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
      const mk=e.target.closest('[data-mark]');if(mk)await mark(row.dataset.id,mk.dataset.mark,row);
    });
  }
  async function mark(id,result,row){
    const p=data.byId.get(id),msg=row.querySelector('.ps-msg');
    const before=Math.round(myRating());
    if(me){
      try{const r=await C.api('POST','/problemset/mark',{id,result});
        if(result==='clear')delete me.marks[id];else me.marks[id]=result;
        if(r.first)me.n++;me.rating=r.rating;if(r.problem){p.r=r.problem.rating;}
        say(msg,r.first?r.delta:null,before);}
      catch(e){if(msg)msg.textContent=T('저장하지 못했습니다. 잠시 뒤 다시 해 주세요.','Could not save. Try again in a moment.');return;}
    }else{
      const L=local(),old=L.marks[id];let delta=null;
      if(result==='clear'){if(old)old.r='none';}
      else if(!old){const nr=step(L,p.base,RESULTS[result]);delta=Math.round(nr)-before;L.rating=nr;L.n++;L.marks[id]={r:result,t:Date.now()};}
      else old.r=result;
      saveLocal(L);say(msg,delta,before);
    }
    const meBox=document.getElementById('psMe');if(meBox)meBox.innerHTML=meHtml();
    /* only this row is drawn again, so the problem stays where it is until the list is next sorted */
    const text=msg?msg.textContent:'',tmp=document.createElement('ol');tmp.innerHTML=rowHtml(p);const fresh=tmp.firstElementChild;
    row.replaceWith(fresh);const m2=fresh.querySelector('.ps-msg');if(m2)m2.textContent=text;fillLinks();
  }
  function say(el,delta,before){
    if(!el)return;
    el.textContent=delta==null?T('표시를 바꿨습니다. 레이팅은 처음 표시한 결과로만 계산합니다.','Mark changed. Your rating counts only the first mark of each problem.')
      :T(`레이팅 ${before} → ${before+delta} (${delta>=0?'+':''}${delta})`,`Rating ${before} → ${before+delta} (${delta>=0?'+':''}${delta})`);
  }
  /* at sign-in a guest's marks go to the account, oldest first, so the rating is worked out the same way */
  async function moveGuestMarks(){
    const L=local(),list=Object.entries(L.marks).filter(([id,m])=>m&&m.r&&m.r!=='none'&&!me.marks[id]&&data.byId.has(id)).sort((a,b)=>(a[1].t||0)-(b[1].t||0)).slice(0,100);
    if(!list.length)return;
    for(const [id,m] of list){try{const r=await C.api('POST','/problemset/mark',{id,result:m.r});me.marks[id]=m.r;me.rating=r.rating;if(r.first)me.n++;}catch(e){return;}}
    saveLocal({marks:{},rating:1200,n:0});
  }

  window.HL_PROBLEMSET={view,mount,load,band,tier,items:()=>data?data.items:null,
    contestName:c=>data?.contests[c]||c,fieldName:(f,ko)=>{const a=AREAS.find(x=>x[0]===f);return a?a[ko?1:2]:f;},
    /* home: a few unmarked problems near the visitor's rating */
    /* problems near my rating among the papers my goals practise with (goalFilter); with too few there, any paper */
    /* api (index.html cmApi, signed in): my rating on the account and the problems' current ratings, as the list shows them */
    async pick(n=5,api){await load();
      if(api){await Promise.all([me?0:api('GET','/problemset/me').then(r=>{if(r&&Number.isFinite(+r.rating)){r.marks=r.marks||{};me=r;}},()=>{}),
        Object.keys(stats).length?0:api('GET','/problemset/stats').then(r=>{stats=r.problems||{};for(const p of data.items)p.r=stats[p.id]?.[3]||p.base;},()=>{})]);}
      const t=myRating()+100,G=goalFilter(goals());
      /* a ladder around my rating (one a step easier, then up to three steps harder), not n problems of the same rating:
         ratings come in steps of 100, so the n nearest would all read the same number */
      const near=list=>{const steps=[-100,0,100,200,300,-200,400],out=[],used=new Set();
        for(const d of steps){if(out.length>=n)break;const want=Math.round((t+d)/100)*100,pool=list.filter(p=>p.r===want&&!used.has(p.id));
          if(pool.length){const p=pool[Math.floor(Math.random()*pool.length)];used.add(p.id);out.push(p);}}
        if(out.length<n)list.filter(p=>!used.has(p.id)).sort((a,b)=>Math.abs(a.r-t)-Math.abs(b.r-t)).slice(0,n-out.length).forEach(p=>out.push(p));
        return out.sort((a,b)=>a.r-b.r);};
      const open=data.items.filter(p=>!markOf(p.id)&&p.paper),mine=open.filter(p=>G.test(p.c));
      return near(mine.length>=n?mine:open);},
    goals:()=>goalFilter(goals()).goals,
    /* my rating and how many problems it rests on (none yet: the starting 1200) */
    rating:()=>({r:Math.round(myRating()),n:me?me.n|0:local().n})};
})();
