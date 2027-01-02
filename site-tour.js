/* The first-visit guide: the first time someone opens the site on a device, a few cards point at where things are, each
   with a hand-drawn arrow and a spotlight on the thing it points at. On a computer or a tablet it points at the top menu;
   on a phone at the bottom tabs (Learn, the camera, Community, Me). The last card points at Haneul. It runs once per
   device (localStorage hlTourDone, set as soon as it opens), can be skipped at any point (button, Esc or a click outside), and can be run again
   from the home page ("처음이라면 둘러보기"). Steps whose target is not on the page are left out. */
(function(){
  'use strict';
  if(typeof window==='undefined'||typeof document==='undefined'||window.HL_TOUR)return;
  const DONE='hlTourDone';
  const ko=()=>(document.documentElement.lang||'ko').startsWith('ko');
  const phone=()=>{try{return matchMedia('(max-width: 640px)').matches;}catch(e){return false;}};
  const still=()=>{try{return matchMedia('(prefers-reduced-motion: reduce)').matches;}catch(e){return false;}};
  const visible=el=>{if(!el)return false;const r=el.getBoundingClientRect(),s=getComputedStyle(el);return r.width>0&&r.height>0&&s.visibility!=='hidden'&&s.display!=='none';};
  /* the goals named here are the reader's own: JEE is India's exam, so only a reader in India sees it */
  const india=()=>{try{return localStorage.getItem('hlCountry')==='IN';}catch(e){return false;}};
  const goals=()=>ko()?(india()?'JEE·올림피아드 등':'학교 물리·AP·올림피아드 등'):(india()?'JEE, olympiad...':'school physics, AP, olympiad...');
  const T=()=>ko()?{
      next:'다음',done:'시작하기',skip:'건너뛰기',of:(i,n)=>`${i} / ${n}`,
      practice:['연습','매일 내 레벨에 맞는 문제가 나옵니다. 답을 내면 바로 채점해요.'],
      learnTab:['학습',`오늘의 문제, 처음 고른 목표(${goals()})에 맞춘 문제와 자료, 선생님의 학급 과제가 여기 모여 있어요.`],
      scan:['사진','모르는 문제를 찍으면 비슷한 문제와 풀이를 찾아 주고, 하늘이가 해설도 해 줘요.'],
      learn:['학습',`처음 고른 목표(${goals()})에 맞춘 문제와 자료, 학급, 로드맵과 개념 노트가 있어요.`],
      classes:['학급','선생님이 낸 과제와 공지를 보고, 코드로 학급에 들어가요.'],
      olympiad:['올림피아드','대회 일정과 기출, 월별 문제는 여기에 있어요.'],
      workshop:['워크샵','선생님이라면 여기서 시험지와 학급 과제를 만들 수 있어요.'],
      community:['커뮤니티','풀이를 묻고, 나누고, 함께 공부하는 곳이에요.'],
      me:['나','내 기록과 설정, 목표 바꾸기가 있어요.'],
      search:['검색','문제, 대회, 페이지를 바로 찾아요.'],
      haneul:['하늘이','막히는 문제가 있으면 하늘이를 눌러 물어보세요. 꾹 누르면 옮길 수 있고, 머리를 문지르면 좋아해요.']
    }:{
      next:'Next',done:'Get started',skip:'Skip',of:(i,n)=>`${i} / ${n}`,
      practice:['Practice','Problems at your level every day, graded the moment you answer.'],
      learnTab:['Learn',`Today's problems, problems and materials for the goal you picked (${goals()}), and your teacher's class work.`],
      scan:['Photo','Snap a problem to find similar ones with solutions, or ask Haneul to explain it.'],
      learn:['Learn',`Problems and materials for your goal (${goals()}), your classes, the roadmap and concept notes.`],
      classes:['Classes','Assignments and notices from your teacher; join a class with its code.'],
      olympiad:['Olympiad','Competition calendar, past papers and the monthly problem.'],
      workshop:['Workshop','Teachers make papers and class assignments here.'],
      community:['Community','Ask about a solution, share one, study together.'],
      me:['Me','Your record, settings, and where you change your goal.'],
      search:['Search','Find a problem, a competition or a page.'],
      haneul:['Haneul','Stuck? Tap Haneul and ask. Press and hold to move it; rub its head and it is pleased.']};
  function steps(){
    const P=phone(),tab=h=>document.querySelector(`#hlxTabs a[href="${h}"]`),top=h=>document.querySelector(`#nav a[href="${h}"]`);
    const app=!!document.querySelector('#hlxTabs a[href="#/learn/menu"]');
    const list=P&&!app?[['practice',tab('#/learn/practice')],['classes',tab('#/classes')],['olympiad',tab('#/olympiad')],['community',tab('#/community')],['me',tab('#/me')],['haneul',document.querySelector('.hn')]]
      :P?[['learnTab',tab('#/learn/menu')],['scan',document.querySelector('#hlxTabs .hlx-cam')],['community',tab('#/community')],['me',tab('#/me')],['haneul',document.querySelector('.hn')]]
      :[['practice',top('#/learn/practice')],['learn',top('#/learn')],['olympiad',top('#/olympiad')],['workshop',top('#/workshop')],['community',top('#/community')],['search',document.getElementById('hlxSearch')],['haneul',document.querySelector('.hn')]];
    return list.filter(([,el])=>visible(el));
  }

  const css=`
.tour-veil{position:fixed;inset:0;z-index:90;background:transparent}
.tour-spot{position:fixed;z-index:91;border-radius:12px;box-shadow:0 0 0 9999px rgba(15,20,40,.52);pointer-events:none;transition:left .35s cubic-bezier(.2,.8,.2,1),top .35s cubic-bezier(.2,.8,.2,1),width .35s cubic-bezier(.2,.8,.2,1),height .35s cubic-bezier(.2,.8,.2,1)}
.tour-spot::after{content:"";position:absolute;inset:-4px;border-radius:15px;border:2px solid rgba(255,255,255,.9);animation:tour-pulse 1.8s ease-out infinite}
@keyframes tour-pulse{0%{opacity:.9;transform:scale(1)}100%{opacity:0;transform:scale(1.18)}}
.tour-card{position:fixed;z-index:93;width:min(300px,calc(100vw - 32px));box-sizing:border-box;padding:18px 18px 14px;border-radius:16px;background:#fff;color:#1d2a48;box-shadow:0 24px 60px -20px rgba(10,15,40,.55);
  font:400 14.5px/1.55 "Pretendard Variable",Pretendard,system-ui,sans-serif;transition:left .35s cubic-bezier(.2,.8,.2,1),top .35s cubic-bezier(.2,.8,.2,1),opacity .2s;outline:none}
.tour-card h2{margin:0 0 6px;font:700 17px/1.3 inherit;font-family:inherit;letter-spacing:-.01em}
.tour-card p{margin:0 0 14px;color:#4b5770}
.tour-foot{display:flex;align-items:center;gap:8px}
.tour-dots{display:flex;gap:5px;margin-right:auto}
.tour-dots i{width:6px;height:6px;border-radius:50%;background:#d6dbe6}.tour-dots i.on{background:#5c438f;width:16px;border-radius:3px}
.tour-card button{font:600 13.5px inherit;font-family:inherit;border-radius:9px;padding:8px 14px;cursor:pointer;border:1px solid transparent}
.tour-skip{background:none;color:#657187}
.tour-next{background:#5c438f;color:#fff}
.tour-card button:focus-visible{outline:2px solid #5c438f;outline-offset:2px}
.tour-arrow{position:fixed;z-index:92;pointer-events:none;overflow:visible}
.tour-arrow path{fill:none;stroke:#fff;stroke-width:3;stroke-linecap:round;stroke-linejoin:round}
.tour-arrow .draw{stroke-dasharray:var(--len);stroke-dashoffset:var(--len);animation:tour-draw .55s .1s cubic-bezier(.4,.1,.2,1) forwards}
.tour-arrow .head{opacity:0;animation:tour-head .2s .6s forwards}
@keyframes tour-draw{to{stroke-dashoffset:0}}@keyframes tour-head{to{opacity:1}}
html[data-theme="dark"] .tour-card{background:#241f2f;color:#ebe8f5}html[data-theme="dark"] .tour-card p{color:#c3b8d6}
@media(prefers-reduced-motion:reduce){.tour-spot,.tour-card{transition:none}.tour-spot::after{animation:none}.tour-arrow .draw{animation:none;stroke-dashoffset:0}.tour-arrow .head{animation:none;opacity:1}}`;

  let state=null;
  function start(force){
    if(state)return;
    if(!force){try{if(localStorage.getItem(DONE)==='1')return;}catch(e){return;}}
    try{localStorage.setItem(DONE,'1');}catch(e){}   /* seen once it opens: leaving the page midway does not bring it back */
    const list=steps();if(list.length<2)return;
    if(!document.getElementById('tourCss')){const s=document.createElement('style');s.id='tourCss';s.textContent=css;document.head.append(s);}
    const veil=document.createElement('div');veil.className='tour-veil';
    const spot=document.createElement('div');spot.className='tour-spot';
    const arrow=document.createElementNS('http://www.w3.org/2000/svg','svg');arrow.setAttribute('class','tour-arrow');arrow.setAttribute('aria-hidden','true');
    const card=document.createElement('div');card.className='tour-card';card.setAttribute('role','dialog');card.setAttribute('aria-modal','true');card.tabIndex=-1;
    document.body.append(veil,spot,arrow,card);
    const prevFocus=document.activeElement;
    state={list,i:0,veil,spot,arrow,card,prevFocus};
    veil.addEventListener('click',()=>end());
    addEventListener('keydown',onKey,true);addEventListener('resize',place);addEventListener('scroll',place,{passive:true});
    show(0);
  }
  function onKey(e){if(!state)return;if(e.key==='Escape'){e.preventDefault();end();}
    else if(e.key==='ArrowRight'){e.preventDefault();go(1);}else if(e.key==='ArrowLeft'){e.preventDefault();go(-1);}
    else if(e.key==='Tab'){const f=[...state.card.querySelectorAll('button')];if(!f.length)return;const i=f.indexOf(document.activeElement);
      if(e.shiftKey&&i<=0){e.preventDefault();f[f.length-1].focus();}else if(!e.shiftKey&&i===f.length-1){e.preventDefault();f[0].focus();}}}
  function go(d){const n=state.i+d;if(n<0)return;if(n>=state.list.length){end();return;}show(n);}
  function show(i){
    const s=state,t=T(),[key,el]=s.list[i],[title,line]=t[key],last=i===s.list.length-1;s.i=i;
    s.card.setAttribute('aria-label',title);
    s.card.innerHTML=`<h2>${title}</h2><p>${line}</p><div class="tour-foot"><span class="tour-dots" aria-label="${t.of(i+1,s.list.length)}">${s.list.map((_,k)=>`<i${k===i?' class="on"':''}></i>`).join('')}</span>
      ${last?'':`<button type="button" class="tour-skip">${t.skip}</button>`}<button type="button" class="tour-next">${last?t.done:t.next}</button></div>`;
    s.card.querySelector('.tour-next').onclick=()=>go(1);s.card.querySelector('.tour-skip')?.addEventListener('click',()=>end());
    if(key==='haneul')try{window.HL_HANEUL?.react('wave');}catch(e){}
    el.scrollIntoView?.({block:'nearest'});
    place();s.card.querySelector('.tour-next').focus({preventScroll:true});
  }
  /* the spotlight on the target, the card beside it (below, above, or to the side, whichever fits), and an arrow
     curving from the card's edge to the target */
  function place(){
    if(!state)return;const s=state,[,el]=s.list[s.i],r=el.getBoundingClientRect(),pad=6,W=innerWidth,H=innerHeight;
    Object.assign(s.spot.style,{left:(r.left-pad)+'px',top:(r.top-pad)+'px',width:(r.width+pad*2)+'px',height:(r.height+pad*2)+'px'});
    const cw=s.card.offsetWidth,ch=s.card.offsetHeight,gap=64;
    const cx=r.left+r.width/2,cy=r.top+r.height/2;
    let left,top,from;
    if(r.bottom+gap+ch<H-12){top=r.bottom+gap;left=cx-cw*0.35;from='top';}
    else if(r.top-gap-ch>12){top=r.top-gap-ch;left=cx-cw*0.65;from='bottom';}
    else{top=Math.max(12,cy-ch/2);left=r.left-gap-cw>12?r.left-gap-cw:r.right+gap;from=r.left-gap-cw>12?'right':'left';}
    left=Math.max(16,Math.min(W-cw-16,left));top=Math.max(12,Math.min(H-ch-12,top));
    s.card.style.left=left+'px';s.card.style.top=top+'px';
    /* the arrow: from the middle of the card's edge facing the target to just short of the target */
    let ax,ay;
    if(from==='top'){ax=Math.min(Math.max(left+40,cx),left+cw-40);ay=top-6;}
    else if(from==='bottom'){ax=Math.min(Math.max(left+40,cx),left+cw-40);ay=top+ch+6;}
    else if(from==='right'){ax=left+cw+6;ay=top+ch/2;}else{ax=left-6;ay=top+ch/2;}
    const bx=from==='top'?cx:from==='bottom'?cx:from==='right'?r.left-pad-8:r.right+pad+8;
    const by=from==='top'?r.bottom+pad+8:from==='bottom'?r.top-pad-8:cy;
    const x0=Math.min(ax,bx)-30,y0=Math.min(ay,by)-30,w=Math.abs(ax-bx)+60,h=Math.abs(ay-by)+60;
    const sx=ax-x0,sy=ay-y0,ex=bx-x0,ey=by-y0,mx=(sx+ex)/2+(ey-sy)*0.35,my=(sy+ey)/2-(ex-sx)*0.35;
    const ang=Math.atan2(ey-my,ex-mx),hl=11,a1=ang+Math.PI*0.8,a2=ang-Math.PI*0.8;
    const d=`M${sx.toFixed(1)} ${sy.toFixed(1)} Q${mx.toFixed(1)} ${my.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`;
    const len=Math.hypot(mx-sx,my-sy)+Math.hypot(ex-mx,ey-my);
    Object.assign(s.arrow.style,{left:x0+'px',top:y0+'px',width:w+'px',height:h+'px'});s.arrow.setAttribute('viewBox',`0 0 ${w} ${h}`);
    const key=`${s.i}|${Math.round(sx)}|${Math.round(sy)}|${Math.round(ex)}|${Math.round(ey)}`;
    if(s.arrow.dataset.key!==key){s.arrow.dataset.key=key;
      const redraw=s.arrow.dataset.step!==String(s.i);s.arrow.dataset.step=String(s.i);
      s.arrow.innerHTML=`<path class="${redraw&&!still()?'draw':''}" style="--len:${len.toFixed(0)}" d="${d}"/><path class="${redraw&&!still()?'head':''}" d="M${(ex+hl*Math.cos(a1)).toFixed(1)} ${(ey+hl*Math.sin(a1)).toFixed(1)} L${ex.toFixed(1)} ${ey.toFixed(1)} L${(ex+hl*Math.cos(a2)).toFixed(1)} ${(ey+hl*Math.sin(a2)).toFixed(1)}"/>`;}
  }
  function end(){
    if(!state)return;const s=state;state=null;
    try{localStorage.setItem(DONE,'1');}catch(e){}
    removeEventListener('keydown',onKey,true);removeEventListener('resize',place);removeEventListener('scroll',place);
    for(const n of [s.veil,s.spot,s.arrow,s.card])n.remove();
    try{s.prevFocus?.focus?.({preventScroll:true});}catch(e){}
  }
  /* the first time, on the home page, once the menu and Haneul are on the page */
  function auto(tries){
    if((location.hash||'#/')!=='#/'&&location.hash!=='')return;
    try{if(localStorage.getItem(DONE)==='1')return;}catch(e){return;}
    const ready=document.querySelector('#nav a')&&(!phone()||document.querySelector('#hlxTabs a'));
    if(!ready||(!document.querySelector('.hn')&&(tries||0)<12)){if((tries||0)<24)setTimeout(()=>auto((tries||0)+1),250);return;}
    /* an open dialog (the sign-up questions, purpose.js) comes first; the guide waits for it */
    if(document.getElementById('ppSheet')||document.querySelector('dialog[open]')){setTimeout(()=>auto(tries),700);return;}
    /* the app's start screen and sign-in pages (app-bridge.js) come first too */
    const de=document.documentElement;if(de.classList.contains('app-start-on')||de.classList.contains('app-auth'))return;
    /* signed in: the account's language comes first (index.html cmLangSyncNow), at most about 6 s */
    let tok='';try{tok=localStorage.getItem('hlCmTok')||'';}catch(e){}
    if(tok&&!window.hlLangSynced&&(tries||0)<48){setTimeout(()=>auto((tries||0)+1),250);return;}
    start(false);
  }
  window.HL_TOUR={start,end,steps};
  /* also when someone arrives on home later, e.g. the phone app after signing in */
  addEventListener('hashchange',()=>{if(state){end();return;}   /* the page changed under the guide (Back button): it closes instead of covering the next page's own card */
    if(!state&&((location.hash||'#/')==='#/'))setTimeout(()=>auto(0),900);});
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(auto,1400));else setTimeout(auto,1400);
})();
