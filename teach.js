/* The Workshop's problem and test maker, two pages of teach.html.
   문제 제작 (#/workshop/make, part=problem) is the problem writer (teach-write.js) with two ways in above it: 문제
   불러오기 opens one of HaslaLab's problems (the bank below) or a problem file of the member's storage in the writer, and
   사진으로 불러오기 sends a photo to POST /api/workshop/problem-from-image (community/src/workshop-problem-photo.js), which
   reads its text and its figure; the figure comes back as a scene of the figure editor, drawn here with its renderer
   (draw-render.mjs), so both can be edited. Similar and new problems are asked of Haneul in the AI chat (ai-chat.js): its
   work mode (workshop-agent.js) calls the variant maker (/api/learn/variants, community/src/learn-services.js) or the
   Workshop AI maker (/api/workshop/ai/problem, community/src/workshop-ai.js) from here and puts what they make straight
   into the writer. Classes are run on the class page, not here.
   시험지 제작 (#/workshop/paper, part=paper): put a test together from HaslaLab's problems and the member's own, tag each
   problem with a unit and a level for the exam blueprint, print the paper with its answer key and blueprint, or send the
   bank problems to a class as an assignment (/api/learn/classes). The paper is kept in this browser (localStorage) as a
   draft; a signed-in teacher saves it into HaslaLab storage (보관함, folder "시험지", kind 'paper'), and once it has a
   file there every change is saved back into that same file (PUT …/files/:id/content, community/src/workshop-storage.js);
   "이 문제만 저장" keeps one problem in the folder "문제" (kind 'problem'), and "보관함에서 열기" opens either. There is no
   PDF file pipeline: printing goes through the browser's print dialog, so a PDF is not saved into storage from here. */
