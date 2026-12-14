import fs from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {createRequire} from 'node:module';
import {createLearnerRouter, cleanLearner, COUNTRIES, GOAL_MIN, GOAL_MAX, GOAL_PICKS, DEFAULT_GOAL, isDailyGoal, LEARNER_SAVES_PER_DAY, readLearner, learnerDeletion, listLearnerCountries} from './src/learner-profile.js';

class H extends Error{constructor(status,code){super(code);this.status=status;this.code=code;}}
const bad=code=>{throw new H(400,code);};
function setup(){
  const db=new DatabaseSync(':memory:');
  const D1={async batch(s){const out=[];for(const x of s)out.push(await x.all());return out;},prepare(sql){let args=[];return{bind(...a){args=a;return this;},async first(){return db.prepare(sql).get(...args)||null;},async all(){return{results:db.prepare(sql).all(...args)};},async run(){const r=db.prepare(sql).run(...args);return{meta:{last_row_id:Number(r.lastInsertRowid)}};}};}};
  let t=1_800_000_000;const counts=new Map();
  const limit=async(env,key,max)=>{const n=(counts.get(key)||0)+1;counts.set(key,n);if(n>max)throw new H(429,'rate_limited');};
  const route=createLearnerRouter({HttpError:H,bad,now:()=>t,limit,needUser:u=>{if(!u)throw new H(401,'login_required');return u;}});
  const env={DB:D1};
  return {db,env,route:(p,m,b,me,req)=>route(p,m,b,me,req,env),tick:s=>{t+=s;}};
}
const me={id:7};

test('member country search selects only configured countries of non-deleted members', async()=>{
  const {db,env,route}=setup();
  db.exec("CREATE TABLE users(id INTEGER PRIMARY KEY,username TEXT,nickname TEXT,deleted INTEGER NOT NULL,email TEXT)");
  db.exec("INSERT INTO users VALUES(7,'reader','Reader',0,'private'),(8,'new','New',0,'private'),(9,'old','Old',1,'private')");
  await route('/api/me/learner','PUT',{country:'KR',daily_goal:10},me);
  const {users}=await listLearnerCountries(env);
  assert.deepEqual(users.map(({id,country})=>[id,country]),[[8,null],[7,'KR']]);
  assert.deepEqual(Object.keys(users[1]).sort(),['country','id','nickname','username']);
  assert.equal((await listLearnerCountries(env,{query:'Read',before:8})).users[0].id,7);
  assert.equal((await listLearnerCountries(env,{query:"%' OR 1=1"})).users.length,0);
});
const fails=async(p,code)=>assert.rejects(p,e=>e.code===code);

test('country is an ISO 3166-1 alpha-2 code from the list, the goal any whole number from 1 to 50',()=>{
  assert.equal(COUNTRIES.length,249);assert.equal(new Set(COUNTRIES).size,249);
  assert.deepEqual([GOAL_MIN,GOAL_MAX,DEFAULT_GOAL],[1,50,10]);assert.deepEqual([...GOAL_PICKS],[1,5,10,20,30]);
  assert.deepEqual(cleanLearner({country:'kr',daily_goal:15},bad),{country:'KR',daily_goal:15});
  for(const daily_goal of [1,2,7,10,23,49,50])assert.equal(cleanLearner({country:'US',daily_goal},bad).daily_goal,daily_goal,String(daily_goal));
  assert.equal(cleanLearner({country:'US',daily_goal:'12'},bad).daily_goal,12,'a form value as text');
  assert.ok(isDailyGoal(1)&&isDailyGoal(50)&&!isDailyGoal(0)&&!isDailyGoal(51)&&!isDailyGoal(2.5));
  for(const country of ['XX','KOR','','UK',null,42])assert.throws(()=>cleanLearner({country,daily_goal:10},bad),e=>e.code==='bad_country',String(country));
  for(const daily_goal of [0,-1,51,100,2.5,'ten','1e1',' 5',null,undefined,true,[10]])assert.throws(()=>cleanLearner({country:'US',daily_goal},bad),e=>e.code==='bad_daily_goal',String(daily_goal));
  assert.throws(()=>cleanLearner(null,bad),e=>e.code==='bad_learner');
});

