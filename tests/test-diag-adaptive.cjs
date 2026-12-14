const test=require('node:test'),assert=require('node:assert/strict');
const H=require('../practice-tools.js');
const run=(truth,base,seed)=>{let x=seed;const rnd=()=>(x=(x*16807)%2147483647)/2147483647;
  const d=H.diagInit(Object.keys(truth),base),order=[];
  while(!H.diagDone(d)){const a=H.diagNextArea(d);order.push(a);const ir=d.st[a].r;const p=1/(1+10**((ir-truth[a])/400));H.diagUpdate(d,a,ir,rnd()<p?1:0,[1000,2200]);}
  return{d,order};};
test('the least sure field goes next, and a new field starts from the measured ones',()=>{
  const d=H.diagInit(['mechanics','em','thermal'],1500);
  assert.equal(H.diagNextArea(d),'mechanics');
  H.diagUpdate(d,'mechanics',1500,1);
  assert.ok(d.st.mechanics.r>1500&&d.st.mechanics.rd<H.DIAG_RD0);
  assert.equal(d.st.em.r,d.st.mechanics.r);              // carried over
  assert.equal(H.diagNextArea(d),'em');                   // now the least sure
  assert.equal(H.diagNextArea(d,a=>a==='thermal'),'thermal');
});
test('it stops at the cap, or early once every field is sure, and lands near the truth',()=>{
  const {d}=run({mechanics:1800,em:1350},1500,7);
  assert.ok(d.total<=H.DIAG_MAX&&d.total>=H.DIAG_MIN);
  assert.ok(d.st.mechanics.r>d.st.em.r);
  const many=run({mechanics:1600,em:1500,thermal:1500,optics:1500,fluids:1500,quantum:1500},1500,3);
  assert.equal(many.d.total,H.DIAG_MAX);
  for(const v of Object.values(many.d.st))assert.ok(v.n<=H.DIAG_AREA_MAX&&v.n>=1);
});
test('scores are clamped and the bounds hold',()=>{
  const d=H.diagInit(['m'],1500);H.diagUpdate(d,'m',1500,5,[1400,1550]);assert.equal(d.st.m.r,1550);
  H.diagUpdate(d,'nope',1500,1);assert.equal(d.total,1);
});