(()=>{
  'use strict';
  const $=id=>document.getElementById(id),params=new URL(location.href).searchParams;
  const embedded=params.get('embed')==='1'&&window.parent!==window;
  const lang=params.get('lang')==='en'?'en':'ko',ko=lang==='ko',dark=params.get('theme')==='dark';
  document.documentElement.lang=lang;document.documentElement.dataset.theme=dark?'dark':'light';document.documentElement.classList.toggle('embedded',embedded);
  const T=ko?{
    title:'문제·시험지 만들기',lede:'하슬라랩 문제와 직접 쓴 문제로 시험지를 만듭니다. 시험지는 정답표, 이원목적분류표와 함께 인쇄하거나 PDF로 저장합니다.',
    bp:{title:'이원목적분류표',unit:'단원',level:'수준',levels:{know:'지식',understand:'이해',apply:'적용',analyze:'분석'},attach:'분류표 붙이기',total:'합계',items:n=>`${n}문항`,
      note:'문항마다 단원과 수준을 고르면 아래 표가 채워집니다.',nos:'문항'},
    bank:'문제 고르기',source:'문제 출처',unit:'단원',level:'난이도',all:'전체',search:'검색',searchPh:'낱말이나 수식',
    srcKr:'국내 학력평가 · 모의고사 (객관식)',add:'넣기',added:'넣음',more:'더 보기',none:'맞는 문제가 없습니다.',loading:'불러오는 중…',
    paper:'시험지',pTitle:'시험 이름',pSchool:'학교 · 학원',pInfo:'학년 · 반 · 날짜',pMin:'시간 (분)',pNote:'안내 (선택)',pts:'점',total:'총점',
    two:'2단으로',key:'정답표 붙이기 (시험지 뒤 새 쪽)',sol:'해설 붙이기',space:'풀이 칸 두기',print:'인쇄 · PDF 저장',clear:'비우기',clearAsk:'시험지를 비울까요?',
    empty:'왼쪽에서 문제를 넣으세요.',own:'직접 만든 문제',up:'위로',down:'아래로',del:'빼기',
    assign:'학급 과제로 보내기',assignNote:'직접 만든 문제는 과제로 보낼 수 없어 빠집니다. 학생은 문제 풀기 화면에서 풀고, 진도는 내 학급에서 봅니다.',
    noClass:'아직 학급이 없습니다.',makeClass:'학급 만들기',classPick:'학급',sent:'과제로 보냈습니다.',
    login:'로그인하면 시험지를 보관함에 저장하고 학급 과제로 보낼 수 있습니다. 시험지 만들기와 인쇄는 로그인 없이 됩니다.',loginBtn:'로그인',
    keyTitle:'정답',name:'이름',number:'번호',src:'출처',fig:'그림',
    err:{variant_limit:'오늘 만들 수 있는 횟수를 다 썼습니다. 교사 플랜은 하루 40번입니다.',ai_failed:'AI가 문제를 만들지 못했습니다. 다시 시도해 주세요.',ai_unavailable:'AI를 지금 쓸 수 없습니다.',
      login_required:'로그인하세요.',rate_limited:'잠시 뒤에 다시 시도해 주세요.',bad_source:'바탕 문제를 넣으세요.',bad_items:'과제로 보낼 문제가 없습니다.',bad_title:'시험 이름을 입력하세요.',class_not_found:'학급을 찾지 못했습니다.'}
  }:{
    title:'Problems and tests',lede:'Build a test from HaslaLab problems and your own, and print the paper with its answer key and exam blueprint or save it as a PDF.',
    bp:{title:'Exam blueprint',unit:'Unit',level:'Level',levels:{know:'Knowledge',understand:'Understanding',apply:'Application',analyze:'Analysis'},attach:'Add the blueprint',total:'Total',items:n=>`${n} item${n===1?'':'s'}`,
      note:'Pick a unit and a level for each problem and the table below fills in.',nos:'No.'},
    bank:'Pick problems',source:'Source',unit:'Topic',level:'Difficulty',all:'All',search:'Search',searchPh:'a word or a formula',
    srcKr:'Korean national practice exams (multiple choice, Korean)',add:'Add',added:'Added',more:'More',none:'No problems match.',loading:'Loading…',
    paper:'Test paper',pTitle:'Test name',pSchool:'School',pInfo:'Class and date',pMin:'Time (min)',pNote:'Instructions (optional)',pts:'pts',total:'Total',
    two:'Two columns',key:'Answer key (new page after the test)',sol:'Solutions',space:'Working space',print:'Print or save as PDF',clear:'Clear',clearAsk:'Clear the paper?',
    empty:'Add problems from the list.',own:'your own',up:'Up',down:'Down',del:'Remove',
    assign:'Send to a class',assignNote:'Problems you wrote are left out of assignments. Students solve the rest on the practice page; you see progress under My classes.',
    noClass:'No classes yet.',makeClass:'Make a class',classPick:'Class',sent:'Sent as an assignment.',
    login:'Log in to keep the paper in Storage and to send assignments. Building and printing a paper works without an account.',loginBtn:'Log in',
    keyTitle:'Answer key',name:'Name',number:'No.',src:'Sources',fig:'figure',
    err:{variant_limit:'You have used today\'s runs. A teacher plan gives 40 a day.',ai_failed:'The AI could not write the problems. Try again.',ai_unavailable:'The AI is not available right now.',
      login_required:'Log in first.',rate_limited:'Try again in a moment.',bad_source:'Add a source problem.',bad_items:'No problems to send.',bad_title:'Enter a test name.',class_not_found:'Class not found.'}
  };
  /* storage (보관함) and the AI maker */
  const X=ko?{save:'보관함에 저장',open:'보관함에서 열기',saveOne:'이 문제만 저장',folderPaper:'시험지',folderProblem:'문제',
      local:'이 기기에만 임시 저장되어 있습니다. 로그인하면 보관함에 저장됩니다.',unsaved:'아직 보관함에 저장하지 않았습니다.',cloud:(n,t)=>`보관함 ‘${n}’에 저장됨 · ${t}`,saving:'보관함에 저장하는 중…',
      savedOne:n=>`보관함 ‘${n}’에 저장했습니다.`,openTitle:'보관함에서 열기',papers:'시험지',problems:'문제',none:'저장한 것이 없습니다.',close:'닫기',opened:'열었습니다.',
      addedOne:'시험지에 넣었습니다.',badFile:'이 파일은 시험지나 문제 파일이 아닙니다.',replaceAsk:'지금 시험지를 보관함의 시험지로 바꿀까요? (지금 시험지가 보관함에 없으면 사라집니다)',
      newPaper:'새 시험지',newAsk:'새 시험지를 시작할까요? 지금 시험지는 보관함에 저장된 그대로 남습니다.'}
    :{save:'Save to Storage',open:'Open from Storage',saveOne:'Save this problem',folderPaper:'Test papers',folderProblem:'Problems',
      local:'Kept on this device only. Log in to save to Storage.',unsaved:'Not saved to Storage yet.',cloud:(n,t)=>`Saved in Storage as “${n}” · ${t}`,saving:'Saving to Storage…',
      savedOne:n=>`Saved to Storage as “${n}”.`,openTitle:'Open from Storage',papers:'Test papers',problems:'Problems',none:'Nothing saved yet.',close:'Close',opened:'Opened.',
      addedOne:'Added to the paper.',badFile:'This file is not a test paper or a problem.',replaceAsk:'Replace the current paper with the one from Storage? (The current paper is lost unless it is in Storage.)',
      newPaper:'New paper',newAsk:'Start a new paper? The current one stays in Storage as saved.'};
  /* sharing the paper in 작품 공유 (share-publish.js, share-makers.js) */
  const SH=ko?{share:'공유하기',update:'공유 내용 업데이트',stop:'공유 취소',view:'작품 공유에서 보기',login:'로그인하면 이 시험지를 문제 세트로 작품 공유에 올릴 수 있습니다.',
      live:'작품 공유에 올라가 있습니다.',draft:'리믹스한 문제 세트입니다. 공유하기를 누르면 이 리믹스로 올라갑니다.',stopAsk:'공유를 취소할까요? 작품 공유 목록에서 사라집니다.',stopped:'공유를 취소했습니다.',
      loading:'공유된 문제 세트를 불러오는 중…',loaded:t=>`작품 공유의 ‘${t}’을(를) 새 시험지로 열었습니다. 앞의 시험지는 보관함에 저장된 그대로 남습니다.`,
      ask:'저장하지 않은 시험지가 있습니다. 공유된 문제 세트를 새 시험지로 열면 지금 시험지는 사라집니다. 열까요?',kept:'지금 시험지를 그대로 두었습니다.',notSet:'이 작품은 문제 세트가 아닙니다.',failed:'공유된 문제 세트를 불러오지 못했습니다.'}
    :{share:'Share',update:'Update the shared copy',stop:'Stop sharing',view:'View in the gallery',login:'Log in to share this paper in the gallery as a problem set.',
      live:'Shared in the gallery.',draft:'A remixed problem set. Sharing publishes this remix.',stopAsk:'Stop sharing? It leaves the gallery.',stopped:'No longer shared.',
      loading:'Loading the shared problem set…',loaded:t=>`Opened “${t}” from the gallery as a new paper. Your previous paper stays in Storage as saved.`,
      ask:'This paper is not saved. Opening the shared problem set as a new paper replaces it. Open it?',kept:'Kept the current paper.',notSet:'This project is not a problem set.',failed:'Could not load the shared problem set.'};
  const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const API=(()=>{let o='';try{o=localStorage.getItem('hlCmApi')||'';}catch(e){}return(/^https:\/\/[a-z0-9-]+\.haslalab\.workers\.dev\/?$/.test(o)?o:'https://haslalab-community-edge.haslalab.workers.dev').replace(/\/+$/,'');})();
  const token=()=>{try{const v=localStorage.getItem('hlCmTok')||'';return /^[A-Za-z0-9_-]{20,4096}$/.test(v)?v:'';}catch(e){return '';}};
  async function api(path,method='GET',body){
    const r=await fetch(API+path,{method,headers:{...(token()?{Authorization:'Bearer '+token()}:{}),...(body?{'content-type':'application/json'}:{})},body:body?JSON.stringify(body):undefined});
    const j=await r.json().catch(()=>({}));if(!r.ok)throw Object.assign(new Error(j.error||'api '+r.status),{code:j.error,status:r.status});return j;
  }
  function importWorkshopFigure(item) {
    let local;
    try { local=JSON.parse(localStorage.getItem('hlDrawScene') || 'null'); } catch {}
    const P=window.HL_WORKSHOP_PROJECTS;
    P.pickFigure(P.client({base:API,token}),{local,height,allowIllustrations:true,onPick(fig){
      if(item && paper.items.includes(item) && item.own) item.own.fig=fig;
      else paper.items.push({key:'own:'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),pts:3,own:{q:'',answer:'',unit:'',sol:'',fig}});
      save();paintPaper();paintItems();
    }});
  }
  const errText=e=>T.err[e.code]||e.message||'error';
  function height(){if(embedded)requestAnimationFrame(()=>window.parent.postMessage({type:'hl-teach-height',height:Math.ceil(document.querySelector('main').getBoundingClientRect().bottom+scrollY+16)},location.origin));}
  if(typeof ResizeObserver==='function')new ResizeObserver(height).observe(document.body);
  const typeset=el=>{try{window.renderMathInElement?.(el,{delimiters:[{left:'$$',right:'$$',display:true},{left:'$',right:'$',display:false}],throwOnError:false});}catch(e){}};
  const textHtml=t=>esc(t).split(/\n{2,}/).map(p=>'<p>'+p.replace(/\n/g,'<br>')+'</p>').join('');
  const P=()=>window.HL_LEARN_PATH;
  const unitName=k=>{const e=P()?.SUBTOPICS?.get(k);return e?(ko?e.sub.name.ko:e.sub.name.en):k;};

  /* ── the bank: HaslaLab's exam tracks and the Korean practice exams, read as plain items ── */
  const TRACKS=[['ap1','AP Physics 1'],['ap2','AP Physics 2'],['apcm','AP Physics C: Mechanics'],['jeem','JEE Main'],['fma','F=ma'],['usapho','USAPhO']];
  const AREAS=['mechanics','em','waves','optics','thermal','modern'];
  const SOURCES=[['kr',T.srcKr],...TRACKS];
  const cache={};
  const fetchJson=f=>cache[f]||(cache[f]=fetch(f).then(r=>{if(!r.ok)throw new Error(f);return r.json();}).catch(e=>{delete cache[f];throw e;}));
  const seg=p=>p.map(s=>s.m!==undefined?'$'+s.m+'$':(s.t||'')).join('').replace(/\s*\n\s*/g,' ').trim();
  const fig=(f,w,h)=>`<figure><img src="practice/fig/${encodeURIComponent(f)}" width="${w}" height="${h}" alt="" loading="lazy"></figure>`;
  function fromKr(x){
    const text=x.b.filter(b=>b.p||b.mb!==undefined).map(b=>b.p?seg(b.p):'$$'+b.mb+'$$');
    const qHtml=x.b.map(b=>b.p?`<p>${esc(seg(b.p))}</p>`:b.mb!==undefined?`<p>$$${esc(b.mb)}$$</p>`:b.f?fig(b.f,b.w,b.h):'').join('');
    const choices=x.ch.map(c=>c.c.map(b=>b.p?esc(seg(b.p)):b.f?fig(b.f,b.w,b.h):'').join(' '));
    const plainCh=x.ch.map(c=>c.c.filter(b=>b.p).map(b=>seg(b.p)).join(' '));
    return {key:'kr:'+x.id,id:x.id,src:x.src||'',by:x.by||'',unit:x.u,level:x.s,qHtml,q:text.join('\n\n'),choices,plainCh,mark:'①②③④⑤',answer:'①②③④⑤'[x.a-1]||'',answerPlain:plainCh[x.a-1]||'',correct:x.a-1,sol:'',hasFig:x.b.some(b=>b.f),figs:x.b.filter(b=>b.f).map(b=>b.f)};
  }
  function fromTrack(t,name,x){
    const ans=x.type==='num'?`${+x.answer.value} ${x.answer.unit||''}`.trim():String.fromCharCode(65+x.answer)+'. '+(x.choices?.[x.answer]||'');
    return {key:t+':'+x.id,id:x.id,src:name,unit:x.unit,level:x.step,qHtml:textHtml(x.q),q:x.q,choices:(x.choices||[]).map(c=>esc(c)),plainCh:x.choices||[],mark:'ABCDE',
      answer:x.type==='num'?ans:'('+String.fromCharCode(65+x.answer)+')',answerPlain:x.type==='num'?ans:x.choices[x.answer],sol:x.sol||'',hasFig:false,
      correct:x.type==='num'?-1:x.answer,num:x.type==='num'?{value:+x.answer.value,unit:x.answer.unit||''}:null};
  }
  async function loadSource(src,unit){
    if(src==='kr'){
      const areas=unit?[unit.split('/')[0]]:AREAS;
      const parts=await Promise.all(areas.map(a=>fetchJson(`practice/data/${a}.json`).then(d=>d.items||d).catch(()=>[])));
      return parts.flat().map(fromKr);
    }
    const name=(TRACKS.find(x=>x[0]===src)||[])[1];
    const d=await fetchJson(`practice/track/${src}.json`);
    return d.items.map(x=>fromTrack(src,name,x));
  }
  const byKey=new Map();
  async function itemOf(key){
    if(byKey.has(key))return byKey.get(key);
    const [src]=key.split(':');
    const list=await loadSource(src,null).catch(()=>[]);list.forEach(i=>byKey.set(i.key,i));
    return byKey.get(key)||null;
  }

  /* ── the paper, kept in this browser ── */
  const KEY='hlTeachPaper';
  const blank=()=>({title:'',school:'',info:'',minutes:'',note:'',two:true,key:true,sol:false,space:false,bp:false,items:[]});
  let paper=(()=>{try{const p=JSON.parse(localStorage.getItem(KEY)||'null');return p&&Array.isArray(p.items)?{...blank(),...p}:blank();}catch(e){return blank();}})();
  const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(paper));}catch(e){}cloudSoon();};
  /* a figure from the figure editor (draw.js): an SVG data URL, its size and the scene it was drawn from. Only an
     SVG of a sane size is shown; as an <img> it cannot run anything */
  const figOf=own=>{const f=own?.fig;return f&&typeof f.src==='string'&&f.src.length<400000&&/^data:image\/(?:svg\+xml|png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/.test(f.src)?{src:f.src,w:Math.max(40,Math.min(2000,+f.w||800)),h:Math.max(20,Math.min(3000,+f.h||400))}:null;};
  const figHtml=own=>{const f=figOf(own);return f?`<figure class="dfig"><img src="${f.src}" width="${f.w}" height="${f.h}" alt="${T.fig}"></figure>`:'';};
  /* the editor writes the paper while this page may be open in another tab */
  addEventListener('storage',e=>{if(e.key!==KEY)return;try{const p=JSON.parse(e.newValue||'null');if(p&&Array.isArray(p.items)){paper={...blank(),...p};cloudSoon();if(state.tab==='paper')paintPaper();}}catch(x){}});
  const TT=()=>window.HL_TEACH_TOOLS;
  const LEVELS=['know','understand','apply','analyze'];
  /* a problem's place in the blueprint: what the teacher picked, else the bank's unit and "understanding" */
  const bpOf=(p,item)=>({unit:p.bp?.unit??(item?unitName(item.unit):''),level:LEVELS.includes(p.bp?.level)?p.bp.level:'understand'});

  /* two Workshop pages share this file: 문제 제작 (part=problem: the writer, with a problem loaded from HaslaLab's problems,
     from storage or from a photo to start from; similar and new problems are asked of Haneul in the AI chat, whose work
     mode calls the makers below and puts what they make into the writer) and 시험지 제작 (part=paper: the paper alone).
     A step that needs the other page moves the top window there. */
  const PART=params.get('part')==='paper'?'paper':'problem';
  const state={tab:PART==='paper'?'paper':'write',src:'ap1',unit:'',level:'',q:'',shown:30,list:[],busy:false,me:null,plan:null,classes:null};
  /* the strings of the problem page's import bar and of its two ways in */
  const IM=ko?{lede:'문제를 직접 쓰거나, 하슬라랩 문제·보관함의 문제·문제 사진을 불러와 고칩니다. 만든 문제는 시험지 제작에서 시험지로 엮습니다.',
      load:'문제 불러오기',photo:'사진으로 불러오기',how:'하슬라랩 문제나 보관함의 문제를 불러와 고치거나, 문제 사진을 올리면 글과 그림을 사진 그대로 옮겨 드립니다. 불러온 글과 그림은 아래에서 고칠 수 있습니다.',
      ai:'비슷한 문제나 새 문제는 하늘 AI에게 말하면 바로 만들어 넣어 줍니다.',aiBtn:'하늘 AI에게 말하기',
      login:'로그인하면 사진으로 불러오기와 하늘 AI의 문제 만들기를 쓸 수 있고, 초안이 보관함에도 저장됩니다.',
      pickTitle:'문제 불러오기',bankTab:'하슬라랩 문제',storeTab:'내 보관함',open:'불러오기',opened:'불러온 문제를 열었습니다. 답과 풀이를 확인하세요.',
      storeLogin:'보관함의 문제를 열려면 로그인하세요.',none:'보관함에 저장한 문제가 없습니다.',
      reading:'사진을 읽는 중입니다. 30초쯤 걸립니다.',read:'사진에서 읽은 문제를 넣었습니다. 글과 그림이 사진과 같은지 확인하고, 답과 풀이를 채우세요.',
      noFig:'그림은 옮기지 못했습니다. 그림 편집기에서 그리거나 그림을 넣으세요.',left:n=>`오늘 ${n}번 더 쓸 수 있습니다.`,
      err:{scene_limit:'오늘 사진으로 불러올 수 있는 20번을 다 썼습니다.',not_problem:'사진에서 문제를 찾지 못했습니다. 문제가 잘 보이게 다시 찍어 주세요.',bad_photo:'이 사진은 쓸 수 없습니다.',
        photo_failed:'사진을 읽지 못했습니다. 다시 시도해 주세요.',bad_image:'JPEG, PNG, WebP 사진만 됩니다.',image_too_large:'사진이 너무 큽니다.',ai_unavailable:'AI를 지금 쓸 수 없습니다.',
        rate_limited:'잠시 뒤에 다시 시도해 주세요.',login_required:'로그인하세요.',network:'서버에 연결하지 못했습니다.',bad_file:'이 파일은 문제 파일이 아닙니다.',read:'이 사진을 열 수 없습니다. 다른 사진을 골라 주세요.'}}
    :{lede:'Write a problem, or load one from HaslaLab\'s problems, your Storage or a photo and edit it. Put problems together into a test on the Test papers page.',
      load:'Load a problem',photo:'Load from a photo',how:'Load one of HaslaLab\'s problems or one from your Storage to edit, or upload a photo of a problem and its text and figure are copied as they are. You can edit the loaded text and figure below.',
      ai:'For similar or new problems, ask Haneul AI and it makes them and puts them in here.',aiBtn:'Ask Haneul AI',
      login:'Log in to load from a photo and to have Haneul AI make problems; your drafts are then kept in Storage too.',
      pickTitle:'Load a problem',bankTab:'HaslaLab problems',storeTab:'My Storage',open:'Load',opened:'Opened the problem. Check its answer and solution.',
      storeLogin:'Log in to open the problems in your Storage.',none:'No problems saved in Storage.',
      reading:'Reading the photo. This takes about 30 seconds.',read:'The problem read from the photo is in. Check that the text and figure match the photo, then add the answers and the solution.',
      noFig:'The figure could not be copied. Draw it in the figure editor or add a picture.',left:n=>`${n} more today.`,
      err:{scene_limit:'You have used today\'s 20 photo loads.',not_problem:'No problem was found in the photo. Take it again with the problem clearly visible.',bad_photo:'This photo cannot be used.',
        photo_failed:'The photo could not be read. Try again.',bad_image:'Only JPEG, PNG and WebP photos.',image_too_large:'The photo is too large.',ai_unavailable:'The AI is not available right now.',
        rate_limited:'Try again in a moment.',login_required:'Log in first.',network:'Could not reach the server.',bad_file:'This file is not a problem.',read:'This photo cannot be opened. Choose another one.'}};

  function shell(){
    if(PART==='problem'&&state.tab==='paper'){try{window.top.location.hash='#/workshop/paper';return;}catch(e){}}
    if(PART==='paper'&&state.tab!=='paper'){
      /* a problem of the paper to edit goes with the move, in this tab's sessionStorage */
      if(state.writeEdit){try{sessionStorage.setItem('hlTeachEdit',JSON.stringify(state.writeEdit));}catch(e){}}
      try{window.top.location.hash='#/workshop/make';return;}catch(e){}
    }
    const units=`<datalist id="bpUnits">${[...(P()?.SUBTOPICS||new Map()).keys()].map(k=>`<option value="${esc(unitName(k))}">`).join('')}</datalist>`;
    if(PART==='problem'){
      $('app').innerHTML=`<div class="head"><div><h1>${ko?'문제 제작':'Problems'}</h1><p class="lede">${IM.lede}</p></div></div>
        <section class="imbar" aria-label="${esc(IM.load)}"><div class="row"><button type="button" class="primary" id="imLoad">${IM.load}</button>
          <label class="btnlike" id="imPhotoL"><input type="file" accept="image/*" id="imPhoto" hidden>${IM.photo}</label></div>
          <p class="note">${IM.how}</p>
          <p class="imai"><span>${IM.ai}</span>${embedded?`<button type="button" id="imAi">${IM.aiBtn}</button>`:''}</p>
          <p class="note" id="imMsg" role="status" aria-live="polite"></p><div id="loginNote"></div></section>
        <div class="cols write-only"><section class="panel" id="rightPanel"></section></div>${units}`;
      $('imLoad').onclick=()=>loadDialog();
      $('imPhoto').onchange=e=>{const f=e.target.files&&e.target.files[0];e.target.value='';if(f)photoImport(f);};
      if($('imAi'))$('imAi').onclick=()=>openChat();
      if(!token())$('loginNote').innerHTML=`<p class="note">${IM.login} <a class="btn" href="/#/login" target="_top">${T.loginBtn}</a></p>`;
      paintWrite();
      return;
    }
    $('app').innerHTML=`<div class="head"><div><h1>${ko?'시험지 제작':'Test papers'}</h1><p class="lede">${T.lede}</p></div></div>
      <div id="loginNote"></div><div class="cols"><section class="panel" id="bankPanel"></section><section class="panel" id="rightPanel"></section></div>${units}`;
    if(!token())$('loginNote').innerHTML=`<p class="note">${T.login} <a class="btn" href="/#/login" target="_top">${T.loginBtn}</a></p>`;
    paintBank();paintPaper();
  }

  /* ── 문제 불러오기: one of HaslaLab's problems or a problem file of the member's storage, opened in the writer ── */
  const W=()=>window.HL_TEACH_WRITE;
  const imSay=(t,cls)=>{const m=$('imMsg');if(m){m.className='note '+(cls||'');m.textContent=t;}};
  /* new drafts into the writer: the first opens, the others wait in its list */
  function openDrafts(list){const A=W()?.agent;if(!A||!list.length)return[];const ids=A.add(list);height();return ids;}
  /* a bank problem as a draft of the writer: its text, its choices and right choice or its number answer, its first
     picture (fetched from this site and made small enough to keep), and where it is from */
  async function bankDraft(it){
    const part=it.plainCh.length>=2&&it.correct>=0?{kind:'mc',choices:it.plainCh.slice(0,8),correct:Math.min(it.correct,7)}
      :it.num?{kind:'num',answer:String(it.num.value),unit:it.num.unit||''}:{kind:'num',answer:'',unit:''};
    const d={title:'',titleAuto:true,setup:it.q,parts:[part],sol:it.sol||'',source:{kind:'cited',text:[it.src,it.id].filter(Boolean).join(' ').slice(0,200)},unit:unitName(it.unit).slice(0,40)};
    const f=it.figs?.[0];
    if(f&&W()?.readImage){try{const r=await fetch('practice/fig/'+encodeURIComponent(f));if(r.ok){const b=await r.blob();const img=await W().readImage(new File([b],f,{type:b.type||'image/png'}));d.fig={...img,alt:''};}}catch(e){}}
    return d;
  }
  async function loadDialog(){
    let dlg=$('imDlg');if(!dlg){dlg=document.createElement('dialog');dlg.id='imDlg';dlg.className='stdlg imdlg';document.body.append(dlg);}
    let tab='bank';
    const paint=async()=>{
      dlg.innerHTML=`<div class="dlg-head"><h2>${IM.pickTitle}</h2><button type="button" data-x aria-label="${X.close}">✕</button></div>
        <div class="seg" role="tablist">${[['bank',IM.bankTab],['store',IM.storeTab]].map(([k,n])=>`<button type="button" role="tab" aria-selected="${k===tab}" data-k="${k}" class="${k===tab?'on':''}">${n}</button>`).join('')}</div>
        <div id="imBody"></div><p class="note" id="imDlgMsg" role="status"></p>`;
      dlg.querySelector('[data-x]').onclick=()=>dlg.close();
      dlg.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{tab=b.dataset.k;paint();});
      const body=$('imBody'),msg=$('imDlgMsg');
      if(tab==='bank'){body.innerHTML='<section id="bankPanel"></section>';paintBank();return;}
      if(!token()){body.innerHTML=`<p class="note">${IM.storeLogin} <a class="btn" href="/#/login" target="_top">${T.loginBtn}</a></p>`;return;}
      body.innerHTML=`<div class="dlg-list"><p class="note">${T.loading}</p></div>`;
      let files=[];
      try{files=(await api('/api/workshop/storage?kind=problem')).files||[];}catch(e){body.innerHTML=`<p class="bad">${esc(storeErr(e))}</p>`;return;}
      const list=body.querySelector('.dlg-list');
      list.innerHTML=files.length?files.map(f=>`<button type="button" class="dlg-file" data-id="${esc(f.id)}"><b>${esc(f.name)}</b><span>${esc(f.folder||'/')} · ${timeText(f.updated_at*1000)}</span></button>`).join(''):`<p class="empty">${IM.none}</p>`;
      list.querySelectorAll('[data-id]').forEach(b=>b.onclick=async()=>{
        try{
          const doc=await getDoc(b.dataset.id);
          const own=doc?.format==='haslalab-problem'?cleanOwn(doc.item?.own):null;
          const draft=doc?.format==='haslalab-problem'&&doc.draft&&typeof doc.draft==='object'?W().normalize(doc.draft):own?W().fromOwn(own):null;
          if(!draft)throw Object.assign(new Error('bad'),{code:'bad_file'});
          openDrafts([draft]);dlg.close();imSay(IM.opened,'ok');
        }catch(e){msg.innerHTML=`<span class="bad">${esc(e.code==='bad_file'||e instanceof SyntaxError?IM.err.bad_file:storeErr(e))}</span>`;}
      });
    };
    if(!dlg.open)dlg.showModal();
    await paint();
  }

  /* ── 사진으로 불러오기: one photo, shrunk here (long side PHOTO_SIDE px, JPEG under PHOTO_BYTES), read by the Worker
     (POST /api/workshop/problem-from-image, community/src/workshop-problem-photo.js): the statement, the parts and their
     choices as printed, and the figure as a scene of the figure editor, drawn here with its renderer ── */
  const PHOTO_SIDE=1600,PHOTO_BYTES=1400*1024;
  async function shrinkPhoto(file){
    const viaImg=()=>new Promise((ok,no)=>{const u=URL.createObjectURL(file),im=new Image();im.onload=()=>{ok(im);setTimeout(()=>URL.revokeObjectURL(u),0);};im.onerror=()=>{URL.revokeObjectURL(u);no(new Error('read'));};im.src=u;});
    const img=window.createImageBitmap?await createImageBitmap(file,{imageOrientation:'from-image'}).catch(viaImg):await viaImg();
    const w0=img.width||img.naturalWidth,h0=img.height||img.naturalHeight;if(!w0||!h0)throw new Error('read');
    let scale=Math.min(1,PHOTO_SIDE/Math.max(w0,h0)),q=0.86;
    for(let k=0;k<8;k++){
      const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w0*scale));c.height=Math.max(1,Math.round(h0*scale));
      const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(img,0,0,c.width,c.height);
      const out=c.toDataURL('image/jpeg',q);if(out.length*3/4<=PHOTO_BYTES)return out;
      if(q>0.6)q-=0.12;else scale*=0.8;
    }
    throw new Error('read');
  }
  async function photoImport(file){
    if(!token()){const m=$('imMsg');m.className='note';m.innerHTML=`<span class="bad">${esc(IM.err.login_required)}</span> <a class="btn" href="/#/login" target="_top">${T.loginBtn}</a>`;return;}
    const lbl=$('imPhotoL');lbl.classList.add('busy');lbl.setAttribute('aria-disabled','true');$('imPhoto').disabled=true;
    imSay(IM.reading);
    try{
      let image;try{image=await shrinkPhoto(file);}catch(e){throw Object.assign(new Error('read'),{code:'read'});}
      let r;try{r=await api('/api/workshop/problem-from-image','POST',{image,lang});}catch(e){throw e.code?e:Object.assign(e,{code:'network'});}
      const p=r.problem||{},fig=r.scene?await figFromScene(r.scene):null;
      const parts=(Array.isArray(p.parts)?p.parts:[]).map((x,i)=>({q:x.q||'',label:x.label&&x.label!==String.fromCharCode(97+i)?x.label:'',
        ...(Array.isArray(x.choices)&&x.choices.length>=2?{kind:'mc',choices:x.choices,correct:0}:{kind:'num'})}));
      openDrafts([{title:p.title||'',titleAuto:!p.title,setup:p.setup||'',parts:parts.length?parts:[{}],fig:fig?{...fig,alt:p.figure||''}:null,
        source:p.source?{kind:'cited',text:p.source}:{kind:'own',text:''}}]);
      imSay([IM.read,!fig&&p.figure?IM.noFig:'',Number.isFinite(r.left)?IM.left(r.left):''].filter(Boolean).join(' '),'ok');
    }catch(e){imSay(IM.err[e.code]||errText(e),'bad');}
    finally{lbl.classList.remove('busy');lbl.removeAttribute('aria-disabled');$('imPhoto').disabled=false;}
  }
  /* the AI chat of the page around this frame (ai-chat.js listens for hl-ai-open) */
  function openChat(text){try{const top=window.top;top.dispatchEvent(new top.CustomEvent('hl-ai-open',{detail:{text:text||''}}));}catch(e){}}

  async function paintBank(){
    const box=$('bankPanel');
    const units=state.src==='kr'?AREAS.flatMap(a=>[...(P()?.SUBTOPICS||new Map()).keys()].filter(k=>k.startsWith(a+'/'))):[...new Set(state.list.map(i=>i.unit))];
    box.innerHTML=`<h2>${T.bank}</h2><div class="filt">
      <label class="wide">${T.source}<select id="fSrc">${SOURCES.map(([k,n])=>`<option value="${k}"${k===state.src?' selected':''}>${esc(n)}</option>`).join('')}</select></label>
      <label>${T.unit}<select id="fUnit"><option value="">${T.all}</option>${units.map(u=>`<option value="${esc(u)}"${u===state.unit?' selected':''}>${esc(unitName(u))}</option>`).join('')}</select></label>
      <label>${T.level}<select id="fLevel"><option value="">${T.all}</option>${[1,2,3,4,5,6,7,8,9,10].map(n=>`<option${String(n)===state.level?' selected':''}>${n}</option>`).join('')}</select></label>
      <label class="wide">${T.search}<input id="fQ" value="${esc(state.q)}" placeholder="${T.searchPh}"></label></div><div class="items" id="items"><p class="empty">${T.loading}</p></div>`;
    $('fSrc').onchange=e=>{state.src=e.target.value;state.unit='';state.shown=30;loadList();};
    $('fUnit').onchange=e=>{state.unit=e.target.value;state.shown=30;state.src==='kr'?loadList():paintItems();};
    $('fLevel').onchange=e=>{state.level=e.target.value;state.shown=30;paintItems();};
    let tm;$('fQ').oninput=e=>{clearTimeout(tm);tm=setTimeout(()=>{state.q=e.target.value;state.shown=30;paintItems();},250);};
    if(!state.list.length)loadList();else paintItems();
  }
  async function loadList(){
    try{state.list=await loadSource(state.src,state.src==='kr'?state.unit:null);}catch(e){state.list=[];}
    state.list.forEach(i=>byKey.set(i.key,i));
    paintBank();
  }
  function paintItems(){
    const box=$('items');if(!box)return;
    const q=state.q.trim().toLowerCase(),inPaper=new Set(paper.items.map(i=>i.key));
    const list=state.list.filter(i=>(!state.unit||i.unit===state.unit)&&(!state.level||String(i.level)===state.level)&&(!q||(i.q+' '+i.plainCh.join(' ')).toLowerCase().includes(q)));
    box.innerHTML=list.length?list.slice(0,state.shown).map(i=>`<div class="item${inPaper.has(i.key)?' added':''}" data-k="${esc(i.key)}"><div class="q">${i.qHtml}</div>
        ${i.choices.length&&!i.choices.every(c=>c.includes('<figure'))?`<div class="ch">${i.choices.map((c,n)=>`<span>${i.mark[n]}${i.mark==='ABCDE'?'.':''} ${c}</span>`).join('')}</div>`:''}
        <div class="bar"><span>${esc(unitName(i.unit))} · ${T.level} ${i.level}${i.src&&state.src==='kr'?' · '+esc(i.src):''}</span>
        <span class="acts">${PART==='problem'?`<button type="button" class="primary" data-open>${IM.open}</button>`:`<button type="button" data-add${inPaper.has(i.key)?' disabled':''}>${inPaper.has(i.key)?T.added:T.add}</button>`}</span></div></div>`).join('')
      +(list.length>state.shown?`<button type="button" id="more">${T.more} (${list.length-state.shown})</button>`:''):`<p class="empty">${T.none}</p>`;
    typeset(box);
    box.querySelectorAll('.item').forEach(el=>{
      const it=byKey.get(el.dataset.k);
      const ab=el.querySelector('[data-add]');if(ab)ab.onclick=()=>{paper.items.push({key:it.key,pts:3});save();paintItems();if(state.tab==='paper')paintPaper();};
      const ob=el.querySelector('[data-open]');if(ob)ob.onclick=async()=>{ob.disabled=true;try{openDrafts([await bankDraft(it)]);$('imDlg')?.close();imSay(IM.opened,'ok');}finally{ob.disabled=false;}};
    });
    if($('more'))$('more').onclick=()=>{state.shown+=30;paintItems();};
    height();
  }

  function toCompute(item) {
    const problem = {title: paper.title, text: item?.own?.q || item?.item?.q || '', figure: item?.own?.fig};
    try { sessionStorage.setItem('hlWorkshopComputeQuestion', JSON.stringify(problem)); }
    catch { say(ko ? '문제를 시뮬레이션 제작에 보낼 수 없습니다.' : 'Could not send this question to the simulation maker.'); return; }
    if (embedded) window.top.location.hash = '/workshop/create?view=compute&from=problem';
    else location.assign('create.html?view=compute&from=problem&lang=' + lang);
  }
  async function paintPaper(){
    const box=$('rightPanel');
    const items=await Promise.all(paper.items.map(async p=>({...p,item:p.own?null:await itemOf(p.key)})));
    const total=paper.items.reduce((a,p)=>a+(+p.pts||0),0);
    const label=x=>x.own?((x.own.q||'').replace(/\$[^$]*\$/g,'…').slice(0,70)||(figOf(x.own)?'('+T.fig+')':'')):x.item?(x.item.q.replace(/\$[^$]*\$/g,'…').slice(0,70)):x.key;
    box.innerHTML=`<h2>${T.paper}<span class="plan">${T.total} ${total}${T.pts==='점'?'점':' '+T.pts}</span></h2>
      <div class="paper-meta"><label class="wide">${T.pTitle}<input data-f="title" value="${esc(paper.title)}"></label>
        <label>${T.pSchool}<input data-f="school" value="${esc(paper.school)}"></label><label>${T.pInfo}<input data-f="info" value="${esc(paper.info)}"></label>
        <label>${T.pMin}<input data-f="minutes" inputmode="numeric" value="${esc(paper.minutes)}"></label><label>${T.pNote}<input data-f="note" value="${esc(paper.note)}"></label></div>
      <div class="opts">${[['two',T.two],['key',T.key],['sol',T.sol],['space',T.space],['bp',T.bp.attach]].map(([k,n])=>`<label><input type="checkbox" data-o="${k}"${paper[k]?' checked':''}>${n}</label>`).join('')}</div>
      <div class="plist">${items.length?items.map((x,i)=>`<div class="pitem" data-i="${i}"><span class="n">${i+1}</span><span class="t">${figOf(x.own)?`<img class="fthumb" src="${figOf(x.own).src}" alt="">`:''}${esc(label(x))}${x.own?`<span class="own">${T.own}</span>`:''}</span>
        <input data-pts value="${esc(x.pts)}" inputmode="decimal" aria-label="${T.pts}"><span class="acts">${x.own?`<button type="button" data-edit>${ko?'고치기':'Edit'}</button><button type="button" data-one title="${X.saveOne}">${X.saveOne}</button>`:''}${x.own?`<button type="button" data-fig>${figOf(x.own) ? (ko?'그림 바꾸기':'Replace figure') : (ko?'그림 불러오기':'Import figure')}</button>`:''}<button type="button" data-up title="${T.up}">↑</button><button type="button" data-down title="${T.down}">↓</button><button type="button" data-compute>${ko?"시뮬레이션으로 제작":"Make a simulation"}</button><button type="button" data-del title="${T.del}">✕</button></span>
        <span class="pbp"><input data-bpu list="bpUnits" maxlength="40" value="${esc(bpOf(x,x.item).unit)}" placeholder="${T.bp.unit}" aria-label="${T.bp.unit}"><select data-bpl aria-label="${T.bp.level}">${LEVELS.map(l=>`<option value="${l}"${bpOf(x,x.item).level===l?' selected':''}>${T.bp.levels[l]}</option>`).join('')}</select></span></div>`).join(''):`<p class="empty">${T.empty}</p>`}</div>
      ${items.length?`<details class="bpbox" id="bpBox"${paper.bp?' open':''}><summary>${T.bp.title}</summary><p class="note">${T.bp.note}</p><div id="bpTable"></div></details>`:''}
      <div class="row store-row"><button type="button" class="primary" id="stSave">${X.save}</button><button type="button" id="stOpen">${X.open}</button><button type="button" id="stNew">${X.newPaper}</button><span class="note" id="stStatus" role="status">${esc(cloudStatus())}</span></div>
      <div class="row share-row" id="shareRow"></div>
      <div class="row"><button type="button" id="stFigure">${ko?'그림 불러오기':'Import figure'}</button></div>
      <div class="row"><button type="button" class="primary" id="print"${items.length?'':' disabled'}>${T.print}</button><button type="button" id="assign"${items.some(x=>!x.own)?'':' disabled'}>${T.assign}</button><button type="button" id="clear"${items.length?'':' disabled'}>${T.clear}</button></div>
      <div id="assignBox"></div>`;
    box.querySelectorAll('[data-f]').forEach(el=>el.oninput=()=>{paper[el.dataset.f]=el.value.slice(0,120);save();});
    box.querySelectorAll('[data-o]').forEach(el=>el.onchange=()=>{paper[el.dataset.o]=el.checked;save();});
    box.querySelectorAll('.pitem').forEach(el=>{
      const i=+el.dataset.i;
      el.querySelector('[data-pts]').onchange=e=>{const v=Math.max(0,Math.min(100,parseFloat(e.target.value)||0));paper.items[i].pts=v;save();paintPaper();};
      el.querySelector('[data-up]').onclick=()=>{if(i>0){[paper.items[i-1],paper.items[i]]=[paper.items[i],paper.items[i-1]];save();paintPaper();}};
      el.querySelector('[data-down]').onclick=()=>{if(i<paper.items.length-1){[paper.items[i+1],paper.items[i]]=[paper.items[i],paper.items[i+1]];save();paintPaper();}};
      el.querySelector('[data-del]').onclick=()=>{paper.items.splice(i,1);save();paintPaper();paintItems();};
      el.querySelector('[data-compute]').onclick=()=>toCompute(items[i]);
      const eb=el.querySelector('[data-edit]');if(eb)eb.onclick=()=>{state.writeEdit={key:paper.items[i].key,own:paper.items[i].own};state.tab='write';shell();};
      const ob=el.querySelector('[data-one]');if(ob)ob.onclick=()=>saveProblem(paper.items[i],$('stStatus'));
      const fb=el.querySelector('[data-fig]');if(fb)fb.onclick=()=>importWorkshopFigure(paper.items[i]);
      const bpSet=()=>{paper.items[i].bp={unit:el.querySelector('[data-bpu]').value.trim().slice(0,40),level:el.querySelector('[data-bpl]').value};save();paintBlueprint(items);};
      el.querySelector('[data-bpu]').onchange=bpSet;el.querySelector('[data-bpl]').onchange=bpSet;
    });
    paintBlueprint(items);paintShare();
    $('stFigure').onclick=()=>importWorkshopFigure(null);
    $('print').onclick=()=>printPaper(items);
    $('clear').onclick=()=>{if(confirm(T.clearAsk)){paper=blank();save();paintPaper();paintItems();}};
    $('assign').onclick=()=>assignBox(items);
    $('stSave').onclick=()=>saveCloud(false);$('stOpen').onclick=openDialog;
    $('stNew').onclick=()=>{if(!paper.items.length&&!paper.store)return;if(!confirm(paper.store?X.newAsk:T.clearAsk))return;paper=blank();save();paintPaper();paintItems();};
    typeset(box);height();
  }

  /* ── HaslaLab storage (보관함): the paper as one JSON file saved in place, single problems beside it ── */
  async function form(path,method,fd){
    let r;try{r=await fetch(API+path,{method,headers:{Authorization:'Bearer '+token()},body:fd});}catch(e){throw Object.assign(new Error('network'),{code:'network'});}
    const j=await r.json().catch(()=>({}));if(!r.ok)throw Object.assign(new Error(j.error||'api '+r.status),{code:j.error,status:r.status});return j;
  }
  /* a JSON document into storage: in place when it has a file id (the same file, the same name), else a new file in folder */
  async function putDoc({id,name,folder,kind,data}){
    const text=JSON.stringify(data),file=()=>new File([text],name,{type:'application/json'});
    if(id){
      const fd=new FormData();fd.append('file',file());fd.append('kind',kind);
      try{return (await form('/api/workshop/storage/files/'+id+'/content','PUT',fd)).file;}catch(e){if(e.status!==404)throw e;}
    }
    const fd=new FormData();fd.append('file',file());fd.append('folder',folder);fd.append('kind',kind);fd.append('ensure_folder','1');
    return (await form('/api/workshop/storage/files','POST',fd)).file;
  }
  async function getDoc(id){
    const r=await fetch(API+'/api/workshop/storage/files/'+encodeURIComponent(id),{headers:{Authorization:'Bearer '+token()}});
    if(!r.ok){const j=await r.json().catch(()=>({}));throw Object.assign(new Error(j.error||'api'),{code:j.error,status:r.status});}
    return JSON.parse(await r.text());
  }
  const safeName=t=>(String(t||'').replace(/[\\/:*?"<>|\u0000-\u001f]+/g,' ').replace(/\s+/g,' ').trim().slice(0,60)||X.folderPaper)+'.json';
  const timeText=ms=>new Date(ms).toLocaleString(ko?'ko-KR':'en-GB',{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'});
  function cloudStatus(){
    if(!token())return X.local;
    return paper.store?.id?X.cloud((paper.store.folder?paper.store.folder+'/':'')+paper.store.name,timeText((paper.store.at||0)*1000)):X.unsaved;
  }
  let cloudT=0,cloudLast=0,cloudBusy=false,cloudAgain=false;
  /* every change of a paper that is in storage goes back into that file: 4 s after the last change, at most every 30 s */
  function cloudSoon(){
    if(!token()||!paper.store?.id)return;
    clearTimeout(cloudT);cloudT=setTimeout(()=>saveCloud(true),Math.max(4000,cloudLast+30000-Date.now()));
  }
  async function paperDoc(){
    const items=await Promise.all(paper.items.map(async p=>({...p,item:p.own?null:await itemOf(p.key).catch(()=>null)})));
    const rows=items.map(x=>({...bpOf(x,x.item),pts:x.pts}));
    const {store,...rest}=paper;
    return {format:'haslalab-paper',version:1,saved_at:Date.now(),paper:rest,blueprint:TT()?.blueprint(rows)||null};
  }
  async function saveCloud(quiet){
    const st=$('stStatus');
    if(!token()){if(st&&!quiet)st.innerHTML=`<span class="bad">${esc(X.local)}</span> <a class="btn" href="/#/login" target="_top">${T.loginBtn}</a>`;return;}
    if(cloudBusy){cloudAgain=true;return;}
    cloudBusy=true;clearTimeout(cloudT);if(st&&!quiet)st.textContent=X.saving;
    try{
      const f=await putDoc({id:paper.store?.id,name:paper.store?.name||safeName(paper.title),folder:X.folderPaper,kind:'paper',data:await paperDoc()});
      paper.store={id:f.id,name:f.name,folder:f.folder,at:f.updated_at};cloudLast=Date.now();
      try{localStorage.setItem(KEY,JSON.stringify(paper));}catch(e){}
      const s2=$('stStatus');if(s2)s2.textContent=cloudStatus();
    }catch(e){const s2=$('stStatus');if(s2)s2.innerHTML=`<span class="bad">${esc(storeErr(e))}</span>`;}
    finally{cloudBusy=false;if(cloudAgain){cloudAgain=false;cloudSoon();}}
  }
  const storeErr=e=>({quota_exceeded:ko?'보관함 용량이 모자랍니다.':'Your storage is full.',file_too_large:ko?'파일이 너무 큽니다.':'The file is too large.',r2_unavailable:ko?'지금은 보관함을 쓸 수 없습니다.':'Storage is not available right now.',
    network:ko?'서버에 연결하지 못했습니다.':'Could not reach the server.',not_found:ko?'보관함에서 파일을 찾지 못했습니다.':'The file is no longer in Storage.'})[e.code]||errText(e);
  /* one problem of the paper (or of the AI) as its own file in the folder "문제" */
  async function saveProblem(item,out){
    if(!token()){if(out)out.innerHTML=`<span class="bad">${esc(X.local)}</span>`;return;}
    const own=item.own||{},name=safeName((own.q||'').replace(/\$[^$]*\$/g,'').slice(0,40)||X.folderProblem);
    try{const f=await putDoc({name,folder:X.folderProblem,kind:'problem',data:{format:'haslalab-problem',version:1,saved_at:Date.now(),item:{pts:item.pts||3,own,...(item.bp?{bp:item.bp}:{}),...(item.template?{template:item.template}:{})}}});
      if(out)out.innerHTML=`<span class="ok">${esc(X.savedOne((f.folder?f.folder+'/':'')+f.name))}</span>`;}
    catch(e){if(out)out.innerHTML=`<span class="bad">${esc(storeErr(e))}</span>`;}
  }
  /* what a saved file may bring back: plain fields of the shapes this page writes, nothing else */
  const cleanOwn=o=>{if(!o||typeof o!=='object')return null;const s=(v,n)=>typeof v==='string'?v.slice(0,n):'';
    const out={q:s(o.q,4000),answer:s(o.answer,400),unit:s(o.unit,24),sol:s(o.sol,4000)};
    if(Array.isArray(o.choices)){out.choices=o.choices.filter(c=>typeof c==='string').slice(0,5).map(c=>c.slice(0,400));out.correct=Number.isInteger(o.correct)&&o.correct>=0&&o.correct<out.choices.length?o.correct:0;}
    if(Array.isArray(o.rubric))out.rubric=o.rubric.slice(0,8).filter(r=>r&&typeof r.desc==='string').map(r=>({desc:r.desc.slice(0,300),pts:+r.pts||0}));
    if(Array.isArray(o.parts)&&o.parts.length)out.parts=o.parts.slice(0,8).filter(x=>x&&typeof x==='object').map(x=>({q:s(x.q,1000),answer:s(x.answer,400),unit:s(x.unit,24),tol:Math.max(0,Math.min(20,+x.tol||0)),pts:Math.max(0,Math.min(100,+x.pts||0))}));
    if(['easy','medium','hard','olympiad'].includes(o.level))out.level=o.level;
    if(o.source&&typeof o.source==='object'&&['own','cited','permitted'].includes(o.source.kind))out.source={kind:o.source.kind,text:s(o.source.text,200)};
    const f=figOf(o);if(f)out.fig={...f,...(o.fig.scene&&typeof o.fig.scene==='object'?{scene:o.fig.scene}:{})};
    /* a problem from the writer (teach-write.js): its parts, sub-parts, hints, rating and the rest come back through the
       writer's own cleaning */
    const W=window.HL_TEACH_WRITE;if(W&&(o.title||o.hints||Number.isInteger(o.rating)||o.topic||(o.parts||[]).some(x=>x&&(x.kind||x.label)))){const w=W.toOwn(W.fromOwn(o));for(const k of ['parts','title','hints','rating','topic','rights','fig'])if(w[k]!=null)out[k]=k==='fig'&&out.fig?{...out.fig,alt:w.fig.alt}:w[k];}
    return out;};
  const cleanItem=x=>{if(!x||typeof x!=='object'||typeof x.key!=='string')return null;const it={key:x.key.slice(0,80),pts:Math.max(0,Math.min(100,+x.pts||0))};
    if(x.own){const o=cleanOwn(x.own);if(!o)return null;it.own=o;}else if(!/^[a-z0-9]+:[^\s<>"]{1,70}$/i.test(it.key))return null;
    if(x.bp&&typeof x.bp==='object')it.bp={unit:String(x.bp.unit||'').slice(0,40),level:LEVELS.includes(x.bp.level)?x.bp.level:'understand'};
    return it;};
  async function openDialog(){
    if(!token()){$('stStatus').innerHTML=`<span class="bad">${esc(X.local)}</span> <a class="btn" href="/#/login" target="_top">${T.loginBtn}</a>`;return;}
    let dlg=$('stDlg');if(!dlg){dlg=document.createElement('dialog');dlg.id='stDlg';dlg.className='stdlg';document.body.append(dlg);}
    let kind='paper';
    const paint=async()=>{
      dlg.innerHTML=`<div class="dlg-head"><h2>${X.openTitle}</h2><button type="button" data-x aria-label="${X.close}">✕</button></div>
        <div class="seg">${[['paper',X.papers],['problem',X.problems]].map(([k,n])=>`<button type="button" data-k="${k}" class="${k===kind?'on':''}">${n}</button>`).join('')}</div>
        <div class="dlg-list"><p class="note">${T.loading}</p></div><p class="note" data-msg></p>`;
      dlg.querySelector('[data-x]').onclick=()=>dlg.close();
      dlg.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{kind=b.dataset.k;paint();});
      let files=[];
      try{files=(await api('/api/workshop/storage?kind='+kind)).files||[];}catch(e){dlg.querySelector('.dlg-list').innerHTML=`<p class="bad">${esc(storeErr(e))}</p>`;return;}
      const list=dlg.querySelector('.dlg-list');
      list.innerHTML=files.length?files.map(f=>`<button type="button" class="dlg-file${paper.store?.id===f.id?' on':''}" data-id="${f.id}"><b>${esc(f.name)}</b><span>${esc(f.folder||'/')} · ${timeText(f.updated_at*1000)} · ${Math.max(1,Math.round(f.size/1024))} KB</span></button>`).join(''):`<p class="empty">${X.none}</p>`;
      list.querySelectorAll('[data-id]').forEach(b=>b.onclick=async()=>{
        const f=files.find(x=>x.id===b.dataset.id),msg=dlg.querySelector('[data-msg]');
        try{
          const d=await getDoc(f.id);
          if(kind==='paper'){
            if(d?.format!=='haslalab-paper'||!d.paper||!Array.isArray(d.paper.items))throw Object.assign(new Error('bad'),{code:'bad_file'});
            if(paper.items.length&&paper.store?.id!==f.id&&!confirm(X.replaceAsk))return;
            const p=d.paper,str=(v,n)=>typeof v==='string'?v.slice(0,n):'';
            paper={...blank(),title:str(p.title,120),school:str(p.school,120),info:str(p.info,120),minutes:str(p.minutes,120),note:str(p.note,120),
              ...Object.fromEntries(['two','key','sol','space','bp'].map(k=>[k,!!p[k]])),items:p.items.slice(0,200).map(cleanItem).filter(Boolean),store:{id:f.id,name:f.name,folder:f.folder,at:f.updated_at}};
            try{localStorage.setItem(KEY,JSON.stringify(paper));}catch(e){}
            dlg.close();state.tab='paper';shell();
          }else{
            const it=d?.format==='haslalab-problem'?cleanItem({...d.item,key:'own:x'}):null;
            if(!it)throw Object.assign(new Error('bad'),{code:'bad_file'});
            paper.items.push({...it,key:'own:'+Date.now().toString(36)+Math.random().toString(36).slice(2,6)});save();
            msg.innerHTML=`<span class="ok">${X.addedOne}</span>`;if(state.tab==='paper')paintPaper();
          }
        }catch(e){msg.innerHTML=`<span class="bad">${esc(e.code==='bad_file'||e instanceof SyntaxError?X.badFile:storeErr(e))}</span>`;}
      });
    };
    if(!dlg.open)dlg.showModal();
    paint();
  }

  /* ── 작품 공유: the paper as a problem set ('set'). The share is remembered with the paper (paper.share: {id, published,
     meta} for one of the member's own projects — a remix draft too — or {remixOf} for someone else's set opened here), so a
     later "공유하기" publishes the same project by creation_id, and a published one is updated or withdrawn ── */
  const SM=()=>window.HL_SHARE_MAKER,HS=()=>window.HL_SHARE;
  function paintShare(note,cls){
    const row=$('shareRow');if(!row)return;
    if(!SM()||!HS()){row.innerHTML='';return;}
    if(!token()){row.innerHTML=`<span class="note">${esc(SH.login)}</span>`;return;}
    const sh=paper.share,live=!!(sh?.id&&sh.published);
    row.innerHTML=live?`<button type="button" id="shView" class="primary">${SH.view}</button><button type="button" id="shUpd">${SH.update}</button><button type="button" id="shStop">${SH.stop}</button><span class="note" id="shMsg" role="status"></span>`
      :`<button type="button" id="shGo"${paper.items.length?'':' disabled'}>${SH.share}</button><span class="note" id="shMsg" role="status">${sh?.id||sh?.remixOf?esc(SH.draft):''}</span>`;
    if(note){$('shMsg').className='note '+(cls||'');$('shMsg').textContent=note;}
    if($('shGo'))$('shGo').onclick=()=>shareDialog();
    if($('shUpd'))$('shUpd').onclick=()=>shareDialog();
    if($('shView'))$('shView').onclick=()=>HS().open(sh.id);
    if($('shStop'))$('shStop').onclick=async()=>{if(!confirm(SH.stopAsk))return;
      try{await HS().unpublish(sh.id);paper.share={...sh,published:false};save();paintShare(SH.stopped,'ok');}
      catch(e){paintShare(SM().errText(e.code,lang),'bad');}};
  }
  /* 직접 쓰기 (teach-write.js): one problem written by hand, with parts and a try box */
  function paintWrite(){
    const box=$('rightPanel'),W=window.HL_TEACH_WRITE;if(!box)return;
    if(!W||!window.HL_MATH?.grade){box.innerHTML=`<p class="note">${ko?'불러오는 중…':'Loading…'}</p>`;return;}
    let edit=state.writeEdit;state.writeEdit=null;
    if(!edit){try{edit=JSON.parse(sessionStorage.getItem('hlTeachEdit')||'null');sessionStorage.removeItem('hlTeachEdit');}catch(e){edit=null;}
      if(edit&&!(edit.own&&typeof edit.own==='object'))edit=null;}
    W.mount(box,{ko,esc,LX:t=>t,M:window.HL_MATH,textHtml,typeset,edit,
      pickFigure:cb=>{let local;try{local=JSON.parse(localStorage.getItem('hlDrawScene')||'null');}catch(e){}const P=window.HL_WORKSHOP_PROJECTS;P.pickFigure(P.client({base:API,token}),{local,height,allowIllustrations:true,onPick:cb});},
      addToPaper:(own,key,pts,bp)=>{const at=key?paper.items.findIndex(x=>x.key===key):-1;
        if(at>=0){paper.items[at].own=own;}else{key='own:'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);paper.items.push({key,pts,own,...(bp?.unit?{bp:{unit:bp.unit.slice(0,40),level:'apply'}}:{})});}
        save();paintItems();return key;},
      saveToStorage:(own,out)=>saveProblem({key:'own:1',pts:3,own},out),
      shareOne:(own,say,opts)=>shareOne(own,say,opts),height,
      /* the figure into the figure editor (draw.js takes it from this tab's sessionStorage once) */
      editFigure:scene=>{try{sessionStorage.setItem('hlDrawOpenScene',JSON.stringify(scene));}catch(e){return;}
        if(embedded)window.top.location.hash='#/workshop/draw';else location.assign('draw.html?lang='+lang);},
      /* the writer's drafts in the member's storage (보관함): problem files that also carry the draft */
      cloud:{on:()=>!!token(),list:async()=>(await api('/api/workshop/storage?kind=problem')).files||[],get:getDoc,
        put:({id,name,folder,data})=>putDoc({id,name,folder,kind:'problem',data})}});
  }
  async function shareOne(own,say,opts={}){
    if(!SM()||!HS())return;if(!token()){say(SH.login,'bad');return;}
    const title=(opts.title||own.title||(own.q||'').replace(/\$[^$]*\$/g,'…').replace(/\s+/g,' ').trim()).slice(0,60)||(ko?'문제':'Problem');
    const one={title,items:[{key:'own:1',pts:(own.parts||[]).reduce((a,p)=>a+(+p.pts||0),0)||3,own}]};
    const thumbnail=SM().paperThumb({title,items:[{own}]},lang);
    const sharedId=Number.isInteger(opts.shared?.id)?opts.shared.id:null;
    const values={title,description:'',topic:SM().TOPICS.includes(opts.topic)?opts.topic:SM().topicGuess([]),tags:own.community?[ko?'커뮤니티':'community']:[]};
    const build=fv=>SM().publishInput({type:'set',form:fv,payload:SM().paperPayload(one,lang),thumbnail});
    SM().dialog({lang,type:'set',values,thumbnail,shared:sharedId?{id:sharedId,published:true}:null,build,publish:input=>HS().publish(input),
      update:input=>sharedId?HS().update(sharedId,input):Promise.reject(new Error('no')),unpublish:()=>sharedId?HS().unpublish(sharedId):Promise.resolve(),
      onDone:r=>{const id=r.id||sharedId;if(r.unpublished){opts.onShared?.(null);return;}if(id){opts.onShared?.(id);say(ko?'공유했어요. 작품 공유에서 누구나 풀 수 있어요.':'Shared. Anyone can solve it in the Showcase.','ok');HS().open(id);}},errText:e=>T.err[e.code]||'',height});
  }
  /* what is shared: the paper's own fields, never its storage reference or the share record itself */
  const sharePayload=()=>SM().paperPayload(paper,lang);
  async function shareDialog(){
    const items=await Promise.all(paper.items.map(async p=>({...p,item:p.own?null:await itemOf(p.key).catch(()=>null)})));
    const sh=paper.share||{},mine=Number.isInteger(sh.id)?sh.id:null;
    const values=sh.meta?{...sh.meta}:{title:paper.title||T.paper,description:paper.note||'',topic:SM().topicGuess(items.map(x=>x.item?.unit))};
    const thumbnail=SM().paperThumb({title:paper.title,items:items.map(x=>({own:x.own,text:x.item?.q}))},lang);
    const build=fv=>SM().publishInput({type:'set',form:fv,payload:sharePayload(),thumbnail,creationId:mine,remixOf:sh.remixOf});
    SM().dialog({lang,type:'set',values,thumbnail,shared:mine?{id:mine,published:!!sh.published}:null,build,
      publish:input=>HS().publish(input),update:input=>HS().update(mine,input),unpublish:()=>HS().unpublish(mine),
      onDone:r=>{const meta=r.form?{title:r.form.title,description:r.form.description,howto:r.form.howto,notes:r.form.notes,tags:r.form.tags,topic:r.form.topic}:sh.meta;
        paper.share={id:r.id||mine,published:!r.unpublished,...(meta?{meta}:{})};save();paintShare();},errText:e=>T.err[e.code]||'',height});
  }
  /* #/workshop/make?share=N (a remix's "open in the maker", or the owner's "편집기에서 열기"): the shared set becomes a
     new paper — after asking, when the current paper is not in storage — and its share is remembered */
  async function loadShared(id){
    if(paper.share?.from===id)return;
    const say=(t,cls)=>{const b=$('loginNote');if(b)b.innerHTML=`<p class="note ${cls||''}">${esc(t)}</p>`;};
    if(!HS()){say(SH.failed,'bad');return;}
    say(SH.loading);
    let p;try{p=(await HS().get(id)).project;}catch(e){say(SH.failed+' '+SM().errText(e.code,lang),'bad');return;}
    const np=p?.type==='set'?SM().paperFromPayload(p.payload):null;
    if(!np){say(SH.notSet,'bad');return;}
    if(paper.items.length&&!paper.store?.id&&!confirm(SH.ask)){say(SH.kept);return;}
    const meta={title:p.title,description:p.description||'',howto:p.howto||'',notes:p.notes||'',tags:p.tags||[],topic:p.topic||'other'};
    paper={...blank(),title:np.title||p.title||'',info:np.info,minutes:np.minutes,items:np.items.map(cleanItem).filter(Boolean),
      share:p.mine?{id,from:id,published:p.status==='public',meta}:{from:id,remixOf:id,meta:{...meta,title:((ko?'리믹스: ':'Remix: ')+p.title).slice(0,80)}}};
    save();state.tab='paper';shell();say(SH.loaded(p.title));
  }

  /* ── figures drawn from a scene (the AI's, a photo's): the figure editor's own renderer ── */
  let drawMods=null;
  const b64=s=>{const b=new TextEncoder().encode(s);let bin='';for(let i=0;i<b.length;i+=0x8000)bin+=String.fromCharCode(...b.subarray(i,i+0x8000));return btoa(bin);};
  /* a scene → the paper's figure ({src, w, h, scene}) with the figure editor's own renderer, or null */
  async function figFromScene(scene){
    try{
      drawMods=drawMods||Promise.all([import('./draw-render.mjs'),import('./draw-scene.mjs')]);
      const [R,S]=await drawMods,view=scene.view||(typeof S.sceneBounds==='function'?S.sceneBounds(scene):null);
      const svg=R.renderSVG(scene,{width:640,...(view?{view}:{})}),m=/viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(svg),src='data:image/svg+xml;base64,'+b64(svg);
      return src.length<400000?{src,w:m?Math.round(+m[1]):640,h:m?Math.round(+m[2]):400,scene}:null;
    }catch(e){return null;}
  }

  async function assignBox(items){
    const box=$('assignBox');
    if(!token()){box.innerHTML=`<p class="note">${T.login}</p>`;return;}
    box.innerHTML=`<p class="note">${T.loading}</p>`;
    try{state.classes=(await api('/api/learn/classes')).teaching||[];}catch(e){box.innerHTML=`<p class="bad">${esc(errText(e))}</p>`;return;}
    if(!state.classes.length){box.innerHTML=`<p class="note">${T.noClass} <a class="btn" href="/#/classes" target="_top">${T.makeClass}</a></p>`;height();return;}
    box.innerHTML=`<div class="row"><select id="aClass" aria-label="${T.classPick}">${state.classes.map(c=>`<option value="${c.id}">${esc(c.name)} (${c.n})</option>`).join('')}</select>
      <button type="button" class="primary" id="aSend">${T.assign}</button></div><p class="note">${T.assignNote}</p><p id="aMsg"></p>`;
    $('aSend').onclick=async()=>{
      const ids=items.filter(x=>!x.own&&x.item).map(x=>x.item.id).slice(0,40);
      try{await api(`/api/learn/classes/${$('aClass').value}/assignments`,'POST',{title:(paper.title||T.paper).slice(0,80),items:ids});$('aMsg').innerHTML=`<span class="ok">${T.sent}</span>`;}
      catch(e){$('aMsg').innerHTML=`<span class="bad">${esc(errText(e))}</span>`;}
    };
    height();
  }

  /* the blueprint table: one row per unit, a column per level, each cell the count, the points and the item numbers */
  function blueprintHtml(items){
    const B=TT()?.blueprint(items.map(x=>({...bpOf(x,x.item),pts:x.pts})));if(!B)return '';
    const pt=n=>`${+n.toFixed(2)}${ko?'점':' pts'}`;
    const cell=c=>c?`<b>${T.bp.items(c.n)}</b> <span>${pt(c.pts)}</span><small>${T.bp.nos} ${c.nos.join(', ')}</small>`:'';
    return `<table class="bp"><thead><tr><th>${T.bp.unit}</th>${B.levels.map(l=>`<th>${T.bp.levels[l]}</th>`).join('')}<th>${T.bp.total}</th></tr></thead>
      <tbody>${B.units.map(u=>`<tr><th scope="row">${esc(u)}</th>${B.levels.map(l=>`<td>${cell(B.cells[u][l])}</td>`).join('')}<td><b>${T.bp.items(B.rowTotals[u].n)}</b> <span>${pt(B.rowTotals[u].pts)}</span></td></tr>`).join('')}</tbody>
      <tfoot><tr><th scope="row">${T.bp.total}</th>${B.levels.map(l=>`<td><b>${T.bp.items(B.byLevel[l].n)}</b> <span>${pt(B.byLevel[l].pts)}</span></td>`).join('')}<td><b>${T.bp.items(B.total.n)}</b> <span>${pt(B.total.pts)}</span></td></tr></tfoot></table>`;
  }
  function paintBlueprint(items){const box=$('bpTable');if(box){box.innerHTML=blueprintHtml(items);height();}}

  function printPaper(items){
    const out=$('paperPrint'),pt=n=>`${n}${ko?'점':' pts'}`;
    const qHtml=x=>x.own?textHtml(x.own.q||'')+figHtml(x.own):x.item?x.item.qHtml:'';
    const chs=x=>{const list=x.own?(x.own.choices||[]).map(esc):x.item?.choices||[],mark=x.own?'①②③④⑤':x.item?.mark||'①②③④⑤';
      return list.length?`<div class="pp-ch">${list.map((c,n)=>`<span>${mark[n]}${mark==='ABCDE'?'.':''} ${c}</span>`).join('')}</div>`:'';};
    const ans=x=>x.own?(x.own.choices?.length?'①②③④⑤'[x.own.correct]+' '+esc(x.own.choices[x.own.correct]):esc(x.own.answer+(x.own.unit?' '+x.own.unit:''))):x.item?esc(x.item.answer):'';
    const sol=x=>x.own?(x.own.sol||'')+(x.own.rubric?.length?'\n\n'+x.own.rubric.map(r=>`${r.desc} (${pt(r.pts)})`).join('\n'):''):x.item?.sol||'';
    const total=items.reduce((a,x)=>a+(+x.pts||0),0);
    const srcs=[...new Set(items.filter(x=>x.item&&x.item.by).map(x=>x.item.src))];
    out.innerHTML=`<div class="pp-head"><div class="pp-sub"><span>${esc(paper.school)}</span><span>${esc(paper.info)}</span></div>
        <div class="pp-title">${esc(paper.title||T.paper)}</div>
        <div class="pp-sub"><span>${paper.minutes?esc(paper.minutes)+(ko?'분':' min'):''}</span><span>${T.total} ${pt(total)}</span></div>
        <div class="pp-id"><b>${T.number}</b><span></span><b>${T.name}</b><span></span></div></div>
      ${paper.note?`<div class="pp-note">${esc(paper.note)}</div>`:''}
      <div class="pp-body${paper.two?' two':''}">${items.map((x,i)=>`<div class="pp-q"><p><span class="no">${i+1}.</span> <span class="pts">[${pt(x.pts)}]</span></p>${qHtml(x)}${chs(x)}${paper.space&&!(x.own?.choices?.length||x.item?.choices?.length)?'<div class="pp-space"></div>':''}</div>`).join('')}</div>
      ${paper.key?`<div class="pp-key"><h2>${esc(paper.title||T.paper)} · ${T.keyTitle}</h2><table>${items.map((x,i)=>`<tr><td style="width:3em">${i+1}</td><td>${ans(x)}</td>${paper.sol?`<td>${textHtml(sol(x))}</td>`:''}</tr>`).join('')}</table>
        ${srcs.length?`<p class="pp-src">${T.src}: ${srcs.map(esc).join(', ')}</p>`:''}</div>`:''}
      ${paper.bp?`<div class="pp-bp"><h2>${esc(paper.title||T.paper)} · ${T.bp.title}</h2>${blueprintHtml(items)}</div>`:''}`;
    typeset(out);
    const imgs=[...out.querySelectorAll('img')];
    Promise.all(imgs.map(im=>im.complete?0:new Promise(r=>{im.loading='eager';im.onload=im.onerror=r;}))).then(()=>window.print());
  }

  /* ── the checks of a similar problem (/api/learn/variants): its own calculation and a second solve against its answer ── */
  function answerObj(s){
    const M=window.HL_MATH;if(!M||!s)return null;
    const lead=/^\s*([-+]?\d[\d.,]*(?:\s*[eE][-+]?\d+)?(?:\s*[*×x]\s*10\s*\^\s*\(?[-+]?\d+\)?)?)/.exec(s);
    const body=lead?lead[1].replace(/,/g,'').replace(/[×x]/,'*'):s;
    try{const ast=M.parse(body),vs=[...M.vars(ast)];if(!vs.length){const v=M.evaluate(ast,{});return Number.isFinite(v)?{kind:'num',value:v}:null;}return {kind:'expr',ast,vars:vs};}
    catch(e){try{return M.answerOf(s);}catch(x){return null;}}
  }
  function agree(given,answer,tol){
    const a=answerObj(answer);if(!a||!given)return null;
    const lead=/^\s*([-+]?\d[\d.,]*(?:\s*[eE][-+]?\d+)?(?:\s*[*×x]\s*10\s*\^\s*\(?[-+]?\d+\)?)?)\s*[A-Za-zΩμ°/^·\s0-9-]*$/.exec(given);
    const input=lead&&a.kind==='num'?lead[1].replace(/,/g,'').replace(/[×x]/,'*'):given;
    try{return window.HL_MATH.check(input,a,tol).ok;}catch(e){return false;}
  }
  /* a multiple-choice check may name the choice number or give the value */
  function agreeChoice(v){
    if(!v.check)return null;
    const k=/^\s*\(?([1-5])\)?\s*$/.exec(v.check);if(k)return +k[1]-1===v.correct;
    return agree(v.check,v.answer,0.03);
  }
  /* ── Work mode of the AI chat (workshop-agent.js): kind 'problem' on 문제 제작, 'paper' on 시험지 제작 ──
     The problem is the writer's open draft (teach-write.js HL_TEACH_WRITE.agent: describe() → the draft, apply(draft)
     writes it back and redraws, add(drafts) opens new ones, snapshot()/restore() for the chat's 되돌리기). Besides
     writing by hand, the chat asks the two problem makers: make_similar → POST /api/learn/variants (the variant maker,
     its plan's daily runs, each problem solved a second time) and generate_problem → POST /api/workshop/ai/problem (the
     Workshop AI maker, model 'auto', its own daily runs, answers recomputed, a figure as a scene); what they make goes
     into the writer at once, the first opened and the others in the list of drafts. Every action was checked against
     workshop-agent.js's ACTIONS before it gets here. */
  (()=>{
    const AG=window.HL_WORKSHOP_AGENT;if(!AG)return;
    const START={easy:1000,medium:1300,hard:1600,olympiad:1900};
    const draftNow=()=>{const d=W()?.agent?.describe();return d&&Array.isArray(d.parts)&&d.parts.length?d:W()?W().blank():{parts:[]};};
    const figInfo=f=>!f?null:Array.isArray(f.scene?.objects)?{objects:f.scene.objects,alt:f.alt||''}:{image:true,alt:f.alt||''};
    /* what the writer's checks say, less what only the member can do (tick the right to share) */
    const problemsOf=w=>W()?W().check(w).filter(x=>x.code!=='rights').map(x=>x.message).slice(0,12):[];
    const partOut=(p,i)=>({part:i,q:p.q||'',kind:p.kind,...(p.kind==='mc'?{choices:p.choices,correct:p.correct}:{answer:p.answer||'',unit:p.unit||'',tol:p.tol}),pts:p.pts,
      ...(p.label?{label:p.label}:{}),...(p.subs?.length?{subs:p.subs.map(x=>({q:x.q,kind:x.kind,answer:x.answer,unit:x.unit}))}:{})});
    /* a maker's refusal in words the model can pass on */
    const WHY={variant_limit:'the member has used today\'s similar-problem runs (a teacher plan gives 40 a day)',ai_limit:'the member has used today\'s AI problem runs',
      busy:'AI problem making is paused for today because of demand',ai_busy:'AI problem making is paused for today because of demand',login_required:'the member must log in first',
      rate_limited:'too many requests: try again in a minute',ai_unavailable:'the problem maker is not available right now',ai_failed:'the problem maker did not answer: try again',
      ai_unusable:'the problem maker\'s problems did not pass the checks: rephrase the request',bad_prompt:'the description must be 1500 characters at most',bad_source:'the problem in the writer cannot be used as a source',network:'the server could not be reached'};
    const failed=e=>({error:WHY[e?.code]||String(e?.code||e?.message||'failed').slice(0,200)});
    /* the open problem as text, for the variant maker */
    function sourceOf(w){
      const o=W().toOwn(w),parts=o.parts||[];
      const text=[o.q&&o.q!==o.title?o.q:'',...parts.map(p=>[(parts.length>1&&p.label?`(${p.label}) `:'')+(p.lead?p.lead+' ':'')+(p.q||''),
        p.choices?p.choices.map((c,k)=>`(${k+1}) ${c}`).join(' '):''].filter(x=>x.trim()).join('\n'))].filter(x=>x.trim()).join('\n\n').trim();
      const mc=parts.length===1&&parts[0].kind==='mc';
      return {q:text.slice(0,6000),answer:String(o.answer||'').slice(0,300),sol:String(o.sol||'').slice(0,2000),choices:mc?parts[0].choices:[],mc};
    }
    async function similar(a,w){
      if(!token())return failed({code:'login_required'});
      const src=sourceOf(w);
      if(!src.q)return{error:'the writer is empty: load or write a problem first, or use generate_problem'};
      let r;try{r=await api('/api/learn/variants','POST',{source:{q:src.q,answer:src.answer,sol:src.sol,choices:src.choices},n:a.count||1,mode:a.mode||'numbers',level:a.level||'same',format:a.format||(src.mc?'mc':'free'),lang});}
      catch(e){return failed(e);}
      const vs=(r.variants||[]).filter(v=>v&&typeof v.q==='string');
      if(!vs.length)return failed({code:'ai_failed'});
      const rating=Number.isInteger(w.rating)?Math.max(0,Math.min(4000,w.rating+(a.level==='easier'?-200:a.level==='harder'?200:0))):null;
      const drafts=vs.map(v=>{const d=W().fromOwn({q:v.q,answer:v.answer,unit:v.unit,sol:v.sol,...(v.choices?{choices:v.choices,correct:v.correct}:{})});
        d.topic=w.topic;d.unit=w.unit;d.rating=rating;return d;});
      openDrafts(drafts);
      return{made:drafts.length,opened_in_writer:drafts[0].title||1,in_the_list_of_drafts:drafts.length-1,
        checks:vs.map((v,i)=>({problem:i+1,calculation_matches_answer:agree(v.calc,v.answer,0.02),second_solve_agrees:v.choices?agreeChoice(v):agree(v.check,v.answer,0.03)})),
        ...(Number.isFinite(r.left)?{runs_left_today:r.left}:{})};
    }
    async function generate(a){
      if(!token())return failed({code:'login_required'});
      const level=a.level||'medium',unit=String(a.unit||'').trim();
      let r;try{r=await api('/api/workshop/ai/problem','POST',{prompt:a.prompt.trim(),unit,level,count:a.count||1,format:a.format||'short',model:'auto',withFigure:a.with_figure===true,lang});}
      catch(e){return failed(e);}
      const ps=(r.problems||[]).filter(p=>p&&typeof p.stem==='string');
      if(!ps.length)return failed({code:'ai_failed'});
      const drafts=[];
      for(const p of ps){
        const d=W().fromOwn({q:p.stem,answer:p.answer,unit:p.unit||'',sol:[p.solution||'',...(p.rubric||[]).map(x=>`· ${x.desc} (${x.pts})`)].filter(Boolean).join('\n'),level,
          ...(Array.isArray(p.choices)?{choices:p.choices,correct:p.correct}:{})});
        const fig=p.figure_scene?await figFromScene(p.figure_scene):null;
        if(fig)d.fig={...fig,alt:d.title||''};
        d.unit=unit.slice(0,40);drafts.push(d);
      }
      openDrafts(drafts);
      return{made:drafts.length,opened_in_writer:drafts[0].title||1,in_the_list_of_drafts:drafts.length-1,checks:ps.map((p,i)=>({problem:i+1,status:p.check?.status||'unverified'})),
        ...(Array.isArray(r.notes)&&r.notes.length?{notes:r.notes.slice(0,5)}:{}),...(Number.isFinite(r.left)?{runs_left_today:r.left}:{})};
    }
    AG.register('problem',{
      active:()=>state.tab==='write',
      describe(){const w=draftNow();return{draft:{title:w.title||'',q:w.setup||'',sol:w.sol||'',level:W()?W().levelOf(w.rating):'medium',rating:w.rating??null,topic:w.topic||'',unit:w.unit||'',
        source:w.source||{kind:'own',text:''},parts:(w.parts||[]).map(partOut),hints:(w.hints||[]).length,figure:figInfo(w.fig)},problems:problemsOf(w)};},
      snapshot:()=>W()?.agent?.snapshot?W().agent.snapshot():null,
      restore(s){if(s&&W()?.agent?.restore)W().agent.restore(s);},
      async apply(a){
        if(!W()?.agent)return{error:'the writer has not loaded yet'};
        if(a.type==='open_paper'){state.tab='paper';shell();return{tab:'paper'};}
        const w=draftNow();
        if(a.type==='make_similar')return similar(a,w);
        if(a.type==='generate_problem')return generate(a);
        if(a.type==='check')return{problems:problemsOf(w)};
        if(a.type==='set_text'){if(a.q!==undefined)w.setup=a.q;if(a.sol!==undefined)w.sol=a.sol;if(a.level!==undefined)w.rating=START[a.level];
          if(a.topic!==undefined)w.topic=a.topic;if(a.unit!==undefined)w.unit=a.unit;}
        if(a.type==='set_part'){
          if(a.part>w.parts.length)return{error:`there are ${w.parts.length} parts: use part ${w.parts.length} to add the next one`};
          if(a.part===w.parts.length)w.parts.push(W().blankPart());
          const p=w.parts[a.part];for(const k of ['q','answer','unit','tol','pts'])if(a[k]!==undefined)p[k]=a[k];
          if(a.choices!==undefined){p.choices=a.choices.slice(0,8);while(p.choices.length<2)p.choices.push('');}
          if(a.correct!==undefined)p.correct=a.correct;
          p.kind=a.kind||(a.choices!==undefined?'mc':a.answer!==undefined&&p.kind!=='mc'?W().guessKind(a.answer):p.kind);
        }
        if(a.type==='remove_part'){if(a.part>=w.parts.length)return{error:'no such part'};if(w.parts.length<2)return{error:'a problem keeps at least one part'};w.parts.splice(a.part,1);}
        if(a.type==='set_source')w.source={kind:a.kind,text:a.kind==='own'?'':a.text||''};
        if(a.type==='remove_figure')w.fig=null;
        let figNote=null;
        if(a.type==='set_figure'){
          drawMods=drawMods||Promise.all([import('./draw-render.mjs'),import('./draw-scene.mjs')]);
          const [,S]=await drawMods,r=S.validateScene({format:'haslalab-scene',version:2,title:a.title||'',g:9.8,grid:0.1,style:'textbook',objects:a.objects},{lenient:true});
          if(!r.scene.objects.length)return{error:'no object of the figure could be used: '+JSON.stringify(r.errors.slice(0,8))};
          const fig=await figFromScene(r.scene);if(!fig)return{error:'the figure could not be drawn'};
          w.fig={...fig,alt:a.title||w.fig?.alt||''};figNote={objects:r.scene.objects.length,dropped:r.errors.slice(0,8)};
        }
        if(a.type==='add_to_paper'){
          const list=W().check(w).filter(x=>['question','answer','conds','too_many','too_large'].includes(x.code)).map(x=>x.message);
          if(list.length)return{error:'fix these first: '+list.join('; ')};
          const o=W().toOwn(w),pts=W().leaves(w).reduce((n,l)=>n+(+l.part.pts||0),0)||3;
          paper.items.push({key:'own:'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),pts,own:o,...(w.unit?{bp:{unit:String(w.unit).slice(0,40),level:'apply'}}:{})});
          save();
          return{in_paper:true,items_in_paper:paper.items.length};
        }
        W().agent.apply(w,{merge:false});
        const now=draftNow();
        return{parts:now.parts.length,problems:problemsOf(now),...(figNote?{figure:figNote}:{})};
      },
    });
    /* the paper */
    const brief=t=>String(t||'').replace(/\s+/g,' ').trim().slice(0,160);
    const repaint=()=>{save();paintItems();if(state.tab==='paper')paintPaper();};
    AG.register('paper',{
      active:()=>state.tab!=='write',
      describe:()=>({tab:state.tab,title:paper.title,school:paper.school,info:paper.info,minutes:paper.minutes,note:paper.note,
        options:{two:!!paper.two,key:!!paper.key,sol:!!paper.sol,space:!!paper.space,bp:!!paper.bp},
        items:paper.items.map((p,i)=>({index:i,key:p.key,pts:p.pts,...(p.own?{own:{q:brief(p.own.q),answer:String(p.own.answer||'').slice(0,80),figure:!!p.own.fig}}:{text:brief(byKey.get(p.key)?.q)})})),
        total:paper.items.reduce((n,p)=>n+(+p.pts||0),0)}),
      snapshot:()=>JSON.parse(JSON.stringify(paper)),
      restore(s){if(s&&Array.isArray(s.items)){paper={...blank(),...s};repaint();}},
      async apply(a){
        switch(a.type){
          case 'open_writer':state.tab='write';shell();return{tab:'write'};
          case 'set_info':for(const k of ['title','school','info','minutes','note'])if(a[k]!==undefined)paper[k]=a[k];repaint();return{title:paper.title};
          case 'set_options':for(const k of ['two','key','sol','space','bp'])if(a[k]!==undefined)paper[k]=a[k];repaint();return{ok:true};
          case 'search':{
            const list=await loadSource(a.source,null).catch(()=>[]);list.forEach(i=>byKey.set(i.key,i));
            const words=String(a.query||'').toLowerCase().split(/\s+/).filter(Boolean),u=String(a.unit||'').toLowerCase();
            const hit=list.filter(i=>(!u||String(i.unit).toLowerCase().includes(u)||String(unitName(i.unit)).toLowerCase().includes(u))&&words.every(w=>(i.q+' '+i.plainCh.join(' ')).toLowerCase().includes(w)));
            return{found:hit.length,items:hit.slice(0,a.limit||6).map(i=>({key:i.key,unit:unitName(i.unit),level:i.level,text:String(i.q).slice(0,260),
              ...(i.plainCh.length?{choices:i.plainCh.map(c=>String(c).slice(0,60))}:{}),answer:String(i.answerPlain||i.answer||'').slice(0,80),figure:!!i.hasFig,in_paper:paper.items.some(x=>x.key===i.key)}))};
          }
          case 'add_problems':{
            const added=[],missing=[];
            for(const k of a.keys){if(paper.items.some(x=>x.key===k))continue;const it=await itemOf(k).catch(()=>null);if(!it){missing.push(k);continue;}paper.items.push({key:k,pts:a.pts??3});added.push(k);}
            repaint();return{added,...(missing.length?{not_found:missing}:{}),items:paper.items.length};
          }
          case 'add_own':paper.items.push({key:'own:'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),pts:a.pts??3,own:{q:a.q,answer:a.answer||'',unit:a.unit||'',sol:a.sol||''}});repaint();return{index:paper.items.length-1};
          case 'remove':if(a.index>=paper.items.length)return{error:'no item at that index'};paper.items.splice(a.index,1);repaint();return{items:paper.items.length};
          case 'move':{if(a.from>=paper.items.length||a.to>=paper.items.length)return{error:'no item at that index'};const [x]=paper.items.splice(a.from,1);paper.items.splice(a.to,0,x);repaint();return{order:paper.items.map(p=>p.key)};}
          case 'set_points':if(a.index>=paper.items.length)return{error:'no item at that index'};paper.items[a.index].pts=a.pts;repaint();return{total:paper.items.reduce((n,p)=>n+(+p.pts||0),0)};
        }
        return{error:'not an action of this maker'};
      },
    });
  })();

  addEventListener('DOMContentLoaded',()=>{shell();const sid=params.get('share');if(/^\d{1,9}$/.test(sid||''))loadShared(+sid);});
})();
