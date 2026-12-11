/* Exam paper templates of the Workshop's test maker (teach.js, 시험지 제작 → 양식).
   A template is the look of a school's paper, kept apart from its problems: paper size and margins, the header block
   (school, title, the grade / class / number / name boxes), one or two columns, how problems are numbered, how points are
   written, how choices are marked, the answer space under a written problem, and the footer. A teacher makes one from a
   photo or a PDF page of an existing paper: analyze() reads what can be measured from the pixels here (where the ink is,
   a gutter or a rule between two columns, ruled header lines, a footer line), the Worker's photo reader
   (POST /api/workshop/paper-template-from-image, community/src/workshop-paper-template.js) reads what needs eyes (the
   header's fields, the numbering and point notation), and merge() puts the two together and names what is uncertain so
   the teacher checks it before saving. The template is a plain JSON document saved in the member's storage (보관함);
   clean() is the only way one comes back in, from storage, a saved paper or the reader.
   render() lays a paper's problems out in a template as HTML plus its CSS (the @page rule for printing, and the same
   look scoped to a preview box on screen). Nothing here touches the DOM or the network, so it runs in node for the tests.
   window.HL_EXAM_TEMPLATE / module.exports: {PAPERS, FIELDS, NUMBERING, POINT_WRAPS, CHOICES, SPACES, PAGE_NUMBERS,
   blank, clean, isTemplate, numberLabel, pointsLabel, choiceMark, analyze, merge, fromRead, describe, render}. */
