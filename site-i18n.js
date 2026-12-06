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
    {code:'hi',name:'हिन्दी',en:'Hindi'}];
  const CODES=LANGS.map(l=>l.code),isLang=c=>CODES.includes(c),OWN=c=>c==='ko'||c==='en';

  /* the flags, drawn here so no page waits on an outside server; each keeps its own proportions (r: width / height) */
  const FLAGS={
    ko:{r:1.5,svg:'<use href="#flag-ko"/>',vb:'0 0 90 60'},
    en:{r:2,svg:'<use href="#flag-en"/>',vb:'0 0 60 30'},
    es:{r:1.5,vb:'0 0 3 2',svg:'<rect width="3" height="2" fill="#AA151B"/><rect y=".5" width="3" height="1" fill="#F1BF00"/>'},
    fr:{r:1.5,vb:'0 0 3 2',svg:'<rect width="3" height="2" fill="#CE1126"/><rect width="2" height="2" fill="#fff"/><rect width="1" height="2" fill="#002654"/>'},
    de:{r:5/3,vb:'0 0 5 3',svg:'<rect width="5" height="3" fill="#FFCE00"/><rect width="5" height="2" fill="#DD0000"/><rect width="5" height="1" fill="#000"/>'},
    pt:{r:10/7,vb:'0 0 20 14',svg:'<rect width="20" height="14" fill="#009C3B"/><path d="M1.7 7 10 1.7 18.3 7 10 12.3z" fill="#FFDF00"/><circle cx="10" cy="7" r="3.5" fill="#002776"/><path d="M6.6 6.3q3.6-1.2 6.9 1.2" stroke="#fff" stroke-width=".5" fill="none"/>'},
    ru:{r:1.5,vb:'0 0 3 2',svg:'<rect width="3" height="2" fill="#D52B1E"/><rect width="3" height="1.333" fill="#0039A6"/><rect width="3" height=".667" fill="#fff"/>'},
    ja:{r:1.5,vb:'0 0 3 2',svg:'<rect width="3" height="2" fill="#fff"/><circle cx="1.5" cy="1" r=".6" fill="#BC002D"/>'},
    zh:{r:1.5,vb:'0 0 30 20',svg:'<rect width="30" height="20" fill="#DE2910"/><g fill="#FFDE00"><polygon points="5,2 5.67,4.07 7.85,4.07 6.09,5.35 6.76,7.43 5,6.15 3.24,7.43 3.91,5.35 2.15,4.07 4.33,4.07"/>'
      +'<polygon points="9.14,2.51 9.62,1.97 9.25,1.34 9.91,1.63 10.39,1.08 10.33,1.8 11,2.09 10.29,2.25 10.22,2.97 9.85,2.35"/><polygon points="11.01,4.14 11.66,3.82 11.56,3.1 12.07,3.62 12.72,3.3 12.38,3.95 12.88,4.47 12.17,4.34 11.83,4.99 11.73,4.27"/>'
      +'<polygon points="11.04,6.73 11.76,6.7 11.96,6 12.21,6.68 12.94,6.66 12.37,7.1 12.62,7.79 12.01,7.38 11.44,7.83 11.64,7.13"/><polygon points="9.22,8.38 9.9,8.63 10.35,8.06 10.32,8.79 11,9.05 10.3,9.24 10.26,9.96 9.87,9.36 9.16,9.55 9.62,8.98"/></g>'},
    vi:{r:1.5,vb:'0 0 30 20',svg:'<rect width="30" height="20" fill="#DA251D"/><polygon fill="#FFFF00" points="15,4 16.35,8.15 20.71,8.15 17.18,10.71 18.53,14.85 15,12.29 11.47,14.85 12.82,10.71 9.29,8.15 13.65,8.15"/>'},
    id:{r:1.5,vb:'0 0 3 2',svg:'<rect width="3" height="2" fill="#fff"/><rect width="3" height="1" fill="#CE1126"/>'},
    hi:{r:1.5,vb:'0 0 30 20',svg:'<rect width="30" height="20" fill="#138808"/><rect width="30" height="13.33" fill="#fff"/><rect width="30" height="6.67" fill="#FF9933"/><circle cx="15" cy="10" r="2.6" fill="none" stroke="#000080" stroke-width=".45"/><circle cx="15" cy="10" r=".5" fill="#000080"/>'}};
  /* the flag at the text's height (CSS sets the height; the width follows the flag's own proportions) */
  const flagSvg=(code,cls='lflag')=>{const f=FLAGS[code];if(!f)return '';
    return `<svg class="${cls}" data-flag="${code}" viewBox="${f.vb}" preserveAspectRatio="none" style="aspect-ratio:${f.r}" aria-hidden="true" focusable="false">${f.svg}</svg>`;};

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
    const m=/^(\s*)([\s\S]*?)(\s*)$/.exec(s),{key,nums}=tmpl(m[2]),v=dict[key];
    return v==null?null:m[1]+fill(v,nums)+m[3];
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
    active=lang;document.documentElement.classList.add('i18n-wait');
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
