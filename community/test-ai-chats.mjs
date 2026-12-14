import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {createAiChatsRouter, AI_CHAT_MAX} from './src/ai-chats.js';

class H extends Error{constructor(status,code){super(code);this.status=status;this.code=code;}}
function setup(){
  const db=new DatabaseSync(':memory:');
  const D1={async batch(s){const out=[];for(const x of s)out.push(await x.all());return out;},prepare(sql){let args=[];return{bind(...a){args=a;return this;},
    async first(){return db.prepare(sql).get(...args)||null;},async all(){return{results:db.prepare(sql).all(...args)};},async run(){const r=db.prepare(sql).run(...args);return{meta:{changes:Number(r.changes)}};}};}};
  const env={DB:D1},clock={t:1_800_000_000};
  const route=createAiChatsRouter({HttpError:H,needUser:u=>{if(!u)throw new H(401,'login_required');return u;},limit:async()=>{},now:()=>clock.t});
  const call=(m,path,body,me,q='')=>route(path,m,body||{},me,env,new URL('https://x'+path+q));
  return {db,clock,call};
}
const T=1_800_000_000_000;
const msgs=n=>[{role:'user',content:'q'+n,photos:['data:image/jpeg;base64,AAAA']},{role:'assistant',content:'a'+n,sources:[{title:'t',url:'https://e.org'},{title:'bad',url:'javascript:x'}]}];

test('a chat saved on one device is listed on another, text only, per account',async()=>{
  const {call}=setup(),a={id:1},b={id:2};
  await assert.rejects(call('GET','/api/me/ai-chats',null,null),{status:401});
  await call('POST','/api/me/ai-chats/cabc123',{at:T+1000,messages:msgs(1)},a);
  const r=await call('GET','/api/me/ai-chats',null,a);
  assert.equal(r.chats.length,1);assert.equal(r.chats[0].id,'cabc123');
  assert.equal(r.chats[0].messages[0].photos,1);assert.equal(JSON.stringify(r).includes('base64'),false);
  assert.equal(r.chats[0].messages[1].sources[1].url,'');
  assert.equal((await call('GET','/api/me/ai-chats',null,b)).chats.length,0);
});
test('an older copy does not replace a newer one; a deletion is remembered',async()=>{
  const {call}=setup(),a={id:1};
  await call('POST','/api/me/ai-chats/cabc123',{at:T+2000,messages:msgs(2)},a);
  const old=await call('POST','/api/me/ai-chats/cabc123',{at:T+1000,messages:msgs(1)},a);assert.equal(old.kept,false);
  assert.equal((await call('GET','/api/me/ai-chats',null,a)).chats[0].messages[0].content,'q2');
  await call('DELETE','/api/me/ai-chats/cabc123',null,a,'?at='+(T+3000));
  const r=await call('GET','/api/me/ai-chats',null,a);assert.equal(r.chats.length,0);assert.deepEqual(r.deleted,[{id:'cabc123',at:T+3000}]);
  await call('POST','/api/me/ai-chats/cabc123',{at:T+2500,messages:msgs(1)},a);
  assert.equal((await call('GET','/api/me/ai-chats',null,a)).chats.length,0);
});
test('bad input is refused; only the newest chats are kept',async()=>{
  const {call}=setup(),a={id:1};
  await assert.rejects(call('POST','/api/me/ai-chats/x',{at:T+1,messages:msgs(1)},a),{status:400});
  await assert.rejects(call('POST','/api/me/ai-chats/cabcd1',{at:T+1,messages:[]},a),{status:400});
  await assert.rejects(call('POST','/api/me/ai-chats/cabcd1',{at:'x',messages:msgs(1)},a),{status:400});
  for(let i=0;i<AI_CHAT_MAX+5;i++)await call('POST','/api/me/ai-chats/cn'+String(i).padStart(4,'0'),{at:T+1000+i,messages:msgs(i)},a);
  const r=await call('GET','/api/me/ai-chats',null,a);assert.equal(r.chats.length,AI_CHAT_MAX);assert.equal(r.chats[0].id,'cn'+String(AI_CHAT_MAX+4).padStart(4,'0'));
});