/* the page's form exists only where the pages are (the preview branch); the server-only deploy skips this check */
test('the site\'s country list (learner-form.js) is the server\'s',{skip:!fs.existsSync(new URL('../learner-form.js',import.meta.url))},()=>{
  const require=createRequire(import.meta.url);
  const form=require('../learner-form.js');
  assert.deepEqual([...form.COUNTRIES],[...COUNTRIES]);
  assert.deepEqual([form.GOAL_MIN,form.GOAL_MAX,form.DEFAULT_GOAL,[...form.GOAL_PICKS]],[GOAL_MIN,GOAL_MAX,DEFAULT_GOAL,[...GOAL_PICKS]]);
  for(let g=-2;g<=53;g++)assert.equal(form.isDailyGoal(g),isDailyGoal(g),String(g));
});

test('read and save need an account; a PUT body is read from the request; saves are limited per day',async()=>{
  const {route,env}=setup();
  await fails(route('/api/me/learner','GET',{},null),'login_required');
  await fails(route('/api/me/learner','PUT',{},null),'login_required');
  assert.deepEqual(await route('/api/me/learner','GET',{},me),{country:null,daily_goal:null,updated_at:null,daily_prefs:null,purposes:null,role:null,school:null,school_public:false,ui_lang:null});
  const req=body=>({json:async()=>body});
  const saved=await route('/api/me/learner','PUT',{},me,req({country:'IN',daily_goal:20}));
  assert.equal(saved.country,'IN');assert.equal(saved.daily_goal,20);
  assert.equal((await route('/api/me/learner','GET',{},me)).country,'IN');
  await fails(route('/api/me/learner','PUT',{},me,req({country:'ZZ',daily_goal:20})),'bad_country');
  await route('/api/me/learner','PUT',{},me,req({country:'KR',daily_goal:5}));
  assert.deepEqual(await readLearner(env,7).then(({country,daily_goal})=>({country,daily_goal})),{country:'KR',daily_goal:5},'changing it in settings replaces the row');
  await route('/api/me/learner','PUT',{},me,req({country:'KR',daily_goal:37}));
  assert.equal((await readLearner(env,7)).daily_goal,37,'any number in the range is kept');
  await fails(route('/api/me/learner','PUT',{},me,req({country:'KR',daily_goal:51})),'bad_daily_goal');
  for(let i=3;i<LEARNER_SAVES_PER_DAY;i++)await route('/api/me/learner','PUT',{},me,req({country:'KR',daily_goal:10}));
  await fails(route('/api/me/learner','PUT',{},me,req({country:'KR',daily_goal:10})),'rate_limited');
  assert.equal(await route('/api/other','GET',{},me),undefined,'other paths pass through');
});

test('account deletion removes the row',async()=>{
  const {route,env}=setup();
  await route('/api/me/learner','PUT',{},me,{json:async()=>({country:'FR',daily_goal:10})});
  await learnerDeletion(env,7).run();
  assert.equal((await readLearner(env,7)).country,null);
});

test('the daily problems\' settings: own call, cleaned, kept with the profile, a country is not needed, older tables get the column',async()=>{
  const {route,env,db}=setup();
  db.exec('CREATE TABLE learner_profile (user_id INTEGER PRIMARY KEY,country TEXT,daily_goal INTEGER,updated_at INTEGER)');
  db.prepare("INSERT INTO learner_profile VALUES(7,'KR',12,5)").run();
  await fails(route('/api/me/learner/daily','PUT',{prefs:{}},null),'login_required');
  await fails(route('/api/me/learner/daily','GET',{},me),'method_not_allowed');
  await fails(route('/api/me/learner/daily','PUT',{prefs:'x'},me),'bad_daily_prefs');
  const r=await route('/api/me/learner/daily','POST',{prefs:{levels:['L1','L3','L9'],off:['track:fma','evil;drop'],units:['mechanics/energy'],unitsOff:['mechanics/energy','em/induction'],formats:['written','essay'],diff:'hard',review:73,time:99,lang:'mine',at:1}},me);
  assert.deepEqual(r.daily_prefs,{levels:['L1','L3'],off:['track:fma'],units:['mechanics/energy'],unitsOff:['em/induction'],formats:['written'],mix:null,diff:'hard',review:50,time:30,lang:'mine',at:1_800_000_000});
  const got=await route('/api/me/learner','GET',{},me);
  assert.equal(got.country,'KR');assert.equal(got.daily_goal,12,'the goal and country are untouched');assert.deepEqual(got.daily_prefs,r.daily_prefs);
  /* defaults for what is missing; a member with no row yet gets one with only the settings */
  const fresh=await route('/api/me/learner/daily','PUT',{},{id:9},{json:async()=>({prefs:{}})});
  assert.deepEqual(fresh.daily_prefs,{levels:[],off:[],units:[],unitsOff:[],formats:['mc','short','written'],mix:null,diff:'mid',review:20,time:0,lang:'any',at:1_800_000_000});
  assert.equal((await readLearner(env,9)).country,null);
});

