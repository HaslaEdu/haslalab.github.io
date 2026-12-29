/* HaslaLab Plus (#/plus): what is free, what Plus lifts, the price and the button that pays for it. Prices and limits come
   from the community server (GET /api/pay/config "plus"; learn-services.js PLUS_PASSES), so the page cannot promise
   something else. A pass is paid once for its days and is never charged again by itself. Until the server has Toss's
   keys (plus.on false) the page shows the price and says that payment is not open yet. */
(()=>{'use strict';
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const ko=()=>typeof lang==='undefined'||lang==='ko';
  /* what the page shows before the server answers, or when it does not */
  const DEFAULT={on:false,passes:[{id:'plus30',days:30,krw:4900}],tutor:[5,100],photo:[7,50]};
  const won=v=>ko()?Math.round(v).toLocaleString('ko-KR')+'원':'₩'+Math.round(v).toLocaleString('en-US');
  function view(){
    return `<div class="shell guide plus"><div class="phead"><p class="eyebrow"><a href="#/me">${ko()?'나':'Me'}</a> / ${ko()?'플러스':'Plus'}</p><h1>${ko()?'하슬라랩 플러스':'HaslaLab Plus'}</h1>
      <p class="lede">${ko()?'문제, 기출 PDF, 강좌는 모두 무료입니다. 플러스는 AI를 하루에 더 많이 쓸 수 있는 이용권입니다.':'Problems, past papers and courses are all free. Plus raises how much of the AI you can use in a day.'}</p></div><div id="plusBox"></div></div>`;
  }
  function html(c,plan,inApp){
    const K=ko(),p=c.passes[0],n=(x)=>K?`하루 ${x}번`:`${x} a day`;
    const rows=[[K?'문제 · 기출 PDF · 강좌':'Problems, past papers, courses',K?'전부':'All',K?'전부':'All'],
      [K?'문제 풀 때 AI에게 질문':'Questions to the AI on a problem',n(c.tutor[0]),n(c.tutor[1])],
      [K?'사진으로 문제 찾기':'Photo search',n(c.photo[0]),n(c.photo[1])]];
    const active=plan&&plan.plan==='plus';
    return `<section class="pl-card"><div class="pl-price"><b>${won(p.krw)}</b><span>${K?`${p.days}일 이용권`:`for ${p.days} days`}</span></div>
        <p class="pl-note">${K?'한 번만 결제되고, 자동으로 다시 결제되지 않습니다.':'Paid once. It does not renew by itself.'}</p>
        ${active?`<p class="pl-on">${K?'지금 플러스를 쓰고 있습니다.':'Plus is on.'}</p>`:''}
        ${!c.on?`<p class="pl-wait" role="status">${K?'아직 결제를 받지 않습니다. 결제가 열리면 이 화면에서 바로 살 수 있습니다.':'Payment is not open yet. You will be able to buy it on this page.'}</p>`
        :inApp?`<p class="pl-wait">${K?'이용권은 앱에서 살 수 없습니다. 이미 산 이용권은 같은 계정이면 앱에서도 쓸 수 있습니다.':'Passes are not sold in the app. A pass you already have works here with the same account.'}</p>`
        :!plan?`<p><a class="ds-btn primary" href="#/login">${K?'로그인하고 시작하기':'Sign in to start'}</a></p>`
        :`<label class="pl-ok"><input type="checkbox" id="plusOk"> <span>${K?'구매 안내를 읽었고, 만 19세 미만이면 보호자의 동의를 받았습니다.':'I have read the purchase terms; if I am under 19, a parent or guardian agreed.'}</span></label>
          <p><button type="button" class="ds-btn primary" id="plusPay">${K?`${won(p.krw)} 결제하기`:`Pay ${won(p.krw)}`}</button></p>`}
        <p id="plusMsg" class="pl-note" role="status"></p></section>
      <table class="pl-table"><thead><tr><th></th><th>${K?'무료':'Free'}</th><th>${K?'플러스':'Plus'}</th></tr></thead><tbody>${rows.map(r=>`<tr><th scope="row">${esc(r[0])}</th><td>${esc(r[1])}</td><td><b>${esc(r[2])}</b></td></tr>`).join('')}</tbody></table>
      <p class="pl-note">${K?'결제 후 7일 안에는 전액 환불을 요청할 수 있습니다(커뮤니티 문의). 실전 채점에 쓰는 토큰은 플러스와 별개입니다.':'A full refund can be asked for within 7 days of payment (community Q&A). Exam tokens are separate from Plus.'}</p>`;
  }
  async function mount(){
    const box=document.getElementById('plusBox');if(!box)return;
    const inApp=!!(window.HL_APP&&window.HL_APP.native);
    let signed=false;try{signed=!!localStorage.getItem('hlCmTok');}catch(e){}
    let pay=null;
    const [c,plan]=await Promise.all([cmApi('GET','/pay/config').then(x=>{pay=x.pay;return x.plus;}).catch(()=>null),signed?cmApi('GET','/learn/plan').then(x=>x&&x.plan!=='guest'?x:null).catch(()=>null):null]);
    if(!document.body.contains(box))return;
    const conf=c&&Array.isArray(c.passes)&&c.passes.length?c:DEFAULT;
    box.innerHTML=html({...conf,on:!!(conf.on&&pay)},plan,inApp);
    const b=document.getElementById('plusPay'),msg=t=>{const m=document.getElementById('plusMsg');if(m)m.textContent=t;};
    if(b)b.onclick=async()=>{
      if(!document.getElementById('plusOk').checked){msg(ko()?'구매 안내에 동의해 주세요.':'Please agree to the purchase terms.');return;}
      b.disabled=true;msg('');
      try{
        const o=await cmApi('POST','/pay/order',{pack:conf.passes[0].id});
        if(!window.TossPayments)await new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://js.tosspayments.com/v2/standard';s.onload=ok;s.onerror=()=>no(new Error('load'));document.head.append(s);});
        const back=location.origin+location.pathname.replace(/[^/]*$/,'')+'pay.html';
        await window.TossPayments(pay.client_key).payment({customerKey:window.TossPayments.ANONYMOUS})
          .requestPayment({method:'CARD',amount:{currency:'KRW',value:o.amount},orderId:o.order_id,orderName:o.order_name,successUrl:back,failUrl:back});
      }catch(e){msg(e&&e.code==='USER_CANCEL'?(ko()?'결제를 취소했습니다.':'You cancelled the payment.'):typeof cmErr==='function'?cmErr(e):String(e&&e.message||e));b.disabled=false;}
    };
  }
  window.HL_PLUS={view,mount,html,DEFAULT};
})();
