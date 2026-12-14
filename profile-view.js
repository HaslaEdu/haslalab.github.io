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

  /* ── the skill map: every topic of the learner's subjects, its rating with how sure it is (±), and a stage measured
     against the learner's own goal, so an AP learner and an olympiad learner read the same rating differently.
     How sure: a Glicko-like spread that narrows with each answer and widens again with weeks away (practice data
     has the count and the last answer, nothing more is assumed). An area is the topics joined, each weighted by how
     sure it is. A topic not tried yet says so instead of showing a number. ── */
  const RD_MAX=350,RD_MIN=50,RD_WEEK=20;
  function skillRD(k,nowSec){
    const n=Math.max(0,Number(k?.n)||0),base=Math.max(RD_MIN,RD_MAX/Math.sqrt(1+0.5*n));
    const last=Number(k?.last_at)||0,t=last>1e12?last/1000:last,weeks=t&&nowSec>t?(nowSec-t)/604800:0;
    return Math.round(Math.min(RD_MAX,Math.sqrt(base*base+RD_WEEK*RD_WEEK*weeks)));
  }
  /* the goal's top step (practice-tools.js LEVEL_STEPS: L1 school … L5 university) as a unit rating (1000 + 100·step) */
  const GOAL_TOP={L1:7,L2:7,L3:8,L4:9,L5:10};
  const goalTarget=level=>1000+100*(GOAL_TOP[level]||8);
  const STAGES={ko:['측정 중','시작','익숙','능숙','숙달'],en:['Measuring','Starting','Familiar','Proficient','Mastered']};
  function skillStage(k,target,rd){
    if(!k||(Number(k.n)||0)<3)return 0;
    const r=Number(k.rating)||0;
    if(r>=target&&rd<=150)return 4;
    if(r>=target-200)return 3;
    if(r>=target-400)return 2;
    return 1;
  }
  function joinArea(rows){
    const known=rows.filter(r=>r.k&&(Number(r.k.n)||0)>0);
    if(!known.length)return null;
    let w=0,sum=0;for(const r of known){const wi=1/(r.rd*r.rd);w+=wi;sum+=wi*r.k.rating;}
    return{rating:Math.round(sum/w),rd:Math.round(1/Math.sqrt(w)),measured:known.length};
  }
  function skillMap(skills,paths,{level='L4',subjects=null,nowSec=Date.now()/1000}={}){
    if(!paths||!Array.isArray(paths.AREAS))return[];
    const by=new Map((Array.isArray(skills)?skills:Object.values(skills||{})).filter(k=>k&&typeof k.unit==='string'&&Number.isFinite(Number(k.rating))).map(k=>[k.unit,k]));
    const target=goalTarget(level),want=Array.isArray(subjects)&&subjects.length?new Set(subjects):null;
    const out=[];
    for(const area of paths.AREAS){
      const rows=area.subtopics.map(sub=>{const unit=area.key+'/'+sub.key,k=by.get(unit)||null,rd=k?skillRD(k,nowSec):RD_MAX;return{unit,name:sub.name,k,rd,stage:skillStage(k,target,rd)};});
      const any=rows.some(r=>r.k);
      if(!any&&want&&!want.has(area.key))continue;
      out.push({key:area.key,name:area.name,rows,sum:joinArea(rows),target});
    }
    return out.sort((a,b)=>(b.sum?b.sum.measured:0)-(a.sum?a.sum.measured:0));
  }
  /* ── the goal's score, estimated from the topic ratings: a rough reading of the rating on the goal's own scale (AP 1–5,
     수능 물리학Ⅰ 등급, contest and olympiad bands). Bands are on the unit rating scale (1000 + 100·step) and are a guess,
     not a published conversion; the ± range is read on both ends and both are shown when they differ ── */
  const GOAL_BANDS={
    ap:{ko:v=>`AP ${v}점`,en:v=>`AP score ${v}`,b:[[0,1],[1350,2],[1450,3],[1550,4],[1650,5]]},
    csat:{ko:v=>`물리학Ⅰ ${v}등급`,en:v=>`CSAT Physics I grade ${v}`,b:[[0,9],[1300,8],[1350,7],[1400,6],[1450,5],[1500,4],[1550,3],[1600,2],[1650,1]]},
    contest:{ko:v=>['F=ma 기준선 아래','F=ma 기준선 근처','USAPhO 진출 수준','USAPhO 상위권'][v],en:v=>['Below the F=ma cut','Near the F=ma cut','USAPhO qualifier level','USAPhO top level'][v],b:[[0,0],[1550,1],[1650,2],[1750,3]]},
    olympiad:{ko:v=>['국가 1차 수준','국가 선발 최종 수준','IPhO 장려 수준','IPhO 동메달 수준','IPhO 은메달 수준','IPhO 금메달 수준'][v],en:v=>['National first round','National team selection','IPhO honourable mention','IPhO bronze','IPhO silver','IPhO gold'][v],b:[[0,0],[1650,1],[1750,2],[1820,3],[1870,4],[1920,5]]}};
  const goalKind=(level,country)=>level==='L2'?'ap':level==='L1'&&(country==='KR'||!country)?'csat':level==='L3'?'contest':level==='L4'?'olympiad':null;
  const bandOf=(b,r)=>{let v=b[0][1];for(const [lo,x] of b)if(r>=lo)v=x;return v;};
  function goalEstimate(map,level,country,lang){
    if(level==='L1'&&country==='IN')return jeeEstimate(map);
    const kind=goalKind(level,country),g=kind&&GOAL_BANDS[kind];if(!g)return null;
    const sums=(map||[]).map(a=>a.sum).filter(Boolean),n=(map||[]).reduce((t,a)=>t+a.rows.reduce((u,r)=>u+(Number(r.k?.n)||0),0),0);
    if(!sums.length)return null;
    let w=0,sum=0,rd=0;for(const x of sums){const wi=x.measured;w+=wi;sum+=wi*x.rating;rd+=wi*x.rd;}
    const r=Math.round(sum/w),d=Math.round(rd/w),L=lang==='en'?'en':'ko';
    if(n<10)return{kind,r,rd:d,n,text:null};
    const lo=bandOf(g.b,r-d),hi=bandOf(g.b,r+d),mid=bandOf(g.b,r);
    const a=g[L](lo),b=g[L](hi);
    return{kind,r,rd:d,n,mid,text:a===b?a:kind==='csat'?(L==='ko'?`물리학Ⅰ ${hi}~${lo}등급`:`CSAT Physics I grade ${hi}–${lo}`):kind==='ap'?(L==='ko'?`AP ${lo}~${hi}점`:`AP score ${lo}–${hi}`):`${a} ~ ${b}`};
  }
  /* ── JEE Main physics: 25 questions, +4 / −1, out of 100. Each topic's share of the paper (a reading of recent papers,
     scaled to 25) meets the learner's rating for that topic (or its branch's, or the whole map's, each less sure) and a
     spread of question difficulty; a question is answered when that is worth it (4p − (1 − p) > 0) and skipped otherwise.
     The range takes in both the rating's ± and the luck of 25 questions. Percentile and rank are not shown: NTA reads them
     per shift and from all three subjects. ── */
  const JEE_SHARE={'mechanics/kinematics':1,'mechanics/newton':1,'mechanics/energy':1,'mechanics/momentum':1,'mechanics/circular':0.5,'mechanics/gravitation':1,
    'mechanics/statics':0.5,'mechanics/rigid_body':2,'mechanics/fluids':1,'waves/shm':1,'waves/wave_motion':1,'optics/refraction':1,'optics/lenses':1,'optics/interference':1,
    'em/electrostatics':1.5,'em/capacitors':1,'em/dc_circuits':1.5,'em/magnetic_field':1,'em/lorentz':0.5,'em/induction':1,'em/ac_circuits':0.5,'em/em_waves':0.5,
    'em/magnetic_materials':0.5,'thermal/ideal_gas':0.5,'thermal/first_law':1,'thermal/heat_transfer':0.5,'thermal/kinetic_theory':1,
    'modern/photon':1,'modern/matter_waves':0.5,'modern/atoms':1,'modern/nuclear':1,'modern/solids':1,'experiment/uncertainty':1};
  const JEE_Q=25,JEE_MIX=[[1400,0.3],[1550,0.45],[1700,0.25]];
  const jeeQ=r=>{let m=0,v=0;for(const [d,w] of JEE_MIX){const p=1/(1+10**((d-r)/400)),ev=5*p-1;if(ev>0){m+=w*ev;v+=w*25*p*(1-p);}}return{m,v};};
  function jeeEstimate(map){
    const areas=new Map((map||[]).map(a=>[a.key,a])),all=(map||[]).map(a=>a.sum).filter(Boolean);
    const n=(map||[]).reduce((t,a)=>t+a.rows.reduce((u,r)=>u+(Number(r.k?.n)||0),0),0);
    if(!all.length)return null;
    let w=0,sum=0;for(const x of all){w+=x.measured;sum+=x.measured*x.rating;}const overall=sum/w;
    const total=Object.values(JEE_SHARE).reduce((a,b)=>a+b,0),topics=[];
    for(const [unit,share] of Object.entries(JEE_SHARE)){
      const [ak]=unit.split('/'),a=areas.get(ak),row=a?.rows.find(r=>r.unit===unit);
      let r,rd,known=true;
      if(row?.k&&(Number(row.k.n)||0)>0){r=Number(row.k.rating);rd=row.rd;}
      else if(a?.sum){r=a.sum.rating;rd=Math.min(RD_MAX,a.sum.rd+80);known=false;}
      else{r=overall;rd=RD_MAX;known=false;}
      topics.push({unit,name:row?.name||unit,q:share*JEE_Q/total,r,rd,known});
    }
    const at=dr=>{let m=0,v=0;for(const t of topics){const x=jeeQ(t.r+dr*t.rd);m+=t.q*x.m;v+=t.q*x.v;}return{m,v};};
    const mid=at(0),lo=at(-1),hi=at(1),clamp=x=>Math.max(0,Math.min(100,Math.round(x)));
    const cover=topics.filter(t=>t.known).reduce((a,t)=>a+t.q,0)/JEE_Q;
    /* where the marks are: a topic's share × what 100 more rating there would add */
    const gains=topics.map(t=>({...t,gain:t.q*(jeeQ(t.r+100).m-jeeQ(t.r).m)})).sort((a,b)=>b.gain-a.gain).slice(0,3);
    /* one standard deviation each way: the rating's and the paper's luck, put together. Moving every topic by its ± at once
       is the worst case; the topics' errors are partly their own, so half of that half-gap is taken */
    const sd=Math.sqrt(((hi.m-lo.m)/4)**2+mid.v);
    return{kind:'jee',n,mid:clamp(mid.m),lo:clamp(mid.m-sd),hi:clamp(mid.m+sd),cover,sure:cover>=0.5&&n>=40,gains};
  }
  function jeeHtml(est,lang){
    const ko=lang!=='en',nm=v=>typeof v==='object'?(v[ko?'ko':'en']||v.ko):v;
    if(!est)return '';
    if(est.n<10)return `<p class="pv-goal">${ko?'JEE Main 물리 예상':'JEE Main Physics'}: <span>${ko?`측정 중 · ${10-est.n}문제 더 풀면 보여 드려요`:`Measuring · ${10-est.n} more answers to show it`}</span></p>`;
    const pct=x=>Math.round(x*100);
    return `<div class="pv-jee"><p class="pv-jee-h">${ko?'JEE Main 물리 예상 점수':'JEE Main Physics, estimated'}</p>
      <p class="pv-jee-n"><b>${est.lo}–${est.hi}</b><span>/ 100</span>${est.sure?'':`<em>${ko?'아직 불확실':'low confidence'}</em>`}</p>
      <p class="pv-jee-mid">${ko?`가장 가능성 높은 점수 ${est.mid}점 · 출제 비중의 ${pct(est.cover)}%를 직접 측정했어요`:`Most likely ${est.mid} · ${pct(est.cover)}% of the paper's weight measured directly`}</p>
      <div class="pv-jee-bar" aria-hidden="true"><i style="left:${est.lo}%;width:${Math.max(1,est.hi-est.lo)}%"></i><b style="left:${est.mid}%"></b></div>
      <p class="pv-jee-g">${ko?'점수 올리기 좋은 단원':'Where the marks are'}</p>
      <ul class="pv-jee-list">${est.gains.map(g=>`<li><a href="#/learn/practice?unit=${encodeURIComponent(g.unit)}"><span>${esc(nm(g.name))}${g.known?'':` <small>${ko?'아직 모름':'not measured'}</small>`}</span><b>+${g.gain.toFixed(1)}${ko?'점':''}</b></a></li>`).join('')}</ul>
      <p class="pv-note">${ko?'25문항, 맞으면 +4 · 틀리면 −1, 자신 없는 문제는 비운다고 보고 계산했어요. 오른쪽 숫자는 그 단원 레이팅이 100 오를 때 늘어나는 점수예요. 백분위와 등수는 응시 회차와 세 과목 합계로 정해져서 여기서는 보여 드리지 않아요.':'25 questions, +4 / −1, skipping the ones not worth a guess. The number on the right is what 100 more rating in that topic adds. Percentile and rank depend on your shift and all three subjects, so they are not shown here.'}</p></div>`;
  }
  function goalHtml(est,lang){
    if(est&&est.kind==='jee')return jeeHtml(est,lang);
    if(!est)return '';const ko=lang!=='en';
    const body=est.text?`<b>${esc(est.text)}</b> <small>${ko?'추정':'estimate'}</small>`:`<span>${ko?`측정 중 · ${10-est.n}문제 더 풀면 보여 드려요`:`Measuring · ${10-est.n} more answers to show it`}</span>`;
    return `<p class="pv-goal">${ko?'목표 기준 예상':'On your goal'}: ${body}</p>`;
  }
  function skillMapHtml(map,lang){
    const ko=lang!=='en',nm=v=>typeof v==='object'?(v[ko?'ko':'en']||v.ko):v,S=STAGES[ko?'ko':'en'];
    if(!map.length)return '';
    const bar=st=>`<span class="pv-steps">${[1,2,3,4].map(i=>`<i class="${st>=i?'on':''}"></i>`).join('')}</span>`;
    const row=r=>r.k&&(Number(r.k.n)||0)>0
      ?`<li class="ds-row"><span class="ds-row-main"><span>${esc(nm(r.name))}</span><small>${Math.round(r.k.rating)} ±${r.rd} · ${ko?`${r.k.n}문제`:`${r.k.n} answered`}</small></span><span class="pv-skill" role="img" aria-label="${esc(S[r.stage])}">${bar(r.stage)}<b>${esc(S[r.stage])}</b></span></li>`
      :`<li class="ds-row pv-unknown"><span class="ds-row-main"><span>${esc(nm(r.name))}</span><small>${ko?'아직 모름':'Not measured yet'}</small></span><a class="pv-try" href="#/learn/practice?unit=${encodeURIComponent(r.unit)}">${ko?'풀어 보기':'Try it'}</a></li>`;
    return map.map((a,i)=>{const sm=a.sum;
      const head=`<span class="pv-area-n">${esc(nm(a.name))}</span><span class="pv-area-s">${sm?`${sm.rating} ±${sm.rd} · ${ko?`${a.rows.length}개 주제 중 ${sm.measured}개 측정`:`${sm.measured} of ${a.rows.length} topics measured`}`:(ko?'아직 모름':'Not measured yet')}</span>`;
      return `<details class="pv-area"${i<2&&sm?' open':''}><summary>${head}</summary><ul class="ds-list pv-skills">${a.rows.map(row).join('')}</ul></details>`;}).join('');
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
    let level='L4';try{level=storage?.getItem?.('hlStudyLevel')||level;}catch(e){}
    try{const w=typeof window!=='undefined'&&window.HL_PURPOSE;if(w)level=w.readLevel()||level;}catch(e){}
    const map=skillMap(state?.skills||practice.skills,paths,{level});
    let country='';try{country=storage?.getItem?.('hlCountry')||'';}catch(e){}
    put('meSkills',map.some(a=>a.sum)?`<section class="ds-card" aria-labelledby="pvSkH"><div class="ds-card-h"><h2 id="pvSkH">${ko?'주제별 실력':'Skills by topic'}</h2><a href="#/learn/roadmap">${ko?'로드맵':'Roadmap'}</a></div>${goalHtml(goalEstimate(map,level,country,lang),lang)}<p class="pv-note">${ko?'± 범위는 아직 확실하지 않은 정도입니다. 많이 풀수록 줄어들고, 오래 안 풀면 다시 늘어납니다. 단계는 고른 목표 기준입니다.':'± is how unsure the rating still is: it narrows as you answer and widens after weeks away. Stages are measured against your goal.'}</p>${skillMapHtml(map,lang)}</section>`:skills.length?`<section class="ds-card" aria-labelledby="pvSkH"><div class="ds-card-h"><h2 id="pvSkH">${ko?'단원별 실력':'Skills by unit'}</h2></div>${skillsHtml(skills,lang)}</section>`:'');
    put('meBadges',`<section class="ds-card" aria-labelledby="pvBgH"><div class="ds-card-h"><h2 id="pvBgH">${ko?'배지':'Badges'}</h2></div>${badgesHtml(badges({best:streak.best,solved,monthly,league,leagueName},lang),lang)}</section>`);
    /* the rating graph goes in the rating card, when the server has the history */
    if(activity&&Array.isArray(activity.rating_history))put('meRatingGraph',ratingSvg(activity.rating_history,overview?.stats?.tierAt,tierName,lang));
    return{streak,counts,binary,skills};
  }

  return{skillRD,skillStage,skillMap,skillMapHtml,goalTarget,goalEstimate,goalHtml,GOAL_BANDS,jeeEstimate,JEE_SHARE,addDays,weekOf,kstDay,streaks,grid,LEVEL,heatmapSvg,ratingSvg,skillRows,skillsHtml,badges,badgesHtml,mergePractice,localPractice,todayHtml,activityHtml,mountMe};
});
