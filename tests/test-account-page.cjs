/* One account page: #/me is the profile (no forms), #/me/settings holds every setting once in groups, the danger zone
   is alone on its own group, and the community's old account link (with ?section=) lands on the settings. */
const fs=require('node:fs'),path=require('node:path'),test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm');
const {JSDOM}=require('node:module').createRequire(path.resolve(__dirname,'../community/package.json'))('jsdom');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const html=read('index.html'),arena=read('arena.js');
const slice=(from,to)=>{const a=html.indexOf(from),b=html.indexOf(to,a);assert.ok(a>=0&&b>a,from);return html.slice(a,b);};
const dictionary=slice('const CMT = {','const cm = {');
const consents=slice('async function cmTrainToggle(',"if(typeof window!=='undefined'&&typeof window.addEventListener==='function')window.addEventListener('haslaedu:oauth-desktop'");
const security=slice('function cmAccountSecurity(','/* the community\'s account page moved to the account settings');
const tick=()=>new Promise(r=>setTimeout(r,0));

const OVERVIEW={user:{id:7,nickname:'물리러버',username:'physlover',created_at:1754000000,train_ok:false},
  stats:{lv:0,rating:0,rank:null,solved:0,total:0,tierAt:[100,200],subs:[]},identities:[{provider:'google'}],providers:['google','kakao'],has_password:true,
  active:null,tokens:2.4,health:{v:5,lab:true,oauth:['google','kakao']}};
function page({hash='#/me/settings',lang='ko',role='member',overview=OVERVIEW}={}){
  const dom=new JSDOM('<!doctype html><body><div id="view"><div class="shell cm ar"><div id="arRoot"></div></div></div></body>',{url:'https://haslalab.org/'+hash,runScripts:'outside-only'}),w=dom.window,calls=[];
  w.__api=async(method,route,body)=>{calls.push({method,route,body});if(route==='/me/overview')return JSON.parse(JSON.stringify(overview));if(route==='/me/consent')return{train_ok:false,ai_train_ok:false};return{};};
  const me={...overview.user,role};
  w.eval(`var lang=${JSON.stringify(lang)};${dictionary};var cm={me:${JSON.stringify(me)}};const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
    const cmApi=(...a)=>window.__api(...a);const cmErr=e=>CMT[lang].err[e&&e.code]||CMT[lang].err.server_error;const cmTok=()=>'tok';const cmToast=()=>{};
    const cmAv=(n,c,a)=>'<span class="cmav '+(c||'')+'">'+esc([...n][0])+'</span>';const cmFull=s=>new Date(s*1000).toISOString().slice(0,10).replace(/-/g,'.');const cmShort=cmFull;
    const cmNickCheck=()=>async()=>true;const cmAvatarForm=()=>{};const cmIdentityScope=()=>'tok';const cmHealth=async()=>({v:5,lab:true});const cmMeOverview=()=>cmApi('GET','/me/overview');
    const DATA={};${consents};${security};${arena};`);
  return{w,d:w.document,calls,root:w.document.getElementById('arRoot'),close(){dom.window.close();}};
}
async function settings(section,opts){const p=page({hash:'#/me/settings'+(section?'?section='+section:''),...opts});await p.w.eval('arSettings(document.getElementById("arRoot"),()=>true)');await tick();return p;}

