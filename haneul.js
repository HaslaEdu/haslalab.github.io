/* 하늘이 (Haneul), HaslaLab's mascot, from the owner's own drawings: a cloud head with two dot eyes, a blue scarf with
   an "H" badge and a small pale-blue body.

   It is a cut-out puppet, the way desktop pets and 2D game characters are animated: each drawing (walk, wave, jump with
   ^^ eyes, sitting asleep) is split into parts in logo/haneul/rig/ (head, torso, both arms, both legs), and every part
   turns about its own joint, every frame, through damped springs. So the legs step and the arms swing when it walks, the
   head lags a little behind the body and settles, the arm waves from the shoulder, and it breathes. The dot eyes are drawn
   here rather than baked in, so they blink, look at the pointer, close happily (^^) when it is petted, and spin when it
   is dizzy.

   What you can do with it: tap to open the AI chat (Haneul AI), double-tap to send it home; press and hold to pick it up and put it somewhere else along the bottom
   of the screen (it remembers the spot); throw it and it flies, bounces off the edges and lands, dizzy if it was shaken;
   rub its head to pet it. It also walks about on its own, looks where you click, waves when the pointer comes near,
   holds on when the page scrolls fast, yawns and then sits down to doze when nobody is around, and says hello when you
   come back to the tab.

   Effects (sparkles, droplets, pixel bits, clouds, motion lines, zZ) are pieces cut from the same drawings, flying in a
   layer of their own; they can be switched off in Settings. A visitor can also give it their own look (one picture, or one
   per pose; a plain light background is cut away; kept on this device) and the same body motion plays on it.

   It reacts to the practice page (practice.js posts {type:'hl-haneul', mood}): a jump for a right answer, a droop for a
   wrong one, a double jump when the day's goal is reached. Other pages can call HL_HANEUL.react(mood) or say(text). With
   "reduce motion" (prefers-reduced-motion: reduce) it stands still and only changes pose. */