(function(root){
  'use strict';
  /* sheet sizes in mm, portrait */
  const PAPERS={A4:[210,297],B4:[257,364],A3:[297,420],B5:[182,257],Letter:[216,279]};
  const FIELDS=['grade','class','number','name','score'];
  const FIELD_NAMES={ko:{grade:'학년',class:'반',number:'번호',name:'이름',score:'점수'},en:{grade:'Grade',class:'Class',number:'No.',name:'Name',score:'Score'}};
  const NUMBERING=['1.','1)','(1)','[1]','Q1.','문1.','1번'];
  const POINT_WRAPS=['square','round','plain','none'];
  const POINT_UNITS=['점','pts','points','marks'];
  const CHOICES=['①','(1)','1)','A.','(A)','a)','ㄱ.'];
  const SPACES=['none','blank','box','lines'];
  const PAGE_NUMBERS=['dash','slash','plain','none'];
  const HEADER_STYLES=['box','lines','plain'];
  const UNSURE=['paper','margins','columns','header','numbering','points','choices','space','footer'];

  const blank=lang=>({format:'haslalab-paper-template',version:1,name:'',paper:'A4',orientation:'portrait',
    margins:{top:15,right:15,bottom:15,left:15},columns:2,rule:true,
    header:{style:'box',school:'',title:'',subtitle:'',fields:['number','name'],time:true,total:true},
    numbering:'1.',points:{wrap:'square',unit:lang==='en'?'pts':'점',place:'after'},choices:lang==='en'?'A.':'①',space:'none',spaceMm:30,
    footer:{page:'dash',text:''},font:'sans',size:10.5});

  const str=(v,n)=>typeof v==='string'?v.replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g,'').trim().slice(0,n):'';
  const num=(v,lo,hi,d)=>{const x=typeof v==='string'&&v.trim()?Number(v):v;return typeof x==='number'&&Number.isFinite(x)?Math.max(lo,Math.min(hi,Math.round(x*10)/10)):d;};
  const one=(v,list,d)=>list.includes(v)?v:d;
  const isTemplate=t=>!!t&&typeof t==='object'&&t.format==='haslalab-paper-template';

  /** any object → a template of the known shape: unknown keys dropped, every value in its range or its default */
  function clean(t){
    const d=blank();if(!t||typeof t!=='object')return d;
    const h=t.header&&typeof t.header==='object'?t.header:{},m=t.margins&&typeof t.margins==='object'?t.margins:{};
    const p=t.points&&typeof t.points==='object'?t.points:{},f=t.footer&&typeof t.footer==='object'?t.footer:{};
    const fields=Array.isArray(h.fields)?[...new Set(h.fields.filter(x=>FIELDS.includes(x)))]:d.header.fields;
    return {format:d.format,version:1,name:str(t.name,60),paper:one(t.paper,Object.keys(PAPERS),d.paper),orientation:one(t.orientation,['portrait','landscape'],d.orientation),
      margins:Object.fromEntries(['top','right','bottom','left'].map(k=>[k,num(m[k],5,40,d.margins[k])])),
      columns:t.columns===1||t.columns==='1'?1:2,rule:t.rule===undefined?d.rule:!!t.rule,
      header:{style:one(h.style,HEADER_STYLES,d.header.style),school:str(h.school,80),title:str(h.title,120),subtitle:str(h.subtitle,120),fields,
        time:h.time===undefined?d.header.time:!!h.time,total:h.total===undefined?d.header.total:!!h.total},
      numbering:one(t.numbering,NUMBERING,d.numbering),
      points:{wrap:one(p.wrap,POINT_WRAPS,d.points.wrap),unit:one(p.unit,POINT_UNITS,d.points.unit),place:one(p.place,['after','end'],d.points.place)},
      choices:one(t.choices,CHOICES,d.choices),space:one(t.space,SPACES,d.space),spaceMm:num(t.spaceMm,10,120,d.spaceMm),
      footer:{page:one(f.page,PAGE_NUMBERS,d.footer.page),text:str(f.text,120)},font:one(t.font,['sans','serif'],d.font),size:num(t.size,8,14,d.size)};
  }

  /* ── how numbers, points and choices are written ── */
  function numberLabel(style,n){
    switch(style){case '1)':return n+')';case '(1)':return '('+n+')';case '[1]':return '['+n+']';case 'Q1.':return 'Q'+n+'.';case '문1.':return '문 '+n+'.';case '1번':return n+'번';default:return n+'.';}
  }
  function pointsLabel(points,pts){
    const p=points||{};if(p.wrap==='none')return '';
    const v=+(+pts||0).toFixed(2),u=p.unit==='점'?v+'점':v+' '+(p.unit==='points'&&v===1?'point':p.unit==='marks'&&v===1?'mark':p.unit||'pts');
    return p.wrap==='round'?'('+u+')':p.wrap==='plain'?u:'['+u+']';
  }
  const CIRCLED='①②③④⑤⑥⑦⑧⑨⑩',HANGUL='ㄱㄴㄷㄹㅁㅂㅅㅇㅈㅊ';
  function choiceMark(style,i){
    const n=i+1,A=String.fromCharCode(65+i),a=String.fromCharCode(97+i);
    switch(style){case '(1)':return '('+n+')';case '1)':return n+')';case 'A.':return A+'.';case '(A)':return '('+A+')';case 'a)':return a+')';case 'ㄱ.':return (HANGUL[i]||n)+'.';default:return CIRCLED[i]||'('+n+')';}
  }

  /* ── reading a page from its pixels ──
     gray: one byte per pixel (0 black … 255 white), w × h, the whole sheet (a scan, a PDF page, or a photo cropped to
     the paper). What comes back is measured, never guessed: the margins are where the ink starts, two columns need a
     clear gutter or a rule near the middle of the body, header lines are rows of ink across most of the text width. */
  function analyze(gray,w,h){
    const out={fields:{},sure:{},measures:{}};
    if(!gray||!(w>=40)||!(h>=40)||gray.length<w*h)return out;
    /* the ink threshold sits between the page's paper tone and its darkest marks */
    let sum=0,min=255;for(let i=0;i<w*h;i+=7){sum+=gray[i];if(gray[i]<min)min=gray[i];}
    const paperTone=sum/Math.ceil(w*h/7),cut=Math.max(min+20,Math.min(200,paperTone-55));
    const rows=new Uint32Array(h),cols=new Uint32Array(w);
    for(let y=0;y<h;y++){let r=0;const o=y*w;for(let x=0;x<w;x++)if(gray[o+x]<cut){r++;cols[x]++;}rows[y]=r;}
    /* the text block: the first and last rows and columns with more than a speck of ink, past a dark border of the photo */
    const rowOn=y=>rows[y]>Math.max(2,w*0.004)&&rows[y]<w*0.97,colOn=x=>cols[x]>Math.max(2,h*0.004)&&cols[x]<h*0.97;
    let top=0,bottom=h-1,left=0,right=w-1;
    while(top<h&&!rowOn(top))top++;while(bottom>top&&!rowOn(bottom))bottom--;
    while(left<w&&!colOn(left))left++;while(right>left&&!colOn(right))right--;
    if(bottom-top<h*0.2||right-left<w*0.2)return out;
    /* the sheet: the image's own proportions name its size when they match a known sheet */
    const ratio=Math.max(w,h)/Math.min(w,h),orientation=w>h?'landscape':'portrait';
    let paper='A4',paperSure=false;
    if(Math.abs(ratio-279/216)<0.03){paper='Letter';paperSure=true;}else if(Math.abs(ratio-Math.SQRT2)<0.035){paper='A4';paperSure=false;}
    const [pw,ph]=orientation==='landscape'?[PAPERS[paper][1],PAPERS[paper][0]]:PAPERS[paper];
    const mmX=pw/w,mmY=ph/h,shapeOk=Math.abs(ratio-Math.SQRT2)<0.035||paperSure;
    out.fields.orientation=orientation;out.fields.paper=paper;out.sure.paper=paperSure;
    out.fields.margins={top:num(top*mmY,5,40,15),right:num((w-1-right)*mmX,5,40,15),bottom:num((h-1-bottom)*mmY,5,40,15),left:num(left*mmX,5,40,15)};
    out.sure.margins=shapeOk;
    /* long rules across the text block: the header's lines in the top third, a footer line in the bottom eighth */
    const tw=right-left+1,lines=[];
    for(let y=top;y<=bottom;y++){let run=0,best=0;const o=y*w;for(let x=left;x<=right;x++){if(gray[o+x]<cut){run++;if(run>best)best=run;}else run=0;}if(best>tw*0.6)lines.push(y);}
    const bands=[];for(const y of lines){const b=bands.at(-1);if(b&&y-b[1]<=2)b[1]=y;else bands.push([y,y]);}
    const th=bottom-top+1,headLines=bands.filter(b=>b[0]<top+th*0.33),footLines=bands.filter(b=>b[0]>top+th*0.86);
    /* the header ends at its last rule, or at the first wide blank band of the top third */
    let headEnd=headLines.length?headLines.at(-1)[1]:-1;
    if(headEnd<0){let gap=0;for(let y=top;y<top+th*0.33;y++){if(rows[y]<=tw*0.002){gap++;if(gap>h*0.012&&y-top>h*0.03){headEnd=y;break;}}else gap=0;}}
    out.measures.headerLines=headLines.length;out.measures.headerEnd=headEnd;
    if(headLines.length){
      /* a boxed header has vertical edges at the block's sides spanning the header */
      const hs=headLines[0][0],he=headEnd,edge=x=>{let n=0;for(let y=hs;y<=he;y++)if(gray[y*w+x]<cut)n++;return n>(he-hs)*0.8;};
      let boxed=false;for(let dx=0;dx<6&&!boxed;dx++)boxed=edge(Math.min(w-1,left+dx))&&edge(Math.max(0,right-dx));
      out.fields.header={style:boxed&&headLines.length>=2?'box':'lines'};out.sure.header=headLines.length>=2;
    }else{out.fields.header={style:'plain'};out.sure.header=false;}
    /* a footer: a short line of ink in the bottom tenth, apart from the body by a blank band (a page number, a school name) */
    let footTop=-1;
    {let y=bottom,blank=0,blob=bottom;for(;y>top+th*0.5;y--){if(rows[y]>tw*0.002){if(blank>h*0.02)break;blank=0;blob=y;}else blank++;}if(blank>h*0.02&&bottom-blob<h*0.03)footTop=blob;}
    out.fields.footer={page:footLines.length||footTop>0?'plain':'none'};out.sure.footer=false;
    /* the page number sits in the bottom margin: the margin reaches past it to where the body may end */
    if(footTop>0)out.fields.margins.bottom=num((h-footTop)*mmY+6,5,40,15);
    /* the body: below the header, above a footer rule or line; its column profile tells one column from two */
    const bodyTop=headEnd>0?headEnd+Math.round(h*0.01):top+Math.round(th*0.15),bodyBottom=footLines.length?footLines[0][0]-2:footTop>0?footTop-Math.round(h*0.008):bottom;
    /* only the inked part of the body counts: a paper with two short problems is still two columns */
    let bTop=Math.max(top,bodyTop),bBot=Math.min(bottom,bodyBottom);
    while(bTop<bBot&&rows[bTop]<=tw*0.002)bTop++;while(bBot>bTop&&rows[bBot]<=tw*0.002)bBot--;
    if(bBot-bTop>h*0.05){
      const bh=bBot-bTop+1,prof=new Uint32Array(w);
      for(let y=bTop;y<=bBot;y++){const o=y*w;for(let x=left;x<=right;x++)if(gray[o+x]<cut)prof[x]++;}
      const a=Math.round(left+tw*0.35),b=Math.round(left+tw*0.65);
      /* a rule: one narrow band of columns inked over most of the body's height */
      let rule=-1;for(let x=a;x<=b;x++)if(prof[x]>bh*0.7){rule=x;break;}
      /* a gutter: the widest run of (nearly) inkless columns near the middle, with text on both sides */
      let run=0,bestRun=0,bestAt=-1;for(let x=a;x<=b;x++){if(prof[x]<=bh*0.01){run++;if(run>bestRun){bestRun=run;bestAt=x;}}else run=0;}
      const inkL=[...prof.slice(left,a)].reduce((s,v)=>s+v,0),inkR=[...prof.slice(b,right+1)].reduce((s,v)=>s+v,0);
      const sided=inkL>bh*tw*0.004&&inkR>bh*tw*0.004;
      if(rule>=0&&sided){out.fields.columns=2;out.fields.rule=true;out.sure.columns=true;out.measures.rule=rule;}
      else if(bestRun>tw*0.025&&sided){out.fields.columns=2;out.fields.rule=false;out.sure.columns=bestRun>tw*0.04;out.measures.gutter=[bestAt-bestRun+1,bestAt];}
      else{out.fields.columns=1;out.fields.rule=false;out.sure.columns=inkL>0&&inkR>0&&bestRun===0&&bh>h*0.3;}
    }
    out.measures.block={top,right,bottom,left,w,h};
    return out;
  }

  /** the Worker's reading of the photo ({template fields…, unsure: [...]}) → fields and certainty in analyze()'s shape */
  function fromRead(read){
    const out={fields:{},sure:{}};if(!read||typeof read!=='object')return out;
    const t=clean(read),unsure=new Set(Array.isArray(read.unsure)?read.unsure:[]);
    for(const k of ['paper','orientation','columns','rule','numbering','choices','space','spaceMm','font'])if(read[k]!==undefined)out.fields[k]=t[k];
    if(read.margins)out.fields.margins=t.margins;
    if(read.header)out.fields.header=t.header;if(read.points)out.fields.points=t.points;if(read.footer)out.fields.footer=t.footer;
    for(const k of UNSURE)if(out.fields[k]!==undefined||(k==='paper'&&read.paper))out.sure[k]=!unsure.has(k);
    return out;
  }

  /** the pixels' measures and the reader's reading → {template, unsure}. Geometry the pixels measured wins; the header's
      contents, the numbering, points, choices and answer space come from the reader. Disagreement is uncertainty. */
  function merge(local,read,base){
    const L=local||{fields:{},sure:{}},R=read||{fields:{},sure:{}},t=clean(base||blank()),unsure=new Set();
    const lf=L.fields||{},rf=R.fields||{},ls=L.sure||{},rs=R.sure||{};
    const pick=(k,prefer)=>{const a=lf[k],b=rf[k];if(prefer==='local'?a!==undefined:b===undefined)return a;return b;};
    t.orientation=pick('orientation','local')??t.orientation;
    /* the sheet's size: a known size from the reader, else what the proportions say */
    const paper=rf.paper??lf.paper;if(paper)t.paper=paper;if(!(ls.paper||rs.paper))unsure.add('paper');
    if(lf.margins&&ls.margins)t.margins=lf.margins;else if(rf.margins){t.margins=rf.margins;if(!rs.margins)unsure.add('margins');}else{if(lf.margins)t.margins=lf.margins;unsure.add('margins');}
    if(lf.columns!==undefined&&rf.columns!==undefined&&lf.columns!==rf.columns)unsure.add('columns');
    const cols=ls.columns?lf.columns:rf.columns??lf.columns;if(cols!==undefined)t.columns=cols;
    if(!(ls.columns||rs.columns))unsure.add('columns');
    t.rule=ls.columns&&lf.rule!==undefined?lf.rule:rf.rule??lf.rule??t.rule;
    if(rf.header){t.header={...rf.header};if(lf.header?.style&&ls.header)t.header.style=lf.header.style;if(!rs.header)unsure.add('header');}
    else{if(lf.header)t.header={...t.header,style:lf.header.style};unsure.add('header');}
    for(const k of ['numbering','points','choices','space'])if(rf[k]!==undefined){t[k]=rf[k];if(!rs[k])unsure.add(k);}else unsure.add(k);
    if(rf.spaceMm!==undefined)t.spaceMm=rf.spaceMm;if(rf.font)t.font=rf.font;
    if(rf.footer){t.footer=rf.footer;if(!rs.footer)unsure.add('footer');}else{if(lf.footer)t.footer={...t.footer,...lf.footer};unsure.add('footer');}
    return {template:clean(t),unsure:UNSURE.filter(k=>unsure.has(k))};
  }

  /** a line about a template for the builder: "A4 · 2단 · 1. · [3점]" */
  function describe(t,lang){
    const c=clean(t),ko=lang!=='en';
    return [c.paper+(c.orientation==='landscape'?(ko?' 가로':' landscape'):''),ko?(c.columns===2?'2단':'1단'):(c.columns===2?'2 columns':'1 column'),numberLabel(c.numbering,1),pointsLabel(c.points,3)||(ko?'배점 없음':'no points')].join(' · ');
  }

  /* ── laying out a paper ──
     paper: {title, school, info, minutes, note, key, sol, bp}; items: [{qHtml, choices: [html], pts, ans (html), sol (html),
     mc: bool}] (made safe by the caller); extra: {keyHtml?, bpHtml?, srcHtml?}. Returns {html, css(scope), pageCss}. */
  const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const cssStr=s=>'"'+String(s).replace(/[\\"]/g,'\\$&').replace(/[\n\r]/g,' ')+'"';
  function size(t){const c=clean(t),[w,h]=PAPERS[c.paper];return c.orientation==='landscape'?[h,w]:[w,h];}
  function render(t,paper,items,lang,extra={}){
    const c=clean(t),ko=lang!=='en',F=FIELD_NAMES[ko?'ko':'en'],h=c.header,p=paper||{};
    const total=items.reduce((a,x)=>a+(+x.pts||0),0),pts=v=>pointsLabel(c.points,v);
    const title=p.title||h.title||(ko?'시험지':'Test paper'),school=p.school||h.school,sub=[p.info||h.subtitle].filter(Boolean).join(' ');
    const meta=[h.time&&p.minutes?esc(p.minutes)+(ko?'분':' min'):'',h.total?(ko?'총점 ':'Total ')+esc(pointsLabel({wrap:'plain',unit:c.points.unit},total)):''].filter(Boolean);
    const fields=h.fields.length?`<table class="tp-fields"><tr>${h.fields.map(f=>`<th>${esc(F[f])}</th><td></td>`).join('')}</tr></table>`:'';
    const head=`<header class="tp-head tp-${h.style}">${school||sub?`<div class="tp-top"><span>${esc(school)}</span><span>${esc(sub)}</span></div>`:''}
      <div class="tp-title">${esc(title)}</div><div class="tp-bar"><span class="tp-meta">${meta.join(' · ')}</span>${fields}</div></header>`;
    const space=c.space==='none'?'':c.space==='lines'?`<div class="tp-space tp-lines">${'<i></i>'.repeat(Math.max(2,Math.round(c.spaceMm/8)))}</div>`:`<div class="tp-space tp-${c.space}"></div>`;
    const q=(x,i)=>{const no=`<span class="tp-no">${esc(numberLabel(c.numbering,i+1))}</span>`,pt=pts(x.pts)?`<span class="tp-pts">${esc(pts(x.pts))}</span>`:'';
      const ch=x.choices?.length?`<div class="tp-ch">${x.choices.map((v,n)=>`<span><b>${esc(choiceMark(c.choices,n))}</b> ${v}</span>`).join('')}</div>`:'';
      return `<div class="tp-q"><div class="tp-qhead">${no}${c.points.place==='after'?pt:''}</div><div class="tp-qbody">${x.qHtml||''}${c.points.place==='end'&&pt?`<p class="tp-endpts">${pt}</p>`:''}</div>${ch}${!x.mc?space:''}</div>`;};
    const html=`${head}${p.note?`<div class="tp-note">${esc(p.note)}</div>`:''}<div class="tp-body${c.columns===2?' tp-two':''}${c.rule?' tp-rule':''}">${items.map(q).join('')}</div>
      ${extra.keyHtml||''}${extra.bpHtml||''}`;
    const [w,hh]=size(c),m=c.margins;
    const font=c.font==='serif'?'"Noto Serif KR","Nanum Myeongjo","Batang",Georgia,serif':'"Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",system-ui,sans-serif';
    const page=c.footer.page==='dash'?'"- " counter(page) " -"':c.footer.page==='slash'?'counter(page) " / " counter(pages)':c.footer.page==='plain'?'counter(page)':'';
    const pageCss=`@page{size:${w}mm ${hh}mm;margin:${m.top}mm ${m.right}mm ${m.bottom}mm ${m.left}mm;${page?`@bottom-center{content:${page};font:9pt ${font};}`:''}${c.footer.text?`@bottom-left{content:${cssStr(c.footer.text)};font:8pt ${font};}`:''}}`;
    const css=s=>`${s}{font:${c.size}pt/1.55 ${font};color:#000}
${s} .tp-head{margin-bottom:4mm}${s} .tp-head.tp-box{border:2px solid #000;padding:2.5mm 3.5mm}${s} .tp-head.tp-lines{border-top:2px solid #000;border-bottom:3px double #000;padding:2mm 0}
${s} .tp-head.tp-plain{border-bottom:1px solid #000;padding-bottom:2mm}${s} .tp-top{display:flex;justify-content:space-between;gap:4mm;font-size:.92em}
${s} .tp-title{font-size:1.6em;font-weight:800;text-align:center;margin:1mm 0 2mm}${s} .tp-bar{display:flex;justify-content:space-between;align-items:flex-end;gap:4mm;flex-wrap:wrap;font-size:.92em}
${s} .tp-fields{border-collapse:collapse;margin-left:auto}${s} .tp-fields th{border:1px solid #000;padding:.8mm 2mm;font-weight:600;white-space:nowrap;color:#000;background:none;text-align:center;font-size:inherit;text-transform:none;letter-spacing:0}${s} .tp-fields td{border:1px solid #000;min-width:12mm;height:6mm}
${s} .tp-fields th:nth-last-of-type(1)+td{min-width:${h.fields.at(-1)==='name'?28:14}mm}
${s} .tp-note{font-size:.9em;margin:0 0 3mm;padding:1.5mm 3mm;border:1px solid #666}
${s} .tp-body.tp-two{column-count:2;column-gap:8mm}${s} .tp-body.tp-two.tp-rule{column-rule:1px solid #555}
${s} .tp-q{break-inside:avoid;margin:0 0 4.5mm}${s} .tp-qhead{display:inline;margin-right:1.5mm}${s} .tp-no{font-weight:800;margin-right:1.2mm}${s} .tp-pts{font-size:.88em}
${s} .tp-qbody{display:inline}${s} .tp-qbody>p:first-child{display:inline}${s} .tp-qbody p{margin:0 0 1.6mm}${s} .tp-qbody figure{margin:2mm 0;text-align:center;display:block}
${s} .tp-qbody img{max-width:100%;max-height:62mm;width:auto;height:auto}${s} .tp-endpts{text-align:right;margin:0;font-size:.88em}
${s} .tp-ch{display:grid;grid-template-columns:repeat(auto-fill,minmax(28%,1fr));gap:.5mm 3mm;margin-top:1.5mm}${s} .tp-ch b{font-weight:600}
${s} .tp-space{height:${c.spaceMm}mm;margin-top:2mm}${s} .tp-space.tp-box{border:1px solid #000}${s} .tp-space.tp-lines{display:flex;flex-direction:column;justify-content:space-evenly}${s} .tp-space.tp-lines i{display:block;border-bottom:1px solid #777}`;
    return {html,css,pageCss,size:[w,hh]};
  }

  const api={PAPERS,FIELDS,FIELD_NAMES,NUMBERING,POINT_WRAPS,POINT_UNITS,CHOICES,SPACES,PAGE_NUMBERS,HEADER_STYLES,UNSURE,
    blank,clean,isTemplate,numberLabel,pointsLabel,choiceMark,analyze,fromRead,merge,describe,render,size};
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root)root.HL_EXAM_TEMPLATE=api;
})(typeof window!=='undefined'?window:typeof globalThis!=='undefined'?globalThis:null);
