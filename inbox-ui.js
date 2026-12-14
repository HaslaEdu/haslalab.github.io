/* The bell and the token count in the header, each opening its own full page (a side panel on a desktop).
   Notifications (bell): what the account's inbox holds (GET /api/me/inbox, community/src/inbox.js) — site notices,
   achievements, comments on the member's posts and replies, class posts and assignments — and what this device knows
   by itself (ctx.local(): a streak about to break tonight, achievements earned here). Guests get the device's ones.
   Tokens (⚡N, signed in): the balance, ways to earn, what tokens are spent on, and the history.
   The bell carries a dot while something is new; opening the notifications marks them read.
   index.html calls HL_INBOX.init({api, signedIn, lang, local, achTitle}) once; the header refreshes on page changes,
   on return to the tab and every few minutes. */
(function(){
  'use strict';
  if(typeof window==='undefined'||window.HL_INBOX)return;
  const T={
    ko:{bell:'알림',tokens:'내 토큰',none:'알림이 없습니다.',guest:'로그인하면 공지, 댓글, 학급 소식도 여기에 와요.',loginGo:'로그인',close:'닫기',back:'뒤로',
      comment:'{who}님이 내 글에 댓글을 남겼어요',reply:'{who}님이 내 댓글에 답글을 남겼어요',class:'{title} 학급에 새 글',assignment:'{title} 학급에 새 과제',
      notice:'공지',achievement:'업적 달성: {title}',streak:'연속 {n}일 기록이 오늘 끊겨요',streakSub:'자정 전에 한 문제만 풀면 이어져요.',
      tokIn:'토큰 +{n}',tokOut:'토큰 {n}',tabs:['받기','쓰기','내역'],go:'가기',noHist:'최근 30일 동안 토큰 내역이 없어요.',
      earn:[['매일 출석 체크','3일 연속마다 +0.1, 한 달 개근이면 +0.3 더','0.1','#/'],['업적 달성','업적 하나마다, 계정당 한 번','0.1','#/achievements'],['월별문제 상위권','달마다 상위권에게','+','#/olympiad']],
      spend:[['서술형 답안 채점','한 번에','0.1'],['실전 모드 응시','시험마다 안내된 만큼','·']],
      guestTok:'로그인하면 토큰을 모으고 쓸 수 있어요.',
      reasons:{checkin:'출석 보상',achievement:'업적 보상',grade:'서술형 채점',start:'실전 모드 응시',refund:'환불',grant:'지급',purchase:'구매',ad:'광고 보상',cancel:'취소',monthly:'월별문제 보상',invite:'초대 보상'},
      ago:{now:'방금',m:'분 전',h:'시간 전',d:'일 전'},err:'불러오지 못했어요. 잠시 후 다시 열어 주세요.'},
    en:{bell:'Notifications',tokens:'My tokens',none:'No notifications.',guest:'Sign in to get notices, comments and class news here too.',loginGo:'Sign in',close:'Close',back:'Back',
      comment:'{who} commented on your post',reply:'{who} replied to your comment',class:'New post in {title}',assignment:'New assignment in {title}',
      notice:'Notice',achievement:'Achievement: {title}',streak:'Your {n}-day streak ends today',streakSub:'Solve one problem before midnight to keep it.',
      tokIn:'+{n} token',tokOut:'{n} token',tabs:['Earn','Spend','History'],go:'Go',noHist:'No token activity in the last 30 days.',
      earn:[['Daily check-in','+0.1 every third day in a row, +0.3 for a full month','0.1','#/'],['Achievements','Each one, once per account','0.1','#/achievements'],['Monthly problem','Top places each month','+','#/olympiad']],
      spend:[['Written-answer grading','Each time','0.1'],['Timed exam','As shown for each exam','·']],
      guestTok:'Sign in to earn and spend tokens.',
      reasons:{checkin:'Check-in',achievement:'Achievement',grade:'Written grading',start:'Timed exam',refund:'Refund',grant:'Granted',purchase:'Purchase',ad:'Ad reward',cancel:'Cancelled',monthly:'Monthly problem',invite:'Invite'},
      ago:{now:'just now',m:' min ago',h:' h ago',d:' d ago'},err:'Could not load. Please try again in a moment.'}};
  const READ_KEY='hlInboxRead';
  let C=null,data=null,busy=null,lastAt=0;
  const L=()=>T[C&&C.lang()==='en'?'en':'ko'];
  const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const fmtTok=v=>{const n=Math.round((Number(v)||0)*10)/10;return Number.isInteger(n)?String(n):n.toFixed(1);};
  const ago=at=>{const s=Math.max(0,Date.now()/1000-at),a=L().ago;return s<60?a.now:s<3600?Math.floor(s/60)+a.m:s<86400?Math.floor(s/3600)+a.h:Math.floor(s/86400)+a.d;};
  const localRead=()=>{try{return Number(localStorage.getItem(READ_KEY))||0;}catch(e){return 0;}};
  const bellSvg='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5a5.5 5.5 0 0 0-5.5 5.5v3.6L5 15.5v1h14v-1l-1.5-2.9V9A5.5 5.5 0 0 0 12 3.5z"/><path d="M9.8 18.5a2.3 2.3 0 0 0 4.4 0"/></svg>';
  const boltSvg='<svg class="hlib-bolt" viewBox="0 0 24 24" aria-hidden="true"><path d="M13.5 2.5 5 13.5h6l-1 8 8.5-11h-6z"/></svg>';
  const trophySvg='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M9 20h6"/></svg>';
  const backSvg='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
  const docSvg='<svg class="hlib-doc" viewBox="0 0 48 56" aria-hidden="true"><path d="M4 2h40v38L30 54H4z"/><path d="M30 54V40h14"/></svg>';

  /* this device's own notifications, merged with the account's (an achievement the account already lists is not repeated) */
  function localItems(){
    let v=[];try{v=(C.local&&C.local())||[];}catch(e){v=[];}
    const read=localRead();return v.filter(x=>x&&Number.isFinite(x.at)).map(x=>({...x,local:true,new:x.at>read}));
  }
  function notes(){
    const loc=localItems(),srv=(data?.items||[]).filter(x=>x.kind!=='token');
    const have=new Set(srv.filter(x=>x.kind==='achievement').map(x=>x.ach_id));
    return [...srv,...loc.filter(x=>x.kind!=='achievement'||!have.has(x.ach_id))].sort((a,b)=>b.at-a.at);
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
    busy=C.api('GET','/api/me/inbox').then(r=>{data=r;lastAt=Date.now();paintHead();return r;},()=>{paintHead();return null;}).finally(()=>{busy=null;});
    return busy;
  }
  function itemHtml(x){
    const t=L();let text='',sub='',href='',icon='',cls='';
    if(x.kind==='comment'||x.kind==='reply'){text=t[x.kind].replace('{who}',esc(x.who||'?'));sub=(x.title?x.title+' · ':'')+(x.text||'');href='#/community/post/'+x.post_id;icon='💬';}
    else if(x.kind==='class'||x.kind==='assignment'){text=t[x.kind].replace('{title}',esc(x.title));sub=x.text||'';href='#/classes?class='+x.class_id;icon=x.kind==='assignment'?'📝':'🏫';}
    else if(x.kind==='notice'){text=`<span class="hlib-tag">${esc(t.notice)}</span> ${esc(x.title)}`;href='#/community/post/'+x.post_id;icon='📢';}
    else if(x.kind==='achievement'){const nm=x.title||(C.achTitle&&C.achTitle(x.ach_id))||x.ach_id;text=t.achievement.replace('{title}',esc(nm));href='#/achievements';icon='🏆';}
    else if(x.kind==='streak'){text=esc(t.streak.replace('{n}',x.n|0));sub=t.streakSub;href='#/learn/practice';icon='🔥';cls=' warn';}
    else if(x.kind==='token'){const n=Number(x.delta)||0;text=esc((n>=0?t.tokIn:t.tokOut).replace('{n}',fmtTok(n)));sub=t.reasons[x.reason]||x.reason;icon='⚡';}
    const inner=`<span class="hlib-ic" aria-hidden="true">${icon}</span><span class="hlib-tx"><b>${text}</b>${sub?`<small>${esc(sub)}</small>`:''}<time>${esc(ago(x.at))}</time></span>`;
    return `<li class="${x.new?'new':''}${cls}">${href?`<a href="${href}" data-ib-close>${inner}</a>`:`<div>${inner}</div>`}</li>`;
  }
  function page(){
    let dlg=document.getElementById('hlInboxDlg');
    if(!dlg){dlg=document.createElement('dialog');dlg.id='hlInboxDlg';dlg.className='hlib-dlg';document.body.append(dlg);
      dlg.addEventListener('click',e=>{if(e.target===dlg||e.target.closest('[data-ib-close]')){dlg.close();return;}
        const tb=e.target.closest('[data-ib-tab]');if(tb){dlg.dataset.tab=tb.dataset.ibTab;paintTok(dlg);}});}
    return dlg;
  }
  const top=title=>`<header class="hlib-top"><button type="button" class="hlib-back" data-ib-close aria-label="${esc(L().back)}">${backSvg}</button><h2>${esc(title)}</h2><span></span></header>`;
  function paintBell(dlg){
    const t=L(),list=notes();
    const guest=C.signedIn()?'':`<p class="hlib-guest">${esc(t.guest)} <a href="#/login" data-ib-close>${esc(t.loginGo)} →</a></p>`;
    const err=C.signedIn()&&!data?`<p class="hlib-guest">${esc(t.err)}</p>`:'';
    dlg.innerHTML=top(t.bell)+`<div class="hlib-body">${guest}${err}${list.length?`<ul class="hlib-list">${list.map(itemHtml).join('')}</ul>`:`<div class="hlib-none">${docSvg}<p>${esc(t.none)}</p></div>`}</div>`;
  }
  function paintTok(dlg){
    const t=L(),tab=dlg.dataset.tab||'earn';
    if(!C.signedIn()){dlg.innerHTML=top(t.tokens)+`<div class="hlib-body"><div class="hlib-none">${boltSvg}<p>${esc(t.guestTok)} <a href="#/login" data-ib-close>${esc(t.loginGo)} →</a></p></div></div>`;return;}
    const bal=data?fmtTok(data.tokens):'–',hist=(data?.items||[]).filter(x=>x.kind==='token');
    const row=([name,sub,amt,href])=>`<li><span class="hlib-tx"><b>${esc(name)}</b><small>${esc(sub)}</small></span><span class="hlib-amt">${amt==='+'||amt==='·'?'':boltSvg+esc(amt)}</span>${href?`<a class="hlib-go" href="${href}" data-ib-close>${esc(t.go)}</a>`:''}</li>`;
    const body=tab==='spend'?`<ul class="hlib-rows">${t.spend.map(row).join('')}</ul>`
      :tab==='hist'?(hist.length?`<ul class="hlib-list">${hist.map(itemHtml).join('')}</ul>`:`<div class="hlib-none"><p>${esc(t.noHist)}</p></div>`)
      :`<ul class="hlib-rows">${t.earn.map(row).join('')}</ul>`;
    const tabs=[['earn',t.tabs[0]],['spend',t.tabs[1]],['hist',t.tabs[2]]];
    dlg.innerHTML=top('')+`<div class="hlib-body"><div class="hlib-bal"><h2>${esc(t.tokens)}</h2><b>${boltSvg}${bal}</b></div>
      <div class="hlib-seg" role="tablist">${tabs.map(([k,n])=>`<button type="button" role="tab" data-ib-tab="${k}" aria-selected="${k===tab}">${esc(n)}</button>`).join('')}</div>${body}</div>`;
  }
  function open(which){
    const dlg=page();dlg.dataset.view=which;dlg.dataset.tab='earn';
    const paint=()=>which==='tok'?paintTok(dlg):paintBell(dlg);
    paint();
    if(typeof dlg.showModal==='function'&&!dlg.open)dlg.showModal();else dlg.setAttribute('open','');
    if(which==='bell'){try{localStorage.setItem(READ_KEY,String(Math.floor(Date.now()/1000)));}catch(e){}}
    const done=()=>{if(which==='bell'&&data)data.items.forEach(x=>{if(x.kind!=='token')x.new=false;});paintHead();};
    if(C.signedIn())refresh(true).then(()=>{if(dlg.open&&dlg.dataset.view===which)paint();
      if(which==='bell'&&data?.unread)C.api('POST','/api/me/inbox/read',{}).then(()=>{if(data)data.unread=0;done();},()=>{});else done();});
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
