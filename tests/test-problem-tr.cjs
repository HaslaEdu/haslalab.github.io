/* Problem translations written ahead of time (tools/i18n/problem-tr): the batches are current, the page's key is the
   exporter's key, and the import refuses a translation that changes the math. */
const test=require('node:test'),assert=require('node:assert'),fs=require('node:fs'),path=require('node:path'),{execFileSync,spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),S=require('../tools/i18n/problem-tr/segments.cjs');
test('the translation batches are up to date',()=>{execFileSync('node',['tools/i18n/problem-tr/export.mjs','--check'],{cwd:root});});
test('the key is the first 32 hex digits of SHA-256, as practice.js computes it',()=>{
  assert.strictEqual(S.keyOf('abc'),'ba7816bf8f01cfea414140de5dae2223');
  const js=fs.readFileSync(path.join(root,'practice.js'),'utf8');
  assert.match(js,/slice\(0,16\)\.map\(b=>b\.toString\(16\)\.padStart\(2,'0'\)\)/);
  assert.match(js,/await staticTranslate\(state\.lang,texts\)/);
});
test('import accepts a faithful line and refuses changed math',()=>{
  const b=fs.readFileSync(path.join(root,'tools/i18n/problem-tr/batches/batch-01.jsonl'),'utf8').split('\n').filter(Boolean).map(JSON.parse);
  const x=b.find(l=>/\$[^$]+\$/.test(l.text)&&l.from==='ko');assert.ok(x);
  const dir=path.join(root,'tools/i18n/problem-tr/results/xx-test'),lang=path.join(root,'tools/i18n/problem-tr/results/en');
  const had=fs.existsSync(lang),f=path.join(lang,'batch-01.zz-test.jsonl');
  fs.mkdirSync(lang,{recursive:true});
  try{
    const math=x.text.match(/\$\$[\s\S]+?\$\$|\$[^$\n]+?\$/g).join(' ');
    fs.writeFileSync(f,JSON.stringify({k:x.k,t:'Translated '+math})+'\n');
    assert.strictEqual(spawnSync('node',['tools/i18n/problem-tr/import.mjs','--check'],{cwd:root}).status,0);
    fs.writeFileSync(f,JSON.stringify({k:x.k,t:'Translated $x$'})+'\n');
    const r=spawnSync('node',['tools/i18n/problem-tr/import.mjs','--check'],{cwd:root,encoding:'utf8'});
    assert.notStrictEqual(r.status,0);assert.match(r.stderr,/math differs/);
  }finally{fs.rmSync(f,{force:true});if(!had)fs.rmSync(lang,{recursive:true,force:true});void dir;}
});
