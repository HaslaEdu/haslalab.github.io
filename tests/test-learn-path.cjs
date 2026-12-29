const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const Runtime=require('../site-runtime.js'),P=require('../learn-path.js');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
const main=[...read('index.html').matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)].find(match=>match[1].includes('const REL ='))[1];
const links=html=>[...html.matchAll(/<a\b[^>]*href="([^"]+)"/g)].map(match=>match[1]);
function app(hash='#/learn/physics'){
  let navHtml='';
  const node={dataset:{},style:{},classList:{toggle(){},add(){},remove(){}},setAttribute(){},addEventListener(){},querySelector(){return null},querySelectorAll(){return[]}};
  const nav={...node,set innerHTML(v){navHtml=v;},get innerHTML(){return navHtml;}};
  const context={window:{HL_RUNTIME:Runtime},URL,URLSearchParams,console,
    location:{hash,search:''},history:{replaceState(){}},
    document:{getElementById:id=>id==='nav'?nav:node,querySelector:()=>null,querySelectorAll:()=>[],documentElement:{dataset:{theme:'light'}},body:node},
    localStorage:{getItem:()=>null,setItem(){}},sessionStorage:{getItem:()=>null,setItem(){}},
    addEventListener(){},matchMedia:()=>({matches:false}),setTimeout(){},clearTimeout(){},requestAnimationFrame(){},cancelAnimationFrame(){},
    fetch:async()=>{throw Error('learning pages must not fetch resources');}};
  vm.createContext(context);
  for(const file of ['site-catalogue.js','paper-languages.js','examdur.js','rupho-archive.js','learn-path.js','site-design.js'])vm.runInContext(read(file),context,{filename:file});
  context.HLexam=context.window.HLexam;
  context.window.HL_LEARN_PATH=context.HL_LEARN_PATH; /* in a browser globalThis is window */
  vm.runInContext(main.replace(/render\(\);\s*$/,''),context,{filename:'index-main.js'});
  return{run:code=>vm.runInContext(code,context),nav:()=>navHtml,context};
}

test('index.html loads the learning path before the page script',()=>{
  const html=read('index.html'),at=html.indexOf('<script src="learn-path.js'),page=html.indexOf('const REL =');
  assert.ok(at>0&&at<page);
});

test('every stage covers two steps, and the ten steps are covered once',()=>{
  const steps=P.STAGES.flatMap(stage=>{assert.equal(stage.steps[1]-stage.steps[0],1);return[stage.steps[0],stage.steps[1]];});
  assert.deepEqual(steps,[1,2,3,4,5,6,7,8,9,10]);
  for(const stage of P.STAGES)for(const field of ['name','who','goal','sources'])for(const language of ['ko','en'])assert.ok(stage[field][language],stage.key+' '+field);
  assert.equal(P.stageOf(1).key,'intro');assert.equal(P.stageOf(10).key,'national');assert.equal(P.stageOf(11),null);
});

test('the topic map has unique keys, both languages, a first step and problem-bank subjects the search knows',()=>{
  const searchSubjects=new Set([...read('problem-search.js').matchAll(/(\w+):\['[^']+','[^']+'\]/g)].map(match=>match[1]));
  const keys=new Set();
  for(const area of P.AREAS){
    if(area.bank)assert.ok(searchSubjects.has(area.bank),area.key);
    for(const sub of area.subtopics){
      const key=area.key+'/'+sub.key;assert.ok(!keys.has(key),key);keys.add(key);
      assert.ok(sub.name.ko&&sub.name.en,key);assert.ok(sub.from>=1&&sub.from<=10,key);assert.ok(sub.kw.length>0,key);
      if(sub.bank)assert.ok(searchSubjects.has(sub.bank),key);
    }
  }
  assert.equal(P.SUBTOPICS.size,keys.size);
});

test('PhysLeague labels are reclassified, misfiled topics move, and noise is left for review',()=>{
  const cases=[
    ['역학','트랜지스터','modern','solids'],['역학','p-n 접합 다이오드를 이해한다.','modern','solids'],
    ['역학','물질의 자성','em','magnetic_materials'],['광학','도플러 효과를 이해한다.','waves','sound'],
    ['역학','포물선 운동의 역학적 에너지 보존','mechanics','energy'],['역학','운동량 보존과 상대 속도','mechanics','momentum'],
    ['전자기','전자기 유도 자료 분석 및 해석하기','em','induction'],['전자기','저항의 연결과 소비 전력','em','dc_circuits'],
    ['광학','이중 슬릿에 의한 빛의 간섭','optics','interference'],['광학','빛의 굴절과 전반사','optics','refraction'],
    ['열물리','열기관의 열효율을 이해한다.','thermal','heat_engines'],['현대물리','보어의 수소 원자 모형','modern','atoms'],
    ['역학','케플러 법칙 자료 분석 및 해석하기','mechanics','gravitation'],['역학','가속 좌표계와 관성력','mechanics','noninertial']];
  for(const [topic,label,area,subtopic] of cases){
    const found=P.classifyLeagueTopic(topic,label);
    assert.deepEqual([found.area,found.subtopic,found.confidence],[area,subtopic,'keyword'],label);
  }
  for(const label of ['{출제의도}','[ ]','물리학Ⅰ 문항 15 개념','( ), ( ) .','ms'])assert.equal(P.classifyLeagueTopic('역학',label).subtopic,null,label);
  assert.equal(P.classifyLeagueTopic('미분류','물리학Ⅰ 문항 9 개념(검수 필요)'),null);
});

test('school-exam difficulty and olympiad stars land on one ten-step scale',()=>{
  assert.equal(P.stepFromCsat(2),2);assert.equal(P.stepFromCsat(24),6);assert.equal(P.stepFromCsat(13),4);
  assert.equal(P.stepFromCsat(0),2);assert.equal(P.stepFromCsat('x'),null);
  assert.deepEqual([1,2,3,4,5].map(P.stepFromStars),[5,6,7,8,9]);assert.equal(P.stepFromStars(0),null);
  assert.equal(P.bankSubjectOf('modern','special_relativity'),'special_relativity');assert.equal(P.bankSubjectOf('modern','photon'),'quantum_mechanics');
});

