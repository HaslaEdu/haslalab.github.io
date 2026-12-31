// Public digital statements; original PDFs/crops and paid OCR retain role gates.
// existing adapter; this module has no provider credentials or model implementation.
// The dedicated search database contains canonical statement drafts, not solutions.
import {BANK_CATALOGUE_SCHEMA,BANK_DISCIPLINES,BANK_SOURCE_KINDS,BANK_PAPER_TYPES,catalogueFields,safeBankCatalogue,sourceKind,encodeSourceCursor,decodeSourceCursor,naturalProblemKey} from './problem-bank-catalogue.js';
import {problemMatch,passageOf,pageClue,sameProblem} from './problem-match.js';
import {BANK_SUBJECTS,BANK_FACETS_SCHEMA,difficultyInfo,starsFromRubric,recommendProblems,BANK_METHOD,ratingFromStars,RATING_MIN,RATING_MAX} from './problem-bank-model.js';
import {BANK_SOURCE_ALIASES,BANK_SOURCE_MEMBERS,BANK_RETAINED_SOURCE_QUESTIONS,BANK_QUESTION_ALIASES,BANK_QUESTION_VARIANTS} from './problem-bank-source-aliases.js';
export const PROBLEM_BANK_SEARCH_SCHEMA = `
CREATE TABLE IF NOT EXISTS bank_search_documents(
 id INTEGER PRIMARY KEY,question_id TEXT NOT NULL,source_id TEXT NOT NULL,
 language TEXT NOT NULL CHECK(language IN ('en','ko')),text TEXT NOT NULL,
 search_text TEXT NOT NULL,text_sha256 TEXT NOT NULL,subjects_json TEXT NOT NULL CHECK(json_valid(subjects_json)),
 locator TEXT NOT NULL,original_number TEXT NOT NULL,chapter TEXT,level TEXT NOT NULL,source_title TEXT NOT NULL,
 review_status TEXT NOT NULL DEFAULT 'pending',unresolved_source INTEGER NOT NULL DEFAULT 0 CHECK(unresolved_source IN (0,1)),
 UNIQUE(question_id,language));
CREATE INDEX IF NOT EXISTS bank_search_source ON bank_search_documents(source_id,language,question_id);
CREATE VIRTUAL TABLE IF NOT EXISTS bank_search_fts USING fts5(search_text,content='bank_search_documents',content_rowid='id',tokenize='unicode61 remove_diacritics 2');
CREATE TRIGGER IF NOT EXISTS bank_search_ai AFTER INSERT ON bank_search_documents BEGIN
 INSERT INTO bank_search_fts(rowid,search_text) VALUES(new.id,new.search_text); END;
CREATE TRIGGER IF NOT EXISTS bank_search_ad AFTER DELETE ON bank_search_documents BEGIN
 INSERT INTO bank_search_fts(bank_search_fts,rowid,search_text) VALUES('delete',old.id,old.search_text); END;
CREATE TRIGGER IF NOT EXISTS bank_search_au AFTER UPDATE ON bank_search_documents BEGIN
 INSERT INTO bank_search_fts(bank_search_fts,rowid,search_text) VALUES('delete',old.id,old.search_text);
 INSERT INTO bank_search_fts(rowid,search_text) VALUES(new.id,new.search_text); END;
CREATE TABLE IF NOT EXISTS bank_source_visibility(source_id TEXT PRIMARY KEY,visibility TEXT NOT NULL CHECK(visibility IN ('members')),updated_at TEXT NOT NULL);
${BANK_FACETS_SCHEMA}
${BANK_CATALOGUE_SCHEMA}`;

const PREFIX = '/api/problem-bank';
const HEX = '[a-f0-9]{64}', QID = new RegExp('^q_' + HEX + '$'), SID = new RegExp('^src_' + HEX + '$');
const AID = new RegExp('^(?:a_|sa_)' + HEX + '$'), HASH = /^[a-f0-9]{64}$/;
const SUBJECTS = new Set(BANK_SUBJECTS);
const DATABASES = {'haslalab-problem-bank':'BANK_REGISTRY','haslalab-problem-bank-02':'BANK2','haslalab-problem-bank-03':'BANK3'};
const PRIVATE = {visibility:'public',publication_ready:false,independent_scientific_review:'pending'};
const REQUEST_CACHE=Symbol('bankRequestCache');
// Members-only sources (the private textbooks) carry visibility 'members' in their registry source_json, which is the
// authority, and a row in the search database's bank_source_visibility, which lets SQL drop them before pagination.
// Only a request the Worker marks as coming from a verified member (problem-bank/private-textbooks.mjs) sees them;
// every other request gets them neither in search, listings and counts nor by id (404, as if absent).
const MEMBER=Symbol('bankMember'),MEMBERS_ONLY='members';
const memberRequest=env=>env[MEMBER]===true;
const sourceVisibility=s=>s?.visibility===MEMBERS_ONLY?MEMBERS_ONLY:'public';
const routeVisible=(env,route)=>memberRequest(env)||sourceVisibility(parse(route?.source_json))!==MEMBERS_ONLY;
async function memberFilter(env,where,args,alias='d'){
  if(memberRequest(env)||!await optionalTable(env,'BANK_SEARCH','bank_source_visibility'))return;
  where.push(`NOT EXISTS(SELECT 1 FROM bank_source_visibility mv WHERE mv.source_id=${alias}.source_id)`);
}
const JSON_HEADERS = {'Content-Type':'application/json; charset=utf-8','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'};
const MAX_ASSET = 4 * 1024 * 1024, MAX_BODY = 20000, MAX_SCAN = 8 * 1024 * 1024;
const CONTEXT_DEPTH = 2, CONTEXT_NODES = 8;
const CONTEXT_RELATION = /^[a-z][a-z0-9_]{0,79}$/;
const STOP = new Set('a an the of to in on for is are be and or not with from by as at this that it its find show calculate determine derive using use let given left right frac dfrac sqrt mathrm mathbf text begin end tag cdot times quad qquad'.split(' '));
const canonicalSource=id=>BANK_SOURCE_ALIASES[id]??id;
const sourceMembers=id=>BANK_SOURCE_MEMBERS[canonicalSource(id)]??[canonicalSource(id)];
function visibleQuestionFilter(where,args,alias='d'){
  for(const [source,retained]of Object.entries(BANK_RETAINED_SOURCE_QUESTIONS)){
    where.push(`(${alias}.source_id!=?${retained.length?` OR ${alias}.question_id IN (${retained.map(()=>'?').join(',')})`:''})`);args.push(source,...retained);
  }
}
function sourceSelection(where,args,source,alias='d',members=sourceMembers(source)){where.push(`${alias}.source_id IN (${members.map(()=>'?').join(',')})`);args.push(...members);}
function variantInfo(id,lang){const variant=BANK_QUESTION_VARIANTS[id];return variant?{edition_label:variant.edition_label[lang]??variant.edition_label.en,edition_original_number:variant.edition_original_number,variant_kind:variant.variant_kind}:{};}
const sqlLiteral=value=>"'"+String(value).replaceAll("'","''")+"'";
const SOURCE_ORDER_SQL=Object.entries(BANK_SOURCE_ALIASES).reduce((fallback,[alias,canonical])=>`CASE WHEN d.source_id=${sqlLiteral(alias)} AND substr(c.sort_key,1,${alias.length+1})=${sqlLiteral(alias+'/')} THEN ${sqlLiteral(canonical+'/')}||substr(c.sort_key,${alias.length+2}) ELSE ${fallback} END`,'COALESCE(c.sort_key,d.question_id)');
const GREEK = {'α':'alpha','β':'beta','γ':'gamma','δ':'delta','ε':'epsilon','θ':'theta','λ':'lambda','μ':'mu','ν':'nu','π':'pi','ρ':'rho','σ':'sigma','τ':'tau','φ':'phi','χ':'chi','ψ':'psi','ω':'omega','Δ':'delta','Γ':'gamma','Ω':'omega','Σ':'sigma','Φ':'phi','Ψ':'psi'};
class BankError extends Error { constructor(status, code) { super(code); this.status=status; this.code=code; } }
const fail = (status, code) => { throw new BankError(status, code); };
const json = (body,status=200) => new Response(JSON.stringify(body),{status,headers:JSON_HEADERS});
const parse = (value,fallback={}) => { try { return typeof value==='string'?JSON.parse(value):value??fallback; } catch { return fallback; } };
const array = value => { const x=parse(value,[]); return Array.isArray(x)?x:[]; };
/* D1 now and then drops a read when several searches arrive at once (network lost, overloaded, reset). A read may be
   asked again, so it is, twice, after a short pause; the reason goes to the Worker's own log, never to the reader. */
