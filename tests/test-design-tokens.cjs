/* The design tokens in site-design.css: six type sizes (12 px the smallest), and text colours that pass WCAG AA (4.5:1)
   on every background of their theme, measured here rather than trusted. */
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
const css=read('site-design.css');

const hex=h=>{h=h.replace('#','');if(h.length===3)h=[...h].map(c=>c+c).join('');return[0,2,4].map(i=>parseInt(h.slice(i,i+2),16));};
const lum=c=>{const [r,g,b]=hex(c).map(v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4);});return 0.2126*r+0.7152*g+0.0722*b;};
const ratio=(a,b)=>{const x=lum(a),y=lum(b);return(Math.max(x,y)+0.05)/(Math.min(x,y)+0.05);};
function block(selector){
  const at=css.indexOf(selector+'{');assert.ok(at>=0,selector);
  const body=css.slice(at+selector.length+1,css.indexOf('}',at));
  return Object.fromEntries([...body.matchAll(/--([a-z0-9-]+):([^;]+);?/g)].map(m=>[m[1],m[2].trim()]));
}
const light=block(':root'),dark={...light,...block('html[data-theme="dark"]')};
module.exports={ratio,light,dark};

test('the type scale has six sizes from 12 to 32 px, and spacing runs in 4 px steps',()=>{
  const sizes=['xs','sm','md','lg','xl','2xl'].map(k=>parseInt(light['t-'+k],10));
  assert.deepEqual(sizes,[12,14,16,20,24,32]);
  assert.ok(sizes.every(s=>s>=12),'12 px is the smallest text');
  for(let i=1;i<=8;i++)assert.equal(parseInt(light['s'+i],10)%4,0,'--s'+i);
  assert.equal(light.tap,'44px','the touch target is 44 px');
});

test('every text colour passes AA on each background, in both themes; strong lines and inputs pass 3:1',()=>{
  const TEXT=['text','muted','accent','success','warning','danger','info','streak',
    'tier-unrated','tier-bronze','tier-silver','tier-gold','tier-platinum','tier-diamond','tier-ruby','tier-master'];
  for(const [name,t] of [['light',light],['dark',dark]]){
    for(const bg of ['surface','bg','soft'])for(const k of TEXT){
      const r=ratio(t[k],t[bg]);
      assert.ok(r>=4.5,`${name}: --${k} ${t[k]} on --${bg} ${t[bg]} is ${r.toFixed(2)}:1`);
    }
    assert.ok(ratio(t['on-accent'],t.accent)>=4.5,name+': text on the accent');
    assert.ok(ratio(t.accent,t['accent-soft'])>=4.5,name+': accent on its soft fill');
    assert.ok(ratio(t.text,t['accent-soft'])>=4.5,name+': text on the accent fill');
    for(const bg of ['surface','bg'])assert.ok(ratio(t['line-strong'],t[bg])>=3,name+': --line-strong on --'+bg);
    /* the heatmap's darkest step stands out from its emptiest */
    assert.ok(ratio(t.h4,t.h0)>=3,name+': heatmap range');
  }
});

test('the measured failures are fixed: tier names, the NAVER button, the byline and the dark community rail',()=>{
  const arena=read('arena.js');
  assert.match(arena,/function arTier\(lv\) \{ return `<span class="artier" data-tier="\$\{tierKey\(lv\)\}"/,'the tier name carries its key, so the CSS gives it a readable colour');
  assert.doesNotMatch(arena,/<b style="color:\$\{TIER_COL/,'the rating number is never drawn in the tier colour');
  for(const tier of ['unrated','bronze','silver','gold','platinum','diamond','ruby','master'])
    assert.ok(css.includes(`.artier[data-tier="${tier}"]{--tier-c:var(--tier-${tier})}`),tier);
  assert.match(css,/\.oauth \.naver\{background:#fff;border-color:#03C75A;color:#1f1f1f\}/);
  assert.ok(ratio('#1f1f1f','#ffffff')>=4.5);
  /* the byline is back under the name (owner's request); the name also stays in the footer line */
  const index=read('index.html');
  assert.match(index,/<span class="mk-t">HaslaLab<em>BY MINGYUSONG<\/em><\/span>/);assert.match(index,/footL:"HaslaLab · MinGyuSong · HaslaEdu"/);
  assert.match(css,/\[data-site-route="community"\] \.cmrail\{background:var\(--cm-card\);color:var\(--cm-ink\)\}/);
  const league=read('league-view.js');
  assert.doesNotMatch(league,/color:var\(--lg\)/,'league badges keep the tier colour on the gem, not the words');
  assert.doesNotMatch(league,/background:#1c7ed6/,'the league button uses the accent');
  /* the practice frame shares the accent, the muted text and the streak colour */
  const practice=read('practice.css');
  for(const v of ['--muted:#566176','--accent:#5B42AE','--fire:#B93D0C'])assert.ok(practice.includes(v),v);
});

test('the shared pages use words or text marks, never emoji, as icons',()=>{
  /* emoji render in each platform's own colours and sizes and are read out by screen readers as their names */
  const index=read('index.html'),EMOJI=/\p{Emoji_Presentation}|⏱/gu;
  const found=[...index.matchAll(EMOJI)].map(m=>index.slice(0,m.index).split('\n').length+': '+m[0]);
  assert.deepEqual(found,[],'emoji in index.html');
});
