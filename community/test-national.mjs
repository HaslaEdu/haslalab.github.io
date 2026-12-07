import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {readPublicPosts, readPublicBoards, isNational} from './src/public-data.js';

function setup(){
  const db=new DatabaseSync(':memory:');
  db.exec(`CREATE TABLE users(id INTEGER PRIMARY KEY,nickname TEXT,avatar TEXT,deleted INTEGER DEFAULT 0);
    CREATE TABLE posts(id INTEGER PRIMARY KEY,board TEXT NOT NULL,tag TEXT,lang TEXT,user_id INTEGER,title TEXT,body TEXT,created_at INTEGER,updated_at INTEGER,views INTEGER DEFAULT 0,n_comments INTEGER DEFAULT 0,n_likes INTEGER DEFAULT 0,n_dislikes INTEGER DEFAULT 0);
    CREATE TABLE notice_pins(post_id INTEGER PRIMARY KEY,pinned_at INTEGER);
    INSERT INTO users(id,nickname) VALUES(1,'kim'),(2,'tanaka');
    INSERT INTO posts(board,tag,lang,user_id,title,body,created_at) VALUES('free','gen','ko',1,'전체 글','모두에게',10),('n-kr','gen','ko',1,'우리끼리','한국만',11),('n-jp','gen','en',2,'日本だけ','x',12);`);
  return {DB:{async batch(s){const o=[];for(const x of s)o.push(await x.all());return o;},prepare(sql){let a=[];return{bind(...x){a=x;return this;},async first(){return db.prepare(sql).get(...a)||null;},async all(){return{results:db.prepare(sql).all(...a)};}};}}};
}
const U=q=>new URL('https://x/api/posts?'+q);

test('country boards are named n-<country>',()=>{
  assert.ok(isNational('n-kr'));for(const b of ['free','g-kpho','n-kor','n-','N-KR',null])assert.ok(!isNational(b),String(b));
});
test('public lists and board counts leave country boards out; a country board cannot be read publicly',async()=>{
  const {DB}=setup();
  const all=await readPublicPosts(DB,U('lang=all&nl=ko'),100);
  assert.deepEqual(all.posts.map(p=>p.title),['전체 글']);
  const boards=await readPublicBoards(DB,U('lang=all'),100);
  assert.deepEqual(boards.boards.map(b=>b.board),['free']);
  await assert.rejects(readPublicPosts(DB,U('board=n-kr&lang=all'),100),e=>e.code==='bad_board');
});
test('the member route reads only its own country board',async()=>{
  const {DB}=setup();
  const kr=await readPublicPosts(DB,U('board=n-kr&lang=all&nl=ko'),100,'n-kr');
  assert.deepEqual(kr.posts.map(p=>p.title),['우리끼리']);
  await assert.rejects(readPublicPosts(DB,U('board=n-jp&lang=all'),100,'n-kr'),e=>e.code==='bad_board');
});
test('the server guards every way into a country post, and translation and profiles skip them',()=>{
  const src=fs.readFileSync(new URL('./src/index.js',import.meta.url),'utf8');
  assert.match(src,/if \(p === "\/api\/national\/posts" && m === "GET"\)/);
  assert.equal((src.match(/await guardNational\(env, me,/g)||[]).length,4,'write, read, vote, comment');
  assert.match(src,/WHERE p\.user_id=\? AND p\.board NOT LIKE 'n-%'/);
  const tr=fs.readFileSync(new URL('./src/community-translate.js',import.meta.url),'utf8');
  assert.equal((tr.match(/board NOT LIKE 'n-%'/g)||[]).length,2);
});