const TRANSIENT=/network connection lost|overloaded|timeout|timed out|storage caused object to be reset|reset because|internal error|too many requests|cannot resolve d1|please retry/i;
async function again(read){
  for(let turn=0;;turn++)try{return await read();}catch(e){
    if(turn>=2||!TRANSIENT.test(String(e?.message??e)))throw e;
    await new Promise(ok=>setTimeout(ok,120*(turn+1)+Math.random()*120));
  }
}
const rows = async (db,sql,args=[]) => (await again(()=>db.prepare(sql).bind(...args).all())).results ?? [];
const first = async (db,sql,args=[]) => /^\s*(?:SELECT|WITH)\b/i.test(sql)?again(()=>db.prepare(sql).bind(...args).first()):db.prepare(sql).bind(...args).first();
const binding = (env,key) => env[key]?.prepare ? env[key] : fail(503,'problem_bank_unavailable');
const routeDb = (env,name) => DATABASES[name] ? binding(env,DATABASES[name]) : fail(503,'problem_bank_route_unavailable');
const validId = (id,pattern,code='invalid_id') => pattern.test(id??'') ? id : fail(400,code);
const digest = async value => [...new Uint8Array(await crypto.subtle.digest('SHA-256',typeof value==='string'?new TextEncoder().encode(value):value))].map(x=>x.toString(16).padStart(2,'0')).join('');
async function optionalTable(env,key,table){
  // Discover schema once per binding and request. Do not retain schema across
  // requests: additive imports and a removed classification table must be seen
  // immediately, including by fail-closed scoped reads.
  const names=await requestMemo(env,'schema:'+key,async()=>new Set((await rows(binding(env,key),"SELECT name FROM sqlite_master WHERE type='table'")).map(row=>row.name)));
  return names.has(table);
}
function requestMemo(env,key,read){const cache=env[REQUEST_CACHE];if(!cache)return read();if(!cache.has(key)){const pending=Promise.resolve().then(read);pending.catch(()=>{});cache.set(key,pending);}return cache.get(key);}
async function presentationJoin(env){return await optionalTable(env,'BANK_REGISTRY','bank_source_presentations')?' LEFT JOIN bank_source_presentations p ON p.source_id=r.source_id ':'';}
const presentationFields=join=>join?',p.display_title,p.title_en AS published_title_en,p.title_ko AS published_title_ko,p.primary_author,p.edition_label,p.collection AS library_collection':'';
async function facet(env,id){return requestMemo(env,'facet:'+id,async()=>await optionalTable(env,'BANK_SEARCH','bank_question_facets')?await first(binding(env,'BANK_SEARCH'),'SELECT * FROM bank_question_facets WHERE question_id=?',[id]):null);}
function facetInfo(row,fallbackCollection='physics'){
  const difficulty=difficultyInfo(row);
  return {stars:difficulty?.stars??null,rating:difficulty?.rating??null,difficulty,collection:row?.collection||fallbackCollection,...(row?.subjects_json?{subjects:array(row.subjects_json).filter(x=>SUBJECTS.has(x))}:{})};
}
async function scopedAssets(env,data,user,questionId){
  if(!data.length)return [];
  const admitted=[];
  if(await optionalTable(env,'BANK_REGISTRY','bank_asset_display_policy'))for(let start=0;start<data.length;start+=80){const batch=data.slice(start,start+80);admitted.push(...await rows(binding(env,'BANK_REGISTRY'),`SELECT asset_id,question_id,sha256,placement,review_status FROM bank_asset_display_policy WHERE asset_id IN (${batch.map(()=>'?').join(',')})`,batch.map(a=>a.id)));}
  const policies=new Map(admitted.filter(a=>a.question_id===questionId).map(a=>[a.asset_id,a]));
  if(user?.role==='admin')return data.map(a=>{const p=policies.get(a.id);return {...assetInfo(a),placement:p?.sha256===a.sha256&&p.placement==='inline'?'inline':p?.placement==='blocked'?'source_only':'reference',figure_review_status:p?.review_status||'pending'};});
  return data.filter(a=>{const p=policies.get(a.id);return a.role==='figure'&&p?.sha256===a.sha256&&['inline','reference'].includes(p.placement);}).map(a=>({...assetInfo(a),placement:policies.get(a.id).placement,figure_review_status:policies.get(a.id).review_status}));
}
async function figureVariants(env,questionId){
  if(!await optionalTable(env,'BANK_REGISTRY','bank_figure_variants'))return [];
  const data=await rows(binding(env,'BANK_REGISTRY'),"SELECT id,parent_asset_id,mime_type,sha256,width,height,spans_json,json_extract(proof_json,'$.figure_label') AS figure_label,json_extract(proof_json,'$.partial_source_figure') AS partial_source_figure,json_extract(proof_json,'$.monochrome') AS monochrome FROM bank_figure_variants WHERE question_id=? AND verified_givens_only=1 ORDER BY id LIMIT 100",[questionId]);
  return data.filter(a=>/^f_[a-f0-9]{64}$/.test(a.id)&&HASH.test(a.sha256)).map(a=>({id:a.id,parent_asset_id:a.parent_asset_id,mime_type:a.mime_type,sha256:a.sha256,width:a.width,height:a.height,spans:array(a.spans_json),figure_label:safeString(a.figure_label,240),partial_source_figure:a.partial_source_figure===1,monochrome:a.monochrome===1,role:'figure',placement:'inline',figure_review_status:'source_verified',url:PREFIX+'/figures/'+a.id}));
}

function baseText(text) {
  return String(text).normalize('NFKC').replaceAll('−','-').replace(/[αβγδεθλμνπρστφχψωΔΓΩΣΦΨ]/g,c=>' '+GREEK[c]+' ').toLowerCase();
}
function numbers(text) {
  return [...new Set((baseText(text).match(/[+-]?(?:\d+\.\d+|\d+)(?:e[+-]?\d+)?/g)??[]).map(x=> {
    const m=x.match(/^([+-]?)(\d+)(?:\.(\d+))?(?:e([+-]?\d+))?$/);
    let digits=(m[2]+(m[3]??'')).replace(/^0+/,''),power=BigInt(m[4]??0)-BigInt((m[3]??'').length);
    if(!digits)return '0';
    while(digits.endsWith('0')){digits=digits.slice(0,-1);power++;}
    return (m[1]==='-'?'-':'')+digits+'e'+power;
  }))].slice(0,80);
}
const numberToken = n => 'zznum'+n.replaceAll('-','m').replaceAll('+','p').replaceAll('.','d');
function words(text) {
  const withoutNumbers=baseText(text).replace(/[+-]?(?:\d+\.\d+|\d+)(?:e[+-]?\d+)?/g,' ');
  return (withoutNumbers.match(/[\p{L}\p{N}]+/gu)??[]).filter(x=>!STOP.has(x)&&x.length<=80);
}
// Share this exact helper with the importer so numeric factors and Greek symbols match.
export function problemBankIndexText(text) { return [...words(text),...numbers(text).map(numberToken)].join(' '); }
/* A searched text, as a photo or a typed question gives it, is not a bank statement: it opens with the book's own
   number ("문제 4.37", "Problem 2.40"), it cites figures ("그림 2.45"), its Korean words carry particles ("전위를",
   "중심에") and a Korean textbook's translation picks other words than the bank's (전위/퍼텐셜, 공/구). Measured on
   members' photos of Griffiths, the bank's own 4.37 was the first full-text hit, yet the old score (numbers ×12,
   every word alike) put English problems that merely held the value 4.37 above it. So the query's number is read
   apart as a label, figure numbers are dropped, particles are cut, common textbook synonyms are added, and words
   count by how telling they are. */
