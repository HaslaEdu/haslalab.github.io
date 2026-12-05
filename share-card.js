/* Share cards and embed codes (Korean and English).
   - cardFor(kind, input, lang): what a card says, from a short allowlist of fields only (a score, a streak, a rating,
     a problem title, the nickname when the member chooses to show it). Nothing else a page passes is ever drawn.
   - layout(card, {measure}): a pure function: the 1200×630 card as a list of drawing steps (tests/test-share-card.cjs).
   - render(canvas, card): draws those steps on a canvas; nothing leaves the browser.
   - share: the system share sheet with the PNG where the browser can (navigator.share with files), else the PNG is
     downloaded and the link copied.
   - embedSnippet({kind, id, lang}): the iframe code for a blog or an LMS, with a small HaslaLab backlink.
   Buttons anywhere on the page carry data-hl-share='{"kind":…}' or data-hl-embed="daily|sim:<id>|concept:<id>"; one
   listener on the document opens the dialog, so a page only prints the button (button(), embedButton()). */
(function(root){
  'use strict';
  const W=1200,H=630,SITE='https://haslalab.org',HOST='haslalab.org';
  const C={paper:'#f4f8fd',fine:'#e2eaf4',bold:'#cfd9e6',card:'#ffffff',line:'#d5dbe6',ink:'#263247',muted:'#657187',accent:'#7059a4',soft:'#ebe5f4'};
  const FONT='"IBM Plex Sans KR","IBM Plex Sans","Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",system-ui,sans-serif';
  const T={
    ko:{daily:'오늘의 문제',graded:'풀이 채점',league:'주간 리그',contest:'이달의 문제',weekly:'이번 주 문제',hpho:'HPhO',profile:'학습 프로필',
      correct:'맞힌 문제',streak:'연속 학습',days:n=>n+'일',xp:'XP',score:'점수',rank:'순위',rankN:n=>n+'위',weekXp:'이번 주 XP',solved:'푼 문제',
      level:'레벨',best:'최고 연속',pass:'통과',partial:'부분 점수',retry:'다시 풀기',share:'공유',shareTitle:'결과 공유',showName:'닉네임 넣기',
      shareBtn:'공유하기',download:'PNG 저장',copy:'링크 복사',copied:'링크를 복사했습니다.',saved:'이미지를 저장했습니다.',close:'닫기',
      privacy:'카드에는 점수와 문제 제목, 원하면 닉네임만 들어갑니다. 이미지는 이 기기에서 만들어지고 서버로 보내지지 않습니다.',
      embed:'임베드 코드',embedTitle:'블로그·LMS에 넣기',embedHelp:'아래 코드를 블로그, 학교 LMS, 노션 등의 HTML 칸에 붙여 넣으세요. 화면 아래에 HaslaLab 링크가 함께 나옵니다.',
      copyCode:'코드 복사',codeCopied:'코드를 복사했습니다.',preview:'미리 보기',failed:'복사하지 못했습니다. 직접 선택해 복사하세요.'},
    en:{daily:'Daily practice',graded:'Graded solution',league:'Weekly league',contest:'Problem of the month',weekly:'Problem of the week',hpho:'HPhO',profile:'Learner profile',
      correct:'Correct',streak:'Streak',days:n=>n+(n===1?' day':' days'),xp:'XP',score:'Score',rank:'Rank',rankN:n=>'#'+n,weekXp:'XP this week',solved:'Solved',
      level:'Level',best:'Best streak',pass:'Pass',partial:'Partial credit',retry:'Try again',share:'Share',shareTitle:'Share your result',showName:'Show my nickname',
      shareBtn:'Share',download:'Save PNG',copy:'Copy link',copied:'Link copied.',saved:'Image saved.',close:'Close',
      privacy:'The card shows your score and the problem title, and your nickname only if you choose. The image is made on this device and never sent to our server.',
      embed:'Embed code',embedTitle:'Put it on a blog or an LMS',embedHelp:'Paste this code into an HTML block of your blog, school LMS or Notion. A small HaslaLab link shows under it.',
      copyCode:'Copy code',codeCopied:'Code copied.',preview:'Preview',failed:'Could not copy. Select the text and copy it.'}
  };
  const tx=lang=>T[lang==='ko'?'ko':'en'];
  const clip=(s,n)=>String(s??'').replace(/[\u0000-\u001F\u007F]/g,' ').replace(/\s+/g,' ').trim().slice(0,n);
  const num=v=>Number.isFinite(Number(v))?Number(v):null;
  const fmt=v=>{const n=num(v);return n==null?'':String(Math.round(n*10)/10);};
  const KINDS=['daily','graded','league','contest','weekly','hpho','profile'];
  /* where a card's link goes: only the site's own routes */
  const ROUTE=/^#\/[A-Za-z0-9\/_~.%?=&,:-]{0,200}$/;
  function linkFor(kind,input){
    const r=typeof input?.route==='string'&&ROUTE.test(input.route)?input.route:'';
    /* practice links go through go/practice.html, whose preview card is about practice (the site's own is about the
       olympiad simulators) */
    const item=r.match(/^#\/learn\/practice\?item=([a-z0-9]+-[A-Za-z0-9~._-]{1,60})$/);
    if(item)return SITE+'/go/practice.html?item='+item[1];
    if(r==='#/learn/practice'||(!r&&(kind==='daily'||kind==='graded')))return SITE+'/go/practice.html';
    if(r)return SITE+'/'+r;
    return SITE+'/'+({daily:'#/learn/practice',graded:'#/learn/practice',league:'#/ranking',contest:'#/monthly',weekly:'#/weekly',hpho:'#/hpho',profile:'#/community'}[kind]||'');
  }

  /* the card's words: each kind reads only its own fields */
  function cardFor(kind,input,lang){
    const t=tx(lang),i=input||{},k=KINDS.includes(kind)?kind:'daily';
    const card={kind:k,lang:lang==='ko'?'ko':'en',label:t[k],title:clip(i.title,140),big:'',caption:'',stats:[],nickname:'',url:linkFor(k,i)};
    const stat=(label,value)=>{if(value!==''&&value!=null)card.stats.push({label,value:clip(value,24)});};
    if(k==='daily'){
      const right=num(i.right),n=num(i.n);card.big=right!=null&&n!=null?`${right} / ${n}`:'';card.caption=t.correct;
      if(num(i.streak)>0)stat(t.streak,t.days(num(i.streak)));if(num(i.xp)>0)stat(t.xp,'+'+num(i.xp));
      if(i.level)stat(t.level,clip(i.level,24));
    }else if(k==='graded'||k==='contest'||k==='weekly'||k==='hpho'){
      card.big=num(i.score)!=null&&num(i.max)!=null?`${fmt(i.score)} / ${fmt(i.max)}`:'';card.caption=t.score;
      if(['pass','partial','retry'].includes(i.band))stat(k==='graded'?(lang==='ko'?'결과':'Result'):t.score,t[i.band]);
      if(i.period)stat(lang==='ko'?'회차':'Round',clip(i.period,24));
      if(num(i.rank)>0)stat(t.rank,t.rankN(num(i.rank)));
    }else if(k==='league'){
      card.big=clip(i.tier,24);card.caption=card.label;
      if(num(i.rank)>0)stat(t.rank,t.rankN(num(i.rank)));if(num(i.xp)>=0&&i.xp!=null)stat(t.weekXp,String(num(i.xp)));
      if(num(i.rebirths)>0)stat(lang==='ko'?'환생':'Rebirths',String(num(i.rebirths)));
    }else if(k==='profile'){
      card.big=num(i.solved)!=null?String(num(i.solved)):'';card.caption=t.solved;
      if(num(i.streak)>0)stat(t.streak,t.days(num(i.streak)));if(num(i.best)>0)stat(t.best,t.days(num(i.best)));
      if(i.tier)stat(t.league,clip(i.tier,24));
    }
    card.stats=card.stats.slice(0,3);
    if(i.showName&&typeof i.nickname==='string')card.nickname=clip(i.nickname,16);
    return card;
  }

  /* a width estimate for tests and for a canvas without fonts: Hangul and CJK a full em, capitals and digits a little
     wider than lower case */
  function approxMeasure(text,size){
    let w=0;for(const ch of String(text)){const c=ch.codePointAt(0);
      w+=(c>=0x1100&&c<=0x11FF)||(c>=0x2E80&&c<=0xA4CF)||(c>=0xAC00&&c<=0xD7A3)||(c>=0xF900&&c<=0xFAFF)||(c>=0xFF00&&c<=0xFF60)?1:ch===' '?0.28:/[A-Z0-9#@%&]/.test(ch)?0.64:/[il.,:;'|!]/.test(ch)?0.3:0.54;}
    return w*size;
  }
  /* lines of at most maxW, the last one ended with … when the text does not fit */
  function wrap(text,maxW,size,weight,measure,maxLines){
    const m=s=>measure(s,size,weight),words=String(text).split(/(\s+)/).filter(Boolean),lines=[];let cur='';
    const pushLong=w=>{let part='';for(const ch of w){if(m(part+ch)>maxW&&part){lines.push(part);part=ch;}else part+=ch;}return part;};
    for(const w of words){
      const next=cur+w;
      if(m(next.trimEnd())<=maxW){cur=next;continue;}
      if(cur.trim())lines.push(cur.trimEnd());
      cur=m(w.trim())>maxW?pushLong(w.trim()):w.trimStart();
    }
    if(cur.trim())lines.push(cur.trimEnd());
    if(lines.length>maxLines){
      const keep=lines.slice(0,maxLines);let last=keep[maxLines-1];
      while(last&&m(last+'…')>maxW)last=last.slice(0,-1);
      keep[maxLines-1]=last.trimEnd()+'…';return keep;
    }
    return lines;
  }
  function fit(text,maxW,size,weight,measure,min){let s=size;while(s>min&&measure(text,s,weight)>maxW)s-=2;return s;}

  /* the card as drawing steps: rect, line, text, logo */
  function layout(card,opts){
    const measure=(opts&&opts.measure)||approxMeasure,ops=[],L=88,R=W-88;
    ops.push({t:'rect',x:0,y:0,w:W,h:H,fill:C.paper});
    for(let x=0;x<=W;x+=30)ops.push({t:'line',x1:x,y1:0,x2:x,y2:H,color:x%150===0?C.bold:C.fine,width:x%150===0?1.5:1});
    for(let y=0;y<=H;y+=30)ops.push({t:'line',x1:0,y1:y,x2:W,y2:y,color:y%150===0?C.bold:C.fine,width:y%150===0?1.5:1});
    ops.push({t:'rect',x:48,y:48,w:W-96,h:H-96,fill:C.card,stroke:C.line,radius:28});
    ops.push({t:'rect',x:48,y:48,w:12,h:H-96,fill:C.accent,radius:6});
    ops.push({t:'logo',x:L,y:84,s:56});
    ops.push({t:'text',role:'brand',x:L+72,y:126,text:'HaslaLab',size:36,weight:700,color:C.ink,align:'left'});
    const label=clip(card.label,40);
    ops.push({t:'text',role:'label',x:R,y:124,text:label,size:fit(label,440,28,600,measure,18),weight:600,color:C.accent,align:'right'});
    let y=196;
    if(card.title){
      for(const line of wrap(card.title,R-L,40,700,measure,2)){ops.push({t:'text',role:'title',x:L,y:y+30,text:line,size:40,weight:700,color:C.ink,align:'left'});y+=52;}
    }
    const bigTop=Math.max(y+20,300),split=card.stats.length?640:R;
    if(card.big){
      const size=fit(card.big,split-L-24,120,700,measure,56);
      ops.push({t:'text',role:'big',x:L,y:bigTop+size*0.82,text:card.big,size,weight:700,color:C.accent,align:'left'});
      if(card.caption)ops.push({t:'text',role:'caption',x:L,y:bigTop+size*0.82+46,text:clip(card.caption,40),size:28,weight:500,color:C.muted,align:'left'});
    }
    /* the stats share the room between the big number's top and the footer line: smaller rows under a two-line title */
    const rowH=Math.min(78,Math.floor((H-134-bigTop)/Math.max(1,card.stats.length))),k1=rowH/78;
    card.stats.forEach((s,k)=>{
      const sy=bigTop+k*rowH;
      ops.push({t:'line',x1:split,y1:sy,x2:split,y2:sy+Math.round(64*k1),color:C.line,width:3});
      ops.push({t:'text',role:'stat',x:split+24,y:sy+Math.round(24*k1),text:s.label,size:Math.round(22*k1),weight:500,color:C.muted,align:'left'});
      ops.push({t:'text',role:'stat',x:split+24,y:sy+Math.round(60*k1),text:s.value,size:fit(s.value,R-split-24,Math.round(34*k1),700,measure,18),weight:700,color:C.ink,align:'left'});
    });
    ops.push({t:'line',x1:L,y1:H-122,x2:R,y2:H-122,color:C.line,width:2});
    if(card.nickname)ops.push({t:'text',role:'name',x:L,y:H-80,text:card.nickname,size:28,weight:600,color:C.ink,align:'left'});
    ops.push({t:'text',role:'site',x:R,y:H-80,text:HOST,size:28,weight:700,color:C.accent,align:'right'});
    return {w:W,h:H,ops};
  }

  /* ── drawing ── */
  let logoImg=null;
  function loadLogo(){
    if(logoImg||typeof Image!=='function')return Promise.resolve(logoImg);
    return new Promise(ok=>{const img=new Image();img.onload=()=>{logoImg=img;ok(img);};img.onerror=()=>ok(null);img.src='/logo/brand/haslalab-light.png';});
  }
  function roundRect(g,x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();}
  async function render(canvas,card){
    canvas.width=W;canvas.height=H;
    const g=canvas.getContext('2d');await loadLogo();
    try{await document.fonts?.ready;}catch(e){}
    const measure=(s,size,weight)=>{g.font=`${weight||400} ${size}px ${FONT}`;return g.measureText(s).width;};
    for(const o of layout(card,{measure}).ops){
      if(o.t==='rect'){g.fillStyle=o.fill;if(o.radius){roundRect(g,o.x,o.y,o.w,o.h,o.radius);g.fill();if(o.stroke){g.strokeStyle=o.stroke;g.lineWidth=2;g.stroke();}}else g.fillRect(o.x,o.y,o.w,o.h);}
      else if(o.t==='line'){g.strokeStyle=o.color;g.lineWidth=o.width;g.beginPath();g.moveTo(o.x1,o.y1);g.lineTo(o.x2,o.y2);g.stroke();}
      else if(o.t==='text'){g.font=`${o.weight} ${o.size}px ${FONT}`;g.fillStyle=o.color;g.textAlign=o.align;g.textBaseline='alphabetic';g.fillText(o.text,o.x,o.y);}
      else if(o.t==='logo'){if(logoImg)g.drawImage(logoImg,o.x,o.y,o.s,o.s);else{g.fillStyle=C.accent;roundRect(g,o.x,o.y,o.s,o.s,12);g.fill();g.fillStyle='#fff';g.font=`700 34px ${FONT}`;g.textAlign='center';g.fillText('H',o.x+o.s/2,o.y+o.s*0.72);}}
    }
    return canvas;
  }
  const toBlob=canvas=>new Promise(ok=>canvas.toBlob(b=>ok(b),'image/png'));

  async function copyText(text){
    try{await navigator.clipboard.writeText(text);return true;}catch(e){}
    try{const ta=document.createElement('textarea');ta.value=text;ta.setAttribute('readonly','');ta.style.position='fixed';ta.style.opacity='0';document.body.append(ta);ta.select();const ok=document.execCommand('copy');ta.remove();return ok;}catch(e){return false;}
  }
  function download(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},1500);}
  /* the system share sheet with the image; else the image is saved and the link copied */
  async function share(card,canvas){
    const t=tx(card.lang),blob=await toBlob(canvas),name='haslalab-'+card.kind+'.png';
    const text=[card.label,card.title,card.big].filter(Boolean).join(' · ');
    const file=typeof File==='function'&&blob?new File([blob],name,{type:'image/png'}):null;
    try{
      if(file&&navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],title:'HaslaLab',text:text+'\n'+card.url});return 'shared';}
      if(navigator.share&&!file){await navigator.share({title:'HaslaLab',text,url:card.url});return 'shared';}
    }catch(e){if(e&&e.name==='AbortError')return 'cancelled';}
    if(blob)download(blob,name);
    return (await copyText(card.url))?'downloaded':'downloaded-nocopy';
  }

  /* ── the embed code ── */
  const EMBED_ID=/^[A-Za-z0-9_-]{2,60}$/;
  function embedSrc({kind,id,lang}){
    const q=new URLSearchParams();q.set('lang',lang==='ko'?'ko':'en');
    if(kind==='daily')q.set('w','daily');
    else if(kind==='sim'&&EMBED_ID.test(id||''))q.set('sim',id);
    else if(kind==='concept'&&EMBED_ID.test(id||''))q.set('concept',id);
    else if(kind==='concept')q.set('concept','all');
    else return null;
    return SITE+'/embed.html?'+q.toString();
  }
  function embedSnippet(o){
    const src=embedSrc(o||{});if(!src)return '';
    const title=o.kind==='daily'?(o.lang==='ko'?'HaslaLab 오늘의 문제':'HaslaLab problem of the day'):(o.lang==='ko'?'HaslaLab 시뮬레이션':'HaslaLab simulation');
    const h=o.kind==='daily'?560:640;
    return `<iframe src="${src}" title="${title}" width="100%" height="${h}" style="border:1px solid #d5dbe6;border-radius:12px;max-width:820px" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"></iframe>\n<p style="font:13px sans-serif;margin:4px 0"><a href="https://haslalab.org/" target="_blank" rel="noopener">HaslaLab</a></p>`;
  }

  /* ── the dialog (shared by share and embed): plain, keyboard-friendly, closes on Esc ── */
  const escHtml=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const STYLE=`.hls-back{position:fixed;inset:0;background:rgba(20,24,36,.5);z-index:9000;display:flex;align-items:center;justify-content:center;padding:16px}
.hls-dlg{background:#fff;color:#263247;border-radius:14px;max-width:640px;width:100%;max-height:calc(100vh - 32px);overflow:auto;padding:20px;box-shadow:0 12px 40px rgba(0,0,0,.25);font:15px/1.5 "IBM Plex Sans KR","IBM Plex Sans",system-ui,sans-serif}
.hls-dlg h2{font-size:18px;margin:0 0 10px}.hls-dlg canvas{width:100%;height:auto;border:1px solid #d5dbe6;border-radius:10px;display:block}
.hls-dlg p{margin:8px 0;color:#657187;font-size:13px}.hls-row{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px;align-items:center}
.hls-dlg button{font:inherit;font-size:14px;padding:8px 14px;border-radius:8px;border:1px solid #d5dbe6;background:#fff;color:#263247;cursor:pointer;min-height:40px}
.hls-dlg button.pri{background:#7059a4;border-color:#7059a4;color:#fff}.hls-dlg button:focus-visible{outline:3px solid #b9a6e0;outline-offset:2px}
.hls-dlg textarea{width:100%;box-sizing:border-box;font:12px/1.45 ui-monospace,Menlo,monospace;border:1px solid #d5dbe6;border-radius:8px;padding:8px;min-height:120px;color:#263247;background:#f8f9fc}
.hls-dlg label.chk{display:flex;gap:8px;align-items:center;font-size:14px;margin-top:10px}.hls-msg{font-size:13px;color:#5c438f;min-height:1.2em}
.hls-btn{font:inherit;font-size:13px;padding:6px 12px;border-radius:8px;border:1px solid #d5dbe6;background:transparent;color:inherit;cursor:pointer;min-height:36px}
html[data-theme="dark"] .hls-dlg{background:#1b1825;color:#ebe8f5}html[data-theme="dark"] .hls-dlg button{background:#26202f;color:#ebe8f5;border-color:#3b344d}
html[data-theme="dark"] .hls-dlg button.pri{background:#bca0ed;color:#1c1228;border-color:#bca0ed}html[data-theme="dark"] .hls-dlg p{color:#aca6bd}
html[data-theme="dark"] .hls-dlg textarea{background:#25202f;color:#ebe8f5;border-color:#3b344d}html[data-theme="dark"] .hls-msg{color:#cfbdf2}`;
  function addStyle(){if(typeof document==='undefined'||document.getElementById('hlShareStyle'))return;const s=document.createElement('style');s.id='hlShareStyle';s.textContent=STYLE;document.head.append(s);}
  function openDialog(title,inner,lang){
    addStyle();const back=document.createElement('div');back.className='hls-back';
    back.innerHTML=`<div class="hls-dlg" role="dialog" aria-modal="true" aria-labelledby="hlsTitle"><h2 id="hlsTitle">${escHtml(title)}</h2>${inner}<div class="hls-row"><span class="hls-msg" role="status" aria-live="polite"></span><span style="flex:1"></span><button type="button" data-hls-close>${escHtml(tx(lang).close)}</button></div></div>`;
    const before=document.activeElement;
    const close=()=>{back.remove();document.removeEventListener('keydown',key,true);try{before?.focus?.();}catch(e){}};
    const key=e=>{if(e.key==='Escape'){e.preventDefault();close();}
      if(e.key==='Tab'){const f=[...back.querySelectorAll('button,textarea,input,a[href]')].filter(x=>!x.disabled);if(!f.length)return;const a=f[0],z=f[f.length-1];
        if(e.shiftKey&&document.activeElement===a){e.preventDefault();z.focus();}else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus();}}};
    back.addEventListener('click',e=>{if(e.target===back||e.target.closest('[data-hls-close]'))close();});
    document.addEventListener('keydown',key,true);document.body.append(back);
    setTimeout(()=>back.querySelector('button.pri,button')?.focus(),0);
    return {root:back,close,msg:t=>{back.querySelector('.hls-msg').textContent=t;}};
  }
  let nicknameSource=null;
  async function shareDialog(kind,input,lang){
    const t=tx(lang),known=typeof input?.nickname==='string'&&input.nickname?input.nickname:'';
    const d=openDialog(t.shareTitle,`<canvas width="${W}" height="${H}" role="img" aria-label="${escHtml(t.shareTitle)}"></canvas>
      <label class="chk"><input type="checkbox" data-hls-name> ${escHtml(t.showName)}</label><p>${escHtml(t.privacy)}</p>
      <div class="hls-row"><button type="button" class="pri" data-hls-share>${escHtml(t.shareBtn)}</button><button type="button" data-hls-dl>${escHtml(t.download)}</button><button type="button" data-hls-copy>${escHtml(t.copy)}</button></div>`,lang);
    const canvas=d.root.querySelector('canvas'),box=d.root.querySelector('[data-hls-name]');let nick=known,card;
    const paint=async()=>{card=cardFor(kind,{...input,nickname:nick,showName:box.checked&&!!nick},lang);await render(canvas,card);canvas.setAttribute('aria-label',[card.label,card.title,card.big,card.caption,...card.stats.map(s=>s.label+' '+s.value)].filter(Boolean).join(', '));};
    box.onchange=async()=>{if(box.checked&&!nick&&nicknameSource){try{nick=String(await nicknameSource()||'');}catch(e){nick='';}if(!nick)box.checked=false;}paint();};
    d.root.querySelector('[data-hls-share]').onclick=async()=>{const r=await share(card,canvas);d.msg(r==='downloaded'?t.saved+' '+t.copied:r==='downloaded-nocopy'?t.saved:'');};
    d.root.querySelector('[data-hls-dl]').onclick=async()=>{const b=await toBlob(canvas);if(b){download(b,'haslalab-'+card.kind+'.png');d.msg(t.saved);}};
    d.root.querySelector('[data-hls-copy]').onclick=async()=>d.msg((await copyText(card.url))?t.copied:t.failed);
    await paint();
    return d;
  }
  function embedDialog(spec,lang){
    const t=tx(lang),[kind,id]=String(spec).split(':'),code=embedSnippet({kind,id,lang});if(!code)return null;
    const d=openDialog(t.embedTitle,`<p>${escHtml(t.embedHelp)}</p><textarea readonly aria-label="${escHtml(t.embed)}">${escHtml(code)}</textarea>
      <div class="hls-row"><button type="button" class="pri" data-hls-code>${escHtml(t.copyCode)}</button><a class="hls-btn" href="${escHtml(embedSrc({kind,id,lang}))}" target="_blank" rel="noopener">${escHtml(t.preview)}</a></div>`,lang);
    const ta=d.root.querySelector('textarea');ta.addEventListener('focus',()=>ta.select());
    d.root.querySelector('[data-hls-code]').onclick=async()=>{ta.select();d.msg((await copyText(code))?t.codeCopied:t.failed);};
    return d;
  }
  const pageLang=()=>{try{const l=document.documentElement.lang;return l==='ko'?'ko':'en';}catch(e){return 'en';}};
  function button(kind,input,lang,cls){
    const t=tx(lang),payload=JSON.stringify({kind,input:input||{}});
    return `<button type="button" class="${escHtml(cls||'hls-btn')}" data-hl-share="${escHtml(payload)}" aria-haspopup="dialog">${escHtml(t.share)}</button>`;
  }
  function embedButton(spec,lang,cls){return `<button type="button" class="${escHtml(cls||'hls-btn')}" data-hl-embed="${escHtml(spec)}" aria-haspopup="dialog">${escHtml(tx(lang).embed)}</button>`;}
  if(typeof document!=='undefined'){
    document.addEventListener('click',e=>{
      const s=e.target.closest?.('[data-hl-share]'),m=e.target.closest?.('[data-hl-embed]');
      if(!s&&!m)return;e.preventDefault();
      /* inside the site's own frame (practice.html in index.html, which grows to its content's height) the dialog opens
         on the top page, where the reader is looking; anywhere else it opens here */
      let host=api;try{if(window.parent!==window&&window.parent.location.origin===location.origin&&window.parent.HL_SHARE)host=window.parent.HL_SHARE;}catch(_){}
      if(s){let p;try{p=JSON.parse(s.dataset.hlShare);}catch(_){return;}host.shareDialog(p.kind,p.input,s.dataset.lang||pageLang());}
      else host.embedDialog(m.dataset.hlEmbed,m.dataset.lang||pageLang());
    });
  }
  const api={W,H,KINDS,cardFor,layout,wrap,approxMeasure,render,share,embedSrc,embedSnippet,shareDialog,embedDialog,button,embedButton,
    configure(o){if(o&&typeof o.nickname==='function')nicknameSource=o.nickname;}};
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.HL_SHARE=api;
})(typeof window!=='undefined'?window:globalThis);