test('the settings list every group once, show the chosen one, and keep the danger zone alone',async()=>{
  const groups=['profile','learning','login','privacy','plan','danger'];
  for(const lang of ['ko','en']){
    const none=await settings('',{lang});
    assert.deepEqual([...none.d.querySelectorAll('.set-nav ul:not(.set-about) a')].map(a=>a.getAttribute('href')),groups.map(g=>'#/me/settings?section='+g),'one link per group, in order');
    assert.deepEqual([...none.d.querySelectorAll('.set-nav .set-about a')].map(a=>a.getAttribute('href').replace('#en','')),['#/about','#/support','terms.html','privacy.html'],'About and the policies sit under the groups');
    assert.equal(none.d.querySelectorAll('.set-group').length,1);assert.equal(none.d.querySelector('.set-group').dataset.group,'profile','no section: the profile group');
    assert.ok(!none.d.querySelector('.me-settings').classList.contains('has-section'),'a phone shows the list first');
    assert.equal(none.d.querySelector('.me-tabs [aria-current="page"]').getAttribute('href'),'#/me/settings');none.close();
  }
  const seen=new Map();
  for(const g of groups){
    const p=await settings(g);
    assert.equal(p.d.querySelector('.set-group').dataset.group,g);assert.ok(p.d.querySelector('.me-settings').classList.contains('has-section'));
    assert.equal(p.d.querySelector(`.set-nav a[aria-current="page"]`).getAttribute('href'),'#/me/settings?section='+g);
    assert.ok(p.d.querySelector('.set-back[href="#/me/settings"]'),'a way back to the list');
    for(const id of ['arNick','arAv','arIds','arSecurity','cmLogoutOthers','arLogout','cmLearning','arTrain','cmAiTrain','arLabMe','cmDelAcc']){
      const n=p.d.querySelectorAll('#'+id).length;assert.ok(n<=1,id);if(n)seen.set(id,(seen.get(id)||[]).concat(g));}
    assert.equal(p.calls.filter(c=>c.route==='/me/overview').length,1,'one overview read');
    p.close();
  }
  assert.deepEqual(Object.fromEntries(seen),{arAv:['profile'],arNick:['profile'],cmLearning:['learning'],arIds:['login'],arSecurity:['login'],cmLogoutOthers:['login'],arLogout:['login'],
    arTrain:['privacy'],cmAiTrain:['privacy'],arLabMe:['plan'],cmDelAcc:['danger']},'each setting in exactly one group; deletion only in the danger zone');
  const bad=await settings('dev');assert.equal(bad.d.querySelector('.set-group').dataset.group,'profile','members have no developer group');assert.equal(bad.d.querySelectorAll('.set-nav ul:not(.set-about) a').length,6);bad.close();
  const admin=await settings('dev',{role:'admin'});assert.equal(admin.d.querySelector('.set-group').dataset.group,'dev');assert.ok(admin.d.querySelector('.set-group a[href="#/lab/model-test"]'));admin.close();
});

test('the sign-in group shows linked logins from the overview; the privacy group shows both consents',async()=>{
  const p=await settings('login');
  assert.match(p.d.querySelector('#arIds').textContent,/Google · 연결됨/);assert.ok(p.d.querySelector('#arIds a[data-p="kakao"]'),'an unlinked provider can be connected');
  assert.ok(p.d.querySelector('#arSecurity a[href*="account.html"]')||p.d.querySelector('#arSecurity [data-account-security]')||/account\.html/.test(p.d.querySelector('#arSecurity').innerHTML),'password and recovery email');
  p.close();
  const q=await settings('privacy');await tick();await tick();
  assert.match(q.d.querySelector('#arTrain').textContent,/AI 채점 개선/);assert.ok(q.d.querySelector('#arTrain a[href^="privacy.html"]'),'the policies are linked');
  assert.match(q.d.querySelector('#cmAiTrain').textContent,/하슬라 AI|AI/);q.close();
});

test('#/me is the profile: no forms, one way to the settings, honest empty states',async()=>{
  for(const lang of ['ko','en']){
    const p=page({hash:'#/me',lang});await p.w.eval('arMe(document.getElementById("arRoot"),()=>true)');
    const r=p.root;
    assert.equal(r.querySelectorAll('form,input,select,textarea').length,0,'no setting is edited on the profile');
    assert.equal(r.querySelectorAll('h1').length,1);assert.equal(r.querySelector('h1').textContent,'물리러버');
    assert.equal(r.querySelector('.me-tabs [aria-current="page"]').getAttribute('href'),'#/me');
    assert.ok(r.querySelector('a[href="#/me/settings?section=profile"]'),'edit profile');
    assert.ok(r.querySelector('a[href="#/community/user/'+encodeURIComponent('물리러버')+'"]'),'view the public profile');
    assert.match(r.textContent,lang==='ko'?/월별 문제를 1개 풀면 레이팅이 생깁니다/:/Solve one Monthly Problem to get a rating/,'no rating yet: say how to get one');
    assert.match(r.querySelector('#arLabMe').textContent,/2\.4/);
    assert.equal(r.querySelectorAll('.ds-btn.primary').length,0,'the one primary action is today\'s problems (profile-view.js), not tokens');
    for(const id of ['meToday','meHeat','meSkills','meBadges'])assert.ok(r.querySelector('#'+id),id+': a place for the profile data');
    p.close();
  }
  const subs=[{problem_id:4,no:1,title_ko:'회전하는 고리',title_en:'Rotating ring',status:'graded',score:6,points:10,created_at:1764000000,month:'2026-11'},
    {problem_id:5,no:2,title_ko:'단열 팽창',title_en:'Adiabatic expansion',status:'pending',created_at:1764100000,month:'2026-11'}];
  const p=page({hash:'#/me',overview:{...OVERVIEW,stats:{lv:3,rating:342,rank:12,solved:1,total:6,tierAt:[100,200,300,400],subs}}});
  await p.w.eval('arMe(document.getElementById("arRoot"),()=>true)');
  const rows=[...p.root.querySelectorAll('section[aria-labelledby="meRecentH"] a.ds-row')];
  assert.deepEqual(rows.map(a=>a.getAttribute('href')),['#/monthly/p/4','#/monthly/p/5']);
  assert.match(rows[0].querySelector('.ds-chip.ok').textContent,/6 \/ 10/);assert.ok(rows[1].querySelector('.ds-chip.warn'),'waiting results are marked as such');
  assert.ok(p.root.querySelector('.me-bar[role="progressbar"]'),'progress to the next tier');assert.ok(p.root.querySelector('#meRatingGraph'),'a place for the rating graph once rated');p.close();
});