const KO_PARTICLE=/(?:에서의|에서는|에서도|으로서|으로는|으로|에서|에게|에는|에도|까지|부터|이다|이며|이고|이고|하고|와의|과의|에의|의|을|를|이|가|은|는|에|와|과|도|로|만|인|적)$/;
const KO_SKIP=new Set('의 가 이 을 를 은 는 에 와 과 도 로 만 인 꼭 늘 난 문제 그림 예제 연습 구하라 구하여라 구하시오 구하세요 구하라 보여라 보이시오 있다 있는 있을 한다 하라 하여라 이 그 저 것 수 때 다음 같이 같은 위 아래 및 또는'.split(' '));
const KO_SYN={전위:['퍼텐셜'],퍼텐셜:['전위'],공:['구'],구:['공'],유전상수:['유전율','유전'],유전율:['유전상수'],전기장:['장'],자기장:['자장'],자장:['자기장'],알짜:['합'],용수철:['스프링'],스프링:['용수철'],도르래:['활차'],가속도:['가속'],운동량:['모멘텀'],일률:['출력'],마찰력:['마찰'],장력:['줄의']};
const QUERY_LABEL=/^\s*(?:\[|\()?\s*(?:문제|예제|연습\s*문제|problem|prob\.?|exercise|ex\.?|question|q)?\s*(\d{1,3}(?:[.\-–]\d{1,3}){0,2})\s*(?:\]|\))?[.:)]?(?:\s+|$)/i;
const FIGURE_REF=/(?:그림|fig(?:ure)?\.?|표|table|예제|example|식|eq(?:uation)?\.?)\s*\(?\s*\d{1,3}(?:[.\-–]\d{1,3}){0,2}\)?/gi;
const labelKey=v=>String(v??'').normalize('NFKC').replace(/[–-]/g,'.').replace(/[^\d.]/g,'').replace(/^\.+|\.+$/g,'');
function queryLabel(text){const m=String(text).normalize('NFKC').match(QUERY_LABEL);return m?labelKey(m[1]):'';}
/* a two-letter word loses only a particle that cannot end a noun (높이, 효과, 회로, 증가 stay whole) */
function koStem(w){if(!/[가-힣]/.test(w))return w;let x=w;for(let i=0;i<2&&x.length>2&&KO_PARTICLE.test(x);i++)x=x.replace(KO_PARTICLE,'');if(x.length===2&&/[을를은는에의]$/.test(x))x=x.slice(0,1);return x;}
/* how much a query word says: one Latin letter (a variable) or a Korean particle little, a long word much */
const wordWeight=w=>/[가-힣]/.test(w)?(w.length>=2?1:0.35):/^\d/.test(w)?0.5:w.length>=4?1:w.length===3?0.7:0.2;
function features(text,label='') {
  const raw=String(text),lab=labelKey(label)||queryLabel(raw);
  const body=raw.normalize('NFKC').replace(QUERY_LABEL,' ').replace(FIGURE_REF,' ');
  const numeric=numbers(body);
  const ws=[];for(const w of words(body)){const st=koStem(w);if(KO_SKIP.has(st)||KO_SKIP.has(w))continue;ws.push(st);for(const y of KO_SYN[st]??[])ws.push(y);}
  const uniq=[...new Set(ws)];
  /* the full-text query keeps the telling words first: Korean and longer words before single letters */
  const ranked=[...uniq].sort((a,b)=>wordWeight(b)-wordWeight(a));
  const terms=[...new Set([...(lab?numbers(lab).slice(0,1).map(numberToken):[]),...numeric.slice(0,6).map(numberToken),...ranked])].slice(0,28);
  return {numeric,words:uniq.slice(0,80),terms,label:lab};
}
const hangulPrefix = term => /[가-힣]{2}/.test(term);
function ftsQuery(text,label='') { return features(text,label).terms.map(x=>'"'+x.replaceAll('"','""')+'"'+(hangulPrefix(x)?'*':'')).join(' OR '); }
function integer(value,fallback,max) {
  if(value==null||value==='') return fallback;
  if(!/^\d{1,6}$/.test(String(value))) fail(400,'invalid_pagination');
  const n=Number(value); if(n>max||n<0) fail(400,'invalid_pagination'); return n;
}
function options(params) {
  const lang=params.get('lang')??'ko'; if(!['ko','en'].includes(lang)) fail(400,'invalid_language');
  const rawSource=params.get('source')||null; if(rawSource) validId(rawSource,SID,'invalid_source');const source=rawSource?canonicalSource(rawSource):null;
  const subject=params.get('subject')||null; if(subject&&!SUBJECTS.has(subject)) fail(400,'invalid_subject');
  const limit=integer(params.get('limit'),20,30); if(!limit) fail(400,'invalid_pagination');
  const collection=params.get('collection')||null;if(collection&&!BANK_DISCIPLINES.includes(collection))fail(400,'invalid_collection');
  const stars=params.get('stars')?integer(params.get('stars'),null,5):null;if(stars===0)fail(400,'invalid_stars');
  // Ranges may run past the scale's top rating (3500) so an open-ended band like 2000+ can be written as 2000-3600.
  const ratingMin=params.get('rating_min')?integer(params.get('rating_min'),null,3600):null,ratingMax=params.get('rating_max')?integer(params.get('rating_max'),null,3600):null;
  if(ratingMin!==null&&ratingMax!==null&&ratingMin>ratingMax)fail(400,'invalid_rating_range');
  const rating=params.get('rating')?integer(params.get('rating'),null,RATING_MAX):null;if(rating!==null&&rating<RATING_MIN)fail(400,'invalid_rating');
  const sort=params.get('sort')||'canonical';if(!['canonical','source'].includes(sort))fail(400,'invalid_sort');
  const cursor=params.get('cursor')||null;let sourceCursor=null;if(cursor){if(sort==='source'){try{sourceCursor=decodeSourceCursor(cursor);}catch{fail(400,'invalid_cursor');}}else validId(cursor,QID,'invalid_cursor');}
  const kind=params.get('kind')||null;if(kind&&!BANK_SOURCE_KINDS.includes(kind))fail(400,'invalid_source_kind');
  const competition=params.get('competition')||null;if(competition&&!/^[a-z][a-z0-9_-]{1,49}$/.test(competition))fail(400,'invalid_competition');
  const year=params.has('year')?integer(params.get('year'),null,2199):null;if(year!==null&&year<1800)fail(400,'invalid_year');
  const type=params.get('type')||null;if(type&&!BANK_PAPER_TYPES.includes(type))fail(400,'invalid_problem_type');
  const chapter=params.has('chapter')?params.get('chapter'):null;
  if(chapter!==null&&(!source||chapter.length>240||/[\u0000-\u001f]/.test(chapter)))fail(400,'invalid_chapter');
  const summary=params.get('summary')??'0';if(!['0','1'].includes(summary))fail(400,'invalid_summary');
  return {lang,source,subject,collection,stars,ratingMin,ratingMax,rating,cursor,sourceCursor,sort,kind,competition,year,type,chapter,summary:summary==='1',limit,offset:integer(params.get('offset'),0,300)};
}
const hasArchiveScope=opts=>!!(opts?.kind||opts?.collection);
// Keep archive membership identical to search membership. Source presentation
// labels alone cannot classify a question from a source with mixed subjects.
async function archiveScopeFilter(env,opts) {
  const [facets,catalogue]=await Promise.all([optionalTable(env,'BANK_SEARCH','bank_question_facets'),optionalTable(env,'BANK_SEARCH','bank_question_catalogue')]);
  if(opts.kind&&!catalogue)fail(503,'problem_bank_catalogue_unavailable');
  if(opts.collection&&!facets)fail(503,'problem_bank_classification_unavailable');
  const join=(facets?' LEFT JOIN bank_question_facets f ON f.question_id=d.question_id ':'')+(catalogue?' LEFT JOIN bank_question_catalogue c ON c.question_id=d.question_id AND c.source_id=d.source_id ':'');
  const where=[],args=[];
  if(opts.kind){where.push('c.source_kind=?');args.push(opts.kind);}
  if(opts.collection){where.push(catalogue?'COALESCE(c.discipline,f.collection)=?':'f.collection=?');args.push(opts.collection);}
  return {join,where,args};
}
async function archiveSourceCounts(env,opts,registered=null) {
  const {join,where,args}=await archiveScopeFilter(env,opts);
  visibleQuestionFilter(where,args);await memberFilter(env,where,args);
  const counts=await rows(binding(env,'BANK_SEARCH'),`SELECT d.source_id,count(DISTINCT d.question_id) AS question_count,count(*) AS language_bodies,count(DISTINCT CASE WHEN d.unresolved_source=1 THEN d.question_id END) AS unresolved_questions FROM bank_search_documents d ${join} WHERE ${where.join(' AND ')} GROUP BY d.source_id ORDER BY d.source_id LIMIT 20001`,args);
  // Admission comes from the registry, never a retained or unrouted shard copy.
  const routes=await(registered??rows(binding(env,'BANK_REGISTRY'),'SELECT source_id,database_name,source_json FROM bank_source_routes ORDER BY source_id LIMIT 20001'));
  if(counts.length>20000||routes.length>20000)fail(503,'problem_bank_sources_unavailable');
  const admitted=new Set(routes.filter(r=>SID.test(r.source_id??'')&&DATABASES[r.database_name]&&routeVisible(env,r)).map(r=>r.source_id));
  const grouped=new Map();
  for(const row of counts){const id=canonicalSource(row.source_id);if(!admitted.has(row.source_id)||!admitted.has(id))continue;const total=grouped.get(id)??{source_id:id,question_count:0,language_bodies:0,unresolved_questions:0};for(const key of ['question_count','language_bodies','unresolved_questions'])total[key]+=row[key];grouped.set(id,total);}
  return [...grouped.values()].sort((a,b)=>a.source_id.localeCompare(b.source_id));
}
async function archiveSources(env,opts,after,limit) {
  // The registry metadata also supplies admission. Fetch it once rather than
  // reading every route ID and then fetching the same routes a second time.
  const registeredRead=requestMemo(env,'archive-source-metadata',async()=>{const join=await presentationJoin(env);return rows(binding(env,'BANK_REGISTRY'),`SELECT r.source_id,r.source_json,r.database_name${presentationFields(join)} FROM bank_source_routes r ${join} ORDER BY r.source_id LIMIT 20001`);});
  const counts=await archiveSourceCounts(env,opts,registeredRead),registered=await registeredRead,page=counts.filter(r=>!after||r.source_id>after).slice(0,limit+1),has_more=page.length>limit;
  const selected=page.slice(0,limit),metadata=new Map(registered.map(row=>[row.source_id,row]));
  const sources=selected.map(count=>{const route=metadata.get(count.source_id);if(!route||!DATABASES[route.database_name])fail(503,'problem_bank_integrity_error');return {...sourceInfo(route),question_count:count.question_count,language_bodies:count.language_bodies};});
  return {sources,has_more,next_cursor:has_more?selected.at(-1).source_id:null,...PRIVATE};
}
async function sourceContents(env,id,opts){
  validId(id,SID,'invalid_source');
  id=canonicalSource(id);
  if(opts.source&&opts.source!==id)fail(400,'source_scope_mismatch');
  const [{route},{join,where,args}]=await Promise.all([sourceRoute(env,id),archiveScopeFilter(env,opts)]);
  const members=await requestMemo(env,'source-members:'+id,async()=>[id]);
  sourceSelection(where,args,id,'d',members);visibleQuestionFilter(where,args);await memberFilter(env,where,args);where.push('d.language=?');args.push(opts.lang);
  const groups=await rows(binding(env,'BANK_SEARCH'),`SELECT COALESCE(d.chapter,'') AS chapter,count(DISTINCT d.question_id) AS question_count FROM bank_search_documents d ${join} WHERE ${where.join(' AND ')} GROUP BY COALESCE(d.chapter,'') LIMIT 2001`,args);
  if(groups.length>2000)fail(503,'problem_bank_contents_unavailable');
  if(!groups.length)fail(404,'source_not_found');
  const chapters=groups.map(row=>({chapter:safeString(row.chapter,240),question_count:row.question_count})).filter(row=>row.chapter!==null).sort((a,b)=>naturalProblemKey(a.chapter).localeCompare(naturalProblemKey(b.chapter),'en'));
  return {source_id:id,source:sourceInfo(route),chapters:chapters.map(row=>({...row,title:row.chapter||(opts.lang==='ko'?'미분류':'Uncategorized')})),question_count:chapters.reduce((n,row)=>n+row.question_count,0),...PRIVATE};
}
function safeString(value,max=2000) {
  if(typeof value!=='string'||value.length>max||/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(value)) return null;
  // Metadata is a strict allowlist; notes with private paths, origins or secrets are omitted.
  if(/(?:[a-z]:[\\/]|\\\\|file:\/\/|\/(?:Users|home|tmp|mnt|root|workspace|var|opt|etc|data|srv)\/|https?:\/\/|(?:api[_ -]?key|bearer\s|sk-proj-|token\s*[:=]))/i.test(value)) return null;
  return value;
}
function safeContext(raw) {
  const input=parse(raw),out={};
  for(const key of ['unresolved_source','source_image_checked','reference_context_digitized']) if(typeof input[key]==='boolean') out[key]=input[key];
  for(const key of ['source_author','institution','course','term','instructor','source_coverage','source_role','generated_by','authorship','source_contributor']) {
    const v=safeString(input[key]); if(v!==null) out[key]=v;
  }
  for(const key of ['topics','review_notes','scientific_review_notes','answered_subparts','missing_subparts','coverage_notes','adaptation_changes']) {
    if(Array.isArray(input[key])) out[key]=input[key].slice(0,30).map(v=>safeString(v)).filter(v=>v!==null);
    else { const v=safeString(input[key]); if(v!==null) out[key]=v; }
  }
  return out;
}
function sourceInfo(route) {
  const s=parse(route.source_json); const id=route.source_id,c=safeBankCatalogue(s.catalogue);
  return {id,...(BANK_SOURCE_MEMBERS[id]?{aliases:BANK_SOURCE_MEMBERS[id].filter(member=>member!==id)}:{}),kind:sourceKind(s),...catalogueFields(c,{kind:sourceKind(s)}),title:safeString(route.display_title)??safeString(s.title)??'Source',published_title_en:safeString(route.published_title_en),published_title_ko:safeString(route.published_title_ko),primary_author:safeString(route.primary_author),edition_label:safeString(route.edition_label),collection:c.discipline||route.library_collection||'physics',page_count:s.page_count,subjects:array(s.subjects??s.subjects_json).filter(x=>SUBJECTS.has(x)),level:s.level,
    source_language:s.source_language,expected_question_count:s.expected_question_count??null,extraction_complete:s.extraction_complete===true,
    license_identifier:safeString(s.origin?.license_identifier,240),...PRIVATE,visibility:sourceVisibility(s)};
}
function questionCatalogue(q,route){
 const source=parse(route.source_json),parent=safeBankCatalogue(source.catalogue),child=safeBankCatalogue(parse(q.context_json).catalogue);
 return catalogueFields({discipline:sourceInfo(route).collection,...parent,...child},{kind:sourceKind(source)});
}
async function sourceRoute(env,sourceId) {
  return requestMemo(env,'source:'+sourceId,async()=>{
    const join=await presentationJoin(env);
    const members=sourceMembers(sourceId),selected=members.length>1?await rows(binding(env,'BANK_REGISTRY'),`SELECT r.source_id,r.source_json,r.database_name${presentationFields(join)} FROM bank_source_routes r ${join} WHERE r.source_id IN (${members.map(()=>'?').join(',')})`,members):[await first(binding(env,'BANK_REGISTRY'),`SELECT r.source_id,r.source_json,r.database_name${presentationFields(join)} FROM bank_source_routes r ${join} WHERE r.source_id=?`,[sourceId])].filter(Boolean);
    const route=selected.find(row=>row.source_id===sourceId);
    // A members-only source is absent for everyone else: the same 404 as an unknown source.
    if(!route||!routeVisible(env,route)) fail(404,'source_not_found');
    const admitted=selected.filter(row=>DATABASES[row.database_name]&&routeVisible(env,row));
    env[REQUEST_CACHE]?.set('source-members:'+canonicalSource(sourceId),Promise.resolve(admitted.map(row=>row.source_id)));
    for(const row of admitted)env[REQUEST_CACHE]?.set('metadata-row:'+row.source_id,Promise.resolve(row));
    return {route,db:routeDb(env,route.database_name)};
  });
}
async function locateQuestion(env,id,scope=null) {
  validId(id,QID);
  return requestMemo(env,'question:'+id+':'+JSON.stringify([scope?.kind??null,scope?.collection??null]),async()=>{
    let matches;
    if(hasArchiveScope(scope)){
      const {join,where,args}=await archiveScopeFilter(env,scope),facets=await optionalTable(env,'BANK_SEARCH','bank_question_facets');
      // Locate, admit and load the facet in one search-database read. Group by
      // source before admission so conflicting derived source rows still fail
      // integrity validation instead of being hidden by a scope filter.
      const fields=facets?',MAX(f.stars) AS stars,MAX(f.rating) AS rating,MAX(f.difficulty_status) AS difficulty_status,MAX(f.confidence) AS confidence,MAX(f.reason_codes_json) AS reason_codes_json,MAX(f.collection) AS collection,MAX(f.subjects_json) AS subjects_json':'';
      matches=await rows(binding(env,'BANK_SEARCH'),`SELECT d.source_id,MAX(CASE WHEN ${where.join(' AND ')} THEN 1 ELSE 0 END) AS archive_admitted${fields} FROM bank_search_documents d ${join} WHERE d.question_id=? GROUP BY d.source_id LIMIT 2`,[...args,id]);
      if(matches.length===1){if(!matches[0].archive_admitted)fail(404,'question_not_found');if(facets)env[REQUEST_CACHE]?.set('facet:'+id,Promise.resolve(matches[0]));}
    }else matches=await rows(binding(env,'BANK_SEARCH'),'SELECT DISTINCT source_id FROM bank_search_documents WHERE question_id=? LIMIT 2',[id]);
    if(!matches.length) fail(404,'question_not_found');
    if(matches.length!==1||!SID.test(matches[0].source_id)) fail(503,'problem_bank_integrity_error');
    const {route,db}=await sourceRoute(env,matches[0].source_id);
    const q=await first(db,`SELECT q.*,c.source_language,c.context_json FROM bank_questions q LEFT JOIN bank_question_context c ON c.question_id=q.id WHERE q.id=? AND q.source_id=?`,[id,route.source_id]);
    if(!q) fail(404,'question_not_found');
    if(q.id!=='q_'+await digest(q.source_id+'\0'+q.locator)) fail(503,'problem_bank_integrity_error');
    return {q,route,db};
  });
}
async function versions(db,table,key,id) {
  const tableName=table==='solution'?'bank_solution_versions':'bank_question_versions';
  const keyName=key==='solution'?'solution_id':'question_id';
  const data=await rows(db,`SELECT id,language,role,text,text_sha256,review_status FROM ${tableName} WHERE ${keyName}=? AND active=1 ORDER BY language,id LIMIT 8`,[id]);
  const seen=new Set();
  for(const v of data) {
    if(seen.has(v.language)||typeof v.text!=='string'||v.text.length>200000||!v.text.length||!HASH.test(v.text_sha256)||await digest(v.text)!==v.text_sha256) fail(503,'problem_bank_integrity_error');
    seen.add(v.language);
  }
  return data.map(v=>({...v,...PRIVATE}));
}
function assetInfo(a) { return {id:a.id,role:a.role,mime_type:a.mime_type,sha256:a.sha256,spans:array(a.spans_json),url:PREFIX+'/assets/'+a.id}; }
function questionSafeContext(raw){
 const full=safeContext(raw),out={};
 for(const key of ['unresolved_source','source_image_checked','reference_context_digitized','source_author','institution','course','term','instructor','source_contributor','topics'])if(full[key]!=null)out[key]=full[key];
 const input=parse(raw);if(Array.isArray(input.statement_notes))out.statement_notes=input.statement_notes.slice(0,30).map(x=>safeString(x)).filter(x=>x!==null);
 return out;
}
function questionInfo(q) { return {id:q.id,source_id:q.source_id,locator:q.locator,original_number:q.original_number,chapter:q.chapter,kind:q.kind,subjects:array(q.subjects_json),level:q.level,source_language:q.source_language,review_status:q.review_status,context:questionSafeContext(q.context_json),...PRIVATE}; }

