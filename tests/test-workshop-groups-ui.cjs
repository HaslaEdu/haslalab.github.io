/* A class's or club's own page (practice.js, #/classes): its 자료 and 구성원 tabs drawn by workshop-class-storage.js. The
   shared materials of one group and sharing from one's own storage; the group's members, the owner's roles and invite
   permission, the invite codes only for the owner and the members granted it, and the invite code dialog. The shared
   storage is gone from the Workshop storage page (#/workshop/storage), whose old group and code links open #/classes. */
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {JSDOM}=require('node:module').createRequire(path.resolve(__dirname,'../community/package.json'))('jsdom');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const source=read('workshop-class-storage.js');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const flush=async(n=8)=>{for(let i=0;i<n;i++)await new Promise(r=>setTimeout(r,0));};

const DETAIL={group:{id:3,name:'물리 동아리',description:'월요일 실험',created_at:1_790_000_000,approval:false,role:'owner',can_invite:true,owner:{nickname:'박선생',avatar:'avKeyPark1'},
    member_count:3,seats:31,storage:{used:3*1048576,files:4,shares:2,quota:100*1048576},legacy_code:true,class_code:'ABC234'},
  members:[{nickname:'박선생',avatar:'avKeyPark1',role:'owner',can_invite:true,joined_at:1_790_000_000,last_active_at:1_800_000_000,me:true},
    {nickname:'민지',avatar:null,role:'admin',can_invite:true,joined_at:1_790_100_000,last_active_at:null,me:false},
    {nickname:'<img src=x onerror=alert(1)>',avatar:null,role:'member',can_invite:false,joined_at:1_790_200_000,last_active_at:1_799_000_000,me:false}],
  invites:[{id:'1b9d6bcd-bbfd-4b2d-9b5d-ab8dfbbd4bed',hint:'AB··-····',created_at:1_799_000_000,expires_at:1_800_600_000,max_uses:50,uses:3,created_by:'박선생'}],
  requests:[{nickname:'서준',avatar:'avKeySeo99',requested_at:1_799_500_000}]};
const SHARES=[{id:'0b9d6bcd-bbfd-4b2d-9b5d-ab8dfbbd4bed',class_id:3,kind:'assignment',title:'진자 과제',instructions:'2번까지',due_at:1_800_600_000,created_at:1_799_000_000,group_name:'물리 동아리',mine:true,owner:'박선생',file_count:1},
  {id:'2b9d6bcd-bbfd-4b2d-9b5d-ab8dfbbd4bed',class_id:3,kind:'resource',title:'<b>실험 노트</b>',instructions:'',due_at:null,created_at:1_799_100_000,group_name:'물리 동아리',mine:false,owner:'민지',file_count:2}];

function page({part='people',detail=DETAIL,routes={},group=3}={}){
  const dom=new JSDOM('<!doctype html><body><div id="host"></div></body>',{url:'https://haslalab.org/practice.html?embed=1&mode=class',runScripts:'outside-only'});
  const w=dom.window;
  if(!w.HTMLDialogElement.prototype.showModal)w.HTMLDialogElement.prototype.showModal=function(){this.open=true;};
  w.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new w.Event('close'));};
  w.confirm=()=>true;
  const calls=[],gone=[];
  const api=async(method,p,body)=>{
    calls.push(JSON.parse(JSON.stringify([method,p,body??null])));
    const key=method+' '+p;
    if(routes[key])return routes[key](body);
    if(key==='GET /workshop/storage/shared?class_id='+group)return{shares:SHARES};
    if(key==='GET /workshop/storage')return{files:[{id:'f'.repeat(32),name:'pendulum.pdf',folder:'Club'}],folders:['Club']};
    if(/^GET \/workshop\/storage\/groups\/\d+$/.test(key))return detail;
    return{ok:true};
  };
  w.eval(source);
  const host=w.document.getElementById('host');
  const av=(name,cls,key)=>key?`<img class="cmav ${cls}" src="https://api.test/api/avatar/${key}" alt="">`:`<span class="cmav ${cls}">${esc([...String(name)][0])}</span>`;
  w.HL_WS_CLASS_STORAGE({host,root:w.document.body,api,fetchFile:async()=>{},text:(ko)=>ko,esc,error:c=>'error:'+c,here:()=>true,av,group,part,onGone:n=>gone.push(n)});
  return{w,root:host,calls,gone,doc:w.document};
}

test('addresses: ?class= or ?group= names the class, ?invite= or ?code= the invite code',()=>{
  const {w}=page();
  const R=w.HL_WS_CLASS_STORAGE.route;
  const plain=x=>JSON.parse(JSON.stringify(x));
  assert.deepEqual(plain(R('#/classes?class=12')),{group:12,code:''});
  assert.deepEqual(plain(R('#/workshop/storage?group=12')),{group:12,code:''});
  assert.deepEqual(plain(R('#/classes?invite=abcd-ef23')),{group:null,code:'ABCD-EF23'});
  assert.deepEqual(plain(R('#/workshop/storage?code=ABCDEF23')),{group:null,code:'ABCD-EF23'});
  assert.deepEqual(plain(R('#/classes?class=x&invite=<script>')),{group:null,code:''});
  assert.equal(w.HL_WS_CLASS_STORAGE.formatCode('ab cd e'),'ABCD-E');
  assert.equal(w.HL_WS_CLASS_STORAGE.codeOk('ABCD-EF2O'),false,'O is not in the alphabet');
});

