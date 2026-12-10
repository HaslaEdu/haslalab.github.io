/* Written answers on the practice page: bands and XP, moving on, the unit step-up rule, the study levels' pools and the
   image helpers (all pure functions in practice-tools.js), plus what the page sends and where. */
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const T=require('../practice-tools.js');
const root=path.join(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');

test('bands: 0.70 and up pass, 0.40–0.69 partial, below 0.40 retry',()=>{
  for(const [f,b] of [[1,'pass'],[0.7,'pass'],[0.6999999999,'pass'],[0.69,'partial'],[0.5,'partial'],[0.4,'partial'],[0.39,'retry'],[0,'retry'],[NaN,'retry'],[undefined,'retry']])assert.equal(T.bandOf(f),b,String(f));
  assert.deepEqual(T.BANDS,['pass','partial','retry']);
});

test('XP: the usual XP of the problem times 1, 0.5 or 0.15; a second grading adds only the difference',()=>{
  assert.equal(T.baseXp({kind:'track',s:5}),20);assert.equal(T.baseXp({s:3}),16);
  assert.equal(T.baseXp({kind:'contest',s:8}),60);assert.equal(T.baseXp({kind:'bank',stars:3}),25);
  assert.equal(T.gradedXp(20,'pass'),20);assert.equal(T.gradedXp(20,'partial'),10);assert.equal(T.gradedXp(20,'retry'),3);
  assert.equal(T.gradedXp(60,'retry'),9);assert.equal(T.gradedXp(4,'retry'),1,'at least 1 XP for handing in');
  assert.equal(T.gradedGain(20,'retry',null),3);assert.equal(T.gradedGain(20,'pass','retry'),17);
  assert.equal(T.gradedGain(20,'partial','pass'),0,'a worse second grading takes nothing away and adds nothing');
});

test('moving on: pass is solved, partial goes to review as hinted, retry waits and goes to review as a miss',()=>{
  assert.deepEqual(T.moveOn('pass'),{solved:true,review:'right',result:'solved',next:true,retry:false});
  assert.deepEqual(T.moveOn('partial'),{solved:false,review:'hinted',result:'missed',next:true,retry:false});
  assert.deepEqual(T.moveOn('retry'),{solved:false,review:'wrong',result:'missed',next:false,retry:true});
  /* the review queue takes the outcomes as they are */
  const r=T.reviewUpdate({},'x',T.moveOn('partial').review,'2026-11-23',{k:'track'},1);assert.equal(r.x.due,'2026-11-24');
  for(const b of T.BANDS)assert.ok(['right','hinted','wrong'].includes(T.moveOn(b).review));
});

test('unit step-up: the last five graded fractions in a unit average 0.60 or more; then the count starts again',()=>{
  let h={},up=0;
  for(const f of [0.9,0.2,0.5,0.6])({hist:h}=T.pushGraded(h,'u',f));
  assert.deepEqual(h.u,[0.9,0.2,0.5,0.6]);
  let r=T.pushGraded(h,'u',0.8);assert.equal(r.up,true,'avg 0.6 over five');assert.deepEqual(r.hist.u,[]);
  r=T.pushGraded(h,'u',0.79);assert.equal(r.up,false,'2.99 / 5 is below 0.60');assert.deepEqual(r.hist.u,[0.9,0.2,0.5,0.6,0.79]);
  h={u:[0.5,0.5,0.5,0.5]};r=T.pushGraded(h,'u',0.99);assert.equal(r.up,false,'0.598 is below 0.60');assert.equal(r.hist.u.length,5);
  r=T.pushGraded(r.hist,'u',0.5);assert.equal(r.up,false,'only the last five count: 0.5, 0.5, 0.5, 0.99, 0.5');assert.equal(r.hist.u.length,5);
  r=T.pushGraded(r.hist,'u',0.7);assert.equal(r.up,true,'0.5, 0.5, 0.99, 0.5, 0.7 → 0.638');
  h={};for(let i=0;i<4;i++){r=T.pushGraded(h,'v',1);h=r.hist;up+=r.up;}assert.equal(up,0,'fewer than five never moves the step');
  assert.deepEqual(T.pushGraded({a:[1]},'b',2).hist,{a:[1],b:[1]},'fractions are clamped to 0..1; other units untouched');
});

test('study levels: five levels (high school, AP, competitions, olympiad, university); the olympiad holds every archive contest',()=>{
  assert.deepEqual(T.STUDY_LEVELS.map(l=>l.key),['L1','L2','L3','L4','L5']);
  const L=k=>T.levelInfo(k);
  assert.deepEqual(['L1','L2','L3','L4','L5'].map(k=>L(k).name.ko),['고등학교','AP','경시대회','올림피아드','전공 물리']);
  assert.equal(L('L1').calc,true);assert.deepEqual(L('L1').tracks,[]);
  /* India's high school is JEE */
  const IN=T.levelFor(L('L1'),'IN');assert.deepEqual(IN.tracks,['jeem','jeea']);assert.equal(IN.calc,false);assert.equal(IN.name.ko,'고등학교 (JEE)');
  assert.deepEqual(T.levelFor(L('L1'),'KR').tracks,[]);assert.equal(T.levelFor(L('L1'),'KR').calc,true);
  /* elsewhere the country's own syllabus, not the Korean exams */
  const GB=T.levelFor(L('L1'),'GB',{name:{ko:'영국 A-level 물리',en:'A-level Physics (UK)'}});assert.equal(GB.calc,false);assert.equal(GB.cur,true);assert.match(GB.has.ko[0],/A-level/);
  const US=T.levelFor(L('L1'),'US');assert.equal(US.calc,false);assert.equal(US.cur,true);assert.equal(T.levelFor(L('L3'),'GB'),L('L3'));
  for(const k of ['physicsbowl','bpho','capphysics'])assert.ok(L('L3').papers.includes(k),k);assert.equal(L('L5').papers,'all','physics major: every contest paper too, like the olympiad');
  assert.deepEqual(L('L2').tracks,['ap1','ap2','apcm','apce']);assert.deepEqual(L('L5').tracks,['univ']);assert.equal(L('L5').bank,true);
  assert.equal(L('L4').papers,'all','every physics contest in the archive, national rounds and selection tests');assert.deepEqual(L('L4').contests,L('L5').contests);assert.deepEqual(L('L4').books,L('L5').books);
  assert.equal(L('L3').written,true);assert.equal(L('L4').written,true);assert.equal(L('L1').written,false);
  assert.equal(T.levelInfo('nope').key,'L1');
  const tracks=new Set(JSON.parse(read('practice/tracks.json')).tracks.map(t=>t.key)),contests=new Set(JSON.parse(read('practice/contests.json')).contests.map(c=>c.key));
  const archive=new Set(Object.keys(JSON.parse(read('practice/problemset.json')).contests));
  for(const l of T.STUDY_LEVELS){for(const k of [...l.tracks,...(l.tracksIn||[])])assert.ok(tracks.has(k),k);for(const k of l.contests)assert.ok(contests.has(k),k);
    if(Array.isArray(l.papers))for(const k of l.papers)assert.ok(archive.has(k.split('~')[0]),k);}
  for(const k of ['ipho','apho','vntst','sphotst','soif','dpho','kphe'])assert.ok(archive.has(k),k);
  const pool=[{id:'a',from:'track:ap1'},{id:'b',from:'track:jeem'},{id:'c',from:'calc'},{id:'d',from:'contest',c:'opho',kind:'contest'},{id:'e',from:'contest',c:'baupc',kind:'contest'},
    {id:'f',from:'contest',c:'eupho',kind:'contest'},{id:'g',from:'track:usapho'},{id:'h',from:'paper',c:'vntst',kind:'paper'},{id:'i',from:'paper',c:'fma',kind:'paper'}].map(i=>({...i,s:5}));
  const ids=k=>T.matchSet(pool,{source:'level:'+k}).map(i=>i.id);
  assert.deepEqual(ids('L1'),['b','c']);assert.deepEqual(ids('L2'),['a']);assert.deepEqual(ids('L3'),['i'],'competitions: F=ma, Physics Bowl, BPhO, CAP');assert.deepEqual(ids('L4'),['d','e','f','g','h','i']);assert.deepEqual(ids('L5'),['d','e','f','h','i'],'physics major: every competition and paper too, as the olympiad');
  assert.equal(T.inLevel({from:'track:cur'},'L1'),true);
  const kp=code=>['L3','L5'].filter(k=>T.inLevel({from:'paper',c:'kphe',code},k));assert.deepEqual(kp('T1a'),['L5']);assert.deepEqual(kp('T1b'),['L3','L5']);assert.deepEqual(kp('T2c'),['L3','L5']);assert.deepEqual(kp('T2d'),['L5']);assert.deepEqual(kp('T1'),['L5']);assert.equal(T.inLevel({from:'track:cur'},'L2'),false);
  assert.equal(T.inLevel({from:'bank'},'L5'),true);assert.equal(T.inLevel({from:'bank'},'L4'),false);
  assert.equal(T.defaultLevel(null),'L1');assert.equal(T.defaultLevel({goal:'olympiad',oly:1}),'L4');assert.equal(T.defaultLevel({level:'uni'}),'L5');assert.equal(T.defaultLevel({goal:'ap'}),'L2');
  /* the old four levels move once */
  assert.deepEqual(['L1','L2','L3','L4'].map(k=>T.migrateLevel(k,'KR')),['L1','L1','L4','L5']);assert.equal(T.migrateLevel('L1','US'),'L2');
});

test('images: the long side shrinks to 1600 px (never grows), the data URL fits 1.5 MB, the steps get smaller',()=>{
  assert.deepEqual(T.fitSize(4032,3024),{w:1600,h:1200,scale:1600/4032});
  assert.deepEqual(T.fitSize(3000,4000),{w:1200,h:1600,scale:0.4});
  assert.deepEqual(T.fitSize(800,600),{w:800,h:600,scale:1},'small pictures stay as they are');
  assert.deepEqual(T.fitSize(1200,1600,800),{w:600,h:800,scale:0.5});
  assert.equal(T.fitSize(0,0).w,1);
  const steps=T.ENCODE_STEPS;assert.deepEqual(steps[0],[1600,0.8]);
  for(let i=1;i<steps.length;i++)assert.ok(steps[i][0]<=steps[i-1][0]&&steps[i][1]<steps[i-1][1]);
  const ok='data:image/jpeg;base64,'+'A'.repeat(1000);assert.equal(T.pageOk(ok),true);
  assert.equal(T.pageOk('data:image/png;base64,'+'A'.repeat(1000)),false,'JPEG only');
  assert.equal(T.pageOk('data:image/jpeg;base64,'+'A'.repeat(1500001)),false,'over 1.5 MB');
  assert.equal(T.dataUrlBytes(ok),ok.length);assert.equal(T.MAX_PAGES,4);
});

test('the grading request item is cut to the endpoint’s limits',()=>{
  const it=T.gradeItem({id:'x'.repeat(100),source:'contest',q:'q'.repeat(9000),answer:42,sol:'s'.repeat(9000),choices:['a','b'],points:0});
  assert.equal(it.id.length,80);assert.equal(it.source,'contest');assert.equal(it.q.length,8000);assert.equal(it.answer,'42');assert.equal(it.sol.length,8000);
  assert.deepEqual(it.choices,['a','b']);assert.equal(it.points,10);
  assert.equal(T.gradeItem({id:'a',source:'nope',q:'x'}).source,'track');assert.ok(!('choices' in T.gradeItem({id:'a',q:'x',choices:[]})));
});

test('backup keeps graded results, the unit history and the study level',()=>{
  const saved={xp:1,graded:{a:{fraction:0.8,band:'pass',at:5}},gradedHist:{u:[0.5,0.7]},studyLevel:'L3'};
  const back=T.validateBackup(T.exportOf(saved,'2026-11-23T00:00:00Z'));assert.ok(back.ok);
  assert.deepEqual(back.state.graded,saved.graded);assert.deepEqual(back.state.gradedHist,saved.gradedHist);assert.equal(back.state.studyLevel,'L3');
  const v=T.validateBackup({app:'haslalab-practice',version:1,state:{xp:1,graded:{a:{fraction:2,band:'pass',at:1},b:{fraction:0.5,band:'meh',at:1},c:{fraction:0.5,band:'partial',at:1}},studyLevel:'L9'}});
  assert.deepEqual(Object.keys(v.state.graded),['c']);assert.ok(!('studyLevel' in v.state));
  const m=T.mergeBackup({graded:{a:{fraction:0.2,band:'retry',at:10}},studyLevel:'L2'},{graded:{a:{fraction:0.9,band:'pass',at:20},b:{fraction:0.5,band:'partial',at:1}},studyLevel:'L4'});
  assert.equal(m.graded.a.band,'pass');assert.ok(m.graded.b);assert.equal(m.studyLevel,'L2','the level set on this device stays');
});

test('the page sends working to the grading endpoint and reports to the report endpoint, with a pad that does not scroll',()=>{
  const js=read('practice.js'),css=read('practice.css');
  assert.match(js,/API\+'\/api\/learn\/grade'/);assert.match(js,/API\+'\/api\/learn\/report'/);assert.match(js,/\/api\/learn\/reports\/mine/);
  assert.match(js,/accept="\$\{photo\?'image\/\*':'image\/\*,application\/pdf,\.pdf'\}"\$\{photo\?' capture="environment"':''\} multiple/);
  assert.match(js,/r\.status===404&&code!=='read_not_found'\?tr\('wSoon'\)/,'a missing server reads as "not ready"');
  assert.match(css,/\.padcv\{[^}]*touch-action:none/);
  for(const k of ['wTitle','wSend','wSoon','wLogin','bandPass','bandPartial','bandRetry','lvTitle','rQueued'])assert.match(js,new RegExp(`(^|[\\s,{])${k}:'[^']*[가-힣]`,'m'),k+' ko');
  assert.doesNotMatch(js,/seamless|unlock|elevate|delve/i);
});

test('the level cards list only what each level holds today',()=>{
  const js=require('node:fs').readFileSync(require('node:path').join(__dirname,'..','practice.js'),'utf8');
  const card=js.slice(js.indexOf('return levelsHere().map((L,n)=>'),js.indexOf("}).join('');",js.indexOf('return levelsHere().map((L,n)=>')));
  assert.match(card,/tr\('lvHas'\)/);assert.doesNotMatch(card,/L\.soon|class="soon"|lvSoon/);
});
