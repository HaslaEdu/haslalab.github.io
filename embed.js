/* The embeddable widget (embed.html), for teachers' blogs, school LMS pages and Notion:
   ?w=daily          the problem of the day: one HaslaLab-written practice problem (the AP and F=ma style tracks),
                     the same for everyone on a given UTC day, checked here in the page, with hints and the solution;
   ?sim=<id>         an olympiad experiment simulation (sim/<id>_web.html), without the site's ad;
   ?concept=<id|all> a concept simulation (concepts.html).
   &lang=ko|en, &theme=dark|light. It reads no sign-in token, sends nothing and calls no API: only the site's own static
   files. Every view ends with a link back to HaslaLab. */
(()=>{
  'use strict';
  const q=new URLSearchParams(location.search),lang=q.get('lang')==='ko'?'ko':'en',ko=lang==='ko',$=id=>document.getElementById(id);
  const SITE='https://haslalab.org';
  document.documentElement.lang=lang;
  const dark=q.get('theme')==='dark'||(q.get('theme')!=='light'&&matchMedia?.('(prefers-color-scheme: dark)').matches);
  document.documentElement.classList.toggle('dark',!!dark);
  const T=ko?{daily:'오늘의 문제',check:'확인',answer:'답',right:'정답입니다.',wrong:'아직 아닙니다. 힌트를 보고 다시 해 보세요.',reveal:'정답',hint:'힌트',sol:'풀이',
    more:'HaslaLab에서 더 풀기',numPh:'숫자로 답하세요 (예: 12.5)',bad:'숫자를 입력하세요.',failed:'문제를 불러오지 못했습니다.',sim:'시뮬레이션',open:'HaslaLab에서 크게 열기',
    by:'물리 학습 공동체 HaslaLab',english:'문제는 영어로 나옵니다.'}
    :{daily:'Problem of the day',check:'Check',answer:'Answer',right:'Correct.',wrong:'Not yet. Try a hint and have another go.',reveal:'Answer',hint:'Hint',sol:'Solution',
    more:'Solve more on HaslaLab',numPh:'Answer with a number (e.g. 12.5)',bad:'Enter a number.',failed:'Could not load the problem.',sim:'Simulation',open:'Open full size on HaslaLab',
    by:'HaslaLab, a physics learning community',english:''};
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const para=s=>esc(s).split(/\n{2,}/).map(p=>'<p>'+p.replace(/\n/g,'<br>')+'</p>').join('');
  const typeset=el=>{try{window.renderMathInElement?.(el,{delimiters:[{left:'$$',right:'$$',display:true},{left:'$',right:'$',display:false},{left:'\\(',right:'\\)',display:false},{left:'\\[',right:'\\]',display:true}],throwOnError:false});}catch(e){}};
  $('byline').textContent=T.by;
  const back=$('backlink');
  /* the problem of the day: the same one for everyone on a UTC day */
  const TRACKS=['ap1','ap2','apcm','fma'];
  const dayNo=Math.floor(Date.now()/86400000);
  const mix=n=>{let x=(n^0x9e3779b9)>>>0;x=Math.imul(x^(x>>>16),0x45d9f3b)>>>0;x=Math.imul(x^(x>>>16),0x45d9f3b)>>>0;return(x^(x>>>16))>>>0;};
  function parseNum(raw){
    const s=String(raw||'').trim().replace(/\s+/g,'').replace(/,/g,'.').replace(/[×x]10\^?/i,'e').replace(/−/g,'-');
    if(!/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(s))return NaN;return Number(s);
  }
  const numOk=(v,a)=>a.tol>0?Math.abs(v-a.value)<=a.tol*Math.abs(a.value)+1e-12:Math.abs(v-a.value)<1e-9;
  async function daily(){
    const key=TRACKS[dayNo%TRACKS.length];
    const r=await fetch('practice/track/'+key+'.json');if(!r.ok)throw new Error('track');
    const items=((await r.json()).items||[]).filter(i=>(i.type==='mc'&&Array.isArray(i.choices))||(i.type==='num'&&i.answer&&Number.isFinite(i.answer.value)));
    if(!items.length)throw new Error('empty');
    const it=items[mix(dayNo)%items.length],when=new Date(dayNo*86400000).toISOString().slice(0,10);
    back.href=SITE+'/#/learn/practice?item='+encodeURIComponent(it.id);
    const app=$('app');
    app.innerHTML=`<div class="head"><b>${esc(T.daily)}</b><span>${esc(when)}${T.english?' · '+esc(T.english):''}</span></div>
      <article class="card"><div class="q">${para(it.q)}</div>
      ${it.type==='mc'?`<ul class="choices">${it.choices.map((c,k)=>`<li><button type="button" data-k="${k}" aria-pressed="false">(${String.fromCharCode(65+k)}) ${esc(c)}</button></li>`).join('')}</ul>`
        :`<form class="row" id="numf"><label class="sr" for="num" style="position:absolute;left:-9999px">${esc(T.answer)}</label><input id="num" inputmode="decimal" autocomplete="off" placeholder="${esc(T.numPh)}"><span>${esc(it.answer.unit||'')}</span><button type="submit" class="pri">${esc(T.check)}</button></form>`}
      <p class="fb" id="fb" role="status"></p>
      <div class="more">${(it.hints||[]).length?`<button type="button" class="tog" id="hintBtn" aria-expanded="false">${esc(T.hint)}</button>`:''}<button type="button" class="tog" id="solBtn" aria-expanded="false">${esc(T.sol)}</button>
        <a class="go" href="${esc(back.href)}" target="_blank" rel="noopener">${esc(T.more)} →</a></div>
      <div id="hints"></div><div id="sol"></div></article>`;
    typeset(app);
    let hints=0;const fb=$('fb');
    const done=ok=>{fb.textContent=ok?T.right:T.wrong;fb.className='fb '+(ok?'ok':'no');};
    if(it.type==='mc')app.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{
      const k=Number(b.dataset.k),ok=k===it.answer;
      app.querySelectorAll('[data-k]').forEach(x=>{x.setAttribute('aria-pressed',String(x===b));x.classList.remove('right','wrong');});
      b.classList.add(ok?'right':'wrong');done(ok);
    });
    else $('numf').onsubmit=e=>{e.preventDefault();const v=parseNum($('num').value);if(!Number.isFinite(v)){fb.textContent=T.bad;fb.className='fb no';return;}done(numOk(v,it.answer));};
    $('hintBtn')?.addEventListener('click',e=>{hints=Math.min(it.hints.length,hints+1);$('hints').innerHTML=it.hints.slice(0,hints).map((h,k)=>`<div class="box"><b>${esc(T.hint)} ${k+1}</b> ${esc(h)}</div>`).join('');
      e.currentTarget.setAttribute('aria-expanded','true');if(hints>=it.hints.length)e.currentTarget.disabled=true;typeset($('hints'));});
    $('solBtn').onclick=e=>{const open=e.currentTarget.getAttribute('aria-expanded')!=='true';e.currentTarget.setAttribute('aria-expanded',String(open));
      const ans=it.type==='mc'?'('+String.fromCharCode(65+it.answer)+') '+it.choices[it.answer]:it.answer.value+(it.answer.unit?' '+it.answer.unit:'');
      $('sol').innerHTML=open?`<div class="box"><b>${esc(T.reveal)}:</b> ${esc(ans)}</div><div class="box">${para(it.sol)}</div>`:'';typeset($('sol'));};
  }
  /* a simulation inside this page, so the backlink stays under it */
  function framed(src,title,full){
    back.href=full;
    $('app').innerHTML=`<div class="head"><b>${esc(T.sim)}</b><span>${esc(title)}</span></div><iframe class="frame" id="frame" src="${esc(src)}" title="${esc(title)}" loading="lazy" allow="fullscreen"></iframe>
      <p class="more"><a class="go" href="${esc(full)}" target="_blank" rel="noopener">${esc(T.open)} →</a></p>`;
    const frame=$('frame');
    addEventListener('message',e=>{if(e.origin!==location.origin||e.source!==frame.contentWindow)return;const h=e.data?.height;
      if(e.data?.type==='hl-concepts-height'&&Number.isFinite(h))frame.style.height=Math.max(520,Math.min(4000,Math.ceil(h)))+'px';
      /* the concept page's "practise this" button: open the practice on HaslaLab in a new tab */
      if(e.data?.type==='hl-concepts-practice'&&/^[a-z0-9/_-]{1,60}$/i.test(String(e.data.unit||'')))window.open(SITE+'/#/learn/practice?unit='+encodeURIComponent(e.data.unit),'_blank','noopener');});
  }
  const SIM=/^[a-z]+\d{4}(?:_[A-Za-z0-9]+){0,3}$/,CONCEPT=/^(?:all|[a-z0-9-]{2,40})$/;
  try{
    const sim=q.get('sim')||'',concept=q.get('concept')||'';
    if(SIM.test(sim))framed('sim/'+sim+'_web.html?embed=1&lang='+lang,sim.replace(/_/g,' ').toUpperCase(),SITE+'/sim/'+sim+'_web.html?lang='+lang);
    else if(CONCEPT.test(concept))framed('concepts.html?embed=1&lang='+lang+(concept!=='all'?'&sim='+concept:''),ko?'개념 시뮬레이션':'Concept simulation',SITE+'/#/learn/concepts'+(concept!=='all'?'?sim='+concept:''));
    else daily().catch(()=>{$('app').innerHTML=`<p class="note">${esc(T.failed)}</p><p><a class="go" href="${SITE}/#/learn/practice" target="_blank" rel="noopener">${esc(T.more)} →</a></p>`;});
  }catch(e){$('app').innerHTML=`<p class="note">${esc(T.failed)}</p>`;}
})();
