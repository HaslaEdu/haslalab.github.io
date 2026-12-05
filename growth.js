/* HaslaLab's sharing and teacher pages (index.html), server side in community/src/growth.js:
   #/teachers           what teachers can use, all free, and how to become a verified teacher;
   #/support            the site is free; how to help; donation and sponsor links only when site-config.js sets them;
   #/join/CODE?a=ID     a class link (or its QR code): sign in, see the class, join with one button, open the assignment;
   #/invite/CODE        a friend's invite: kept on this device until sign-in, then claimed once;
   #/admin/teachers     admins: teacher requests, and granting or ending the teacher plan by nickname.
   Inside existing pages: the account panel (public profile switch, invite link, teacher request) and the learning
   record on a member's public page (only when its owner turned it on).
   It uses index.html's lang, LX, cm, cmApi, cmTok, cmLoadMe and cmToast when it runs, never while it loads. */
(()=>{
  'use strict';
  const H=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const ko=()=>lang==='ko';
  const tx=(k,e)=>ko()?k:(typeof LX==='function'?LX(e):e);
  const SITE='https://haslalab.org';
  const cfg=()=>window.HL_SITE_CONFIG||{};
  const https=u=>typeof u==='string'&&/^https:\/\/[^\s"'<>\\]{3,300}$/.test(u);
  const api=(m,p,b)=>cmApi(m,'/growth'+p,b);
  const signedIn=()=>{try{return !!cmTok();}catch(e){return false;}};
  const me=async()=>{if(!signedIn())return null;try{await cmLoadMe();}catch(e){}return cm.me||null;};
  const toast=m=>{try{cmToast(m);}catch(e){}};
  const day=sec=>sec?new Date(sec*1000).toLocaleDateString(ko()?'ko-KR':'en-GB',{year:'numeric',month:'short',day:'numeric'}):'';
  const endOfDay=v=>{if(!v)return null;const t=Math.floor(new Date(v+'T23:59:59').getTime()/1000);return Number.isFinite(t)?t:NaN;};
  const back=hash=>{try{sessionStorage.setItem('hlCmBack',hash);}catch(e){}};
  const signInHtml=()=>`<p class="row" style="display:flex;flex-wrap:wrap;gap:8px"><a class="cmbtn pri" href="#/login" data-hlg-auth>${tx('로그인','Sign in')}</a><a class="cmbtn" href="#/signup" data-hlg-auth>${tx('회원가입','Sign up')}</a></p>`;
  const wireAuth=root=>root.querySelectorAll('[data-hlg-auth]').forEach(a=>a.addEventListener('click',()=>back(location.hash)));
  async function copy(text){try{await navigator.clipboard.writeText(text);return true;}catch(e){}
    try{const t=document.createElement('textarea');t.value=text;t.setAttribute('readonly','');t.style.position='fixed';t.style.opacity='0';document.body.append(t);t.select();const ok=document.execCommand('copy');t.remove();return ok;}catch(e){return false;}}
  /* a random id kept on this device; the server stores only a hash of it, to tell an invite to oneself */
  function deviceId(){
    try{let d=localStorage.getItem('hlDev');
      if(!/^[A-Za-z0-9_-]{16,64}$/.test(d||'')){const A='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';d=[...crypto.getRandomValues(new Uint8Array(24))].map(b=>A[b&63]).join('');localStorage.setItem('hlDev',d);}
      return d;}catch(e){return '';}
  }
  const STYLE=`.hlg{display:grid;gap:16px;margin:0 0 40px}.hlg .cmpanel{padding:18px 20px}.hlg h2{font-size:1.1rem;margin:0 0 8px}.hlg h3{font-size:15px;margin:0 0 6px}
.hlg p{margin:6px 0;line-height:1.6}.hlg .muted,.hlg-muted{color:var(--graphite);font-size:13.5px}.hlg ul{margin:6px 0;padding-left:1.2em;line-height:1.7}
.hlg-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(260px,100%),1fr));gap:12px}.hlg-cards .cmpanel{margin:0}
.hlg-cards a.more{display:inline-block;margin-top:6px;font-weight:600}.hlg-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.hlg table{width:100%;border-collapse:collapse;font-size:13.5px}.hlg th,.hlg td{text-align:left;padding:8px 6px;border-bottom:1px solid var(--cm-line);vertical-align:top}
.hlg-scroll{overflow-x:auto}.hlg input[type=date]{font:inherit;padding:6px 8px;border:1px solid var(--cm-line);border-radius:8px;background:inherit;color:inherit}
.hlg-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:10px;margin:10px 0}.hlg-stats div{border:1px solid var(--cm-line);border-radius:10px;padding:10px 12px}
.hlg-stats small{display:block;color:var(--graphite);font-size:12px}.hlg-stats b{font-size:1.25rem}
.hlg-badges{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0 0;padding:0;list-style:none}.hlg-badges li{border:1px solid var(--cm-line);border-radius:999px;padding:3px 10px;font-size:12.5px}
.hlg-link{display:flex;gap:8px;flex-wrap:wrap;align-items:center}.hlg-link input{flex:1 1 220px;min-width:0;font:13px var(--mono);padding:8px;border:1px solid var(--cm-line);border-radius:8px;background:inherit;color:inherit}
.hlg-sponsors{display:flex;flex-wrap:wrap;gap:18px;align-items:center;justify-content:center;padding:14px 0;margin:12px 0;border-top:1px solid var(--cm-line)}
.hlg-sponsors small{flex-basis:100%;text-align:center;color:var(--graphite)}.hlg-sponsors img{max-height:40px;max-width:160px}
.hlg-msg{font-size:13px;color:var(--graphite);min-height:1.2em}:is(.hlg,.hlg-account) label.chk{display:flex;flex-direction:row;gap:8px;align-items:flex-start;font-size:14px;font-weight:400;color:inherit;letter-spacing:0;line-height:1.55}
:is(.hlg,.hlg-account) label.chk input{margin-top:4px;width:18px;height:18px;flex:none}.hlg-row input[type=text]{width:auto;flex:1 1 180px;min-width:0}.hlg-account .hlg-link input{font-size:12.5px}`;
  function style(){if(document.getElementById('hlGrowthStyle'))return;const s=document.createElement('style');s.id='hlGrowthStyle';s.textContent=STYLE;document.head.append(s);}

  /* ── routes ── */
  const ROUTES=new Set(['teachers','support','join','invite','admin']);
  function owns(first,second){return ROUTES.has(first)&&(first!=='admin'||second==='teachers');}
  function active(first){return first==='join'||first==='invite'?'learn':first==='admin'?'community':'about';}
  const shell=(eyebrow,title,lead,body)=>`<div class="shell"><div class="phead"><p class="eyebrow">${eyebrow}</p><h1>${title}</h1>${lead?`<p class="learn-tool-copy">${lead}</p>`:''}</div><div class="cm hlg" id="hlGrowth">${body}</div></div>`;
  function view(first){
    style();
    if(first==='teachers')return teachersView();
    if(first==='support')return supportView();
    if(first==='join')return shell(tx('학급','Class'),tx('학급에 들어가기','Join a class'),'',`<div class="cmpanel" id="hlgJoin"><p role="status">${tx('불러오는 중…','Loading…')}</p></div>`);
    if(first==='invite')return shell(tx('초대','Invite'),tx('HaslaLab에 초대받았습니다','You are invited to HaslaLab'),'',`<div class="cmpanel" id="hlgInvite"></div>`);
    return shell(tx('관리자','Admin'),tx('선생님 확인','Teacher verification'),'',`<div id="hlgAdmin"><p role="status">${tx('불러오는 중…','Loading…')}</p></div>`);
  }
  function title(first){
    const t={teachers:tx('선생님께','For teachers'),support:tx('후원과 참여','Support HaslaLab'),join:tx('학급에 들어가기','Join a class'),invite:tx('초대','Invite'),admin:tx('선생님 확인','Teacher verification')}[first];
    if(t)document.title=t+' | HaslaLab';
  }
  async function mount(first,second,third){
    title(first);
    const box=document.getElementById('hlGrowth');if(!box)return;
    const alive=()=>document.getElementById('hlGrowth')===box;
    if(first==='join')return mountJoin(box,second,alive);
    if(first==='invite')return mountInvite(box,second,alive);
    if(first==='admin'&&second==='teachers')return mountAdmin(box,alive);
    if(first==='support'){const b=box.querySelector('[data-hlg-share-site]');if(b)b.onclick=()=>shareSite(b);}
  }
  /* every page: a kept invite is claimed once the visitor is signed in; the footer links */
  function afterRender(first,second,third){
    if(owns(first,second))mount(first,second,third);
    sponsorsAfter(first);
    claimKept();
  }

  /* ── the teachers' page: only what the site has today ── */
  function teachersView(){
    const card=(h,p,href,more)=>`<section class="cmpanel"><h3>${h}</h3><p>${p}</p>${href?`<a class="more" href="${href}">${more} →</a>`:''}</section>`;
    return shell(tx('선생님께','For teachers'),tx('수업에 HaslaLab을 쓰세요. 모두 무료입니다.','Use HaslaLab with your class. It is free.'),
      tx('학급을 만들고 링크나 QR 코드로 학생을 초대하고, 연습 문제를 과제로 내고, 학생의 진행을 봅니다. 아래는 지금 사이트에 있는 것만 적었습니다.','Make a class, invite students with a link or a QR code, set practice problems as assignments and follow each student’s progress. This page lists only what the site has today.'),
      `<div class="hlg-cards">
        ${card(tx('학급','Classes'),tx('학급을 만들면 6자리 코드와 참여 링크, QR 코드가 생깁니다. 학생은 링크를 열고 로그인한 뒤 버튼 하나로 들어옵니다. 학생별 단원 실력과 과제 진행을 볼 수 있습니다.','A class gets a six-letter code, a join link and a QR code. Students open the link, sign in and join with one button. You see each student’s units and assignment progress.'),'#/learn/practice?mode=class',tx('학급 만들기','Make a class'))}
        ${card(tx('과제','Assignments'),tx('AP · JEE 형식 문제를 단원별로 골라 마감일과 함께 과제로 냅니다. 과제마다 링크가 있어, 학생은 링크를 열면 바로 그 과제를 풉니다.','Set AP- and JEE-style problems by unit, with a due date. Each assignment has its own link that opens it directly.'),'#/learn/practice?mode=class',tx('과제 내기','Set an assignment'))}
        ${card(tx('풀이 사진 AI 채점','AI grading of photo solutions'),tx('학생이 손으로 쓴 풀이를 사진으로 올리면 AI가 채점 기준표에 따라 점수와 설명을 줍니다. AI 채점은 틀릴 수 있으니 중요한 점수는 직접 확인하세요. 무료 계정은 하루 횟수 제한이 있습니다.','Students photograph a written solution and the AI scores it against a rubric, with comments. AI grading can be wrong, so check grades that matter yourself. Free accounts have a daily limit.'),'#/learn/practice',tx('연습 열기','Open practice'))}
        ${card(tx('문제 제작','Problem maker'),tx('주제나 기존 문제에서 새 문제와 변형 문제를 만들고, 시험지로 묶어 보관함에 둡니다.','Make new problems and variants from a topic or an existing problem, and put them together as a test in your storage.'),'#/workshop/make',tx('문제 제작 열기','Open the problem maker'))}
        ${card(tx('기출 아카이브','Past papers'),tx('국내외 물리 올림피아드 기출 문제와 풀이를 대회와 연도별로 봅니다.','Physics olympiad papers and solutions from many countries, by contest and year.'),'#/archive',tx('아카이브 열기','Open the archive'))}
        ${card(tx('시뮬레이션과 임베드','Simulations and embeds'),tx('개념 시뮬레이션과 올림피아드 실험 시뮬레이터를 수업에서 띄우거나, 임베드 코드로 블로그 · 학교 LMS에 넣을 수 있습니다.','Show concept simulations and olympiad experiment simulators in class, or put them on a blog or school LMS with the embed code.'),'#/learn/concepts',tx('개념 시뮬레이션','Concept simulations'))}
      </div>
      <section class="cmpanel"><h2>${tx('확인된 선생님','Verified teachers')}</h2>
        <p>${tx('무료 계정은 학급 1개(학생 30명)까지 만들 수 있습니다. 선생님임을 확인받으면 학급 30개(학급마다 학생 200명)까지, 문제 제작은 하루 40번까지 쓸 수 있습니다. 확인도 무료이며 운영자가 직접 봅니다.','A free account can run one class of 30 students. A verified teacher can run up to 30 classes of 200 students each and use the problem maker up to 40 times a day. Verification is free too, and a person checks each request.')}</p>
        <p class="muted">${tx('신청은 계정 설정에서 합니다: 학교 이름과 역할, 원하면 학교 이메일. 학생 정보는 받지 않습니다.','Ask from your account settings with your school and role, and a school email if you like. We never ask for student details.')}</p>
        <p class="hlg-row"><a class="cmbtn pri" href="#/me/settings?section=learning">${tx('확인 신청하기','Ask for verification')}</a><a class="cmbtn" href="#/learn/practice?mode=class">${tx('학급 만들기','Make a class')}</a><a class="cmbtn" href="#/support">${tx('HaslaLab 돕기','Support HaslaLab')}</a></p></section>
      <section class="cmpanel"><h2>${tx('블로그 · LMS에 넣기','On your blog or LMS')}</h2>
        <p>${tx('오늘의 문제 위젯이나 시뮬레이션을 임베드 코드로 학교 LMS, 블로그, 노션에 넣을 수 있습니다. 위젯은 로그인 없이 동작하고, 아래에 HaslaLab 링크가 작게 나옵니다. 시뮬레이션의 임베드 코드는 아카이브의 각 실험과 개념 시뮬레이션 페이지에 있습니다.','Put the problem-of-the-day widget or a simulation on your school LMS, a blog or Notion with an embed code. The widget works without signing in and shows a small HaslaLab link under it. Each experiment in the archive and the concept simulations page have their own embed code.')}</p>
        <p class="hlg-row">${window.HL_SHARE?HL_SHARE.embedButton('daily',lang,'cmbtn'):''}<a class="cmbtn" href="embed.html?w=daily&amp;lang=${ko()?'ko':'en'}" target="_blank" rel="noopener">${tx('위젯 미리 보기','Preview the widget')}</a></p></section>
      <section class="cmpanel"><h2>${tx('학생 정보','Student privacy')}</h2>
        <p>${tx('학생은 닉네임으로 가입합니다. 선생님은 자기 학급 학생의 연습 기록만 봅니다. 공개 학습 프로필은 학생이 직접 켤 때만 보이고, 학교나 지역은 어디에도 공개되지 않습니다.','Students sign up with a nickname. A teacher sees the practice record of their own class only. A public learning profile shows only when the student turns it on, and never shows a school or region.')}</p></section>`);
  }

  /* ── the support page ── */
  function sponsorStrip(scope){
    const list=(cfg().sponsors||[]).filter(s=>s&&typeof s.name==='string'&&https(s.url)&&Array.isArray(s.scope)&&s.scope.includes(scope)).slice(0,12);
    if(!list.length)return '';
    const logo=s=>typeof s.logo==='string'&&/^[a-z0-9][a-z0-9/_.-]{0,120}\.(?:png|svg|webp|jpe?g)$/i.test(s.logo)&&!s.logo.includes('..')?`<img src="${H(s.logo)}" alt="${H(s.name)}" loading="lazy">`:H(s.name);
    return `<aside class="cm hlg-sponsors" aria-label="${tx('후원','Sponsors')}"><small>${tx('후원','Supported by')}</small>${list.map(s=>`<a href="${H(s.url)}" target="_blank" rel="noopener sponsored">${logo(s)}</a>`).join('')}</aside>`;
  }
  function sponsorsAfter(first){
    const scope=['monthly','weekly','rank','comps','archive'].includes(first)?'contests':first==='hpho'?'hpho':'';
    if(!scope)return;const html=sponsorStrip(scope),view=document.getElementById('view');
    if(html&&view&&!view.querySelector('.hlg-sponsors')){style();view.insertAdjacentHTML('beforeend',`<div class="shell">${html}</div>`);}
  }
  function supportView(){
    const c=cfg(),donate=(c.donate||[]).filter(d=>d&&https(d.url)).slice(0,6);
    const contact=typeof c.sponsorContact==='string'&&/^[^\s@<>"]+@[^\s@<>"]+\.[a-z]{2,}$/i.test(c.sponsorContact)?'mailto:'+c.sponsorContact:https(c.sponsorContact)?c.sponsorContact:'';
    const contribute=https(c.contributeUrl)?c.contributeUrl:'#/community/free';
    return shell(tx('후원과 참여','Support'),tx('HaslaLab은 무료입니다','HaslaLab is free'),
      tx('연습 문제, 시뮬레이션, 기출 아카이브, 하루 한도 안의 AI 채점까지 모두 무료로 씁니다. 사이트를 돕고 싶다면 아래 방법이 있습니다.','Practice, simulations, the past-paper archive and AI grading within the daily limits are all free to use. If you would like to help the site, here is how.'),
      `<div class="hlg-cards">
        <section class="cmpanel"><h3>${tx('알리기','Tell others')}</h3><p>${tx('친구, 학생, 동아리에 HaslaLab을 알려 주세요. 계정 설정의 초대 링크로 가입한 친구가 첫 풀이를 채점받으면 두 사람 모두 AI 채점을 더 받습니다.','Tell friends, students or your club. When a friend joins with the invite link from your account settings and gets a first solution graded, you both get extra AI gradings.')}</p>
          <p class="hlg-row"><button type="button" class="cmbtn" data-hlg-share-site>${tx('사이트 링크 공유','Share the site link')}</button><a class="cmbtn" href="#/me/settings?section=plan">${tx('내 초대 링크','My invite link')}</a></p><p class="hlg-msg" role="status"></p></section>
        <section class="cmpanel"><h3>${tx('오류 알려 주기','Report mistakes')}</h3><p>${tx('문제, 풀이, 번역에서 틀린 곳을 찾으면 문제 아래의 신고 버튼이나 질문 게시판으로 알려 주세요.','Found a mistake in a problem, a solution or a translation? Use the report button under the problem, or post on the Q&A board.')}</p><a class="more" href="#/community/qna">${tx('질문 게시판','Q&A board')} →</a></section>
        <section class="cmpanel"><h3>${tx('문제 · 번역 기여','Contribute problems or translations')}</h3><p>${tx('직접 만든 문제, 풀이, 번역을 보내 주시면 검토해서 싣습니다. 출처가 분명한 자료만 받습니다.','Send problems, solutions or translations you wrote, and we review them for the site. Only material with a clear source.')}</p><a class="more" href="${H(contribute)}"${contribute.startsWith('https:')?' target="_blank" rel="noopener"':''}>${tx('기여 방법','How to contribute')} →</a></section>
        <section class="cmpanel"><h3>${tx('기관 후원','Sponsorship')}</h3><p>${tx('대회나 HPhO를 후원하고 싶은 기관은 연락해 주세요. 후원 기관의 로고는 대회 페이지에만 작게 실리며, 광고나 제휴 링크는 넣지 않습니다.','Organisations that would like to support the contests or HPhO can get in touch. A sponsor’s logo appears small on the contest pages only; we do not run sponsored ads or affiliate links.')}</p>
          ${contact?`<a class="more" href="${H(contact)}"${contact.startsWith('https:')?' target="_blank" rel="noopener"':''}>${tx('후원 문의','Ask about sponsoring')} →</a>`:`<p class="muted">${tx('페이지 아래의 연락처로 메일을 보내 주세요.','Write to the contact address at the bottom of this page.')}</p>`}</section>
      </div>
      ${donate.length?`<section class="cmpanel"><h2>${tx('기부','Donate')}</h2><p>${tx('기부금은 서버와 AI 채점 비용에 씁니다. 기부해도 기능이 더 열리지는 않습니다.','Donations pay for the servers and AI grading. A donation does not unlock any feature.')}</p>
        <p class="hlg-row">${donate.map(d=>`<a class="cmbtn" href="${H(d.url)}" target="_blank" rel="noopener">${H((ko()?d.label_ko:d.label_en)||d.label_en||d.label_ko||'Donate')}</a>`).join('')}</p></section>`:''}
      ${sponsorStrip('contests')}`);
  }
  async function shareSite(btn){
    const msg=btn.closest('section')?.querySelector('.hlg-msg'),url=SITE+'/';
    try{if(navigator.share){await navigator.share({title:'HaslaLab',url});return;}}catch(e){if(e?.name==='AbortError')return;}
    if(msg)msg.textContent=(await copy(url))?tx('링크를 복사했습니다.','Link copied.'):url;
  }

  /* ── a class link ── */
  const CODE=/^[A-Z0-9]{6}$/;
  const JOIN_ERR={class_not_found:['이 링크의 학급이 없거나 닫혔습니다.','This class does not exist or has been closed.'],class_full:['학급 정원이 찼습니다. 선생님께 알려 주세요.','This class is full. Let your teacher know.'],
    own_class:['내가 만든 학급입니다.','This is your own class.'],join_pending:['선생님의 승인을 기다리는 중입니다.','Waiting for the teacher to approve you.'],
    removed_from_group:['이 학급에서 나간 상태라 다시 들어갈 수 없습니다. 선생님께 문의하세요.','You were removed from this class. Ask your teacher.'],
    rate_limited:['잠시 뒤에 다시 시도하세요.','Try again in a moment.'],bad_code:['링크의 학급 코드가 올바르지 않습니다.','The class code in this link is not valid.']};
  const joinErr=e=>{const m=JOIN_ERR[e?.code];return m?tx(m[0],m[1]):tx('처리하지 못했습니다. 다시 시도하세요.','Something went wrong. Try again.');};
  async function mountJoin(box,raw,alive){
    const el=box.querySelector('#hlgJoin'),code=String(raw||'').toUpperCase(),q=new URLSearchParams(location.hash.split('?')[1]||''),a=/^\d{1,10}$/.test(q.get('a')||'')?q.get('a'):'';
    if(!CODE.test(code)){el.innerHTML=`<p>${joinErr({code:'bad_code'})}</p>`;return;}
    if(!signedIn()){el.innerHTML=`<p>${tx('학급에 들어가려면 먼저 로그인하세요. 로그인하면 이 페이지로 돌아옵니다.','Sign in first to join the class. You come back to this page afterwards.')}</p>${signInHtml()}`;wireAuth(el);return;}
    await me();if(!alive())return;
    let c;try{c=await api('GET','/class?code='+code+(a?'&a='+a:''));}catch(e){if(alive())el.innerHTML=`<p>${joinErr(e)}</p><p><a class="cmbtn" href="#/learn/practice?mode=class">${tx('학급 페이지','Class page')}</a></p>`;return;}
    if(!alive())return;
    const go='#/learn/practice?mode=class'+(c.assignment?'&assignment='+c.assignment.id:'');
    const head=`<h2>${H(c.name)}</h2>${c.teacher?`<p class="muted">${tx('선생님','Teacher')}: ${H(c.teacher)}</p>`:''}${c.assignment?`<p>${tx('과제','Assignment')}: <b>${H(c.assignment.title)}</b>${c.assignment.due_at?` · ${tx('마감','due')} ${H(day(c.assignment.due_at))}`:''}</p>`:''}`;
    if(c.own){el.innerHTML=head+`<p>${tx('내가 만든 학급입니다.','This is your own class.')}</p><p><a class="cmbtn pri" href="#/learn/practice?mode=class">${tx('학급 관리','Manage the class')}</a></p>`;return;}
    if(c.member){el.innerHTML=head+`<p>${tx('이미 이 학급에 들어와 있습니다.','You are already in this class.')}</p><p><a class="cmbtn pri" href="${H(go)}">${c.assignment?tx('과제 풀기','Open the assignment'):tx('내 학급','My classes')}</a></p>`;return;}
    el.innerHTML=head+`<p class="muted">${tx('들어가면 선생님이 이 학급에서 내 연습 기록(단원별 실력, 푼 문제 수, 과제 진행)을 봅니다. 언제든 학급에서 나갈 수 있습니다.','When you join, the teacher sees your practice record in this class: your level by unit, how many problems you answered and your assignment progress. You can leave the class at any time.')}</p>
      <p class="hlg-row"><button type="button" class="cmbtn pri" id="hlgJoinBtn">${tx('학급에 들어가기','Join the class')}</button><a class="cmbtn" href="#/learn">${tx('취소','Cancel')}</a></p><p class="hlg-msg" role="status" id="hlgJoinMsg"></p>`;
    el.querySelector('#hlgJoinBtn').onclick=async e=>{
      const b=e.currentTarget;b.disabled=true;
      try{await cmApi('POST','/learn/classes/join',{code});location.hash=go;}
      catch(err){el.querySelector('#hlgJoinMsg').textContent=joinErr(err);b.disabled=false;}
    };
  }

  /* ── invites ── */
  const REF=/^[A-Z2-9]{8}$/;
  function keep(code){try{localStorage.setItem('hlInvite',JSON.stringify({code,at:Date.now()}));}catch(e){}}
  function kept(){try{const v=JSON.parse(localStorage.getItem('hlInvite')||'null');if(v&&REF.test(v.code)&&Date.now()-v.at<30*86400000)return v.code;localStorage.removeItem('hlInvite');}catch(e){}return '';}
  let claiming=false;
  async function claimKept(){
    const code=kept();if(!code||claiming||!signedIn())return;
    claiming=true;
    try{
      const r=await api('POST','/referral/claim',{code,device:deviceId()});
      try{localStorage.removeItem('hlInvite');}catch(e){}
      if(r.status!=='self')toast(tx('초대를 받았습니다. 이메일을 확인하고 첫 풀이를 채점받으면 두 사람 모두 AI 채점 '+r.bonus_each+'회를 더 받습니다.',`Invite accepted. Verify your email and get a first solution graded, and you both get ${r.bonus_each} extra AI gradings.`));
    }catch(e){if(e?.code!=='network'&&e?.code!=='rate_limited'&&e?.code!=='login_required'){try{localStorage.removeItem('hlInvite');}catch(x){}}}
    finally{claiming=false;}
  }
  async function mountInvite(box,raw,alive){
    const el=box.querySelector('#hlgInvite'),code=String(raw||'').toUpperCase();
    if(!REF.test(code)){el.innerHTML=`<p>${tx('초대 링크가 올바르지 않습니다.','This invite link is not valid.')}</p><p><a class="cmbtn" href="#/">${tx('HaslaLab 둘러보기','Explore HaslaLab')}</a></p>`;return;}
    keep(code);
    const what=`<p>${tx('HaslaLab은 무료 물리 학습 공동체입니다. 매일 연습 문제를 풀고, 손으로 쓴 풀이를 AI에게 채점받고, 올림피아드 실험을 시뮬레이션으로 해 봅니다.','HaslaLab is a free physics learning community: daily practice problems, AI grading of your handwritten solutions and olympiad experiments as simulations.')}</p>
      <p class="muted">${tx('가입하고 이메일을 확인한 뒤 첫 풀이를 채점받으면, 나와 초대한 친구 모두 AI 채점 5회를 더 받습니다.','Sign up, verify your email and get your first solution graded: you and the friend who invited you each get 5 extra AI gradings.')}</p>`;
    if(!signedIn()){el.innerHTML=what+signInHtml();wireAuth(el);return;}
    el.innerHTML=what+`<p class="hlg-msg" role="status">${tx('초대를 확인하는 중…','Checking the invite…')}</p>`;
    await me();if(!alive())return;
    try{
      const r=await api('POST','/referral/claim',{code,device:deviceId()});try{localStorage.removeItem('hlInvite');}catch(e){}
      if(!alive())return;
      el.querySelector('.hlg-msg').textContent=r.status==='self'?tx('같은 기기나 네트워크에서 온 초대라 보상은 없습니다.','This invite came from the same device or network, so it earns no bonus.')
        :r.status==='rewarded'||r.status==='capped'?tx('보너스를 받았습니다.','Your bonus has been added.'):tx('초대를 받았습니다. 이메일을 확인하고 첫 풀이를 채점받으면 보너스가 들어옵니다.','Invite accepted. Verify your email and get a first solution graded to receive the bonus.');
    }catch(e){
      try{if(e?.code!=='network')localStorage.removeItem('hlInvite');}catch(x){}
      if(!alive())return;
      const m={too_late:['초대는 가입 후 14일 안에만 받을 수 있습니다.','Invites can be accepted only within 14 days of signing up.'],own_code:['내 초대 링크입니다.','This is your own invite link.'],
        already_claimed:['이미 다른 초대를 받았습니다.','You have already accepted an invite.'],code_not_found:['이 초대 링크는 더 이상 쓸 수 없습니다.','This invite link no longer works.']}[e?.code];
      el.querySelector('.hlg-msg').textContent=m?tx(m[0],m[1]):tx('초대를 확인하지 못했습니다. 다시 시도하세요.','Could not check the invite. Try again.');
    }
    el.insertAdjacentHTML('beforeend',`<p class="hlg-row"><a class="cmbtn pri" href="#/learn/practice">${tx('연습 시작','Start practising')}</a></p>`);
  }

  /* ── the account panel ── */
  const ROLE=[['teacher','교사','Teacher'],['lecturer','강사','Lecturer'],['professor','교수','Professor'],['club','동아리 지도','Club leader'],['tutor','과외 · 학원','Tutor'],['other','기타','Other']];
  const roleName=k=>{const r=ROLE.find(x=>x[0]===k);return r?tx(r[1],r[2]):k;};
  const ERR={bad_school:['학교 또는 기관 이름을 적어 주세요.','Enter your school or organisation.'],bad_role:['역할을 고르세요.','Pick a role.'],bad_email:['이메일 주소를 확인하세요.','Check the email address.'],
    request_pending:['이미 검토 중인 신청이 있습니다.','A request is already being reviewed.'],already_teacher:['이미 확인된 선생님입니다.','You are already verified.'],rate_limited:['잠시 뒤에 다시 시도하세요.','Try again later.'],
    bad_nickname:['닉네임을 확인하세요.','Check the nickname.'],user_not_found:['그 닉네임의 회원이 없습니다.','No member has that nickname.'],bad_end:['종료일은 오늘 이후 5년 안이어야 합니다.','The end date must be after today and within five years.'],
    request_not_found:['이미 처리된 신청입니다.','That request has already been handled.'],admin_only:['관리자만 쓸 수 있습니다.','Admins only.'],forbidden:['관리자만 쓸 수 있습니다.','Admins only.']};
  const err=e=>{const m=ERR[e?.code];return m?tx(m[0],m[1]):tx('처리하지 못했습니다. 다시 시도하세요.','Something went wrong. Try again.');};
  /* the account settings (arena.js, #/me/settings): the public-profile switch in "Profile", teacher verification in
     "Learning" and the invite link in "Plan & tokens"; mountAccount keeps all three together for older cached pages */
  async function mountProfileToggle(el,alive=()=>true){
    if(!el||!signedIn())return;style();el.classList.add('hlg-account');
    el.innerHTML=`<h3>${tx('공개 학습 프로필','Public learning profile')}</h3>
      <label class="chk hlg-switch"><input type="checkbox" id="hlgVisible" disabled> <span>${tx('내 공개 페이지에 학습 기록을 보여 줍니다: 레벨별 레이팅, 연속 학습, 푼 문제 수, 배지. 닉네임 말고 다른 정보는 나오지 않습니다. 기본은 꺼짐입니다.','Show my learning record on my public page: rating by level, streak, problems solved and badges. Nothing but the nickname is shown otherwise. Off by default.')}</span></label>
      <p class="hlg-row"><a class="ds-btn ghost sm" href="#/community/user/${encodeURIComponent(cm.me?.nickname||'')}">${tx('내 공개 페이지','My public page')}</a><span class="hlg-msg" id="hlgVisMsg" role="status"></span></p>`;
    const vis=el.querySelector('#hlgVisible'),vmsg=el.querySelector('#hlgVisMsg');
    api('GET','/profile/me').then(r=>{if(!alive())return;vis.checked=!!r.visible;vis.disabled=false;},()=>{vmsg.textContent=tx('불러오지 못했습니다.','Could not load.');});
    vis.onchange=async()=>{vis.disabled=true;try{const r=await api('POST','/profile/me',{visible:vis.checked});vis.checked=r.visible;vmsg.textContent=r.visible?tx('공개했습니다.','Your learning profile is public.'):tx('비공개로 바꿨습니다.','Your learning profile is private.');}
      catch(e){vis.checked=!vis.checked;vmsg.textContent=err(e);}finally{vis.disabled=false;}};
  }
  function mountTeacher(el,alive=()=>true){
    if(!el||!signedIn())return;style();el.classList.add('hlg-account');
    el.innerHTML=`<h3 id="teacher">${tx('선생님 확인','Teacher verification')}</h3><div id="hlgTeacherBody"><p class="hlg-muted">${tx('불러오는 중…','Loading…')}</p></div>`;
    paintTeacher(el.querySelector('#hlgTeacherBody'),alive);
  }
  function mountReferral(el,alive=()=>true){
    if(!el||!signedIn())return;style();el.classList.add('hlg-account');
    el.innerHTML=`<p class="hlg-muted">${tx('불러오는 중…','Loading…')}</p>`;paintReferral(el,alive);
  }
  async function mountAccount(el,alive=()=>true){
    if(!el||!signedIn())return;
    el.innerHTML='<div data-hlg="profile"></div><div data-hlg="ref"><h3>'+tx('친구 초대','Invite friends')+'</h3><div></div></div><div data-hlg="teacher"></div>';
    mountProfileToggle(el.querySelector('[data-hlg="profile"]'),alive);mountReferral(el.querySelector('[data-hlg="ref"] div'),alive);mountTeacher(el.querySelector('[data-hlg="teacher"]'),alive);
    if(cm.me?.role==='admin')el.insertAdjacentHTML('beforeend',`<p><a class="cmbtn sm" href="#/admin/teachers">${tx('선생님 확인 관리','Manage teacher verification')}</a></p>`);
  }
  async function paintReferral(box,alive){
    let r;try{r=await api('GET','/referral?device='+encodeURIComponent(deviceId()));}catch(e){if(alive())box.innerHTML=`<p class="hlg-muted">${tx('초대 링크를 불러오지 못했습니다.','Could not load your invite link.')}</p>`;return;}
    if(!alive())return;
    const link=SITE+'/go/invite.html?c='+r.code;
    box.innerHTML=`<p class="hlg-muted">${tx(`친구가 이 링크로 가입하고 이메일을 확인한 뒤 첫 풀이를 채점받으면, 두 사람 모두 AI 채점 ${r.bonus_each}회를 더 받습니다. 한 달에 ${r.month_cap}명까지 보상합니다. 같은 기기나 네트워크에서의 가입은 보상하지 않습니다.`,`When a friend signs up with this link, verifies their email and gets a first solution graded, you both get ${r.bonus_each} extra AI gradings. Up to ${r.month_cap} rewarded invites a month; sign-ups from your own device or network earn nothing.`)}</p>
      <div class="hlg-link"><input readonly value="${H(link)}" aria-label="${tx('내 초대 링크','My invite link')}"><button type="button" class="cmbtn sm" data-copy>${tx('복사','Copy')}</button>${navigator.share?`<button type="button" class="cmbtn sm" data-share>${tx('공유','Share')}</button>`:''}</div>
      <div class="hlg-stats"><div><small>${tx('초대한 친구','Invited')}</small><b>${r.invited}</b></div><div><small>${tx('보상 받음','Rewarded')}</small><b>${r.rewarded}</b></div><div><small>${tx('이번 달','This month')}</small><b>${r.month_rewarded} / ${r.month_cap}</b></div><div><small>${tx('남은 보너스 채점','Bonus gradings left')}</small><b>${r.grade_bonus}</b></div></div>
      <p class="hlg-msg" role="status"></p>`;
    const msg=box.querySelector('.hlg-msg');
    box.querySelector('[data-copy]').onclick=async()=>{msg.textContent=(await copy(link))?tx('링크를 복사했습니다.','Link copied.'):link;};
    box.querySelector('[data-share]')?.addEventListener('click',async()=>{try{await navigator.share({title:'HaslaLab',text:tx('HaslaLab에서 같이 물리 공부해요.','Learn physics with me on HaslaLab.'),url:link});}catch(e){}});
  }
  async function paintTeacher(box,alive){
    let r;try{r=await api('GET','/teacher');}catch(e){if(alive())box.innerHTML=`<p class="hlg-muted">${err(e)}</p>`;return;}
    if(!alive())return;
    if(r.teacher?.active){box.innerHTML=`<p>${tx('확인된 선생님입니다.','You are a verified teacher.')}${r.teacher.ends_at?' '+tx(`${day(r.teacher.ends_at)}까지`,`Until ${day(r.teacher.ends_at)}.`):''}</p><p><a class="cmbtn sm" href="#/learn/practice?mode=class">${tx('학급 관리','Manage classes')}</a></p>`;return;}
    if(r.request?.status==='pending'){box.innerHTML=`<p>${tx(`신청을 검토하고 있습니다 (${day(r.request.created_at)} 신청).`,`Your request from ${day(r.request.created_at)} is being reviewed.`)}</p>`;return;}
    const before=r.request?.status==='rejected'?`<p class="hlg-muted">${tx('지난 신청은 승인되지 않았습니다. 정보를 보태 다시 신청할 수 있습니다.','Your last request was not approved. You can ask again with more detail.')}</p>`:'';
    box.innerHTML=`${before}<p class="hlg-muted">${tx('확인된 선생님은 학급 30개(학급마다 200명)와 더 많은 문제 제작을 무료로 씁니다. 운영자가 직접 확인합니다.','Verified teachers get up to 30 classes of 200 students and more problem-maker runs, free. A person checks each request.')} <a href="#/teachers">${tx('자세히','More')}</a></p>
      <form id="hlgTeachF" class="cmform" style="padding:0">
        <label>${tx('학교 또는 기관','School or organisation')}<input type="text" name="school" required minlength="2" maxlength="100" autocomplete="organization"></label>
        <label>${tx('역할','Role')}<select name="role">${ROLE.map(x=>`<option value="${x[0]}">${tx(x[1],x[2])}</option>`).join('')}</select></label>
        <label>${tx('학교 이메일 (선택)','School email (optional)')}<input type="email" name="school_email" maxlength="160" autocomplete="email"><small>${tx('학교 도메인 이메일이 있으면 확인이 빠릅니다. 확인에만 쓰고 공개하지 않습니다.','A school address makes checking quicker. It is used only for this and never shown.')}</small></label>
        <label>${tx('메모 (선택)','Note (optional)')}<input type="text" name="note" maxlength="300"></label>
        <div class="row"><span class="cmerr hlg-msg" role="status"></span><span class="sp"></span><button type="submit" class="cmbtn pri">${tx('확인 신청','Ask for verification')}</button></div></form>`;
    const f=box.querySelector('#hlgTeachF');
    f.onsubmit=async e=>{e.preventDefault();const b=f.querySelector('button[type=submit]');b.disabled=true;
      try{await api('POST','/teacher',{school:f.school.value.trim(),role:f.role.value,school_email:f.school_email.value.trim(),note:f.note.value.trim()});paintTeacher(box,alive);}
      catch(x){f.querySelector('.hlg-msg').textContent=err(x);b.disabled=false;}};
  }

  /* ── the learning record on a member's public page ── */
  const LEVEL={L1:['AP · F=ma','AP · F=ma'],L2:['JEE','JEE'],L3:['올림피아드','Olympiad'],L4:['대학 물리','University']};
  /* what the owner turned on, drawn with the profile's components: the numbers, the level ratings and the badges;
     nothing else about the member is ever in this response (community/src/growth.js learningProfile) */
  const BADGE_ICON={solved:'<path d="M5 12l4 4 10-10"/>',streak:'<path d="M12 3c1 3 4 5 4 9a4 4 0 0 1-8 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 0-8z"/>'};
  function learningProfileHtml(p,{own=false,share=''}={}){
    const days=n=>tx(n+'일',n+(n===1?' day':' days'));
    const leagueName=p.league&&window.HL_LEAGUE_VIEW?window.HL_LEAGUE_VIEW.tierName(p.league.tier,ko()?'ko':'en'):'';
    const badge=b=>b.k==='solved'?[tx(`${b.n}문제`,`${b.n} problems`),tx('연습에서 맞힌 문제','Right in Practice')]:[tx(`${b.n}일 연속`,`${b.n}-day streak`),tx('연속 학습','Study streak')];
    const stat=(v,l)=>`<div class="ds-stat"><b>${H(v)}</b><span>${H(l)}</span></div>`;
    return `<section class="ds-card pv-public" aria-labelledby="hlgRecH"><div class="ds-card-h"><h2 id="hlgRecH">${tx('학습 기록','Learning record')}</h2>${own?`<a href="#/me">${tx('내 프로필','My profile')}</a>`:''}</div>
      <div class="me-stats">${stat(p.solved||0,tx('푼 문제','Solved'))}${stat(days(p.streak?.current||0),tx('연속 학습','Streak'))}${stat(days(p.streak?.best||0),tx('최고 연속','Best streak'))}${leagueName?stat(leagueName,tx('리그','League')):''}</div>
      ${(p.levels||[]).length?`<ul class="ds-list pv-levels">${p.levels.map(l=>`<li class="ds-row"><span class="ds-row-main"><span>${H(tx(...(LEVEL[l.level]||[l.level,l.level])))}</span><small>${H(tx(`${l.n}문제 답함`,`${l.n} answered`))}</small></span><span class="me-num"><b>${H(l.rating)}</b></span></li>`).join('')}</ul>`:''}
      ${(p.badges||[]).length?`<ul class="pv-badges">${p.badges.filter(b=>BADGE_ICON[b.k]).map(b=>{const [t,d]=badge(b);return `<li><span class="pv-bi" aria-hidden="true"><svg viewBox="0 0 24 24">${BADGE_ICON[b.k]}</svg></span><b>${H(t)}</b><small>${H(d)}</small></li>`;}).join('')}</ul>`:''}
      ${share?`<p class="me-btns">${share}</p>`:''}</section>`;
  }
  async function mountLearningProfile(el,nickname){
    if(!el||!nickname)return;style();
    let p;try{p=await api('GET','/profile?nickname='+encodeURIComponent(nickname));}
    catch(e){
      /* private or missing answer alike; only the owner is told how to show it */
      if(el.isConnected&&cm.me?.nickname===nickname)el.innerHTML=`<aside class="ds-banner"><p>${tx('내 학습 기록은 비공개입니다.','Your learning record is private.')} <a href="#/me/settings?section=profile">${tx('설정에서 공개하기','Make it public in settings')}</a></p></aside>`;
      return;}
    if(!el.isConnected)return;
    const own=cm.me?.nickname===p.nickname;
    const share=own&&window.HL_SHARE?HL_SHARE.button('profile',{solved:p.solved,streak:p.streak?.current||0,best:p.streak?.best||0,tier:p.league?.tier||'',title:tx('나의 물리 학습 기록','My physics learning record'),route:'#/community/user/'+encodeURIComponent(p.nickname),nickname:p.nickname},lang,'ds-btn secondary sm'):'';
    el.innerHTML=learningProfileHtml(p,{own,share});
  }

  /* ── admin: teacher requests and grants ── */
  async function mountAdmin(box,alive){
    const el=box.querySelector('#hlgAdmin');
    await me();if(!alive())return;
    if(!cm.me){el.innerHTML=`<div class="cmpanel"><p>${tx('로그인하세요.','Sign in first.')}</p>${signInHtml()}</div>`;wireAuth(el);return;}
    if(cm.me.role!=='admin'){el.innerHTML=`<div class="cmnote">${err({code:'admin_only'})}</div>`;return;}
    let d;try{d=await api('GET','/admin/teachers');}catch(e){if(alive())el.innerHTML=`<div class="cmnote">${err(e)}</div>`;return;}
    if(!alive())return;
    const src=s=>s==='verified'?tx('신청 승인','request'):s==='admin'?tx('관리자 부여','granted'):H(s||'');
    el.innerHTML=`<div class="hlg" style="margin:0">
      <section class="cmpanel"><h2>${tx('대기 중인 신청','Pending requests')} (${d.pending.length})</h2>
        ${d.pending.length?`<div class="hlg-scroll"><table><thead><tr><th>${tx('닉네임','Nickname')}</th><th>${tx('학교 · 역할','School · role')}</th><th>${tx('학교 이메일 · 메모','School email · note')}</th><th>${tx('신청일','Asked')}</th><th>${tx('결정','Decision')}</th></tr></thead><tbody>
          ${d.pending.map(r=>`<tr data-id="${r.id}"><td>${H(r.nickname||'#'+r.user_id)}</td><td>${H(r.school)}<br><small>${H(roleName(r.role))}</small></td><td>${H(r.school_email||'—')}${r.note?`<br><small>${H(r.note)}</small>`:''}</td><td>${H(day(r.created_at))}</td>
            <td><div class="hlg-row"><label class="hlg-muted">${tx('종료일 (선택)','Ends (optional)')} <input type="date" data-ends></label><button type="button" class="cmbtn sm pri" data-ok>${tx('승인','Approve')}</button><button type="button" class="cmbtn sm" data-no>${tx('거절','Reject')}</button></div></td></tr>`).join('')}
        </tbody></table></div>`:`<p class="hlg-muted">${tx('대기 중인 신청이 없습니다.','No pending requests.')}</p>`}</section>
      <section class="cmpanel"><h2>${tx('닉네임으로 부여 · 종료','Grant or end by nickname')}</h2>
        <form id="hlgGrant" class="hlg-row"><input type="text" name="nickname" required maxlength="32" placeholder="${tx('닉네임','Nickname')}" aria-label="${tx('닉네임','Nickname')}"><label class="hlg-muted">${tx('종료일 (선택)','Ends (optional)')} <input type="date" name="end"></label><input type="text" name="note" maxlength="120" placeholder="${tx('메모 (선택)','Note (optional)')}" aria-label="${tx('메모','Note')}">
          <button type="submit" class="cmbtn sm pri">${tx('선생님 플랜 부여','Grant teacher plan')}</button><button type="button" class="cmbtn sm" id="hlgRevoke">${tx('종료','End it')}</button></form><p class="hlg-msg" id="hlgGrantMsg" role="status"></p></section>
      <section class="cmpanel"><h2>${tx('현재 선생님','Current teachers')} (${d.teachers.length})</h2>
        ${d.teachers.length?`<div class="hlg-scroll"><table><thead><tr><th>${tx('닉네임','Nickname')}</th><th>${tx('출처','Source')}</th><th>${tx('시작','From')}</th><th>${tx('종료','Until')}</th><th></th></tr></thead><tbody>
          ${d.teachers.map(t=>`<tr><td>${H(t.nickname||'#'+t.user_id)}</td><td>${src(t.source)}</td><td>${H(day(t.starts_at))}</td><td>${t.ends_at?H(day(t.ends_at)):tx('없음','—')}</td><td>${t.nickname?`<button type="button" class="cmbtn sm" data-end="${H(t.nickname)}">${tx('종료','End')}</button>`:''}</td></tr>`).join('')}</tbody></table></div>`:`<p class="hlg-muted">${tx('없습니다.','None.')}</p>`}</section>
      ${d.decided.length?`<section class="cmpanel"><h2>${tx('최근 결정','Recent decisions')}</h2><div class="hlg-scroll"><table><tbody>${d.decided.map(r=>`<tr><td>${H(r.nickname||'')}</td><td>${H(r.school)}</td><td>${r.status==='approved'?tx('승인','approved'):tx('거절','rejected')}</td><td>${H(day(r.decided_at))}</td></tr>`).join('')}</tbody></table></div></section>`:''}
    </div>`;
    const redo=()=>{if(alive())mountAdmin(box,alive);};
    el.querySelectorAll('tr[data-id]').forEach(tr=>{
      const id=Number(tr.dataset.id),decide=async(decision,b)=>{b.disabled=true;const v=tr.querySelector('[data-ends]').value,ends=endOfDay(v);
        if(Number.isNaN(ends)){toast(err({code:'bad_end'}));b.disabled=false;return;}
        try{await api('POST','/admin/teachers/decide',{id,decision,...(decision==='approve'&&ends?{ends_at:ends}:{})});redo();}catch(e){toast(err(e));b.disabled=false;}};
      tr.querySelector('[data-ok]').onclick=e=>decide('approve',e.currentTarget);
      tr.querySelector('[data-no]').onclick=e=>{if(confirm(tx('이 신청을 거절할까요?','Reject this request?')))decide('reject',e.currentTarget);};
    });
    const f=el.querySelector('#hlgGrant'),msg=el.querySelector('#hlgGrantMsg');
    f.onsubmit=async e=>{e.preventDefault();const ends=endOfDay(f.end.value);if(Number.isNaN(ends)){msg.textContent=err({code:'bad_end'});return;}
      try{const r=await api('POST','/admin/teachers/grant',{nickname:f.nickname.value.trim(),note:f.note.value.trim(),...(ends?{ends_at:ends}:{})});toast(tx(`${r.nickname}님에게 부여했습니다.`,`Granted to ${r.nickname}.`));redo();}catch(x){msg.textContent=err(x);}};
    const end=async nickname=>{if(!nickname||!confirm(tx(`${nickname}님의 선생님 플랜을 지금 종료할까요?`,`End ${nickname}'s teacher plan now?`)))return;
      try{const r=await api('POST','/admin/teachers/revoke',{nickname});toast(r.revoked?tx('종료했습니다.','Ended.'):tx('진행 중인 플랜이 없습니다.','No active plan.'));redo();}catch(x){msg.textContent=err(x);}};
    el.querySelector('#hlgRevoke').onclick=()=>end(f.nickname.value.trim());
    el.querySelectorAll('button[data-end]').forEach(b=>b.onclick=()=>end(b.dataset.end));
  }

  /* GitHub Pages sends no frame-ancestors header and a <meta> policy cannot set one, so any site could put these pages in
     a frame. embed.html is made for that; the pages where a click signs in, joins a class, takes an invite or changes an
     account show only a link out when another site frames them (clickjacking) */
  const SENSITIVE=new Set(['login','signup','oauth','me','join','invite','admin']),SENSITIVE_CM=new Set(['login','signup','account','write','edit','new-gallery']);
  function framedAway(first,second){
    if(window.top===window.self)return false;
    let foreign=true;try{foreign=window.top.location.origin!==location.origin;}catch(e){foreign=true;}
    return foreign&&(SENSITIVE.has(first)||(first==='community'&&SENSITIVE_CM.has(second)));
  }
  const framedHtml=()=>`<div class="shell"><div class="phead"><h1>HaslaLab</h1><p>${tx('이 페이지는 다른 사이트 안에서는 열리지 않습니다.','This page does not open inside another site.')}</p>
    <p><a class="cmbtn pri" href="${H(location.href)}" target="_blank" rel="noopener">${tx('HaslaLab에서 열기','Open on HaslaLab')}</a></p></div></div>`;
  /* a share card asks for the nickname only when its owner ticks "show my nickname" */
  window.HL_SHARE?.configure({nickname:async()=>(await me())?.nickname||''});
  window.HL_GROWTH={owns,active,view,mount,afterRender,mountAccount,mountProfileToggle,mountTeacher,mountReferral,mountLearningProfile,learningProfileHtml,sponsorStrip,deviceId,framedAway,framedHtml};
})();
