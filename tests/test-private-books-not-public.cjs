/* The members-only textbooks never reach public pages: no static page, sitemap or SEO builder reads the problem bank
   (whose search returns them only to verified members), and the committed rating ledgers hold no book text. */
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const walk=d=>fs.readdirSync(path.join(root,d),{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(d,e.name)):[path.join(d,e.name)]);

test('SEO builders and sitemaps never read the problem bank or the private textbooks',()=>{
  for(const f of [...walk('tools/seo'),'build_seo.js']){
    const s=read(f);assert.doesNotMatch(s,/problem-bank|private-textbooks|haslalab-problem-bank/,f);
  }
  for(const f of fs.readdirSync(root).filter(f=>/^sitemap.*\.xml$/.test(f))){
    const s=read(f);assert.doesNotMatch(s,/problem-bank|private-textbooks|q_[0-9a-f]{64}|src_[0-9a-f]{64}/,f);
  }
});

test('the committed rating ledgers carry ratings only, no statement text',()=>{
  const dir='tools/problem-bank/private-books/ratings';
  for(const f of fs.readdirSync(path.join(root,dir)).filter(f=>f.endsWith('.jsonl'))){
    for(const line of read(path.join(dir,f)).split('\n').filter(Boolean)){
      const x=JSON.parse(line);
      assert.deepEqual(Object.keys(x).sort(),['book','field','locator','rating','read','tags','why'],f);
      assert.ok(x.why.length<=300&&x.locator.length<=200,f);
    }
  }
});
