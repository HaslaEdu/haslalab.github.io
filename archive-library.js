/* Native archive reader. Canonical data stays in the existing problem-bank service. */
const PREFIX='/api/problem-bank';
const QID=/^q_[a-f0-9]{64}$/,SID=/^src_[a-f0-9]{64}$/;
const DISCIPLINES={physics:'phys',astronomy:'astro',mathematics:'math',chemistry:'chem',biology:'bio',earth_science:'earth',informatics:'info'};
const CATEGORIES={contest:'contests',book:'books',course:'schools'};
// Reuse only this tab's bounded read results. A changed identity invalidates
// every entry; solutions, feedback, raw assets and PDFs never enter this cache.
const ARCHIVE_READS=new WeakMap(),ARCHIVE_VIEWS=new WeakMap(),READ_LIMIT=80;
function archiveReadSession(win,identity){
  let session=ARCHIVE_READS.get(win);
  if(!session||session.identity!==identity){
    if(session)for(const entry of session.entries.values())entry.controller?.abort();
    session={identity,entries:new Map()};ARCHIVE_READS.set(win,session);
  }return session;
}
const TOPICS={classical_mechanics:['고전역학','Classical mechanics'],electromagnetism:['전자기학','Electromagnetism'],thermodynamics:['열역학','Thermodynamics'],statistical_mechanics:['통계역학','Statistical mechanics'],optics:['광학','Optics'],oscillations_waves:['진동·파동','Oscillations and waves'],quantum_mechanics:['양자역학','Quantum mechanics'],relativity:['상대론','Relativity'],special_relativity:['특수상대론','Special relativity'],general_relativity:['일반상대론','General relativity'],mathematical_methods:['수리물리','Mathematical methods'],astronomy_astrophysics:['천문·천체물리','Astronomy / astrophysics'],mathematics:['수학','Mathematics'],chemistry:['화학','Chemistry'],biology:['생물학','Biology'],earth_science:['지구과학','Earth science'],informatics:['정보과학','Informatics'],mixed:['종합','Mixed']};
const WORDS={
  ko:{sources:'자료 목록',findSource:'자료 이름 찾기',allSources:'전체 자료',search:'검색',query:'문장·수식·문항 번호',topic:'분야',allTopics:'전체 분야',stars:'난이도',allStars:'전체 난이도',provisional:'잠정',problems:'문제',empty:'조건에 맞는 문제가 없습니다.',emptySources:'등록된 자료가 없습니다.',loading:'불러오는 중…',retry:'다시 불러오기',error:'자료를 불러오지 못했습니다. 잠시 후 다시 시도하세요.',notFound:'이 분류에 해당하는 자료를 찾지 못했습니다.',list:'문제 목록',first:'처음',next:'다음',back:'← 문제 목록',statement:'문제',solutions:'풀이 보기',hideSolutions:'풀이 닫기',noSolutions:'저장된 풀이가 아직 없습니다.',sourceSolution:'원문 풀이',draft:'보완 풀이 초안',pending:'검토 대기',sourceIssue:'원문 확인 사항 있음',recommendations:'추천 문제',contexts:'참조 문제',referenceFigures:'참고 그림',rawFigures:'원문 캡처',given:'문제 그림',pages:'원문 쪽수',pdf:'원본 PDF',source:'자료',limited:'검색 결과 일부입니다. 자료나 분야로 범위를 좁혀 주세요.',photo:'사진으로 찾기',ocr:'사진 인식·검색',ocrNote:'로그인 회원 · 하루 10장',image:'문제 사진',badImage:'PNG·JPEG·WebP 이미지(최대 8MB)를 선택하세요.',recognized:'인식된 문장·수식',resubmit:'수정한 텍스트로 다시 검색',noOcr:'OCR을 다시 호출하지 않습니다.',candidates:'후보 문제입니다. 원문의 수식과 수치를 확인하세요.',feedback:'난이도 평가',feedbackNote:'사용자가 직접 남기는 풀이 기록입니다.',noFeedback:'아직 사용자 평가가 없습니다.',rate:'별점 선택',outcome:'풀이 상태',minutes:'풀이 시간(분, 선택)',not_attempted:'아직 풀지 않음',solved:'풀었음',partial:'일부 해결',unsolved:'해결하지 못함',save:'평가 저장',saved:'평가를 저장했습니다.',login:'로그인하고 평가 남기기',invalidFeedback:'별점과 풀이 시간을 확인하세요.',auth:'로그인 상태를 확인한 뒤 다시 시도하세요.',badQuery:'검색어는 600자 이내로 입력하세요.',noLanguage:'선택한 언어의 본문이 없습니다.',competition:'대회',year:'연도',type:'구분',all:'전체',theory:'이론',experiment:'실험',reset:'초기화'},
  en:{problem:'Problem',sources:'Sources',findSource:'Find a source',allSources:'All sources',search:'Search',query:'Text, formula or problem number',topic:'Topic',allTopics:'All topics',stars:'Difficulty',allStars:'All difficulties',provisional:'Provisional',problems:'Problems',empty:'No problems match these filters.',emptySources:'No sources are registered.',loading:'Loading…',retry:'Try again',error:'Could not load the material. Please try again later.',notFound:'This material is not available in this category.',list:'Problem list',first:'First',next:'Next',back:'← Problem list',statement:'Statement',solutions:'Show solutions',hideSolutions:'Hide solutions',noSolutions:'No solution is stored yet.',sourceSolution:'Source solution',draft:'Supplementary solution draft',pending:'Review pending',sourceIssue:'Source issues recorded',recommendations:'Recommended problems',contexts:'Referenced problems',referenceFigures:'Reference figures',rawFigures:'Source captures',given:'Problem figure',pages:'Source pages',pdf:'Original PDF',source:'Source',limited:'Showing part of the results. Narrow the source or topic.',photo:'Find from photo',ocr:'Read photo and search',ocrNote:'Signed-in members · 10 photos a day',image:'Question photo',badImage:'Choose a PNG, JPEG or WebP image up to 8MB.',recognized:'Recognized text and equations',resubmit:'Search corrected text',noOcr:'This does not call OCR again.',candidates:'Candidate problems. Check the original formulas and numbers.',feedback:'Rate difficulty',feedbackNote:'These are self-reported solving records.',noFeedback:'No user ratings yet.',rate:'Choose a rating',outcome:'Solving outcome',minutes:'Time spent (minutes, optional)',not_attempted:'Not attempted',solved:'Solved',partial:'Partly solved',unsolved:'Unsolved',save:'Save rating',saved:'Rating saved.',login:'Sign in to leave a rating',invalidFeedback:'Check the rating and solving time.',auth:'Check your sign-in status and try again.',badQuery:'Enter a search query up to 600 characters.',noLanguage:'No statement in the selected language.',competition:'Competition',year:'Year',type:'Type',all:'All',theory:'Theory',experiment:'Experiment',reset:'Reset'}
};
Object.assign(WORDS.ko,{books:'교재',schools:'학교',allSchools:'학교 목록',schoolPapers:'강좌·문제지',officialMaterials:'공식 공개자료',officialLinks:'공식 자료 링크',noDigitalPapers:'현재 이 과목에 등록된 웹 문제는 없습니다.',otherMaterials:'기타 자료',unclassified:'학교 분류 미지정',noCover:'표지 이미지 없음',membersOnly:'회원 전용',membersPrompt:'회원 전용 교재',membersPromptNote:'로그인하면 회원 전용 교재의 문제, 번역과 풀이를 볼 수 있습니다.',membersLogin:'로그인',searchAllSchools:'검색은 이 과목의 모든 학교 자료에서 진행됩니다.'});
Object.assign(WORDS.en,{books:'Books',schools:'Schools',allSchools:'All schools',schoolPapers:'Courses and papers',officialMaterials:'Official open materials',officialLinks:'Official material links',noDigitalPapers:'No digital problems are currently registered for this discipline.',otherMaterials:'Other materials',unclassified:'Institution not assigned',noCover:'Cover image unavailable',membersOnly:'Members only',membersPrompt:'Members-only textbooks',membersPromptNote:'Sign in to read the problems, translations and solutions in the members-only textbooks.',membersLogin:'Sign in',searchAllSchools:'Search covers all school materials in this discipline.'});
WORDS.ko.titlePage='표제지';WORDS.en.titlePage='Title page';
WORDS.ko.searchProblems='자료·문항 검색';WORDS.en.searchProblems='Search materials and problems';
Object.assign(WORDS.ko,{edition:'판본',originalLanguage:'원문',imageType:'이미지',cover:'표지',materials:'수록 자료',materialType:'구분',officialLinksCount:'공식 링크',notDigitized:'미수록'});
Object.assign(WORDS.en,{edition:'Edition',originalLanguage:'Original',imageType:'Image',cover:'Cover',materials:'Papers',materialType:'Type',officialLinksCount:'Official links',notDigitized:'Not stored'});
WORDS.ko.chapters='강의 장';
WORDS.en.chapters='Chapters';
Object.assign(WORDS.ko,{contents:'목차',chapter:'장·구분',chooseChapter:'목차에서 장·구분을 선택하세요.',unchaptered:'문제 목록',perPage:'페이지당 20문제',number:'번호',problemTitle:'문제',chapterContents:'장·구분별 문제',backContents:'목차',allChapters:'모든 장에서 검색',page:'페이지',previous:'이전',problem:'문제'});
Object.assign(WORDS.en,{contents:'Contents',chapter:'Chapter / section',chooseChapter:'Choose a chapter or section.',unchaptered:'Problems',perPage:'20 problems per page',number:'No.',problemTitle:'Problem',chapterContents:'Chapters and sections',backContents:'Contents',allChapters:'Search all chapters',page:'Page',previous:'Previous'});
Object.assign(WORDS.ko,{hideContents:'목차 접기',showContents:'목차 펼치기',textSearch:'텍스트 검색',photoSearch:'사진 · OCR',searchBook:'이 교재 전체',searchPaper:'이 자료 전체',searchPart:'선택한 장·구분',searchScope:'검색 범위',ocrRestricted:'사진 검색은 로그인하면 쓸 수 있습니다.',ocrChecking:'사진 검색 권한을 확인하고 있습니다.',choosePartNote:'왼쪽 목차에서 장·구분을 선택하면 문제 목록을 불러옵니다.',filters:'상세 조건',sourceClassification:'자료 분류'});
Object.assign(WORDS.en,{hideContents:'Collapse contents',showContents:'Expand contents',textSearch:'Text search',photoSearch:'Photo / OCR',searchBook:'This entire book',searchPaper:'This entire paper',searchPart:'Selected chapter / section',searchScope:'Search scope',ocrRestricted:'Sign in to search by photo.',ocrChecking:'Checking photo-search permissions.',choosePartNote:'Choose a chapter or section from the contents to load its problem list.',filters:'Filters',sourceClassification:'Source classification'});
Object.assign(WORDS.ko,{author:'저자',access:'접근 상태',officialOnline:'공식 온라인판',officialProblems:'공식 문제자료',digitizationPending:'웹문항 준비 중',textbook:'교재',handouts:'문제 자료',lectures:'강의 교재',externalMaterial:'공식 외부 자료'});
Object.assign(WORDS.en,{author:'Author',access:'Availability',officialOnline:'Official online edition',officialProblems:'Official problem material',digitizationPending:'Digital problems pending',textbook:'Textbook',handouts:'Problem material',lectures:'Lecture text',externalMaterial:'Official external material'});
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const sourceTitle=s=>s?.title||s?.published_title_en||s?.published_title_ko||s?.id||'';
const titleOf=(q,lang)=>q?.[lang==='ko'?'title_ko':'title_en']||q?.[lang==='ko'?'title_en':'title_ko']||'';
const fail=code=>Object.assign(new Error(code),{code});
function snippet(value){
  const text=String(value||'').split(/\n\s*\n/)[0].replace(/\$\$/g,'$').replace(/\\\[/g,'\\(').replace(/\\\]/g,'\\)').replace(/\s+/g,' ').slice(0,300);
  let cut=text.length;const dollars=[...text.matchAll(/(?<!\\)\$/g)];if(dollars.length%2)cut=Math.min(cut,dollars.at(-1).index);
  const opens=[];for(const m of text.matchAll(/(?<!\\)\\[()]/g)){if(m[0]==='\\(')opens.push(m.index);else opens.pop();}if(opens.length)cut=Math.min(cut,opens[0]);return text.slice(0,cut).trim();
}

