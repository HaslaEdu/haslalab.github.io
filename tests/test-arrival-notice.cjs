/* Time-bound news arrives as one line under the header on the home and Olympiad pages: never a dialog over the page,
   closable, remembered on this device, and gone by itself after its end date. */
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const ux=fs.readFileSync(path.join(__dirname,'..','site-ux.js'),'utf8');
const start=ux.indexOf('const NOTICE_TEXT'),end=ux.indexOf('function notice(first');
assert.ok(start>0&&end>start,'the notice block is in site-ux.js');
const ctx={esc:s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))};
vm.createContext(ctx);vm.runInContext(ux.slice(start,end)+';this.noticeHtml=noticeHtml;this.noticeRoute=noticeRoute;this.NOTICE=NOTICE;',ctx);

test('the notice is an inline banner with a link and a close button, never a dialog',()=>{
  const at=Date.parse('2026-12-05T12:00:00+09:00');
  for(const lg of ['ko','en']){
    const html=ctx.noticeHtml(lg,at);
    assert.match(html,/^<aside class="ds-banner" data-notice="hl-notice-2026-12-monthly-extended"/);
    assert.match(html,/<a href="#\/monthly">/);
    assert.match(html,/<button type="button" class="ds-icon-btn" data-notice-close aria-label="[^"]+">/,'closable, with a label');
    assert.doesNotMatch(html,/role="dialog"|aria-modal/);
  }
  assert.match(ctx.noticeHtml('en',at),/December 31/);assert.match(ctx.noticeHtml('ko',at),/12월 31일/);
  assert.doesNotMatch(ux,/hlx-notice/,'the old modal is gone');
});

test('it shows only in the Olympiad section, once a visit, and ends by itself',()=>{
  assert.equal(ctx.noticeRoute('olympiad',''),true);
  assert.equal(ctx.noticeRoute('archive','contests'),true);
  for(const [a,b] of [['',''],['problems',''],['olympiad','exam'],['me',''],['learn','practice'],['community','account'],['monthly','']])
    assert.equal(ctx.noticeRoute(a,b),false,a+'/'+b);
  assert.equal(ctx.noticeHtml('ko',Date.parse('2027-01-01T00:00:00+09:00')),'','after its end the banner is empty');
  assert.match(ux,/localStorage\.setItem\(NOTICE\.key, "never"\)/,'"don\'t show again" is remembered on this device');
  assert.match(ux,/sessionStorage\.setItem\(NOTICE\.key, "shown"\)/,'it shows once a visit');
  assert.match(ctx.noticeHtml('ko',Date.parse('2026-12-10T00:00:00+09:00')),/다시 보지 않기/);
  assert.match(ux,/afterRender\(first, second\) \{\s*try \{ notice\(first, second\); \}/);
});
