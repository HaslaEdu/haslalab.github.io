/* The problem bank in the Workshop's test maker (teach.js, 시험지 제작 → 문제은행에서 불러오기).
   A client of the public problem bank Worker (problem-bank/worker.mjs, its API in problem-bank/README.md) and of the
   members-only textbook routes behind it (problem-bank/private-textbooks.mjs), limited to the reads the picker needs:
     GET /api/problem-bank/sources, /search                    public: the sources and a page of matching questions
     GET /api/problem-bank/questions/:id, …/solutions          public: one statement with its admitted figures; the
                                                               stored solutions (asked for only when a problem goes in)
     GET /api/problem-bank/figures/:id                         public: an admitted figure
     GET /api/problem-bank/private-textbooks/books[/…]         members only: what the server returns for the signed-in
                                                               member (401 logged out, 403 not yet a member, the whole
                                                               page and PDF media never listed for members)
   The session token goes in the Authorization header only, never in a URL; no other host or path can be asked.
   A chosen problem becomes one of the paper's own problems (teach.js `own`): its statement, its figures as data URLs
   (so the paper prints and saves without the bank), its source as a cited source, the stored solution when there is one,
   and its origin: {kind:'bank', id} or {kind:'textbook', book, ordinal, members:true}. A members-only problem is never
   shared from the paper (teach.js leaves it out of 작품 공유 and of the thumbnail).
   window.HL_EXAM_BANK / module.exports: {API, client, fromBank, fromTextbook, pickVersion, pickSolution, sourceText,
   figureList, textbookMedia, isMembersOnly, SUBJECTS}. */
