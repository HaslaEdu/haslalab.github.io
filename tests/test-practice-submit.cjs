/* The submit box and the marked result on the practice page (practice-tools.js): the box's states (empty → ready →
   reading → check → grading → graded), the grading as the page draws it from new and old server replies (criteria,
   annotations, clamped numbers), the reading cut into marked spans that never split a formula, drafts (no typed
   working: it was removed), the device's chips (photo and draw only), the note badges, and what the page wires up
   (one big button, chips, the score reveal, reduced motion, both languages). */
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const T=require('../practice-tools.js');
const root=path.join(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const run=(events,start=T.submitStart(false))=>events.reduce((s,e)=>T.submitNext(s,e),start);

test('submit box: empty → ready → reading; nothing skips the reading, whatever mode is claimed',()=>{
  let s=T.submitStart(false);assert.equal(s.name,'empty');assert.equal(T.submitCan(s),false);assert.equal(T.submitLabel(s),'wSend');
  s=T.submitNext(s,{type:'submit',mode:'photo'});assert.equal(s.name,'empty','nothing to send yet');
  s=T.submitNext(s,{type:'input',hasWork:true});assert.equal(s.name,'ready');assert.equal(T.submitCan(s),true);
  s=T.submitNext(s,{type:'input',hasWork:false});assert.equal(s.name,'empty','removing the pages puts the button back to sleep');
  for(const mode of ['photo','pad','file','type']){
    const r=run([{type:'input',hasWork:true},{type:'submit',mode}]);assert.equal(r.name,'reading',mode+' is read first');assert.equal(r.back,'ready');
  }
  s=run([{type:'input',hasWork:true},{type:'submit',mode:'pad'}]);
  assert.equal(T.submitNext(s,{type:'input',hasWork:false}).name,'reading','drawing while it is read changes nothing');
  assert.equal(T.submitNext(s,{type:'submit',mode:'pad'}).name,'reading','a second tap sends nothing more');
  s=run([{type:'read'},{type:'submit'},{type:'graded'}],s);assert.equal(s.name,'graded');assert.equal(T.submitLabel(s),'wResend');
  assert.equal(T.submitNext(s,{type:'again',hasWork:true}).name,'ready','resubmitting starts from the same work');
  assert.equal(T.submitNext(s,{type:'input',hasWork:true}).name,'ready','editing after a grading is a new answer');
});

test('the ways to hand in: no typing; a phone photographs, a tablet and a computer draw (a computer may also pick a photo or file)',()=>{
  for(const k of ['phone','tablet','computer']){const o=T.submitOptions(k);assert.ok(![...o.main,...o.more].includes('type'),k+' has no typing');}
  assert.equal(T.submitOptions('phone').main[0],'photo');assert.ok(T.submitOptions('phone').main.includes('pad'));
  assert.equal(T.submitOptions('tablet').main[0],'pad');assert.ok(T.submitOptions('tablet').main.includes('photo'));
  const pc=T.submitOptions('computer');assert.equal(pc.main[0],'pad');assert.ok(pc.main.includes('photo'));assert.ok(pc.more.includes('file'));assert.ok(pc.more.includes('phone'));
  assert.deepEqual(T.submitOptions('toaster'),pc,'unknown: the computer\'s');
});

test('submit box: a picture is read, checked, then marked; failures go back to where the learner was',()=>{
  let s=run([{type:'input',hasWork:true},{type:'submit',mode:'photo'}]);assert.equal(s.name,'reading');assert.equal(T.submitLabel(s),'wReading');
  assert.equal(T.submitNext(s,{type:'fail'}).name,'ready','a failed read: send again');
  s=T.submitNext(s,{type:'read'});assert.equal(s.name,'check');assert.equal(T.submitCan(s),true);assert.equal(T.submitLabel(s),'wGradeBtn');
  s=T.submitNext(s,{type:'submit'});assert.equal(s.name,'grading');assert.equal(s.back,'check');
  assert.equal(T.submitNext(s,{type:'fail'}).name,'check','a failed marking keeps the checked reading');
  assert.equal(T.submitNext(s,{type:'readLost',hasWork:true}).name,'ready','an expired reading: send the pages again');
  assert.equal(T.submitNext({name:'check'},{type:'readLost',hasWork:false}).name,'empty');
  assert.equal(T.submitNext(s,{type:'graded'}).name,'graded');
  /* a reading from the phone hand-off arrives while the box waits */
  assert.equal(T.submitNext(T.submitStart(false),{type:'read'}).name,'empty','a stray reading is ignored');
  assert.equal(T.submitNext(T.submitStart(false),{type:'read',handoff:true}).name,'check');
  assert.equal(T.submitNext({name:'grading',back:'ready'},{type:'read',handoff:true}).name,'grading');
  /* nonsense in, a sane state out */
  assert.equal(T.submitNext(null,{type:'what'}).name,'empty');assert.equal(T.submitNext({name:'bogus'},{type:'input',hasWork:true}).name,'ready');
  assert.deepEqual(T.SUBMIT_STATES,['empty','ready','reading','check','grading','graded']);
  for(const st of T.SUBMIT_STATES)assert.match(read('practice.js'),new RegExp(`${T.submitLabel({name:st})}:'[^']*[가-힣]`),st+' has a Korean label');
});

test('grade view: a new reply draws its criteria and notes; numbers are clamped and add up',()=>{
  const v=T.gradeView({score:7,max:10,fraction:0.7,band:'pass',schema:2,transcript_kind:'typed',rubric_source:'official',transcript:'F=ma so a=2',feedback:'Good.',
    criteria:[{id:'a',label:'Setup',max:4,awarded:9,comment:'law right',kind:'setup'},{id:'b',label:'Final',max:6,awarded:-2,comment:'no unit'},{id:'c',max:'x',awarded:1}],
    annotations:[{kind:'error',text:'unit',item:'b',quote:'a=2',start:8,end:11},{kind:'good',text:'ok',quote:'nope',start:0,end:3},{kind:'weird',text:'hm',page:2},{kind:'note',text:'  '},{text:5}]});
  assert.deepEqual(v.criteria.map(c=>c.awarded),[4,0,0],'awarded within 0..max');
  assert.equal(v.score,4);assert.equal(v.max,10);assert.equal(v.fraction,0.4,'the total is the criteria\'s sum');
  assert.equal(v.band,'pass','the band stays the server\'s: it moved the rating');
  assert.equal(v.criteria[2].label,'c','no label: the id');assert.equal(v.typed,true);assert.equal(v.official,true);
  assert.equal(v.annotations.length,3,'empty notes are dropped');
  assert.equal(v.annotations[0].start,8);assert.equal(v.annotations[1].start,undefined,'a span that is not its quote is dropped');
  assert.equal(v.annotations[2].kind,'note');assert.equal(v.annotations[2].page,2);
});

test('grade view: an old reply (items, no criteria or notes) still draws',()=>{
  const v=T.gradeView({score:7,max:10,fraction:0.7,band:'pass',items:[{id:'a',desc:'Energy $mgh$',max:3,got:3,note:'ok'},{id:'b',desc:'Speed',max:7,got:4,note:''}],feedback:'Nice',transcript:'v=9.9'});
  assert.deepEqual(v.criteria.map(c=>[c.label,c.awarded,c.max,c.comment]),[['Energy $mgh$',3,3,'ok'],['Speed',4,7,'']]);
  assert.deepEqual(v.annotations,[]);assert.equal(v.score,7);assert.equal(v.band,'pass');assert.equal(v.typed,false);
  /* nothing at all: zeros, no crash */
  const e=T.gradeView(null);assert.equal(e.score,0);assert.equal(e.band,'retry');assert.deepEqual(e.criteria,[]);
  const s=T.gradeView({score:12,max:10,fraction:1.2});assert.equal(s.score,10);assert.equal(s.fraction,1);
});

test('marked text: spans in order, never overlapping, widened to whole formulas',()=>{
  const text='Energy: $mgh=\\frac12mv^2$ so v=9.9';
  assert.deepEqual(T.mathRanges(text),[[8,25]]);
  const segs=T.markSegments(text,[{start:29,end:34},{start:12,end:16},{start:30,end:33}]);
  assert.equal(segs.map(s=>s.text).join(''),text,'the pieces put back are the text');
  const marked=segs.filter(s=>s.ann!=null);
  assert.deepEqual(marked.map(s=>s.ann),[1,0],'in text order; the overlapping third is left for the list');
  assert.equal(marked[0].text,'$mgh=\\frac12mv^2$','a span inside a formula takes the whole formula');
  assert.equal(marked[1].text,'v=9.9');
  assert.deepEqual(T.markSegments('abc',[]),[{text:'abc'}]);assert.deepEqual(T.markSegments('',[{start:0,end:2}]),[{text:''}]);
  assert.deepEqual(T.markSegments('abc',[{start:1,end:9},{start:-1,end:1},{}]),[{text:'abc'}],'spans outside the text are ignored');
  assert.deepEqual(T.mathRanges('$$x$$ and $y$'),[[0,5],[10,13]]);
});

test('drafts keep pages and strokes only: typed text is no longer kept, and an old text-only draft is empty',()=>{
  const d=T.draftOf('ap1-u1-001',{text:'F = ma',strokes:[{pts:[[1,2],[3,4]]}],pages:[]},5);
  assert.equal(d.text,undefined,'no typed working in a draft');assert.equal(T.draftEmpty(d),false);assert.equal(T.draftOk(d,6),true);
  assert.equal(T.DRAFT_TEXT,undefined);
  /* a draft saved before typing was removed: still a valid record, but empty, so it is never offered and is dropped */
  const old={id:'x',at:5,pages:[],strokes:[],text:'F = ma'};assert.equal(T.draftOk(old,6),true);assert.equal(T.draftEmpty(old),true);
  const big=T.draftOf('h',{pages:Array(4).fill('data:image/jpeg;base64,'+'A'.repeat(100000)),strokes:[{pts:Array(T.DRAFT_POINTS).fill([100,100,0.55])}]},1);
  assert.equal(T.localDraft(big),null,'too big for localStorage even without pages');
});

test('the page: one big button with its states, photo/draw chips, no typing, the reveal and the red pen, in both languages',()=>{
  const js=read('practice.js'),css=read('practice.css');
  assert.match(js,/class="primary wsubmit" id="wSend"/,'one submit button');
  assert.match(js,/role="radiogroup" aria-label="\$\{tr\('wHow'\)\}"/);assert.match(js,/class="wchip" role="radio" data-w="\$\{k\}" aria-checked=/);
  assert.doesNotMatch(js,/step:'text'/,'typed working is never sent');
  for(const gone of ['paintType','wTypePh','id="wTxt"','W.text','wType:'])assert.ok(!js.includes(gone),gone+' is gone');
  assert.doesNotMatch(css,/\.wtype|\.wtprev/,'no typing styles');
  assert.match(js,/const MODE_LABEL=\{photo:/);
  assert.match(js,/gradePost\(\{step:'read',item:/,'pages are read first');
  assert.match(js,/W\.sub=H\.submitNext\(W\.sub,ev\)/,'the box follows the state machine');
  assert.match(js,/H\.gradeView\(j\)/,'the result is drawn from the checked view');
  assert.match(js,/H\.markSegments\(v\.transcript,v\.annotations\)/);
  assert.match(js,/matchMedia\('\(prefers-reduced-motion: reduce\)'\)/);assert.match(js,/typeof navigator\.vibrate==='function'/);
  assert.match(js,/aria-controls="wModel">\$\{tr\('wCompare'\)\}/,'compare with the model solution');
  assert.match(js,/<span class="sr">\$\{tr\('c_'\+k\)\}|<span class="sr"> · \$\{tr\('c_'\+k\)\}/,'each criterion says its state in words, not only colour');
  assert.match(css,/@media \(prefers-reduced-motion:reduce\)\{[^}]*\.wsubmit/);assert.match(css,/\.wsubmit:active:not\(:disabled\)\{transform/);
  assert.match(css,/mark\.an-error\{[^}]*wavy/);
  /* the note numbers are round badges with a spoken name, never superscripts (so "(L−a)²" and note 2 never read "²²") */
  assert.doesNotMatch(js,/<sup[ >]/,'no superscript markers');assert.doesNotMatch(css,/mark\.an sup/);
  assert.match(js,/class="anb an-b-\$\{a\.kind\}" role="img" aria-label="\$\{esc\(tr\('wAnnN'\)/);
  assert.match(js,/wAnnN:'첨삭 \{n\}'/);assert.match(css,/\.anb\{[^}]*margin:0 2px 0 6px;border-radius:999px/);
  for(const k of ['wAnnN','wDraw','wNeed','wResend','wCriteria','wMarked','wNotes','wCompare','wModel','wOverall','wScoreSr','an_error','an_good','an_note','c_full','c_some','c_none','wOfficial','wHow'])
    assert.equal((js.match(new RegExp(`[\\s,{]${k}:'`,'g'))||[]).length,2,k+' in Korean and English');
  /* the rating flow of the last change stays: graded → 넘어가기, rating only from the server's grading */
  assert.match(js,/b\.textContent=\(graded\?tr\('dMoveOn'\):ok===false\?tr\('dContinue'\):tr\('solvedIt'\)\)\+' →'/);
});
