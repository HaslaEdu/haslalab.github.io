/* 하늘이 (Haneul), HaslaLab's mascot, from the owner's own drawings: a cloud head with two dot eyes, a blue scarf with
   an "H" badge and a small pale-blue body. The drawings are cut out of their backgrounds into logo/haneul/*.webp, one per
   pose (walk, wave, jump with ^^ eyes, sitting asleep, and two blink frames made by closing the dot eyes), and moved here
   every frame by damped springs, the way desktop pets do it: squash and stretch that keep the volume, a jump under
   gravity with a soft landing, a waddle walk to one side and back, a lean toward the pointer, breathing, blinking, a wave
   when the pointer comes near, sitting down to doze when nobody is around, and it can be picked up and thrown. Happy
   jumps throw pixel bits and sparkles; small clouds drift by now and then. It sits where the Hasla AI button was and
   opens the AI when tapped.

   Like a desktop pet, a visitor can give it their own look: in Settings they upload one picture (or one per pose) and a
   name; a plain light background is cut away, the picture is scaled down and kept on this device (localStorage), and the
   same motion plays on it. "기본 하늘이로" brings the original back.

   It reacts to the practice page (practice.js posts {type:'hl-haneul', mood} from its frame): a jump for a right answer,
   a droop for a wrong one, a double jump when the day's goal is reached. Other pages can call HL_HANEUL.react(mood) or
   HL_HANEUL.say(text). With "reduce motion" it stands still and only changes pose. It can be hidden in Settings; the
   AI's own button then comes back. */
