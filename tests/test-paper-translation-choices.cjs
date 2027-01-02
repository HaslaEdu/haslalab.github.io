/* A transcription may keep the answer choices beside the text blocks (problem.choices). The typeset translations must print
   them: PhysicsBowl 2006 went out without its (A)–(E) once. */
const test=require('node:test'),assert=require('node:assert/strict');
const {records,paperHtml}=require('../tools/kphe-translate/build.cjs');

test('choices kept beside the blocks become the last block of the problem, in every transcribed language',()=>{
  const papers=records('physicsbowl').filter(r=>r.year===2006);
  assert.equal(papers.length,2);
  for(const r of papers)for(const p of r.problems)for(const lang of ['en','ko']){
    const last=p.blocks.at(-1).text[lang];
    assert.deepEqual(last.split('\n').map(l=>l.slice(0,3)),['(A)','(B)','(C)','(D)','(E)'],r.id+' '+p.n+' '+lang);
    assert.doesNotMatch(last,/undefined/);
  }
});

test('a problem whose blocks already hold the choices is left alone',()=>{
  const p=records('physicsbowl').find(r=>r.year===1996).problems[0];
  assert.equal(p.blocks.filter(b=>/^\(A\)/m.test(b.text.en)).length,1);
});

test('a choice that is a figure prints the figure, and no paper prints a figure mark as text',()=>{
  const r=records('physicsbowl').find(r=>r.id==='physicsbowl-2006-T2');
  for(const n of ['36','41'])assert.match(r.problems.find(p=>String(p.n)===n).blocks.at(-1).text.en,/\(A\) \{\{fig:/);
  for(const x of records('physicsbowl')){
    const html=paperHtml(x,'ko');
    assert.doesNotMatch(html,/\{fig:/,x.id);
    if(x===r||x.id===r.id)assert.ok((html.match(/fig36[a-d]\.png/g)||[]).length>=4&&(html.match(/fig41[a-e]\.png/g)||[]).length>=5);
  }
});
