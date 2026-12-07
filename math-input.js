/* Typed answers for the practice page: a learner types a number or a formula the way a calculator takes it
   (2*sqrt(g*L), 3.2e4, 1/2 m v^2, π r^2) — no LaTeX — and it is checked against the problem's answer, which is kept as
   a number or as the LaTeX of the correct choice. Formulas are compared by value at random points, so any equivalent
   form counts. window.HL_MATH in the browser, module.exports in Node (tests). */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.HL_MATH=api;})(typeof self!=='undefined'?self:this,function(){
  'use strict';
  const FUNCS=['sqrt','sin','cos','tan','arcsin','arccos','arctan','ln','log','exp','abs'];
  const GREEK=['alpha','beta','gamma','delta','epsilon','varepsilon','zeta','eta','theta','vartheta','iota','kappa','lambda','mu','nu','xi','rho','sigma','tau','upsilon','phi','varphi','chi','psi','omega',
    'Gamma','Delta','Theta','Lambda','Xi','Sigma','Phi','Psi','Omega'];
  const GREEK_CHAR={alpha:'α',beta:'β',gamma:'γ',delta:'δ',epsilon:'ε',varepsilon:'ε',zeta:'ζ',eta:'η',theta:'θ',vartheta:'θ',iota:'ι',kappa:'κ',lambda:'λ',mu:'μ',nu:'ν',xi:'ξ',rho:'ρ',sigma:'σ',tau:'τ',upsilon:'υ',phi:'φ',varphi:'φ',chi:'χ',psi:'ψ',omega:'ω',
    Gamma:'Γ',Delta:'Δ',Theta:'Θ',Lambda:'Λ',Xi:'Ξ',Sigma:'Σ',Phi:'Φ',Psi:'Ψ',Omega:'Ω'};
  const CHAR_GREEK=Object.fromEntries(Object.entries(GREEK_CHAR).filter(([k])=>!k.startsWith('var')).map(([k,v])=>[v,k]));

  /* ── tokens: numbers (3, .5, 2.5e-3), names (single letters with an optional subscript, functions, greek, pi), operators ── */
  function tokenize(src){
    let s=String(src).replace(/[−–]/g,'-').replace(/[×·∙]/g,'*').replace(/÷/g,'/').replace(/√/g,'sqrt').replace(/π/g,'pi')
      .replace(/²/g,'^2').replace(/³/g,'^3').replace(/\*\*/g,'^');
    for(const [ch,name] of Object.entries(CHAR_GREEK))s=s.split(ch).join(' '+name+' ');
    const out=[];let i=0;
    while(i<s.length){
      const c=s[i];
      if(/\s/.test(c)){i++;continue;}
      let m=/^(\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+(?![a-zA-Z]))?/.exec(s.slice(i));
      if(m){out.push({t:'n',v:Number(m[0])});i+=m[0].length;continue;}
      m=/^[A-Za-z]+/.exec(s.slice(i));
      if(m){
        let w=m[0];i+=w.length;
        /* a run of letters is a function, a greek name or pi when it is one; otherwise single-letter variables (mg = m·g) */
        const known=[...FUNCS,...GREEK,'pi'].sort((a,b)=>b.length-a.length);
        while(w){
          const k=known.find(n=>w.startsWith(n));
          const name=k&&w.startsWith(k)?k:w[0];w=w.slice(name.length);
          let sub='';
          if(!w&&s[i]==='_'){const r=/^_(\{([A-Za-z0-9]+)\}|[A-Za-z0-9])/.exec(s.slice(i));if(r){sub=r[2]||r[1];i+=r[0].length;}}
          out.push(FUNCS.includes(name)&&!sub?{t:'f',v:name}:{t:'v',v:sub?name+'_'+sub:name});
        }
        continue;
      }
      if('+-*/^(),'.includes(c)){out.push({t:c});i++;continue;}
      if(c==='['){out.push({t:'('});i++;continue;}if(c===']'){out.push({t:')'});i++;continue;}
      throw new Error('char '+c);
    }
    return out;
  }
  /* ── a small Pratt parser: + - * / ^, unary minus, functions, implicit products (2mg, 2(x+1), g sin θ) ── */
  function parse(src){
    const tk=tokenize(src);let p=0;
    const peek=()=>tk[p],next=()=>tk[p++];
    const startsPrimary=t=>t&&(t.t==='n'||t.t==='v'||t.t==='f'||t.t==='(');
    function primary(){
      const t=next();if(!t)throw new Error('end');
      if(t.t==='n')return{k:'n',v:t.v};
      if(t.t==='v')return t.v==='pi'?{k:'n',v:Math.PI,pi:true}:{k:'v',v:t.v};
      if(t.t==='('){const e=expr(0);if(next()?.t!==')')throw new Error(')');return e;}
      if(t.t==='f'){
        let arg;
        if(peek()?.t==='('){next();arg=expr(0);if(next()?.t!==')')throw new Error(')');}
        else arg=power();     /* sin x, sqrt 2 */
        return{k:'f',f:t.v,a:arg};
      }
      if(t.t==='-')return{k:'neg',a:power()};
      if(t.t==='+')return power();
      throw new Error('token '+t.t);
    }
    function power(){let b=primary();if(peek()?.t==='^'){next();const e=peek()?.t==='-'?(next(),{k:'neg',a:power()}):power();b={k:'^',a:b,b:e};}return b;}
    function product(){
      let l=power();
      for(;;){
        const t=peek();
        if(t&&(t.t==='*'||t.t==='/')){next();const r=power();l={k:t.t,a:l,b:r};}
        else if(startsPrimary(t)){l={k:'*',a:l,b:power()};}
        else return l;
      }
    }
    function expr(){
      let l=peek()?.t==='-'?(next(),{k:'neg',a:product()}):product();
      for(;;){const t=peek();if(t&&(t.t==='+'||t.t==='-')){next();l={k:t.t,a:l,b:product()};}else return l;}
    }
    const e=expr();if(p<tk.length)throw new Error('extra');return e;
  }
  function evaluate(e,env){
    switch(e.k){
      case 'n':return e.v;
      case 'v':{if(!(e.v in env))throw new Error('var '+e.v);return env[e.v];}
      case 'neg':return-evaluate(e.a,env);
      case '+':return evaluate(e.a,env)+evaluate(e.b,env);
      case '-':return evaluate(e.a,env)-evaluate(e.b,env);
      case '*':return evaluate(e.a,env)*evaluate(e.b,env);
      case '/':return evaluate(e.a,env)/evaluate(e.b,env);
      case '^':return Math.pow(evaluate(e.a,env),evaluate(e.b,env));
      case 'f':{const x=evaluate(e.a,env);return{sqrt:Math.sqrt,sin:Math.sin,cos:Math.cos,tan:Math.tan,arcsin:Math.asin,arccos:Math.acos,arctan:Math.atan,ln:Math.log,log:Math.log10,exp:Math.exp,abs:Math.abs}[e.f](x);}
    }
    throw new Error('node');
  }
  function vars(e,set=new Set()){if(e.k==='v')set.add(e.v);for(const c of [e.a,e.b])if(c)vars(c,set);return set;}
  /* ── a formula typed by the learner, shown as math while it is typed ── */
  const texVar=v=>{const[n,s]=v.split('_');const b=GREEK.includes(n)?'\\'+n:n;return s?`${b}_{${s}}`:b;};
  const prec={'+':1,'-':1,'*':2,'/':2,neg:3,'^':4,n:5,v:5,f:5};
  function toTex(e,parent=0){
    let s,pr=prec[e.k];
    switch(e.k){
      case 'n':s=e.pi?'\\pi':(Math.abs(e.v)>=1e5||Math.abs(e.v)<1e-3&&e.v)?(()=>{const[m,x]=e.v.toExponential().split('e');return `${+(+m).toPrecision(6)}\\times10^{${+x}}`;})():String(+e.v.toPrecision(10));break;
      case 'v':s=texVar(e.v);break;
      case 'neg':s='-'+toTex(e.a,3);break;
      case '+':s=toTex(e.a,1)+'+'+toTex(e.b,1);break;
      case '-':s=toTex(e.a,1)+'-'+toTex(e.b,2);break;
      case '*':{const a=toTex(e.a,2),b=toTex(e.b,2);s=a+(/^[\d.]/.test(b)||e.b.k==='n'&&!e.b.pi?'\\cdot ':' ')+b;break;}
      case '/':s=`\\frac{${toTex(e.a)}}{${toTex(e.b)}}`;pr=5;break;
      case '^':s=`${toTex(e.a,5)}^{${toTex(e.b)}}`;break;
      case 'f':s=e.f==='sqrt'?`\\sqrt{${toTex(e.a)}}`:e.f==='abs'?`\\left|${toTex(e.a)}\\right|`:`\\${['arcsin','arccos','arctan','sin','cos','tan','ln','log','exp'].includes(e.f)?e.f:'operatorname{'+e.f+'}'}\\left(${toTex(e.a)}\\right)`;break;
    }
    return pr<parent?`\\left(${s}\\right)`:s;
  }
  /* ── the answer side: the LaTeX of a choice becomes the same calculator syntax ── */
  function group(s,i){   /* s[i]==='{' → [content, index after the closing brace] */
    let d=0;for(let j=i;j<s.length;j++){if(s[j]==='{')d++;else if(s[j]==='}'&&!--d)return[s.slice(i+1,j),j+1];}
    throw new Error('brace');
  }
  function fromLatex(tex){
    let s=String(tex).replace(/\\placeholder(?:\[[^\]]*\])?\{\s*\}/g,'').replace(/\\[lr]?vert\b/g,'|').replace(/\\mleft|\\mright|\\left|\\right|\\displaystyle|\\,|\\;|\\!|\\:|\\ /g,' ').replace(/\\(?:mathrm|text|mathit)\{\s*\}/g,'');
    let out='',i=0;
    while(i<s.length){
      const c=s[i];
      if(c==='\\'){
        const m=/^\\([A-Za-z]+)/.exec(s.slice(i));if(!m){i+=2;continue;}
        const name=m[1];i+=m[0].length;
        while(s[i]===' ')i++;
        if(name==='frac'||name==='dfrac'||name==='tfrac'){const[a,j]=group(s,i);const[b,k]=group(s,j);out+=`((${fromLatex(a)})/(${fromLatex(b)}))`;i=k;}
        else if(name==='sqrt'){
          if(s[i]==='['){const j=s.indexOf(']',i);const n=s.slice(i+1,j);const[a,k]=group(s,j+1);out+=`((${fromLatex(a)})^(1/(${fromLatex(n)})))`;i=k;}
          else{const[a,k]=s[i]==='{'?group(s,i):[s[i],i+1];out+=`sqrt(${fromLatex(a)})`;i=k;}
        }
        else if(name==='cdot'||name==='times')out+='*';
        else if(name==='div')out+='/';
        else if(name==='pi')out+=' pi ';
        /* no space after a greek letter: a subscript that follows is its own (\mu_{0}) */
        else if(GREEK.includes(name))out+=' '+(name.startsWith('var')?name.slice(3):name)+(s[i]==='_'?'':' ');
        else if(name==='exponentialE')out+=' exp(1) ';
        else if(name==='log'&&s[i]==='_'){i++;const[b,k]=s[i]==='{'?group(s,i):[s[i],i+1];out+=`(1/ln(${fromLatex(b)}))*ln `;i=k;}
        else if(FUNCS.includes(name))out+=' '+name+' ';
        else if(name==='text'||name==='mathrm'||name==='mathit'||name==='operatorname'){const[a,k]=group(s,i);out+=' '+a+' ';i=k;}
        else if(name==='circ')out+='*(pi/180)';
        else throw new Error('cmd '+name);
        continue;
      }
      if(c==='^'||c==='_'){i++;while(s[i]===' ')i++;const[a,k]=s[i]==='{'?group(s,i):[s[i],i+1];out+=c==='^'?`^(${fromLatex(a)})`:`_{${a.replace(/[^A-Za-z0-9]/g,'')}}`;i=k;continue;}
      if(c==='{'){const[a,k]=group(s,i);out+=`(${fromLatex(a)})`;i=k;continue;}
      if(c==='|'){const j=s.indexOf('|',i+1);if(j<0)throw new Error('char |');out+=`abs(${fromLatex(s.slice(i+1,j))})`;i=j+1;continue;}
      out+=c;i++;
    }
    return out;
  }
  /* units that may follow a numeric answer ("12 m/s", "$3.0\times10^{8}$ m/s"); they are shown, not typed */
  const UNIT=/^(?:[a-zA-ZΩμ°%][a-zA-ZΩμ°%·\/\^\-0-9 ]*|°C?)$/;
  /* The free-response form of a correct choice: a number (with the unit it was given in) or a formula; null when the
     choice is words (a concept question keeps its choices). */
  function answerOf(choice){
    const raw=String(choice??'').trim();if(!raw)return null;
    const math=[...raw.matchAll(/\$\$?([^$]+)\$\$?/g)].map(m=>m[1]);
    const outside=raw.replace(/\$\$?[^$]+\$\$?/g,' ').replace(/\s+/g,' ').trim();
    let tex,unit='';
    if(math.length===1){tex=math[0];unit=outside;}
    else if(!math.length){const m=/^([-−]?\d[\d.,]*(?:\s*[×x]\s*10\^?\{?[-−]?\d+\}?)?)\s*(.*)$/.exec(raw);if(!m)return null;tex=m[1].replace(/,/g,'').replace(/[×x]\s*10\^?\{?([-−]?\d+)\}?/,'\\times10^{$1}');unit=m[2];}
    else return null;
    if(unit&&!UNIT.test(unit))return null;
    /* a unit written inside the math ($12\ \mathrm{m/s}$): split it off the end */
    let body=tex.trim();const tail=/^(.*?)(?:\\[ ,;]|\s)*\\(?:mathrm|text)\{([^{}]*)\}\s*$/.exec(body);
    if(tail&&/[\d}]\s*(?:\\[ ,;]|\s)*$/.test(tail[1].trim())){body=tail[1];unit=(tail[2]+' '+unit).trim();}
    let ast;try{ast=parse(fromLatex(body));}catch(e){return null;}
    const vs=[...vars(ast)];
    if(!vs.length){let v;try{v=evaluate(ast,{});}catch(e){return null;}return Number.isFinite(v)?{kind:'num',value:v,unit,tex:body}:null;}
    return {kind:'expr',ast,vars:vs,unit,tex:body};
  }
  /* is what the learner typed the answer? num: within a relative tolerance; expr: equal at six random points */
  function check(input,answer,tol=0.01){
    let ast;try{ast=parse(input);}catch(e){return{ok:false,error:'syntax'};}
    const used=[...vars(ast)];
    if(answer.kind==='num'){
      if(used.length)return{ok:false,error:'vars',used};
      const v=evaluate(ast,{});if(!Number.isFinite(v))return{ok:false,error:'syntax'};
      return{ok:tol>0?Math.abs(v-answer.value)<=tol*Math.abs(answer.value)+1e-12:Math.abs(v-answer.value)<1e-9,value:v};
    }
    const extra=used.filter(v=>!answer.vars.includes(v));
    if(extra.length)return{ok:false,error:'vars',extra};
    let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
    for(let t=0;t<6;t++){
      const env=Object.fromEntries(answer.vars.map(v=>[v,0.6+2.4*rnd()]));
      let a,b;try{a=evaluate(answer.ast,env);b=evaluate(ast,env);}catch(e){return{ok:false,error:'syntax'};}
      if(!Number.isFinite(a))continue;
      if(!(Math.abs(a-b)<=1e-6*Math.max(1,Math.abs(a))))return{ok:false};
    }
    return{ok:true};
  }

  /* ── grading with a reason: what a typed answer is, compared with an author's answer ──
     The author's answer is written the way a learner types it (9.8, 2*sqrt(g*L), 1/2 m v^2) or as LaTeX ($\frac{1}{2}mv^2$),
     with its unit apart. A typed answer may carry a unit after the number (12 km/s); a metric prefix on the author's unit
     is converted. States, worst first: empty, form (cannot be read), vars (a symbol the answer does not use),
     wrong, units (right digits, off by a power of ten: a prefix or a unit slip), sign (right size, wrong sign),
     close (within five times the tolerance), correct. */
  const PREFIX={k:1e3,M:1e6,G:1e9,T:1e12,c:1e-2,m:1e-3,'μ':1e-6,u:1e-6,n:1e-9,p:1e-12};
  function answerSpec(answer,unit=''){
    const raw=String(answer??'').trim();if(!raw)return null;
    if(!/[$\\]/.test(raw)){try{const ast=parse(raw),vs=[...vars(ast)];
      if(!vs.length){const v=evaluate(ast,{});if(Number.isFinite(v))return{kind:'num',value:v,unit:String(unit||'').trim()};}
      else return{kind:'expr',ast,vars:vs,unit:String(unit||'').trim()};}catch(e){}}
    const a=answerOf(/\$/.test(raw)?raw:'$'+raw+'$');if(!a)return null;if(unit&&!a.unit)a.unit=String(unit).trim();return a;
  }
  const normUnit=u=>String(u||'').replace(/\s+/g,'').replace(/·/g,'*').replace(/\*\*/g,'^');
  function scaleOf(typed,want){
    const t=normUnit(typed),w=normUnit(want);if(!t||!w||t===w)return 1;
    const pre=t.slice(0,t.length-w.length);if(t.endsWith(w)&&PREFIX[pre]!=null)return PREFIX[pre];
    const pw=w.slice(0,w.length-t.length);if(w.endsWith(t)&&PREFIX[pw]!=null)return 1/PREFIX[pw];
    return null;   /* a unit we cannot convert */
  }
  function grade(input,spec,tol=0.01){
    let raw=String(input??'').trim().replace(/^\$+|\$+$/g,'').trim();if(!raw)return{state:'empty'};
    /* an answer written in LaTeX (the equation editor's output): read it as the calculator form, its unit apart */
    if(/[\\{}]/.test(raw)){const a=answerOf('$'+raw+'$');if(a)raw=a.kind==='num'?String(a.value)+(a.unit?' '+a.unit:''):fromLatex(a.tex);}
    const ans=spec&&spec.kind?spec:answerSpec(spec?.answer,spec?.unit);if(!ans)return{state:'form'};
    tol=tol>0?tol:0.01;
    if(ans.kind==='num'){
      let text=raw,typedUnit='',ast=null;
      try{ast=parse(text);if(vars(ast).size)ast=null;}catch(e){ast=null;}
      if(!ast){const m=/^(.*?[\d.)\]])\s*([a-zA-ZΩμ°%][a-zA-ZΩμ°%·\/\^\-0-9 ]*)$/.exec(raw);
        if(m){try{const a=parse(m[1]);if(!vars(a).size){ast=a;typedUnit=m[2].trim();}}catch(e){}}}
      if(!ast){try{const a=parse(raw);return{state:'vars',used:[...vars(a)]};}catch(e){return{state:'form'};}}
      let v=evaluate(ast,{});if(!Number.isFinite(v))return{state:'form'};
      const k=typedUnit?scaleOf(typedUnit,ans.unit):1;if(k==null)return{state:'units',value:v,unit:typedUnit};
      v*=k;const want=ans.value,err=Math.abs(v-want),size=Math.abs(want)||1;
      if(err<=tol*size+1e-12)return{state:'correct',value:v};
      if(Math.abs(v+want)<=tol*size+1e-12)return{state:'sign',value:v};
      if(err<=5*tol*size)return{state:'close',value:v};
      if(v&&want){const r=Math.log10(Math.abs(v/want)),n=Math.round(r);if(n&&Math.abs(n)<=12&&Math.abs(r-n)<=Math.log10(1+tol))return{state:'units',value:v};}
      return{state:'wrong',value:v};
    }
    const r=check(raw,ans);
    if(r.ok)return{state:'correct'};
    if(r.error==='syntax')return{state:'form'};
    if(r.error==='vars')return{state:'vars',used:r.extra||r.used||[]};
    let neg;try{neg=check('-('+raw+')',ans);}catch(e){neg=null;}
    if(neg&&neg.ok)return{state:'sign'};
    return{state:'wrong'};
  }
  const STATES={
    correct:['정답입니다.','Correct.'],close:['거의 맞았어요. 계산을 다시 확인해 보세요.','Close. Check your arithmetic.'],
    sign:['크기는 맞지만 부호가 반대예요.','Right size, wrong sign.'],units:['단위를 확인하세요. 10의 거듭제곱이 다르거나 바꿀 수 없는 단위예요.','Check the unit: the power of ten is off, or the unit cannot be converted.'],
    wrong:['틀렸어요.','Not correct.'],vars:['문제에 없는 기호를 썼어요.','You used a symbol the answer does not use.'],
    form:['식을 읽을 수 없어요. 예: 2*sqrt(g*L), 3.2e4, 12 m/s','Cannot read this. Try 2*sqrt(g*L), 3.2e4, 12 m/s'],empty:['답을 입력하세요.','Type an answer.']};
  function preview(input){try{return toTex(parse(input));}catch(e){return null;}}
  return {parse,evaluate,vars,toTex,fromLatex,answerOf,check,preview,texVar,GREEK_CHAR,answerSpec,grade,STATES};
});
