/* Olympiad badges (server: community/src/olympiad-badges.js). A member who took part in an international or regional
   olympiad (no national rounds or team selection tests) asks for a badge
   in the account settings (#/me/settings?section=profile): the competition, the year, the result and a note or link
   as evidence. An administrator approves or rejects it (#/admin/badges). The member wears one approved badge, or
   none, and it is shown as a small chip next to their name on community posts, comments and the user page.
   It uses index.html's lang, LX, cm, cmApi and cmToast when it runs, never while it loads. */
(()=>{
  'use strict';
  const H=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const ko=()=>typeof lang==='undefined'||lang==='ko';
  const tx=(k,e)=>ko()?k:(typeof LX==='function'?LX(e):e);
  const toast=m=>{try{cmToast(m);}catch(e){}};
  const RESULTS={participant:{ko:'참가',en:'Participant'},hm:{ko:'장려상',en:'Honourable mention'},bronze:{ko:'동메달',en:'Bronze medal'},
    silver:{ko:'은메달',en:'Silver medal'},gold:{ko:'금메달',en:'Gold medal'}};
  const STATUS={pending:{ko:'검토 중',en:'Pending review'},approved:{ko:'승인됨',en:'Approved'},rejected:{ko:'반려됨',en:'Rejected'}};
  const ERRORS={bad_competition:{ko:'목록에 있는 국제·지역 올림피아드를 골라 주세요.',en:'Choose an international or regional olympiad from the list.'},
    bad_year:{ko:'연도를 확인해 주세요.',en:'Check the year.'},bad_result:{ko:'결과를 목록에서 골라 주세요.',en:'Choose a result from the list.'},
    bad_evidence:{ko:'증빙은 500자까지 쓸 수 있습니다.',en:'The evidence can be up to 500 characters.'},
    badge_exists:{ko:'같은 대회·연도의 신청이 이미 있습니다.',en:'You already asked for this competition and year.'},
    too_many_pending:{ko:'검토를 기다리는 신청이 많습니다. 결과가 나온 뒤 다시 신청해 주세요.',en:'Too many requests are waiting for review. Ask again once they are decided.'},
    too_many_badges:{ko:'배지 신청 수가 한도에 이르렀습니다.',en:'You have reached the limit of badge requests.'},
    rate_limited:{ko:'신청이 너무 잦습니다. 내일 다시 해 주세요.',en:'Too many requests. Please try again tomorrow.'},
    not_approved:{ko:'승인된 배지만 달 수 있습니다.',en:'Only an approved badge can be worn.'},
    forbidden:{ko:'관리자만 볼 수 있습니다.',en:'Only administrators can see this.'},
    login_required:{ko:'로그인해 주세요.',en:'Please sign in.'}};
  const pick=o=>o?(ko()?o.ko:tx(o.ko,o.en)):'';
  const err=e=>pick(ERRORS[e&&e.code])||(e&&e.message)||tx('문제가 생겼습니다. 다시 해 주세요.','Something went wrong. Please try again.');
  const resultName=r=>pick(RESULTS[r]);
  const day=sec=>sec?new Date(sec*1000).toLocaleDateString(ko()?'ko-KR':'en-GB',{year:'numeric',month:'short',day:'numeric'}):'';
  const safeLink=s=>/^https?:\/\/[^\s<>"']{3,400}$/.test(String(s||'').trim());
  /* "IPhO 2025 은메달" */
  function label(b){return b&&b.abbr?`${b.abbr} ${b.year}${b.result?' '+resultName(b.result):''}`:'';}
  /* "IPhO 2025 은메달 · 관리자 확인" */
  function tooltip(b){return label(b)?label(b)+' · '+tx('관리자 확인','Verified by an administrator'):'';}

  const STYLE=`.hl-oly{display:inline-flex;align-items:center;gap:4px;margin-left:5px;padding:0 6px;border:1px solid #cfd6e0;border-radius:999px;
background:#f4f6f9;color:#2b3440;font:600 10.5px/1.6 var(--sans,system-ui,sans-serif);white-space:nowrap;vertical-align:1px;cursor:default;max-width:11em;overflow:hidden;text-overflow:ellipsis}
.hl-oly::before{content:"";flex:none;width:7px;height:7px;border-radius:50%;background:#7a8596}
.hl-oly[data-r="gold"]{border-color:#e2c56a;background:#fff8df;color:#6b5200}.hl-oly[data-r="gold"]::before{background:#d4a514}
.hl-oly[data-r="silver"]{border-color:#c5ccd6;background:#f3f5f8;color:#3b4552}.hl-oly[data-r="silver"]::before{background:#9aa4b1}
.hl-oly[data-r="bronze"]{border-color:#e0b796;background:#fcf1e8;color:#6e3d14}.hl-oly[data-r="bronze"]::before{background:#b86b32}
.hl-oly[data-r="hm"]{border-color:#b9cbe6;background:#eef4fc;color:#24456f}.hl-oly[data-r="hm"]::before{background:#4f7cbf}
.hl-oly .hl-oly-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
html[data-theme="dark"] .hl-oly{border-color:#3d4654;background:#1f252e;color:#d7dde6}
html[data-theme="dark"] .hl-oly[data-r="gold"]{border-color:#7a6420;background:#2d2611;color:#f2d77a}
html[data-theme="dark"] .hl-oly[data-r="silver"]{border-color:#59626f;background:#242a32;color:#dfe4ea}
html[data-theme="dark"] .hl-oly[data-r="bronze"]{border-color:#7a4a28;background:#2c1f16;color:#f0bf96}
html[data-theme="dark"] .hl-oly[data-r="hm"]{border-color:#34507a;background:#18253a;color:#a9c6f0}
.hl-oly-set .hl-oly-list{list-style:none;margin:8px 0;padding:0;display:grid;gap:6px}
.hl-oly-set .hl-oly-list li{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;padding:8px 10px;border:1px solid var(--cm-line,#d5dbe6);border-radius:8px}
.hl-oly-set .hl-oly-list li small{color:var(--graphite,#5b6472)}.hl-oly-set .hl-oly-st{font-size:12px;font-weight:600}
.hl-oly-set .hl-oly-st[data-s="approved"]{color:#1d7a3e}.hl-oly-set .hl-oly-st[data-s="rejected"]{color:#a33a2b}
html[data-theme="dark"] .hl-oly-set .hl-oly-st[data-s="approved"]{color:#7fd39b}html[data-theme="dark"] .hl-oly-set .hl-oly-st[data-s="rejected"]{color:#f0a093}
.hl-oly-form{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(180px,100%),1fr));gap:8px 12px;margin-top:8px}
.hl-oly-form label{display:grid;gap:4px;font-size:13px;min-width:0}.hl-oly-form .wide{grid-column:1/-1}
.hl-oly-form :is(input,select,textarea){width:100%;box-sizing:border-box;font:inherit;color:inherit;padding:7px 8px;border:1px solid var(--cm-line,#d5dbe6);border-radius:7px;background:inherit}
.hl-oly-wear{display:flex;flex-wrap:wrap;gap:6px 14px;margin:6px 0}.hl-oly-wear label{display:inline-flex;align-items:center;gap:6px;font-size:13.5px}
.hl-oly-admin .cmpanel{padding:16px 18px;margin:0 0 12px}.hl-oly-admin article{border-top:1px solid var(--cm-line,#d5dbe6);padding:12px 0;display:grid;gap:6px}
.hl-oly-admin article:first-of-type{border-top:0}.hl-oly-admin .row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.hl-oly-admin :is(input,select){font:inherit;color:inherit;padding:6px 8px;border:1px solid var(--cm-line,#d5dbe6);border-radius:7px;background:inherit}
.hl-oly-admin .ev{white-space:pre-wrap;overflow-wrap:anywhere;margin:0;font-size:13.5px}.hl-oly-admin small{color:var(--graphite,#5b6472)}`;
  function style(){
    if(typeof document==='undefined'||!document.head||document.getElementById('hlOlyStyle'))return;
    const s=document.createElement('style');s.id='hlOlyStyle';s.textContent=STYLE;document.head.append(s);
  }
  /* the chip next to an author's name; '' when there is none */
  function chip(b){
    if(!b||typeof b!=='object'||!b.abbr||!/^\d{4}$/.test(String(b.year)))return '';
    style();
    const r=RESULTS[b.result]?b.result:'',tip=tooltip(b);
    return `<span class="hl-oly"${r?` data-r="${r}"`:''} title="${H(tip)}">${H(b.abbr)} ${H(b.year)}<span class="hl-oly-sr">, ${H(tip)}</span></span>`;
  }

  /* ── account settings: ask for a badge, see the requests, choose the badge to wear ── */
  async function mountSettings(el,alive=()=>true){
    if(!el)return;style();
    el.classList.add('hl-oly-set');
    el.innerHTML=`<h3>${tx('올림피아드 배지','Olympiad badge')}</h3><p class="set-help" role="status">${tx('불러오는 중…','Loading…')}</p>`;
    let d;
    try{d=await cmApi('GET','/badges/mine');}catch(e){if(alive())el.innerHTML=`<h3>${tx('올림피아드 배지','Olympiad badge')}</h3><p class="set-help">${H(err(e))}</p>`;return;}
    if(!alive())return;
    const comps=d.competitions||[],approved=d.badges.filter(b=>b.status==='approved'),thisYear=new Date().getFullYear();
    /* the initials alone; the full name only where the initials say little (OPhO, WoPhO) or are the name (Physics Cup) */
    const FULL=new Set(['OPhO','WoPhO']);
    const name=c=>/physics\s*cup/i.test(c.abbr||'')?(c.abbr):FULL.has(c.abbr)?`${c.abbr} · ${ko()?c.ko:c.en}`:c.abbr;
    const options=comps.map(c=>`<option value="${H(c.key)}">${H(name(c))}</option>`).join('');
    const row=b=>`<li data-id="${b.id}">${chip({...b,result:b.result||undefined})}<span>${H(label(b))}</span>
      <span class="hl-oly-st" data-s="${H(b.status)}">${H(pick(STATUS[b.status]))}</span>${b.worn?`<small>${tx('달고 있음','Wearing')}</small>`:''}
      ${b.note?`<small>${tx('관리자 메모','Note')}: ${H(b.note)}</small>`:''}<small>${H(day(b.created_at))}</small>
      <button type="button" class="ds-btn ghost sm" data-del="${b.id}">${b.status==='pending'?tx('신청 취소','Withdraw'):tx('삭제','Remove')}</button></li>`;
    el.innerHTML=`<h3>${tx('올림피아드 배지','Olympiad badge')}</h3>
      <p class="set-help">${tx('IPhO·APhO·EuPhO·IOAA·IESO·IZhO·IJSO 등 국제·지역 올림피아드에 참가했다면 배지를 신청하세요. 관리자가 확인하면 커뮤니티 글과 댓글의 이름 옆에 배지를 하나 달 수 있습니다. 국내 대회와 대표 선발 시험은 배지 대상이 아닙니다.','If you took part in an international or regional olympiad (IPhO, APhO, EuPhO, IOAA, IESO, IZhO, IJSO and more), ask for a badge. Once an administrator confirms it, you can wear one badge next to your name on community posts and comments. National olympiads and team selection tests are not badges.')}</p>
      ${approved.length?`<fieldset class="hl-oly-wear" style="border:0;padding:0;margin:6px 0"><legend class="set-help" style="padding:0">${tx('이름 옆에 달 배지','Badge shown next to your name')}</legend>
        <label><input type="radio" name="hlOlyWear" value=""${d.worn?'':' checked'}> ${tx('달지 않음','None')}</label>
        ${approved.map(b=>`<label><input type="radio" name="hlOlyWear" value="${b.id}"${b.worn?' checked':''}> ${chip(b)} ${H(label(b))}</label>`).join('')}</fieldset>`:''}
      ${d.badges.length?`<ul class="hl-oly-list">${d.badges.map(row).join('')}</ul>`:''}
      <details${d.badges.length?'':' open'}><summary>${tx('배지 신청하기','Ask for a badge')}</summary>
      <form class="hl-oly-form" novalidate>
        <label class="wide">${tx('대회','Competition')}<select name="comp" required><option value="">${tx('대회를 고르세요','Choose a competition')}</option>${options}</select></label>
        <label>${tx('연도','Year')}<input name="year" type="number" inputmode="numeric" min="1900" max="${thisYear}" value="${thisYear}" required></label>
        <label>${tx('결과','Result')}<select name="result"><option value="">${tx('선택 안 함','Not stated')}</option>${Object.keys(RESULTS).map(r=>`<option value="${r}">${H(resultName(r))}</option>`).join('')}</select></label>
        <label class="wide">${tx('증빙 (결과 명단 링크, 증명서 설명 등)','Evidence (a link to the results list, a certificate, …)')}<textarea name="evidence" rows="3" maxlength="${(d.limits&&d.limits.evidence)||500}"></textarea></label>
        <p class="wide me-btns" style="margin:0"><button class="ds-btn primary sm" type="submit">${tx('신청','Submit')}</button><span class="arinfo" role="status"></span></p>
      </form></details>
      <p class="set-help">${tx('증빙은 관리자만 봅니다. 다른 사람에게는 대회, 연도, 결과만 보입니다.','Only administrators see the evidence. Others see the competition, the year and the result.')}</p>`;
    const redo=()=>{if(alive())mountSettings(el,alive);};
    el.querySelectorAll('input[name=hlOlyWear]').forEach(r=>r.onchange=async()=>{
      try{await cmApi('POST','/badges/worn',{id:r.value?+r.value:null});toast(tx('저장했습니다.','Saved.'));redo();}catch(e){toast(err(e));redo();}});
    el.querySelectorAll('[data-del]').forEach(b=>b.onclick=async()=>{
      if(typeof confirm==='function'&&!confirm(tx('이 배지 신청을 지울까요?','Remove this badge request?')))return;
      b.disabled=true;try{await cmApi('DELETE','/badges/'+b.dataset.del);redo();}catch(e){toast(err(e));b.disabled=false;}});
    const f=el.querySelector('form');
    if(f)f.onsubmit=async e=>{
      e.preventDefault();const info=f.querySelector('.arinfo');info.textContent='';
      if(!f.comp.value){info.textContent=pick(ERRORS.bad_competition);return;}
      const btn=f.querySelector('button[type=submit]');btn.disabled=true;
      try{await cmApi('POST','/badges',{comp:f.comp.value,year:+f.year.value,result:f.result.value||null,evidence:f.evidence.value.trim()});
        toast(tx('신청했습니다. 관리자가 확인하면 알려 드립니다.','Sent. An administrator will review it.'));redo();}
      catch(er){info.textContent=err(er);btn.disabled=false;}
    };
  }

  /* ── #/admin/badges: the review list ── */
  const owns=(first,second)=>first==='admin'&&second==='badges';
  function view(){
    style();
    return `<div class="shell"><div class="phead"><p class="eyebrow">${tx('관리자','Admin')}</p><h1>${tx('올림피아드 배지 심사','Olympiad badge review')}</h1>
      <p class="learn-tool-copy">${tx('회원이 신청한 대회 참가 배지를 확인하고 승인하거나 반려합니다. 승인된 배지는 회원이 골라서 이름 옆에 답니다.','Check the olympiad badges members asked for and approve or reject them. Members then choose an approved badge to wear next to their name.')}</p></div>
      <div class="cm hl-oly-admin" id="hlOlyAdmin"><p role="status">${tx('불러오는 중…','Loading…')}</p></div></div>`;
  }
  async function mountAdmin(){
    const box=typeof document!=='undefined'&&document.getElementById('hlOlyAdmin');if(!box)return;
    document.title=tx('올림피아드 배지 심사','Olympiad badge review')+' | HaslaLab';
    const alive=()=>document.getElementById('hlOlyAdmin')===box;
    let d;try{d=await cmApi('GET','/admin/badges');}catch(e){if(alive())box.innerHTML=`<div class="cmnote">${H(err(e))}</div>`;return;}
    if(!alive())return;
    const comps=new Map((d.competitions||[]).map(c=>[c.key,c]));
    const full=b=>{const c=comps.get(b.comp);return c?(ko()?c.ko:c.en):b.comp;};
    const who=b=>b.nickname?`<a href="#/community/user/${encodeURIComponent(b.nickname)}">${H(b.nickname)}</a>`:`#${H(b.user_id)}`;
    const evidence=b=>!b.evidence?`<small>${tx('증빙 없음','No evidence given')}</small>`:safeLink(b.evidence)
      ?`<a class="ev" href="${H(b.evidence.trim())}" target="_blank" rel="noopener noreferrer nofollow ugc">${H(b.evidence)}</a>`:`<p class="ev">${H(b.evidence)}</p>`;
    const resultSel=b=>`<select name="result" aria-label="${H(tx('결과','Result'))}"><option value="">${tx('결과 없음','No result')}</option>${Object.keys(RESULTS).map(r=>`<option value="${r}"${b.result===r?' selected':''}>${H(resultName(r))}</option>`).join('')}</select>`;
    const pending=d.pending.map(b=>`<article data-id="${b.id}"><div class="row"><b>${who(b)}</b>${chip({...b,result:b.result||undefined})}<span>${H(full(b))} · ${H(b.year)}${b.result?' · '+H(resultName(b.result)):''}</span><small>${H(day(b.created_at))}</small></div>
      ${evidence(b)}<form class="row">${resultSel(b)}<input name="note" maxlength="300" placeholder="${H(tx('메모 (회원에게 보임)','Note (the member sees it)'))}">
      <button class="cmbtn sm pri" type="button" data-d="approve">${tx('승인','Approve')}</button><button class="cmbtn sm" type="button" data-d="reject">${tx('반려','Reject')}</button></form></article>`).join('');
    const decided=d.decided.map(b=>`<article data-id="${b.id}"><div class="row"><b>${who(b)}</b><span>${H(label(b))}</span><span class="hl-oly-st" data-s="${H(b.status)}">${H(pick(STATUS[b.status]))}</span>
      ${b.worn?`<small>${tx('달고 있음','Wearing')}</small>`:''}<small>${H(b.reviewer||'')} · ${H(day(b.decided_at))}</small></div>${b.note?`<small>${H(b.note)}</small>`:''}
      <form class="row"><input name="note" maxlength="300" value="${H(b.note)}" aria-label="${H(tx('메모','Note'))}">${b.status==='approved'
        ?`<button class="cmbtn sm" type="button" data-d="reject">${tx('승인 취소 (반려)','Revoke')}</button>`:`<button class="cmbtn sm" type="button" data-d="approve">${tx('승인','Approve')}</button>`}</form></article>`).join('');
    box.innerHTML=`<section class="cmpanel"><h2>${tx('검토 대기','Waiting for review')} (${d.pending.length})</h2>${pending||`<p class="cmempty">${tx('기다리는 신청이 없습니다.','No requests are waiting.')}</p>`}</section>
      <section class="cmpanel"><h2>${tx('최근 결정','Recent decisions')}</h2>${decided||`<p class="cmempty">${tx('아직 없습니다.','None yet.')}</p>`}</section>`;
    box.querySelectorAll('[data-d]').forEach(btn=>btn.onclick=async()=>{
      const art=btn.closest('article'),f=btn.closest('form'),body={decision:btn.dataset.d,note:f.note.value.trim()};
      if(f.result)body.result=f.result.value||null;
      btn.disabled=true;
      try{await cmApi('POST','/admin/badges/'+art.dataset.id,body);toast(btn.dataset.d==='approve'?tx('승인했습니다.','Approved.'):tx('반려했습니다.','Rejected.'));if(alive())mountAdmin();}
      catch(e){toast(err(e));btn.disabled=false;}
    });
  }
  function afterRender(first,second){if(owns(first,second))mountAdmin();}
  style();
  window.HL_OLYBADGE={chip,label,tooltip,mountSettings,owns,view,mountAdmin,afterRender,RESULTS};
})();
