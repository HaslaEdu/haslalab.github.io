/* Study timer and study groups (#/study, and the top of the phone and tablet home): "공부 중 / 휴식 중 / 시작 전",
   today's study time, 하늘이 at its desk (studying under the lamp, or dozing with the lamp off), and small groups that see
   who is studying now. Signed in, the server keeps the state (community/src/study.js) so the app and the website agree;
   a guest's timer is kept on this device only and groups need an account.
   index.html calls HL_STUDY.homeCard(ctx) / mountHome(ctx) on the home page and view(sub, ctx) / mount(sub, ctx) on
   #/study and #/study/<group id>. ctx: {lang, api(method, path, body), signedIn, esc}. */
(function(){
  'use strict';
  if(typeof window==='undefined'||window.HL_STUDY)return;
  const STORE='hlStudy',CAP=6*3600;
  const T={
    ko:{study:'공부 중',rest:'휴식 중',off:'시작 전',start:'공부 시작',again:'다시 공부',pause:'휴식',stop:'그만하기',today:'오늘 공부',
      groups:'내 스터디 그룹 가기',groupsH:'내 스터디 그룹',none:'아직 그룹이 없어요. 친구와 함께할 그룹을 만들거나 받은 코드로 참여하세요.',
      make:'그룹 만들기',makePh:'그룹 이름 (예: 물리 1등급반)',join:'코드로 참여',joinPh:'초대 코드 6자리',members:'명',studyingN:'명 공부 중',
      login:'로그인하면 스터디 그룹을 만들고 친구와 함께 공부 시간을 볼 수 있어요. 타이머는 로그인 없이도 이 기기에서 쓸 수 있어요.',loginGo:'로그인',
      code:'초대 코드',copy:'코드 복사',copied:'복사했어요',share:'공유',leave:'그룹 나가기',leaveAsk:'이 그룹에서 나갈까요?',back:'← 스터디',
      me:'나',owner:'방장',err:'잠시 후 다시 해 주세요.',errCode:'코드를 다시 확인해 주세요.',errMany:'그룹은 10개까지 들어갈 수 있어요.',errFull:'이 그룹은 정원(50명)이 찼어요.',
      device:'이 기기에만 저장 중',title:'스터디',sceneStudy:'하늘이가 책상에서 공부하고 있어요',sceneRest:'하늘이가 책상에 엎드려 쉬고 있어요',sceneOff:'하늘이가 책상 앞에서 기다리고 있어요',
      invite:'하슬라랩 스터디 그룹에 같이 해요. 초대 코드: ',newG:'새 그룹',autoNote:'학교와 목표가 같은 사람끼리는 코드 없이 자동으로 같은 그룹이 돼요. 학교는 설정 → 프로필에서 적을 수 있어요. 친구끼리 따로 모이고 싶을 때만 그룹을 만들어 코드를 보내세요.',lone:'아직 혼자예요. 친구에게 코드를 보내 보세요.',loneAll:'학교를 설정 → 프로필에 적으면 같은 학교 친구들과 자동으로 같은 그룹이 돼요.',
      goal:'오늘 목표',goalNone:'없음',goalOf:'목표 {h} · {p}%',goalDone:'오늘 목표 달성!',hours:'{n}시간',byToday:'오늘',byWeek:'이번 주',
      poke:'콕',pokeT:'콕 찌르기',poked:'{who}님을 콕 찔렀어요',pokeWait:'조금 뒤에 다시 찌를 수 있어요.'},
    en:{study:'Studying',rest:'On a break',off:'Not started',start:'Start studying',again:'Back to it',pause:'Break',stop:'Stop',today:'Today',
      groups:'My study groups',groupsH:'My study groups',none:'No groups yet. Make one for you and your friends, or join with a code you were given.',
      make:'Make a group',makePh:'Group name',join:'Join with a code',joinPh:'6-letter invite code',members:' members',studyingN:' studying now',
      login:'Sign in to make study groups and see your friends’ study time. The timer works on this device without an account.',loginGo:'Sign in',
      code:'Invite code',copy:'Copy code',copied:'Copied',share:'Share',leave:'Leave group',leaveAsk:'Leave this group?',back:'← Study',
      me:'me',owner:'host',err:'Please try again in a moment.',errCode:'Check the code and try again.',errMany:'You can be in up to 10 groups.',errFull:'This group is full (50).',
      device:'Saved on this device',title:'Study',sceneStudy:'Haneul studying at its desk',sceneRest:'Haneul resting its head on the desk',sceneOff:'Haneul waiting at its desk',
      invite:'Study with me on HaslaLab. Invite code: ',newG:'New group',autoNote:'People with the same school or the same goal are grouped together on their own, with no code. Add your school in Settings → Profile. Make a group only for friends who want their own.',lone:'Just you so far. Send a friend the code.',loneAll:'Add your school in Settings → Profile and you are grouped with classmates on their own.',
      goal:'Today’s goal',goalNone:'None',goalOf:'Goal {h} · {p}%',goalDone:'Today’s goal done!',hours:'{n} h',byToday:'Today',byWeek:'This week',
      poke:'Nudge',pokeT:'Nudge',poked:'You nudged {who}',pokeWait:'You can nudge them again a little later.'}};
  const tr=(c,k)=>(T[c.lang==='en'?'en':'ko'])[k];
  const escH=s=>String(s==null?'':s).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const nowS=()=>Math.floor(Date.now()/1000);
  const kstDay=t=>new Date((t+9*3600)*1000).toISOString().slice(0,10);
  /* the same rules as the server (community/src/study.js) for a guest's timer on this device */
  function todaySec(row,t){
    if(!row)return 0;const today=kstDay(t);let s=row.day===today?Number(row.day_sec)||0:0;
    if(row.state==='study'){const since=Number(row.since)||t,end=Math.min(t,since+CAP),mid=Date.parse(today+'T00:00:00+09:00')/1000;s+=Math.max(0,end-Math.max(since,mid));}
    return s;
  }
  const liveState=(row,t)=>!row?'off':row.state==='study'&&t-(Number(row.since)||t)>CAP?'off':row.state||'off';
  function moveState(row,next,t){
    const cur=row||{state:'off',since:t,day:kstDay(t),day_sec:0},today=kstDay(t);
    if(next===cur.state&&liveState(cur,t)===cur.state&&cur.day===today)return cur;
    let day_sec=cur.day===today?Number(cur.day_sec)||0:0;if(cur.state==='study')day_sec=todaySec(cur,t);
    return{state:next,since:t,day:today,day_sec:Math.min(86400,day_sec)};
  }
  const readLocal=()=>{try{const v=JSON.parse(localStorage.getItem(STORE)||'null');return v&&typeof v==='object'?v:null;}catch(e){return null;}};
  const writeLocal=v=>{try{localStorage.setItem(STORE,JSON.stringify(v));}catch(e){}};
  /* what is on screen: a state, today's seconds at a moment, and that moment (this device's clock) */
  let snap=null,me=null,tick=0,by='today';
  const GOAL_KEY='hlStudyGoal';
  const goalMin=()=>{if(me&&me.goal_min!=null)return Number(me.goal_min)||0;try{return Number(localStorage.getItem(GOAL_KEY))||0;}catch(e){return 0;}};
  const hrs=(c,min)=>tr(c,'hours').replace('{n}',String(Math.round(min/6)/10).replace(/\.0$/,''));
  function goalHtml(c,sec){
    const g=goalMin();if(!g)return '';
    const p=Math.min(100,Math.floor(sec/(g*60)*100));
    return `<span class="ss-goal${p>=100?' done':''}" data-ss-goal-bar><i style="width:${p}%"></i></span><small class="ss-goaltx" data-ss-goal-tx>${escH(p>=100?tr(c,'goalDone'):tr(c,'goalOf').replace('{h}',hrs(c,g)).replace('{p}',p))}</small>`;
  }
  /* what the app's reminders read (app-bridge.js): today's time and goal on this device */
  const note=()=>{try{localStorage.setItem('hlStudyToday',JSON.stringify({day:kstDay(nowS()),sec:shown(snap),goal:goalMin(),state:snap?.state||'off'}));}catch(e){}};
  const fromRow=row=>{const t=nowS();return{state:liveState(row,t),base:todaySec(row,t),at:Date.now(),since:row?.since||null};};
  const fromServer=r=>({state:r.state||'off',base:Number(r.today_sec)||0,at:Date.now(),since:r.since||null});
  const shown=s=>{if(!s)return 0;let v=s.base;if(s.state==='study'){v+=Math.max(0,(Date.now()-s.at)/1000);}return Math.floor(v);};
  const clock=sec=>{sec=Math.max(0,Math.floor(sec));const h=Math.floor(sec/3600),m=Math.floor(sec%3600/60),s=sec%60;return (h?String(h).padStart(2,'0')+':':'')+String(m).padStart(2,'0')+':'+String(s).padStart(2,'0');};

  /* ── 하늘이 at its desk: six drawn poses (logo/haneul/study): writing, reading, taking notes and, after three hours
     today, fired up; dozing on a break; waiting before the start. A member's pose while studying stays the same
     (picked by their id) so the grid does not shuffle. ── */
  const ROOT=(()=>{try{return new URL('.',document.currentScript?.src||location.href).href;}catch(e){return '';}})();
  const POSE_V='20261217';
  function pose(state,sec,id){
    if(state==='rest')return 'rest';
    if(state!=='study')return 'idle';
    if((sec||0)>=3*3600)return 'focus';
    return id==null?'study':['study','read','note'][Math.abs(Number(id)||0)%3];
  }
  const poseSrc=k=>`${ROOT}logo/haneul/study/${k}.webp?v=${POSE_V}`;
  function scene(state,c,sec){
    const st=state==='study'?'study':state==='rest'?'rest':'off';
    const label=tr(c,st==='study'?'sceneStudy':st==='rest'?'sceneRest':'sceneOff');
    return `<figure class="ss-scene ss-${st}"><img src="${poseSrc(pose(st,sec))}" alt="${escH(label)}" width="440" height="310" decoding="async"></figure>`;
  }

  /* ── the timer card ── */
  function cardHtml(c,compact){
    const s=snap||fromRow(readLocal()),st=s.state;
    const btn=(act,label,icon)=>`<button type="button" class="ss-btn ss-${act}" data-ss-act="${act}" aria-label="${escH(label)}" title="${escH(label)}">${icon}</button>`;
    const play='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z"/></svg>';
    const pause='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6.5" y="5.5" width="4" height="13" rx="1.2"/><rect x="13.5" y="5.5" width="4" height="13" rx="1.2"/></svg>';
    const stop='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6.5" y="6.5" width="11" height="11" rx="2"/></svg>';
    const acts=st==='study'?btn('rest',tr(c,'pause'),pause)+btn('off',tr(c,'stop'),stop)
      :st==='rest'?btn('off',tr(c,'stop'),stop)+btn('study',tr(c,'again'),play)
      :btn('study',tr(c,'start'),play);
    return `<section class="ss-card ss-${st}${compact?' ss-compact':''}" aria-label="${escH(tr(c,'today'))}">
      <div class="ss-left"><span class="ss-chip"><i></i>${escH(tr(c,st))}</span>
        <b class="ss-time" data-ss-time aria-live="off">${clock(shown(s))}</b>${goalHtml(c,shown(s))}
        ${c.signedIn?'':`<small class="ss-local">${escH(tr(c,'device'))}</small>`}</div>
      <div class="ss-acts">${acts}</div>
    </section>`;
  }
  function paintTimes(){
    const sec=shown(snap||fromRow(readLocal())),v=clock(sec);
    document.querySelectorAll('[data-ss-time]').forEach(el=>{if(el.textContent!==v)el.textContent=v;});
    const g=goalMin(),cx=window.__hlStudyCtx;
    if(g&&cx&&sec%15===0){const p=Math.min(100,Math.floor(sec/(g*60)*100));
      document.querySelectorAll('[data-ss-goal-bar]').forEach(el=>{el.firstElementChild.style.width=p+'%';el.classList.toggle('done',p>=100);});
      document.querySelectorAll('[data-ss-goal-tx]').forEach(el=>{el.textContent=p>=100?tr(cx,'goalDone'):tr(cx,'goalOf').replace('{h}',hrs(cx,g)).replace('{p}',p);});}
    document.querySelectorAll('[data-ss-live]').forEach(el=>{const base=Number(el.dataset.base)||0,at=Number(el.dataset.at)||Date.now();el.textContent=clock(base+(Date.now()-at)/1000);});
    if(!document.querySelector('[data-ss-time],[data-ss-live]')){clearInterval(tick);tick=0;}
  }
  const startTick=()=>{if(!tick)tick=setInterval(paintTimes,1000);};
  function repaint(c){
    document.querySelectorAll('[data-ss-card]').forEach(box=>{box.innerHTML=cardHtml(c,box.dataset.ssCard==='home');});
    document.querySelectorAll('[data-ss-scene]').forEach(box=>{const st=(snap||{}).state,key=st+pose(st,shown(snap));
      if(box.dataset.pose===key)return;box.dataset.pose=key;crossfade(box,scene(st,c,shown(snap)));});
    startTick();note();
  }
  /* a new pose fades in over the old one instead of jumping */
  function crossfade(box,html){
    const fig=box.querySelector('figure');
    const reduce=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if(!fig||reduce){box.innerHTML=html;return;}
    const tmp=document.createElement('div');tmp.innerHTML=html;const nf=tmp.firstElementChild,img=nf.querySelector('img');
    fig.className=nf.className;img.classList.add('ss-fade');fig.append(img);
    const old=[...fig.querySelectorAll('img')].filter(x=>x!==img);
    const go=()=>{requestAnimationFrame(()=>{img.classList.add('in');old.forEach(o=>o.classList.add('out'));setTimeout(()=>{old.forEach(o=>o.remove());img.classList.remove('ss-fade','in');},520);});};
    if(img.complete)go();else{img.onload=go;img.onerror=go;}
  }
  async function setGoal(min,c){
    if(c.signedIn){try{me=await c.api('POST','/api/study/goal',{min});}catch(e){flash(c,tr(c,'err'));return;}}
    else try{localStorage.setItem(GOAL_KEY,String(min));}catch(e){}
    if(me&&!c.signedIn)me.goal_min=min;
    repaint(c);paintGoals(c);
  }
  function goalsHtml(c){
    const g=goalMin();
    return [0,60,120,180,240,360].map(m=>`<button type="button" class="ss-gchip${g===m?' on':''}" data-ss-goal="${m}" aria-pressed="${g===m}">${escH(m?hrs(c,m):tr(c,'goalNone'))}</button>`).join('');
  }
  const paintGoals=c=>{const b=document.getElementById('ssGoals');if(b)b.innerHTML=goalsHtml(c);};
  async function act(next,c){
    if(c.signedIn){
      const t=nowS(),guess=moveState({state:snap?.state||'off',since:snap?.since||t,day:kstDay(t),day_sec:snap?shown(snap)-(snap.state==='study'?Math.max(0,t-(snap.since||t)):0):0},next,t);
      snap={...fromRow(guess)};repaint(c);
      try{const r=await c.api('POST','/api/study/state',{state:next});me=r;snap=fromServer(r);repaint(c);}catch(e){flash(c,tr(c,'err'));}
    }else{const row=moveState(readLocal(),next,nowS());writeLocal(row);snap=fromRow(row);repaint(c);}
  }
  function toast(msg){
    let t=document.querySelector('.ss-toast');if(!t){t=document.createElement('div');t.className='ss-toast';t.setAttribute('role','status');document.body.append(t);}
    t.textContent=msg;t.classList.add('on');clearTimeout(t._h);t._h=setTimeout(()=>t.classList.remove('on'),2200);
  }
  function flash(c,msg){const el=document.querySelector('[data-ss-msg]');if(el){el.textContent=msg;el.hidden=false;}else if(typeof alert==='function')alert(msg);}
  let wired=false;
  function wire(c){
    window.__hlStudyCtx=c;
    if(wired)return;wired=true;
    document.addEventListener('click',e=>{
      const cx=window.__hlStudyCtx;if(!cx)return;
      const b=e.target.closest?.('[data-ss-act]');if(b){e.preventDefault();act(b.dataset.ssAct,cx);return;}
      const gl=e.target.closest?.('[data-ss-goal]');if(gl){e.preventDefault();setGoal(Number(gl.dataset.ssGoal)||0,cx);return;}
      const pk=e.target.closest?.('[data-ss-poke]');if(pk){e.preventDefault();if(pk.disabled)return;pk.disabled=true;
        cx.api('POST','/api/study/nudge',{to:Number(pk.dataset.ssPoke)}).then(()=>{pk.classList.add('done');toast(tr(cx,'poked').replace('{who}',pk.dataset.who||''));},
          err=>{const code=String(err?.code||err?.message||'');toast(tr(cx,/nudged_recently|429/.test(code)?'pokeWait':'err'));if(!/nudged_recently|429/.test(code))pk.disabled=false;});return;}
      const cp=e.target.closest?.('[data-ss-copy]');if(cp){const code=cp.dataset.ssCopy;
        const done=()=>{cp.textContent=tr(cx,'copied');setTimeout(()=>{cp.textContent=tr(cx,'copy');},1600);};
        if(navigator.share&&cp.dataset.share==='1'){navigator.share({text:tr(cx,'invite')+code,url:location.origin+location.pathname+'#/study?code='+code}).catch(()=>{});return;}
        try{navigator.clipboard.writeText(code).then(done,done);}catch(err){done();}return;}
      const lv=e.target.closest?.('[data-ss-leave]');if(lv){if(!confirm(tr(cx,'leaveAsk')))return;
        cx.api('POST','/api/study/groups/'+lv.dataset.ssLeave+'/leave',{}).then(()=>{location.hash='#/study';},()=>flash(cx,tr(cx,'err')));}
    });
    document.addEventListener('submit',e=>{
      const f=e.target;const cx=window.__hlStudyCtx;if(!cx||!f.matches?.('[data-ss-form]'))return;e.preventDefault();
      const kind=f.dataset.ssForm,v=f.querySelector('input')?.value||'';
      const path=kind==='make'?'/api/study/groups':'/api/study/groups/join',body=kind==='make'?{name:v}:{code:v};
      cx.api('POST',path,body).then(r=>{if(r?.group?.id)location.hash='#/study/'+r.group.id;},err=>{
        const code=String(err?.code||err?.message||'');
        flash(cx,tr(cx,/too_many/.test(code)?'errMany':/full/.test(code)?'errFull':/no_group|bad_code/.test(code)?'errCode':'err'));});
    });
    document.addEventListener('visibilitychange',()=>{const cx=window.__hlStudyCtx;if(document.visibilityState==='visible'&&cx?.signedIn&&document.querySelector('[data-ss-card]'))load(cx);});
  }
  async function load(c){
    if(!c.signedIn){snap=fromRow(readLocal());repaint(c);return null;}
    try{me=await c.api('GET','/api/study/me');snap=fromServer(me);}catch(e){snap=snap||fromRow(readLocal());}
    repaint(c);return me;
  }

  /* ── home: the card, 하늘이 and the way to the groups (phones and tablets; the page hides it on a desktop) ── */
  function homeCard(c){
    return `<section class="ss-home" aria-label="${escH(tr(c,'title'))}"><div data-ss-card="home">${cardHtml(c,true)}</div>
      <div class="ss-stage" data-ss-scene>${scene((snap||fromRow(readLocal())).state,c,shown(snap||fromRow(readLocal())))}</div>
      <a class="ss-go" href="#/study">${escH(tr(c,'groups'))}<span aria-hidden="true">›</span></a></section>`;
  }
  function mountHome(c){wire(c);load(c);startTick();}

  /* ── #/study and #/study/<id>: the timer, 하늘이 at its desk, then the groups as chips — 전체 (everyone in my
     groups), my school and my goal's group (joined by themselves from the profile), the groups made with friends, and
     + 새 그룹 (make one, or join one with a friend's code) — and the chosen group as a grid of desks, most time first. ── */
  const GOAL={ko:{olympiad:'올림피아드',contest:'경시대회',ap:'AP',jee:'JEE',univ:'전공 물리',school:'학교 물리'},en:{olympiad:'Olympiad',contest:'Contests',ap:'AP',jee:'JEE',univ:'Physics major',school:'School physics'}};
  function groupLabel(g,c){
    const en=c.lang==='en';
    if(g.auto==='all')return en?'All':'전체';
    if(g.auto==='goal'){const [,k,cc]=String(g.name||'').split(':');let land='';
      try{if(cc)land=new Intl.DisplayNames([en?'en':'ko'],{type:'region'}).of(cc)||cc;}catch(e){land=cc||'';}
      return (GOAL[en?'en':'ko'][k]||k)+(land?' · '+land:'');}
    return g.name||'';
  }
  function view(sub,c){
    const params=new URLSearchParams(location.hash.split('?')[1]||''),code=(params.get('code')||'').replace(/[^A-Za-z0-9]/g,'').slice(0,6);
    const local=snap||fromRow(readLocal());
    return `<div class="shell ss-page"><h1 class="ss-h">${escH(tr(c,'groupsH'))}</h1>
      <div data-ss-card="page">${cardHtml(c,false)}</div>
      <div class="ss-stage" data-ss-scene>${scene(local.state,c,shown(local))}</div>
      <div class="ss-goals"><span>${escH(tr(c,'goal'))}</span><div class="ss-goalchips" id="ssGoals">${goalsHtml(c)}</div></div>
      ${c.signedIn?`<nav class="ss-chips" id="ssChips" aria-label="${escH(tr(c,'groupsH'))}"></nav>
        <div class="ss-new" id="ssNew"${code?'':' hidden'}>
        <form class="ss-form" data-ss-form="join"><label class="sr-only" for="ssJoin">${escH(tr(c,'join'))}</label><input id="ssJoin" maxlength="8" autocomplete="off" autocapitalize="characters" placeholder="${escH(tr(c,'joinPh'))}" value="${escH(code)}"><button type="submit">${escH(tr(c,'join'))}</button></form>
        <form class="ss-form" data-ss-form="make"><label class="sr-only" for="ssMake">${escH(tr(c,'make'))}</label><input id="ssMake" maxlength="30" autocomplete="off" placeholder="${escH(tr(c,'makePh'))}"><button type="submit">${escH(tr(c,'make'))}</button></form>
        <p class="ss-note">${escH(tr(c,'autoNote'))}</p></div>
        <div class="ss-by" role="tablist"><button type="button" role="tab" data-ss-by="today" aria-selected="${by==='today'}">${escH(tr(c,'byToday'))}</button><button type="button" role="tab" data-ss-by="week" aria-selected="${by==='week'}">${escH(tr(c,'byWeek'))}</button></div>
        <div id="ssGroup" aria-busy="true"><p class="ss-wait">…</p></div>`
      :`<p class="ss-note">${escH(tr(c,'login'))} <a href="#/login?next=${encodeURIComponent('#/study'+(code?'?code='+code:''))}">${escH(tr(c,'loginGo'))} →</a></p>`}
      <p class="ss-msg" data-ss-msg hidden role="alert"></p></div>`;
  }
  const avatar=m=>m.av&&/^(https:|data:image\/)/.test(m.av)?`<img src="${escH(m.av)}" alt="" width="36" height="36" loading="lazy">`:`<span>${escH((m.nickname||'?').slice(0,1))}</span>`;
  let groupTimer=0;
  async function mount(sub,c){
    wire(c);clearInterval(groupTimer);
    const r=await load(c);
    if(!c.signedIn)return;
    const chips=document.getElementById('ssChips');if(!chips)return;
    const gs=r?.groups||[],want=/^\d+$/.test(sub||'')?sub:'all';
    chips.innerHTML=[{id:'all',auto:'all'},...gs].map(g=>`<a class="ss-gchip${String(g.id)===want?' on':''}" href="#/study${g.id==='all'?'':'/'+g.id}"${String(g.id)===want?' aria-current="page"':''}>${escH(groupLabel(g,c))}${g.studying?` <em>${g.studying}</em>`:''}</a>`).join('')
      +`<button type="button" class="ss-gchip ss-plus" data-ss-new>+ ${escH(tr(c,'newG'))}</button>`;
    chips.querySelector('[data-ss-new]').onclick=()=>{const n=document.getElementById('ssNew');if(n){n.hidden=!n.hidden;if(!n.hidden)n.querySelector('#ssMake')?.focus();}};
    const cur=chips.querySelector('.on');if(cur&&chips.scrollWidth>chips.clientWidth)chips.scrollLeft=Math.max(0,cur.offsetLeft-24);
    const paint=async()=>{
      const box=document.getElementById('ssGroup');if(!box){clearInterval(groupTimer);return;}
      let g;try{g=await c.api('GET','/api/study/groups/'+want);}catch(e){box.innerHTML=`<p class="ss-note">${escH(tr(c,'errCode'))}</p>`;clearInterval(groupTimer);return;}
      const at=Date.now(),medal=['gold','silver','bronze'],wk=by==='week';
      box.removeAttribute('aria-busy');paintGoals(c);
      const lone=g.members.length<2,val=m=>wk?(m.week_sec||0):m.today_sec;
      const list=wk?[...g.members].sort((a,b)=>val(b)-val(a)):g.members;
      box.innerHTML=`<ol class="ss-grid">${list.map((m,i)=>{const p=pose(m.state,m.today_sec,m.id),top=val(m)>0&&i<3?medal[i]:'';
          return `<li class="ss-d ss-${m.state}${m.me?' ss-mine':''}">${top?`<i class="ss-medal ss-${top}" aria-label="${i+1}"></i>`:''}
          <img src="${poseSrc(p)}" alt="" width="440" height="310" loading="lazy" decoding="async">
          <b class="ss-dn">${escH(m.nickname||'#'+m.id)}${m.me?` <small>(${escH(tr(c,'me'))})</small>`:''}</b>
          <b class="ss-dt"${m.state==='study'?` data-ss-live data-base="${val(m)}" data-at="${at}"`:''}>${clock(val(m))}</b>
          ${!m.me&&m.state!=='study'?`<button type="button" class="ss-poke" data-ss-poke="${escH(m.id)}" data-who="${escH(m.nickname||'')}" title="${escH(tr(c,'pokeT'))}">👉 ${escH(tr(c,'poke'))}</button>`:''}</li>`;}).join('')}</ol>
        ${lone?`<p class="ss-note">${escH(tr(c,g.group.auto==='all'?'loneAll':'lone'))}</p>`:''}
        ${g.group.code?`<p class="ss-code">${escH(tr(c,'code'))} <b>${escH(g.group.code)}</b> <button type="button" data-ss-copy="${escH(g.group.code)}">${escH(tr(c,'copy'))}</button>${navigator.share?` <button type="button" data-ss-copy="${escH(g.group.code)}" data-share="1">${escH(tr(c,'share'))}</button>`:''}</p>
        <p><button type="button" class="ss-leave" data-ss-leave="${escH(g.group.id)}">${escH(tr(c,'leave'))}</button></p>`:''}`;
      startTick();
    };
    document.querySelectorAll('[data-ss-by]').forEach(b=>{b.onclick=()=>{by=b.dataset.ssBy;document.querySelectorAll('[data-ss-by]').forEach(x=>x.setAttribute('aria-selected',String(x===b)));paint();};});
    await paint();groupTimer=setInterval(paint,30000);
  }
  window.HL_STUDY={homeCard,mountHome,view,mount,scene,todaySec,moveState,kstDay,clock};
})();
