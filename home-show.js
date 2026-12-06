/* The home page's showcase: what the site does, each with a small looping drawing
   (the same kind of moving picture as the Olympiad home's experiment); the achievements, game-style, read from this device's practice record and from playing with
   Haneul; and the people who make HaslaLab with their medals. index.html places these on the home page and calls
   mount() after the first paint, which starts the drawings and counts the numbers up only while they are on screen.
   Nothing is invented: every number and every achievement comes from the site's data or this device's record. */
(function(root){
  'use strict';
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const tx=(lang,ko,en)=>lang==='en'?en:ko;
  const nf=n=>Number(n||0).toLocaleString('en-US');

  /* ── the features, each a small scene drawn in SVG and moved by CSS (site-design.css, .hs-*) ── */
  const SCENES={
    practice:`<rect class="hs-card" x="22" y="12" width="116" height="76" rx="9"/><rect class="hs-ln" x="34" y="24" width="70" height="6" rx="3"/><rect class="hs-ln" x="34" y="36" width="52" height="6" rx="3"/>
      <rect class="hs-field" x="34" y="54" width="60" height="20" rx="5"/><text class="hs-ans" x="42" y="68">9.8</text><rect class="hs-caret" x="66" y="58" width="1.6" height="12"/>
      <circle class="hs-ok" cx="114" cy="64" r="11"/><path class="hs-tick" d="M108 64l4 4 8-8"/><text class="hs-xp" x="104" y="44">+12 XP</text>`,
    ai:`<rect class="hs-paper" x="40" y="8" width="80" height="86" rx="6"/><path class="hs-ink i1" d="M50 26c6-4 12 4 18 0s12-4 18 0 10 3 14 0"/><path class="hs-ink i2" d="M50 42c5-3 10 3 16 0s10-4 16 0 9 2 14 0"/>
      <path class="hs-ink i3" d="M50 58c6-4 10 4 16 0s11-3 18 0"/><rect class="hs-scan" x="36" y="10" width="88" height="3" rx="1.5"/><g class="hs-score"><rect x="86" y="68" width="30" height="18" rx="9"/><text x="101" y="81">8/10</text></g>`,
    archive:`<g class="hs-pp p3"><rect x="52" y="14" width="64" height="78" rx="5"/></g><g class="hs-pp p2"><rect x="46" y="12" width="64" height="78" rx="5"/></g>
      <g class="hs-pp p1"><rect x="40" y="10" width="64" height="78" rx="5"/><rect class="hs-ln" x="50" y="22" width="40" height="5" rx="2.5"/><rect class="hs-ln" x="50" y="32" width="30" height="5" rx="2.5"/><text class="hs-yr" x="50" y="78">IPhO</text></g>`,
    sims:`<line class="hs-rail" x1="20" y1="14" x2="70" y2="14"/><g class="hs-pend"><line x1="45" y1="14" x2="45" y2="66"/><circle cx="45" cy="70" r="7"/></g>
      <path class="hs-traj" d="M88 86Q112 6 140 86"/><g class="hs-px"><g class="hs-py"><circle cx="88" cy="86" r="5"/></g></g><line class="hs-ground" x1="82" y1="91" x2="146" y2="91"/>`,
    workshop:`<rect class="hs-paper" x="46" y="10" width="68" height="84" rx="6"/><rect class="hs-blk b1" x="54" y="20" width="52" height="16" rx="4"/><rect class="hs-blk b2" x="54" y="42" width="52" height="16" rx="4"/>
      <rect class="hs-blk b3" x="54" y="64" width="52" height="16" rx="4"/>`,
    community:`<g class="hs-bub u1"><rect x="18" y="16" width="70" height="22" rx="11"/><circle cx="34" cy="27" r="2.4"/><circle cx="44" cy="27" r="2.4"/><circle cx="54" cy="27" r="2.4"/></g>
      <g class="hs-bub u2"><rect x="70" y="44" width="72" height="22" rx="11"/><rect class="hs-ln w" x="80" y="52" width="44" height="6" rx="3"/></g>
      <g class="hs-bub u3"><rect x="24" y="72" width="58" height="20" rx="10"/><text x="38" y="86">👍 12</text></g>`
  };
  function featuresHtml(lang){
    const F=[['practice','#/learn/practice',tx(lang,'바로 채점되는 연습','Practice, graded at once'),tx(lang,'답을 내면 그 자리에서 채점하고 XP가 쌓입니다. 틀린 문제는 복습으로 돌아옵니다.','Each answer is graded on the spot and earns XP; misses come back for review.')],
      ['ai','#/lab',tx(lang,'손풀이 AI 채점','AI grading of handwritten work'),tx(lang,'풀이 사진을 올리면 점수와 고칠 습관을 알려 줍니다.','Upload a photo of your working for a score and what to fix.')],
      ['archive','#/archive/contests',tx(lang,'올림피아드 기출','Olympiad archive'),tx(lang,'IPhO, APhO부터 국내 대회까지 문제와 해설을 대회·연도별로.','From IPhO and APhO to national rounds, by competition and year.')],
      ['sims','#/learn/lab',tx(lang,'시뮬레이션과 가상 실험','Simulations and virtual labs'),tx(lang,'진자와 포물선부터 올림피아드 실험 장비까지 화면에서 직접 움직여 봅니다.','From pendulums to olympiad apparatus, on screen, by your hand.')],
      ['workshop','#/workshop',tx(lang,'시험지 만들기','Make a paper'),tx(lang,'선생님은 문제를 골라 시험지와 학급 과제를 만듭니다.','Teachers pick problems into papers and class assignments.')],
      ['community','#/community',tx(lang,'함께 푸는 커뮤니티','Solve together'),tx(lang,'막힌 풀이를 묻고, 좋은 풀이를 나눕니다.','Ask where you are stuck; share a good solution.')]];
    return `<ul class="hs-feats">${F.map(([k,href,t,l])=>`<li><a class="hs-feat" href="${href}"><svg class="hs-scene hs-${k}" viewBox="0 0 160 100" aria-hidden="true">${SCENES[k]}</svg><b>${esc(t)}</b><span>${esc(l)}</span></a></li>`).join('')}</ul>`;
  }

  /* ── achievements: from this device's practice record (practice.js) and from Haneul (haneul.js) ── */
  const ICON={first:'<path d="M5 12l4 4 10-10"/>',solve:'<path d="M4 19h16M7 16V9M12 16V5M17 16v-4"/>',fire:'<path d="M12 3c1 3 4 5 4 9a4 4 0 0 1-8 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 0-8z"/>',
    xp:'<path d="M13 3L5 13h6l-1 8 8-10h-6l1-8z"/>',units:'<path d="M4 5h7v7H4zM13 5h7v7h-7zM4 14h7v6H4zM13 14h7v6h-7z"/>',contest:'<path d="M8 4h8v4a4 4 0 0 1-8 0V4zM12 12v4M8 20h8M6 4H4v2a3 3 0 0 0 3 3M18 4h2v2a3 3 0 0 1-3 3"/>',
    goal:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r=".8"/>',pet:'<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
    throw:'<path d="M4 18c4-10 10-13 16-12M16 3l4 3-3 4"/>',dizzy:'<path d="M12 12m-1 0a1 1 0 1 1 2 0a3 3 0 1 1-6 0a5 5 0 1 1 10 0a7 7 0 1 1-14 0"/>',lock:'<rect x="6" y="11" width="12" height="9" rx="2"/><path d="M9 11V8a3 3 0 0 1 6 0v3"/>'};
  function record(){
    const read=k=>{try{return JSON.parse(localStorage.getItem(k)||'null');}catch(e){return null;}};
    const p=read('hlPractice')||{},h=read('hlHaneulAch')||{};
    const today=(()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');})();
    const st=root.HL_PROFILE?.streaks?root.HL_PROFILE.streaks(Array.isArray(p.days)?p.days:[],p.streakCfg||null,today):{best:0};
    const solved=p.solved&&typeof p.solved==='object'?p.solved:{};
    const contest=p.contest?.done?Object.values(p.contest.done).filter(v=>v===1).length:0;
    return{solved:Object.keys(solved).length,units:new Set(Object.values(solved)).size,best:st.best||0,xp:p.xp|0,contest,goal:p.goalDay&&(p.goalDay.n|0)>=(p.profile?.daily||p.dailyGoal||10)?1:0,
      pet:h.pet?1:0,throw:h.throw?1:0,dizzy:h.dizzy?1:0};
  }
  function achievements(lang,r){
    const A=[['first','first',r.solved,1,tx(lang,'첫 정답','First right answer'),tx(lang,'연습에서 처음으로 맞히기','Get one right in Practice')],
      ['solve10','solve',r.solved,10,tx(lang,'열 문제','Ten down'),tx(lang,'10문제 맞히기','10 problems right')],
      ['solve100','solve',r.solved,100,tx(lang,'백 문제','A hundred'),tx(lang,'100문제 맞히기','100 problems right')],
      ['streak3','fire',r.best,3,tx(lang,'사흘 연속','Three in a row'),tx(lang,'3일 연속 풀기','Practise 3 days running')],
      ['streak7','fire',r.best,7,tx(lang,'일주일 연속','A full week'),tx(lang,'7일 연속 풀기','Practise 7 days running')],
      ['goal','goal',r.goal,1,tx(lang,'오늘 목표','Daily goal'),tx(lang,'하루 목표 채우기','Meet a daily goal')],
      ['xp','xp',r.xp,1000,tx(lang,'1,000 XP','1,000 XP'),tx(lang,'XP 1,000 모으기','Earn 1,000 XP')],
      ['units','units',r.units,5,tx(lang,'두루두루','All-rounder'),tx(lang,'서로 다른 5개 단원에서 맞히기','Get problems right in 5 units')],
      ['contest','contest',r.contest,10,tx(lang,'기출 도전','Past-paper run'),tx(lang,'대회 기출 10문제 풀기','Solve 10 competition problems')],
      ['pet','pet',r.pet,1,tx(lang,'쓰담쓰담','Head pats'),tx(lang,'하늘이 머리 쓰다듬기','Pet Haneul’s head'),true],
      ['throw','throw',r.throw,1,tx(lang,'날아라 하늘이','Fly, Haneul'),tx(lang,'하늘이를 꾹 눌러 던지기','Hold Haneul and throw it'),true],
      ['dizzy','dizzy',r.dizzy,1,tx(lang,'빙글빙글','Round and round'),tx(lang,'하늘이를 어지럽게 하기','Make Haneul dizzy'),true]];
    return A.map(([id,icon,have,need,title,how,secret])=>({id,icon,have:Math.min(have,need),need,done:have>=need,title,how,secret:!!secret}));
  }
  function achievementsHtml(lang,opts={}){
    const list=achievements(lang,record()),got=list.filter(a=>a.done).length,show=opts.compact?list.filter(a=>a.done||!a.secret).slice(0,8):list;
    return `<div class="hs-ach-top"><span class="hs-ach-count"><b>${got}</b> / ${list.length}</span><span class="hs-ach-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${list.length}" aria-valuenow="${got}" aria-label="${esc(tx(lang,'달성한 업적','Achievements earned'))}"><i style="width:${(got/list.length*100).toFixed(1)}%"></i></span></div>
      <ul class="hs-achs">${show.map(a=>{const hidden=a.secret&&!a.done;return `<li class="hs-ach${a.done?' done':''}${hidden?' secret':''}" data-ach="${a.id}">
        <span class="hs-medal" aria-hidden="true"><svg viewBox="0 0 24 24">${ICON[a.done||!hidden?a.icon:'lock']}</svg></span>
        <span class="hs-ach-t"><b>${esc(hidden?tx(lang,'숨은 업적','Hidden'):a.title)}</b><small>${esc(hidden?tx(lang,'하늘이와 놀아 보세요','Play with Haneul'):a.how)}</small>
        ${a.done||hidden?'':`<span class="hs-prog"><i style="width:${(a.have/a.need*100).toFixed(1)}%"></i></span><small class="hs-n">${nf(a.have)} / ${nf(a.need)}</small>`}</span>
        <span class="hs-sr">${esc(a.done?tx(lang,'달성','Earned'):tx(lang,'미달성','Not yet'))}</span></li>`;}).join('')}</ul>`;
  }

  /* ── the people: name, role, and medals as coins ── */
  function peopleHtml(lang,people){
    return `<ul class="hs-people">${people.map(p=>`<li class="hs-person"><span class="hs-av">${p.photo?`<img src="${esc(p.photo)}" alt="" loading="lazy" decoding="async">`:''}</span>
      <div class="hs-who"><b>${esc(p.name)}</b><span>${esc(p.role||'')}</span>${p.line?`<small>${esc(p.line)}</small>`:''}</div>
      ${(p.creds||[]).length?`<ul class="hs-medals">${p.creds.map(c=>`<li class="hs-coin ${esc(c.medal||'')}" title="${esc(c.sub||'')}"><span class="hs-disc" aria-hidden="true"></span><b>${esc(c.n)}</b><small>${esc(c.y)} · ${esc(c.label||'')}</small></li>`).join('')}</ul>`:''}</li>`).join('')}</ul>`;
  }

  /* ── after the first paint: count the numbers up and run the drawings only while on screen ── */
  function mount(box){
    if(!box)return;const still=(()=>{try{return matchMedia('(prefers-reduced-motion: reduce)').matches;}catch(e){return false;}})();
    const targets=[...box.querySelectorAll('[data-count],.hs-feat,.hs-ach.done,.hs-coin')];
    const count=el=>{const end=Number(el.dataset.count)||0;if(still||!end){el.textContent=nf(end);return;}const t0=performance.now(),dur=1100;
      const step=now=>{const k=Math.min(1,(now-t0)/dur),e=1-Math.pow(1-k,3);el.textContent=nf(Math.round(end*e));if(k<1)requestAnimationFrame(step);};requestAnimationFrame(step);};
    if(!('IntersectionObserver' in root)){targets.forEach(el=>{el.classList.add('on','seen');if(el.dataset.count)count(el);});return;}
    const io=new IntersectionObserver(es=>{for(const e of es){const el=e.target;el.classList.toggle('on',e.isIntersecting);if(e.isIntersecting)el.classList.add('seen');
      if(e.isIntersecting&&el.dataset.count&&!el.dataset.counted){el.dataset.counted='1';count(el);}}},{threshold:0.25});
    targets.forEach(el=>io.observe(el));
  }
  root.HL_HOME_SHOW={featuresHtml,achievementsHtml,achievements,record,peopleHtml,mount};
  if(typeof module==='object'&&module.exports)module.exports=root.HL_HOME_SHOW;
})(typeof window!=='undefined'?window:globalThis);