(function(){
  'use strict';
  if(typeof window==='undefined'||typeof document==='undefined'||window.HL_HANEUL)return;
  const OFF='hlHaneulOff',SEEN='hlHaneulHello',SKIN='hlHaneulSkin',VER='20261206';
  const POSES=['walk','wave','jump','sleep'];
  const ROOT=(()=>{try{return new URL('.',document.currentScript?.src||location.href).href;}catch(e){return '';}})();
  const lang=()=>(document.documentElement.lang||'ko').startsWith('ko')?'ko':'en';
  const TXT={ko:{name:'하늘이',open:n=>`${n}에게 물어보기 (하슬라 AI)`,hello:n=>`안녕! 나는 ${n}야. 막히는 문제는 나를 눌러서 물어봐.`,happy:['정답!','좋았어!','바로 그거야!','훌륭해!'],
      sad:['괜찮아, 풀이를 같이 보자.','아깝다! 다시 해 보자.','틀려야 늘어!'],cheer:['오늘 목표 달성!','대단해!'],wake:'앗, 깜빡 졸았네.',drag:'우와아—',hi:['뭐 도와줄 거 있어?','물어볼 거 있으면 눌러 줘!'],
      setH:'하늘이',setHelp:'화면 구석의 마스코트입니다. 누르면 하슬라 AI가 열립니다.',setOn:'하늘이 보이기',setFx:'반짝이·물방울 효과',
      skinH:'내 캐릭터로 바꾸기',skinHelp:'그림을 올리면 하늘이 대신 그 캐릭터가 같은 동작으로 움직입니다. 기본 그림 하나만 올려도 되고, 동작마다 따로 올릴 수도 있습니다. 밝은 단색 배경은 자동으로 지웁니다. 이 기기에만 저장됩니다.',
      poses:{walk:'기본',wave:'인사',jump:'기쁨 (점프)',sleep:'잠'},nameL:'이름',cut:'배경 지우기',save:'적용',reset:'기본 하늘이로',saved:'바꿨습니다.',needBase:'기본 그림을 먼저 올려 주세요.',tooBig:'그림이 너무 큽니다.',bad:'그림을 읽지 못했습니다.'},
    en:{name:'Haneul',open:n=>`Ask ${n} (Hasla AI)`,hello:n=>`Hi! I’m ${n}. Stuck on a problem? Tap me and ask.`,happy:['Correct!','Nice!','That’s it!','Great work!'],
      sad:['It’s okay, let’s read the solution.','So close! Try again.','Mistakes are how you learn!'],cheer:['Daily goal done!','Amazing!'],wake:'Oh, I dozed off.',drag:'Wheee—',hi:['Need a hand?','Tap me if you have a question!'],
      setH:'Haneul',setHelp:'The mascot in the corner. Tap it to open Hasla AI.',setOn:'Show Haneul',setFx:'Sparkles and droplets',
      skinH:'Use your own character',skinHelp:'Upload a picture and your character moves in Haneul’s place with the same motions. One picture is enough, or one per pose. A plain light background is removed. Kept on this device only.',
      poses:{walk:'Default',wave:'Hello',jump:'Happy (jump)',sleep:'Asleep'},nameL:'Name',cut:'Remove background',save:'Apply',reset:'Back to Haneul',saved:'Done.',needBase:'Upload the default picture first.',tooBig:'That picture is too large.',bad:'Could not read that picture.'}};
  const t=()=>TXT[lang()];
  const pickOne=a=>a[Math.floor(Math.random()*a.length)];
  const reduce=()=>{try{return matchMedia('(prefers-reduced-motion: reduce)').matches;}catch(e){return false;}};
  const isOff=()=>{try{return localStorage.getItem(OFF)==='1';}catch(e){return false;}};
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const readSkin=()=>{try{const s=JSON.parse(localStorage.getItem(SKIN)||'null');return s&&typeof s.walk==='string'&&s.walk.startsWith('data:image/')?s:null;}catch(e){return null;}};
  const nameOf=()=>{const s=readSkin();return (s&&s.name)||t().name;};
  /* the pictures for each pose: the visitor's own, else the original; a missing pose falls back to the default one */
  function sprites(){const s=readSkin(),base=k=>`${ROOT}logo/haneul/${k}.webp?v=${VER}`;
    if(!s)return{walk:base('walk'),walkBlink:base('walk-blink'),wave:base('wave'),waveBlink:base('wave-blink'),jump:base('jump'),sleep:base('sleep')};
    return{walk:s.walk,walkBlink:null,wave:s.wave||s.walk,waveBlink:null,jump:s.jump||s.walk,sleep:s.sleep||s.walk};}

  /* ── a damped spring: x moves toward target; k stiffness, c damping (semi-implicit Euler, stable at 60 fps) ── */
  class Spring{constructor(x,k,c){this.x=x;this.v=0;this.target=x;this.k=k;this.c=c;}
    step(dt){const a=-this.k*(this.x-this.target)-this.c*this.v;this.v+=a*dt;this.x+=this.v*dt;return this.x;}
    settled(){return Math.abs(this.v)<0.002&&Math.abs(this.x-this.target)<0.002;}}

  const css=`
.hn{position:fixed;right:12px;bottom:8px;z-index:61;width:80px;height:100px;padding:0;border:0;background:none;cursor:pointer;touch-action:none;-webkit-tap-highlight-color:transparent;user-select:none}
.hn-stage{position:absolute;left:0;right:0;bottom:6px;height:92px;transform-origin:50% 100%;will-change:transform}
.hn-img{position:absolute;left:50%;bottom:0;height:100%;width:auto;max-width:none;transform:translateX(-50%);pointer-events:none;-webkit-user-drag:none}
.hn-img.flip{transform:translateX(-50%) scaleX(-1)}
.hn-shadow{position:absolute;left:50%;bottom:2px;width:46px;height:8px;margin-left:-23px;border-radius:50%;background:#1b2a4a;opacity:.15}
.hn-fxl{position:fixed;inset:0;z-index:62;pointer-events:none;overflow:hidden;contain:strict}
.hn-fxl img{position:absolute;left:0;top:0;width:auto;max-width:none;will-change:transform,opacity;transform-origin:50% 50%;-webkit-user-drag:none}
.hn:focus-visible{outline:2px solid #5B42AE;outline-offset:2px;border-radius:16px}
.hn.drag{cursor:grabbing}
.hn-bub{position:fixed;z-index:62;max-width:min(240px,70vw);padding:9px 12px;border-radius:14px 14px 4px 14px;background:#fff;color:#1d2a48;box-shadow:0 6px 24px rgba(20,30,60,.18);border:1.5px solid #1d2a48;
  font:500 13.5px/1.45 "Pretendard Variable",Pretendard,system-ui,sans-serif;opacity:0;transform:translateY(6px) scale(.96);transform-origin:100% 100%;transition:opacity .18s,transform .22s cubic-bezier(.3,1.5,.6,1);pointer-events:none}
.hn-bub b{display:block;font-size:12px;color:#3f7fc6}
.hn-bub.on{opacity:1;transform:none}
html[data-theme="dark"] .hn-bub{background:#22283a;color:#e9ecf5;border-color:#8fc9ef}
html.hn-on .hlai-btn{display:none!important}
.hn-skin{display:grid;gap:10px;margin-top:14px}
.hn-skin-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:8px}
.hn-skin-slot{position:relative;display:grid;gap:4px;justify-items:center;padding:8px;border:1.5px dashed var(--line,#d5dbe6);border-radius:12px;font-size:12.5px;cursor:pointer;text-align:center}
.hn-skin-slot img{width:72px;height:72px;object-fit:contain}
.hn-skin-slot input{position:absolute;opacity:0;width:1px;height:1px}
.hn-skin-slot:focus-within{outline:2px solid #5B42AE;outline-offset:2px}
.hn-skin-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.hn-skin-row input[type=text]{min-height:36px;padding:0 10px;border:1px solid var(--line,#d5dbe6);border-radius:8px;font:inherit;background:transparent;color:inherit}
@media(max-width:640px){.hn{width:62px;height:78px;right:6px}.hn-stage{height:72px}html.hlx-has-tabs .hn{bottom:calc(66px + env(safe-area-inset-bottom,0px))}}
@media print{.hn,.hn-bub{display:none!important}}`;

  /* the effects are pieces cut from the same drawings (sparkles, blue droplets, pixel bits, little clouds, motion lines, zZ),
     each its own picture in a layer of its own: they come out of Haneul and then fly, fall, twinkle and fade by themselves,
     without squashing or turning with the body. They can be switched off in Settings. */
  const FXN=['sparkle','drop-a','drop-b','pixels-a','pixels-b','pixels-c','cloud','lines-l','lines-r','zz'];
  const fxSrc=k=>`${ROOT}logo/haneul/fx-${k}.webp?v=${VER}`;
  const FXOFF='hlHaneulFxOff',fxOff=()=>{try{return localStorage.getItem(FXOFF)==='1';}catch(e){return false;}};

  let live=null;   /* the running mascot: {el, bub, reload()} */
  function start(aiBtn){
    if(document.querySelector('.hn'))return;
    if(!document.getElementById('hnCss')){const sheet=document.createElement('style');sheet.id='hnCss';sheet.textContent=css;document.head.append(sheet);}
    const el=document.createElement('button');el.type='button';el.className='hn';
    el.innerHTML=`<span class="hn-shadow"></span><span class="hn-stage"><img class="hn-img" alt="" draggable="false"></span>`;
    const bub=document.createElement('div');bub.className='hn-bub';bub.setAttribute('role','status');bub.setAttribute('aria-live','polite');
    const layer=document.createElement('div');layer.className='hn-fxl';layer.setAttribute('aria-hidden','true');
    document.body.append(el,layer,bub);document.documentElement.classList.add('hn-on');
    const q=s=>el.querySelector(s);
    const stage=q('.hn-stage'),img=q('.hn-img'),shadow=q('.hn-shadow');
    const label=()=>{el.setAttribute('aria-label',t().open(nameOf()));el.title=nameOf();};label();

    /* the pictures, loaded once so a pose change never flickers */
    let pics={};const cache={};
    function reload(){pics=sprites();for(const u of Object.values(pics))if(u&&!cache[u]){const i=new Image();i.decoding='async';i.src=u;cache[u]=i;}label();show(true);}

    const S={sx:new Spring(1,260,14),sy:new Spring(1,260,14),rot:new Spring(0,120,12),dx:new Spring(0,90,11),dy:new Spring(0,90,11),sink:new Spring(0,80,12)};
    let y=0,vy=0,mood='idle',moodUntil=0,lastInput=performance.now(),nextBlink=performance.now()+2500,blinkUntil=0,nextIdle=performance.now()+6000,running=false;
    let pointer=null,drag=null,last=performance.now(),t0=performance.now(),open=false,walk=null,waveUntil=0,lastWave=0,phase=0,shown='';
    const still=reduce(),parts=[];let nextZ=0,nextSweat=0,nextTwinkle=0;
    for(const k of FXN){const i=new Image();i.src=fxSrc(k);}

    /* which picture: the pose for the mood, the blink frame for a moment now and then */
    function pose(now){
      if(mood==='sleep')return'sleep';
      if(mood==='happy'||mood==='cheer'||mood==='surprise'||drag||y<-6)return'jump';
      const blink=now<blinkUntil;
      if(now<waveUntil)return blink&&pics.waveBlink?'waveBlink':'wave';
      return blink&&pics.walkBlink?'walkBlink':'walk';
    }
    function show(force){const k=pose(performance.now()),u=pics[k]||pics.walk;if(u&&(force||u!==shown)){img.src=u;shown=u;}
      img.classList.toggle('flip',!!(walk&&walk.dir>0));}
    function setMood(m,ms){mood=m;moodUntil=ms?performance.now()+ms:0;
      show();if(still)render(performance.now());else kick();}
    function hop(power){if(still)return;walk=null;vy=-(power||150);S.sy.v-=3;S.sx.v+=3;kick();}
    let bubTimer=0;
    function say(text,ms){if(!text)return;bub.innerHTML='';const b=document.createElement('b');b.textContent=nameOf();bub.append(b,document.createTextNode(text));
      place();bub.classList.add('on');clearTimeout(bubTimer);bubTimer=setTimeout(()=>bub.classList.remove('on'),ms||3200);}
    function place(){const r=el.getBoundingClientRect();bub.style.right=Math.max(8,innerWidth-r.right+r.width*0.3)+'px';bub.style.bottom=Math.max(8,innerHeight-r.top+2)+'px';}

    /* one effect piece: where it starts (viewport px), how it moves, how long it lives and how it appears and leaves */
    function emit(k,o){if(still||fxOff()||parts.length>40)return;const i=document.createElement('img');i.src=fxSrc(k);i.alt='';i.draggable=false;layer.append(i);
      const p={i,k,x:o.x,y:o.y,vx:o.vx||0,vy:o.vy||0,g:o.g||0,drag:o.drag||0,rot:o.rot||0,vr:o.vr||0,s:o.s||0.42,life:o.life||1,age:-(o.delay||0),pop:o.pop!==false,tw:!!o.tw,flip:!!o.flip,w:0,h:0};
      i.style.opacity='0';parts.push(p);kick();}
    /* points on the character, in viewport px */
    const spot=()=>{const r=stage.getBoundingClientRect();return{cx:r.left+r.width/2,top:r.top,head:r.top+r.height*0.3,foot:r.bottom,w:r.width,h:r.height};};
    const rnd=(a,b)=>a+Math.random()*(b-a);
    /* a happy jump: sparkles pop around the head, droplets and pixel bits fly out and fall, motion lines under the feet */
    function burst(n){const P=spot();
      for(let j=0;j<Math.min(4,1+n/4);j++){const side=j%2?1:-1;emit('sparkle',{x:P.cx+side*rnd(P.w*0.45,P.w*0.75),y:P.head+rnd(-P.h*0.35,P.h*0.4),life:rnd(0.7,1.1),tw:true,vr:rnd(-60,60),s:rnd(0.36,0.5),delay:j*0.08});}
      for(let j=0;j<Math.min(4,n/4);j++){const side=j%2?1:-1;emit(j%2?'drop-a':'drop-b',{x:P.cx+side*P.w*0.4,y:P.head,vx:side*rnd(60,120),vy:-rnd(90,170),g:520,vr:side*rnd(90,240),life:rnd(0.8,1.1),flip:side>0});}
      for(let j=0;j<Math.min(3,n/5);j++){const side=j%2?-1:1;emit(['pixels-a','pixels-b','pixels-c'][j%3],{x:P.cx+side*P.w*0.45,y:P.head+P.h*0.2,vx:side*rnd(40,90),vy:-rnd(60,130),g:380,life:rnd(0.9,1.3),s:rnd(0.32,0.42),flip:side<0});}
      emit('lines-l',{x:P.cx-P.w*0.2,y:P.foot+4,vy:30,life:0.45,s:0.4,pop:false});emit('lines-r',{x:P.cx+P.w*0.2,y:P.foot+2,vy:30,life:0.45,s:0.4,pop:false});}
    function drift(){const P=spot(),left=Math.random()<0.5;emit('cloud',{x:P.cx+(left?-1:1)*P.w*0.9,y:P.foot-rnd(4,P.h*0.4),vx:(left?1:-1)*rnd(8,14),life:6,s:rnd(0.4,0.5),pop:false});}
    function zee(){const P=spot();emit('zz',{x:P.cx+P.w*0.42,y:P.head-P.h*0.15,vx:rnd(4,10),vy:-rnd(12,18),life:2.2,s:rnd(0.32,0.42),vr:rnd(-8,8)});}
    function sweatDrop(){const P=spot();emit('drop-a',{x:P.cx+P.w*0.42,y:P.head-P.h*0.05,vy:8,g:40,life:1.2,s:0.4,rot:-20,flip:true});}
    function twinkle(){const P=spot(),side=Math.random()<0.5?-1:1;emit('sparkle',{x:P.cx+side*rnd(P.w*0.5,P.w*0.7),y:P.head+rnd(-P.h*0.2,P.h*0.3),life:0.8,tw:true,s:rnd(0.3,0.4)});}
    function stepFx(dt,now){
      if(mood==='sleep'&&now>nextZ){zee();nextZ=now+1500;}
      if(mood==='sad'&&now>nextSweat){sweatDrop();nextSweat=now+1100;}
      if((mood==='happy'||mood==='cheer')&&now>nextTwinkle){twinkle();nextTwinkle=now+260;}
      for(let j=parts.length-1;j>=0;j--){const p=parts[j];p.age+=dt;if(p.age<0)continue;
        if(p.age>p.life){p.i.remove();parts.splice(j,1);continue;}
        if(!p.w&&p.i.naturalWidth){p.w=p.i.naturalWidth*p.s;p.h=p.i.naturalHeight*p.s;p.i.style.width=p.w.toFixed(1)+'px';}
        p.vy+=p.g*dt;p.vx*=1-p.drag*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.rot+=p.vr*dt;
        const f=p.age/p.life,inn=p.pop?Math.min(1,p.age/0.14):1,sc=p.pop?(f<0.14/p.life?0.4+0.6*inn+0.25*Math.sin(inn*Math.PI):1):1,
          tw=p.tw?0.75+0.25*Math.sin(p.age*22):1,op=Math.min(inn,1-Math.max(0,(f-0.6)/0.4))*(p.k==='cloud'?Math.min(1,p.age,p.life-p.age):1);
        p.i.style.opacity=Math.max(0,op).toFixed(2);
        p.i.style.transform=`translate(${(p.x-p.w/2).toFixed(1)}px,${(p.y-p.h/2).toFixed(1)}px) rotate(${p.rot.toFixed(1)}deg) scale(${((p.flip?-1:1)*sc*tw).toFixed(3)},${(sc*tw).toFixed(3)})`;}
    }

    function frame(now){
      const dt=Math.min(0.033,(now-last)/1000);last=now;
      if(mood!=='idle'&&moodUntil&&now>moodUntil)setMood('idle');
      if(mood!=='sleep'&&!drag&&!open&&!walk&&now-lastInput>45000)setMood('sleep');
      if(y<0||vy<0){vy+=900*dt;y+=vy*dt;if(y>=0){const hit=vy;y=0;vy=0;S.sy.v-=Math.min(6,hit/40);S.sx.v+=Math.min(6,hit/40);}}
      /* the walk: a waddle to one side and back home */
      let bob=0,lean=0;
      if(walk){const r=el.getBoundingClientRect(),room=Math.max(0,r.left-12);
        walk.x+=walk.dir*30*dt;if(walk.dir<0&&walk.x<=-Math.min(walk.far,room))walk.dir=1;
        if(walk.dir>0&&walk.x>=0){walk.x=0;walk=null;}
        if(walk){S.dx.x=walk.x;S.dx.v=0;S.dx.target=walk.x;phase+=dt*9;bob=-Math.abs(Math.sin(phase))*3;lean=Math.sin(phase)*6;}}
      else phase=0;
      S.sink.target=mood==='sad'?1:0;
      const breathe=mood==='sleep'?Math.sin((now-t0)/900)*0.025:Math.sin((now-t0)/520)*0.014;
      S.sy.target=1+breathe+clamp(-vy/1400,-0.12,0.16)-S.sink.x*0.06;S.sx.target=1/S.sy.target;
      if(now>nextBlink){blinkUntil=now+130;nextBlink=now+2400+Math.random()*4000;}
      const r=el.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height*0.4;let near=false;
      if(pointer&&mood!=='sleep'){const ax=pointer.x-cx,ay=pointer.y-cy,d=Math.hypot(ax,ay)||1;S.rot.target=clamp(ax/60,-6,6);near=d<170;}else S.rot.target=0;
      S.rot.target+=lean;
      if(mood==='sleep')S.rot.target=-3+Math.sin((now-t0)/900)*1.5;
      if(drag)S.rot.target=clamp(drag.vx*0.05,-30,30);
      if(mood==='sad')S.rot.target+=(now<moodUntil-1400?Math.sin(now/55)*4:0)-4;
      if(near&&mood==='idle'&&!drag&&!walk&&now-lastWave>9000){waveUntil=now+1500;lastWave=now;twinkle();if(Math.random()<0.35)say(pickOne(t().hi),1800);}
      if(!drag&&mood==='idle'&&!walk&&now>nextIdle){const c=Math.random();
        if(c<0.3)hop(95);else if(c<0.6)walk={dir:-1,x:0,far:40+Math.random()*70};else if(c<0.8){waveUntil=now+1200;}else drift();
        nextIdle=now+6000+Math.random()*9000;}
      for(const s of Object.values(S))s.step(dt);
      stepFx(dt,now);
      show();render(now,bob);
      if(document.hidden||still){running=false;return;}
      requestAnimationFrame(frame);
    }
    function render(now,bob){
      const sx=still?1:S.sx.x,sy=still?1:S.sy.x,rr=still?0:S.rot.x,yy=(still?0:y)+(bob||0);
      stage.style.transform=`translate(0,${yy.toFixed(2)}px) rotate(${rr.toFixed(2)}deg) scale(${sx.toFixed(3)},${sy.toFixed(3)})`;
      const lift=Math.min(1,-(still?0:y)/60);shadow.style.transform=`scaleX(${(1-lift*0.4).toFixed(3)})`;shadow.style.opacity=(0.15*(1-lift*0.6)).toFixed(3);
      const ox=drag?drag.x:still?0:S.dx.x,oy=drag?drag.y:still?0:S.dy.x;
      el.style.transform=Math.abs(ox)>0.05||Math.abs(oy)>0.05?`translate(${ox.toFixed(1)}px,${oy.toFixed(1)}px)`:'';
    }
    function kick(){if(still){show();render(performance.now());return;}if(!running){running=true;last=performance.now();requestAnimationFrame(frame);}}
    function wake(){const was=mood==='sleep';lastInput=performance.now();if(was){setMood('surprise',900);hop(120);say(t().wake,1800);}kick();}

    addEventListener('pointermove',e=>{pointer={x:e.clientX,y:e.clientY};if(drag)return;wake();},{passive:true});
    addEventListener('keydown',wake,{passive:true});addEventListener('scroll',()=>{lastInput=performance.now();},{passive:true});
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)kick();});

    /* pick up, throw and let it spring home; a tap (little movement) opens the AI */
    el.addEventListener('pointerdown',e=>{if(e.button!==0)return;el.setPointerCapture?.(e.pointerId);walk=null;
      drag={sx:e.clientX-S.dx.x,sy:e.clientY-S.dy.x,x:S.dx.x,y:S.dy.x,vx:0,moved:false,t:performance.now(),ox:e.clientX,oy:e.clientY};el.classList.add('drag');wake();});
    el.addEventListener('pointermove',e=>{if(!drag)return;const nx=e.clientX-drag.sx,ny=e.clientY-drag.sy,now=performance.now(),dt=Math.max(8,now-drag.t);
      drag.vx=drag.vx*0.6+((nx-drag.x)/dt*1000)*0.4;drag.x=nx;drag.y=ny;drag.t=now;
      if(!drag.moved&&Math.hypot(e.clientX-drag.ox,e.clientY-drag.oy)>6){drag.moved=true;setMood('surprise');say(t().drag,1200);}kick();});
    const drop=e=>{if(!drag)return;const d=drag;drag=null;el.classList.remove('drag');
      if(!d.moved){if(e.type==='pointerup')openAI();return;}
      S.dx.x=d.x;S.dy.x=d.y;S.dx.v=d.vx*0.3;S.dx.target=0;S.dy.target=0;setMood('happy',1200);hop(140);burst(8);};
    el.addEventListener('pointerup',drop);el.addEventListener('pointercancel',drop);
    el.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openAI();}});
    el.addEventListener('click',e=>{if(e.detail===0)openAI();});   /* a click with no pointer (assistive tech) */
    function openAI(){hop(110);setTimeout(()=>aiBtn.click(),140);}

    /* the AI panel: Haneul steps aside while it is open, and follows the AI button's own visibility rules on other pages */
    const box=document.querySelector('.hlai');
    const sync=()=>{open=!!box?.classList.contains('on');document.documentElement.classList.remove('hn-on');
      const hiddenByPage=getComputedStyle(aiBtn).display==='none'&&!open;document.documentElement.classList.add('hn-on');
      el.style.display=open||hiddenByPage?'none':'';if(open)bub.classList.remove('on');};
    if(box)new MutationObserver(sync).observe(box,{attributes:true,attributeFilter:['class']});
    addEventListener('hashchange',()=>setTimeout(sync,50));sync();
    new MutationObserver(label).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});

    addEventListener('message',e=>{if(e.origin!==location.origin||!e.data||e.data.type!=='hl-haneul')return;react(e.data.mood);});
    function react(m){lastInput=performance.now();if(m!=='walk')walk=null;
      if(m==='happy'){setMood('happy',1700);hop(180);burst(10);if(Math.random()<0.5)say(pickOne(t().happy),1600);}
      else if(m==='sad'){setMood('sad',2400);nextSweat=0;S.sy.v-=2;say(pickOne(t().sad),2400);}
      else if(m==='cheer'){setMood('cheer',2800);hop(230);burst(16);setTimeout(()=>{hop(170);burst(10);},560);say(pickOne(t().cheer),2600);}
      else if(m==='walk'&&!still)walk={dir:-1,x:0,far:70};
      else if(m==='wave'){waveUntil=performance.now()+1600;lastWave=performance.now();}
      else if(['idle','sleep','surprise'].includes(m))setMood(m,m==='idle'?0:1500);kick();}
    api.react=react;api.say=say;
    live={el,bub,reload};
    reload();setMood('idle');kick();
    let first=false;try{first=localStorage.getItem(SEEN)!=='1';if(first)localStorage.setItem(SEEN,'1');}catch(e){}
    if(first)setTimeout(()=>{waveUntil=performance.now()+2400;lastWave=performance.now();say(t().hello(nameOf()),5200);kick();},1500);
  }

  /* ── your own character: a picture per pose, its light background cut away, scaled to 260 px high ── */
  const MAX_FILE=8*1024*1024,H=260;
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

  /* Settings ("Learning"): show or hide Haneul, and give it your own look */
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function settingsHtml(){const T=t(),sk=readSkin(),pics=sprites();
    return `<h3>${T.setH}</h3><p class="set-help">${T.setHelp}</p><label class="set-toggle"><span>${T.setOn}</span><input type="checkbox" id="hnOn"${isOff()?'':' checked'}></label><label class="set-toggle"><span>${T.setFx}</span><input type="checkbox" id="hnFx"${fxOff()?'':' checked'}></label>
    <form class="hn-skin" id="hnSkin"><h4>${T.skinH}</h4><p class="set-help">${T.skinHelp}</p>
      <div class="hn-skin-grid">${POSES.map(p=>`<label class="hn-skin-slot"><img alt="" src="${esc(pics[p])}" data-prev="${p}"><span>${T.poses[p]}</span><input type="file" accept="image/png,image/jpeg,image/webp,image/gif" data-pose="${p}"></label>`).join('')}</div>
      <div class="hn-skin-row"><label>${T.nameL} <input type="text" maxlength="12" name="hnName" value="${esc(sk?.name||'')}" placeholder="${esc(TXT[lang()].name)}"></label>
        <label><input type="checkbox" name="hnCut" checked> ${T.cut}</label></div>
      <div class="hn-skin-row"><button class="ds-btn primary sm" type="submit">${T.save}</button><button class="ds-btn ghost sm" type="button" data-hn="reset"${sk?'':' hidden'}>${T.reset}</button><span class="cmerr" role="status"></span></div></form>`;}
  function wireSettings(box){if(!box)return;box.innerHTML=settingsHtml();const T=t(),c=box.querySelector('#hnOn');
    c.onchange=()=>{try{localStorage.setItem(OFF,c.checked?'0':'1');}catch(e){}if(c.checked)boot();else{document.querySelector('.hn')?.remove();document.querySelector('.hn-fxl')?.remove();document.querySelector('.hn-bub')?.remove();document.documentElement.classList.remove('hn-on');live=null;}};
    const fx=box.querySelector('#hnFx');fx.onchange=()=>{try{localStorage.setItem(FXOFF,fx.checked?'0':'1');}catch(e){}};
    const form=box.querySelector('#hnSkin'),msg=form.querySelector('.cmerr'),picked={};
    form.querySelectorAll('input[type=file]').forEach(inp=>inp.onchange=async()=>{msg.textContent='';const f=inp.files[0];if(!f)return;
      try{picked[inp.dataset.pose]=await prepare(f,form.hnCut.checked);form.querySelector(`[data-prev="${inp.dataset.pose}"]`).src=picked[inp.dataset.pose];}
      catch(e){msg.textContent=e.message==='big'?T.tooBig:T.bad;}});
    form.onsubmit=e=>{e.preventDefault();msg.textContent='';const old=readSkin()||{},next={...old,...picked,name:form.hnName.value.trim().slice(0,12)};
      if(!next.walk){msg.textContent=T.needBase;return;}
      try{localStorage.setItem(SKIN,JSON.stringify(next));}catch(er){msg.textContent=T.tooBig;return;}
      live?.reload();msg.textContent=T.saved;box.querySelector('[data-hn="reset"]').hidden=false;};
    form.querySelector('[data-hn="reset"]').onclick=()=>{try{localStorage.removeItem(SKIN);}catch(e){}live?.reload();wireSettings(box);};
  }

  function boot(tries){
    if(isOff())return;
    const b=document.querySelector('.hlai-btn');
    if(b){start(b);return;}
    if((tries||0)<40)setTimeout(()=>boot((tries||0)+1),250);
  }
  const api={react(){},say(){},settingsHtml,wireSettings,boot,Spring,cutOut,sprites};
  window.HL_HANEUL=api;
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>boot());else boot();
})();
