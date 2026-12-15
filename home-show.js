/* The home page's showcase: what the site does, one feature at a time on a single stage (the list on the left picks
   which drawing plays on the right); the achievements, read from this device's practice record and from playing with
   Haneul; and the people who make HaslaLab with their medals. index.html places these on the home page and calls
   mount() after the first paint, which wires the stage and runs the drawing only while it is on screen.
   Nothing is invented: every achievement is counted from this device's record, and the people are the site's own. */
(function(root){
  'use strict';
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const tx=(lang,ko,en)=>lang==='en'?en:ko;
  const nf=n=>Number(n||0).toLocaleString('en-US');

  /* ── the features: each a small drawing in SVG moved by CSS (site-design.css, .hs-*) ── */
  const SCENES={
    practice:`<rect class="hs-card" x="22" y="12" width="116" height="76" rx="6"/><rect class="hs-ln" x="34" y="24" width="70" height="5" rx="2"/><rect class="hs-ln" x="34" y="35" width="52" height="5" rx="2"/>
      <rect class="hs-field" x="34" y="54" width="60" height="20" rx="3"/><text class="hs-ans" x="42" y="68">9.8</text><rect class="hs-caret" x="66" y="58" width="1.6" height="12"/>
      <circle class="hs-ok" cx="114" cy="64" r="11"/><path class="hs-tick" d="M108 64l4 4 8-8"/><text class="hs-xp" x="104" y="44">+12 XP</text>`,
    ai:`<rect class="hs-paper" x="40" y="8" width="80" height="86" rx="3"/><path class="hs-ink i1" d="M50 26c6-4 12 4 18 0s12-4 18 0 10 3 14 0"/><path class="hs-ink i2" d="M50 42c5-3 10 3 16 0s10-4 16 0 9 2 14 0"/>
      <path class="hs-ink i3" d="M50 58c6-4 10 4 16 0s11-3 18 0"/><rect class="hs-scan" x="36" y="10" width="88" height="2"/><g class="hs-score"><rect x="86" y="68" width="30" height="18" rx="3"/><text x="101" y="81">8/10</text></g>`,
    archive:`<g class="hs-pp p3"><rect x="52" y="14" width="64" height="78" rx="3"/></g><g class="hs-pp p2"><rect x="46" y="12" width="64" height="78" rx="3"/></g>
      <g class="hs-pp p1"><rect x="40" y="10" width="64" height="78" rx="3"/><rect class="hs-ln" x="50" y="22" width="40" height="4" rx="2"/><rect class="hs-ln" x="50" y="31" width="30" height="4" rx="2"/><text class="hs-yr" x="50" y="78">IPhO</text></g>`,
    sims:`<line class="hs-rail" x1="20" y1="14" x2="70" y2="14"/><g class="hs-pend"><line x1="45" y1="14" x2="45" y2="66"/><circle cx="45" cy="70" r="7"/></g>
      <path class="hs-traj" d="M88 86Q112 6 140 86"/><g class="hs-px"><g class="hs-py"><circle cx="88" cy="86" r="5"/></g></g><line class="hs-ground" x1="82" y1="91" x2="146" y2="91"/>`,
    workshop:`<rect class="hs-paper" x="46" y="10" width="68" height="84" rx="3"/><rect class="hs-blk b1" x="54" y="20" width="52" height="16" rx="2"/><rect class="hs-blk b2" x="54" y="42" width="52" height="16" rx="2"/>
      <rect class="hs-blk b3" x="54" y="64" width="52" height="16" rx="2"/>`,
    community:`<g class="hs-bub u1"><rect x="18" y="16" width="70" height="22" rx="4"/><circle cx="34" cy="27" r="2.4"/><circle cx="44" cy="27" r="2.4"/><circle cx="54" cy="27" r="2.4"/></g>
      <g class="hs-bub u2"><rect x="70" y="44" width="72" height="22" rx="4"/><rect class="hs-ln w" x="80" y="52" width="44" height="5" rx="2"/></g>
      <g class="hs-bub u3"><rect x="24" y="72" width="58" height="20" rx="4"/><text x="34" y="86">+12</text></g>`
  };
  const FEATS=lang=>[['practice','#/learn/practice',tx(lang,'바로 채점되는 연습','Practice, graded at once'),tx(lang,'답을 내면 그 자리에서 채점하고 XP가 쌓입니다. 틀린 문제는 복습으로 돌아옵니다.','Each answer is graded on the spot and earns XP; misses come back for review.')],
    ['ai','#/lab',tx(lang,'손풀이 AI 채점','AI grading of handwritten work'),tx(lang,'풀이 사진을 올리면 점수와 고칠 습관을 알려 줍니다.','Upload a photo of your working for a score and what to fix.')],
    ['archive','#/archive/contests',tx(lang,'올림피아드 기출','Olympiad archive'),tx(lang,'IPhO, APhO부터 국내 대회까지 문제와 해설을 대회·연도별로.','From IPhO and APhO to national rounds, by competition and year.')],
    ['sims','#/learn/lab',tx(lang,'시뮬레이션과 가상 실험','Simulations and virtual labs'),tx(lang,'진자와 포물선부터 올림피아드 실험 장비까지 화면에서 직접 움직여 봅니다.','From pendulums to olympiad apparatus, on screen, by your hand.')],
    ['workshop','#/workshop',tx(lang,'시험지 만들기','Make a paper'),tx(lang,'선생님은 문제를 골라 시험지와 학급 과제를 만듭니다.','Teachers pick problems into papers and class assignments.')],
    ['community','#/community',tx(lang,'함께 푸는 커뮤니티','Solve together'),tx(lang,'막힌 풀이를 묻고, 좋은 풀이를 나눕니다.','Ask where you are stuck; share a good solution.')]];
  /* one stage: the list names the six, the stage plays the chosen one; without script the first is shown */
  function featuresHtml(lang){
    const F=FEATS(lang);
    return `<div class="hs-show" data-hs-show>
      <div class="hs-list" role="tablist" aria-orientation="vertical">${F.map(([k,,t,l],i)=>`<button type="button" role="tab" id="hsTab-${k}" aria-controls="hsPane-${k}" aria-selected="${i===0}" tabindex="${i===0?0:-1}"><b>${esc(t)}</b><span>${esc(l)}</span></button>`).join('')}</div>
      <div class="hs-stage">${F.map(([k,href,t],i)=>`<div class="hs-pane" role="tabpanel" id="hsPane-${k}" aria-labelledby="hsTab-${k}"${i?' hidden':''}><svg class="hs-scene hs-${k}" viewBox="0 0 160 100" aria-hidden="true">${SCENES[k]}</svg><a class="hs-open" href="${href}">${esc(t)} ${tx(lang,'열기','open')} →</a></div>`).join('')}</div>
    </div>`;
  }

  /* ── achievements ──
     Graded by how hard they are: common, rare, epic, legendary (the colour of the seal). Counted from this device's
     practice record (practice.js: solved {id: unit}, days, xp, goalDay, contest.done) and from what has been done with
     Haneul (haneul.js: hlHaneulAch). The Haneul ones keep their requirement to themselves until earned. */
  const ICON={flask:'<path d="M9 3h6M10 3v6L4.5 18.5A2 2 0 0 0 6.2 21h11.6a2 2 0 0 0 1.7-2.5L14 9V3"/><path d="M7 15h10"/>',
    cap:'<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3 2 9 2 12 0v-5"/>',
    incline:'<path d="M3 20h18L3 8z"/><circle cx="10" cy="11" r="2"/>',bolt:'<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',thermo:'<path d="M14 14.8V4a2 2 0 0 0-4 0v10.8a4 4 0 1 0 4 0z"/>',
    wave:'<path d="M2 12c2.5-5 5-5 7.5 0s5 5 7.5 0 3.5-3 5-2"/>',lens:'<path d="M12 3c3 3 3 15 0 18c-3-3-3-15 0-18z"/><path d="M2 12h20"/>',atom:'<circle cx="12" cy="12" r="1.5"/><ellipse cx="12" cy="12" rx="10" ry="4"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(120 12 12)"/>',
    ruler:'<path d="M3 17L17 3l4 4L7 21z"/><path d="M7 13l2 2M10 10l2 2M13 7l2 2"/>',compass:'<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
    flame:'<path d="M12 3c1 3 4 5 4 9a4 4 0 0 1-8 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 0-8z"/>',target:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r=".8"/>',
    joule:'<path d="M5 21h14M12 17V3M8 7l4-4 4 4"/>',scroll:'<path d="M6 3h11a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M9 8h7M9 12h7M9 16h4"/>',
    cup:'<path d="M8 4h8v4a4 4 0 0 1-8 0V4zM12 12v4M8 20h8M6 4H4v2a3 3 0 0 0 3 3M18 4h2v2a3 3 0 0 1-3 3"/>',flag:'<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
    globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',hand:'<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
    throw:'<path d="M4 18c4-10 10-13 16-12M16 3l4 3-3 4"/>',spiral:'<path d="M12 12m-1 0a1 1 0 1 1 2 0a3 3 0 1 1-6 0a5 5 0 1 1 10 0a7 7 0 1 1-14 0"/>',
    bulb:'<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>',chat:'<path d="M4 5h16v11H9l-5 4z"/><path d="M8 10h8"/>',
    users:'<circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M3 20c.6-3.5 3-5.5 6-5.5s5.4 2 6 5.5M15 15c.6-.4 1.3-.6 2-.6 2.2 0 3.7 1.7 4 4.6"/>',
    apple:'<path d="M12 7c-4-2-8 1-7 6s4 8 7 6c3 2 6-1 7-6s-3-8-7-6z"/><path d="M12 7c0-2 1-3.5 3-4"/>',rocket:'<path d="M12 3c4 2 6 6 5 11l-5 4-5-4c-1-5 1-9 5-11z"/><circle cx="12" cy="10" r="2"/><path d="M8 17l-3 4M16 17l3 4"/>',
    cat:'<path d="M5 20V9l3-5 2 4h4l2-4 3 5v11z"/><circle cx="9.5" cy="13" r="1"/><circle cx="14.5" cy="13" r="1"/>',fast:'<path d="M3 12h7M5 8h6M5 16h6"/><circle cx="16" cy="12" r="5"/><path d="M16 9v3l2 1.5"/>',
    chip:'<rect x="7" y="7" width="10" height="10" rx="1.5"/><path d="M9 3v4M15 3v4M9 17v4M15 17v4M3 9h4M3 15h4M17 9h4M17 15h4"/>',stone:'<path d="M6 3h12l2 18H4z"/><path d="M8 8h8M8 12h8M8 16h5"/>',
    books:'<path d="M4 4h4v16H4zM10 4h4v16h-4zM16 5l3.5-1 2.5 15.5-3.5 1z"/>',leap:'<path d="M3 20c5 0 6-13 12-13"/><path d="M12 4l4 3-3 4"/><path d="M15 20h6"/>',
    crown:'<path d="M3 8l4 4 5-7 5 7 4-4-2 11H5z"/>',beaker:'<path d="M6 3h12M8 3v6l-4 10a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2L16 9V3"/><circle cx="10" cy="15" r="1"/><circle cx="14" cy="17" r="1"/>',
    gap:'<path d="M4 12h6M14 12h6M10 8v8M14 8v8"/>',trinity:'<circle cx="12" cy="7" r="3.5"/><circle cx="7" cy="16" r="3.5"/><circle cx="17" cy="16" r="3.5"/>',
    egg:'<path d="M12 3c4 0 7 7 7 11a7 7 0 0 1-14 0c0-4 3-11 7-11z"/>',
    grad:'<path d="M2 9l10-5 10 5-10 5z"/><path d="M18 11v6"/>',
    hidden:'<path d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M9.4 5.2A9.8 9.8 0 0 1 12 5c5 0 9 4.5 10 7a12.5 12.5 0 0 1-3 4.1M6.3 6.3C4.3 7.6 2.8 9.6 2 12c1 2.5 5 7 10 7a9.9 9.9 0 0 0 4.3-1"/>'};
  const TIER={common:['일반','Common'],rare:['희귀','Rare'],epic:['영웅','Epic'],legend:['전설','Legendary']};
  function record(){
    const read=k=>{try{return JSON.parse(localStorage.getItem(k)||'null');}catch(e){return null;}};
    const p=read('hlPractice')||{},h=read('hlHaneulAch')||{};
    const today=(()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');})();
    const st=root.HL_PROFILE?.streaks?root.HL_PROFILE.streaks(Array.isArray(p.days)?p.days:[],p.streakCfg||null,today):{best:0};
    const solved=p.solved&&typeof p.solved==='object'?p.solved:{},ids=Object.keys(solved);
    const area={};for(const u of Object.values(solved)){const a=String(u||'').split('/')[0];if(a)area[a]=(area[a]|0)+1;}
    const track=(...pre)=>ids.filter(id=>pre.some(x=>id.startsWith(x+'-'))).length;
    const done=p.contest?.done&&typeof p.contest.done==='object'?Object.keys(p.contest.done).filter(k=>p.contest.done[k]===1):[];
    const comp=key=>done.filter(id=>id.startsWith(key+'-')).length;
    return{solved:ids.length,area,best:st.best||0,xp:p.xp|0,goal:p.goalDay&&(p.goalDay.n|0)>=(p.profile?.daily||p.dailyGoal||10)?1:0,
      contest:done.length,comps:new Set(done.map(id=>id.split('-')[0])).size,physcup:comp('physcup'),eotvos:comp('eotvos'),eupho:comp('eupho'),
      ap:track('ap1','ap2','apcm','apce'),usa:track('fma','usapho'),jee:track('jeem','jeea'),
      theory:['mechanics','em','thermal','waves','optics','modern'].filter(a=>area[a]).length,
      pet:h.pet?1:0,throw:h.throw?1:0,dizzy:h.dizzy?1:0,
      ...(()=>{
        /* the newer ones: practice.js (hlAchTrack), the Haneul chat (hlAiAsk), the simulators (sim/simfull.js: hlSimTrack) and what
           the account's server counted (hlAchServer, written after /api/me/achievements) */
        const t=read('hlAchTrack')||{},sim=read('hlSimTrack')||{},srv=read('hlAchServer')||{};
        const units=Object.values(solved).map(u=>String(u||''));
        const sub=(...us)=>units.filter(u=>us.includes(u)).length;
        const hit=(...pre)=>[...ids,...done].some(id=>pre.some(x=>id.startsWith(x+'-')));
        const rating=Math.max(0,...Object.values(p.skills&&typeof p.skills==='object'?p.skills:{}).map(k=>+k?.rating||0));
        return{edison:t.edison?1:0,tachyon:t.tachyon?1:0,bestRun:t.bestRun|0,leap:t.leap?1:0,precise:t.precise?1:0,
          langs:Object.keys(t.langs||{}).length,aiAsk:(()=>{try{return +localStorage.getItem('hlAiAsk')||0;}catch(e){return 0;}})(),
          sims:Object.keys(sim.used||{}).length,extreme:Object.keys(sim.extreme||{}).length,
          rel:sub('modern/special_relativity'),quantum:sub('modern/photon','modern/atoms','modern/matter_waves'),
          rating:Math.round((()=>{const K=[[1100,800],[1300,950],[1420,1100],[1500,1350],[1600,1650],[1700,2000],[1760,2250],[1820,2550],[1880,2850],[1950,3200]];
            /* shown scale, as practice-tools.js listRating */
            if(!(rating>0))return 0;if(rating<=K[0][0])return K[0][1];for(let i=1;i<K.length;i++)if(rating<=K[i][0]){const[a,b]=K[i-1],[c,d]=K[i];return b+(rating-a)*(d-b)/(c-a);}
            const[a,b]=K[K.length-2],[c,d]=K[K.length-1];return Math.min(3500,d+(rating-c)*(d-b)/(c-a));})()),
          poly:done.filter(id=>/^(icho|ioaa|ieso|ibo|iao|ijso|imo|ioi|ilo|igeo|ioi)[-_]/.test(id)).length,
          trinity:['ipho','apho','eupho'].filter(k=>hit(k)).length,
          /* JEE is India's own exam: it counts (and is named) there only */
          ipsi:[['ap1','ap2','apcm','apce'],['fma','usapho'],...((()=>{try{return localStorage.getItem('hlCountry')==='IN';}catch(e){return false;}})()?[['jeem','jeea']]:[])].filter(g=>hit(...g)).length,
          posts:srv.posts|0,comments:srv.comments|0,server:new Set(Array.isArray(srv.earned)?srv.earned:[])};
      })(),
      country:(()=>{try{return localStorage.getItem('hlCountry')||'';}catch(e){return '';}})()};
  }
  /* [id, icon, tier, have, need, title ko, title en, how ko, how en, hidden] */
  function achievements(lang,r){
    const a=k=>r.area[k]|0;
    const A=[
      ['rank1','flask','common',r.solved,1,'학부연구생','Lab intern','연습 문제 1개 맞히기','Get 1 practice problem right'],
      ['rank2','flask','rare',r.solved,10,'석사과정','Master’s student','연습 문제 10개 맞히기','Get 10 practice problems right'],
      ['rank3','cap','epic',r.solved,100,'박사과정','PhD student','연습 문제 100개 맞히기','Get 100 practice problems right'],
      ['rank4','cap','legend',r.solved,500,'정교수','Professor','연습 문제 500개 맞히기','Get 500 practice problems right'],
      ['mech','incline','common',a('mechanics'),1,'갈릴레이의 경사면','Galileo’s incline','역학 문제 1개 맞히기','Get 1 mechanics problem right'],
      ['em','bolt','common',a('em'),1,'쿨롱','Coulomb','전자기 문제 1개 맞히기','Get 1 electromagnetism problem right'],
      ['thermal','thermo','common',a('thermal'),1,'카르노','Carnot','열역학 문제 1개 맞히기','Get 1 thermodynamics problem right'],
      ['waves','wave','common',a('waves'),1,'호이겐스','Huygens','파동 문제 1개 맞히기','Get 1 waves problem right'],
      ['optics','lens','common',a('optics'),1,'스넬','Snell','광학 문제 1개 맞히기','Get 1 optics problem right'],
      ['modern','atom','common',a('modern'),1,'플랑크','Planck','현대물리 문제 1개 맞히기','Get 1 modern physics problem right'],
      ['exp','ruler','rare',a('experiment'),1,'눈금 읽기','Reading the scale','실험 문제 1개 맞히기','Get 1 experiment problem right'],
      ['all','compass','epic',r.theory,6,'여섯 갈래','All six branches','역학·전자기·열·파동·광학·현대 모두에서 맞히기','Get a problem right in all six branches'],
      ['streak3','flame','common',r.best,3,'작심삼일 돌파','Past day three','3일 연속 풀기','Practise 3 days running'],
      ['streak7','flame','rare',r.best,7,'일주일','A full week','7일 연속 풀기','Practise 7 days running'],
      ['streak30','flame','legend',r.best,30,'한 달 관측','A month of observations','30일 연속 풀기','Practise 30 days running'],
      ['goal','target','common',r.goal,1,'오늘 할당량','Today’s quota','하루 목표 채우기','Meet a daily goal'],
      ['kj1','joule','rare',r.xp,1000,'1 킬로줄','One kilojoule','XP 1,000 모으기','Earn 1,000 XP'],
      ['kj10','joule','legend',r.xp,10000,'10 킬로줄','Ten kilojoules','XP 10,000 모으기','Earn 10,000 XP'],
      ['past1','scroll','common',r.contest,1,'첫 기출','First past paper','대회 기출 문제 1개 해결','Solve 1 competition problem'],
      ['past30','scroll','epic',r.contest,30,'기출 사냥꾼','Past-paper hunter','대회 기출 문제 30개 해결','Solve 30 competition problems'],
      ['comps3','globe','rare',r.comps,3,'세 나라 원정','Three countries','서로 다른 대회 3곳의 기출 해결','Solve problems from 3 competitions'],
      ['physcup','cup','epic',r.physcup,1,'Physics Cup','Physics Cup','Physics Cup 문제 1개 해결','Solve 1 Physics Cup problem'],
      ['eotvos','scroll','rare',r.eotvos,1,'부다페스트 1949','Budapest, 1949','Eötvös 대회 문제 1개 해결','Solve 1 Eötvös problem'],
      ['eupho','flag','rare',r.eupho,1,'유럽 원정','European tour','EuPhO 문제 1개 해결','Solve 1 EuPhO problem'],
      ['ap','flag','rare',r.ap,10,'AP 5점 준비','AP ready','AP 물리 문제 10개 맞히기','Get 10 AP Physics problems right'],
      ['usa','flag','rare',r.usa,10,'F = ma','F = ma','F=ma·USAPhO 문제 10개 맞히기','Get 10 F=ma or USAPhO problems right'],
      ['jee','flag','rare',r.jee,10,'JEE 도전','JEE run','JEE 문제 10개 맞히기','Get 10 JEE problems right'],
      /* the set from haslalab_achievements.json */
      ['edisons_lightbulb','bulb','rare',r.edison,1,'에디슨의 전구','Edison’s Lightbulb','한 문제에서 3번 이상 틀린 뒤 마침내 맞히기','Get a problem right after 3 or more wrong tries'],
      ['haneuls_buddy','chat','common',r.aiAsk,10,'하늘이의 친구','Haneul’s Buddy','AI 하늘이에게 10번 질문하기','Ask Haneul AI 10 questions'],
      ['friendly_neighborhood','users','rare',Math.min(r.posts,r.comments),5,'우리들의 친절한 이웃','Friendly Neighborhood Physicist','커뮤니티에 글 5개와 답글 5개 쓰기','Write 5 posts and 5 replies in the community'],
      ['master_mechanics_newton','apple','epic',a('mechanics'),50,'뉴턴','Newton','역학 문제 50개 맞히기','Get 50 mechanics problems right'],
      ['master_em_maxwell','bolt','epic',a('em'),50,'맥스웰','Maxwell','전자기 문제 50개 맞히기','Get 50 electromagnetism problems right'],
      ['master_thermo_boltzmann','thermo','epic',a('thermal'),50,'볼츠만','Boltzmann','열·통계 문제 50개 맞히기','Get 50 thermal and statistical problems right'],
      ['master_optics_fresnel','lens','epic',a('optics'),50,'프레넬','Fresnel','광학 문제 50개 맞히기','Get 50 optics problems right'],
      ['master_relativity_einstein','rocket','epic',r.rel,50,'아인슈타인','Einstein','상대론 문제 50개 맞히기','Get 50 relativity problems right'],
      ['master_quantum_schrodinger','cat','epic',r.quantum,50,'슈뢰딩거의 고양이','Schrödinger’s Cat','양자역학 문제 50개 맞히기','Get 50 quantum problems right'],
      ['tachyon','fast','epic',r.tachyon,1,'타키온','Tachyon','처음 보는 문제를 1분 안에 한 번에 맞히기','Get a new problem right first time within a minute'],
      ['quantum_computer','chip','rare',r.bestRun,5,'퀀텀 컴퓨터','Quantum Computer','틀리지 않고 5문제 연속 맞히기','Get 5 problems right in a row'],
      ['rosetta_stone','stone','rare',r.langs,3,'로제타 스톤','Rosetta Stone','서로 다른 언어 화면 3개에서 각각 1문제 이상 맞히기','Solve a problem in 3 different site languages'],
      ['polymath','books','epic',r.poly,5,'폴리매스','Polymath','화학·천문·지구과학 등 다른 과목 대회 문제 5개 해결','Solve 5 problems from chemistry, astronomy, earth-science and other olympiads'],
      ['giant_quantum_leap','leap','epic',r.leap,1,'자이언트 퀀텀 리프','Giant Quantum Leap','내 레이팅보다 어려운 문제를 힌트 없이 한 번에 맞히기','Solve a problem above your rating first time, without hints'],
      ['grandmaster','crown','legend',r.rating,2500,'그랜드마스터','Grandmaster','한 분야에서 레이팅 2,500 달성','Reach a rating of 2,500 in one branch'],
      ['mad_scientist','beaker','epic',r.sims,50,'매드 사이언티스트','Mad Scientist','가상 실험 시뮬레이션 50종 다뤄 보기','Work with 50 different simulators'],
      ['mind_the_gap','gap','rare',r.precise,1,'마인드 더 갭','Mind the Gap','광학·실험 측정 문제를 오차 1% 안으로 맞히기','Get an optics or lab measurement right within 1 %'],
      ['samraman_sang','trinity','legend',r.trinity,3,'삼라만상','The Holy Trinity','IPhO·APhO·EuPhO 문제를 각각 1개 이상 해결','Solve at least one IPhO, one APhO and one EuPhO problem'],
      ...(r.country==='IN'?[['ipsi_master','grad','rare',r.ipsi,3,'입시마스터','All-rounder','AP Physics·F=ma·JEE 문제를 각각 1개 이상 맞히기','Get at least one AP Physics, F=ma and JEE problem right']]
        :[['ipsi_master','grad','rare',r.ipsi,2,'입시마스터','All-rounder','AP Physics·F=ma 문제를 각각 1개 이상 맞히기','Get at least one AP Physics and one F=ma problem right']]),
      ['sandbox_easter_eggs','egg','epic',r.extreme,3,'샌드박스의 비밀','Sandbox Easter Eggs','시뮬레이터 3곳에서 변수를 끝까지 밀어 보기','Push a setting to its very limit in 3 simulators',1],
      ['pet','hand','rare',r.pet,1,'쓰담쓰담','Head pats','하늘이 머리 쓰다듬기','Pet Haneul’s head',1],
      ['throw','throw','epic',r.throw,1,'포물선 운동','Projectile motion','하늘이를 꾹 눌러 던지기','Hold Haneul and throw it',1],
      ['dizzy','spiral','epic',r.dizzy,1,'원심분리기','Centrifuge','하늘이를 어지럽게 하기','Make Haneul dizzy',1]];
    /* a country's own exam is that country's achievement: JEE only for India */
    /* the server's count wins where it has one (an account solving on another device) */
    const srv=r.server||new Set();
    return A.filter(([id])=>id!=='jee'||r.country==='IN').map(([id,icon,tier,have,need,tk,te,hk,he,hid])=>{const done=(have|0)>=need||srv.has(id);
      return {id,icon,tier,have:done?need:Math.min(have|0,need),need,done,title:tx(lang,tk,te),how:tx(lang,hk,he),hidden:!!hid};});
  }
  /* the earned ones first, then the nearest to earning (the home page shows the first eight until asked for all) */
  function achievementsHtml(lang,opts={}){
    const list=achievements(lang,record()),got=list.filter(a=>a.done).length;
    const show=[...list].sort((x,y)=>(y.done-x.done)||(y.have/y.need-x.have/x.need)).slice(0,opts.limit||list.length);
    return `<p class="hs-ach-sum"><b>${got}</b> / ${list.length} ${tx(lang,'달성','earned')}</p>
      <ul class="hs-achs">${show.map(a=>{const veiled=a.hidden&&!a.done;return `<li class="hs-ach t-${a.tier}${a.done?' done':''}" data-ach="${a.id}">
        <span class="hs-seal" aria-hidden="true"><svg viewBox="0 0 24 24">${ICON[a.icon]}</svg></span>
        <span class="hs-ach-t"><span class="hs-ach-h"><b>${esc(a.title)}</b><small class="hs-tier">${TIER[a.tier][lang==='en'?1:0]}</small></span>
          <small class="hs-how">${veiled?`<svg viewBox="0 0 24 24" aria-hidden="true">${ICON.hidden}</svg><i>${tx(lang,'조건 비공개','Requirement hidden')}</i>`:esc(a.how)}</small>
          ${a.done?`<small class="hs-got">${tx(lang,'달성','Earned')}</small>`:veiled||a.need===1?'':`<small class="hs-n">${nf(a.have)} / ${nf(a.need)}</small>`}</span></li>`;}).join('')}</ul>`;
  }

  /* ── the people: name, role, and medals ── */
  function peopleHtml(lang,people){
    return `<ul class="hs-people">${people.map(p=>`<li class="hs-person"><span class="hs-av">${p.photo?`<img src="${esc(p.photo)}" alt="" loading="lazy" decoding="async">`:''}</span>
      <div class="hs-who"><b>${esc(p.name)}</b><span>${esc(p.role||'')}</span>${p.line?`<small>${esc(p.line)}</small>`:''}</div>
      ${(p.creds||[]).length?`<ul class="hs-medals">${p.creds.map(c=>`<li class="hs-coin ${esc(c.medal||'')}" title="${esc(c.sub||'')}"><span class="hs-disc" aria-hidden="true"></span><b>${esc(c.n)}</b><small>${esc(c.y)} · ${esc(c.label||'')}</small></li>`).join('')}</ul>`:''}</li>`).join('')}</ul>`;
  }

  /* ── after the first paint: the stage (tabs and arrow keys; it moves on by itself until touched), running only on screen ── */
  function mount(box){
    if(!box)return;const show=box.querySelector('[data-hs-show]');if(!show)return;
    const tabs=[...show.querySelectorAll('[role="tab"]')],still=(()=>{try{return matchMedia('(prefers-reduced-motion: reduce)').matches;}catch(e){return false;}})();
    let at=0,timer=0,touched=false;
    const pick=(i,focus)=>{at=(i+tabs.length)%tabs.length;tabs.forEach((t,j)=>{const on=j===at;t.setAttribute('aria-selected',String(on));t.tabIndex=on?0:-1;
      const pane=show.querySelector('#'+t.getAttribute('aria-controls'));if(pane)pane.hidden=!on;});if(focus)tabs[at].focus();};
    const stop=()=>{clearInterval(timer);timer=0;},go=()=>{if(timer||touched||still)return;timer=setInterval(()=>{if(!show.isConnected)return stop();pick(at+1);},6000);};
    const keys={ArrowDown:1,ArrowRight:1,ArrowUp:-1,ArrowLeft:-1};
    tabs.forEach((t,i)=>{t.onclick=()=>{touched=true;stop();pick(i);};
      t.onkeydown=e=>{const k=e.key;if(!(k in keys)&&k!=='Home'&&k!=='End')return;e.preventDefault();touched=true;stop();
        pick(k==='Home'?0:k==='End'?tabs.length-1:at+keys[k],true);};});
    if(!('IntersectionObserver' in root)){show.classList.add('on');go();return;}
    new IntersectionObserver(es=>{for(const e of es){show.classList.toggle('on',e.isIntersecting);if(e.isIntersecting)go();else stop();}},{threshold:0.3}).observe(show);
  }
  root.HL_HOME_SHOW={featuresHtml,achievementsHtml,achievements,record,peopleHtml,mount};
  if(typeof module==='object'&&module.exports)module.exports=root.HL_HOME_SHOW;
})(typeof window!=='undefined'?window:globalThis);
