/* The profile's data (profile-view.js): the streak counts exactly as the practice page does, the heatmap buckets
   Korean days and ends today, the charts are labelled images with their numbers, badges are only what was reached,
   and new or unrated members get honest empty states, in Korean and English. */
const test=require('node:test'),assert=require('node:assert/strict');
const path=require('node:path');
const {JSDOM}=require('node:module').createRequire(path.resolve(__dirname,'../community/package.json'))('jsdom');
const P=require('../profile-view.js'),T=require('../practice-tools.js'),LP=require('../learn-path.js');

test('the streak matches practice-tools.js streakInfo, pauses and the weekly free day included',()=>{
  const today='2026-12-05';let seed=7;const rnd=()=>(seed=(seed*1103515245+12345)%2147483648)/2147483648;
  for(let k=0;k<300;k++){
    const days=[];for(let i=0;i<90;i++)if(rnd()<0.3+0.6*(k%3)/2)days.push(P.addDays(today,-i));
    const cfg=k%4===0?{pauses:[{from:P.addDays(today,-20),to:P.addDays(today,-14)}]}:null;
    assert.equal(P.streaks(days,cfg,today).current,T.streakInfo(days,cfg,today).n,'case '+k);
  }
  const s=P.streaks(['2026-12-01','2026-12-02','2026-12-03','2026-11-20','2026-11-21','2026-11-22','2026-11-23','2026-11-24'],null,'2026-12-05');
  assert.equal(s.current,3,'Monday 1st to Wednesday 3rd; Thursday 4th is covered by the free day, the 5th is today');
  assert.equal(s.best,5);assert.equal(s.days,8);
});

test('Korean days, a grid ending today with Monday on top, and the shade steps',()=>{
  assert.equal(P.kstDay(Date.UTC(2026,11,2,14,59)/1000),'2026-12-02');assert.equal(P.kstDay(Date.UTC(2026,11,2,15,0)/1000),'2026-12-03');
  const g=P.grid(new Map([['2026-12-05',3]]),'2026-12-05',53);
  assert.equal(g.end,'2026-12-05');assert.equal(g.cells.at(-1).d,'2026-12-05');assert.equal(g.cells.at(-1).n,3);
  assert.equal(P.weekOf(g.start),g.start,'the first column starts on a Monday');assert.equal(g.cells.at(-1).w,52);assert.equal(g.cells.at(-1).r,5,'Saturday is the sixth row');
  assert.equal(P.grid(new Map(),'2026-12-05',18).cells.length,17*7+6);
  assert.deepEqual([0,1,2,3,5,6,9,10,40].map(P.LEVEL),[0,1,1,2,2,3,3,4,4]);
});

test('the heatmap and the rating graph are images with their numbers in the label, and a table for screen readers',()=>{
  const counts=new Map([['2026-12-01',4],['2026-12-03',2]]);
  for(const lang of ['ko','en']){
    const svg=P.heatmapSvg(counts,'2026-12-05',53,lang,false);
    assert.match(svg,/^<svg class="pv-heat"[^>]*role="img" aria-label="[^"]*6[^"]*2[^"]*"/,'6 problems on 2 days');
    assert.match(svg,lang==='ko'?/<title>2026-12-01: 4문제<\/title>/:/<title>2026-12-01: 4 problems<\/title>/);
    assert.equal((svg.match(/<rect /g)||[]).length,52*7+6);
    const bin=P.heatmapSvg(new Map([['2026-12-01',1]]),'2026-12-05',18,lang,true);
    assert.match(bin,lang==='ko'?/공부한 날 1일/:/1 study days/);assert.doesNotMatch(bin,/문제<\/title>|problem<\/title>/,'study days only: no invented counts');
  }
  const tierAt=[1,30,60,90,120,150,200,300,400,500,650];const name=(lv,group)=>group?['','B','B','B','B','B','S','S','S','S','S'][lv]||'G':'T'+lv;
  const g=P.ratingSvg([{period:'2026-09',rating:60},{period:'2026-10',rating:150},{period:'2026-11',rating:342}],tierAt,name,'ko');
  assert.match(g,/role="img" aria-label="월별 문제 레이팅: 2026-09 60, 2026-10 150, 2026-11 342"/);
  assert.match(g,/<table class="ds-sr">[\s\S]*<th>2026-11<\/th><td>342<\/td><td>T8<\/td>/);
  assert.equal((g.match(/<circle /g)||[]).length,6,'three points, drawn wide and narrow');assert.match(g,/class="pv-r-wide"/);assert.match(g,/class="pv-r-narrow"/);assert.match(g,/class="pv-band0"/);
  assert.equal(P.ratingSvg([],tierAt,name,'ko'),'','no history: no graph');
});

