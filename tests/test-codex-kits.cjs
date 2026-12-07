/* The Codex work kits are current and their checkers pass on the results in the repository. */
const test=require('node:test'),{execFileSync}=require('node:child_process'),path=require('node:path');
const root=path.resolve(__dirname,'..'),run=(...a)=>execFileSync('node',a,{cwd:root,encoding:'utf8'});
test('archive rating batches are up to date',()=>{run('tools/problemset/codex/export.mjs','--check');});
test('archive rating results pass the check',()=>{run('tools/problemset/codex/import.mjs','--check');});
test('problem translation results pass the check',()=>{run('tools/i18n/problem-tr/import.mjs','--check');});
