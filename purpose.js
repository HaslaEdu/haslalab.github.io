/* Who a visitor is and what they study for, asked once on the first visit and changed any time in Settings.
   Two steps: first a role (student, or teacher/professor); then any of six goals, what a student prepares for or
   what a teacher teaches:
   the physics olympiad (international rounds and national selection), contest prep (F=ma, Physics Brawl, BPhO Round 1),
   AP, JEE, university physics and school physics (by the country's curriculum). Making and sharing problems, clubs and
   groups are open to everyone and do not change the home page, so they are not asked.
   The choice is one list, e.g. ['student','ap','olympiad'] or ['teacher'], kept on this device for everyone; a member's
   is also saved on the account (community/src/learner-profile.js, /api/me/learner/purposes) so it follows them.
   No network call is made here: the page passes its own load/save functions. */
(function(){
  'use strict';
  const ROLES=[
    {k:'student',ko:'학생',en:'Student',subKo:'공부하고 대회를 준비해요',subEn:'Studying and preparing for exams',links:[
      ['#/learn/practice','오늘의 문제','Today’s problems'],['#/learn/roadmap','로드맵','Roadmap'],['#/learn/guide','개념 노트','Concept notes'],['#/olympiad/schedule','대회 일정','Calendar']]},
    {k:'teacher',ko:'교사·교수',en:'Teacher or professor',subKo:'가르치고 문제를 내요',subEn:'Teaching and setting problems',links:[
      ['teach.html','시험지·변형 문제','Tests and variants'],['#/learn/practice?mode=class','학급과 과제','Classes and assignments'],['#/workshop/make','문제 만들기','Make problems'],
      ['#/workshop/share','작품 공유','Shared work'],['#/teachers','교육자 인증','Educator verification']]},
  ];
  const GOALS=[
    {k:'olympiad',ko:'물리올림피아드',en:'Physics olympiad',subKo:'국제대회(IPhO·APhO·EuPhO)와 국가 선발전',subEn:'International rounds (IPhO, APhO, EuPhO) and national selection',links:[
      ['#/archive/contests','기출 아카이브','Past papers'],['#/ipho','IPhO','IPhO'],['#/apho','APhO','APhO'],['#/learn/practice?track=usapho','USAPhO 연습','USAPhO practice'],
      ['#/monthly','월별문제','Monthly problems'],['#/hpho','HPhO 모의고사','HPhO mock exams'],['#/olympiad/schedule','대회 일정','Calendar']]},
    {k:'contest',ko:'경시대회 준비',en:'Contest prep',subKo:'F=ma · Physics Brawl · BPhO 1단계',subEn:'F=ma, Physics Brawl, BPhO Round 1',links:[
      ['#/learn/practice?track=fma','F=ma 연습','F=ma practice'],['#/fma','F=ma 기출','F=ma papers'],['#/bpho','BPhO 기출','BPhO papers'],
      ['#/physicsbowl','PhysicsBowl 기출','PhysicsBowl papers'],['#/monthly','월별문제','Monthly problems']]},
    {k:'ap',ko:'AP 물리',en:'AP Physics',subKo:'AP Physics 1·2·C',subEn:'AP Physics 1, 2 and C',links:[
      ['#/learn/practice?track=ap1','AP Physics 1','AP Physics 1'],['#/learn/practice?track=ap2','AP Physics 2','AP Physics 2'],
      ['#/learn/practice?track=apcm','AP C: 역학','AP C: Mechanics'],['#/learn/practice?track=apce','AP C: 전자기','AP C: E&M']]},
    {k:'jee',ko:'JEE',en:'JEE',subKo:'JEE Main · Advanced',subEn:'JEE Main and JEE Advanced',links:[
      ['#/learn/practice?track=jeem','JEE Main 연습','JEE Main practice'],['#/learn/practice?track=jeea','JEE Advanced 연습','JEE Advanced practice'],
      ['#/jeea','JEE Advanced 기출','JEE Advanced papers'],['#/inpho','INPhO 기출','INPhO papers']]},
    {k:'univ',ko:'대학 물리',en:'University physics',subKo:'일반물리·대학생 대회',subEn:'Intro university physics and student contests',links:[
      ['#/learn/practice?track=univ','대학 일반물리 연습','Intro university practice'],['#/plancks','PLANCKS 기출','PLANCKS papers'],['#/ortvay','Ortvay 기출','Ortvay papers'],['#/physcup','Physics Cup','Physics Cup']]},
    {k:'school',ko:'고등학교 물리',en:'High-school physics',subKo:'나라별 교육과정에 맞춰',subEn:'Following your country’s curriculum',links:[
      ['#/learn/practice','오늘의 문제','Today’s problems'],['#/learn/roadmap','로드맵','Roadmap'],['#/learn/guide','개념 노트','Concept notes'],['#/learn/lab','시뮬레이션','Simulations']]},
  ];
  const P=[...ROLES,...GOALS],ROLE_SET=new Set(ROLES.map(r=>r.k)),GOAL_SET=new Set(GOALS.map(g=>g.k));
  /* one role and any goals (what a student prepares for, or what a teacher teaches). An older list with goals and no
     role (or 'club', 'create') reads as a student's; the older 'prof' is now part of 'teacher'. */
  const clean=list=>{
    const v=(Array.isArray(list)?list.filter(k=>typeof k==='string'):[]).map(k=>k==='prof'?'teacher':k);
    const goals=[...new Set(v.filter(k=>GOAL_SET.has(k)))];
    const role=v.find(k=>ROLE_SET.has(k))||(goals.length?'student':null);
    return role?[role,...GOALS.map(g=>g.k).filter(k=>goals.includes(k))]:[];
  };
  const KEYS=P.map(p=>p.k),STORE='hlPurposes',SEEN='hlPurposeAsked';
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const tx=(lang,ko,en)=>lang==='ko'?ko:en;
  function read(){try{return clean(JSON.parse(localStorage.getItem(STORE)||'[]'));}catch(e){return [];}}
  function write(list){const v=clean(list);try{localStorage.setItem(STORE,JSON.stringify(v));localStorage.setItem(SEEN,'1');}catch(e){}return v;}
  function asked(){try{return localStorage.getItem(SEEN)==='1';}catch(e){return true;}}
  function markAsked(){try{localStorage.setItem(SEEN,'1');}catch(e){}}

  /* the form: the role as radio buttons, then (for a student) the goals as checkboxes, so a keyboard and a screen
     reader work as with any form; the goals show once a role is picked, worded for that role */
  const chip=(type,name,p,on,lang)=>`
      <label class="pp-chip"><input type="${type}" name="${name}" value="${p.k}"${on?' checked':''}><span><b>${esc(tx(lang,p.ko,p.en))}</b><small>${esc(tx(lang,p.subKo,p.subEn))}</small></span></label>`;
  function chipsHtml(lang,chosen){
    const v=clean(chosen),role=v[0]||'',goals=new Set(v.slice(1));
    return `<fieldset class="pp-step"><legend>${esc(tx(lang,'1. 어떤 분이신가요?','1. Which describes you?'))}</legend>
      <div class="pp-chips pp-roles">${ROLES.map(p=>chip('radio','pprole',p,p.k===role,lang)).join('')}</div></fieldset>
      <fieldset class="pp-step pp-goals"${role?'':' hidden'}><legend><span data-for="student"${role==='teacher'?' hidden':''}>${esc(tx(lang,'2. 무엇을 준비하나요? (여러 개 선택)','2. What are you preparing for? (choose any)'))}</span><span data-for="teacher"${role==='teacher'?'':' hidden'}>${esc(tx(lang,'2. 무엇을 가르치나요? (여러 개 선택)','2. What do you teach? (choose any)'))}</span></legend>
      <div class="pp-chips">${GOALS.map(p=>chip('checkbox','purpose',p,goals.has(p.k),lang)).join('')}</div></fieldset>`;
  }
  function wireChips(box){
    const goals=box.querySelector('.pp-goals');
    box.querySelectorAll('input[name=pprole]').forEach(r=>r.addEventListener('change',()=>{if(!goals||!r.checked)return;goals.hidden=false;
      goals.querySelectorAll('[data-for]').forEach(x=>{x.hidden=x.dataset.for!==r.value;});}));
  }
  const chosenIn=box=>{const r=box.querySelector('input[name=pprole]:checked');return clean(r?[r.value,...[...box.querySelectorAll('input[name=purpose]:checked')].map(i=>i.value)]:[]);};

  /* the study level (practice-tools.js STUDY_LEVELS has the same four keys; tests/test-purpose.cjs checks): what a
     student practises, or the level a teacher teaches. It decides where today's problems come from. */
  const LEVELS=[
    {k:'L1',ko:'고등학교 · AP · F=ma',en:'High school, AP, F=ma',subKo:'AP Physics 1·2·C, Physics Bowl, F=ma, 학교 시험',subEn:'AP Physics 1, 2 and C, Physics Bowl, F=ma, school exams'},
    {k:'L2',ko:'JEE',en:'JEE',subKo:'JEE Main · Advanced',subEn:'JEE Main and Advanced'},
    {k:'L3',ko:'올림피아드',en:'Olympiad',subKo:'국가 선발전과 국제대회(IPhO·APhO·EuPhO)',subEn:'National selection and international rounds (IPhO, APhO, EuPhO)'},
    {k:'L4',ko:'대학 물리',en:'University physics',subKo:'일반물리, 대학생 대회, 교재 문제',subEn:'Intro university physics, student contests, textbook problems'}];
  const LEVEL_SET=new Set(LEVELS.map(l=>l.k)),LEVEL_KEY='hlStudyLevel';
  /* a level's usual goals, ticked for the reader when they reach the goals step */
  const LEVEL_GOALS={L1:['ap','school'],L2:['jee'],L3:['olympiad'],L4:['univ']};
  function readLevel(){try{const v=localStorage.getItem(LEVEL_KEY)||'';return LEVEL_SET.has(v)?v:'';}catch(e){return '';}}
  function writeLevel(v){if(!LEVEL_SET.has(v))return;try{localStorage.setItem(LEVEL_KEY,v);}catch(e){}}
  /* the language a country's readers most likely want; the reader confirms it */
  const COUNTRY_LANG={KR:'ko',ES:'es',MX:'es',AR:'es',CO:'es',CL:'es',PE:'es',VE:'es',EC:'es',GT:'es',CU:'es',BO:'es',DO:'es',HN:'es',PY:'es',SV:'es',NI:'es',CR:'es',PA:'es',UY:'es',
    FR:'fr',BE:'fr',SN:'fr',CI:'fr',DE:'de',AT:'de',CH:'de',LI:'de',BR:'pt',PT:'pt',AO:'pt',MZ:'pt',RU:'ru',BY:'ru',KZ:'ru',KG:'ru',JP:'ja',CN:'zh',SG:'en',TW:'zh',HK:'zh',MO:'zh',
    VN:'vi',ID:'id',IN:'en',BD:'bn'};
  const langFor=cc=>COUNTRY_LANG[cc]||'en';

  /* the first visit: a sheet over the home page, one question at a time. 1 language and country (shown in English to
     everyone at first; choosing another language reloads the page in it and carries on at step 2), 2 who you are,
     3 your level (needed to go on: it decides today's problems), 4 what you prepare for or teach (optional).
     Where a step has been answered before (this device), it is filled in. */
  const STEP_KEY='hlWelcomeAt';
  const sheetStep=()=>{try{return Math.max(0,Math.min(3,Number(localStorage.getItem(STEP_KEY))||0));}catch(e){return 0;}};
  function openWelcome(doc,{lang,uiLang,countryHtml='',wireCountry=null,langs=[],flagSvg=null,onLang,onSave,step:at}={}){
    if(!doc||doc.getElementById('ppSheet'))return null;
    const L=uiLang||lang,cur=read(),lv=readLevel();let step=Number.isInteger(at)?at:sheetStep();
    if(!countryHtml&&step===0)step=1;   /* a member's country is on the account */
    const T=(ko,en)=>esc(tx(lang,ko,en));
    const box=doc.createElement('div');box.id='ppSheet';box.className='pp-sheet pp-wizsheet';box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-labelledby','ppSheetH');
    const langRow=langs.map(l=>`<label class="pp-lang"><input type="radio" name="pplang" value="${l.code}"${l.code===L?' checked':''}><span>${flagSvg?flagSvg(l.code):''}<b lang="${l.code}" translate="no">${esc(l.name)}</b></span></label>`).join('');
    const levelChips=LEVELS.map(p=>chip('radio','pplevel',p,p.k===lv,lang)).join('');
    const v=clean(cur),role=v[0]||'',goals=new Set(v.slice(1));
    box.innerHTML=`<form class="pp-card pp-wiz" novalidate>
      <p class="pp-count" aria-live="polite"></p>
      <h2 id="ppSheetH">${T('하슬라랩에 오신 걸 환영해요','Welcome to HaslaLab')}</h2>
      <p class="pp-lead">${T('네 가지만 물어볼게요. 답에 맞춰 홈과 오늘의 문제를 맞춥니다. 설정에서 언제든 바꿀 수 있어요.','Four quick questions. Home and today’s problems follow your answers, and you can change them in Settings at any time.')}</p>
      <div class="pp-body">
      <fieldset class="pp-step" data-step="0"><legend>${T('사용할 언어와 나라','Your language and country')}</legend>
        ${countryHtml?`<div class="pp-country">${countryHtml}</div>`:''}
        <div class="pp-langs" role="radiogroup" aria-label="${T('언어','Language')}">${langRow}</div></fieldset>
      <fieldset class="pp-step" data-step="1"><legend>${T('어떤 분이신가요?','Which describes you?')}</legend>
        <div class="pp-chips pp-roles">${ROLES.map(p=>chip('radio','pprole',p,p.k===role,lang)).join('')}</div></fieldset>
      <fieldset class="pp-step" data-step="2"><legend><span data-for="student">${T('어느 수준의 문제를 풀까요?','Which level do you want to practise at?')}</span><span data-for="teacher" hidden>${T('어느 수준을 가르치나요?','Which level do you teach?')}</span></legend>
        <div class="pp-chips pp-levels">${levelChips}</div></fieldset>
      <fieldset class="pp-step" data-step="3"><legend><span data-for="student">${T('무엇을 준비하나요? (여러 개, 선택)','What are you preparing for? (any, optional)')}</span><span data-for="teacher" hidden>${T('무엇을 가르치나요? (여러 개, 선택)','What do you teach? (any, optional)')}</span></legend>
        <div class="pp-chips">${GOALS.map(p=>chip('checkbox','purpose',p,goals.has(p.k),lang)).join('')}</div></fieldset>
      <p class="pp-need" role="alert" hidden></p>
      </div>
      <div class="pp-acts"><button type="button" class="pp-skip" data-pp="skip">${T('나중에','Later')}</button><button type="button" class="pp-back" data-pp="back">${T('이전','Back')}</button><button type="submit" class="pp-go">${T('다음','Next')}</button></div>
    </form>`;
    doc.body.append(box);
    const form=box.querySelector('form'),readCountry=wireCountry?wireCountry(form):()=>null,need=box.querySelector('.pp-need');
    const close=()=>{box.remove();doc.removeEventListener('keydown',key);};
    const key=e=>{if(e.key==='Escape'){markAsked();close();}};doc.addEventListener('keydown',key);
    const roleNow=()=>box.querySelector('input[name=pprole]:checked')?.value||'';
    const first=countryHtml?0:1;
    function paint(){
      box.querySelectorAll('.pp-step').forEach(f=>{f.hidden=Number(f.dataset.step)!==step;});
      box.querySelectorAll('[data-for]').forEach(x=>{x.hidden=x.dataset.for!==(roleNow()==='teacher'?'teacher':'student');});
      box.querySelector('.pp-count').textContent=tx(lang,`${step-first+1} / ${4-first}`,`${step-first+1} of ${4-first}`);
      box.querySelector('[data-pp="back"]').hidden=step<=first;
      box.querySelector('.pp-go').textContent=step===3?tx(lang,'시작하기','Start'):tx(lang,'다음','Next');
      box.querySelector('.pp-lead').hidden=step>first;
      need.hidden=true;try{localStorage.setItem(STEP_KEY,String(step));}catch(e){}
      setTimeout(()=>{const x=box.querySelector(`.pp-step[data-step="${step}"] input:checked`)||box.querySelector(`.pp-step[data-step="${step}"] input,.pp-step[data-step="${step}"] select`);x&&x.focus();},0);
    }
    const missing=msg=>{need.textContent=msg;need.hidden=false;};
    box.querySelector('[data-pp="skip"]').onclick=()=>{markAsked();close();};
    box.querySelector('[data-pp="back"]').onclick=()=>{step=Math.max(first,step-1);paint();};
    /* a level ticks its usual goals the first time the goals step is reached */
    let goalsSeeded=goals.size>0;
    form.onsubmit=e=>{e.preventDefault();
      if(step===0){
        const country=readCountry();if(country?.country){try{localStorage.setItem('hlCountry',country.country);}catch(x){}}
        const pick=box.querySelector('input[name=pplang]:checked')?.value||L;
        step=1;try{localStorage.setItem(STEP_KEY,'1');}catch(x){}
        if(pick!==L&&onLang){close();onLang(pick);return;}
        paint();return;}
      if(step===1){if(!roleNow())return missing(tx(lang,'하나를 골라 주세요.','Please pick one.'));step=2;paint();return;}
      if(step===2){const l=box.querySelector('input[name=pplevel]:checked')?.value;if(!l)return missing(tx(lang,'수준을 골라 주세요. 오늘의 문제가 이 수준에서 나옵니다.','Please pick a level. Today’s problems come from it.'));
        writeLevel(l);
        if(!goalsSeeded){goalsSeeded=true;for(const g of LEVEL_GOALS[l]||[]){const c=box.querySelector(`input[name=purpose][value="${g}"]`);if(c)c.checked=true;}}
        step=3;paint();return;}
      const list=write(chosenIn(form));try{localStorage.removeItem(STEP_KEY);}catch(x){}
      close();onSave&&onSave(list,{level:readLevel()});
    };
    /* the country suggests a language (only until the reader picks one themselves) */
    let langTouched=false;box.querySelectorAll('input[name=pplang]').forEach(r=>r.addEventListener('change',()=>{langTouched=true;}));
    form.addEventListener('change',e=>{if(langTouched||!e.target.matches('select,[name=country]'))return;const c=readCountry()?.country;const want=c&&langFor(c);
      const r=want&&box.querySelector(`input[name=pplang][value="${want}"]`);if(r)r.checked=true;});
    paint();
    return box;
  }

  /* home: one card per chosen purpose, each with its places; nothing when none is chosen */
  function homeHtml(lang,chosen){
    const list=clean(chosen);if(!list.length)return '';
    const shown=list[0]==='teacher'?list:list.length>1?list.slice(1):list;
    const cards=shown.map(k=>P.find(p=>p.k===k)).map(p=>`<section class="pp-home-card ds-card" data-purpose="${p.k}"><h3>${esc(tx(lang,p.ko,p.en))}</h3>
      <ul>${p.links.map(([href,ko,en])=>`<li><a href="${esc(href)}">${esc(tx(lang,ko,en))}</a></li>`).join('')}</ul></section>`).join('');
    return `<section class="pp-home" aria-labelledby="ppHomeH"><div class="pp-home-h"><h2 id="ppHomeH">${esc(tx(lang,'나에게 맞는 곳','Your places'))}</h2>
      <button type="button" class="pp-change" data-pp-open>${esc(tx(lang,'바꾸기','Change'))}</button></div><div class="pp-home-grid">${cards}</div></section>`;
  }
  /* home when nothing is chosen yet: a quiet row that opens the sheet */
  function askRowHtml(lang){
    return `<p class="pp-ask"><button type="button" data-pp-open>${esc(tx(lang,'학생인지 교사·교수인지 고르면 홈을 맞춰 드려요','Tell us who you are and home adapts'))}</button></p>`;
  }

  /* Settings: the same chips and a save button */
  function settingsHtml(lang,chosen){
    return `<form class="pp-settings" id="ppSettings"><h3 id="ppSettingsH">${esc(tx(lang,'나에게 맞추기','Tailor HaslaLab'))}</h3>
      <p class="set-help">${esc(tx(lang,'홈의 "나에게 맞는 곳"이 이에 맞춰 바뀝니다.','Home\'s "Your places" follows this.'))}</p>
      ${chipsHtml(lang,chosen)}<div class="set-toggle"><span class="cmerr" role="status"></span><button class="ds-btn primary sm" type="submit">${esc(tx(lang,'저장','Save'))}</button></div></form>`;
  }
  function wireSettings(form,lang,onSave){
    if(!form)return;wireChips(form);
    form.onsubmit=async e=>{e.preventDefault();const out=form.querySelector('.cmerr');out.classList.remove('set-ok');out.textContent='';
      const list=write(chosenIn(form));
      try{if(onSave)await onSave(list);out.classList.add('set-ok');out.textContent=tx(lang,'저장했습니다.','Saved.');}catch(er){out.textContent=String(er&&er.message||er);}};
  }

  const api={PURPOSES:P,ROLES,GOALS,LEVELS,LEVEL_GOALS,COUNTRY_LANG,langFor,readLevel,writeLevel,KEYS,clean,read,write,asked,markAsked,chipsHtml,chosenIn,openWelcome,homeHtml,askRowHtml,settingsHtml,wireSettings};
  if(typeof window!=='undefined')window.HL_PURPOSE=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})();
