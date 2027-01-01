/* The bell and the token count in the header, each opening its own full page (a side panel on a desktop).
   Notifications (bell): what the account's inbox holds (GET /api/me/inbox, community/src/inbox.js) — site notices,
   the tokens of new achievements, comments on the member's posts and replies, class posts and assignments — and what this
   device knows by itself (ctx.local(): a streak about to break tonight; for a guest, achievements whose token needs an
   account). An achievement's token is paid when it is accepted: 수락 on its row, 전체 수락 for all (POST
   /api/me/achievements/claim); the token page has the same button.
   Tokens (⚡N, signed in): the balance, ways to earn, what tokens are spent on, and the history.
   The bell carries a dot while something is new; opening the notifications marks them read. The list filters by kind,
   and each notification can be deleted (× on the row), or all at once (모두 지우기): the account's through
   POST /api/me/inbox/hide and /clear, this device's in localStorage.
   ctx.api is the community's cmApi, which adds the /api prefix itself.
   index.html calls HL_INBOX.init({api, signedIn, lang, local, achTitle}) once; the header refreshes on page changes,
   on return to the tab and every few minutes. */
(function(){
  'use strict';
  if(typeof window==='undefined'||window.HL_INBOX)return;
  const T={
    ko:{bell:'알림',tokens:'내 토큰',none:'알림이 없습니다.',guest:'로그인하면 공지, 댓글, 학급 소식도 여기에 와요.',loginGo:'로그인',close:'닫기',back:'뒤로',
      comment:'{who}님이 내 글에 댓글을 남겼어요',nudge:'{who}님이 콕 찔렀어요',nudgeSub:'같이 공부해요!',study:'{who}님이 공부를 시작했어요',studySub:'스터디 그룹에서 같이 해요.',tutor:'새 사진 질문이 배정됐어요',reply:'{who}님이 내 댓글에 답글을 남겼어요',class:'{title} 학급에 새 글',assignment:'{title} 학급에 새 과제',
      notice:'공지',reward:'업적 보상 토큰 +{n}',rewardGuest:'로그인하면 토큰을 받을 수 있어요.',accept:'수락',acceptAll:'전체 수락',waiting:'받을 수 있는 토큰',got:'토큰을 받았어요',gotErr:'토큰을 받지 못했어요. 잠시 후 다시 눌러 주세요.',streak:'연속 {n}일 기록이 오늘 끊겨요',streakSub:'자정 전에 한 문제만 풀면 이어져요.',
      tokIn:'토큰 +{n}',tokOut:'토큰 {n}',tabs:['받기','쓰기','내역'],go:'가기',noHist:'최근 30일 동안 토큰 내역이 없어요.',
      earn:[['매일 출석 체크','3일 연속마다 +0.1, 한 달 개근이면 +0.3 더','0.1','#/','flame'],['업적 달성','달성하면 알림에서 수락, 계정당 한 번','0.1','#/achievements','medal'],['월별문제 상위권','달마다 상위권에게','+','#/olympiad','trophy']],
      spend:[['서술형 답안 채점','한 번에','0.1','','clip'],['실전 모드 응시','시험마다 안내된 만큼','·','','doc']],
      guestTok:'로그인하면 토큰을 모으고 쓸 수 있어요.',
      reasons:{checkin:'출석 보상',achievement:'업적 보상',grade:'서술형 채점',start:'실전 모드 응시',refund:'환불',grant:'지급',purchase:'구매',ad:'광고 보상',cancel:'취소',monthly:'월별문제 보상',invite:'초대 보상'},
      ago:{now:'방금',m:'분 전',h:'시간 전',d:'일 전'},err:'불러오지 못했어요. 잠시 후 다시 열어 주세요.',loading:'불러오는 중…',retry:'다시 시도',del:'삭제',clearAll:'모두 지우기',clearAsk:'알림을 모두 지울까요?',filters:{all:'전체',talk:'댓글',ach:'보상',class:'학급',notice:'공지'},noneHere:'이 종류의 알림이 없어요.'},
    en:{bell:'Notifications',tokens:'My tokens',none:'No notifications.',guest:'Sign in to get notices, comments and class news here too.',loginGo:'Sign in',close:'Close',back:'Back',
      comment:'{who} commented on your post',nudge:'{who} nudged you',nudgeSub:'Time to study together!',study:'{who} started studying',studySub:'Join them in your study group.',tutor:'A photo question was assigned to you',reply:'{who} replied to your comment',class:'New post in {title}',assignment:'New assignment in {title}',
      notice:'Notice',reward:'Achievement reward: +{n} token',rewardGuest:'Sign in to receive the token.',accept:'Accept',acceptAll:'Accept all',waiting:'Tokens to accept',got:'Tokens received',gotErr:'The tokens could not be added. Please try again in a moment.',streak:'Your {n}-day streak ends today',streakSub:'Solve one problem before midnight to keep it.',
      tokIn:'+{n} token',tokOut:'{n} token',tabs:['Earn','Spend','History'],go:'Go',noHist:'No token activity in the last 30 days.',
      earn:[['Daily check-in','+0.1 every third day in a row, +0.3 for a full month','0.1','#/','flame'],['Achievements','Accept each one in your notifications, once per account','0.1','#/achievements','medal'],['Monthly problem','Top places each month','+','#/olympiad','trophy']],
      spend:[['Written-answer grading','Each time','0.1','','clip'],['Timed exam','As shown for each exam','·','','doc']],
      guestTok:'Sign in to earn and spend tokens.',
      reasons:{checkin:'Check-in',achievement:'Achievement',grade:'Written grading',start:'Timed exam',refund:'Refund',grant:'Granted',purchase:'Purchase',ad:'Ad reward',cancel:'Cancelled',monthly:'Monthly problem',invite:'Invite'},
      ago:{now:'just now',m:' min ago',h:' h ago',d:' d ago'},err:'Could not load. Please try again in a moment.',loading:'Loading…',retry:'Try again',del:'Delete',clearAll:'Clear all',clearAsk:'Clear all notifications?',filters:{all:'All',talk:'Comments',ach:'Rewards',class:'Classes',notice:'Notices'},noneHere:'Nothing of this kind.'}};
  const READ_KEY='hlInboxRead';
  let C=null,data=null,busy=null,lastAt=0,failed=false,filter='all';
  const HIDE_KEY='hlInboxHidden',CLEAR_KEY='hlInboxCleared';
  const lsGet=(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v);}catch(e){return d;}};
  const lsSet=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}};
  const localKey=x=>`l:${x.kind}:${x.ach_id||x.n||''}:${x.at}`;
  const KINDS={talk:['comment','reply','tutor','nudge','study'],class:['class','assignment'],ach:['achievement'],notice:['notice']};
  const L=()=>T[C&&C.lang()==='en'?'en':'ko'];
  const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const fmtTok=v=>{const n=Math.round((Number(v)||0)*10)/10;return Number.isInteger(n)?String(n):n.toFixed(1);};
  const ago=at=>{const s=Math.max(0,Date.now()/1000-at),a=L().ago;
    /* the other languages: the browser's own words for it */
    const l=document.documentElement.lang||'ko';
    if(!/^(ko|en)/i.test(l)&&s>=60)try{const [n,u]=s<3600?[s/60,'minute']:s<86400?[s/3600,'hour']:[s/86400,'day'];return new Intl.RelativeTimeFormat(l,{style:'short'}).format(-Math.floor(n),u);}catch(e){}
    return s<60?a.now:s<3600?Math.floor(s/60)+a.m:s<86400?Math.floor(s/3600)+a.h:Math.floor(s/86400)+a.d;};
  const localRead=()=>{try{return Number(localStorage.getItem(READ_KEY))||0;}catch(e){return 0;}};
  /* solid glyphs (24 × 24), drawn once: the header buttons, and in the lists each kind on its own tinted circle */
  const G={
    bell:'M12 2.5a6 6 0 0 0-6 6v3.4c0 .7-.2 1.4-.6 2L4 16.2V17.5h16v-1.3l-1.4-2.3c-.4-.6-.6-1.3-.6-2V8.5a6 6 0 0 0-6-6zM9.4 19a2.6 2.6 0 0 0 5.2 0z',
    bolt:'M13.9 1.8 4.6 13.3c-.3.4 0 .9.5.9h5.4l-1.4 7.6c-.1.6.6.9 1 .4l9.3-11.5c.3-.4 0-.9-.5-.9h-5.4l1.4-7.6c.1-.6-.6-.9-1-.4z',
    trophy:'M7 3h10v1.5h3.2V7a4.3 4.3 0 0 1-3.6 4.2A5 5 0 0 1 13 14.4V17h3.5v3.5h-9V17H11v-2.6a5 5 0 0 1-3.6-3.2A4.3 4.3 0 0 1 3.8 7V4.5H7zm0 3.4H5.7V7c0 1 .6 1.8 1.4 2.2zm10 0v2.8c.8-.4 1.3-1.2 1.3-2.2v-.6z',
    megaphone:'M18.5 4.2v15.6c0 .6-.6.9-1.1.6L12 17H9.6l1.1 3.8c.1.5-.2 1-.8 1H8c-.4 0-.7-.3-.8-.6L5.9 17H5a2.5 2.5 0 0 1-2.5-2.5v-5A2.5 2.5 0 0 1 5 7h7l5.4-3.4c.5-.3 1.1 0 1.1.6zM20 9.5a3 3 0 0 1 0 5z',
    chat:'M5 3.5h14A2.5 2.5 0 0 1 21.5 6v9a2.5 2.5 0 0 1-2.5 2.5h-7.6l-4.6 3.6c-.5.4-1.3 0-1.3-.6v-3H5A2.5 2.5 0 0 1 2.5 15V6A2.5 2.5 0 0 1 5 3.5z',
    cap:'M12 3.2 1.8 8.4 12 13.6l8.2-4.2v5.8h1.8V8.4zM5.5 12.1v4c0 1.9 2.9 3.6 6.5 3.6s6.5-1.7 6.5-3.6v-4L12 15.4z',
    clip:'M9 2.5h6c.6 0 1 .4 1 1V4h2.5c.8 0 1.5.7 1.5 1.5v15c0 .8-.7 1.5-1.5 1.5h-13C4.7 22 4 21.3 4 20.5v-15C4 4.7 4.7 4 5.5 4H8v-.5c0-.6.4-1 1-1zm-.3 10.3L7.6 14l3 3 5.9-6-1.1-1.1-4.8 4.9z',
    flame:'M12.6 1.8c.4 3.2 2.7 4.9 4.3 7 1.2 1.6 1.9 3.3 1.9 5.2a6.8 6.8 0 0 1-13.6 0c0-2.6 1.3-4.6 3.1-6 .3-.2.7 0 .7.4.1 1.4.7 2.6 1.7 3.2.4-2.9-.1-6 1.2-9.5.1-.4.6-.5.7-.3z',
    medal:'M7 2h3.4l1.6 3.4L13.6 2H17l-2.8 5.9a6.5 6.5 0 1 1-4.4 0zm5 8.2-1.1 2.3-2.5.3 1.8 1.7-.4 2.5 2.2-1.2 2.2 1.2-.4-2.5 1.8-1.7-2.5-.3z',
    doc:'M6 2h8.5L20 7.5V21c0 .6-.4 1-1 1H6c-.6 0-1-.4-1-1V3c0-.6.4-1 1-1zm8 1.5V8h4.5z'};
  const ico=(k,cls='')=>`<svg class="hlib-g${cls?' '+cls:''}" viewBox="0 0 24 24" aria-hidden="true"><path d="${G[k]}"/></svg>`;
  /* a list row's badge: the glyph on a soft circle of its kind's colour */
  const badge=k=>`<span class="hlib-ic k-${k}" aria-hidden="true">${ico(k)}</span>`;
  const bellSvg=ico('bell'),boltSvg=ico('bolt','hlib-bolt'),trophySvg=ico('trophy');
  const backSvg='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
  const docSvg=ico('doc','hlib-doc');

  /* this device's own notifications, merged with the account's; a member's achievements come from the account alone, each
     with its token to accept */
  function localItems(){
    let v=[];try{v=(C.local&&C.local())||[];}catch(e){v=[];}
    const read=localRead(),hid=new Set(lsGet(HIDE_KEY,[])),cleared=Number(lsGet(CLEAR_KEY,0))||0;
    return v.filter(x=>x&&Number.isFinite(x.at)&&x.at>cleared).map(x=>({...x,local:true,key:localKey(x),new:x.at>read})).filter(x=>!hid.has(x.key));
  }
  function notes(){
    const loc=localItems(),srv=(data?.items||[]).filter(x=>x.kind!=='token');
    return [...srv.filter(x=>x.kind!=='achievement'||x.reward),...loc.filter(x=>x.kind!=='achievement'||!C.signedIn())].sort((a,b)=>b.at-a.at);
  }
  const rewards=()=>C.signedIn()?(data?.items||[]).filter(x=>x.kind==='achievement'&&x.reward):[];
  /* what waits to be accepted, on top of both pages */
  function rewardBar(){
    const t=L(),r=rewards();if(!r.length)return '';
    return `<div class="hlib-rw"><span><small>${esc(t.waiting)}</small><b>${boltSvg}${esc(fmtTok(r.reduce((a,x)=>a+x.reward,0)))}</b></span><button type="button" class="hlib-take" data-ib-take="*"${taking?' disabled':''}>${esc(t.acceptAll)}</button></div>`;
  }
  let taking=false,sayT=0;
  function say(dlg,msg){let b=dlg.querySelector('.hlib-say');if(!b){b=document.createElement('p');b.className='hlib-say';b.setAttribute('role','status');dlg.append(b);}b.textContent=msg;clearTimeout(sayT);sayT=setTimeout(()=>b.remove(),3000);}
  async function take(dlg,id){
    if(taking||!data)return;taking=true;
    const paint=()=>{if(dlg.dataset.view==='tok')paintTok(dlg);else paintBell(dlg);paintHead();};
    const body=dlg.querySelector('.hlib-body'),at=body?body.scrollTop:0;
    dlg.querySelectorAll('[data-ib-take]').forEach(b=>{b.disabled=true;});
    try{
      const r=await C.api('POST','/me/achievements/claim',id==='*'?{all:true}:{ids:[id]});
      /* what the account no longer holds as waiting leaves the list, also when another device took it first */
      if(data){data.tokens=r.tokens;data.items=data.items.filter(x=>!(x.kind==='achievement'&&(id==='*'||x.ach_id===id)));
        if(r.accepted.length){const now=Math.floor(Date.now()/1000);data.items.unshift(...r.accepted.map(()=>({kind:'token',at:now,delta:r.added/r.accepted.length,reason:'achievement'})));}}
      taking=false;paint();say(dlg,`${L().got}${r.added?' +'+fmtTok(r.added):''}`);
    }catch(e){taking=false;paint();say(dlg,L().gotErr);}
    const now=dlg.querySelector('.hlib-body');if(now)now.scrollTop=at;
  }
  const unread=()=>notes().filter(x=>x.new).length;

  function ensure(){
    const tools=document.getElementById('hdTools');if(!tools)return null;
    let box=document.getElementById('hlInbox');
    if(!box){box=document.createElement('div');box.id='hlInbox';box.className='hlib';tools.prepend(box);
      /* the trophy: achievements, on a phone (a tablet or a computer has them under the rankings button) */
      box.innerHTML=`<a class="hlib-ach" href="#/achievements" aria-label="${C&&C.lang()==='en'?'Achievements':'업적'}">${trophySvg}</a><a class="hlib-tok" href="#" data-ib="tok" hidden>${boltSvg}<b data-ib-n>0</b></a><button type="button" class="hlib-bell" data-ib="bell">${bellSvg}<i class="hlib-dot" hidden></i></button>`;
      box.addEventListener('click',e=>{const b=e.target.closest('[data-ib]');if(!b)return;e.preventDefault();open(b.dataset.ib==='tok'?'tok':'bell');});}
    box.querySelector('[data-ib=tok]').setAttribute('aria-label',L().tokens);
    return box;
  }
  function paintHead(){
    const box=ensure();if(!box)return;
    const tok=box.querySelector('[data-ib=tok]'),dot=box.querySelector('.hlib-dot'),n=unread();
    tok.hidden=!(C.signedIn()&&data);if(!tok.hidden)box.querySelector('[data-ib-n]').textContent=fmtTok(data.tokens);
    dot.hidden=!n;box.querySelector('[data-ib=bell]').setAttribute('aria-label',L().bell+(n?` (${n})`:''));
  }
  async function refresh(force){
    if(!C)return;ensure();
    if(!C.signedIn()){data=null;paintHead();return;}
    if(!force&&Date.now()-lastAt<60000){paintHead();return;}
    if(busy)return busy;
    busy=C.api('GET','/me/inbox').then(r=>{data=r;failed=false;lastAt=Date.now();paintHead();return r;},()=>{failed=true;paintHead();return null;}).finally(()=>{busy=null;});
    return busy;
  }
  function itemHtml(x){
    const t=L();let text='',sub='',href='',icon='',cls='',act='';
    if(x.kind==='comment'||x.kind==='reply'){text=t[x.kind].replace('{who}',esc(x.who||'?'));sub=(x.title?x.title+' · ':'')+(x.text||'');href='#/community/post/'+x.post_id;icon=badge('chat');}
    else if(x.kind==='tutor'){text=esc(t.tutor);sub=x.title||'';href='#/community/post/'+x.post_id;icon=badge('chat');}
    else if(x.kind==='class'||x.kind==='assignment'){text=t[x.kind].replace('{title}',esc(x.title));sub=x.text||'';href='#/classes?class='+x.class_id;icon=badge(x.kind==='assignment'?'clip':'cap');}
    else if(x.kind==='notice'){text=`<span class="hlib-tag">${esc(t.notice)}</span> ${esc(x.title)}`;href='#/community/post/'+x.post_id;icon=badge('megaphone');}
    else if(x.kind==='achievement'){const nm=x.title||(C.achTitle&&C.achTitle(x.ach_id))||x.ach_id;text=esc(t.reward.replace('{n}',fmtTok(x.reward||0.1)));sub=nm;icon=badge('medal');
      if(x.reward&&!x.local){cls=' rw';act=`<button type="button" class="hlib-take" data-ib-take="${esc(x.ach_id)}" aria-label="${esc(t.accept)}: ${esc(nm)}"${taking?' disabled':''}>${esc(t.accept)}</button>`;}else{sub=t.rewardGuest;href='#/login';}}
    else if(x.kind==='nudge'||x.kind==='study'){text=esc(t[x.kind].replace('{who}',x.who||'?'));sub=t[x.kind+'Sub'];href='#/study';icon=badge(x.kind==='nudge'?'chat':'flame');}
    else if(x.kind==='streak'){text=esc(t.streak.replace('{n}',x.n|0));sub=t.streakSub;href='#/learn/practice';icon=badge('flame');cls=' warn';}
    else if(x.kind==='token'){const n=Number(x.delta)||0;text=esc((n>=0?t.tokIn:t.tokOut).replace('{n}',fmtTok(n)));sub=t.reasons[x.reason]||x.reason;icon=badge('bolt');}
    const inner=`${icon}<span class="hlib-tx"><b>${text}</b>${sub?`<small>${esc(sub)}</small>`:''}<time>${esc(ago(x.at))}</time></span>`;
    const del=act?act:x.key&&x.kind!=='token'?`<button type="button" class="hlib-del" data-ib-del="${esc(x.key)}" aria-label="${esc(L().del)}">×</button>`:'';
    return `<li class="${x.new?'new':''}${cls}">${href?`<a href="${href}" data-ib-close>${inner}</a>`:`<div>${inner}</div>`}${del}</li>`;
  }
  function page(){
    let dlg=document.getElementById('hlInboxDlg');
    if(!dlg){dlg=document.createElement('dialog');dlg.id='hlInboxDlg';dlg.className='hlib-dlg';document.body.append(dlg);
      dlg.addEventListener('click',e=>{
        const d=e.target.closest('[data-ib-del]');if(d){e.preventDefault();e.stopPropagation();removeItems([d.dataset.ibDel]);paintBell(dlg);paintHead();return;}
        const tk=e.target.closest('[data-ib-take]');if(tk){e.preventDefault();take(dlg,tk.dataset.ibTake);return;}
        const f=e.target.closest('[data-ib-filter]');if(f){filter=f.dataset.ibFilter;paintBell(dlg);return;}
        if(e.target.closest('[data-ib-clear]')){if(confirm(L().clearAsk)){removeItems(null);filter='all';paintBell(dlg);paintHead();}return;}
        if(e.target.closest('[data-ib-retry]')){refresh(true).then(()=>paintBell(dlg));paintBell(dlg);return;}
        if(e.target===dlg||e.target.closest('[data-ib-close]')){dlg.close();return;}
        const tb=e.target.closest('[data-ib-tab]');if(tb){dlg.dataset.tab=tb.dataset.ibTab;paintTok(dlg);}});}
    return dlg;
  }
  const top=title=>`<header class="hlib-top"><button type="button" class="hlib-back" data-ib-close aria-label="${esc(L().back)}">${backSvg}</button><h2>${esc(title)}</h2><span></span></header>`;
  function paintBell(dlg){
    const t=L(),all=notes(),list=filter==='all'?all:all.filter(x=>(KINDS[filter]||[]).includes(x.kind));
    const guest=C.signedIn()?'':`<p class="hlib-guest">${esc(t.guest)} <a href="#/login" data-ib-close>${esc(t.loginGo)} →</a></p>`;
    const state=!C.signedIn()||data?'':failed&&!busy?`<p class="hlib-guest">${esc(t.err)} <button type="button" class="hlib-link" data-ib-retry>${esc(t.retry)}</button></p>`:`<p class="hlib-guest">${esc(t.loading)}</p>`;
    const chips=Object.entries(t.filters).map(([k,n])=>`<button type="button" data-ib-filter="${k}" aria-pressed="${k===filter}">${esc(n)}</button>`).join('');
    const tools=all.length?`<div class="hlib-tools"><div class="hlib-chips">${chips}</div>${all.some(x=>!x.reward)?`<button type="button" class="hlib-link" data-ib-clear>${esc(t.clearAll)}</button>`:''}</div>`:'';
    const right=`<span></span>`;
    dlg.innerHTML=top(t.bell).replace('<span></span></header>',right+'</header>')+`<div class="hlib-body">${guest}${state}${filter==='all'||filter==='ach'?rewardBar():''}${tools}${list.length?`<ul class="hlib-list">${list.map(itemHtml).join('')}</ul>`:`<div class="hlib-none">${docSvg}<p>${esc(all.length?t.noneHere:t.none)}</p></div>`}</div>`;
  }
  /* delete one (or, with keys = null, all): the account's on the server, this device's here */
  function removeItems(keys){
    const now=Math.floor(Date.now()/1000);
    if(keys===null){lsSet(CLEAR_KEY,now);lsSet(HIDE_KEY,[]);
      if(data)data.items=data.items.filter(x=>x.kind==='token'||x.reward);
      if(C.signedIn())return C.api('POST','/me/inbox/clear',{}).catch(()=>{});return Promise.resolve();}
    const srv=keys.filter(k=>!k.startsWith('l:')),loc=keys.filter(k=>k.startsWith('l:'));
    if(loc.length)lsSet(HIDE_KEY,[...new Set([...lsGet(HIDE_KEY,[]),...loc])].slice(-200));
    if(data)data.items=data.items.filter(x=>!keys.includes(x.key));
    return srv.length&&C.signedIn()?C.api('POST','/me/inbox/hide',{keys:srv}).catch(()=>{}):Promise.resolve();
  }
  function paintTok(dlg){
    const t=L(),tab=dlg.dataset.tab||'earn';
    if(!C.signedIn()){dlg.innerHTML=top(t.tokens)+`<div class="hlib-body"><div class="hlib-none">${boltSvg}<p>${esc(t.guestTok)} <a href="#/login" data-ib-close>${esc(t.loginGo)} →</a></p></div></div>`;return;}
    const bal=data?fmtTok(data.tokens):'–',hist=(data?.items||[]).filter(x=>x.kind==='token');
    const row=([name,sub,amt,href,ic])=>`<li>${ic?badge(ic):''}<span class="hlib-tx"><b>${esc(name)}</b><small>${esc(sub)}</small></span><span class="hlib-amt">${amt==='+'||amt==='·'?'':boltSvg+esc(amt)}</span>${href?`<a class="hlib-go" href="${href}" data-ib-close>${esc(t.go)}</a>`:''}</li>`;
    const body=tab==='spend'?`<ul class="hlib-rows">${t.spend.map(row).join('')}</ul>`
      :tab==='hist'?(hist.length?`<ul class="hlib-list">${hist.map(itemHtml).join('')}</ul>`:`<div class="hlib-none"><p>${esc(t.noHist)}</p></div>`)
      :`<ul class="hlib-rows">${t.earn.map(row).join('')}</ul>`;
    const tabs=[['earn',t.tabs[0]],['spend',t.tabs[1]],['hist',t.tabs[2]]];
    dlg.innerHTML=top('')+`<div class="hlib-body"><div class="hlib-bal"><h2>${esc(t.tokens)}</h2><b>${boltSvg}${bal}</b></div>
      ${rewardBar()}<div class="hlib-seg" role="tablist">${tabs.map(([k,n])=>`<button type="button" role="tab" data-ib-tab="${k}" aria-selected="${k===tab}">${esc(n)}</button>`).join('')}</div>${body}</div>`;
  }
  function open(which){
    const dlg=page();dlg.dataset.view=which;dlg.dataset.tab='earn';
    const paint=()=>which==='tok'?paintTok(dlg):paintBell(dlg);
    paint();
    if(typeof dlg.showModal==='function'&&!dlg.open)dlg.showModal();else dlg.setAttribute('open','');
    if(which==='bell'){try{localStorage.setItem(READ_KEY,String(Math.floor(Date.now()/1000)));}catch(e){}}
    const done=()=>{if(which==='bell'&&data)data.items.forEach(x=>{if(x.kind!=='token')x.new=false;});paintHead();};
    if(C.signedIn())refresh(true).then(()=>{if(dlg.open&&dlg.dataset.view===which)paint();
      if(which==='bell'&&data?.unread)C.api('POST','/me/inbox/read',{}).then(()=>{if(data)data.unread=0;done();},()=>{});else done();});
    else done();
  }
  function init(ctx){
    C=ctx;refresh(true);
    addEventListener('hashchange',()=>refresh(false));
    document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')refresh(false);});
    addEventListener('storage',e=>{if(e.key==='hlCmTok'){lastAt=0;refresh(true);}});
    setInterval(()=>{if(document.visibilityState==='visible')refresh(true);},180000);
  }
  window.HL_INBOX={init,refresh,open};
})();
