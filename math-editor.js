/* An equation editor anyone can use, the way a word processor's equation box works: no LaTeX needed.
   Three ways in, one result (LaTeX):
     · 수식 (visual): a MathLive field — type 1/2 and it becomes a fraction, ^ raises, sqrt makes a root — with buttons
       for fractions, roots, powers, Greek letters, functions and units;
     · 쉬운 입력 (word-processor script): a line such as "1 over 2 m v^2", "sqrt {2gh}", "theta", "+-", "times";
     · LaTeX: typed as is, with a live preview.
   HL_MATH_EDITOR.open({lang, latex, inline, onInsert}) shows it as a dialog; attach(field, {lang, mode}) puts a small
   "수식" button beside a textarea or an input: in a textarea the result goes in at the caret as $…$, in an answer
   input it replaces the value with the LaTeX (math-input.js grades LaTeX too). easyToLatex converts the script. */
(function(){
  'use strict';
  const GREEK=['alpha','beta','gamma','delta','epsilon','varepsilon','zeta','eta','theta','iota','kappa','lambda','mu','nu','xi','pi','rho','sigma','tau','upsilon','phi','varphi','chi','psi','omega',
    'Gamma','Delta','Theta','Lambda','Xi','Pi','Sigma','Phi','Psi','Omega'];
  const FUNCS=['sin','cos','tan','arcsin','arccos','arctan','sinh','cosh','tanh','ln','log','exp'];
  const WORDS={times:'\\times',div:'\\div','+-':'\\pm','-+':'\\mp',cdot:'\\cdot',inf:'\\infty',infty:'\\infty',deg:'^{\\circ}',approx:'\\approx',
    '<=':'\\le','>=':'\\ge','!=':'\\ne','->':'\\to',hbar:'\\hbar',partial:'\\partial',nabla:'\\nabla',sum:'\\sum',int:'\\int',vec:'\\vec',dot:'\\dot',hat:'\\hat',bar:'\\bar'};

  /* ── word-processor script → LaTeX ── a over b, sqrt x, root n of x, {…} groups, ^ and _, names of letters ── */
  function easyToLatex(src){
    const s=String(src||'');
    if(/\\[a-zA-Z]/.test(s))return s.trim();   /* already LaTeX */
    const toks=[];const re=/\s*(\{|\}|\(|\)|\[|\]|\^|_|\+-|-\+|<=|>=|!=|->|[A-Za-z]+|\d+(?:\.\d+)?|\S)/gy;let m;
    while((m=re.exec(s)))toks.push(m[1]);
    let i=0;
    const atom=()=>{const t=toks[i++];if(t==null)return '';
      if(t==='{'){const g=seq('}');i++;return '{'+g+'}';}
      if(t==='('){const g=seq(')');i++;return '\\left('+g+'\\right)';}
      if(t==='['){const g=seq(']');i++;return '\\left['+g+'\\right]';}
      const low=t.toLowerCase();
      if(low==='sqrt'){return '\\sqrt{'+unwrap(atom())+'}';}
      if(low==='root'){const n=atom();if((toks[i]||'').toLowerCase()==='of')i++;return '\\sqrt['+unwrap(n)+']{'+unwrap(atom())+'}';}
      if(['vec','hat','bar','dot'].includes(low))return WORDS[low]+'{'+unwrap(atom())+'}';
      if(GREEK.includes(t))return '\\'+t+' ';
      if(GREEK.includes(low))return '\\'+low+' ';
      if(FUNCS.includes(low))return '\\'+low+' ';
      if(WORDS[low]&&!/^[a-z]$/.test(low))return WORDS[low]+' ';
      if(WORDS[t])return WORDS[t]+' ';
      if(t==='*')return '\\cdot ';
      return t;};
    const unwrap=x=>/^\{.*\}$/.test(x)&&balanced(x.slice(1,-1))?x.slice(1,-1):x;
    const balanced=x=>{let d=0;for(const c of x){if(c==='{')d++;else if(c==='}'&&--d<0)return false;}return d===0;};
    const post=()=>{let a=atom();while(toks[i]==='^'||toks[i]==='_'){const op=toks[i++];a+=op+'{'+unwrap(atom())+'}';}return a;};
    function seq(end){const out=[];while(i<toks.length&&toks[i]!==end){
      const a=post();
      if((toks[i]||'').toLowerCase()==='over'&&out.length>=0){i++;const b=post();out.push('\\frac{'+unwrap(a)+'}{'+unwrap(b)+'}');continue;}
      out.push(a);}
      return out.join(' ').replace(/\s+/g,' ').replace(/ (?=[\^_}])/g,'').trim();}
    return seq(null);
  }

  /* ── MathLive, loaded once from the site's own copy ── */
  let mlP=null;
  const base=(()=>{try{const src=document.currentScript?.src;return src?new URL('.',src).href:'';}catch(e){return '';}})();
  function ensureMathLive(){
    if(window.MathfieldElement)return Promise.resolve(true);if(mlP)return mlP;
    return mlP=new Promise(res=>{const sc=document.createElement('script');sc.src=base+'vendor/mathlive/mathlive.min.js?v=0.111.4';
      sc.onload=()=>{try{MathfieldElement.fontsDirectory=base+'vendor/mathlive/fonts/';MathfieldElement.soundsDirectory=null;MathfieldElement.plonkSound=null;}catch(e){}res(!!window.MathfieldElement);};
      sc.onerror=()=>{mlP=null;res(false);};document.head.appendChild(sc);});
  }
  let kP=null;
  function ensureKatex(){
    if(window.katex)return Promise.resolve(true);if(kP)return kP;
    return kP=new Promise(res=>{if(!document.querySelector('link[data-hl-katex]')){const l=document.createElement('link');l.rel='stylesheet';l.href=base+'vendor/katex/katex.min.css';l.dataset.hlKatex='1';document.head.append(l);}
      const sc=document.createElement('script');sc.src=base+'vendor/katex/katex.min.js';sc.onload=()=>res(!!window.katex);sc.onerror=()=>{kP=null;res(false);};document.head.append(sc);});
  }
  const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const render=tex=>{try{return window.katex?katex.renderToString(tex,{throwOnError:false,strict:false,displayMode:false}):esc(tex);}catch(e){return esc(tex);}};

  const KEYS=[
    ['기본','Basic',[['a/b','\\frac{#@}{#?}'],['xⁿ','#@^{#?}'],['xₙ','#@_{#?}'],['√','\\sqrt{#0}'],['ⁿ√','\\sqrt[#?]{#0}'],['( )','\\left(#0\\right)'],['|x|','\\left|#0\\right|'],
      ['×','\\times'],['÷','\\div'],['·','\\cdot'],['±','\\pm'],['×10ⁿ','\\times10^{#?}'],['°','^{\\circ}'],['≈','\\approx'],['≤','\\le'],['≥','\\ge'],['≠','\\ne'],['→','\\to'],['∞','\\infty']]],
    ['그리스','Greek',['alpha','beta','gamma','delta','epsilon','theta','lambda','mu','nu','pi','rho','sigma','tau','phi','omega','Delta','Omega','Phi'].map(g=>[null,'\\'+g])],
    ['함수','Functions',[['sin','\\sin\\left(#0\\right)'],['cos','\\cos\\left(#0\\right)'],['tan','\\tan\\left(#0\\right)'],['ln','\\ln\\left(#0\\right)'],['log','\\log_{#?}\\left(#0\\right)'],['eˣ','e^{#?}'],
      ['∑','\\sum_{#?}^{#?}'],['∫','\\int_{#?}^{#?}'],['d/dx','\\frac{d#?}{d#?}'],['∂','\\partial'],['∇','\\nabla']]],
    ['벡터·단위','Vectors & units',[[null,'\\vec{v}'],[null,'\\hat{n}'],[null,'\\dot{x}'],['ħ','\\hbar'],['m/s','\\,\\mathrm{m/s}'],['m/s²','\\,\\mathrm{m/s^2}'],['N','\\,\\mathrm{N}'],['J','\\,\\mathrm{J}'],['W','\\,\\mathrm{W}'],['kg','\\,\\mathrm{kg}'],['Ω','\\,\\Omega'],['K','\\,\\mathrm{K}']]]];

  function open({lang='ko',latex='',onInsert,title}={}){
    const ko=lang==='ko',T=(a,b)=>ko?a:b;
    document.getElementById('hlMeDlg')?.remove();
    const dlg=document.createElement('dialog');dlg.id='hlMeDlg';dlg.className='hl-me';
    dlg.innerHTML=`<form method="dialog" class="hl-me-card">
      <div class="hl-me-head"><b>${esc(title||T('수식 입력','Equation editor'))}</b><button type="button" class="hl-me-x" data-close aria-label="${T('닫기','Close')}">×</button></div>
      <div class="hl-me-tabs" role="tablist"><button type="button" role="tab" data-mode="visual" aria-selected="true">${T('수식','Visual')}</button><button type="button" role="tab" data-mode="easy" aria-selected="false">${T('쉬운 입력','Easy script')}</button><button type="button" role="tab" data-mode="tex" aria-selected="false">LaTeX</button></div>
      <div class="hl-me-pane" data-pane="visual"><div class="hl-me-field"><p class="hl-me-load">${T('불러오는 중…','Loading…')}</p></div>
        <p class="hl-me-help">${T('키보드로 그냥 쓰면 됩니다. 1/2 → 분수, ^ → 위첨자, _ → 아래첨자, sqrt → 제곱근, pi·theta → 그리스 문자. 아래 버튼도 쓸 수 있어요.','Just type: 1/2 makes a fraction, ^ a power, _ a subscript, sqrt a root, pi or theta a Greek letter. Or use the buttons.')}</p>
        <div class="hl-me-ktabs">${KEYS.map((k,i)=>`<button type="button" data-kt="${i}" aria-selected="${i===0}">${esc(T(k[0],k[1]))}</button>`).join('')}<button type="button" class="hl-me-del" data-del aria-label="${T('지우기','Delete')}">⌫</button></div>
        ${KEYS.map((k,i)=>`<div class="hl-me-keys" data-kp="${i}"${i?' hidden':''}>${k[2].map(([l,t])=>`<button type="button" data-tex="${esc(t)}">${l?esc(l):render(t)}</button>`).join('')}</div>`).join('')}</div>
      <div class="hl-me-pane" data-pane="easy" hidden><input class="hl-me-in" data-easy spellcheck="false" autocomplete="off" placeholder="1 over 2 m v^2">
        <p class="hl-me-help">${T('한글 문서 수식처럼 씁니다: <code>a over b</code> 분수, <code>sqrt {2gh}</code> 제곱근, <code>x^2</code>, <code>v_0</code>, <code>theta</code>, <code>+-</code>, <code>times</code>, 묶을 땐 <code>{ }</code>.','Like a word processor: <code>a over b</code> fraction, <code>sqrt {2gh}</code> root, <code>x^2</code>, <code>v_0</code>, <code>theta</code>, <code>+-</code>, <code>times</code>; group with <code>{ }</code>.')}</p></div>
      <div class="hl-me-pane" data-pane="tex" hidden><textarea class="hl-me-in" data-tex-in rows="3" spellcheck="false" placeholder="\\frac{1}{2}mv^2"></textarea></div>
      <div class="hl-me-prev" aria-live="polite"></div>
      <div class="hl-me-acts"><button type="button" data-close>${T('취소','Cancel')}</button><button type="submit" class="pri" data-ok>${T('넣기','Insert')}</button></div></form>`;
    document.body.append(dlg);
    let mode='visual',mf=null,cur=String(latex||'');
    const prev=dlg.querySelector('.hl-me-prev'),easy=dlg.querySelector('[data-easy]'),texIn=dlg.querySelector('[data-tex-in]');
    const show=()=>{prev.innerHTML=cur.trim()?render(cur):`<span class="hl-me-empty">${T('미리보기','Preview')}</span>`;};
    const setMode=m=>{mode=m;dlg.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.mode===m)));dlg.querySelectorAll('[data-pane]').forEach(p=>p.hidden=p.dataset.pane!==m);
      if(m==='tex'){texIn.value=cur;texIn.focus();}if(m==='easy'){easy.focus();}if(m==='visual'&&mf){mf.value=cur;mf.focus();}show();};
    dlg.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>setMode(b.dataset.mode));
    easy.oninput=()=>{cur=easyToLatex(easy.value);show();};
    texIn.oninput=()=>{cur=texIn.value;show();};
    dlg.querySelectorAll('[data-kt]').forEach(b=>b.onclick=()=>{dlg.querySelectorAll('[data-kt]').forEach(x=>x.setAttribute('aria-selected',String(x===b)));dlg.querySelectorAll('[data-kp]').forEach(p=>p.hidden=p.dataset.kp!==b.dataset.kt);});
    const close=()=>{dlg.close();dlg.remove();};
    dlg.querySelectorAll('[data-close]').forEach(b=>b.onclick=close);
    dlg.addEventListener('cancel',e=>{e.preventDefault();close();});
    dlg.querySelector('form').onsubmit=e=>{e.preventDefault();const out=cur.trim();close();if(out&&onInsert)onInsert(out);};
    dlg.showModal();
    Promise.all([ensureKatex(),ensureMathLive()]).then(([,ok])=>{
      dlg.querySelectorAll('[data-tex]').forEach(b=>{if(!b.textContent.trim()||/^\\/.test(b.textContent))b.innerHTML=render(b.dataset.tex);});show();
      const box=dlg.querySelector('.hl-me-field');
      if(!ok){box.innerHTML=`<p class="hl-me-help">${T('수식 편집기를 불러오지 못했어요. 쉬운 입력이나 LaTeX를 쓰세요.','The visual editor did not load. Use the easy script or LaTeX.')}</p>`;setMode('easy');return;}
      mf=document.createElement('math-field');mf.setAttribute('math-virtual-keyboard-policy','manual');mf.value=cur;box.replaceChildren(mf);
      mf.addEventListener('input',()=>{cur=mf.value;show();});
      mf.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();dlg.querySelector('form').requestSubmit();}});
      dlg.querySelectorAll('[data-tex]').forEach(b=>b.onclick=()=>{if(mode!=='visual')setMode('visual');mf.insert(b.dataset.tex,{selectionMode:'placeholder',focus:true,format:'latex'});cur=mf.value;show();});
      dlg.querySelector('[data-del]').onclick=()=>{mf.executeCommand('deleteBackward');mf.focus();cur=mf.value;show();};
      setTimeout(()=>mf.focus(),30);
    });
    show();style();
    return dlg;
  }

  /* a "수식" button beside a field. textarea: inserts $…$ at the caret; input (an answer): the value becomes the LaTeX */
  function attach(field,{lang='ko',mode}={}){
    if(!field||field.dataset.hlMe)return;field.dataset.hlMe='1';style();
    const ko=lang==='ko',inline=(mode||(field.tagName==='TEXTAREA'?'inline':'answer'))==='inline';
    const b=document.createElement('button');b.type='button';b.className='hl-me-btn';b.innerHTML=`<span aria-hidden="true">√x</span> ${ko?'수식 입력':'Equation'}`;
    b.title=ko?'LaTeX를 몰라도 수식을 쓸 수 있어요':'Write an equation without LaTeX';
    b.onclick=()=>{
      let initial='';if(!inline)initial=field.value.trim();
      else{const s=field.value,a=field.selectionStart??s.length,z=field.selectionEnd??a,sel=s.slice(a,z);const m=/^\$+([^$]*)\$+$/.exec(sel);initial=m?m[1]:'';}
      open({lang,latex:initial,onInsert:tex=>{
        if(!inline){field.value=tex;}
        else{const s=field.value,a=field.selectionStart??s.length,z=field.selectionEnd??a,ins=`$${tex}$`;field.value=s.slice(0,a)+ins+s.slice(z);const at=a+ins.length;try{field.setSelectionRange(at,at);}catch(e){}}
        field.dispatchEvent(new Event('input',{bubbles:true}));field.focus();}});};
    field.insertAdjacentElement('afterend',b);
    return b;
  }

  function style(){
    if(document.getElementById('hlMeStyle'))return;
    const s=document.createElement('style');s.id='hlMeStyle';
    s.textContent=`.hl-me [hidden]{display:none!important}.hl-me{overflow:auto;overscroll-behavior:contain}
.hl-me-btn{display:inline-flex;align-items:center;gap:6px;margin:6px 0 0;font:inherit;font-size:13px;padding:5px 10px;border:1px solid #c9c2dc;border-radius:999px;background:#f6f3fc;color:#4f3a86;cursor:pointer}
.hl-me-btn span{font-family:serif;font-style:italic}.hl-me-btn:hover{background:#ece6f8}
.hl-me{border:0;padding:0;border-radius:16px;width:min(560px,calc(100vw - 24px));max-height:calc(100dvh - 24px);background:#fff;color:#1f2633;box-shadow:0 20px 60px rgba(20,16,40,.3)}
.hl-me::backdrop{background:rgba(16,14,30,.45)}.hl-me-card{display:flex;flex-direction:column;gap:10px;padding:16px;margin:0}
.hl-me-head{display:flex;justify-content:space-between;align-items:center}.hl-me-x{border:0;background:none;font-size:22px;cursor:pointer;color:inherit}
.hl-me-tabs,.hl-me-ktabs{display:flex;gap:6px;flex-wrap:wrap}.hl-me-tabs button,.hl-me-ktabs button{font:inherit;font-size:13px;padding:5px 12px;border:1px solid #d5dbe6;border-radius:999px;background:none;color:inherit;cursor:pointer}
.hl-me-tabs button[aria-selected=true],.hl-me-ktabs button[aria-selected=true]{background:#5c438f;border-color:#5c438f;color:#fff}.hl-me-ktabs .hl-me-del{margin-left:auto}
.hl-me-field math-field{display:block;width:100%;box-sizing:border-box;min-height:56px;font-size:1.45rem;border:1px solid #d5dbe6;border-radius:10px;padding:8px 10px;background:#fff;color:#1f2633}
.hl-me-field math-field::part(menu-toggle),.hl-me-field math-field::part(virtual-keyboard-toggle){display:none}
.hl-me-keys{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.hl-me-keys button{min-width:44px;min-height:38px;font:inherit;padding:4px 8px;border:1px solid #d5dbe6;border-radius:8px;background:#fafafe;color:inherit;cursor:pointer}
.hl-me-keys button:hover{border-color:#7059a4}.hl-me-in{width:100%;box-sizing:border-box;font:15px ui-monospace,Menlo,monospace;padding:10px;border:1px solid #d5dbe6;border-radius:10px;background:#fff;color:inherit}
.hl-me-help{margin:6px 0 0;font-size:12.5px;color:#5b6472;line-height:1.55}.hl-me-help code{background:#f1eef8;padding:0 4px;border-radius:4px}
.hl-me-prev{min-height:44px;padding:10px;border-radius:10px;background:#f6f4fb;font-size:1.2rem;overflow-x:auto}.hl-me-empty{font-size:13px;color:#8a8fa0}
.hl-me-acts{display:flex;justify-content:flex-end;gap:8px}.hl-me-acts button{font:inherit;padding:8px 16px;border:1px solid #d5dbe6;border-radius:999px;background:none;color:inherit;cursor:pointer}.hl-me-acts .pri{background:#5c438f;border-color:#5c438f;color:#fff}
@media(max-width:520px){.hl-me-keys button{min-width:40px;min-height:40px}}
:root[data-theme=dark] .hl-me,html[data-theme=dark] .hl-me{background:#1d1a26;color:#ebe8f5}
:root[data-theme=dark] .hl-me-field math-field,:root[data-theme=dark] .hl-me-in{background:#15121c;color:#ebe8f5;border-color:#3b344d}
:root[data-theme=dark] .hl-me-keys button{background:#241f30;border-color:#3b344d}:root[data-theme=dark] .hl-me-tabs button,:root[data-theme=dark] .hl-me-ktabs button,:root[data-theme=dark] .hl-me-acts button{border-color:#3b344d}
:root[data-theme=dark] .hl-me-prev{background:#241f30}:root[data-theme=dark] .hl-me-help{color:#aca6bd}:root[data-theme=dark] .hl-me-help code{background:#2c2540}
:root[data-theme=dark] .hl-me-btn{background:#2a2238;border-color:#4a4260;color:#cfbdf2}
:root[data-theme=dark] .hl-me-tabs button[aria-selected=true],:root[data-theme=dark] .hl-me-ktabs button[aria-selected=true],:root[data-theme=dark] .hl-me-acts .pri{background:#bca0ed;border-color:#bca0ed;color:#15121c}`;
    document.head.append(s);
  }
  const api={open,attach,easyToLatex,ensureMathLive};
  if(typeof window!=='undefined')window.HL_MATH_EDITOR=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})();