function contextOptions(params) {
  const depth=integer(params.get('depth'),CONTEXT_DEPTH,CONTEXT_DEPTH);
  const limit=integer(params.get('limit'),CONTEXT_NODES,CONTEXT_NODES);
  if(!depth||!limit)fail(400,'invalid_pagination');
  return {depth,limit};
}
async function contextGraph(env,parent,limit=CONTEXT_NODES,scope=null) {
  const db=binding(env,'BANK_REGISTRY');
  // Imports own this additive table. Older registries remain readable without
  // creating schema or changing canonical question/context metadata at runtime.
  const exists=await optionalTable(env,'BANK_REGISTRY','bank_context_graph_edges');
  const admitted=new Map([[parent.q.id,parent]]),edgeCache=new Map();
  let lookups=0,truncated=false,unavailable=0;
  return {
    get truncated(){return truncated;},
    get unavailable(){return unavailable;},
    truncate(){truncated=true;},
    async edges(id){
      if(!exists)return [];
      if(edgeCache.has(id))return edgeCache.get(id);
      const data=await rows(db,`SELECT target_question_id,relation,substr(metadata_json,1,4096) AS metadata_json FROM bank_context_graph_edges WHERE question_id=? ORDER BY target_question_id,relation LIMIT ?`,[id,CONTEXT_NODES+1]);
      if(data.length>CONTEXT_NODES)truncated=true;
      const edges=[];
      for(const row of data.slice(0,CONTEXT_NODES)){
        if(!QID.test(row.target_question_id??'')||!CONTEXT_RELATION.test(row.relation??'')){unavailable++;continue;}
        const metadata=parse(row.metadata_json),label=safeString(metadata?.label,240);
        edges.push({question_id:row.target_question_id,relation:row.relation,...(label===null?{}:{label})});
      }
      edgeCache.set(id,edges);return edges;
    },
    async admit(id){
      if(admitted.has(id))return admitted.get(id);
      // Invalid/stale references also consume this bounded lookup budget.
      if(lookups>=limit){truncated=true;return null;}
      lookups++;
      try{const found=await locateQuestion(env,id,scope);admitted.set(id,found);return found;}
      catch(error){
        if(error instanceof BankError&&error.status===404){admitted.set(id,null);unavailable++;return null;}
        throw error;
      }
    }
  };
}
async function directContextLinks(graph,id) {
  const links=[];
  for(const edge of await graph.edges(id))if(await graph.admit(edge.question_id))links.push(edge);
  return links;
}
function contextCycles(adjacency) {
  const color=new Map(),cycles=[],seen=new Set();
  function visit(id){
    color.set(id,1);
    for(const edge of adjacency.get(id)??[]){
      const target=edge.question_id;
      if(color.get(target)===1){
        const key=id+'\0'+target;
        if(!seen.has(key)){seen.add(key);cycles.push({from_question_id:id,to_question_id:target});}
      }else if(!color.has(target))visit(target);
    }
    color.set(id,2);
  }
  for(const id of adjacency.keys())if(!color.has(id))visit(id);
  return cycles;
}
async function questionContext(env,id,lang,{depth,limit},user,scope=null) {
  const parent=await locateQuestion(env,id,scope);
  await versions(parent.db,'question','question',id);
  const graph=await contextGraph(env,parent,limit,scope),visited=new Set([id]);
  const queue=[{id,depth:0}],contexts=[],byId=new Map(),adjacency=new Map();
  for(let cursor=0;cursor<queue.length;cursor++){
    const current=queue[cursor],links=[];
    for(const edge of await graph.edges(current.id)){
      const target=edge.question_id;
      if(visited.has(target)){links.push(edge);continue;}
      if(current.depth>=depth||contexts.length>=limit){graph.truncate();continue;}
      const found=await graph.admit(target);if(!found)continue;
      const vs=await versions(found.db,'question','question',target);
      const assets=await rows(found.db,'SELECT id,role,mime_type,sha256,spans_json FROM bank_assets WHERE question_id=? ORDER BY asset_id LIMIT 150',[target]);
      const item={id:target,original_number:safeString(found.q.original_number,240),source:{title:sourceInfo(found.route).title},
        selected_version:vs.find(v=>v.language===lang)??null,context_links:[],assets:await scopedAssets(env,assets,user,target),figures:await figureVariants(env,target),depth:current.depth+1,...PRIVATE};
      contexts.push(item);byId.set(target,item);visited.add(target);queue.push({id:target,depth:current.depth+1});links.push(edge);
    }
    adjacency.set(current.id,links);
    if(byId.has(current.id))byId.get(current.id).context_links=links;
  }
  return {question_id:id,contexts,context_links:adjacency.get(id)??[],cycles:contextCycles(adjacency),truncated:graph.truncated,
    unavailable_links:graph.unavailable,depth_limit:depth,context_limit:limit,...PRIVATE};
}

