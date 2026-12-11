/* The problem bank in the test maker (exam-bank.js): only the bank's own read paths, the token in a header and never in a
   URL, and a chosen problem made into the paper's own problem with its source, figures, solution and origin — a
   members-only textbook problem marked so the paper never shares it. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const B=require('../exam-bank.js');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const QID='q_'+'a'.repeat(64),SRC='src_'+'c'.repeat(64),FID='f_'+'d'.repeat(64);

function fake(status=200,body={}){
  const calls=[];
  const fetchFn=async(url,init)=>{calls.push({url,init});return {ok:status<300,status,json:async()=>body,blob:async()=>body};};
  return {calls,fetchFn};
}

test('the client reads only the bank\'s own paths, with the token in the Authorization header',async()=>{
  const f=fake(200,{items:[]}),c=B.client({token:()=>'tok_'+'x'.repeat(30),fetchFn:f.fetchFn});
  await c.search({q:'질량 m',lang:'ko',stars:3,subject:'optics',source:SRC,offset:20,cursor:QID});
  const u=new URL(f.calls[0].url);
  assert.equal(u.origin,B.API);assert.equal(u.pathname,'/api/problem-bank/search');
  assert.equal(u.searchParams.get('q'),'질량 m');assert.equal(u.searchParams.get('offset'),'20');assert.equal(u.searchParams.get('cursor'),null,'a text search pages by offset');
  assert.equal(u.searchParams.get('source'),SRC);assert.equal(f.calls[0].init.headers.Authorization,'Bearer tok_'+'x'.repeat(30));
  assert.ok(!f.calls[0].url.includes('tok_'),'never in the URL');assert.equal(f.calls[0].init.credentials,'omit');assert.equal(f.calls[0].init.method,'GET');
  await c.search({lang:'en',cursor:QID,source:'../etc'});
  const u2=new URL(f.calls[1].url);assert.equal(u2.searchParams.get('cursor'),QID);assert.equal(u2.searchParams.get('source'),null);
  /* logged out: no header at all */
  const g=fake(200,{}),anon=B.client({fetchFn:g.fetchFn});await anon.question(QID,'ko');assert.deepEqual(g.calls[0].init.headers,{});
  /* anything else is refused before a request */
  await assert.rejects(c.question('q_123'),e=>e.code==='invalid_id');
  await assert.rejects(c.figure('https://evil.example/x.png'),e=>e.code==='invalid_path');
  await assert.rejects(c.media('/api/problem-bank/private-textbooks/books/feynman/volumes/1/pdf'),e=>e.code==='invalid_path');
  await assert.rejects(c.bookItems('../x'),e=>e.code==='invalid_id');
  assert.ok(!B.PATHS.test('/api/problem-bank/private-textbooks/books/feynman/volumes/1/pdf'),'whole PDFs are never asked for');
  assert.ok(!B.PATHS.test('/api/problem-bank/sources/'+SRC+'/pdf'));assert.ok(!B.PATHS.test('/api/problem-bank/identify'));
  assert.equal(f.calls.length,2);
});

test('the server\'s refusals come back as codes with their status',async()=>{
  const f=fake(401,{error:'login_required'}),c=B.client({token:()=>'',fetchFn:f.fetchFn});
  await assert.rejects(c.books(),e=>e.code==='login_required'&&e.status===401);
  const g=fake(403,{error:'membership_required'});await assert.rejects(B.client({token:()=>'t'.repeat(30),fetchFn:g.fetchFn}).bookItems('savchenko'),e=>e.status===403);
  const n=B.client({fetchFn:async()=>{throw new TypeError('offline');}});await assert.rejects(n.sources(),e=>e.code==='network');
  /* an image of another type is refused */
  const img=fake(200,{size:10,type:'text/html'});await assert.rejects(B.client({fetchFn:img.fetchFn}).figure('/api/problem-bank/figures/'+FID),e=>e.code==='invalid_image');
});

const Q={id:QID,source:{id:SRC,title:'Irodov Problems'},original_number:'1.23',
  versions:[{language:'en',text:'Find $h$.'},{language:'ko',text:'$h$를 구하시오.'}],selected_version:{language:'ko',text:'$h$를 구하시오.'},
  figures:[{url:'/api/problem-bank/figures/'+FID,figure_review_status:'source_verified'},{url:'/api/problem-bank/figures/'+FID,figure_review_status:'pending'},{url:'https://x/y',figure_review_status:'source_verified'}]};