test('the old account links land on the settings, keeping their group',()=>{
  const block=slice('/* the community\'s account page became the account settings','const archiveRoute=window.HL_ARCHIVE?.parse(location.hash);');
  for(const [from,to] of [['#/community/account','#/me/settings'],['#/community/account?section=learning','#/me/settings?section=learning'],['#/community/accounts',null],['#/community',null]]){
    const ctx={location:{hash:from},history:{replaceState(_,__,u){ctx.location.hash=u;}},render(){return 'rendered';}};vm.createContext(ctx);
    const out=vm.runInContext('(function(){'+block+'return "through";})()',ctx);
    if(to){assert.equal(out,'rendered');assert.equal(ctx.location.hash,to);}else{assert.equal(out,'through');assert.equal(ctx.location.hash,from);}
  }
  assert.match(html,/else if\(\["monthly","weekly","rank","me","login","signup","oauth","lab"\]\.includes\(first\)\)\{ html=viewArena\(first\); active=first==="lab"\?"comps":first==="me"\?"me":"weekly"; \}/,'#/me is not part of the Olympiad');
  assert.match(read('practice.js'),/const SETTINGS_HREF='\/#\/me\/settings\?section=learning';/);
  for(const f of ['growth.js','arena.js','practice.js'])assert.doesNotMatch(read(f),/#\/community\/account/,f);
  assert.match(arena,/sessionStorage\.setItem\('hlCmBack',b==='settings'\?'#\/me\/settings':'#\/me'\)/,'signed out, the settings come back after signing in');
});

test('each setting is written once in the source',()=>{
  const src=html+arena;
  for(const [what,re] of [['the nickname change',/cmApi\("PATCH", ?"\/me", ?\{nickname/g],['sign out elsewhere',/"\/logout\/others"/g],['the delete button',/id="cmDelAcc"/g],['the avatar picker',/avatarPick\}<input type="file"/g],['the linked logins',/id="arIds"/g]])
    assert.equal((src.match(re)||[]).length,1,what);
});

test('the settings page has its own tab title',()=>{
  const start=html.indexOf('const SITE = "HaslaLab";'),end=html.indexOf('\n/* side ads',start);
  for(const [lang,me,set] of [['ko','내 정보','설정'],['en','Profile','Settings']]){
    const ctx={lang,document:{title:''},location:{hash:'#/me/settings'},window:{},UI:{ko:{},en:{}},DATA:{},LEARN:{}};vm.createContext(ctx);
    vm.runInContext(dictionary+'\n'+html.slice(start,end),ctx);
    ctx.setDocTitle('me','settings');assert.equal(ctx.document.title,`${set} · HaslaLab`);
    ctx.location.hash='#/me';ctx.setDocTitle('me');assert.equal(ctx.document.title,`${me} · HaslaLab`);
  }
});

test('the router mounts the account pages although they are not part of the Olympiad',()=>{
  assert.match(html,/if\(\(active==="weekly"&&first!=="hpho"\)\|\|first==="lab"\|\|first==="me"\) arMount\(\);/);
});
