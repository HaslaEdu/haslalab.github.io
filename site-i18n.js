/* The site in more languages than the two it is written in. Every page is written in Korean and English; for any other
   language the page is drawn in English and this file swaps each piece of English interface text for its translation.

   The translations are made ahead of time, not in the reader's browser: tools/i18n/collect.cjs walks the site in English
   and lists every piece of interface text (i18n/strings.json), tools/i18n/translate.mjs translates that list once per
   language (i18n/<lang>.json) and the dictionaries are served with the site. A string is looked up as a template: its
   numbers become {0}, {1}, … so "3 problems left" and "12 problems left" are one entry. Text that is not in a dictionary
   (a post, a problem, a name) stays as it is; problem text has its own cached AI translation (practice.js aiTranslate).

   window.HL_I18N: LANGS (code, native name, flag), flagSvg(code), isLang(code), t(english, lang), start(lang, root),
   ready (a promise), tmpl(text) and norm(text) for the tools and tests. */
(function(root){
  'use strict';
  /* the reader's languages; ko and en are the site's own */
  const LANGS=[
    {code:'ko',name:'한국어',en:'Korean'},{code:'en',name:'English',en:'English'},
    {code:'es',name:'Español',en:'Spanish'},{code:'fr',name:'Français',en:'French'},{code:'de',name:'Deutsch',en:'German'},
    {code:'pt',name:'Português',en:'Portuguese (Brazil)'},{code:'ru',name:'Русский',en:'Russian'},{code:'ja',name:'日本語',en:'Japanese'},
    {code:'zh',name:'简体中文',en:'Chinese (Simplified)'},{code:'vi',name:'Tiếng Việt',en:'Vietnamese'},{code:'id',name:'Bahasa Indonesia',en:'Indonesian'},
    {code:'hi',name:'हिन्दी',en:'Hindi'},{code:'bn',name:'বাংলা',en:'Bengali'},{code:'ar',name:'العربية',en:'Arabic'},{code:'th',name:'ไทย',en:'Thai'}];
  const CODES=LANGS.map(l=>l.code),isLang=c=>CODES.includes(c),OWN=c=>c==='ko'||c==='en';

  /* the flags: flags/lang/<code>.svg, from flag-icons (MIT, flags/lang/LICENSE-flag-icons.txt), served from this site.
     All are 4:3, so every flag gets the same box (CSS .lflag) and the full design, coats of arms included. */
  const FLAG_OF={ko:'kr',en:'gb',es:'es',fr:'fr',de:'de',pt:'br',ru:'ru',ja:'jp',zh:'cn',vi:'vn',id:'id',hi:'in',bn:'bd',ar:'sa',th:'th'};
  const flagBase=(()=>{try{const src=typeof document!=='undefined'&&document.currentScript?.src;return src?new URL('.',src).href:'';}catch(e){return '';}})();
  const flagSvg=(code,cls='lflag')=>FLAG_OF[code]?`<img class="${cls}" data-flag="${code}" src="${flagBase}flags/lang/${code}.svg" width="20" height="15" alt="" decoding="async">`:'';

  /* ── templates: whitespace folded, numbers taken out ── */
  const NUM=/\d+(?:[.,:]\d+)*/g;
  const norm=s=>String(s??'').replace(/\s+/g,' ').trim();
  function tmpl(s){const nums=[];let i=0;const key=norm(s).replace(NUM,m=>{nums.push(m);return '{'+(i++)+'}';});return {key,nums};}
  const fill=(t,nums)=>t.replace(/\{(\d+)\}/g,(m,k)=>nums[+k]??m);
  /* what is worth looking up: has a letter, is not Korean (Korean shown on an English page is content), not too long */
  const LETTER=/\p{L}/u,HANGUL=/[ㄱ-ㆎ가-힣]/;
  const worth=s=>{const n=norm(s);return n.length>0&&n.length<=400&&LETTER.test(n)&&!HANGUL.test(n);};

  /* never translated: code, math, editors, svg drawings, anything marked translate="no" and the places that hold
     someone's writing or a problem (they have their own translation) */
  const SKIP='script,style,code,pre,textarea,svg,math-field,.katex,.MathJax,mjx-container,[translate="no"],.notranslate,[contenteditable="true"],[data-no-i18n]';
  const ATTRS=['placeholder','title','aria-label','alt'];

  const dicts={};
  let active='',dict=null,observer=null,readyResolve=null;
  const ready=new Promise(r=>{readyResolve=r;});
  function t(en,lang){
    const L=lang||active;if(!en||OWN(L))return en;const d=dicts[L];if(!d)return en;
    const {key,nums}=tmpl(en),v=d[key];return v==null?en:fill(v,nums);
  }

  /* each text node and attribute remembers the text it was given and what we turned it into, so a page that writes the
     same English again is translated again, and our own change is not mistaken for new text */
  const seen=new WeakMap();
  function swap(s){
    if(!dict||!worth(s))return null;
    const m=/^(\s*)([\s\S]*?)(\s*)$/.exec(s),v=whole(m[2])??pieces(m[2]);
    return v==null?null:m[1]+v+m[3];
  }
  function whole(s){const {key,nums}=tmpl(s),v=dict[key];return v==null?null:fill(v,nums);}
  /* text put together at run time: "OPhO 2021 · Mechanics" is looked up part by part (a contest's name stays as it is),
     and "Question E1" as "Question {0}" with E1 in the number's place */
  function pieces(s){
    const q=/^(Question|Problem) ([A-Z]\d{1,2}[a-z]?)$/.exec(s);
    if(q){const v=dict[q[1]+' {0}'];return v==null?null:v.replace('{0}',q[2]);}
    const h=/^(Concept note|Simulation): ([\s\S]+)$/.exec(s);
    if(h){const v=dict[h[1]];return v==null?null:v+': '+(whole(h[2])??h[2]);}
    if(!s.includes(' · '))return null;
    let hit=false;const out=s.split(' · ').map(p=>{const v=worth(p)?whole(p)??pieces(p):null;if(v!=null)hit=true;return v??p;});
    return hit?out.join(' · '):null;
  }
  const skipped=el=>!el||!!el.closest?.(SKIP);
  function doText(n){
    const cur=n.nodeValue,mem=seen.get(n);if(mem===cur)return;
    if(skipped(n.parentElement)){seen.set(n,cur);return;}
    const out=swap(cur);seen.set(n,out??cur);if(out!=null&&out!==cur)n.nodeValue=out;
  }
  function doAttrs(el){
    if(skipped(el))return;
    let mem=seen.get(el);if(!mem){mem={};seen.set(el,mem);}
    for(const a of ATTRS){const cur=el.getAttribute(a);if(cur==null||mem[a]===cur)continue;const out=swap(cur);mem[a]=out??cur;if(out!=null&&out!==cur)el.setAttribute(a,out);}
    if(el.tagName==='INPUT'&&/^(button|submit|reset)$/i.test(el.type)){const cur=el.value;if(mem.value!==cur){const out=swap(cur);mem.value=out??cur;if(out!=null&&out!==cur)el.value=out;}}
  }
  function walk(node){
    if(!node)return;
    if(node.nodeType===3){doText(node);return;}
    if(node.nodeType!==1&&node.nodeType!==9&&node.nodeType!==11)return;
    if(node.nodeType===1){if(node.matches(SKIP))return;doAttrs(node);}
    const tw=document.createTreeWalker(node,1|4,{acceptNode:x=>x.nodeType===1&&x.matches(SKIP)?2:1});
    for(let x=tw.nextNode();x;x=tw.nextNode()){if(x.nodeType===3)doText(x);else doAttrs(x);}
  }
  let queue=new Set(),queued=false;
  function flush(){queued=false;const list=[...queue];queue=new Set();for(const n of list)if(n.isConnected)walk(n);paintTitle();}
  function later(n){queue.add(n);if(!queued){queued=true;(root.queueMicrotask||setTimeout)(flush);}}
  let lastTitle='';
  function paintTitle(){if(document.title===lastTitle)return;const out=swap(document.title);if(out){lastTitle=out;document.title=out;}else lastTitle=document.title;}

  async function load(lang){
    if(dicts[lang])return dicts[lang];
    const base=(()=>{try{return new URL('.',scriptSrc||location.href).href;}catch(e){return '';}})();
    const r=await fetch(base+'i18n/'+lang+'.json',{cache:'no-cache'});if(!r.ok)throw new Error('i18n '+r.status);
    const j=await r.json();dicts[lang]=j&&typeof j==='object'?(j.strings||j):{};return dicts[lang];
  }
  const scriptSrc=typeof document!=='undefined'&&document.currentScript?.src||'';
  /* start translating the page (and whatever is drawn into it later) into lang; Korean and English need nothing */
  async function start(lang,where){
    if(OWN(lang)||!isLang(lang)){readyResolve&&readyResolve(false);return false;}
    active=lang;document.documentElement.classList.add('i18n-wait');if(lang==='ar'){document.documentElement.dir='rtl';document.documentElement.lang='ar';}
    const unhide=setTimeout(()=>document.documentElement.classList.remove('i18n-wait'),2500);
    try{dict=await load(lang);}catch(e){dict=null;}
    clearTimeout(unhide);document.documentElement.classList.remove('i18n-wait');
    if(!dict){readyResolve&&readyResolve(false);return false;}
    const box=where||document.documentElement;walk(box);paintTitle();
    if(!observer&&typeof MutationObserver==='function'){
      observer=new MutationObserver(recs=>{for(const r of recs){
        if(r.type==='childList')r.addedNodes.forEach(later);
        else if(r.type==='characterData')later(r.target);
        else if(r.type==='attributes')later(r.target);}});
      observer.observe(box,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:[...ATTRS,'value']});
      const head=document.querySelector('title');if(head)observer.observe(head,{childList:true,characterData:true,subtree:true});
    }
    readyResolve&&readyResolve(true);return true;
  }
  /* a page opened with ?lang=<one of ours> (the practice, concept and compute frames) starts by itself; so does a page
     that only knows Korean and English and is opened with ?lang=en&tl=<one of ours> (studio, create, teach, draw,
     search): it draws itself in English and the text is swapped. index.html calls start() itself, after reading the
     saved choice */
  if(typeof document!=='undefined')try{const p=new URLSearchParams(location.search),q=p.get('lang'),tl=p.get('tl');
    const want=q&&isLang(q)&&!OWN(q)?q:tl&&isLang(tl)&&!OWN(tl)?tl:null;
    if(want&&!document.documentElement.hasAttribute('data-i18n-manual'))start(want);}catch(e){}

  const api={LANGS,CODES,isLang,flagSvg,t,start,ready,tmpl,norm,worth,SKIP,ATTRS,get active(){return active;}};
  root.HL_I18N=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
