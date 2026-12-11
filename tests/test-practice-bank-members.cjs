/* Members-only textbooks in today's set: practice.js sends a signed-in learner's session with every problem-bank read,
   so the bank (which decides membership on the server) returns the members-only books to verified members, and
   bookItems() takes whatever textbook problems the bank returns. Anonymous reads carry no credentials at all. */
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const js=fs.readFileSync(path.join(__dirname,'..','practice.js'),'utf8');

function bankGetWith(tok){
  const src=/async function bankGet\(path\)\{[^\n]+\}/.exec(js)[0],calls=[];
  const ctx={BANK_API:'https://bank.test',token:()=>tok,calls,fetch:async(url,init)=>{calls.push({url,init});return {ok:true,json:async()=>({items:[]})};}};
  vm.runInNewContext(src+';this.bankGet=bankGet;',ctx);
  return ctx;
}

test('anonymous bank reads send no credentials',async()=>{
  const c=bankGetWith('');await c.bankGet('/api/problem-bank/search?kind=book');
  assert.equal(c.calls.length,1);assert.equal(c.calls[0].url,'https://bank.test/api/problem-bank/search?kind=book');
  assert.equal(c.calls[0].init.headers.Authorization,undefined);assert.equal(c.calls[0].init.credentials,'omit');
});

test('a signed-in learner\'s bank reads carry the session, so a verified member gets the members-only books',async()=>{
  const tok='t'.repeat(40),c=bankGetWith(tok);await c.bankGet('/api/problem-bank/search?kind=book');
  assert.equal(c.calls[0].init.headers.Authorization,'Bearer '+tok);assert.equal(c.calls[0].init.credentials,'omit','no cookies, only the bearer');
});

test('bookItems reads textbook problems through bankGet and caches them per session',()=>{
  const body=js.slice(js.indexOf('async function bookItems(key,L){'),js.indexOf('async function levelItems(key){'));
  assert.match(body,/const ck0=key\+\(token\(\)\?':member':''\)/,'signing in or out does not reuse the other session\'s list');
  assert.match(body,/bankGet\('\/api\/problem-bank\/search\?'\+q\)/);
  assert.match(body,/kind:'book'/);
  assert.match(body,/return state\.books\[ck0\]=pages\.flat\(\)/);
  assert.doesNotMatch(body,/visibility|members/,'no client-side admission: the server decides');
});