/* a result's whole statement, for the comparison in identify; a symbol, so it never reaches the answer */
const FULL=Symbol('full text');
async function search(env,text,opts,{exclude=null,label='',keepText=false}={}) {
  const db=binding(env,'BANK_SEARCH'),query=ftsQuery(text,label),args=[],where=['d.language=?']; args.push(opts.lang);
  if(query&&opts.cursor)fail(400,'invalid_cursor');
  if(opts.cursor&&opts.offset)fail(400,'invalid_pagination');
  const [facets,catalogue]=await Promise.all([optionalTable(env,'BANK_SEARCH','bank_question_facets'),optionalTable(env,'BANK_SEARCH','bank_question_catalogue')]);
  const join=(facets?' LEFT JOIN bank_question_facets f ON f.question_id=d.question_id ':'')+(catalogue?' LEFT JOIN bank_question_catalogue c ON c.question_id=d.question_id AND c.source_id=d.source_id ':'');
  if(opts.kind||opts.competition||opts.year||opts.type||opts.sort==='source'){if(!catalogue)fail(503,'problem_bank_catalogue_unavailable');
   for(const [value,column] of [[opts.kind,'source_kind'],[opts.competition,'competition'],[opts.year,'year'],[opts.type,'problem_type']])if(value!==null&&value!==undefined){where.push('c.'+column+'=?');args.push(value);}
  }
  if(opts.source){let members=sourceMembers(opts.source);if(members.length>1){await sourceRoute(env,opts.source);members=await requestMemo(env,'source-members:'+opts.source,async()=>[opts.source]);}sourceSelection(where,args,opts.source,'d',members);}
  visibleQuestionFilter(where,args);await memberFilter(env,where,args);
  if(opts.chapter!==null&&opts.chapter!==undefined){where.push("COALESCE(d.chapter,'')=?");args.push(opts.chapter);}
  if(opts.subject){where.push(`EXISTS(SELECT 1 FROM json_each(${facets?'COALESCE(f.subjects_json,d.subjects_json)':'d.subjects_json'}) sj WHERE sj.value=?)`);args.push(opts.subject);}
  if(opts.collection||opts.stars||opts.ratingMin!=null||opts.ratingMax!=null){if(!facets)fail(503,'problem_bank_classification_unavailable');if(opts.collection){where.push(catalogue?'COALESCE(c.discipline,f.collection)=?':'f.collection=?');args.push(opts.collection);}if(opts.stars){where.push('f.stars=?');args.push(opts.stars);}
   if(opts.ratingMin!=null){where.push('f.rating>=?');args.push(opts.ratingMin);}if(opts.ratingMax!=null){where.push('f.rating<?');args.push(opts.ratingMax);}}
  if(opts.sourceCursor){where.push(`(${SOURCE_ORDER_SQL}>? OR (${SOURCE_ORDER_SQL}=? AND d.question_id>?))`);args.push(opts.sourceCursor.key,opts.sourceCursor.key,opts.sourceCursor.id);}
  else if(opts.cursor){where.push('d.question_id>?');args.push(opts.cursor);}
  if(exclude){where.push('d.question_id!=?');args.push(exclude);}
  const cap=query?Math.min(430,opts.offset+opts.limit+100):opts.offset+opts.limit+1;
  let sql=`SELECT d.question_id,d.source_id,d.locator,d.original_number,d.chapter,${facets?'COALESCE(f.subjects_json,d.subjects_json)':'d.subjects_json'} AS subjects_json,d.level,d.language,d.source_title,d.review_status,d.unresolved_source,d.text_sha256,substr(d.text,1,${keepText?28000:opts.summary&&!query?500:12000}) AS text${facets?',f.stars,f.rating,f.difficulty_status,f.confidence,f.reason_codes_json,f.collection':''}${catalogue?',c.source_kind,c.competition,c.year,c.round,c.problem_type,c.problem_code,c.title_en,c.title_ko,c.discipline,'+SOURCE_ORDER_SQL+' AS sort_key':''}`;
  /* a photographed statement's words touch up to 50,000 rows. They are ranked in the index first, and only the best are
     joined to their documents. A narrow filter may keep few of the best, so a filtered search ranks them all. */
  const narrow=!!(opts.source||opts.competition||opts.year||opts.type||opts.kind||opts.collection||opts.subject||opts.stars||opts.ratingMin!=null||opts.ratingMax!=null||(opts.chapter!==null&&opts.chapter!==undefined));
  const ranked=narrow?'bank_search_fts':'(SELECT rowid AS rowid,bm25(bank_search_fts) AS fts_rank FROM bank_search_fts WHERE bank_search_fts MATCH ? ORDER BY fts_rank LIMIT 1500) bank_search_fts';
  if(query){sql+=narrow?`,bm25(bank_search_fts) AS fts_rank FROM bank_search_fts JOIN bank_search_documents d ON d.id=bank_search_fts.rowid ${join} WHERE bank_search_fts MATCH ? AND `
    :`,bank_search_fts.fts_rank AS fts_rank FROM ${ranked} CROSS JOIN bank_search_documents d ON d.id=bank_search_fts.rowid ${join} WHERE `;args.unshift(query);}
  else sql+=`,0 AS fts_rank FROM bank_search_documents d ${join} WHERE `;
  sql+=where.join(' AND ')+(query?' ORDER BY fts_rank,d.question_id':opts.sort==='source'?' ORDER BY sort_key,d.question_id':' ORDER BY d.question_id')+' LIMIT ?';args.push(cap);
  const candidates=await rows(db,sql,args),f=features(text,label);
  /* the book's own number printed on the photo: those problems join the pool even when the full-text list is crowded
     by statements that merely mention the number (index bank_search_number) */
  if(query&&f.label&&!opts.offset){
    const have=new Set(candidates.map(x=>x.question_id)),nums=[f.label,'P'+f.label,f.label.replace(/\./g,'-')];
    const lsql=sql.replace(narrow?',bm25(bank_search_fts) AS fts_rank FROM bank_search_fts JOIN bank_search_documents d ON d.id=bank_search_fts.rowid ':`,bank_search_fts.fts_rank AS fts_rank FROM ${ranked} CROSS JOIN bank_search_documents d ON d.id=bank_search_fts.rowid `,',0 AS fts_rank FROM bank_search_documents d ')
      .replace('bank_search_fts MATCH ? AND ','').replace(/ ORDER BY fts_rank,d\.question_id LIMIT \?$/,` AND d.original_number IN (?,?,?) LIMIT 40`);
    if(lsql!==sql)for(const x of await rows(db,lsql,[...args.slice(1,-1),...nums]))if(!have.has(x.question_id)){have.add(x.question_id);candidates.push(x);}
  }
  /* the score: the full-text rank (BM25 already weighs rare words), the share of the query's telling words the
     statement holds, the share of its values (only when it has some to compare), and the book's own number when the
     photo printed one. Values count at most as much as words: a lone 4.37 no longer outranks a statement match. */
  const best=Math.min(-1e-9,...candidates.map(x=>Number(x.fts_rank||0))),wTotal=f.words.reduce((a,t)=>a+wordWeight(t),0);
  const scored=candidates.map(x=>{
    const ws=[...new Set(words(x.text))],w=new Set(ws),n=new Set(numbers(x.text));
    const nm=f.numeric.filter(t=>n.has(t)).length;
    let wm=0;for(const t of f.words)if(w.has(t)||(hangulPrefix(t)&&ws.some(word=>word.startsWith(t))))wm+=wordWeight(t);
    const labelMatch=!!f.label&&labelKey(x.original_number)===f.label;
    const score=query?Number((4*Math.max(0,Math.min(1,Number(x.fts_rank||0)/best))+7*(wTotal?wm/wTotal:0)+(f.numeric.length?Math.min(4,1.5*Math.min(3,f.numeric.length))*nm/f.numeric.length:0)+(labelMatch?6:0)).toFixed(6)):0;
    return {id:x.question_id,source_id:x.source_id,display_source_id:canonicalSource(x.source_id),...variantInfo(x.question_id,opts.lang),source_title:x.source_title,locator:x.locator,original_number:x.original_number,chapter:x.chapter,subjects:array(x.subjects_json),level:x.level,language:x.language,snippet:x.text.slice(0,360),...(keepText?{[FULL]:x.text}:{}),score,matched_numeric_factors:nm,label_match:labelMatch,review_status:x.review_status,unresolved_source:!!x.unresolved_source,text_sha256:x.text_sha256,...facetInfo(x),...catalogueFields({kind:x.source_kind,competition:x.competition,year:x.year,round:x.round,problem_type:x.problem_type,problem_code:x.problem_code,title_en:x.title_en,title_ko:x.title_ko,discipline:x.discipline}),...PRIVATE};
  });if(query)scored.sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id));
  // Search rows are derived data. Only current registry routes admit results.
  const sources=[...new Set(scored.flatMap(x=>[x.source_id,canonicalSource(x.source_id)]))];
  const admitted=new Set(),titles=new Map(),sourceMetadata=new Map(),sourceJoin=await presentationJoin(env);
  for(let start=0;start<sources.length;start+=80){
    const ids=sources.slice(start,start+80);
    const cached=ids.filter(id=>env[REQUEST_CACHE]?.has('metadata-row:'+id)),missing=ids.filter(id=>!env[REQUEST_CACHE]?.has('metadata-row:'+id));
    const found=[...await Promise.all(cached.map(id=>env[REQUEST_CACHE].get('metadata-row:'+id))),...(missing.length?await rows(binding(env,'BANK_REGISTRY'),`SELECT r.source_id,r.database_name,r.source_json${sourceJoin?',p.display_title':''} FROM bank_source_routes r ${sourceJoin} WHERE r.source_id IN (${missing.map(()=>'?').join(',')})`,missing):[])];
    for(const row of found) if(DATABASES[row.database_name]&&routeVisible(env,row)){admitted.add(row.source_id);sourceMetadata.set(row.source_id,sourceInfo(row));const title=safeString(row.display_title);if(title!==null)titles.set(row.source_id,title);}
  }
  const valid=scored.filter(x=>admitted.has(x.source_id)&&admitted.has(x.display_source_id)).map(x=>{const source=sourceMetadata.get(x.display_source_id);return {...x,source_title:titles.get(x.display_source_id)??safeString(x.source_title)??'Source',source_kind:x.source_kind??source.kind,competition:x.competition??source.competition,year:x.year??source.year,round:x.round??source.round,problem_type:x.problem_type??source.problem_type,discipline:x.discipline??x.collection??source.collection,collection:x.discipline??x.collection??source.collection,visibility:sourceMetadata.get(x.source_id).visibility===MEMBERS_ONLY?MEMBERS_ONLY:source.visibility};});
  const items=valid.slice(opts.offset,opts.offset+opts.limit),has_more=valid.length>opts.offset+opts.limit;
  return {items,limit:opts.limit,offset:opts.offset,has_more,next_cursor:!query&&has_more&&items.length?(opts.sort==='source'?encodeSourceCursor(candidates.find(c=>c.question_id===items.at(-1).id)?.sort_key??items.at(-1).id,items.at(-1).id):items.at(-1).id):null,limited_results:!!query&&candidates.length===cap,method:query?'bounded_text_similarity':'canonical_cursor_browse',...PRIVATE};
}