test('a bank problem becomes the paper\'s own problem with its source, figures, solution and origin',()=>{
  const sol=B.pickSolution({solutions:[{authorship:'source',versions:[{language:'en',text:'h = v^2/2g'}]},{versions:[{language:'ko',text:'$h=v_0^2/2g$'}]}]},'ko');
  assert.equal(sol.text,'$h=v_0^2/2g$','the page\'s language first');
  const figs=[{src:'data:image/png;base64,AAAA',w:10,h:5},{src:'data:image/png;base64,BBBB',w:10,h:5}];
  const own=B.fromBank(Q,{lang:'ko',sol,figs});
  assert.equal(own.q,'$h$를 구하시오.');assert.equal(own.sol,'$h=v_0^2/2g$');
  assert.deepEqual(own.source,{kind:'cited',text:'Irodov Problems 1.23번'});assert.deepEqual(own.origin,{kind:'bank',id:QID,lang:'ko'});
  assert.deepEqual(own.fig,figs[0]);assert.deepEqual(own.figs,[figs[1]]);assert.equal(B.isMembersOnly(own),false);
  assert.equal(B.fromBank(Q,{lang:'en'}).q,'Find $h$.');assert.equal(B.sourceText(Q,'en'),'Irodov Problems, No. 1.23');
  /* only admitted figures by the bank's own URL */
  assert.equal(B.figureList(Q).length,1);
  /* the other language when the page's is missing; nothing without text */
  assert.equal(B.fromBank({...Q,versions:[{language:'en',text:'Only English'}],selected_version:null},{lang:'ko'}).origin.lang,'en');
  assert.equal(B.fromBank({...Q,versions:[],selected_version:null},{lang:'ko'}),null);
  assert.equal(B.fromBank({...Q,id:'q_bad'},{lang:'ko'}),null);
  assert.ok(B.fromBank({...Q,versions:[{language:'ko',text:'x'.repeat(20000)}],selected_version:null}).q.length<=12000);
});

test('a members-only textbook problem is marked members-only, and only the media a member may read are used',()=>{
  const row={book:{id:'savchenko',title:'Savchenko'},ordinal:4,number:'1.1.4',ko:{text:'기차가 달린다.'},en:{text:'A train moves.'},
    media:[{kind:'question_crop',url:'/api/problem-bank/private-textbooks/books/savchenko/questions/4/media/1'},{kind:'figure',url:'/api/problem-bank/private-textbooks/books/savchenko/questions/4/media/2'},
      {kind:'source_page',url:'/api/problem-bank/private-textbooks/books/savchenko/questions/4/media/3'},{kind:'figure',url:'https://elsewhere/x.webp'}],
    credit:{source_url:'https://savchenkosolutions.com/en/1.1.4'}};
  assert.deepEqual(B.textbookMedia(row,true).map(m=>m.url.slice(-1)),['2'],'with text: the figure only');
  assert.deepEqual(B.textbookMedia(row,false).map(m=>m.url.slice(-1)),['1','2'],'without text: the question crop and the figure, never a whole page');
  const own=B.fromTextbook(row,{lang:'ko',figs:[{src:'data:image/webp;base64,AAAA',w:5,h:5}]});
  assert.equal(own.q,'기차가 달린다.');assert.deepEqual(own.origin,{kind:'textbook',book:'savchenko',ordinal:4,members:true,lang:'ko'});
  assert.equal(own.source.text,'Savchenko 1.1.4 (CC BY-SA 4.0, https://savchenkosolutions.com/en/1.1.4)');
  assert.ok(B.isMembersOnly(own));assert.equal(B.fromTextbook(row,{lang:'en'}).q,'A train moves.');
  assert.equal(B.fromTextbook({...row,ko:null,en:null},{lang:'ko'}),null,'no text and no picture: nothing to add');
  assert.equal(B.fromTextbook({...row,book:{id:'../x'}},{}),null);
});

test('teach.js keeps members-only problems out of sharing and keeps the origin through storage and the writer',()=>{
  const t=read('teach.js');
  assert.match(t,/const sharePayload=\(\)=>SM\(\)\.paperPayload\(\{\.\.\.paper,items:paper\.items\.filter\(x=>!membersOnly\(x\)\)\},lang\);/);
  assert.match(t,/paper\.items\.filter\(p=>!membersOnly\(p\)\)\.map\(async p=>/,'nor in the share thumbnail');
  assert.match(t,/og\.kind==='textbook'[^\n]*members:true/,'storage keeps the mark');
  assert.match(t,/prev\.origin\?\{origin:prev\.origin\}/,'the writer keeps the mark');
  assert.doesNotMatch(read('exam-bank.js'),/localStorage|\?token=|access_token=/);
});
