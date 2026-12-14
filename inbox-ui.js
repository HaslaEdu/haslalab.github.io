/* The bell and the token count in the header (GET /api/me/inbox, community/src/inbox.js): how many tokens the member
   has, and what happened for them lately — comments on their posts, replies, class posts and assignments, tokens in and
   out. The bell carries a dot while something is new; opening the list marks it read. A guest sees the bell, and the
   list asks them to sign in.
   index.html calls HL_INBOX.init({api, signedIn, lang}) once; the header refreshes on page changes, on return to the tab
   and every few minutes. */
(function(){
  'use strict';
  if(typeof window==='undefined'||window.HL_INBOX)return;
  const T={
    ko:{bell:'알림',tokens:'토큰',none:'새 소식이 없어요. 내 글에 댓글이 달리거나, 학급에 글이 올라오거나, 토큰이 들어오면 여기에 보여요.',
      login:'로그인하면 알림과 토큰을 볼 수 있어요.',loginGo:'로그인',close:'닫기',tabA:'알림',tabT:'토큰',have:'보유 토큰',
      comment:'{who}님이 내 글에 댓글을 남겼어요',reply:'{who}님이 내 댓글에 답글을 남겼어요',class:'{title} 학급에 새 글',assignment:'{title} 학급에 새 과제',
      tokIn:'토큰 +{n}',tokOut:'토큰 {n}',earn:'토큰 받는 방법',earnList:['매일 출석 체크','업적 달성 (업적마다 0.1)','월별문제 상위권'],use:'서술형 채점과 실전 모드에 쓰여요.',
      reasons:{checkin:'출석 보상',achievement:'업적 보상',grade:'서술형 채점',start:'실전 모드 응시',refund:'환불',grant:'지급',purchase:'구매',ad:'광고 보상',cancel:'취소',monthly:'월별문제 보상',invite:'초대 보상'},
      ago:{now:'방금',m:'분 전',h:'시간 전',d:'일 전'},err:'불러오지 못했어요. 잠시 후 다시 열어 주세요.'},
    en:{bell:'Notifications',tokens:'Tokens',none:'Nothing new. Comments on your posts, class posts and tokens show up here.',
      login:'Sign in to see notifications and tokens.',loginGo:'Sign in',close:'Close',tabA:'Notifications',tabT:'Tokens',have:'Your tokens',
      comment:'{who} commented on your post',reply:'{who} replied to your comment',class:'New post in {title}',assignment:'New assignment in {title}',
      tokIn:'+{n} token',tokOut:'{n} token',earn:'Ways to earn tokens',earnList:['Daily check-in','Achievements (0.1 each)','Top places in the monthly problem'],use:'Used for written-answer grading and timed exams.',
      reasons:{checkin:'Check-in',achievement:'Achievement',grade:'Written grading',start:'Timed exam',refund:'Refund',grant:'Granted',purchase:'Purchase',ad:'Ad reward',cancel:'Cancelled',monthly:'Monthly problem',invite:'Invite'},
      ago:{now:'just now',m:' min ago',h:' h ago',d:' d ago'},err:'Could not load. Please try again in a moment.'}};
  let C=null,data=null,busy=null,lastAt=0;
  const L=()=>T[C&&C.lang()==='en'?'en':'ko'];
  const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const fmtTok=v=>{const n=Math.round((Number(v)||0)*10)/10;return Number.isInteger(n)?String(n):n.toFixed(1);};
  const ago=at=>{const s=Math.max(0,Date.now()/1000-at),a=L().ago;return s<60?a.now:s<3600?Math.floor(s/60)+a.m:s<86400?Math.floor(s/3600)+a.h:Math.floor(s/86400)+a.d;};
  const bellSvg='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5a5.5 5.5 0 0 0-5.5 5.5v3.6L5 15.5v1h14v-1l-1.5-2.9V9A5.5 5.5 0 0 0 12 3.5z"/><path d="M9.8 18.5a2.3 2.3 0 0 0 4.4 0"/></svg>';
  const boltSvg='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.5 2.5 5 13.5h6l-1 8 8.5-11h-6z"/></svg>';
  function ensure(){
    const tools=document.getElementById('hdTools');if(!tools)return null;
    let box=document.getElementById('hlInbox');
    if(!box){box=document.createElement('div');box.id='hlInbox';box.className='hlib';tools.prepend(box);
      box.innerHTML=`<a class="hlib-tok" href="#" data-ib="tok" hidden>${boltSvg}<b data-ib-n>0</b></a><button type="button" class="hlib-bell" data-ib="bell">${bellSvg}<i class="hlib-dot" hidden></i></button>`;
      box.addEventListener('click',e=>{const b=e.target.closest('[data-ib]');if(!b)return;e.preventDefault();open(b.dataset.ib==='tok'?'t':'a');});}
    const t=L();box.querySelector('[data-ib=bell]').setAttribute('aria-label',t.bell);box.querySelector('[data-ib=tok]').setAttribute('aria-label',t.tokens);
    return box;
  }
  function paintHead(){
    const box=ensure();if(!box)return;
    const tok=box.querySelector('[data-ib=tok]'),dot=box.querySelector('.hlib-dot');
    if(C.signedIn()&&data){tok.hidden=false;box.querySelector('[data-ib-n]').textContent=fmtTok(data.tokens);dot.hidden=!data.unread;
      box.querySelector('[data-ib=bell]').setAttribute('aria-label',L().bell+(data.unread?` (${data.unread})`:''));}
    else{tok.hidden=true;dot.hidden=true;}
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
    const t=L();let text='',href='',icon='';
    if(x.kind==='comment'||x.kind==='reply'){text=t[x.kind].replace('{who}',esc(x.who||'?'));href='#/community/post/'+x.post_id;icon='💬';}
    else if(x.kind==='class'||x.kind==='assignment'){text=t[x.kind].replace('{title}',esc(x.title));href='#/classes?class='+x.class_id;icon=x.kind==='assignment'?'📝':'🏫';}
    else if(x.kind==='token'){const n=Number(x.delta)||0;text=(n>=0?t.tokIn:t.tokOut).replace('{n}',fmtTok(n))+' · '+esc(t.reasons[x.reason]||x.reason);icon='⚡';}
    const sub=x.kind==='token'?'':`<small>${esc(x.kind==='comment'||x.kind==='reply'?(x.title?x.title+' · ':'')+x.text:x.text)}</small>`;
    const inner=`<span class="hlib-ic" aria-hidden="true">${icon}</span><span class="hlib-tx"><b>${text}</b>${sub}<time>${esc(ago(x.at))}</time></span>`;
    return `<li class="${x.new?'new':''}">${href?`<a href="${href}" data-ib-close>${inner}</a>`:`<div>${inner}</div>`}</li>`;
  }
  function open(tab){
    const t=L();let dlg=document.getElementById('hlInboxDlg');
    if(!dlg){dlg=document.createElement('dialog');dlg.id='hlInboxDlg';dlg.className='hlib-dlg';document.body.append(dlg);
      dlg.addEventListener('click',e=>{if(e.target===dlg||e.target.closest('[data-ib-close]'))dlg.close();const tb=e.target.closest('[data-ib-tab]');if(tb)paint(tb.dataset.ibTab);});}
    const paint=which=>{
      const list=data?.items||[],toks=list.filter(x=>x.kind==='token'),others=list.filter(x=>x.kind!=='token');
      let body;
      if(!C.signedIn())body=`<p class="hlib-empty">${esc(t.login)} <a href="#/login" data-ib-close>${esc(t.loginGo)} →</a></p>`;
      else if(!data)body=`<p class="hlib-empty">${esc(t.err)}</p>`;
      else if(which==='t')body=`<div class="hlib-bal"><span>${esc(t.have)}</span><b>⚡ ${fmtTok(data.tokens)}</b><small>${esc(t.use)}</small></div>
        ${toks.length?`<ul class="hlib-list">${toks.map(itemHtml).join('')}</ul>`:''}
        <h3>${esc(t.earn)}</h3><ul class="hlib-earn">${t.earnList.map(s=>`<li>${esc(s)}</li>`).join('')}</ul>`;
      else body=others.length?`<ul class="hlib-list">${others.map(itemHtml).join('')}</ul>`:`<p class="hlib-empty">${esc(t.none)}</p>`;
      dlg.innerHTML=`<div class="hlib-top"><div class="hlib-tabs" role="tablist"><button type="button" role="tab" data-ib-tab="a" aria-selected="${which!=='t'}">${esc(t.tabA)}</button><button type="button" role="tab" data-ib-tab="t" aria-selected="${which==='t'}">${esc(t.tabT)}</button></div><button type="button" class="hlib-x" data-ib-close aria-label="${esc(t.close)}">×</button></div><div class="hlib-body">${body}</div>`;
    };
    paint(tab);
    if(typeof dlg.showModal==='function'&&!dlg.open)dlg.showModal();else dlg.setAttribute('open','');
    if(C.signedIn())refresh(true).then(()=>{if(dlg.open)paint(tab);
      if(data?.unread)C.api('POST','/api/me/inbox/read',{}).then(()=>{if(data){data.unread=0;data.items.forEach(x=>{x.new=false;});}paintHead();},()=>{});});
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
