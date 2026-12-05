/* HaslaLab "천문 관측 (베타)" — sky observation questions (admin-only beta).
   window.HL_SKY.app.mount(host, {lang, isAdmin, base, theme}) → {destroy}
   Tabs: a seeded practice set, random "tonight" questions, free viewing, and the item editor (export/import JSON).
   Results are recorded only in this browser (localStorage "hlSkyLog"); nothing goes to ratings or the server. */
(function(root){
'use strict';
const SKY=root.HL_SKY=root.HL_SKY||{};
const E=SKY.engine,C=SKY.catalog,X=SKY.exam;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LOG_KEY='hlSkyLog',DRAFT_KEY='hlSkyDraft',PREF_KEY='hlSkyPrefs';
const store={get(k,d){try{const v=JSON.parse(localStorage.getItem(k)||'null');return v??d;}catch(e){return d;}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}}};
const PLACES=[
  {id:'seoul',ko:'서울',en:'Seoul',lat:37.5665,lon:126.978,tz:'Asia/Seoul'},
  {id:'bohyunsan',ko:'보현산천문대',en:'Bohyunsan Observatory',lat:36.1648,lon:128.9767,tz:'Asia/Seoul'},
  {id:'laserena',ko:'칠레 라세레나 (세로 톨롤로)',en:'La Serena, Chile (Cerro Tololo)',lat:-30.1691,lon:-70.8063,tz:'America/Santiago'},
  {id:'sydney',ko:'시드니',en:'Sydney',lat:-33.8688,lon:151.2093,tz:'Australia/Sydney'},
  {id:'equator',ko:'적도 (나이로비)',en:'Equator (Nairobi)',lat:-1.2921,lon:36.8219,tz:'Africa/Nairobi'}
];
const TZS=['UTC','Asia/Seoul','America/Santiago','Australia/Sydney','Africa/Nairobi','Europe/London','America/New_York'];

/* ---------- time zones ---------- */
function tzOffsetMin(tz,ms){
  try{const f=new Intl.DateTimeFormat('en-US',{timeZone:tz,hourCycle:'h23',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit'});
    const p=Object.fromEntries(f.formatToParts(new Date(ms)).map(x=>[x.type,x.value]));
    return(Date.UTC(+p.year,+p.month-1,+p.day,+p.hour%24,+p.minute,+p.second)-Math.floor(ms/1000)*1000)/60000;}catch(e){return 0;}
}
/* "2025-01-15T21:00" in tz → ISO UTC */
function zonedToUtc(local,tz){
  const guess=Date.parse(local+(local.length<=16?':00':'')+'Z');if(!Number.isFinite(guess))return null;
  let t=guess-tzOffsetMin(tz,guess)*60000;t=guess-tzOffsetMin(tz,t)*60000;
  return new Date(t).toISOString().replace(/\.000Z$/,'Z');
}
function utcToZonedInput(utc,tz){const ms=Date.parse(utc);const d=new Date(ms+tzOffsetMin(tz,ms)*60000);return d.toISOString().slice(0,16);}
function fmtTime(utc,tz,lang){
  try{return new Intl.DateTimeFormat(lang==='ko'?'ko-KR':'en-GB',{timeZone:tz||'UTC',year:'numeric',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit',timeZoneName:'short'}).format(new Date(utc));}
  catch(e){return utc;}
}
const tkey=t=>t?t.kind+':'+t.id:'';
const fmtDeg=d=>d>=10?d.toFixed(0)+'°':d>=1?d.toFixed(1)+'°':(d*60).toFixed(0)+'′';
const dirName=(az,lang)=>{const k=Math.round(E.norm360(az)/45)%8;return(lang==='ko'?['북','북동','동','남동','남','남서','서','북서']:['N','NE','E','SE','S','SW','W','NW'])[k];};

function mount(host,opts={}){
  const lang=opts.lang==='en'?'en':'ko',L=(ko,en)=>lang==='ko'?ko:en;
  const base=(opts.base||'sky/').replace(/\/?$/,'/');
  if(!opts.isAdmin){
    host.innerHTML=`<section class="sky-soon" role="status"><h2>${L('준비 중','Coming soon')}</h2><p>${L('천문 관측 문제는 준비 중입니다.','Sky observation questions are on the way.')}</p></section>`;
    return{destroy(){host.innerHTML='';}};
  }
  const prefs=store.get(PREF_KEY,{theme:opts.theme||'night',limitMag:5.5});
  host.classList.add('sky-app');host.dataset.skyTheme=prefs.theme;
  host.innerHTML=`<div class="sky-loading" role="status">${L('별 목록을 불러오는 중…','Loading the star catalogue…')}</div>`;
  let destroyed=false,cat=null,view=null,seed=[],mode='practice',runner=null,timerId=0;
  let pool=null;const snapPool=()=>pool||(pool=C.snapPool(cat));
  const v=opts.version?('?v='+encodeURIComponent(opts.version)):'';
  const get=f=>fetch(base+f+v).then(r=>{if(!r.ok)throw Error(f+' '+r.status);return r.json();});
  Promise.all([get('data/stars.json'),get('data/dso.json'),get('data/constellations.json'),get('items/seed.json')]).then(([stars,dso,constellations,items])=>{
    if(destroyed)return;
    cat=C.load({stars,dso,constellations});seed=(items.items||[]).map(X.normalize);
    build();
  }).catch(err=>{if(destroyed)return;host.innerHTML=`<p class="sky-error" role="alert">${L('하늘 자료를 불러오지 못했습니다.','Could not load the sky data.')} <small>${esc(err.message)}</small></p>`;});

  function build(){
    host.innerHTML=`
      <div class="sky-top">
        <nav class="sky-tabs" role="tablist" aria-label="${L('천문 관측 메뉴','Sky observation')}">
          ${[['practice',L('문제 풀기','Practice set')],['tonight',L('오늘 밤 문제','Tonight')],['explore',L('자유 관측','Explore')],['editor',L('문제 편집기','Item editor')]].map(([k,t])=>`<button type="button" role="tab" data-tab="${k}" aria-selected="${k===mode}">${t}</button>`).join('')}
        </nav>
        <label class="sky-theme">${L('화면','Theme')} <select data-sky-theme-select>
          ${[['night',L('야간(적색)','Night (red)')],['dark',L('어두운','Dark')],['paper',L('종이','Paper')]].map(([k,t])=>`<option value="${k}"${k===prefs.theme?' selected':''}>${t}</option>`).join('')}
        </select></label>
      </div>
      <div class="sky-panel" data-panel></div>
      <div class="sky-stage" data-stage>
        <div class="sky-hud" data-hud></div>
        <div class="sky-zoom"><button type="button" data-zoom="in" aria-label="${L('확대','Zoom in')}">+</button><button type="button" data-zoom="out" aria-label="${L('축소','Zoom out')}">−</button><button type="button" data-dome aria-label="${L('전천/부분 보기 전환','Toggle all-sky view')}">${L('전천','Dome')}</button></div>
      </div>
      <div class="sky-below" data-below></div>
      <p class="sky-credit">${L('별·천체·별자리 자료','Star, object and constellation data')}: HYG v4.4 (astronexus), OpenNGC (M. Verga), Stellarium “modern” sky culture — CC BY-SA 4.0. ${L('가공 자료도 CC BY-SA 4.0입니다.','Derived data CC BY-SA 4.0.')} <a href="${esc(base)}data/LICENSE-DATA.md" target="_blank" rel="noopener">${L('출처','Sources')}</a></p>`;
    const stage=host.querySelector('[data-stage]');
    view=SKY.view.create(stage,{catalog:cat,lang,theme:prefs.theme,onTap,overlays:()=>stage.querySelectorAll('.sky-zoom button,.sky-hud'),onViewChange:()=>{syncDome();if(mode==='editor')editor?.onView();}});
    stage.prepend(view.wrap);
    view.setLimitMag(prefs.limitMag||5.5);
    host.querySelector('[data-sky-theme-select]').onchange=e=>{prefs.theme=e.target.value;store.set(PREF_KEY,prefs);host.dataset.skyTheme=prefs.theme;view.setTheme(prefs.theme);};
    host.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>switchTab(b.dataset.tab));
    host.querySelector('[data-zoom="in"]').onclick=()=>view.zoomBy(0.75);
    host.querySelector('[data-zoom="out"]').onclick=()=>view.zoomBy(1.33);
    host.querySelector('[data-dome]').onclick=()=>{const g=view.getView();if(g.mode==='dome')view.setView({mode:'local',alt:35,az:g.az===180?180:g.az,fov:80});else view.setView({mode:'dome',alt:90,az:180,fov:190});syncDome();};
    switchTab(mode);
  }
  function syncDome(){const b=host.querySelector('[data-dome]');if(b)b.textContent=view.getView().mode==='dome'?L('부분','Local'):L('전천','Dome');}
  const panel=()=>host.querySelector('[data-panel]'),below=()=>host.querySelector('[data-below]'),hud=()=>host.querySelector('[data-hud]');
  function switchTab(k){
    mode=k;clearInterval(timerId);runner=null;editor=null;
    host.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.tab===k)));
    view.setMarkers([]);hud().innerHTML='';below().innerHTML='';
    if(k==='practice')startSet(seed,L('기본 문제','Practice set'));
    else if(k==='tonight')tonightPanel();
    else if(k==='explore')explorePanel();
    else editorPanel();
  }

  /* ---------- question runner ---------- */
  function startSet(items,title){
    runner={items,title,i:0,results:[]};
    panel().innerHTML=`<div class="sky-setbar"><b>${esc(title)}</b> <span class="mono" data-count>${items.length}${L('문제',' items')}</span>
      <button type="button" class="sky-btn" data-start>${L('처음부터','Start over')}</button></div>`;
    panel().querySelector('[data-start]').onclick=()=>startSet(items,title);
    showItem();
  }
  function applyItemView(it,obs){
    const vw=X.viewOf(it,obs);
    view.setObserver(it.observer);
    view.setView(vw.mode==='dome'?{mode:'dome',alt:90,az:vw.az,fov:vw.fov}:{mode:'local',alt:vw.alt,az:vw.az,fov:vw.fov});
    view.setShow({...it.show,dso:false});syncDome();
  }
  function observerLine(it){
    const o=it.observer,pl=o.place?.[lang]||PLACES.find(p=>Math.abs(p.lat-o.lat)<0.01&&Math.abs(p.lon-o.lon)<0.01)?.[lang]||`${o.lat.toFixed(2)}°, ${o.lon.toFixed(2)}°`;
    return`${esc(pl)} · ${esc(fmtTime(o.utc,o.tz||PLACES.find(p=>p.lat===o.lat&&p.lon===o.lon)?.tz||'UTC',lang))}`;
  }
  function showItem(){
    clearInterval(timerId);
    const R=runner;if(!R)return;
    if(R.i>=R.items.length)return showSummary();
    const it=R.items[R.i],obs=X.observerOf(it);
    R.cur={it,obs,pending:null,answered:false,t0:performance.now()};
    applyItemView(it,obs);
    const name=C.label(cat,it.target,lang);
    const sunMoon=it.target.kind==='planet'&&(it.target.id==='sun'||it.target.id==='moon');
    const kindWord=sunMoon?'':it.target.kind==='planet'?L('행성','planet'):it.target.kind==='dso'?C.typeName(C.resolve(cat,it.target)?.type,lang):L('별','star');
    let body;
    if(it.type==='find'){
      view.setInteraction('aim');view.setMarkers([]);
      body=`<p class="sky-q"><span class="sky-kind">${L('찾아 누르기','Find and tap')}</span> ${L(`${kindWord?esc(kindWord)+' ':''}<b>${esc(name)}</b>${C.josa(name,'을/를')} 하늘에서 찾아 누르세요.`,`Find the ${kindWord?esc(kindWord)+' ':''}<b>${esc(name)}</b> and tap it.`)}</p>
        <p class="sky-hint">${L('손가락을 잠시 누르고 있거나 펜을 대면 돋보기가 나옵니다. 떼면 그 자리가 답이 됩니다.','Hold a finger still, or touch with a pen, for a magnifier; lift to answer there.')}</p>
        <div class="sky-actions"><button type="button" class="sky-btn pri" data-submit disabled>${L('이 위치로 제출','Submit this point')}</button><button type="button" class="sky-btn" data-skip>${L('모르겠어요','Give up')}</button></div>`;
    }else{
      view.setInteraction('pan');
      const p=C.place(cat,obs,it.target);
      view.setMarkers([{enu:p.enu,style:'highlight'}]);
      const choices=X.makeChoices(cat,it,{count:it.choices?.length||5});R.cur.choices=choices;
      body=`<p class="sky-q"><span class="sky-kind">${L('이름 대기','Name it')}</span> ${L('표시된 천체의 이름은 무엇일까요?','What is the marked object?')}</p>
        <div class="sky-choices" role="group" aria-label="${L('보기','Choices')}">${choices.map((c,k)=>`<button type="button" class="sky-choice" data-choice="${k}">${esc(C.label(cat,c,lang))}</button>`).join('')}</div>
        <div class="sky-actions"><button type="button" class="sky-btn" data-skip>${L('모르겠어요','Give up')}</button></div>`;
    }
    below().innerHTML=`<div class="sky-card" data-qcard>
      <div class="sky-meta"><span class="mono">${R.i+1} / ${R.items.length}</span> · ${observerLine(it)}${it.time_limit_s?` · <span class="mono" data-timer>${it.time_limit_s}s</span>`:''}</div>
      ${body}<div class="sky-result" data-result aria-live="polite"></div></div>`;
    hud().textContent=it.type==='find'?L('이름·별자리선·격자가 꺼져 있습니다','Names, lines and grids are off'):'';
    const card=below().querySelector('[data-qcard]');
    card.querySelector('[data-submit]')?.addEventListener('click',()=>submitFind());
    card.querySelector('[data-skip]').onclick=()=>it.type==='find'?submitFind(true):submitName(null);
    card.querySelectorAll('[data-choice]').forEach(b=>b.onclick=()=>submitName(R.cur.choices[+b.dataset.choice]));
    if(it.time_limit_s){
      const end=performance.now()+it.time_limit_s*1000;
      timerId=setInterval(()=>{const left=Math.max(0,Math.ceil((end-performance.now())/1000));const t=card.querySelector('[data-timer]');if(t)t.textContent=left+'s';
        if(left<=0){clearInterval(timerId);if(!R.cur.answered){if(it.type==='find')submitFind(!R.cur.pending,true);else submitName(null,true);}}},250);
    }
  }
  function onTap(x,y,info){
    if(mode==='explore')return exploreTap(x,y);
    if(mode==='editor')return editor?.tap(x,y);
    const R=runner;if(!R?.cur||R.cur.answered||R.cur.it.type!=='find')return;
    const enu=view.unproject(x,y);
    R.cur.pending={enu,degPerPx:view.degPerPxAt(x,y),pointerType:info.pointerType,aimed:info.aimed};
    view.setMarkers([{enu,style:'pending'}]);
    const b=below().querySelector('[data-submit]');if(b){b.disabled=false;b.focus({preventScroll:true});}
  }
  function record(entry){const log=store.get(LOG_KEY,[]);log.push(entry);store.set(LOG_KEY,log.slice(-500));}
  function reveal(it,obs){
    view.setShow({names:true,lines:true,dso:false});
    hud().textContent='';
    const btn=document.createElement('button');btn.type='button';btn.className='sky-btn pri';btn.textContent=runner.i+1<runner.items.length?L('다음 문제','Next'):L('결과 보기','See results');
    btn.onclick=()=>{runner.i++;showItem();};
    const card=below().querySelector('[data-qcard]');
    card.querySelectorAll('[data-submit],[data-skip]').forEach(b=>b.remove());
    card.querySelector('.sky-actions')?.append(btn)||card.append(btn);
    btn.focus({preventScroll:true});
  }
  function submitFind(giveUp=false,timeout=false){
    const R=runner,cur=R.cur;if(!cur||cur.answered)return;
    if(!giveUp&&!cur.pending)return;
    cur.answered=true;clearInterval(timerId);
    const it=cur.it,p=C.place(cat,cur.obs,it.target),ms=Math.round(performance.now()-cur.t0);
    let res;
    if(cur.pending&&!giveUp){res=X.gradeFind(it,cat,cur.pending.enu,{degPerPx:cur.pending.degPerPx,obs:cur.obs});}
    else res={correct:false,sepDeg:null,toleranceDeg:X.effectiveTolerance(it.tolerance_deg,null)};
    const marks=[{enu:p.enu,style:'target',radiusDeg:res.toleranceDeg,label:C.label(cat,it.target,lang),key:tkey(it.target)}];
    if(cur.pending&&!giveUp)marks.push({enu:cur.pending.enu,style:'tap'},{line:[cur.pending.enu,p.enu]});
    view.setMarkers(marks);
    view.setInteraction('pan');
    const r=below().querySelector('[data-result]');
    r.className='sky-result '+(res.correct?'ok':'no');
    r.innerHTML=res.sepDeg==null?`${timeout?L('시간이 끝났습니다. ','Time is up. '):''}${L('정답 위치를 표시했습니다.','The answer is marked.')} ${esc(C.label(cat,it.target,lang))}: ${L('고도','alt')} ${p.alt.toFixed(1)}°, ${L('방위','az')} ${p.az.toFixed(1)}° (${dirName(p.az,lang)})`
      :`<b>${res.correct?L('정답','Correct'):L('오답','Not quite')}</b> — ${L('목표와','off by')} <b class="mono">${res.sepDeg.toFixed(2)}°</b>${L(' 떨어짐','')} (${L('허용','tolerance')} ${res.toleranceDeg.toFixed(2)}°). ${timeout?L('시간이 끝나 표시한 위치로 채점했습니다.','Time ran out; your marked point was graded.'):''}`;
    record({id:it.id,type:'find',target:it.target,correct:!!res.correct,sepDeg:res.sepDeg,toleranceDeg:res.toleranceDeg,ms,pointer:cur.pending?.pointerType||null,at:new Date().toISOString()});
    R.results.push({id:it.id,correct:!!res.correct,sepDeg:res.sepDeg});
    reveal(it,cur.obs);
  }
  function submitName(choice,timeout=false){
    const R=runner,cur=R.cur;if(!cur||cur.answered)return;cur.answered=true;clearInterval(timerId);
    const it=cur.it,res=X.gradeName(it,choice),p=C.place(cat,cur.obs,it.target);
    below().querySelectorAll('[data-choice]').forEach(b=>{const c=cur.choices[+b.dataset.choice];b.disabled=true;
      if(X.sameTarget(c,it.target))b.classList.add('right');else if(choice&&X.sameTarget(c,choice))b.classList.add('wrong');});
    view.setMarkers([{enu:p.enu,style:'target',label:C.label(cat,it.target,lang),key:tkey(it.target)}]);
    const r=below().querySelector('[data-result]');r.className='sky-result '+(res.correct?'ok':'no');
    r.innerHTML=`<b>${res.correct?L('정답','Correct'):timeout?L('시간 초과','Time is up'):L('오답','Not quite')}</b> — ${esc(C.label(cat,it.target,lang))} · ${L('고도','alt')} ${p.alt.toFixed(1)}°, ${L('방위','az')} ${p.az.toFixed(1)}° (${dirName(p.az,lang)})`;
    record({id:it.id,type:'name',target:it.target,correct:res.correct,picked:choice,ms:Math.round(performance.now()-cur.t0),at:new Date().toISOString()});
    R.results.push({id:it.id,correct:res.correct,sepDeg:null});
    reveal(it,cur.obs);
  }
  function showSummary(){
    const s=X.summarize(runner.results);view.setMarkers([]);hud().textContent='';
    below().innerHTML=`<div class="sky-card"><h3>${L('결과','Results')}</h3><p class="sky-score"><b class="mono">${s.correct} / ${s.count}</b> ${L('정답','correct')}${s.meanSepDeg!=null?` · ${L('찾기 평균 오차','mean find error')} <span class="mono">${s.meanSepDeg.toFixed(2)}°</span>`:''}</p>
      <p class="sky-hint">${L('기록은 이 브라우저에만 저장되며 점수(레이팅)에는 들어가지 않습니다.','Results stay in this browser and do not count towards ratings.')}</p>
      <div class="sky-actions"><button type="button" class="sky-btn pri" data-again>${L('다시 풀기','Try again')}</button></div></div>`;
    below().querySelector('[data-again]').onclick=()=>startSet(runner.items,runner.title);
  }

  /* ---------- observer controls (explore, tonight, editor) ---------- */
  function placeOptions(sel){return PLACES.map(p=>`<option value="${p.id}"${p.id===sel?' selected':''}>${esc(p[lang])}</option>`).join('')+`<option value="custom"${sel==='custom'?' selected':''}>${L('직접 입력','Custom')}</option>`;}
  function observerForm(state,onChange,{slider=true}={}){
    const wrap=document.createElement('div');wrap.className='sky-form';
    wrap.innerHTML=`<label>${L('장소','Place')} <select data-place>${placeOptions(state.place)}</select></label>
      <label>${L('위도','Lat')} <input data-lat type="number" step="0.0001" min="-90" max="90" value="${state.lat}"></label>
      <label>${L('경도','Lon')} <input data-lon type="number" step="0.0001" min="-180" max="180" value="${state.lon}"></label>
      <label>${L('시각','Time')} <input data-time type="datetime-local" value="${utcToZonedInput(state.utc,state.tz)}"></label>
      <label>${L('시간대','Zone')} <select data-tz>${TZS.concat(TZS.includes(state.tz)?[]:[state.tz]).map(z=>`<option${z===state.tz?' selected':''}>${esc(z)}</option>`).join('')}</select></label>
      <button type="button" class="sky-btn" data-now>${L('지금','Now')}</button>
      ${slider?`<label class="sky-slider">${L('시간 이동','Shift time')} <input data-shift type="range" min="-720" max="720" step="5" value="0"> <output class="mono" data-shiftout>0h</output></label>`:''}`;
    const q=s=>wrap.querySelector(s);let baseUtc=state.utc;
    const emit=()=>{const shift=+(q('[data-shift]')?.value||0);state.utc=new Date(Date.parse(baseUtc)+shift*60000).toISOString().replace(/\.\d{3}Z$/,'Z');onChange(state);};
    q('[data-place]').onchange=e=>{const p=PLACES.find(x=>x.id===e.target.value);state.place=e.target.value;if(p){state.lat=p.lat;state.lon=p.lon;state.tz=p.tz;q('[data-lat]').value=p.lat;q('[data-lon]').value=p.lon;q('[data-tz]').value=p.tz;q('[data-time]').value=utcToZonedInput(baseUtc,p.tz);}emit();};
    q('[data-lat]').onchange=e=>{state.lat=Math.max(-90,Math.min(90,+e.target.value||0));state.place='custom';q('[data-place]').value='custom';emit();};
    q('[data-lon]').onchange=e=>{state.lon=Math.max(-180,Math.min(180,+e.target.value||0));state.place='custom';q('[data-place]').value='custom';emit();};
    q('[data-time]').onchange=e=>{const u=zonedToUtc(e.target.value,state.tz);if(u){baseUtc=u;if(q('[data-shift]'))q('[data-shift]').value=0;if(q('[data-shiftout]'))q('[data-shiftout]').textContent='0h';emit();}};
    q('[data-tz]').onchange=e=>{state.tz=e.target.value;const u=zonedToUtc(q('[data-time]').value,state.tz);if(u)baseUtc=u;emit();};
    q('[data-now]').onclick=()=>{baseUtc=new Date().toISOString().replace(/\.\d{3}Z$/,'Z');q('[data-time]').value=utcToZonedInput(baseUtc,state.tz);if(q('[data-shift]'))q('[data-shift]').value=0;emit();};
    q('[data-shift]')?.addEventListener('input',e=>{const m=+e.target.value;q('[data-shiftout]').textContent=(m>=0?'+':'−')+(Math.abs(m)/60).toFixed(m%60?2:0).replace(/\.?0+$/,'')+'h';emit();});
    wrap.setBase=u=>{baseUtc=u;};
    return wrap;
  }
  function toggles(){
    const s=view.getShow(),wrap=document.createElement('div');wrap.className='sky-toggles';
    const box=(k,t)=>`<label><input type="checkbox" data-show="${k}"${s[k]?' checked':''}> ${t}</label>`;
    wrap.innerHTML=box('names',L('이름','Names'))+box('lines',L('별자리선','Figures'))+box('boundaries',L('경계','Boundaries'))+box('dso',L('성운·성단','Deep sky'))+
      `<label>${L('격자','Grid')} <select data-grid><option value="">${L('없음','None')}</option><option value="altaz"${s.grid==='altaz'?' selected':''}>${L('지평','Alt-az')}</option><option value="eq"${s.grid==='eq'?' selected':''}>${L('적도','Equatorial')}</option></select></label>`+
      box('horizon',L('지평선','Horizon'))+box('cardinals',L('방위','Cardinals'))+box('ecliptic',L('황도','Ecliptic'))+box('equator',L('천구 적도','Equator'))+box('meridian',L('자오선','Meridian'))+
      `<label>${L('한계 등급','Limit mag')} <input type="range" data-lim min="2" max="6.5" step="0.5" value="${prefs.limitMag||5.5}"> <output class="mono" data-limout>${prefs.limitMag||5.5}</output></label>`+
      `<label><input type="checkbox" data-refr> ${L('대기차','Refraction')}</label>`;
    wrap.querySelectorAll('[data-show]').forEach(i=>i.onchange=()=>view.setShow({[i.dataset.show]:i.checked}));
    wrap.querySelector('[data-grid]').onchange=e=>view.setShow({grid:e.target.value||false});
    wrap.querySelector('[data-lim]').oninput=e=>{prefs.limitMag=+e.target.value;store.set(PREF_KEY,prefs);view.setLimitMag(prefs.limitMag);wrap.querySelector('[data-limout]').textContent=prefs.limitMag;};
    wrap.querySelector('[data-refr]').onchange=e=>view.setRefraction(e.target.checked);
    return wrap;
  }
  const nowUtc=()=>new Date().toISOString().replace(/\.\d{3}Z$/,'Z');
  /* this evening at 21:00 in the place's zone: a daytime "now" would show an empty sky */
  function defaultObserver(){const p=PLACES[0],day=utcToZonedInput(nowUtc(),p.tz).slice(0,10);return{place:p.id,lat:p.lat,lon:p.lon,tz:p.tz,utc:zonedToUtc(day+'T21:00',p.tz)};}

  /* ---------- explore ---------- */
  let exploreState=null;
  function explorePanel(){
    exploreState=exploreState||defaultObserver();
    view.setInteraction('pan');view.setObserver(exploreState);view.setView({mode:'dome',alt:90,az:180,fov:190});
    view.setShow({names:true,lines:true,grid:false,horizon:true,cardinals:true,dso:true});syncDome();
    const p=panel();p.innerHTML='';p.append(observerForm(exploreState,s=>view.setObserver(s)),toggles());
    below().innerHTML=`<div class="sky-card" data-info aria-live="polite"><p class="sky-hint">${L('천체를 누르면 정보가 나옵니다.','Tap an object for details.')}</p></div>`;
  }
  function describe(hit){
    const t=hit.target,pl=hit.place,o=view.state.obs,rd=o.radecOf(pl.alt,pl.az);
    const kind=t.kind==='planet'?L('태양계 천체','Solar-system body'):t.kind==='dso'?C.typeName(pl.type,lang):L('별','Star');
    const con=pl.con?` · ${esc(C.conName(pl.con,lang))}`:'';
    const name=C.label(cat,t,lang),des=C.designation(cat,t);
    return`<p><b>${esc(name)}</b>${des&&des!==name?` <span class="mono">${esc(des)}</span>`:''} <span class="sky-kind">${esc(kind)}</span>${con}</p>
      <p class="mono sky-coords">${L('고도','alt')} ${pl.alt.toFixed(2)}° · ${L('방위','az')} ${pl.az.toFixed(2)}° · RA ${(rd.ra/15).toFixed(3)}h · Dec ${rd.dec.toFixed(2)}° · ${pl.mag!=null?L('등급 ','mag ')+(+pl.mag).toFixed(1):''}</p>`;
  }
  function exploreTap(x,y){
    const enu=view.unproject(x,y),hit=C.nearest(cat,view.state.obs,enu,{maxDeg:Math.max(1,view.degPerPxAt(x,y)*28),pool:snapPool()});
    const box=below().querySelector('[data-info]');if(!box)return;
    if(!hit){view.setMarkers([]);const h=E.horOf(enu);box.innerHTML=`<p class="mono sky-coords">${L('고도','alt')} ${h.alt.toFixed(2)}° · ${L('방위','az')} ${h.az.toFixed(2)}°</p>`;return;}
    view.setMarkers([{enu:hit.place.enu,style:'snap'}]);box.innerHTML=describe(hit);
  }

  /* ---------- tonight ---------- */
  let tonightState=null;
  function tonightPanel(){
    tonightState=tonightState||defaultObserver();
    view.setInteraction('pan');view.setObserver(tonightState);view.setView({mode:'dome',alt:90,az:180,fov:190});view.setShow({names:false,lines:false,grid:false,dso:false});
    const p=panel();p.innerHTML='';
    p.append(observerForm(tonightState,s=>view.setObserver(s),{slider:false}));
    const go=document.createElement('div');go.className='sky-form';
    go.innerHTML=`<label>${L('문제 수','Items')} <input data-n type="number" min="3" max="20" value="8"></label><button type="button" class="sky-btn pri" data-make>${L('문제 만들기','Make questions')}</button>`;
    p.append(go);
    go.querySelector('[data-make]').onclick=()=>{
      const n=Math.max(3,Math.min(20,+go.querySelector('[data-n]').value||8));
      const pl=PLACES.find(x=>x.id===tonightState.place);
      const items=X.generateTonight(cat,{lat:tonightState.lat,lon:tonightState.lon,utc:tonightState.utc,tz:tonightState.tz,count:n,seed:String(Date.now()),place:pl?{ko:pl.ko,en:pl.en}:undefined});
      if(!items.length){below().innerHTML=`<p class="sky-error" role="status">${L('지금 그 하늘에는 문제로 낼 만한 천체가 없습니다 (낮이거나 고도가 낮음).','Nothing suitable is up then (daylight or too low).')}</p>`;return;}
      startSet(items,L('오늘 밤 문제','Tonight'));
    };
    below().innerHTML=`<p class="sky-hint">${L('장소와 시각을 고르고 문제를 만드세요. 그 시각에 고도 20° 이상인 밝은 별·행성·메시에 천체에서 무작위로 냅니다.','Pick a place and time; questions are drawn from bright stars, planets and Messier objects at least 20° up.')}</p>`;
  }

  /* ---------- editor ---------- */
  let editor=null;
  function editorPanel(){
    const draft=store.get(DRAFT_KEY,{items:[]});
    const st={obs:defaultObserver(),type:'find',id:'',target:null,tol:X.DEFAULT_TOLERANCE,time:0,show:{horizon:true,cardinals:true,ecliptic:false,equator:false,meridian:false},editing:-1,choices:null};
    view.setInteraction('pan');view.setObserver(st.obs);view.setView({mode:'dome',alt:90,az:180,fov:190});view.setShow({names:true,lines:true,dso:true,grid:false});syncDome();
    const p=panel();p.innerHTML='';
    let form=observerForm(st.obs,s=>{view.setObserver(s);refreshTarget();});p.append(form,toggles());
    const ed=document.createElement('div');ed.className='sky-editor';
    ed.innerHTML=`<div class="sky-form">
        <label>ID <input data-id placeholder="seoul-winter-01"></label>
        <label>${L('유형','Type')} <select data-type><option value="find">${L('찾아 누르기','Find and tap')}</option><option value="name">${L('이름 대기','Name it')}</option></select></label>
        <label>${L('허용 오차(°)','Tolerance (°)')} <input data-tol type="number" min="0.2" max="30" step="0.1" value="${X.DEFAULT_TOLERANCE}"></label>
        <label>${L('제한 시간(초, 0=없음)','Time limit (s, 0 = none)')} <input data-time type="number" min="0" max="600" step="5" value="0"></label>
        ${['horizon','cardinals','ecliptic','equator','meridian'].map(k=>`<label><input type="checkbox" data-ishow="${k}"${st.show[k]?' checked':''}> ${({horizon:L('지평선','Horizon'),cardinals:L('방위','Cardinals'),ecliptic:L('황도','Ecliptic'),equator:L('적도','Equator'),meridian:L('자오선','Meridian')})[k]}</label>`).join('')}
      </div>
      <p class="sky-target" data-target aria-live="polite">${L('하늘을 눌러 목표 천체를 고르세요 (가장 가까운 천체에 붙습니다).','Tap the sky to set the target (snaps to the nearest object).')}</p>
      <p class="sky-hint" data-viewinfo></p>
      <div class="sky-choices-edit" data-choicesbox hidden></div>
      <div class="sky-actions">
        <button type="button" class="sky-btn pri" data-save>${L('문제 추가','Add item')}</button>
        <button type="button" class="sky-btn" data-try>${L('미리 풀기','Try it')}</button>
        <button type="button" class="sky-btn" data-new>${L('새 문제','New item')}</button>
      </div>
      <p class="sky-error" data-err role="alert"></p>
      <h3>${L('문제 목록','Items')} <span class="mono" data-n></span></h3>
      <ol class="sky-list" data-list></ol>
      <div class="sky-actions">
        <button type="button" class="sky-btn" data-export>${L('JSON 내보내기','Export JSON')}</button>
        <label class="sky-btn sky-file">${L('JSON 가져오기','Import JSON')} <input type="file" data-import accept="application/json,.json"></label>
        <button type="button" class="sky-btn" data-paste>${L('붙여 넣어 가져오기','Import pasted')}</button>
        <button type="button" class="sky-btn" data-tryall>${L('목록 전체 풀기','Try all')}</button>
      </div>
      <textarea class="sky-json" data-json rows="6" spellcheck="false" aria-label="JSON"></textarea>`;
    below().innerHTML='';below().append(ed);
    const q=s=>ed.querySelector(s),err=m=>{q('[data-err]').textContent=m||'';};
    const currentView=()=>{const g=view.getView();return g.mode==='dome'?{mode:'dome',az:Math.round(g.az*10)/10,fov:Math.round(g.fov)}:{mode:'local',alt:Math.round(g.alt*10)/10,az:Math.round(g.az*10)/10,fov:Math.round(g.fov*10)/10};};
    function refreshTarget(){
      const box=q('[data-target]');
      if(!st.target){view.setMarkers([]);return;}
      const pl=C.place(cat,view.state.obs,st.target);
      view.setMarkers([{enu:pl.enu,style:'target',radiusDeg:st.type==='find'?st.tol:null,label:C.label(cat,st.target,lang),key:tkey(st.target)}]);
      const tname=C.label(cat,st.target,lang),des=C.designation(cat,st.target);
      box.innerHTML=`${L('목표','Target')}: <b>${esc(tname)}</b>${des&&des!==tname?` <span class="mono">${esc(des)}</span>`:''} <span class="mono">(${esc(st.target.kind)} ${esc(st.target.id)})</span> · ${L('고도','alt')} ${pl.alt.toFixed(1)}° ${pl.alt<5?`<span class="sky-warn">${L('지평선 근처/아래','near or below the horizon')}</span>`:''}`;
      choicesUi();
    }
    function choicesUi(){
      const box=q('[data-choicesbox]');box.hidden=st.type!=='name'||!st.target;
      if(box.hidden)return;
      const it=itemNow(true);
      if(!st.choices||!st.choices.some(c=>X.sameTarget(c,st.target)))st.choices=X.makeChoices(cat,{...it,choices:undefined},{count:5,seed:it.id+Date.now()});
      box.innerHTML=`<span>${L('보기','Choices')}:</span> ${st.choices.map(c=>`<span class="sky-chip">${esc(C.label(cat,c,lang))}</span>`).join(' ')} <button type="button" class="sky-btn" data-reroll>${L('다시 뽑기','Reroll')}</button>`;
      box.querySelector('[data-reroll]').onclick=()=>{st.choices=null;choicesUi();};
    }
    function itemNow(loose){
      const id=(q('[data-id]').value||'').trim()||`item-${draft.items.length+1}`;
      const it={id,type:st.type,observer:{lat:st.obs.lat,lon:st.obs.lon,utc:view.state.observer.utc,tz:st.obs.tz},view:currentView(),
        show:{...st.show},target:st.target,tolerance_deg:st.tol,time_limit_s:st.time};
      const pl=PLACES.find(x=>x.id===st.obs.place);if(pl)it.observer.place={ko:pl.ko,en:pl.en};
      if(st.type==='name'&&st.choices&&!loose)it.choices=st.choices;
      return it;
    }
    function renderList(){
      q('[data-n]').textContent=`(${draft.items.length})`;
      q('[data-list]').innerHTML=draft.items.map((it,k)=>`<li><span class="mono">${esc(it.id)}</span> · ${it.type==='find'?L('찾기','find'):L('이름','name')} · ${esc(C.label(cat,it.target,lang))} · ${esc(fmtTime(it.observer.utc,it.observer.tz,lang))}
        <button type="button" class="sky-mini" data-edit="${k}">${L('편집','Edit')}</button><button type="button" class="sky-mini" data-del="${k}">${L('삭제','Delete')}</button></li>`).join('');
      q('[data-list]').querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>load(+b.dataset.edit));
      q('[data-list]').querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>{draft.items.splice(+b.dataset.del,1);store.set(DRAFT_KEY,draft);renderList();});
      q('[data-json]').value=JSON.stringify({v:1,items:draft.items},null,1);
    }
    function load(k){
      const it=X.normalize(draft.items[k]);st.editing=k;st.type=it.type;st.target=it.target;st.tol=it.tolerance_deg;st.time=it.time_limit_s;st.choices=it.choices||null;
      Object.assign(st.show,{horizon:it.show.horizon,cardinals:it.show.cardinals,ecliptic:it.show.ecliptic,equator:it.show.equator,meridian:it.show.meridian});
      const pl=PLACES.find(p=>Math.abs(p.lat-it.observer.lat)<1e-4&&Math.abs(p.lon-it.observer.lon)<1e-4);
      Object.assign(st.obs,{lat:it.observer.lat,lon:it.observer.lon,utc:it.observer.utc,tz:it.observer.tz||pl?.tz||'UTC',place:pl?.id||'custom'});
      const nf=observerForm(st.obs,s=>{view.setObserver(s);refreshTarget();});form.replaceWith(nf);form=nf;
      q('[data-id]').value=it.id;q('[data-type]').value=it.type;q('[data-tol]').value=it.tolerance_deg;q('[data-time]').value=it.time_limit_s;
      ed.querySelectorAll('[data-ishow]').forEach(i=>i.checked=!!st.show[i.dataset.ishow]);
      view.setObserver(st.obs);const vw=X.viewOf(it,view.state.obs);view.setView(vw.mode==='dome'?{mode:'dome',az:vw.az,fov:vw.fov}:{mode:'local',alt:vw.alt,az:vw.az,fov:vw.fov});syncDome();
      q('[data-save]').textContent=L('문제 고치기','Update item');refreshTarget();
    }
    q('[data-type]').onchange=e=>{st.type=e.target.value;refreshTarget();choicesUi();};
    q('[data-tol]').onchange=e=>{st.tol=Math.max(0.2,Math.min(30,+e.target.value||X.DEFAULT_TOLERANCE));refreshTarget();};
    q('[data-time]').onchange=e=>{st.time=Math.max(0,Math.min(600,+e.target.value||0));};
    ed.querySelectorAll('[data-ishow]').forEach(i=>i.onchange=()=>{st.show[i.dataset.ishow]=i.checked;view.setShow({[i.dataset.ishow]:i.checked});});
    q('[data-save]').onclick=()=>{
      if(!st.target){err(L('목표 천체를 먼저 고르세요.','Pick a target first.'));return;}
      const it=itemNow(),probs=X.validate(it,cat);
      if(draft.items.some((x,k)=>x.id===it.id&&k!==st.editing))probs.push('duplicate id');
      if(probs.length){err(probs.join(', '));return;}
      err('');if(st.editing>=0)draft.items[st.editing]=it;else draft.items.push(it);
      store.set(DRAFT_KEY,draft);st.editing=-1;q('[data-save]').textContent=L('문제 추가','Add item');q('[data-id]').value='';renderList();
    };
    q('[data-new]').onclick=()=>{st.editing=-1;st.target=null;st.choices=null;q('[data-id]').value='';q('[data-save]').textContent=L('문제 추가','Add item');view.setMarkers([]);q('[data-target]').textContent=L('하늘을 눌러 목표 천체를 고르세요.','Tap the sky to set the target.');choicesUi();};
    q('[data-try]').onclick=()=>{if(!st.target){err(L('목표 천체를 먼저 고르세요.','Pick a target first.'));return;}const it=itemNow(),probs=X.validate(it,cat);if(probs.length){err(probs.join(', '));return;}mode='practice';host.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.tab==='practice')));editor=null;startSet([X.normalize(it)],L('미리 풀기','Preview'));};
    q('[data-tryall]').onclick=()=>{if(!draft.items.length)return;mode='practice';host.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.tab==='practice')));editor=null;startSet(draft.items.map(X.normalize),L('편집 중인 목록','Draft set'));};
    q('[data-export]').onclick=()=>{
      const text=JSON.stringify({v:1,items:draft.items},null,1);q('[data-json]').value=text;
      try{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'application/json'}));a.download='sky-items.json';document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},500);}catch(e){}
    };
    const importText=text=>{
      let data;try{data=JSON.parse(text);}catch(e){err(L('JSON을 읽을 수 없습니다.','That is not valid JSON.'));return;}
      const list=Array.isArray(data)?data:data.items;if(!Array.isArray(list)){err(L('items 목록이 없습니다.','No items list.'));return;}
      const bad=[];const ok=[];list.forEach((it,k)=>{const p=X.validate(it,cat);if(p.length)bad.push(`#${k+1} ${it?.id||''}: ${p.join(', ')}`);else ok.push(it);});
      draft.items=draft.items.filter(x=>!ok.some(y=>y.id===x.id)).concat(ok);store.set(DRAFT_KEY,draft);renderList();
      err(bad.length?L(`${ok.length}개 가져옴, ${bad.length}개 건너뜀: `,`Imported ${ok.length}, skipped ${bad.length}: `)+bad.join(' / '):'');
    };
    q('[data-import]').onchange=e=>{const f=e.target.files?.[0];if(f)f.text().then(importText);e.target.value='';};
    q('[data-paste]').onclick=()=>importText(q('[data-json]').value);
    editor={
      tap(x,y){const enu=view.unproject(x,y),hit=C.nearest(cat,view.state.obs,enu,{maxDeg:Math.max(1.5,view.degPerPxAt(x,y)*30),pool:snapPool()});
        if(!hit){q('[data-target]').textContent=L('근처에 고를 천체가 없습니다. 더 가까이 누르거나 확대하세요.','Nothing to snap to nearby; tap closer or zoom in.');return;}
        st.target=hit.target;st.choices=null;if(!q('[data-id]').value)q('[data-id]').value=`${st.obs.place||'site'}-${String(hit.target.id).toLowerCase().replace(/\s+/g,'')}`;refreshTarget();},
      onView(){const g=currentView();q('[data-viewinfo]').textContent=`${L('저장될 시야','View to save')}: ${g.mode==='dome'?L('전천','dome'):`${L('고도','alt')} ${g.alt}°, ${L('방위','az')} ${g.az}°`} · ${L('시야각','fov')} ${g.fov}°`;}
    };
    editor.onView();renderList();
  }

  return{destroy(){destroyed=true;clearInterval(timerId);view?.destroy();host.innerHTML='';host.classList.remove('sky-app');},
    get view(){return view;},get catalog(){return cat;},tzOffsetMin,zonedToUtc};
}
SKY.app={mount,PLACES,zonedToUtc,utcToZonedInput,tzOffsetMin};
})(typeof self!=='undefined'?self:this);
