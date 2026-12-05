/* The embed page (embed.html) may be framed by any site, so it must stay a static, read-only page: a tight CSP, no
   sign-in token, no API, no ad. Everything else keeps its protection: the API answers with frame-ancestors 'none', and
   the pages that act for a signed-in member show only a link out inside another site's frame. */
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const csp=html=>(html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)">/)||[])[1]||'';
const directives=p=>Object.fromEntries(p.split(';').map(x=>x.trim()).filter(Boolean).map(x=>{const [k,...v]=x.split(/\s+/);return [k,v];}));

test('embed.html: a tight policy, same-origin only, no inline script',()=>{
  const html=read('embed.html'),d=directives(csp(html));
  assert.deepEqual(d['default-src'],["'self'"]);
  assert.deepEqual(d['script-src'],["'self'"],'no inline or remote script');
  assert.deepEqual(d['connect-src'],["'self'"],'no API and no other origin');
  assert.deepEqual(d['frame-src'],["'self'"],'frames only the site’s own simulations');
  for(const k of ['object-src','base-uri','form-action'])assert.deepEqual(d[k],["'none'"],k);
  assert.ok(!('frame-ancestors' in d),'a <meta> policy cannot carry frame-ancestors; framing is meant here');
  assert.doesNotMatch(html,/<script(?![^>]*\bsrc=)[^>]*>/i,'no inline script');
  assert.match(html,/<meta name="robots" content="noindex">/);
  assert.match(html,/id="backlink"[^>]*href="https:\/\/haslalab\.org\/"[^>]*target="_blank"/,'a link back to HaslaLab');
  assert.match(html,/src="embed\.js\?v=[a-f0-9]{12}"/);assert.match(html,/href="embed\.css\?v=[a-f0-9]{12}"/);
});

test('embed.js reads no sign-in token, sends nothing and calls no API',()=>{
  const js=read('embed.js');
  for(const bad of ['hlCmTok','Authorization','localStorage','sessionStorage','document.cookie','/api/','XMLHttpRequest','sendBeacon','haslalab-community'])
    assert.ok(!js.includes(bad),bad);
  const fetches=[...js.matchAll(/fetch\(([^)]*)\)/g)].map(m=>m[1]);
  assert.ok(fetches.length>=1&&fetches.every(f=>/^'practice\/track\/'/.test(f)),'only the site’s own track files: '+fetches.join(', '));
  assert.match(js,/addEventListener\('message',e=>\{if\(e\.origin!==location\.origin\|\|e\.source!==frame\.contentWindow\)return;/,'messages only from its own frame');
  assert.match(js,/const SIM=\/\^\[a-z\]\+\\d\{4\}/,'simulation ids are checked');
});

test('the simulators drop their ad when embedded',()=>{
  const ad=read('sim/adfit.js');
  assert.match(ad,/mode\.get\("embed"\) === "1"\) return;/);
});

test('the API keeps refusing to be framed',()=>{
  const worker=read('community/src/index.js'),edge=read('community/src/edge-gateway.js');
  for(const src of [worker,edge]){assert.match(src,/frame-ancestors 'none'/);assert.match(src,/'?X-Frame-Options'?"?: ?['"]DENY['"]/);}
});

test('only embed.html invites framing; the other pages do not loosen their policies',()=>{
  for(const f of ['index.html','practice.html','concepts.html']){
    const p=csp(read(f));
    assert.doesNotMatch(p,/frame-ancestors/,f+' adds no frame-ancestors (it would be ignored, and must never read *)');
  }
  /* the practice page's policy is unchanged by the share card (same origin script) */
  const practice=directives(csp(read('practice.html')));
  assert.deepEqual(practice['script-src'],["'self'",'https://cdnjs.cloudflare.com']);
  assert.match(read('practice.html'),/<script defer src="share-card\.js\?v=[a-f0-9]{12}"><\/script>/);
});

test('sign-in, account and class-join pages show only a link out inside another site’s frame',()=>{
  const g=read('growth.js'),html=read('index.html');
  assert.match(g,/SENSITIVE=new Set\(\['login','signup','oauth','me','join','invite','admin'\]\)/);
  assert.match(g,/SENSITIVE_CM=new Set\(\['login','signup','account','write','edit','new-gallery'\]\)/);
  assert.match(html,/if\(window\.HL_GROWTH&&HL_GROWTH\.framedAway\(first,second\)\)html=HL_GROWTH\.framedHtml\(\);/);
  /* the guard itself, run against fake windows */
  const vm=require('node:vm');
  const run=(top,self,origin)=>{const sandbox={window:{},location:{origin,href:'https://haslalab.org/#/login'},document:{},console};sandbox.window=sandbox;sandbox.window.top=top;sandbox.window.self=self;
    vm.runInNewContext(g,sandbox);return sandbox.HL_GROWTH;};
  const me={};const alone=run(me,me,'https://haslalab.org');
  assert.equal(alone.framedAway('login'),false,'not framed');
  const foreignTop={get location(){throw new Error('cross-origin');}};
  const framed=run(foreignTop,{},'https://haslalab.org');
  assert.equal(framed.framedAway('login'),true);assert.equal(framed.framedAway('community','account'),true);assert.equal(framed.framedAway('join','ABC123'),true);
  assert.equal(framed.framedAway('learn','practice'),false,'ordinary pages still open');
  const own=run({location:{origin:'https://haslalab.org'}},{},'https://haslalab.org');
  assert.equal(own.framedAway('login'),false,'the site framing itself is fine');
});