async function boundedJson(req) {
  if(!/^application\/json(?:\s*;|\s*$)/i.test(req.headers.get('content-type')??'')) fail(415,'json_required');
  const declared=req.headers.get('content-length'); if(declared&&(!/^\d+$/.test(declared)||Number(declared)>MAX_BODY)) fail(413,'request_too_large');
  const reader=req.body?.getReader();if(!reader) fail(400,'invalid_json');
  const pieces=[];let length=0;
  try {
    for(;;){const {done,value}=await reader.read();if(done)break;length+=value.byteLength;if(length>MAX_BODY){await reader.cancel();fail(413,'request_too_large');}pieces.push(value);}
    const bytes=new Uint8Array(length);let offset=0;for(const p of pieces){bytes.set(p,offset);offset+=p.byteLength;}
    const body=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
    if(!body||typeof body!=='object'||Array.isArray(body)) fail(400,'invalid_json');return body;
  } catch(e){if(e instanceof BankError)throw e;fail(400,'invalid_json');}finally{reader.releaseLock();}
}

function identifyBodyScope(body,scope) {
  const scoped={...body};
  for(const key of ['kind','collection'])if(scope?.[key]){
    if(body[key]!=null&&body[key]!==scope[key])fail(400,'archive_scope_mismatch');
    scoped[key]=scope[key];
  }
  return scoped;
}
async function identifyInput(req,ocr,scope=null) {
  const type=req.headers.get('content-type')??'';
  if(/^application\/json(?:\s*;|\s*$)/i.test(type)) {
    const body=identifyBodyScope(await boundedJson(req),scope);
    if(Object.keys(body).some(k=>!['text','label','context','page','lang','subject','source','collection','stars','kind','competition','year','type','limit'].includes(k)))fail(400,'text_identification_only');
    if(body.label!=null&&(typeof body.label!=='string'||body.label.length>24))fail(400,'invalid_identification_text');
    if(body.context!=null&&(typeof body.context!=='string'||body.context.length>3000)||body.page!=null&&(typeof body.page!=='object'||Array.isArray(body.page)))fail(400,'invalid_identification_text');
    if(typeof body.text!=='string'||body.text.trim().length<5||body.text.length>12000||body.text.includes('\0'))fail(400,'invalid_identification_text');
    return {body,text:body.text,ocr_used:false};
  }
  if(!/^multipart\/form-data\s*;/i.test(type))fail(415,'json_or_scan_required');
  if(typeof ocr!=='function')fail(503,'ocr_unavailable');
  const declared=req.headers.get('content-length');
  if(declared&&(!/^\d+$/.test(declared)||Number(declared)>MAX_SCAN+65536))fail(413,'request_too_large');
  const reader=req.body?.getReader();if(!reader)fail(400,'invalid_scan');
  const parts=[];let total=0;
  try {
    for(;;){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>MAX_SCAN+65536){await reader.cancel();fail(413,'request_too_large');}parts.push(value);}
  }finally{reader.releaseLock();}
  const bytes=new Uint8Array(total);let offset=0;for(const part of parts){bytes.set(part,offset);offset+=part.length;}
  let form;try{form=await new Response(bytes,{headers:{'Content-Type':type}}).formData();}catch{fail(400,'invalid_scan');}
  const allowed=new Set(['image','lang','subject','source','collection','stars','kind','competition','year','type','limit']);
  for(const [key] of form)if(!allowed.has(key)||form.getAll(key).length!==1)fail(400,'invalid_scan');
  const image=form.get('image');
  if(!image||typeof image.arrayBuffer!=='function'||image.size<1||image.size>MAX_SCAN)fail(400,'invalid_scan');
  if(!['image/png','image/jpeg','image/webp'].includes(image.type))fail(415,'unsupported_scan_type');
  const imageBytes=new Uint8Array(await image.arrayBuffer());if(!rasterSignature(imageBytes,image.type))fail(400,'invalid_scan');
  const fields={};for(const key of ['lang','subject','source','collection','stars','kind','competition','year','type','limit'])if(form.has(key)){if(typeof form.get(key)!=='string')fail(400,'invalid_scan');fields[key]=form.get(key);}
  const body=identifyBodyScope(fields,scope);
  // Validate filters before spending the caller-authorized OCR request.
  const params=new URLSearchParams(body);options(params);
  let result;
  try {result=await ocr(image,req);}catch(e){if(e?.status===429)fail(429,'ocr_rate_limited');if(e?.status===413)fail(413,'scan_too_large');fail(502,'ocr_failed');}
  const text=typeof result==='string'?result:result?.text;
  if(typeof text!=='string'||text.trim().length<5||text.length>12000||text.includes('\0'))fail(422,'ocr_text_unusable');
  return {body,text,ocr_used:true,ocr_confidence:typeof result?.confidence==='number'&&Number.isFinite(result.confidence)?result.confidence:null};
}

