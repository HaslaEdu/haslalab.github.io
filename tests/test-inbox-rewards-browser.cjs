/* The bell and token pages (inbox-ui.js): an achievement's token is accepted on its row or all at once, "clear all" leaves
   what still waits, and the dark theme reaches both pages and the header buttons. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
let chromium;try{({chromium}=require('playwright'));}catch(e){}
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
test('a token is accepted one by one or all at once, in both themes',{skip:!chromium&&'playwright is not installed'},async()=>{
  const b=await chromium.launch();
  try{for(const theme of ['light','dark']){
    const p=await b.newPage({viewport:{width:400,height:860}}),errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());
    await p.route('https://site.test/**',r=>r.fulfill({contentType:'text/html',body:`<!doctype html><html lang="ko" data-theme="${theme}" class="hlx-has-tabs"><body class="hl-site"><header><div id="hdTools"></div></header></body></html>`}));
    await p.goto('https://site.test/');await p.addStyleTag({content:read('site-design.css')});await p.addScriptTag({content:read('inbox-ui.js')});
    await p.evaluate(()=>{const now=Math.floor(Date.now()/1000);window.calls=[];window.fail=false;let wait=['rank1','mech','em'],tokens=6.4;const notice=[{kind:'notice',at:now-9,post_id:1,title:'점검',key:'notice:1',new:true}];
      window.HL_INBOX.init({signedIn:()=>true,lang:()=>'ko',local:()=>[{kind:'achievement',at:now,ach_id:'pet',title:'이 기기 것'}],achTitle:id=>'업적 '+id,api:async(m,u,body)=>{window.calls.push([u,body]);
        if(u==='/me/achievements/claim'){if(window.fail)throw new Error('x');const got=body.all?wait:wait.filter(x=>body.ids.includes(x));wait=wait.filter(x=>!got.includes(x));tokens+=got.length/10;return {accepted:got,added:got.length/10,tokens,left:wait.length};}
        if(u==='/me/inbox/clear'){notice.length=0;return {};}
        return u==='/me/inbox'?{tokens,unread:0,items:[...wait.map((x,i)=>({kind:'achievement',at:now-i-20,ach_id:x,reward:.1,key:'achievement:'+x,new:false})),...notice]}:{};}});});
    await p.waitForSelector('.hlib-tok:not([hidden])');
    /* both pages, and the header's buttons, follow the theme: text and ground on opposite sides */
    const sides=sel=>p.evaluate(sel=>[...document.querySelectorAll(sel)].map(e=>{const n=v=>{const c=document.createElement('canvas').getContext('2d');c.fillStyle=v;c.fillRect(0,0,1,1);const d=c.getImageData(0,0,1,1).data;return d[3]<200?null:(d[0]+d[1]+d[2])/3;},s=getComputedStyle(e);let g=e;while(g&&n(getComputedStyle(g).backgroundColor)===null)g=g.parentElement;return [e.className,n(s.color),g?n(getComputedStyle(g).backgroundColor):255];}),sel);
    const check=async sel=>{const l=await sides(sel);assert.ok(l.length,sel);for(const [c,ink,ground] of l){assert.ok(Math.abs(ink-ground)>75,`${theme} ${c}: ${ink} on ${ground}`);if(theme==='dark'&&!/take/.test(c))assert.ok(ground<100,`${c} ground ${ground}`);}};
    await check('.hlib-tok,.hlib-bell,.hlib-ach');
    await p.click('.hlib-bell');await p.waitForSelector('.hlib-list .hlib-take');
    await check('.hlib-dlg,.hlib-list b,.hlib-list small,.hlib-rw b,.hlib-rw small');
    assert.equal(await p.locator('.hlib-list li.rw').count(),3,'the device\'s own copy is not a second row');
    assert.match(await p.locator('.hlib-list li.rw').first().innerText(),/업적 보상 토큰 \+0\.1\s+업적 rank1/);assert.match(await p.locator('.hlib-rw').innerText(),/0\.3/);
    /* a failed try keeps the row */
    await p.evaluate(()=>{window.fail=true;});await p.locator('.hlib-list .hlib-take').first().click();await p.waitForFunction(()=>/못했어요/.test(document.querySelector('.hlib-say')?.textContent||''));
    assert.equal(await p.locator('.hlib-list li.rw').count(),3);await p.evaluate(()=>{window.fail=false;});
    await p.locator('.hlib-list .hlib-take').first().click();await p.waitForFunction(()=>document.querySelectorAll('.hlib-list li.rw').length===2);
    assert.equal(await p.locator('.hlib-tok b').innerText(),'6.5');
    await p.click('[data-ib-clear]');assert.equal(await p.locator('.hlib-list li').count(),2,'what waits stays');
    await p.locator('.hlib-back').click();await p.click('.hlib-tok');await p.waitForSelector('.hlib-rw');await check('.hlib-dlg,.hlib-bal h2,.hlib-rows b,.hlib-seg button');
    await p.click('.hlib-rw .hlib-take');await p.waitForFunction(()=>!document.querySelector('.hlib-rw'));
    assert.match(await p.locator('.hlib-bal b').innerText(),/6\.7/);assert.deepEqual((await p.evaluate(()=>window.calls.filter(c=>/claim/.test(c[0])).map(c=>c[1]))),[{ids:['rank1']},{ids:['rank1']},{all:true}]);
    await p.click('[data-ib-tab=hist]');assert.equal(await p.locator('.hlib-list li').count(),2,'the two just accepted');
    assert.deepEqual(errors,[]);await p.close();
  }}finally{await b.close();}
});