test('자료: the class\'s own shares, opened to its files; sharing a file of one\'s storage into this class',async()=>{
  const {root,calls,doc}=page({part:'files',routes:{'GET /workshop/storage/shared/2b9d6bcd-bbfd-4b2d-9b5d-ab8dfbbd4bed':()=>({files:[{id:'a'.repeat(32),name:'노트.pdf',mime:'application/pdf'}]})}});
  await flush();
  assert.ok(calls.some(c=>c[1]==='/workshop/storage/shared?class_id=3'),'only this class\'s shares');
  const items=[...root.querySelectorAll('[data-share]')];
  assert.equal(items.length,2);
  assert.match(items[0].textContent,/진자 과제/);assert.match(items[0].textContent,/과제/);assert.match(items[0].textContent,/2번까지/);
  assert.ok(items[0].querySelector('[data-revoke]'),'one\'s own share can be withdrawn');
  assert.ok(!items[1].querySelector('[data-revoke]'));
  assert.ok(!items[1].querySelector('b'),'a title is text, not markup');
  items[1].open=true;items[1].dispatchEvent(new root.ownerDocument.defaultView.Event('toggle'));await flush();
  assert.equal(items[1].querySelector('ul button').textContent,'노트.pdf');
  /* share from my storage: a member who is not the owner shares materials only */
  root.querySelector('[data-share-new]').click();await flush();
  const dialog=doc.querySelector('dialog.ws-share-dialog');
  assert.ok(dialog&&dialog.open);
  const f=dialog.querySelector('form').elements;
  assert.deepEqual([...f.pick.options].map(o=>o.value),['d:Club','f:'+'f'.repeat(32)]);
  assert.deepEqual([...f.kind.options].map(o=>o.value),['resource','assignment'],'the owner may set an assignment');
  f.pick.value='f:'+'f'.repeat(32);f.pick.dispatchEvent(new root.ownerDocument.defaultView.Event('change'));
  assert.equal(f.title.value,'pendulum.pdf');
  dialog.querySelector('form').requestSubmit();await flush();
  assert.deepEqual(calls.find(c=>c[0]==='POST'&&c[1]==='/workshop/storage/shared')[2],{class_id:3,kind:'resource',title:'pendulum.pdf',instructions:'',file_id:'f'.repeat(32)});
  assert.match(root.querySelector('[data-shared-status]').textContent,/공유했습니다/);
});

test('자료 for a member: no assignment type in the share dialog',async()=>{
  const member={...DETAIL,group:{...DETAIL.group,role:'member',can_invite:false}};
  const {root,doc}=page({part:'files',detail:member});
  await flush();
  root.querySelector('[data-share-new]').click();await flush();
  assert.deepEqual([...doc.querySelector('dialog.ws-share-dialog select[name=kind]').options].map(o=>o.value),['resource']);
});

test('구성원 for the owner: members with faces, roles and the invite permission; codes, requests, settings, transfer and delete',async()=>{
  const {root,calls,gone}=page();
  await flush();
  assert.ok(calls.some(c=>c[0]==='GET'&&c[1]==='/workshop/storage/groups/3'));
  const rows=[...root.querySelectorAll('[data-wsg-members] li')];
  assert.equal(rows.length,3);
  assert.match(rows[0].textContent,/박선생/);assert.match(rows[0].textContent,/소유자/);assert.match(rows[0].textContent,/\(나\)/);
  assert.equal(rows[0].querySelector('img').getAttribute('src'),'https://api.test/api/avatar/avKeyPark1');
  assert.equal(rows[1].querySelector('[data-wsg-role]').value,'admin');
  assert.ok(!rows[2].querySelector('img[src="x"]'),'a nickname is text, not markup');
  assert.match(rows[2].innerHTML,/&lt;img src=x/);
  assert.ok(!rows[0].querySelector('[data-wsg-perm]')&&!rows[0].querySelector('[data-wsg-remove]'));
  assert.equal(rows[1].querySelector('[data-wsg-perm]').checked,true);assert.equal(rows[2].querySelector('[data-wsg-perm]').checked,false);
  assert.match(root.textContent,/공유 자료 3\.0 MB \/ 100\.0 MB/);
  assert.match(root.textContent,/AB로 시작하는 코드/);assert.match(root.textContent,/3\/50회 사용/);assert.match(root.textContent,/ABC234/);
  /* the owner gives the invite permission in the member list */
  const perm=rows[2].querySelector('[data-wsg-perm]');perm.checked=true;perm.dispatchEvent(new perm.ownerDocument.defaultView.Event('change'));await flush();
  assert.deepEqual(calls.find(c=>c[0]==='PATCH'&&c[1].includes('/members/')),['PATCH','/workshop/storage/groups/3/members/'+encodeURIComponent('<img src=x onerror=alert(1)>'),{can_invite:true}]);
  const sel=root.querySelectorAll('[data-wsg-members] li')[1].querySelector('[data-wsg-role]');sel.value='member';sel.dispatchEvent(new sel.ownerDocument.defaultView.Event('change'));await flush();
  assert.ok(calls.some(c=>c[0]==='PATCH'&&c[1]==='/workshop/storage/groups/3/members/'+encodeURIComponent('민지')&&c[2].role==='member'));
  root.querySelector('[data-wsg-approve]').click();await flush();
  assert.deepEqual(calls.find(c=>c[1].includes('/requests/')),['POST','/workshop/storage/groups/3/requests/'+encodeURIComponent('서준'),{approve:true}]);
  /* delete waits for the name, then the page goes back to the class list */
  const del=root.querySelector('[data-wsg-delete]'),typed=root.querySelector('[data-wsg-confirm-name]');
  assert.equal(del.disabled,true);
  typed.value='물리 동아리';typed.dispatchEvent(new typed.ownerDocument.defaultView.Event('input'));
  assert.equal(del.disabled,false);
  del.click();await flush();
  assert.ok(calls.some(c=>c[0]==='DELETE'&&c[1]==='/workshop/storage/groups/3?confirm='+encodeURIComponent('물리 동아리')));
  assert.equal(gone.length,1);
});