async function solutions(env,id,lang,user,scope=null) {
  const parent=await locateQuestion(env,id,scope);
  const routes=await rows(binding(env,'BANK_REGISTRY'),'SELECT solution_id,question_id,database_name FROM bank_solution_routes WHERE question_id=? ORDER BY solution_id LIMIT 101',[id]);
  if(routes.length>100) fail(503,'problem_bank_integrity_error');
  const items=[];
  for(const route of routes){
    const db=routeDb(env,route.database_name);
    const s=await first(db,'SELECT * FROM bank_solutions WHERE id=? AND question_id=?',[route.solution_id,id]);
    if(!s) fail(503,'problem_bank_integrity_error');
    const vs=await versions(db,'solution','solution',s.id),assets=await rows(db,'SELECT id,role,mime_type,sha256,spans_json FROM bank_solution_assets WHERE solution_id=? ORDER BY id LIMIT 150',[s.id]);
    items.push({id:s.id,question_id:id,kind:s.kind,authorship:s.authorship,source_id:s.source_id,solution_locator:s.solution_locator,review_status:s.review_status,context:safeContext(s.context_json),versions:vs,selected_version:vs.find(v=>v.language===lang)??null,assets:assets.filter(a=>user?.role==='admin'||a.role==='figure').map(assetInfo),...PRIVATE});
  }
  return {question_id:id,question_source:sourceInfo(parent.route),solutions:items,question_review:safeContext(parent.q.context_json),...PRIVATE};
}
function payloadBytes(value) {
  if(value instanceof ArrayBuffer)return new Uint8Array(value);
  if(ArrayBuffer.isView(value))return new Uint8Array(value.buffer,value.byteOffset,value.byteLength);
  if(Array.isArray(value)&&value.every(n=>Number.isInteger(n)&&n>=0&&n<=255))return new Uint8Array(value);
  fail(503,'asset_integrity_error');
}
function rasterSignature(bytes,mime) {
  if(mime==='image/png')return bytes.length>=8&&[137,80,78,71,13,10,26,10].every((v,i)=>bytes[i]===v);
  if(mime==='image/jpeg')return bytes.length>=3&&bytes[0]===255&&bytes[1]===216&&bytes[2]===255;
  if(mime==='image/webp')return bytes.length>=12&&String.fromCharCode(...bytes.slice(0,4))==='RIFF'&&String.fromCharCode(...bytes.slice(8,12))==='WEBP';
  return false;
}
async function asset(env,id,user) {
  validId(id,AID);
  let metadata,db,table;
  if(id.startsWith('sa_')) {
    // Discover at most the three configured databases, and only query solution
    // tables after sqlite_master confirms that schema exists on that shard.
    for(const name of Object.keys(DATABASES)){
      const candidate=routeDb(env,name);
      if(!await first(candidate,"SELECT name FROM sqlite_master WHERE type='table' AND name='bank_solution_assets'"))continue;
      const a=await first(candidate,'SELECT a.*,s.question_id FROM bank_solution_assets a JOIN bank_solutions s ON s.id=a.solution_id WHERE a.id=?',[id]);
      if(!a)continue;
      const route=await first(binding(env,'BANK_REGISTRY'),'SELECT solution_id,question_id,database_name FROM bank_solution_routes WHERE solution_id=?',[a.solution_id]);
      if(route?.database_name===name&&route.question_id===a.question_id){await locateQuestion(env,a.question_id);if(user?.role!=='admin'&&a.role!=='figure')fail(403,'source_asset_admin_required');metadata=a;db=candidate;table='bank_solution_asset_chunks';break;}
    }
  } else {
    const candidates=await Promise.all(Object.keys(DATABASES).map(async name=>({name,db:routeDb(env,name),a:await first(routeDb(env,name),'SELECT a.*,q.source_id FROM bank_assets a JOIN bank_questions q ON q.id=a.question_id WHERE a.id=?',[id])})));
    for(const entry of candidates){
      if(!entry.a)continue;
      const {route}=await sourceRoute(env,entry.a.source_id);
      if(route.database_name!==entry.name)continue;
      await locateQuestion(env,entry.a.question_id);
      if(user?.role!=='admin'){
        const policy=await optionalTable(env,'BANK_REGISTRY','bank_asset_display_policy')?await first(binding(env,'BANK_REGISTRY'),'SELECT question_id,sha256,placement FROM bank_asset_display_policy WHERE asset_id=?',[id]):null;
        if(entry.a.role!=='figure'||!policy||policy.question_id!==entry.a.question_id||policy.sha256!==entry.a.sha256||policy.placement==='blocked')fail(403,'source_asset_admin_required');
      }
      const p=await first(entry.db,'SELECT byte_length,sha256,chunk_count FROM bank_asset_payloads WHERE asset_id=?',[id]);
      if(!p)fail(404,'asset_not_found');
      if(p.sha256!==entry.a.sha256)fail(503,'asset_integrity_error');
      metadata={...entry.a,...p};db=entry.db;table='bank_asset_chunks';break;
    }
  }
  if(!metadata)fail(404,'asset_not_found');
  if(!['image/png','image/jpeg','image/webp'].includes(metadata.mime_type))fail(415,'unsupported_asset_type');
  if(!Number.isSafeInteger(metadata.byte_length)||metadata.byte_length<1||metadata.byte_length>MAX_ASSET||!Number.isSafeInteger(metadata.chunk_count)||metadata.chunk_count<1||metadata.chunk_count>128||!HASH.test(metadata.sha256))fail(503,'asset_integrity_error');
  const totals=await first(db,`SELECT count(*) AS count,COALESCE(sum(byte_length),0) AS bytes FROM ${table} WHERE asset_id=?`,[id]);
  if(totals.count!==metadata.chunk_count||totals.bytes!==metadata.byte_length)fail(503,'asset_integrity_error');
  const chunks=await rows(db,`SELECT chunk_index,byte_length,sha256,CASE WHEN byte_length BETWEEN 1 AND 262144 AND length(payload)=byte_length THEN payload ELSE NULL END AS payload FROM ${table} WHERE asset_id=? ORDER BY chunk_index LIMIT 129`,[id]);
  if(chunks.length!==metadata.chunk_count)fail(503,'asset_integrity_error');
  const bytes=new Uint8Array(metadata.byte_length);let offset=0;
  for(let i=0;i<chunks.length;i++){
    const c=chunks[i],part=payloadBytes(c.payload);
    if(c.chunk_index!==i||c.byte_length!==part.byteLength||part.byteLength<1||part.byteLength>262144||offset+part.byteLength>bytes.length||await digest(part)!==c.sha256)fail(503,'asset_integrity_error');
    bytes.set(part,offset);offset+=part.length;
  }
  if(offset!==bytes.length||await digest(bytes)!==metadata.sha256||!rasterSignature(bytes,metadata.mime_type))fail(503,'asset_integrity_error');
  return new Response(bytes,{headers:{'Content-Type':metadata.mime_type,'Content-Length':String(bytes.length),'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; sandbox",'ETag':'"'+metadata.sha256+'"'}});
}

async function feedback(env,id,user,scope=null){
  await locateQuestion(env,id,scope);
  if(!await optionalTable(env,'BANK_REGISTRY','bank_question_feedback'))return {question_id:id,count:0,mean_stars:null,own:null,evidence:'self_report'};
  const db=binding(env,'BANK_REGISTRY'),summary=await first(db,'SELECT count(*) AS count,avg(stars) AS mean_stars FROM bank_question_feedback WHERE question_id=?',[id]);
  const own=user?await first(db,'SELECT stars,outcome,minutes FROM bank_question_feedback WHERE question_id=? AND user_id=?',[id,user.id]):null;
  return {question_id:id,...summary,own,evidence:'self_report'};
}
async function writeFeedback(req,env,id,user,scope=null){
  if(!user)fail(401,'login_required');
  const body=await requestJson(req,2048);
  if(!body||Object.keys(body).some(k=>!['stars','outcome','minutes'].includes(k))||!Number.isInteger(body.stars)||body.stars<1||body.stars>5||!['not_attempted','solved','partial','unsolved'].includes(body.outcome)||body.minutes!=null&&(!Number.isInteger(body.minutes)||body.minutes<1||body.minutes>1440))fail(400,'invalid_feedback');
  await locateQuestion(env,id,scope);
  if(!await optionalTable(env,'BANK_REGISTRY','bank_question_feedback')||!await optionalTable(env,'BANK_REGISTRY','bank_feedback_limits'))fail(503,'feedback_unavailable');
  const db=binding(env,'BANK_REGISTRY'),day=new Date().toISOString().slice(0,10),now=new Date().toISOString();
  const admitted=await first(db,'INSERT INTO bank_feedback_limits(user_id,day,n) VALUES(?,?,1) ON CONFLICT(user_id,day) DO UPDATE SET n=n+1 WHERE n<100 RETURNING n',[user.id,day]);
  if(!admitted)fail(429,'feedback_rate_limited');
  await db.prepare("INSERT INTO bank_question_feedback(question_id,user_id,stars,outcome,minutes,evidence,updated_at) VALUES(?,?,?,?,?,'self_report',?) ON CONFLICT(question_id,user_id) DO UPDATE SET stars=excluded.stars,outcome=excluded.outcome,minutes=excluded.minutes,updated_at=excluded.updated_at").bind(id,user.id,body.stars,body.outcome,body.minutes??null,now).run();
  return feedback(env,id,user,scope);
}
async function requestJson(req,max){
  if(!/^application\/json(?:;|$)/i.test(req.headers.get('Content-Type')||''))fail(415,'json_required');
  const reader=req.body?.getReader();if(!reader)fail(400,'invalid_json');let size=0;const chunks=[];
  try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>max){await reader.cancel();fail(413,'request_too_large');}chunks.push(value);}}finally{reader.releaseLock();}
  const bytes=new Uint8Array(size);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.length;}try{const body=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));if(!body||typeof body!=='object'||Array.isArray(body))fail(400,'invalid_json');return body;}catch(e){if(e instanceof BankError)throw e;fail(400,'invalid_json');}
}
async function reviewDifficulty(req,env,id,user,scope=null){
  if(!user)fail(401,'login_required');if(user.role!=='admin')fail(403,'admin_required');
  const body=await requestJson(req,4096);
  if(Object.keys(body).some(k=>!['rubric','basis_text_sha256','all_required_context_read'].includes(k))||body.all_required_context_read!==true||!HASH.test(body.basis_text_sha256||''))fail(400,'invalid_difficulty_review');
  let rated;try{rated=starsFromRubric(body.rubric);}catch{fail(400,'invalid_difficulty_review');}
  const found=await locateQuestion(env,id,scope),vs=await versions(found.db,'question','question',id),basis=vs.find(v=>v.language==='en');
  if(!basis||basis.text_sha256!==body.basis_text_sha256)fail(409,'difficulty_basis_changed');
  if(!await facet(env,id)||!await optionalTable(env,'BANK_REGISTRY','bank_difficulty_reviews'))fail(503,'difficulty_review_unavailable');
  const now=new Date().toISOString(),rubric=JSON.stringify(body.rubric);
  await binding(env,'BANK_REGISTRY').prepare('INSERT INTO bank_difficulty_reviews(question_id,user_id,stars,rubric_json,basis_text_sha256,method_version,updated_at) VALUES(?,?,?,?,?,?,?) ON CONFLICT(question_id) DO UPDATE SET user_id=excluded.user_id,stars=excluded.stars,rubric_json=excluded.rubric_json,basis_text_sha256=excluded.basis_text_sha256,method_version=excluded.method_version,updated_at=excluded.updated_at').bind(id,user.id,rated.stars,rubric,basis.text_sha256,BANK_METHOD,now).run();
  await binding(env,'BANK_SEARCH').prepare("UPDATE bank_question_facets SET stars=?,rating=?,difficulty_status='reviewed',confidence='high',rubric_json=?,basis_text_sha256=?,method_version=?,updated_at=? WHERE question_id=?").bind(rated.stars,ratingFromStars(rated.stars),rubric,basis.text_sha256,BANK_METHOD,now,id).run();
  env[REQUEST_CACHE]?.delete('facet:'+id);
  return {question_id:id,...facetInfo(await facet(env,id))};
}

