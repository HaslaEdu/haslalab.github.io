/* Camera search: point the phone at a problem, take the picture, keep the part with the problem, then
   - 문제·풀이 찾기: the problem bank reads the photo (problem-bank /identify, the same service as the search page's photo
     search: signed in, 10 photos a day) and lists the matching problems; one opens on the search page with its solution
   - 하늘 해설: the photo goes to the AI chat (ai-chat.js) with a request for a step-by-step explanation.
   A full-screen layer, not a page: window.HL_SCAN.open(mode) opens it (Home's camera button, the tab bar's search), the
   back button or ✕ closes it. The live camera needs getUserMedia (the app asks for the camera permission); without it the
   phone's own camera opens through a file input. The picture stays on the device until a search is asked for. */
(() => {
  'use strict';
  const API = 'https://haslalab-problem-bank.haslalab.workers.dev/api/problem-bank/identify';
  const MAX_SIDE = 2000, MIN_CROP = 48;
  const ko = () => (document.documentElement.lang || 'ko').toLowerCase().startsWith('ko');
  const T = {
    ko: {close: '닫기', find: '문제·풀이 찾기', explain: '하늘 해설', tipFind: '문제 하나가 화면에 들어오게 찍어 주세요', tipExplain: '모르는 문제를 찍으면 하늘이 풀이를 설명해요',
      gallery: '앨범에서 고르기', shoot: '찍기', noCam: '카메라를 열 수 없어요. 아래 버튼으로 사진을 찍거나 골라 주세요.', takePhoto: '사진 찍기', camWait: '카메라 켜는 중…',
      crop: '문제 부분만 남기세요', cropHelp: '모서리를 끌어 범위를 맞춰요', retake: '다시 찍기', go: '이 부분으로 찾기', goAi: '하늘에게 보내기',
      reading: '사진을 읽고 비슷한 문제를 찾는 중…', read: '읽은 내용', results: '찾은 문제', none: '같거나 비슷한 문제를 찾지 못했어요.',
      askAi: '하늘에게 풀이 묻기', login: '사진 검색은 로그인하면 쓸 수 있어요.', loginBtn: '로그인', limit: '오늘 쓸 수 있는 사진 검색을 다 썼어요. 내일 다시 쓸 수 있어요.',
      fail: '찾지 못했어요. 잠시 뒤 다시 해 주세요.', aiAsk: '이 문제를 단계별로 풀어서 설명해 줘.', again: '다른 문제 찍기', open: '풀이 보기'},
    en: {close: 'Close', find: 'Find problem & solution', explain: 'Haneul explains', tipFind: 'Fit one problem on the screen', tipExplain: 'Snap a problem you are stuck on and Haneul explains it',
      gallery: 'Choose from photos', shoot: 'Take photo', noCam: 'The camera could not open. Take or choose a photo with the button below.', takePhoto: 'Take a photo', camWait: 'Starting the camera…',
      crop: 'Keep just the problem', cropHelp: 'Drag the corners to fit it', retake: 'Retake', go: 'Search this part', goAi: 'Send to Haneul',
      reading: 'Reading the photo and looking for similar problems…', read: 'What was read', results: 'Problems found', none: 'No matching or similar problem was found.',
      askAi: 'Ask Haneul for a solution', login: 'Sign in to search with a photo.', loginBtn: 'Sign in', limit: 'You have used today’s photo searches. They come back tomorrow.',
      fail: 'The search did not work. Please try again in a moment.', aiAsk: 'Please solve this problem and explain it step by step.', again: 'Snap another', open: 'See solution'}
  };
  const t = () => T[ko() ? 'ko' : 'en'];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const token = () => { try { const v = localStorage.getItem('hlCmTok') || ''; return v.length <= 4096 && !/[\s\x00-\x1f]/.test(v) ? v : ''; } catch (e) { return ''; } };

  const CSS = `
.hlsc{position:fixed;inset:0;z-index:2147482000;background:#0d0b14;color:#fff;font-family:var(--sans,system-ui,sans-serif);display:flex;flex-direction:column;
  padding:env(safe-area-inset-top,0) env(safe-area-inset-right,0) env(safe-area-inset-bottom,0) env(safe-area-inset-left,0);overscroll-behavior:contain}
.hlsc[hidden]{display:none}
.hlsc-top{display:flex;align-items:center;justify-content:space-between;padding:10px 12px;min-height:52px}
.hlsc-ic{width:44px;height:44px;border:0;border-radius:50%;background:rgba(255,255,255,.12);color:#fff;display:grid;place-items:center;cursor:pointer}
.hlsc-ic svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.hlsc-stage{position:relative;flex:1;min-height:0;overflow:hidden;background:#000}
.hlsc-stage video,.hlsc-stage .hlsc-img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.hlsc-stage .hlsc-img{object-fit:contain}
.hlsc-stage video{opacity:0;transition:opacity .15s}.hlsc-stage video.on{opacity:1}
.hlsc-wait{position:absolute;left:0;right:0;top:46%;margin:0;display:flex;justify-content:center;align-items:center;gap:10px;color:rgba(255,255,255,.75);font-size:14px}
.hlsc-wait i{width:18px;height:18px;border-radius:50%;border:2px solid rgba(255,255,255,.3);border-top-color:#fff;animation:hlsc-spin .8s linear infinite}
@keyframes hlsc-spin{to{transform:rotate(360deg)}}
.hlsc-guide{position:absolute;left:8%;right:8%;top:18%;bottom:24%;pointer-events:none}
.hlsc-guide i{position:absolute;width:30px;height:30px;border:3px solid #fff;border-radius:4px;opacity:.9}
.hlsc-guide i:nth-child(1){left:0;top:0;border-right:0;border-bottom:0}.hlsc-guide i:nth-child(2){right:0;top:0;border-left:0;border-bottom:0}
.hlsc-guide i:nth-child(3){left:0;bottom:0;border-right:0;border-top:0}.hlsc-guide i:nth-child(4){right:0;bottom:0;border-left:0;border-top:0}
.hlsc-tip{position:absolute;left:16px;right:16px;top:14px;margin:0;padding:10px 14px;border-radius:14px;background:rgba(20,16,34,.62);backdrop-filter:blur(6px);text-align:center;font-size:15px;line-height:1.4}
.hlsc-nocam{position:absolute;inset:0;display:grid;place-content:center;gap:16px;padding:24px;text-align:center;font-size:15px;line-height:1.5;color:#ddd6f3}
.hlsc-modes{display:flex;justify-content:center;gap:6px;padding:12px 12px 4px}
.hlsc-modes button{border:0;background:none;color:rgba(255,255,255,.6);font:600 16px/1 inherit;font-family:inherit;padding:10px 14px;border-radius:999px;cursor:pointer}
.hlsc-modes button[aria-pressed="true"]{color:#fff;background:rgba(157,132,224,.32)}
.hlsc-bar{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;padding:12px 24px 18px}
.hlsc-gal{width:52px;height:52px;border-radius:14px;background:rgba(255,255,255,.14);display:grid;place-items:center;cursor:pointer;justify-self:start}
.hlsc-gal svg{width:26px;height:26px;fill:none;stroke:#fff;stroke-width:1.8;stroke-linejoin:round}
.hlsc-gal input,.hlsc-cap{position:absolute;width:1px;height:1px;opacity:0;pointer-events:none}
.hlsc-shot{width:78px;height:78px;border-radius:50%;border:4px solid #fff;background:#9d84e0;box-shadow:inset 0 0 0 4px #0d0b14;cursor:pointer;display:grid;place-items:center}
.hlsc-shot svg{width:30px;height:30px;fill:none;stroke:#fff;stroke-width:2.2;stroke-linecap:round}
.hlsc-shot:active{transform:scale(.94)}
.hlsc-crop{position:absolute;border:2px solid #fff;box-shadow:0 0 0 9999px rgba(0,0,0,.55);touch-action:none}
.hlsc-crop b{position:absolute;width:30px;height:30px;margin:-15px;border-radius:50%;background:#fff;box-shadow:0 1px 6px rgba(0,0,0,.4);touch-action:none}
.hlsc-crop b[data-h=nw]{left:0;top:0}.hlsc-crop b[data-h=ne]{left:100%;top:0}.hlsc-crop b[data-h=sw]{left:0;top:100%}.hlsc-crop b[data-h=se]{left:100%;top:100%}
.hlsc-acts{display:flex;gap:10px;padding:12px 16px 18px}
.hlsc-btn{flex:1;min-height:50px;border-radius:14px;border:1px solid rgba(255,255,255,.28);background:transparent;color:#fff;font:600 16px/1.2 inherit;font-family:inherit;cursor:pointer;padding:8px 12px}
.hlsc-btn.pri{background:#9d84e0;border-color:#9d84e0;color:#140f24}
.hlsc-sheet{flex:1;min-height:0;overflow-y:auto;background:var(--paper,#fff);color:var(--ink,#1d1a2b);border-radius:18px 18px 0 0;padding:18px 16px 24px}
.hlsc-sheet h2{margin:0 0 10px;font-size:18px}
.hlsc-sheet .hlsc-read{margin:0 0 16px;padding:10px 12px;border-radius:12px;background:var(--hlx-card,#f4f2fa);font-size:14px;line-height:1.5;max-height:7.5em;overflow:hidden;white-space:pre-wrap;overflow-wrap:anywhere}
.hlsc-list{list-style:none;margin:0 0 16px;padding:0;display:grid;gap:10px}
.hlsc-list a{display:block;padding:12px 14px;border-radius:14px;border:1px solid var(--grid-bold,#ddd);color:inherit;text-decoration:none}
.hlsc-list b{display:block;font-size:15px}.hlsc-list small{display:block;color:var(--graphite,#666);font-size:13px;margin:2px 0 6px}
.hlsc-list p{margin:0;font-size:14px;line-height:1.45;color:var(--graphite,#555);display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere}
.hlsc-msg{margin:24px 0;text-align:center;line-height:1.5;color:var(--graphite,#555)}
.hlsc-spin{width:44px;height:44px;margin:30px auto 14px;border-radius:50%;border:4px solid rgba(157,132,224,.25);border-top-color:#9d84e0;animation:hlscSpin 1s linear infinite}
@keyframes hlscSpin{to{transform:rotate(360deg)}}
.hlsc-sheet .hlsc-acts{padding:0}.hlsc-sheet .hlsc-btn{color:inherit;border-color:var(--grid-bold,#ccc)}.hlsc-sheet .hlsc-btn.pri{color:#140f24}
`;
  const I = {
    x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    gal: '<svg viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="14" rx="2.5"/><circle cx="9" cy="10" r="1.6"/><path d="M4 17l5-5 4 4 2.5-2.5L20 17"/></svg>',
    find: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="5.5"/><path d="M15.2 15.2L19 19"/></svg>',
    ai: '<svg viewBox="0 0 24 24"><path d="M5 5.5h14v10H11l-4.5 3.5v-3.5H5z"/></svg>'
  };

  let root = null, mode = 'find', stream = null, photo = null, crop = null, busy = null, pushed = false;

  function build() {
    if (root) return;
    const st = document.createElement('style'); st.textContent = CSS; document.head.append(st);
    root = document.createElement('div'); root.className = 'hlsc'; root.hidden = true;
    root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true');
    document.body.append(root);
    root.addEventListener('click', onClick);
    root.addEventListener('change', e => { if (e.target.matches('input[type=file]')) { const f = e.target.files && e.target.files[0]; e.target.value = ''; if (f) usePhoto(f); } });
  }
  const top = () => `<div class="hlsc-top"><button type="button" class="hlsc-ic" data-a="close" aria-label="${esc(t().close)}">${I.x}</button><span></span></div>`;

  /* 1. the camera */
  function cameraView() {
    stopCam(); photo = null; crop = null;
    root.setAttribute('aria-label', mode === 'find' ? t().find : t().explain);
    root.innerHTML = `${top()}<div class="hlsc-stage"><video playsinline muted autoplay poster="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"></video><p class="hlsc-wait" aria-live="polite"><i></i>${esc(t().camWait)}</p><div class="hlsc-guide" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
      <p class="hlsc-tip">${esc(mode === 'find' ? t().tipFind : t().tipExplain)}</p></div>
      <div class="hlsc-modes" role="group"><button type="button" data-m="find" aria-pressed="${mode === 'find'}">${esc(t().find)}</button><button type="button" data-m="explain" aria-pressed="${mode === 'explain'}">${esc(t().explain)}</button></div>
      <div class="hlsc-bar"><label class="hlsc-gal" aria-label="${esc(t().gallery)}">${I.gal}<input type="file" accept="image/*"></label>
      <button type="button" class="hlsc-shot" data-a="shoot" aria-label="${esc(t().shoot)}">${mode === 'find' ? I.find : I.ai}</button><span></span></div>
      <input class="hlsc-cap" type="file" accept="image/*" capture="environment" tabindex="-1" aria-hidden="true">`;
    const video = root.querySelector('video');
    /* Android's web view draws a grey "play" picture until the first frame: the video stays hidden (black stage, a small
       "camera starting" line) until it plays, and if no frame comes in 5 s the phone's own camera is offered */
    const shown = () => { video.classList.add('on'); root.querySelector('.hlsc-wait')?.remove(); };
    video.addEventListener('playing', shown, {once: true}); video.addEventListener('loadeddata', shown, {once: true});
    setTimeout(() => { if (video.isConnected && !video.classList.contains('on')) { const w = root.querySelector('.hlsc-wait'); if (w) w.innerHTML = `<button type="button" class="hlsc-btn pri" data-a="capture">${esc(t().takePhoto)}</button>`; } }, 5000);
    const noCam = () => { if (!root.querySelector('.hlsc-stage')) return; root.querySelector('.hlsc-stage').innerHTML = `<div class="hlsc-nocam"><p>${esc(t().noCam)}</p><button type="button" class="hlsc-btn pri" data-a="capture">${esc(t().takePhoto)}</button></div>`; };
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { noCam(); return; }
    navigator.mediaDevices.getUserMedia({video: {facingMode: {ideal: 'environment'}, width: {ideal: 1920}, height: {ideal: 1080}}, audio: false})
      .then(s => { if (root.hidden || !video.isConnected) { s.getTracks().forEach(x => x.stop()); return; } stream = s; video.srcObject = s; video.play().catch(() => {}); })
      .catch(noCam);
  }
  function stopCam() { if (stream) { stream.getTracks().forEach(x => x.stop()); stream = null; } }
  function shoot() {
    const v = root.querySelector('video');
    if (!v || !stream || !v.videoWidth) { root.querySelector('.hlsc-cap')?.click(); return; }
    /* what the screen shows (object-fit: cover crops the camera's picture to the stage) */
    const sw = v.clientWidth, sh = v.clientHeight, vw = v.videoWidth, vh = v.videoHeight, k = Math.max(sw / vw, sh / vh);
    const cw = sw / k, ch = sh / k, cx = (vw - cw) / 2, cy = (vh - ch) / 2, s = Math.min(1, MAX_SIDE / Math.max(cw, ch));
    const c = document.createElement('canvas'); c.width = Math.round(cw * s); c.height = Math.round(ch * s);
    c.getContext('2d').drawImage(v, cx, cy, cw, ch, 0, 0, c.width, c.height);
    stopCam();
    c.toBlob(b => b && usePhoto(b), 'image/jpeg', 0.92);
  }

  /* 2. keep the part with the problem */
  async function usePhoto(file) {
    stopCam();
    let bmp;
    try { bmp = window.createImageBitmap ? await createImageBitmap(file, {imageOrientation: 'from-image'}) : await viaImg(file); }
    catch (e) { try { bmp = await viaImg(file); } catch (_) { return; } }
    const s = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas'); c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    photo = c;
    cropView();
  }
  function viaImg(file) { return new Promise((ok, no) => { const u = URL.createObjectURL(file), im = new Image(); im.onload = () => { URL.revokeObjectURL(u); ok(im); }; im.onerror = () => { URL.revokeObjectURL(u); no(new Error('image')); }; im.src = u; }); }
  function cropView() {
    root.innerHTML = `${top()}<div class="hlsc-stage"><img class="hlsc-img" alt=""><div class="hlsc-crop" aria-label="${esc(t().cropHelp)}"><b data-h="nw"></b><b data-h="ne"></b><b data-h="sw"></b><b data-h="se"></b></div>
      <p class="hlsc-tip">${esc(t().crop)}</p></div>
      <div class="hlsc-acts"><button type="button" class="hlsc-btn" data-a="retake">${esc(t().retake)}</button><button type="button" class="hlsc-btn pri" data-a="go">${esc(mode === 'find' ? t().go : t().goAi)}</button></div>`;
    const img = root.querySelector('.hlsc-img'), box = root.querySelector('.hlsc-crop'), stage = root.querySelector('.hlsc-stage');
    img.src = photo.toDataURL('image/jpeg', 0.85);
    const place = () => {
      /* the picture's rectangle on the stage (object-fit: contain) */
      const W = stage.clientWidth, H = stage.clientHeight, k = Math.min(W / photo.width, H / photo.height);
      const pw = photo.width * k, ph = photo.height * k, px = (W - pw) / 2, py = (H - ph) / 2;
      if (!crop) crop = {x: .06, y: .14, w: .88, h: .62};
      crop.view = {px, py, pw, ph};
      box.style.left = px + crop.x * pw + 'px'; box.style.top = py + crop.y * ph + 'px';
      box.style.width = crop.w * pw + 'px'; box.style.height = crop.h * ph + 'px';
    };
    img.onload = place; requestAnimationFrame(place);
    let drag = null;
    box.addEventListener('pointerdown', e => {
      e.preventDefault(); box.setPointerCapture(e.pointerId);
      drag = {h: e.target.dataset.h || 'move', x: e.clientX, y: e.clientY, c: {...crop}};
    });
    box.addEventListener('pointermove', e => {
      if (!drag) return; const v = crop.view, dx = (e.clientX - drag.x) / v.pw, dy = (e.clientY - drag.y) / v.ph, c = drag.c, m = MIN_CROP / Math.min(v.pw, v.ph);
      let {x, y, w, h} = c;
      if (drag.h === 'move') { x = Math.min(1 - w, Math.max(0, x + dx)); y = Math.min(1 - h, Math.max(0, y + dy)); }
      else {
        if (drag.h.includes('w')) { const nx = Math.min(x + w - m, Math.max(0, x + dx)); w += x - nx; x = nx; }
        if (drag.h.includes('e')) w = Math.min(1 - x, Math.max(m, w + dx));
        if (drag.h.includes('n')) { const ny = Math.min(y + h - m, Math.max(0, y + dy)); h += y - ny; y = ny; }
        if (drag.h.includes('s')) h = Math.min(1 - y, Math.max(m, h + dy));
      }
      Object.assign(crop, {x, y, w, h}); place();
    });
    const end = () => { drag = null; };
    box.addEventListener('pointerup', end); box.addEventListener('pointercancel', end);
    addEventListener('resize', place, {once: true});
  }
  function cropped() {
    const c = crop || {x: 0, y: 0, w: 1, h: 1}, sx = Math.round(c.x * photo.width), sy = Math.round(c.y * photo.height);
    const sw = Math.max(1, Math.round(c.w * photo.width)), sh = Math.max(1, Math.round(c.h * photo.height));
    const out = document.createElement('canvas'); out.width = sw; out.height = sh;
    out.getContext('2d').drawImage(photo, sx, sy, sw, sh, 0, 0, sw, sh);
    return new Promise(ok => out.toBlob(b => ok(b), 'image/jpeg', 0.9));
  }

  /* 3a. find it in the problem bank */
  async function find() {
    const blob = await cropped(); if (!blob) return;
    if (!token()) { sheet(`<p class="hlsc-msg">${esc(t().login)}</p><div class="hlsc-acts"><button type="button" class="hlsc-btn" data-a="retake">${esc(t().retake)}</button><a class="hlsc-btn pri" href="#/login" data-a="login" style="display:grid;place-items:center;text-decoration:none">${esc(t().loginBtn)}</a></div>`); return; }
    sheet(`<div class="hlsc-spin" aria-hidden="true"></div><p class="hlsc-msg" role="status">${esc(t().reading)}</p>`);
    const job = busy = {};
    const body = new FormData(); body.set('lang', ko() ? 'ko' : 'en'); body.set('limit', '8'); body.set('image', new File([blob], 'problem.jpg', {type: 'image/jpeg'}));
    let data = null, err = '';
    try {
      const r = await fetch(API, {method: 'POST', headers: {Authorization: 'Bearer ' + token()}, body, credentials: 'omit', cache: 'no-store'});
      data = await r.json().catch(() => ({}));
      if (!r.ok) err = r.status === 401 ? 'login' : r.status === 429 || /limit|quota/.test(String(data.error || '')) ? 'limit' : 'fail';
    } catch (e) { err = 'fail'; }
    if (job !== busy || root.hidden) return;
    if (err) { sheet(`<p class="hlsc-msg">${esc(err === 'login' ? t().login : err === 'limit' ? t().limit : t().fail)}</p>${aiActs()}`); return; }
    const items = (Array.isArray(data.items) ? data.items : Array.isArray(data.candidates) ? data.candidates : []).filter(x => /^q_[a-f0-9]{64}$/.test(x && x.id)).slice(0, 8);
    const read = String(data.recognized_text || '').slice(0, 600);
    const q = read.replace(/\s+/g, ' ').trim().slice(0, 180);
    const link = id => `#/learn/physics/search?${new URLSearchParams({q, open: id})}`;
    sheet(`${read ? `<h2>${esc(t().read)}</h2><p class="hlsc-read">${esc(read)}</p>` : ''}
      ${items.length ? `<h2>${esc(t().results)}</h2><ol class="hlsc-list">${items.map(x => `<li><a href="${esc(link(x.id))}" data-a="leave"><b>${esc(String(x.source_title || '').slice(0, 120))}</b><small>${esc([x.original_number, x.locator].filter(Boolean)[0] || '')}</small><p>${esc(String(x.snippet || '').replace(/\$+/g, '').slice(0, 300))}</p></a></li>`).join('')}</ol>`
        : `<p class="hlsc-msg">${esc(t().none)}</p>`}
      ${aiActs()}`);
    lastBlob = blob;
  }
  let lastBlob = null;
  const aiActs = () => `<div class="hlsc-acts"><button type="button" class="hlsc-btn" data-a="again">${esc(t().again)}</button><button type="button" class="hlsc-btn pri" data-a="ai">${esc(t().askAi)}</button></div>`;
  function sheet(html) { root.innerHTML = `${top()}<div class="hlsc-sheet">${html}</div>`; }

  /* 3b. hand it to 하늘 */
  async function explain(blob) {
    blob = blob || await cropped(); if (!blob) return;
    const file = new File([blob], 'problem.jpg', {type: 'image/jpeg'});
    close();
    dispatchEvent(new CustomEvent('hl-ai-open', {detail: {text: t().aiAsk, files: [file]}}));
  }

  async function onClick(e) {
    const m = e.target.closest('[data-m]'); if (m) { mode = m.dataset.m; cameraView(); return; }
    const a = e.target.closest('[data-a]'); if (!a) return;
    const act = a.dataset.a;
    if (act === 'close') close();
    else if (act === 'shoot') shoot();
    else if (act === 'capture') root.querySelector('.hlsc-cap')?.click();
    else if (act === 'retake' || act === 'again') cameraView();
    else if (act === 'go') mode === 'find' ? find() : explain();
    else if (act === 'ai') explain(lastBlob);
    else if (act === 'leave' || act === 'login') { close(true); }
  }

  function open(m) {
    build(); mode = m === 'explain' ? 'explain' : 'find'; lastBlob = null;
    root.hidden = false; document.documentElement.classList.add('hlsc-on');
    /* the back button closes the camera first */
    if (!pushed) { try { history.pushState({hlScan: 1}, ''); pushed = true; } catch (e) {} }
    cameraView();
  }
  function close(leaving) {
    if (!root || root.hidden) return;
    stopCam(); busy = null; root.hidden = true; root.innerHTML = ''; photo = null; crop = null;
    document.documentElement.classList.remove('hlsc-on');
    if (pushed) { pushed = false; if (!leaving) { try { history.back(); } catch (e) {} } }
  }
  addEventListener('popstate', () => { if (root && !root.hidden) { pushed = false; close(true); } });
  addEventListener('hashchange', () => { if (root && !root.hidden) { pushed = false; close(true); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden) stopCam(); else if (root && !root.hidden && root.querySelector('video')) cameraView(); });
  window.HL_SCAN = {open, close, isOpen: () => !!root && !root.hidden};
})();
