// Members-only textbooks in the problem bank: anonymous readers (and signed-in accounts the Worker does not mark as
// verified members) get none of their questions anywhere; verified members get them in search, the rated list,
// listings and by id, like any other textbook.
import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {createHash,webcrypto} from 'node:crypto';
import {problemBankRoute,problemBankIndexText,PROBLEM_BANK_SEARCH_SCHEMA} from './src/problem-bank.js';
import {BANK_REGISTRY_SCHEMA} from './src/problem-bank-model.js';

if(!globalThis.crypto)globalThis.crypto=webcrypto;
const sha=x=>createHash('sha256').update(x).digest('hex');
const sid=x=>'src_'+sha(x),qid=(s,n)=>'q_'+sha(s+'\0'+n);
const schema=readFileSync(new URL('../tools/problem-bank/schema.sql',import.meta.url),'utf8');
const solutionSchema=readFileSync(new URL('../tools/problem-bank/solutions-schema.sql',import.meta.url),'utf8');
class D1 {
  constructor(db){this.db=db;this.calls=[];}
  prepare(sql){const owner=this;return {bind(...args){const prepare=()=>{owner.calls.push({sql,args});return owner.db.prepare(sql);};return {
    async first(){return prepare().get(...args)??null;},async all(){return {results:prepare().all(...args)};},async run(){return prepare().run(...args);}
  };}};}
}
const MEMBER={id:7,role:'member',nickname:'m'};

function fixture(t,{visibilityTable=true}={}){
  const registry=new DatabaseSync(':memory:'),bank=new DatabaseSync(':memory:'),search=new DatabaseSync(':memory:');
  t.after(()=>{registry.close();bank.close();search.close();});
  bank.exec(schema);bank.exec(solutionSchema);search.exec(PROBLEM_BANK_SEARCH_SCHEMA);registry.exec(BANK_REGISTRY_SCHEMA);
  if(!visibilityTable)search.exec('DROP TABLE bank_source_visibility');
  registry.exec('CREATE TABLE bank_source_routes(source_id TEXT PRIMARY KEY,source_json TEXT,database_name TEXT); CREATE TABLE bank_solution_routes(solution_id TEXT PRIMARY KEY,question_id TEXT,database_name TEXT);');
  const env={BANK_REGISTRY:new D1(registry),BANK2:new D1(bank),BANK_SEARCH:new D1(search)};
  function source(name,{visibility}={}){
    const id=sid(name),metadata={id,title:name,subjects:['classical_mechanics'],source_language:'en',page_count:9,level:'undergraduate',catalogue:{kind:'book',discipline:'physics'},...(visibility?{visibility}:{})};
    bank.prepare('INSERT INTO book_sources(id,drive_id,revision,title,mime_type,sha256,page_count,subjects_json,level,source_language,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)').run(id,id,'v1',name,'application/pdf',sha(name),9,'["classical_mechanics"]','undergraduate','en','now','now');
    registry.prepare('INSERT INTO bank_source_routes VALUES(?,?,?)').run(id,JSON.stringify(metadata),'haslalab-problem-bank-02');
    if(visibility&&visibilityTable)search.prepare("INSERT INTO bank_source_visibility VALUES(?,'members','now')").run(id);
    return id;
  }
  function question(source,n,rating){
    const id=qid(source,n),text='A pendulum swings in a gravitational field. Find its period. '+n;
    bank.prepare('INSERT INTO bank_questions VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)').run(id,source,n,n,'Chapter 1','problem','["classical_mechanics"]','undergraduate','[]','pending',sha(id),'now','now');
    bank.prepare('INSERT INTO bank_question_context VALUES(?,?,?,?)').run(id,'en','{}','now');
    for(const [language,value] of [['en',text],['ko','중력장에서 흔들리는 진자의 주기를 구하여라. '+n]]){
      bank.prepare('INSERT INTO bank_question_versions VALUES(?,?,?,?,?,?,?,1,?,?)').run('v_'+sha(id+language),id,language,language==='en'?'original':'translation',value,sha(value),'pending','now','now');
      search.prepare('INSERT INTO bank_search_documents(question_id,source_id,language,text,search_text,text_sha256,subjects_json,locator,original_number,chapter,level,source_title,review_status,unresolved_source) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)').run(id,source,language,value,problemBankIndexText(value),sha(value),'["classical_mechanics"]',n,n,'Chapter 1','undergraduate','Book','pending',0);
    }
    search.prepare('INSERT INTO bank_question_facets VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)').run(id,source,'physics','["classical_mechanics"]',3,'reviewed','medium','[]','{}',sha(text),'claude-private-books-v1','{}','now',rating);
    search.prepare('INSERT INTO bank_question_catalogue VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)').run(id,source,'book',null,null,null,null,n,null,null,'physics',source+'/'+n,sha(text),sha('meta'),'now');
    return id;
  }
  const open=source('Public book'),closed=source('Members-only book',{visibility:'members'});
  const qs={open1:question(open,'1.1',1500),open2:question(open,'1.2',1550),closed1:question(closed,'2.1',1500),closed2:question(closed,'2.2',1600)};
  const call=async(path,{user=null,member=false,method='GET',body}={})=>{
    const url=new URL('https://bank.test/api/problem-bank'+path);
    return problemBankRoute(new Request(url,{method,...(body?{body:JSON.stringify(body),headers:{'Content-Type':'application/json'}}:{})}),env,url,{user,member,ocr:()=>assert.fail('no OCR')});
  };
  const read=async(path,options)=>{const response=await call(path,options);assert.equal(response.status,200,await response.clone().text());return response.json();};
  return {env,open,closed,qs,call,read,search};
}
const ids=out=>(out.items??[]).map(i=>i.id).sort();
const LIST='/search?lang=en&limit=20&collection=physics&kind=book&subject=classical_mechanics&rating_min=1400&rating_max=1700';