test('skills read as the practice page names them; badges are only what was reached',()=>{
  const rows=P.skillRows([{unit:'mechanics/kinematics',rating:1620,n:40,right_n:28},{unit:'nope/x',rating:1500,n:9},{unit:'em/dc_circuits',rating:1100,n:0}],LP);
  assert.deepEqual(rows.map(r=>[r.unit,r.step]),[['mechanics/kinematics',6]],'unknown and untried units are left out');
  assert.match(P.skillsHtml(rows,'ko'),/운동의 기술[\s\S]*40문제 중 28개 맞힘[\s\S]*능숙/);assert.match(P.skillsHtml(rows,'en'),/Kinematics[\s\S]*28 of 40 right[\s\S]*Proficient/);
  assert.deepEqual(P.badges({},'ko'),[]);
  assert.match(P.badgesHtml([],'ko'),/첫 문제를 맞히면 첫 배지가 생깁니다/);assert.match(P.badgesHtml([],'en'),/first badge/);
  const b=P.badges({best:21,solved:312,monthly:3,league:{tier:2,rebirths:0},leagueName:'골드'},'ko');
  assert.deepEqual(b.map(x=>x.t),['14일 연속','100문제','월별 문제 만점 1개','골드 리그']);
  assert.deepEqual(P.badges({league:{tier:0,rebirths:0},leagueName:'브론즈'},'ko'),[],'the starting league is not a badge');
});