test('the unit map is the roadmap\'s second tab: stages, the topic map with practice links, and no fetches; the old physics page goes there',()=>{
  const a=app();
  for(const language of ['ko','en']){
    a.run(`lang=${JSON.stringify(language)}`);
    for(const html of [a.run('viewLearnSubject("physics")'),a.run('viewLearnRoadmap("units")')]){
      assert.equal((html.match(/class="lp-stage"/g)||[]).length,P.STAGES.length);
      assert.equal((html.match(/data-subtopic="/g)||[]).length,P.SUBTOPICS.size);
      assert.ok(links(html).includes('#/learn'));
      assert.ok(links(html).includes('#/learn/practice?unit=mechanics/momentum'));
      assert.ok(links(html).includes('#/learn/roadmap')&&links(html).includes('#/learn/roadmap?view=units'),'both roadmap tabs');
      assert.match(html,/href="#\/learn\/roadmap\?view=units" aria-current="page"/);
      assert.ok(!links(html).includes('#/learn/physics/studio'),'the studio stays for administrators');
      assert.match(html,language==='ko'?/어디서 시작할까요/:/Where to start/);
    }
  }
  /* the studio is on the Learn page for administrators only */
  assert.ok(!links(a.run('viewLearnHome()')).includes('#/learn/physics/studio'));
  a.run('cm.me={id:1,role:"admin"}');assert.ok(links(a.run('viewLearnHome()')).includes('#/learn/physics/studio'));a.run('cm.me=null');
  assert.deepEqual(Runtime.routeNeeds('#/learn/physics/search?subject=optics'),[]);
  /* #/learn/physics is replaced by the unit map */
  const replaced=[];a.context.history.replaceState=(s,t,url)=>replaced.push(url);
  a.context.location.hash='#/learn/physics';try{a.run('render()');}catch(e){}
  assert.equal(replaced[0],'#/learn/roadmap?view=units');
  for(const hash of ['#/learn/roadmap','#/learn/courses','#/learn/lab','#/learn/subjects','#/learn'])assert.deepEqual(Runtime.routeNeeds(hash),[],hash);
});

test('the search page forwards only a valid topic and difficulty to the search frame',()=>{
  const a=app('#/learn/physics/search?subject=optics&stars=3');
  let src=/id="learnSearchFrame"[^>]*src="([^"]+)"/.exec(a.run('viewLearnSearch()'))[1];
  let q=new URLSearchParams(src.split('?')[1]);assert.equal(q.get('subject'),'optics');assert.equal(q.get('stars'),'3');
  a.context.location.hash='#/learn/physics/search?subject=%3Cscript%3E&stars=9';
  src=/id="learnSearchFrame"[^>]*src="([^"]+)"/.exec(a.run('viewLearnSearch()'))[1];
  q=new URLSearchParams(src.split('?')[1]);assert.equal(q.get('subject'),null);assert.equal(q.get('stars'),null);
});

