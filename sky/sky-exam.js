/* HaslaLab sky observation questions: item format, checks, grading, name choices and the "find tonight" generator.
   Browser: window.HL_SKY.exam; Node: require(). Pure functions only (no DOM, no storage).

   Item (JSON)
     {id, type: "find" | "name",
      observer: {lat, lon, utc, tz?, place?: {ko, en}},
      view: {mode: "dome" | "local", alt?, az?, ra?, dec?, fov},   centre by alt/az, or by RA/Dec (J2000) for a local view
      show: {horizon, cardinals, grid: false | "altaz" | "eq", lines, names, boundaries, ecliptic, equator, meridian},
      target: {kind: "star" | "planet" | "dso", id},                 star "HIP32349", planet "jupiter", dso "M42"
      tolerance_deg (find, default 1.5), time_limit_s (0 = none), choices? (name: target refs, the answer among them)} */
(function(root,factory){
  const node=typeof module==='object'&&module.exports;
  const api=factory(node?require('./sky-engine.js'):root.HL_SKY.engine,node?require('./sky-catalog.js'):root.HL_SKY.catalog);
  if(node)module.exports=api;else{root.HL_SKY=root.HL_SKY||{};root.HL_SKY.exam=api;}
})(typeof self!=='undefined'?self:this,function(E,C){
'use strict';
const DEFAULT_TOLERANCE=1.5,TOUCH_PX=8,MAX_TOL_FACTOR=3;
const SHOW_KEYS=['horizon','cardinals','grid','lines','names','boundaries','ecliptic','equator','meridian'];
/* what a find question may never show while it is open */
const FIND_HIDDEN={names:false,lines:false,grid:false,boundaries:false};

/* deterministic random numbers from a string seed (mulberry32 over an FNV-1a hash) */
function rng(seed){
  let h=2166136261>>>0;for(const ch of String(seed)){h^=ch.codePointAt(0);h=Math.imul(h,16777619)>>>0;}
  let a=h||1;
  return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296;};
}
const shuffle=(list,r)=>{const a=list.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
const sameTarget=(a,b)=>!!a&&!!b&&a.kind===b.kind&&String(a.id)===String(b.id);

function normalize(item){
  const it=JSON.parse(JSON.stringify(item||{}));
  it.type=it.type==='name'?'name':'find';
  it.view=it.view||{mode:'dome'};
  it.view.mode=it.view.mode==='local'?'local':'dome';
  if(it.view.mode==='dome'){it.view.alt=90;it.view.az=Number.isFinite(it.view.az)?it.view.az:180;it.view.fov=Number.isFinite(it.view.fov)?it.view.fov:190;}
  else{if(!Number.isFinite(it.view.fov))it.view.fov=60;}
  const show={horizon:true,cardinals:true,grid:false,lines:false,names:false,boundaries:false,ecliptic:false,equator:false,meridian:false,...(it.show||{})};
  it.show={};for(const k of SHOW_KEYS)it.show[k]=k==='grid'?(show.grid==='eq'||show.grid==='altaz'?show.grid:false):!!show[k];
  if(it.type==='find')Object.assign(it.show,FIND_HIDDEN);
  if(it.type==='name')it.show.names=false;
  it.tolerance_deg=Number.isFinite(it.tolerance_deg)&&it.tolerance_deg>0?it.tolerance_deg:DEFAULT_TOLERANCE;
  it.time_limit_s=Number.isFinite(it.time_limit_s)&&it.time_limit_s>0?Math.round(it.time_limit_s):0;
  return it;
}
/* problems with an item, as short English codes (an empty list means it can be used) */
function validate(item,cat){
  const e=[];
  if(!item||typeof item!=='object')return['not an object'];
  if(!item.id||typeof item.id!=='string')e.push('id missing');
  if(!['find','name'].includes(item.type))e.push('type must be find or name');
  const o=item.observer||{};
  if(!(Math.abs(o.lat)<=90))e.push('observer.lat out of range');
  if(!(Math.abs(o.lon)<=180))e.push('observer.lon out of range');
  if(!Number.isFinite(Date.parse(o.utc)))e.push('observer.utc is not a date');
  else{const y=new Date(o.utc).getUTCFullYear();if(y<1800||y>2050)e.push('observer.utc outside 1800–2050');}
  const v=item.view||{};
  if(v.mode&&!['dome','local'].includes(v.mode))e.push('view.mode must be dome or local');
  if(v.mode==='local'&&!(Number.isFinite(v.alt)&&Number.isFinite(v.az))&&!(Number.isFinite(v.ra)&&Number.isFinite(v.dec)))e.push('local view needs alt/az or ra/dec');
  if(v.fov!=null&&!(v.fov>=1&&v.fov<=230))e.push('view.fov out of range');
  if(!item.target||!['star','planet','dso'].includes(item.target.kind))e.push('target.kind must be star, planet or dso');
  else if(cat&&!C.resolve(cat,item.target))e.push('target not in catalogue');
  if(item.tolerance_deg!=null&&!(item.tolerance_deg>0&&item.tolerance_deg<=30))e.push('tolerance_deg out of range');
  if(item.choices!=null){
    if(!Array.isArray(item.choices)||item.choices.length<2||item.choices.length>6)e.push('choices must list 2–6 targets');
    else if(!item.choices.some(c=>sameTarget(c,item.target)))e.push('choices must include the target');
    else if(cat&&item.choices.some(c=>!C.resolve(cat,c)))e.push('a choice is not in the catalogue');
  }
  return e;
}
const observerOf=item=>E.observer(item.observer);
/* the view centre in alt/az for this observer */
function viewOf(item,obs){
  const v=normalize(item).view;
  if(v.mode==='dome')return{alt:90,az:v.az,fov:v.fov,mode:'dome'};
  if(Number.isFinite(v.ra)&&Number.isFinite(v.dec)){const h=obs.altaz(v.ra,v.dec);return{alt:h.alt,az:h.az,fov:v.fov,mode:'local'};}
  return{alt:v.alt,az:v.az,fov:v.fov,mode:'local'};
}
/* A finger covers several pixels: the tolerance grows to TOUCH_PX pixels at the current zoom, but never beyond
   three times the item's own tolerance, so zooming out cannot turn a precise question into a loose one. */
function effectiveTolerance(tol,degPerPx){
  const t=Number.isFinite(tol)&&tol>0?tol:DEFAULT_TOLERANCE;
  if(!Number.isFinite(degPerPx)||degPerPx<=0)return t;
  return Math.min(Math.max(t,TOUCH_PX*degPerPx),t*MAX_TOL_FACTOR);
}
/* grade a find answer: tap is a horizon direction (ENU unit vector, as unprojected from the screen) */
function gradeFind(item,cat,tapEnu,{degPerPx,obs}={}){
  const it=normalize(item),o=obs||observerOf(it),p=C.place(cat,o,it.target);
  if(!p)throw Error('unknown target');
  const sep=E.sepVec(tapEnu,p.enu),tol=effectiveTolerance(it.tolerance_deg,degPerPx);
  const tap=E.horOf(tapEnu),radec=o.radecOf(tap.alt,tap.az);
  return{correct:sep<=tol,sepDeg:sep,toleranceDeg:tol,itemToleranceDeg:it.tolerance_deg,target:{alt:p.alt,az:p.az},tap:{alt:tap.alt,az:tap.az,ra:radec.ra,dec:radec.dec}};
}
function gradeName(item,choice){return{correct:sameTarget(item.target,choice),answer:item.target,picked:choice||null};}

/* 4–6 name choices: the answer plus objects of the same kind that are nearby on the sky or of similar brightness */
function makeChoices(cat,item,{count=4,seed}={}){
  const it=normalize(item);
  if(Array.isArray(it.choices)&&it.choices.length>=2)return it.choices.slice();
  const r=rng(seed??it.id),o=observerOf(it),t=C.place(cat,o,it.target);
  if(!t)throw Error('unknown target');
  count=Math.max(4,Math.min(6,count));
  let pool;
  if(t.kind==='planet')pool=E.PLANETS.map(id=>({kind:'planet',id}));
  else if(t.kind==='dso')pool=cat.dso.filter(d=>/^M\d/.test(d.id)).map(d=>({kind:'dso',id:d.id}));
  /* well-known names only (those with a Korean name too), and no close companions of the answer such as α Cen B */
  else pool=cat.named.filter(i=>cat.hip[i]&&!cat.companion[i]&&C.STAR_KO[cat.name[i]]&&cat.mag[i]<=Math.max(2.6,t.mag+1.2)).map(i=>({kind:'star',id:'HIP'+cat.hip[i]}));
  const tType=t.kind==='dso'?cat.dsoById.get(t.id)?.type:null;
  const scored=pool.filter(c=>!sameTarget(c,it.target)).map(c=>{
    const p=C.place(cat,o,c);const sep=E.sepVec(p.enu,t.enu),dm=Math.abs((p.mag??0)-(t.mag??0));
    if(sep<0.3)return null;
    /* close on the sky or close in brightness, up in the same sky, of the same kind; a little noise so the same
       distractors do not always win */
    const below=p.alt<0?1.2:0,kind=tType&&cat.dsoById.get(c.id)?.type!==tType?0.4:0;
    return{c,score:Math.min(sep/30,1)+Math.min(dm/2,1)+below+kind+r()*0.35,label:C.label(cat,c,'en')};
  }).filter(Boolean).sort((a,b)=>a.score-b.score);
  const seen=new Set([C.label(cat,it.target,'en')]),picked=[];
  for(const s of scored){if(picked.length>=count-1)break;if(seen.has(s.label))continue;seen.add(s.label);picked.push(s.c);}
  return shuffle([it.target,...picked],r);
}

/* random "find tonight" items for an observer: bright named stars, visible planets and Messier objects that are
   well above the horizon at that moment */
function generateTonight(cat,{lat,lon,utc,count=8,seed='tonight',minAlt=20,types=['find','name'],tz,place}={}){
  const r=rng(seed+'|'+lat+'|'+lon+'|'+utc),o=E.observer({lat,lon,utc});
  const sun=o.body('sun');
  const pool=C.candidates(cat,{maxStarMag:2.6,messier:true,dsoMaxMag:sun.alt<-12?7.5:6}).map(c=>({c,p:C.place(cat,o,c)}))
    .filter(x=>x.p&&x.p.alt>=minAlt&&(x.c.kind==='planet'?x.p.mag<=(sun.alt<-6?6:-1):sun.alt<-6));/* in daylight or bright twilight only a brilliant planet */
  const groups={star:shuffle(pool.filter(x=>x.c.kind==='star'),r),planet:shuffle(pool.filter(x=>x.c.kind==='planet'),r),dso:shuffle(pool.filter(x=>x.c.kind==='dso'),r)};
  const out=[],order=['star','planet','star','dso','star','planet','dso','star'];
  for(let i=0;out.length<count&&i<count*4;i++){
    const g=groups[order[i%order.length]];const x=g&&g.shift();if(!x)continue;
    const type=types[Math.floor(r()*types.length)]||'find';
    const local=x.c.kind==='dso'||r()<0.4;
    const item={id:`tonight-${out.length+1}`,type,observer:{lat,lon,utc,...(tz?{tz}:{}),...(place?{place}:{})},
      view:local?{mode:'local',alt:Math.round(Math.min(80,Math.max(15,x.p.alt+(r()-0.5)*20))),az:Math.round(E.norm360(x.p.az+(r()-0.5)*40)),fov:x.c.kind==='dso'?60:90}:{mode:'dome',az:180,fov:190},
      show:{horizon:true,cardinals:true},target:x.c,tolerance_deg:x.c.kind==='dso'?2:DEFAULT_TOLERANCE,time_limit_s:type==='find'?60:30};
    if(type==='name')item.choices=makeChoices(cat,item,{count:4,seed:seed+out.length});
    out.push(normalize(item));
  }
  return out;
}
function summarize(results){
  const n=results.length,ok=results.filter(x=>x.correct).length;
  const seps=results.filter(x=>Number.isFinite(x.sepDeg)).map(x=>x.sepDeg);
  return{count:n,correct:ok,meanSepDeg:seps.length?seps.reduce((a,b)=>a+b,0)/seps.length:null};
}
return{DEFAULT_TOLERANCE,TOUCH_PX,MAX_TOL_FACTOR,SHOW_KEYS,rng,shuffle,sameTarget,normalize,validate,observerOf,viewOf,effectiveTolerance,gradeFind,gradeName,makeChoices,generateTonight,summarize};
});
