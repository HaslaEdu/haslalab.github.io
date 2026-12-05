'use strict';
/* purpose.js: a role first (student, teacher or professor), then a student's goals; the home cards follow */
const test=require('node:test'),assert=require('node:assert/strict');
const P=require('../purpose.js');
test('one role; goals only for a student, in a fixed order; old lists read as a student\'s',()=>{
  assert.deepEqual(P.ROLES.map(r=>r.k),['student','teacher','prof']);
  assert.deepEqual(P.GOALS.map(g=>g.k),['olympiad','contest','ap','jee','univ','school']);
  assert.deepEqual(P.clean(['jee','student','ap','jee','nope']),['student','ap','jee']);
  assert.deepEqual(P.clean(['teacher','ap']),['teacher']);
  assert.deepEqual(P.clean(['ap','club','create']),['student','ap']);
  assert.deepEqual(P.clean([]),[]);assert.deepEqual(P.clean('ap'),[]);
  const contest=P.GOALS.find(g=>g.k==='contest');assert.match(contest.subEn,/F=ma.*Physics Brawl.*BPhO Round 1/);
});
test('home shows the goals of a student, or the role\'s own card, and nothing before a choice',()=>{
  const cards=h=>[...h.matchAll(/data-purpose="(\w+)"/g)].map(m=>m[1]);
  assert.deepEqual(cards(P.homeHtml('ko',['student','olympiad','ap'])),['olympiad','ap']);
  assert.deepEqual(cards(P.homeHtml('en',['student'])),['student']);
  assert.deepEqual(cards(P.homeHtml('en',['prof'])),['prof']);
  assert.equal(P.homeHtml('ko',[]),'');
  const form=P.chipsHtml('ko',['teacher']);
  assert.match(form,/type="radio" name="pprole" value="teacher" checked/);assert.match(form,/class="pp-step pp-goals" hidden/);
  assert.doesNotMatch(P.chipsHtml('ko',['student','jee']),/pp-goals" hidden/);
});