// Escape prose before adding the small set of supported structural elements.
// Protect complete TeX spans before splitting paragraphs, including multiline aligned equations.
export function archiveProse(value){
  const blocks=[],maths=[];
  const protectedText=String(value??'').replace(/```[^\n]*\n([\s\S]*?)```/g,(_,code)=>`\uE002${blocks.push(code)-1}\uE003`).replace(/\$\$[\s\S]*?\$\$|\\\[[\s\S]*?\\\]|\\\([\s\S]*?\\\)|\$(?:\\.|[^$\n])*\$/g,m=>`\uE000${maths.push(m)-1}\uE001`);
  const restore=s=>esc(s).replace(/\uE000(\d+)\uE001/g,(_,i)=>esc(maths[+i]||''));
  const lines=protectedText.split('\n');let html='',paragraph=[];
  const flush=()=>{if(paragraph.length){html+='<p>'+restore(paragraph.join('\n'))+'</p>';paragraph=[];}};
  for(let i=0;i<lines.length;i++){
    const line=lines[i],block=line.trim().match(/^\uE002(\d+)\uE003$/);
    if(block){flush();html+='<pre><code>'+esc(blocks[+block[1]]||'')+'</code></pre>';}
    else if(line.trim().startsWith('|')&&i+1<lines.length&&/^\s*\|?\s*:?-{3,}/.test(lines[i+1])){
      flush();const split=s=>s.trim().replace(/^\||\|$/g,'').split('|').map(x=>restore(x.trim()));
      html+='<div class="al-table"><table><thead><tr>'+split(line).map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>';i++;
      while(i+1<lines.length&&lines[i+1].trim().startsWith('|')){i++;html+='<tr>'+split(lines[i]).map(x=>'<td>'+x+'</td>').join('')+'</tr>';}
      html+='</tbody></table></div>';
    }else if(/^#{1,4}\s/.test(line)){flush();const level=Math.min(5,line.match(/^#+/)[0].length+2);html+=`<h${level}>${restore(line.replace(/^#+\s*/,''))}</h${level}>`;}
    else if(!line.trim())flush();else paragraph.push(line);
  }flush();return html;
}

export function mountArchiveLibrary(container,options={}){
  if(!container?.ownerDocument)throw new TypeError('Archive container required');
  const doc=container.ownerDocument,win=doc.defaultView||window;
  let config={kind:'book',collection:'physics',lang:'ko',theme:'light',apiOrigin:'https://haslalab-problem-bank.haslalab.workers.dev',params:new URLSearchParams(),...options};
  let disposed=false,epoch=0,panelRequest=0,bootstrapRequest=0,readerRequest=0,identifyRequest=0,activeQuestion=null,identifyBusy=false,mathLayoutFrame=0,sources=[],status={},statusChecked=false,contents=null,urls=new Set(),controllers=new Set(),metadataControllers=new Set();
  let token=String(config.getToken?.()||''),params=cleanParams(config.params),candidateItems=null;
  const privateBookToken=token;
  const root=doc.createElement('section');root.className='al';container.replaceChildren(root);
  const $=selector=>root.querySelector(selector),tr=key=>WORDS[config.lang==='en'?'en':'ko'][key]||key;
  const current=e=>!disposed&&e===epoch&&String(config.getToken?.()||'')===token;
  const isAbort=e=>e?.name==='AbortError';
  function sourceMedia(id=params.get('source')){return config.kind==='book'?config.bookMedia?.[id]||{}:{};}
  function isFlat(id=params.get('source')){return config.kind==='book'&&sourceMedia(id).browse_mode==='flat';}
  function viewState(id=params.get('source')||contents?.source_id){
    let states=ARCHIVE_VIEWS.get(win);if(!states){states=new Map();ARCHIVE_VIEWS.set(win,states);}
    const key=[config.kind,config.collection,id||''].join('|');if(!states.has(key)){if(states.size>=200)states.delete(states.keys().next().value);states.set(key,{tocOpen:win.innerWidth>760,searchMode:'text',searchScope:null});}return states.get(key);
  }
  function selectedSearchScope(){return params.has('chapter')?(viewState().searchScope||'chapter'):'book';}
  function cleanParams(input){
    const p=new URLSearchParams(input||''),out=new URLSearchParams();
    for(const [key,value]of p){
      if(key==='source'&&SID.test(value)||key==='problem'&&QID.test(value)||key==='stars'&&/^[1-5]$/.test(value)||key==='topic'&&Object.hasOwn(TOPICS,value)||key==='competition'&&/^[a-z0-9_-]{1,80}$/.test(value)||key==='year'&&/^\d{4}$/.test(value)||key==='type'&&['theory','experiment'].includes(value))out.set(key,value);
      if(key==='q'&&value.length<=600&&!value.includes('\0')||key==='cursor'&&value.length<=2800&&!/[\x00-\x1f]/.test(value))out.set(key,value);
      if(key==='view'&&value==='web'&&config.kind==='contest')out.set(key,value);
      if(key==='school'&&config.kind==='course'&&/^[a-z][a-z0-9-]{0,63}$/.test(value))out.set(key,value);
      if(key==='chapter'&&value.length<=240&&!/[\x00-\x1f\x7f]/.test(value))out.set(key,value);
    }if(!out.has('source'))out.delete('chapter');return out;
  }
  function scope(p=new URLSearchParams()){
    p.set('kind',config.kind);p.set('collection',config.collection);p.set('lang',config.lang==='en'?'en':'ko');return p;
  }
  function scopedPath(path,query,unscoped=false){const u=new URL(path,config.apiOrigin);if(u.origin!==new URL(config.apiOrigin).origin)throw fail('invalid_api_path');if(query)for(const [k,v]of query)u.searchParams.set(k,v);if(!unscoped)scope(u.searchParams);return u.pathname+u.search;}
  async function api(path,{method='GET',body,unscoped=false}={}){
    const origin=new URL(config.apiOrigin).origin,u=new URL(scopedPath(path,null,unscoped),origin);
    if(u.origin!==origin||!u.pathname.startsWith(PREFIX+'/')||!['GET','POST'].includes(method)||method==='POST'&&!/^\/api\/problem-bank\/(identify|questions\/q_[a-f0-9]{64}\/feedback)$/.test(u.pathname))throw fail('invalid_api_path');
    const e=epoch,session=archiveReadSession(win,token),metadata=/\/(?:sources|status)$/.test(u.pathname)||/^\/api\/problem-bank\/sources\/src_[a-f0-9]{64}\/contents$/.test(u.pathname);
    const detail=/^\/api\/problem-bank\/questions\/q_[a-f0-9]{64}$/.test(u.pathname),invariant=metadata&&!u.pathname.endsWith('/status')||u.pathname.endsWith('/search')||u.pathname.includes('/figures/');
    const authenticated=!!token&&(!invariant&&!detail||detail&&(statusChecked?status.user?.role==='admin':config.getUser?.()?.role==='admin'));
    u.searchParams.sort();const cacheable=method==='GET'&&(metadata||detail||u.pathname.endsWith('/search')||u.pathname.includes('/figures/')),key=u.href+'|'+(authenticated?'authenticated':'public');
    let entry=cacheable?session.entries.get(key):null;
    if(entry&&entry.expires<=Date.now()){session.entries.delete(key);entry=null;}
    if(!entry){
      const c=new win.AbortController();(metadata?metadataControllers:controllers).add(c);const scanning=method==='POST'&&u.pathname===PREFIX+'/identify'&&body instanceof win.FormData,timeout=win.setTimeout(()=>c.abort(),scanning?120000:20000);
      entry={controller:c,owner:root,expires:Infinity,pending:true};
      entry.promise=(async()=>{try{
      const headers={};if(authenticated)headers.Authorization='Bearer '+token;
      const multipart=body instanceof win.FormData;if(body&&!multipart)headers['Content-Type']='application/json';
      const response=await win.fetch(u.href,{method,headers,body:multipart?body:body?JSON.stringify(body):undefined,signal:c.signal,credentials:'omit',cache:'no-store'});
      if(!response.ok){let result={};try{result=await response.json();}catch{}throw fail(result.error||'request_failed');}
      const data=response.headers.get('Content-Type')?.includes('application/json')?await response.json():await response.blob();
      entry.pending=false;entry.controller=null;entry.expires=Date.now()+(u.pathname.endsWith('/status')?30000:metadata?300000:120000);
      entry.bytes=typeof data?.size==='number'?data.size:new win.Blob([JSON.stringify(data)]).size;
      if(cacheable&&entry.bytes>1024*1024)session.entries.delete(key);
      while([...session.entries.values()].reduce((sum,value)=>sum+(value.bytes||0),0)>8*1024*1024){const oldest=[...session.entries].find(([,value])=>!value.pending);if(!oldest)break;session.entries.delete(oldest[0]);}
      return data;
      }catch(error){if(session.entries.get(key)===entry)session.entries.delete(key);throw error;}finally{win.clearTimeout(timeout);controllers.delete(c);metadataControllers.delete(c);}})();
      if(cacheable){while(session.entries.size>=READ_LIMIT){const oldest=[...session.entries].find(([,value])=>!value.pending);if(!oldest)break;session.entries.delete(oldest[0]);}if(session.entries.size<READ_LIMIT)session.entries.set(key,entry);}
    }else{session.entries.delete(key);session.entries.set(key,entry);}
    const data=await entry.promise;if(!current(e))throw new win.DOMException('Stale archive request','AbortError');return data;
  }
  function errorText(e){return /scope|not_found|invalid_question/.test(e?.code||'')?tr('notFound'):/login_required|admin_required/.test(e?.code||'')?tr('auth'):tr('error');}
  function message(text,error=false){const el=$('[data-message]');if(el){el.textContent=text;el.classList.toggle('al-error',error);}}
  async function math(el){
    if(!el||!el.isConnected||disposed)return;const e=epoch;
    try{
      if(typeof config.renderMath==='function')await config.renderMath(el);else if(typeof win.renderMathInElement==='function')win.renderMathInElement(el,{delimiters:[{left:'$$',right:'$$',display:true},{left:'\\[',right:'\\]',display:true},{left:'\\(',right:'\\)',display:false},{left:'$',right:'$',display:false}],throwOnError:false,trust:false,strict:'ignore',maxExpand:1000,maxSize:30});
      if(!current(e)||!el.isConnected)return;
      fitInlineMath();
    }catch{/* The readable escaped source remains available if the optional renderer fails. */}
  }
  // Recheck layout without re-rendering equations when the archive narrows or
  // real fonts replace fallback metrics after the initial KaTeX render.
  function fitInlineMath(){
    if(disposed||!root.isConnected)return;
    for(const node of root.querySelectorAll('.al-prose .katex')){
      if(node.closest('.katex-display,.al-inline-equation'))continue;const prose=node.closest('.al-prose');
      if(node.getBoundingClientRect().width>prose.getBoundingClientRect().width){const wrapper=doc.createElement('span');wrapper.className='al-inline-equation';node.before(wrapper);wrapper.append(node);}
    }
    for(const wrapper of root.querySelectorAll('.al-inline-equation')){
      if(wrapper.scrollWidth>wrapper.clientWidth+1){wrapper.tabIndex=0;wrapper.setAttribute('role','group');wrapper.setAttribute('aria-label',config.lang==='en'?'Equation':'수식');}
      else for(const key of ['tabindex','role','aria-label'])wrapper.removeAttribute(key);
    }
  }
  function scheduleMathLayout(){if(disposed||mathLayoutFrame)return;mathLayoutFrame=win.requestAnimationFrame(()=>{mathLayoutFrame=0;fitInlineMath();});}
  function href(changes={},base=config.baseHash){const p=new URLSearchParams(params);if(Object.hasOwn(changes,'source')&&changes.source!==params.get('source'))p.delete('chapter');for(const [k,v]of Object.entries(changes)){if(v===null||v===undefined||v===''&&k!=='chapter')p.delete(k);else p.set(k,String(v));}return (base||`#/archive/${CATEGORIES[config.kind]||'books'}/${DISCIPLINES[config.collection]||'phys'}`)+(p.size?'?'+p:'');}
  function navigate(hash,options={}){if(disposed)return;if(config.onNavigate)config.onNavigate(hash,options);else if(options.replace)win.location.replace(hash);else win.location.hash=hash;}
  function link(hash,label,className=''){const a=doc.createElement('a');a.href=hash;a.textContent=label;if(className)a.className=className;return a;}
  function matches(q){const kind=q?.source_kind||q?.source?.kind||q?.kind,collection=q?.collection||q?.discipline||q?.source?.collection;return kind===config.kind&&collection===config.collection;}
  // Membership belongs to the scoped endpoint: one source may contain both banks.
  function sourceMatches(s){return s?.kind===config.kind;}
  // Problem ratings use the rated problem list's 800-3500 scale; the stars filter selects one of these bands.
  const RATING_BANDS=['800–1100','1100–1400','1400–1700','1700–2000','2000+'];
  function badge(q){const n=q?.stars??q?.difficulty?.stars,r=q?.rating??q?.difficulty?.rating;if(!Number.isInteger(r)&&(!Number.isInteger(n)||n<1||n>5))return '';const shown=Number.isInteger(r)?r:RATING_BANDS[n-1];const pending=!['reviewed','community_calibrated'].includes(q.difficulty?.status);return `<span class="al-stars" aria-label="${esc(tr('stars'))} ${shown}${pending?' · '+esc(tr('provisional')):''}">${shown}${pending?` <small>${esc(tr('provisional'))}</small>`:''}</span>`;}
  function sourceMeta(s){const edition=s?.edition_label||(config.kind==='book'?config.bookMedia?.[s?.id]?.edition:'');return [s?.primary_author,s?.institution,edition,s?.year,s?.round].filter((x,i,a)=>x!=null&&x!==''&&a.indexOf(x)===i).join(' · ');}
  function localized(value){return typeof value==='string'?value:value?.[config.lang]||value?.en||value?.ko||'';}
  function safeMediaURL(value){try{if(typeof value!=='string'||!value)return '';const u=new URL(value,win.location.href);return u.protocol==='https:'||u.origin===win.location.origin?u.href:'';}catch{return '';}}
  function officialURL(value){try{const u=new URL(value);return u.protocol==='https:'?u.href:'';}catch{return '';}}
  function institutions(){return (Array.isArray(config.schoolMedia?.institutions)?config.schoolMedia.institutions:[]).filter(s=>/^[a-z][a-z0-9-]{0,63}$/.test(s?.id||''));}
  function schoolFor(sourceId){return institutions().find(s=>Array.isArray(s.source_ids)&&s.source_ids.includes(sourceId));}
  function schoolSources(school){return school.id==='other'?sources.filter(s=>!schoolFor(s.id)):sources.filter(s=>school.source_ids?.includes(s.id));}
  function schoolMaterials(school){return (school?.materials?.[config.collection]||[]).filter(x=>officialURL(x?.url));}
  function schoolGroups(){
    const groups=institutions().filter(s=>schoolSources(s).length||schoolMaterials(s).length);
    const other=sources.filter(s=>!schoolFor(s.id));if(other.length)groups.push({id:'other',name:{ko:tr('otherMaterials'),en:tr('otherMaterials')},source_ids:other.map(s=>s.id)});return groups;
  }
  function selectedSchool(){return config.kind==='course'&&params.has('school')?(params.has('source')||params.has('problem')?[...institutions(),{id:'other',name:{ko:tr('otherMaterials'),en:tr('otherMaterials')}}]:schoolGroups()).find(s=>s.id===params.get('school')):null;}
  function inSelectedSchool(sourceId){const school=selectedSchool();return !school||school.id==='other'?!school||!schoolFor(sourceId):school.source_ids?.includes(sourceId);}
  function visibleSources(){const school=selectedSchool();return school?schoolSources(school):sources;}
  function galleryLanding(){return config.kind!=='contest'&&!params.has('source')&&!['q','topic','stars','cursor'].some(k=>params.has(k));}
  function updateThemeMedia(){for(const img of root.querySelectorAll('img[data-logo-light]')){const next=config.theme==='dark'&&img.dataset.logoDark?img.dataset.logoDark:img.dataset.logoLight;if(next&&img.getAttribute('src')!==next)img.src=next;}}
  function sourceCount(s){return Number.isSafeInteger(s?.question_count)?s.question_count.toLocaleString()+' '+tr('problems'):'';}
  function cardImage(source){
    const media=config.bookMedia?.[source.id],url=safeMediaURL(media?.image_url);
    return url?`<img class="clogo al-card-cover" src="${esc(url)}" alt="${esc(media.alt||'')}" loading="lazy" decoding="async">`:`<span class="clogo al-card-cover-placeholder" aria-label="${esc(tr('noCover'))}">—</span>`;
  }
  function metadata(fields){return '<dl>'+fields.map(([label,value,attribute])=>`<div><dt>${esc(label)}</dt><dd${attribute?' '+attribute:''}>${esc(value)}</dd></div>`).join('')+'</dl>';}
  function bookCard(source){
    const media=config.bookMedia?.[source.id],title=source.published_title_en||source.published_title_ko||source.title||media?.title||sourceTitle(source),edition=source.edition_label||media?.edition||'—';
    const image=media?.image_url?tr(media.provenanceKind==='source_title_page'?'titlePage':'cover'):tr('noCover');
    const short=localized(media?.short_title)||source.primary_author||title,topic=localized(media?.topic_label);
    return textbookCard({href:href({source:source.id,problem:null,cursor:null}),short,topic,
      prominent:media?.topic_prominent,title:media?.full_title||title,cover:cardImage(source),
      language:source.source_language?.toUpperCase()||'—',edition,image,count:source.question_count});
  }
  function textbookCard({href,short,topic,prominent,title,cover,language,edition,image,count,countLabel='problems'}){
    const countAttribute=countLabel==='chapters'?'data-card-chapters':'data-card-questions';
    return `<a class="comp al-book-card" href="${esc(href)}"><div class="chead"><div class="abbr">${esc(short)}${topic?`<span class="al-card-topic${prominent?' prominent':''}">${esc(topic)}</span>`:''}</div>${cover}</div><div class="full">${esc(title)}</div>${metadata([[tr('originalLanguage'),language],[tr('edition'),edition],[tr('imageType'),image],[tr(countLabel),Number.isSafeInteger(count)?count:'—',countAttribute]])}<span class="go" aria-hidden="true">→</span></a>`;
  }
  function schoolCard(school){
    const papers=schoolSources(school),light=safeMediaURL(school.logo_url),dark=safeMediaURL(school.dark_logo_url),logo=config.theme==='dark'&&dark?dark:light;
    const count=papers.reduce((n,p)=>n+(Number.isSafeInteger(p.question_count)?p.question_count:0),0),short=school.aliases?.find(x=>/^[A-Z]{2,6}$/.test(x))||school.name?.en?.replace(/\s+University$/,'')||localized(school.name);
    return `<a class="comp al-school-card" href="${esc(href({school:school.id,source:null,problem:null,cursor:null}))}"><div class="chead"><div class="abbr">${esc(short)}</div>${logo?`<img class="clogo al-card-school-logo${school.logo_monochrome?' al-logo-monochrome':''}" src="${esc(logo)}" data-logo-light="${esc(light)}" data-logo-dark="${esc(dark)}" alt="" loading="lazy" decoding="async">`:''}</div><div class="full">${esc(school.id==='other'?tr('unclassified'):localized(school.name))}</div>${metadata([[tr('materials'),papers.length||'—','data-card-papers'],[tr('materialType'),tr(papers.length?'schoolPapers':'officialLinks')],[tr('officialLinksCount'),schoolMaterials(school).length],[tr('problems'),papers.length?count:tr('notDigitized'),'data-card-questions']])}<span class="go" aria-hidden="true">→</span></a>`;
  }
  function officialMaterialsHTML(school){
    const items=schoolMaterials(school);
    if(!items.length)return '';
    const link=item=>`<a href="${esc(officialURL(item.url))}" target="_blank" rel="noopener noreferrer">${esc(localized(item.label)||item.url)} ↗</a>`;
    const groupList=item=>(item.groups||[]).map(group=>{
      const entries=group.entries.filter(entry=>officialURL(entry.url));
      return entries.length?`<details><summary>${esc(localized(group.label))}</summary><ul>${entries.map(entry=>`<li>${link(entry)}</li>`).join('')}</ul></details>`:'';
    }).join('');
    return `<section class="al-official"><h3>${esc(tr('officialMaterials'))}</h3><ul>${items.map(item=>`<li>${link(item)}${groupList(item)}</li>`).join('')}</ul></section>`;
  }
  const privateTitles = {
    goldstein: 'Classical Mechanics — Goldstein',
    guopei: 'Guopei — Physics Olympiad Training and Selection',
    savchenko: 'Problems in Physics — Savchenko',
    estonian: '200 Estonian Physics Olympiad Problems',
    russian: 'Russian Physics Olympiads 2005–2021',
    general: 'Problems in General Physics — Irodov',
    aptitude: 'Aptitude Test Problems in Physics — Krotov',
    halliday: 'Fundamentals of Physics, 10th ed. — Halliday',
    perfect: '퍼펙트물리',
    feynman: 'The Feynman Lectures on Physics',
  };
  const privateBookLabels = {
    goldstein: ['Goldstein', 'EN', '3rd edition'],
    guopei: ['Guopei', 'ZH'],
    savchenko: ['Savchenko', 'RU', ''],
    estonian: ['Estonian', 'EN'],
    russian: ['Russian Olympiads', 'EN'],
    general: ['Irodov', 'EN'],
    aptitude: ['Krotov', 'EN'],
    halliday: ['Halliday', 'EN', '10th edition'],
    perfect: ['퍼펙트물리', 'KO'],
    feynman: ['Feynman', 'EN', 'New Millennium'],
  };
  function privateBookCard(book){
    const title=privateTitles[book.id], href='#/archive/books/phys?view=private-textbooks&book='+book.id;
    const [short,language,edition]=privateBookLabels[book.id];
    const image=typeof book.cover_webp==='string'&&/^UklGR[A-Za-z0-9+/]{100,31995}={0,2}$/.test(book.cover_webp);
    const titlePage=['savchenko','estonian','russian','perfect'].includes(book.id);
    const cover=image
      ? `<img class="clogo al-card-cover" src="data:image/webp;base64,${esc(book.cover_webp)}" alt="" loading="lazy" decoding="async">`
      : `<span class="clogo al-card-cover-placeholder" aria-label="${esc(tr('noCover'))}">—</span>`;
    return textbookCard({href,short,topic:tr('membersOnly'),title,cover,language,edition:edition||'—',
      image:tr(image?(titlePage?'titlePage':'cover'):'noCover'),count:book.count,
      countLabel:book.kind==='lectures'?'chapters':'problems'});
  }
  function referenceBooks(){return (Array.isArray(config.bookReferences)?config.bookReferences:[]).filter(item=>item?.collection===config.collection&&typeof item.id==='string'&&!SID.test(item.id)&&officialURL(item.href));}
  function referenceCard(item){
    const title=localized(item.full_title||item.title),topic=localized(item.topic_label),availability=tr(item.availability==='digitization_pending'?'digitizationPending':item.resource_kind==='handouts'?'officialProblems':'officialOnline');
    const local=item.id==='feynman',href=local?'#/archive/books/phys?view=private-textbooks&book=feynman':officialURL(item.href);
    return `<a class="comp al-reference-card" data-reference-id="${esc(item.id)}" href="${esc(href)}"${local?'':' target="_blank" rel="noopener noreferrer"'}><div class="chead"><div class="abbr">${esc(item.short_title||localized(item.title))}${topic?`<span class="al-card-topic">${esc(topic)}</span>`:''}</div><span class="clogo al-reference-spine" aria-label="${esc(tr('noCover'))}">${esc(tr('externalMaterial'))}</span></div><div class="full">${esc(title)}</div>${metadata([[tr('author'),item.author||'—'],[tr('topic'),topic||'—'],[tr('materialType'),tr(item.resource_kind||'textbook')],[tr('access'),availability]])}<span class="go" aria-hidden="true">${local?'→':'↗'}</span></a>`;
  }
  function ordered(list){const c=new Intl.Collator(config.lang,{numeric:true,sensitivity:'base'});return [...list].sort((a,b)=>config.kind==='contest'?(c.compare(a.competition||'',b.competition||'')||(b.year||0)-(a.year||0)||c.compare(sourceTitle(a),sourceTitle(b))):c.compare(sourceTitle(a),sourceTitle(b))||String(a.id).localeCompare(String(b.id)));}
  async function loadSources(unscoped=false){
    const list=[],seen=new Set(),cursors=new Set();let after=null;
    for(let page=0;page<100;page++){
      const query=new URLSearchParams({source_limit:'200'});if(after)query.set('after',after);
      const result=await api(PREFIX+'/sources?'+query,{unscoped});
      if(!Array.isArray(result.sources)||result.sources.length>500)throw fail('invalid_sources');
      for(const s of result.sources){if(!SID.test(s?.id||''))throw fail('invalid_sources');if(!seen.has(s.id)){seen.add(s.id);if(seen.size>20000)throw fail('invalid_sources');list.push(s);}}
      if(result.has_more!==true)return ordered(unscoped?list:list.filter(sourceMatches));
      if(!SID.test(result.next_cursor||'')||cursors.has(result.next_cursor))throw fail('invalid_sources');after=result.next_cursor;cursors.add(after);
    }throw fail('invalid_sources');
  }
  async function loadContents(id){
    const data=await api(PREFIX+'/sources/'+id+'/contents');
    if(!SID.test(data.source_id||'')||!data.source||data.source.id!==data.source_id||!sourceMatches(data.source)||!Array.isArray(data.chapters)||data.chapters.length>2000)throw fail('invalid_contents');
    if(data.chapters.some(c=>typeof c.chapter!=='string'||c.chapter.length>240||/[\x00-\x1f\x7f]/.test(c.chapter)||!Number.isSafeInteger(c.question_count)||c.question_count<0))throw fail('invalid_contents');
    const order=config.bookMedia?.[data.source_id]?.chapter_order;if(!Array.isArray(order)||!order.length)return data;
    const ranks=new Map();for(const key of order)if(typeof key==='string'&&!ranks.has(key))ranks.set(key,ranks.size);
    const chapters=data.chapters.map((chapter,index)=>({chapter,index})).sort((a,b)=>(ranks.get(a.chapter.chapter)??ranks.size)-(ranks.get(b.chapter.chapter)??ranks.size)||a.index-b.index).map(item=>item.chapter);
    return {...data,chapters};
  }
  function chapterTitle(chapter){
    const key=String(chapter?.chapter??''),named=config.bookMedia?.[contents?.source_id]?.chapter_titles?.[key],title=localized(named);
    if(key&&title){const prefix=/^\d+$/.test(key)?(config.lang==='en'?'Chapter '+key:'제'+key+'장'):/^[A-Z]$/.test(key)?(config.lang==='en'?'Appendix '+key:'부록 '+key):'';return prefix?prefix+' · '+title:title;}
    const value=key===''?'':chapter?.title||key;return value?/^\d+$/.test(value)?(config.lang==='en'?'Chapter '+value:'제'+value+'장'):value:tr('unchaptered');
  }
  function chapterLinks(){return (contents?.chapters||[]).map(chapter=>`<li><a href="${esc(href({source:contents.source_id,chapter:chapter.chapter,problem:null,cursor:null,q:null,topic:null,stars:null}))}"${params.has('chapter')&&params.get('chapter')===chapter.chapter?' aria-current="page"':''}><span>${esc(chapterTitle(chapter))}</span><small>${chapter.question_count.toLocaleString()}</small></a></li>`).join('');}
  function tocHTML(index=false){
    const rows=chapterLinks();if(index)return `<section class="al-contents-index"><h3>${esc(tr('contents'))}</h3><p class="al-muted">${esc(tr('chooseChapter'))}</p><ol>${rows}</ol></section>`;
    const open=viewState(contents?.source_id).tocOpen,id='al-parts-'+String(contents?.source_id||'source').slice(-12);
    return `<aside class="al-toc"><div class="al-toc-heading"><h3>${esc(tr('contents'))}</h3><button type="button" data-toggle-toc aria-expanded="${open}" aria-controls="${id}">${esc(tr(open?'hideContents':'showContents'))}</button></div><nav id="${id}"${open?'':' hidden'} aria-label="${esc(tr('chapterContents'))}"><ol>${rows}</ol></nav></aside>`;
  }
  function updateTOCState(){
    const state=viewState(contents?.source_id);for(const layout of root.querySelectorAll('.al-source-layout,.al-reading-layout'))layout.classList.toggle('is-toc-collapsed',!state.tocOpen);
    for(const button of root.querySelectorAll('[data-toggle-toc]')){button.setAttribute('aria-expanded',String(state.tocOpen));button.textContent=tr(state.tocOpen?'hideContents':'showContents');const target=doc.getElementById(button.getAttribute('aria-controls'));if(target&&root.contains(target))target.hidden=!state.tocOpen;}
    scheduleMathLayout();
  }
  function release(){for(const u of urls)win.URL.revokeObjectURL(u);urls.clear();}
  function abort(){epoch++;panelRequest++;readerRequest++;identifyRequest++;bootstrapRequest++;identifyBusy=false;const session=archiveReadSession(win,token);for(const c of controllers){c.abort();for(const [key,entry]of session.entries)if(entry.controller===c)session.entries.delete(key);}controllers.clear();release();activeQuestion=null;}
  function renderShell(){
    root.dataset.theme=config.theme==='dark'?'dark':'light';root.lang=config.lang;
    root.innerHTML=`<p class="al-status" data-message role="status" aria-live="polite">${esc(tr('loading'))}</p><div data-content></div>`;
  }
  function renderDirectory(){
    const slot=$('[data-source-list]');if(!slot)return;const query=($('[data-source-query]')?.value||'').trim().toLocaleLowerCase();
    if(config.kind==='course'&&!params.has('school')){
      const groups=schoolGroups().filter(s=>[localized(s.name),...(s.aliases||[])].join(' ').toLocaleLowerCase().includes(query));slot.className='comps';slot.dataset.lang=config.lang;
      slot.innerHTML=groups.length?groups.map(schoolCard).join(''):`<div class="subjempty">${esc(tr('emptySources'))}</div>`;return;
    }
    const list=visibleSources().filter(s=>[sourceTitle(s),sourceMeta(s),localized(sourceMedia(s.id).short_title),localized(sourceMedia(s.id).topic_label),sourceMedia(s.id).full_title].join(' ').toLocaleLowerCase().includes(query)),books=config.kind==='book';slot.className=books?'comps':'al-paper-list';
    if(books)slot.dataset.lang=config.lang;else slot.removeAttribute('data-lang');
    const privateBooks=books&&privateBookToken===token&&config.collection==='physics'?(config.privateBooks||[]).filter(book=>Object.hasOwn(privateTitles,book.id)):[];
    const privateCards=privateBooks.filter(book=>[privateTitles[book.id],book.id==='feynman'?'파인만 물리학 강의':''].join(' ').toLocaleLowerCase().includes(query)).map(privateBookCard).join('');
    const replacedReferences=new Set(privateBooks.map(book=>book.id==='goldstein'?'goldstein-classical-mechanics':book.id));
    const references=books?referenceBooks().filter(item=>!replacedReferences.has(item.id)).filter(item=>[localized(item.title),localized(item.full_title),item.short_title,item.author,localized(item.topic_label),item.id==='feynman'?'파인만 물리학 강의':''].join(' ').toLocaleLowerCase().includes(query)):[];
    const membersPrompt=books&&!token&&config.collection==='physics'&&!query?`<div class="al-members-prompt" data-members-prompt><strong>${esc(tr('membersPrompt'))}</strong><span class="al-card-topic">${esc(tr('membersOnly'))}</span><p>${esc(tr('membersPromptNote'))}</p><button type="button" data-members-login>${esc(tr('membersLogin'))}</button></div>`:'';
    const promptSlot=$('[data-members-slot]');if(promptSlot)promptSlot.innerHTML=membersPrompt;
    slot.innerHTML=(list.length||references.length||privateCards?privateCards+list.map(s=>books?bookCard(s):`<li><a href="${esc(href({source:s.id,problem:null,cursor:null}))}"><strong>${esc(sourceTitle(s))}</strong><span>${esc(sourceMeta(s))}</span>${sourceCount(s)?`<small>${esc(sourceCount(s))}</small>`:''}</a></li>`).join('')+references.map(referenceCard).join(''):books?`<div class="subjempty">${esc(tr('emptySources'))}</div>`:`<li class="al-muted">${esc(config.kind==='course'&&selectedSchool()?tr('noDigitalPapers'):tr('emptySources'))}</li>`);
    promptSlot?.querySelector('[data-members-login]')?.addEventListener('click',()=>config.onLogin?.(href()));
  }
  function setSearchMode(mode){
    if(!['text','ocr'].includes(mode))return;viewState().searchMode=mode;
    for(const button of root.querySelectorAll('[data-search-mode]')){const active=button.dataset.searchMode===mode;button.setAttribute('aria-selected',String(active));button.tabIndex=active?0:-1;}
    for(const pane of root.querySelectorAll('[data-search-pane]'))pane.hidden=pane.dataset.searchPane!==mode;
    const scopeSelect=$('[data-search-scope]');if(scopeSelect){scopeSelect.disabled=mode==='ocr';scopeSelect.value=mode==='ocr'?'book':selectedSearchScope();}
  }
  function renderSourceWorkspace(source,topics){
    const media=sourceMedia(source.id),short=localized(media.short_title),topic=localized(media.topic_label),full=media.full_title||sourceTitle(source),flat=isFlat(source.id),hasSearch=['q','topic','stars','cursor'].some(key=>params.has(key));
    const heading=short?[short,topic].filter(Boolean).join(' · '):full,school=selectedSchool(),state=viewState(source.id),inChapter=params.has('chapter'),scopeValue=selectedSearchScope();
    const count=sourceCount({...source,question_count:source.question_count??contents?.question_count}),toc=flat?'':tocHTML();
    $('[data-content]').innerHTML=`<div class="al-catalog al-source-workspace"><div class="al-catalog-heading"><div><h2>${esc(heading)}</h2>${short?`<p class="al-full-title">${esc(full)}</p>`:''}<p class="al-muted">${esc(sourceMeta(source))}</p><p class="al-list-count">${esc([count,tr('perPage')].filter(Boolean).join(' · '))}</p></div><a href="${esc(href({source:null,chapter:null,problem:null,cursor:null,q:null,topic:null,stars:null}))}">${esc(school?localized(school.name):tr('allSources'))}</a></div>
      <div class="al-source-layout${flat?' is-flat':state.tocOpen?'':' is-toc-collapsed'}" data-source-layout>${toc}<div class="al-source-main">
        <section class="al-find-panel" aria-label="${esc(tr('searchProblems'))}"><div class="al-find-heading"><div class="al-search-modes" role="tablist" aria-label="${esc(tr('searchProblems'))}"><button type="button" id="al-text-tab" data-search-mode="text" role="tab" aria-selected="true" aria-controls="al-text-pane">${esc(tr('textSearch'))}</button><button type="button" id="al-ocr-tab" data-search-mode="ocr" role="tab" aria-selected="false" aria-controls="al-ocr-pane" tabindex="-1">${esc(tr('photoSearch'))}</button></div><label class="al-scope-control">${esc(tr('searchScope'))}<select data-search-scope><option value="book"${scopeValue==='book'?' selected':''}>${esc(tr(config.kind==='book'?'searchBook':'searchPaper'))}</option>${inChapter?`<option value="chapter"${scopeValue==='chapter'?' selected':''}>${esc(tr('searchPart'))}</option>`:''}</select></label></div>
        <div id="al-text-pane" data-search-pane="text" role="tabpanel" aria-labelledby="al-text-tab"><form data-search data-source-search-form class="al-source-search-form"><div class="al-text-line"><label class="al-query"><span class="al-sr">${esc(tr('query'))}</span><input name="q" type="search" maxlength="600" value="${esc(params.get('q')||'')}" placeholder="${esc(tr('query'))}"></label><button type="submit">${esc(tr('search'))}</button></div><input type="hidden" name="source" value="${esc(source.id)}"><details class="al-filter-panel"><summary>${esc(tr('filters'))}</summary><div class="al-filter-fields"><label>${esc(tr('topic'))}<select name="topic"><option value="">${esc(tr('allTopics'))}</option>${[...topics].map(key=>`<option value="${key}"${params.get('topic')===key?' selected':''}>${esc(TOPICS[key][config.lang==='en'?1:0])}</option>`).join('')}</select></label><label>${esc(tr('stars'))}<select name="stars"><option value="">${esc(tr('allStars'))}</option>${[1,2,3,4,5].map(n=>`<option value="${n}"${params.get('stars')===String(n)?' selected':''}>${RATING_BANDS[n-1]}</option>`).join('')}</select></label><a href="${esc(href({q:null,topic:null,stars:null,cursor:null,problem:null}))}">${esc(tr('reset'))}</a></div></details></form></div>
        <div id="al-ocr-pane" data-search-pane="ocr" role="tabpanel" aria-labelledby="al-ocr-tab" hidden><div class="al-ocr-controls" data-admin-tools data-workspace-ocr></div></div></section>
        <section data-results aria-label="${esc(tr('list'))}">${!flat&&!inChapter&&!hasSearch?`<div class="al-list-instruction"><h3>${esc(tr('chooseChapter'))}</h3><p>${esc(tr('choosePartNote'))}</p></div>`:`<p>${esc(tr('loading'))}</p>`}</section>
      </div></div></div>`;
    setSearchMode(state.searchMode);renderAdminTools();updateTOCState();
  }
  function filters(){
    const topics=new Set(sources.flatMap(s=>Array.isArray(s.subjects)?s.subjects:[]).filter(s=>Object.hasOwn(TOPICS,s)));
    if(['physics','astronomy'].includes(config.collection))for(const key of ['classical_mechanics','electromagnetism','thermodynamics','statistical_mechanics','optics','oscillations_waves','quantum_mechanics','relativity','special_relativity','general_relativity','mathematical_methods'])topics.add(key);
    if(config.collection==='astronomy')topics.add('astronomy_astrophysics');if(params.has('topic'))topics.add(params.get('topic'));
    const source=sources.find(s=>s.id===params.get('source')),school=selectedSchool(),query=params.get('q')||'',landing=galleryLanding();
    if(source&&config.kind!=='contest'){renderSourceWorkspace(source,topics);return;}
    const count=sources.reduce((n,s)=>n+(Number(s.question_count)||0),0),countText=`${count.toLocaleString()} ${tr('problems')}`;
    const heading=source?sourceTitle(source):school?localized(school.name):config.kind==='book'?tr('books'):config.kind==='course'?tr('schools'):tr('sources');
    const back=source?`<a href="${esc(href({source:null,problem:null,cursor:null}))}">${esc(school?localized(school.name):tr('allSources'))}</a>`:school?`<a href="${esc(href({school:null,source:null,problem:null,cursor:null}))}">${esc(tr('allSchools'))}</a>`:'';
    const directory=landing?`<section class="al-directory" data-directory>${config.kind==='book'?'<div data-members-slot></div>':''}${config.kind==='book'||!school?'<div data-source-list></div>':'<ul data-source-list></ul>'}${school?officialMaterialsHTML(school):''}</section>`:'';
    const inChapter=source&&params.has('chapter'),chapter=contents?.chapters.find(c=>c.chapter===params.get('chapter'));
    const showContents=source&&contents&&!inChapter&&!['q','topic','stars','cursor'].some(k=>params.has(k));
    $('[data-content]').innerHTML=`<div class="al-catalog">
      ${source||school||!landing?`<div class="al-catalog-heading"><div>${source||school?`<h2>${esc(heading)}</h2>`:''}<p class="al-muted">${esc(source?sourceMeta(source):school?'':countText)}</p>${source?`<p class="al-list-count">${esc(sourceCount(source))} <span>·</span> ${esc(tr('perPage'))}</p>`:''}</div>${back}</div>`:''}
      ${inChapter?'<div class="al-source-layout">'+tocHTML()+'<div class="al-source-main">':''}
      ${landing?`<details class="al-search-disclosure"><summary>${esc(tr('searchProblems'))}</summary>`:''}
      ${source?`<details class="al-source-search"><summary>${esc(tr('searchProblems'))}</summary>`:''}<form data-search class="al-search">
        <label class="al-query"><span class="al-sr">${esc(tr('query'))}</span><input name="q" type="search" maxlength="600" value="${esc(query)}" placeholder="${esc(tr('query'))}"></label><button type="submit">${esc(tr('search'))}</button>
        <label><span>${esc(tr('topic'))}</span><select name="topic"><option value="">${esc(tr('allTopics'))}</option>${[...topics].map(key=>`<option value="${key}"${params.get('topic')===key?' selected':''}>${esc(TOPICS[key][config.lang==='en'?1:0])}</option>`).join('')}</select></label>
        <label><span>${esc(tr('stars'))}</span><select name="stars"><option value="">${esc(tr('allStars'))}</option>${[1,2,3,4,5].map(n=>`<option value="${n}"${params.get('stars')===String(n)?' selected':''}>${RATING_BANDS[n-1]}</option>`).join('')}</select></label>
        ${source?`<label class="al-source-select"><span>${esc(tr('source'))}</span><select name="source">${visibleSources().map(s=>`<option value="${s.id}"${s.id===source.id?' selected':''}>${esc(sourceTitle(s))}</option>`).join('')}</select></label>`:''}
        <a class="al-reset" href="${esc(href({school:null,source:null,problem:null,q:null,topic:null,stars:null,cursor:null,competition:null,year:null,type:null}))}">${esc(tr('reset'))}</a>
      </form>${source?'</details>':''}${school&&!source?`<p class="al-muted al-search-scope">${esc(tr('searchAllSchools'))}</p>`:''}${landing?`<label class="al-source-find">${esc(tr(config.kind==='course'&&!school?'schools':'findSource'))}<input type="search" data-source-query maxlength="120"></label></details>`:''}
      ${directory}<section data-results${landing?' hidden':''} aria-label="${esc(tr('list'))}">${landing?'':showContents?tocHTML(true):`<p>${esc(tr('loading'))}</p>`}</section><div data-admin-tools></div>${inChapter?'</div></div>':''}
    </div>`;
    renderDirectory();renderAdminTools();
  }
  function searchParams(){
    const p=new URLSearchParams({limit:'20',summary:'1'}),query=params.get('q')?.trim()||'';
    for(const key of ['source','stars','competition','year','type','chapter'])if(params.has(key))p.set(key,params.get(key));
    if(params.has('topic'))p.set('subject',params.get('topic'));
    if(query){p.set('q',query);const m=params.get('cursor')?.match(/^o_(\d+)$/);p.set('offset',String(m?Math.min(300,Number(m[1])):0));}
    else{p.set('sort','source');if(params.has('cursor')&&!/^o_/.test(params.get('cursor')))p.set('cursor',params.get('cursor'));}
    return p;
  }
  function resultRows(items){return items.map(q=>{const displaySource=q.display_source_id||q.source_id,changes={problem:q.id};if(params.has('source')&&displaySource!==params.get('source')){changes.source=null;changes.cursor=null;}if(params.has('school')&&(schoolFor(displaySource)?.id||'other')!==params.get('school'))changes.school=null;const title=titleOf(q,config.lang),preview=snippet(q.snippet);return `<li><a class="al-problem-row" href="${esc(href(changes))}"><span class="al-number">${esc(q.original_number||q.locator)}</span><span class="al-row-title"><strong>${esc(title||preview||tr('problem')+' '+(q.original_number||q.locator))}</strong>${!params.has('source')&&q.source_title?`<small>${esc(q.source_title)}</small>`:''}${q.edition_label?`<small class="al-edition">${esc(q.edition_label)}${q.edition_original_number?' · '+esc(q.edition_original_number):''}</small>`:''}</span>${badge(q)}<span class="al-row-arrow" aria-hidden="true">→</span></a></li>`;}).join('');}
  async function renderResults(){
    const e=epoch,slot=$('[data-results]');if(!slot)return;slot.hidden=false;if(candidateItems&&$('[data-directory]'))$('[data-directory]').hidden=true;
    try{
      const data=candidateItems?{items:candidateItems}:await api(PREFIX+'/search?'+searchParams());if(!current(e)||!slot.isConnected)return;
      if(!Array.isArray(data.items))throw fail('invalid_results');const items=data.items.filter(q=>QID.test(q?.id||'')&&matches(q));
      const query=params.get('q')?.trim(),offset=Number(searchParams().get('offset')||0),next=query&&offset<300&&data.has_more?'o_'+(offset+20):!query&&data.has_more&&typeof data.next_cursor==='string'&&data.next_cursor.length<=2800?data.next_cursor:null;
      const chapter=contents?.chapters.find(c=>c.chapter===params.get('chapter'));
      slot.innerHTML=`<div class="al-results-heading"><h3>${esc(candidateItems?tr('candidates'):params.has('chapter')?chapterTitle(chapter||{chapter:params.get('chapter')}):tr('list'))}</h3><span>${esc(tr('perPage'))}</span></div>${items.length?`<div class="al-list-labels" aria-hidden="true"><span>${esc(tr('number'))}</span><span>${esc(tr('problemTitle'))}</span><span>${esc(tr('stars'))}</span></div><ol class="al-results">${resultRows(items)}</ol>`:`<p class="al-empty">${esc(tr('empty'))}</p>`}${data.limited_results?`<p class="al-muted">${esc(tr('limited'))}</p>`:''}<nav class="al-pager" aria-label="${esc(tr('list'))}">${params.has('cursor')?`<a href="${esc(href({cursor:null,problem:null}))}">← ${esc(tr('first'))}</a>`:''}${next?`<a href="${esc(href({cursor:next,problem:null}))}">${esc(tr('next'))} →</a>`:''}</nav>`;await math(slot);if(current(e)&&slot.isConnected)message('');
    }catch(error){if(!isAbort(error)&&current(e)&&slot.isConnected){slot.innerHTML=`<p class="al-error">${esc(errorText(error))}</p>`;}}
  }
  function figureGroups(q){
    const variants=Array.isArray(q.figures)?q.figures:[],assets=Array.isArray(q.assets)?q.assets:[],parents=new Set(variants.map(x=>x.parent_asset_id)),seen=new Set(),inline=[],reference=[];
    for(const a of [...variants,...assets.filter(a=>a.role==='figure'&&!parents.has(a.id))]){if(!a?.url||['blocked','hidden','source_only'].includes(a.placement))continue;const key=a.id||a.url;if(seen.has(key))continue;seen.add(key);(a.placement==='reference'?reference:inline).push(a);}
    return {inline,reference,raw:q.can_view_source===true?assets.filter(a=>a.role!=='figure'||a.placement==='source_only'):[]};
  }
  async function loadFigures(slot,assets,e=epoch){
    for(const a of assets.slice(0,40)){
      if(!current(e)||!slot?.isConnected)return;
      try{
        if(!/^\/api\/problem-bank\/(?:figures\/f_[a-f0-9]{64}|assets\/(?:a_|sa_)[a-f0-9]{64})$/.test(a.url||''))throw fail('invalid_asset');
        const blob=await api(a.url);if(!current(e)||!slot.isConnected)return;
        if(!['image/png','image/jpeg','image/webp'].includes(blob.type)||blob.size>20*1024*1024)throw fail('invalid_asset');
        const url=win.URL.createObjectURL(blob);urls.add(url);const fig=doc.createElement('figure'),img=doc.createElement('img');
        img.src=url;img.alt=(a.figure_label?tr('given')+' '+a.figure_label:tr('given'));img.loading='lazy';if(a.monochrome===true)img.className='al-monochrome';
        if(Number.isSafeInteger(a.width)&&a.width>0)img.width=a.width;if(Number.isSafeInteger(a.height)&&a.height>0)img.height=a.height;
        fig.append(img);const caption=doc.createElement('figcaption'),pages=[...new Set((a.spans||[]).map(x=>x.page).filter(Number.isInteger))];caption.textContent=[a.figure_label,pages.length?tr('pages')+': '+pages.join(', '):''].filter(Boolean).join(' · ');if(caption.textContent)fig.append(caption);slot.append(fig);
      }catch(error){if(isAbort(error)||!current(e)||!slot.isConnected)return;const p=doc.createElement('p');p.className='al-error';p.textContent=tr('error');slot.append(p);}
    }
  }
  function lazyFigures(details,slot,assets,e){let loaded=false;details.addEventListener('toggle',()=>{if(details.open&&!loaded&&current(e)){loaded=true;loadFigures(slot,assets,e);}});}
  function selectedVersion(q){return q.selected_version?.language===config.lang?q.selected_version:(q.versions||[]).find(v=>v.language===config.lang);}
  function feedbackHTML(){return `<details class="al-feedback" data-feedback data-identity="${status.user?'user':'guest'}"><summary>${esc(tr('feedback'))}</summary><p class="al-muted">${esc(tr('feedbackNote'))}</p><p data-feedback-stats role="status"></p>${status.user?`<form data-feedback-form><label>${esc(tr('stars'))}<select name="stars" required><option value="">${esc(tr('rate'))}</option>${[1,2,3,4,5].map(n=>`<option value="${n}">${n}/5</option>`).join('')}</select></label><label>${esc(tr('outcome'))}<select name="outcome">${['not_attempted','solved','partial','unsolved'].map(x=>`<option value="${x}">${esc(tr(x))}</option>`).join('')}</select></label><label>${esc(tr('minutes'))}<input name="minutes" type="number" min="1" max="1440" step="1"></label><button>${esc(tr('save'))}</button></form>`:`<a href="#/login" data-login>${esc(tr('login'))}</a>`}<p data-feedback-message role="status"></p></details>`;}
  function wireFeedback(id,e){
    const feedback=$('[data-feedback]');if(!feedback)return;let loaded=false;
    feedback.addEventListener('toggle',async()=>{if(feedback.open&&!loaded){loaded=await loadFeedback(id,e);}});
    $('[data-feedback-form]')?.addEventListener('submit',event=>{event.preventDefault();saveFeedback(id,event.currentTarget,e);});
    $('[data-login]')?.addEventListener('click',event=>{if(config.onLogin&&!event.metaKey&&!event.ctrlKey&&!event.shiftKey){event.preventDefault();config.onLogin(href());}});
  }
  function loadStatus(e){
    if(!token){status={};return;}
    api(PREFIX+'/status?capabilities=1').then(data=>{
      if(!current(e))return;const prior=status.user?.role;status=data;statusChecked=true;
      if(prior==='admin'&&status.user?.role!=='admin'){
        const session=archiveReadSession(win,token);for(const [key,entry]of session.entries)if(key.endsWith('|authenticated')&&!new URL(key.split('|')[0]).pathname.endsWith('/status')){entry.controller?.abort();session.entries.delete(key);}
        abort();boot();return;
      }
      renderAdminTools();
      if(activeQuestion&&$('[data-feedback]')){
        if(status.user?.role==='admin'&&prior!=='admin'&&$('[data-pdf]')===null){renderReader(activeQuestion);return;}
        const feedback=$('[data-feedback]');if(feedback.dataset.identity!==(status.user?'user':'guest')){feedback.outerHTML=feedbackHTML();wireFeedback(activeQuestion,e);}
      }
    },()=>{});
  }
  async function renderReader(id){
    const e=epoch,request=++readerRequest;activeQuestion=id;message(tr('loading'));
    try{
      const {question:q}=await api(PREFIX+'/questions/'+id);if(!current(e)||request!==readerRequest)return;
      if(QID.test(q?.canonical_id||'')&&q.canonical_id!==id){navigate(href({problem:q.canonical_id,source:q.display_source_id||q.source_id,chapter:params.has('chapter')?params.get('chapter'):null}),{replace:true});return;}
      if(q?.id!==id||!matches(q))throw fail('invalid_question');
      if(!inSelectedSchool(q.source_id)){navigate(href({school:schoolFor(q.source_id)?.id||'other',source:q.source_id,cursor:null}),{replace:true});return;}
      const version=selectedVersion(q),groups=figureGroups(q),title=titleOf(q,config.lang);
      const displaySource=q.display_source_id||q.source_id,backChanges={problem:null},fromSearch=!params.has('source')&&['q','topic','stars','cursor'].some(key=>params.has(key));if(!params.has('source')&&!fromSearch)backChanges.source=displaySource;if(!fromSearch&&!params.has('chapter')&&!isFlat(displaySource)&&typeof q.chapter==='string')backChanges.chapter=q.chapter;
      $('[data-content]').innerHTML=`<div class="al-reading-layout${config.kind!=='contest'&&!isFlat(displaySource)?' has-toc':''}"><div data-reader-toc></div><article class="al-reader" tabindex="-1"><nav class="al-reader-nav"><a href="${esc(href(backChanges))}">${esc(tr('back'))}</a><a href="${esc(href({source:displaySource,chapter:null,problem:null,cursor:null,q:null,topic:null,stars:null}))}">${esc(sourceTitle(q.source))}</a></nav><header><p class="al-muted">${esc(sourceMeta(q.source))}</p><h2>${title?`<small>${esc(tr('problem'))} ${esc(q.original_number)}</small>${esc(title)}`:`${esc(tr('problem'))} ${esc(q.original_number)}`}</h2><div class="al-meta">${badge(q)}<span>${esc(tr('pending'))}</span>${q.edition_label?`<span class="al-edition">${esc(q.edition_label)}${q.edition_original_number?' · '+esc(q.edition_original_number):''}</span>`:''}${q.context?.unresolved_source?`<span>${esc(tr('sourceIssue'))}</span>`:''}</div></header><div class="al-prose" lang="${config.lang}">${archiveProse(version?.text||tr('noLanguage'))}</div><div class="al-figures" data-givens></div><div class="al-actions"><button data-panel="solutions" aria-expanded="false">${esc(tr('solutions'))}</button><button data-panel="recommendations" aria-expanded="false">${esc(tr('recommendations'))}</button>${q.context_links?.length?`<button data-panel="context" aria-expanded="false">${esc(tr('contexts'))} (${q.context_links.length})</button>`:''}${q.can_view_source===true?`<button data-pdf="${esc(q.source_id)}">${esc(tr('pdf'))}</button>`:''}</div><section data-panel-content aria-live="polite"></section>${groups.reference.length?`<details class="al-reference" data-reference><summary>${esc(tr('referenceFigures'))} (${groups.reference.length})</summary><div class="al-figures"></div></details>`:''}${groups.raw.length?`<details class="al-reference" data-raw><summary>${esc(tr('rawFigures'))} (${groups.raw.length})</summary><div class="al-figures"></div></details>`:''}${feedbackHTML()}</article></div>`;
      const rendered=math($('[data-content]'));loadFigures($('[data-givens]'),groups.inline,e);
      for(const [name,assets]of [['reference',groups.reference],['raw',groups.raw]]){const el=$('[data-'+name+']');if(el)lazyFigures(el,el.querySelector('.al-figures'),assets,e);}
      wireFeedback(id,e);
      $('[data-pdf]')?.addEventListener('click',()=>downloadPDF(q.source_id,q.source,e));
      $('[data-content]').querySelectorAll('[data-panel]').forEach(button=>button.addEventListener('click',()=>showPanel(button.dataset.panel,id,e)));
      if(config.kind!=='contest'&&!isFlat(displaySource))loadContents(displaySource).then(data=>{if(!current(e)||request!==readerRequest)return;contents=data;const toc=$('[data-reader-toc]');if(toc){toc.innerHTML=tocHTML();toc.closest('.al-reading-layout').classList.add('has-toc');updateTOCState();}},()=>{});
      await rendered;if(current(e)&&request===readerRequest){$('[data-content] article')?.focus?.({preventScroll:true});message('');}
    }catch(error){if(!isAbort(error)&&current(e)){message(errorText(error),true);$('[data-content]').replaceChildren(link(href({problem:null}),tr('back')));}}
  }
  async function showPanel(kind,id,e){
    const slot=$('[data-panel-content]'),button=$('[data-panel="'+kind+'"]');if(!slot||!button)return;
    const closing=button.getAttribute('aria-expanded')==='true',action=++panelRequest;
    root.querySelectorAll('[data-panel]').forEach(b=>{b.setAttribute('aria-expanded','false');if(b.dataset.panel==='solutions')b.textContent=tr('solutions');});
    slot.replaceChildren();if(closing)return;button.setAttribute('aria-expanded','true');if(kind==='solutions')button.textContent=tr('hideSolutions');
    const valid=()=>current(e)&&activeQuestion===id&&panelRequest===action&&slot.isConnected;slot.textContent=tr('loading');
    try{
      const query=new URLSearchParams({limit:'8'});if(params.has('stars'))query.set('stars',params.get('stars'));
      const data=await api(PREFIX+'/questions/'+id+'/'+kind+'?'+query);if(!valid())return;
      if(kind==='solutions'){
        const list=Array.isArray(data.solutions)?data.solutions:[];
        slot.innerHTML=`<h3>${esc(tr('solutions'))}</h3>`+(list.length?list.map((s,i)=>`<section class="al-solution"><p class="al-meta"><strong>${esc(tr(s.authorship==='source_transcription'?'sourceSolution':'draft'))}</strong><span>${esc(s.kind||'')}</span><span>${esc(tr('pending'))}</span></p><div class="al-prose" lang="${config.lang}">${archiveProse(selectedVersion(s)?.text||tr('noLanguage'))}</div>${(s.assets||[]).some(a=>a.role==='figure'||status.user?.role==='admin')?`<details data-solution-figures="${i}"><summary>${esc(tr('referenceFigures'))}</summary><div class="al-figures"></div></details>`:''}</section>`).join(''):`<p>${esc(tr('noSolutions'))}</p>`);
        slot.querySelectorAll('[data-solution-figures]').forEach(el=>lazyFigures(el,el.querySelector('.al-figures'),(list[+el.dataset.solutionFigures].assets||[]).filter(a=>a.role==='figure'||status.user?.role==='admin'),e));
      }else if(kind==='recommendations'){
        const items=(data.items||[]).filter(q=>QID.test(q?.id||'')&&q.id!==id&&matches(q));slot.innerHTML=`<h3>${esc(tr('recommendations'))}</h3><ol class="al-results">${resultRows(items)}</ol>`;
      }else{
        // Older context DTOs omit catalogue fields. The scoped endpoint verifies
        // every graph target, so absence of optional DTO fields is not a mismatch.
        const contexts=(data.contexts||[]).filter(q=>QID.test(q?.id||'')&&(!(q.source_kind||q.collection||q.discipline||q.source?.kind||q.source?.collection)||matches(q)));
        slot.innerHTML=`<h3>${esc(tr('contexts'))}</h3>`+contexts.map((q,i)=>`<section class="al-context"><h4><a href="${esc(href({problem:q.id,school:null,source:null,cursor:null}))}">${esc(sourceTitle(q.source))} · ${esc(q.original_number)}</a></h4><div class="al-prose">${archiveProse(selectedVersion(q)?.text||tr('noLanguage'))}</div><div class="al-figures" data-context="${i}"></div></section>`).join('');
        contexts.forEach((q,i)=>loadFigures(slot.querySelector('[data-context="'+i+'"]'),figureGroups(q).inline,e));
      }await math(slot);
    }catch(error){if(!isAbort(error)&&valid())slot.textContent=errorText(error);}
  }
  async function downloadPDF(id,source,e){try{if(!SID.test(id))return;const blob=await api(PREFIX+'/sources/'+id+'/pdf');if(!current(e)||blob.type!=='application/pdf')return;const u=win.URL.createObjectURL(blob);urls.add(u);const a=doc.createElement('a');a.href=u;a.download=sourceTitle(source).replace(/[\\/:*?"<>|]/g,'_').slice(0,180)+'.pdf';a.click();}catch(error){if(!isAbort(error)&&current(e))message(errorText(error),true);}}
  async function loadFeedback(id,e){
    const slot=$('[data-feedback-stats]');try{const data=await api(PREFIX+'/questions/'+id+'/feedback');if(!current(e)||!slot?.isConnected)return false;
      const mean=Number(data.mean_stars);slot.textContent=Number(data.count)>0?`${Number(data.count).toLocaleString()} · ${Number.isFinite(mean)&&mean>=1&&mean<=5?mean.toFixed(1):'—'}/5`:tr('noFeedback');
      const form=$('[data-feedback-form]');if(form&&data.own){form.elements.stars.value=String(data.own.stars||'');form.elements.outcome.value=data.own.outcome||'not_attempted';form.elements.minutes.value=data.own.minutes??'';}return true;
    }catch(error){if(!isAbort(error)&&current(e)&&slot?.isConnected)slot.textContent=errorText(error);return false;}
  }
  async function saveFeedback(id,form,e){
    const fields=new win.FormData(form),stars=Number(fields.get('stars')),outcome=fields.get('outcome'),raw=fields.get('minutes'),minutes=raw===''?null:Number(raw),slot=$('[data-feedback-message]');
    if(!Number.isInteger(stars)||stars<1||stars>5||!['not_attempted','solved','partial','unsolved'].includes(outcome)||(minutes!==null&&(!Number.isInteger(minutes)||minutes<1||minutes>1440))){slot.textContent=tr('invalidFeedback');return;}
    const button=form.querySelector('button');button.disabled=true;
    try{await api(PREFIX+'/questions/'+id+'/feedback',{method:'POST',body:{stars,outcome,minutes}});if(!current(e)||!slot.isConnected)return;slot.textContent=tr('saved');await loadFeedback(id,e);}
    catch(error){if(!isAbort(error)&&current(e)&&slot.isConnected)slot.textContent=errorText(error);}
    finally{if(current(e)&&button.isConnected)button.disabled=false;}
  }
  function renderAdminTools(){
    const slot=$('[data-admin-tools]');if(!slot)return;const workspace=slot.hasAttribute('data-workspace-ocr'),allowed=!!status.user&&status.ocr_available===true,key=[status.user?.role||'',allowed,statusChecked,!!token].join('|');
    if(!workspace&&!allowed){slot.replaceChildren();return;}if(slot.dataset.permissions===key)return;slot.dataset.permissions=key;
    slot.innerHTML=`${workspace?'<div class="al-photo">':`<details class="al-photo"><summary>${esc(tr('photo'))}</summary>`}<p class="al-muted">${esc(tr(allowed?'ocrNote':token&&!statusChecked?'ocrChecking':'ocrRestricted'))}</p><form data-photo><fieldset${allowed?'':' disabled'}><label>${esc(tr('image'))}<input type="file" name="image" accept="image/png,image/jpeg,image/webp" required></label><button>${esc(tr('ocr'))}</button></fieldset></form><div data-recognized hidden><label>${esc(tr('recognized'))}<textarea rows="5" maxlength="12000"></textarea></label><button data-resubmit${allowed?'':' disabled'}>${esc(tr('resubmit'))}</button><p class="al-muted">${esc(tr('noOcr'))}</p></div>${workspace?'</div>':'</details>'}`;
    slot.querySelector('[data-photo]').addEventListener('submit',event=>{event.preventDefault();const file=event.currentTarget.elements.image.files[0];if(!file||!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>8*1024*1024){message(tr('badImage'),true);return;}identify(null,file);});
    slot.querySelector('[data-resubmit]').addEventListener('click',()=>identify(slot.querySelector('textarea').value));
  }
  async function identify(text,file){
    const e=epoch,slot=$('[data-admin-tools]');if(!slot||identifyBusy||!status.user||status.ocr_available!==true)return;
    if(!file&&(typeof text!=='string'||text.trim().length<5||text.length>12000||text.includes('\0')))return;
    identifyBusy=true;const request=++identifyRequest,valid=()=>current(e)&&identifyRequest===request&&slot.isConnected;const buttons=[...slot.querySelectorAll('button')];buttons.forEach(b=>b.disabled=true);message(tr('loading'));
    try{
      const p=scope(searchParams()),allowed=new Set(['lang','subject','source','collection','stars','kind','competition','year','type','limit']);for(const key of [...p.keys()])if(!allowed.has(key))p.delete(key);let body;
      if(file){body=new win.FormData();for(const [k,v]of p)body.set(k,v);body.set('image',file);}else body={...Object.fromEntries(p),text};
      const data=await api(PREFIX+'/identify',{method:'POST',body});if(!valid())return;candidateItems=(data.candidates||data.items||[]).filter(q=>QID.test(q?.id||'')&&matches(q)&&(!params.has('source')||(q.display_source_id||q.source_id)===params.get('source')));
      if(typeof data.recognized_text==='string'){slot.querySelector('[data-recognized]').hidden=false;slot.querySelector('textarea').value=data.recognized_text.slice(0,12000);}await renderResults();if(valid())message(tr('candidates'));
    }catch(error){if(!isAbort(error)&&valid())message(errorText(error),true);}
    finally{if(current(e)){identifyBusy=false;buttons.forEach(b=>{if(b.isConnected)b.disabled=false;});}}
  }
  async function resolveLegacy(){
    const original=new URLSearchParams(config.params||''),target=new URLSearchParams(params),id=original.get('problem'),sourceId=original.get('source');let s;
    if(QID.test(id||'')){const data=await api(PREFIX+'/questions/'+id+'?lang='+config.lang,{unscoped:true}),q=data.question,canonical=q?.canonical_id||q?.id;if(!QID.test(canonical||'')||q.id!==id&&q.canonical_id!==canonical)throw fail('invalid_question');s={kind:q.source_kind||q.source?.kind,collection:q.collection||q.discipline||q.source?.collection};target.set('problem',canonical);const sid=q.display_source_id||q.source_id;if(SID.test(sid||''))target.set('source',sid);}
    else if(SID.test(sourceId||'')){s=(await loadSources(true)).find(x=>x.id===sourceId||x.aliases?.includes(sourceId));if(!s)throw fail('source_not_found');target.set('source',s.id);}
    else s={kind:CATEGORIES[original.get('kind')]?original.get('kind'):config.kind,collection:DISCIPLINES[original.get('collection')]?original.get('collection'):config.collection};
    if(!CATEGORIES[s?.kind]||!DISCIPLINES[s?.collection])throw fail('invalid_scope');
    if(Object.hasOwn(TOPICS,original.get('subject')))target.set('topic',original.get('subject'));
    const lang=original.get('lang');if(['ko','en'].includes(lang))target.set('lang',lang);
    if(s.kind==='contest')target.set('view','web');
    const base=`#/archive/${CATEGORIES[s.kind]}/${DISCIPLINES[s.collection]}`;navigate(base+(target.size?'?'+target:''));
  }
  async function boot(){
    const e=epoch,job=++bootstrapRequest;renderShell();
    try{
      if(config.resolveLegacy){await resolveLegacy();return;}
      if(!CATEGORIES[config.kind]||!DISCIPLINES[config.collection])throw fail('invalid_scope');
      loadStatus(e);
      // A deep-linked problem is independent of the whole library directory.
      if(params.has('problem')){await renderReader(params.get('problem'));return;}
      if(config.kind==='course'&&params.has('school')&&!params.has('source')&&['q','topic','stars','cursor'].some(k=>params.has(k))){navigate(href({school:null}),{replace:true});return;}
      if(params.has('source')&&config.kind!=='contest'){
        if(isFlat()){
          if(!sources.some(source=>source.id===params.get('source')))sources=await loadSources();if(!current(e)||job!==bootstrapRequest)return;
          if(!sources.some(source=>source.id===params.get('source')))throw fail('source_not_found');contents=null;
          if(params.has('chapter')){navigate(href({chapter:null,cursor:null}),{replace:true});return;}
        }else{
          contents=await loadContents(params.get('source'));if(!current(e)||job!==bootstrapRequest)return;
          if(contents.source_id!==params.get('source')){navigate(href({source:contents.source_id,chapter:params.has('chapter')?params.get('chapter'):null}),{replace:true});return;}
          sources=[contents.source];
          if(!inSelectedSchool(contents.source_id))throw fail('source_not_found');
          if(params.has('chapter')&&!contents.chapters.some(c=>c.chapter===params.get('chapter')))throw fail('source_not_found');
        }
      }else if(galleryLanding()||config.kind==='contest'){
        sources=await loadSources();if(!current(e)||job!==bootstrapRequest)return;
      }
      if(config.kind==='course'&&params.has('school')&&!selectedSchool())throw fail('source_not_found');
      if(config.kind==='contest'&&params.has('source')&&!sources.some(s=>s.id===params.get('source')))throw fail('source_not_found');
      filters();if(!galleryLanding()&&(config.kind==='contest'||isFlat()||!params.has('source')||params.has('chapter')||['q','topic','stars','cursor'].some(k=>params.has(k))))await renderResults();else message('');
    }catch(error){if(!isAbort(error)&&current(e)&&job===bootstrapRequest){message(errorText(error),true);$('[data-content]').innerHTML=`<button data-retry>${esc(tr('retry'))}</button>`;}}
  }
  function onClick(event){
    const toggle=event.target.closest?.('[data-toggle-toc]');if(toggle&&root.contains(toggle)){viewState(contents?.source_id).tocOpen=!viewState(contents?.source_id).tocOpen;updateTOCState();return;}
    const mode=event.target.closest?.('[data-search-mode]');if(mode&&root.contains(mode)){setSearchMode(mode.dataset.searchMode);return;}
    const retry=event.target.closest?.('[data-retry]');if(retry){abort();archiveReadSession(win,token).entries.clear();boot();return;}
    const a=event.target.closest?.('a');if(!a||!root.contains(a)||!a.getAttribute('href')?.startsWith('#/archive/')||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    event.preventDefault();if(a.closest('.al-toc')&&a.getAttribute('href').includes('chapter=')){viewState(contents?.source_id).searchScope='chapter';if(win.innerWidth<=760)viewState(contents?.source_id).tocOpen=false;}navigate(a.getAttribute('href'));
  }
  function onSubmit(event){
    if(!event.target.matches('[data-search]'))return;event.preventDefault();const form=new win.FormData(event.target),q=String(form.get('q')||'').trim();
    if(q.length>600||q.includes('\0')){message(tr('badQuery'),true);return;}
    const selected=form.has('source')?form.get('source'):params.get('source'),globalSchoolSearch=config.kind==='course'&&!selected&&(q||form.get('topic')||form.get('stars')),changes={q,topic:form.get('topic'),stars:form.get('stars'),source:selected,school:globalSchoolSearch?null:params.get('school'),problem:null,cursor:null};
    if(event.target.hasAttribute('data-source-search-form')&&selectedSearchScope()==='book')changes.chapter=null;
    const target=href(changes);identifyRequest++;candidateItems=null;
    if(target!==href()){navigate(target);return;}
    const waitingForChapter=params.has('source')&&config.kind!=='contest'&&!isFlat()&&!params.has('chapter')&&!['q','topic','stars','cursor'].some(key=>params.has(key));
    if(galleryLanding()||waitingForChapter){filters();message('');}else{message(tr('loading'));renderResults();}
  }
  function onChange(event){if(event.target.matches('[data-search-scope]')){if(!event.target.disabled)viewState().searchScope=event.target.value;return;}if(event.target.matches('[data-search] select')&&!event.target.closest('[data-source-search-form]'))event.target.form.requestSubmit();}
  function onKeyDown(event){const tab=event.target.closest?.('[data-search-mode]');if(!tab||!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;event.preventDefault();const mode=event.key==='Home'?'text':event.key==='End'?'ocr':tab.dataset.searchMode==='text'?'ocr':'text';setSearchMode(mode);$('[data-search-mode="'+mode+'"]')?.focus();}
  function onInput(event){if(event.target.matches('[data-source-query]'))renderDirectory();}
  function authChanged(){const next=String(config.getToken?.()||'');if(next===token)return;abort();token=next;archiveReadSession(win,token);status={};statusChecked=false;sources=[];contents=null;candidateItems=null;boot();}
  root.addEventListener('click',onClick);root.addEventListener('submit',onSubmit);root.addEventListener('change',onChange);root.addEventListener('input',onInput);root.addEventListener('keydown',onKeyDown);
  const mathResizeObserver=typeof win.ResizeObserver==='function'?new win.ResizeObserver(scheduleMathLayout):null;
  mathResizeObserver?.observe(root);win.addEventListener('resize',scheduleMathLayout);doc.fonts?.addEventListener?.('loadingdone',scheduleMathLayout);
  win.addEventListener('storage',authChanged);boot();
  return {
    dispose(){if(disposed)return;abort();disposed=true;for(const c of metadataControllers)c.abort();metadataControllers.clear();const session=archiveReadSession(win,token);for(const [key,entry]of session.entries)if(entry.pending&&entry.owner===root){entry.controller?.abort();session.entries.delete(key);}mathResizeObserver?.disconnect();win.removeEventListener('resize',scheduleMathLayout);doc.fonts?.removeEventListener?.('loadingdone',scheduleMathLayout);if(mathLayoutFrame)win.cancelAnimationFrame(mathLayoutFrame);win.removeEventListener('storage',authChanged);root.removeEventListener('click',onClick);root.removeEventListener('submit',onSubmit);root.removeEventListener('change',onChange);root.removeEventListener('input',onInput);root.removeEventListener('keydown',onKeyDown);root.remove();},
    update(next={}){if(disposed)return;const previous=config;config={...config,...next};const nextParams=cleanParams(config.params),newToken=String(config.getToken?.()||'');const scopeChanged=['kind','collection','lang','baseHash','resolveLegacy'].some(k=>previous[k]!==config[k])||newToken!==token,dataChanged=scopeChanged||nextParams.toString()!==params.toString();if(dataChanged){abort();params=nextParams;token=newToken;archiveReadSession(win,token);if(scopeChanged){status={};statusChecked=false;sources=[];contents=null;}candidateItems=null;boot();}else{root.dataset.theme=config.theme==='dark'?'dark':'light';updateThemeMedia();authChanged();}}
  };
}
