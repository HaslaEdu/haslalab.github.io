/* 내 사진 검색 (#/scan, #/scan/saved): the member's photo searches, newest first, and the problems they kept
   (저장한 문제, the 오답노트). Each row: the cut-out from the photo while it is still kept (90 days), the book's number
   and the read text, the best match and whether the member said it was right, 풀이 보기 / 다시 찾기, and the star that
   keeps it in the note. The rows come from community/src/scan-samples.js (GET /api/scan/history).
   index.html calls HL_SCANLOG.view(sub, ctx) and mount(sub, ctx); ctx: {lang, api(method, path, body), base, token,
   signedIn, esc}. */
(function(){
  'use strict';
  if(typeof window==='undefined'||window.HL_SCANLOG)return;
  const T={
    ko:{title:'내 사진 검색',all:'검색 기록',saved:'오답노트',empty:'아직 사진으로 찾은 문제가 없어요.',emptySaved:'저장한 문제가 없어요. 사진 검색 결과에서 "오답노트에 저장"을 누르면 여기에 모여요.',
      shoot:'사진으로 문제 찾기',login:'로그인하면 사진으로 찾은 문제와 저장한 문제를 다시 볼 수 있어요.',loginGo:'로그인',open:'풀이 보기',again:'다시 찾기',
      right:'맞음',wrong:'틀림',none:'찾지 못함',star:'오답노트에 저장',unstar:'오답노트에서 빼기',err:'불러오지 못했어요. 잠시 후 다시 해 주세요.',
      misses:'못 찾은 검색',missNote:'관리자만 보여요: 비슷한 문제가 30% 아래였거나 회원이 틀렸다고 한 검색이에요. 자주 나오는 책을 문제집에 넣으면 돼요.',keep:'사진은 90일 동안 보관돼요. 저장한 문제는 글과 찾은 문제가 계속 남아요.',match:'일치',noText:'(글을 읽지 못했어요)'},
    en:{title:'My photo searches',all:'History',saved:'Saved',empty:'No problems found by photo yet.',emptySaved:'Nothing saved yet. Tap "Save to my notes" under a photo search result and it shows up here.',
      shoot:'Find a problem by photo',login:'Sign in to see the problems you found by photo and the ones you saved.',loginGo:'Sign in',open:'See solution',again:'Search again',
      right:'Right',wrong:'Wrong',none:'Not found',star:'Save to notes',unstar:'Remove from notes',err:'Could not load. Please try again in a moment.',
      misses:'Misses',missNote:'Admins only: searches whose best match was under 30 % or that the member marked wrong. Books that come up often are the ones to add.',keep:'Photos are kept for 90 days. A saved problem keeps its text and match after that.',match:'match',noText:'(the text could not be read)'}};
  const tr=(c,k)=>(T[c.lang==='en'?'en':'ko'])[k];
  const escH=s=>String(s==null?'':s).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  let items=null,urls=[];
  const day=(c,t)=>{try{return new Date(t*1000).toLocaleDateString(c.lang==='en'?'en':'ko-KR',{month:'short',day:'numeric'});}catch(e){return '';}};
  const plain=s=>String(s||'').replace(/\$([^$]*)\$/g,'$1').replace(/\\(?:mathbf|mathrm|vec|hat)\{([^}]*)\}/g,'$1').replace(/\\([a-zA-Z]+)/g,'$1').replace(/[{}]/g,'').replace(/\s+/g,' ').trim();

  function view(sub,c){
    const savedTab=sub==='saved',missTab=sub==='misses';
    const tabs=`<div class="sl-tabs" role="tablist"><a href="#/scan" role="tab" aria-selected="${!savedTab&&!missTab}">${escH(tr(c,'all'))}</a><a href="#/scan/saved" role="tab" aria-selected="${savedTab}">${escH(tr(c,'saved'))}</a><a href="#/scan/misses" role="tab" aria-selected="${missTab}" class="sl-admin"${missTab?'':' hidden'}>${escH(tr(c,'misses'))}</a></div>${missTab?`<p class="sl-note">${escH(tr(c,'missNote'))}</p>`:''}`;
    if(!c.signedIn)return `<div class="shell sl-page"><h1 class="lm-h">${escH(tr(c,'title'))}</h1><p class="sl-note">${escH(tr(c,'login'))}</p><a class="btn primary" href="#/login">${escH(tr(c,'loginGo'))}</a></div>`;
    return `<div class="shell sl-page"><div class="sl-top"><h1 class="lm-h">${escH(tr(c,'title'))}</h1><button type="button" class="sl-shoot" data-hm-ask="scan">${escH(tr(c,'shoot'))}</button></div>${tabs}
      <div id="slList" aria-live="polite"><p class="sl-note">…</p></div><p class="sl-keep">${escH(tr(c,'keep'))}</p></div>`;
  }
  function row(c,x){
    const q=plain(x.text).slice(0,180),best=x.chosen||(x.top&&x.top.id)||'';
    const status=x.feedback==='right'?`<b class="sl-ok">${escH(tr(c,'right'))}</b>`:x.feedback==='wrong'?`<b class="sl-bad">${escH(tr(c,'wrong'))}</b>`:x.top?`<span>${Math.round((x.top.sim||0)*100)}% ${escH(tr(c,'match'))}</span>`:`<span>${escH(tr(c,'none'))}</span>`;
    const open=best?`#/learn/physics/search?${new URLSearchParams({q,open:best})}`:'';
    return `<li class="sl-item" data-id="${x.id}">
      <div class="sl-thumb">${x.image?`<canvas data-img="${x.id}" aria-hidden="true"></canvas>`:`<i aria-hidden="true">${escH(x.label||'?')}</i>`}</div>
      <div class="sl-main"><div class="sl-meta"><span>${escH(day(c,x.at))}</span>${x.label?`<span>${escH(x.label)}</span>`:''}${status}</div>
        <p class="sl-text">${escH(q||tr(c,'noText'))}</p>
        <div class="sl-acts">${open?`<a href="${escH(open)}">${escH(tr(c,'open'))}</a>`:''}${q?`<a href="#/learn/physics/search?${escH(new URLSearchParams({q}).toString())}">${escH(tr(c,'again'))}</a>`:''}
          <button type="button" class="sl-star" data-star="${x.id}" aria-pressed="${!!x.saved}" aria-label="${escH(x.saved?tr(c,'unstar'):tr(c,'star'))}">${x.saved?'★':'☆'}</button></div></div></li>`;
  }
  async function thumb(c,cv){
    const id=cv.dataset.img;
    try{
      const r=await fetch(c.base+'/scan/samples/'+id+'/image',{headers:{Authorization:'Bearer '+c.token},credentials:'omit',cache:'force-cache'});
      if(!r.ok)throw 0;
      let crop=null;try{crop=JSON.parse(r.headers.get('X-Scan-Crop')||'null');}catch(e){}
      const url=URL.createObjectURL(await r.blob());urls.push(url);
      const img=new Image();img.decoding='async';img.src=url;await img.decode();
      const k=crop&&crop.w>0.02&&crop.h>0.02?crop:{x:0,y:0,w:1,h:1};
      const sx=k.x*img.naturalWidth,sy=k.y*img.naturalHeight,sw=k.w*img.naturalWidth,sh=k.h*img.naturalHeight;
      const W=168,H=Math.max(60,Math.min(168,Math.round(W*sh/Math.max(1,sw))));
      cv.width=W*2;cv.height=H*2;cv.getContext('2d').drawImage(img,sx,sy,sw,sh,0,0,cv.width,cv.height);
    }catch(e){cv.replaceWith(Object.assign(document.createElement('i'),{textContent:'·'}));}
  }
  async function mount(sub,c){
    urls.forEach(u=>{try{URL.revokeObjectURL(u);}catch(e){}});urls=[];
    const box=document.getElementById('slList');if(!box||!c.signedIn)return;
    let res;try{res=await c.api('GET',sub==='misses'?'/scan/misses':'/scan/history'+(sub==='saved'?'?saved=1':''));items=res.items||[];}
    catch(e){box.innerHTML=`<p class="sl-note">${escH(tr(c,'err'))}</p>`;return;}
    if(res&&res.admin)document.querySelector('.sl-admin')?.removeAttribute('hidden');
    if(!items.length){box.innerHTML=`<p class="sl-note">${escH(tr(c,sub==='saved'?'emptySaved':'empty'))}</p>`;return;}
    box.innerHTML=`<ul class="sl-list">${items.map(x=>row(c,x)).join('')}</ul>`;
    box.querySelectorAll('canvas[data-img]').forEach(cv=>thumb(c,cv));
    box.onclick=e=>{
      const b=e.target.closest('[data-star]');if(!b)return;
      const id=+b.dataset.star,x=items.find(i=>i.id===id);if(!x)return;
      x.saved=!x.saved;b.setAttribute('aria-pressed',String(x.saved));b.textContent=x.saved?'★':'☆';b.setAttribute('aria-label',x.saved?tr(c,'unstar'):tr(c,'star'));
      c.api('PATCH','/scan/samples/'+id,{saved:x.saved,...(x.saved&&!x.chosen&&x.top?{chosen:x.top.id}:{})}).catch(()=>{x.saved=!x.saved;b.setAttribute('aria-pressed',String(x.saved));b.textContent=x.saved?'★':'☆';});
      if(sub==='saved'&&!x.saved)b.closest('.sl-item')?.remove();
    };
  }
  window.HL_SCANLOG={view,mount};
})();
