/* Exam templates (exam-template.js): cleaning what comes in, the notation, reading a page from its pixels, merging the
   pixels' measures with the photo reader's reading, and laying a paper out in a template. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const E=require('../exam-template.js');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');

/* a synthetic scanned page, w × h, white; helpers draw ink */
function page(w=420,h=594){const g=new Uint8Array(w*h).fill(250);const rect=(x0,y0,x1,y1,v=20)=>{for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)g[y*w+x]=v;};return {g,w,h,rect};}
function exam({columns=2,rule=true,box=true}={}){
  const p=page();
  if(box){p.rect(40,40,380,41);p.rect(40,99,380,100);p.rect(40,40,41,100);p.rect(379,40,380,100);}
  p.rect(150,55,270,62);p.rect(250,85,370,90);                       // title and the name fields
  /* lines of words: ink with gaps, as printed text is, never one solid run */
  const words=(x0,x1,y)=>{for(let x=x0;x<=x1;x+=24)p.rect(x,y,Math.min(x1,x+17),y+4);};
  for(let y=120;y<540;y+=12){if(columns===2){words(40,195,y);words(225,380,y);}else words(40,380,y);}
  if(rule&&columns===2)p.rect(210,115,210,545);
  p.rect(200,560,220,564);                                            // the page number
  return p;
}

test('clean keeps the known shape: unknown keys dropped, values in range, defaults for the rest',()=>{
  const t=E.clean({format:'x',paper:'Tabloid',margins:{top:-3,right:99,bottom:'12',left:15},columns:3,header:{style:'fancy',fields:['name','name','shoe','grade'],title:'T'.repeat(500)},
    numbering:'<b>',points:{wrap:'round',unit:'점',place:'end'},choices:'ㄱ.',space:'lines',spaceMm:5,footer:{page:'roman',text:'x'},evil:'<script>'});
  assert.equal(t.format,'haslalab-paper-template');assert.equal(t.paper,'A4');
  assert.deepEqual(t.margins,{top:5,right:40,bottom:12,left:15});assert.equal(t.columns,2);
  assert.equal(t.header.style,'box');assert.deepEqual(t.header.fields,['name','grade']);assert.equal(t.header.title.length,120);
  assert.equal(t.numbering,'1.');assert.deepEqual(t.points,{wrap:'round',unit:'점',place:'end'});assert.equal(t.choices,'ㄱ.');
  assert.equal(t.space,'lines');assert.equal(t.spaceMm,10);assert.deepEqual(t.footer,{page:'dash',text:'x'});assert.ok(!('evil' in t));
  assert.deepEqual(E.clean(null),E.blank());assert.ok(E.isTemplate(E.blank()));assert.ok(!E.isTemplate({format:'haslalab-paper'}));
});

test('numbering, point notation and choice marks',()=>{
  assert.deepEqual(E.NUMBERING.map(s=>E.numberLabel(s,7)),['7.','7)','(7)','[7]','Q7.','문 7.','7번']);
  assert.equal(E.pointsLabel({wrap:'square',unit:'점'},3),'[3점]');assert.equal(E.pointsLabel({wrap:'round',unit:'pts'},2.5),'(2.5 pts)');
  assert.equal(E.pointsLabel({wrap:'plain',unit:'points'},1),'1 point');assert.equal(E.pointsLabel({wrap:'none',unit:'점'},3),'');
  assert.deepEqual([0,1,2].map(i=>E.choiceMark('①',i)),['①','②','③']);assert.deepEqual([0,1].map(i=>E.choiceMark('(A)',i)),['(A)','(B)']);
  assert.equal(E.choiceMark('ㄱ.',2),'ㄷ.');assert.equal(E.choiceMark('a)',1),'b)');
});

test('analyze measures the margins, a boxed header and two columns with a rule from the pixels',()=>{
  const p=exam(),r=E.analyze(p.g,p.w,p.h);
  assert.equal(r.fields.paper,'A4');assert.equal(r.fields.orientation,'portrait');assert.equal(r.sure.margins,true);
  assert.ok(Math.abs(r.fields.margins.left-20)<1.5&&Math.abs(r.fields.margins.top-20)<1.5,JSON.stringify(r.fields.margins));
  assert.ok(Math.abs(r.fields.margins.right-19.5)<1.5,'right margin '+r.fields.margins.right);
  assert.equal(r.fields.header.style,'box');assert.equal(r.sure.header,true);
  assert.equal(r.fields.columns,2);assert.equal(r.fields.rule,true);assert.equal(r.sure.columns,true);
  /* the page number apart from the body is a footer, and the bottom margin reaches past it */
  assert.equal(r.fields.footer.page,'plain');assert.ok(Math.abs(r.fields.margins.bottom-23)<1.5,'bottom '+r.fields.margins.bottom);
});

test('analyze tells one column from two, and a gutter without a rule',()=>{
  const one=exam({columns:1,rule:false,box:false}),r1=E.analyze(one.g,one.w,one.h);
  assert.equal(r1.fields.columns,1);assert.equal(r1.fields.rule,false);assert.equal(r1.fields.header.style,'plain');
  const gut=exam({rule:false}),r2=E.analyze(gut.g,gut.w,gut.h);
  assert.equal(r2.fields.columns,2);assert.equal(r2.fields.rule,false);
  /* a page of another shape: the size is not sure, and nothing is measured from a blank page */
  const wide=page(500,500),r3=E.analyze(wide.g,500,500);assert.deepEqual(r3.fields,{});
  const sq=exam();const r4=E.analyze(sq.g.subarray(0,420*420),420,420);assert.equal(r4.sure.margins,false);
});

