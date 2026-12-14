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
      invite:'하슬라랩 스터디 그룹에 같이 해요. 초대 코드: '},
    en:{study:'Studying',rest:'On a break',off:'Not started',start:'Start studying',again:'Back to it',pause:'Break',stop:'Stop',today:'Today',
      groups:'My study groups',groupsH:'My study groups',none:'No groups yet. Make one for you and your friends, or join with a code you were given.',
      make:'Make a group',makePh:'Group name',join:'Join with a code',joinPh:'6-letter invite code',members:' members',studyingN:' studying now',
      login:'Sign in to make study groups and see your friends’ study time. The timer works on this device without an account.',loginGo:'Sign in',
      code:'Invite code',copy:'Copy code',copied:'Copied',share:'Share',leave:'Leave group',leaveAsk:'Leave this group?',back:'← Study',
      me:'me',owner:'host',err:'Please try again in a moment.',errCode:'Check the code and try again.',errMany:'You can be in up to 10 groups.',errFull:'This group is full (50).',
      device:'Saved on this device',title:'Study',sceneStudy:'Haneul studying at its desk',sceneRest:'Haneul resting its head on the desk',sceneOff:'Haneul waiting at its desk',
      invite:'Study with me on HaslaLab. Invite code: '}};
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
  let snap=null,me=null,tick=0;
  const fromRow=row=>{const t=nowS();return{state:liveState(row,t),base:todaySec(row,t),at:Date.now(),since:row?.since||null};};
  const fromServer=r=>({state:r.state||'off',base:Number(r.today_sec)||0,at:Date.now(),since:r.since||null});
  const shown=s=>{if(!s)return 0;let v=s.base;if(s.state==='study'){v+=Math.max(0,(Date.now()-s.at)/1000);}return Math.floor(v);};
  const clock=sec=>{sec=Math.max(0,Math.floor(sec));const h=Math.floor(sec/3600),m=Math.floor(sec%3600/60),s=sec%60;return (h?String(h).padStart(2,'0')+':':'')+String(m).padStart(2,'0')+':'+String(s).padStart(2,'0');};

  /* ── 하늘이 at its desk: the cut-out head and body of the mascot (logo/haneul/rig) behind a drawn desk, a lamp that is
     on while studying, a pencil that writes, and eyes looking at the book; on a break the head rests and zZ rise ── */
  const ROOT=(()=>{try{return new URL('.',document.currentScript?.src||location.href).href;}catch(e){return '';}})();
  function scene(state,c){
    const st=state==='study'?'study':state==='rest'?'rest':'off';
    const label=tr(c,st==='study'?'sceneStudy':st==='rest'?'sceneRest':'sceneOff');
    const img=n=>`${ROOT}logo/haneul/rig/${n}.webp?v=20261206d`;
    const eyes=st==='rest'
      ?'<path class="ss-lid" d="M54 104q9 7 18 0M106 104q9 7 18 0"/>'
      :`<g class="ss-eyes"><circle cx="63" cy="${st==='study'?104:98}" r="8.4"/><circle cx="115" cy="${st==='study'?104:98}" r="8.4"/></g>`;
    return `<figure class="ss-scene ss-${st}" role="img" aria-label="${escH(label)}">
<svg viewBox="0 0 340 250" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">
  <ellipse cx="176" cy="232" rx="140" ry="12" class="ss-shadow"/>
  <g class="ss-light"><path d="M80 92 L58 206 L176 206 L104 84 Z"/></g>
  <g class="ss-lamp">
    <ellipse cx="46" cy="204" rx="24" ry="6" class="ss-wood2"/>
    <path d="M46 202 L34 132 L78 80" class="ss-arm"/>
    <circle cx="34" cy="132" r="5" class="ss-wood2"/>
    <path d="M62 66 q26 -10 44 16 l-6 8 q-24 -14 -46 -6 z" class="ss-shade"/>
    <ellipse cx="80" cy="86" rx="12" ry="4" transform="rotate(22 80 86)" class="ss-bulb"/>
  </g>
  <g class="ss-hasla" transform="translate(110 22) scale(.78)">
    <g class="ss-body">
      <image href="${img('walk-torso')}" xlink:href="${img('walk-torso')}" x="52.9" y="150.1" width="116" height="82"/>
      <g class="ss-head">
        <image href="${img('walk-head')}" xlink:href="${img('walk-head')}" x="0.7" y="0.7" width="195" height="165"/>
        ${eyes}
      </g>
    </g>
  </g>
  <g class="ss-desk">
    <path d="M60 176 H318 L330 206 H48 Z" class="ss-wood"/>
    <path d="M48 206 H330 V214 H48 Z" class="ss-wood2"/>
    <path d="M128 172 l46 -6 l46 6 l-4 16 l-42 -5 l-42 5 z" class="ss-book"/>
    <path d="M174 166 v17" class="ss-spine"/>
    <g class="ss-pencil"><rect x="200" y="148" width="5" height="30" rx="2" transform="rotate(32 202 163)"/></g>
    <g class="ss-cup"><path d="M272 150 h26 l-3 32 h-20 z"/><rect x="279" y="128" width="4" height="24" rx="2" class="ss-p1"/><rect x="286" y="132" width="4" height="20" rx="2" class="ss-p2"/></g>
    <path d="M236 186 l22 -3 l3 8 l-22 3 z" class="ss-note"/>
  </g>
  <g class="ss-zz"><text x="248" y="70">z</text><text x="262" y="52">Z</text></g>
</svg></figure>`;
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
        <b class="ss-time" data-ss-time aria-live="off">${clock(shown(s))}</b>
        ${c.signedIn?'':`<small class="ss-local">${escH(tr(c,'device'))}</small>`}</div>
      <div class="ss-acts">${acts}</div>
    </section>`;
  }
  function paintTimes(){
    const v=clock(shown(snap||fromRow(readLocal())));
    document.querySelectorAll('[data-ss-time]').forEach(el=>{if(el.textContent!==v)el.textContent=v;});
    document.querySelectorAll('[data-ss-live]').forEach(el=>{const base=Number(el.dataset.base)||0,at=Number(el.dataset.at)||Date.now();el.textContent=clock(base+(Date.now()-at)/1000);});
    if(!document.querySelector('[data-ss-time],[data-ss-live]')){clearInterval(tick);tick=0;}
  }
  const startTick=()=>{if(!tick)tick=setInterval(paintTimes,1000);};
  function repaint(c){
    document.querySelectorAll('[data-ss-card]').forEach(box=>{box.innerHTML=cardHtml(c,box.dataset.ssCard==='home');});
    document.querySelectorAll('[data-ss-scene]').forEach(box=>{box.innerHTML=scene((snap||{}).state,c);});
    startTick();
  }
  async function act(next,c){
    if(c.signedIn){
      const t=nowS(),guess=moveState({state:snap?.state||'off',since:snap?.since||t,day:kstDay(t),day_sec:snap?shown(snap)-(snap.state==='study'?Math.max(0,t-(snap.since||t)):0):0},next,t);
      snap={...fromRow(guess)};repaint(c);
      try{const r=await c.api('POST','/api/study/state',{state:next});me=r;snap=fromServer(r);repaint(c);}catch(e){flash(c,tr(c,'err'));}
    }else{const row=moveState(readLocal(),next,nowS());writeLocal(row);snap=fromRow(row);repaint(c);}
  }
  function flash(c,msg){const el=document.querySelector('[data-ss-msg]');if(el){el.textContent=msg;el.hidden=false;}else if(typeof alert==='function')alert(msg);}
  let wired=false;
  function wire(c){
    window.__hlStudyCtx=c;
    if(wired)return;wired=true;
    document.addEventListener('click',e=>{
      const cx=window.__hlStudyCtx;if(!cx)return;
      const b=e.target.closest?.('[data-ss-act]');if(b){e.preventDefault();act(b.dataset.ssAct,cx);return;}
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
      <div class="ss-stage" data-ss-scene>${scene((snap||fromRow(readLocal())).state,c)}</div>
      <a class="ss-go" href="#/study">${escH(tr(c,'groups'))}<span aria-hidden="true">›</span></a></section>`;
  }
  function mountHome(c){wire(c);load(c);startTick();}

  /* ── #/study and #/study/<id> ── */
  function view(sub,c){
    const id=/^\d+$/.test(sub||'')?sub:'';
    if(id)return `<div class="shell ss-page"><p class="ss-back"><a href="#/study">${escH(tr(c,'back'))}</a></p><div id="ssGroup" aria-busy="true"><p class="ss-wait">…</p></div><p class="ss-msg" data-ss-msg hidden role="alert"></p></div>`;
    const params=new URLSearchParams(location.hash.split('?')[1]||''),code=(params.get('code')||'').replace(/[^A-Za-z0-9]/g,'').slice(0,6);
    return `<div class="shell ss-page"><h1 class="ss-h">${escH(tr(c,'title'))}</h1>
      <div data-ss-card="page">${cardHtml(c,false)}</div>
      <div class="ss-stage" data-ss-scene>${scene((snap||fromRow(readLocal())).state,c)}</div>
      <section class="ss-groups" aria-labelledby="ssGH"><h2 id="ssGH">${escH(tr(c,'groupsH'))}</h2>
      ${c.signedIn?`<ul class="ss-glist" id="ssGList"><li class="ss-wait">…</li></ul>
        <form class="ss-form" data-ss-form="join"><label class="sr-only" for="ssJoin">${escH(tr(c,'join'))}</label><input id="ssJoin" maxlength="8" autocomplete="off" autocapitalize="characters" placeholder="${escH(tr(c,'joinPh'))}" value="${escH(code)}"><button type="submit">${escH(tr(c,'join'))}</button></form>
        <form class="ss-form" data-ss-form="make"><label class="sr-only" for="ssMake">${escH(tr(c,'make'))}</label><input id="ssMake" maxlength="30" autocomplete="off" placeholder="${escH(tr(c,'makePh'))}"><button type="submit">${escH(tr(c,'make'))}</button></form>`
      :`<p class="ss-note">${escH(tr(c,'login'))} <a href="#/login?next=${encodeURIComponent('#/study'+(code?'?code='+code:''))}">${escH(tr(c,'loginGo'))} →</a></p>`}
      <p class="ss-msg" data-ss-msg hidden role="alert"></p></section></div>`;
  }
  const avatar=m=>m.av&&/^(https:|data:image\/)/.test(m.av)?`<img src="${escH(m.av)}" alt="" width="36" height="36" loading="lazy">`:`<span>${escH((m.nickname||'?').slice(0,1))}</span>`;
  let groupTimer=0;
  async function mount(sub,c){
    wire(c);clearInterval(groupTimer);
    const id=/^\d+$/.test(sub||'')?sub:'';
    if(!id){
      const r=await load(c);const box=document.getElementById('ssGList');if(!box)return;
      const gs=r?.groups||[];
      box.innerHTML=gs.length?gs.map(g=>`<li><a class="ss-grow" href="#/study/${g.id}"><b>${escH(g.name)}</b><span>${g.members}${escH(tr(c,'members'))}${g.studying?` · <em>${g.studying}${escH(tr(c,'studyingN'))}</em>`:''}</span><i aria-hidden="true">›</i></a></li>`).join('')
        :`<li class="ss-empty">${escH(tr(c,'none'))}</li>`;
      return;
    }
    if(!c.signedIn){location.hash='#/study';return;}
    const paint=async()=>{
      const box=document.getElementById('ssGroup');if(!box){clearInterval(groupTimer);return;}
      let r;try{r=await c.api('GET','/api/study/groups/'+id);}catch(e){box.innerHTML=`<p class="ss-note">${escH(tr(c,'errCode'))}</p>`;clearInterval(groupTimer);return;}
      const at=Date.now();
      box.removeAttribute('aria-busy');
      box.innerHTML=`<h1 class="ss-h">${escH(r.group.name)}</h1>
        <p class="ss-code">${escH(tr(c,'code'))} <b>${escH(r.group.code)}</b> <button type="button" data-ss-copy="${escH(r.group.code)}">${escH(tr(c,'copy'))}</button>${navigator.share?` <button type="button" data-ss-copy="${escH(r.group.code)}" data-share="1">${escH(tr(c,'share'))}</button>`:''}</p>
        <ol class="ss-members">${r.members.map((m,i)=>`<li class="ss-m ss-${m.state}${m.me?' ss-mine':''}"><span class="ss-rank">${i+1}</span><span class="ss-av">${avatar(m)}</span>
          <span class="ss-mn"><b>${escH(m.nickname||'#'+m.id)}${m.me?` <small>(${escH(tr(c,'me'))})</small>`:''}${m.owner?` <small class="ss-own">${escH(tr(c,'owner'))}</small>`:''}</b><span class="ss-chip"><i></i>${escH(tr(c,m.state))}</span></span>
          <b class="ss-mt"${m.state==='study'?` data-ss-live data-base="${m.today_sec}" data-at="${at}"`:''}>${clock(m.today_sec)}</b></li>`).join('')}</ol>
        <p><button type="button" class="ss-leave" data-ss-leave="${escH(r.group.id)}">${escH(tr(c,'leave'))}</button></p>`;
      startTick();
    };
    await paint();groupTimer=setInterval(paint,30000);
  }
  window.HL_STUDY={homeCard,mountHome,view,mount,scene,todaySec,moveState,kstDay,clock};
})();
