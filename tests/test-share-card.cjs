/* share-card.js: the card's words and layout are pure functions of a small allowlist of numbers; the canvas only draws
   what layout() returns. Also the embed code (embedSrc / embedSnippet). */
const test=require('node:test');
const assert=require('node:assert/strict');
const S=require('../share-card.js');

const texts=l=>l.ops.filter(o=>o.t==='text').map(o=>o.text);
const inside=(l,o)=>{const xs=[o.x,o.x1,o.x2,o.w!=null?o.x+o.w:null,o.s!=null?o.x+o.s:null].filter(v=>v!=null),ys=[o.y,o.y1,o.y2,o.h!=null?o.y+o.h:null,o.s!=null?o.y+o.s:null].filter(v=>v!=null);
  return xs.every(v=>v>=0&&v<=l.w)&&ys.every(v=>v>=0&&v<=l.h);};
/* a text's ink: from its baseline up by its size, and across by the estimate (to the left when it is right-aligned) */
const box=o=>{const w=S.approxMeasure(o.text,o.size);return {x0:o.align==='right'?o.x-w:o.x,x1:o.align==='right'?o.x:o.x+w,y0:o.y-o.size,y1:o.y+o.size*0.25};};

test('every kind lays out on a 1200×630 card, inside its bounds, with the site address',()=>{
  const inputs={daily:{right:8,n:10,streak:5,xp:120,level:'L1',title:'Kinematics and projectile motion in two dimensions with air resistance neglected throughout'},graded:{score:7.5,max:10,band:'partial',title:'AP Physics 1 · Unit 2'},
    league:{tier:'Gold',rank:3,xp:420,rebirths:1},contest:{score:18,max:20,title:'A spinning top',rank:4},weekly:{score:3,max:5,title:'Week 12'},
    hpho:{score:41,max:50,title:'HPhO 2026'},profile:{solved:240,streak:12,best:30,tier:'Silver'}};
  for(const lang of ['ko','en'])for(const kind of S.KINDS){
    const card=S.cardFor(kind,inputs[kind],lang),l=S.layout(card);
    assert.equal(l.w,1200);assert.equal(l.h,630);
    for(const o of l.ops)assert.ok(inside(l,o),`${kind}/${lang}: ${JSON.stringify(o)} leaves the card`);
    const foot=l.ops.find(o=>o.t==='line'&&o.y1===o.y2&&o.y1>500).y1;
    for(const o of l.ops.filter(o=>o.t==='text')){const b=box(o);
      assert.ok(b.x0>=60&&b.x1<=1152,`${kind}/${lang}: "${o.text}" stays on the white card`);
      if(o.role!=='name'&&o.role!=='site')assert.ok(b.y1<=foot,`${kind}/${lang}: "${o.text}" stays above the footer line`);}
    assert.ok(texts(l).includes('haslalab.org'),`${kind}/${lang} shows the address`);
    assert.match(card.url,/^https:\/\/haslalab\.org\//);
  }
});

test('the nickname appears only when asked for, and nothing else personal ever does',()=>{
  const input={right:3,n:5,nickname:'민지',showName:false,email:'a@b.c',school:'Seoul High',region:'Seoul',user_id:7,token:'secret'};
  const hidden=S.layout(S.cardFor('daily',input,'ko'));
  assert.ok(!texts(hidden).some(t=>t.includes('민지')),'no nickname unless chosen');
  const shown=S.layout(S.cardFor('daily',{...input,showName:true},'ko'));
  assert.ok(texts(shown).some(t=>t.includes('민지')),'nickname when chosen');
  for(const l of [hidden,shown]){const all=texts(l).join(' ');for(const bad of ['a@b.c','Seoul High','Seoul','secret',' 7 '])assert.ok(!all.includes(bad),bad+' must never be drawn');}
  const card=S.cardFor('daily',input,'en');
  assert.deepEqual(Object.keys(card).sort(),['big','caption','kind','label','lang','nickname','stats','title','url'].sort(),'a card carries only these fields');
});

test('long titles wrap to two lines and are cut, nicknames to 16 characters, stats to three',()=>{
  const long='A block slides down a frictionless incline that is attached to a spring whose other end is fixed to a wall at the top of the incline';
  const l=S.layout(S.cardFor('graded',{score:1,max:4,band:'retry',title:long+' '+long},'en'));
  const title=l.ops.filter(o=>o.t==='text'&&o.role==='title');
  assert.ok(title.length>=1&&title.length<=2,'one or two title lines');
  assert.ok(title.at(-1).text.endsWith('…')||title.map(o=>o.text).join(' ').length<long.length*2,'cut with an ellipsis');
  const c=S.cardFor('daily',{right:1,n:1,showName:true,nickname:'x'.repeat(40),streak:3,xp:9,level:'L1'},'en');
  assert.ok(c.nickname.length<=16);assert.ok(c.stats.length<=3);
  const wrapped=S.wrap('물리 '.repeat(80),600,40,700,S.approxMeasure,2);
  assert.equal(wrapped.length,2);assert.ok(wrapped[1].endsWith('…'));
});

test('links go only to the site’s own routes; practice links use the page with a practice preview',()=>{
  assert.equal(S.cardFor('contest',{score:1,max:2,route:'javascript:alert(1)'},'en').url,'https://haslalab.org/#/monthly');
  assert.equal(S.cardFor('contest',{score:1,max:2,route:'#/monthly/p/12'},'en').url,'https://haslalab.org/#/monthly/p/12');
  assert.equal(S.cardFor('graded',{score:1,max:2,route:'#/learn/practice?item=ap1-u1-001'},'en').url,'https://haslalab.org/go/practice.html?item=ap1-u1-001');
  assert.equal(S.cardFor('daily',{right:1,n:2},'ko').url,'https://haslalab.org/go/practice.html');
  assert.equal(S.cardFor('league',{tier:'Gold',route:'#/ranking'},'ko').url,'https://haslalab.org/#/ranking');
  assert.equal(S.cardFor('profile',{solved:3,route:'https://evil.example/'},'en').url,'https://haslalab.org/#/community');
});

test('numbers are drawn as numbers: text input cannot sneak into the score',()=>{
  const c=S.cardFor('graded',{score:'<img src=x>',max:'10'},'en');
  assert.equal(c.big,'','a score that is not a number is left out');
  const d=S.cardFor('daily',{right:2,n:3,level:'L2\u0000‮'},'en');
  assert.ok(!/[\u0000-\u001f]/.test(JSON.stringify(d.stats)));
});

test('embed code: an iframe of embed.html with a HaslaLab link under it, and only known kinds',()=>{
  assert.equal(S.embedSrc({kind:'daily',lang:'ko'}),'https://haslalab.org/embed.html?lang=ko&w=daily');
  assert.equal(S.embedSrc({kind:'sim',id:'ipho2017_E1',lang:'en'}),'https://haslalab.org/embed.html?lang=en&sim=ipho2017_E1');
  assert.equal(S.embedSrc({kind:'concept',id:'projectile',lang:'en'}),'https://haslalab.org/embed.html?lang=en&concept=projectile');
  assert.equal(S.embedSrc({kind:'sim',id:'"><script>',lang:'en'}),null);
  assert.equal(S.embedSrc({kind:'other',lang:'en'}),null);
  const code=S.embedSnippet({kind:'daily',lang:'en'});
  assert.match(code,/^<iframe src="https:\/\/haslalab\.org\/embed\.html\?lang=en&w=daily"/);
  assert.match(code,/sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"/);
  assert.match(code,/<a href="https:\/\/haslalab\.org\/" target="_blank" rel="noopener">HaslaLab<\/a>/);
  assert.equal(S.embedSnippet({kind:'sim',id:'x y'}),'');
});

test('buttons carry only the allowlisted payload, escaped for an attribute',()=>{
  const b=S.button('daily',{right:1,n:2,title:'"><img src=x onerror=alert(1)>'},'en','mini');
  assert.ok(!b.includes('<img'),'escaped');
  assert.match(b,/data-hl-share="/);assert.match(b,/aria-haspopup="dialog"/);
  assert.match(S.embedButton('sim:ipho2017_E1','ko'),/data-hl-embed="sim:ipho2017_E1"/);
});