(function(root){
  'use strict';
  const API='https://haslalab-problem-bank.haslalab.workers.dev',PREFIX='/api/problem-bank';
  const QID=/^q_[a-f0-9]{64}$/,FID=/^f_[a-f0-9]{64}$/,SID=/^src_[a-f0-9]{64}$/;
  const BOOK=/^[a-z][a-z0-9-]{0,31}$/;
  const PATHS=new RegExp('^'+PREFIX.replace(/\//g,'\\/')+'\\/(?:sources|search|questions\\/q_[a-f0-9]{64}(?:\\/solutions)?|figures\\/f_[a-f0-9]{64}'+
    '|private-textbooks\\/books(?:\\/[a-z][a-z0-9-]{0,31}(?:\\/questions\\/[1-9]\\d{0,5}(?:\\/media\\/[1-9]\\d{0,5})?)?)?)$');
  const MAX_IMAGE=8*1024*1024,MAX_Q=12000,MAX_SOL=12000;
  const SUBJECTS={classical_mechanics:['고전역학','Classical mechanics'],electromagnetism:['전자기학','Electromagnetism'],thermodynamics:['열역학','Thermodynamics'],
    optics:['광학','Optics'],quantum_mechanics:['양자역학','Quantum mechanics'],relativity:['상대론','Relativity'],statistical_mechanics:['통계역학','Statistical mechanics'],
    oscillations_waves:['진동·파동','Oscillations and waves'],mathematical_methods:['수리물리','Mathematical methods'],astronomy_astrophysics:['천문·천체물리','Astronomy / astrophysics'],mixed:['종합','Mixed']};
  const str=(v,n)=>typeof v==='string'?v.slice(0,n):'';
  const fail=(code,status)=>Object.assign(new Error(code),{code,status});

  /** the client: token() gives the session token ('' when logged out); fetchFn is window.fetch (a stand-in in tests) */
  function client({token=()=>'',fetchFn=(...a)=>fetch(...a),base=API}={}){
    async function get(path,{image=false,signal}={}){
      const url=new URL(path,base);
      if(url.origin!==new URL(base).origin||!PATHS.test(url.pathname))throw fail('invalid_path');
      const t=token(),headers={};if(t)headers.Authorization='Bearer '+t;
      let r;try{r=await fetchFn(url.href,{method:'GET',headers,credentials:'omit',cache:'no-store',redirect:'error',signal});}
      catch(e){if(e?.name==='AbortError')throw e;throw fail('network');}
      if(!r.ok){let j={};try{j=await r.json();}catch(e){}throw fail(str(j.error,80)||'http_'+r.status,r.status);}
      if(image){const b=await r.blob();if(b.size>MAX_IMAGE||!/^image\/(?:png|jpeg|webp|svg\+xml)$/.test(b.type))throw fail('invalid_image');return b;}
      return r.json();
    }
    const qs=o=>{const p=new URLSearchParams();for(const [k,v] of Object.entries(o))if(v!==''&&v!=null)p.set(k,String(v));return p.toString();};
    return {
      sources:(o={})=>get(PREFIX+'/sources?'+qs({lang:o.lang||'ko',source_limit:o.limit||200,collection:o.collection})),
      /* text search pages by offset (at most 300 deep on the server); browsing without text pages by cursor */
      search:(o={})=>get(PREFIX+'/search?'+qs({lang:o.lang||'ko',limit:o.limit||20,q:o.q?String(o.q).slice(0,600):'',collection:o.collection,subject:o.subject,
        source:SID.test(o.source||'')?o.source:'',stars:o.stars,offset:o.q?o.offset:'',cursor:!o.q?o.cursor:''}),{signal:o.signal}),
      question:(id,lang)=>QID.test(id)?get(PREFIX+'/questions/'+id+'?'+qs({lang})):Promise.reject(fail('invalid_id')),
      solutions:(id,lang)=>QID.test(id)?get(PREFIX+'/questions/'+id+'/solutions?'+qs({lang})):Promise.reject(fail('invalid_id')),
      figure:url=>/^\/api\/problem-bank\/figures\/f_[a-f0-9]{64}$/.test(url||'')?get(url,{image:true}):Promise.reject(fail('invalid_path')),
      books:()=>get(PREFIX+'/private-textbooks/books'),
      bookItems:(book,{page=1,q=''}={})=>BOOK.test(book)?get(PREFIX+'/private-textbooks/books/'+book+'?'+qs({page:page>1?page:'',q:String(q).trim().slice(0,160)})):Promise.reject(fail('invalid_id')),
      bookQuestion:(book,ordinal)=>BOOK.test(book)&&Number.isInteger(ordinal)&&ordinal>0?get(PREFIX+'/private-textbooks/books/'+book+'/questions/'+ordinal):Promise.reject(fail('invalid_id')),
      media:url=>/^\/api\/problem-bank\/private-textbooks\/books\/[a-z][a-z0-9-]{0,31}\/questions\/[1-9]\d{0,5}\/media\/[1-9]\d{0,5}$/.test(url||'')?get(url,{image:true}):Promise.reject(fail('invalid_path')),
    };
  }

  /* ── a bank question → the paper's own problem ── */
  /** the statement in the page's language, else the other one */
  function pickVersion(q,lang){
    const vs=Array.isArray(q?.versions)?q.versions.filter(v=>v&&typeof v.text==='string'&&v.text.trim()):[];
    const sel=q?.selected_version&&typeof q.selected_version.text==='string'&&q.selected_version.text.trim()?q.selected_version:null;
    return (sel&&sel.language===lang?sel:null)||vs.find(v=>v.language===lang)||sel||vs[0]||null;
  }
  /** the first stored solution in the page's language, else in the other */
  function pickSolution(s,lang){
    const list=Array.isArray(s?.solutions)?s.solutions:[];
    for(const want of [lang,null])for(const x of list){const v=pickVersion(x,lang);if(v&&(!want||v.language===want))return {text:v.text,language:v.language,authorship:str(x.authorship,40),review:str(x.review_status,40)};}
    return null;
  }
  /** "Source title, No. 3" from what the bank returns, for the paper's cited source */
  function sourceText(q,lang){
    const title=str(q?.source?.title||q?.source_title||q?.source?.display_title,160).trim();
    const at=str(q?.original_number,60).trim()||str(q?.locator,80).trim();
    return [title,at?(lang==='en'?'No. ':'')+at+(lang==='en'?'':'번'):''].filter(Boolean).join(lang==='en'?', ':' ').slice(0,200);
  }
  /** the figures the reader shows: admitted, source-verified, by the bank's own figure URL */
  function figureList(q){
    return (Array.isArray(q?.figures)?q.figures:[]).filter(f=>f&&f.figure_review_status==='source_verified'&&/^\/api\/problem-bank\/figures\/f_[a-f0-9]{64}$/.test(f.url||'')).slice(0,6);
  }
  const clip=(t,n)=>{const s=String(t||'').trim();return s.length>n?s.slice(0,n-1).trimEnd()+'…':s;};
  /** q: the question payload; sol: pickSolution's result or null; figs: [{src,w,h}] already made into data URLs */
  function fromBank(q,{lang='ko',sol=null,figs=[]}={}){
    const v=pickVersion(q,lang);if(!v||!QID.test(q?.id||''))return null;
    const own={q:clip(v.text,MAX_Q),answer:'',unit:'',sol:sol?clip(sol.text,MAX_SOL):'',source:{kind:'cited',text:sourceText(q,lang)},
      origin:{kind:'bank',id:q.id,lang:v.language==='en'?'en':'ko'}};
    if(figs[0])own.fig=figs[0];if(figs.length>1)own.figs=figs.slice(1,6);
    return own;
  }
  /** the media of a members-only problem a member may read: figures always, the question's crop when there is no text */
  function textbookMedia(row,hasText){
    const m=(Array.isArray(row?.media)?row.media:[]).filter(x=>x&&/^\/api\/problem-bank\/private-textbooks\/books\/[a-z][a-z0-9-]{0,31}\/questions\/[1-9]\d{0,5}\/media\/[1-9]\d{0,5}$/.test(x.url||''));
    const figs=m.filter(x=>x.kind==='figure'||x.kind==='context_figure');
    return (hasText?figs:[...m.filter(x=>x.kind==='question_crop'),...figs]).slice(0,6);
  }
  function fromTextbook(row,{lang='ko',figs=[]}={}){
    if(!row||!BOOK.test(row.book?.id||'')||!Number.isInteger(row.ordinal))return null;
    const v=(lang==='en'?row.en:row.ko)?.text?(lang==='en'?row.en:row.ko):row.en?.text?row.en:row.ko?.text?row.ko:null;
    if(!v&&!figs.length)return null;
    const at=str(row.number,60).trim()||str(row.label,80).trim();
    const credit=row.credit?.source_url?' (CC BY-SA 4.0, '+row.credit.source_url+')':'';
    const own={q:v?clip(v.text,MAX_Q):'',answer:'',unit:'',sol:'',source:{kind:'cited',text:(str(row.book.title,140).trim()+(at?' '+at:'')+credit).slice(0,200)},
      origin:{kind:'textbook',book:row.book.id,ordinal:row.ordinal,members:true,lang:v===row.en?'en':'ko'}};
    if(figs[0])own.fig=figs[0];if(figs.length>1)own.figs=figs.slice(1,6);
    return own;
  }
  const isMembersOnly=own=>!!(own&&own.origin&&own.origin.members===true);

  const api={API,PREFIX,client,fromBank,fromTextbook,pickVersion,pickSolution,sourceText,figureList,textbookMedia,isMembersOnly,SUBJECTS,PATHS};
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root)root.HL_EXAM_BANK=api;
})(typeof window!=='undefined'?window:typeof globalThis!=='undefined'?globalThis:null);
