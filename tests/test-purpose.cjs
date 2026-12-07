'use strict';
/* purpose.js: a role first (student, teacher or professor), then a student's goals; the home cards follow */
const test=require('node:test'),assert=require('node:assert/strict');
const P=require('../purpose.js');
test('one role (student, or teacher/professor) and goals in a fixed order; old lists read as a student\'s',()=>{
  assert.deepEqual(P.ROLES.map(r=>r.k),['student','teacher']);
  assert.deepEqual(P.GOALS.map(g=>g.k),['olympiad','contest','ap','jee','univ','school']);
  assert.deepEqual(P.clean(['jee','student','ap','jee','nope']),['student','ap','jee']);
  assert.deepEqual(P.clean(['ap','teacher']),['teacher','ap']);assert.deepEqual(P.clean(['prof','school']),['teacher','school']);
  assert.deepEqual(P.clean(['ap','club','create']),['student','ap']);
  assert.deepEqual(P.clean([]),[]);assert.deepEqual(P.clean('ap'),[]);
  const contest=P.GOALS.find(g=>g.k==='contest');assert.match(contest.subEn,/F=ma.*Physics Brawl.*BPhO Round 1/);
});
test('home shows the goals of a student, or the role\'s own card, and nothing before a choice',()=>{
  const cards=h=>[...h.matchAll(/data-purpose="(\w+)"/g)].map(m=>m[1]);
  assert.deepEqual(cards(P.homeHtml('ko',['student','olympiad','ap'])),['olympiad','ap']);
  assert.deepEqual(cards(P.homeHtml('en',['student'])),['student']);
  assert.deepEqual(cards(P.homeHtml('en',['teacher','ap','olympiad'])),['teacher','olympiad','ap'],'a teacher sees the teaching tools and what they teach');
  assert.equal(P.homeHtml('ko',[]),'');
  const form=P.chipsHtml('ko',['teacher']);
  assert.match(form,/type="radio" name="pprole" value="teacher" checked/);assert.match(form,/무엇을 가르치나요/);assert.doesNotMatch(form,/pp-goals" hidden/);
  /* the form: a role, any subjects, one of the five goals */
  const empty=P.chipsHtml('ko',[]);
  assert.equal((empty.match(/name="ppsubj"/g)||[]).length,8);
  assert.deepEqual([...empty.matchAll(/type="radio" name="purpose" value="(\w+)"/g)].map(m=>m[1]),['school','ap','univ','contest','olympiad'],'Korean: the Korean curriculum and AP, no JEE');
  /* each country its own exam; the rest the same everywhere */
  assert.deepEqual(P.tracksFor('IN','en'),['jee','ap','univ','contest','olympiad']);
  assert.deepEqual(P.tracksFor('KR','en'),['school','ap','univ','contest','olympiad']);
  assert.deepEqual(P.tracksFor('US','en'),['ap','univ','contest','olympiad']);
  assert.deepEqual(P.tracksFor('SA','en'),['ap','univ','contest','olympiad'],'no syllabus listed: AP');
  /* a country with its own syllabus: that, named in its own words */
  assert.deepEqual(P.tracksFor('JP','en'),['school','ap','univ','contest','olympiad']);
  assert.equal(P.TRACK_GOALS('GB','en')[0].en,'A-level Physics (UK)');
  assert.equal(P.TRACK_GOALS('KR','ko')[0].ko,'고등학교 물리 (한국 교육과정)');
});

test('subjects are kept with the goals, in a fixed order, and the goal sets the practice level',()=>{
  assert.deepEqual(P.clean(['math','olympiad','phys','student']),['student','olympiad','phys','math']);
  assert.deepEqual(P.clean(['chem']),['student','chem'],'a subject alone reads as a student');
  assert.deepEqual(P.subjectsOf(['teacher','ap','bio','phys']),['phys','bio']);
  assert.deepEqual(P.TRACKS.map(t=>P.TRACK_LEVEL[t]),['L1','L5','L2','L1','L3','L4']);
  const cards=h=>[...h.matchAll(/data-purpose="(\w+)"/g)].map(m=>m[1]);
  assert.deepEqual(cards(P.homeHtml('ko',['student','olympiad','phys','chem'])),['olympiad','phys','chem']);
  /* the server keeps the same keys */
  const src=require('fs').readFileSync(require('path').join(__dirname,'../community/src/learner-profile.js'),'utf8');
  assert.deepEqual(JSON.parse(/PURPOSE_SUBJECTS = Object\.freeze\((\[[^\]]*\])/.exec(src)[1].replace(/'/g,'"')),P.SUBJECTS.map(x=>x.k));
});