test('구성원 for a member: no codes without the invite permission, no management, a leave button',async()=>{
  const member={...DETAIL,group:{...DETAIL.group,role:'member',can_invite:false,legacy_code:undefined,class_code:undefined},members:DETAIL.members.map(m=>{const {last_active_at,can_invite,...r}=m;return{...r,me:m.nickname==='민지'};})};
  delete member.invites;delete member.requests;
  const {root,calls,gone}=page({detail:member});
  await flush();
  assert.ok(!root.querySelector('[data-wsg-invite]')&&!root.querySelector('[data-wsg-role]')&&!root.querySelector('[data-wsg-perm]')&&!root.querySelector('[data-wsg-remove]')&&!root.querySelector('[data-wsg-settings]'));
  assert.doesNotMatch(root.textContent,/최근 활동|초대 코드|ABC234/);
  root.querySelector('[data-wsg-leave]').click();await flush();
  assert.ok(calls.some(c=>c[0]==='POST'&&c[1]==='/workshop/storage/groups/3/leave'));
  assert.equal(gone.length,1);
  /* granted the invite permission: the codes, still no management */
  const granted={...member,group:{...member.group,can_invite:true,class_code:'ABC234'},invites:[]};
  const g=page({detail:granted});
  await flush();
  assert.ok(g.root.querySelector('[data-wsg-invite]'));assert.match(g.root.textContent,/ABC234/);
  assert.ok(!g.root.querySelector('[data-wsg-settings]')&&!g.root.querySelector('[data-wsg-perm]'));
});

test('the invite code dialog: expiry and uses, then the code and its #/classes link shown once',async()=>{
  const {root,calls,doc}=page({routes:{'POST /workshop/storage/groups/3/invites':()=>({code:'K7MQ-2XPA',invite:{id:'x',hint:'K7··-····',created_at:1,expires_at:null,max_uses:10,uses:0}})}});
  await flush();
  root.querySelector('[data-wsg-invite]').click();
  const dialog=doc.querySelector('dialog.wsg-dialog');
  assert.ok(dialog.open);
  const f=dialog.querySelector('form').elements;
  assert.deepEqual([...f.expires.options].map(o=>o.value),['1d','7d','never']);
  assert.deepEqual([...f.max_uses.options].map(o=>o.value),['1','10','50','']);
  f.expires.value='never';f.max_uses.value='10';
  dialog.querySelector('form').requestSubmit();await flush();
  assert.deepEqual(calls.find(c=>c[1]==='/workshop/storage/groups/3/invites')[2],{expires:'never',max_uses:10});
  const shown=doc.querySelector('[data-wsg-code]');
  assert.equal(shown.textContent,'K7MQ-2XPA');
  assert.equal(doc.querySelector('[data-wsg-link]').value,'https://haslalab.org/#/classes?invite=K7MQ-2XPA');
  assert.match(shown.closest('dialog').textContent,/다시 볼 수 없습니다/);
});

test('the Workshop storage page no longer holds the class and club shared storage; the class page does',()=>{
  const html=read('index.html'),practice=read('practice.js'),practiceHtml=read('practice.html');
  assert.doesNotMatch(html,/HL_WS_CLASS_STORAGE|data-class-share|data-ws-invites|<script src="workshop-class-storage\.js/);
  assert.match(html,/old group and invite links open there/);
  assert.match(practiceHtml,/<script defer src="workshop-class-storage\.js(\?v=[0-9a-f]+)?"><\/script>/);
  assert.match(practice,/\['files',tr\('clFiles'\)\],\['people',tr\('clMembers'\)\]/);
  assert.match(practice,/mountGroup\(\$\('clPane'\),id,'files'\)/);assert.match(practice,/mountGroup\(\$\('clGroup'\),id,'people'\)/);
});
