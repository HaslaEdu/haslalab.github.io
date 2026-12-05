/* HaslaLab sky view: draws the sky on a 2D canvas and turns finger, pen and mouse input into pan, zoom and taps.
   window.HL_SKY.view.create(host, {catalog, lang, theme, onTap, onViewChange}) → controller (see the return value).

   Input (Pointer Events, so Android/Samsung, iPad and desktop browsers behave alike)
     one finger / mouse drag   pan (dome view: turn the sky about the zenith)
     two fingers               pinch to zoom and pan; wheel and the +/- keys zoom; arrow keys pan
     tap / click               onTap(x, y, info)
     aiming (interaction "aim") a finger held still for a moment, or any pen contact, opens a loupe above the
                               point; lifting it answers at the loupe's crosshair. A quick tap still answers.
     palm rejection            while a pen is down or was just lifted, and for very large contacts, touches are
                               ignored (the same rules as the drawing tools' pointer arbiter in draw-ink.mjs). */
(function(root){
'use strict';
const SKY=root.HL_SKY=root.HL_SKY||{};
const E=SKY.engine,C=SKY.catalog;
const D2R=Math.PI/180;
const clamp=(v,a,b)=>v<a?a:v>b?b:v;

const THEMES={
  night:{bg:'#000',sky:'#090000',skyTop:'#050000',ground:'#160402',groundLine:'#7a1a10',star:[255,70,50],mono:true,line:'rgba(190,40,25,.55)',bound:'rgba(150,30,20,.45)',grid:'rgba(150,30,20,.38)',
    ecl:'rgba(220,120,40,.55)',equ:'rgba(200,60,60,.5)',mer:'rgba(200,60,60,.4)',text:'#ff5a44',textDim:'rgba(255,90,68,.7)',card:'#ff6a50',mark:'#ff3b2b',tap:'#ffb199',ok:'#ff9b6a',dso:'rgba(255,80,60,.6)',glow:[255,60,40]},
  dark:{bg:'#02040b',sky:'#061127',skyTop:'#02050f',ground:'#0c120c',groundLine:'#5d7a52',star:null,line:'rgba(120,160,230,.5)',bound:'rgba(150,140,200,.35)',grid:'rgba(100,130,190,.32)',
    ecl:'rgba(240,190,90,.6)',equ:'rgba(120,200,220,.5)',mer:'rgba(200,140,220,.45)',text:'#d6e4ff',textDim:'rgba(200,215,245,.75)',card:'#ffd27a',mark:'#ffcf4a',tap:'#7ef0c1',ok:'#7ef0c1',dso:'rgba(150,200,255,.7)',glow:[170,190,255]},
  paper:{bg:'#fbfaf6',sky:'#ffffff',skyTop:'#ffffff',ground:'#ebe5d6',groundLine:'#8c7f62',star:[20,24,36],mono:true,paper:true,line:'rgba(60,90,150,.55)',bound:'rgba(120,110,160,.4)',grid:'rgba(110,125,160,.35)',
    ecl:'rgba(190,120,20,.7)',equ:'rgba(30,130,150,.6)',mer:'rgba(150,70,170,.5)',text:'#1b2333',textDim:'rgba(40,50,70,.75)',card:'#9a5b00',mark:'#d12e2e',tap:'#0b7a55',ok:'#0b7a55',dso:'rgba(40,70,140,.75)',glow:[60,80,140]}
};
const CARD={ko:['북','동','남','서'],en:['N','E','S','W']};
const PLANET_COLOR={mercury:[220,210,200],venus:[255,250,225],mars:[255,140,90],jupiter:[255,235,200],saturn:[245,225,170],uranus:[190,235,240],neptune:[150,180,255]};

const font=(px,weight='')=>`${weight} ${px}px system-ui,-apple-system,"Segoe UI","Noto Sans KR",sans-serif`;
/* Greedy label placement. Items {text, x, y (the object), r (its drawn radius), px, prio, rank, key?, center?, force?,
   marker?} are taken by priority (cardinals −1, the answer's marker 0, Sun/Moon/planets 1, bright stars 2,
   constellations 3, deep-sky objects 4) and then rank (magnitude); each tries right, left, above and below its object
   and is dropped if every spot overlaps a label already placed or leaves the canvas. A marker's key drops the ordinary
   label of the same object, so the answer is named once. Forced items (cardinals, markers) are always drawn and
   do not use the budget. obstacles ({x0,y0,x1,y1}: marker rings, buttons over the canvas) are kept clear like placed
   labels. Returns the placed items with tx, ty (text baseline origin). */
function layoutLabels(items,{w,h,budget=Infinity,measure,obstacles=[]}){
  const markerKeys=new Set(items.filter(i=>i.marker&&i.key).map(i=>i.key));
  const list=items.filter(i=>i.marker||!i.key||!markerKeys.has(i.key)).sort((a,b)=>a.prio-b.prio||a.rank-b.rank);
  const boxes=obstacles.slice(),out=[];let used=0;
  const free=b=>{for(const q of boxes)if(b.x0<q.x1&&b.x1>q.x0&&b.y0<q.y1&&b.y1>q.y0)return false;return true;};
  for(const L of list){
    if(!L.force&&used>=budget)continue;
    const tw=measure(L.text,L.px,L.weight||''),r=L.r||0,px=L.px;
    const spots=L.center?[[-tw/2,px*0.35]]:[[r+3,-3],[-r-3-tw,-3],[-tw/2,-r-4],[-tw/2,r+px+1]];
    for(const [dx,dy] of spots){
      const tx=L.x+dx,ty=L.y+dy,b={x0:tx-2,y0:ty-px,x1:tx+tw+2,y1:ty+4};
      const inside=b.x0>=0&&b.x1<=w&&b.y0>=0&&b.y1<=h;
      if((!inside||!free(b))&&!(L.force&&dx===spots[spots.length-1][0]&&dy===spots[spots.length-1][1]))continue;
      boxes.push(b);out.push({...L,tx,ty,box:b});if(!L.force)used++;break;
    }
  }
  return out;
}
/* camera with an optional magnifier transform: same orientation, scale×zoom, about a screen point */
function loupeCamera(main,px,py,zoom,L){
  const cam=E.camera({alt:main.alt,az:main.az,fov:main.fov},{w:main.w,h:main.h});
  const s=main.scale*zoom,cx=L/2-(px-main.cx)*zoom,cy=L/2-(py-main.cy)*zoom,{f,r,u}=cam;
  return{...cam,w:L,h:L,cx,cy,scale:s,degPerPx:main.degPerPx/zoom,
    project:v=>{const c=E.dot(v,f);if(c<-0.9999)return null;const k=2/(1+c);return{x:cx+s*k*E.dot(v,r),y:cy-s*k*E.dot(v,u),c};}};
}

function create(host,opts={}){
  const cat=opts.catalog;
  const wrap=document.createElement('div');wrap.className='sky-canvas-wrap';
  const canvas=document.createElement('canvas');canvas.className='sky-canvas';canvas.tabIndex=0;
  canvas.setAttribute('role','img');
  const loupe=document.createElement('canvas');loupe.className='sky-loupe';loupe.hidden=true;loupe.setAttribute('aria-hidden','true');
  wrap.append(canvas,loupe);host.append(wrap);
  const ctx=canvas.getContext('2d'),lctx=loupe.getContext('2d');
  const st={lang:opts.lang||'ko',theme:opts.theme||'night',show:{horizon:true,cardinals:true,grid:false,lines:true,names:true,boundaries:false,ecliptic:false,equator:false,meridian:false,dso:true},
    view:{alt:90,az:180,fov:190,mode:'dome'},limitMag:5.5,refraction:false,interaction:'pan',markers:[],observer:null,obs:null,w:1,h:1,dpr:1,
    labelCons:true,frozen:false,minFov:2,maxFov:230};
  let cache=null,raf=0,destroyed=false;

  function setObserver(o){st.observer={...o};st.obs=E.observer(o);cache=null;draw();}
  function computeCache(){
    const o=st.obs,n=cat.n,enu=new Float64Array(n*3);
    for(let i=0;i<n;i++){
      const p=(cat.pmra[i]||cat.pmdec[i])?E.starRadec(cat.ra[i],cat.dec[i],cat.pmra[i],cat.pmdec[i],o.yearsSinceJ2000):{ra:cat.ra[i],dec:cat.dec[i]};
      const v=o.hor(E.vec(p.ra,p.dec));enu[i*3]=v[0];enu[i*3+1]=v[1];enu[i*3+2]=v[2];
    }
    const bodies=E.BODIES.map(b=>o.body(b));
    const dso=cat.dso.map(d=>({d,v:o.hor(E.vec(d.ra,d.dec))}));
    const sun=bodies[0];
    cache={enu,bodies,dso,sunAlt:sun.alt};
  }
  /* displayed direction (with refraction when on) and its inverse */
  const disp=v=>{if(!st.refraction)return v;const h=E.horOf(v);return E.horVec(h.alt+E.refraction(h.alt),h.az);};
  const undisp=v=>{if(!st.refraction)return v;const h=E.horOf(v);return E.horVec(h.alt-E.unrefract(h.alt),h.az);};
  const starEnu=i=>[cache.enu[i*3],cache.enu[i*3+1],cache.enu[i*3+2]];

  function cameraNow(){return E.camera(st.view,{w:st.w,h:st.h});}
  function resize(){
    const r=wrap.getBoundingClientRect(),dpr=Math.min(3,root.devicePixelRatio||1);
    st.w=Math.max(1,Math.round(r.width));st.h=Math.max(1,Math.round(r.height));st.dpr=dpr;
    canvas.width=Math.round(st.w*dpr);canvas.height=Math.round(st.h*dpr);canvas.style.width=st.w+'px';canvas.style.height=st.h+'px';
    draw(true);
  }
  function draw(now){
    if(destroyed)return;
    if(now===true){cancelAnimationFrame(raf);raf=0;paint();return;}
    if(raf)return;raf=requestAnimationFrame(()=>{raf=0;paint();});
  }
  function paint(){
    if(!st.obs)return;
    if(!cache)computeCache();
    ctx.setTransform(st.dpr,0,0,st.dpr,0,0);
    renderSky(ctx,cameraNow(),{w:st.w,h:st.h,labels:true});
    if(aim)paintLoupe();
    canvas.setAttribute('aria-label',(st.lang==='ko'?'하늘 지도':'Sky map')+` · ${Math.round(st.view.fov)}°`);
  }

  function limitFor(cam,boost=0){
    let lim=st.limitMag+clamp(2*Math.log10(150/cam.fov),0,2.5)+boost;
    const s=cache.sunAlt;
    if(s>-18)lim-=clamp((s+18)/18,0,1)*Math.max(0,lim-1.5);
    if(s>0)lim=Math.min(lim,-1);
    return Math.min(lim,7);
  }
  function skyColors(T){
    const s=cache.sunAlt;
    if(T===THEMES.paper||T===THEMES.night||s<-18)return[T.skyTop,T.sky];
    const t=clamp((s+18)/24,0,1);
    const mix=(a,b)=>{const pa=[1,3,5].map(k=>parseInt(a.slice(k,k+2),16)),pb=b;return'rgb('+pa.map((c,k)=>Math.round(c+(pb[k]-c)*t)).join(',')+')';};
    return[mix(T.skyTop,[70,120,190]),mix(T.sky,[120,170,225])];
  }

  /* draw a curve given as horizon unit vectors; breaks where it leaves the visible hemisphere or jumps */
  function curve(c,cam,pts,closed,cut){
    let started=false,last=null;
    const brk=Math.max(cam.w,cam.h)*1.5;
    const go=(v)=>{
      const p=cam.project(disp(v));
      if(!p||p.c<cut){started=false;last=null;return;}
      if(last&&Math.hypot(p.x-last.x,p.y-last.y)>brk){started=false;}
      if(!started){c.moveTo(p.x,p.y);started=true;}else c.lineTo(p.x,p.y);
      last=p;
    };
    for(const v of pts)go(v);
    if(closed&&pts.length)go(pts[0]);
  }
  const circleAltAz=(alt,step)=>{const a=[];for(let az=0;az<360;az+=step)a.push(E.horVec(alt,az));return a;};
  const meridianAz=(az,step)=>{const a=[];for(let alt=-90;alt<=90;alt+=step)a.push(E.horVec(alt,az));return a;};
  const eqCircle=(fn,step,o)=>{const a=[];for(let t=0;t<=360;t+=step)a.push(o.hor(fn(t)));return a;};

  /* elements laid over the canvas (zoom buttons, the HUD line): labels keep out from under them */
  function overlayBoxes(){
    const out=[];if(!opts.overlays)return out;
    const cr=canvas.getBoundingClientRect();
    for(const el of opts.overlays()){const r=el.getBoundingClientRect();if(r.width&&r.height)out.push({x0:r.left-cr.left-4,y0:r.top-cr.top-4,x1:r.right-cr.left+4,y1:r.bottom-cr.top+4});}
    return out;
  }
  function renderSky(c,cam,{w,h,labels,boost=0}){
    const T=THEMES[st.theme]||THEMES.night,o=st.obs,cut=Math.cos(Math.min(175,Math.max(120,cam.fov/2+35))*D2R);
    const lim=limitFor(cam,boost),zoomBoost=clamp(1+0.18*Math.log2(120/cam.fov),0.85,1.8);
    const step=cam.fov<30?0.5:cam.fov<80?1:2;
    c.fillStyle=T.bg;c.fillRect(0,0,w,h);
    /* sky disc (dome) or full background */
    const [top,bottom]=skyColors(T);
    const g=c.createRadialGradient(cam.cx,cam.cy,0,cam.cx,cam.cy,Math.max(w,h));g.addColorStop(0,top);g.addColorStop(1,bottom);
    c.fillStyle=g;c.fillRect(0,0,w,h);
    /* labels are collected while drawing and placed at the end (layoutLabels): most important first, none overlapping */
    const queue=[],obstacles=labels?overlayBoxes():[],below=v=>st.show.horizon&&v[2]<-0.003;
    const label=(o,v)=>{if(labels&&!(v&&below(v)))queue.push(o);};
    const onScreen=(p,m=20)=>p&&p.x>-m&&p.x<w+m&&p.y>-m&&p.y<h+m;

    /* grids and great circles */
    c.lineWidth=1;
    if(st.show.grid==='altaz'){
      c.strokeStyle=T.grid;c.beginPath();
      const gs=cam.fov>100?15:cam.fov>40?10:cam.fov>15?5:1;
      for(let alt=-90+gs;alt<90;alt+=gs)curve(c,cam,circleAltAz(alt,step),true,cut);
      const as=cam.fov>100?30:cam.fov>40?15:cam.fov>15?5:1;
      for(let az=0;az<360;az+=as){const a=[];for(let alt=-90+gs;alt<=90-gs;alt+=step)a.push(E.horVec(alt,az));curve(c,cam,a,false,cut);}
      c.stroke();
    }else if(st.show.grid==='eq'){
      c.strokeStyle=T.grid;c.beginPath();
      const gs=cam.fov>100?15:cam.fov>40?10:cam.fov>15?5:1;
      for(let dec=-90+gs;dec<90;dec+=gs)curve(c,cam,eqCircle(t=>E.vec(t,dec),step,o),false,cut);
      const rs=cam.fov>100?30:cam.fov>40?15:cam.fov>15?5:1;
      for(let ra=0;ra<360;ra+=rs){const a=[];for(let dec=-90+gs;dec<=90-gs;dec+=step)a.push(o.hor(E.vec(ra,dec)));curve(c,cam,a,false,cut);}
      c.stroke();
    }
    if(st.show.equator){c.strokeStyle=T.equ;c.setLineDash([6,4]);c.beginPath();curve(c,cam,eqCircle(t=>E.vec(t,0),step,o),false,cut);c.stroke();c.setLineDash([]);}
    if(st.show.ecliptic){c.strokeStyle=T.ecl;c.setLineDash([2,4]);c.beginPath();curve(c,cam,eqCircle(t=>E.eclToEqJ2000(E.vec(t,0)),step,o),false,cut);c.stroke();c.setLineDash([]);}
    if(st.show.meridian){c.strokeStyle=T.mer;c.beginPath();curve(c,cam,meridianAz(0,step).concat(meridianAz(180,step).reverse()),false,cut);c.stroke();}
    if(st.show.boundaries){c.strokeStyle=T.bound;c.setLineDash([3,3]);c.beginPath();
      for(const p of cat.edges){const a=[];for(let k=0;k<p.length;k+=2)a.push(o.hor(E.vec(p[k],p[k+1])));curve(c,cam,a,false,cut);}c.stroke();c.setLineDash([]);}
    if(st.show.lines){c.strokeStyle=T.line;c.lineWidth=1.1;c.beginPath();
      for(const f of cat.figures)for(const l of f.lines){const a=[];for(const hip of l){const i=cat.byHip.get(hip);if(i!=null)a.push(starEnu(i));}curve(c,cam,a,false,cut);}
      c.stroke();c.lineWidth=1;}

    /* deep-sky glows (what the eye sees) and, when asked, their symbols */
    for(const {d,v} of cache.dso){
      if(d.mag==null||d.mag>Math.min(lim,7.5))continue;
      const p=cam.project(disp(v));if(!onScreen(p,60)||p.c<cut)continue;
      const size=Math.max(2,(d.maj||5)/60/cam.degPerPx*(1+((p.x-cam.cx)**2+(p.y-cam.cy)**2)/(4*cam.scale*cam.scale)));
      const rad=Math.min(80,size/2+2),a=clamp((lim-d.mag)/6,0.05,0.28),gc=T.glow;
      const gg=c.createRadialGradient(p.x,p.y,0,p.x,p.y,rad);gg.addColorStop(0,`rgba(${gc[0]},${gc[1]},${gc[2]},${a})`);gg.addColorStop(1,`rgba(${gc[0]},${gc[1]},${gc[2]},0)`);
      c.fillStyle=gg;c.beginPath();c.arc(p.x,p.y,rad,0,7);c.fill();
    }
    if(st.show.dso){
      c.strokeStyle=T.dso;c.lineWidth=1;
      for(const {d,v} of cache.dso){
        const messier=/^M\d/.test(d.id);if(messier?(cam.fov>=100&&!(d.mag<=6)):(cam.fov>60||d.mag==null||d.mag>lim+1))continue;
        const p=cam.project(disp(v));if(!onScreen(p)||p.c<cut)continue;
        const r=Math.max(4,Math.min(30,(d.maj||6)/60/cam.degPerPx/2));
        c.beginPath();
        if(d.type==='galaxy')c.ellipse(p.x,p.y,r,r*0.5,((d.pa||0)-90)*D2R,0,7);
        else if(d.type==='globular'){c.arc(p.x,p.y,r,0,7);c.moveTo(p.x-r,p.y);c.lineTo(p.x+r,p.y);c.moveTo(p.x,p.y-r);c.lineTo(p.x,p.y+r);}
        else if(d.type==='open'){c.setLineDash([2,2]);c.arc(p.x,p.y,r,0,7);}
        else if(d.type==='planetary'){c.arc(p.x,p.y,r*0.6,0,7);c.moveTo(p.x-r,p.y);c.lineTo(p.x-r*0.6,p.y);c.moveTo(p.x+r*0.6,p.y);c.lineTo(p.x+r,p.y);}
        else c.rect(p.x-r,p.y-r,2*r,2*r);
        c.stroke();c.setLineDash([]);
        if(st.show.names&&(messier||cam.fov<40))label({text:d.id,x:p.x,y:p.y,r:r+1,px:11,color:T.dso,prio:4,rank:d.mag??20,key:'dso:'+d.id},v);
      }
    }

    /* stars: faint first so bright ones sit on top */
    for(let i=cat.n-1;i>=0;i--){
      const m=cat.mag[i];if(m>lim)continue;
      const v=starEnu(i),p=cam.project(disp(v));if(!onScreen(p,8)||p.c<cut)continue;
      const r=clamp(0.55+(lim-m)*0.5,0.45,6.5)*zoomBoost*(T.paper?1.1:1);
      const alpha=clamp((lim-m+0.7)/1.6,0.18,1);
      let col=T.star||E.bvColor(cat.bv[i]);
      if(!T.mono&&!T.star){/* keep colour, fade faint */}
      c.fillStyle=`rgba(${col[0]},${col[1]},${col[2]},${alpha})`;
      c.beginPath();c.arc(p.x,p.y,r,0,7);c.fill();
      if(!T.paper&&m<1.5){const gl=c.createRadialGradient(p.x,p.y,0,p.x,p.y,r*3);gl.addColorStop(0,`rgba(${col[0]},${col[1]},${col[2]},.35)`);gl.addColorStop(1,`rgba(${col[0]},${col[1]},${col[2]},0)`);c.fillStyle=gl;c.beginPath();c.arc(p.x,p.y,r*3,0,7);c.fill();}
      if(st.show.names&&cat.name[i]&&m<=clamp(2.2+Math.log2(120/cam.fov)*1.2,1.5,6))label({text:C.starName(cat,i,st.lang),x:p.x,y:p.y,r:r+1,px:11.5,color:T.textDim,prio:2,rank:m,key:'star:HIP'+cat.hip[i]},v);
    }

    /* Sun, Moon, planets */
    const sun=cache.bodies[0];
    for(const b of cache.bodies){
      const p=cam.project(disp(b.enu));if(!onScreen(p,40)||p.c<cut)continue;
      if(b.name!=='sun'&&b.name!=='moon'&&b.mag>lim+1)continue;
      if(b.name==='sun'){const r=Math.max(6,0.27/cam.degPerPx);c.fillStyle=st.theme==='night'?'#ff6040':st.theme==='paper'?'#e0a000':'#ffe27a';c.beginPath();c.arc(p.x,p.y,r,0,7);c.fill();}
      else if(b.name==='moon')drawMoon(c,cam,p,b,sun,T);
      else{const col=T.star||PLANET_COLOR[b.name];const r=clamp(1.6+(1-b.mag)*0.55,1.6,5.5)*zoomBoost;
        c.fillStyle=`rgb(${col[0]},${col[1]},${col[2]})`;c.beginPath();c.arc(p.x,p.y,r,0,7);c.fill();
        if(T.paper){c.strokeStyle=T.text;c.lineWidth=0.8;c.beginPath();c.arc(p.x,p.y,r+1.5,0,7);c.stroke();}}
      if(st.show.names)label({text:C.bodyName(b.name,st.lang),x:p.x,y:p.y,r:6,px:12.5,weight:'600',color:T.card,prio:1,rank:b.mag,key:'planet:'+b.name},b.enu);
    }
    if(st.show.lines&&st.labelCons&&st.show.names){
      const conColor=T.line.replace(/[\d.]+\)$/,'.85)');
      for(const f of cat.figures){const v=o.hor(E.vec(f.ra,f.dec)),p=cam.project(disp(v));if(!onScreen(p)||p.c<cut)continue;
        label({text:st.lang==='ko'?f.ko:f.latin,x:p.x,y:p.y,px:11.5,color:conColor,prio:3,rank:Math.hypot(p.x-cam.cx,p.y-cam.cy)/1000,center:true},v);}
    }

    /* ground below the horizon */
    if(st.show.horizon)drawGround(c,cam,T,w,h);
    if(st.show.cardinals){
      CARD[st.lang==='ko'?'ko':'en'].forEach((s,k)=>{
        /* just below the horizon, so it does not cover stars */
        const q=cam.project(E.horVec(-Math.min(4,14*cam.degPerPx),k*90));if(!labels||!q||q.c<cut||!onScreen(q,0))return;
        queue.push({text:s,x:clamp(q.x,14,w-14),y:clamp(q.y,14,h-14),px:15,weight:'700',color:T.card,prio:-1,rank:k,center:true,force:true});});
    }

    /* markers: target ring, the answer point, highlights and the line between */
    for(const m of st.markers){
      if(m.line){c.strokeStyle=T.tap;c.setLineDash([4,3]);c.lineWidth=1.5;c.beginPath();curve(c,cam,greatArc(m.line[0],m.line[1]),false,cut);c.stroke();c.setLineDash([]);continue;}
      const p=cam.project(disp(m.enu));if(!p||p.c<cut)continue;
      c.lineWidth=2;
      if(m.style==='target'||m.style==='highlight'){
        const r=m.radiusDeg?Math.max(10,m.radiusDeg/cam.degPerPx):16;
        c.strokeStyle=m.style==='target'?T.ok:T.mark;c.beginPath();c.arc(p.x,p.y,r,0,7);c.stroke();
        if(r<=40)obstacles.push({x0:p.x-r-2,y0:p.y-r-2,x1:p.x+r+2,y1:p.y+r+2});
        if(m.style==='highlight'){c.beginPath();for(const a of [0,90,180,270]){const ca=Math.cos(a*D2R),sa=Math.sin(a*D2R);c.moveTo(p.x+ca*(r+4),p.y+sa*(r+4));c.lineTo(p.x+ca*(r+12),p.y+sa*(r+12));}c.stroke();}
      }else if(m.style==='tap'||m.style==='pending'){
        c.strokeStyle=m.style==='tap'?T.mark:T.tap;const r=9;
        c.beginPath();c.moveTo(p.x-r,p.y);c.lineTo(p.x-3,p.y);c.moveTo(p.x+3,p.y);c.lineTo(p.x+r,p.y);c.moveTo(p.x,p.y-r);c.lineTo(p.x,p.y-3);c.moveTo(p.x,p.y+3);c.lineTo(p.x,p.y+r);c.stroke();
        c.beginPath();c.arc(p.x,p.y,r+3,0,7);c.stroke();
        obstacles.push({x0:p.x-r-5,y0:p.y-r-5,x1:p.x+r+5,y1:p.y+r+5});
      }else if(m.style==='snap'){c.strokeStyle=T.ok;c.setLineDash([3,3]);c.beginPath();c.arc(p.x,p.y,13,0,7);c.stroke();c.setLineDash([]);}
      if(m.label&&labels)queue.push({text:m.label,x:p.x,y:p.y,r:m.style==='target'||m.style==='highlight'?(m.radiusDeg?Math.max(10,m.radiusDeg/cam.degPerPx):16)+2:13,px:13,weight:'700',color:m.style==='tap'?T.mark:T.ok,prio:0,rank:0,key:m.key,force:true,marker:true});
      c.lineWidth=1;
    }
    if(queue.length){
      /* the budget follows the visible sky's area: a phone dome gets a couple of dozen labels, a zoomed tablet more */
      const R=cam.scale*2*Math.tan(Math.min(cam.fov,180)*D2R/4),area=Math.min(w*h,Math.PI*R*R);
      const budget=Math.round(clamp(area/(cam.fov>=150?6500:cam.fov>=60?5000:4000),8,150));
      for(const L of layoutLabels(queue,{w,h,budget,obstacles,measure:(t,px,wt)=>{c.font=font(px,wt);return c.measureText(t).width;}})){
        c.font=font(L.px,L.weight);c.fillStyle=L.color;c.fillText(L.text,L.tx,L.ty);
      }
    }
    /* the dome's edge */
    if(st.view.mode==='dome'&&cam.fov>=170){c.strokeStyle=T.groundLine;c.lineWidth=1.5;c.beginPath();c.arc(cam.cx,cam.cy,cam.scale*2*Math.tan(90*D2R/2),0,7);c.stroke();c.lineWidth=1;}
  }
  function greatArc(a,b){const n=24,out=[];const s=E.sepVec(a,b)*D2R;if(s<1e-9)return[a,b];
    for(let k=0;k<=n;k++){const t=k/n,f1=Math.sin((1-t)*s)/Math.sin(s),f2=Math.sin(t*s)/Math.sin(s);out.push([a[0]*f1+b[0]*f2,a[1]*f1+b[1]*f2,a[2]*f1+b[2]*f2]);}return out;}
  function drawMoon(c,cam,p,b,sun,T){
    const r=Math.max(7,0.26/cam.degPerPx);
    const el=E.sepVec(b.enu,sun.enu)*D2R,i=Math.PI-el;/* phase angle */
    const q=cam.project(disp(sun.enu));let ang=0;
    if(q){ang=Math.atan2(q.y-p.y,q.x-p.x);}else{const t=E.unit([b.enu[0]+(sun.enu[0]-b.enu[0])*0.01,b.enu[1]+(sun.enu[1]-b.enu[1])*0.01,b.enu[2]+(sun.enu[2]-b.enu[2])*0.01]);const s=cam.project(t);if(s)ang=Math.atan2(s.y-p.y,s.x-p.x);}
    const lit=st.theme==='night'?'#ff7a5a':st.theme==='paper'?'#f3e6b0':'#f4f1e6',dark=st.theme==='paper'?'#9a9486':'rgba(60,60,70,.85)';
    c.save();c.translate(p.x,p.y);c.rotate(ang);
    c.fillStyle=dark;c.beginPath();c.arc(0,0,r,0,7);c.fill();
    c.fillStyle=lit;c.beginPath();c.arc(0,0,r,-Math.PI/2,Math.PI/2);c.ellipse(0,0,Math.abs(r*Math.cos(i)),r,0,Math.PI/2,3*Math.PI/2,Math.cos(i)<0);c.fill();
    if(st.theme==='paper'){c.strokeStyle=T.text;c.lineWidth=0.8;c.beginPath();c.arc(0,0,r,0,7);c.stroke();}
    c.restore();
  }
  /* the horizon is a circle (or a line) under stereographic projection: find it from three points, then shade the
     side that holds the nadir */
  function drawGround(c,cam,T,w,h){
    const pts=[cam.az,cam.az+90,cam.az-90].map(a=>cam.project(disp(E.horVec(0,a))));
    if(pts.some(p=>!p))return;
    const [a,b,d]=pts,den=2*(a.x*(b.y-d.y)+b.x*(d.y-a.y)+d.x*(a.y-b.y));
    const nad=cam.project([0,0,-1]);
    c.fillStyle=T.ground;c.strokeStyle=T.groundLine;c.lineWidth=1.5;
    c.save();
    if(Math.abs(den)<1e-6){/* a straight horizon */
      const nx=-(b.y-a.y),ny=b.x-a.x,sideN=nad?Math.sign((nad.x-a.x)*nx+(nad.y-a.y)*ny):-1;
      c.beginPath();const L=Math.max(w,h)*4,ux=(b.x-a.x),uy=(b.y-a.y),ul=Math.hypot(ux,uy)||1;
      const x1=a.x-ux/ul*L,y1=a.y-uy/ul*L,x2=a.x+ux/ul*L,y2=a.y+uy/ul*L,ox=nx/ul*L*sideN,oy=ny/ul*L*sideN;
      c.moveTo(x1,y1);c.lineTo(x2,y2);c.lineTo(x2+ox,y2+oy);c.lineTo(x1+ox,y1+oy);c.closePath();c.fill();c.restore();
      c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke();return;
    }
    const sa=a.x*a.x+a.y*a.y,sb=b.x*b.x+b.y*b.y,sd=d.x*d.x+d.y*d.y;
    const ux=(sa*(b.y-d.y)+sb*(d.y-a.y)+sd*(a.y-b.y))/den,uy=(sa*(d.x-b.x)+sb*(a.x-d.x)+sd*(b.x-a.x))/den,R=Math.hypot(a.x-ux,a.y-uy);
    const inside=nad&&nad.c>-0.999?Math.hypot(nad.x-ux,nad.y-uy)<R:false;
    c.beginPath();
    if(inside){c.arc(ux,uy,R,0,7);c.fill('nonzero');}
    else{c.rect(-10,-10,w+20,h+20);c.moveTo(ux+R,uy);c.arc(ux,uy,R,0,2*Math.PI);c.fill('evenodd');}
    c.restore();c.beginPath();c.arc(ux,uy,R,0,7);c.stroke();c.lineWidth=1;
  }

  /* ---------- loupe ---------- */
  let aim=null;const LOUPE=150,LZOOM=4;
  function paintLoupe(){
    const L=LOUPE,dpr=st.dpr;loupe.width=L*dpr;loupe.height=L*dpr;loupe.style.width=L+'px';loupe.style.height=L+'px';
    const main=cameraNow(),cam=loupeCamera(main,aim.x,aim.y,LZOOM,L);
    lctx.setTransform(dpr,0,0,dpr,0,0);lctx.save();lctx.beginPath();lctx.arc(L/2,L/2,L/2-1,0,7);lctx.clip();
    renderSky(lctx,cam,{w:L,h:L,labels:false,boost:1});
    const T=THEMES[st.theme]||THEMES.night;
    lctx.strokeStyle=T.tap;lctx.lineWidth=1.5;lctx.beginPath();
    lctx.moveTo(L/2-14,L/2);lctx.lineTo(L/2-4,L/2);lctx.moveTo(L/2+4,L/2);lctx.lineTo(L/2+14,L/2);lctx.moveTo(L/2,L/2-14);lctx.lineTo(L/2,L/2-4);lctx.moveTo(L/2,L/2+4);lctx.lineTo(L/2,L/2+14);lctx.stroke();
    lctx.restore();lctx.strokeStyle=T.tap;lctx.lineWidth=2;lctx.beginPath();lctx.arc(L/2,L/2,L/2-1,0,7);lctx.stroke();
    /* above the finger, or below it near the top edge; kept inside the canvas */
    let x=aim.x-L/2,y=aim.y-L-46;if(y<4)y=aim.y+46;
    loupe.style.left=clamp(x,4,st.w-L-4)+'px';loupe.style.top=clamp(y,4,st.h-L-4)+'px';loupe.hidden=false;
  }
  function endAim(){aim=null;loupe.hidden=true;}

  /* ---------- input ---------- */
  const ptrs=new Map();let penDown=null,penUpAt=-1e9,gesture=null,longTimer=0;
  const now=()=>performance.now();
  const local=ev=>{const r=canvas.getBoundingClientRect();return{x:ev.clientX-r.left,y:ev.clientY-r.top};};
  const bigTouch=ev=>(ev.width||0)>40||(ev.height||0)>40;
  function viewChanged(){draw();opts.onViewChange?.({...st.view});}
  function panBy(dx,dy){
    const cam=cameraNow(),dpp=cam.degPerPx;
    if(st.view.mode==='dome'){/* turn about the zenith: follow the pointer's angle around the centre */
      return;}
    st.view.az=E.norm360(st.view.az-dx*dpp/Math.max(0.25,Math.cos(st.view.alt*D2R)));
    st.view.alt=clamp(st.view.alt+dy*dpp,-20,90);
    viewChanged();
  }
  function turnDome(p0,p1){
    const cx=st.w/2,cy=st.h/2,a0=Math.atan2(p0.y-cy,p0.x-cx),a1=Math.atan2(p1.y-cy,p1.x-cx);
    let d=(a1-a0)/D2R;if(d>180)d-=360;if(d<-180)d+=360;
    st.view.az=E.norm360(st.view.az-d);viewChanged();
  }
  /* zooming into the dome turns it into a local view about the zenith (same picture), which can then be panned */
  function fovTo(v){st.view.fov=clamp(v,st.minFov,st.view.mode==='dome'?st.maxFov:150);if(st.view.mode==='dome'&&st.view.fov<110){st.view.mode='local';st.view.alt=90;}}
  function zoomBy(f){fovTo(st.view.fov*f);viewChanged();}
  function onDown(ev){
    const type=ev.pointerType||'mouse',t=now();
    if(type==='touch'&&(penDown!=null||t-penUpAt<500||bigTouch(ev)))return;
    if(type==='mouse'&&ev.button!==0)return;
    try{canvas.setPointerCapture(ev.pointerId);}catch(e){}
    const p=local(ev);
    if(type==='pen'){penDown=ev.pointerId;for(const id of [...ptrs.keys()])if(ptrs.get(id).type==='touch')ptrs.delete(id);}
    ptrs.set(ev.pointerId,{type,x:p.x,y:p.y,x0:p.x,y0:p.y,t0:t,moved:false});
    clearTimeout(longTimer);
    if(ptrs.size===1){
      gesture={kind:'one',id:ev.pointerId};
      if(st.interaction==='aim'){
        if(type==='pen'){aim={x:p.x,y:p.y,id:ev.pointerId};draw();}
        else if(type==='touch')longTimer=setTimeout(()=>{const q=ptrs.get(ev.pointerId);if(q&&!q.moved&&ptrs.size===1){aim={x:q.x,y:q.y,id:ev.pointerId};try{navigator.vibrate?.(8);}catch(e){}draw();}},260);
      }
    }else if(ptrs.size===2){
      endAim();const [a,b]=[...ptrs.values()];gesture={kind:'pinch',d0:Math.hypot(a.x-b.x,a.y-b.y),fov0:st.view.fov,mx:(a.x+b.x)/2,my:(a.y+b.y)/2};draw();
    }
    ev.preventDefault();
  }
  function onMove(ev){
    const q=ptrs.get(ev.pointerId);if(!q)return;
    const p=local(ev),dx=p.x-q.x,dy=p.y-q.y;
    if(Math.hypot(p.x-q.x0,p.y-q.y0)>(q.type==='touch'?9:5))q.moved=true;
    q.x=p.x;q.y=p.y;
    if(aim&&aim.id===ev.pointerId){aim.x=p.x;aim.y=p.y;draw();ev.preventDefault();return;}
    if(gesture?.kind==='pinch'&&ptrs.size>=2){
      const [a,b]=[...ptrs.values()],d=Math.hypot(a.x-b.x,a.y-b.y),mx=(a.x+b.x)/2,my=(a.y+b.y)/2;
      if(gesture.d0>10)fovTo(gesture.fov0*gesture.d0/Math.max(10,d));
      if(st.view.mode==='dome')turnDome({x:gesture.mx,y:gesture.my},{x:mx,y:my});else panBy(mx-gesture.mx,my-gesture.my);
      gesture.mx=mx;gesture.my=my;viewChanged();
    }else if(gesture?.kind==='one'&&q.moved&&!st.frozen){
      if(st.view.mode==='dome')turnDome({x:p.x-dx,y:p.y-dy},p);else panBy(dx,dy);
    }
    ev.preventDefault();
  }
  function onUp(ev){
    const q=ptrs.get(ev.pointerId);clearTimeout(longTimer);
    if(ev.pointerId===penDown){penDown=null;penUpAt=now();}
    if(!q)return;
    ptrs.delete(ev.pointerId);
    const p=local(ev);
    if(ev.type==='pointercancel'){if(aim&&aim.id===ev.pointerId){endAim();draw();}if(!ptrs.size)gesture=null;return;}
    if(aim&&aim.id===ev.pointerId){const a={x:aim.x,y:aim.y};endAim();draw();opts.onTap?.(a.x,a.y,{pointerType:q.type,aimed:true});}
    else if(gesture?.kind==='one'&&!q.moved&&now()-q.t0<600){opts.onTap?.(p.x,p.y,{pointerType:q.type,aimed:false});}
    if(!ptrs.size)gesture=null;else if(ptrs.size===1){const [id]=ptrs.keys();gesture={kind:'one',id};const r=ptrs.get(id);r.moved=true;}
  }
  canvas.addEventListener('pointerdown',onDown);
  canvas.addEventListener('pointermove',onMove);
  canvas.addEventListener('pointerup',onUp);
  canvas.addEventListener('pointercancel',onUp);
  canvas.addEventListener('lostpointercapture',ev=>{if(ptrs.has(ev.pointerId))onUp(Object.assign({},ev,{type:'pointercancel',pointerId:ev.pointerId}));});
  canvas.addEventListener('wheel',ev=>{ev.preventDefault();zoomBy(Math.exp(ev.deltaY*0.0012));},{passive:false});
  canvas.addEventListener('contextmenu',ev=>ev.preventDefault());
  canvas.addEventListener('keydown',ev=>{
    const k=ev.key;if(k==='+'||k==='=')zoomBy(0.8);else if(k==='-'||k==='_')zoomBy(1.25);
    else if(k==='ArrowLeft'){if(st.view.mode==='dome')st.view.az=E.norm360(st.view.az+5);else st.view.az=E.norm360(st.view.az-st.view.fov/10);viewChanged();}
    else if(k==='ArrowRight'){if(st.view.mode==='dome')st.view.az=E.norm360(st.view.az-5);else st.view.az=E.norm360(st.view.az+st.view.fov/10);viewChanged();}
    else if(k==='ArrowUp'&&st.view.mode!=='dome'){st.view.alt=clamp(st.view.alt+st.view.fov/10,-20,90);viewChanged();}
    else if(k==='ArrowDown'&&st.view.mode!=='dome'){st.view.alt=clamp(st.view.alt-st.view.fov/10,-20,90);viewChanged();}
    else return;ev.preventDefault();
  });
  const ro=typeof ResizeObserver==='function'?new ResizeObserver(()=>resize()):null;
  if(ro)ro.observe(wrap);else root.addEventListener('resize',resize);
  requestAnimationFrame(resize);

  const api={
    canvas,wrap,state:st,
    setObserver,
    setView(v){st.view={...st.view,...v};if(st.view.mode==='dome'){st.view.alt=90;}draw();},
    getView:()=>({...st.view}),
    setShow(s){st.show={...st.show,...s};draw();},
    getShow:()=>({...st.show}),
    setTheme(t){st.theme=THEMES[t]?t:'night';wrap.dataset.skyTheme=st.theme;draw();},
    setLang(l){st.lang=l;draw();},
    setLimitMag(m){st.limitMag=clamp(+m||5.5,1,6.5);draw();},
    setRefraction(on){st.refraction=!!on;draw();},
    setInteraction(mode){st.interaction=mode;endAim();},
    setMarkers(list){st.markers=list||[];draw();},
    camera:cameraNow,
    zoomBy,
    /* the true (unrefracted) horizon direction under a screen point */
    unproject(x,y){return undisp(cameraNow().unproject(x,y));},
    project(enu){return cameraNow().project(disp(enu));},
    degPerPxAt(x,y){return cameraNow().degPerPxAt(x,y);},
    redraw:()=>draw(true),resize,
    destroy(){destroyed=true;cancelAnimationFrame(raf);ro?.disconnect();wrap.remove();}
  };
  wrap.dataset.skyTheme=st.theme;
  return api;
}
SKY.view={create,THEMES,layoutLabels};
})(typeof self!=='undefined'?self:this);