test('purposes: several at once, only known ones, saved without a country or goal and read back with the profile',async()=>{
  const {env,route}=setup(),me={id:21};
  await fails(route('/api/me/learner/purposes','PUT',{purposes:['ap']},null),'login_required');
  await fails(route('/api/me/learner/purposes','GET',{},me),'method_not_allowed');
  await fails(route('/api/me/learner/purposes','PUT',{purposes:'ap'},me),'bad_purposes');
  const saved=await route('/api/me/learner/purposes','PUT',{purposes:['jee','student','ap','jee','spaceship','club']},me);
  assert.deepEqual(saved.purposes,['student','ap','jee'],'one role, then the goals in a fixed order');
  assert.deepEqual((await route('/api/me/learner/purposes','PUT',{purposes:['ap','prof','jee']},me)).purposes,['teacher','ap','jee'],'a teacher picks what they teach; professor is part of teacher');
  assert.deepEqual((await route('/api/me/learner/purposes','PUT',{purposes:['olympiad']},me)).purposes,['student','olympiad'],'an older list without a role is a student\'s');
  await route('/api/me/learner/purposes','PUT',{purposes:['student','ap','jee']},me);
  const back=await readLearner(env,21);assert.deepEqual(back.purposes,['student','ap','jee']);assert.equal(back.country,null);
  assert.deepEqual((await route('/api/me/learner/purposes','PUT',{purposes:[]},me)).purposes,[],'all may be cleared');
});

test('subjects ride with the purposes; the country has its own call and keeps the daily goal', async()=>{
  const {env,route}=setup(),me={id:31};
  assert.deepEqual((await route('/api/me/learner/purposes','PUT',{purposes:['math','olympiad','phys','student','alchemy']},me)).purposes,['student','olympiad','phys','math']);
  await fails(route('/api/me/learner/country','PUT',{country:'KR'},null),'login_required');
  await fails(route('/api/me/learner/country','GET',{},me),'method_not_allowed');
  await fails(route('/api/me/learner/country','PUT',{country:'XX'},me),'bad_country');
  assert.equal((await route('/api/me/learner/country','PUT',{country:'kr'},me)).country,'KR');
  await route('/api/me/learner','PUT',{country:'KR',daily_goal:20},me);
  await route('/api/me/learner/country','PUT',{country:'US'},me);
  const back=await readLearner(env,31);assert.equal(back.country,'US');assert.equal(back.daily_goal,20);assert.deepEqual(back.purposes,['student','olympiad','phys','math']);
});

test('role and school: optional, known roles only, school kept private unless shown, cleaned and capped', async()=>{
  const {route}=setup();
  await fails(route('/api/me/learner/identity','PUT',{role:'student'},null),'login_required');
  await fails(route('/api/me/learner/identity','PUT',{role:'king'},me),'bad_role');
  await fails(route('/api/me/learner/identity','PUT',{school:'x'.repeat(61)},me),'bad_school');
  assert.deepEqual(await route('/api/me/learner/identity','PUT',{role:'professor',school:'  KAIST <b> ',school_public:true},me),{role:'professor',school:'KAIST b',school_public:true});
  let r=await route('/api/me/learner','GET',{},me);assert.equal(r.role,'professor');assert.equal(r.school,'KAIST b');assert.equal(r.school_public,true);
  assert.deepEqual(await route('/api/me/learner/identity','PUT',{role:'',school:'',school_public:true},me),{role:null,school:null,school_public:false},'no school, nothing to show');
  r=await route('/api/me/learner','GET',{},me);assert.equal(r.role,null);assert.equal(r.school_public,false);
});

test('the reading language is kept with the account: one of the site languages, read back with the profile', async()=>{
  const {route}=setup();
  await fails(route('/api/me/learner/lang','PUT',{lang:'ko'},null),'login_required');
  for(const lang of ['', 'xx', 'KO-kr', 42])await fails(route('/api/me/learner/lang','PUT',{lang},me),'bad_lang');
  assert.equal((await route('/api/me/learner','GET',{},me)).ui_lang,null,'nothing chosen yet');
  assert.deepEqual(await route('/api/me/learner/lang','PUT',{lang:'JA'},me),{ui_lang:'ja'});
  assert.equal((await route('/api/me/learner','GET',{},me)).ui_lang,'ja');
  await route('/api/me/learner','PUT',{country:'KR',daily_goal:10},me);
  assert.equal((await route('/api/me/learner','GET',{},me)).ui_lang,'ja','the country and goal leave it alone');
});
