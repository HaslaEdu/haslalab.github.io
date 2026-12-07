/* The Workshop's problem writer (#/workshop/make?tab=write): a member writes one problem by hand — the statement with
   $…$ math, a figure from the figure editor, up to eight parts each with its own answer (a number with a unit, or a
   formula), tolerance and points, a solution, a level, a unit and where the problem comes from — and tries answers
   against it before anyone else does: each part has a box that grades what is typed exactly as a solver's answer will
   be graded (HL_MATH.grade: correct, close, sign, power of ten, unknown symbol, unreadable). The problem then goes into
   the paper (teach.js), into storage (보관함) or straight to the Showcase as a one-problem set, where anyone can solve
   it part by part (workshop-share.js). The draft is kept in this browser. window.HL_TEACH_WRITE.mount(box, ctx). */
(function(){
  'use strict';
  const KEY='hlTeachWrite',MAX_PARTS=8;
  const LEVELS=[['easy','쉬움','Easy'],['medium','보통','Medium'],['hard','어려움','Hard'],['olympiad','올림피아드','Olympiad']];
  const SOURCES=[['own','직접 만들었어요','I wrote it myself'],['cited','다른 자료를 바탕으로 했어요','Based on another source'],['permitted','허락을 받고 옮겼어요','Used with permission']];
  const blankPart=()=>({q:'',answer:'',unit:'',tol:1,pts:3});
  const blank=()=>({q:'',sol:'',parts:[blankPart()],level:'medium',unit:'',source:{kind:'own',text:''},fig:null});
  const read=()=>{try{const d=JSON.parse(localStorage.getItem(KEY)||'null');if(d&&d.own&&Array.isArray(d.own.parts)&&d.own.parts.length)return d;}catch(e){}return{key:null,own:blank()};};
  const write=d=>{try{localStorage.setItem(KEY,JSON.stringify(d));}catch(e){}};
  const letter=i=>String.fromCharCode(97+i);

  /* the paper's own problem from the writer's: answer and unit stay filled for printing and older readers */
  function toOwn(w){
    const parts=w.parts.slice(0,MAX_PARTS).map(p=>({q:String(p.q||'').slice(0,1000),answer:String(p.answer||'').slice(0,400),unit:String(p.unit||'').slice(0,24),
      tol:Math.max(0,Math.min(20,+p.tol||0)),pts:Math.max(0,Math.min(100,+p.pts||0))}));
    const one=parts.length===1;
    const own={q:String(w.q||'').slice(0,4000),sol:String(w.sol||'').slice(0,4000),
      answer:one?parts[0].answer:parts.map((p,i)=>`(${letter(i)}) ${p.answer}${p.unit?' '+p.unit:''}`).join('; ').slice(0,400),unit:one?parts[0].unit:'',
      parts,level:LEVELS.some(l=>l[0]===w.level)?w.level:'medium',source:{kind:SOURCES.some(s=>s[0]===w.source?.kind)?w.source.kind:'own',text:String(w.source?.text||'').slice(0,200)}};
    if(w.fig)own.fig=w.fig;
    return own;
  }
  /* back from a paper item or a shared one: an older problem is one part */
  function fromOwn(o){
    const w=blank();if(!o)return w;
    w.q=o.q||'';w.sol=o.sol||'';w.fig=o.fig||null;w.level=o.level||'medium';w.source=o.source&&typeof o.source==='object'?{kind:o.source.kind||'own',text:o.source.text||''}:{kind:'own',text:''};
    w.parts=Array.isArray(o.parts)&&o.parts.length?o.parts.map(p=>({...blankPart(),...p})):[{...blankPart(),answer:o.answer||'',unit:o.unit||''}];
    return w;
  }

  function mount(box,ctx){
    const {ko,esc,M}=ctx,T=(k,e)=>ko?k:ctx.LX(e);
    let d=read();if(ctx.edit){d={key:ctx.edit.key,own:fromOwn(ctx.edit.own)};write(d);}
    const w=d.own;
    const save=()=>{d.own=w;write(d);};
    function issues(){
      const out=[];
      if(!w.q.trim()&&!w.fig)out.push(T('문제 본문을 쓰세요.','Write the problem.'));
      w.parts.forEach((p,i)=>{const tag=w.parts.length>1?`(${letter(i)}) `:'';
        if(!String(p.answer).trim())out.push(tag+T('답을 쓰세요.','Give the answer.'));
        else if(!M.answerSpec(p.answer,p.unit))out.push(tag+T('답을 읽을 수 없어요. 숫자나 식으로 쓰세요 (예: 9.8, 2*sqrt(g*L)).','The answer cannot be read. Write a number or a formula (9.8, 2*sqrt(g*L)).'));});
      if(w.source.kind!=='own'&&!w.source.text.trim())out.push(T('출처를 적어 주세요.','Name the source.'));
      return out;
    }
    function paint(){
      box.innerHTML=`<h2>${T('문제 직접 쓰기','Write a problem')}</h2>
        <p class="note">${T('수식은 $...$로 씁니다. 소문항마다 답을 넣고, 오른쪽 칸에 답을 넣어 보며 채점이 어떻게 되는지 미리 확인하세요.','Write math as $...$. Give each part its answer, then type answers in the try box to see how they will be graded.')}</p>
        <label class="fld"><span>${T('문제','Problem')}</span><textarea id="twQ" rows="6" maxlength="4000">${esc(w.q)}</textarea></label>
        <div class="tw-preview" id="twPrev" aria-live="polite"></div>
        <div class="row"><button type="button" id="twFig">${w.fig?T('그림 바꾸기','Change figure'):T('그림 넣기 (그림 편집기)','Add a figure (figure editor)')}</button>${w.fig?`<button type="button" id="twFigDel">${T('그림 빼기','Remove figure')}</button>`:''}</div>
        ${w.fig?`<figure class="dfig"><img src="${w.fig.src}" width="${+w.fig.w||800}" height="${+w.fig.h||400}" alt="${T('그림','Figure')}"></figure>`:''}
        <h3>${T('소문항과 답','Parts and answers')}</h3>
        <div id="twParts">${w.parts.map((p,i)=>`<fieldset class="tw-part" data-i="${i}"><legend>${w.parts.length>1?`(${letter(i)})`:T('답','Answer')}</legend>
          ${w.parts.length>1?`<label class="fld"><span>${T('소문항 질문','Part question')}</span><input data-k="q" maxlength="1000" value="${esc(p.q)}"></label>`:''}
          <div class="tw-grid"><label class="fld"><span>${T('정답 (숫자나 식)','Answer (number or formula)')}</span><input data-k="answer" maxlength="400" value="${esc(p.answer)}" placeholder="2*sqrt(g*L)" spellcheck="false" autocomplete="off"></label>
          <label class="fld"><span>${T('단위','Unit')}</span><input data-k="unit" maxlength="24" value="${esc(p.unit)}" placeholder="m/s" spellcheck="false"></label>
          <label class="fld"><span>${T('허용 오차 %','Tolerance %')}</span><input data-k="tol" inputmode="decimal" value="${esc(p.tol)}"></label>
          <label class="fld"><span>${T('배점','Points')}</span><input data-k="pts" inputmode="decimal" value="${esc(p.pts)}"></label></div>
          <p class="tw-ans" data-show></p>
          <div class="tw-try"><label class="fld"><span>${T('답 넣어 보기','Try an answer')}</span><input data-try spellcheck="false" autocomplete="off" placeholder="${T('학생이 쓸 법한 답','an answer a solver might type')}"></label><p class="tw-state" data-state aria-live="polite"></p></div>
          ${w.parts.length>1?`<button type="button" class="tw-del" data-del>${T('이 소문항 지우기','Remove this part')}</button>`:''}</fieldset>`).join('')}</div>
        <div class="row"><button type="button" id="twAdd"${w.parts.length>=MAX_PARTS?' disabled':''}>${T('+ 소문항 추가','+ Add a part')}</button></div>
        <label class="fld"><span>${T('해설 (선택)','Solution (optional)')}</span><textarea id="twSol" rows="4" maxlength="4000">${esc(w.sol)}</textarea></label>
        <div class="tw-grid2"><label class="fld"><span>${T('수준','Level')}</span><select id="twLevel">${LEVELS.map(([k,a,b])=>`<option value="${k}"${w.level===k?' selected':''}>${T(a,b)}</option>`).join('')}</select></label>
          <label class="fld"><span>${T('단원','Topic')}</span><input id="twUnit" list="bpUnits" maxlength="40" value="${esc(w.unit)}"></label></div>
        <fieldset class="tw-src"><legend>${T('출처와 권리','Source and rights')}</legend>
          ${SOURCES.map(([k,a,b])=>`<label class="chk"><input type="radio" name="twSrc" value="${k}"${w.source.kind===k?' checked':''}> ${T(a,b)}</label>`).join('')}
          <label class="fld"${w.source.kind==='own'?' hidden':''} id="twSrcTextBox"><span>${T('출처 (책, 대회, 링크, 허락한 사람)','Source (book, contest, link, who gave permission)')}</span><input id="twSrcText" maxlength="200" value="${esc(w.source.text)}"></label>
          <p class="note">${T('공유하면 누구나 풀고 리믹스할 수 있습니다. 권리가 없는 문제는 올리지 마세요.','Shared problems can be solved and remixed by anyone. Do not share a problem you have no right to share.')}</p></fieldset>
        <ul class="tw-check" id="twCheck"></ul>
        <div class="row"><button type="button" class="primary" id="twPaper">${d.key?T('시험지의 문제 고치기','Update it in the paper'):T('시험지에 넣기','Add to the paper')}</button>
          <button type="button" id="twStore">${T('보관함에 저장','Save to storage')}</button><button type="button" id="twShare">${T('이 문제 공유하기','Share this problem')}</button>
          <button type="button" id="twNew">${T('새 문제','New problem')}</button></div>
        <p class="note" id="twMsg" role="status"></p>`;
      wire();editors();preview();paintParts();paintCheck();
    }
    function editors(){const E=window.HL_MATH_EDITOR;if(!E)return;const L=ko?'ko':'en';
      E.attach(box.querySelector('#twQ'),{lang:L,mode:'inline'});E.attach(box.querySelector('#twSol'),{lang:L,mode:'inline'});
      box.querySelectorAll('[data-k=answer],[data-try]').forEach(x=>E.attach(x,{lang:L,mode:'answer'}));}
    function preview(){const el=box.querySelector('#twPrev');el.innerHTML=w.q.trim()?ctx.textHtml(w.q):'';ctx.typeset(el);}
    function stateText(st){const x=M.STATES[st];return x?T(x[0],x[1]):'';}
    function paintParts(){
      box.querySelectorAll('.tw-part').forEach(fs=>{const p=w.parts[+fs.dataset.i],spec=M.answerSpec(p.answer,p.unit);
        const show=fs.querySelector('[data-show]');
        if(!String(p.answer).trim())show.textContent='';
        else if(!spec){show.className='tw-ans bad';show.textContent=T('답을 읽을 수 없어요.','This answer cannot be read.');}
        else{show.className='tw-ans';const tex=spec.kind==='num'?String(+spec.value.toPrecision(6)):(()=>{try{return M.toTex(spec.ast);}catch(e){return '';}})();
          show.innerHTML=`${T('채점 기준','Graded as')}: $${esc(tex)}$${p.unit?' '+esc(p.unit):''} · ${spec.kind==='num'?T(`±${+p.tol||1}%`,`±${+p.tol||1}%`):T('같은 식이면 모양이 달라도 정답','any equivalent formula')}`;ctx.typeset(show);}
        const t=fs.querySelector('[data-try]'),out=fs.querySelector('[data-state]');
        if(!t.value.trim()||!spec){out.textContent='';out.dataset.st='';return;}
        const g=M.grade(t.value,spec,(+p.tol||1)/100);out.dataset.st=g.state;out.textContent=stateText(g.state);
      });
    }
    function paintCheck(){
      const list=issues();box.querySelector('#twCheck').innerHTML=list.length?list.map(x=>`<li class="bad">${esc(x)}</li>`).join(''):`<li class="ok">${T('공유할 준비가 됐어요.','Ready to share.')}</li>`;
      ['twPaper','twStore','twShare'].forEach(id=>{const b=box.querySelector('#'+id);if(b)b.disabled=!!list.length;});
    }
    const say=(t,cls='')=>{const m=box.querySelector('#twMsg');m.className='note '+cls;m.textContent=t;};
    function wire(){
      const q=box.querySelector('#twQ');let tq;q.oninput=()=>{w.q=q.value;save();clearTimeout(tq);tq=setTimeout(()=>{preview();paintCheck();},250);};
      box.querySelector('#twSol').oninput=e=>{w.sol=e.target.value;save();};
      box.querySelector('#twLevel').onchange=e=>{w.level=e.target.value;save();};
      box.querySelector('#twUnit').oninput=e=>{w.unit=e.target.value;save();};
      box.querySelectorAll('input[name=twSrc]').forEach(r=>r.onchange=()=>{w.source.kind=r.value;save();box.querySelector('#twSrcTextBox').hidden=r.value==='own';paintCheck();});
      box.querySelector('#twSrcText').oninput=e=>{w.source.text=e.target.value;save();paintCheck();};
      box.querySelectorAll('.tw-part').forEach(fs=>{const i=+fs.dataset.i;
        fs.querySelectorAll('[data-k]').forEach(inp=>inp.oninput=()=>{const k=inp.dataset.k;w.parts[i][k]=k==='tol'||k==='pts'?inp.value.replace(/[^\d.]/g,''):inp.value;save();paintParts();paintCheck();});
        fs.querySelector('[data-try]').oninput=()=>paintParts();
        const del=fs.querySelector('[data-del]');if(del)del.onclick=()=>{w.parts.splice(i,1);save();paint();};});
      box.querySelector('#twAdd').onclick=()=>{if(w.parts.length<MAX_PARTS){w.parts.push(blankPart());save();paint();}};
      box.querySelector('#twFig').onclick=()=>ctx.pickFigure(fig=>{w.fig=fig;save();paint();});
      const fd=box.querySelector('#twFigDel');if(fd)fd.onclick=()=>{w.fig=null;save();paint();};
      box.querySelector('#twPaper').onclick=()=>{d.key=ctx.addToPaper(toOwn(w),d.key,w.parts.reduce((a,p)=>a+(+p.pts||0),0)||3,{unit:w.unit});save();paint();say(T('시험지에 넣었어요.','Added to the paper.'),'ok');};
      box.querySelector('#twStore').onclick=()=>ctx.saveToStorage(toOwn(w),box.querySelector('#twMsg'));
      box.querySelector('#twShare').onclick=()=>ctx.shareOne(toOwn(w),say);
      box.querySelector('#twNew').onclick=()=>{if(!confirm(T('지금 쓰던 문제를 지우고 새로 시작할까요? 시험지에 넣은 문제는 남아요.','Start a new problem? What is in the paper stays.')))return;d={key:null,own:blank()};Object.assign(w,d.own);d.own=w;write(d);paint();};
    }
    paint();
  }
  window.HL_TEACH_WRITE={mount,toOwn,fromOwn,LEVELS,SOURCES};
})();