// `member` is the Worker's verified-member decision for this request (never inferred here from `user`); it admits
// members-only sources. Callers that omit it, such as other Workers' service calls, see public sources only.
export async function problemBankRoute(req,env,url,{user,ocr,member=false}={}) {
  if(!(url.pathname===PREFIX||url.pathname.startsWith(PREFIX+'/')))return null;
  try {
    env={...env,[REQUEST_CACHE]:new Map(),[MEMBER]:member===true};
    const suffix=url.pathname.slice(PREFIX.length),opts=options(url.searchParams);
    if(req.method==='POST'&&suffix==='/identify'){
      if(!/^application\/json(?:;|$)/i.test(req.headers.get('Content-Type')||'')){if(!user)fail(401,'login_required');}
      const input=await identifyInput(req,ocr,opts),{body}=input;
      const params=new URLSearchParams();for(const k of ['lang','subject','source','collection','stars','kind','competition','year','type','limit'])if(body[k]!=null)params.set(k,String(body[k]));
      const preferred=options(params),other=preferred.lang==='ko'?'en':'ko',label=typeof body.label==='string'?body.label.slice(0,24):'';
      /* one task of a long problem says little by itself ("Find the pressure."): the page's setup text searches with it */
      const context=typeof body.context==='string'?body.context:'',asked=context&&input.text.length<220?input.text+'\n'+context.slice(0,700):input.text,clue=pageClue(body.page),wide={...preferred,limit:Math.max(16,preferred.limit)};
      const results=await Promise.all([search(env,asked,wide,{label,keepText:true}),search(env,asked,{...wide,lang:other},{label,keepText:true}),
        /* the paper the page names (IPhO 2019), whatever its words are */
        ...(clue?.year&&!body.competition&&!body.source?[search(env,'',{...wide,competition:clue.competition,year:clue.year,limit:30},{keepText:true}).catch(()=>({items:[]}))]:[])]);
      /* a Korean photo matched against the English statements shares only symbols and values with them: the side
         whose script the text is written in is trusted, the other is kept for a statement the bank has in one
         language only, at a discount */
      const hangul=(input.text.match(/[가-힣]/g)||[]).length,latin=(input.text.replace(/\$[^$]*\$/g,' ').match(/[a-z]/gi)||[]).length;
      const textLang=hangul>latin*0.5?'ko':'en';
      const combined=new Map();
      for(const result of results)for(const raw of result.items){
        const item=raw.language===textLang?raw:{...raw,score:Number((raw.score*0.55).toFixed(6))};
        const old=combined.get(item.id);
        if(!old||item.score>old.score||(item.score===old.score&&item.language===preferred.lang))combined.set(item.id,item);
      }
      /* the order: how much of the photographed text stands together somewhere in the statement (problem-match.js), then
         the paper and the number the page prints, then the search's own score */
      const top=Math.max(1e-9,...[...combined.values()].map(x=>x.score));
      /* the book's printed number and the statement's telling words together name the problem even when the bank words it
         otherwise (its Korean of PNS and GTP is its own: the letters agree 22–40 %). Measured on 22 problems of those books
         worded as printed: 13.4 points and more, the next one at least a third lower; a problem the bank does not hold: 9.4 */
      const byScore=[...combined.values()].sort((a,b)=>b.score-a.score),lead=byScore[0],sure=lead&&lead.label_match&&lead.score>=12&&lead.score>=1.35*(byScore[1]?.score??0)?lead.id:null;
      const all=[...combined.values()].map(x=>{
        const full=x[FULL]??x.snippet,hit=problemMatch(input.text,context,full),same=sameProblem(clue,x),{[FULL]:_,...item}=x;
        const match=same===2?Math.max(hit.match,0.88):hit.match;
        return {rank:match+(x.id===sure?0.5:0)+(same===2?0.4:same===1?0.08:0)+(x.label_match?0.1:0)+0.15*x.score/top,item:{...item,snippet:passageOf(full,hit.match>=0.4?hit:null),match,...(same===2?{page_match:true}:{}),...(x.id===sure?{number_match:true}:{})}};
      }).sort((a,b)=>b.rank-a.rank||b.item.score-a.item.score||a.item.id.localeCompare(b.item.id)).map(x=>x.item),items=all.slice(0,preferred.limit);
      return json({...results[0],items,candidates:items,limit:preferred.limit,recognized_text:input.text,requested_language:preferred.lang,searched_languages:[preferred.lang,other],has_more:all.length>preferred.limit||results.slice(0,2).some(r=>r.has_more),ocr_used:input.ocr_used,ocr_confidence:input.ocr_confidence??null,identification_status:'candidates_only',automatic_match_confirmed:false});
    }
    const write=suffix.match(/^\/questions\/([^/]+)\/(feedback|difficulty-review)$/);
    if(req.method==='POST'&&write){validId(write[1],QID);return json(await (write[2]==='feedback'?writeFeedback(req,env,write[1],user,opts):reviewDifficulty(req,env,write[1],user,opts)));}
    if(req.method!=='GET')fail(405,'method_not_allowed');
    if(suffix==='/status'){
      /* photo search: every signed-in member (the OCR route keeps a daily allowance; administrators have none) */
      const enabled=!!user&&typeof ocr==='function';
      const capabilities={user:user?{id:user.id,role:user.role,nickname:user.nickname??''}:null,access:'public',review_status:'pending',ocr_available:enabled,identification:enabled?'text_or_scan':'supplied_text_only',...PRIVATE};
      if(url.searchParams.has('capabilities')){if(url.searchParams.get('capabilities')!=='1')fail(400,'invalid_capabilities');return json(capabilities);}
      let counts,registered;
      if(hasArchiveScope(opts)){
        const sources=await archiveSourceCounts(env,opts);
        counts=sources.reduce((total,s)=>({questions:total.questions+s.question_count,language_bodies:total.language_bodies+s.language_bodies,sources_with_documents:total.sources_with_documents+1,unresolved_questions:total.unresolved_questions+s.unresolved_questions}),{questions:0,language_bodies:0,sources_with_documents:0,unresolved_questions:0});
        registered={sources_registered:sources.length};
      }else{
        const where=[],args=[];visibleQuestionFilter(where,args);await memberFilter(env,where,args);
        const aliases=Object.keys(BANK_SOURCE_ALIASES),hidden=memberRequest(env)?'':"COALESCE(json_extract(source_json,'$.visibility'),'')!='members'";
        const searchDb=binding(env,'BANK_SEARCH'),registryDb=binding(env,'BANK_REGISTRY');
        [counts,registered]=await Promise.all([
          first(searchDb,`SELECT count(DISTINCT d.question_id) AS questions,count(*) AS language_bodies,count(DISTINCT ${aliases.length?'CASE '+aliases.map(()=>"WHEN d.source_id=? THEN ?").join(' ')+' ELSE d.source_id END':'d.source_id'}) AS sources_with_documents,count(DISTINCT CASE WHEN d.unresolved_source=1 THEN d.question_id END) AS unresolved_questions FROM bank_search_documents d${where.length?' WHERE '+where.join(' AND '):''}`,[...aliases.flatMap(id=>[id,canonicalSource(id)]),...args]),
          first(registryDb,`SELECT count(*) AS sources_registered FROM bank_source_routes${aliases.length||hidden?' WHERE '+[aliases.length?'source_id NOT IN ('+aliases.map(()=>'?').join(',')+')':'',hidden].filter(Boolean).join(' AND '):''}`,aliases)
        ]);
      }
      return json({...counts,...registered,...capabilities});
    }
    if(suffix==='/sources'){
      const after=url.searchParams.get('after')||null;if(after)validId(after,SID,'invalid_source_cursor');
      const limit=integer(url.searchParams.get('source_limit'),200,500);if(!limit)fail(400,'invalid_pagination');
      if(hasArchiveScope(opts))return json(await archiveSources(env,opts,after,limit));
      const join=await presentationJoin(env),where=[],args=[],aliases=Object.keys(BANK_SOURCE_ALIASES);
      if(after){where.push('r.source_id>?');args.push(after);}if(aliases.length){where.push(`r.source_id NOT IN (${aliases.map(()=>'?').join(',')})`);args.push(...aliases);}args.push(limit+1);
      const data=await rows(binding(env,'BANK_REGISTRY'),`SELECT r.source_id,r.source_json,r.database_name${presentationFields(join)} FROM bank_source_routes r ${join} ${where.length?'WHERE '+where.join(' AND '):''} ORDER BY r.source_id LIMIT ?`,args);
      const page=data.slice(0,limit),has_more=data.length>limit;
      return json({sources:page.filter(r=>DATABASES[r.database_name]&&routeVisible(env,r)).map(sourceInfo),has_more,next_cursor:has_more?page.at(-1).source_id:null,...PRIVATE});
    }
    const contents=suffix.match(/^\/sources\/([^/]+)\/contents$/);
    if(contents)return json(await sourceContents(env,contents[1],opts));
    if(suffix==='/search'){
      const q=url.searchParams.get('q')??'';if(q.length>600||q.includes('\0'))fail(400,'invalid_search_query');
      return json(await search(env,q,opts));
    }
    if(suffix==='/recommendations'){
      // Draw the pool from a window around the target rating so the ranking is not left with 30 arbitrary questions.
      const target=opts.rating??ratingFromStars(opts.stars??3),pool=await search(env,'',{...opts,stars:null,ratingMin:Math.max(0,target-250),ratingMax:target+250,limit:30,offset:0,cursor:null,sourceCursor:null});
      return json({items:recommendProblems(pool.items.filter(i=>!i.unresolved_source),{targetRating:target,limit:opts.limit,preferredSubjects:opts.subject?[opts.subject]:[]}),target_rating:target,target_stars:opts.stars??null,method:'target_rating_and_source_diversity',...PRIVATE});
    }
    const a=suffix.match(/^\/assets\/([^/]+)$/);if(a)return await asset(env,a[1],user);
    const q=suffix.match(/^\/questions\/([^/]+)(?:\/(solutions|recommendations|context|feedback))?$/);
    if(q){
      validId(q[1],QID);
      if(q[2]==='solutions')return json(await solutions(env,q[1],opts.lang,user,opts));
      if(q[2]==='context')return json(await questionContext(env,q[1],opts.lang,contextOptions(url.searchParams),user,opts));
      if(q[2]==='feedback')return json(await feedback(env,q[1],user,opts));
      const found=await locateQuestion(env,q[1],opts);
      if(q[2]==='recommendations'){
        const vs=await versions(found.db,'question','question',q[1]);
        const current=await facet(env,q[1]),subjects=current?array(current.subjects_json):array(found.q.subjects_json),subject=opts.subject??subjects.find(x=>SUBJECTS.has(x))??null;
        const scoped={...opts,stars:null,ratingMin:null,ratingMax:null,cursor:null,sourceCursor:null,offset:0,limit:30,subject},nearbyScope={...scoped,collection:opts.collection??current?.collection??null};
        const [related,nearby]=await Promise.all([search(env,(vs.find(v=>v.language===opts.lang)?.text??'').slice(0,600),hasArchiveScope(opts)?nearbyScope:scoped,{exclude:q[1]}),search(env,'',nearbyScope,{exclude:q[1]})]);
        const pool=[...new Map([...related.items,...nearby.items].filter(i=>!i.unresolved_source).map(i=>[i.id,i])).values()];
        const seen=user&&pool.length&&await optionalTable(env,'BANK_REGISTRY','bank_question_feedback')?(await rows(binding(env,'BANK_REGISTRY'),`SELECT question_id FROM bank_question_feedback WHERE user_id=? AND outcome='solved' AND question_id IN (${pool.map(()=>'?').join(',')})`,[user.id,...pool.map(i=>i.id)])).map(r=>r.question_id):[];
        return json({question_id:q[1],items:recommendProblems(pool,{targetRating:opts.rating??(opts.stars?ratingFromStars(opts.stars):null)??(Number.isInteger(current?.rating)?current.rating:null)??ratingFromStars(current?.stars??3),limit:opts.limit,seen:[q[1],...seen],preferredSubjects:subjects,previousSource:found.q.source_id}),method:'subject_difficulty_novelty_diversity',...PRIVATE});
      }
      const [vs,assets,current,figures,context_links]=await Promise.all([
        versions(found.db,'question','question',q[1]),
        rows(found.db,'SELECT id,role,mime_type,sha256,spans_json FROM bank_assets WHERE question_id=? ORDER BY asset_id LIMIT 150',[q[1]]).then(data=>scopedAssets(env,data,user,q[1])),
        facet(env,q[1]),figureVariants(env,q[1]),
        contextGraph(env,found,CONTEXT_NODES,opts).then(graph=>directContextLinks(graph,q[1]))
      ]);
      return json({question:{...questionInfo(found.q),display_source_id:canonicalSource(found.q.source_id),...(BANK_QUESTION_ALIASES[q[1]]?{canonical_id:BANK_QUESTION_ALIASES[q[1]]}:{}),...variantInfo(q[1],opts.lang),...facetInfo(current,sourceInfo(found.route).collection),...questionCatalogue(found.q,found.route),source:sourceInfo(found.route),versions:vs,selected_version:vs.find(v=>v.language===opts.lang)??null,assets,figures,can_view_source:user?.role==='admin',context_links},...PRIVATE});
    }
    fail(404,'problem_bank_route_not_found');
  } catch(error) {
    if(error instanceof BankError)return json({error:error.code,...PRIVATE},error.status);
    // Never expose SQL, private filesystem paths, provider messages or credentials.
    console.error('problem bank',url.pathname.slice(0,80),String(error?.message??error).slice(0,160));
    return json({error:'problem_bank_unavailable',...PRIVATE},503);
  }
}
