/* The study roadmap (#/learn/roadmap), the courses (#/learn/courses) and the contest calendar (#/olympiad/schedule):
   reference pages drawn from data/roadmap.json, data/courses.json (tools/build-courses.cjs) and data/schedule.json.
   Each view returns its frame at once and fills it when the data arrives.
   window.HL_GUIDES = {roadmapView, roadmapMount, coursesView, coursesMount, scheduleView, scheduleMount}. */
(function(){
  'use strict';
  const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const ko=()=>typeof lang==='undefined'||lang==='ko';
  const get=(()=>{const cache={};return f=>cache[f]||(cache[f]=fetch(f,{cache:'no-cache'}).then(r=>{if(!r.ok)throw new Error(f);return r.json();}).catch(e=>{delete cache[f];throw e;}));})();
  const hostText=h=>!h?'':typeof h==='string'?h:(ko()?h.ko:h.en)||h.en||h.ko||'';
  const safe=u=>/^https:\/\/[^\s"'<>]+$/.test(u||'')?u:'';
  /* where each stage meets HaslaLab's own practice */
  /* each stage's practice on the site: the study level it matches (practice-tools.js STUDY_LEVELS), then its tracks */
  const LV=(k,ko,en)=>['#/learn/practice?mode=custom&level='+k,{ko:'레벨 '+k.slice(1)+' · '+ko+' 문제',en:'Level '+k.slice(1)+' · '+en+' problems'}];
  const LIST=(ko,en)=>['#/learn/practice?mode=list',{ko,en}];
  const INDIA=(()=>{try{return localStorage.getItem('hlCountry')==='IN';}catch(e){return false;}})();
  const OURS={
    start:[LV('L1','고등학교','High school'),['#/learn/concepts',{ko:'개념 시뮬레이션',en:'Concept simulations'}]],
    school:[LV('L1','고등학교','High school'),LV('L2','AP','AP'),['#/learn/practice?mode=tracks&track=ap1',{ko:'AP Physics 1',en:'AP Physics 1'}],['#/learn/practice?mode=tracks&track=ap2',{ko:'AP Physics 2',en:'AP Physics 2'}]],
    /* JEE is India's own exam: named and offered there only */
    exam:[LV('L2','AP','AP'),['#/learn/practice?mode=tracks&track=apcm',{ko:'AP Physics C: 역학',en:'AP Physics C: Mechanics'}],...(INDIA?[['#/learn/practice?mode=tracks&track=jeem',{ko:'JEE Main',en:'JEE Main'}]]:[])],
    olympiad1:[LV('L3','경시대회','Contests'),['#/learn/practice?mode=tracks&track=fma',{ko:'F=ma 형식',en:'F=ma style'}],LIST('레이팅 문제 목록','Rated problem list')],
    olympiad2:[LV('L4','올림피아드','Olympiad'),['#/learn/practice?mode=tracks&track=usapho',{ko:'USAPhO 형식',en:'USAPhO style'}],LIST('올림피아드 기출 (레이팅순)','Olympiad papers by rating'),['#/comps',{ko:'대회 아카이브',en:'Contest archive'}]],
    undergrad:[LV('L5','전공 물리','Physics major'),['#/learn/practice?mode=bank',{ko:'교재 · 대학 문제',en:'Textbook and university problems'}],['#/learn/compute',{ko:'계산물리',en:'Computational physics'}]],
    upper:[LV('L5','전공 물리','Physics major'),['#/learn/practice?mode=bank',{ko:'교재 · 대학 문제 (★4–5)',en:'Textbook problems (★4–5)'}]]
  };
  const STAGE={start:{ko:'처음 배우는 물리',en:'A first physics course'},school:{ko:'고등학교 물리',en:'High-school physics'},exam:INDIA?{ko:'입시: AP · JEE',en:'Entrance exams: AP, JEE'}:{ko:'AP',en:'AP'},
    olympiad1:{ko:'올림피아드 1단계: F=ma · 국내 예선',en:'Olympiad, first round: F=ma and national qualifiers'},olympiad2:{ko:'올림피아드 2단계: USAPhO · APhO · IPhO',en:'Olympiad, final rounds: USAPhO, APhO, IPhO'},
    undergrad:{ko:'학부 1–2학년',en:'University, years 1–2'},upper:{ko:'학부 3–4학년',en:'University, years 3–4'}};
  const stageName=k=>STAGE[k]?(ko()?STAGE[k].ko:STAGE[k].en):k;
  const KIND={handout:{ko:'핸드아웃',en:'Handout'},book:{ko:'책',en:'Book'},course:{ko:'강의',en:'Course'},problems:{ko:'문제',en:'Problems'},video:{ko:'영상',en:'Video'},tool:{ko:'도구',en:'Tool'}};
  const pick=(o,k)=>ko()?(o[k+'_ko']||o[k]):(o[k]||o[k+'_ko']);
  /* tabs: the roadmap's own tab row (index.html adds the unit map as a second tab) */
  function roadmapView(tabs){
    const K=ko();
    return `<div class="shell guide"><div class="phead"><p class="eyebrow"><a href="#/learn">${K?'학습':'Learn'}</a> / ${K?'로드맵':'Roadmap'}</p><h1>${K?'물리 공부 로드맵':'A roadmap for physics'}</h1>
      <p class="lede">${K?'처음 배우는 물리부터 입시, 올림피아드, 학부까지 단계마다 무엇을 공부하고 무엇으로 연습할지 정리했습니다. 외부 자료는 저자가 무료로 공개한 것 위주이고, 링크는 원래 사이트로 갑니다.':'What to study at each stage, from a first physics course through entrance exams and olympiads to university, and where to practise it. Outside material is mostly free from its authors; links go to their own sites.'}</p></div>${tabs||''}
      <div id="roadmap"><p class="note">${K?'불러오는 중…':'Loading…'}</p></div></div>`;
  }
  /* India's own exam papers are listed to readers in India only */
  const forReader=rm=>rm&&{...rm,stages:(rm.stages||[]).map(x=>({...x,resources:(x.resources||[]).filter(r=>INDIA||!/JEE/.test(r.title))}))};
  async function roadmapMount(){
    const box=document.getElementById('roadmap');if(!box)return;const K=ko();
    let d;try{d=forReader(await get('data/roadmap.json'));}catch(e){box.innerHTML=`<p class="note">${K?'로드맵을 불러오지 못했습니다.':'Could not load the roadmap.'}</p>`;return;}
    if(!document.body.contains(box))return;
    const res=r=>{const u=safe(r.url);return `<li><span class="rk">${esc(pick(KIND[r.kind]||{ko:r.kind,en:r.kind},K?'ko':'en'))}</span>${u?`<a href="${esc(u)}" target="_blank" rel="noopener">${esc(r.title)}</a>`:`<b>${esc(r.title)}</b>`}${r.author?` <small>${esc(r.author)}</small>`:''}${r.free===false?` <small class="paid">${K?'유료':'paid'}</small>`:''}${pick(r,'note')?`<p>${esc(pick(r,'note'))}</p>`:''}</li>`;};
    /* a long page on a phone: a sticky row to jump to a stage (buttons, so the route never changes), and each stage
       shows its first four resources with the rest one tap away */
    const SHOWN=4,more=list=>list.length>SHOWN?`<details class="rm-more"><summary>${K?`자료 ${list.length-SHOWN}개 더 보기`:`${list.length-SHOWN} more resource${list.length-SHOWN>1?'s':''}`}</summary><ul class="rm-res">${list.slice(SHOWN).map(res).join('')}</ul></details>`:'';
    const jump=`<div class="rm-jump" role="navigation" aria-label="${K?'단계로 건너뛰기':'Jump to a stage'}"><span class="rm-jump-t">${K?'단계로 건너뛰기':'Jump to a stage'}</span>${d.stages.map((s,i)=>`<button type="button" data-rm-jump="${esc(s.key)}">${i+1}. ${esc(pick(s,'name')||stageName(s.key))}</button>`).join('')}</div>`;
    box.innerHTML=`${jump}<ol class="rm-stages">${d.stages.map((s,i)=>`<li class="rm-stage" id="rm-${esc(s.key)}"><div class="rm-num">${i+1}</div><div class="rm-body">
        <h2>${esc(pick(s,'name')||stageName(s.key))}</h2><p class="rm-goal">${esc(pick(s,'goal'))}</p>
        ${(s.topics||[]).length?`<p class="rm-topics">${s.topics.map(t=>`<span>${esc(typeof t==='string'?t:pick(t,'name'))}</span>`).join('')}</p>`:''}
        ${OURS[s.key]?`<p class="rm-ours"><b>${K?'하슬라랩에서 연습':'Practise on HaslaLab'}</b> ${OURS[s.key].map(([h,n])=>`<a href="${h}">${esc(K?n.ko:n.en)}</a>`).join('')}</p>`:''}
        <ul class="rm-res">${(s.resources||[]).slice(0,SHOWN).map(res).join('')}</ul>${more(s.resources||[])}</div></li>`).join('')}</ol>
      ${(d.math||[]).length?`<details class="rm-math"><summary><h2>${K?'수학은 언제 무엇을':'Which math, and when'}</h2></summary>${d.math.map(m=>`<div><h3>${esc(stageName(m.stage))}</h3><p>${esc(pick(m,'note'))}</p>${(m.learn||[]).length?`<p class="rm-topics">${m.learn.map(t=>`<span>${esc(t)}</span>`).join('')}</p>`:''}<ul class="rm-res">${(m.resources||[]).map(res).join('')}</ul></div>`).join('')}</details>`:''}
      <p class="note">${K?'기준일':'As of'} ${esc(d.as_of||'')}. ${K?'빠진 자료나 끊긴 링크는 커뮤니티 질문 게시판에 알려 주세요.':'Report a missing resource or a broken link on the community Q&A board.'}</p>`;
    /* a course's link to one stage (#/learn/roadmap?stage=exam) */
    const st=new URLSearchParams(location.hash.split('?')[1]||'').get('stage'),el=st&&/^[a-z0-9]+$/.test(st)&&document.getElementById('rm-'+st);
    if(el){el.classList.add('rm-focus');el.scrollIntoView({block:'start'});}
    /* the jump row sits under the sticky header */
    const head=document.querySelector('header');if(head&&box.style)box.style.setProperty('--rm-top',(head.offsetHeight||0)+'px');
    box.querySelectorAll('[data-rm-jump]').forEach(b=>b.addEventListener('click',()=>{const to=document.getElementById('rm-'+b.dataset.rmJump);if(!to)return;
      to.scrollIntoView({block:'start',behavior:matchMedia?.('(prefers-reduced-motion: reduce)')?.matches?'auto':'smooth'});const h=to.querySelector('h2');if(h){h.tabIndex=-1;h.focus({preventScroll:true});}}));
  }

  /* ── the courses: one per study level, its units in order, each with its problems and simulations; video lectures later ── */
  const tl=o=>!o?'':ko()?(o.ko??o.en):(typeof LX==='function'?LX(o.en??o.ko):(o.en??o.ko));
  const LEVEL_KEY=/^L[1-5]$/;
  function coursesView(){
    const K=ko();
    return `<div class="shell guide courses"><div class="phead"><p class="eyebrow"><a href="#/learn">${K?'학습':'Learn'}</a> / ${K?'강좌':'Courses'}</p><h1>${K?'강좌':'Courses'}</h1>
      <p class="lede">${K?'레벨마다 단원을 공부할 순서대로 묶었습니다. 단원마다 그 레벨의 연습 문제와 개념 시뮬레이션, 계산물리 문제가 연결됩니다.':'The units of each level in the order to study them. Each unit links that level\'s practice problems, and its concept simulation and computational problem where there is one.'}</p>
      <p class="co-soon-line">${K?'영상 강의는 칸아카데미와 MIT가 무료로 공개한 것을 연결합니다. 하슬라랩이 만든 영상은 아직 없습니다.':'The video lectures are the free ones from Khan Academy and MIT. HaslaLab has none of its own yet.'}</p></div>
      <div id="courses"><p class="note">${K?'불러오는 중…':'Loading…'}</p></div></div>`;
  }
  async function coursesMount(){
    const box=document.getElementById('courses');if(!box)return;const K=ko();
    let d,rm=null;try{[d,rm]=await Promise.all([get('data/courses.json'),get('data/roadmap.json').then(forReader).catch(()=>null)]);}catch(e){box.innerHTML=`<p class="note">${K?'강좌를 불러오지 못했습니다.':'Could not load the courses.'}</p>`;return;}
    if(!document.body.contains(box))return;
    const P=window.HL_LEARN_PATH,unitName=u=>{const x=P?.SUBTOPICS.get(u);return x?tl(x.sub.name):u;},areaName=a=>tl(P?.AREAS.find(x=>x.key===a)?.name)||a;
    const simsOf=u=>d.sims.filter(x=>x.u===u),codeOf=u=>d.compute.filter(x=>x.u===u);
    const extra=list=>list.map(x=>`<a class="co-sim" href="#/learn/concepts?sim=${esc(x.id)}">${K?'시뮬레이션':'Simulation'}: ${esc(tl(x.name))}</a>`).join('');
    const code=list=>list.map(x=>`<a class="co-code" href="#/learn/compute?problem=${esc(x.id)}">${K?'계산물리':'Computational'}: ${esc(tl(x.name))}</a>`).join('');
    /* the course the address names, else the reader's own level (picked at sign-up), else the first */
    let level=new URLSearchParams(location.hash.split('?')[1]||'').get('level');
    if(!LEVEL_KEY.test(level||''))try{level=localStorage.getItem('hlStudyLevel');}catch(e){}
    if(!LEVEL_KEY.test(level||''))level='L1';
    let tab='course';
    /* the chapters of the concept notes, for the unit rows and the notes tab; the page does without them when they fail */
    const notes=await get('guide/index.json').then(x=>x.chapters||[]).catch(()=>[]);if(!document.body.contains(box))return;
    const notesOf=u=>notes.filter(x=>x.unit===u),noteHref=x=>'#/learn/guide/'+x.unit+'/'+x.slug;
    const ART={mechanics:'<path d="M12 74L62 24M62 24h-18M62 24v18"/><circle cx="24" cy="62" r="9"/>',waves:'<path d="M4 50c8-34 18-34 26 0s18 34 26 0 18-34 26 0"/>',optics:'<path d="M44 14c14 20 14 48 0 68-14-20-14-48 0-68z"/><path d="M4 30h36l40 34M4 66h36l40-34"/>',
      em:'<path d="M48 10L22 52h20l-6 34 28-44H44z"/>',thermal:'<path d="M36 16a8 8 0 0 1 16 0v38a16 16 0 1 1-16 0z"/><path d="M44 34v30"/>',modern:'<circle cx="44" cy="48" r="6"/><ellipse cx="44" cy="48" rx="38" ry="14"/><ellipse cx="44" cy="48" rx="38" ry="14" transform="rotate(60 44 48)"/><ellipse cx="44" cy="48" rx="38" ry="14" transform="rotate(120 44 48)"/>',
      video:'<rect x="8" y="20" width="72" height="50" rx="8"/><path d="M37 34v22l19-11z"/>',note:'<path d="M20 12h36l14 14v58H20z"/><path d="M32 40h26M32 52h26M32 64h16"/>'};
    const art=k=>`<svg viewBox="0 0 88 96" aria-hidden="true">${ART[k]||ART.mechanics}</svg>`;
    const paint=()=>{
      const L=d.levels.find(x=>x.key===level)||d.levels[0],n=L.key.slice(1);
      const has=((K?L.has.ko:L.has.en)||[]).filter(x=>INDIA||!/JEE/.test(x));   /* India's own exam is named there only */
      const groups=[];for(const u of L.units){const a=u.u.split('/')[0];let g=groups.find(x=>x.a===a);if(!g)groups.push(g={a,units:[]});g.units.push(u);}
      let i=0;
      const unitRows=groups.map(g=>`<li class="co-area" id="co-${esc(g.a)}"><h3>${esc(areaName(g.a))}</h3><ol class="co-units">${g.units.map(u=>`<li><span class="co-no mono">${++i}</span><div><b>${esc(unitName(u.u))}</b>
          <span class="co-meta">${K?`문제 ${u.n}개 · 단계 ${u.steps[0]}${u.steps[1]!==u.steps[0]?'–'+u.steps[1]:''}`:`${u.n} problem${u.n===1?'':'s'} · step ${u.steps[0]}${u.steps[1]!==u.steps[0]?'–'+u.steps[1]:''}`}</span>
          <span class="co-links"><a href="#/learn/practice?mode=custom&amp;level=${L.key}&amp;unit=${esc(u.u)}">${K?'문제 풀기':'Practise'}</a>${notesOf(u.u).map(x=>`<a href="${noteHref(x)}">${K?'개념 노트':'Concept note'}: ${esc(tl(x.title))}</a>`).join('')}${extra(simsOf(u.u))}${code(codeOf(u.u))}</span></div></li>`).join('')}</ol></li>`).join('');
      const areaRows=L.areas.map(x=>{const inArea=list=>list.filter(y=>y.u.startsWith(x.area+'/'));return `<li><span class="co-no mono">${++i}</span><div><b>${esc(areaName(x.area))}</b>
          <span class="co-links"><a href="#/learn/physics/search?subject=${esc(x.bank)}">${K?'교재 · 대학 문제 찾기':'Find textbook and university problems'}</a>${extra(inArea(d.sims))}${code(inArea(d.compute))}</span></div></li>`;}).join('');
      const contests=L.contests.filter(c=>c.n).map(c=>`<li><a href="#/learn/practice?mode=contest">${esc(tl(d.contestNames[c.key]))}</a> <span class="co-meta">${K?`${c.n}문제`:`${c.n} problems`}</span></li>`).join('');
      const stages=(rm?.stages||[]).filter(s=>L.roadmap.includes(s.key));
      const res=r=>{const u=safe(r.url);return `<li>${u?`<a href="${esc(u)}" target="_blank" rel="noopener">${esc(r.title)}</a>`:esc(r.title)}${r.author?` <small>${esc(r.author)}</small>`:''}</li>`;};
      /* the portal above the course: the side menu (a computer), the banners, a panel with three tabs and the shortcuts.
         Everything in it exists: a course is one field of the level, a lecture one of the roadmap's free courses */
      const own=stages.flatMap(x=>(x.resources||[]).filter(y=>y.kind==='course'||y.kind==='video')),videos=[...own,...(rm?.stages||[]).filter(x=>!stages.includes(x)).flatMap(x=>(x.resources||[]).filter(y=>y.kind==='course'||y.kind==='video'))].filter((x,k,all)=>safe(x.url)&&all.findIndex(y=>y.url===x.url)===k);
      const row=(href,k,name,sub,tag,out)=>`<li><a href="${esc(href)}"${out?' target="_blank" rel="noopener"':''}${href==='#'?` data-co-go="${esc(k)}"`:''}><i class="cx-ic cx-${esc(k)}">${art(k)}</i><span><b>${esc(name)}</b><small>${esc(sub)}</small></span><em>${esc(tag)}</em></a></li>`;
      const lists={
        course:groups.map(g=>{const sum=g.units.reduce((t,u)=>t+u.n,0),sm=g.units.reduce((t,u)=>t+simsOf(u.u).length,0);
          return row('#',g.a,`${tl(L.name)} ${areaName(g.a)}`,K?`${g.units.length}단원 · 문제 ${sum}개${sm?` · 시뮬레이션 ${sm}개`:''}`:`${g.units.length} unit${g.units.length===1?'':'s'} · ${sum} problems${sm?` · ${sm} simulation${sm===1?'':'s'}`:''}`,K?'보기':'Open');}),
        video:videos.map(x=>row(safe(x.url),'video',x.title,`${x.author||''}${pick(x,'note')?' · '+pick(x,'note'):''}`,own.includes(x)?(K?'이 레벨':'This level'):(K?'무료':'Free'),true)),
        note:notes.map(x=>row(noteHref(x),'note',tl(x.title),tl(x.summary),K?'읽기':'Read'))};
      const TABS=[['course',K?'강좌':'Courses'],['video',K?'영상 강의':'Video lectures'],['note',K?'개념 노트':'Concept notes']].filter(x=>lists[x[0]].length);
      if(!TABS.some(x=>x[0]===tab))tab=TABS[0][0];
      const banner=(c,href,small,big,k,out)=>`<a class="cx-ban ${c}" href="${esc(href)}"${out?' target="_blank" rel="noopener"':''}><span><small>${esc(small)}</small><b>${esc(big)}</b></span>${art(k)}</a>`;
      const QUICK=[['#/learn/practice',K?'오늘의 문제 풀기':"Today's problems"],['#/learn/roadmap',K?'로드맵: 무엇을 어떤 순서로':'Roadmap: what, in what order'],['#/learn/lab',K?'시뮬레이션으로 이해하기':'Simulations'],['#/olympiad',K?'대회 기출과 일정':'Olympiad papers and dates'],['#/classes',K?'선생님 학급 들어가기':"Join a teacher's class"]];
      const side=(h,items)=>`<h3>${h}</h3><ul>${items.join('')}</ul>`;
      box.innerHTML=`<div class="cx"><nav class="cx-side" aria-label="${K?'강좌 메뉴':'Course menu'}"><b class="cx-side-t">${K?'강좌':'Courses'}</b>
          ${side(K?'레벨별 강좌':'By level',d.levels.map(x=>`<li><button type="button" data-co-level="${x.key}"${x.key===L.key?' aria-current="true"':''}>${esc(tl(x.name))}</button></li>`))}
          ${groups.length?side(K?'분야별 강좌':'By field',groups.map(g=>`<li><button type="button" data-co-go="${esc(g.a)}">${esc(areaName(g.a))}</button></li>`)):''}
          ${side(K?'같이 보는 자료':'Alongside',[['#/learn/guide',K?'개념 노트':'Concept notes'],['#/learn/lab',K?'시뮬레이션':'Simulations'],['#/learn/roadmap',K?'로드맵':'Roadmap'],['#/learn/physics/search',K?'문제 검색':'Problem search']].map(([h,t])=>`<li><a href="${h}">${t}</a></li>`))}</nav>
        <div class="cx-main">
        <div class="co-tabs" role="tablist" aria-label="${K?'레벨':'Levels'}">${d.levels.map(x=>`<button type="button" role="tab" data-level="${x.key}" aria-selected="${x.key===L.key}"><span class="mono">${K?'레벨':'Level'} ${x.key.slice(1)}</span>${esc(tl(x.name))}</button>`).join('')}</div>
        <div class="cx-bans">${banner('a',`#/learn/practice?mode=custom&level=${L.key}`,K?'단원 순서대로, 채점은 바로':'In order, graded at once',K?`${tl(L.name)} 문제로 시작`:`Start with ${tl(L.name)}`,groups[0]?.a||'mechanics')}${videos[0]?banner('b',safe(videos[0].url),`${videos[0].author||''} · ${K?'무료 영상 강의':'free lectures'}`,videos[0].title,'video',true):''}${notes[0]?banner('c',noteHref(notes[0]),K?'유도부터 예제까지':'From derivation to example',tl(notes[0].title),'note'):''}</div>
        <div class="cx-two"><section class="cx-panel"><div class="cx-tabs" role="tablist" aria-label="${K?'강좌와 강의':'Courses and lectures'}">${TABS.map(([k,n2])=>`<button type="button" role="tab" data-co-tab="${k}" aria-selected="${k===tab}">${n2}</button>`).join('')}</div><ul class="cx-list" tabindex="0">${lists[tab].join('')}</ul></section>
          <ul class="cx-quick">${QUICK.map(([h,t])=>`<li><a href="${h}">${t}<i aria-hidden="true">›</i></a></li>`).join('')}</ul></div>
        <section class="co-course" aria-labelledby="coH"><h2 id="coH">${K?'레벨':'Level'} ${n} · ${esc(tl(L.name))}</h2>
          <p class="co-has">${K?'들어 있는 문제':'In the bank'}: ${has.map(esc).join(' · ')}</p>
          <p><a class="hm-go" href="#/learn/practice?mode=custom&amp;level=${L.key}">${K?'이 레벨 문제로 세트 시작':'Start a set at this level'}</a></p>
          ${L.units.length?`<h3 class="co-h">${K?'단원 순서':'Units in order'}</h3><ol class="co-groups">${unitRows}</ol>`:''}
          ${L.areas.length?`<h3 class="co-h">${K?'분야 순서':'Fields in order'}</h3><p class="note">${K?'이 레벨의 교재 · 대학 문제는 문제 은행에 분야별로 있습니다.':'This level\'s textbook and university problems are in the problem bank, by field.'}</p><ol class="co-units">${areaRows}</ol>`:''}
          ${contests?`<h3 class="co-h">${K?'대회 기출':'Competition problems'}</h3><ul class="co-contests">${contests}</ul>`:''}
          ${stages.length?`<h3 class="co-h">${K?'로드맵 자료':'Roadmap resources'}</h3>${stages.map(s=>`<details class="co-rm"><summary><a href="#/learn/roadmap?stage=${esc(s.key)}">${esc(pick(s,'name')||stageName(s.key))}</a> <span class="co-meta">${K?`자료 ${(s.resources||[]).length}개`:`${(s.resources||[]).length} resources`}</span></summary><ul>${(s.resources||[]).map(res).join('')}</ul></details>`).join('')}`:''}
        </section></div></div>`;
      box.querySelectorAll('[data-co-tab]').forEach(b=>b.onclick=()=>{tab=b.dataset.coTab;paint();box.querySelector('[data-co-tab="'+tab+'"]')?.focus({preventScroll:true});});
      box.querySelectorAll('[data-co-go]').forEach(b=>b.onclick=e=>{e.preventDefault();document.getElementById('co-'+b.dataset.coGo)?.scrollIntoView({block:'start',behavior:matchMedia?.('(prefers-reduced-motion: reduce)')?.matches?'auto':'smooth'});});
      box.querySelectorAll('[data-level],[data-co-level]').forEach(b=>b.onclick=()=>{level=b.dataset.level||b.dataset.coLevel;try{history.replaceState(null,'','#/learn/courses?level='+level);}catch(e){}paint();});
    };
    paint();
  }

  /* ── the calendar: a row per event, the date if announced, otherwise the usual month. Olympiads only: university
     entrance exams (kind "entrance") are not part of it. With a country picked, its national selection
     (data/schedule.json "selection") comes first, stage by stage, with the international events it leads to. ── */
  const MONTHS={ko:['1월','2월','3월','4월','5월','6월','7월','8월','9월','10월','11월','12월'],en:['January','February','March','April','May','June','July','August','September','October','November','December']};
  const KINDS=[['all',{ko:'전체',en:'All'}],['international',{ko:'국제 올림피아드',en:'International'}],['regional',{ko:'지역 · 온라인',en:'Regional and online'}],['national',{ko:'각국 선발',en:'National rounds'}]];
  const kindOf=e=>e.kind==='online'?'regional':e.kind==='selection'?'national':e.kind;
  const olympiad=e=>e&&e.kind!=='entrance';
  const COUNTRY_KEY='hlScheduleCountry';
  const savedCountry=()=>{try{return localStorage.getItem(COUNTRY_KEY);}catch(e){return null;}};
  const saveCountry=c=>{try{localStorage.setItem(COUNTRY_KEY,c||'all');}catch(e){}};
  /* the country the reader gave on the welcome sheet (learner-form, hlCountry), as a two-letter lower-case code */
  const welcomeCountry=()=>{try{const c=String(localStorage.getItem('hlCountry')||'').toLowerCase();return /^[a-z]{2}$/.test(c)?c:'';}catch(e){return '';}};
  const countryLabel=(c,K)=>{const lf=window.HL_LEARNER_FORM;const n=lf?.countryName?lf.countryName(c.toUpperCase(),K?'ko':'en'):'';return n&&n!==c.toUpperCase()?n:c.toUpperCase();};
  function scheduleView(){
    const K=ko();
    return `<div class="shell guide"><div class="phead"><p class="eyebrow"><a href="#/olympiad">${K?'올림피아드':'Olympiad'}</a> / ${K?'대회 일정':'Calendar'}</p><h1>${K?'올림피아드 일정':'Olympiad calendar'}</h1>
      <p class="lede">${K?'국제 물리 올림피아드와 각국 선발 시험의 다음 날짜입니다. 나라를 고르면 그 나라의 국가대표 선발 단계가 국제 대회와 함께 나옵니다. 공식 발표가 없는 것은 예년에 열린 달로 적었습니다. 날짜는 바뀔 수 있으니 공식 사이트에서 확인하세요.':'The next dates of the international physics olympiads and the national selection rounds. Pick a country to see its selection stages next to the international events. Where nothing is announced yet, the usual month is shown. Dates change; check the official site.'}</p></div>
      <div class="sc-filters" id="scFilters"></div><div id="scNational"></div><div id="schedule"><p class="note">${K?'불러오는 중…':'Loading…'}</p></div></div>`;
  }
  async function scheduleMount(){
    const box=document.getElementById('schedule'),bar=document.getElementById('scFilters'),nat=document.getElementById('scNational');if(!box)return;const K=ko();
    let d;try{d=await get('data/schedule.json');}catch(e){box.innerHTML=`<p class="note">${K?'일정을 불러오지 못했습니다.':'Could not load the calendar.'}</p>`;return;}
    if(!document.body.contains(box))return;
    const today=new Date().toISOString().slice(0,10);
    const monthOf=e=>e.start?Number(e.start.slice(5,7)):(()=>{const m=MONTHS.en.findIndex(n=>String(e.typical||'').toLowerCase().startsWith(n.toLowerCase()));return m>=0?m+1:13;})();
    const all=(d.events||[]).filter(olympiad),byKey=new Map(all.map(e=>[e.key,e]));
    const ev=all.map(e=>({...e,_m:monthOf(e),_y:e.start?Number(e.start.slice(0,4)):null})).filter(e=>!e.end||e.end>=today||!e.start||e.start>=today);
    const sel=d.selection||{};
    const countries=[...new Set([...ev.map(e=>e.country),...Object.keys(sel).filter(c=>!c.startsWith('_'))].filter(c=>c&&c!=='intl'))].sort((a,b)=>countryLabel(a,K).localeCompare(countryLabel(b,K),K?'ko':'en'));
    let kind='all',country='';
    const stored=savedCountry();
    if(stored&&(stored==='all'||countries.includes(stored)))country=stored==='all'?'':stored;
    else if(stored===null&&countries.includes(welcomeCountry()))country=welcomeCountry();
    /* the reader's own country: its rounds come first in the table even with "All countries" */
    const mineC=()=>country||(stored===null||stored==='all'?welcomeCountry():'');
    const dateText=e=>{
      const [y,m,dd]=e.start.split('-').map(Number),[y2,m2,d2]=(e.end||e.start).split('-').map(Number),one=e.end===e.start||!e.end;
      if(K)return `${y}년 ${m}월 ${dd}일${one?'':` – ${y2!==y?y2+'년 ':''}${m2!==m||y2!==y?m2+'월 ':''}${d2}일`}`;
      const M=n=>MONTHS.en[n-1].slice(0,3);
      return `${M(m)} ${dd}${one?'':` – ${m2!==m?M(m2)+' ':''}${d2}`}, ${y2}`;
    };
    /* the usual month(s) when no date is out: "예년 기준 4–5월" / "Usually April–May" */
    const usual=months=>K?`예년 기준 ${months.join('–')}월`:`Usually ${months.map(n=>MONTHS.en[n-1]).join('–')}`;
    const date=e=>e.start?`<b>${dateText(e)}</b>`:`<span class="tba">${K?'미정 · 보통 ':'TBA · usually '}${esc(K?e.typical_ko||e.typical||'':e.typical||'')}</span>`;
    const stageDate=s=>s.start?`<b>${dateText(s)}</b>`:Array.isArray(s.months)&&s.months.length?`<span class="tba">${usual(s.months)}</span>`:`<span class="tba">${K?'미정 · 보통 ':'TBA · usually '}${esc(K?s.typical_ko||s.typical||'':s.typical||'')}</span>`;
    const title=e=>{const n=esc(K?e.name_ko||e.name:e.name);return safe(e.url)?`<a href="${esc(e.url)}" target="_blank" rel="noopener">${n}</a>`:n;};
    const paintNational=()=>{
      const plan=country&&sel[country];
      if(!plan){nat.innerHTML='';return;}
      const stages=(plan.stages||[]).map(s=>s.event?{...byKey.get(s.event),...s}:s).filter(s=>s&&s.name);
      const targets=(plan.targets||[]).map(k=>byKey.get(k)).filter(Boolean);
      const past=s=>(s.end||s.start||'9999')<today;
      nat.innerHTML=`<section class="sc-national" aria-labelledby="scNatH"><h2 id="scNatH">${typeof flagImg==='function'?flagImg(country,'sc-flag'):''} ${esc(countryLabel(country,K))} ${K?'국가대표 선발 일정':'national selection'}</h2>
        <ol class="sc-stages">${stages.map((s,i)=>`<li class="${past(s)?'done':''}"><span class="sc-step">${i+1}</span><div><span class="sc-when">${stageDate(s)}${past(s)?` <small>${K?'지남':'past'}</small>`:''}</span>${title(s)}${(K?s.note_ko:s.note)?`<small>${esc(K?s.note_ko:s.note)}</small>`:''}</div></li>`).join('')}
        ${targets.map(t=>`<li class="intl"><span class="sc-step">→</span><div><span class="sc-when">${stageDate({...t,months:null})}</span>${title(t)}${t.host?`<small>${esc(hostText(t.host))}</small>`:''}</div></li>`).join('')}</ol></section>`;
    };
    const paint=()=>{
      bar.innerHTML=`<div class="seg">${KINDS.map(([k,n])=>`<button type="button" data-k="${k}" class="${k===kind?'on':''}">${K?n.ko:n.en}</button>`).join('')}</div>
        <select id="scCountry" aria-label="${K?'나라':'Country'}"><option value="">${K?'모든 나라':'All countries'}</option>${countries.map(c=>`<option value="${c}"${c===country?' selected':''}>${esc(countryLabel(c,K))}</option>`).join('')}</select>`;
      bar.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{kind=b.dataset.k;paint();});
      document.getElementById('scCountry').onchange=e=>{country=e.target.value;saveCountry(country);paint();};
      paintNational();
      /* a country: its own rounds and the international events */
      const rows=ev.filter(e=>(kind==='all'||kindOf(e)===kind)&&(!country||e.country===country||e.country==='intl'));
      const own=mineC(),mineTag=K?'내 나라':'Your country',first=e=>own&&e.country===own?0:1;
      rows.sort((a,b)=>first(a)-first(b)||((a.start||'9999')<(b.start||'9999')?-1:(a.start||'9999')>(b.start||'9999')?1:a._m-b._m));
      box.innerHTML=rows.length?`<table class="sc-table"><thead><tr><th>${K?'날짜':'Date'}</th><th>${K?'대회 · 시험':'Event'}</th><th>${K?'종류':'Kind'}</th><th>${K?'장소':'Where'}</th></tr></thead><tbody>${rows.map(e=>`<tr>
          <td>${date(e)}</td><td>${own&&e.country===own?`<span class="sc-mine">${mineTag}</span> `:''}${title(e)}${K?'':`<small>${esc(e.level||'')}</small>`}</td>
          <td><span class="sc-kind ${kindOf(e)}">${esc((KINDS.find(k=>k[0]===kindOf(e))||[0,{ko:e.kind,en:e.kind}])[1][K?'ko':'en'])}</span></td>
          <td>${e.country&&e.country!=='intl'&&typeof flagImg==='function'?flagImg(e.country,'sc-flag'):''} ${esc(hostText(e.host)||(e.country==='intl'?'':e.country.toUpperCase()))}</td></tr>`).join('')}</tbody></table>`:`<p class="note">${K?'해당하는 일정이 없습니다.':'Nothing matches.'}</p>`;
    };
    paint();
    box.insertAdjacentHTML('afterend',`<p class="note">${K?'기준일':'As of'} ${esc(d.as_of||'')}. ${K?'날짜가 바뀌었거나 빠진 대회가 있으면 커뮤니티에 알려 주세요.':'If a date has changed or a contest is missing, tell us in the community.'}</p>`);
    /* no choice kept on this device: the country of the member's learner profile, when it has a selection */
    if(stored===null&&typeof cmLearner==='function'){
      try{const v=await cmLearner();const c=String(v?.country||'').toLowerCase();
        if(c&&countries.includes(c)&&savedCountry()===null&&document.body.contains(box)&&country!==c){country=c;paint();}}catch(e){}
    }
  }
  /* the next n dated olympiad events from data/schedule.json (the Olympiad home's card): one going on today counts,
     with the days until it starts (0 while it runs); entrance exams never */
  function upcomingFrom(d,n=3,today=new Date().toISOString().slice(0,10)){
    const day=x=>Date.parse(x+'T00:00:00Z')/86400000;
    return (d?.events||[]).filter(e=>olympiad(e)&&/^\d{4}-\d{2}-\d{2}$/.test(e.start||'')&&(e.end||e.start)>=today)
      .sort((a,b)=>a.start<b.start?-1:a.start>b.start?1:0).slice(0,n)
      .map(e=>({key:e.key,name:e.name,name_ko:e.name_ko,url:safe(e.url),country:e.country,start:e.start,end:e.end||e.start,days:Math.max(0,day(e.start)-day(today))}));
  }
  const upcoming=(n=3)=>get('data/schedule.json').then(d=>upcomingFrom(d,n));
  /* the Olympiad home's card for one country (a two-letter code, any case; '' for none): that country's own rounds and
     the stages and targets of its selection (data/schedule.json "selection"), then the events open to everyone
     (country "intl": international, regional, online) to fill up to n. Another country's national rounds never.
     An undated item counts only with a usual month (its "months", or a "typical" that is just a month name): it gets
     month, no day and no days left. Past items drop out; the list is in date order. */
  const usualMonth=e=>Array.isArray(e.months)&&e.months.length?Number(e.months[0])||0:MONTHS.en.findIndex(m=>String(e.typical||'').trim().toLowerCase()===m.toLowerCase())+1;
  function upcomingFor(d,country,n=5,today=new Date().toISOString().slice(0,10)){
    const day=x=>Date.parse(x+'T00:00:00Z')/86400000,DAY=/^\d{4}-\d{2}-\d{2}$/;
    const events=(d?.events||[]).filter(olympiad),byKey=new Map(events.map(e=>[e.key,e]));
    const c=String(country||'').toLowerCase(),plan=c&&!c.startsWith('_')&&c!=='intl'?d?.selection?.[c]:null;
    const item=(e,own)=>{
      if(!e||!e.name||!e.key)return null;
      const base={key:e.key,name:e.name,name_ko:e.name_ko,url:safe(e.url),country:e.country||c,own};
      if(DAY.test(e.start||'')){const end=e.end||e.start;return end<today?null:{...base,start:e.start,end,days:Math.max(0,day(e.start)-day(today)),at:e.start};}
      const m=usualMonth(e);if(!m)return null;
      const [y,now]=today.split('-').map(Number);
      return {...base,start:null,end:null,days:null,month:m,at:`${m>=now?y:y+1}-${String(m).padStart(2,'0')}-15`};
    };
    const byDate=(a,b)=>a.at<b.at?-1:a.at>b.at?1:0,seen=new Set(),uniq=e=>e&&!seen.has(e.key)&&seen.add(e.key);
    const mine=[...(plan?.stages||[]).map(s=>s.event?{...byKey.get(s.event),...s}:s),...(plan?.targets||[]).map(k=>byKey.get(k)),...(c?events.filter(e=>e.country===c):[])]
      .map(e=>item(e,true)).filter(uniq).sort(byDate).slice(0,n);
    const open=events.filter(e=>e.country==='intl').map(e=>item(e,false)).filter(uniq).sort(byDate);
    return [...mine,...open].slice(0,n).sort(byDate);
  }
  /* whose calendar the Olympiad home shows before the learner profile answers: the country kept by the calendar page
     on this device, else the country given on the welcome sheet, else the Korean site's Korea; the English site has no default country (events open to all only) */
  const homeCountry=language=>{const s=savedCountry();return s&&s!=='all'&&/^[a-z]{2}$/.test(s)?s:welcomeCountry()||(language==='ko'?'kr':'');};
  const upcomingForCountry=(country,n=5)=>get('data/schedule.json').then(d=>upcomingFor(d,country,n));
  window.HL_GUIDES={roadmapView,roadmapMount,coursesView,coursesMount,scheduleView,scheduleMount,upcoming,upcomingFrom,upcomingFor,upcomingForCountry,homeCountry};
})();
