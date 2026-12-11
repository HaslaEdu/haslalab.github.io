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
   PDF file pipeline: printing goes through the browser's print dialog, so a PDF is not saved into storage from here.
   문제은행에서 불러오기 (exam-bank.js) searches the public problem bank Worker by text, collection, subject, source, stars
   and language, previews a problem with its figures, and puts it into the paper with one tap as one of its own problems
   (its cited source, its figures as data URLs, the stored solution when asked for, the points chosen in the picker). Its
   other tabs are the members-only textbooks (only what the Worker returns for the signed-in member; such a problem is
   marked origin.members and is left out of 작품 공유) and the member's own saved problems.
   양식 (exam-template.js): a template made from a photo or a PDF page of an existing paper — measured here from the
   pixels and read by POST /api/workshop/paper-template-from-image (community/src/workshop-paper-template.js, the photo
   reader's provider and quota) — shown for the teacher to check, saved as a JSON file in storage (folder "시험지 양식",
   kind 'file') and on this device; the paper carries a copy and prints in it (its @page size, margins and footer). */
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
  /* 문제은행에서 불러오기: the problem bank (exam-bank.js), the members-only textbooks and the member's own problems */
  const BK=ko?{open:'문제은행에서 불러오기',mine:'내 보관함 문제',title:'문제은행에서 불러오기',tabBank:'문제은행',tabBooks:'회원 전용 교재',tabMine:'내 문제',
      q:'검색어',qPh:'문장, 수식, 문항 번호',go:'검색',collection:'모음',allCol:'물리·천문 전체',physics:'물리학',astronomy:'천문학',subject:'분야',allSub:'전체 분야',
      source:'출처',allSrc:'전체 출처',stars:'난이도',allStars:'전체',lang:'언어',pts:'배점',withSol:'해설이 있으면 함께 넣기',prev:'이전',next:'다음',
      insert:'넣기',inserted:'넣음',preview:'미리보기',back:'목록으로',loading:'불러오는 중…',empty:'맞는 문제가 없습니다.',pick:'문제를 누르면 미리 봅니다.',
      adding:'넣는 중…',added:n=>`시험지에 넣었습니다. (${n}번)`,noText:'이 언어의 문장이 없어 다른 언어로 넣습니다.',figFail:'그림 일부를 가져오지 못했습니다.',
      bank:'문제은행',members:'회원 전용',star:n=>`★${n}`,provisional:'잠정',source2:'출처',noLang:'이 문제에는 읽을 수 있는 문장이 없습니다.',
      booksLogin:'회원 전용 교재는 로그인한 회원만 볼 수 있습니다.',booksMember:'회원 가입을 마치면(아이디 정하기·약관 동의) 회원 전용 교재를 볼 수 있습니다.',
      booksDown:'회원 전용 교재를 지금 불러올 수 없습니다.',booksNote:'회원 전용 교재의 문제는 내 시험지에만 넣을 수 있고, 작품 공유에는 올라가지 않습니다.',
      bookSearch:'번호·장 검색',chapter:'장',count:n=>`${n}문항`,page:(a,b)=>`${a} / ${b}쪽`,
      mineLogin:'보관함의 문제를 넣으려면 로그인하세요.',mineNone:'보관함에 저장한 문제가 없습니다.',
      err:{network:'문제은행에 연결하지 못했습니다.',rate_limited:'잠시 뒤에 다시 시도해 주세요.',invalid_search_query:'검색어를 줄여 주세요.',problem_bank_unavailable:'문제은행을 지금 쓸 수 없습니다.'},
      shareSkip:n=>`회원 전용 교재 문제 ${n}개는 공유에서 빠집니다.`}
    :{open:'Add from the problem bank',mine:'My saved problems',title:'Add from the problem bank',tabBank:'Problem bank',tabBooks:'Members-only books',tabMine:'My problems',
      q:'Search',qPh:'text, formula or problem number',go:'Search',collection:'Collection',allCol:'Physics and astronomy',physics:'Physics',astronomy:'Astronomy',subject:'Subject',allSub:'All subjects',
      source:'Source',allSrc:'All sources',stars:'Difficulty',allStars:'All',lang:'Language',pts:'Points',withSol:'Add the solution when there is one',prev:'Previous',next:'Next',
      insert:'Add',inserted:'Added',preview:'Preview',back:'Back to the list',loading:'Loading…',empty:'No problems match.',pick:'Tap a problem to preview it.',
      adding:'Adding…',added:n=>`Added to the paper as No. ${n}.`,noText:'No text in this language; added in the other one.',figFail:'Some figures could not be fetched.',
      bank:'Problem bank',members:'Members only',star:n=>`★${n}`,provisional:'provisional',source2:'Source',noLang:'This problem has no readable text.',
      booksLogin:'Members-only books are for signed-in members.',booksMember:'Finish signing up (choose a username and accept the terms) to read the members-only books.',
      booksDown:'The members-only books cannot be loaded right now.',booksNote:'Problems from members-only books go into your own papers only; they are never shared in the gallery.',
      bookSearch:'Search numbers or chapters',chapter:'Chapter',count:n=>`${n} problems`,page:(a,b)=>`Page ${a} of ${b}`,
      mineLogin:'Log in to add problems from your Storage.',mineNone:'No problems saved in Storage.',
      err:{network:'Could not reach the problem bank.',rate_limited:'Try again in a moment.',invalid_search_query:'Shorten the search.',problem_bank_unavailable:'The problem bank is not available right now.'},
      shareSkip:n=>`${n} problem${n===1?'':'s'} from members-only books ${n===1?'is':'are'} left out of the share.`};
  /* 양식: exam templates (exam-template.js) made from a photo or a PDF page of an existing paper */
  const TP=ko?{label:'양식',basic:'기본 양식',current:n=>`이 시험지의 양식 (${n})`,photo:'사진으로 양식 만들기',edit:'양식 고치기',newOne:'새 양식',preview:'양식으로 미리보기',
      dlgPhoto:'사진으로 양식 만들기',dlgEdit:'양식 고치기',how:'기존 시험지를 찍거나 스캔한 사진·PDF를 올리면 용지, 여백, 머리글, 단, 번호와 배점 표기, 답란, 바닥글을 읽어 양식으로 만듭니다. 학생 이름이나 답은 읽지 않습니다.',
      pickFile:'사진·PDF 고르기',camera:'사진 찍기',pdfPage:'PDF 쪽',reading:'사진을 읽는 중입니다. 20초쯤 걸립니다.',measured:'사진에서 여백과 단을 쟀습니다.',
      aiDone:'AI가 머리글과 표기를 읽었습니다.',aiSkip:'AI 분석 없이 사진에서 잰 것만 넣었습니다. 머리글과 표기를 확인해 주세요.',aiLogin:'로그인하면 AI가 머리글과 표기도 읽어 줍니다.',
      unsure:'확실히 읽지 못한 항목이 있습니다. 노란 칸을 확인하고 고쳐 주세요.',sure:'읽은 양식을 확인하고 필요하면 고친 뒤 저장하세요.',checkMark:'확인 필요',
      name:'양식 이름',namePh:'예: 하슬라고 기말고사',paper:'용지',orient:'방향',portrait:'세로',landscape:'가로',margins:'여백 (mm)',top:'위',right:'오른쪽',bottom:'아래',left:'왼쪽',
      columns:'단',one:'1단',two:'2단',rule:'단 사이 세로줄',header:'머리글',hstyle:{box:'테두리 상자',lines:'위아래 줄',plain:'줄 하나'},school:'학교 · 학원',title:'시험 제목',subtitle:'부제 (학년 · 과목)',
      fields:'학생 기입란',time:'시간 표시',total:'총점 표시',numbering:'문항 번호',points:'배점 표기',wrap:{square:'[3점]',round:'(3점)',plain:'3점',none:'표시 안 함'},unit:'단위',
      place:{after:'번호 뒤',end:'문제 끝'},choices:'선택지 기호',space:'풀이 칸',spaces:{none:'없음',blank:'빈 칸',box:'네모 칸',lines:'줄 칸'},spaceMm:'높이 (mm)',footer:'바닥글',
      pages:{dash:'- 1 -',slash:'1 / 4',plain:'1',none:'쪽 번호 없음'},footText:'바닥글 글자',font:'글꼴',fonts:{sans:'고딕',serif:'명조'},size:'글자 크기 (pt)',
      save:'저장하고 이 시험지에 쓰기',useOnly:'이 시험지에만 쓰기',saved:n=>`보관함 ‘${n}’에 양식을 저장했습니다.`,savedLocal:'이 기기에 양식을 저장했습니다. 로그인하면 보관함에 저장됩니다.',
      folder:'시험지 양식',sample:'예시 문제',sampleQ:['질량 $m$인 물체가 높이 $h$에서 떨어질 때 바닥에 닿기 직전의 속력은?','그림과 같이 저항 $R$ 두 개를 병렬로 연결했을 때 합성 저항을 구하시오.','파장이 $\\lambda$인 빛이 이중 슬릿을 지날 때 무늬 간격을 설명하시오.'],
      sampleCh:['$\\sqrt{gh}$','$\\sqrt{2gh}$','$2gh$','$gh$','$\\frac{gh}{2}$'],using:d=>`양식: ${d}`,printNote:'인쇄 창에서 용지 크기를 양식과 같게, 배율은 100%로 두세요.',close:'닫기',
      err:{scene_limit:'오늘 사진으로 읽을 수 있는 20번을 다 썼습니다.',not_exam:'사진에서 시험지를 찾지 못했습니다.',bad_photo:'이 사진은 쓸 수 없습니다.',photo_failed:'AI가 사진을 읽지 못했습니다.',
        bad_image:'JPEG, PNG, WebP 사진이나 PDF만 됩니다.',image_too_large:'사진이 너무 큽니다.',ai_unavailable:'AI를 지금 쓸 수 없습니다.',rate_limited:'잠시 뒤에 다시 시도해 주세요.',
        read:'이 파일을 열 수 없습니다.',pdf:'PDF를 열지 못했습니다.',not_found:'AI 양식 분석을 아직 쓸 수 없습니다.'}}
    :{label:'Template',basic:'Standard',current:n=>`This paper's template (${n})`,photo:'Template from a photo',edit:'Edit template',newOne:'New template',preview:'Preview in the template',
      dlgPhoto:'Template from a photo',dlgEdit:'Edit template',how:'Upload a photo, scan or PDF page of an existing paper and its sheet, margins, header, columns, numbering, points, answer space and footer become a template. Students\' names and answers are not read.',
      pickFile:'Choose a photo or PDF',camera:'Take a photo',pdfPage:'PDF page',reading:'Reading the photo. This takes about 20 seconds.',measured:'Measured the margins and columns from the photo.',
      aiDone:'The AI read the header and the notation.',aiSkip:'Only what could be measured from the photo is filled in. Check the header and the notation.',aiLogin:'Log in and the AI reads the header and the notation too.',
      unsure:'Some items could not be read for certain. Check the highlighted fields and fix them.',sure:'Check the template read from the photo, fix what you need and save it.',checkMark:'check',
      name:'Template name',namePh:'e.g. Hasla High finals',paper:'Paper',orient:'Orientation',portrait:'Portrait',landscape:'Landscape',margins:'Margins (mm)',top:'Top',right:'Right',bottom:'Bottom',left:'Left',
      columns:'Columns',one:'One',two:'Two',rule:'Rule between columns',header:'Header',hstyle:{box:'Box',lines:'Rules above and below',plain:'One rule'},school:'School',title:'Exam title',subtitle:'Subtitle (grade, subject)',
      fields:'Student fields',time:'Show the time',total:'Show the total',numbering:'Numbering',points:'Points',wrap:{square:'[3 pts]',round:'(3 pts)',plain:'3 pts',none:'Not shown'},unit:'Unit',
      place:{after:'After the number',end:'At the end'},choices:'Choice marks',space:'Answer space',spaces:{none:'None',blank:'Blank',box:'Box',lines:'Lines'},spaceMm:'Height (mm)',footer:'Footer',
      pages:{dash:'- 1 -',slash:'1 / 4',plain:'1',none:'No page numbers'},footText:'Footer text',font:'Font',fonts:{sans:'Sans-serif',serif:'Serif'},size:'Text size (pt)',
      save:'Save and use on this paper',useOnly:'Use on this paper only',saved:n=>`Saved the template to Storage as “${n}”.`,savedLocal:'Saved the template on this device. Log in to keep it in Storage.',
      folder:'Test templates',sample:'Sample problem',sampleQ:['An object of mass $m$ falls from height $h$. Find its speed just before it lands.','Two resistors $R$ are joined in parallel as shown. Find the equivalent resistance.','Light of wavelength $\\lambda$ passes a double slit. Explain the fringe spacing.'],
      sampleCh:['$\\sqrt{gh}$','$\\sqrt{2gh}$','$2gh$','$gh$','$\\frac{gh}{2}$'],using:d=>`Template: ${d}`,printNote:'In the print dialog, pick the template\'s paper size and 100% scale.',close:'Close',
      err:{scene_limit:'You have used today\'s 20 photo reads.',not_exam:'No exam paper was found in the photo.',bad_photo:'This photo cannot be used.',photo_failed:'The AI could not read the photo.',
        bad_image:'Only JPEG, PNG, WebP photos or a PDF.',image_too_large:'The photo is too large.',ai_unavailable:'The AI is not available right now.',rate_limited:'Try again in a moment.',
        read:'This file cannot be opened.',pdf:'The PDF could not be opened.',not_found:'AI template reading is not available yet.'}};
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
  const blank=()=>({title:'',school:'',info:'',minutes:'',note:'',two:true,key:true,sol:false,space:false,bp:false,items:[],template:null,templateRef:null});
  /* the template a paper carries (exam-template.js clean), and the storage file it came from */
  const tplOf=p=>p?.template&&typeof p.template==='object'&&window.HL_EXAM_TEMPLATE?window.HL_EXAM_TEMPLATE.clean(p.template):null;
  const tplRefOf=r=>r&&typeof r==='object'&&typeof r.id==='string'&&/^[A-Za-z0-9:_-]{1,80}$/.test(r.id)?{id:r.id,name:String(r.name||'').slice(0,80)}:null;
  let paper=(()=>{try{const p=JSON.parse(localStorage.getItem(KEY)||'null');return p&&Array.isArray(p.items)?{...blank(),...p}:blank();}catch(e){return blank();}})();
  const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(paper));}catch(e){}cloudSoon();};
  /* a figure from the figure editor (draw.js): an SVG data URL, its size and the scene it was drawn from. Only an
     SVG of a sane size is shown; as an <img> it cannot run anything */
  const figOf=own=>{const f=own?.fig;return f&&typeof f.src==='string'&&f.src.length<400000&&/^data:image\/(?:svg\+xml|png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/.test(f.src)?{src:f.src,w:Math.max(40,Math.min(2000,+f.w||800)),h:Math.max(20,Math.min(3000,+f.h||400))}:null;};
  /* a problem from the bank may bring more than one figure: the first in own.fig, the others in own.figs */
  const figsOf=own=>[figOf(own),...(Array.isArray(own?.figs)?own.figs:[]).slice(0,5).map(f=>figOf({fig:f}))].filter(Boolean);
  const figHtml=own=>figsOf(own).map(f=>`<figure class="dfig"><img src="${f.src}" width="${f.w}" height="${f.h}" alt="${T.fig}"></figure>`).join('');
  /* where a problem of the paper came from: the problem bank, a members-only textbook (never shared), or the member */
  const EB=()=>window.HL_EXAM_BANK,ET=()=>window.HL_EXAM_TEMPLATE;
  const membersOnly=x=>!!x?.own?.origin?.members;
  const originTag=own=>own?.origin?.kind==='textbook'?BK.members:own?.origin?.kind==='bank'?BK.bank:T.own;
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
    box.innerHTML=`<h2>${T.bank}</h2>${PART==='paper'?`<div class="row pbrow"><button type="button" class="primary" id="pbOpen">${BK.open}</button><button type="button" id="pbMine">${BK.mine}</button></div>`:''}<div class="filt">
      <label class="wide">${T.source}<select id="fSrc">${SOURCES.map(([k,n])=>`<option value="${k}"${k===state.src?' selected':''}>${esc(n)}</option>`).join('')}</select></label>
      <label>${T.unit}<select id="fUnit"><option value="">${T.all}</option>${units.map(u=>`<option value="${esc(u)}"${u===state.unit?' selected':''}>${esc(unitName(u))}</option>`).join('')}</select></label>
      <label>${T.level}<select id="fLevel"><option value="">${T.all}</option>${[1,2,3,4,5,6,7,8,9,10].map(n=>`<option${String(n)===state.level?' selected':''}>${n}</option>`).join('')}</select></label>
      <label class="wide">${T.search}<input id="fQ" value="${esc(state.q)}" placeholder="${T.searchPh}"></label></div><div class="items" id="items"><p class="empty">${T.loading}</p></div>`;
    if($('pbOpen'))$('pbOpen').onclick=()=>bankPicker('bank');
    if($('pbMine'))$('pbMine').onclick=()=>bankPicker('mine');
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
      <div class="opts">${[['two',T.two],['key',T.key],['sol',T.sol],['space',T.space],['bp',T.bp.attach]].filter(([k])=>!(tplOf(paper)&&(k==='two'||k==='space'))).map(([k,n])=>`<label><input type="checkbox" data-o="${k}"${paper[k]?' checked':''}>${n}</label>`).join('')}</div>
      <div class="tprow" id="tpRow"></div>
      <div class="plist">${items.length?items.map((x,i)=>`<div class="pitem" data-i="${i}"><span class="n">${i+1}</span><span class="t">${figOf(x.own)?`<img class="fthumb" src="${figOf(x.own).src}" alt="">`:''}${x.own?.origin?`<span class="own from-${x.own.origin.kind}">${esc(originTag(x.own))}</span> `:''}${esc(label(x))}${x.own&&!x.own.origin?`<span class="own">${esc(originTag(x.own))}</span>`:''}</span>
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
    paintBlueprint(items);paintShare();paintTemplateRow();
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
    const out={q:s(o.q,12000),answer:s(o.answer,400),unit:s(o.unit,24),sol:s(o.sol,12000)};
    if(Array.isArray(o.choices)){out.choices=o.choices.filter(c=>typeof c==='string').slice(0,5).map(c=>c.slice(0,400));out.correct=Number.isInteger(o.correct)&&o.correct>=0&&o.correct<out.choices.length?o.correct:0;}
    if(Array.isArray(o.rubric))out.rubric=o.rubric.slice(0,8).filter(r=>r&&typeof r.desc==='string').map(r=>({desc:r.desc.slice(0,300),pts:+r.pts||0}));
    if(Array.isArray(o.parts)&&o.parts.length)out.parts=o.parts.slice(0,8).filter(x=>x&&typeof x==='object').map(x=>({q:s(x.q,1000),answer:s(x.answer,400),unit:s(x.unit,24),tol:Math.max(0,Math.min(20,+x.tol||0)),pts:Math.max(0,Math.min(100,+x.pts||0))}));
    if(['easy','medium','hard','olympiad'].includes(o.level))out.level=o.level;
    if(o.source&&typeof o.source==='object'&&['own','cited','permitted'].includes(o.source.kind))out.source={kind:o.source.kind,text:s(o.source.text,200)};
    const f=figOf(o);if(f)out.fig={...f,...(o.fig.scene&&typeof o.fig.scene==='object'?{scene:o.fig.scene}:{})};
    if(Array.isArray(o.figs)){const fs=o.figs.slice(0,5).map(x=>figOf({fig:x})).filter(Boolean);if(fs.length)out.figs=fs;}
    const og=o.origin;
    if(og&&og.kind==='bank'&&/^q_[a-f0-9]{64}$/.test(og.id||''))out.origin={kind:'bank',id:og.id,lang:og.lang==='en'?'en':'ko'};
    else if(og&&og.kind==='textbook'&&/^[a-z][a-z0-9-]{0,31}$/.test(og.book||'')&&Number.isInteger(og.ordinal)&&og.ordinal>0)out.origin={kind:'textbook',book:og.book,ordinal:og.ordinal,members:true,lang:og.lang==='en'?'en':'ko'};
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
              ...Object.fromEntries(['two','key','sol','space','bp'].map(k=>[k,!!p[k]])),items:p.items.slice(0,200).map(cleanItem).filter(Boolean),store:{id:f.id,name:f.name,folder:f.folder,at:f.updated_at},
              template:tplOf(p),templateRef:p.template?tplRefOf(p.templateRef):null};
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
      :`<button type="button" id="shGo"${paper.items.some(x=>!membersOnly(x))?'':' disabled'}>${SH.share}</button><span class="note" id="shMsg" role="status">${sh?.id||sh?.remixOf?esc(SH.draft):''}</span>`;
    const skip=paper.items.filter(membersOnly).length;if(skip)row.insertAdjacentHTML('beforeend',`<span class="note">${esc(BK.shareSkip(skip))}</span>`);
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
        if(at>=0){const prev=paper.items[at].own||{};paper.items[at].own={...own,...(prev.origin?{origin:prev.origin}:{}),...(prev.figs&&!own.figs?{figs:prev.figs}:{})};}else{key='own:'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);paper.items.push({key,pts,own,...(bp?.unit?{bp:{unit:bp.unit.slice(0,40),level:'apply'}}:{})});}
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
  const sharePayload=()=>SM().paperPayload({...paper,items:paper.items.filter(x=>!membersOnly(x))},lang);
  async function shareDialog(){
    const items=await Promise.all(paper.items.filter(p=>!membersOnly(p)).map(async p=>({...p,item:p.own?null:await itemOf(p.key).catch(()=>null)})));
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

  /* ── 문제은행에서 불러오기 (exam-bank.js): the public problem bank, the members-only textbooks the server lets this member
     read, and the member's own saved problems; one tap puts a problem into the paper as one of its own problems, with its
     cited source, its figures (as data URLs), the stored solution when asked for, and the points chosen in the picker ── */
  let bankClient=null;
  const bankApi=()=>bankClient||(bankClient=EB().client({token}));
  const PB={tab:'bank',q:'',collection:'',subject:'',source:'',stars:'',lang,pts:3,withSol:true,items:[],page:0,cursors:[null],hasMore:false,sel:null,sources:null,
    book:null,bookPage:1,bookQ:'',job:0,qcache:new Map(),rows:new Map(),figs:new Map()};
  const bankErr=e=>BK.err[e?.code]||(e?.status===429?BK.err.rate_limited:BK.err.network);
  const pbSay=(t,cls)=>{const m=$('pbMsg');if(m){m.className='note '+(cls||'');m.textContent=t||'';}};
  const starsOf=i=>{const n=i?.stars??i?.difficulty?.stars;return Number.isInteger(n)&&n>=1&&n<=5?BK.star(n):'';};
  const subjectName=k=>EB()?.SUBJECTS[k]?.[ko?0:1]||'';
  /* a snippet cut off inside a formula: drop the unclosed part so the rest still renders (as problem-search.js does) */
  function closedMath(t){const s=String(t||'');let i=0,open=-1,d='';while(i<s.length){if(s[i]==='\\'&&s[i+1]==='$'){i+=2;continue;}if(s.startsWith('$$',i)){if(d==='$$'){d='';open=-1;}else if(!d){d='$$';open=i;}i+=2;continue;}if(s[i]==='$'){if(d==='$'){d='';open=-1;}else if(!d){d='$';open=i;}}i++;}return open>=0?s.slice(0,open).trimEnd()+' …':s;}
  /* a picture from the bank → the paper's figure: a data URL under FIG_MAX characters, shrunk on a canvas when larger */
  const readAsDataUrl=b=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(String(r.result));r.onerror=()=>no(new Error('read'));r.readAsDataURL(b);});
  const loadImg=src=>new Promise((ok,no)=>{const im=new Image();im.onload=()=>ok(im);im.onerror=()=>no(new Error('read'));im.src=src;});
  const FIG_MAX=260000;
  async function blobToFig(blob){
    const src=await readAsDataUrl(blob);
    if(!/^data:image\/(?:svg\+xml|png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/.test(src))throw new Error('read');
    const im=await loadImg(src),w0=im.naturalWidth||640,h0=im.naturalHeight||400;
    if(src.length<=FIG_MAX)return {src,w:w0,h:h0};
    let scale=Math.min(1,1400/Math.max(w0,h0)),q=0.85;
    for(let k=0;k<10;k++){
      const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w0*scale));c.height=Math.max(1,Math.round(h0*scale));
      const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(im,0,0,c.width,c.height);
      const out=c.toDataURL('image/jpeg',q);if(out.length<=FIG_MAX)return {src:out,w:c.width,h:c.height};
      if(q>0.6)q-=0.12;else scale*=0.8;
    }
    throw new Error('read');
  }
  const figData=(url,kind)=>{if(!PB.figs.has(url))PB.figs.set(url,(kind==='media'?bankApi().media(url):bankApi().figure(url)).then(blobToFig).catch(e=>{PB.figs.delete(url);throw e;}));return PB.figs.get(url);};
  const figTag=(f,alt)=>`<figure><img src="${f.src}" width="${f.w}" height="${f.h}" alt="${esc(alt||T.fig)}"></figure>`;
  const newKey=()=>'own:'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
  function addOwnToPaper(own,unit){
    paper.items.push({key:newKey(),pts:PB.pts,own,...(unit?{bp:{unit:String(unit).slice(0,40),level:'understand'}}:{})});
    save();if(state.tab==='paper')paintPaper();
  }
  const markAdded=sel=>document.querySelectorAll(sel).forEach(b=>{b.disabled=true;b.textContent=BK.inserted;});

  async function bankPicker(tab){
    if(!EB())return;
    let dlg=$('pbDlg');if(!dlg){dlg=document.createElement('dialog');dlg.id='pbDlg';dlg.className='stdlg pbdlg';document.body.append(dlg);}
    if(tab&&tab!==PB.tab){PB.tab=tab;PB.sel=null;}
    dlg.innerHTML=`<div class="dlg-head"><h2>${BK.title}</h2><button type="button" data-x aria-label="${X.close}">✕</button></div>
      <div class="seg" role="tablist">${[['bank',BK.tabBank],['books',BK.tabBooks],['mine',BK.tabMine]].map(([k,n])=>`<button type="button" role="tab" data-k="${k}" aria-selected="${k===PB.tab}" class="${k===PB.tab?'on':''}">${n}</button>`).join('')}</div>
      <div class="pb-opts"><label>${BK.pts}<input id="pbPts" inputmode="decimal" value="${esc(PB.pts)}"></label>${PB.tab==='bank'?`<label class="ck"><input type="checkbox" id="pbSol"${PB.withSol?' checked':''}>${BK.withSol}</label>`:''}</div>
      <div id="pbBody"></div><p class="note" id="pbMsg" role="status" aria-live="polite"></p>`;
    dlg.querySelector('[data-x]').onclick=()=>dlg.close();
    dlg.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>bankPicker(b.dataset.k));
    $('pbPts').onchange=e=>{PB.pts=Math.max(0,Math.min(100,parseFloat(e.target.value)||0));e.target.value=PB.pts;};
    if($('pbSol'))$('pbSol').onchange=e=>{PB.withSol=e.target.checked;};
    if(!dlg.open)dlg.showModal();
    if(PB.tab==='bank')paintBankTab();else if(PB.tab==='books')paintBooksTab();else paintMineTab();
  }
  const splitHtml=()=>`<div class="pb-split${PB.sel?' show-detail':''}"><div class="pb-list" id="pbList"><p class="empty">${BK.loading}</p></div><div class="pb-detail" id="pbDetail"><p class="empty">${BK.pick}</p></div></div>
    <div class="row pb-pager"><button type="button" id="pbPrev">${BK.prev}</button><span class="note" id="pbPage"></span><button type="button" id="pbNext">${BK.next}</button></div>`;
  const showList=()=>{PB.sel=null;document.querySelector('.pb-split')?.classList.remove('show-detail');document.querySelectorAll('.pb-card.on').forEach(c=>c.classList.remove('on'));};
  function sourceOptions(){return `<option value="">${BK.allSrc}</option>`+(PB.sources||[]).map(x=>`<option value="${esc(x.id)}"${PB.source===x.id?' selected':''}>${esc(x.title)}</option>`).join('');}
  function paintBankTab(){
    const body=$('pbBody'),sel=(id,v,opts)=>`<select id="${id}">${opts.map(([k,n])=>`<option value="${esc(k)}"${String(v)===String(k)?' selected':''}>${esc(n)}</option>`).join('')}</select>`;
    body.innerHTML=`<form class="pb-filt" id="pbForm"><label class="wide">${BK.q}<span class="pb-q"><input id="pbQ" type="search" maxlength="600" value="${esc(PB.q)}" placeholder="${esc(BK.qPh)}"><button type="submit" class="primary">${BK.go}</button></span></label>
      <label>${BK.collection}${sel('pbCol',PB.collection,[['',BK.allCol],['physics',BK.physics],['astronomy',BK.astronomy]])}</label>
      <label>${BK.subject}${sel('pbSub',PB.subject,[['',BK.allSub],...Object.keys(EB().SUBJECTS).map(k=>[k,subjectName(k)])])}</label>
      <label>${BK.source}<select id="pbSrc">${sourceOptions()}</select></label>
      <label>${BK.stars}${sel('pbStars',PB.stars,[['',BK.allStars],...[1,2,3,4,5].map(n=>[n,'★'.repeat(n)])])}</label>
      <label>${BK.lang}${sel('pbLang',PB.lang,[['ko','한국어'],['en','English']])}</label></form>${splitHtml()}`;
    $('pbForm').onsubmit=e=>{e.preventDefault();PB.q=$('pbQ').value.trim();showList();bankSearch(true);};
    for(const [id,k] of [['pbCol','collection'],['pbSub','subject'],['pbSrc','source'],['pbStars','stars'],['pbLang','lang']])$(id).onchange=e=>{PB[k]=e.target.value;showList();bankSearch(true);};
    $('pbPrev').onclick=()=>{if(PB.page>0){PB.page--;showList();bankSearch(false);}};
    $('pbNext').onclick=()=>{if(PB.hasMore){PB.page++;showList();bankSearch(false);}};
    if(!PB.sources){PB.sources=[];bankApi().sources({lang}).then(r=>{
      PB.sources=(r.sources||[]).filter(x=>/^src_[a-f0-9]{64}$/.test(x?.id||'')).map(x=>({id:x.id,title:String((ko?x.published_title_ko:x.published_title_en)||x.title||x.id).slice(0,120)})).sort((a,b)=>a.title.localeCompare(b.title));
      const s=$('pbSrc');if(s)s.innerHTML=sourceOptions();}).catch(()=>{PB.sources=null;});}
    if(PB.items.length){paintBankList();if(PB.sel)bankPreview(PB.sel);}else bankSearch(true);
  }
  async function bankSearch(reset){
    if(reset){PB.page=0;PB.cursors=[null];}
    const job=++PB.job,list=$('pbList');if(list)list.innerHTML=`<p class="empty">${BK.loading}</p>`;pbSay('');
    try{
      const r=await bankApi().search({lang:PB.lang,q:PB.q,collection:PB.collection,subject:PB.subject,source:PB.source,stars:PB.stars,limit:20,offset:PB.page*20,cursor:PB.cursors[PB.page]});
      if(job!==PB.job)return;
      PB.items=(Array.isArray(r.items)?r.items:[]).filter(i=>/^q_[a-f0-9]{64}$/.test(i?.id||'')).slice(0,20);
      if(!PB.q&&/^q_[a-f0-9]{64}$|^sc_/.test(r.next_cursor||''))PB.cursors[PB.page+1]=r.next_cursor;
      PB.hasMore=r.has_more===true&&(PB.q?PB.page<14:!!PB.cursors[PB.page+1]);
      paintBankList();
    }catch(e){if(job===PB.job&&$('pbList')){$('pbList').innerHTML=`<p class="bad">${esc(bankErr(e))}</p>`;$('pbNext').disabled=true;}}
  }
  function paintBankList(){
    const box=$('pbList');if(!box)return;
    const inPaper=new Set(paper.items.map(x=>x.own?.origin?.id).filter(Boolean));
    box.innerHTML=PB.items.length?PB.items.map(i=>`<div class="pb-card${PB.sel===i.id?' on':''}" data-id="${i.id}"><button type="button" class="pb-open" data-open>
        <b>${esc(String(i.source_title||'').slice(0,160))}</b><span class="pb-meta">${esc([String(i.original_number||i.locator||'').slice(0,60),...(Array.isArray(i.subjects)?i.subjects:[]).map(subjectName).filter(Boolean),starsOf(i)].filter(Boolean).join(' · '))}</span>
        <span class="pb-snip">${esc(closedMath(String(i.snippet||'').slice(0,360)))}</span></button>
        <span class="acts"><button type="button" data-add="${i.id}"${inPaper.has(i.id)?' disabled':''}>${inPaper.has(i.id)?BK.inserted:BK.insert}</button></span></div>`).join(''):`<p class="empty">${BK.empty}</p>`;
    typeset(box);
    box.querySelectorAll('.pb-card').forEach(el=>{const id=el.dataset.id;el.querySelector('[data-open]').onclick=()=>bankPreview(id);el.querySelector('[data-add]').onclick=e=>insertBank(id,e.currentTarget);});
    $('pbPage').textContent=PB.items.length?String(PB.page+1):'';$('pbPrev').disabled=PB.page===0;$('pbNext').disabled=!PB.hasMore;
  }
  function bankQuestion(id){
    const k=id+':'+PB.lang;
    if(!PB.qcache.has(k))PB.qcache.set(k,bankApi().question(id,PB.lang).then(r=>{if(r?.question?.id!==id)throw Object.assign(new Error('bad'),{code:'problem_bank_unavailable'});return r.question;}).catch(e=>{PB.qcache.delete(k);throw e;}));
    return PB.qcache.get(k);
  }
  async function bankPreview(id){
    PB.sel=id;document.querySelector('.pb-split')?.classList.add('show-detail');
    document.querySelectorAll('.pb-card').forEach(c=>c.classList.toggle('on',c.dataset.id===id));
    const box=$('pbDetail');if(!box)return;box.innerHTML=`<p class="empty">${BK.loading}</p>`;
    try{
      const q=await bankQuestion(id);if(PB.sel!==id)return;
      const v=EB().pickVersion(q,PB.lang),added=paper.items.some(x=>x.own?.origin?.id===id);
      box.innerHTML=`<div class="row pb-dhead"><button type="button" class="pb-back" data-back>← ${BK.back}</button><button type="button" class="primary" data-add="${id}"${added?' disabled':''}>${added?BK.inserted:BK.insert}</button></div>
        <p class="pb-src"><b>${esc(EB().sourceText(q,PB.lang))}</b>${starsOf(q)?` <span class="chk">${esc(starsOf(q))}</span>`:''}</p>
        ${v?(v.language!==PB.lang?`<p class="note">${BK.noText}</p>`:'')+`<div class="pb-text">${textHtml(v.text)}</div>`:`<p class="note">${BK.noLang}</p>`}<div class="pb-figs" id="pbFigs"></div>`;
      box.querySelector('[data-back]').onclick=showList;
      box.querySelector('[data-add]').onclick=e=>insertBank(id,e.currentTarget);
      typeset(box);
      for(const f of EB().figureList(q))figData(f.url,'bank').then(fig=>{if(PB.sel===id&&$('pbFigs'))$('pbFigs').insertAdjacentHTML('beforeend',figTag(fig,f.figure_label));}).catch(()=>{});
    }catch(e){if(PB.sel===id)box.innerHTML=`<p class="bad">${esc(bankErr(e))}</p>`;}
  }
  async function insertBank(id,btn){
    if(btn){btn.disabled=true;btn.textContent=BK.adding;}
    try{
      const q=await bankQuestion(id);
      let sol=null;if(PB.withSol){try{sol=EB().pickSolution(await bankApi().solutions(id,PB.lang),PB.lang);}catch(e){}}
      let failed=0;const figs=[];for(const f of EB().figureList(q)){try{figs.push(await figData(f.url,'bank'));}catch(e){failed++;}}
      const own=EB().fromBank(q,{lang:PB.lang,sol,figs});if(!own)throw Object.assign(new Error('no text'),{code:'no_text'});
      addOwnToPaper(own,subjectName((q.subjects||[])[0])||'');
      markAdded(`[data-add="${id}"]`);
      pbSay([BK.added(paper.items.length),own.origin.lang!==PB.lang?BK.noText:'',failed?BK.figFail:''].filter(Boolean).join(' '),'ok');
    }catch(e){if(btn){btn.disabled=false;btn.textContent=BK.insert;}pbSay(e.code==='no_text'?BK.noLang:bankErr(e),'bad');}
  }
  /* the members-only textbooks: only what the server returns for this member; a refusal names no book */
  async function paintBooksTab(){
    const body=$('pbBody');
    if(!token()){body.innerHTML=`<p class="note">${BK.booksLogin} <a class="btn" href="/#/login" target="_top">${T.loginBtn}</a></p>`;return;}
    body.innerHTML=`<p class="empty">${BK.loading}</p>`;
    let r;try{r=await bankApi().books();}catch(e){if(PB.tab==='books')body.innerHTML=`<p class="note">${esc(e.status===401?BK.booksLogin:e.status===403?BK.booksMember:BK.booksDown)}</p>`;return;}
    if(PB.tab!=='books')return;
    const books=(Array.isArray(r.books)?r.books:[]).filter(b=>/^[a-z][a-z0-9-]{0,31}$/.test(b?.id||'')&&b.kind!=='lectures'&&Number.isInteger(b.count));
    if(!books.some(b=>b.id===PB.book))PB.book=null;
    body.innerHTML=`<p class="note">${BK.booksNote}</p><div class="pb-books">${books.map(b=>`<button type="button" data-b="${esc(b.id)}" class="${PB.book===b.id?'on':''}"><b>${esc(String(b.title||b.id).slice(0,160))}</b><span>${esc(BK.count(b.count))}</span></button>`).join('')||`<p class="empty">${BK.empty}</p>`}</div><div id="pbBook"></div>`;
    body.querySelectorAll('[data-b]').forEach(b=>b.onclick=()=>{PB.book=b.dataset.b;PB.bookPage=1;PB.bookQ='';PB.sel=null;body.querySelectorAll('[data-b]').forEach(x=>x.classList.toggle('on',x===b));paintBook();});
    if(PB.book)paintBook();
  }
  function bookRow(book,ordinal){
    const k=book+':'+ordinal;
    if(!PB.rows.has(k))PB.rows.set(k,bankApi().bookQuestion(book,ordinal).then(r=>{if(r?.ordinal!==ordinal||r?.book?.id!==book)throw Object.assign(new Error('bad'),{code:'problem_bank_unavailable'});return r;}).catch(e=>{PB.rows.delete(k);throw e;}));
    return PB.rows.get(k);
  }
  async function paintBook(){
    const box=$('pbBook');if(!box)return;const book=PB.book,job=++PB.job;
    box.innerHTML=`<form class="pb-bq" id="pbBookForm"><input type="search" id="pbBookQ" maxlength="160" value="${esc(PB.bookQ)}" placeholder="${esc(BK.bookSearch)}" aria-label="${esc(BK.bookSearch)}"><button type="submit">${BK.go}</button></form>${splitHtml()}`;
    $('pbBookForm').onsubmit=e=>{e.preventDefault();PB.bookQ=$('pbBookQ').value.trim();PB.bookPage=1;PB.sel=null;paintBook();};
    $('pbPrev').disabled=$('pbNext').disabled=true;
    let r;try{r=await bankApi().bookItems(book,{page:PB.bookPage,q:PB.bookQ});}
    catch(e){if(job===PB.job&&$('pbList'))$('pbList').innerHTML=`<p class="${e.status===404?'empty':'bad'}">${esc(e.status===404?BK.empty:e.status===401?BK.booksLogin:e.status===403?BK.booksMember:BK.booksDown)}</p>`;return;}
    if(job!==PB.job)return;
    const items=(Array.isArray(r.items)?r.items:[]).filter(i=>Number.isInteger(i?.ordinal)),page=r.page||1,pages=r.pages||1;
    const inPaper=new Set(paper.items.map(x=>x.own?.origin).filter(o=>o?.kind==='textbook'&&o.book===book).map(o=>o.ordinal));
    $('pbList').innerHTML=items.length?items.map(i=>`<div class="pb-card${PB.sel===i.ordinal?' on':''}" data-o="${i.ordinal}"><button type="button" class="pb-open" data-open><b>${esc(String(i.number||i.label||'#'+i.ordinal).slice(0,100))}</b>
        <span class="pb-meta">${esc([i.label&&i.label!==i.number?i.label:'',i.chapter,i.has_korean?'한/EN':''].filter(Boolean).join(' · ').slice(0,240))}</span></button>
        <span class="acts"><button type="button" data-add="${book}:${i.ordinal}"${inPaper.has(i.ordinal)?' disabled':''}>${inPaper.has(i.ordinal)?BK.inserted:BK.insert}</button></span></div>`).join(''):`<p class="empty">${BK.empty}</p>`;
    $('pbList').querySelectorAll('.pb-card').forEach(el=>{const o=+el.dataset.o;el.querySelector('[data-open]').onclick=()=>bookPreview(book,o);el.querySelector('[data-add]').onclick=e=>insertBook(book,o,e.currentTarget);});
    $('pbPage').textContent=BK.page(page,pages);$('pbPrev').disabled=page<=1;$('pbNext').disabled=page>=pages;
    $('pbPrev').onclick=()=>{PB.bookPage=Math.max(1,page-1);PB.sel=null;paintBook();};$('pbNext').onclick=()=>{PB.bookPage=page+1;PB.sel=null;paintBook();};
  }
  const rowText=row=>{const v=PB.lang==='en'?(row.en?.text?row.en:row.ko):(row.ko?.text?row.ko:row.en);return v?.text?{text:v.text,language:v===row.en?'en':'ko'}:null;};
  async function bookPreview(book,ordinal){
    PB.sel=ordinal;document.querySelector('.pb-split')?.classList.add('show-detail');
    document.querySelectorAll('.pb-card').forEach(c=>c.classList.toggle('on',+c.dataset.o===ordinal));
    const box=$('pbDetail');if(!box)return;box.innerHTML=`<p class="empty">${BK.loading}</p>`;
    try{
      const row=await bookRow(book,ordinal);if(PB.sel!==ordinal||PB.book!==book)return;
      const v=rowText(row),added=paper.items.some(x=>x.own?.origin?.kind==='textbook'&&x.own.origin.book===book&&x.own.origin.ordinal===ordinal);
      box.innerHTML=`<div class="row pb-dhead"><button type="button" class="pb-back" data-back>← ${BK.back}</button><button type="button" class="primary" data-add="${book}:${ordinal}"${added?' disabled':''}>${added?BK.inserted:BK.insert}</button></div>
        <p class="pb-src"><b>${esc(String(row.book?.title||'').slice(0,160))} ${esc(String(row.number||'').slice(0,60))}</b> <span class="chk">${BK.members}</span></p>
        ${v?(v.language!==PB.lang?`<p class="note">${BK.noText}</p>`:'')+`<div class="pb-text">${textHtml(v.text)}</div>`:''}<div class="pb-figs" id="pbFigs"></div>`;
      box.querySelector('[data-back]').onclick=showList;
      box.querySelector('[data-add]').onclick=e=>insertBook(book,ordinal,e.currentTarget);
      typeset(box);
      for(const m of EB().textbookMedia(row,!!v))figData(m.url,'media').then(fig=>{if(PB.sel===ordinal&&$('pbFigs'))$('pbFigs').insertAdjacentHTML('beforeend',figTag(fig,m.label));}).catch(()=>{});
    }catch(e){if(PB.sel===ordinal)box.innerHTML=`<p class="bad">${esc(e.status===403?BK.booksMember:e.status===401?BK.booksLogin:BK.booksDown)}</p>`;}
  }
  async function insertBook(book,ordinal,btn){
    if(btn){btn.disabled=true;btn.textContent=BK.adding;}
    try{
      const row=await bookRow(book,ordinal),v=rowText(row);
      let failed=0;const figs=[];for(const m of EB().textbookMedia(row,!!v)){try{figs.push(await figData(m.url,'media'));}catch(e){failed++;}}
      const own=EB().fromTextbook(row,{lang:PB.lang,figs});if(!own)throw Object.assign(new Error('no text'),{code:'no_text'});
      addOwnToPaper(own,String(row.chapter||'').slice(0,40));
      markAdded(`[data-add="${book}:${ordinal}"]`);
      pbSay([BK.added(paper.items.length),v&&v.language!==PB.lang?BK.noText:'',failed?BK.figFail:''].filter(Boolean).join(' '),'ok');
    }catch(e){if(btn){btn.disabled=false;btn.textContent=BK.insert;}pbSay(e.code==='no_text'?BK.noLang:e.status===403?BK.booksMember:e.status===401?BK.booksLogin:BK.booksDown,'bad');}
  }
  /* the member's own problems in storage (the folder "문제", or drafts of the writer) */
  async function paintMineTab(){
    const body=$('pbBody');
    if(!token()){body.innerHTML=`<p class="note">${BK.mineLogin} <a class="btn" href="/#/login" target="_top">${T.loginBtn}</a></p>`;return;}
    body.innerHTML=`<div class="dlg-list"><p class="note">${T.loading}</p></div>`;
    let files;try{files=(await api('/api/workshop/storage?kind=problem')).files||[];}catch(e){body.innerHTML=`<p class="bad">${esc(storeErr(e))}</p>`;return;}
    if(PB.tab!=='mine')return;
    const list=body.querySelector('.dlg-list');
    list.innerHTML=files.length?files.map(f=>`<button type="button" class="dlg-file" data-id="${esc(f.id)}"><b>${esc(f.name)}</b><span>${esc(f.folder||'/')} · ${timeText(f.updated_at*1000)}</span></button>`).join(''):`<p class="empty">${BK.mineNone}</p>`;
    list.querySelectorAll('[data-id]').forEach(b=>b.onclick=async()=>{
      b.disabled=true;
      try{
        const d=await getDoc(b.dataset.id);
        let it=d?.format==='haslalab-problem'&&d.item?.own?cleanItem({...d.item,key:'own:x'}):null;
        if(!it&&d?.format==='haslalab-problem'&&d.draft&&typeof d.draft==='object'&&W()){const own=cleanOwn(W().toOwn(W().normalize(d.draft)));if(own)it={key:'own:x',pts:PB.pts,own};}
        if(!it)throw Object.assign(new Error('bad'),{code:'bad_file'});
        paper.items.push({...it,key:newKey()});save();if(state.tab==='paper')paintPaper();
        pbSay(BK.added(paper.items.length),'ok');
      }catch(e){pbSay(e.code==='bad_file'||e instanceof SyntaxError?X.badFile:storeErr(e),'bad');}
      finally{b.disabled=false;}
    });
  }

  /* ── 양식 (exam-template.js): templates made from a photo or a PDF page of an existing paper, kept in the member's
     storage (kind 'file' in the folder TP.folder) and on this device; the paper carries a copy of its template, so it
     prints the same wherever it is opened. The photo is measured here and read by the Worker
     (POST /api/workshop/paper-template-from-image); the teacher checks what was read before it is saved. ── */
  const TPL_LOCAL='hlTeachTemplates',TPL_FOLDERS=['시험지 양식','Test templates'];
  const tplState={list:null,loading:false};
  const localTemplates=()=>{try{const a=JSON.parse(localStorage.getItem(TPL_LOCAL)||'[]');return Array.isArray(a)?a.filter(x=>x&&typeof x.id==='string'&&/^[A-Za-z0-9:_-]{1,80}$/.test(x.id)&&x.template&&typeof x.template==='object').slice(0,30):[];}catch(e){return [];}};
  const saveLocalTemplate=(id,t)=>{const a=localTemplates().filter(x=>x.id!==id);a.unshift({id,name:t.name,template:t});try{localStorage.setItem(TPL_LOCAL,JSON.stringify(a.slice(0,30)));}catch(e){}};
  async function loadTemplates(){
    const local=localTemplates().map(x=>({id:x.id,name:String(x.name||x.template.name||'').slice(0,60)}));
    let cloud=[];
    if(token()){try{cloud=((await api('/api/workshop/storage?kind=file')).files||[]).filter(f=>TPL_FOLDERS.includes(f.folder)&&/\.json$/i.test(f.name||'')).map(f=>({id:String(f.id),name:String(f.name).replace(/\.json$/i,'').slice(0,60)}));}catch(e){}}
    const seen=new Set(cloud.map(x=>x.id));
    tplState.list=[...cloud,...local.filter(x=>!seen.has(x.id)&&(/^local:/.test(x.id)||!token()))];
    paintTemplateRow();
  }
  async function fetchTemplate(id){
    const l=localTemplates().find(x=>x.id===id);
    if(/^local:/.test(id)){if(!l)throw Object.assign(new Error('not found'),{code:'not_found'});return ET().clean(l.template);}
    try{const d=await getDoc(id);if(!ET().isTemplate(d))throw Object.assign(new Error('bad'),{code:'bad_file'});const t=ET().clean(d);saveLocalTemplate(id,t);return t;}
    catch(e){if(l&&e.code!=='bad_file')return ET().clean(l.template);throw e;}
  }
  function paintTemplateRow(){
    const row=$('tpRow');if(!row)return;
    if(!ET()){row.innerHTML='';return;}
    if(tplState.list===null&&!tplState.loading){tplState.loading=true;loadTemplates().finally(()=>{tplState.loading=false;});}
    const t=tplOf(paper),ref=tplRefOf(paper.templateRef),list=tplState.list||[];
    const cur=t?(ref&&list.some(x=>x.id===ref.id)?ref.id:'paper'):'';
    row.innerHTML=`<label class="tpsel">${TP.label}<select id="tpSel"><option value="">${TP.basic}</option>${cur==='paper'?`<option value="paper" selected>${esc(TP.current(t.name||ET().describe(t,lang)))}</option>`:''}${list.map(x=>`<option value="${esc(x.id)}"${x.id===cur?' selected':''}>${esc(x.name||x.id)}</option>`).join('')}</select></label>
      <span class="tpbtns"><button type="button" id="tpPhoto">${TP.photo}</button><button type="button" id="tpEdit">${t?TP.edit:TP.newOne}</button>${t?`<button type="button" id="tpPrev">${TP.preview}</button>`:''}</span>
      ${t?`<p class="note tpdesc">${esc(TP.using(ET().describe(t,lang)))}</p>`:''}`;
    $('tpSel').onchange=async e=>{
      const v=e.target.value;if(v==='paper')return;
      if(!v){paper.template=null;paper.templateRef=null;save();paintPaper();return;}
      try{const tt=await fetchTemplate(v);paper.template=tt;paper.templateRef={id:v,name:tt.name};save();paintPaper();}
      catch(err){const s=$('stStatus');if(s)s.innerHTML=`<span class="bad">${esc(err.code==='bad_file'?X.badFile:storeErr(err))}</span>`;paintTemplateRow();}
    };
    $('tpPhoto').onclick=()=>templateDialog({photo:true});
    $('tpEdit').onclick=()=>templateDialog({template:t||ET().blank(lang),ref:t?ref:null});
    if($('tpPrev'))$('tpPrev').onclick=()=>previewPaper();
  }
  /* the problems of the paper as the template renderer takes them (safe HTML, as the standard print makes them) */
  function tplItems(items){
    return items.map(x=>{const own=x.own,it=x.item,choices=own?(own.choices||[]).map(esc):it?.choices||[];
      return {qHtml:own?textHtml(own.q||'')+figHtml(own):it?it.qHtml:'',choices,pts:x.pts,mc:choices.length>0};});
  }
  const sampleItems=()=>TP.sampleQ.map((q,i)=>({qHtml:textHtml(q),choices:i===0?TP.sampleCh.map(esc):[],pts:i+3,mc:i===0}));
  const pageLabel=t=>t.footer.page==='dash'?'- 1 -':t.footer.page==='slash'?'1 / 1':t.footer.page==='plain'?'1':'';
  /* a sheet of the template on screen, scaled to the box: the same CSS as the print, scoped to the box */
  function paintSheet(box,t,p,items){
    const r=ET().render(t,p,items,lang),[w,h]=r.size,m=t.margins,pxW=w*96/25.4;
    box.innerHTML=`<style>${r.css('#'+box.id+' .tp-page')}</style><div class="tp-page" style="width:${w}mm;min-height:${h}mm;padding:${m.top}mm ${m.right}mm ${m.bottom}mm ${m.left}mm">${r.html}
      <div class="tp-pagefoot" style="bottom:${Math.max(2,m.bottom/2-3)}mm"><span>${esc(t.footer.text)}</span><span>${esc(pageLabel(t))}</span><span></span></div></div>`;
    typeset(box);
    const fit=()=>{const page=box.querySelector('.tp-page');if(!page)return;const s=Math.min(1,(box.clientWidth||pxW)/pxW);page.style.transform=`scale(${s})`;box.style.height=Math.ceil(page.offsetHeight*s)+'px';};
    fit();requestAnimationFrame(fit);
  }
  async function previewPaper(){
    const t=tplOf(paper);if(!t)return;
    const items=await Promise.all(paper.items.map(async p=>({...p,item:p.own?null:await itemOf(p.key)})));
    let dlg=$('tpView');if(!dlg){dlg=document.createElement('dialog');dlg.id='tpView';dlg.className='stdlg tpview';document.body.append(dlg);}
    dlg.innerHTML=`<div class="dlg-head"><h2>${TP.preview}</h2><button type="button" data-x aria-label="${X.close}">✕</button></div>
      <p class="note">${esc(TP.using(ET().describe(t,lang)))} · ${TP.printNote}</p><div class="tp-sheet" id="tpViewSheet"></div>
      <div class="row"><button type="button" class="primary" id="tpViewPrint"${items.length?'':' disabled'}>${T.print}</button><button type="button" data-x>${TP.close}</button></div>`;
    dlg.querySelectorAll('[data-x]').forEach(b=>b.onclick=()=>dlg.close());
    $('tpViewPrint').onclick=()=>{dlg.close();printPaper(items);};
    if(!dlg.open)dlg.showModal();
    paintSheet($('tpViewSheet'),t,paper,items.length?tplItems(items):sampleItems());
  }
  /* reading a page: an image (shrunk to IMG_SIDE) or a page of a PDF (pdf.js from cdnjs, as practice.js loads it) */
  const IMG_SIDE=1800,PDFJS='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
  let pdfjs=null;
  const loadPdfjs=()=>pdfjs||=new Promise((ok,fail)=>{if(window.pdfjsLib)return ok(window.pdfjsLib);const sc=document.createElement('script');sc.src=PDFJS+'pdf.min.js';
    sc.onload=()=>{if(!window.pdfjsLib){pdfjs=null;return fail(new Error('pdf'));}window.pdfjsLib.GlobalWorkerOptions.workerSrc=PDFJS+'pdf.worker.min.js';ok(window.pdfjsLib);};sc.onerror=()=>{pdfjs=null;fail(new Error('pdf'));};document.head.append(sc);});
  async function canvasOfImage(file){
    const viaImg=()=>new Promise((ok,no)=>{const fr=new FileReader();fr.onload=()=>{const im=new Image();im.onload=()=>ok(im);im.onerror=()=>no(new Error('read'));im.src=String(fr.result);};fr.onerror=()=>no(new Error('read'));fr.readAsDataURL(file);});
    const img=window.createImageBitmap?await createImageBitmap(file,{imageOrientation:'from-image'}).catch(viaImg):await viaImg();
    const w0=img.width||img.naturalWidth,h0=img.height||img.naturalHeight;if(!w0||!h0)throw new Error('read');
    const s=Math.min(1,IMG_SIDE/Math.max(w0,h0)),c=document.createElement('canvas');c.width=Math.round(w0*s);c.height=Math.round(h0*s);
    const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(img,0,0,c.width,c.height);return c;
  }
  async function canvasOfPdfPage(doc,n){
    const page=await doc.getPage(n),v0=page.getViewport({scale:1}),v=page.getViewport({scale:Math.min(4,IMG_SIDE/Math.max(v0.width,v0.height))});
    const c=document.createElement('canvas');c.width=Math.round(v.width);c.height=Math.round(v.height);
    const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);await page.render({canvasContext:g,viewport:v}).promise;return c;
  }
  function grayOf(c,side){
    const s=Math.min(1,side/Math.max(c.width,c.height)),w=Math.max(1,Math.round(c.width*s)),h=Math.max(1,Math.round(c.height*s));
    const k=document.createElement('canvas');k.width=w;k.height=h;const g=k.getContext('2d',{willReadFrequently:true});g.fillStyle='#fff';g.fillRect(0,0,w,h);g.drawImage(c,0,0,w,h);
    const d=g.getImageData(0,0,w,h).data,out=new Uint8Array(w*h);for(let i=0,j=0;j<out.length;i+=4,j++)out[j]=(d[i]*77+d[i+1]*150+d[i+2]*29)>>8;
    return {data:out,w,h};
  }
  function canvasJpeg(c){
    let s=Math.min(1,PHOTO_SIDE/Math.max(c.width,c.height)),q=0.86;
    for(let k=0;k<8;k++){const o=document.createElement('canvas');o.width=Math.max(1,Math.round(c.width*s));o.height=Math.max(1,Math.round(c.height*s));
      const g=o.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,o.width,o.height);g.drawImage(c,0,0,o.width,o.height);
      const out=o.toDataURL('image/jpeg',q);if(out.length*3/4<=PHOTO_BYTES)return out;if(q>0.6)q-=0.12;else s*=0.8;}
    throw Object.assign(new Error('read'),{code:'read'});
  }
  /* the template form: every field of exam-template.js, the uncertain groups marked until the teacher touches them */
  function tplFormHtml(t,unsure){
    const E=ET(),u=k=>unsure.has(k)?' unsure':'',mark=k=>unsure.has(k)?` <span class="tp-check">${TP.checkMark}</span>`:'';
    const sel=(p,v,opts)=>`<select data-p="${p}">${opts.map(([k,n])=>`<option value="${esc(k)}"${String(v)===String(k)?' selected':''}>${esc(n)}</option>`).join('')}</select>`;
    const inp=(p,v,extra='')=>`<input data-p="${p}" value="${esc(v)}"${extra}>`;
    const ck=(p,v,n)=>`<label class="ck"><input type="checkbox" data-p="${p}"${v?' checked':''}>${esc(n)}</label>`;
    const F=E.FIELD_NAMES[ko?'ko':'en'];
    return `<label class="wide">${TP.name}${inp('name',t.name,` maxlength="60" placeholder="${esc(TP.namePh)}"`)}</label>
      <fieldset class="tpf${u('paper')}" data-g="paper"><legend>${TP.paper}${mark('paper')}</legend>${sel('paper',t.paper,Object.keys(E.PAPERS).map(k=>[k,k+' ('+E.PAPERS[k].join('×')+' mm)']))}${sel('orientation',t.orientation,[['portrait',TP.portrait],['landscape',TP.landscape]])}</fieldset>
      <fieldset class="tpf${u('margins')}" data-g="margins"><legend>${TP.margins}${mark('margins')}</legend><span class="tp4">${['top','right','bottom','left'].map(k=>`<label>${TP[k]}${inp('margins.'+k,t.margins[k],' inputmode="decimal"')}</label>`).join('')}</span></fieldset>
      <fieldset class="tpf${u('columns')}" data-g="columns"><legend>${TP.columns}${mark('columns')}</legend>${sel('columns',t.columns,[[1,TP.one],[2,TP.two]])}${ck('rule',t.rule,TP.rule)}</fieldset>
      <fieldset class="tpf wide${u('header')}" data-g="header"><legend>${TP.header}${mark('header')}</legend>${sel('header.style',t.header.style,E.HEADER_STYLES.map(k=>[k,TP.hstyle[k]]))}
        <label>${TP.school}${inp('header.school',t.header.school,' maxlength="80"')}</label><label>${TP.title}${inp('header.title',t.header.title,' maxlength="120"')}</label><label>${TP.subtitle}${inp('header.subtitle',t.header.subtitle,' maxlength="120"')}</label>
        <span class="tp-fieldset" role="group" aria-label="${esc(TP.fields)}"><b>${TP.fields}</b>${E.FIELDS.map(f=>`<label class="ck"><input type="checkbox" data-field="${f}"${t.header.fields.includes(f)?' checked':''}>${esc(F[f])}</label>`).join('')}</span>
        ${ck('header.time',t.header.time,TP.time)}${ck('header.total',t.header.total,TP.total)}</fieldset>
      <fieldset class="tpf${u('numbering')}" data-g="numbering"><legend>${TP.numbering}${mark('numbering')}</legend>${sel('numbering',t.numbering,E.NUMBERING.map(k=>[k,E.numberLabel(k,1)]))}</fieldset>
      <fieldset class="tpf${u('points')}" data-g="points"><legend>${TP.points}${mark('points')}</legend>${sel('points.wrap',t.points.wrap,E.POINT_WRAPS.map(k=>[k,TP.wrap[k]]))}${sel('points.unit',t.points.unit,E.POINT_UNITS.map(k=>[k,k]))}${sel('points.place',t.points.place,[['after',TP.place.after],['end',TP.place.end]])}</fieldset>
      <fieldset class="tpf${u('choices')}" data-g="choices"><legend>${TP.choices}${mark('choices')}</legend>${sel('choices',t.choices,E.CHOICES.map(k=>[k,[0,1,2].map(i=>E.choiceMark(k,i)).join(' ')]))}</fieldset>
      <fieldset class="tpf${u('space')}" data-g="space"><legend>${TP.space}${mark('space')}</legend>${sel('space',t.space,E.SPACES.map(k=>[k,TP.spaces[k]]))}<label>${TP.spaceMm}${inp('spaceMm',t.spaceMm,' inputmode="decimal"')}</label></fieldset>
      <fieldset class="tpf${u('footer')}" data-g="footer"><legend>${TP.footer}${mark('footer')}</legend>${sel('footer.page',t.footer.page,E.PAGE_NUMBERS.map(k=>[k,TP.pages[k]]))}<label>${TP.footText}${inp('footer.text',t.footer.text,' maxlength="120"')}</label></fieldset>
      <fieldset class="tpf" data-g="font"><legend>${TP.font}</legend>${sel('font',t.font,[['sans',TP.fonts.sans],['serif',TP.fonts.serif]])}<label>${TP.size}${inp('size',t.size,' inputmode="decimal"')}</label></fieldset>`;
  }
  function tplFromForm(form,base){
    const t=JSON.parse(JSON.stringify(base));
    form.querySelectorAll('[data-p]').forEach(el=>{const path=el.dataset.p.split('.');let o=t;for(const k of path.slice(0,-1))o=o[k]=o[k]&&typeof o[k]==='object'?o[k]:{};
      const k=path.at(-1);o[k]=el.type==='checkbox'?el.checked:/^(columns|size|spaceMm)$/.test(k)||path[0]==='margins'?Number(el.value):el.value;});
    t.header.fields=[...form.querySelectorAll('[data-field]')].filter(x=>x.checked).map(x=>x.dataset.field);
    return ET().clean(t);
  }
  async function templateDialog({photo=false,template=null,ref=null}={}){
    if(!ET())return;
    let dlg=$('tpDlg');if(!dlg){dlg=document.createElement('dialog');dlg.id='tpDlg';dlg.className='stdlg tpdlg';document.body.append(dlg);}
    const st={t:ET().clean(template||ET().blank(lang)),unsure:new Set(),ref:ref||null,pdf:null,job:0};
    if(!st.t.name&&ref)st.t.name=ref.name;
    dlg.innerHTML=`<div class="dlg-head"><h2>${photo?TP.dlgPhoto:TP.dlgEdit}</h2><button type="button" data-x aria-label="${X.close}">✕</button></div>
      ${photo?`<section class="tp-in"><p class="note">${TP.how}</p><div class="row"><label class="btnlike primary" id="tpFileL"><input type="file" id="tpFile" accept="image/*,application/pdf,.pdf" hidden>${TP.pickFile}</label>
        <label class="btnlike"><input type="file" id="tpCam" accept="image/*" capture="environment" hidden>${TP.camera}</label>
        <label class="tp-pdfpage" id="tpPdfL" hidden>${TP.pdfPage} <select id="tpPdfPage"></select></label></div>${token()?'':`<p class="note">${TP.aiLogin}</p>`}<img id="tpThumb" class="tp-thumb" alt="" hidden></section>`:''}
      <p class="note" id="tpMsg" role="status" aria-live="polite"></p>
      <div class="tp-grid"><form id="tpForm" class="tp-form" novalidate></form><div class="tp-prev"><div class="tp-sheet" id="tpSheet"></div></div></div>
      <div class="row tp-acts"><button type="button" class="primary" id="tpSave">${TP.save}</button><button type="button" id="tpUse">${TP.useOnly}</button><button type="button" data-x>${TP.close}</button></div>`;
    const say=(t,cls)=>{const m=$('tpMsg');m.className='note '+(cls||'');m.textContent=t||'';};
    const form=$('tpForm');
    const paintForm=()=>{form.innerHTML=tplFormHtml(st.t,st.unsure);};
    const paintPrev=()=>paintSheet($('tpSheet'),st.t,{title:'',school:'',info:'',minutes:'50',note:''},sampleItems());
    form.oninput=form.onchange=e=>{const g=e.target.closest('[data-g]');if(g&&st.unsure.delete(g.dataset.g)){g.classList.remove('unsure');g.querySelector('.tp-check')?.remove();}
      st.t=tplFromForm(form,st.t);paintPrev();};
    form.onsubmit=e=>e.preventDefault();
    dlg.querySelectorAll('[data-x]').forEach(b=>b.onclick=()=>dlg.close());
    paintForm();if(!dlg.open)dlg.showModal();paintPrev();
    if(photo){
      const analyse=async c=>{
        const job=++st.job,th=$('tpThumb');th.src=c.toDataURL('image/jpeg',0.6);th.hidden=false;
        const g=grayOf(c,1000),local=ET().analyze(g.data,g.w,g.h);
        let read=null,note=TP.measured;
        if(token()){
          say(TP.reading);
          try{const r=await api('/api/workshop/paper-template-from-image','POST',{image:canvasJpeg(c),lang});
            read=ET().fromRead({...(r.template||{}),unsure:r.unsure||[]});note=TP.aiDone+(Number.isFinite(r.left)?' '+IM.left(r.left):'');}
          catch(e){note=TP.aiSkip+' ('+(TP.err[e.code]||(e.status===404?TP.err.not_found:TP.err.photo_failed))+')';}
        }else note=TP.measured+' '+TP.aiLogin;
        if(job!==st.job||!dlg.open)return;
        const m=ET().merge(local,read,{...ET().blank(lang),name:st.t.name});
        st.t=m.template;st.unsure=new Set(m.unsure);
        if(!st.t.name)st.t.name=(st.t.header.school||st.t.header.title||'').slice(0,60);
        paintForm();paintPrev();say(note+' '+(st.unsure.size?TP.unsure:TP.sure),st.unsure.size?'warn':'ok');
      };
      const usePdfPage=async n=>{say(TP.reading);try{await analyse(await canvasOfPdfPage(st.pdf,n));}catch(e){say(TP.err.pdf,'bad');}};
      const onFile=async f=>{
        if(!f)return;
        if(f.type==='application/pdf'||/\.pdf$/i.test(f.name||'')){
          say(TP.reading);
          try{const lib=await loadPdfjs();st.pdf=await lib.getDocument({data:new Uint8Array(await f.arrayBuffer()),isEvalSupported:false}).promise;}catch(e){say(TP.err.pdf,'bad');return;}
          const n=Math.min(st.pdf.numPages||1,50);$('tpPdfPage').innerHTML=Array.from({length:n},(_,i)=>`<option value="${i+1}">${i+1}</option>`).join('');$('tpPdfL').hidden=n<2;
          await usePdfPage(1);
        }else if(/^image\//.test(f.type||'')){
          st.pdf=null;$('tpPdfL').hidden=true;say(TP.reading);
          try{await analyse(await canvasOfImage(f));}catch(e){say(TP.err.read,'bad');}
        }else say(TP.err.bad_image,'bad');
      };
      for(const id of ['tpFile','tpCam'])$(id).onchange=e=>{const f=e.target.files&&e.target.files[0];e.target.value='';onFile(f);};
      $('tpPdfPage').onchange=e=>{if(st.pdf)usePdfPage(+e.target.value||1);};
    }
    $('tpUse').onclick=()=>{paper.template=tplFromForm(form,st.t);paper.templateRef=null;save();dlg.close();paintPaper();};
    $('tpSave').onclick=async()=>{
      const t=tplFromForm(form,st.t);if(!t.name)t.name=(t.header.school||t.header.title||TP.folder).slice(0,60);
      const btn=$('tpSave');btn.disabled=true;
      let id;
      try{
        if(token()){
          const f=await putDoc({id:st.ref?.id&&!/^local:/.test(st.ref.id)?st.ref.id:null,name:safeName(t.name),folder:TP.folder,kind:'file',data:t});
          id=String(f.id);saveLocalTemplate(id,t);say(TP.saved((f.folder?f.folder+'/':'')+f.name),'ok');
        }else{id=st.ref?.id&&/^local:/.test(st.ref.id)?st.ref.id:'local:'+Date.now().toString(36);saveLocalTemplate(id,t);say(TP.savedLocal,'ok');}
      }catch(e){say(storeErr(e),'bad');btn.disabled=false;return;}
      paper.template=t;paper.templateRef={id,name:t.name};save();tplState.list=null;
      setTimeout(()=>{dlg.close();paintPaper();},token()?600:900);
    };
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
    const out=$('paperPrint'),pt=n=>`${n}${ko?'점':' pts'}`,t=tplOf(paper);
    const qHtml=x=>x.own?textHtml(x.own.q||'')+figHtml(x.own):x.item?x.item.qHtml:'';
    const chs=x=>{const list=x.own?(x.own.choices||[]).map(esc):x.item?.choices||[],mark=x.own?'①②③④⑤':x.item?.mark||'①②③④⑤';
      return list.length?`<div class="pp-ch">${list.map((c,n)=>`<span>${mark[n]}${mark==='ABCDE'?'.':''} ${c}</span>`).join('')}</div>`:'';};
    const ans=x=>x.own?(x.own.choices?.length?'①②③④⑤'[x.own.correct]+' '+esc(x.own.choices[x.own.correct]):esc(x.own.answer+(x.own.unit?' '+x.own.unit:''))):x.item?esc(x.item.answer):'';
    const sol=x=>x.own?(x.own.sol||'')+(x.own.rubric?.length?'\n\n'+x.own.rubric.map(r=>`${r.desc} (${pt(r.pts)})`).join('\n'):''):x.item?.sol||'';
    const total=items.reduce((a,x)=>a+(+x.pts||0),0);
    /* the sources to name: the practice exams', and those of problems from the problem bank and the textbooks */
    const srcs=[...new Set([...items.filter(x=>x.item&&x.item.by).map(x=>x.item.src),...items.filter(x=>x.own?.origin&&x.own.source?.text).map(x=>x.own.source.text)])];
    const keyHtml=paper.key?`<div class="pp-key"><h2>${esc(paper.title||T.paper)} · ${T.keyTitle}</h2><table>${items.map((x,i)=>`<tr><td style="width:3em">${t?esc(ET().numberLabel(t.numbering,i+1)):i+1}</td><td>${ans(x)}</td>${paper.sol?`<td>${textHtml(sol(x))}</td>`:''}</tr>`).join('')}</table>
        ${srcs.length?`<p class="pp-src">${T.src}: ${srcs.map(esc).join(', ')}</p>`:''}</div>`:'';
    const bpHtml=paper.bp?`<div class="pp-bp"><h2>${esc(paper.title||T.paper)} · ${T.bp.title}</h2>${blueprintHtml(items)}</div>`:'';
    let style=$('tpPrintStyle');
    if(t){
      /* a template: its own page size, margins, header, columns, notation and footer (exam-template.js render) */
      const r=ET().render(t,paper,tplItems(items),lang,{keyHtml:keyHtml||(srcs.length?`<p class="pp-src">${T.src}: ${srcs.map(esc).join(', ')}</p>`:''),bpHtml});
      out.className='tpl';out.innerHTML=r.html;
      if(!style){style=document.createElement('style');style.id='tpPrintStyle';document.head.append(style);}
      style.textContent='@media print{'+r.pageCss+'\n'+r.css('#paperPrint.tpl')+'}';
    }else{
      out.className='';if(style)style.textContent='';
      out.innerHTML=`<div class="pp-head"><div class="pp-sub"><span>${esc(paper.school)}</span><span>${esc(paper.info)}</span></div>
        <div class="pp-title">${esc(paper.title||T.paper)}</div>
        <div class="pp-sub"><span>${paper.minutes?esc(paper.minutes)+(ko?'분':' min'):''}</span><span>${T.total} ${pt(total)}</span></div>
        <div class="pp-id"><b>${T.number}</b><span></span><b>${T.name}</b><span></span></div></div>
      ${paper.note?`<div class="pp-note">${esc(paper.note)}</div>`:''}
      <div class="pp-body${paper.two?' two':''}">${items.map((x,i)=>`<div class="pp-q"><p><span class="no">${i+1}.</span> <span class="pts">[${pt(x.pts)}]</span></p>${qHtml(x)}${chs(x)}${paper.space&&!(x.own?.choices?.length||x.item?.choices?.length)?'<div class="pp-space"></div>':''}</div>`).join('')}</div>
      ${keyHtml||(srcs.length?`<p class="pp-src">${T.src}: ${srcs.map(esc).join(', ')}</p>`:'')}${bpHtml}`;
    }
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