test('anonymous readers get no members-only question from search, the rated list or recommendations',async t=>{
  const f=fixture(t);
  assert.deepEqual(ids(await f.read('/search?lang=en&limit=20')),[f.qs.open1,f.qs.open2].sort());
  assert.deepEqual(ids(await f.read(LIST)),[f.qs.open1,f.qs.open2].sort(),'the rated list bookItems() reads');
  assert.deepEqual(ids(await f.read('/search?lang=en&limit=20&q='+encodeURIComponent('pendulum period'))),[f.qs.open1,f.qs.open2].sort());
  assert.deepEqual(ids(await f.read('/search?lang=en&limit=20&source='+f.closed)),[]);
  const rec=await f.read('/recommendations?lang=en&limit=10&rating=1550');
  assert.ok(rec.items.every(i=>i.source_id===f.open),'recommendations draw on public sources only');
  const identify=await f.read('/identify',{method:'POST',body:{text:'A pendulum swings in a gravitational field. Find its period.',lang:'en',limit:20}});
  assert.ok(identify.items.every(i=>i.source_id===f.open));
});

test('anonymous readers cannot open, list or count a members-only question or source',async t=>{
  const f=fixture(t);
  for(const path of ['/questions/'+f.qs.closed1+'?lang=en','/questions/'+f.qs.closed1+'/solutions?lang=en','/questions/'+f.qs.closed1+'/context?lang=en',
    '/questions/'+f.qs.closed1+'/recommendations?lang=en','/questions/'+f.qs.closed1+'/feedback','/sources/'+f.closed+'/contents?lang=en']){
    const response=await f.call(path);assert.equal(response.status,404,path);
    const text=await response.text();assert.ok(!text.includes('Members-only')&&!text.includes(f.qs.closed1.slice(2,20)),path);
  }
  const sources=await f.read('/sources');assert.deepEqual(sources.sources.map(s=>s.id),[f.open]);
  const scoped=await f.read('/sources?kind=book&collection=physics');assert.deepEqual(scoped.sources.map(s=>s.id),[f.open]);
  const status=await f.read('/status');assert.equal(status.questions,2);assert.equal(status.sources_registered,1);
  const scopedStatus=await f.read('/status?kind=book&collection=physics');assert.equal(scopedStatus.questions,2);
  // a signed-in account the Worker did not mark as a verified member is not a member
  assert.deepEqual(ids(await f.read(LIST,{user:{...MEMBER,pending:true}})),[f.qs.open1,f.qs.open2].sort());
  assert.equal((await f.call('/questions/'+f.qs.closed1+'?lang=en',{user:MEMBER})).status,404,'user alone does not admit; only the Worker\'s member flag does');
});

test('verified members get the members-only questions in search, the rated list and by id',async t=>{
  const f=fixture(t),as={user:MEMBER,member:true};
  assert.deepEqual(ids(await f.read('/search?lang=en&limit=20',as)),Object.values(f.qs).sort());
  const list=await f.read(LIST,as);
  assert.deepEqual(ids(list),Object.values(f.qs).sort());
  const closed=list.items.find(i=>i.id===f.qs.closed2);
  assert.equal(closed.visibility,'members');assert.equal(closed.rating,1600);assert.equal(closed.source_kind,'book');
  assert.equal(list.items.find(i=>i.id===f.qs.open1).visibility,'public');
  const one=await f.read('/questions/'+f.qs.closed1+'?lang=ko',as);
  assert.equal(one.question.id,f.qs.closed1);assert.equal(one.question.source.visibility,'members');assert.match(one.question.selected_version.text,/진자/);
  assert.equal((await f.read('/sources/'+f.closed+'/contents?lang=en',as)).question_count,2);
  assert.deepEqual((await f.read('/sources',as)).sources.map(s=>s.id).sort(),[f.open,f.closed].sort());
  assert.equal((await f.read('/status',as)).questions,4);
});

test('the registry decides even when the search database has no visibility rows',async t=>{
  const f=fixture(t,{visibilityTable:false});
  assert.deepEqual(ids(await f.read(LIST)),[f.qs.open1,f.qs.open2].sort(),'dropped after the search query by the registry source_json');
  assert.equal((await f.call('/questions/'+f.qs.closed2+'?lang=en')).status,404);
  assert.deepEqual(ids(await f.read(LIST,{user:MEMBER,member:true})),Object.values(f.qs).sort());
});