test('the top menu: Home, Learn (with practice), Classes & clubs, Workshop, Olympiad, Community; the current one is marked',()=>{
  const a=app('#/');
  for(const language of ['ko','en']){
    a.run(`lang=${JSON.stringify(language)}`);
    for(const [active,hash,on] of [['home','#/',null],['learn','#/learn/physics','#/learn/practice'],['learn','#/learn/lab','#/learn/practice'],['learn','#/learn/practice','#/learn/practice'],['learn','#/learn/practice?item=ap1-q3','#/learn/practice'],
      ['learn','#/learn/physics/search','#/learn/practice'],['learn','#/ranking','#/learn/practice'],['classes','#/classes','#/classes'],['comps','#/comps','#/olympiad'],['comps','#/archive/books/phys','#/olympiad'],['comps','#/lab','#/olympiad'],['weekly','#/monthly','#/olympiad'],
      ['olympiad','#/olympiad','#/olympiad'],['workshop','#/workshop','#/workshop'],['workshop','#/workshop/make','#/workshop'],['learn','#/problems?tab=rank','#/learn/practice'],['community','#/community','#/community'],['about','#/about',null],['me','#/me',null]]){
      a.context.location.hash=hash;a.run(`paintPageChrome(${JSON.stringify(active)})`);
      const top=active==='home'?'#/':on;
      assert.deepEqual(links(a.nav()),['#/','#/learn/practice','#/classes','#/workshop','#/olympiad','#/community'],hash);
      assert.equal((a.nav().match(/class="on"/g)||[]).length,top?1:0,hash);
      if(on)assert.match(a.nav(),new RegExp(`href="${on.replace(/[/?]/g,'\\$&')}" class="on" aria-current="page"`),hash);
      /* the website's phone bar: Home, Practice, Classes, Olympiad, Community, Me; a Workshop page lights Classes there
         (the phone app has its own bar: Home, Learn, the camera, Community, Me) */
      const phone=a.run('window.HL_SITE_MENU');
      assert.deepEqual(Array.from(phone.items,x=>x.href),['#/','#/learn/practice','#/classes','#/olympiad','#/community','#/me'],hash);
      const cur=Array.from(phone.items).filter(x=>x.on).map(x=>x.href);
      assert.deepEqual(cur,active==='home'?['#/']:active==='me'?['#/me']:on==='#/workshop'?['#/classes']:on?[on]:[],hash);
    }
    assert.deepEqual(Array.from(a.run('window.HL_SITE_MENU.items'),x=>x.label),language==='ko'?['홈','연습','학급','올림피아드','커뮤니티','나']:['Home','Practice','Classes','Olympiad','Community','Me']);
    assert.equal(a.run('UI[lang].navOly'),language==='ko'?'올림피아드':'Olympiad');
    assert.equal(a.run('UI[lang].navPractice'),language==='ko'?'연습':'Practice');
    assert.equal(a.run('UI[lang].navWork'),language==='ko'?'워크샵':'Workshop');
  }
  /* About, HaslaEdu and the theme switch are in the footer; the header holds the logo, the menu and the tools */
  const index=read('index.html'),header=index.slice(index.indexOf('<header>'),index.indexOf('</header>')),footer=index.slice(index.indexOf('<footer>'),index.indexOf('</footer>'));
  assert.doesNotMatch(header,/eduLink|siteTheme|#\/about/);assert.match(header,/<em>BY MINGYUSONG<\/em>/);
  for(const id of ['footAbout','eduLink','siteTheme'])assert.match(footer,new RegExp(`id="${id}"`),id);
  assert.match(header,/<a class="mark" href="#\/" id="siteHome">/);
  assert.match(header,/<div class="hd-tools" id="hdTools">\s*<details class="lang lang-picker"/,'search goes first into the tools, the account after the language');
  const ux=read('site-ux.js');assert.doesNotMatch(ux,/data-hlx="search"/);assert.match(ux,/window\.HL_SITE_MENU/);assert.match(ux,/tools\.prepend\(b\)/);
  assert.match(read('arena.js'),/box\.className = "acct"; l\.after\(box\)/);
});

test('the Learn bar: on a computer practice, roadmap, courses, guide, lab; on a phone today, the goal picked at sign-up, classes, materials',()=>{
  const a=app('#/');
  const bar=(section,hash)=>{a.context.location.hash=hash;return a.run(`sectionLinks(${JSON.stringify(section)}).map(([href,label,current])=>[href,current(${JSON.stringify(hash)})])`);};
  for(const language of ['ko','en']){
    a.run(`lang=${JSON.stringify(language)}`);
    a.context.matchMedia=()=>({matches:false});
    const pc=bar('learn','#/learn/roadmap');
    assert.deepEqual(Array.from(pc,([href])=>href),['#/learn/practice','#/learn/roadmap','#/learn/courses','#/learn/guide','#/learn/lab']);
    assert.deepEqual(Array.from(a.run('sectionLinks("learn").map(x=>x[1])')),language==='ko'?['연습','로드맵','강좌','개념 노트','시뮬레이션']:['Practice','Roadmap','Courses','Concept notes','Simulations']);
    for(const [hash,on] of [['#/learn/physics','#/learn/roadmap'],['#/learn/courses','#/learn/courses'],['#/learn/guide/mechanics','#/learn/guide'],['#/learn/concepts','#/learn/lab']])
      assert.deepEqual(Array.from(bar('learn',hash)).filter(([,x])=>x).map(([h])=>h),[on],hash);
    assert.equal(a.run('siteSection("classes","#/classes")'),null,'a computer keeps Classes its own place');
    a.context.matchMedia=()=>({matches:true});
    assert.equal(a.run('siteSection("classes","#/classes")'),null,'the website on a phone has a Classes tab of its own');
    a.run(`window.HL_PURPOSE={TRACKS:['school','univ','ap','jee','contest','olympiad'],read:()=>[],GOALS:[{k:'ap',ko:'AP 물리',en:'AP Physics',subKo:'AP',subEn:'AP',links:[]}]}`);
    assert.deepEqual(Array.from(bar('learn','#/learn/roadmap'),([href])=>href),['#/learn/practice','#/me/settings?section=learning','#/classes','#/learn'],'no goal yet: a chip asks for one');
    a.run(`window.HL_PURPOSE.read=()=>['student','ap']`);
    assert.deepEqual(Array.from(bar('learn','#/learn/roadmap'),([href])=>href),['#/learn/practice','#/learn/goal/ap','#/classes','#/learn']);
    assert.deepEqual(Array.from(a.run('sectionLinks("learn").map(x=>x[1])')),language==='ko'?['오늘의 문제','AP','학급','자료']:['Today','AP','Classes','Materials']);
    for(const [hash,on] of [['#/learn/physics','#/learn'],['#/learn/roadmap','#/learn'],['#/learn/courses','#/learn'],['#/learn/guide/mechanics','#/learn'],
      ['#/learn/lab','#/learn'],['#/learn/concepts','#/learn'],['#/learn/goal/ap','#/learn/goal/ap'],['#/classes','#/classes']])
      assert.deepEqual(Array.from(bar('learn',hash)).filter(([,x])=>x).map(([h])=>h),[on],hash);
    /* today's problems, problem search and the league ranking are the first item */
    for(const hash of ['#/learn/practice','#/learn/practice?item=ap1-q3','#/learn/physics/search','#/ranking']){assert.equal(a.run(`siteSection("learn",${JSON.stringify(hash)})`),'learn',hash);assert.deepEqual(Array.from(bar('learn',hash.split('?')[0])).filter(([,x])=>x).map(([h])=>h),['#/learn/practice'],hash);}
    for(const hash of ['#/workshop/make','#/workshop/create'])assert.deepEqual(Array.from(bar('learn',hash)).filter(([,x])=>x),[],'the makers left the Learn bar: '+hash);
    const ws=bar('workshop','#/workshop/storage');
    assert.deepEqual(Array.from(ws,([href])=>href),['#/workshop','#/workshop/make','#/workshop/paper','#/workshop/draw','#/workshop/create','#/workshop/share','#/workshop/storage']);
    assert.deepEqual(Array.from(a.run('sectionLinks("workshop").map(x=>x[1])')),language==='ko'?['워크샵 홈','문제 제작','시험지 제작','그림 제작','시뮬레이션 제작','작품 공유','보관함']:['Workshop home','Problems','Test papers','Figures','Simulations','Showcase','Storage']);
    assert.deepEqual(Array.from(ws).filter(([,x])=>x).map(([h])=>h),['#/workshop/storage']);
    for(const hash of ['#/workshop/share','#/workshop/share/12','#/workshop/share/user/3'])assert.deepEqual(Array.from(bar('workshop',hash)).filter(([,x])=>x).map(([h])=>h),['#/workshop/share'],hash);
  }
  const oly=bar('olympiad','#/ipho/2019');
  assert.deepEqual(Array.from(oly,([href])=>href),['#/olympiad','#/archive/contests','#/olympiad/schedule','#/monthly','#/hpho']);
  assert.deepEqual(Array.from(bar('olympiad','#/lab')).filter(([,on])=>on).map(([h])=>h),[],'AI grading is off the Olympiad bar (it sent guests to a sign-in wall); its page still opens');
  assert.deepEqual(Array.from(oly).filter(([,on])=>on).map(([h])=>h),['#/archive/contests']);
  for(const hash of ['#/comps','#/archive/books/phys','#/archive/schools/astro'])assert.deepEqual(Array.from(bar('olympiad',hash)).filter(([,on])=>on).map(([h])=>h),['#/archive/contests'],hash);
  assert.equal(a.run('sectionLinks(null).length'),0);
  assert.equal(a.run('siteSection("home")'),null);assert.equal(a.run('siteSection("learn")'),'learn');
  assert.equal(a.run('siteSection("community")'),null);assert.equal(a.run('siteSection("workshop")'),'workshop');assert.equal(a.run('siteSection("about")'),null);
});

const PLAIN=/—|unlock|seamless|elevate|comprehensive|empower|journey|잠금 해제|원활|한 단계 높/i;
test('the home page, first visit: one h1, a button to the rated problems and one to the practice of the day, a tour, the real counts in a line, three places to start, then the rated problems, the achievements and the team',()=>{
  const a=app('#/');a.context.HL_HOME_SHOW=a.context.window.HL_HOME_SHOW=require('../home-show.js');a.context.window.HL_PROBLEMSET={};
  const counts=require('../tools/build-courses.cjs').build().counts;
  assert.deepEqual({...a.run('PRACTICE_COUNTS')},counts,'the practice counts are what practice/ holds');
  assert.equal(a.run('homeReturning()'),false,'no account and no practice on this device: the first-visit page');
  for(const language of ['ko','en']){
    a.run(`lang=${JSON.stringify(language)}`);
    const html=a.run('viewHome()'),hrefs=links(html),A=a.run('archiveTotals()');
    assert.match(html,/data-home="first"/);
    assert.doesNotMatch(html,/<iframe|practice\.html/,'today\'s problem is not embedded');
    assert.equal((html.match(/class="hm-start"/g)||[]).length,1,'one primary button');
    assert.doesNotMatch(html,/ds-btn primary/,'and no other');
    /* today's practice is the main button, picking a problem from the rated list the second one */
    assert.match(html,/<a class="hm-start" href="#\/learn\/practice">/);
    assert.match(html,/<a class="hm-start hm-start2" href="#\/learn\/practice\?mode=list">/);
    assert.match(html,language==='ko'?/내 레벨에 맞는 물리 문제,<br>오늘 바로 풀어 보세요[\s\S]*가입하지 않아도 됩니다[\s\S]*오늘의 연습[\s\S]*문제 고르기/:/Physics problems at your level[\s\S]*No account needed[\s\S]*Start today's practice[\s\S]*Pick a problem/);
    assert.match(html,/<button type="button" class="hm-tour-btn" data-tour>/,'the tour is a button, never a route');
    assert.equal((html.match(/<h1\b/g)||[]).length,1);
    /* the numbers are the site's own, in one line of text */
    const facts=/<p class="hm-facts"[^>]*>([\s\S]*?)<\/p>/.exec(html)[1];
    for(const n of [counts.total,A.comps,a.run('window.HL_CATALOGUE.totals.live')])assert.ok(facts.includes(a.run(`nfmt(${n})`)),String(n));
    const paths=/<ul class="hm-paths">([\s\S]*?)<\/ul>/.exec(html)[1];
    assert.deepEqual(links(paths),['#/learn/practice','#/learn','#/olympiad','#/workshop','https://haslaedu.kr/']);
    /* no running experiment here (the Olympiad home has it), no label pills above headings, no row of big numbers */
    assert.doesNotMatch(html,/id="deflect"|hm-eyebrow|hm-kicker|hm-nums|hm-screen/);
    /* the rated problems, filled in after mounting; the showcase stage is gone */
    assert.match(html,/<section class="hm-block hm-ps"[\s\S]*<ol class="hm-ps-list" id="hmPs"><\/ol>[\s\S]*href="#\/learn\/practice\?mode=list"/);
    assert.doesNotMatch(html,/class="hs-show"/);
    /* the achievements, graded, nothing earned on a new device, the Haneul ones hiding their rule */
    const A2=require('../home-show.js').achievements(language,require('../home-show.js').record());
    assert.equal((html.match(/class="hs-ach t-/g)||[]).length,A2.length);assert.ok(A2.length>=30);
    assert.match(html,new RegExp(`<p class="hs-ach-sum"><b>0</b> / ${A2.length} `),'nothing earned on a new device');
    assert.equal((html.match(/조건 비공개|Requirement hidden/g)||[]).length,4,'the three Haneul ones and the sandbox easter eggs');
    assert.deepEqual([...new Set(A2.map(x=>x.tier))].sort(),['common','epic','legend','rare']);
    assert.match(html,/MinGyuSong[\s\S]*APhO[\s\S]*ISPhO/);assert.match(html,/logo\/mingyu-song\.jpg/);
    assert.doesNotMatch(html,/hmStrip|hm-how|hm-dos|hm-teach|hm-sec\b|hm-go|hm-grid"|hm-top|hm-door"/,'the old showcase sections are gone');
    /* the catalogue grows as papers are added; English hides the Korean-only CPhO */
    const listed=a.run('window.HL_CATALOGUE.totals.comps');assert.ok(listed>=56);
    if(language==='en'){const hidden=a.run('[...EN_HIDDEN].filter(k=>window.HL_CATALOGUE.competitions[k]).length');assert.ok(hidden>=1);assert.equal(A.comps,listed-hidden);}
    else assert.equal(A.comps,listed);
    assert.doesNotMatch(html,PLAIN);assert.doesNotMatch(html,/homeLatest/);
    for(const view of ['viewLearnHome()','viewLearnLab()','viewWorkshop()','viewWorkshopStorage()'])assert.doesNotMatch(a.run(view),PLAIN,view);
  }
  assert.deepEqual(Runtime.routeNeeds('#/'),[]);
  /* the first-visit guide: loaded on the site, once per device, the phone's tabs or the top menu, skippable */
  assert.match(read('index.html'),/<script src="haneul\.js\?v=[^"]+"><\/script>(?:\n<script src="[\w-]+\.js\?v=[^"]+"><\/script>)*\n<script src="site-tour\.js\?v=[^"]+"><\/script>/);
  const tour=read('site-tour.js');
  assert.match(tour,/hlTourDone/);assert.match(tour,/#hlxTabs a\[href=/);assert.match(tour,/#nav a\[href=/);assert.match(tour,/Escape/);assert.match(tour,/prefers-reduced-motion: reduce/);
  assert.match(tour,/getElementById\('ppSheet'\)/,'the purpose question comes first');
});

test('the home page, returning: today\'s streak and goal from this device with one button, the review due, the newest papers; nothing invented',()=>{
  const a=app('#/');
  a.context.HL_PROFILE=a.context.window.HL_PROFILE=require('../profile-view.js');
  const today=a.run('homeToday()'),P=require('../profile-view.js');
  const days=[P.addDays(today,-2),P.addDays(today,-1),today];
  const practice={days,goalDay:{d:today,n:4},dailyGoal:10,review:{'ap1-q1':{due:today},'ap1-q2':{due:P.addDays(today,3)}}};
  a.context.localStorage.getItem=k=>k==='hlPractice'?JSON.stringify(practice):null;
  assert.equal(a.run('homeReturning()'),true,'practice days on this device: the returning page');
  for(const language of ['ko','en']){
    a.run(`lang=${JSON.stringify(language)}`);
    const html=a.run('viewHome()');
    assert.match(html,/data-home="returning"/);
    assert.equal((html.match(/<h1\b/g)||[]).length,1);
    assert.match(html,language==='ko'?/이어서 풀어요/:/Pick up where you left off/);
    assert.equal((html.match(/ds-btn primary/g)||[]).length,1,'one primary button');
    assert.doesNotMatch(html,/hm-start|id="hmStrip"/);
    assert.match(html,language==='ko'?/오늘의 문제 이어 풀기 \(6문제 남음\)/:/Continue today's problems \(6 left\)/,'the goal left is the device\'s own count');
    assert.match(html,language==='ko'?/<b class="pv-fire">3일<\/b>/:/<b class="pv-fire">3<\/b>/,'the streak is the device\'s own days');
    assert.match(html,/href="#\/learn\/practice\?mode=review"[\s\S]*?<b>1<\/b>/,'one problem due for review, the other not yet');
    assert.ok(links(html).some(h=>/^#\/[a-z]/.test(h)&&!/^#\/(learn|olympiad|workshop|community|archive)/.test(h)),'the newest papers are linked');
    assert.doesNotMatch(html,PLAIN);
  }
  /* nothing due and no days: no to-do card, and the page is the first-visit one */
  practice.review={};
  a.run('lang="ko"');assert.match(a.run('viewHome()'),/id="hmTodo" aria-labelledby="hmTodoH" hidden/);
  practice.days=[];assert.equal(a.run('homeReturning()'),false);
  /* the signed-in parts wait for the first paint */
  const js=read('index.html');
  for(const route of ['"/monthly?lang="','"/practice/state"','"/league/me"','"/lab/sessions"'])assert.ok(js.slice(js.indexOf('function mountHome('),js.indexOf('/* the strip: cards')).includes(route),route);
});

test('the home strip: real problems from every level, short excerpts with whole math, links that open the problem',()=>{
  const strip=JSON.parse(read('practice/home-strip.json')),a=app('#/');
  assert.match(read('index.html'),new RegExp('const HOME_STRIP_V="'+require('node:crypto').createHash('sha256').update(read('practice/home-strip.json')).digest('hex').slice(0,12)+'"'),'the page asks for the current file');
  assert.ok(strip.items.length>=24);
  assert.deepEqual([...new Set(strip.items.map(i=>i.level))].sort(),['L1','L2','L3','L4','L5']);
  assert.ok(new Set(strip.items.map(i=>i.src.en)).size>=10,'many sources');
  const ids=new Set();
  for(const it of strip.items){
    assert.ok(!ids.has(it.id),it.id);ids.add(it.id);
    assert.ok(it.text.length>=40&&it.text.length<=260,it.id+' '+it.text.length);
    const dollars=(it.text.match(/(?<!\\)\$/g)||[]).length;assert.equal(dollars%2,0,'math is never cut: '+it.id);
    assert.match(it.id,/^[a-z0-9]+-[A-Za-z0-9~._-]{1,60}$/,'the practice page accepts the id');
  }
  for(const language of ['ko','en']){
    a.run(`lang=${JSON.stringify(language)}`);
    a.context.__items=strip.items;
    const pick=a.run('homeStripPick(__items,lang)');
    assert.equal(pick.length,24);
    if(language==='en')assert.ok(pick.every(i=>i.lang==='en'),'English cards are in English');
    else assert.ok(pick.some(i=>i.lang==='ko')&&pick.some(i=>i.lang==='en'),'the Korean page mixes tracks and competitions');
    const html=a.run('homeStripCards(homeStripPick(__items,lang),lang)');
    assert.equal((html.match(/class="hm-card/g)||[]).length,24);
    for(const href of links(html))assert.match(href,/^#\/learn\/practice\?item=[A-Za-z0-9~._%-]+$/);
    assert.doesNotMatch(html,/<script|onerror=/);
  }
  /* the strip waits for the first paint; with reduced motion or on a narrow screen it is one still problem */
  const js=read('index.html');
  assert.match(js,/requestIdleCallback\(go/);assert.match(js,/prefers-reduced-motion: reduce/);assert.match(js,/matchMedia\("\(max-width: 900px\)"\)/);assert.match(js,/<div class="hm-sample">\$\{homeStripCards\(items\.slice\(0,1\),current\)\}/,'one still problem on a phone or with reduced motion');
  assert.match(read('site-design.css'),/prefers-reduced-motion:reduce\)\{\s*body\.hl-site \.hm-track\{animation:none\}/);
  assert.match(read('site-design.css'),/\.hm-strip:hover,\.hm-strip:focus-within,\.hm-strip\.hm-paused\) \.hm-track\{animation-play-state:paused\}/);
});

test('the Learn page lists the five parts (search is in the header, not a part) with one line each, then books and other subjects; the teacher page moved to the Workshop',()=>{
  const a=app('#/learn');
  for(const language of ['ko','en']){
    a.run(`lang=${JSON.stringify(language)}`);
    const html=a.run('viewLearnHome()'),hrefs=links(html);
    const parts=[...html.matchAll(/<ol class="ll-parts">([\s\S]*?)<\/ol>/g)][0][1];
    assert.deepEqual(links(parts),['#/learn/practice','#/learn/roadmap','#/learn/guide','#/learn/courses','#/learn/lab']);
    for(const href of ['#/archive/books/phys','#/learn/subjects'])assert.ok(hrefs.includes(href),href);
    assert.ok(!hrefs.some(h=>/^#\/(learn\/teach|learn\/create|workshop)/.test(h)),'no making tools in Learn');
    assert.equal((html.match(/class="hm-go"/g)||[]).length,1);
  }
});

test('the lab gathers the concept simulations, computational physics, the creations gallery and the experiment simulators; making is in the Workshop',()=>{
  const a=app('#/learn/lab');
  for(const language of ['ko','en']){
    a.run(`lang=${JSON.stringify(language)}`);
    const html=a.run('viewLearnLab()'),cards=[...html.matchAll(/class="lab-card" href="([^"]+)"/g)].map(m=>m[1]);
    assert.deepEqual(cards,['#/learn/concepts','#/learn/compute','#/workshop/share',language==='ko'?'problems.html':'problems-en.html']);
    assert.ok(!links(html).some(h=>/view=edit/.test(h)),'no editor button in the lab');assert.equal((html.match(/class="hm-go"/g)||[]).length,1);
    for(const view of ['viewLearnConcepts()','viewLearnCompute()'])assert.ok(links(a.run(view)).includes('#/learn/lab'),view);
    for(const view of ['viewWorkshopCreate()','viewWorkshopMake()','viewWorkshopStorage()'])assert.ok(links(a.run(view)).includes('#/workshop'),view);
  }
});

test('the courses: one per study level from the repository\'s own data, every link pointing at something that exists',()=>{
  const C=require('../tools/build-courses.cjs').build(),T=require('../practice-tools.js');
  assert.equal(read('data/courses.json'),JSON.stringify(C,null,1)+'\n','data/courses.json is current (node tools/build-courses.cjs)');
  assert.deepEqual(C.levels.map(l=>l.key),T.STUDY_LEVELS.map(l=>l.key));
  const sims=new Set([...read('concepts.js').matchAll(/\{id:'([a-z0-9-]+)',unit:/g)].map(m=>m[1])),rm=new Set(JSON.parse(read('data/roadmap.json')).stages.map(s=>s.key));
  for(const L of C.levels){
    for(const u of L.units){assert.ok(P.SUBTOPICS.has(u.u),u.u);assert.ok(u.n>0);}
    for(const k of L.roadmap)assert.ok(rm.has(k),k);
    assert.ok(L.units.length||L.areas.length,L.key);
  }
  for(const s of C.sims)assert.ok(sims.has(s.id)&&P.SUBTOPICS.has(s.u),s.id);
  assert.equal(C.sims.length,sims.size);
  /* the page: the four levels, a units list with practice links, and the video note */
  const ctx={lang:'ko',location:{hash:'#/learn/courses?level=L1'},history:{replaceState(){}},URLSearchParams,window:{HL_LEARN_PATH:P},
    fetch:async f=>({ok:true,json:async()=>JSON.parse(read(f))})};
  let box={innerHTML:'',querySelectorAll:()=>[]};
  ctx.document={getElementById:id=>id==='courses'?box:null,body:{contains:()=>true}};
  vm.createContext(ctx);vm.runInContext(read('guides.js'),ctx);
  const view=vm.runInContext('window.HL_GUIDES.coursesView()',ctx);
  /* whose videos these are: one muted line, not a banner */
  assert.match(view,/<p class="co-soon-line">영상 강의는 칸아카데미와 MIT가[^<]*하슬라랩이 만든 영상은 아직 없습니다\./);assert.doesNotMatch(view,/co-soon"|role="note"/);assert.doesNotMatch(view,PLAIN);
  return vm.runInContext('window.HL_GUIDES.coursesMount()',ctx).then(()=>{
    const html=box.innerHTML;
    assert.equal((html.match(/data-level="L\d"/g)||[]).length,5);
    assert.ok(links(html).includes('#/learn/practice?mode=custom&amp;level=L1&amp;unit=mechanics/newton'));
    assert.ok(links(html).includes('#/learn/concepts?sim=pulley-cart'));
    assert.ok(links(html).some(h=>h.startsWith('#/learn/roadmap?stage=')));
    assert.match(html,/data-level="L2"[^<]*><span class="mono">레벨 2<\/span>AP</);assert.doesNotMatch(html,/JEE/,'JEE is named to readers in India only');
    for(const [,h] of html.matchAll(/data-co-go="([a-z]+)"/g))assert.ok(html.includes(`id="co-${h}"`),h);
    assert.ok(links(html).includes('#/learn/guide/mechanics/energy/conservation-of-energy'));
    assert.doesNotMatch(html,/Physics Bowl 기출|co-later|준비 중/,'each level lists what it holds today, not what is coming');
  });
});

test('the roadmap on a phone: a jump row of buttons to each stage, four resources a stage with the rest folded, the math folded',async()=>{
  const ctx={lang:'ko',location:{hash:'#/learn/roadmap'},history:{replaceState(){}},URLSearchParams,window:{HL_LEARN_PATH:P},matchMedia:()=>({matches:false}),
    fetch:async f=>({ok:true,json:async()=>JSON.parse(read(f))})};
  const box={innerHTML:'',style:{setProperty(){}},querySelectorAll:()=>[]};
  ctx.document={getElementById:id=>id==='roadmap'?box:null,body:{contains:()=>true},querySelector:()=>null};
  vm.createContext(ctx);vm.runInContext(read('guides.js'),ctx);
  await vm.runInContext('window.HL_GUIDES.roadmapMount()',ctx);
  const html=box.innerHTML,d=JSON.parse(read('data/roadmap.json'));
  const jump=/<div class="rm-jump" role="navigation" aria-label="단계로 건너뛰기">([\s\S]*?)<\/div>/.exec(html)[1];
  assert.deepEqual([...jump.matchAll(/data-rm-jump="([a-z0-9]+)"/g)].map(m=>m[1]),d.stages.map(s=>s.key),'one button a stage');
  assert.doesNotMatch(jump,/href=/,'buttons, so the route never changes');
  for(const s of d.stages){
    const at=html.indexOf(`id="rm-${s.key}"`),next=html.indexOf('class="rm-stage"',at+1),stage=html.slice(at,next>0?next:html.indexOf('</ol>',at)),n=(s.resources||[]).filter(r=>!/JEE/.test(r.title)).length;   /* JEE papers: readers in India only */
    assert.equal((/<ul class="rm-res">([\s\S]*?)<\/ul>/.exec(stage)[1].match(/<li>/g)||[]).length,Math.min(4,n),s.key);
    if(n>4)assert.match(stage,new RegExp(`<details class="rm-more"><summary>자료 ${n-4}개 더 보기</summary>`),s.key);
    else assert.doesNotMatch(stage,/rm-more/,s.key);
  }
  if((d.math||[]).length)assert.match(html,/<details class="rm-math"><summary><h2>수학은 언제 무엇을<\/h2><\/summary>/);
});

test('the Olympiad home: the hero, then upcoming contests, this month and HPhO, recent papers and this week\'s set',()=>{
  const a=app('#/olympiad');
  a.context.document.createElement=()=>{const el={_h:'',set innerHTML(v){this._h=v;},get innerHTML(){return this._h;},querySelector(sel){
    const h=this._h;if(sel==='figure.screen'){const m=/<figure class="screen">[\s\S]*?<\/figure>/.exec(h);return{outerHTML:m[0]};}
    if(sel==='.hero > div'){const m=/<div class="hero">\s*<div>([\s\S]*?)<\/div>\s*<figure/.exec(h);return{innerHTML:m[1]};}return null;}};return el;};
  for(const language of ['ko','en']){
    a.run(`lang=${JSON.stringify(language)}`);
    const html=a.run('viewOlympiad()');
    assert.match(html,/id="deflect"/);
    assert.doesNotMatch(html,/homeLatest|homeNotices|hl-home-studio|hl-dashboard|#\/community|#\/learn\/physics\/studio/,'no community or studio panels');
    const heads=[...html.matchAll(/<h2 id="(oly\w+)H">/g)].map(m=>m[1]);
    assert.deepEqual(heads,['olyUpcoming','olyNow','olyRecent','olyWeekly']);
    assert.match(html,language==='ko'?/다가오는 대회[\s\S]*이번 달 월별문제 · HPhO[\s\S]*최근 추가된 기출[\s\S]*이번 주 추천 세트/:/Upcoming[\s\S]*Monthly problems · HPhO[\s\S]*Recently added papers[\s\S]*This week's set/);
    const hrefs=links(html);
    for(const href of ['#/olympiad/schedule','#/monthly','#/hpho','#/learn/practice'])assert.ok(hrefs.includes(href),href);
    /* the competition chips are gone: the fourth card is filled later (mountWeeklySet, tests/test-weekly-set.cjs) */
    assert.doesNotMatch(html,/oly-chip|대회 바로가기|Go to a competition/);
    assert.match(/id="olyWeekly"[^>]*>([\s\S]*?)<\/div><\/section>/.exec(html)[1],/oly-note/,'a loading line until the set is chosen');
    assert.match(html,/aria-haspopup="dialog" onclick="openSiteMailbox\(this\)"/,'the full update log is one tap away');
    /* the recent papers are the newest SITE_UPDATES entries that add papers */
    const recent=/id="olyRecent"[^>]*>([\s\S]*?)<\/div><\/section>/.exec(html)[1];
    assert.deepEqual(links(recent),[...a.run('olyRecent().map(u=>u.href)')]);
    assert.ok(links(recent).length>=3);
    assert.doesNotMatch(html,PLAIN);
  }
  assert.deepEqual(Runtime.routeNeeds('#/olympiad'),[]);
});

test('the Olympiad home cards fill from the calendar, /monthly and /hpho, and fall back to plain links',async()=>{
  const sched=JSON.parse(read('data/schedule.json'));
  const ctx={location:{hash:'#/olympiad'},history:{replaceState(){}},URLSearchParams,window:{},fetch:async()=>({ok:true,json:async()=>sched})};
  vm.createContext(ctx);vm.runInContext(read('guides.js'),ctx);
  const up=ctx.window.HL_GUIDES.upcomingFrom(sched,3,'2026-11-23');
  assert.equal(up.length,3);assert.ok(up.every(e=>e.end>='2026-11-23'));
  assert.ok(up[0].start<=up[1].start&&up[1].start<=up[2].start);
  assert.deepEqual(ctx.window.HL_GUIDES.upcomingFrom({events:[{key:'a',name:'A',start:'2026-11-20',end:'2026-11-25'},{key:'b',name:'B',start:'2026-11-30'},{key:'c',name:'C',typical:'May'}]},3,'2026-11-23').map(e=>[e.key,e.days]),[['a',0],['b',7]]);
  /* the page: with the server down, the card keeps its two links */
  const a=app('#/olympiad'),boxes={};
  const box=id=>boxes[id]||(boxes[id]={id,isConnected:true,innerHTML:''});
  a.context.document.getElementById=id=>['olyUpcoming','olyNow'].includes(id)?box(id):null;
  a.context.cmApi=async()=>{throw Error('offline');};
  a.context.window.HL_GUIDES={upcoming:async()=>up};
  a.run('lang="ko"');a.run('mountOlympiadHome()');
  await new Promise(r=>setImmediate(r));await new Promise(r=>setImmediate(r));
  assert.deepEqual(links(boxes.olyNow.innerHTML),['#/monthly','#/hpho']);
  assert.equal((boxes.olyUpcoming.innerHTML.match(/<li>/g)||[]).length,3);
  assert.match(boxes.olyUpcoming.innerHTML,/일 남음|진행 중/);
  /* and with it up: the month's deadline and days left, HPhO's next round */
  const t=Date.parse('2026-11-23T03:00:00Z')/1000;
  a.context.cmApi=async(m,p)=>p.startsWith('/monthly')?{now:t,problems:[{open:true,closes_at:t+7*86400}]}:{rounds:[{id:'r1',title:{ko:'제2회 HPhO',en:'HPhO 2'},status:'open',reg_open:t-86400,reg_close:t+10*86400,start_at:t+20*86400,duration_min:300}]};
  a.context.window.HL_HPHO={roundStatus:r=>'open'};
  boxes.olyNow.innerHTML='';a.run('mountOlympiadHome()');
  await new Promise(r=>setImmediate(r));await new Promise(r=>setImmediate(r));
  assert.match(boxes.olyNow.innerHTML,/마감[\s\S]*7일 남음/);
  assert.match(boxes.olyNow.innerHTML,/제2회 HPhO[\s\S]*접수 중[\s\S]*\d+일 남음/);
});

test('the Olympiad home shows the visitor\'s own selection and the events open to all, never another country\'s rounds',async()=>{
  const sched=JSON.parse(read('data/schedule.json')),today='2026-11-24';
  const guides=(saved=null)=>{const ctx={location:{hash:'#/olympiad'},window:{},localStorage:{getItem:()=>saved},fetch:async()=>({ok:true,json:async()=>sched})};
    vm.createContext(ctx);vm.runInContext(read('guides.js'),ctx);return ctx.window.HL_GUIDES;};
  const G=guides(),keys=c=>G.upcomingFor(sched,c,5,today).map(e=>e.key);
  /* who is whose: the guides' fallback when the profile has not answered */
  assert.equal(G.homeCountry('ko'),'kr');assert.equal(G.homeCountry('en'),'');
  assert.equal(guides('us').homeCountry('ko'),'us');assert.equal(guides('all').homeCountry('ko'),'kr');
  const kr=keys('kr');
  for(const k of ['kr-kpho-winter-entrance-2027','kr-kpho-winter-school-2027','apho-2027','ipho-2027'])assert.ok(kr.includes(k),'kr sees '+k);
  for(const k of kr)assert.ok(/^kr-/.test(k)||sched.events.find(e=>e.key===k).country==='intl','kr: no other country\'s round: '+k);
  assert.ok(!kr.some(k=>/usapho|fma|inpho|nsep|bpho|ipho-r/.test(k)));
  assert.deepEqual(keys('KR'),kr,'a learner profile\'s upper-case code works');
  const us=keys('us');
  for(const k of ['us-fma-2027','us-usapho-2027'])assert.ok(us.includes(k),'us sees '+k);
  assert.ok(!us.some(k=>/^kr-|inpho/.test(k)));
  /* no country, or one without a selection plan: only the events open to everyone */
  for(const c of ['','fr'])for(const k of keys(c))assert.equal(sched.events.find(e=>e.key===k).country,'intl',c+' '+k);
  for(const c of ['kr','us','','gb','in'])assert.ok(keys(c).length>=3&&keys(c).length<=5,c);
  /* date order; an undated item only with its usual month and no days left */
  const list=G.upcomingFor(sched,'kr',5,today),school=list.find(e=>e.key==='kr-kpho-winter-school-2027');
  assert.equal(school.start,null);assert.equal(school.month,1);assert.equal(school.days,null);
  for(let i=1;i<list.length;i++)assert.ok(list[i-1].at<=list[i].at);
  assert.equal(list[0].key,'kr-kpho-winter-entrance-2027');assert.equal(list[0].days,18);
  /* the page: the Korean site without a profile shows Korea's; a signed-in learner's profile country replaces it */
  const a=app('#/olympiad'),boxes={};
  const box=id=>boxes[id]||(boxes[id]={id,isConnected:true,innerHTML:'',dataset:{}});
  a.context.document.getElementById=id=>['olyUpcoming','olyNow'].includes(id)?box(id):null;
  a.context.cmApi=async()=>{throw Error('offline');};
  const settle=async()=>{for(let i=0;i<6;i++)await new Promise(r=>setImmediate(r));};
  a.context.window.HL_GUIDES={...G,upcomingForCountry:async(c,n)=>G.upcomingFor(sched,c,n,today)};
  a.run('lang="ko";cmLearner=async()=>null');a.run('mountOlympiadHome()');await settle();
  let html=boxes.olyUpcoming.innerHTML;
  assert.equal(boxes.olyUpcoming.dataset.country,'kr');
  assert.match(html,/겨울학교 입교시험[\s\S]*18일 남음/);assert.match(html,/겨울학교<small>예년 기준 1월<\/small>/);
  assert.match(html,/아시아물리올림피아드/);assert.match(html,/국제물리올림피아드/);assert.doesNotMatch(html,/USAPhO|F=ma|INPhO/);
  assert.equal((html.match(/<li>/g)||[]).length,5);
  a.run('cmLearner=async()=>({country:"US",daily_goal:3})');boxes.olyUpcoming.innerHTML='';a.run('mountOlympiadHome()');await settle();
  html=boxes.olyUpcoming.innerHTML;
  assert.equal(boxes.olyUpcoming.dataset.country,'us');
  assert.match(html,/F=ma/);assert.match(html,/USAPhO/);assert.doesNotMatch(html,/겨울학교|KPhO/);
});

test('the computational physics page embeds the judge and passes on only a valid problem id',()=>{
  const a=app('#/learn/compute?problem=kepler-orbit');
  let src=/id="learnComputeFrame"[^>]*src="([^"]+)"/.exec(a.run('viewLearnCompute()'))[1];
  assert.ok(src.startsWith('compute.html?'));assert.equal(new URLSearchParams(src.split('?')[1]).get('problem'),'kepler-orbit');
  a.context.location.hash='#/learn/compute?problem=%22%3E%3Cscript%3E';
  src=/id="learnComputeFrame"[^>]*src="([^"]+)"/.exec(a.run('viewLearnCompute()'))[1];
  assert.equal(new URLSearchParams(src.split('?')[1]).get('problem'),null);
  assert.ok(links(a.run('viewLearnLab()')).includes('#/workshop/share'),'the lab leads to the members\' shared projects');
  assert.deepEqual(Runtime.routeNeeds('#/learn/compute'),[]);
});

test('the practice page embeds practice.html and passes on only a unit of the learning path',()=>{
  const a=app('#/learn/practice?unit=em/induction');
  let src=/id="learnPracticeFrame"[^>]*src="([^"]+)"/.exec(a.run('viewLearnPractice()'))[1],q;
  assert.ok(src.startsWith('practice.html?'));assert.equal(new URLSearchParams(src.split('?')[1]).get('unit'),'em/induction');
  a.context.location.hash='#/learn/practice?unit=../../etc';
  src=/id="learnPracticeFrame"[^>]*src="([^"]+)"/.exec(a.run('viewLearnPractice()'))[1];
  assert.equal(new URLSearchParams(src.split('?')[1]).get('unit'),null);
  /* a course's unit link opens the set builder on that level and unit */
  a.context.location.hash='#/learn/practice?mode=custom&level=L2&unit=em/induction';
  q=new URLSearchParams(/id="learnPracticeFrame"[^>]*src="([^"]+)"/.exec(a.run('viewLearnPractice()'))[1].split('?')[1]);
  assert.deepEqual([q.get('mode'),q.get('level'),q.get('unit')],['custom','L2','em/induction']);
  a.context.location.hash='#/learn/practice?mode=custom&level=L9';
  q=new URLSearchParams(/id="learnPracticeFrame"[^>]*src="([^"]+)"/.exec(a.run('viewLearnPractice()'))[1].split('?')[1]);
  assert.equal(q.get('level'),null);
  /* this week's set (the Olympiad home): only well-formed problem ids go on, at most ten */
  a.context.location.hash='#/learn/practice?mode=set&ids=opho-2020-T~1,usapho-u1-001,%22%3E%3Cx,eupho-2017-T1~T1';
  q=new URLSearchParams(/id="learnPracticeFrame"[^>]*src="([^"]+)"/.exec(a.run('viewLearnPractice()'))[1].replace(/&amp;/g,'&').split('?')[1]);
  assert.deepEqual([q.get('mode'),q.get('ids')],['set','opho-2020-T~1,usapho-u1-001,eupho-2017-T1~T1']);
  const pjs=read('practice.js');
  assert.match(pjs,/else if\(mode==='set'\)idSet\(params\.get\('ids'\)\)/,'practice.js opens the set');
  assert.match(pjs,/async function idSet\(raw\)\{[\s\S]*?const items=ids\.map\(id=>byId\.get\(id\)\)\.filter\(Boolean\);/,'each id is looked up in the bank; unknown ones are dropped');
  assert.deepEqual(Runtime.routeNeeds('#/learn/practice'),[]);
});

test('the Workshop: a short page of cards, two plain lists, the makers moved from Learn and old links redirected',()=>{
  const a=app('#/workshop');
  for(const language of ['ko','en']){
    a.run(`lang=${JSON.stringify(language)}`);
    const html=a.run('viewWorkshop()');
    /* laid out like the Olympiad home: the figure maker's cover, then cards for classes, making, sharing and storage */
    assert.match(html,/class="hl-home-cover ws-cover"><a class="ws-figbox" href="#\/workshop\/draw">/);
    assert.deepEqual([...new Set([...html.matchAll(/<li><a href="([^"]+)"/g)].map(m=>m[1]))],['#/classes','#/workshop/make','#/workshop/paper','#/workshop/create','#/workshop/share','#/workshop/storage']);
    assert.doesNotMatch(html,/ws-soon|준비 중|Coming soon/,'only what works today: the lab tools get a card when they ship');
    assert.match(html,language==='ko'?/그림 제작[\s\S]*시뮬레이션 제작[\s\S]*작품 공유/:/Figures[\s\S]*Simulations[\s\S]*Showcase/);
    assert.match(html,/id="wsTeachers"/);assert.match(html,/id="wsClubs"/);
    assert.equal((html.match(/<h1\b/g)||[]).length,1);
    assert.doesNotMatch(html,PLAIN);
    for(const p of html.match(/<p>[^<]*<\/p>/g)||[])assert.ok(p.length<160,'one sentence a card: '+p);
    const store=a.run('viewWorkshopStorage()');
    assert.match(store,/id="wsStore"/);
    /* the Google Drive and GitHub tabs are drawn by workshop-connectors.js into these, once the member is known */
    assert.match(store,/id="wsConnTabs"/);assert.match(store,/id="wsConnPanel"[^>]*hidden/);
    assert.match(a.run('viewWorkshopMake()'),/id="learnTeachFrame"[^>]*src="teach\.html\?/);
    assert.match(a.run('viewWorkshopCreate()'),/id="learnCreateFrame"[^>]*src="create\.html\?/);
    const draw=a.run('viewWorkshopDraw()');
    assert.match(draw,/id="learnDrawFrame"[^>]*src="draw\.html\?embed=1&amp;lang=|id="learnDrawFrame"[^>]*src="draw\.html\?embed=1&lang=/);assert.ok(links(draw).includes('#/workshop'));
  }
  assert.deepEqual({...a.run('WORKSHOP_MOVED')},{teach:'#/workshop/make',create:'#/workshop/create'});
  const replaced=[];a.context.history.replaceState=(s,t,url)=>replaced.push(url);
  for(const [from,to] of [['#/learn/teach','#/workshop/make'],['#/learn/teach?tab=vary','#/workshop/make?tab=vary'],['#/learn/create?view=edit&id=12','#/workshop/create?view=edit&id=12']]){
    a.context.location.hash=from;try{a.run('render()');}catch(e){}
    assert.equal(replaced.at(-1),to,from);
  }
  for(const [from,to] of [['#/workshop/gallery','#/workshop/share'],['#/workshop/explore?tab=new','#/workshop/share?tab=new'],['#/workshop/projects/7','#/workshop/share/7']]){
    a.context.location.hash=from;try{a.run('render()');}catch(e){}
    assert.equal(replaced.at(-1),to,from);
  }
  for(const hash of ['#/workshop','#/workshop/make','#/workshop/draw','#/workshop/share','#/workshop/share/4','#/workshop/storage'])assert.deepEqual(Runtime.routeNeeds(hash),[],hash);
  assert.equal(a.run('WORKSHOP_TITLES.draw.ko'),'그림 제작');assert.equal(a.run('WORKSHOP_TITLES.share.en'),'Showcase');
  const ux=read('site-ux.js');assert.match(ux,/"#\/workshop": '<path/,'the phone bar has an icon for the Workshop');
  assert.match(ux,/\["워크샵", "#\/workshop"\]/);assert.match(ux,/\["그림 제작", "#\/workshop\/draw"\]/);assert.match(ux,/\["Figures", "#\/workshop\/draw"\]/);
  assert.match(ux,/\["작품 공유", "#\/workshop\/share"\]/);assert.match(ux,/\["Showcase", "#\/workshop\/share"\]/);assert.match(ux,/\["시뮬레이션 제작", "#\/workshop\/create"\]/);assert.doesNotMatch(ux,/#\/learn\/teach/);
});

test('the rating areas: twelve of them (nuclear and particle physics added); oscillations and mechanical waves count as mechanics, fluids, relativity and solids stand alone, and the olympiad list uses them',()=>{
  const L=require('../learn-path.js');
  assert.deepEqual(L.RATING_AREAS.map(a=>a.name.ko),['역학','전자기','열 · 통계','광학','유체역학','양자역학','상대론','고체물리','핵물리','입자물리','천체','실험']);
  assert.deepEqual(['waves/shm','waves/sound','optics/interference','mechanics/fluids','modern/special_relativity','modern/atoms','modern/solids','thermal/ideal_gas','astro/*','contest/opho'].map(L.ratingAreaOf),
    ['mechanics','mechanics','optics','fluids','relativity','quantum','solid','thermal','astro',null]);
  assert.equal(L.paperArea('waves',['thin film','interference']),'optics');assert.equal(L.paperArea('waves',['standing waves','string']),'mechanics');
  assert.equal(L.paperArea('mechanics',['buoyancy']),'fluids');assert.equal(L.paperArea('modern',['special relativity']),'relativity');
  assert.equal(L.paperArea('modern',['semiconductor']),'solid');assert.equal(L.paperArea('modern',['bohr model']),'quantum');
  assert.equal(L.ratingAreaOf('modern/nuclear'),'nuclear');assert.equal(L.paperArea('modern',['radioactive decay','half-life']),'nuclear');assert.equal(L.paperArea('modern',['pion decay','neutrino']),'particle');
  const ps=JSON.parse(read('practice/problemset.json')),keys=new Set(L.RATING_AREAS.map(a=>a.key));
  assert.ok(ps.items.every(r=>keys.has(r[5])),'every archive problem sits in a rating area');
  assert.ok(!ps.items.some(r=>r[5]==='waves'||r[5]==='modern'));
  assert.deepEqual(ps.fields,L.RATING_AREAS.map(a=>a.key).filter(k=>ps.items.some(r=>r[5]===k)));
});
