import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {createPracticeRouter} from './src/practice-progress.js';
import {usePriors} from './src/item-priors.js';
import {usePriorsForTest, internalOf, obsRating, obsTime, obsMove, OBS_SPAN, OBS_TIME_MIN} from './src/practice-obs.js';
import {listRating} from './src/practice-rating.js';
usePriors({v:'none',n:0,p:{}});

class H extends Error{constructor(status,code){super(code);this.status=status;this.code=code;}}
const bad=code=>{throw new H(400,code);};
function setup(){
  const db=new DatabaseSync(':memory:');
  const D1={async batch(s){const out=[];for(const x of s)out.push(await x.all());return out;},prepare(sql){let args=[];return{bind(...a){args=a;return this;},async first(){return db.prepare(sql).get(...args)||null;},async all(){const st=db.prepare(sql);return /^\s*(SELECT|PRAGMA)/i.test(sql)?{results:st.all(...args)}:(st.run(...args),{results:[]});},async run(){db.prepare(sql).run(...args);return {};}};}};
  let t=1_000_000;
  const route=createPracticeRouter({HttpError:H,bad,now:()=>t,needUser:u=>{if(!u)throw new H(401,'login_required');return u;},limit:async()=>{}});
  return {db,env:{DB:D1},route,tick:s=>{t+=s;}};
}

test('the list scale and the internal scale map back and forth',()=>{
  for(const r of [800,950,1300,1650,2000,2400,2850,3200,3400])assert.ok(Math.abs(listRating(internalOf(r))-r)<0.01,String(r));
});

test('a first answer moves the estimate the right way, within the span, and the time needs a few answers',()=>{
  const row={prior:2000,raw:internalOf(2000),n:0,t_n:0,t_log:0};
  assert.equal(obsRating(row),2000);
  const up=obsMove(row,internalOf(2000),0,1),down=obsMove(row,internalOf(2000),1,1);
  assert.ok(up.raw>row.raw&&down.raw<row.raw,'a miss makes it harder, a solve easier');
  assert.ok(Math.abs(obsMove({...row,raw:internalOf(2000)+OBS_SPAN},1000,0,1).raw-(internalOf(2000)+OBS_SPAN))<0.2,'never past the span');
  assert.equal(obsTime({t_n:OBS_TIME_MIN-1,t_log:0}),null);
  assert.equal(obsTime({t_n:3,t_log:3*Math.log(600)}),750);
});

test('past-paper answers: first answers only, field rating needed, prior from the published list, times reported',async()=>{
  usePriorsForTest(new Map([['ipho-2019-T1',2300],['bank:q_abc',1300]]));
  const {env,route,db}=setup(),me={id:7};
  /* five answers in the field first, so the learner's mechanics rating counts */
  await route('/api/practice/attempts','POST',{attempts:[1,2,3,4,5].map(i=>({item_id:'kr-'+i,mode:'exam',unit:'mechanics/*',step:5,result:'right'}))},me,env);
  const r=await route('/api/practice/attempts','POST',{attempts:[
    {item_id:'ipho-2019-T1',mode:'contest',unit:'mechanics/*',step:9,result:'missed',sec:3000},
    {item_id:'q_abc',mode:'bank',unit:'mechanics/*',step:3,result:'solved',sec:240},
    {item_id:'unknown-2000-T1',mode:'contest',unit:'mechanics/*',step:5,result:'solved',sec:60}]},me,env);
  assert.equal(r.recorded,3);
  const rows=Object.fromEntries(db.prepare('SELECT * FROM practice_item_obs').all().map(x=>[x.item_id,x]));
  assert.deepEqual(Object.keys(rows).sort(),['bank:q_abc','ipho-2019-T1'],'only problems with a published rating');
  assert.ok(rows['ipho-2019-T1'].raw>internalOf(2300),'a miss raises it');assert.equal(rows['ipho-2019-T1'].t_n,0,'no time from a miss');
  assert.ok(rows['bank:q_abc'].raw<internalOf(1300));assert.equal(rows['bank:q_abc'].t_n,1);
  /* the same learner again: nothing moves */
  const before=rows['ipho-2019-T1'].raw;
  await route('/api/practice/attempts','POST',{attempts:[{item_id:'ipho-2019-T1',mode:'contest',unit:'mechanics/*',step:9,result:'solved',sec:3000}]},me,env);
  assert.equal(db.prepare("SELECT raw FROM practice_item_obs WHERE item_id='ipho-2019-T1'").get().raw,before);
  /* a learner with no field history: the time counts, the rating does not move */
  await route('/api/practice/attempts','POST',{attempts:[{item_id:'q_abc',mode:'bank',unit:'mechanics/*',step:3,result:'solved',sec:300}]},{id:8},env);
  const q=db.prepare("SELECT * FROM practice_item_obs WHERE item_id='bank:q_abc'").get();
  assert.equal(q.users,1);assert.equal(q.t_n,2);
  await fails(route('/api/practice/attempts','POST',{attempts:[{item_id:'q_abc',mode:'bank',unit:'mechanics/*',step:3,result:'solved',sec:-4}]},me,env),'bad_attempt');
  const items=await route('/api/practice/items','GET',null,me,env);
  assert.ok(items.obs['ipho-2019-T1'][0]>=2300&&items.obs['ipho-2019-T1'][1]===0.5,'one self-marked miss: half an answer, a small move');assert.equal(items.obs['bank:q_abc'][2],null,'two timed answers are not enough');
  usePriorsForTest(null);
});
const fails=async(p,code)=>assert.rejects(p,e=>e.code===code);
