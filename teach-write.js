/* The Workshop's problem writer (#/workshop/make?tab=write), mounted by teach.js: window.HL_TEACH_WRITE.mount(box, ctx).

   It opens on the list of the member's drafts ("New problem", open, copy, delete). A draft is written in five steps —
   Question, Answer, Worked solution, Details, Review — and saved as it is typed: in this browser always, and in the
   member's storage (보관함, folder "문제 초안"/"Problem drafts", as a problem file that also carries the draft) when they
   are signed in. From the last step it goes to the Showcase (workshop-share.js) as a community problem, into the test
   paper (teach.js) or into storage. Each answerable part has an author-only box that grades a typed answer with the same
   function the Showcase and its server use (HL_MATH.verdict, math-input.js), so the author sees the solver's verdict.

   The draft, as describe() returns it and apply() takes it (plain JSON; every field optional in apply):
   {
     v: 2,
     title: string,                 shown in lists and the Showcase; made from the first words while titleAuto is true
     titleAuto: boolean,
     setup: string,                 the shared main setup, text with $…$ math (optional)
     fig: null | {src, w, h, alt, scene?},   a picture (data URL: SVG from the figure editor, PNG, JPEG or WebP);
                                    alt text is required before publishing
     parts: [Part, …],              1–8 parts, lettered (a), (b), … once there are two or a part has sub-parts
     sol: string,                   the worked solution (required)
     hints: [string, …],            up to 6 hints, text with $…$
     source: {kind: 'own'|'cited'|'permitted', text: string},   'cited' = adapted from; text names the source
     rating: null | integer 0–4000, difficulty; its band (Novice … Beyond olympiad) is shown beside it
     topic: '' | 'mechanics'|'em'|'thermal'|'optics'|'fluids'|'quantum'|'relativity'|'solid'|'nuclear'|'particle'|'astro'|'experiment'|'math'|'other'   (required)
     unit: string,                  the blueprint unit for the test paper (optional)
     rights: boolean                the author may share it, and anyone may solve and remix it (required)
   }
   Part (a sub-part has the same fields except subs):
   {
     q: string,                     the part's question, text with $…$
     label: string,                 a label of the author's own instead of a, b, … / i, ii, … ('' = automatic)
     kind: 'num'|'expr'|'mc',       a number with a unit, an expression, or multiple choice
     answer: string,                num: 9.8 or 3.0e8 · expr: 2*sqrt(g*L) (calculator syntax or LaTeX)
     unit: string,                  num only: m/s, kJ, …
     tol: number,                   num only: percent, 0–20, default 1
     conds: string,                 expr only: conditions on symbols where the formulas are compared, "m>0, theta<pi/2"
     choices: [string, …], correct: integer,   mc only: 2–8 choices and the index of the right one
     pts: number,                   points in a test paper, 0–100
     methods: [string, …],          method tags such as "Newton's laws" (up to 6)
     extra: {text: string, fig: null | {src, w, h, alt}},   more text, an equation or a picture shown with the part
     subs: [Part, …]                sub-parts a(i), a(ii), … (only on lettered parts; then the part itself has no answer)
   }
   window.HL_TEACH_WRITE.agent = {describe(), apply(draft, {merge = true}), add(drafts), snapshot(), restore(snapshot)}
   lets an agent read and fill the open draft: apply merges the given fields (parts and hints are replaced as a whole),
   saves, re-renders and returns the problems still in the way of publishing, each {code, step, where, message}; add puts
   new drafts in the list (an import, the AI chat's similar or new problems) and opens the first; snapshot and restore
   take the open draft and the list back to how they were (the chat's 되돌리기). */
