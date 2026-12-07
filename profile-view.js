/* HaslaLab profile view (#/me): today, the activity heatmap, the Monthly Problems rating graph, unit skills and badges.
   Every number comes from the member's own data: the practice record (this device's localStorage, and the copy synced
   through GET /api/practice/state), GET /api/league/me and GET /api/growth/activity. When the activity route is not
   there (an older server), the heatmap shows study days only and says so; nothing is estimated or invented.
   Charts are plain SVG with role="img", a label carrying the numbers and a hidden table for screen readers.
   The browser reads window.HL_PROFILE; the tests require() this file. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root)root.HL_PROFILE=api;
})(typeof window!=='undefined'?window:null,function(){
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const DAY=/^\d{4}-\d{2}-\d{2}$/;
  const addDays=(day,n)=>{const [y,m,d]=day.split('-').map(Number);return new Date(Date.UTC(y,m-1,d+n)).toISOString().slice(0,10);};
  const dow=day=>{const [y,m,d]=day.split('-').map(Number);return(new Date(Date.UTC(y,m-1,d)).getUTCDay()+6)%7;};   // Monday 0
  const weekOf=day=>addDays(day,-dow(day));
  const kstDay=t=>new Date((t+9*3600)*1000).toISOString().slice(0,10);
  const localDay=()=>new Date().toLocaleDateString('sv');

  /* ── the streak, exactly as the practice page counts it (practice-tools.js streakInfo): consecutive study days back
     from today or yesterday, one missed day a week covered, paused days skipped ── */
  const pausesOf=cfg=>(cfg&&Array.isArray(cfg.pauses)?cfg.pauses:[]).filter(p=>p&&DAY.test(p.from)&&DAY.test(p.to));
  function streakFrom(set,start,cfg){
    const pauses=pausesOf(cfg),paused=d=>pauses.some(p=>p.from<=d&&d<=p.to);
    let d=start,n=0;const weeks=new Set();
    for(let i=0;i<1000;i++,d=addDays(d,-1)){
      if(set.has(d)){n++;continue;}
      if(paused(d))continue;
      const w=weekOf(d);if(weeks.has(w))break;weeks.add(w);
    }
    return n;
  }
  function streaks(days,cfg,today){
    const set=new Set((days||[]).filter(x=>typeof x==='string'&&DAY.test(x)));
    const current=streakFrom(set,set.has(today)?today:addDays(today,-1),cfg);
    let best=current;
    for(const d of set)if(!set.has(addDays(d,1)))best=Math.max(best,streakFrom(set,d,cfg));
    return{current,best,days:set.size};
  }

  /* ── the heatmap: weeks as columns (Monday on top), the last column ending today ── */
  const LEVEL=n=>n<=0?0:n<=2?1:n<=5?2:n<=9?3:4;
  function grid(counts,today,weeks){
    const end=today,start=addDays(weekOf(end),-7*(weeks-1)),cells=[];
    for(let w=0;w<weeks;w++)for(let r=0;r<7;r++){const d=addDays(start,w*7+r);if(d>end)break;cells.push({d,w,r,n:counts.get(d)||0});}
    return{start,end,cells};
  }
  function heatmapSvg(counts,today,weeks,lang,binary){
    const ko=lang!=='en',S=12,G=3,{cells,start,end}=grid(counts,today,weeks),W=weeks*(S+G)-G,H=7*(S+G)-G+18;
    const months=[];let last='';
    for(const c of cells)if(c.r===0){const m=c.d.slice(0,7);if(m!==last){last=m;months.push({w:c.w,m:+c.d.slice(5,7)});}}
    const total=cells.reduce((a,c)=>a+c.n,0),active=cells.filter(c=>c.n>0).length;
    const label=binary?(ko?`${start}부터 ${end}까지 공부한 날 ${active}일`:`${active} study days from ${start} to ${end}`)
      :(ko?`${start}부터 ${end}까지 ${total}문제, ${active}일`:`${total} problems on ${active} days from ${start} to ${end}`);
    const title=c=>binary?(c.n?(ko?`${c.d}: 공부함`:`${c.d}: studied`):c.d):(ko?`${c.d}: ${c.n}문제`:`${c.d}: ${c.n} problem${c.n===1?'':'s'}`);
    return `<svg class="pv-heat" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(label)}">
      ${months.filter((m,i)=>i>0||m.w<weeks-2).map(m=>`<text x="${m.w*(S+G)}" y="10" class="pv-ax">${ko?m.m+'월':['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][m.m-1]}</text>`).join('')}
      ${cells.map(c=>`<rect x="${c.w*(S+G)}" y="${18+c.r*(S+G)}" width="${S}" height="${S}" rx="2" class="pv-h${binary?(c.n?3:0):LEVEL(c.n)}"><title>${esc(title(c))}</title></rect>`).join('')}</svg>`;
  }

  /* ── the rating graph: the rating after each period on the tier bands it passed through ── */
  function ratingChart(pts,tierAt,tierName,lang,W,cls){
    const ko=lang!=='en',H=W<400?220:200,L=44,R=12,T=12,B=26,max=Math.max(...pts.map(p=>p.rating));
    const top=Math.max(30,(tierAt||[]).find(a=>a>max)||max*1.15),y=r=>T+(H-T-B)*(1-r/top),x=i=>pts.length===1?L+(W-L-R)/2:L+(W-L-R)*i/(pts.length-1);
    /* bands by tier group (bronze, silver, ...: every fifth threshold), shaded alternately and named on the left */
    const bands=[];for(let lv=1;lv<=(tierAt||[]).length;lv+=5){const lo=tierAt[lv-1],hi=tierAt[lv+4]??top;if(lo>=top)break;bands.push({lo,hi:Math.min(hi,top),lv});}
    const line=pts.map((p,i)=>`${i?'L':'M'}${x(i).toFixed(1)},${y(p.rating).toFixed(1)}`).join(' ');
    const label=(ko?'월별 문제 레이팅: ':'Monthly Problems rating: ')+pts.map(p=>`${p.period} ${p.rating}`).join(', ');
    return `<svg class="${cls}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}" preserveAspectRatio="xMidYMid meet">
      ${bands.map((b,i)=>`<rect x="${L}" y="${y(b.hi).toFixed(1)}" width="${W-L-R}" height="${(y(b.lo)-y(b.hi)).toFixed(1)}" class="pv-band${i%2}"/><text x="${L-6}" y="${(y(b.lo)-4).toFixed(1)}" text-anchor="end" class="pv-ax">${esc(tierName(b.lv,true))}</text>`).join('')}
      <path d="${line}" class="pv-line"/>
      ${pts.map((p,i)=>`<circle cx="${x(i).toFixed(1)}" cy="${y(p.rating).toFixed(1)}" r="4" class="pv-dot"><title>${esc(p.period)}: ${p.rating}</title></circle>`).join('')}
      <text x="${x(0).toFixed(1)}" y="${H-6}" text-anchor="${pts.length===1?'middle':'start'}" class="pv-ax">${esc(pts[0].period)}</text>
      ${pts.length>1?`<text x="${x(pts.length-1).toFixed(1)}" y="${H-6}" text-anchor="end" class="pv-ax">${esc(pts[pts.length-1].period)}</text>`:''}</svg>`;
  }
  /* two drawings of the same numbers, so the axis text stays 12 px on a phone and on a desktop; one table for both */
  function ratingSvg(history,tierAt,tierName,lang){
    const ko=lang!=='en',pts=(history||[]).filter(p=>p&&Number.isFinite(p.rating));
    if(!pts.length)return'';
    const lvOf=r=>{let lv=0;(tierAt||[]).forEach((a,i)=>{if(r>=a)lv=i+1;});return lv;};
    return `<figure class="pv-rating">${ratingChart(pts,tierAt,tierName,lang,600,'pv-r-wide')}${ratingChart(pts,tierAt,tierName,lang,340,'pv-r-narrow')}
      <table class="ds-sr"><caption>${ko?'기간별 레이팅':'Rating by period'}</caption><tbody>${pts.map(p=>`<tr><th>${esc(p.period)}</th><td>${p.rating}</td><td>${esc(tierName(lvOf(p.rating)))}</td></tr>`).join('')}</tbody></table></figure>`;
  }

  /* ── unit skills: a unit's practice rating as its step (1–10) and level, as the practice page shows it ── */
  const ratingStep=r=>Math.max(1,Math.min(10,Math.round((r-1000)/100)));
  const levelOf=step=>step<=2?0:step<=4?1:step<=6?2:3;
  const LEVELS={ko:['입문','익숙','능숙','마스터'],en:['Beginner','Familiar','Proficient','Master']};
  function skillRows(skills,paths){
    const list=(Array.isArray(skills)?skills:Object.values(skills||{})).filter(k=>k&&k.n>0&&Number.isFinite(k.rating));
    return list.map(k=>{const s=paths?.SUBTOPICS?.get(k.unit);const ra=paths.ratingAreaOf&&paths.RATING_AREAS.find(a=>a.key===paths.ratingAreaOf(k.unit));return s?{unit:k.unit,name:s.sub.name,area:(ra||s.area).name,step:ratingStep(k.rating),n:k.n,right:k.right_n||0}:null;})
      .filter(Boolean).sort((a,b)=>b.n-a.n);
  }
  function skillsHtml(rows,lang){
    const ko=lang!=='en',L=LEVELS[ko?'ko':'en'],nm=v=>typeof v==='object'?(v[ko?'ko':'en']||v.ko):v;
    return `<ul class="ds-list pv-skills">${rows.slice(0,8).map(r=>`<li class="ds-row"><span class="ds-row-main"><span>${esc(nm(r.name))}</span><small>${esc(nm(r.area))} · ${ko?`${r.n}문제 중 ${r.right}개 맞힘`:`${r.right} of ${r.n} right`}</small></span>
      <span class="pv-skill" role="img" aria-label="${esc(`${L[levelOf(r.step)]} · ${ko?'단계':'step'} ${r.step}/10`)}"><span class="pv-steps">${[0,1,2,3].map(i=>`<i class="${i<=levelOf(r.step)?'on':''}"></i>`).join('')}</span><b>${L[levelOf(r.step)]}</b></span></li>`).join('')}</ul>`;
  }

  /* ── badges: only records the member has reached ── */
  const top=(list,v)=>list.filter(x=>v>=x).pop();
  function badges({best=0,solved=0,monthly=0,league=null,leagueName=null},lang){
    const ko=lang!=='en',out=[],b=top([3,7,14,30,100,365],best),s=top([10,50,100,500,1000],solved),m=top([1,5,10,25],monthly);
    if(b)out.push({k:'streak',t:ko?`${b}일 연속`:`${b}-day streak`,d:ko?`최장 ${best}일`:`Best ${best} days`});
    if(s)out.push({k:'solved',t:ko?`${s}문제`:`${s} problems`,d:ko?`연습에서 ${solved}문제 맞힘`:`${solved} right in Practice`});
    if(m)out.push({k:'monthly',t:ko?`월별 문제 만점 ${m}개`:`${m} Monthly full mark${m>1?'s':''}`,d:ko?`지금까지 ${monthly}개`:`${monthly} so far`});
    if(league&&(league.tier>0||league.rebirths>0)&&leagueName)out.push({k:'league',t:ko?`${leagueName} 리그`:`${leagueName} league`,d:league.rebirths?(ko?`환생 ${league.rebirths}번`:`${league.rebirths} rebirth${league.rebirths>1?'s':''}`):(ko?'이번 주':'This week')});
    return out;
  }
  const BADGE_ICON={streak:'<path d="M12 3c1 3 4 5 4 9a4 4 0 0 1-8 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 0-8z"/>',
    solved:'<path d="M5 12l4 4 10-10"/>',monthly:'<path d="M8 4h8v4a4 4 0 0 1-8 0V4zM12 12v4M8 20h8M6 4H4v2a3 3 0 0 0 3 3M18 4h2v2a3 3 0 0 1-3 3"/>',
    league:'<path d="M12 3l7 4v5c0 4-3 7-7 9-4-2-7-5-7-9V7l7-4z"/>'};
  const badgesHtml=(list,lang)=>list.length?`<ul class="pv-badges">${list.map(b=>`<li><span class="pv-bi" aria-hidden="true"><svg viewBox="0 0 24 24">${BADGE_ICON[b.k]}</svg></span><b>${esc(b.t)}</b><small>${esc(b.d)}</small></li>`).join('')}</ul>`
    :`<p class="ds-empty">${lang!=='en'?'첫 문제를 맞히면 첫 배지가 생깁니다.':'Get your first problem right for your first badge.'}</p>`;

  /* ── the practice record: this device's copy and the synced copy, days joined ── */
  function localPractice(storage){
    try{const v=JSON.parse(storage?.getItem('hlPractice')||'null');return v&&typeof v==='object'?v:null;}catch(e){return null;}
  }
  function mergePractice(local,server){
    const a=local||{},b=server||{},days=[...new Set([...(a.days||[]),...(b.days||[])])].filter(d=>DAY.test(d)).sort();
    const solved={...(b.solved||{}),...(a.solved||{})};
    return{days,solved,streakCfg:a.streakCfg||b.streakCfg||null,skills:a.skills||b.skills||null};
  }

  /* ── the #/me sections ── */
  function todayHtml({streak,goal,league,leagueName,lang}){
    const ko=lang!=='en',left=goal&&goal.goal?Math.max(0,goal.goal-goal.counted):null;
    const ring=goal&&goal.goal?(()=>{const f=Math.min(1,goal.counted/goal.goal),C=2*Math.PI*16;return `<svg class="pv-ring" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="16" class="pv-ring-bg"/><circle cx="20" cy="20" r="16" class="pv-ring-fg" stroke-dasharray="${(C*f).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 20 20)"/></svg>`;})():'';
    const cta=ko?(left?`오늘의 문제 이어 풀기 (${left}문제 남음)`:'오늘의 문제 풀기'):(left?`Continue today's problems (${left} left)`:"Solve today's problems");
    return `<section class="ds-card pv-today" aria-labelledby="pvTodayH"><div class="ds-card-h"><h2 id="pvTodayH">${ko?'오늘':'Today'}</h2></div>
      <div class="pv-today-row">
        <div class="ds-stat"><b class="pv-fire">${streak.current}${ko?'일':''}</b><span>${ko?'연속 학습':streak.current===1?'day streak':'days in a row'}</span></div>
        ${goal&&goal.goal?`<div class="ds-stat pv-goal">${ring}<span><b>${goal.counted}/${goal.goal}</b><span>${ko?'오늘 목표':"Today's goal"}</span></span></div>`:''}
        ${league&&league.joined&&league.rank?`<div class="ds-stat"><b>${league.rank}${ko?'위':''}</b><span>${ko?`${esc(leagueName)} 리그`:`${esc(leagueName)} league`}</span></div>`:''}
      </div>
      <p class="me-btns"><a class="ds-btn primary" href="#/learn/practice">${cta}</a></p></section>`;
  }
  function activityHtml({counts,today,binary,streak,lang}){
    const ko=lang!=='en',year=[...counts].filter(([d])=>d>addDays(today,-365)).reduce((a,[,n])=>a+n,0);
    const summary=binary?(ko?`지난 1년 ${counts.size}일 공부`:`${counts.size} study days in the last year`):(ko?`지난 1년 ${year}문제`:`${year} problems in the last year`);
    return `<section class="ds-card pv-activity" aria-labelledby="pvActH"><div class="ds-card-h"><h2 id="pvActH">${ko?'활동':'Activity'}</h2><p>${esc(summary)} · ${ko?`최장 ${streak.best}일 · 현재 ${streak.current}일`:`best ${streak.best} · now ${streak.current}`}</p></div>
      <div class="pv-heat-wide">${heatmapSvg(counts,today,53,lang,binary)}</div><div class="pv-heat-narrow">${heatmapSvg(counts,today,18,lang,binary)}</div>
      <p class="pv-legend">${binary?(ko?'이 기기와 동기화된 공부한 날만 보입니다.':'Showing study days from your practice record.'):''}<span>${ko?'적음':'Less'}</span>${[0,1,2,3,4].map(i=>`<i class="pv-h${i}"></i>`).join('')}<span>${ko?'많음':'More'}</span></p></section>`;
  }

  async function mountMe(el,{overview,alive=()=>true,api,storage,lang,tierName,leagueView,paths,today:todayIn}={}){
    if(!el)return;
    const ko=lang!=='en',signal=()=>alive()&&el.isConnected!==false;   // el: the profile page's root
    const [state,league,activity]=await Promise.all([api('GET','/practice/state').catch(()=>null),api('GET','/league/me').catch(()=>null),api('GET','/growth/activity').catch(()=>null)]);
    if(!signal())return;
    const practice=mergePractice(localPractice(storage),state?.state),today=todayIn||localDay();
    const streak=streaks(practice.days,practice.streakCfg,today);
    const binary=!activity||!Array.isArray(activity.days);
    const counts=new Map(binary?practice.days.map(d=>[d,1]):activity.days.filter(r=>Array.isArray(r)&&DAY.test(r[0])&&r[1]>0));
    const heatToday=binary?today:(activity.today||today);
    const leagueName=league&&leagueView?leagueView.tierName(league.tier,lang):'';
    const goal=league?.today&&Number.isFinite(league.today.counted)?{counted:league.today.counted,goal:league.today.goal||0}:null;
    const skills=skillRows(state?.skills||practice.skills,paths);
    const solved=Object.keys(practice.solved||{}).length,monthly=overview?.stats?.solved||0;
    /* each part into its place on the page (arena.js arMe); a missing place is skipped */
    const put=(id,html)=>{const box=el.querySelector('#'+id);if(box)box.innerHTML=html;};
    put('meToday',todayHtml({streak,goal,league,leagueName,lang}));
    put('meHeat',activityHtml({counts,today:heatToday,binary,streak,lang}));
    put('meSkills',skills.length?`<section class="ds-card" aria-labelledby="pvSkH"><div class="ds-card-h"><h2 id="pvSkH">${ko?'단원별 실력':'Skills by unit'}</h2><a href="#/learn/roadmap">${ko?'로드맵에서 보기':'See the roadmap'}</a></div>${skillsHtml(skills,lang)}</section>`:'');
    put('meBadges',`<section class="ds-card" aria-labelledby="pvBgH"><div class="ds-card-h"><h2 id="pvBgH">${ko?'배지':'Badges'}</h2></div>${badgesHtml(badges({best:streak.best,solved,monthly,league,leagueName},lang),lang)}</section>`);
    /* the rating graph goes in the rating card, when the server has the history */
    if(activity&&Array.isArray(activity.rating_history))put('meRatingGraph',ratingSvg(activity.rating_history,overview?.stats?.tierAt,tierName,lang));
    return{streak,counts,binary,skills};
  }

  return{addDays,weekOf,kstDay,streaks,grid,LEVEL,heatmapSvg,ratingSvg,skillRows,skillsHtml,badges,badgesHtml,mergePractice,localPractice,todayHtml,activityHtml,mountMe};
});
