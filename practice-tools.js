/* Practice helpers with no page state: the review schedule, suggested times, the custom set filter and the
   progress backup's check and merge. The browser reads window.HL_PRACTICE_TOOLS; the tests require() this file. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.HL_PRACTICE_TOOLS=api;
})(typeof globalThis==='object'?globalThis:this,function(){
  'use strict';
  const DAY_RE=/^\d{4}-\d{2}-\d{2}$/;
  const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
  const isObj=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
  const num=v=>typeof v==='number'&&Number.isFinite(v);

  /* ── review queue: a miss, or a right answer that needed hints, comes back after 1 day; each right answer on a
     due review moves it one box on (3, 7, 21 days); after the last box it leaves the queue. A miss sends it back
     to the first box. ── */
  const REVIEW_DAYS=[1,3,7,21];
  function addDays(day,n){
    const [y,m,d]=day.split('-').map(Number),t=new Date(Date.UTC(y,m-1,d+n));
    return t.toISOString().slice(0,10);
  }
  /* outcome: 'right' | 'hinted' | 'wrong'. meta is what the page needs to find the item again (kind, unit, contest) */
  function reviewUpdate(review,id,outcome,day,meta,at){
    const out={...(review||{})},cur=out[id],stamp=at??Math.floor(Date.now()/1000);
    if(outcome==='wrong'||outcome==='hinted'){
      out[id]={...(cur||{}),...(meta||{}),box:0,due:addDays(day,REVIEW_DAYS[0]),at:stamp};
      return out;
    }
    if(outcome!=='right'||!cur)return out;
    if(cur.due>day)return out;                       /* answered right before it was due: no change */
    if(cur.once){delete out[id];return out;}         /* a hint's "see it again tomorrow": once, then it leaves */
    const box=(cur.box|0)+1;
    if(box>=REVIEW_DAYS.length){delete out[id];return out;}
    out[id]={...cur,box,due:addDays(day,REVIEW_DAYS[box]),at:stamp};
    return out;
  }
  const dueIds=(review,day)=>Object.entries(review||{}).filter(([,r])=>r&&r.due<=day).sort((a,b)=>a[1].due<b[1].due?-1:a[1].due>b[1].due?1:0).map(([id])=>id);

  /* ── suggested time per problem from its step (1–10): 1.5 min for the easiest school items, 8 min for the hardest
     olympiad items. A Korean exam item keeps its own time when it has one. ── */
  /* seconds by step; a choice question takes three quarters of that (a short one-step problem is a minute or so) */
  const PACE=[0,45,60,60,75,90,120,150,180,240,300];
  /* the long theory papers (one problem is an hour of a five-hour paper): a whole problem gets an hour, give or take a
     quarter by its rating; their past papers can also be kept back for a mock exam (KEEP_CONTESTS) */
  const LONG_CONTESTS=['ipho','apho','izho','gpho','ispho'],HARD_CONTESTS=['eupho','physcup'],KEEP_CONTESTS=LONG_CONTESTS;
  const longWhole=item=>item?.kind==='paper'&&LONG_CONTESTS.includes(item.c)&&/^T\d+$/i.test(String(item.code||''));
  /* minutes by rating, between these points: a quick school item two minutes, an EuPhO or Physics Cup problem most of an hour */
  const PACE_R=[[0,1.5],[800,2],[1200,4],[1600,8],[2000,15],[2400,30],[2800,45],[3200,60]];
  const paceByRating=r=>{r=Math.max(0,Number(r)||0);let k=1;while(k<PACE_R.length-1&&r>PACE_R[k][0])k++;const [r0,m0]=PACE_R[k-1],[r1,m1]=PACE_R[k];
    const m=r>=r1?m1:m0+(m1-m0)*(r-r0)/(r1-r0);return Math.round(m*60/30)*30;};
  const paceFor=item=>{if(num(item?.sec)&&item.sec>0)return item.sec;
    if(longWhole(item)){const r=Number(item.r)||2300;return Math.round(Math.max(45,Math.min(75,60+(r-2300)/20)))*60;}
    /* short but hard (EuPhO, Physics Cup): half as long again, never under 45 minutes */
    if(item?.kind==='paper'&&HARD_CONTESTS.includes(item.c)&&/^T\d+$/i.test(String(item.code||'')))return Math.max(45*60,Math.round(paceByRating(item.r||2400)*1.5/60)*60);
    if((item?.kind==='paper'||item?.kind==='bank')&&Number.isFinite(Number(item.r))&&Number(item.r)>0)return paceByRating(item.r);
    const s=Math.max(1,Math.min(10,Math.round(Number(item?.s)||3)));
    const mc=item?.type==='mc'||Array.isArray(item?.ch)&&item.ch.length>1;return mc?Math.max(45,Math.round(PACE[s]*0.75/15)*15):PACE[s];};
  /* the starting time and learners' suggested time (practice-obs.js: their geometric mean with a margin, from n solves),
     blended in log space; the start counts as five solves */
  const blendPace=(start,obs,n)=>{start=Number(start)||0;obs=Number(obs)||0;n=Math.max(0,Number(n)||0);if(!(obs>0)||!n)return start;if(!(start>0))return obs;
    return Math.round(Math.exp((5*Math.log(start)+n*Math.log(obs))/(5+n))/30)*30;};
  const clock=sec=>{sec=Math.max(0,Math.round(sec));return Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0');};

  /* ── custom set: filter the loaded items, then put unsolved and not-recently-seen ones first, shuffled ──
     item fields: id, u (unit), s (step), from: 'track:<key>' | 'calc' | 'contest', and for competitions c (key), year.
     opts: {source:'all'|'calc'|'contest'|'track:<key>'|'level:L1'…'level:L4', units:[...] (empty = all), min, max, format:'choice'|'typed',
     contest:'' or a key, yearMin, yearMax}. canType(item) says whether the item takes a typed answer, hasChoices(item)
     whether it has choices to pick from. */
  function matchSet(items,opts,canType,hasChoices){
    const o=opts||{},units=new Set(o.units||[]),min=Number(o.min)||1,max=Number(o.max)||10;
    return (items||[]).filter(i=>{
      if(o.source&&o.source.startsWith('level:')){if(!inLevel(i,o.source.slice(6)))return false;}
      else if(o.source&&o.source!=='all'&&i.from!==o.source)return false;
      if(i.s<min||i.s>max)return false;
      if(i.from==='contest'){
        if(units.size)return false;                   /* competition problems carry no unit */
        if(o.contest&&i.c!==o.contest)return false;
        if(o.yearMin&&i.year<o.yearMin)return false;
        if(o.yearMax&&i.year>o.yearMax)return false;
        return true;
      }
      if(units.size&&!units.has(i.u))return false;
      if(o.format==='typed'&&canType&&!canType(i))return false;
      if(o.format==='choice'&&hasChoices&&!hasChoices(i))return false;
      return true;
    });
  }
  /* recent: {id: unix seconds of the last attempt}; solved: {id: unit}. rand: () => [0,1) */
  function buildSet(items,opts,ctx){
    const c=ctx||{},rand=c.rand||Math.random,now=c.now??Math.floor(Date.now()/1000),recentSec=(c.recentDays??14)*86400;
    const pool=matchSet(items,opts,c.canType,c.hasChoices);
    const tier=i=>(c.recent&&c.recent[i.id]&&now-c.recent[i.id]<recentSec?2:0)+(c.solved&&c.solved[i.id]?1:0);
    const keyed=pool.map(i=>({i,k:tier(i)+rand()}));
    keyed.sort((a,b)=>a.k-b.k);
    const n=Math.max(1,Number(opts?.count)||10);
    return{matches:pool.length,items:keyed.slice(0,n).map(x=>x.i)};
  }

  /* ── study levels: the learner picks one; it decides which problems today's set and the set builder draw from.
     tracks: exam-track keys; calc: the Korean exams' calculation items; contests: competition keys; bank: the
     books & university bank. soon: what the level will hold but the bank does not have yet. ── */
  /* five levels (2026-12): high school (Korean exams; JEE for India), AP, competitions, olympiad, university.
     papers: archive contests whose papers (practice/archive-links.json, one PDF per problem or per paper, marked by the
     learner) are in the pool; 'all' is every physics contest in the archive, national rounds and team selection tests too.
     Keys L1–L5; an older saved level is moved by migrateLevel (version 2). */
  const STUDY_LEVELS=[
    {key:'L1',name:{ko:'고등학교',en:'High school'},nameIn:{ko:'고등학교 (JEE)',en:'High school (JEE)'},tracks:[],tracksIn:['jeem','jeea'],calc:true,calcIn:false,contests:[],papers:[],bank:false,written:false,
      has:{ko:['내신 물리학 Ⅰ 대비: 수능 · 모의고사 · 학력평가 기출 계산 문제'],en:['School-exam (내신) Physics I practice: calculation problems from past CSAT and mock exams']},hasIn:{ko:['JEE Main · Advanced 형식'],en:['JEE Main and Advanced style']},soon:{ko:[],en:[]}},
    {key:'L2',name:{ko:'AP',en:'AP'},tracks:['ap1','ap2','apcm','apce'],calc:false,contests:[],papers:[],bank:false,written:false,
      has:{ko:['AP Physics 1 · 2','AP Physics C: Mechanics · E&M'],en:['AP Physics 1 and 2','AP Physics C: Mechanics and E&M']},soon:{ko:[],en:[]}},
    {key:'L3',name:{ko:'경시대회',en:'Competitions'},tracks:['fma'],calc:false,contests:[],papers:['fma','physicsbowl','bpho','capphysics','kphe~b','kphe~c'],bank:false,written:true,
      has:{ko:['F=ma 형식','F=ma · Physics Bowl · BPhO · CAP 기출','한국 물리대회 중급 · 고급과정'],en:['F=ma style','F=ma, Physics Bowl, BPhO and CAP papers','Korean Physics Contest intermediate and advanced']},soon:{ko:[],en:[]}},
    /* olympiad: the same pool as physics major (every competition paper and every textbook in the bank), a little lower on
       the rating scale (LEVEL_STEPS); the HaslaLab-written USAPhO-style set stays under the exams tab (trackDaily:false) */
    {key:'L4',name:{ko:'올림피아드',en:'Olympiad'},tracks:['usapho'],trackDaily:false,books:{skip:[]},calc:false,contests:['eotvos','opho','wopho','baupc','physcup','eupho'],papers:'all',bank:false,written:true,
      has:{ko:['하슬라랩 아카이브의 모든 물리 올림피아드: IPhO · APhO · EuPhO · NBPhO','각국 국가 올림피아드와 대표 선발 시험(TST)'],en:['Every physics olympiad in the HaslaLab archive: IPhO, APhO, EuPhO, NBPhO','National olympiads and team selection tests of many countries']},soon:{ko:[],en:[]}},
    {key:'L5',name:{ko:'전공 물리',en:'Physics major'},tracks:['univ'],books:{skip:[]},calc:false,contests:['eotvos','opho','wopho','baupc','physcup','eupho'],papers:'all',bank:true,written:true,
      has:{ko:['대학 일반물리 형식','EuPhO · OPhO · NBPhO · Physics Cup','한국 물리대회 전문가과정','BAUPC · PLANCKS · Ortvay','교재 · 대학 강의 문제'],en:['University physics style','EuPhO, OPhO, NBPhO, Physics Cup','Korean Physics Contest expert course','BAUPC, PLANCKS, Ortvay','Textbook and university course problems']},soon:{ko:[],en:[]}}
  ];
  /* high school differs by country: Korea (or no country yet) the Korean exams; India JEE; anywhere else the school-level
     problems (AP 1, 2, C) inside that country's syllabus (learn-path.js CURRICULA; cur = its name), or AP 1 and 2 where
     the site has no syllabus for it. practice.js levelItems loads them as the virtual track 'cur'. */
  /* AP: the courses the reader picked (purpose.js, hlApCourse); none picked → all four */
  const AP_NAMES={ap1:['AP Physics 1','AP Physics 1'],ap2:['AP Physics 2','AP Physics 2'],apcm:['AP Physics C: 역학','AP Physics C: Mechanics'],apce:['AP Physics C: 전자기','AP Physics C: E&M']};
  const apCourses=()=>{try{const v=JSON.parse(localStorage.getItem('hlApCourse')||'[]');return Array.isArray(v)?v.filter(k=>AP_NAMES[k]):[];}catch(e){return [];}};
  const levelFor=(L,country,cur)=>{
    if(L.key==='L2'){const ap=typeof localStorage!=='undefined'?apCourses():[];if(!ap.length)return L;
      return {...L,tracks:L.tracks.filter(k=>ap.includes(k)),has:{ko:[ap.map(k=>AP_NAMES[k][0]).join(' · ')],en:[ap.map(k=>AP_NAMES[k][1]).join(', ')]}};}
    if(L.key!=='L1'||!country||country==='KR')return L;
    if(country==='IN'&&L.tracksIn)return {...L,name:L.nameIn||L.name,tracks:L.tracksIn,calc:L.calcIn,has:L.hasIn||L.has};
    const n=cur?.name;
    return {...L,tracks:[],calc:false,cur:true,has:n?{ko:[n.ko+' 범위의 연습 문제'],en:['Practice problems in the '+n.en+' syllabus']}:{ko:['고등학교 물리 범위의 연습 문제 (AP 1 · 2 수준)'],en:['High-school physics practice problems (AP 1 and 2 level)']}};
  };
  /* the four levels before 2026-12 → the five: L1 (AP and the Korean exams) stays high school for Korea, else AP;
     L2 (JEE) is India's high school; L3 olympiad → L4; L4 university → L5 */
  /* a pasted meeting link (the class page's 지금 회의 시작): the first https address in the text, on Zoom, Google Meet,
     Teams or Webex (the hosts community/src/learn-services.js meetingLink accepts), else null; a Zoom invitation's whole
     text works too */
  const MEET_HOSTS=[[/^(?:[a-z0-9-]+\.)*zoom\.us$/,'zoom'],[/^meet\.google\.com$/,'meet'],[/^teams\.(?:microsoft|live)\.com$/,'teams'],[/^(?:[a-z0-9-]+\.)*webex\.com$/,'webex']];
  function meetLinkOf(text){
    const m=String(text||'').match(/https:\/\/[^\s<>"'()]+/);if(!m)return null;
    let u;try{u=new URL(m[0].replace(/[.,;]+$/,''));}catch(e){return null;}
    const hit=MEET_HOSTS.find(([re])=>re.test(u.hostname.toLowerCase()));
    return hit&&!u.username&&!u.password&&!u.port&&u.href.length<=500?{url:u.href,provider:hit[1]}:null;
  }
  function migrateLevel(key,country){return {L1:country==='KR'||!country?'L1':'L2',L2:'L1',L3:'L4',L4:'L5'}[key]||key;}
  const levelInfo=key=>STUDY_LEVELS.find(l=>l.key===key)||STUDY_LEVELS[0];
  /* item.from: 'track:<key>' | 'calc' | 'contest' (with c) | 'bank' */
  function inLevel(item,key){
    const L=levelInfo(key),f=item?.from||'';
    if(f==='track:cur')return L.key==='L1';
    if(f.startsWith('track:'))return L.tracks.includes(f.slice(6))||(L.tracksIn||[]).includes(f.slice(6));
    if(f==='calc')return L.calc;
    if(f==='contest')return L.contests.includes(item.c);
    if(f==='bank')return L.bank;
    if(f==='book')return !!L.books;
    /* 'c~x': one course of a contest, by the letter ending its paper code (한국 물리대회 T1a 초급 … T1d 전문가) */
    if(f==='paper'){if(L.papers==='all')return true;const t=/^T\d([a-d])$/.exec(item.code||'');return (L.papers||[]).includes(item.c)||!!t&&(L.papers||[]).includes(item.c+'~'+t[1]);}
    return false;
  }
  /* a first guess from the onboarding answers; the learner can change it */
  function defaultLevel(p){
    if(!p)return 'L1';
    if(p.goal==='olympiad'&&(p.oly|0)>=1)return 'L4';
    if(p.goal==='contest')return 'L3';
    if(p.level==='uni')return 'L5';
    if(p.goal==='ap'||p.region==='us')return 'L2';
    return 'L1';
  }

  /* ── written answers: the server marks the learner's working against a rubric and returns a fraction of the points.
     fraction >= 0.70 pass, 0.40–0.69 partial, below that retry. XP is the problem's usual XP times 1, 0.5 or 0.15. ── */
  const BANDS=['pass','partial','retry'],BAND_MULT={pass:1,partial:0.5,retry:0.15};
  const bandOf=f=>{const x=Number(f)||0;return x>=0.7-1e-9?'pass':x>=0.4-1e-9?'partial':'retry';};
  /* the usual XP of a problem: school and track items 10 + 2·step, competition items 20 + 5·step, book items 10 + 5·stars */
  function baseXp(item){
    const s=Math.max(1,Math.min(10,Number(item?.s)||3));
    if(item?.kind==='contest')return 20+5*s;
    if(item?.kind==='bank')return 10+5*Math.max(1,Math.min(5,Number(item.stars)||1));
    return 10+2*s;
  }
  const gradedXp=(base,band)=>Math.max(1,Math.round(base*(BAND_MULT[band]??0)));
  /* a second grading of the same problem in a session adds only what the better band is worth beyond the first */
  const gradedGain=(base,band,prevBand)=>Math.max(0,gradedXp(base,band)-(prevBand?gradedXp(base,prevBand):0));
  /* what happens after a grading: pass counts as solved and moves on; partial counts as tried, goes to review
     (as a hinted answer) and moves on; retry offers another go, and moving on sends it to review as a miss */
  function moveOn(band){
    if(band==='pass')return{solved:true,review:'right',result:'solved',next:true,retry:false};
    if(band==='partial')return{solved:false,review:'hinted',result:'missed',next:true,retry:false};
    return{solved:false,review:'wrong',result:'missed',next:false,retry:true};
  }
  /* a unit's step goes up when the last five graded fractions there average 0.60 or more; the count starts again */
  const UNIT_WINDOW=5,UNIT_UP=0.6;
  function pushGraded(hist,unit,fraction){
    const out={...(hist||{})},list=[...(out[unit]||[]),Math.max(0,Math.min(1,Number(fraction)||0))].slice(-UNIT_WINDOW);
    const avg=list.reduce((a,x)=>a+x,0)/list.length,up=list.length>=UNIT_WINDOW&&avg>=UNIT_UP-1e-9;
    out[unit]=up?[]:list;
    return{hist:out,up,avg};
  }

  /* ── pages of working: each is scaled so its long side is at most 1600 px and sent as a JPEG of at most 1.5 MB ── */
  const PAGE_SIDE=1600,PAGE_BYTES=1500000,MAX_PAGES=4;
  function fitSize(w,h,max){
    const m=max||PAGE_SIDE,W=Math.max(1,Math.round(Number(w)||1)),Hh=Math.max(1,Math.round(Number(h)||1)),k=Math.min(1,m/Math.max(W,Hh));
    return{w:Math.max(1,Math.round(W*k)),h:Math.max(1,Math.round(Hh*k)),scale:k};
  }
  /* the size of a data URL as the server counts it: the whole string */
  const dataUrlBytes=u=>typeof u==='string'?u.length:0;
  /* the encodings to try in turn until one fits */
  const ENCODE_STEPS=[[1600,0.8],[1600,0.7],[1400,0.65],[1200,0.6],[1000,0.55],[800,0.5]];
  const pageOk=u=>typeof u==='string'&&u.startsWith('data:image/jpeg;base64,')&&u.length>30&&dataUrlBytes(u)<=PAGE_BYTES;
  /* the problem as the grading endpoint takes it, cut to its limits */
  function gradeItem(o){
    const cut=(v,n)=>typeof v==='string'?v.slice(0,n):undefined;
    const it={id:String(o.id||'').slice(0,80),source:['track','exam','contest','bank'].includes(o.source)?o.source:'track',q:cut(o.q,8000)||''};
    if(o.answer)it.answer=cut(String(o.answer),600);
    if(o.sol)it.sol=cut(o.sol,8000);
    if(Array.isArray(o.choices)&&o.choices.length)it.choices=o.choices.slice(0,8).map(c=>String(c).slice(0,600));
    it.points=Number(o.points)>0?Math.round(o.points):10;
    /* the unit and (prior) step: the grading is then the answer's one rating move on the server */
    if(typeof o.unit==='string'&&/^(?:[a-z]+\/[a-z_]+|[a-z]+\/\*|contest\/[a-z]+)$/.test(o.unit)&&Number(o.step)>=1&&Number(o.step)<=10){it.unit=o.unit;it.step=Math.round(Number(o.step)*100)/100;}
    return it;
  }

  /* ── the daily problems ("오늘의 문제"): a difficulty rating per study level, hints, and how the working is handed in.
     The rating math is community/src/practice-progress.js dailyUpdate (the server recomputes it from the recorded
     answers and its value wins for members; the tests check the two give the same numbers). ── */
  /* olympiad and university share one range; only where a new learner starts differs (university higher) */
  const LEVEL_STEPS={L1:[2,7],L2:[3,7],L3:[5,8],L4:[6,9],L5:[7,10]};
  const LEVEL_START={L1:1.5,L2:2.5,L3:4.5,L4:6.5,L5:8};
  /* starts used before, in steps: a row made at one of them with no answers yet moves to the current start */
  const LEVEL_START_OLD={L1:[4.5],L2:[5],L3:[6.5],L4:[8.5],L5:[8.5,7.5]};
  const DAILY_K_FIRST=48,DAILY_K=20,DAILY_FIRST_N=10;
  const stepR=s=>1000+100*s;
  /* the shown scale (practice-rating.js listRating has the same anchors; the tests check both): the rated problem list's */
  const LIST_KNOTS=[[1100,800],[1300,950],[1420,1100],[1500,1350],[1600,1650],[1700,2000],[1760,2250],[1820,2550],[1880,2850],[1950,3200]];
  function listRating(r){
    const x=Number(r),K=LIST_KNOTS;if(!Number.isFinite(x))return null;if(x<=K[0][0])return K[0][1];
    for(let i=1;i<K.length;i++)if(x<=K[i][0])return K[i-1][1]+(K[i][1]-K[i-1][1])*(x-K[i-1][0])/(K[i][0]-K[i-1][0]);
    const [[x0,y0],[x1,y1]]=K.slice(-2);return Math.min(3500,y1+(y1-y0)*(x-x1)/(x1-x0));
  }
  const listDelta=(before,after)=>Math.round(listRating(after)-listRating(before));
  const shownRating=r=>Math.round(listRating(r));
  const lvKey=level=>LEVEL_STEPS[level]?level:'L1';
  const dailyBounds=level=>{const [lo,hi]=LEVEL_STEPS[lvKey(level)];return [stepR(Math.max(1,lo-1)),stepR(Math.min(10,hi+1))];};
  /* a new learner starts just below the level's easiest step (the placement test and the first answers, with their
     large K, move it up quickly): starting in the middle showed an olympiad or university beginner as 2700 */
  const dailyStart=level=>stepR(LEVEL_START[lvKey(level)]);
  /* the starts before: a device that made the level's row at one of them and answered nothing yet moves to the new one */
  const dailyStartsOld=level=>LEVEL_START_OLD[lvKey(level)].map(stepR);
  const dailyStartOld=level=>dailyStartsOld(level)[0];
  const dailyK=n=>n<DAILY_FIRST_N?DAILY_K_FIRST:DAILY_K;
  const DAILY_RESULTS=['right','solved','wrong','missed','giveup'];
  function dailyUpdate(rating,n,step,result,hints,level){
    if(!DAILY_RESULTS.includes(result))return rating;
    const won=result==='right'||result==='solved'?1:0,h=Math.max(0,Math.min(5,Math.floor(Number(hints)||0)));
    const k=dailyK(n),expected=1/(1+10**((stepR(Math.max(1,Math.min(10,Number(step)||3)))-rating)/400));
    let delta=k*(won-expected);
    if(won)delta*=Math.max(0,1-h/3);
    if(result==='giveup')delta=Math.min(delta,-k/2);
    const [lo,hi]=dailyBounds(level);
    return Math.round(Math.max(lo,Math.min(hi,rating+delta))*10)/10;
  }
  /* the state kept per level: {r, n, dir (+1 up, -1 down, 0), at} */
  function dailyApply(d,level,step,result,hints,at){
    const cur=d&&num(d.r)?d:{r:dailyStart(level),n:0,dir:0,at:0};
    if(!DAILY_RESULTS.includes(result))return cur;
    const r=dailyUpdate(cur.r,cur.n|0,step,result,hints,level);
    return{r,n:(cur.n|0)+1,dir:r>cur.r?1:r<cur.r?-1:0,at:at??Math.floor(Date.now()/1000)};
  }
  /* the rating said gently: five words from easy to hard within the level, and which way it last moved */
  const DAILY_WORDS={ko:['쉬움','조금 쉬움','보통','조금 어려움','어려움'],en:['easy','fairly easy','medium','fairly hard','hard']};
  function dailyLabel(d,level,lang){
    const [lo,hi]=LEVEL_STEPS[lvKey(level)],r=d&&num(d.r)?d.r:dailyStart(level);
    const f=(r-stepR(lo-0.5))/(stepR(hi+0.5)-stepR(lo-0.5)),band=Math.max(0,Math.min(4,Math.floor(f*5)));
    const words=DAILY_WORDS[lang]||DAILY_WORDS.en,arrow=d?.dir>0?'↑':d?.dir<0?'↓':'';
    return{band,word:words[band],arrow,step:Math.max(1,Math.min(10,Math.round((r-1000)/100))),rating:shownRating(r),text:words[band]+' '+shownRating(r)+(arrow?' '+arrow:'')};
  }
  /* the next daily problem: near the rating's step, a little spread (the jitter), unseen first, then unsolved, then the
     units asked for first (weak ones) */
  function dailyPick(pool,rating,ctx){
    const c=ctx||{},rand=c.rand||Math.random,seen=c.seen||new Set(),solved=c.solved||{},units=new Set(c.units||[]);
    const target=(rating+(c.offset||0)-1000)/100+(c.spread??0.6)*(rand()*2-1);
    const open=(pool||[]).filter(i=>i&&!seen.has(i.id));
    /* a problem's calibrated rating (r) when there is one, else its step */
    const score=i=>Math.abs((num(i.r)?(i.r-1000)/100:i.s)-target)*10+(solved[i.id]?6:0)+(units.size&&!units.has(i.u)?2:0)+rand();
    return open.map(i=>({i,k:score(i)})).sort((a,b)=>a.k-b.k)[0]?.i||null;
  }
  /* ── the rating model (docs/daily-practice/rating-model.md; the server's community/src/practice-rating.js has the same
     numbers and the tests check both). One Elo scale: learners and problems, E = 1/(1+10^((R_item−R_user)/400)). ── */
  const expectedP=(rU,rI)=>1/(1+10**((rI-rU)/400));
  const PRIOR_MIN=1100,PRIOR_MAX=2000;
  const clampN=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
  const priorOf=step=>{const x=Number(step);return clampN(stepR(clampN(Number.isFinite(x)&&step!==null&&step!==''?x:3,1,10)),PRIOR_MIN,PRIOR_MAX);};
  /* a problem's prior as a (fractional) step: its learn-path step; a competition problem's step moved half a step a place
     (problem 1 −0.5, 2 ±0, 3 +0.5, 4 and later +1); the problem bank's stars sit at step stars + 3 */
  function itemPriorStep(item){
    if(!item)return 3;
    /* a textbook problem in the daily set carries its rating (r): its step is that rating on the step scale */
    if(item.kind==='bank'&&num(Number(item.r)))return clampN((Number(item.r)-1000)/100,1,10);
    if(item.kind==='bank'&&num(Number(item.stars)))return clampN(Number(item.stars),1,5)+3;
    const s=clampN(Number(item.s)||3,1,10);
    if(item.kind==='contest'){const m=/(\d+)/.exec(String(item.key||item.id||'').split('~').pop()||'');if(m)return clampN(s+0.5*clampN(Number(m[1])-2,-1,2),1,10);}
    return s;
  }
  const itemPrior=item=>priorOf(itemPriorStep(item));
  /* the rating the page picks with: the server's calibrated one (GET /api/practice/items, problems with graded answers
     behind them), else the labelled prior (practice/item-priors.json), else the step formula */
  function pickRating(item,calibrated,labelled){
    const c=calibrated&&item?calibrated[item.id]:null;if(Array.isArray(c)&&num(c[0]))return c[0];
    const l=labelled&&item?labelled[item.id]:null,r=num(l)?l:l&&num(l.r)?l.r:null;
    return r!=null?clampN(r,PRIOR_MIN,PRIOR_MAX):itemPrior(item);
  }
  const unitAlpha=n=>Math.min(0.5,Math.max(0,Number(n)||0)/((Number(n)||0)+10));
  const effRating=(rL,unit)=>unit&&num(unit.rating)?rL+unitAlpha(unit.n)*(unit.rating-rL):rL;
  /* a self-mark (an unmarked "solved"/"missed") is no outcome: it moves no rating and teaches the problem nothing */
  const SOURCES={graded:{kscale:1,w:1},mc:{kscale:1,w:0.75},giveup:{kscale:1,w:0.75}};
  function outcomeOf(result){
    if(result==='right')return{source:'mc',s:1};if(result==='wrong')return{source:'mc',s:0};
    if(result==='giveup')return{source:'giveup',s:0};return null;
  }
  const selfMarked=a=>!!a&&!a.graded&&(a.result==='solved'||a.result==='missed')&&(a.mode!=='track'||a.ctx==='daily');
  const hintShrink=(delta,hints)=>delta>0?delta*Math.max(0,1-Math.max(0,Math.min(5,Math.floor(Number(hints)||0)))/3):delta;
  function levelMove(o){
    const src=SOURCES[o.source]||SOURCES.mc,ks=num(o.kscale)?o.kscale:src.kscale,e=expectedP(o.rating,o.rItem),S=clampN(Number(o.s)||0,0,1);
    let delta=hintShrink(o.k*ks*(S-e),o.hints);
    if(o.source==='giveup')delta=Math.min(delta,-o.k/2);
    const after=Math.round((o.bounds?clampN(o.rating+delta,o.bounds[0],o.bounds[1]):o.rating+delta)*10)/10;
    return{after,e,delta:Math.round((after-o.rating)*10)/10,kscale:ks};
  }
  const UNIT_K=32;
  const unitMove=o=>Math.round((o.rating+hintShrink(UNIT_K*(num(o.kscale)?o.kscale:(SOURCES[o.source]||SOURCES.mc).kscale)*(clampN(Number(o.s)||0,0,1)-expectedP(o.rating,o.rItem)),o.hints))*10)/10;
  /* the level's state kept per level ({r, n, dir, at}) moved by one outcome: S between 0 and 1 against the problem's rating */
  function dailyApplyS(d,level,rItem,s,source,hints,at){
    const cur=d&&num(d.r)?d:{r:dailyStart(level),n:0,dir:0,at:0};
    const m=levelMove({rating:cur.r,k:dailyK(cur.n|0),rItem,s,source,hints,bounds:dailyBounds(level)});
    return{r:m.after,n:(cur.n|0)+1,dir:m.after>cur.r?1:m.after<cur.r?-1:0,at:at??Math.floor(Date.now()/1000),delta:m.delta,p:m.e};
  }
  /* the daily rating by field: a level keeps one entry per field ('L2.em', the fields of learn-path.js RATING_AREAS) and
     its own entry is their mean (what rankings show); the server (practice-progress.js) moves them the same way */
  const DAILY_KEY=/^L[1-5](?:\.[a-z]+)?$/;
  function dailyComposite(m,level){const rs=Object.entries(m||{}).filter(([k,d])=>k.startsWith(level+'.')&&d&&num(d.r)).map(([,d])=>d.r);
    return rs.length?Math.round(rs.reduce((x,y)=>x+y,0)/rs.length*10)/10:null;}
  const dailyFieldR=(m,level,area)=>{const f=area&&m?.[level+'.'+area],d=m?.[level];return f&&num(f.r)?f.r:d&&num(d.r)?d.r:dailyStart(level);};
  /* one outcome moves the field (a field not met yet starts at the level's rating), then the level is the fields' mean */
  function dailyApplyArea(m,level,area,rItem,s,source,hints,at){
    const cur=m[level]&&num(m[level].r)?m[level]:{r:dailyStart(level),n:0,dir:0,at:0};
    if(!area){const nx=dailyApplyS(cur,level,rItem,s,source,hints,at);m[level]={r:nx.r,n:nx.n,dir:nx.dir,at:nx.at};return{before:cur.r,after:nx.r};}
    const k=level+'.'+area,fa=m[k]&&num(m[k].r)?m[k]:{r:cur.r,n:0,dir:0,at:0},nx=dailyApplyS(fa,level,rItem,s,source,hints,at);
    m[k]={r:nx.r,n:nx.n,dir:nx.dir,at:nx.at};const after=dailyComposite(m,level);
    m[level]={r:after,n:(cur.n|0)+1,dir:after>cur.r?1:after<cur.r?-1:0,at:nx.at};
    return{before:cur.r,after,key:k,areaBefore:fa.r,areaAfter:nx.r};
  }
  /* the difficulty preference and the problem rating that gives its chance of success */
  const DIFF_P={easy:0.8,mid:0.7,hard:0.55};
  const targetRating=(rEff,p)=>rEff+400*Math.log10(1/clampN(p,0.05,0.95)-1);
  const diffBand=p=>p>=0.75?'easy':p>=0.5?'mid':'hard';
  const DIFF_WORDS={ko:{easy:'쉬움',mid:'보통',hard:'어려움'},en:{easy:'easy',mid:'medium',hard:'hard'}};
  /* a problem said relative to the learner: "보통 · 예상 68%" */
  function probLabel(p,lang){const b=diffBand(p),w=(DIFF_WORDS[lang]||DIFF_WORDS.en)[b];return{band:b,word:w,pct:Math.round(100*p)};}

  /* ── the learner's settings for the daily problems (the server's cleanDailyPrefs is the same) ── */
  const MIX_MAX=20,DEFAULT_MIX={mc:5,short:3,written:2};
  const mixTotal=m=>m?PREF_FORMATS.reduce((n,f)=>n+(m[f]|0),0):0;
  const PREF_LEVELS=['L1','L2','L3','L4','L5'],PREF_FORMATS=['mc','short','written'],PREF_DIFFS=['easy','mid','hard'],PREF_LANGS=['any','mine'];
  const SOURCE_KEY=/^(?:calc|track:[a-z0-9]{1,16}|contest:[a-z0-9]{1,16})$/,UNIT_KEY=/^[a-z]+\/[a-z_]+$/;
  function cleanDailyPrefs(v){
    if(!isObj(v))return null;
    const list=(x,ok,max)=>Array.isArray(x)?[...new Set(x.filter(y=>typeof y==='string'&&ok(y)))].slice(0,max):[];
    const levels=list(v.levels,x=>PREF_LEVELS.includes(x),4),formats=list(v.formats,x=>PREF_FORMATS.includes(x),3);
    const units=list(v.units,x=>UNIT_KEY.test(x),60),unitsOff=list(v.unitsOff,x=>UNIT_KEY.test(x)&&!units.includes(x),60);
    const review=Number.isFinite(Number(v.review))?clampN(Math.round(Number(v.review)/5)*5,0,50):20;
    const time=Number.isFinite(Number(v.time))?clampN(Math.round(Number(v.time)),0,30):0;
    /* the set by format: how many multiple-choice, short-answer and written problems (0–20 each); none set, the old mix */
    const mix=isObj(v.mix)?Object.fromEntries(PREF_FORMATS.map(f=>[f,clampN(Math.floor(Number(v.mix[f])||0),0,MIX_MAX)])):null;
    return{levels,off:list(v.off,x=>SOURCE_KEY.test(x),30),units,unitsOff,formats:formats.length?formats:[...PREF_FORMATS],mix:mix&&PREF_FORMATS.some(f=>mix[f]>0)?mix:null,
      diff:PREF_DIFFS.includes(v.diff)?v.diff:'mid',review,time,lang:PREF_LANGS.includes(v.lang)?v.lang:'any',at:Math.max(0,Math.floor(Number(v.at)||0))};
  }
  /* the newer of the account's and this browser's */
  const newerPrefs=(a,b)=>{const A=cleanDailyPrefs(a),B=cleanDailyPrefs(b);if(!A)return B;if(!B)return A;return B.at>A.at?B:A;};
  /* an item's source key (for "leave out") and its format */
  const sourceKey=i=>i.from==='contest'||i.kind==='contest'?'contest:'+i.c:i.from||'';
  const srcLang=i=>i.from==='calc'||i.kind==='contest'||i.kind==='exam'?'ko':'*';

  /* ── today's daily problems, the same for a learner all day (seeded by learner and day): due reviews first, then
     problems near the rating that gives the chosen chance of success, within the learner's filters, weak units first,
     a mix of units and formats, recently seen ones last. Filters that leave too few are loosened one at a time
     (formats, units, sources, then everything) and said on the screen.
     ctx: {prefs, count, rLevel(lv), skills:{unit:{rating,n}}, due:[ids], once:Set, wrong:{id:at}, recent:{id:at},
       solved:{id:…}, now, seed, lang, fmt(item), itemR(item)} ── */
  function hash32(str){let h=0x811c9dc5;for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,0x01000193);}return h>>>0;}
  const seedRand=(seed,id)=>hash32(seed+'|'+id)/4294967296;
  function filterPool(pool,P,fmt,skip){
    const units=new Set(P.units),off=new Set(P.unitsOff),src=new Set(P.off),formats=new Set(P.formats);
    return pool.filter(i=>{
      if(!skip.has('sources')&&src.has(sourceKey(i)))return false;
      if(!skip.has('units')){if(units.size&&(i.kind==='contest'||!units.has(i.u)))return false;if(off.has(i.u))return false;}
      if(!skip.has('formats')&&!formats.has(fmt(i)))return false;
      return true;
    });
  }
  function dailyPlan(pool,ctx){
    const c=ctx||{},P=cleanDailyPrefs(c.prefs)||cleanDailyPrefs({}),mix=P.mix,count=mix?Math.min(50,mixTotal(mix)):Math.max(1,Math.min(50,Math.floor(Number(c.count)||10)));
    const fmt=c.fmt||(i=>i.kind==='contest'?'written':'mc'),itemR=c.itemR||(i=>num(i.r)?i.r:itemPrior(i)),skills=c.skills||{},recent=c.recent||{},solved=c.solved||{},wrong=c.wrong||{};
    const now=c.now??Math.floor(Date.now()/1000),seed=String(c.seed||''),pT=DIFF_P[P.diff];
    const rL=(lv,i)=>num(c.rLevel?.(lv,i))?c.rLevel(lv,i):dailyStart(lv||'L1');
    const byId=new Map();for(const i of pool||[])if(i&&!byId.has(i.id))byId.set(i.id,i);
    const all=[...byId.values()];
    /* the filters, loosened one at a time while too few problems are left */
    const skip=new Set(mix?['formats']:[]),notes=[];let cand=filterPool(all,P,fmt,skip);
    for(const step of ['formats','units','sources']){if(cand.length>=count)break;skip.add(step);notes.push(step);cand=filterPool(all,P,fmt,skip);}
    if(cand.length<count&&cand.length<all.length){notes.push('all');cand=all;}
    const view=i=>{const r=itemR(i),rE=effRating(rL(i.lv,i),skills[i.u]),p=expectedP(rE,r);return{...i,r,p,rEff:rE};};
    const chosen=[],taken=new Set();
    /* reviews: due today (a hint's "again tomorrow" among them), then earlier misses; a hint's promise is kept up to half */
    const due=[...new Set([...(c.due||[]),...Object.entries(wrong).sort((a,b)=>a[1]-b[1]).map(([id])=>id)])].filter(id=>byId.has(id));
    const once=due.filter(id=>c.once?.has?.(id)).length;
    const nRev=Math.min(due.length,Math.max(Math.round(count*P.review/100),Math.min(once,Math.ceil(count/2))));
    const dueSorted=[...due].sort((a,b)=>(c.once?.has?.(b)?1:0)-(c.once?.has?.(a)?1:0));
    for(const id of dueSorted.slice(0,nRev)){taken.add(id);chosen.push({...view(byId.get(id)),why:'review'});}
    /* weak units: well below the level, or not tried yet */
    const weak=i=>{const k=skills[i.u];if(!k||!(k.n>0))return i.kind==='contest'?0:0.3;if(k.n<3)return 0;return clampN((rL(i.lv,i)-k.rating)/200,0,1);};
    const base=cand.filter(i=>!taken.has(i.id)&&!wrong[i.id]).map(i=>{const v=view(i),t=targetRating(v.rEff,pT);
      const seen=recent[i.id]&&now-recent[i.id]<14*86400?3:0,done=solved[i.id]?2:0,lang=P.lang==='mine'&&srcLang(i)!=='*'&&srcLang(i)!==c.lang?0.5:0;
      return{v,cost:Math.abs(v.r-t)/100+seen+done-weak(i)+lang+0.6*seedRand(seed,i.id),w:weak(i)};});
    const perUnit={},perFmt={};
    const why=v=>v.w>=0.3&&v.v.kind!=='contest'?'weak':Math.abs(v.v.p-pT)>0.12&&v.v.p<pT?'stretch':'new';
    /* a set by format: each review takes a place of a format it can be shown in (its own first), then each format is
       filled in turn (multiple choice, short answer, written) from the problems that can be shown that way; a format
       with too few is filled from the others, and said */
    if(mix){
      const can=c.can||((i,f)=>f===fmt(i)),left={...mix},order=PREF_FORMATS;
      for(const r of chosen){const f=[fmt(r),...order].find(f=>left[f]>0&&can(r,f));if(f){left[f]--;r.dfmt=f;}else r.dfmt=fmt(r);}
      for(const f of order){
        while(left[f]>0){
          let best=-1,bc=Infinity;
          for(let k=0;k<base.length;k++){const b=base[k];if(!can(b.v,f))continue;const x=b.cost+1*(perUnit[b.v.u]||0);if(x<bc){bc=x;best=k;}}
          if(best<0)break;
          const b=base.splice(best,1)[0];perUnit[b.v.u]=(perUnit[b.v.u]||0)+1;left[f]--;chosen.push({...b.v,why:why(b),dfmt:f});
        }
      }
      const short=order.filter(f=>left[f]>0);
      if(short.length){notes.push('mix');
        while(chosen.length<count&&base.length){const b=base.shift();const f=order.find(f=>can(b.v,f))||fmt(b.v);chosen.push({...b.v,why:why(b),dfmt:f});}}
      const rank={mc:0,short:1,written:2};
      const rev=chosen.filter(x=>x.why==='review'),rest=chosen.filter(x=>x.why!=='review').sort((a,b)=>rank[a.dfmt]-rank[b.dfmt]);
      return{items:[...rev,...rest],pool:cand,notes,matches:cand.length,target:pT,mix:{...mix}};
    }
    while(chosen.length<count&&base.length){
      let best=-1,bc=Infinity;
      for(let k=0;k<base.length;k++){const b=base[k],x=b.cost+1*(perUnit[b.v.u]||0)+0.3*(perFmt[fmt(b.v)]||0);if(x<bc){bc=x;best=k;}}
      const b=base.splice(best,1)[0];perUnit[b.v.u]=(perUnit[b.v.u]||0)+1;perFmt[fmt(b.v)]=(perFmt[fmt(b.v)]||0)+1;
      chosen.push({...b.v,why:b.w>=0.3&&b.v.kind!=='contest'?'weak':Math.abs(b.v.p-pT)>0.12&&b.v.p<pT?'stretch':'new'});
    }
    return{items:chosen,pool:cand,notes,matches:cand.length,target:pT};
  }
  /* hints: each one shown takes 25 % off the problem's XP, never below 25 % (league.js hintMult, the same rule) */
  const HINT_STEP=0.25,HINT_FLOOR=0.25;
  const hintMult=h=>Math.max(HINT_FLOOR,1-HINT_STEP*Math.max(0,Math.floor(Number(h)||0)));
  /* the first step of an official solution: its first sentence (not split inside $…$), at most 280 characters */
  function firstStep(sol){
    const t=String(sol||'').trim().split(/\n{2,}/)[0]||'';if(!t)return '';
    let math=false;
    for(let i=0;i<t.length;i++){const ch=t[i];if(ch==='$')math=!math;else if(!math&&/[.!?。]/.test(ch)&&(i+1===t.length||/\s/.test(t[i+1]))&&i>=12)return t.slice(0,i+1).slice(0,280);}
    return t.length>280?t.slice(0,277)+'…':t;
  }
  /* the hints a problem offers, in order: its own hints; if it has none, the first step of its official solution; an
     exam item with typed answers can show its choices instead; else none (the button is off) */
  function hintList(item,opts){
    if(!item)return [];
    if(Array.isArray(item.hints)&&item.hints.length)return item.hints.map(text=>({kind:'text',text:String(text)}));
    const step=item.kind==='track'||typeof item.sol==='string'?firstStep(item.sol):'';
    if(step)return [{kind:'solstep',text:step}];
    if(opts?.choices)return [{kind:'choices'}];
    return [];
  }
  /* ── the device, for how the working is handed in. env: {coarse, fine, hover, w, h (screen, CSS px), touch
     (maxTouchPoints), ua, platform}. iPadOS reports a desktop Mac: MacIntel with touch points is an iPad. ── */
  function deviceKind(env){
    const e=env||{},touch=Number(e.touch)||0,short=Math.min(Number(e.w)||0,Number(e.h)||0)||9999,ua=String(e.ua||'');
    if(/iPad/.test(ua)||(e.platform==='MacIntel'&&touch>1))return 'tablet';
    if(/iPhone|iPod/.test(ua)||(/Android/.test(ua)&&/Mobile/.test(ua)))return 'phone';
    if(/Android/.test(ua))return short<600?'phone':'tablet';
    if(e.coarse&&!e.fine)return short<600?'phone':'tablet';
    if(!e.fine&&touch>0)return short<600?'phone':'tablet';
    return 'computer';
  }
  /* the two ways as chips (photo, draw) in this device's order, and the rest under "⋯": a phone takes a photo, a
     tablet draws with its pen, a computer draws too (or picks a photo or file, or hands off to the phone's camera).
     There is no typing of the working: it is handed in as it is written */
  const SUBMIT_OPTIONS={computer:{main:['pad','photo'],more:['file','phone']},tablet:{main:['pad','photo'],more:['file','phone']},phone:{main:['photo','pad'],more:['file']}};
  const submitOptions=kind=>SUBMIT_OPTIONS[kind]||SUBMIT_OPTIONS.computer;

  /* ── the submit box as a state machine: empty → ready → reading → check → grading → graded.
     The pages (photo, drawing or file) are read first and the learner checks the reading before it is marked.
     A failure goes back to where the learner was; editing after a grading starts a new answer. ── */
  const SUBMIT_STATES=['empty','ready','reading','check','grading','graded'];
  const submitStart=hasWork=>({name:hasWork?'ready':'empty',back:null});
  function submitNext(st,ev){
    const s=st&&SUBMIT_STATES.includes(st.name)?st:submitStart(false),e=ev||{},busy=s.name==='reading'||s.name==='grading';
    switch(e.type){
      case 'input':return busy?s:submitStart(!!e.hasWork);
      case 'submit':
        if(s.name==='ready')return{name:'reading',back:'ready'};
        if(s.name==='check')return{name:'grading',back:'check'};
        return s;
      case 'read':return s.name==='reading'||(e.handoff&&!busy)?{name:'check',back:null}:s;
      case 'graded':return busy?{name:'graded',back:null}:s;
      case 'fail':return busy?{name:s.back||'ready',back:null}:s;
      case 'readLost':return s.name==='check'||(s.name==='grading'&&s.back==='check')?submitStart(!!e.hasWork):s;
      case 'again':return s.name==='graded'?submitStart(!!e.hasWork):s;
      default:return s;
    }
  }
  const submitCan=st=>st?.name==='ready'||st?.name==='check';
  /* the one button's words for each state (the page's string keys) */
  const submitLabel=st=>({empty:'wSend',ready:'wSend',reading:'wReading',check:'wGradeBtn',grading:'wGrading',graded:'wResend'})[st?.name]||'wSend';

  /* ── a grading as the page draws it, from any server: criteria ({id,label,max,awarded,comment,kind}) and annotations
     ({kind,text,item,quote,start,end,page}); an older reply has only items ({id,desc,max,got,note}) and no notes.
     Every number is clamped again (awarded within 0..max) and the total is the criteria's sum when they are given. ── */
  const ANN_KINDS=['error','good','note'];
  function gradeView(j){
    const o=isObj(j)?j:{},r1=x=>Math.round(x*10)/10,n=v=>{const x=Number(v);return Number.isFinite(x)?x:0;};
    const src=Array.isArray(o.criteria)&&o.criteria.length?o.criteria:Array.isArray(o.items)?o.items:[];
    const criteria=src.filter(isObj).slice(0,40).map((c,i)=>{
      const max=Math.max(0,n(c.max)),aw=r1(Math.max(0,Math.min(max,n(c.awarded??c.got))));
      const desc=typeof c.desc==='string'?c.desc:'';
      const label=String(typeof c.label==='string'&&c.label.trim()?c.label:desc||c.id||('#'+(i+1))).slice(0,120);
      return{id:String(c.id??i),label,desc:desc&&desc!==label?desc:'',max,awarded:aw,comment:String(c.comment??c.note??'').slice(0,400),kind:typeof c.kind==='string'?c.kind:''};
    });
    const transcript=typeof o.transcript==='string'?o.transcript:'';
    const anns=(Array.isArray(o.annotations)?o.annotations:[]).filter(a=>isObj(a)&&typeof a.text==='string'&&a.text.trim()).slice(0,12).map(a=>{
      const x={kind:ANN_KINDS.includes(a.kind)?a.kind:'note',text:a.text.slice(0,300),item:typeof a.item==='string'?a.item:null};
      if(Number.isInteger(a.page)&&a.page>=1)x.page=a.page;
      /* a span only where it really is that quote in this text */
      if(Number.isInteger(a.start)&&Number.isInteger(a.end)&&a.start>=0&&a.end>a.start&&a.end<=transcript.length&&(a.quote==null||transcript.slice(a.start,a.end)===a.quote)){x.start=a.start;x.end=a.end;}
      return x;
    });
    const sumMax=r1(criteria.reduce((a,c)=>a+c.max,0)),sum=r1(criteria.reduce((a,c)=>a+c.awarded,0));
    const max=criteria.length?sumMax:Math.max(0,n(o.max)),score=criteria.length?sum:Math.max(0,Math.min(max,n(o.score)));
    const fraction=max>0?Math.round(score/max*1000)/1000:Math.max(0,Math.min(1,n(o.fraction)));
    return{score,max,fraction,band:BANDS.includes(o.band)?o.band:bandOf(fraction),criteria,annotations:anns,transcript,
      feedback:typeof o.feedback==='string'?o.feedback:'',/* a typed answer from before typing was removed */typed:o.transcript_kind==='typed',official:o.rubric_source==='official'};
  }
  /* the learner's text cut into plain runs and marked runs (one per annotation with a span, in order, never
     overlapping); a span that would cut a $…$ formula is widened to the whole formula so it still typesets */
  function mathRanges(text){
    const out=[],re=/\$\$[\s\S]+?\$\$|\$[^$\n]+?\$/g;let m;
    while((m=re.exec(text)))out.push([m.index,m.index+m[0].length]);
    return out;
  }
  function markSegments(text,anns){
    const t=String(text||''),math=mathRanges(t),spans=[];
    (anns||[]).forEach((a,i)=>{
      if(!Number.isInteger(a?.start)||!Number.isInteger(a?.end)||a.end<=a.start||a.end>t.length)return;
      let s=a.start,e=a.end;
      for(const [x,y] of math)if(s<y&&x<e){s=Math.min(s,x);e=Math.max(e,y);}
      spans.push({s,e,i});
    });
    spans.sort((a,b)=>a.s-b.s||a.i-b.i);
    const out=[];let at=0;
    for(const sp of spans){
      if(sp.s<at)continue;                  /* overlaps one already marked: shown in the list only */
      if(sp.s>at)out.push({text:t.slice(at,sp.s)});
      out.push({text:t.slice(sp.s,sp.e),ann:sp.i});at=sp.e;
    }
    if(at<t.length||!out.length)out.push({text:t.slice(at)});
    return out;
  }
  /* the phone hand-off's code: 8 letters and digits without 0, O, 1 or I */
  const HANDOFF_RE=/^[A-HJ-NP-Z2-9]{8}$/;
  const handoffLink=(base,code)=>String(base||'').replace(/[#?].*$/,'')+'#ph='+code;

  /* ── progress backup: a JSON file with {app, version, exported, state}. Import checks every field and keeps only
     what has the right shape; merging keeps the newer entry for each item ── */
  const APP='haslalab-practice',VERSION=1;
  const FIELDS=['profile','xp','days','level','solved','wrong','skills','bank','contest','review','later','recent','goalDay','diagAt','graded','gradedHist','studyLevel','streakCfg','intro','dailyR','dailyPrefs'];
  function exportOf(saved,when){
    const state={};for(const k of FIELDS)if(saved&&saved[k]!==undefined)state[k]=saved[k];
    return{app:APP,version:VERSION,exported:when||new Date().toISOString(),state};
  }
  const mapOf=(v,ok)=>{if(!isObj(v))return undefined;const o={};for(const [k,x] of Object.entries(v))if(typeof k==='string'&&k.length<=120&&ok(x))o[k]=x;return o;};
  const reviewOk=r=>isObj(r)&&typeof r.due==='string'&&DAY_RE.test(r.due)&&Number.isInteger(r.box)&&r.box>=0&&r.box<REVIEW_DAYS.length&&(r.at===undefined||num(r.at));
  const laterOk=r=>isObj(r)&&num(r.at)&&(r.k===undefined||['exam','track','contest'].includes(r.k));
  const gradedOk=g=>isObj(g)&&num(g.fraction)&&g.fraction>=0&&g.fraction<=1&&BANDS.includes(g.band)&&num(g.at);
  const skillOk=k=>isObj(k)&&num(k.rating)&&Number.isInteger(k.n)&&k.n>=0&&(k.right_n===undefined||Number.isInteger(k.right_n))&&(k.last_at===undefined||num(k.last_at));
  /* returns {ok:true, state} or {ok:false, error:'not_json'|'not_backup'|'version'|'empty'} */
  function validateBackup(data){
    let d=data;
    if(typeof d==='string'){try{d=JSON.parse(d);}catch(e){return{ok:false,error:'not_json'};}}
    if(!isObj(d)||d.app!==APP||!isObj(d.state))return{ok:false,error:'not_backup'};
    if(d.version!==VERSION)return{ok:false,error:'version'};
    const s=d.state,out={};
    if(isObj(s.profile)&&typeof s.profile.region==='string')out.profile=s.profile;
    if(num(s.xp)&&s.xp>=0)out.xp=Math.floor(s.xp);
    if(Array.isArray(s.days))out.days=s.days.filter(x=>typeof x==='string'&&DAY_RE.test(x)).slice(-400);
    const maps={level:x=>num(x),solved:x=>typeof x==='string',wrong:x=>num(x),skills:skillOk,review:reviewOk,later:laterOk,recent:x=>num(x)};
    for(const [k,ok] of Object.entries(maps)){const m=mapOf(s[k],ok);if(m)out[k]=m;}
    if(isObj(s.bank))out.bank={done:mapOf(s.bank.done,num)||{},stars:mapOf(s.bank.stars,num)||{}};
    if(isObj(s.contest))out.contest={done:mapOf(s.contest.done,num)||{}};
    if(isObj(s.goalDay)&&typeof s.goalDay.d==='string'&&DAY_RE.test(s.goalDay.d)&&num(s.goalDay.n))out.goalDay={d:s.goalDay.d,n:s.goalDay.n};
    if(num(s.diagAt))out.diagAt=s.diagAt;
    const gm=mapOf(s.graded,gradedOk);if(gm)out.graded=gm;
    const hm=mapOf(s.gradedHist,h=>Array.isArray(h)&&h.length<=UNIT_WINDOW&&h.every(x=>num(x)&&x>=0&&x<=1));if(hm)out.gradedHist=hm;
    if(typeof s.studyLevel==='string'&&/^L[1-5]$/.test(s.studyLevel))out.studyLevel=s.studyLevel;
    if(isObj(s.streakCfg)&&Array.isArray(s.streakCfg.pauses))out.streakCfg={pauses:s.streakCfg.pauses.filter(pauseOk).slice(-12)};
    const im=mapOf(s.intro,num);if(im)out.intro=im;
    const dm=mapOf(s.dailyR,d=>isObj(d)&&num(d.r)&&Number.isInteger(d.n)&&d.n>=0);if(dm){for(const k of Object.keys(dm))if(!DAILY_KEY.test(k)||!LEVEL_STEPS[k.split('.')[0]])delete dm[k];else{const [lo,hi]=dailyBounds(k.split('.')[0]);dm[k]={...dm[k],r:Math.max(lo,Math.min(hi,dm[k].r))};}out.dailyR=dm;}
    const dp=cleanDailyPrefs(s.dailyPrefs);if(dp)out.dailyPrefs=dp;
    if(!Object.keys(out).length)return{ok:false,error:'empty'};
    return{ok:true,state:out};
  }
  /* a and b are both states; for each item the newer one wins (by its own time where it has one, else the larger) */
  function mergeBackup(a,b){
    const A=a||{},B=b||{},out={...A};
    const obj=(x,y,pick)=>{const o={...(x||{})};for(const [k,v] of Object.entries(y||{}))o[k]=own(o,k)?pick(o[k],v):v;return o;};
    const mx=(x,y)=>Math.max(Number(x)||0,Number(y)||0);
    const byAt=f=>(x,y)=>(Number(y?.[f])||0)>(Number(x?.[f])||0)?y:x;
    if(B.profile)out.profile=(Number(B.profile.at)||0)>(Number(A.profile?.at)||0)||!A.profile?B.profile:A.profile;
    if(B.xp!==undefined)out.xp=mx(A.xp,B.xp);
    if(B.days)out.days=[...new Set([...(A.days||[]),...B.days])].sort().slice(-400);
    if(B.level)out.level=obj(A.level,B.level,mx);
    if(B.solved)out.solved=obj(A.solved,B.solved,x=>x);
    if(B.wrong)out.wrong=obj(A.wrong,B.wrong,mx);
    if(B.recent)out.recent=obj(A.recent,B.recent,mx);
    if(B.skills)out.skills=obj(A.skills,B.skills,byAt('last_at'));
    if(B.review)out.review=obj(A.review,B.review,byAt('at'));
    if(B.later)out.later=obj(A.later,B.later,byAt('at'));
    if(B.bank)out.bank={done:obj(A.bank?.done,B.bank.done,mx),stars:obj(A.bank?.stars,B.bank.stars,(x,y)=>y??x)};
    if(B.contest)out.contest={done:obj(A.contest?.done,B.contest.done,mx)};
    if(B.goalDay)out.goalDay=!A.goalDay||B.goalDay.d>A.goalDay.d?B.goalDay:A.goalDay.d===B.goalDay.d?{d:A.goalDay.d,n:mx(A.goalDay.n,B.goalDay.n)}:A.goalDay;
    if(B.diagAt!==undefined)out.diagAt=mx(A.diagAt,B.diagAt);
    if(B.graded)out.graded=obj(A.graded,B.graded,byAt('at'));
    if(B.gradedHist)out.gradedHist={...(A.gradedHist||{}),...B.gradedHist};
    if(B.studyLevel&&!A.studyLevel)out.studyLevel=B.studyLevel;
    if(B.streakCfg){const seen=new Set(),list=[];for(const p of [...pausesOf(A.streakCfg),...pausesOf(B.streakCfg)]){const k=p.from+p.to;if(!seen.has(k)){seen.add(k);list.push(p);}}out.streakCfg={pauses:list.sort((x,y)=>x.from<y.from?-1:1).slice(-12)};}
    if(B.intro)out.intro=obj(A.intro,B.intro,mx);
    if(B.dailyR)out.dailyR=obj(A.dailyR,B.dailyR,(x,y)=>(Number(y?.n)||0)>(Number(x?.n)||0)?y:x);
    if(B.dailyPrefs)out.dailyPrefs=newerPrefs(A.dailyPrefs,B.dailyPrefs);
    return out;
  }
  /* ── streak: a day missed does not end it once a week (the week's freeze, used by itself and back each Monday), and
     an exam-time pause holds it for up to 14 days. Nothing is spent on mistakes: there are no hearts or energy.
     cfg: {pauses:[{from,to}]}. The freeze is worked out from the days, so it needs no storage. ── */
  const PAUSE_DAYS=14,PAUSE_GAP=7;
  const weekOf=day=>{const [y,m,d]=day.split('-').map(Number),dow=new Date(Date.UTC(y,m-1,d)).getUTCDay();return addDays(day,-((dow+6)%7));};
  const pauseOk=p=>isObj(p)&&typeof p.from==='string'&&typeof p.to==='string'&&DAY_RE.test(p.from)&&DAY_RE.test(p.to)&&p.from<=p.to&&p.to<=addDays(p.from,PAUSE_DAYS-1);
  const pausesOf=cfg=>(Array.isArray(cfg?.pauses)?cfg.pauses:[]).filter(pauseOk);
  function activePause(cfg,day){return pausesOf(cfg).find(p=>p.from<=day&&day<=p.to)||null;}
  function streakInfo(days,cfg,day){
    const set=new Set((days||[]).filter(x=>typeof x==='string')),pauses=pausesOf(cfg);
    const paused=d=>pauses.some(p=>p.from<=d&&d<=p.to);
    let d=set.has(day)?day:addDays(day,-1),n=0,pending=[];const used=[],weeks=new Set();
    for(let i=0;i<1000;i++,d=addDays(d,-1)){
      if(set.has(d)){n++;used.push(...pending);pending=[];continue;}
      if(paused(d))continue;
      const w=weekOf(d);if(weeks.has(w))break;
      weeks.add(w);pending.push(d);
    }
    const week=weekOf(day),pause=activePause(cfg,day);
    return{n,frozen:used.sort(),freezeLeft:!used.some(x=>weekOf(x)===week),pause,canPause:!pause&&pauseAllowed(cfg,day)};
  }
  /* a new pause needs PAUSE_GAP days since the last one ended, so pauses cannot be chained */
  const pauseAllowed=(cfg,day)=>!pausesOf(cfg).some(p=>p.to>=addDays(day,-PAUSE_GAP));
  function pauseStart(cfg,day){
    if(!pauseAllowed(cfg,day))return null;
    return{...(cfg||{}),pauses:[...pausesOf(cfg),{from:day,to:addDays(day,PAUSE_DAYS-1)}].slice(-12)};
  }
  function pauseStop(cfg,day){
    const list=pausesOf(cfg).map(p=>p.from<=day&&day<=p.to?(p.from===day?null:{from:p.from,to:addDays(day,-1)}):p).filter(Boolean);
    return{...(cfg||{}),pauses:list};
  }

  /* ── drafts: the pad's strokes and the chosen pages for one problem, kept in this browser until it is graded ── */
  const DRAFT_POINTS=40000,DRAFT_KEEP=6,DRAFT_DAYS=14,DRAFT_LOCAL_BYTES=300000;
  function compactStrokes(strokes){
    const out=[];let total=0;
    for(const st of Array.isArray(strokes)?strokes:[]){
      if(!st||!Array.isArray(st.pts)||!st.pts.length)continue;
      const room=DRAFT_POINTS-total;if(room<=0)break;
      /* a stylus's pressure (0–1) rides along as a third number */
      const pts=st.pts.slice(0,room).filter(p=>Array.isArray(p)&&num(p[0])&&num(p[1])).map(p=>num(p[2])?[Math.round(p[0]),Math.round(p[1]),Math.round(Math.max(0,Math.min(1,p[2]))*100)/100]:[Math.round(p[0]),Math.round(p[1])]);
      if(!pts.length)continue;
      total+=pts.length;out.push({tool:st.tool==='eraser'?'eraser':'pen',w:Math.max(1,Math.min(60,Number(st.w)||4)),pts});
    }
    return out;
  }
  function draftOf(id,o,at){
    const d={id:String(id||'').slice(0,120),at:num(at)?at:Math.floor(Date.now()/1000),pages:(o?.pages||[]).filter(pageOk).slice(0,MAX_PAGES),strokes:compactStrokes(o?.strokes)};
    if(isObj(o?.meta))d.meta=o.meta;if(typeof o?.t==='string')d.t=o.t.slice(0,120);
    return d;
  }
  const draftEmpty=d=>!d||(!d.pages?.length&&!d.strokes?.length);
  const draftOk=(d,now)=>isObj(d)&&typeof d.id==='string'&&d.id.length>0&&num(d.at)&&(now==null||now-d.at<=DRAFT_DAYS*86400)&&Array.isArray(d.pages)&&d.pages.every(pageOk)&&d.pages.length<=MAX_PAGES&&
    Array.isArray(d.strokes)&&d.strokes.every(st=>isObj(st)&&Array.isArray(st.pts));
  /* which drafts to drop: anything older than DRAFT_DAYS, and all but the newest DRAFT_KEEP */
  function pruneDrafts(list,now){
    const ok=(list||[]).filter(d=>draftOk(d,now)).sort((a,b)=>b.at-a.at),keep=new Set(ok.slice(0,DRAFT_KEEP).map(d=>d.id));
    return{keep:[...keep],drop:(list||[]).map(d=>d?.id).filter(id=>typeof id==='string'&&!keep.has(id))};
  }
  /* where IndexedDB is missing: localStorage, strokes first, pages only while the whole draft stays small */
  function localDraft(d){
    const size=x=>JSON.stringify(x).length;
    if(size(d)<=DRAFT_LOCAL_BYTES)return d;
    const noPages={...d,pages:[]};if(size(noPages)<=DRAFT_LOCAL_BYTES)return noPages;
    return null;
  }

  /* ── the card before a unit's first problems: what the unit covers, its key formula, the guide chapter and the concept
     simulation where there is one ── */
  const C=(ko,en,f,sim)=>({ko,en,f,sim});
  const UNIT_CARDS={
    'mechanics/kinematics':C('위치, 속도, 가속도로 운동을 나타냅니다. 등가속도 운동과 포물선 운동이 중심입니다.','Describe motion with position, velocity and acceleration: constant acceleration and projectiles.','x=x_0+v_0t+\\tfrac12at^2,\\quad v^2=v_0^2+2a\\,\\Delta x','projectile'),
    'mechanics/newton':C('물체에 작용하는 힘을 모두 그리고, 알짜힘으로 가속도를 구합니다. 마찰과 빗면도 다룹니다.','Draw every force on a body and get its acceleration from the net force, with friction and slopes.','\\sum\\vec F=m\\vec a','pulley-cart'),
    'mechanics/energy':C('힘이 한 일과 운동 에너지, 위치 에너지의 관계를 씁니다.','Relate the work done by forces to kinetic and potential energy.','W=\\Delta K,\\quad K+U=\\text{const}'),
    'mechanics/momentum':C('충격량과 운동량, 충돌 전후의 운동량 보존을 다룹니다.','Impulse, momentum and its conservation in collisions.','\\vec J=\\Delta\\vec p,\\quad \\sum\\vec p_i=\\sum\\vec p_f','collision'),
    'mechanics/circular':C('원을 따라 도는 물체에는 중심을 향하는 알짜힘이 필요합니다.','A body moving on a circle needs a net force towards the centre.','a_c=\\frac{v^2}{r}=\\omega^2r','hemisphere'),
    'mechanics/gravitation':C('만유인력과 원궤도, 케플러 법칙, 탈출 속도를 다룹니다.','Universal gravitation, circular orbits, Kepler’s laws and escape speed.','F=\\frac{GMm}{r^2},\\quad T^2\\propto a^3'),
    'mechanics/statics':C('정지한 물체는 힘의 합과 돌림힘의 합이 모두 0입니다.','A body at rest has zero net force and zero net torque.','\\sum\\vec F=0,\\quad \\sum\\tau=0'),
    'mechanics/noninertial':C('가속하는 좌표계에서는 관성력을 더해 뉴턴 법칙을 씁니다.','In an accelerating frame, add the inertial force and use Newton’s laws.','\\vec F_{\\text{in}}=-m\\vec a_{\\text{frame}}'),
    'mechanics/rigid_body':C('관성 모멘트, 돌림힘과 각가속도, 각운동량 보존을 다룹니다.','Moment of inertia, torque and angular acceleration, conservation of angular momentum.','\\tau=I\\alpha,\\quad L=I\\omega'),
    'mechanics/fluids':C('압력, 부력, 연속 방정식과 베르누이 방정식을 다룹니다.','Pressure, buoyancy, continuity and Bernoulli’s equation.','p+\\tfrac12\\rho v^2+\\rho gh=\\text{const}'),
    'waves/shm':C('복원력이 변위에 비례하면 단진동을 합니다. 용수철과 진자가 대표입니다.','A restoring force proportional to displacement gives simple harmonic motion: springs and pendulums.','T=2\\pi\\sqrt{\\frac mk},\\quad T=2\\pi\\sqrt{\\frac Lg}','pendulum'),
    'waves/wave_motion':C('파장, 진동수, 속력의 관계와 파동 그래프 읽기를 다룹니다.','Wavelength, frequency and speed, and reading wave graphs.','v=f\\lambda'),
    'waves/sound':C('소리의 세기와 높이, 음원이나 관찰자가 움직일 때의 도플러 효과를 다룹니다.','Loudness and pitch, and the Doppler shift when the source or listener moves.','f\'=f\\,\\frac{v\\pm v_o}{v\\mp v_s}'),
    'waves/superposition':C('두 파동이 겹치는 간섭, 양 끝이 고정된 줄의 정상파와 공명을 다룹니다.','Waves adding up, standing waves on a string fixed at both ends, and resonance.','\\lambda_n=\\frac{2L}{n}'),
    'optics/refraction':C('반사 법칙, 굴절 법칙, 전반사의 임계각을 다룹니다.','The law of reflection, Snell’s law and the critical angle.','n_1\\sin\\theta_1=n_2\\sin\\theta_2'),
    'optics/lenses':C('렌즈와 거울이 만드는 상의 위치와 배율을 구합니다.','Find where lenses and mirrors form images, and how large.','\\frac1a+\\frac1b=\\frac1f,\\quad m=-\\frac ba'),
    'optics/interference':C('이중 슬릿, 얇은 막, 회절에서 밝은 무늬와 어두운 무늬의 조건을 구합니다.','Conditions for bright and dark fringes in double slits, thin films and diffraction.','d\\sin\\theta=m\\lambda'),
    'optics/polarization':C('편광판을 지난 빛의 세기와 반사로 생기는 편광을 다룹니다.','Light through polarisers, and polarisation by reflection.','I=I_0\\cos^2\\theta'),
    'em/electrostatics':C('쿨롱 법칙과 전기장, 여러 전하가 만드는 전기장의 합을 다룹니다.','Coulomb’s law, the electric field and adding the fields of several charges.','F=k\\frac{q_1q_2}{r^2},\\quad \\vec E=\\frac{\\vec F}{q}','charges'),
    'em/capacitors':C('전위와 전위차, 축전기의 전기 용량과 저장 에너지를 다룹니다.','Potential and potential difference, capacitance and stored energy.','Q=CV,\\quad U=\\tfrac12CV^2'),
    'em/dc_circuits':C('옴의 법칙, 저항의 직렬 · 병렬 연결, 소비 전력을 다룹니다.','Ohm’s law, resistors in series and parallel, and power.','V=IR,\\quad P=IV'),
    'em/magnetic_field':C('직선 전류, 원형 전류, 솔레노이드가 만드는 자기장을 다룹니다.','The magnetic field of a straight wire, a loop and a solenoid.','B=\\frac{\\mu_0I}{2\\pi r},\\quad B=\\mu_0nI'),
    'em/lorentz':C('자기장 속에서 움직이는 전하와 전류가 받는 힘을 다룹니다.','The force on moving charges and currents in a magnetic field.','\\vec F=q\\vec v\\times\\vec B,\\quad r=\\frac{mv}{qB}'),
    'em/induction':C('자기 선속이 변하면 유도 기전력이 생깁니다. 렌츠 법칙으로 방향을 정합니다.','A changing magnetic flux induces an emf; Lenz’s law gives its direction.','\\varepsilon=-\\frac{d\\Phi}{dt}'),
    'em/ac_circuits':C('교류에서 저항, 코일, 축전기의 리액턴스와 공명을 다룹니다.','Reactance of resistors, coils and capacitors in AC, and resonance.','\\omega_0=\\frac1{\\sqrt{LC}}'),
    'em/em_waves':C('전자기파의 종류와 성질, 빛의 속력을 다룹니다.','Kinds and properties of electromagnetic waves, and the speed of light.','c=f\\lambda=\\frac1{\\sqrt{\\mu_0\\varepsilon_0}}'),
    'em/magnetic_materials':C('강자성체, 상자성체, 반자성체가 자기장에 반응하는 방식을 다룹니다.','How ferromagnetic, paramagnetic and diamagnetic materials respond to a field.','\\vec B=\\mu_0(\\vec H+\\vec M)'),
    'thermal/ideal_gas':C('이상 기체의 압력, 부피, 온도 사이의 관계를 다룹니다.','How pressure, volume and temperature of an ideal gas are related.','pV=nRT'),
    'thermal/first_law':C('열, 일, 내부 에너지의 관계와 여러 열역학 과정을 다룹니다.','Heat, work and internal energy, and the common thermodynamic processes.','\\Delta U=Q-W'),
    'thermal/heat_engines':C('열기관이 한 일과 효율, 카르노 기관의 최대 효율을 다룹니다.','Work and efficiency of heat engines, and the Carnot limit.','e=\\frac{W}{Q_H}\\le 1-\\frac{T_C}{T_H}'),
    'thermal/heat_transfer':C('전도, 대류, 복사로 열이 전달되는 빠르기를 다룹니다.','How fast heat moves by conduction, convection and radiation.','P=kA\\frac{\\Delta T}{L},\\quad P=\\sigma AT^4'),
    'thermal/kinetic_theory':C('기체 분자의 운동으로 압력과 온도를 설명합니다.','Explain pressure and temperature from the motion of gas molecules.','\\tfrac12m\\overline{v^2}=\\tfrac32k_BT'),
    'modern/special_relativity':C('빛의 속력이 일정하다는 데서 시간 지연, 길이 수축, 질량-에너지 관계가 나옵니다.','From a constant speed of light: time dilation, length contraction and mass-energy.','\\Delta t=\\gamma\\Delta t_0,\\quad E=mc^2'),
    'modern/general_relativity':C('등가 원리와 중력에 의한 시간 지연, 빛의 휘어짐을 다룹니다.','The equivalence principle, gravitational time dilation and the bending of light.','\\frac{\\Delta f}{f}=\\frac{gh}{c^2}'),
    'modern/photon':C('빛은 광자로 에너지를 주고받습니다. 광전 효과가 대표입니다.','Light exchanges energy in photons, as in the photoelectric effect.','E=hf,\\quad K_{\\max}=hf-W'),
    'modern/matter_waves':C('입자도 파동처럼 행동합니다. 드브로이 파장과 불확정성 원리를 다룹니다.','Particles behave as waves: the de Broglie wavelength and the uncertainty principle.','\\lambda=\\frac hp,\\quad \\Delta x\\,\\Delta p\\ge\\frac\\hbar2'),
    'modern/atoms':C('원자의 에너지 준위와 전자가 준위를 옮길 때 나오는 빛을 다룹니다.','Atomic energy levels and the light emitted when an electron changes level.','hf=E_i-E_f'),
    'modern/nuclear':C('핵반응, 방사성 붕괴와 반감기, 질량 결손을 다룹니다.','Nuclear reactions, radioactive decay and half-life, and mass defect.','N=N_0\\left(\\tfrac12\\right)^{t/T_{1/2}}'),
    'modern/solids':C('에너지띠, 도체와 반도체, 다이오드의 원리를 다룹니다.','Energy bands, conductors and semiconductors, and how a diode works.','E_g=E_c-E_v'),
    'experiment/uncertainty':C('측정값의 불확도를 구하고 계산 결과까지 전파합니다.','Estimate the uncertainty of a measurement and carry it through a calculation.','\\frac{\\delta f}{f}=\\sqrt{\\left(\\frac{\\delta x}{x}\\right)^2+\\left(\\frac{\\delta y}{y}\\right)^2}'),
    'experiment/graphs':C('데이터를 직선이 되도록 바꿔 그리고 기울기와 절편으로 값을 구합니다.','Plot data so it falls on a line, then read values from the slope and intercept.','y=mx+b'),
    'experiment/design':C('변인을 정하고 통제해 원하는 관계를 측정하는 실험을 세웁니다.','Choose and control variables to measure the relation you want.','\\text{independent}\\to\\text{dependent},\\ \\text{others fixed}'),
    'math/vectors':C('벡터의 합과 분해, 내적과 외적을 다룹니다.','Adding and resolving vectors, dot and cross products.','\\vec a\\cdot\\vec b=ab\\cos\\theta'),
    'math/calculus':C('미분은 변화율, 적분은 쌓인 양입니다. 물리 식에 바로 씁니다.','Derivatives are rates and integrals are totals, used straight in physics.','v=\\frac{dx}{dt},\\quad x=\\int v\\,dt'),
    'math/approximation':C('차원 분석과 작은 값 근사로 답의 꼴과 크기를 빨리 구합니다.','Use dimensions and small-quantity approximations to find the form and size of an answer.','(1+x)^n\\approx1+nx'),
    'math/ode':C('물리 법칙을 미분방정식으로 세우고 지수 함수나 삼각 함수 해를 찾습니다.','Write physical laws as differential equations and solve them with exponentials or sines.','\\ddot x=-\\omega^2x\\Rightarrow x=A\\cos(\\omega t+\\varphi)')
  };
  const unitCard=unit=>UNIT_CARDS[unit]||null;
  const guideHref=unit=>'/#/learn/guide/'+String(unit||'');
  const simHref=sim=>'/#/learn/concepts?sim='+encodeURIComponent(sim);

  /* ── the placement test, adaptive (like a language app's 20-question level test): every field of the level keeps a
     rating and a spread (how unsure it still is, Glicko-1 with the problem's rating taken as known). Each next problem
     comes from the field that is least sure, near its rating; a field not reached yet starts from the mean of the
     fields measured so far (general ability carries over). It stops after DIAG_MAX problems, or once every field is
     sure enough (spread ≤ DIAG_RD_STOP) after at least DIAG_MIN. A field stays open for at most DIAG_AREA_MAX. ── */
  const DIAG_MAX=20,DIAG_MIN=8,DIAG_RD0=300,DIAG_RD_STOP=110,DIAG_AREA_MAX=6,DIAG_Q=Math.LN10/400;
  function diagInit(areas,base){
    const st={};for(const a of areas||[])st[a]={r:base,rd:DIAG_RD0,n:0};
    return{st,total:0};
  }
  function diagNextArea(d,open){
    let best=null;
    for(const [a,v] of Object.entries(d.st)){
      if(v.n>=DIAG_AREA_MAX||(open&&!open(a)))continue;
      if(!best||v.rd>d.st[best].rd+1e-9)best=a;
    }
    return best;
  }
  function diagUpdate(d,area,itemR,score,bounds){
    const v=d.st[area];if(!v)return d;
    const ir=Number.isFinite(itemR)?itemR:v.r,e=1/(1+10**((ir-v.r)/400)),sc=Math.max(0,Math.min(1,Number(score)||0));
    const inv=1/(v.rd*v.rd)+DIAG_Q*DIAG_Q*e*(1-e);
    let r=v.r+DIAG_Q/inv*(sc-e);
    if(bounds)r=Math.max(bounds[0],Math.min(bounds[1],r));
    v.r=r;v.rd=Math.max(40,1/Math.sqrt(inv));v.n++;d.total++;
    /* the fields not reached yet start from what the measured ones show */
    const seen=Object.values(d.st).filter(x=>x.n>0);
    if(seen.length){const m=seen.reduce((t,x)=>t+x.r,0)/seen.length;for(const x of Object.values(d.st))if(!x.n)x.r=m;}
    return d;
  }
  function diagDone(d,open){
    if(d.total>=DIAG_MAX)return true;
    const live=Object.entries(d.st).filter(([a,v])=>v.n<DIAG_AREA_MAX&&(!open||open(a)));
    if(!live.length)return true;
    return d.total>=DIAG_MIN&&live.every(([,v])=>v.rd<=DIAG_RD_STOP);
  }

  /* ── the account's state and this browser's, merged so neither loses progress (the server's practice-progress.js
     mergeState is the same rule). Used on every sign-in, including the first one, when the account is still empty ── */
  function accountMerge(a,b){
    const A=a||{},B=b||{},obj=(x,y,f)=>{const o={...(x||{})};for(const[k,v]of Object.entries(y||{}))o[k]=own(o,k)?f(o[k],v):v;return o;},mx=(x,y)=>Math.max(Number(x)||0,Number(y)||0);
    const newer=(x,y)=>(Number(y?.at)||0)>(Number(x?.at)||0)?y:x||y;
    return{profile:newer(A.profile,B.profile),xp:mx(A.xp,B.xp),days:[...new Set([...(A.days||[]),...(B.days||[])])].sort().slice(-400),level:obj(A.level,B.level,mx),solved:obj(A.solved,B.solved,x=>x),wrong:obj(A.wrong,B.wrong,mx),
      bank:{done:obj(A.bank?.done,B.bank?.done,mx),stars:obj(A.bank?.stars,B.bank?.stars,(x,y)=>y??x)},contest:{done:obj(A.contest?.done,B.contest?.done,mx)},
      /* the placement test part-way through (or its end mark): the newer one wins, so it carries over days and devices */
      ...(A.diagProg||B.diagProg?{diagProg:(Number(B.diagProg?.at)||0)>(Number(A.diagProg?.at)||0)?B.diagProg:A.diagProg||B.diagProg}:{})};
  }
  /* the account's ratings join this browser's: the one with more answers behind it wins */
  function skillsMerge(local,server){
    const out={...(local||{})};
    for(const k of Array.isArray(server)?server:[])if(k&&typeof k.unit==='string'&&(!out[k.unit]||(Number(k.n)||0)>=(Number(out[k.unit].n)||0)))out[k.unit]=k;
    return out;
  }

  /* CLASS sets (practice/class-sets.json, tools/problemset/class-sets.mjs): a class's problems in order, how many are
     solved (saved.solved, or a past paper marked solved in saved.contest.done), whether all are (the class badge), and
     what «start / continue» runs: the unsolved ones in order, or the whole class again once it is complete */
  const classIds=c=>(c&&Array.isArray(c.items)?c.items:[]).map(x=>Array.isArray(x)?x[0]:x).filter(x=>typeof x==='string'&&x);
  function classProgress(c,solved,done){
    const ids=classIds(c),ok=id=>!!(solved&&solved[id])||!!(done&&done[id]===1),left=ids.filter(id=>!ok(id));
    return{n:ids.length-left.length,total:ids.length,complete:ids.length>0&&!left.length,left};
  }
  const classRun=(c,solved,done)=>{const p=classProgress(c,solved,done);return p.complete?classIds(c):p.left;};
  const classesEarned=(sets,solved,done)=>(Array.isArray(sets?.classes)?sets.classes:[]).filter(c=>classProgress(c,solved,done).complete).map(c=>c.n);

  return{expectedP,PRIOR_MIN,PRIOR_MAX,priorOf,itemPriorStep,itemPrior,pickRating,unitAlpha,effRating,SOURCES,outcomeOf,selfMarked,hintShrink,levelMove,UNIT_K,unitMove,dailyApplyS,DIFF_P,targetRating,diffBand,probLabel,
    PREF_LEVELS,PREF_FORMATS,PREF_DIFFS,PREF_LANGS,MIX_MAX,DEFAULT_MIX,mixTotal,cleanDailyPrefs,newerPrefs,sourceKey,srcLang,hash32,seedRand,dailyPlan,
    LIST_KNOTS,listRating,listDelta,shownRating,LEVEL_STEPS,LEVEL_START,DAILY_K_FIRST,DAILY_K,DAILY_FIRST_N,DAILY_RESULTS,dailyBounds,dailyStart,dailyStartOld,dailyStartsOld,dailyK,dailyUpdate,dailyApply,dailyLabel,dailyPick,HINT_STEP,HINT_FLOOR,hintMult,firstStep,hintList,deviceKind,SUBMIT_OPTIONS,submitOptions,SUBMIT_STATES,submitStart,submitNext,submitCan,submitLabel,ANN_KINDS,gradeView,mathRanges,markSegments,HANDOFF_RE,handoffLink,
    PAUSE_DAYS,PAUSE_GAP,weekOf,activePause,streakInfo,pauseAllowed,pauseStart,pauseStop,
    DRAFT_POINTS,DRAFT_KEEP,DRAFT_DAYS,DRAFT_LOCAL_BYTES,compactStrokes,draftOf,draftEmpty,draftOk,pruneDrafts,localDraft,
    UNIT_CARDS,unitCard,guideHref,simHref,accountMerge,skillsMerge,DIAG_MAX,DIAG_MIN,DIAG_RD0,DIAG_RD_STOP,DIAG_AREA_MAX,diagInit,diagNextArea,diagUpdate,diagDone,
    STUDY_LEVELS,levelInfo,levelFor,migrateLevel,inLevel,defaultLevel,BANDS,BAND_MULT,bandOf,baseXp,gradedXp,gradedGain,moveOn,UNIT_WINDOW,UNIT_UP,pushGraded,PAGE_SIDE,PAGE_BYTES,MAX_PAGES,fitSize,dataUrlBytes,ENCODE_STEPS,pageOk,gradeItem,REVIEW_DAYS,addDays,reviewUpdate,dueIds,PACE,paceFor,classIds,classProgress,classRun,classesEarned,blendPace,paceByRating,longWhole,LONG_CONTESTS,KEEP_CONTESTS,clock,DAILY_KEY,dailyComposite,dailyFieldR,dailyApplyArea,matchSet,buildSet,APP,VERSION,FIELDS,exportOf,validateBackup,mergeBackup,meetLinkOf};
});