(function(){
  'use strict';
  if(typeof window==='undefined'||typeof document==='undefined'||window.HL_HANEUL)return;
  const OFF='hlHaneulOff',SEEN='hlHaneulHello',SKIN='hlHaneulSkin',SPOT='hlHaneulSpot',VER='20261206d';
  const POSES=['walk','wave','jump','sleep'];
  const ROOT=(()=>{try{return new URL('.',document.currentScript?.src||location.href).href;}catch(e){return '';}})();
  const lang=()=>(document.documentElement.lang||'ko').startsWith('ko')?'ko':'en';
  /* a line with the name in it, in a further language (site-i18n.js active): the dictionary holds it with "Haneul", and the
     name the reader chose goes in its place */
  const tl=(en,n)=>{const I=window.HL_I18N,a=I&&I.active;let v=en;if(a&&a!=='ko'&&a!=='en'){const w=I.t(en);if(w)v=w;}return v.split('Haneul').join(n);};
  const TXT={ko:{name:'하늘이',open:n=>`${n}에게 물어보기`,hello:n=>`안녕, 나는 ${n}야! 막히면 나를 눌러 물어봐.`,happy:['정답!','좋았어!','바로 그거야!','훌륭해!'],
      sad:['괜찮아, 풀이를 같이 보자.','아깝다! 다시 해 보자.','틀려야 늘어!'],cheer:['오늘 목표 달성!','대단해!'],wake:'앗, 깜빡 졸았네.',hold:['어디로 갈까?','살살 다뤄 줘!','어디 가는 거야?'],high:'우와, 높다!',hi:['뭐 도와줄 거 있어?','물어볼 거 있으면 눌러 줘!'],
      pet:['헤헤','좋아~','간지러워!'],dizzy:'어지러워…',back:'다시 왔구나!',yawn:'하아암…',whoa:'으앗, 빠르다!',
      setH:'하늘이',setHelp:'화면 구석의 마스코트입니다. 한 번 누르면 AI 하늘과 대화하고, 꾹 누른 채 움직이면 옮기고, 두 번 누르면 원래 자리로 돌아가고, 머리를 문지르면 좋아합니다. 문지르는 동안에는 대화창이 열리지 않습니다.',setOn:'하늘이 보이기',setFx:'반짝이·물방울 효과',home:'원래 자리로',
      skinH:'내 캐릭터로 바꾸기',skinHelp:'그림을 올리면 하늘이 대신 그 캐릭터가 같은 동작으로 움직입니다. 기본 그림 하나만 올려도 되고, 동작마다 따로 올릴 수도 있습니다. 밝은 단색 배경은 자동으로 지웁니다. 이 기기에만 저장됩니다.',
      nameH:'이름과 AI 말투',nameHelp:'마스코트와 AI 대화창이 이 이름을 씁니다. 말투는 AI 하늘의 답변 말투입니다.',toneL:'AI 말투',tones:{haneul:'하늘이 말투',default:'존댓말',community:'커뮤 말투'},
      poses:{walk:'기본',wave:'인사',jump:'기쁨 (점프)',sleep:'잠'},nameL:'이름',cut:'배경 지우기',save:'적용',reset:'기본 하늘이로',saved:'바꿨습니다.',needBase:'기본 그림을 먼저 올려 주세요.',tooBig:'그림이 너무 큽니다.',bad:'그림을 읽지 못했습니다.'},
    en:{name:'Haneul',open:n=>tl('Ask Haneul',n),hello:n=>tl('Hi, I’m Haneul! Stuck? Tap me and ask.',n),happy:['Correct!','Nice!','That’s it!','Great work!'],
      sad:['It’s okay, let’s read the solution.','So close! Try again.','Mistakes are how you learn!'],cheer:['Daily goal done!','Amazing!'],wake:'Oh, I dozed off.',hold:['Where to?','Gently!','Where are we going?'],high:'Whoa, high up!',hi:['Need a hand?','Tap me if you have a question!'],
      pet:['Hehe','Nice~','That tickles!'],dizzy:'So dizzy…',back:'You’re back!',yawn:'Yaawn…',whoa:'Whoa, fast!',
      setH:'Haneul',setHelp:'The mascot in the corner. Tap it to talk to Haneul AI, press and hold to move it, double-tap to send it back to the corner, rub its head to pet it. Rubbing never opens the chat.',setOn:'Show Haneul',setFx:'Sparkles and droplets',home:'Back to the corner',
      skinH:'Use your own character',skinHelp:'Upload a picture and your character moves in Haneul’s place with the same motions. One picture is enough, or one per pose. A plain light background is removed. Kept on this device only.',
      nameH:'Name and AI tone',nameHelp:'The mascot and the AI chat use this name. The tone is how the AI answers.',toneL:'AI tone',tones:{haneul:'Haneul’s voice',default:'Polite',community:'Casual'},
      poses:{walk:'Default',wave:'Hello',jump:'Happy (jump)',sleep:'Asleep'},nameL:'Name',cut:'Remove background',save:'Apply',reset:'Back to Haneul',saved:'Done.',needBase:'Upload the default picture first.',tooBig:'That picture is too large.',bad:'Could not read that picture.'}};
  const t=()=>TXT[lang()];
  const pickOne=a=>a[Math.floor(Math.random()*a.length)];
  const reduce=()=>{try{return matchMedia('(prefers-reduced-motion: reduce)').matches;}catch(e){return false;}};
  /* the character is on unless the reader turns it off (Settings → Haneul); off, the plain 하늘 AI button opens the chat */
  const isOff=()=>{try{return localStorage.getItem(OFF)==='1';}catch(e){return false;}};
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const rnd=(a,b)=>a+Math.random()*(b-a);
  const readSkin=()=>{try{const s=JSON.parse(localStorage.getItem(SKIN)||'null');return s&&typeof s.walk==='string'&&s.walk.startsWith('data:image/')?s:null;}catch(e){return null;}};
  /* the name: its own setting (hlHaneulName), or the one saved with a picture earlier */
  const NAME_KEY='hlHaneulName',TONE_KEY='hlAiTone';
  const customName=()=>{try{const n=(localStorage.getItem(NAME_KEY)||'').trim();if(n)return n.slice(0,12);}catch(e){}const s=readSkin();return (s&&s.name)||'';};
  const nameOf=()=>customName()||t().name;
  /* the visitor's own pictures (no parts: the whole picture moves); the original's whole poses for the Settings preview */
  function sprites(){const s=readSkin(),base=k=>`${ROOT}logo/haneul/${k}.webp?v=${VER}`;
    if(!s)return{walk:base('walk'),wave:base('wave'),jump:base('jump'),sleep:base('sleep')};
    return{walk:s.walk,wave:s.wave||s.walk,jump:s.jump||s.walk,sleep:s.sleep||s.walk};}

  /* the parts of each drawing, in the drawing's own pixels (260 high): where each part sits and the joint it turns about
     (px,py); the eyes' centres and radius on the head (made by tools from the drawings; see logo/haneul/rig/rig.json) */
  const RIG={walk:{w:196,layers:{head:{x:.7,y:.7,w:195,h:165,px:98.2,py:164.8},armL:{x:-4.4,y:141,w:90,h:96,px:62.3,py:175.9},armR:{x:109.8,y:149.4,w:86,h:88,px:133.4,py:176.9},legL:{x:43.2,y:224.5,w:54,h:34,px:70.2,py:230.5},legR:{x:97.2,y:224.5,w:52,h:35,px:123.2,py:230.5},torso:{x:52.9,y:150.1,w:116,h:82}},eyes:[[63.3,96.8],[115.3,96.8]],er:8.71},
    wave:{w:200,layers:{head:{x:.7,y:.7,w:198,h:167,px:99.7,py:167.7},armL:{x:15.2,y:143.6,w:71,h:99,px:62.3,py:176.9},armR:{x:116.3,y:119.2,w:95,h:91,px:140.8,py:178.6},legL:{x:61.9,y:223.6,w:41,h:36,px:82.4,py:229.9},legR:{x:103.3,y:223.6,w:37,h:36,px:121.8,py:229.9},torso:{x:57,y:152.1,w:88,h:79}},eyes:[[75,100.1],[126.3,100.1]],er:8.84},
    jump:{w:196,layers:{head:{x:.8,y:.8,w:194,h:163,px:97.8,py:163.3},torso:{x:8.4,y:123.5,w:184,h:136}},eyes:[],er:0},
    sleep:{w:200,layers:{head:{x:.7,y:.7,w:199,h:169,px:100.2,py:169.6},torso:{x:16.1,y:154.2,w:156,h:105}},eyes:[],er:0}};
  const ORDER=['armL','armR','legL','legR','torso','head'];
  /* the forearms resting on the chat panel's top edge, hands over its front, as in leaning on a railing: shown only
     while perched (.hn.perch), in front of the body and of the panel's edge */
  const ARM=flip=>`<g${flip?' transform="translate(72 0) scale(-1 1)"':''} stroke-linecap="round"><path d="M22.5 5.5 Q18.2 9 16.5 13.5" fill="none" stroke="#24425f" stroke-width="8.6"/><path d="M22.5 5.5 Q18.2 9 16.5 13.5" fill="none" stroke="#7dc7e7" stroke-width="5"/><path d="M10.1 16.4c0-2.7 2.6-4.7 5.9-4.7s5.9 2 5.9 4.7c0 1.6-1.2 2.6-2.7 2.6h-6.4c-1.5 0-2.7-1-2.7-2.6z" fill="#7dc7e7" stroke="#24425f" stroke-width="1.8" stroke-linejoin="round"/><path d="M14.4 16.6v2.2M17.6 16.6v2.2" stroke="#24425f" stroke-width="1.2"/></g>`;
  const RAIL=`<svg viewBox="0 0 72 22" width="100%" height="100%">${ARM(false)}${ARM(true)}</svg>`;

  /* ── a damped spring: x moves toward target; k stiffness, c damping (semi-implicit Euler, stable at 60 fps) ── */
  class Spring{constructor(x,k,c){this.x=x;this.v=0;this.target=x;this.k=k;this.c=c;}
    step(dt){const a=-this.k*(this.x-this.target)-this.c*this.v;this.v+=a*dt;this.x+=this.v*dt;return this.x;}
    settled(){return Math.abs(this.v)<0.002&&Math.abs(this.x-this.target)<0.002;}
    snap(v){this.x=this.target=v;this.v=0;}}

  const css=`
.hn{position:fixed;right:12px;bottom:8px;z-index:61;width:80px;height:100px;padding:0;border:0;background:none;cursor:pointer;touch-action:none;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;pointer-events:none}
/* only the body takes taps: the box's transparent corners let them through to the page under it */
.hn::before{content:"";position:absolute;left:16%;right:16%;top:6%;bottom:10%;border-radius:45%;pointer-events:auto}
.hn.held,.hn.perch{pointer-events:auto}
.hn-stage{position:absolute;left:0;right:0;bottom:6px;height:92px;transform-origin:50% 100%;will-change:transform}
.hn-rig{position:absolute;left:50%;bottom:0;height:260px;transform-origin:50% 100%}
.hn-pose{position:absolute;inset:0;display:none}.hn-pose.on{display:block}
.hn-pose>img,.hn-head,.hn-head>img{position:absolute;max-width:none;pointer-events:none;-webkit-user-drag:none}
.hn-head>img{left:0;top:0;width:100%;height:100%}
.hn-eyes{position:absolute;left:0;top:0;overflow:visible}
.hn-img{position:absolute;left:50%;bottom:0;height:100%;width:auto;max-width:none;transform:translateX(-50%);pointer-events:none;-webkit-user-drag:none;display:none}
.hn.skin .hn-img{display:block}.hn.skin .hn-rig{display:none}
.hn-shadow{position:absolute;left:50%;bottom:2px;width:46px;height:8px;margin-left:-23px;border-radius:50%;background:#1b2a4a;opacity:.15}
.hn-fxl{position:fixed;inset:0;z-index:62;pointer-events:none;overflow:hidden;contain:strict}
.hn-fxl img{position:absolute;left:0;top:0;width:auto;max-width:none;will-change:transform,opacity;transform-origin:50% 50%;-webkit-user-drag:none}
.hn:focus-visible{outline:2px solid #5B42AE;outline-offset:2px;border-radius:16px}
.hn.held{cursor:grabbing;z-index:63}
.hn.perch{right:auto;bottom:auto;z-index:62;clip-path:inset(-80px -80px 30% -80px)}.hn.perch .hn-shadow{display:none}
.hn.perch.think .hn-stage{animation:hn-think-bob 1.6s ease-in-out infinite}
.hn.perch.think [data-part=head]{animation:hn-think-tilt 2.4s ease-in-out infinite}
.hn.perch.think::after{content:"";position:absolute;left:58%;top:-26px;width:34px;height:22px;border-radius:12px;background:#fff;border:1.5px solid #1d2a48;
  background-image:radial-gradient(circle,#1d2a48 2.2px,transparent 2.6px),radial-gradient(circle,#1d2a48 2.2px,transparent 2.6px),radial-gradient(circle,#1d2a48 2.2px,transparent 2.6px);
  background-repeat:no-repeat;background-size:8px 8px;background-position:5px 6px,12px 6px,19px 6px;animation:hn-think-dots 1.2s steps(1) infinite}
@keyframes hn-think-bob{0%,100%{translate:0 0}50%{translate:0 -3px}}
@keyframes hn-think-tilt{0%,100%{rotate:0deg}30%{rotate:-7deg}70%{rotate:5deg}}
@keyframes hn-think-dots{0%{background-size:8px 8px,0 0,0 0}33%{background-size:8px 8px,8px 8px,0 0}66%{background-size:8px 8px,8px 8px,8px 8px}}
@media(prefers-reduced-motion:reduce){.hn.perch.think .hn-stage,.hn.perch.think [data-part=head],.hn.perch.think::after{animation:none}}
.hn-rail{display:none;position:absolute;left:0;right:0;top:calc(70% - 19px);height:22px;pointer-events:none}.hn.perch .hn-rail{display:block}.hn.perch [data-part=armL],.hn.perch [data-part=armR]{visibility:hidden}
/* on a phone the chat fills the screen: Haneul leans on the top edge of the message box instead (right side, over the
   send button), and the conversation keeps room under its last message so nothing hides behind Haneul */
@media(max-width:640px){.hlai.hn-perched .hlai-log{padding-bottom:84px}.hlai.hn-perched .hlai-note{padding-right:60px}.hn.perch{z-index:91}}
/* the speech bubble: small and round, with a curved tail pointing down at Haneul (to the right, or to the left when
   Haneul stands on the left), like a comic's speech balloon; the name is only for screen readers */
.hn-bub{position:fixed;z-index:64;max-width:min(190px,62vw);padding:8px 13px;border-radius:20px;background:#fff;color:#1d2a48;box-shadow:0 4px 14px rgba(20,30,60,.13);border:1.5px solid #1d2a48;
  font:500 13px/1.42 "Pretendard Variable",Pretendard,system-ui,sans-serif;word-break:keep-all;opacity:0;transform:translateY(6px) scale(.92);transform-origin:85% 100%;transition:opacity .18s,transform .24s cubic-bezier(.3,1.6,.6,1);pointer-events:none}
.hn-bub::before,.hn-bub::after{content:"";position:absolute;bottom:-10px;right:22px;width:14px;height:12px;background:#1d2a48;clip-path:polygon(0 0,100% 0,100% 100%)}
.hn-bub::after{bottom:-7px;right:24px;width:10px;height:9px;background:#fff}
.hn-bub.left{transform-origin:15% 100%}
.hn-bub.left::before{right:auto;left:22px;clip-path:polygon(0 0,100% 0,0 100%)}.hn-bub.left::after{right:auto;left:24px;clip-path:polygon(0 0,100% 0,0 100%)}
.hn-bub b{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
@media(max-width:640px){.hn-bub{max-width:min(170px,58vw);font-size:12.5px;padding:7px 12px}}
.hn-bub.on{opacity:1;transform:none}
html[data-theme="dark"] .hn-bub{background:#22283a;color:#e9ecf5;border-color:#8fc9ef}html[data-theme="dark"] .hn-bub::before{background:#8fc9ef}html[data-theme="dark"] .hn-bub::after{background:#22283a}
html.hn-on .hlai-btn{display:none!important}
.hn-skin{display:grid;gap:10px;margin-top:14px}
.hn-skin-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:8px}
.hn-skin-slot{position:relative;display:grid;gap:4px;justify-items:center;padding:8px;border:1.5px dashed var(--line,#d5dbe6);border-radius:12px;font-size:12.5px;cursor:pointer;text-align:center}
.hn-skin-slot img{width:72px;height:72px;object-fit:contain}
.hn-skin-slot input{position:absolute;opacity:0;width:1px;height:1px}
.hn-skin-slot:focus-within{outline:2px solid #5B42AE;outline-offset:2px}
.hn-skin-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.hn-skin-row input[type=text]{min-height:36px;padding:0 10px;border:1px solid var(--line,#d5dbe6);border-radius:8px;font:inherit;background:transparent;color:inherit}
@media(max-width:640px){.hn{width:48px;height:60px;right:4px}.hn-stage{height:54px}.hn-shadow{width:34px;margin-left:-17px}html.hlx-has-tabs .hn{bottom:calc(66px + env(safe-area-inset-bottom,0px))}}
@media print{.hn,.hn-bub,.hn-fxl{display:none!important}}`;

  /* the effects: pieces cut from the same drawings, each its own picture, flying in a layer of their own */
  const FXN=['sparkle','drop-a','drop-b','pixels-a','pixels-b','pixels-c','cloud','lines-l','lines-r','zz'];
  const fxSrc=k=>`${ROOT}logo/haneul/fx-${k}.webp?v=${VER}`;
  const FXOFF='hlHaneulFxOff',fxOff=()=>{try{return localStorage.getItem(FXOFF)==='1';}catch(e){return false;}};
  const EYE='#1b2346',NS='http://www.w3.org/2000/svg';

  let live=null;   /* the running mascot: {el, bub, reload(), home()} */
  function start(aiBtn){
    if(document.querySelector('.hn'))return;
    if(!document.getElementById('hnCss')){const sheet=document.createElement('style');sheet.id='hnCss';sheet.textContent=css;document.head.append(sheet);}
    const el=document.createElement('button');el.type='button';el.className='hn';
    const rigSrc=(p,n)=>`${ROOT}logo/haneul/rig/${p}-${n}.webp?v=${VER}`;
    /* the puppet: one set of parts per pose, each part placed at its own box with its joint as the turning point */
    const poseHtml=p=>{const R=RIG[p];return `<div class="hn-pose" data-pose="${p}" style="width:${R.w}px">`+ORDER.filter(n=>R.layers[n]).map(n=>{const L=R.layers[n],o=L.px!=null?`transform-origin:${(L.px-L.x).toFixed(1)}px ${(L.py-L.y).toFixed(1)}px;`:'';
      const box=`left:${L.x}px;top:${L.y}px;width:${L.w}px;height:${L.h}px;${o}`;
      return n==='head'?`<div class="hn-head" data-part="head" style="${box}"><img alt="" draggable="false" src="${rigSrc(p,'head')}">${R.eyes.length?`<svg class="hn-eyes" width="${L.w}" height="${L.h}" viewBox="${L.x} ${L.y} ${L.w} ${L.h}" aria-hidden="true"><g class="hn-blush" opacity="0" fill="#f4a7b9">${R.eyes.map(([x,y],i)=>`<ellipse cx="${x+(i?6:-6)}" cy="${y+R.er*2.1}" rx="${R.er*1.15}" ry="${R.er*.6}"/>`).join('')}</g><g class="hn-eye-g"></g></svg>`:''}</div>`
        :`<img alt="" draggable="false" data-part="${n}" src="${rigSrc(p,n)}" style="${box}">`;}).join('')+'</div>';};
    el.innerHTML=`<span class="hn-shadow"></span><span class="hn-rail" aria-hidden="true">${RAIL}</span><span class="hn-stage"><span class="hn-rig" style="width:200px">${POSES.map(poseHtml).join('')}</span><img class="hn-img" alt="" draggable="false"></span>`;
    const bub=document.createElement('div');bub.className='hn-bub';bub.setAttribute('role','status');bub.setAttribute('aria-live','polite');
    const layer=document.createElement('div');layer.className='hn-fxl';layer.setAttribute('aria-hidden','true');
    document.body.append(el,layer,bub);document.documentElement.classList.add('hn-on');
    const q=s=>el.querySelector(s);
    const stage=q('.hn-stage'),rigEl=q('.hn-rig'),img=q('.hn-img'),shadow=q('.hn-shadow');
    const poseEl={},partEl={},eyeG={},blush={};
    for(const p of POSES){poseEl[p]=el.querySelector(`.hn-pose[data-pose="${p}"]`);partEl[p]={};
      poseEl[p].querySelectorAll('[data-part]').forEach(n=>partEl[p][n.dataset.part]=n);eyeG[p]=poseEl[p].querySelector('.hn-eye-g');blush[p]=poseEl[p].querySelector('.hn-blush');}
    const label=()=>{el.setAttribute('aria-label',t().open(nameOf()));el.title=nameOf();};label();window.HL_I18N?.ready?.then(label);
    const still=reduce();

    /* own pictures, if any: the whole picture moves instead of the parts */
    let pics={},skin=false;
    function reload(){skin=!!readSkin();pics=sprites();el.classList.toggle('skin',skin);for(const u of Object.values(pics)){const i=new Image();i.src=u;}label();shownPose='';show();}
    let scale=92/260;const measure=()=>{const h=stage.clientHeight;if(h)scale=h/260;};
    /* sized while hidden (the app's start screen) it would keep the desktop size: measure again whenever the stage changes size */
    try{new ResizeObserver(()=>{measure();kick();}).observe(stage);}catch(e){}

    /* every moving thing is a spring: the body's squash (sx, sy) and lean (rot), the head's lag (hr, hy), each limb, the
       eyes' look (ex, ey) and lids (lid) */
    const S={sx:new Spring(1,260,14),sy:new Spring(1,260,14),rot:new Spring(0,120,12),hr:new Spring(0,70,7),hy:new Spring(0,160,11),
      armL:new Spring(0,140,10),armR:new Spring(0,140,10),legL:new Spring(0,220,16),legR:new Spring(0,220,16),liftL:new Spring(0,260,18),liftR:new Spring(0,260,18),
      ex:new Spring(0,90,13),ey:new Spring(0,90,13),lid:new Spring(1,500,30),blush:new Spring(0,40,12)};
    /* where it stands: x is how far left of its corner (px, ≤0), y its height above the ground (px, ≤0) */
    /* what has been done with Haneul on this device, for the home page's hidden achievements (home-show.js) */
    const ach=k=>{try{const a=JSON.parse(localStorage.getItem('hlHaneulAch')||'{}')||{};if(!a[k]){a[k]=1;localStorage.setItem('hlHaneulAch',JSON.stringify(a));}}catch(e){}};
    let X=0,Y=0,vx=0,vy=0,flying=false,home=0;
    try{home=Math.min(0,Number(localStorage.getItem(SPOT))||0);}catch(e){}
    X=home;
    let mood='idle',moodUntil=0,lastInput=performance.now(),nextBlink=performance.now()+2500,blinkT=-1,nextIdle=performance.now()+5000,running=false;
    let pointer=null,look=null,press=null,held=null,last=performance.now(),t0=performance.now(),open=false,walk=null,waveUntil=0,lastWave=0,phase=0,shownPose='',facing=1;
    let tapTimer=0,lastTapAt=0,pet={rev:[],dir:0,lastX:0,until:0},shook=0,dizzyUntil=0,yawnUntil=0,holdOnUntil=0,hiddenAt=0;
    const parts=[];let nextZ=0,nextSweat=0,nextTwinkle=0,nextPetFx=0;
    for(const k of FXN){const i=new Image();i.src=fxSrc(k);}

    const maxLeft=()=>{const w=el.offsetWidth||80,right=parseFloat(getComputedStyle(el).right)||12;return -Math.max(0,innerWidth-w-right-8);};

    /* which drawing: asleep, in the air or delighted (jump), waving, or the standing one */
    function pose(now){
      if(mood==='sleep')return'sleep';
      if(mood==='happy'||mood==='cheer'||(flying&&!held)||(Y<-8&&!held))return'jump';
      if(now<waveUntil&&!held&&!walk)return'wave';
      return'walk';
    }
    function show(){const now=performance.now(),p=pose(now);
      if(skin){const u=pics[p]||pics.walk;if(img.dataset.src!==u){img.src=u;img.dataset.src=u;}return;}
      if(p!==shownPose){if(shownPose)poseEl[shownPose].classList.remove('on');poseEl[p].classList.add('on');rigEl.style.width=RIG[p].w+'px';
        if(shownPose&&!still){S.sy.v-=1.6;S.sx.v+=1.6;}shownPose=p;}}
    function setMood(m,ms){mood=m;moodUntil=ms?performance.now()+ms:0;show();kick();}
    function hop(power){if(still)return;walk=null;vy=-(power||150)*1.7;flying=true;S.sy.v-=3;S.sx.v+=3;kick();}
    let bubTimer=0;
    /* on the chat panel 하늘이 keeps quiet (the chat is busy enough) and speaks only when petted */
    function say(text,ms,petted){if(!text||open&&!petted)return;bub.innerHTML='';const b=document.createElement('b');b.textContent=nameOf();bub.append(b,document.createTextNode(text));
      place();bub.classList.add('on');clearTimeout(bubTimer);bubTimer=setTimeout(()=>bub.classList.remove('on'),ms||3200);}
    function place(){const r=el.getBoundingClientRect(),left=r.left+r.width/2<innerWidth*0.45;bub.classList.toggle('left',left);
      if(left){bub.style.left=Math.max(8,r.left+r.width*0.3)+'px';bub.style.right='auto';}else{bub.style.right=Math.max(8,innerWidth-r.right+r.width*0.3)+'px';bub.style.left='auto';}
      bub.style.bottom=Math.max(8,innerHeight-r.top+10)+'px';}

    /* ── effects ── */
    function emit(k,o){if(still||fxOff()||parts.length>40)return;const i=document.createElement('img');i.src=fxSrc(k);i.alt='';i.draggable=false;layer.append(i);
      parts.push({i,k,x:o.x,y:o.y,vx:o.vx||0,vy:o.vy||0,g:o.g||0,rot:o.rot||0,vr:o.vr||0,s:o.s||0.42,life:o.life||1,age:-(o.delay||0),pop:o.pop!==false,tw:!!o.tw,flip:!!o.flip,w:0,h:0});i.style.opacity='0';kick();}
    const spot=()=>{const r=stage.getBoundingClientRect();return{cx:r.left+r.width/2,top:r.top,head:r.top+r.height*0.3,foot:r.bottom,w:r.width,h:r.height};};
    function burst(n){const P=spot();
      for(let j=0;j<Math.min(4,1+n/4);j++){const side=j%2?1:-1;emit('sparkle',{x:P.cx+side*rnd(P.w*0.45,P.w*0.75),y:P.head+rnd(-P.h*0.35,P.h*0.4),life:rnd(0.7,1.1),tw:true,vr:rnd(-60,60),s:rnd(0.36,0.5),delay:j*0.08});}
      for(let j=0;j<Math.min(4,n/4);j++){const side=j%2?1:-1;emit(j%2?'drop-a':'drop-b',{x:P.cx+side*P.w*0.4,y:P.head,vx:side*rnd(60,120),vy:-rnd(90,170),g:520,vr:side*rnd(90,240),life:rnd(0.8,1.1),flip:side>0});}
      for(let j=0;j<Math.min(3,n/5);j++){const side=j%2?-1:1;emit(['pixels-a','pixels-b','pixels-c'][j%3],{x:P.cx+side*P.w*0.45,y:P.head+P.h*0.2,vx:side*rnd(40,90),vy:-rnd(60,130),g:380,life:rnd(0.9,1.3),s:rnd(0.32,0.42),flip:side<0});}
      lines();}
    function lines(){const P=spot();emit('lines-l',{x:P.cx-P.w*0.2,y:P.foot+4,vy:30,life:0.45,s:0.4,pop:false});emit('lines-r',{x:P.cx+P.w*0.2,y:P.foot+2,vy:30,life:0.45,s:0.4,pop:false});}
    function dust(){const P=spot();for(const side of[-1,1])emit(side<0?'pixels-c':'pixels-a',{x:P.cx+side*P.w*0.35,y:P.foot-4,vx:side*rnd(30,60),vy:-rnd(20,50),g:200,life:0.6,s:0.3,flip:side<0});}
    function drift(){const P=spot(),left=Math.random()<0.5;emit('cloud',{x:P.cx+(left?-1:1)*P.w*0.9,y:P.foot-rnd(4,P.h*0.4),vx:(left?1:-1)*rnd(8,14),life:6,s:rnd(0.4,0.5),pop:false});}
    function zee(){const P=spot();emit('zz',{x:P.cx+P.w*0.42,y:P.head-P.h*0.15,vx:rnd(4,10),vy:-rnd(12,18),life:2.2,s:rnd(0.32,0.42),vr:rnd(-8,8)});}
    function sweatDrop(){const P=spot();emit('drop-a',{x:P.cx+P.w*0.42,y:P.head-P.h*0.05,vy:8,g:40,life:1.2,s:0.4,rot:-20,flip:true});}
    function twinkle(near){const P=spot(),side=Math.random()<0.5?-1:1;emit('sparkle',{x:P.cx+side*rnd(P.w*(near?0.3:0.5),P.w*(near?0.5:0.7)),y:P.head+rnd(-P.h*0.3,P.h*0.2),life:0.8,tw:true,s:rnd(0.28,0.38)});}
    function stepFx(dt,now){
      if(mood==='sleep'&&now>nextZ){zee();nextZ=now+1500;}
      if(mood==='sad'&&now>nextSweat){sweatDrop();nextSweat=now+1100;}
      if((mood==='happy'||mood==='cheer')&&now>nextTwinkle){twinkle();nextTwinkle=now+260;}
      if(now<pet.until&&now>nextPetFx){twinkle(true);nextPetFx=now+420;}
      for(let j=parts.length-1;j>=0;j--){const p=parts[j];p.age+=dt;if(p.age<0)continue;
        if(p.age>p.life){p.i.remove();parts.splice(j,1);continue;}
        if(!p.w&&p.i.naturalWidth){p.w=p.i.naturalWidth*p.s;p.h=p.i.naturalHeight*p.s;p.i.style.width=p.w.toFixed(1)+'px';}
        p.vy+=p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.rot+=p.vr*dt;
        const f=p.age/p.life,inn=p.pop?Math.min(1,p.age/0.14):1,sc=p.pop&&p.age<0.14?0.4+0.6*inn+0.25*Math.sin(inn*Math.PI):1,
          tw=p.tw?0.75+0.25*Math.sin(p.age*22):1,op=Math.min(inn,1-Math.max(0,(f-0.6)/0.4))*(p.k==='cloud'?Math.min(1,p.age,p.life-p.age):1);
        p.i.style.opacity=Math.max(0,op).toFixed(2);
        p.i.style.transform=`translate(${(p.x-p.w/2).toFixed(1)}px,${(p.y-p.h/2).toFixed(1)}px) rotate(${p.rot.toFixed(1)}deg) scale(${((p.flip?-1:1)*sc*tw).toFixed(3)},${(sc*tw).toFixed(3)})`;}
    }

    /* ── the eyes: dots that blink and look about; ^^ when pleased, ‿ ‿ when petted, spirals when dizzy, wide when held ── */
    let eyeKind='',eyeEls=[];
    function eyesFor(p,kind){const g=eyeG[p];if(!g)return;const R=RIG[p],r=R.er;
      if(g.dataset.kind!==kind){g.dataset.kind=kind;
        g.innerHTML=R.eyes.map(([x,y])=>kind==='dot'?`<g transform="translate(${x} ${y})"><ellipse rx="${r}" ry="${r}" fill="${EYE}"/></g>`
          :kind==='happy'?`<g transform="translate(${x} ${y})"><path d="M${-r*1.2} ${r*.5} Q0 ${-r*1.5} ${r*1.2} ${r*.5}" fill="none" stroke="${EYE}" stroke-width="${r*.6}" stroke-linecap="round"/></g>`
          :kind==='calm'?`<g transform="translate(${x} ${y})"><path d="M${-r*1.1} ${-r*.2} Q0 ${r*1.2} ${r*1.1} ${-r*.2}" fill="none" stroke="${EYE}" stroke-width="${r*.55}" stroke-linecap="round"/></g>`
          :`<g transform="translate(${x} ${y})"><path class="hn-spin" d="M0 0m${-r*.3} 0a${r*.3} ${r*.3} 0 1 1 ${r*.6} 0a${r*.6} ${r*.6} 0 1 1 ${-r*1.2} 0a${r*.95} ${r*.95} 0 1 1 ${r*1.9} 0" fill="none" stroke="${EYE}" stroke-width="${r*.38}" stroke-linecap="round"/></g>`).join('');}
      eyeEls=[...g.children];eyeKind=kind;}

    function frame(now){
      const dt=Math.min(0.033,(now-last)/1000);last=now;const T=(now-t0)/1000;
      if(mood!=='idle'&&moodUntil&&now>moodUntil)setMood('idle');
      if(mood==='idle'&&!held&&!open&&!walk&&!flying){const quiet=now-lastInput;
        if(quiet>45000)setMood('sleep');else if(quiet>30000&&!yawnUntil){yawnUntil=now+1800;say(t().yawn,1600);}}
      if(yawnUntil&&now>yawnUntil+4000&&now-lastInput<30000)yawnUntil=0;
      /* flight: thrown, dropped or hopping; it lands on the ground and bounces off the sides of the screen */
      if(held){X=held.x;Y=held.y;}
      else if(flying||Y<0){vy+=1800*dt;X+=vx*dt;Y+=vy*dt;const ml=maxLeft();
        if(X<ml){X=ml;vx=Math.abs(vx)*0.45;S.rot.v+=40;}if(X>0){X=0;vx=-Math.abs(vx)*0.45;S.rot.v-=40;}
        if(Y>=0){const hit=vy;Y=0;vy=0;vx*=0.3;flying=false;S.sy.v-=Math.min(9,hit/120);S.sx.v+=Math.min(9,hit/120);
          if(hit>700)dust();if(hit>1500||shook>=4||now<dizzyUntil){dizzyUntil=Math.max(dizzyUntil,now+2600);say(t().dizzy,2000);ach('dizzy');}shook=0;
          if(Math.abs(vx)<5){vx=0;home=X;try{localStorage.setItem(SPOT,String(Math.round(home)));}catch(e){}}}}
      else if(vx){X+=vx*dt;vx*=Math.pow(0.02,dt);if(Math.abs(vx)<4){vx=0;home=X;try{localStorage.setItem(SPOT,String(Math.round(home)));}catch(e){}}}
      /* the walk: a few steps to one side and back to its spot, legs and arms in turn */
      let bob=0,lean=0;
      if(walk&&!held){X+=walk.dir*34*dt;phase+=dt*10;facing=walk.dir;
        const ml=maxLeft();if((walk.dir<0&&(X<=walk.to||X<=ml))||(walk.dir>0&&(X>=walk.to||X>=0))){X=clamp(walk.to,ml,0);
          if(walk.back!=null){walk={dir:walk.back>X?1:-1,to:walk.back,back:null};}else{walk=null;}}
        bob=-Math.abs(Math.sin(phase))*2.4;lean=Math.sin(phase)*3;}
      else{phase=0;}
      const dizzy=now<dizzyUntil,petting=now<pet.until,sleeping=mood==='sleep',sad=mood==='sad',yawning=now<yawnUntil;
      /* the body: breathe, stretch in the air, squash on landing */
      const breathe=sleeping?Math.sin(T*1.1)*0.03:Math.sin(T*1.9)*0.016;
      S.sy.target=1+breathe+(held?0.06:clamp(-vy/4200,-0.1,0.14))-(sad?0.05:0)+(yawning?0.04*Math.sin(Math.min(1,(yawnUntil-now)/1800)*Math.PI):0);S.sx.target=1/S.sy.target;
      /* the lean: toward the pointer a little, into the hand when petted, swaying when dizzy or held */
      let rotT=0,cx=0,cy=0;{const r=el.getBoundingClientRect();cx=r.left+r.width/2;cy=r.top+r.height*0.35;}
      const tgt=look&&now<look.until?look:pointer;
      if(tgt&&!sleeping){const ax=tgt.x-cx;rotT=clamp(ax/80,-4,4);}
      rotT+=lean;
      if(sleeping)rotT=-3+Math.sin(T*1.1)*1.5;
      if(held)rotT=clamp(held.vx*0.02,-28,28);
      if(dizzy)rotT=Math.sin(T*7)*9;
      if(petting)rotT=pet.dir*5+Math.sin(T*9)*2;
      if(sad)rotT+=(now<moodUntil-1400?Math.sin(now/55)*4:0)-3;
      S.rot.target=rotT;
      /* the head lags behind the body and nods with the steps */
      S.hr.target=-S.rot.v*0.05+Math.sin(T*1.3)*1.2+(petting?pet.dir*6:0)+(sad?-4:0)+(yawning?-6:0);
      S.hy.target=(1-S.sy.x)*60+bob*0.6+(sad?3:0)+(held?-2:0);
      /* the limbs */
      const sw=Math.sin(phase),idleA=Math.sin(T*1.7)*3;
      let aL=idleA,aR=-idleA,lL=0,lR=0,uL=0,uR=0;
      if(walk&&!held){aL=-sw*18;aR=-sw*18;lL=sw*15;lR=sw*15;uL=-Math.max(0,sw)*5;uR=-Math.max(0,-sw)*5;}
      if(held){const sway=Math.sin(T*6)*6+clamp(held.vx*0.03,-25,25);aL=45+sway;aR=-45+sway;lL=sway*1.4+8;lR=sway*1.4-8;}
      if(flying&&!held){aL=50;aR=-50;lL=12;lR=-12;}
      if(now<holdOnUntil){aL=60+Math.sin(T*18)*8;aR=-60-Math.sin(T*18)*8;}
      if(petting){aL=20+Math.sin(T*8)*6;aR=-20-Math.sin(T*8)*6;}
      if(dizzy){aL=25*Math.sin(T*5);aR=-25*Math.sin(T*5+1);}
      if(yawning){const k=Math.sin(Math.min(1,(yawnUntil-now)/1800)*Math.PI);aL=70*k;aR=-70*k;}
      if(sad){aL=-12;aR=12;}
      /* on the chat panel: leaning on its top edge */
      /* the arms hang behind the panel; the forearms on the edge are their own layer (.hn-rail), as one leans on a railing */
      if(open&&!dizzy){aL=0;aR=0;lL=0;lR=0;}
      if(shownPose==='wave'&&!open){aR=Math.sin(T*9)*22-6;aL=idleA;}
      if(mood==='idle'&&!walk&&!held&&!flying&&Math.sin(T*0.6)>0.97)lR=Math.sin(T*20)*5;   /* a foot tap now and then */
      S.armL.target=aL;S.armR.target=aR;S.legL.target=lL;S.legR.target=lR;S.liftL.target=uL;S.liftR.target=uR;
      /* the eyes: look at what is going on, blink every few seconds */
      if(tgt&&!sleeping&&!held){const ax=tgt.x-cx,ay=tgt.y-cy,d=Math.hypot(ax,ay)||1,m=Math.min(1,d/240);S.ex.target=ax/d*m*3.2*(walk&&facing>0?-1:1);S.ey.target=ay/d*m*2.4;}
      else{S.ex.target=walk?2:Math.sin(T*0.4)>0.85?2.5:Math.sin(T*0.4)<-0.85?-2.5:0;S.ey.target=held?-1:0;}
      if(now>nextBlink&&blinkT<0){blinkT=0;nextBlink=now+2200+Math.random()*3800;}
      if(blinkT>=0){blinkT+=dt;S.lid.snap(blinkT<0.07?1-blinkT/0.07*0.9:blinkT<0.16?0.1+(blinkT-0.07)/0.09*0.9:1);if(blinkT>=0.16){blinkT=-1;S.lid.snap(1);}}
      S.blush.target=petting||mood==='happy'||mood==='cheer'?1:0;
      /* wave when the pointer comes close; something to do now and then */
      const near=pointer&&Math.hypot(pointer.x-cx,pointer.y-cy)<170;
      if(near&&!open&&mood==='idle'&&!held&&!walk&&!petting&&!flying&&now-lastWave>9000){waveUntil=now+1600;lastWave=now;twinkle();if(Math.random()<0.35)say(pickOne(t().hi),1800);}
      if(!held&&!open&&mood==='idle'&&!walk&&!flying&&!petting&&!dizzy&&now>nextIdle){const c=Math.random(),ml=maxLeft();
        if(c<0.22)hop(70);
        else if(c<0.62&&!matchMedia('(pointer:coarse)').matches){const to=clamp(home+rnd(-110,-30),ml,0);walk={dir:to<X?-1:1,to,back:home};}
        else if(c<0.75){waveUntil=now+1300;}
        else if(c<0.88){look={x:cx+rnd(-300,300),y:cy+rnd(-200,40),until:now+1400};}
        else drift();
        nextIdle=now+5000+Math.random()*8000;}
      for(const s of Object.values(S))s.step(dt);
      stepFx(dt,now);
      show();render(now,bob);
      if(document.hidden||still){running=false;return;}
      requestAnimationFrame(frame);
    }
    function render(now,bob){
      const sx=still?1:S.sx.x,sy=still?1:S.sy.x,rr=still?0:S.rot.x;
      stage.style.transform=`translate(0,${(bob||0).toFixed(2)}px) rotate(${rr.toFixed(2)}deg) scale(${sx.toFixed(3)},${sy.toFixed(3)})`;
      const flip=!skin&&facing>0&&walk?-1:1;
      if(skin)img.style.transform=`translateX(-50%)${flip<0?' scaleX(-1)':''}`;
      else{rigEl.style.transform=`translateX(-50%) scale(${(scale*flip).toFixed(4)},${scale.toFixed(4)})`;
        const P=partEl[shownPose]||{};const deg=v=>still?0:v;
        if(P.head)P.head.style.transform=`translateY(${deg(S.hy.x).toFixed(2)}px) rotate(${deg(S.hr.x).toFixed(2)}deg)`;
        if(P.armL)P.armL.style.transform=`rotate(${deg(S.armL.x).toFixed(2)}deg)`;
        if(P.armR)P.armR.style.transform=`rotate(${deg(S.armR.x).toFixed(2)}deg)`;
        if(P.legL)P.legL.style.transform=`translateY(${deg(S.liftL.x).toFixed(2)}px) rotate(${deg(S.legL.x).toFixed(2)}deg)`;
        if(P.legR)P.legR.style.transform=`translateY(${deg(S.liftR.x).toFixed(2)}px) rotate(${deg(S.legR.x).toFixed(2)}deg)`;
        if(eyeG[shownPose]){const dizzy=now<dizzyUntil,petting=now<pet.until;
          const kind=dizzy?'spin':petting?'calm':(mood==='happy'||mood==='cheer')?'happy':'dot';eyesFor(shownPose,kind);
          const wide=held||mood==='surprise'?1.15:1;
          eyeEls.forEach((g,i)=>{const [x,y]=RIG[shownPose].eyes[i];
            g.setAttribute('transform',kind==='dot'?`translate(${(x+S.ex.x).toFixed(2)} ${(y+S.ey.x).toFixed(2)}) scale(${wide},${(wide*S.lid.x).toFixed(3)})`
              :kind==='spin'?`translate(${x} ${y}) rotate(${((now/3)%360)*(i?1:-1)})`:`translate(${x} ${y})`);});
          if(blush[shownPose])blush[shownPose].setAttribute('opacity',(S.blush.x*0.75).toFixed(2));}}
      const lift=Math.min(1,-Y/80);shadow.style.transform=`translateX(${0}px) scaleX(${(1-lift*0.5).toFixed(3)})`;shadow.style.opacity=(0.15*(1-lift*0.7)).toFixed(3);
      const ox=open?0:still?home:X,oy=open?0:still?0:Y;
      el.style.transform=Math.abs(ox)>0.05||Math.abs(oy)>0.05?`translate(${ox.toFixed(1)}px,${oy.toFixed(1)}px)`:'';
      shadow.style.transform=`translateY(${(-oy).toFixed(1)}px) scaleX(${(1-lift*0.5).toFixed(3)})`;
    }
    function kick(){if(still){show();render(performance.now());return;}if(!running){running=true;last=performance.now();requestAnimationFrame(frame);}}
    function wake(){const was=mood==='sleep';lastInput=performance.now();yawnUntil=yawnUntil&&performance.now()<yawnUntil?yawnUntil:0;
      if(was){setMood('surprise',900);hop(110);say(t().wake,1800);}kick();}

    /* ── the pointer: looks, petting by rubbing the head, press-and-hold to carry, throw ── */
    const overHead=e=>{const r=stage.getBoundingClientRect();return e.clientX>r.left&&e.clientX<r.right&&e.clientY>r.top&&e.clientY<r.top+r.height*0.62;};
    function rub(e){const now=performance.now(),dx=e.clientX-pet.lastX;pet.lastX=e.clientX;if(Math.abs(dx)<3)return;
      const d=dx>0?1:-1;if(d!==pet.dir){pet.dir=d;pet.rev.push(now);}pet.rev=pet.rev.filter(x=>now-x<900);
      if(pet.rev.length>=3){clearTimeout(tapTimer);tapTimer=0;const first=now>=pet.until;pet.until=now+1400;lastInput=now;
        if(mood==='sleep'){mood='idle';}if(first&&(open||Math.random()<0.6))say(pickOne(t().pet),1400,true);ach('pet');kick();}}
    addEventListener('pointermove',e=>{pointer={x:e.clientX,y:e.clientY};if(held||press)return;
      if(e.pointerType==='mouse'&&!e.buttons&&overHead(e))rub(e);wake();},{passive:true});
    /* a touch wakes it only after the tap has gone through: content appearing mid-tap makes iOS drop the click */
    addEventListener('pointerdown',e=>{if(el.contains(e.target))return;look={x:e.clientX,y:e.clientY,until:performance.now()+1200};
      if(e.pointerType==='mouse')wake();else lastInput=performance.now();},{passive:true});
    addEventListener('pointerup',e=>{if(e.pointerType!=='mouse'&&!el.contains(e.target))setTimeout(wake,400);},{passive:true});
    addEventListener('keydown',wake,{passive:true});
    let lastScroll=scrollY,lastScrollT=performance.now();
    addEventListener('scroll',()=>{const now=performance.now(),v=Math.abs(scrollY-lastScroll)/Math.max(16,now-lastScrollT)*1000;lastScroll=scrollY;lastScrollT=now;lastInput=now;
      if(v>2500&&now>holdOnUntil+3000&&mood!=='sleep'){holdOnUntil=now+900;S.sy.v-=2;if(Math.random()<0.3)say(t().whoa,1200);kick();}},{passive:true});
    document.addEventListener('focusin',e=>{const r=e.target?.getBoundingClientRect?.();if(r&&!el.contains(e.target))look={x:r.left+r.width/2,y:r.top+r.height/2,until:performance.now()+2000};});
    document.addEventListener('visibilitychange',()=>{if(document.hidden){hiddenAt=performance.now();return;}
      if(hiddenAt&&performance.now()-hiddenAt>90000&&!open){lastInput=performance.now();if(mood==='sleep')mood='idle';waveUntil=performance.now()+1800;lastWave=performance.now();say(t().back,1800);}kick();});
    addEventListener('resize',()=>{measure();home=clamp(home,maxLeft(),0);if(!held&&!flying){X=clamp(X,maxLeft(),0);}kick();});

    /* a press is one of three things, told apart by what happens before the hold time: it moves (a rub, which pets and
       never opens the chat), it stays still past the hold (picked up), or it lifts quickly in place (a tap). A tap opens
       the chat only after a short wait, so a second tap (double tap: back to the corner) or a rub just before it cancels it */
    el.addEventListener('pointerdown',e=>{if(e.button!==0)return;el.setPointerCapture?.(e.pointerId);walk=null;wake();
      press={x:e.clientX,y:e.clientY,t:performance.now(),moved:false,touch:e.pointerType!=='mouse',timer:setTimeout(()=>grab(e.clientX,e.clientY),380)};pet.lastX=e.clientX;});
    function grab(px,py){if(!press)return;clearTimeout(press.timer);const p=press;press=null;
      held={ox:px-X,oy:py-Y,x:X,y:Y-14,vx:0,vy:0,t:performance.now(),lx:px,ly:py,lastDir:0};el.classList.add('held');
      S.sy.v+=3;S.sx.v-=3;if(navigator.vibrate)try{navigator.vibrate(12);}catch(e){}say(pickOne(t().hold),1400);kick();}
    el.addEventListener('pointermove',e=>{
      if(press){const d=Math.hypot(e.clientX-press.x,e.clientY-press.y);
        if(d>6){press.moved=true;clearTimeout(press.timer);}if(press.moved&&overHead(e))rub(e);return;}
      if(!held)return;const now=performance.now(),dt=Math.max(8,now-held.t);
      const nx=e.clientX-held.ox,ny=Math.min(0,e.clientY-held.oy-14);
      const ivx=(nx-held.x)/dt*1000,ivy=(ny-held.y)/dt*1000;held.vx=held.vx*0.5+ivx*0.5;held.vy=held.vy*0.5+ivy*0.5;
      /* shaking: fast turns one after another (a pause starts the count again); four make it dizzy right in the hand */
      const d=Math.sign(ivx);if(Math.abs(ivx)>700&&d&&d!==held.lastDir){if(now-(held.flipAt||0)>650)shook=0;held.lastDir=d;held.flipAt=now;shook++;
        if(shook>=4&&now>dizzyUntil){dizzyUntil=now+2600;say(t().dizzy,2000);ach('dizzy');S.rot.v+=60;shook=0;}}
      held.x=clamp(nx,maxLeft(),0);held.y=Math.max(ny,-(innerHeight-130));held.t=now;
      /* «high up» only once it is really lifted, not while it is carried along the ground */
      if(!held.high&&held.y<-Math.min(160,innerHeight*0.25)){held.high=true;say(t().high,1400);}
      kick();});
    const release=e=>{
      if(press){clearTimeout(press.timer);const p=press;press=null;
        if(!p.moved&&e.type==='pointerup')tap();return;}
      if(!held)return;const h=held;held=null;el.classList.remove('held');
      X=h.x;Y=h.y;vx=clamp(h.vx,-2600,2600);vy=clamp(h.vy,-2600,2600);flying=true;if(Math.hypot(vx,vy)>900){lines();ach('throw');}kick();};
    el.addEventListener('pointerup',release);el.addEventListener('pointercancel',release);
    el.addEventListener('contextmenu',e=>e.preventDefault());
    el.addEventListener('dblclick',e=>e.preventDefault());
    function tap(){const now=performance.now();
      if(now-lastTapAt<320){clearTimeout(tapTimer);tapTimer=0;lastTapAt=0;goHome();return;}
      lastTapAt=now;clearTimeout(tapTimer);
      tapTimer=setTimeout(()=>{tapTimer=0;if(performance.now()<pet.until)return;openAI();},330);}
    el.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openAI();}});
    el.addEventListener('click',e=>{if(e.detail===0)openAI();});   /* a click with no pointer (assistive tech) */
    /* a tap opens the chat; tapped on the chat's edge, it closes it */
    function openAI(){if(open){box?.querySelector('[data-a=close]')?.click();return;}hop(70);setTimeout(()=>aiBtn.click(),140);}
    function goHome(){home=0;try{localStorage.removeItem(SPOT);}catch(e){}walk={dir:1,to:0,back:null};kick();}

    /* the AI panel: Haneul steps aside while it is open, and follows the AI button's own visibility rules on other pages */
    const box=document.querySelector('.hlai');
    const sync=()=>{open=!!box?.classList.contains('on');document.documentElement.classList.remove('hn-on');
      const hiddenByPage=getComputedStyle(aiBtn).display==='none'&&!open;document.documentElement.classList.add('hn-on');
      el.style.display=hiddenByPage?'none':'';el.classList.toggle('perch',open);if(open){bub.classList.remove('on');walk=null;held=null;flying=false;perch();for(const ms of [60,200,400,700])setTimeout(perch,ms);}
      else{el.style.left=el.style.top='';}kick();};
    /* where it sits while the chat is open: on the panel's top edge, near its left end (the buttons are on the right) */
    function perch(){if(!open||!box)return;const r=box.getBoundingClientRect();if(!r.width)return;
      /* between the title and the buttons, leaning on the top edge like a railing: the body below the edge is hidden
         behind the panel (clip-path in .hn.perch), the arms rest on the edge */
      const f=innerWidth<=640?box.querySelector('.hlai-f'):null,fr=f&&f.getBoundingClientRect(),w=el.offsetWidth||80;
      box.classList.toggle('hn-perched',!!(fr&&fr.width));
      let L,T;
      if(fr&&fr.width){L=Math.round(fr.right-w-10)+'px';T=Math.round(fr.top-(el.offsetHeight||100)*PERCH_EDGE)+'px';}
      else{const m=box.querySelector('.hlai-main')?.getBoundingClientRect()||r;L=Math.round(m.left+Math.max(60,m.width*0.4))+'px';T=Math.round(r.top-(el.offsetHeight||100)*PERCH_EDGE)+'px';}
      if(el.style.left!==L)el.style.left=L;if(el.style.top!==T)el.style.top=T;}
    /* the panel moves without changing size (the keyboard on a tablet lifts it, the side list widens it, the page
       zooms): every frame while it is open, Haneul follows its edge, so it never sits over the header */
    (function follow(){if(open)perch();requestAnimationFrame(follow);})();
    if(box&&window.ResizeObserver)new ResizeObserver(perch).observe(box);
    box?.addEventListener('transitionend',perch);box?.addEventListener('animationend',perch);
    addEventListener('resize',perch);window.visualViewport?.addEventListener('resize',()=>setTimeout(perch,30));
    if(box)new MutationObserver(sync).observe(box,{attributes:true,attributeFilter:['class']});
    addEventListener('hashchange',()=>setTimeout(sync,50));sync();
    new MutationObserver(label).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});

    addEventListener('message',e=>{if(e.origin!==location.origin||!e.data||e.data.type!=='hl-haneul')return;react(e.data.mood);});
    /* the chat is writing an answer: perched on the chat, Haneul tilts its head, bobs and shows a thought bubble */
    addEventListener('hl-ai-busy',e=>{el.classList.toggle('think',!!e.detail?.on);});
    function react(m){lastInput=performance.now();if(m!=='walk')walk=null;
      if(m==='happy'){setMood('happy',1700);hop(170);burst(10);if(Math.random()<0.5)say(pickOne(t().happy),1600);}
      else if(m==='sad'){setMood('sad',2400);nextSweat=0;S.sy.v-=2;say(pickOne(t().sad),2400);}
      else if(m==='cheer'){setMood('cheer',2800);hop(220);burst(16);setTimeout(()=>{hop(160);burst(10);},620);say(pickOne(t().cheer),2600);}
      else if(m==='walk'&&!still){const to=clamp(home-80,maxLeft(),0);walk={dir:-1,to,back:home};}
      else if(m==='wave'){waveUntil=performance.now()+1600;lastWave=performance.now();}
      else if(m==='pet'){pet.until=performance.now()+1600;pet.dir=1;}
      else if(m==='dizzy'){dizzyUntil=performance.now()+2400;}
      else if(['idle','sleep','surprise'].includes(m))setMood(m,m==='idle'?0:1500);kick();}
    api.react=react;api.say=say;
    live={el,bub,reload,home:goHome};
    measure();reload();setMood('idle');eyesFor('walk','dot');eyesFor('wave','dot');kick();
    let first=false;try{first=localStorage.getItem(SEEN)!=='1';if(first)localStorage.setItem(SEEN,'1');}catch(e){}
    if(first)setTimeout(()=>{waveUntil=performance.now()+2400;lastWave=performance.now();say(t().hello(nameOf()),6000);kick();},1500);
  }

  /* ── your own character: a picture per pose, its light background cut away, scaled to 260 px high ── */
  const MAX_FILE=8*1024*1024,H=260,PERCH_EDGE=0.7;
  function loadImage(file){return new Promise((ok,no)=>{if(!file||!/^image\//.test(file.type))return no(new Error('bad'));if(file.size>MAX_FILE)return no(new Error('big'));
    const u=URL.createObjectURL(file),i=new Image();i.onload=()=>{URL.revokeObjectURL(u);ok(i);};i.onerror=()=>{URL.revokeObjectURL(u);no(new Error('bad'));};i.src=u;});}
  /* the background: light, grey-ish pixels reached from the edges (also a checkerboard drawn into the picture), or
     anything close to the corner colour; a picture that is already transparent at its corners is kept as it is */
  function cutOut(data,w,h){
    const d=data.data,at=(x,y)=>(y*w+x)*4;
    const corners=[[0,0],[w-1,0],[0,h-1],[w-1,h-1]].map(([x,y])=>at(x,y));
    if(corners.every(i=>d[i+3]<20))return;
    const ref=[0,1,2].map(c=>corners.reduce((s,i)=>s+d[i+c],0)/4);
    const isBg=i=>{const r=d[i],g=d[i+1],b=d[i+2],mx=Math.max(r,g,b),mn=Math.min(r,g,b);
      return (mn>165&&mx-mn<22)||Math.abs(r-ref[0])+Math.abs(g-ref[1])+Math.abs(b-ref[2])<36;};
    const seen=new Uint8Array(w*h),stack=[];
    for(let x=0;x<w;x++){stack.push(x,0,x,h-1);}for(let y=0;y<h;y++){stack.push(0,y,w-1,y);}
    while(stack.length){const y=stack.pop(),x=stack.pop();if(x<0||y<0||x>=w||y>=h)continue;const p=y*w+x;if(seen[p])continue;seen[p]=1;
      if(!isBg(p*4))continue;d[p*4+3]=0;stack.push(x+1,y,x-1,y,x,y+1,x,y-1);}
  }
  async function prepare(file,cut){
    const im=await loadImage(file);const s=Math.min(1,900/Math.max(im.width,im.height)),w=Math.max(1,Math.round(im.width*s)),h=Math.max(1,Math.round(im.height*s));
    const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.drawImage(im,0,0,w,h);
    const data=g.getImageData(0,0,w,h);if(cut)cutOut(data,w,h);
    let x0=w,y0=h,x1=-1,y1=-1;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(data.data[(y*w+x)*4+3]>16){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;}
    if(x1<0)throw new Error('bad');
    g.putImageData(data,0,0);
    const cw=x1-x0+1,ch=y1-y0+1,k=Math.min(H/ch,1.5),o=document.createElement('canvas');o.width=Math.max(1,Math.round(cw*k));o.height=Math.max(1,Math.round(ch*k));
    const og=o.getContext('2d');og.imageSmoothingQuality='high';og.drawImage(c,x0,y0,cw,ch,0,0,o.width,o.height);
    const webp=o.toDataURL('image/webp',0.9);return webp.startsWith('data:image/webp')?webp:o.toDataURL('image/png');
  }

  /* Settings ("Learning"): show or hide Haneul, its effects, bring it back to its corner, and give it your own look */
  const FXOFF_KEY='hlHaneulFxOff';
  const tone=()=>{try{const v=localStorage.getItem(TONE_KEY);return ['haneul','default','community'].includes(v)?v:(localStorage.getItem('hlAiStyle')==='community'?'community':'haneul');}catch(e){return 'haneul';}};
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function settingsHtml(){const T=t(),sk=readSkin(),pics=sprites();
    return `<h3>${T.setH}</h3><p class="set-help">${T.setHelp}</p><label class="set-toggle"><span>${T.setOn}</span><input type="checkbox" id="hnOn"${isOff()?'':' checked'}></label><label class="set-toggle"><span>${T.setFx}</span><input type="checkbox" id="hnFx"${fxOff()?'':' checked'}></label>
    <p class="hn-skin-row"><button class="ds-btn ghost sm" type="button" data-hn="home">${T.home}</button></p>
    <form class="hn-skin" id="hnName"><h4>${T.nameH}</h4><p class="set-help">${T.nameHelp}</p>
      <div class="hn-skin-row"><label>${T.nameL} <input type="text" maxlength="12" name="hnName" value="${esc(customName())}" placeholder="${esc(TXT[lang()].name)}"></label></div>
      <div class="hn-skin-row" role="radiogroup" aria-label="${esc(T.toneL)}"><span>${T.toneL}</span>${Object.entries(T.tones).map(([k,l])=>`<label><input type="radio" name="hnTone" value="${k}"${k===tone()?' checked':''}> ${l}</label>`).join('')}</div>
      <div class="hn-skin-row"><button class="ds-btn primary sm" type="submit">${T.save}</button><span class="cmerr" role="status"></span></div></form>
    <form class="hn-skin" id="hnSkin"><h4>${T.skinH}</h4><p class="set-help">${T.skinHelp}</p>
      <div class="hn-skin-grid">${POSES.map(p=>`<label class="hn-skin-slot"><img alt="" src="${esc(pics[p])}" data-prev="${p}"><span>${T.poses[p]}</span><input type="file" accept="image/png,image/jpeg,image/webp,image/gif" data-pose="${p}"></label>`).join('')}</div>
      <div class="hn-skin-row"><label><input type="checkbox" name="hnCut" checked> ${T.cut}</label></div>
      <div class="hn-skin-row"><button class="ds-btn primary sm" type="submit">${T.save}</button><button class="ds-btn ghost sm" type="button" data-hn="reset"${sk?'':' hidden'}>${T.reset}</button><span class="cmerr" role="status"></span></div></form>`;}
  function wireSettings(box){if(!box)return;box.innerHTML=settingsHtml();const T=t(),c=box.querySelector('#hnOn');
    c.onchange=()=>{try{localStorage.setItem(OFF,c.checked?'0':'1');}catch(e){}if(c.checked)boot();else{document.querySelector('.hn')?.remove();document.querySelector('.hn-fxl')?.remove();document.querySelector('.hn-bub')?.remove();document.documentElement.classList.remove('hn-on');live=null;}};
    const fx=box.querySelector('#hnFx');fx.onchange=()=>{try{localStorage.setItem(FXOFF_KEY,fx.checked?'0':'1');}catch(e){}};
    box.querySelector('[data-hn="home"]').onclick=()=>{try{localStorage.removeItem(SPOT);}catch(e){}live?.home();};
    const form=box.querySelector('#hnSkin'),msg=form.querySelector('.cmerr'),picked={};
    form.querySelectorAll('input[type=file]').forEach(inp=>inp.onchange=async()=>{msg.textContent='';const f=inp.files[0];if(!f)return;
      try{picked[inp.dataset.pose]=await prepare(f,form.hnCut.checked);form.querySelector(`[data-prev="${inp.dataset.pose}"]`).src=picked[inp.dataset.pose];}
      catch(e){msg.textContent=e.message==='big'?T.tooBig:T.bad;}});
    form.onsubmit=e=>{e.preventDefault();msg.textContent='';const old=readSkin()||{},next={...old,...picked};
      if(!next.walk){msg.textContent=T.needBase;return;}
      try{localStorage.setItem(SKIN,JSON.stringify(next));}catch(er){msg.textContent=T.tooBig;return;}
      live?.reload();msg.textContent=T.saved;box.querySelector('[data-hn="reset"]').hidden=false;};
    const nf=box.querySelector('#hnName'),nmsg=nf.querySelector('.cmerr');
    nf.onsubmit=e=>{e.preventDefault();const n=nf.hnName.value.replace(/[^\p{L}\p{N} ]/gu,'').trim().slice(0,12),tn=nf.querySelector('input[name=hnTone]:checked')?.value||'haneul';
      try{if(n)localStorage.setItem(NAME_KEY,n);else localStorage.removeItem(NAME_KEY);localStorage.setItem(TONE_KEY,tn);}catch(er){}
      nf.hnName.value=n;live?.reload();dispatchEvent(new Event("hl-haneul-change"));nmsg.classList.add("set-ok");nmsg.textContent=T.saved;};
    form.querySelector('[data-hn="reset"]').onclick=()=>{try{localStorage.removeItem(SKIN);}catch(e){}live?.reload();wireSettings(box);};
  }

  function boot(tries){
    if(isOff())return;
    const b=document.querySelector('.hlai-btn');
    if(b){start(b);return;}
    if((tries||0)<40)setTimeout(()=>boot((tries||0)+1),250);
  }
  const api={react(){},say(){},name:nameOf,settingsHtml,wireSettings,boot,Spring,cutOut,sprites,RIG};
  window.HL_HANEUL=api;
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>boot());else boot();
})();
