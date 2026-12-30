/* Who a visitor is and what they study for, asked once right after sign-up (index.html ppAfterSignup) and changed any time in Settings.
   The sheet: the language and country (once per device), the role, any of the subjects (physics, chemistry, …, the
   olympiad section's subjects) and one of five goals (university physics, AP, JEE, contest prep, olympiad), which also
   sets the level today's problems come from. The goals, as listed in Settings and on home:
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
      ['#/learn/practice','오늘의 문제','Today’s problems'],['#/learn/practice?mode=tracks','내 교육과정 문제','My curriculum’s problems'],['#/learn/roadmap','로드맵','Roadmap'],['#/learn/guide','개념 노트','Concept notes'],['#/olympiad/schedule','대회 일정','Calendar']]},
    {k:'teacher',ko:'교사·교수',en:'Teacher or professor',subKo:'가르치고 문제를 내요',subEn:'Teaching and setting problems',links:[
      ['teach.html','시험지·변형 문제','Tests and variants'],['#/classes','학급과 과제','Classes and assignments'],['#/workshop/make','문제 만들기','Make problems'],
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
['#/inpho','INPhO 기출','INPhO papers']]},
    {k:'univ',ko:'전공 물리',en:'Physics major',subKo:'일반물리·대학생 대회',subEn:'Intro university physics and student contests',links:[
      ['#/learn/practice?track=univ','대학 일반물리 연습','Intro university practice'],['#/plancks','PLANCKS 기출','PLANCKS papers'],['#/ortvay','Ortvay 기출','Ortvay papers'],['#/physcup','Physics Cup','Physics Cup']]},
    {k:'school',ko:'고등학교 물리',en:'High-school physics',subKo:'나라별 교육과정에 맞춰',subEn:'Following your country’s curriculum',links:[
      ['#/learn/practice','오늘의 문제','Today’s problems'],['#/learn/practice?mode=tracks','내 교육과정 문제','My curriculum’s problems'],['#/learn/roadmap','로드맵','Roadmap'],['#/learn/guide','개념 노트','Concept notes'],['#/learn/lab','시뮬레이션','Simulations']]},
  ];
  /* the subjects HaslaLab covers (index.html SUBJ, the olympiad section): any of them. The olympiad pages open on the
     first one, and home shows a card per subject. */
  const SUBJECTS=[
    {k:'phys',ko:'물리',en:'Physics',subKo:'IPhO · APhO · EuPhO',subEn:'IPhO, APhO, EuPhO',links:[['#/problems','레이팅별 기출','Rated past problems'],['#/comps/phys','물리 대회','Physics competitions'],['#/learn/practice','오늘의 문제','Today’s problems']]},
    {k:'chem',ko:'화학',en:'Chemistry',subKo:'IChO · USNCO',subEn:'IChO, USNCO',links:[['#/comps/chem','화학 대회 기출','Chemistry papers']]},
    {k:'bio',ko:'생물',en:'Biology',subKo:'IBO · USABO',subEn:'IBO, USABO',links:[['#/comps/bio','생물 대회 기출','Biology papers']]},
    {k:'earth',ko:'지구과학',en:'Earth science',subKo:'IESO',subEn:'IESO',links:[['#/comps/earth','지구과학 대회 기출','Earth science papers']]},
    {k:'astro',ko:'천문',en:'Astronomy',subKo:'IOAA · IAO',subEn:'IOAA, IAO',links:[['#/comps/astro','천문 대회 기출','Astronomy papers']]},
    {k:'math',ko:'수학',en:'Mathematics',subKo:'IMO · KMO · AMC',subEn:'IMO, KMO, AMC',links:[['#/comps/math','수학 대회 기출','Mathematics papers']]},
    {k:'info',ko:'정보',en:'Informatics',subKo:'IOI · USACO',subEn:'IOI, USACO',links:[['#/comps/info','정보 대회','Informatics contests']]},
    {k:'sci',ko:'통합과학',en:'Integrated science',subKo:'IJSO',subEn:'IJSO',links:[['#/comps/sci','통합과학 대회 기출','Integrated science papers']]},
  ];
  /* what the reader prepares for, one of five; it also sets the level today's problems come from (hlStudyLevel) */
  const TRACKS=['school','univ','ap','jee','contest','olympiad'];
  /* what a country is offered: its own school exam first (Korea its curriculum, India JEE), AP everywhere, then the
     ones that are the same everywhere (university physics, contests such as F=ma, BPhO and Physics Bowl, olympiad) */
  const countryNow=()=>{try{const c=localStorage.getItem('hlCountry')||'';return /^[A-Z]{2}$/.test(c)?c:'';}catch(e){return '';}};
  /* the national curricula (learn-path.js CURRICULA): read from the page, or required in Node */
  const LP=()=>{if(typeof window!=='undefined'&&window.HL_LEARN_PATH)return window.HL_LEARN_PATH;try{return typeof require==='function'?require('./learn-path.js'):null;}catch(e){return null;}};
  const curriculumOf=cc=>LP()?.curriculumOf?.(cc)||null;
  const tracksFor=(country,lang)=>{const cc=country||(lang==='ko'?'KR':'');
    const own=cc==='KR'||curriculumOf(cc)?'school':cc==='IN'?'jee':'';
    return [...(own?[own]:[]),'ap','univ','contest','olympiad'];};   /* AP is offered everywhere (Korean schools take it too) */
  const TRACK_LEVEL={univ:'L5',ap:'L2',jee:'L1',contest:'L3',olympiad:'L4',school:'L1'};
  const P=[...ROLES,...GOALS,...SUBJECTS],ROLE_SET=new Set(ROLES.map(r=>r.k)),GOAL_SET=new Set(GOALS.map(g=>g.k)),SUBJ_SET=new Set(SUBJECTS.map(x=>x.k));
  /* one role and any goals (what a student prepares for, or what a teacher teaches). An older list with goals and no
     role (or 'club', 'create') reads as a student's; the older 'prof' is now part of 'teacher'. */
  const clean=list=>{
    const v=(Array.isArray(list)?list.filter(k=>typeof k==='string'):[]).map(k=>k==='prof'?'teacher':k);
    const goals=[...new Set(v.filter(k=>GOAL_SET.has(k)))],subjects=SUBJECTS.map(x=>x.k).filter(k=>v.includes(k));
    const role=v.find(k=>ROLE_SET.has(k))||(goals.length||subjects.length?'student':null);
    return role?[role,...GOALS.map(g=>g.k).filter(k=>goals.includes(k)),...subjects]:[];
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
  /* AP: which course the reader takes (Physics 1, 2, C: Mechanics, C: E&M; any of them). Asked under the goals once AP is
     picked; today's problems then come from those tracks only (practice-tools.js levelFor reads hlApCourse). */
  const AP_COURSES=[{k:'ap1',ko:'AP Physics 1',en:'AP Physics 1',subKo:'대수 기반 역학',subEn:'Algebra-based mechanics'},
    {k:'ap2',ko:'AP Physics 2',en:'AP Physics 2',subKo:'유체 · 열 · 전자기 · 광학 · 현대',subEn:'Fluids, thermo, E&M, optics, modern'},
    {k:'apcm',ko:'AP Physics C: 역학',en:'AP Physics C: Mechanics',subKo:'미적분 기반 역학',subEn:'Calculus-based mechanics'},
    {k:'apce',ko:'AP Physics C: 전자기',en:'AP Physics C: E&M',subKo:'미적분 기반 전자기',subEn:'Calculus-based electricity and magnetism'}];
  const AP_KEY='hlApCourse',AP_SET=new Set(AP_COURSES.map(c=>c.k));
  function readAp(){try{const v=JSON.parse(localStorage.getItem(AP_KEY)||'[]');return Array.isArray(v)?v.filter(k=>AP_SET.has(k)):[];}catch(e){return [];}}
  function writeAp(list){const v=[...new Set((list||[]).filter(k=>AP_SET.has(k)))];try{if(v.length)localStorage.setItem(AP_KEY,JSON.stringify(v));else localStorage.removeItem(AP_KEY);}catch(e){}return v;}
  const apIn=box=>[...box.querySelectorAll('input[name=ppap]:checked')].map(i=>i.value);
  const apHtml=(lang,show)=>{const on=new Set(readAp());
    return `<div class="pp-ap"${show?'':' hidden'}><p class="pp-ap-q">${esc(tx(lang,'어떤 AP 물리를 준비하나요? (여러 개)','Which AP Physics course? (choose any)'))}</p>
      <div class="pp-chips">${AP_COURSES.map(c=>chip('checkbox','ppap',c,on.has(c.k),lang)).join('')}</div></div>`;};
  /* the AP row shows while AP is the goal picked */
  const apToggle=box=>{const ap=box.querySelector('.pp-ap');if(ap)ap.hidden=box.querySelector('input[name=purpose]:checked')?.value!=='ap';};
  /* the five as the sheet names them: not tied to physics, since the subjects are chosen beside them */
  const TRACK_LABEL={
    school:{ko:'고등학교 물리 (한국 교육과정)',en:'High-school physics (Korean curriculum)',subKo:'통합과학 · 물리학 Ⅰ · Ⅱ, 수능 · 내신 기출',subEn:'Integrated science, Physics I and II, CSAT and school exams'},
    univ:{ko:'전공 물리',en:'Physics major',subKo:'일반물리 · 대학생 대회',subEn:'Intro university physics and student contests'},
    ap:{ko:'AP',en:'AP',subKo:'AP Physics · Chemistry · Biology · Calculus',subEn:'AP Physics, Chemistry, Biology, Calculus'},
    jee:{ko:'JEE',en:'JEE',subKo:'JEE Main · Advanced',subEn:'JEE Main and Advanced'},
    contest:{ko:'경시대회',en:'Contests',subKo:'F=ma · AMC · USNCO · BPhO 1단계 등',subEn:'F=ma, AMC, USNCO, BPhO Round 1 and more'},
    olympiad:{ko:'올림피아드',en:'Olympiad',subKo:'국가 선발전과 국제대회(IPhO · IMO · IChO …)',subEn:'National selection and international rounds (IPhO, IMO, IChO …)'}};
  /* the school goal in the reader's own country's words: Korea's curriculum, or the syllabus learn-path.js lists */
  const countryName=(cc,lang)=>{try{return new Intl.DisplayNames([lang],{type:'region'}).of(cc)||cc;}catch(e){return cc;}};
  const schoolLabel=country=>{const C=country!=='KR'&&curriculumOf(country),L=C?{ko:C.name.ko,en:C.name.en,subKo:C.sub.ko,subEn:C.sub.en}:TRACK_LABEL.school,cc=C?country:'KR';
    /* under the name, whose curriculum it follows, so the reader sees it is their own */
    /* a further language (site-i18n.js active): the country in that language and each part from its dictionary, since the
       joined line is not in it */
    const I=typeof window==='object'&&window.HL_I18N,tl=I&&I.active&&I.active!=='ko'&&I.active!=='en'?I.active:'';
    const subEn=tl?`${I.t('{name}’s curriculum',tl).replace('{name}',countryName(cc,tl))} · ${I.t(L.subEn,tl)}`:`${countryName(cc,'en')}’s curriculum · ${L.subEn}`;
    return {...L,subKo:`${countryName(cc,'ko')} 교육과정에 맞춤 · ${L.subKo}`,subEn};};
  const TRACK_GOALS=(country,lang)=>{const cc=country||(lang==='ko'?'KR':'');
    return tracksFor(cc,lang).map(k=>({k,...(k==='school'?schoolLabel(cc):TRACK_LABEL[k])}));};
  const trackOf=list=>TRACKS.find(k=>list.includes(k))||'';
  function chipsHtml(lang,chosen){
    const v=clean(chosen),role=v[0]||'',track=trackOf(v),subs=new Set(v.filter(k=>SUBJ_SET.has(k)));
    return `<fieldset class="pp-step"><legend>${esc(tx(lang,'어떤 분이신가요?','Which describes you?'))}</legend>
      <div class="pp-chips pp-roles">${ROLES.map(p=>chip('radio','pprole',p,p.k===role,lang)).join('')}</div></fieldset>
      <fieldset class="pp-step"><legend>${esc(tx(lang,'과목 (여러 개)','Subjects (choose any)'))}</legend>
      <div class="pp-chips pp-subjs">${SUBJECTS.map(p=>chip('checkbox','ppsubj',p,subs.has(p.k),lang)).join('')}</div></fieldset>
      <fieldset class="pp-step"><legend><span data-for="student"${role==='teacher'?' hidden':''}>${esc(tx(lang,'무엇을 준비하나요?','What are you preparing for?'))}</span><span data-for="teacher"${role==='teacher'?'':' hidden'}>${esc(tx(lang,'무엇을 가르치나요?','What do you teach?'))}</span></legend>
      <div class="pp-chips">${TRACK_GOALS(countryNow(),lang).map(p=>chip('radio','purpose',p,p.k===track,lang)).join('')}</div>${apHtml(lang,track==='ap')}</fieldset>`;
  }
  function wireChips(box){
    box.addEventListener('change',e=>{if(e.target.name==='purpose')apToggle(box);});
    box.querySelectorAll('input[name=pprole]').forEach(r=>r.addEventListener('change',()=>{if(r.checked)box.querySelectorAll('[data-for]').forEach(x=>{x.hidden=x.dataset.for!==r.value;});}));
    const goals=box.querySelector('.pp-goals');if(!goals)return;
    box.querySelectorAll('input[name=pprole]').forEach(r=>r.addEventListener('change',()=>{if(!goals||!r.checked)return;goals.hidden=false;
      goals.querySelectorAll('[data-for]').forEach(x=>{x.hidden=x.dataset.for!==r.value;});}));
  }
  const chosenIn=box=>{const r=box.querySelector('input[name=pprole]:checked');
    return clean(r?[r.value,...[...box.querySelectorAll('input[name=purpose]:checked,input[name=ppsubj]:checked')].map(i=>i.value)]:[]);};
  /* the chosen subjects (physics when none), the first one opening the olympiad pages */
  const subjectsOf=list=>{const v=clean(list).filter(k=>SUBJ_SET.has(k));return v;};
  function applySubjects(list){const v=subjectsOf(list);if(v.length){try{localStorage.setItem('hlSubj',v[0]);}catch(e){}}}

  /* the study level (practice-tools.js STUDY_LEVELS has the same five keys; tests/test-purpose.cjs checks): what a
     student practises, or the level a teacher teaches. It decides where today's problems come from. */
  const LEVELS=[
    {k:'L1',ko:'고등학교',en:'High school',subKo:'우리나라 고등학교 과정과 입시 (한국: 내신 · 수능 통합과학)',subEn:'Your country\'s school course and entrance exam'},
    {k:'L2',ko:'AP',en:'AP',subKo:'AP Physics 1 · 2 · C',subEn:'AP Physics 1, 2 and C'},
    {k:'L3',ko:'경시대회',en:'Competitions',subKo:'F=ma, Physics Bowl, BPhO, CAP, 물리대회 중급·고급',subEn:'F=ma, Physics Bowl, BPhO, CAP, KPhC intermediate and advanced'},
    {k:'L4',ko:'올림피아드',en:'Olympiad',subKo:'IPhO · APhO · USAPhO, 각국 올림피아드와 선발 시험',subEn:'IPhO, APhO, USAPhO, national olympiads and selection tests'},
    {k:'L5',ko:'전공 물리',en:'Physics major',subKo:'EuPhO · OPhO · NBPhO · Physics Cup, 물리대회 전문가, 교재 문제',subEn:'EuPhO, OPhO, NBPhO, Physics Cup, KPhC expert, textbook problems'}];
  const LEVEL_SET=new Set(LEVELS.map(l=>l.k)),LEVEL_KEY='hlStudyLevel';
  /* a level's usual goals, ticked for the reader when they reach the goals step */
  const LEVEL_GOALS={L1:['school','jee'],L2:['ap'],L3:['contest'],L4:['olympiad'],L5:['univ']};
  /* a level saved before the five levels (no hlStudyLevelV) moves once: L1 → high school in Korea else AP, L2 (JEE) →
     high school, L3 → olympiad, L4 → university (practice-tools.js migrateLevel) */
  function readLevel(){try{let v=localStorage.getItem(LEVEL_KEY)||'';
      if(v&&localStorage.getItem(LEVEL_KEY+'V')!=='2'){const c=localStorage.getItem('hlCountry')||'';v={L1:c==='KR'||!c?'L1':'L2',L2:'L1',L3:'L4',L4:'L5'}[v]||v;localStorage.setItem(LEVEL_KEY,v);localStorage.setItem(LEVEL_KEY+'V','2');}
      return LEVEL_SET.has(v)?v:'';}catch(e){return '';}}
  function writeLevel(v){if(!LEVEL_SET.has(v))return;try{localStorage.setItem(LEVEL_KEY,v);localStorage.setItem(LEVEL_KEY+'V','2');}catch(e){}}
  /* the language a country's readers most likely want; the reader confirms it */
  const COUNTRY_LANG={KR:'ko',ES:'es',MX:'es',AR:'es',CO:'es',CL:'es',PE:'es',VE:'es',EC:'es',GT:'es',CU:'es',BO:'es',DO:'es',HN:'es',PY:'es',SV:'es',NI:'es',CR:'es',PA:'es',UY:'es',
    FR:'fr',BE:'fr',SN:'fr',CI:'fr',DE:'de',AT:'de',CH:'de',LI:'de',BR:'pt',PT:'pt',AO:'pt',MZ:'pt',RU:'ru',BY:'ru',KZ:'ru',KG:'ru',JP:'ja',CN:'zh',SG:'en',TW:'zh',HK:'zh',MO:'zh',
    VN:'vi',ID:'id',IN:'en',BD:'bn',SA:'ar',AE:'ar',EG:'ar',JO:'ar',QA:'ar',KW:'ar',BH:'ar',OM:'ar',MA:'ar',DZ:'ar',TN:'ar',IQ:'ar',LB:'ar',TH:'th'};
  const langFor=cc=>COUNTRY_LANG[cc]||'en';

  /* after sign-up: a sheet over the page, one question at a time. 1 language and country (shown in English to
     everyone at first; choosing another language reloads the page in it and carries on at step 2), 2 who you are,
     3 your level (needed to go on: it decides today's problems), 4 what you prepare for or teach (optional).
     Where a step has been answered before (this device), it is filled in. */
  const STEP_KEY='hlWelcomeAt',LAST=3;
  const sheetStep=()=>{try{return Math.max(0,Math.min(LAST,Number(localStorage.getItem(STEP_KEY))||0));}catch(e){return 0;}};
  /* the country, once per device: the sheet asks it only while none is kept here (hlCountry), and sign-up carries it
     into the account's information */
  function countryKept(){try{return /^[A-Z]{2}$/.test(localStorage.getItem('hlCountry')||'')&&!localStorage.getItem('hlCountryBy');}catch(e){return false;}}
  function openWelcome(doc,{lang,uiLang,countryHtml='',wireCountry=null,langs=[],flagSvg=null,onLang,onSave,step:at}={}){
    if(!doc||doc.getElementById('ppSheet'))return null;
    const L=uiLang||lang,cur=read();let step=Number.isInteger(at)?at:sheetStep();
    if(!countryHtml&&step===0)step=1;   /* the country is already known (this device or the account) */
    const T=(ko,en)=>esc(tx(lang,ko,en));
    const box=doc.createElement('div');box.id='ppSheet';box.className='pp-sheet pp-wizsheet';box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-labelledby','ppSheetH');
    const langRow=langs.map(l=>`<label class="pp-lang"><input type="radio" name="pplang" value="${l.code}"${l.code===L?' checked':''}><span>${flagSvg?flagSvg(l.code):''}<b lang="${l.code}" translate="no">${esc(l.name)}</b></span></label>`).join('');
    const v=clean(cur),role=v[0]||'',track=trackOf(v),subs=new Set(v.filter(k=>SUBJ_SET.has(k)));
    box.innerHTML=`<form class="pp-card pp-wiz" novalidate>
      <p class="pp-count" aria-live="polite"></p>
      <h2 id="ppSheetH">${T('하슬라랩에 오신 걸 환영해요','Welcome to HaslaLab')}</h2>
      <p class="pp-lead">${T('몇 가지만 물어볼게요. 답에 맞춰 올림피아드와 문제 풀기를 맞춥니다. 설정에서 언제든 바꿀 수 있어요.','A few quick questions. The olympiad pages and practice follow your answers, and you can change them in Settings at any time.')}</p>
      <div class="pp-body">
      <fieldset class="pp-step" data-step="0"><legend>${T('사용할 언어와 나라','Your language and country')}</legend>
        ${countryHtml?`<div class="pp-country">${countryHtml}</div>`:''}
        <div class="pp-langs" role="radiogroup" aria-label="${T('언어','Language')}">${langRow}</div>
        <p class="pp-sub">${T('나라는 이 기기에 저장되고, 가입하면 계정 정보로 옮겨집니다. 다시 묻지 않아요.','Your country is kept on this device and moves to your account when you sign up. We won’t ask again.')}</p></fieldset>
      <fieldset class="pp-step" data-step="1"><legend>${T('어떤 분이신가요?','Which describes you?')}</legend>
        <div class="pp-chips pp-roles">${ROLES.map(p=>chip('radio','pprole',p,p.k===role,lang)).join('')}</div></fieldset>
      <fieldset class="pp-step" data-step="2"><legend><span data-for="student">${T('어떤 과목을 공부하나요? (여러 개)','Which subjects do you study? (choose any)')}</span><span data-for="teacher" hidden>${T('어떤 과목을 가르치나요? (여러 개)','Which subjects do you teach? (choose any)')}</span></legend>
        <div class="pp-chips pp-subjs">${SUBJECTS.map(p=>chip('checkbox','ppsubj',p,subs.has(p.k),lang)).join('')}</div></fieldset>
      <fieldset class="pp-step" data-step="3"><legend><span data-for="student">${T('무엇을 준비하나요?','What are you preparing for?')}</span><span data-for="teacher" hidden>${T('무엇을 가르치나요?','What do you teach?')}</span></legend>
        <div class="pp-chips pp-tracks"></div>
        ${apHtml(lang,false)}
        <p class="pp-sub" data-for="student">${T('고른 목표에 맞춰 오늘의 문제가 나오고, 같은 목표를 고른 사람끼리 레이팅 순위를 겨룹니다. 목표는 나중에 설정 → 학습에서 바꿀 수 있고, 바꾸면 지금 레이팅을 바탕으로 새 목표의 시작 레이팅을 정합니다.','Today\'s problems follow the goal you pick, and you are ranked against others with the same goal. You can change it later in Settings → Learning; your current rating then sets your starting rating at the new goal.')}</p></fieldset>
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
      const total=LAST+1-first;
      box.querySelector('.pp-count').textContent=tx(lang,`${step-first+1} / ${total}`,`${step-first+1} of ${total}`);
      box.querySelector('[data-pp="back"]').hidden=step<=first;
      box.querySelector('.pp-go').textContent=step===LAST?tx(lang,'시작하기','Start'):tx(lang,'다음','Next');
      box.querySelector('.pp-lead').hidden=step>first;
      /* the goals follow the country chosen in the first step */
      if(step===LAST){const tb=box.querySelector('.pp-tracks'),was=tb.querySelector('input:checked')?.value||track;
        tb.innerHTML=TRACK_GOALS(countryNow(),lang).map(p=>chip('radio','purpose',p,p.k===was,lang)).join('');apToggle(box);}
      need.hidden=true;try{localStorage.setItem(STEP_KEY,String(step));}catch(e){}
      setTimeout(()=>{const x=box.querySelector(`.pp-step[data-step="${step}"] input:checked`)||box.querySelector(`.pp-step[data-step="${step}"] input,.pp-step[data-step="${step}"] select`);x&&x.focus();},0);
    }
    const missing=msg=>{need.textContent=msg;need.hidden=false;};
    box.querySelector('[data-pp="skip"]').onclick=()=>{markAsked();close();};
    box.querySelector('[data-pp="back"]').onclick=()=>{step=Math.max(first,step-1);paint();};
    form.onsubmit=e=>{e.preventDefault();
      if(step===0){
        const country=readCountry();if(country?.country){try{localStorage.setItem('hlCountry',country.country);localStorage.removeItem('hlCountryBy');}catch(x){}}
        const pick=box.querySelector('input[name=pplang]:checked')?.value||L;
        step=1;try{localStorage.setItem(STEP_KEY,'1');}catch(x){}
        if(pick!==L&&onLang){close();onLang(pick);return;}
        paint();return;}
      if(step===1){if(!roleNow())return missing(tx(lang,'하나를 골라 주세요.','Please pick one.'));step=2;paint();return;}
      if(step===2){if(!box.querySelector('input[name=ppsubj]:checked'))return missing(tx(lang,'과목을 하나 이상 골라 주세요.','Please pick at least one subject.'));step=3;paint();return;}
      const t=box.querySelector('input[name=purpose]:checked')?.value;
      if(!t)return missing(tx(lang,'하나를 골라 주세요. 오늘의 문제가 이 수준에서 나옵니다.','Please pick one. Today’s problems come from it.'));
      if(t==='ap'&&!apIn(box).length)return missing(tx(lang,'AP 과목을 하나 이상 골라 주세요.','Please pick at least one AP course.'));
      writeLevel(TRACK_LEVEL[t]);if(t==='ap')writeAp(apIn(box));
      const list=write(chosenIn(form));applySubjects(list);try{localStorage.removeItem(STEP_KEY);}catch(x){}
      close();onSave&&onSave(list,{level:readLevel()});
    };
    form.addEventListener('change',e=>{if(e.target.name==='purpose')apToggle(box);});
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
    const shown=list[0]==='teacher'||list.length<2?list:list.slice(1);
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
      const list=write(chosenIn(form));applySubjects(list);const t=trackOf(list);if(t)writeLevel(TRACK_LEVEL[t]);if(t==='ap')writeAp(apIn(form));
      try{if(onSave)await onSave(list);out.classList.add('set-ok');out.textContent=tx(lang,'저장했습니다.','Saved.');}catch(er){out.textContent=String(er&&er.message||er);}};
  }

  const api={AP_COURSES,readAp,writeAp,PURPOSES:P,ROLES,GOALS,SUBJECTS,TRACKS,tracksFor,TRACK_GOALS,TRACK_LEVEL,subjectsOf,countryKept,LEVELS,LEVEL_GOALS,COUNTRY_LANG,langFor,readLevel,writeLevel,KEYS,clean,read,write,asked,markAsked,chipsHtml,chosenIn,openWelcome,homeHtml,askRowHtml,settingsHtml,wireSettings};
  if(typeof window!=='undefined')window.HL_PURPOSE=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})();
