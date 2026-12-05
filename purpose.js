/* What a visitor comes to HaslaLab for, asked once on the first visit (several may be chosen) and changed any time in
   Settings ("나에게 맞추기"): olympiad, AP, JEE and India, school, university, teaching, research, a club, making problems.
   The home page then leads with the places for those purposes. Kept on this device for everyone; a member's choice is
   also saved on the account (community/src/learner-profile.js, /api/me/learner/purposes) so it follows them.
   No network call is made here: the page passes its own load/save functions. */
(function(){
  'use strict';
  const P=[
    {k:'olympiad',ko:'물리올림피아드',en:'Physics olympiad',subKo:'KPhO·IPhO·APhO·USAPhO 준비',subEn:'IPhO, APhO, USAPhO and national rounds',links:[
      ['#/archive/contests','기출 아카이브','Past papers'],['#/learn/practice?track=fma','F=ma 연습','F=ma practice'],['#/learn/practice?track=usapho','USAPhO 연습','USAPhO practice'],
      ['#/monthly','월별문제','Monthly problems'],['#/hpho','HPhO 모의고사','HPhO mock exams'],['#/olympiad/schedule','대회 일정','Calendar']]},
    {k:'ap',ko:'AP 물리',en:'AP Physics',subKo:'AP Physics 1·2·C',subEn:'AP Physics 1, 2 and C',links:[
      ['#/learn/practice?track=ap1','AP Physics 1','AP Physics 1'],['#/learn/practice?track=ap2','AP Physics 2','AP Physics 2'],
      ['#/learn/practice?track=apcm','AP C: 역학','AP C: Mechanics'],['#/learn/practice?track=apce','AP C: 전자기','AP C: E&M'],['#/physicsbowl','PhysicsBowl 기출','PhysicsBowl papers']]},
    {k:'jee',ko:'JEE·인도',en:'JEE and India',subKo:'JEE Main·Advanced, INPhO',subEn:'JEE Main, JEE Advanced, NSEP and INPhO',links:[
      ['#/learn/practice?track=jeem','JEE Main 연습','JEE Main practice'],['#/learn/practice?track=jeea','JEE Advanced 연습','JEE Advanced practice'],
      ['#/jeea','JEE Advanced 기출','JEE Advanced papers'],['#/inpho','INPhO 기출','INPhO papers']]},
    {k:'school',ko:'학교 공부·수능',en:'School physics',subKo:'개념부터 차근차근',subEn:'From the basics, step by step',links:[
      ['#/learn/practice','오늘의 문제','Today’s problems'],['#/learn/roadmap','로드맵','Roadmap'],['#/learn/guide','개념 노트','Concept notes'],['#/learn/lab','시뮬레이션','Simulations']]},
    {k:'univ',ko:'대학 물리',en:'University physics',subKo:'일반물리·대학생 대회',subEn:'Intro university physics and student contests',links:[
      ['#/learn/practice?track=univ','대학 일반물리 연습','Intro university practice'],['#/plancks','PLANCKS 기출','PLANCKS papers'],['#/ortvay','Ortvay 기출','Ortvay papers'],['#/physcup','Physics Cup','Physics Cup']]},
    {k:'teacher',ko:'물리 선생님',en:'Physics teacher',subKo:'시험지·학급·과제',subEn:'Tests, classes and assignments',links:[
      ['teach.html','시험지·변형 문제','Tests and variants'],['#/learn/practice?mode=class','학급과 과제','Classes and assignments'],['#/teachers','선생님 인증','Teacher verification'],['#/workshop/make','문제 만들기','Make problems']]},
    {k:'prof',ko:'교수·연구자',en:'Professor or researcher',subKo:'문제 출제·공유, 대학 대회',subEn:'Write and share problems, university contests',links:[
      ['#/workshop/make','문제 만들기','Make problems'],['#/workshop/share','작품 공유','Shared work'],['#/teachers','교육자 인증','Educator verification'],['#/plancks','대학생 대회 기출','University contests']]},
    {k:'club',ko:'동아리',en:'Club',subKo:'모임·함께 풀기',subEn:'Groups and solving together',links:[
      ['#/community/galleries','모임','Groups'],['#/community/new-gallery','모임 만들기','Start a group'],['#/monthly','월별문제 함께 풀기','Monthly problems together'],['#/workshop','워크샵','Workshop']]},
    {k:'create',ko:'문제 만들기·공유',en:'Make and share problems',subKo:'문제·그림·시뮬레이션',subEn:'Problems, figures and simulations',links:[
      ['#/workshop/make','문제 만들기','Make problems'],['#/workshop/draw','그림 그리기','Draw figures'],['#/workshop/share','공유하기','Share'],['#/workshop/storage','보관함','Storage']]},
  ];
  const KEYS=P.map(p=>p.k),KEY_SET=new Set(KEYS),STORE='hlPurposes',SEEN='hlPurposeAsked';
  const clean=list=>[...new Set((Array.isArray(list)?list:[]).filter(k=>KEY_SET.has(k)))].slice(0,KEYS.length);
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const tx=(lang,ko,en)=>lang==='ko'?ko:en;
  function read(){try{return clean(JSON.parse(localStorage.getItem(STORE)||'[]'));}catch(e){return [];}}
  function write(list){const v=clean(list);try{localStorage.setItem(STORE,JSON.stringify(v));localStorage.setItem(SEEN,'1');}catch(e){}return v;}
  function asked(){try{return localStorage.getItem(SEEN)==='1';}catch(e){return true;}}
  function markAsked(){try{localStorage.setItem(SEEN,'1');}catch(e){}}

  /* the chips: one checkbox per purpose, so a keyboard and a screen reader work as with any form */
  function chipsHtml(lang,chosen){
    const on=new Set(clean(chosen));
    return `<div class="pp-chips" role="group" aria-label="${esc(tx(lang,'사용 목적 (여러 개 선택)','What you use HaslaLab for (choose any)'))}">${P.map(p=>`
      <label class="pp-chip"><input type="checkbox" name="purpose" value="${p.k}"${on.has(p.k)?' checked':''}><span><b>${esc(tx(lang,p.ko,p.en))}</b><small>${esc(tx(lang,p.subKo,p.subEn))}</small></span></label>`).join('')}</div>`;
  }
  const chosenIn=box=>clean([...box.querySelectorAll('input[name=purpose]:checked')].map(i=>i.value));

  /* the first visit: a sheet over the home page with the purposes and, when the page gives it, the country field */
  function openWelcome(doc,{lang,countryHtml='',wireCountry=null,onSave}={}){
    if(!doc||doc.getElementById('ppSheet'))return null;
    const box=doc.createElement('div');box.id='ppSheet';box.className='pp-sheet';box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-labelledby','ppSheetH');
    box.innerHTML=`<form class="pp-card">
      <h2 id="ppSheetH">${esc(tx(lang,'하슬라랩을 어디에 쓰실 건가요?','What brings you to HaslaLab?'))}</h2>
      <p class="pp-lead">${esc(tx(lang,'여러 개 골라도 됩니다. 고른 것에 맞춰 홈을 보여 드리고, 설정에서 언제든 바꿀 수 있습니다.','Choose any that fit. Home leads with them, and you can change this in Settings at any time.'))}</p>
      ${chipsHtml(lang,read())}
      ${countryHtml?`<div class="pp-country">${countryHtml}</div>`:''}
      <div class="pp-acts"><button type="button" class="pp-skip" data-pp="skip">${esc(tx(lang,'건너뛰기','Skip'))}</button><button type="submit" class="pp-go">${esc(tx(lang,'시작하기','Start'))}</button></div>
    </form>`;
    doc.body.append(box);
    const form=box.querySelector('form'),readCountry=wireCountry?wireCountry(form):()=>null,close=()=>{box.remove();doc.removeEventListener('keydown',key);};
    const key=e=>{if(e.key==='Escape'){markAsked();close();}};doc.addEventListener('keydown',key);
    box.querySelector('[data-pp="skip"]').onclick=()=>{markAsked();close();};
    form.onsubmit=e=>{e.preventDefault();const list=write(chosenIn(form));const country=readCountry();close();onSave&&onSave(list,country);};
    setTimeout(()=>{const first=box.querySelector('input');first&&first.focus();},0);
    return box;
  }

  /* home: one card per chosen purpose, each with its places; nothing when none is chosen */
  function homeHtml(lang,chosen){
    const list=clean(chosen);if(!list.length)return '';
    const cards=list.map(k=>P.find(p=>p.k===k)).map(p=>`<section class="pp-home-card ds-card" data-purpose="${p.k}"><h3>${esc(tx(lang,p.ko,p.en))}</h3>
      <ul>${p.links.map(([href,ko,en])=>`<li><a href="${esc(href)}">${esc(tx(lang,ko,en))}</a></li>`).join('')}</ul></section>`).join('');
    return `<section class="pp-home" aria-labelledby="ppHomeH"><div class="pp-home-h"><h2 id="ppHomeH">${esc(tx(lang,'나에게 맞는 곳','Your places'))}</h2>
      <button type="button" class="pp-change" data-pp-open>${esc(tx(lang,'바꾸기','Change'))}</button></div><div class="pp-home-grid">${cards}</div></section>`;
  }
  /* home when nothing is chosen yet: a quiet row that opens the sheet */
  function askRowHtml(lang){
    return `<p class="pp-ask"><button type="button" data-pp-open>${esc(tx(lang,'목적을 고르면 홈을 맞춰 드려요','Tell us your goal and home adapts'))}</button></p>`;
  }

  /* Settings: the same chips and a save button */
  function settingsHtml(lang,chosen){
    return `<form class="pp-settings" id="ppSettings"><h3 id="ppSettingsH">${esc(tx(lang,'사용 목적','What you use HaslaLab for'))}</h3>
      <p class="set-help">${esc(tx(lang,'여러 개 고를 수 있습니다. 홈의 "나에게 맞는 곳"이 이에 맞춰 바뀝니다.','Choose any. Home\'s "Your places" follows this.'))}</p>
      ${chipsHtml(lang,chosen)}<div class="set-toggle"><span class="cmerr" role="status"></span><button class="ds-btn primary sm" type="submit">${esc(tx(lang,'저장','Save'))}</button></div></form>`;
  }
  function wireSettings(form,lang,onSave){
    if(!form)return;
    form.onsubmit=async e=>{e.preventDefault();const out=form.querySelector('.cmerr');out.classList.remove('set-ok');out.textContent='';
      const list=write(chosenIn(form));
      try{if(onSave)await onSave(list);out.classList.add('set-ok');out.textContent=tx(lang,'저장했습니다.','Saved.');}catch(er){out.textContent=String(er&&er.message||er);}};
  }

  const api={PURPOSES:P,KEYS,clean,read,write,asked,markAsked,chipsHtml,chosenIn,openWelcome,homeHtml,askRowHtml,settingsHtml,wireSettings};
  if(typeof window!=='undefined')window.HL_PURPOSE=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})();