test('merge: measured geometry wins, the reader fills the header and notation, and doubts are named',()=>{
  const p=exam(),local=E.analyze(p.g,p.w,p.h);
  const read=E.fromRead({paper:'B4',columns:1,header:{style:'lines',school:'하슬라고',title:'기말고사',fields:['class','number','name']},numbering:'(1)',
    points:{wrap:'round',unit:'점',place:'end'},choices:'(1)',space:'box',spaceMm:40,footer:{page:'slash',text:''},unsure:['numbering']});
  const m=E.merge(local,read);
  assert.equal(m.template.paper,'B4','the reader names the sheet');
  assert.equal(m.template.columns,2,'the pixels saw two columns with a rule');
  assert.ok(m.unsure.includes('columns'),'the two disagreed');
  assert.equal(m.template.header.style,'box','the measured header style');assert.equal(m.template.header.title,'기말고사');
  assert.deepEqual(m.template.header.fields,['class','number','name']);assert.equal(m.template.numbering,'(1)');assert.ok(m.unsure.includes('numbering'));
  assert.equal(m.template.space,'box');assert.equal(m.template.footer.page,'slash');
  assert.ok(Math.abs(m.template.margins.left-20)<1.5);assert.ok(!m.unsure.includes('margins'));
  /* without the reader: what was measured, and everything else marked for the teacher */
  const only=E.merge(local,null);
  assert.equal(only.template.columns,2);assert.deepEqual(only.unsure,['paper','header','numbering','points','choices','space','footer']);
});

test('render lays a paper out in the template: its header fields, numbering, points, marks, space and page rule',()=>{
  const t=E.clean({paper:'B4',margins:{top:18,right:14,bottom:16,left:14},columns:2,rule:true,header:{style:'box',school:'하슬라고',fields:['grade','class','number','name'],time:true,total:true},
    numbering:'(1)',points:{wrap:'round',unit:'점',place:'after'},choices:'(A)',space:'lines',spaceMm:24,footer:{page:'slash',text:'하슬라고 "물리"'}});
  const r=E.render(t,{title:'<b>기말</b>',minutes:'50'},[{qHtml:'<p>Q1</p>',choices:['a','b'],pts:3,mc:true},{qHtml:'<p>Q2</p>',choices:[],pts:4.5,mc:false}],'ko');
  assert.match(r.html,/&lt;b&gt;기말&lt;\/b&gt;/,'the title is escaped');assert.match(r.html,/하슬라고/);
  assert.deepEqual([...r.html.matchAll(/<th>([^<]+)<\/th>/g)].map(x=>x[1]),['학년','반','번호','이름']);
  assert.match(r.html,/class="tp-no">\(1\)<\/span><span class="tp-pts">\(3점\)/);assert.match(r.html,/\(2\)<\/span><span class="tp-pts">\(4\.5점\)/);
  assert.match(r.html,/<b>\(A\)<\/b> a<\/span><span><b>\(B\)<\/b> b/);
  assert.equal((r.html.match(/tp-space tp-lines/g)||[]).length,1,'answer space under the written problem only');
  assert.match(r.html,/50분 · 총점 7\.5점/);assert.match(r.html,/tp-body tp-two tp-rule/);
  assert.match(r.pageCss,/size:257mm 364mm;margin:18mm 14mm 16mm 14mm/);assert.match(r.pageCss,/counter\(page\) " \/ " counter\(pages\)/);
  assert.match(r.pageCss,/@bottom-left\{content:"하슬라고 \\"물리\\""/,'footer text quoted for CSS');
  assert.match(r.css('#x'),/#x \.tp-body\.tp-two\{column-count:2/);
  const land=E.render(E.clean({paper:'A3',orientation:'landscape',columns:1,space:'none',points:{wrap:'none'},footer:{page:'none'}}),{},[{qHtml:'q',pts:3}],'en');
  assert.deepEqual(land.size,[420,297]);assert.doesNotMatch(land.pageCss,/bottom-center/);assert.doesNotMatch(land.html,/tp-pts|tp-space/);
  assert.equal(E.describe(t,'ko'),'B4 · 2단 · (1) · (3점)');assert.equal(E.describe(E.blank('en'),'en'),'A4 · 2 columns · 1. · [3 pts]');assert.equal(E.blank().points.unit,'점');
});

test('the builder loads the template and bank scripts before teach.js, and pdf.js only from cdnjs',()=>{
  const html=read('teach.html');
  const at=f=>html.indexOf('src="'+f);
  assert.ok(at('exam-template.js')>0&&at('exam-bank.js')>0&&at('exam-template.js')<at('teach.js')&&at('exam-bank.js')<at('teach.js'));
  assert.match(html,/script-src 'self' https:\/\/cdnjs\.cloudflare\.com;/);assert.match(html,/connect-src 'self' https:\/\/\*\.haslalab\.workers\.dev;/);
  assert.match(read('teach.js'),/cdnjs\.cloudflare\.com\/ajax\/libs\/pdf\.js\/3\.11\.174\//);
  assert.doesNotMatch(read('exam-template.js'),/\beval\s*\(|new Function\s*\(|fetch\(|document\./);
});