function page(){
  const dom=new JSDOM(`<!doctype html><body><div id="root"><div id="meToday"></div><div id="meHeat"></div><div id="meRatingGraph"></div><div id="meSkills"></div><div id="meBadges"></div></div></body>`);
  return{dom,root:dom.window.document.getElementById('root')};
}
const store=v=>({getItem:k=>k==='hlPractice'?JSON.stringify(v):null});
test('#/me: one primary action, real numbers from the three reads, and the fallback says what it shows',async()=>{
  const {dom,root}=page(),calls=[];
  const api=async(m,p)=>{calls.push(p);if(p==='/practice/state')return{state:{days:['2026-12-03','2026-12-04'],solved:{a:1,b:1}},skills:[{unit:'mechanics/newton',rating:1480,n:31,right_n:22}]};
    if(p==='/league/me')return{tier:2,joined:true,rank:3,today:{counted:14,goal:20}};if(p==='/growth/activity')return{days:[['2026-12-04',5],['2026-12-05',3]],today:'2026-12-05',rating_history:[{period:'2026-11',rating:120}]};};
  const out=await P.mountMe(root,{overview:{stats:{solved:0,tierAt:[1,30,60,90,120,150]}},api,storage:store({days:['2026-12-05']}),lang:'ko',tierName:(lv,g)=>g?'브론즈':'브론즈 '+lv,leagueView:{tierName:()=>'골드'},paths:LP,today:'2026-12-05'});
  assert.deepEqual(calls.sort(),['/growth/activity','/league/me','/practice/state']);
  assert.equal(root.querySelectorAll('.ds-btn.primary').length,1);assert.match(root.querySelector('.ds-btn.primary').textContent,/오늘의 문제 이어 풀기 \(6문제 남음\)/);
  assert.equal(out.streak.current,3,'the device day and the synced days together');
  assert.match(root.querySelector('#meToday').textContent,/14\/20[\s\S]*3위[\s\S]*골드 리그/);
  assert.match(root.querySelector('#meHeat').textContent,/지난 1년 8문제 · 최장 3일 · 현재 3일/);
  assert.ok(root.querySelector('#meRatingGraph svg[role="img"]'));assert.match(root.querySelector('#meSkills').textContent,/뉴턴 법칙과 힘/);
  dom.window.close();
  /* an older server without the activity route, a guest-like empty record: study days only, no graph, empty states */
  const q=page();
  const out2=await P.mountMe(q.root,{overview:{stats:{solved:0}},api:async p=>{throw{status:404};},storage:store(null),lang:'en',tierName:()=>'',leagueView:null,paths:LP,today:'2026-12-05'});
  assert.equal(out2.binary,true);assert.match(q.root.querySelector('#meHeat').textContent,/0 study days in the last year/);assert.match(q.root.querySelector('#meHeat').textContent,/Showing study days/);
  assert.equal(q.root.querySelector('#meRatingGraph').innerHTML,'');assert.equal(q.root.querySelector('#meSkills').innerHTML,'');
  assert.match(q.root.querySelector('#meBadges').textContent,/first badge/);assert.match(q.root.querySelector('.ds-btn.primary').textContent,/^Solve today's problems$/);
  q.dom.window.close();
});

/* the public profile (#/community/user/<nickname>) draws the owner's opted-in record with the same components */
function growth(lang='ko'){
  const fs=require('node:fs'),vm=require('node:vm');
  const ctx={lang,window:{HL_LEAGUE_VIEW:require('../league-view.js')},LX:s=>s,cm:{me:null},addEventListener(){},document:{addEventListener(){}},localStorage:{getItem(){return null;},setItem(){}},sessionStorage:{getItem(){return null;},setItem(){}},navigator:{},location:{hash:''}};
  ctx.document.getElementById=()=>({});ctx.window.window=ctx.window;vm.createContext(ctx);vm.runInContext(fs.readFileSync(path.join(__dirname,'..','growth.js'),'utf8'),ctx);return {...ctx.window.HL_GROWTH,__ctx:ctx};
}
test('the public learning record shows only the opted-in numbers, named in the page language',()=>{
  const payload={nickname:'물리러버',levels:[{level:'L2',rating:1480,n:120}],solved:312,streak:{current:12,best:21},league:{tier:2,rebirths:0},badges:[{k:'solved',n:250},{k:'streak',n:7}],
    email:'secret@example.com',tokens:9,train_ok:true,devices:3,subs:[{title_ko:'숨은 결과'}]};
  for(const lang of ['ko','en']){
    const html=growth(lang).learningProfileHtml(payload,{});
    assert.match(html,/<section class="ds-card pv-public"/);
    assert.match(html,lang==='ko'?/312[\s\S]*12일[\s\S]*21일[\s\S]*골드/:/312[\s\S]*12 days[\s\S]*21 days[\s\S]*Gold/,'the league by name, not by number');
    assert.match(html,/1480/);assert.match(html,lang==='ko'?/250문제/:/250 problems/);
    for(const secret of ['secret@example.com','숨은 결과','>9<','train','devices'])assert.ok(!html.includes(secret),secret);
    assert.doesNotMatch(html,/ds-btn primary/,'nothing to act on for a visitor');
  }
  const fs=require('node:fs'),index=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
  const fn=index.slice(index.indexOf('async function cmProfile('),index.indexOf('async function cmPost('));
  assert.deepEqual([...new Set(fn.match(/cm\.me\??\.[a-z_]+/g).map(x=>x.replace('?','')))],['cm.me.nickname'],'the page compares the nickname only: no private field of the viewer or the owner');
  assert.match(fn,/<h1>\$\{esc\(profile\.nickname\)\}<\/h1>/,'one heading: the nickname');
});

test('a private learning record says so to its owner only; visitors see nothing',async()=>{
  for(const [me,expect] of [[{nickname:'kim'},true],[{nickname:'lee'},false],[null,false]]){
    const g=growth('ko');
    const ctx=g.__ctx;
    ctx.cm.me=me;ctx.cmApi=async()=>{const e=new Error('private');e.code='not_found';throw e;};
    const el={isConnected:true,innerHTML:''};
    await g.mountLearningProfile(el,'kim');
    if(expect){assert.match(el.innerHTML,/class="ds-banner"/);assert.match(el.innerHTML,/#\/me\/settings\?section=profile/);}
    else assert.equal(el.innerHTML,'',JSON.stringify(me));
  }
});
