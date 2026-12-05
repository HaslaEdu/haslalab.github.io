/* 하늘이 (Haneul), HaslaLab's mascot: a small person with sky-blue cloud hair who sits where the Hasla AI button was and opens the AI
   when tapped. It is drawn here in SVG (an original character) and moved by a few damped springs every frame, the way
   motion libraries and desktop pets do it: squash and stretch that keep its volume, a hop under gravity with a soft
   landing, eyes that follow the pointer, a head and a curl of hair that lag behind the body and arms that swing and
   wave (secondary motion), breathing and blinking
   when idle, dozing off when nobody is around, and it can be picked up and thrown and springs back home.

   It reacts to the practice page (practice.js posts {type:'hl-haneul', mood} from its frame): a hop for a right answer,
   a droop for a wrong one, a cheer when the day's goal is reached. Other pages can call HL_HANEUL.react(mood) or
   HL_HANEUL.say(text).
   With "reduce motion" it stands still and only changes its face. It can be hidden in Settings (kept on this device);
   the AI's own button then comes back. */
(function(){
  'use strict';
  if(typeof window==='undefined'||typeof document==='undefined'||window.HL_HANEUL)return;
  const OFF='hlHaneulOff',SEEN='hlHaneulHello';
  const lang=()=>(document.documentElement.lang||'ko').startsWith('ko')?'ko':'en';
  const TXT={ko:{name:'하늘이',open:'하늘이에게 물어보기 (하슬라 AI)',hello:'안녕! 나는 하늘이야. 막히는 문제는 나를 눌러서 물어봐.',happy:['정답!','좋았어!','바로 그거야!','훌륭해!'],
      sad:['괜찮아, 풀이를 같이 보자.','아깝다! 다시 해 보자.','틀려야 늘어!'],cheer:['오늘 목표 달성!','대단해!'],wake:'앗, 깜빡 졸았네.',drag:'우와아—',
      setH:'하늘이',setHelp:'화면 구석의 마스코트입니다. 누르면 하슬라 AI가 열립니다.',setOn:'하늘이 보이기'},
    en:{name:'Haneul',open:'Ask Haneul (Hasla AI)',hello:'Hi! I’m Haneul. Stuck on a problem? Tap me and ask.',happy:['Correct!','Nice!','That’s it!','Great work!'],
      sad:['It’s okay, let’s read the solution.','So close! Try again.','Mistakes are how you learn!'],cheer:['Daily goal done!','Amazing!'],wake:'Oh, I dozed off.',drag:'Wheee—',
      setH:'Haneul',setHelp:'The mascot in the corner. Tap it to open Hasla AI.',setOn:'Show Haneul'}};
  const t=()=>TXT[lang()];
  const pickOne=a=>a[Math.floor(Math.random()*a.length)];
  const reduce=()=>{try{return matchMedia('(prefers-reduced-motion: reduce)').matches;}catch(e){return false;}};
  const isOff=()=>{try{return localStorage.getItem(OFF)==='1';}catch(e){return false;}};

  /* ── a damped spring: x moves toward target; k stiffness, c damping (semi-implicit Euler, stable at 60 fps) ── */
  class Spring{constructor(x,k,c){this.x=x;this.v=0;this.target=x;this.k=k;this.c=c;}
    step(dt){const a=-this.k*(this.x-this.target)-this.c*this.v;this.v+=a*dt;this.x+=this.v*dt;return this.x;}
    settled(){return Math.abs(this.v)<0.002&&Math.abs(this.x-this.target)<0.002;}}

  const css=`
.hn{position:fixed;right:14px;bottom:12px;z-index:61;width:76px;height:84px;padding:0;border:0;background:none;cursor:pointer;touch-action:none;-webkit-tap-highlight-color:transparent;user-select:none}
.hn svg{display:block;width:100%;height:100%;overflow:visible}
.hn:focus-visible{outline:2px solid #5B42AE;outline-offset:2px;border-radius:16px}
.hn.drag{cursor:grabbing}
.hn-bub{position:fixed;z-index:62;max-width:min(240px,70vw);padding:9px 12px;border-radius:14px 14px 4px 14px;background:#fff;color:#263247;box-shadow:0 6px 24px rgba(20,30,60,.18);
  font:500 13.5px/1.45 "Pretendard Variable",Pretendard,system-ui,sans-serif;opacity:0;transform:translateY(6px) scale(.96);transform-origin:100% 100%;transition:opacity .18s,transform .22s cubic-bezier(.3,1.5,.6,1);pointer-events:none}
.hn-bub.on{opacity:1;transform:none}
html[data-theme="dark"] .hn-bub{background:#22283a;color:#e9ecf5}
html.hn-on .hlai-btn{display:none!important}
@media(max-width:640px){.hn{width:60px;height:66px;right:8px}html.hlx-has-tabs .hn{bottom:calc(70px + env(safe-area-inset-bottom,0px))}}
@media print{.hn,.hn-bub{display:none!important}}`;

  /* the character, in a 100 × 110 box with its feet at (50, 96): a small person drawn flat with one outline colour,
     a big head on a small body (about 3 : 2), sky-blue hair shaped like a cloud with one curl on top, a hoodie, short
     arms that swing from the shoulders and short legs. The head sits on its own pivot at the neck so it can lag behind
     the body. */
  const INK='#24304a';
  const SVG=`<svg viewBox="0 0 100 110" aria-hidden="true">
  <ellipse class="hn-shadow" cx="50" cy="100" rx="20" ry="4" fill="#1b2a4a" opacity=".16"/>
  <g class="hn-root" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">
    <g class="hn-legs" fill="#3a4a72"><rect x="41" y="84" width="8" height="12" rx="3.5"/><rect x="51" y="84" width="8" height="12" rx="3.5"/></g>
    <g class="hn-arm" data-side="L"><rect x="30.5" y="75" width="8" height="15" rx="4" fill="#8ccdf7"/><circle cx="34.5" cy="90" r="3.4" fill="#ffe1cc"/></g>
    <g class="hn-arm" data-side="R"><rect x="61.5" y="75" width="8" height="15" rx="4" fill="#8ccdf7"/><circle cx="65.5" cy="90" r="3.4" fill="#ffe1cc"/></g>
    <path d="M35 89c0-11 6-17 15-17s15 6 15 17z" fill="#8ccdf7"/>
    <path d="M45 73l5 6 5-6" fill="none" stroke-width="1.8"/>
    <g class="hn-head">
      <circle cx="50" cy="45" r="27" fill="#ffe1cc"/>
      <path d="M23.5 47c-3-6-1-14 5-17 1-8 9-12 15-9 4-6 14-6 18 0 7-2 14 3 14 10 6 3 7 11 3 16-2-5-6-8-11-7-3-4-9-5-13-2-4-3-10-3-14 1-5-2-11 1-13 7-2 0-3 0-4 1z" fill="#8ccdf7"/>
      <g class="hn-tuft"><path d="M50 21c-1-7 5-11 9-8 3 2 2 7-2 7" fill="none" stroke-width="2.6"/></g>
      <g class="hn-cheeks" fill="#ff9fb6" stroke="none" opacity=".6"><ellipse cx="32" cy="57" rx="4.6" ry="2.8"/><ellipse cx="68" cy="57" rx="4.6" ry="2.8"/></g>
      <g class="hn-eye" data-x="40" data-y="50"><g class="hn-pupil"><ellipse cx="40" cy="50" rx="4.2" ry="5.6" fill="${INK}" stroke="none"/><circle class="hn-glint" cx="41.4" cy="47.8" r="1.6" fill="#fff" stroke="none"/></g></g>
      <g class="hn-eye" data-x="60" data-y="50"><g class="hn-pupil"><ellipse cx="60" cy="50" rx="4.2" ry="5.6" fill="${INK}" stroke="none"/><circle class="hn-glint" cx="61.4" cy="47.8" r="1.6" fill="#fff" stroke="none"/></g></g>
      <path class="hn-mouth" d="M46 60q4 4 8 0" fill="none" stroke-width="2"/>
      <path class="hn-sweat" d="M74 32c2.6 3.6 3.6 5.4 3.6 7a3.6 3.6 0 0 1-7.2 0c0-1.6 1-3.4 3.6-7z" fill="#bfe6ff" stroke-width="1.2" opacity="0"/>
    </g>
  </g>
  <g class="hn-fx" fill="#ffc94d" stroke="${INK}" stroke-width="1" opacity="0"><path d="M12 30l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/><path d="M88 18l1.6 4 4 1.6-4 1.6-1.6 4-1.6-4-4-1.6 4-1.6z"/><path d="M90 58l1.2 3 3 1.2-3 1.2-1.2 3-1.2-3-3-1.2 3-1.2z"/></g>
  <text class="hn-z" x="76" y="20" font-size="13" font-weight="800" fill="#4b97de" opacity="0" font-family="system-ui,sans-serif">z</text>
</svg>`;
  const MOUTH={idle:'M46 60q4 4 8 0',happy:'M44.5 58.5q5.5 8 11 0z',sad:'M46 63q4 -4 8 0',cheer:'M43.5 58q6.5 10 13 0z',sleep:'M47 61q3 1.6 6 0',surprise:'M47.6 61a2.4 2.6 0 1 0 4.8 0a2.4 2.6 0 1 0 -4.8 0'};

  function start(aiBtn){
    if(document.querySelector('.hn'))return;
    const sheet=document.createElement('style');sheet.textContent=css;document.head.append(sheet);
    const el=document.createElement('button');el.type='button';el.className='hn';el.innerHTML=SVG;
    const bub=document.createElement('div');bub.className='hn-bub';bub.setAttribute('role','status');bub.setAttribute('aria-live','polite');
    document.body.append(el,bub);document.documentElement.classList.add('hn-on');
    const q=s=>el.querySelector(s),root=q('.hn-root'),tuft=q('.hn-tuft'),eyes=[...el.querySelectorAll('.hn-eye')],pupils=[...el.querySelectorAll('.hn-pupil')],
      head=q('.hn-head'),arms=[...el.querySelectorAll('.hn-arm')],mouth=q('.hn-mouth'),sweat=q('.hn-sweat'),fx=q('.hn-fx'),zz=q('.hn-z'),shadow=q('.hn-shadow'),cheeks=q('.hn-cheeks');
    const label=()=>{el.setAttribute('aria-label',t().open);el.title=t().name;};label();

    /* the springs */
    const S={sx:new Spring(1,260,14),sy:new Spring(1,260,14),rot:new Spring(0,120,12),px:new Spring(0,140,16),py:new Spring(0,140,16),
      lid:new Spring(1,900,48),tuft:new Spring(0,70,5),head:new Spring(0,110,9),armL:new Spring(8,120,9),armR:new Spring(-8,120,9),dx:new Spring(0,90,11),dy:new Spring(0,90,11)};
    let y=0,vy=0,mood='idle',moodUntil=0,lastInput=performance.now(),nextBlink=performance.now()+2500,nextIdle=performance.now()+7000,running=false,still=reduce();
    let pointer=null,drag=null,last=performance.now(),t0=performance.now(),open=false;

    function setMood(m,ms){mood=m;if(m!=='sleep')S.lid.target=1;moodUntil=ms?performance.now()+ms:0;mouth.setAttribute('d',MOUTH[m]||MOUTH.idle);
      sweat.setAttribute('opacity',m==='sad'?'1':'0');fx.setAttribute('opacity',m==='happy'||m==='cheer'?'1':'0');zz.setAttribute('opacity',m==='sleep'?'1':'0');
      cheeks.setAttribute('opacity',m==='happy'||m==='cheer'?'.85':'.55');if(still)render(performance.now());else kick();}
    function hop(power){if(still)return;vy=-(power||150);S.sy.v-=3;S.sx.v+=3;kick();}
    let bubTimer=0;
    function say(text,ms){if(!text)return;bub.textContent=text;place();bub.classList.add('on');clearTimeout(bubTimer);bubTimer=setTimeout(()=>bub.classList.remove('on'),ms||3200);}
    function place(){const r=el.getBoundingClientRect();bub.style.right=Math.max(8,innerWidth-r.right+r.width*0.35)+'px';bub.style.bottom=Math.max(8,innerHeight-r.top+4)+'px';}

    /* one frame: physics, then the drawing */
    function frame(now){
      const dt=Math.min(0.033,(now-last)/1000);last=now;
      if(mood!=='idle'&&moodUntil&&now>moodUntil)setMood('idle');
      if(mood!=='sleep'&&!drag&&!open&&now-lastInput>45000){setMood('sleep');}
      /* gravity for the hop; a landing squashes */
      if(y<0||vy<0){vy+=900*dt;y+=vy*dt;if(y>=0){const hit=vy;y=0;vy=0;S.sy.v-=Math.min(6,hit/40);S.sx.v+=Math.min(6,hit/40);}}
      const breathe=mood==='sleep'?Math.sin((now-t0)/900)*0.035:Math.sin((now-t0)/520)*0.018;
      const stretch=Math.max(-0.12,Math.min(0.16,-vy/1400));
      S.sy.target=1+breathe+stretch;S.sx.target=1/(S.sy.target);         /* the volume stays the same */
      /* the eyes follow the pointer; asleep they close */
      if(now>nextBlink&&mood!=='sleep'){S.lid.target=0.08;setTimeout(()=>{S.lid.target=mood==='sleep'?0.08:1;},110);nextBlink=now+2200+Math.random()*4200;}
      if(mood==='sleep')S.lid.target=0.08;
      const r=el.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height*0.5;
      if(pointer&&mood!=='sleep'){const ax=pointer.x-cx,ay=pointer.y-cy,d=Math.hypot(ax,ay)||1,m=Math.min(1,d/220);S.px.target=ax/d*1.8*m;S.py.target=ay/d*1.6*m;S.rot.target=Math.max(-7,Math.min(7,ax/60));}
      else{S.px.target=0;S.py.target=mood==='sad'?1.2:0;S.rot.target=mood==='sleep'?-6:0;}
      if(drag){S.rot.target=Math.max(-28,Math.min(28,drag.vx*0.05));}
      if(mood==='sad')S.rot.target+=Math.sin(now/60)*(now<moodUntil-900?4:0);
      /* the curl lags behind the body (secondary motion) */
      S.tuft.target=-S.rot.x*0.9-S.head.x*1.2+vy*0.03-(drag?drag.vx*0.06:0);
      /* the head lags the body a little, and tilts with the mood */
      S.head.target=-S.rot.x*0.35+(mood==='sad'?-6:mood==='sleep'?9:mood==='surprise'?0:Math.sin((now-t0)/1700)*2);
      /* the arms: a slow swing when idle, a wave when happy, both up to cheer or while flying, hanging when sad */
      const sway=Math.sin((now-t0)/600)*5;let up=8+sway;
      if(mood==='happy')up=120+Math.sin(now/90)*25;else if(mood==='cheer'||drag)up=150+Math.sin(now/70)*18;else if(mood==='sad'||mood==='sleep')up=2;else if(mood==='surprise')up=60;
      S.armL.target=mood==='happy'?8+sway:up;S.armR.target=-up;
      /* idle life: now and then a look around or a small hop */
      if(!drag&&mood==='idle'&&now>nextIdle){if(Math.random()<0.5)hop(90);else{pointer=null;S.px.target=(Math.random()-0.5)*5;}nextIdle=now+6000+Math.random()*9000;}
      for(const s of Object.values(S))s.step(dt);
      render(now);
      const calm=!drag&&y===0&&vy===0&&Object.values(S).every(s=>s.settled());
      if(document.hidden||(calm&&still)){running=false;return;}
      requestAnimationFrame(frame);
    }
    function render(now){
      const sx=still?1:S.sx.x,sy=still?1:S.sy.x,rot=still?0:S.rot.x,yy=still?0:y;
      root.setAttribute('transform',`translate(50 96) translate(0 ${yy.toFixed(2)}) rotate(${rot.toFixed(2)}) scale(${sx.toFixed(3)} ${sy.toFixed(3)}) translate(-50 -96)`);
      tuft.setAttribute('transform',`rotate(${(still?0:S.tuft.x).toFixed(2)} 50 21)`);
      head.setAttribute('transform',`rotate(${(still?0:S.head.x).toFixed(2)} 50 72)`);
      const aL=still?(mood==='cheer'?150:8):S.armL.x,aR=still?(mood==='cheer'||mood==='happy'?-130:-8):S.armR.x;
      arms[0].setAttribute('transform',`rotate(${aL.toFixed(1)} 34.5 77)`);arms[1].setAttribute('transform',`rotate(${aR.toFixed(1)} 65.5 77)`);
      const lid=Math.max(0.06,still?(mood==='sleep'?0.08:1):S.lid.x),px=still?0:S.px.x,py=still?0:S.py.x;
      eyes.forEach((e,i)=>{const ex=+e.dataset.x,ey=+e.dataset.y;e.setAttribute('transform',`translate(${ex} ${ey}) scale(1 ${lid.toFixed(3)}) translate(${-ex} ${-ey})`);
        pupils[i].setAttribute('transform',`translate(${px.toFixed(2)} ${py.toFixed(2)})`);});
      const lift=Math.min(1,-yy/60);shadow.setAttribute('rx',(20*(1-lift*0.4)).toFixed(1));shadow.setAttribute('opacity',(0.16*(1-lift*0.6)).toFixed(3));
      if(mood==='sleep'&&!still){zz.setAttribute('transform',`translate(${Math.sin(now/700)*3} ${-((now/40)%18)})`);zz.setAttribute('opacity',String(1-((now/40)%18)/18));}
      if((mood==='happy'||mood==='cheer')&&!still)fx.setAttribute('transform',`rotate(${Math.sin(now/200)*6} 50 50)`);
      el.style.transform=drag?`translate(${drag.x}px,${drag.y}px)`:(S.dx.x||S.dy.x)&&!still?`translate(${S.dx.x.toFixed(1)}px,${S.dy.x.toFixed(1)}px)`:'';
    }
    function kick(){if(still){render(performance.now());return;}if(!running){running=true;last=performance.now();requestAnimationFrame(frame);}}
    function wake(){const was=mood==='sleep';lastInput=performance.now();if(was){setMood('surprise',900);hop(120);say(t().wake,1800);}kick();}

    /* the pointer: watched lightly (one stored point), so the eyes can follow it */
    addEventListener('pointermove',e=>{pointer={x:e.clientX,y:e.clientY};if(drag)return;wake();},{passive:true});
    addEventListener('keydown',wake,{passive:true});addEventListener('scroll',()=>{lastInput=performance.now();},{passive:true});
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)kick();});

    /* pick up, throw and let it spring home; a tap (little movement) opens the AI */
    el.addEventListener('pointerdown',e=>{if(e.button!==0)return;el.setPointerCapture?.(e.pointerId);drag={sx:e.clientX,sy:e.clientY,x:0,y:0,vx:0,moved:false,t:performance.now()};el.classList.add('drag');wake();});
    el.addEventListener('pointermove',e=>{if(!drag)return;const nx=e.clientX-drag.sx,ny=e.clientY-drag.sy,now=performance.now(),dt=Math.max(8,now-drag.t);
      drag.vx=drag.vx*0.6+((nx-drag.x)/dt*1000)*0.4;drag.x=nx;drag.y=ny;drag.t=now;if(!drag.moved&&Math.hypot(nx,ny)>6){drag.moved=true;setMood('surprise');say(t().drag,1200);}kick();});
    const drop=e=>{if(!drag)return;const d=drag;drag=null;el.classList.remove('drag');
      if(!d.moved){if(e.type==='pointerup')openAI();return;}
      S.dx.x=d.x;S.dy.x=d.y;S.dx.v=d.vx*0.3;S.dx.target=0;S.dy.target=0;setMood('happy',1200);hop(140);};
    el.addEventListener('pointerup',drop);el.addEventListener('pointercancel',drop);
    el.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openAI();}});
    el.addEventListener('click',e=>{if(e.detail===0)openAI();});   /* a click with no pointer (assistive tech) */
    function openAI(){hop(110);setTimeout(()=>aiBtn.click(),120);}

    /* the AI panel: Haneul steps aside while it is open, and follows the AI button's own visibility rules on other pages */
    const box=document.querySelector('.hlai');
    const sync=()=>{open=!!box?.classList.contains('on');document.documentElement.classList.remove('hn-on');
      const hiddenByPage=getComputedStyle(aiBtn).display==='none'&&!open;document.documentElement.classList.add('hn-on');
      el.style.display=open||hiddenByPage?'none':'';if(open)bub.classList.remove('on');};
    if(box)new MutationObserver(sync).observe(box,{attributes:true,attributeFilter:['class']});
    addEventListener('hashchange',()=>setTimeout(sync,50));sync();
    new MutationObserver(label).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});

    /* reactions from the practice frame (same origin only) */
    addEventListener('message',e=>{if(e.origin!==location.origin||!e.data||e.data.type!=='hl-haneul')return;react(e.data.mood);});
    function react(m){lastInput=performance.now();
      if(m==='happy'){setMood('happy',1600);hop(170);if(Math.random()<0.5)say(pickOne(t().happy),1600);}
      else if(m==='sad'){setMood('sad',2200);S.sy.v-=2;say(pickOne(t().sad),2400);}
      else if(m==='cheer'){setMood('cheer',2600);hop(220);setTimeout(()=>hop(160),520);say(pickOne(t().cheer),2600);}
      else if(MOUTH[m])setMood(m,1500);kick();}
    api.react=react;api.say=say;
    setMood('idle');kick();
    let first=false;try{first=localStorage.getItem(SEEN)!=='1';if(first)localStorage.setItem(SEEN,'1');}catch(e){}
    if(first)setTimeout(()=>{hop(150);say(t().hello,5200);},1500);
  }

  /* Settings ("Learning"): show or hide Haneul on this device */
  function settingsHtml(){const T=t();return `<h3>${T.setH}</h3><p class="set-help">${T.setHelp}</p><label class="set-toggle"><span>${T.setOn}</span><input type="checkbox" id="hnOn"${isOff()?'':' checked'}></label>`;}
  function wireSettings(box){if(!box)return;box.innerHTML=settingsHtml();const c=box.querySelector('#hnOn');
    c.onchange=()=>{try{localStorage.setItem(OFF,c.checked?'0':'1');}catch(e){}if(c.checked)boot();else{document.querySelector('.hn')?.remove();document.querySelector('.hn-bub')?.remove();document.documentElement.classList.remove('hn-on');}};}

  function boot(tries){
    if(isOff())return;
    const b=document.querySelector('.hlai-btn');
    if(b){start(b);return;}
    if((tries||0)<40)setTimeout(()=>boot((tries||0)+1),250);
  }
  const api={react(){},say(){},settingsHtml,wireSettings,boot,Spring,MOUTH};
  window.HL_HANEUL=api;
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>boot());else boot();
})();