(function(){
  'use strict';
  const STORE='hlTeachWriteDrafts',OLD_KEY='hlTeachWrite';
  const MAX_PARTS=8,MAX_SUBS=6,MAX_LEAVES=16,MAX_HINTS=6,MAX_CHOICES=8,MAX_DRAFTS=60,MAX_JSON=380000,FIG_MAX=290000;
  const STEPS=[['question','문제','Question'],['answer','답','Answer'],['solution','풀이','Worked solution'],['details','정보','Details'],['review','검토','Review']];
  const LEVELS=[['easy','쉬움','Easy'],['medium','보통','Medium'],['hard','어려움','Hard'],['olympiad','올림피아드','Olympiad']];
  const SOURCES=[['own','제가 직접 만들었어요','I wrote it'],['cited','다른 문제를 바꿔 만들었어요','Adapted from another problem'],['permitted','허락을 받고 옮겼어요','Used with permission']];
  const TOPICS=[['mechanics','역학','Mechanics'],['em','전자기','Electricity and magnetism'],['thermal','열 · 통계','Thermal and statistical'],['optics','광학','Optics'],
    ['fluids','유체역학','Fluid mechanics'],['quantum','양자역학','Quantum mechanics'],['relativity','상대론','Relativity'],['solid','고체물리','Solid-state physics'],
    ['nuclear','핵물리','Nuclear physics'],['particle','입자물리','Particle physics'],['astro','천체','Astrophysics'],['experiment','실험','Experiment'],['math','수학적 방법','Math methods'],['other','기타','Other']];
  const SHARE_TOPIC={math:'other',waves:'mechanics',modern:'quantum'};   /* older drafts' waves and modern go to their rating area */
  const BANDS=[[0,'입문','Novice'],[800,'초급','Beginner'],[1200,'중급','Intermediate'],[1600,'상급','Advanced'],[2000,'숙련','Expert'],[2400,'올림피아드','Olympiad'],
    [3000,'국제 올림피아드','International olympiad'],[3600,'최상위','Beyond olympiad']];
  const METHODS=[['뉴턴 법칙',"Newton's laws"],['자유물체도','Free-body diagram'],['에너지 보존','Energy conservation'],['운동량 보존','Momentum conservation'],['각운동량 보존','Angular momentum'],
    ['운동학','Kinematics'],['차원 분석','Dimensional analysis'],['가우스 법칙',"Gauss's law"],['키르히호프 법칙',"Kirchhoff's rules"],['이상 기체 법칙','Ideal gas law'],['스넬 법칙',"Snell's law"],['중첩','Superposition'],['근사','Approximation']];
  const KINDS=[['num','숫자와 단위','Number and unit'],['expr','식','Expression'],['mc','객관식','Multiple choice']];
  const CLOUD_FOLDERS=['문제 초안','Problem drafts'];
  const letter=i=>String.fromCharCode(97+i);
  const roman=i=>['i','ii','iii','iv','v','vi','vii','viii'][i]||String(i+1);
  const str=(v,n)=>typeof v==='string'?v.slice(0,n):'';
  const clamp=(v,lo,hi,d)=>{const x=typeof v==='number'?v:parseFloat(v);return Number.isFinite(x)?Math.max(lo,Math.min(hi,x)):d;};
  const clone=x=>JSON.parse(JSON.stringify(x));
  const MATH=()=>(typeof window!=='undefined'&&window.HL_MATH)||null;
  const uid=()=>'d'+Date.now().toString(36)+Math.random().toString(36).slice(2,7);

  /* ── the draft's shape ── */
  const blankPart=()=>({q:'',label:'',kind:'num',answer:'',unit:'',tol:1,conds:'',choices:['',''],correct:0,pts:3,methods:[],extra:{text:'',fig:null},subs:[]});
  const blank=()=>({v:2,title:'',titleAuto:true,setup:'',fig:null,parts:[blankPart()],sol:'',hints:[],source:{kind:'own',text:''},rating:null,topic:'',unit:'',rights:false});
  const FIG_RE=/^data:image\/(?:svg\+xml|png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/;
  function cleanFig(f,problems,where){
    if(f==null||f===false)return null;
    if(typeof f!=='object'||typeof f.src!=='string'||!FIG_RE.test(f.src)||f.src.length>FIG_MAX*1.4){problems&&problems.push({code:'bad_figure',where,message:'A picture must be a base64 data URL of SVG, PNG, JPEG or WebP, about 300 KB at most.'});return null;}
    const out={src:f.src,w:clamp(f.w,40,2000,800),h:clamp(f.h,20,3000,400),alt:str(f.alt,300)};
    if(f.scene&&typeof f.scene==='object')out.scene=f.scene;
    return out;
  }
  function cleanPart(x,sub,problems,where){
    const p=blankPart();if(!x||typeof x!=='object'){problems&&problems.push({code:'bad_part',where,message:'A part must be an object.'});return p;}
    p.q=str(x.q,1000);p.label=str(x.label,12).trim();
    p.kind=KINDS.some(k=>k[0]===x.kind)?x.kind:(x.kind!=null&&problems&&problems.push({code:'bad_kind',where,message:"kind must be 'num', 'expr' or 'mc'."}),guessKind(x.answer));
    p.answer=str(x.answer,400);p.unit=str(x.unit,24);p.tol=clamp(x.tol,0,20,1);p.conds=str(x.conds,200);p.pts=clamp(x.pts,0,100,3);
    if(Array.isArray(x.choices)&&x.choices.length){p.choices=x.choices.slice(0,MAX_CHOICES).map(c=>str(c,300));while(p.choices.length<2)p.choices.push('');}
    p.correct=Number.isInteger(x.correct)&&x.correct>=0&&x.correct<p.choices.length?x.correct:0;
    p.methods=(Array.isArray(x.methods)?x.methods:typeof x.methods==='string'?x.methods.split(','):[]).map(m=>str(m,40).trim()).filter(Boolean).slice(0,6);
    const e=x.extra&&typeof x.extra==='object'?x.extra:{};p.extra={text:str(e.text,2000),fig:cleanFig(e.fig,problems,where+'.extra.fig')};
    p.subs=[];
    if(!sub&&Array.isArray(x.subs)){if(x.subs.length>MAX_SUBS)problems&&problems.push({code:'too_many_subs',where,message:`At most ${MAX_SUBS} sub-parts.`});
      p.subs=x.subs.slice(0,MAX_SUBS).map((s,j)=>cleanPart(s,true,problems,where+'.subs['+j+']'));}
    else if(sub&&Array.isArray(x.subs)&&x.subs.length)problems&&problems.push({code:'nested_subs',where,message:'A sub-part cannot have sub-parts.'});
    return p;
  }
  const guessKind=a=>{const s=String(a||'').trim();return !s||/^[-+−]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?$/i.test(s)||/^[-+]?[\d.]+\s*(?:\\times|×|\*)\s*10\^/.test(s)?'num':'expr';};
  /** any object → a well-formed draft, with what had to be dropped or fixed listed as problems */
  function normalize(raw,problems=[]){
    const d=blank();if(!raw||typeof raw!=='object'){problems.push({code:'bad_draft',where:'',message:'The draft must be an object.'});return d;}
    d.title=str(raw.title,120);d.titleAuto=raw.titleAuto!=null?!!raw.titleAuto:!d.title.trim();
    d.setup=str(raw.setup,4000);d.fig=cleanFig(raw.fig,problems,'fig');d.sol=str(raw.sol,6000);
    if(Array.isArray(raw.parts)&&raw.parts.length){if(raw.parts.length>MAX_PARTS)problems.push({code:'too_many_parts',where:'parts',message:`At most ${MAX_PARTS} parts.`});
      d.parts=raw.parts.slice(0,MAX_PARTS).map((p,i)=>cleanPart(p,false,problems,'parts['+i+']'));}
    else if(raw.parts!=null)problems.push({code:'bad_parts',where:'parts',message:'parts must be a non-empty list.'});
    d.hints=(Array.isArray(raw.hints)?raw.hints:[]).slice(0,MAX_HINTS).map(h=>str(h,2000));
    const s=raw.source&&typeof raw.source==='object'?raw.source:{};d.source={kind:SOURCES.some(x=>x[0]===s.kind)?s.kind:'own',text:str(s.text,200)};
    if(raw.rating==null||raw.rating==='')d.rating=null;else{const r=Math.round(+raw.rating);if(Number.isFinite(r)&&r>=0&&r<=4000)d.rating=r;else{d.rating=null;problems.push({code:'bad_rating',where:'rating',message:'rating must be a whole number from 0 to 4000.'});}}
    const tp=({waves:'mechanics',modern:'quantum'})[raw.topic]||raw.topic;d.topic=TOPICS.some(t=>t[0]===tp)?tp:'';if(tp&&!d.topic)problems.push({code:'bad_topic',where:'topic',message:'Unknown topic.'});
    d.unit=str(raw.unit,40);d.rights=raw.rights===true;
    if(d.titleAuto)d.title=autoTitle(d);
    return d;
  }

  /* ── what is answered: parts without sub-parts, and every sub-part ── */
  const lettered=d=>d.parts.length>1||d.parts.some(p=>p.subs.length);
  const partLabel=(d,pi)=>d.parts[pi].label||(lettered(d)?letter(pi):'');
  const subLabel=(d,pi,si)=>d.parts[pi].subs[si].label||roman(si);
  function leaves(d){
    const out=[];
    d.parts.forEach((p,pi)=>{const pl=partLabel(d,pi);
      if(p.subs.length)p.subs.forEach((s,si)=>out.push({part:s,pi,si,label:`${pl}(${subLabel(d,pi,si)})`,lead:si===0?p.q:''}));
      else out.push({part:p,pi,si:-1,label:pl,lead:''});});
    return out;
  }
  const shown=l=>l?(l.includes('(')?l:`(${l})`):'';
  /* the first words of the setup or the first part's question, without the math markup */
  function autoTitle(d){
    const text=[d.setup,...d.parts.map(p=>p.q)].find(t=>String(t||'').trim())||'';
    const plain=text.replace(/\$\$?([^$]*)\$\$?/g,(m,x)=>x.replace(/\\[a-zA-Z]+/g,'').replace(/[{}^_]/g,'')).replace(/\s+/g,' ').trim();
    if(!plain)return '';
    const words=plain.split(' ');let out='';for(const w of words){if((out+' '+w).trim().length>60)break;out=(out+' '+w).trim();}
    return (out||plain.slice(0,60)).replace(/[,.;:!?]+$/,'');
  }
  const bandOf=r=>Number.isInteger(r)?BANDS.filter(b=>r>=b[0]).pop():null;
  const levelOf=r=>!Number.isInteger(r)?'medium':r<1150?'easy':r<1450?'medium':r<1750?'hard':'olympiad';

  /* ── the checklist: what stands between the draft and publishing ── */
  function check(d,M=MATH()){
    const out=[],add=(code,step,where,ko,en)=>out.push({code,step,where,ko,en,message:en});
    if(!d.setup.trim()&&!d.parts.some(p=>p.q.trim()||p.subs.some(s=>s.q.trim()))&&!d.fig)add('question','question','setup','문제를 쓰세요.','Write the question.');
    if(!d.title.trim())add('title','question','title','제목을 정하세요.','Give it a title.');
    if(d.fig&&!d.fig.alt.trim())add('alt','question','fig.alt','그림 설명(대체 텍스트)을 쓰세요. 그림을 볼 수 없는 사람도 풀 수 있게요.','Describe the picture (alt text) so people who cannot see it can still solve the problem.');
    d.parts.forEach((p,pi)=>{if(p.extra.fig&&!p.extra.fig.alt.trim())add('alt','question',`parts[${pi}].extra.fig.alt`,`${shown(partLabel(d,pi))} 그림 설명을 쓰세요.`,`Describe the picture in part ${shown(partLabel(d,pi))}.`);
      p.subs.forEach((s,si)=>{if(s.extra.fig&&!s.extra.fig.alt.trim())add('alt','question',`parts[${pi}].subs[${si}].extra.fig.alt`,`${partLabel(d,pi)}(${subLabel(d,pi,si)}) 그림 설명을 쓰세요.`,`Describe the picture in part ${partLabel(d,pi)}(${subLabel(d,pi,si)}).`);});});
    const ls=leaves(d);
    if(ls.length>MAX_LEAVES)add('too_many','question','parts',`답할 칸은 ${MAX_LEAVES}개까지예요.`,`At most ${MAX_LEAVES} answers.`);
    ls.forEach(l=>{const p=l.part,tag=l.label?shown(l.label)+' ':'',where=l.si<0?`parts[${l.pi}]`:`parts[${l.pi}].subs[${l.si}]`;
      if(p.kind==='mc'){const filled=p.choices.filter(c=>c.trim()).length;
        if(filled<2||!String(p.choices[p.correct]||'').trim())add('answer','answer',where,tag+'보기를 두 개 이상 쓰고 정답을 고르세요.',tag+'Write at least two choices and mark the right one.');return;}
      if(!p.answer.trim()){add('answer','answer',where,tag+'답을 쓰세요.',tag+'Give the answer.');return;}
      if(M&&!M.answerSpec(p.answer,p.kind==='num'?p.unit:'')){add('answer','answer',where,tag+'답을 읽을 수 없어요. 숫자나 식으로 쓰세요 (예: 9.8, 2*sqrt(g*L)).',tag+'The answer cannot be read. Write a number or a formula (9.8, 2*sqrt(g*L)).');return;}
      if(M){const spec=M.answerSpec(p.answer,p.kind==='num'?p.unit:'');
        if(p.kind==='num'&&spec.kind!=='num')add('answer','answer',where,tag+'숫자 답에 기호가 있어요. 식으로 바꾸거나 숫자만 쓰세요.',tag+'This number answer has symbols in it. Switch to "Expression" or write a number.');
        if(p.kind==='expr'&&p.conds.trim()&&M.parseConds&&M.parseConds(p.conds).bad.length)add('conds','question',where,tag+'조건을 읽을 수 없어요. 예: m>0, theta<pi/2',tag+'The conditions cannot be read. Example: m>0, theta<pi/2');}
    });
    if(!d.sol.trim())add('solution','solution','sol','풀이를 쓰세요.','Write the worked solution.');
    if(d.source.kind!=='own'&&!d.source.text.trim())add('source','details','source.text','출처를 적어 주세요.','Name the source.');
    if(!Number.isInteger(d.rating))add('rating','details','rating','난이도 점수를 정하세요 (0–4000).','Set a difficulty rating (0–4000).');
    if(!d.topic)add('topic','details','topic','분야를 고르세요.','Pick a topic.');
    if(!d.rights)add('rights','details','rights','공유할 권리가 있다는 칸에 표시하세요.','Tick the box that says you may share it.');
    try{if(JSON.stringify(toOwn(d)).length>MAX_JSON)add('too_large','question','fig','그림이 너무 커요. 더 작은 그림을 쓰세요.','The pictures are too large. Use smaller ones.');}catch(e){}
    return out;
  }

  /* ── the problem as the paper, storage and the Showcase keep it (teach.js's own problem, workshop-share.js's cleanSet) ── */
  function toOwn(d,opts={}){
    const ls=leaves(d).slice(0,MAX_LEAVES),single=ls.length===1&&!lettered(d);
    const parts=ls.map(l=>{const p=l.part,o={q:str(p.q,1000),answer:'',unit:'',tol:p.kind==='num'?clamp(p.tol,0,20,1):1,pts:clamp(p.pts,0,100,3),kind:p.kind};
      if(l.label)o.label=l.label;if(l.lead)o.lead=str(l.lead,1000);
      if(p.kind==='mc'){o.choices=p.choices.slice(0,MAX_CHOICES).map(c=>str(c,300));o.correct=p.correct;o.answer=str(p.choices[p.correct],400);}
      else{o.answer=str(p.answer,400);if(p.kind==='num')o.unit=str(p.unit,24);else if(p.conds.trim())o.conds=str(p.conds,200);}
      if(p.methods.length)o.methods=p.methods.slice(0,6);
      if(p.extra.text.trim()||p.extra.fig){o.extra={};if(p.extra.text.trim())o.extra.text=p.extra.text;if(p.extra.fig)o.extra.fig={src:p.extra.fig.src,w:p.extra.fig.w,h:p.extra.fig.h,alt:p.extra.fig.alt};}
      return o;});
    let q=d.setup.trim();
    if(!q&&single){q=parts[0].q;parts[0].q='';}
    if(!q)q=d.title.trim()||(d.fig?'(그림)':'');
    const ansText=p=>p.answer+(p.unit?' '+p.unit:'');
    const own={q:str(q,4000),sol:str(d.sol,6000),answer:parts.length===1?parts[0].answer:parts.map(p=>`${shown(p.label)} ${ansText(p)}`).join('; ').slice(0,400),unit:parts.length===1?parts[0].unit:'',
      parts,level:levelOf(d.rating),source:{kind:d.source.kind,text:str(d.source.text,200)}};
    if(d.title.trim())own.title=str(d.title,120);
    if(d.hints.some(h=>h.trim()))own.hints=d.hints.filter(h=>h.trim()).slice(0,MAX_HINTS);
    if(Number.isInteger(d.rating))own.rating=d.rating;
    if(d.topic)own.topic=d.topic;
    if(d.rights)own.rights=true;
    if(d.fig)own.fig={src:d.fig.src,w:d.fig.w,h:d.fig.h,alt:d.fig.alt,...(d.fig.scene?{scene:d.fig.scene}:{})};
    if(opts.community)own.community=true;
    return own;
  }
  /* back from a paper item, a stored problem or a shared one: an older problem is one part; a(i), a(ii) are put back
     under (a) */
  function fromOwn(o){
    const d=blank();if(!o||typeof o!=='object')return d;
    const START={easy:1000,medium:1300,hard:1600,olympiad:1900};
    const raw={title:o.title||'',setup:o.q&&o.q!==o.title?o.q:'',sol:o.sol||'',fig:o.fig||null,hints:o.hints||[],source:o.source,
      rating:Number.isInteger(o.rating)?o.rating:START[o.level]??null,topic:o.topic||'',rights:o.rights===true};
    const flat=Array.isArray(o.parts)&&o.parts.length?o.parts:Array.isArray(o.choices)&&o.choices.length?[{kind:'mc',choices:o.choices,correct:o.correct}]:[{answer:o.answer||'',unit:o.unit||''}];
    const parts=[],byLabel=new Map();
    flat.forEach((x,i)=>{const m=/^(.+?)\((.+)\)$/.exec(x.label||'');
      if(m){let host=byLabel.get(m[1]);if(!host){host={...blankPart(),q:x.lead||'',label:/^[a-z]$/.test(m[1])&&m[1]===letter(parts.length)?'':m[1],subs:[]};byLabel.set(m[1],host);parts.push(host);}
        host.subs.push({...x,label:m[2]===roman(host.subs.length)?'':m[2],kind:x.kind||guessKind(x.answer)});}
      else{const label=x.label&&x.label!==letter(parts.length)?x.label:'';const p={...x,label,kind:x.kind||guessKind(x.answer)};parts.push(p);if(x.label)byLabel.set(x.label,p);}});
    raw.parts=parts;
    raw.titleAuto=!o.title;
    return normalize(raw);
  }

  /* ── a typed answer, graded exactly as the Showcase grades it ── */
  function verdictFor(p,input,M=MATH()){
    if(!M)return{state:'empty'};
    if(p.kind==='mc'){const i=parseInt(input,10);return Number.isInteger(i)?{state:i===p.correct?'correct':'wrong'}:{state:'empty'};}
    const spec=M.answerSpec(p.answer,p.kind==='num'?p.unit:'');if(!spec)return{state:'form'};
    return (M.verdict||M.grade)(input,spec,(p.kind==='num'?clamp(p.tol,0,20,1)||1:1)/100,{conds:p.kind==='expr'?p.conds:''});
  }
  function verdictText(g,ko,M=MATH()){
    const x=M&&M.STATES[g.state],T=(a,b)=>ko?a:b;let s=x?T(x[0],x[1]):'';
    if(g.state==='vars'&&g.meant&&Object.keys(g.meant).length)s+=' '+Object.entries(g.meant).map(([a,b])=>T(`${a} 대신 ${b}를 뜻했나요?`,`Did you mean ${b} for ${a}?`)).join(' ');
    else if(g.state==='vars'&&g.used&&g.used.length)s+=' ('+g.used.join(', ')+')';
    if(g.state==='ambiguous'&&g.suggest)s+=' '+T(`이렇게 쓰면 정답이에요: ${g.suggest}`,`Written as ${g.suggest} it is right.`);
    return s;
  }

  /* ── the list of drafts in this browser ── */
  function loadStore(){
    let s=null;try{s=JSON.parse(localStorage.getItem(STORE)||'null');}catch(e){}
    if(!s||!Array.isArray(s.items))s={v:2,open:null,items:[]};
    s.items=s.items.filter(x=>x&&typeof x.id==='string'&&x.draft&&typeof x.draft==='object').map(x=>({...x,draft:normalize(x.draft)}));
    /* the writer's one draft from before there was a list */
    try{const old=JSON.parse(localStorage.getItem(OLD_KEY)||'null');
      if(old&&old.own&&Array.isArray(old.own.parts)){const d=fromOwn(old.own);
        if(d.setup.trim()||d.parts.some(p=>p.answer||p.q))s.items.unshift({id:uid(),at:Date.now(),draft:d,paperKey:old.key||null,cloud:null,shared:null});
        localStorage.removeItem(OLD_KEY);saveStore(s);}}catch(e){}
    return s;
  }
  function saveStore(s){try{localStorage.setItem(STORE,JSON.stringify({v:2,open:s.open,items:s.items.slice(0,MAX_DRAFTS)}));return true;}catch(e){return false;}}

  /* ── a picture the member picks, pastes or drops: made small enough to share (≈300 KB) ── */
  function readImage(file){
    return new Promise((ok,no)=>{
      if(!file||!/^image\/(?:png|jpeg|webp|gif)$/.test(file.type)){no(new Error('type'));return;}
      const fr=new FileReader();fr.onerror=()=>no(new Error('read'));
      fr.onload=()=>{const src=String(fr.result);
        const img=new Image();img.onerror=()=>no(new Error('read'));
        img.onload=()=>{const w0=img.naturalWidth||800,h0=img.naturalHeight||500;
          if(file.type!=='image/gif'&&src.length<=FIG_MAX*1.3&&w0<=1600){ok({src,w:w0,h:h0});return;}
          try{let scale=Math.min(1,1200/w0),q=0.86,out='';
            for(let k=0;k<8;k++){const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w0*scale));c.height=Math.max(1,Math.round(h0*scale));const g=c.getContext('2d');
              g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(img,0,0,c.width,c.height);out=c.toDataURL('image/jpeg',q);
              if(out.length<=FIG_MAX*1.3){ok({src:out,w:c.width,h:c.height});return;}q=Math.max(0.5,q-0.1);scale*=0.8;}
            no(new Error('size'));}catch(e){no(e);}};
        img.src=src;};
      fr.readAsDataURL(file);});
  }

  let live=null;   /* the mounted writer, for the agent API */

  function mount(box,ctx){
    const {ko,esc,M}=ctx,T=(k,e)=>ko?k:ctx.LX(e),L=ko?'ko':'en';
    const store=loadStore();
    const st={view:'list',step:0,entry:null,cloudList:null,cloudErr:'',status:'saved'};
    if(ctx.edit){const e={id:uid(),at:Date.now(),draft:fromOwn(ctx.edit.own),paperKey:ctx.edit.key||null,cloud:null,shared:null};store.items.unshift(e);openEntry(e);}
    const entryOf=id=>store.items.find(x=>x.id===id);
    function openEntry(e){st.entry=e;st.view='edit';st.step=0;store.open=e.id;saveStore(store);}
    const d=()=>st.entry.draft;

    /* ── saving: this browser at once, the member's storage a moment later ── */
    let tLocal=0,tCloud=0,cloudBusy=false,cloudAgain=false;
    const signedIn=()=>!!(ctx.cloud&&ctx.cloud.on());
    function changed(){
      if(!st.entry)return;st.entry.at=Date.now();
      if(d().titleAuto){d().title=autoTitle(d());const t=box.querySelector('#twTitle');if(t&&document.activeElement!==t)t.value=d().title;}
      setStatus('saving');clearTimeout(tLocal);
      tLocal=setTimeout(()=>{const ok=saveStore(store);if(!ok){setStatus('full');return;}
        if(signedIn()){clearTimeout(tCloud);tCloud=setTimeout(cloudSave,2000);}else setStatus('saved');},300);
    }
    async function cloudSave(){
      const e=st.entry;if(!e||!signedIn())return;
      if(cloudBusy){cloudAgain=true;return;}cloudBusy=true;setStatus('saving');
      try{const name=((e.draft.title||T('제목 없는 문제','Untitled problem')).replace(/[\\/:*?"<>|\u0000-\u001f]+/g,' ').trim().slice(0,60)||'problem')+'.json';
        const f=await ctx.cloud.put({id:e.cloud?.id,name,folder:CLOUD_FOLDERS[ko?0:1],data:{format:'haslalab-problem',version:2,saved_at:Date.now(),item:{pts:totalPts(e.draft),own:toOwn(e.draft)},draft:e.draft}});
        if(f&&f.id){e.cloud={id:f.id,at:f.updated_at||Date.now()};saveStore(store);}
        setStatus('saved');}
      catch(x){setStatus('cloudErr',x&&(x.code||x.message));}
      finally{cloudBusy=false;if(cloudAgain){cloudAgain=false;cloudSave();}}
    }
    function setStatus(s,why){st.status=s;const el=box.querySelector('#twStatus');if(!el)return;
      el.dataset.st=s;el.textContent=s==='saving'?T('저장 중…','Saving…'):s==='full'?T('이 브라우저에 저장할 공간이 없어요. 그림을 줄이거나 다른 초안을 지우세요.','This browser has no room left. Use a smaller picture or delete another draft.')
        :s==='cloudErr'?T('이 기기에는 저장했어요. 계정에는 저장하지 못했어요.','Saved on this device. Could not save to your account.')+(why?` (${why})`:'')
        :signedIn()?T('모든 변경 사항이 저장됨','All changes saved'):T('모든 변경 사항이 이 기기에 저장됨','All changes saved on this device');}
    const totalPts=w=>leaves(w).reduce((a,l)=>a+(+l.part.pts||0),0)||3;

    /* ── the list ── */
    const when=ms=>{try{return new Date(ms).toLocaleString(ko?'ko-KR':'en-GB',{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'});}catch(e){return '';}};
    function paintList(){
      const items=[...store.items].sort((a,b)=>b.at-a.at);
      const localCloud=new Set(items.map(x=>x.cloud?.id).filter(Boolean));
      const remote=(st.cloudList||[]).filter(f=>!localCloud.has(f.id));
      box.innerHTML=`<div class="tw"><div class="tw-listhead"><h2>${T('내 문제 초안','My problem drafts')}</h2><button type="button" class="primary" data-act="new">${T('새 문제','New problem')}</button></div>
        <p class="note">${T('쓰는 동안 저절로 저장돼요. 로그인하면 보관함의 ‘문제 초안’ 폴더에도 저장되어 다른 기기에서 이어 쓸 수 있어요.','Drafts save as you type. When you are logged in they are also kept in the "Problem drafts" folder of your storage, so you can carry on from another device.')}</p>
        ${items.length?`<ul class="tw-drafts">${items.map(e=>{const c=check(e.draft,M).length;return `<li class="tw-draft"><div class="tw-dmain"><b>${esc(e.draft.title||T('제목 없는 문제','Untitled problem'))}</b>
          <span class="tw-dmeta">${esc(when(e.at))} · ${c?T(`남은 일 ${c}개`,`${c} things left`):T('공개할 준비 됨','Ready to publish')}${e.paperKey?' · '+T('시험지에 있음','In the paper'):''}${e.shared?.id?' · '+T('공개됨','Published'):''}${e.cloud?.id?' · '+T('계정에 저장됨','In your account'):''}</span></div>
          <div class="tw-dacts"><button type="button" data-act="open" data-id="${esc(e.id)}">${T('열기','Open')}</button><button type="button" data-act="dup" data-id="${esc(e.id)}">${T('복사','Copy')}</button><button type="button" data-act="del" data-id="${esc(e.id)}">${T('삭제','Delete')}</button></div></li>`;}).join('')}</ul>`
          :`<p class="empty">${T('아직 초안이 없어요. ‘새 문제’로 시작하세요.','No drafts yet. Start with "New problem".')}</p>`}
        ${remote.length?`<h3>${T('계정에만 있는 초안','Drafts only in your account')}</h3><ul class="tw-drafts">${remote.map(f=>`<li class="tw-draft"><div class="tw-dmain"><b>${esc(String(f.name||'').replace(/\.json$/,''))}</b><span class="tw-dmeta">${esc(when(f.updated_at))}</span></div>
          <div class="tw-dacts"><button type="button" data-act="open-cloud" data-file="${esc(f.id)}">${T('열기','Open')}</button></div></li>`).join('')}</ul>`:''}
        ${st.cloudErr?`<p class="note bad">${esc(st.cloudErr)}</p>`:''}</div>`;
      ctx.height&&ctx.height();
    }
    async function loadCloudList(){
      if(!signedIn()||st.cloudList)return;
      try{const files=await ctx.cloud.list();st.cloudList=(files||[]).filter(f=>CLOUD_FOLDERS.includes(f.folder));}
      catch(e){st.cloudList=[];st.cloudErr=T('계정의 초안을 불러오지 못했어요.','Could not load the drafts in your account.');}
      if(st.view==='list')paintList();
    }

    /* ── the editor ── */
    const field=(f,val,attrs='')=>`data-f="${f}" ${attrs} value="${esc(val)}"`;
    const rich=(f,val,label,rows=3,ph='')=>`<div class="tw-field"><label class="fld"><span>${label}</span><textarea data-f="${f}" data-rich rows="${rows}" maxlength="${f==='sol'?6000:f==='setup'?4000:2000}" placeholder="${esc(ph)}">${esc(val)}</textarea></label><div class="tw-prev" aria-live="polite"></div></div>`;
    function figBlock(fig,where,label){
      return `<div class="tw-figbox" data-drop="${where}">${fig?`<figure class="tw-fig"><img src="${fig.src}" width="${+fig.w}" height="${+fig.h}" alt="${esc(fig.alt)}"></figure>
          <label class="fld"><span>${T('그림 설명 (대체 텍스트, 공개 전 필수)','Picture description (alt text, needed to publish)')}</span><input data-f="${where==='main'?'fig.alt':'extra.fig.alt'}" maxlength="300" value="${esc(fig.alt)}" placeholder="${T('예: 경사각 30°인 빗면 위의 나무 토막','e.g. a block on a 30° incline')}"></label>`
        :`<p class="tw-dropnote">${label}</p>`}
        <div class="row"><label class="btnlike"><input type="file" accept="image/png,image/jpeg,image/webp,image/gif" data-file="${where}" hidden>${fig?T('다른 그림 고르기','Choose another picture'):T('그림 고르기','Choose a picture')}</label>
          ${where==='main'?`<button type="button" data-act="fig-editor">${T('그림 편집기에서 가져오기','From the figure editor')}</button>`:''}${where==='main'&&fig&&fig.scene&&ctx.editFigure?`<button type="button" data-act="fig-edit">${T('그림 편집기에서 고치기','Edit in the figure editor')}</button>`:''}${fig?`<button type="button" data-act="fig-del" data-where="${where}">${T('그림 빼기','Remove picture')}</button>`:''}</div>
        ${where==='main'&&fig&&fig.scene&&ctx.editFigure?`<p class="note">${T('그림 편집기에서 고친 뒤 이 화면으로 돌아와 ‘그림 편집기에서 가져오기’ → ‘현재 브라우저 작업’을 고르면 고친 그림으로 바뀌어요.','After editing, come back here and choose "From the figure editor" → "Current browser draft" to use the edited figure.')}</p>`:''}</div>`;
    }
    function moreOptions(p,isSub){
      return `<details class="tw-more"${p.label||p.methods.length||p.extra.text||p.extra.fig||p.conds?' open':''}><summary>${T('더 보기','More options')}</summary>
        <div class="tw-grid2"><label class="fld"><span>${T('이름표 (비우면 자동)','Label (blank for automatic)')}</span><input ${field('label',p.label,'maxlength="12"')}></label>
          <label class="fld"><span>${T('배점','Points')}</span><input ${field('pts',p.pts,'inputmode="decimal"')}></label></div>
        ${isSub===null?'':`<label class="fld"><span>${T('쓰는 방법 태그 (쉼표로 나눔)','Method tags (comma-separated)')}</span><input ${field('methods',p.methods.join(', '),'list="twMethods" maxlength="250"')} placeholder="${T('예: 뉴턴 법칙, 에너지 보존',"e.g. Newton's laws, Energy conservation")}"></label>
        <div class="tw-grid2"><label class="fld"><span>${T('허용 오차 % (숫자 답)','Tolerance % (number answers)')}</span><input ${field('tol',p.tol,'inputmode="decimal"')}></label>
          <label class="fld"><span>${T('기호의 조건 (식 답)','Conditions on symbols (expression answers)')}</span><input ${field('conds',p.conds,'maxlength="200" spellcheck="false"')} placeholder="m>0, theta<pi/2"></label></div>
        ${rich('extra.text',p.extra.text,T('덧붙일 글이나 식','Extra text or equation'),2)}
        ${figBlock(p.extra.fig,'extra',T('이 문항에만 쓰는 그림을 고르거나, 붙여 넣거나, 끌어다 놓으세요.','Choose, paste or drop a picture for this part only.'))}`}</details>`;
    }
    function stepQuestion(w){
      const many=lettered(w);
      return `<section class="tw-card"><div class="tw-grid2 tw-titlerow"><label class="fld"><span>${T('제목','Title')}</span><input id="twTitle" data-f="title" maxlength="120" value="${esc(w.title)}"></label>
          <p class="note">${w.titleAuto?T('문제의 첫 낱말로 자동으로 정해져요. 고쳐 써도 됩니다.','Made from the first words of the problem. You can change it.'):`<button type="button" data-act="title-auto">${T('자동 제목 쓰기','Use the automatic title')}</button>`}</p></div></section>
        <section class="tw-card"><h3>${T('공통 설명 (선택)','Main setup (optional)')}</h3><p class="note">${T('모든 문항에 함께 쓰이는 상황을 적어요. 수식은 <code>$…$</code>로 쓰거나 ‘수식 입력’ 버튼, Alt+=를 쓰세요.','The situation all parts share. Write math as <code>$…$</code>, or use the Equation button or Alt+=.')}</p>
          ${rich('setup',w.setup,T('공통 설명','Main setup'),4,T('예: 질량 $m$인 공을 높이 $h$에서 가만히 놓았다.','e.g. A ball of mass $m$ is released from rest at height $h$.'))}</section>
        <section class="tw-card"><h3>${T('그림','Picture')}</h3>${figBlock(w.fig,'main',T('그림을 고르거나, 여기에 붙여 넣거나(Ctrl+V), 끌어다 놓으세요.','Choose a picture, paste it here (Ctrl+V) or drop it here.'))}</section>
        <section class="tw-card"><h3>${T('문항','Parts')}</h3>
          ${w.parts.map((p,pi)=>`<div class="tw-part" data-pi="${pi}"><div class="tw-phead"><b>${many?esc(shown(partLabel(w,pi))):T('문항','Question')}</b>${w.parts.length>1?`<button type="button" class="tw-x" data-act="del-part">${T('이 문항 지우기','Remove this part')}</button>`:''}</div>
            ${rich('q',p.q,many?T('이 문항의 질문','This part\'s question'):T('질문','Question'),3)}
            ${moreOptions(p,p.subs.length?null:false)}
            ${p.subs.map((s,si)=>`<div class="tw-sub" data-si="${si}"><div class="tw-phead"><b>${esc(partLabel(w,pi))}(${esc(subLabel(w,pi,si))})</b><button type="button" class="tw-x" data-act="del-sub">${T('지우기','Remove')}</button></div>
              ${rich('q',s.q,T('작은 문항의 질문','Sub-part question'),2)}${moreOptions(s,false)}</div>`).join('')}
            ${many?`<button type="button" data-act="add-sub"${p.subs.length>=MAX_SUBS||leaves(w).length>=MAX_LEAVES?' disabled':''}>${T(`+ 작은 문항 ${partLabel(w,pi)}(${roman(p.subs.length)})`,`+ Sub-part ${partLabel(w,pi)}(${roman(p.subs.length)})`)}</button>`:''}</div>`).join('')}
          <div class="row"><button type="button" data-act="add-part"${w.parts.length>=MAX_PARTS||leaves(w).length>=MAX_LEAVES?' disabled':''}>${T(`+ 문항 (${letter(w.parts.length)}) 추가`,`+ Add part (${letter(w.parts.length)})`)}</button></div>
          ${many?'':`<p class="note">${T('문항을 둘 이상 만들면 (a), (b)로 이름이 붙고, 각 문항에 a(i), a(ii) 같은 작은 문항을 넣을 수 있어요.','With two or more parts they are lettered (a), (b), …, and each lettered part can have sub-parts a(i), a(ii), ….')}</p>`}</section>`;
    }
    function gradedAs(p){
      if(p.kind==='mc'){const c=p.choices[p.correct];return c&&c.trim()?T(`정답: ${p.correct+1}번`,`Right choice: ${p.correct+1}`):'';}
      const spec=p.answer.trim()?M.answerSpec(p.answer,p.kind==='num'?p.unit:''):null;
      if(!p.answer.trim())return '';if(!spec)return `<span class="bad">${T('답을 읽을 수 없어요.','This answer cannot be read.')}</span>`;
      const tex=spec.kind==='num'?String(+spec.value.toPrecision(6)):(()=>{try{return M.toTex(spec.ast);}catch(e){return '';}})();
      return `${T('채점 기준','Graded as')}: $${esc(tex)}$${p.kind==='num'&&p.unit?' '+esc(p.unit):''} · ${spec.kind==='num'?`±${+p.tol||1}%`:T('같은 식이면 모양이 달라도 정답','any equivalent formula')}`
        +(spec.kind==='expr'?`<span class="tw-syms">${T('기호','Symbols')}: ${spec.vars.map(v=>`<code>${esc(v)}</code>`).join(' ')}</span>`:'');
    }
    function stepAnswer(w){
      return `<section class="tw-card"><p class="note">${T('문항마다 답을 넣으세요. 숫자는 허용 오차 안이면 정답이고(기본 1%), 식은 같은 값이면 모양이 달라도 정답이에요. 아래 칸에 답을 넣어 보면 푸는 사람이 받을 판정이 그대로 보여요.','Give each part its answer. A number is right within the tolerance (1% unless you change it); a formula is right in any equivalent form. Type answers in the preview box to see exactly the verdict a solver would get.')}</p></section>
        ${leaves(w).map(l=>{const p=l.part;return `<section class="tw-card tw-leaf" data-pi="${l.pi}"${l.si>=0?` data-si="${l.si}"`:''}><h3>${l.label?esc(shown(l.label)):T('답','Answer')}</h3>
          ${p.q.trim()||l.lead.trim()?`<div class="tw-snip">${ctx.textHtml((l.lead?l.lead+'\n\n':'')+p.q)}</div>`:''}
          <div class="seg tw-kinds" role="radiogroup" aria-label="${T('답의 종류','Answer type')}">${KINDS.map(([k,a,b])=>`<button type="button" role="radio" aria-checked="${p.kind===k}" class="${p.kind===k?'on':''}" data-act="kind" data-kind="${k}">${T(a,b)}</button>`).join('')}</div>
          ${p.kind==='mc'?`<ol class="tw-choices">${p.choices.map((c,ci)=>`<li><label class="tw-ok"><input type="radio" name="twc${l.pi}_${l.si}" data-act="correct" data-c="${ci}"${p.correct===ci?' checked':''}><span class="sr">${T('정답','Right')}</span></label>
              <input data-f="choices.${ci}" maxlength="300" value="${esc(c)}" placeholder="${T(`보기 ${ci+1}`,`Choice ${ci+1}`)}">${p.choices.length>2?`<button type="button" class="tw-x" data-act="del-choice" data-c="${ci}" aria-label="${T('보기 지우기','Remove choice')}">×</button>`:''}</li>`).join('')}</ol>
            <button type="button" data-act="add-choice"${p.choices.length>=MAX_CHOICES?' disabled':''}>${T('+ 보기','+ Choice')}</button><p class="note">${T('동그라미로 정답을 고르세요.','Mark the right choice with the circle.')}</p>`
          :p.kind==='num'?`<div class="tw-grid3"><label class="fld"><span>${T('정답 (숫자)','Answer (a number)')}</span><input ${field('answer',p.answer,'maxlength="400" spellcheck="false" autocomplete="off" data-ans')} placeholder="9.8"></label>
              <label class="fld"><span>${T('단위','Unit')}</span><input ${field('unit',p.unit,'maxlength="24" spellcheck="false"')} placeholder="m/s^2"></label>
              <label class="fld"><span>${T('허용 오차 %','Tolerance %')}</span><input ${field('tol',p.tol,'inputmode="decimal"')}></label></div>`
          :`<div class="tw-grid2"><label class="fld"><span>${T('정답 (식)','Answer (an expression)')}</span><input ${field('answer',p.answer,'maxlength="400" spellcheck="false" autocomplete="off" data-ans')} placeholder="sqrt(2*g*h)"></label>
              <label class="fld"><span>${T('기호의 조건 (선택)','Conditions on symbols (optional)')}</span><input ${field('conds',p.conds,'maxlength="200" spellcheck="false"')} placeholder="m>0, theta<pi/2"></label></div>`}
          <div class="tw-grid2"><label class="fld"><span>${T('배점','Points')}</span><input ${field('pts',p.pts,'inputmode="decimal"')}></label><span></span></div>
          <p class="tw-ans" data-graded>${gradedAs(p)}</p>
          <div class="tw-try"><label class="fld"><span>${T('답 미리보기 (나만 보여요)','Answer preview (only you see this)')}</span>${p.kind==='mc'
            ?`<select data-try><option value="">${T('보기를 고르세요','Pick a choice')}</option>${p.choices.map((c,ci)=>`<option value="${ci}">${ci+1}. ${esc(c)}</option>`).join('')}</select>`
            :`<input data-try spellcheck="false" autocomplete="off" placeholder="${T('푸는 사람이 쓸 법한 답','an answer a solver might type')}">`}</label><p class="tw-state" data-state aria-live="polite"></p></div></section>`;}).join('')}`;
    }
    function stepSolution(w){
      return `<section class="tw-card"><h3>${T('풀이','Worked solution')}</h3><p class="note">${T('답에 이르는 과정을 차근차근 쓰세요. 푸는 사람은 원할 때 펼쳐 볼 수 있어요.','Show the steps to the answer. Solvers can open it when they want.')}</p>
          ${rich('sol',w.sol,T('풀이 (필수)','Worked solution (required)'),8)}</section>
        <section class="tw-card"><h3>${T('힌트','Hints')}</h3><p class="note">${T('막힌 사람에게 하나씩 보여 줄 힌트예요. 힌트나 풀이를 연 뒤의 답은 ‘도움 받음’으로 기록돼요.','Hints are shown one at a time to someone who is stuck. Answers checked after opening a hint or the solution are marked "assisted".')}</p>
          ${w.hints.map((h,hi)=>`<div class="tw-hint" data-hi="${hi}">${rich('hints.'+hi,h,T(`힌트 ${hi+1}`,`Hint ${hi+1}`),2)}<button type="button" class="tw-x" data-act="del-hint" data-hi="${hi}">${T('지우기','Remove')}</button></div>`).join('')}
          <button type="button" data-act="add-hint"${w.hints.length>=MAX_HINTS?' disabled':''}>${T('+ 힌트','+ Hint')}</button></section>`;
    }
    function stepDetails(w){
      const b=bandOf(w.rating);
      return `<section class="tw-card"><fieldset class="tw-src"><legend>${T('출처','Source')}</legend>
          ${SOURCES.map(([k,a,c])=>`<label class="chk"><input type="radio" name="twSrc" data-f="source.kind" value="${k}"${w.source.kind===k?' checked':''}> ${T(a,c)}</label>`).join('')}
          <label class="fld"${w.source.kind==='own'?' hidden':''} data-srctext><span>${w.source.kind==='cited'?T('어디서 바꿔 왔나요? (책, 대회, 링크)','Adapted from (book, contest, link)'):T('누구에게 허락을 받았나요?','Who gave permission?')}</span><input ${field('source.text',w.source.text,'maxlength="200"')}></label></fieldset></section>
        <section class="tw-card"><h3>${T('난이도','Difficulty')}</h3><p class="note">${T('0에서 4000 사이의 점수예요. 사람들이 풀수록 점수가 저절로 맞춰져요.','A rating from 0 to 4000. It adjusts itself as people solve the problem.')}</p>
          <div class="tw-rate"><input type="number" min="0" max="4000" step="50" ${field('rating',w.rating??'','inputmode="numeric" aria-label="'+T('난이도 점수','Difficulty rating')+'"')}>
            <input type="range" min="0" max="4000" step="50" data-f="rating" value="${w.rating??1200}" aria-label="${T('난이도 점수','Difficulty rating')}"><span class="tw-band" data-band>${b?esc(T(b[1],b[2])):T('정하지 않음','Not set')}</span></div>
          <p class="note tw-bands">${BANDS.map(([n,a,c])=>`${n}+ ${esc(T(a,c))}`).join(' · ')}</p></section>
        <section class="tw-card"><div class="tw-grid2"><label class="fld"><span>${T('분야 (필수)','Topic (required)')}</span><select data-f="topic"><option value="">${T('고르세요','Pick one')}</option>${TOPICS.map(([k,a,c])=>`<option value="${k}"${w.topic===k?' selected':''}>${T(a,c)}</option>`).join('')}</select></label>
          <label class="fld"><span>${T('단원 (시험지 이원목적분류표, 선택)','Unit (for the paper\'s blueprint, optional)')}</span><input ${field('unit',w.unit,'list="bpUnits" maxlength="40"')}></label></div></section>
        <section class="tw-card"><label class="chk tw-rights"><input type="checkbox" data-f="rights"${w.rights?' checked':''}> ${T('이 문제를 공유할 권리가 있어요. 공유하면 누구나 풀고 리믹스할 수 있다는 것에 동의해요.','I have the right to share this problem, and I agree that anyone may solve and remix it once it is shared.')}</label></section>`;
    }
    function solverView(w){
      const ls=leaves(w),fig=f=>f?`<figure class="tw-fig"><img src="${f.src}" width="${+f.w}" height="${+f.h}" alt="${esc(f.alt)}"></figure>`:'';
      const b=bandOf(w.rating),topic=TOPICS.find(t=>t[0]===w.topic);
      return `<article class="tw-solver"><p class="tw-tags"><span class="tw-tag">${T('커뮤니티','Community')}</span>${b?`<span class="tw-tag">${esc(T(b[1],b[2]))} · ${w.rating}</span>`:''}${topic?`<span class="tw-tag">${esc(T(topic[1],topic[2]))}</span>`:''}</p>
        <h3>${esc(w.title||T('제목 없는 문제','Untitled problem'))}</h3>${w.setup.trim()?`<div class="tw-text">${ctx.textHtml(w.setup)}</div>`:''}${fig(w.fig)}
        ${ls.map((l,i)=>{const p=l.part;return `${l.lead.trim()?`<div class="tw-text">${ctx.textHtml(l.lead)}</div>`:''}<div class="tw-spart" data-leaf="${i}">${l.label||p.q.trim()?`<p><b>${esc(shown(l.label))}</b> ${ctx.textHtml(p.q).replace(/^<p>|<\/p>$/g,'')}</p>`:''}
          ${p.extra.text.trim()?`<div class="tw-text">${ctx.textHtml(p.extra.text)}</div>`:''}${fig(p.extra.fig)}
          ${p.methods.length?`<p class="tw-tags">${p.methods.map(m=>`<span class="tw-tag soft">${esc(m)}</span>`).join('')}</p>`:''}
          <form class="tw-ansrow" novalidate>${p.kind==='mc'?`<div class="tw-mc">${p.choices.map((c,ci)=>`<label class="chk"><input type="radio" name="twsv${i}" value="${ci}"> ${ci+1}. ${esc(c)}</label>`).join('')}</div>`
            :`<input data-sv maxlength="400" spellcheck="false" autocomplete="off" placeholder="${p.kind==='num'&&p.unit?T(`답 (단위: ${esc(p.unit)})`,`Answer (unit: ${esc(p.unit)})`):T('답 (숫자나 식)','Answer (a number or a formula)')}" aria-label="${T('답','Answer')} ${esc(l.label)}">`}
            <button type="submit">${T('답 확인','Check answer')}</button></form><p class="tw-state" data-state aria-live="polite"></p></div>`;}).join('')}
        ${w.hints.filter(h=>h.trim()).map((h,i)=>`<details class="tw-hintv"><summary>${T(`힌트 ${i+1}`,`Hint ${i+1}`)}</summary><div class="tw-text">${ctx.textHtml(h)}</div></details>`).join('')}
        ${w.sol.trim()?`<details class="tw-hintv"><summary>${T('풀이 보기','Show the solution')}</summary><div class="tw-text">${ctx.textHtml(w.sol)}</div></details>`:''}</article>`;
    }
    function stepReview(w){
      const list=check(w,M),e=st.entry;
      return `<section class="tw-card"><h3>${T('확인할 것','Checklist')}</h3>
          <ul class="tw-check">${list.length?list.map(x=>`<li class="bad">${esc(T(x.ko,x.en))} <button type="button" class="linklike" data-act="goto" data-step="${STEPS.findIndex(s=>s[0]===x.step)}">${T('고치기','Fix')}</button></li>`).join(''):`<li class="ok">${T('모두 채웠어요. 공개할 수 있어요.','Everything is filled in. Ready to publish.')}</li>`}</ul>
          <div class="row"><button type="button" class="primary" data-act="publish"${list.length?' disabled':''}>${e.shared?.id?T('작품 공유의 문제 고치기','Update it in the Showcase'):T('작품 공유에 공개하기','Publish to the Showcase')}</button>
            <button type="button" data-act="paper">${e.paperKey?T('시험지의 문제 고치기','Update it in the paper'):T('시험지에 넣기','Add to the paper')}</button>
            <button type="button" data-act="store">${T('보관함에 따로 저장','Save a copy to storage')}</button></div>
          <p class="note" id="twMsg" role="status"></p></section>
        <section class="tw-card"><h3>${T('푸는 사람에게 보이는 모습','What solvers will see')}</h3>${solverView(w)}</section>`;
    }
    function paintEdit(){
      const w=d(),list=check(w,M),miss=k=>list.filter(x=>x.step===k).length;
      box.innerHTML=`<div class="tw"><div class="tw-top"><button type="button" class="linklike" data-act="back">← ${T('초안 목록','Back to drafts')}</button><span class="tw-status" id="twStatus" role="status"></span></div>
        <ol class="tw-steps">${STEPS.map(([k,a,b],i)=>`<li><button type="button" data-act="step" data-step="${i}"${st.step===i?' aria-current="step" class="on"':''}><span class="tw-sn">${i+1}</span><span class="tw-sl">${T(a,b)}</span>${k!=='review'?miss(k)?`<span class="tw-dot bad" title="${T('남은 일','To do')}">${miss(k)}</span>`:`<span class="tw-dot ok" aria-label="${T('다 됨','Done')}">✓</span>`:''}</button></li>`).join('')}</ol>
        <div class="tw-body">${[stepQuestion,stepAnswer,stepSolution,stepDetails,stepReview][st.step](w)}</div>
        <div class="tw-nav">${st.step>0?`<button type="button" data-act="step" data-step="${st.step-1}">← ${T(STEPS[st.step-1][1],STEPS[st.step-1][2])}</button>`:'<span></span>'}${st.step<4?`<button type="button" class="primary" data-act="step" data-step="${st.step+1}">${T(STEPS[st.step+1][1],STEPS[st.step+1][2])} →</button>`:''}</div>
        <datalist id="twMethods">${METHODS.map(m=>`<option value="${esc(T(m[0],m[1]))}">`).join('')}</datalist></div>`;
      setStatus(st.status);
      editors();box.querySelectorAll('[data-rich]').forEach(preview);
      if(st.step===1)box.querySelectorAll('.tw-leaf').forEach(paintLeaf);
      ctx.typeset(box.querySelector('.tw-body'));ctx.height&&ctx.height();
    }
    function editors(){const E=window.HL_MATH_EDITOR;if(!E)return;
      box.querySelectorAll('[data-rich]').forEach(x=>E.attach(x,{lang:L,mode:'inline'}));
      box.querySelectorAll('[data-ans][data-f=answer]').forEach(x=>{const leaf=x.closest('.tw-leaf');const p=leaf&&target(leaf);if(p&&p.kind==='expr')E.attach(x,{lang:L,mode:'answer'});});
      box.querySelectorAll('.tw-try input[data-try],.tw-solver input[data-sv]').forEach(x=>E.attach(x,{lang:L,mode:'answer'}));}
    const prevTimers=new WeakMap();
    function preview(ta){const out=ta.closest('.tw-field')?.querySelector('.tw-prev');if(!out)return;
      clearTimeout(prevTimers.get(ta));prevTimers.set(ta,setTimeout(()=>{out.innerHTML=/\$/.test(ta.value)?ctx.textHtml(ta.value):'';ctx.typeset(out);},150));}

    /* the object a control belongs to: the draft, a part or a sub-part */
    function target(el){
      const w=d(),pe=el.closest('[data-pi]');if(!pe)return w;
      const p=w.parts[+pe.dataset.pi];if(!p)return null;
      const se=el.closest('[data-si]');return se&&se.dataset.si!==''?p.subs[+se.dataset.si]:p;
    }
    function setField(obj,path,el){
      const v=el.type==='checkbox'?el.checked:el.value;
      if(path==='methods'){obj.methods=String(v).split(',').map(s=>s.trim().slice(0,40)).filter(Boolean).slice(0,6);return;}
      if(path==='rating'){const r=String(v).trim()===''?null:Math.round(clamp(v,0,4000,0));obj.rating=r;return;}
      if(path==='tol'||path==='pts'){obj[path]=clamp(String(v).replace(/[^\d.]/g,''),0,path==='tol'?20:100,path==='tol'?1:0);return;}
      if(path==='title'){obj.title=String(v).slice(0,120);obj.titleAuto=!obj.title.trim();if(obj.titleAuto)obj.title=autoTitle(obj);return;}
      const keys=path.split('.');let o=obj;for(const k of keys.slice(0,-1)){if(o[k]==null)return;o=o[k];}
      const last=keys.at(-1);o[last]=typeof v==='string'?v:!!v;
    }
    function paintLeaf(sec){
      const p=target(sec);if(!p)return;
      const g=sec.querySelector('[data-graded]');if(g){g.innerHTML=gradedAs(p);ctx.typeset(g);}
      const t=sec.querySelector('[data-try]'),out=sec.querySelector('[data-state]');if(!t||!out)return;
      if(!String(t.value).trim()){out.textContent='';out.dataset.st='';return;}
      const r=verdictFor(p,t.value,M);out.dataset.st=r.state;out.textContent=verdictText(r,ko,M);
    }
    function paintSteps(){const list=check(d(),M);box.querySelectorAll('.tw-steps [data-step]').forEach(b=>{const k=STEPS[+b.dataset.step][0];if(k==='review')return;const n=list.filter(x=>x.step===k).length,dot=b.querySelector('.tw-dot');
      if(dot){dot.className='tw-dot '+(n?'bad':'ok');dot.textContent=n?String(n):'✓';}});}

    function onInput(ev){
      const el=ev.target;if(st.view!=='edit')return;
      if(el.matches('[data-try]')){paintLeaf(el.closest('.tw-leaf'));return;}
      if(!el.matches('[data-f]'))return;
      const obj=target(el);if(!obj)return;
      setField(obj,el.dataset.f,el);
      if(el.dataset.f==='rating'){box.querySelectorAll('[data-f=rating]').forEach(x=>{if(x!==el)x.value=d().rating??(x.type==='range'?1200:'');});const b=bandOf(d().rating),bd=box.querySelector('[data-band]');if(bd)bd.textContent=b?T(b[1],b[2]):T('정하지 않음','Not set');}
      if(el.dataset.f==='source.kind'){paintEdit();changed();return;}
      if(el.matches('[data-rich]'))preview(el);
      const leaf=el.closest('.tw-leaf');if(leaf)paintLeaf(leaf);
      changed();paintSteps();
    }
    function onKey(ev){
      const el=ev.target;
      if(ev.altKey&&(ev.key==='='||ev.code==='Equal')&&el.matches&&el.matches('textarea[data-rich],input[data-ans],input[data-try],input[data-sv]')){
        const E=window.HL_MATH_EDITOR;if(!E)return;ev.preventDefault();
        const inline=el.tagName==='TEXTAREA',a=el.selectionStart??el.value.length,z=el.selectionEnd??a;
        E.open({lang:L,latex:inline?'':el.value.trim(),onInsert:tex=>{if(inline){const ins=`$${tex}$`;el.value=el.value.slice(0,a)+ins+el.value.slice(z);try{el.setSelectionRange(a+ins.length,a+ins.length);}catch(e){}}else el.value=tex;
          el.dispatchEvent(new Event('input',{bubbles:true}));el.focus();}});
      }
    }
    function useImage(where,el,file){
      readImage(file).then(f=>{const w=d();
        if(where==='main')w.fig={...f,alt:w.fig?.alt||''};else{const p=target(el);if(!p)return;p.extra.fig={...f,alt:p.extra.fig?.alt||''};}
        changed();paintEdit();})
      .catch(e=>{alert(e.message==='size'?T('그림이 너무 커요. 더 작은 그림을 쓰세요.','The picture is too large. Use a smaller one.'):T('이 파일은 그림으로 쓸 수 없어요 (PNG, JPEG, WebP, GIF).','This file cannot be used as a picture (PNG, JPEG, WebP, GIF).'));});
    }
    function onChange(ev){
      const el=ev.target;
      if(el.matches('input[type=file][data-file]')){const f=el.files&&el.files[0];if(f)useImage(el.dataset.file,el,f);return;}
      if(el.matches('select[data-try]')){paintLeaf(el.closest('.tw-leaf'));return;}
    }
    function onPaste(ev){
      if(st.view!=='edit'||st.step!==0)return;
      const f=[...(ev.clipboardData?.files||[])].find(x=>/^image\//.test(x.type));if(!f)return;
      ev.preventDefault();const zone=ev.target.closest&&ev.target.closest('.tw-more');useImage(zone?'extra':'main',ev.target,f);
    }
    function onDrop(ev){
      const zone=ev.target.closest&&ev.target.closest('[data-drop]');if(!zone)return;
      if(ev.type==='dragover'){ev.preventDefault();zone.classList.add('over');return;}
      if(ev.type==='dragleave'){zone.classList.remove('over');return;}
      ev.preventDefault();zone.classList.remove('over');const f=[...(ev.dataTransfer?.files||[])].find(x=>/^image\//.test(x.type));if(f)useImage(zone.dataset.drop,zone,f);
    }
    const say=(t,cls='')=>{const m=box.querySelector('#twMsg');if(m){m.className='note '+cls;m.textContent=t;}};
    function onClick(ev){
      const b=ev.target.closest('[data-act]');if(!b||!box.contains(b))return;
      const act=b.dataset.act;
      if(act==='correct'){const p=target(b);if(p){p.correct=+b.dataset.c;changed();paintLeaf(b.closest('.tw-leaf'));paintSteps();}return;}
      if(b.tagName==='BUTTON'||b.tagName==='A')ev.preventDefault();
      if(act==='new'){const e={id:uid(),at:Date.now(),draft:blank(),paperKey:null,cloud:null,shared:null};store.items.unshift(e);openEntry(e);paintEdit();changed();return;}
      if(act==='open'){const e=entryOf(b.dataset.id);if(e){openEntry(e);paintEdit();}return;}
      if(act==='dup'){const e=entryOf(b.dataset.id);if(e){const c={id:uid(),at:Date.now(),draft:clone(e.draft),paperKey:null,cloud:null,shared:null};c.draft.title=(T('사본: ','Copy: ')+c.draft.title).slice(0,120);c.draft.titleAuto=false;store.items.unshift(c);saveStore(store);paintList();}return;}
      if(act==='del'){const e=entryOf(b.dataset.id);if(e&&confirm(T('이 초안을 지울까요? 시험지와 보관함에 넣은 것은 남아요.','Delete this draft? What you put in the paper or in storage stays.'))){store.items.splice(store.items.indexOf(e),1);if(store.open===e.id)store.open=null;saveStore(store);paintList();}return;}
      if(act==='open-cloud'){openCloud(b.dataset.file);return;}
      if(!st.entry)return;
      const w=d();
      if(act==='back'){clearTimeout(tLocal);saveStore(store);if(signedIn()){clearTimeout(tCloud);cloudSave();}st.view='list';st.entry=null;store.open=null;saveStore(store);paintList();return;}
      if(act==='step'||act==='goto'){st.step=Math.max(0,Math.min(4,+b.dataset.step));paintEdit();box.querySelector('.tw-steps')?.scrollIntoView?.({block:'nearest'});return;}
      if(act==='title-auto'){w.titleAuto=true;w.title=autoTitle(w);changed();paintEdit();return;}
      if(act==='add-part'){if(w.parts.length<MAX_PARTS&&leaves(w).length<MAX_LEAVES){w.parts.push(blankPart());changed();paintEdit();}return;}
      if(act==='del-part'){const pi=+b.closest('[data-pi]').dataset.pi,p=w.parts[pi];
        const msg=p.subs.length?T(`(${partLabel(w,pi)}) 문항과 그 안의 작은 문항 ${p.subs.length}개를 지울까요?`,`Remove part (${partLabel(w,pi)}) and its ${p.subs.length} sub-parts?`):T(`(${partLabel(w,pi)}) 문항을 지울까요?`,`Remove part (${partLabel(w,pi)})?`);
        if(confirm(msg)){w.parts.splice(pi,1);if(!w.parts.length)w.parts.push(blankPart());changed();paintEdit();}return;}
      if(act==='add-sub'){const p=w.parts[+b.closest('[data-pi]').dataset.pi];if(lettered(w)&&p.subs.length<MAX_SUBS&&leaves(w).length<MAX_LEAVES){
        /* the part's own answer becomes its first sub-part's */
        if(!p.subs.length&&(p.answer||p.kind==='mc'&&p.choices.some(c=>c))){const s=blankPart();for(const k of ['kind','answer','unit','tol','conds','choices','correct','pts'])s[k]=clone(p[k]);p.answer='';p.subs.push(s);}
        else p.subs.push(blankPart());changed();paintEdit();}return;}
      if(act==='del-sub'){const p=w.parts[+b.closest('[data-pi]').dataset.pi],si=+b.closest('[data-si]').dataset.si;if(confirm(T('이 작은 문항을 지울까요?','Remove this sub-part?'))){p.subs.splice(si,1);changed();paintEdit();}return;}
      if(act==='kind'){const p=target(b);if(p){p.kind=b.dataset.kind;changed();paintEdit();}return;}
      if(act==='add-choice'){const p=target(b);if(p&&p.choices.length<MAX_CHOICES){p.choices.push('');changed();paintEdit();}return;}
      if(act==='del-choice'){const p=target(b);if(p&&p.choices.length>2){const c=+b.dataset.c;p.choices.splice(c,1);if(p.correct>=p.choices.length||p.correct===c)p.correct=0;else if(p.correct>c)p.correct--;changed();paintEdit();}return;}
      if(act==='add-hint'){if(w.hints.length<MAX_HINTS){w.hints.push('');changed();paintEdit();}return;}
      if(act==='del-hint'){w.hints.splice(+b.dataset.hi,1);changed();paintEdit();return;}
      if(act==='fig-del'){if(b.dataset.where==='main')w.fig=null;else{const p=target(b);if(p)p.extra.fig=null;}changed();paintEdit();return;}
      if(act==='fig-edit'){if(w.fig&&w.fig.scene)ctx.editFigure(w.fig.scene);return;}
      if(act==='fig-editor'){ctx.pickFigure&&ctx.pickFigure(fig=>{w.fig={src:fig.src,w:fig.w,h:fig.h,alt:w.fig?.alt||'',...(fig.scene?{scene:fig.scene}:{})};changed();paintEdit();});return;}
      if(act==='paper'){const e=st.entry;e.paperKey=ctx.addToPaper(toOwn(w),e.paperKey,totalPts(w),{unit:w.unit});changed();paintEdit();say(T('시험지에 넣었어요.','Added to the paper.'),'ok');return;}
      if(act==='store'){ctx.saveToStorage(toOwn(w),box.querySelector('#twMsg'));return;}
      if(act==='publish'){const list=check(w,M);if(list.length){paintEdit();say(T('아직 채울 것이 있어요. 위 목록을 보세요.','Some things are still missing. See the list above.'),'bad');return;}
        const e=st.entry;ctx.shareOne(toOwn(w,{community:true}),say,{title:w.title,topic:SHARE_TOPIC[w.topic]||w.topic||'other',shared:e.shared,
          onShared:id=>{e.shared=id?{id,at:Date.now()}:null;changed();}});return;}
    }
    async function openCloud(fileId){
      try{const doc=await ctx.cloud.get(fileId);const dr=doc&&doc.draft?normalize(doc.draft):doc&&doc.item&&doc.item.own?fromOwn(doc.item.own):null;
        if(!dr)throw new Error('bad');
        const e={id:uid(),at:Date.now(),draft:dr,paperKey:null,cloud:{id:fileId,at:Date.now()},shared:null};store.items.unshift(e);openEntry(e);paintEdit();}
      catch(x){st.cloudErr=T('이 초안을 열지 못했어요.','Could not open this draft.');paintList();}
    }
    /* the review step's answer boxes grade like the Showcase */
    function onSubmit(ev){const f=ev.target.closest&&ev.target.closest('.tw-ansrow');if(!f||st.view!=='edit')return;ev.preventDefault();
      const sp=f.closest('[data-leaf]'),l=leaves(d())[+sp.dataset.leaf];if(!l)return;
      const v=l.part.kind==='mc'?(f.querySelector('input[type=radio]:checked')?.value??''):f.querySelector('[data-sv]').value;
      const r=verdictFor(l.part,v,M),out=sp.querySelector('[data-state]');out.dataset.st=r.state;out.textContent=verdictText(r,ko,M);}
    if(!box.dataset.twWired){box.dataset.twWired='1';
      box.addEventListener('input',ev=>live&&live.box===box&&live.onInput(ev));box.addEventListener('change',ev=>live&&live.box===box&&live.onChange(ev));
      box.addEventListener('click',ev=>live&&live.box===box&&live.onClick(ev));box.addEventListener('keydown',ev=>live&&live.box===box&&live.onKey(ev));
      box.addEventListener('paste',ev=>live&&live.box===box&&live.onPaste(ev));box.addEventListener('submit',ev=>live&&live.box===box&&live.onSubmit(ev));for(const t of ['dragover','dragleave','drop'])box.addEventListener(t,ev=>live&&live.box===box&&live.onDrop(ev));}

    live={box,onInput,onChange,onClick,onKey,onPaste,onDrop,onSubmit,
      current:()=>st.entry,
      ensure(){if(!st.entry){const e={id:uid(),at:Date.now(),draft:blank(),paperKey:null,cloud:null,shared:null};store.items.unshift(e);openEntry(e);}return st.entry;},
      repaint(){if(st.view==='edit')paintEdit();else paintList();},changed,
      /* new drafts from an import or an AI maker: the first opens, the others wait in the list */
      add(drafts,{open=true}={}){const made=drafts.map(dr=>({id:uid(),at:Date.now(),draft:normalize(dr),paperKey:null,cloud:null,shared:null}));
        store.items.unshift(...made);if(open&&made[0]){openEntry(made[0]);paintEdit();changed();}else{saveStore(store);if(st.view==='list')paintList();}return made.map(e=>e.id);},
      snapshot:()=>({open:st.entry?.id||null,draft:st.entry?clone(st.entry.draft):null,ids:store.items.map(x=>x.id)}),
      restore(s){if(!s||!Array.isArray(s.ids))return;const keep=new Set(s.ids);
        for(let i=store.items.length-1;i>=0;i--)if(!keep.has(store.items[i].id))store.items.splice(i,1);
        const e=s.open&&entryOf(s.open);if(e&&s.draft){e.draft=normalize(s.draft);openEntry(e);paintEdit();changed();}else{st.entry=null;st.view='list';store.open=null;saveStore(store);paintList();}}};
    if(st.view==='edit')paintEdit();else{paintList();loadCloudList();}
  }

  /* ── for an agent: read the open draft as JSON, or fill it ── */
  const agent={
    describe(){
      if(live&&live.current())return clone(live.current().draft);
      const s=loadStore(),e=s.items.find(x=>x.id===s.open);return e?clone(e.draft):null;
    },
    /* new drafts (normalized here), the first opened in the writer; ids of the drafts */
    add(drafts,opts){const list=(Array.isArray(drafts)?drafts:[drafts]).filter(x=>x&&typeof x==='object').slice(0,MAX_DRAFTS);
      if(live)return live.add(list,opts);
      const s=loadStore(),made=list.map(dr=>({id:uid(),at:Date.now(),draft:normalize(dr),paperKey:null,cloud:null,shared:null}));
      s.items.unshift(...made);if(made[0]&&(!opts||opts.open!==false))s.open=made[0].id;saveStore(s);return made.map(e=>e.id);},
    /* the open draft and the list as they are, and back to them (drafts added since are dropped) */
    snapshot(){if(live)return live.snapshot();const s=loadStore(),e=s.items.find(x=>x.id===s.open);return{open:e?e.id:null,draft:e?clone(e.draft):null,ids:s.items.map(x=>x.id)};},
    restore(snap){if(live){live.restore(snap);return;}if(!snap||!Array.isArray(snap.ids))return;const s=loadStore(),keep=new Set(snap.ids);
      s.items=s.items.filter(x=>keep.has(x.id));const e=s.items.find(x=>x.id===snap.open);if(e&&snap.draft)e.draft=normalize(snap.draft);s.open=e?e.id:null;saveStore(s);},
    apply(input,{merge=true}={}){
      const problems=[];
      if(!input||typeof input!=='object'||Array.isArray(input))return[{code:'bad_draft',step:'',where:'',message:'Give the draft as a JSON object.'}];
      let entry,s=null;
      if(live)entry=live.ensure();
      else{s=loadStore();entry=s.items.find(x=>x.id===s.open);if(!entry){entry={id:uid(),at:Date.now(),draft:blank(),paperKey:null,cloud:null,shared:null};s.items.unshift(entry);s.open=entry.id;}}
      const base=merge?clone(entry.draft):blank();
      for(const k of Object.keys(input)){
        if(!(k in base)){problems.push({code:'unknown_field',step:'',where:k,message:`Unknown field "${k}".`});continue;}
        base[k]=k==='source'&&merge&&input.source&&typeof input.source==='object'?{...base.source,...input.source}:input[k];
      }
      if('title' in input&&input.titleAuto==null)base.titleAuto=!String(input.title||'').trim();
      const d=normalize(base,problems);
      entry.draft=d;entry.at=Date.now();
      if(live){live.changed();live.repaint();}else saveStore(s);
      return [...problems.map(p=>({step:'',...p})),...check(d).map(x=>({code:x.code,step:x.step,where:x.where,message:x.message}))];
    }
  };

  window.HL_TEACH_WRITE={mount,toOwn,fromOwn,normalize,check,leaves,autoTitle,bandOf,levelOf,verdictFor,verdictText,blank,blankPart,agent,readImage,guessKind,
    LEVELS,SOURCES,TOPICS,BANDS,STEPS,KINDS,SHARE_TOPIC};
})();
