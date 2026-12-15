/* HaslaLab assistant: a chat button on every page. It talks to the community Worker's /api/ai/chat (open-weight
   models on Workers AI, members only) and shows the answer as it is written (server-sent events); the conversation
   lives in this tab only (sessionStorage). Without signing in a visitor may ask twice a day. Whether a member's chats
   are kept to train the assistant is the AI-chat box of their consent (sign-up, profile, or the box under the chat;
   withdrawing deletes what was kept).
   Photos: the camera button (on a phone: take a photo or choose one from the album; on a computer also paste or drag and
   drop) adds up to MAX_PICS pictures to a message, shrunk here (long side PIC_SIDE px, WebP or JPEG under PIC_BYTES) and
   shown as thumbnails that can be removed before sending. The Worker reads them (community/src/ai-photo.js); a saved
   chat keeps a small thumbnail and the text the AI read, never the photo itself.
   하슬라랩 서칭: the chat sends the page it is open on (and the practice problem on screen), and an answer built on the
   site's own problems lists them under it («참고한 문제», community/src/ai-lookup.js). */
(() => {
  'use strict';
  const PROD = 'https://haslalab-community-edge.haslalab.workers.dev', MAX_TURNS = 20, KEY = 'hlAiChat', STYLE_KEY = 'hlAiTone', OLD_STYLE_KEY = 'hlAiStyle', TONES = ['haneul', 'default', 'community'];
  const BASE = new URL('.', (document.currentScript && document.currentScript.src) || location.href).href;
  const api = () => { try { const o = localStorage.getItem('hlCmApi') || ''; return (/^(?:https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?|https:\/\/[a-z0-9-]+\.haslalab\.workers\.dev)\/?$/.test(o) ? o : PROD).replace(/\/+$/, ''); } catch { return PROD; } };
  const token = () => { try { return localStorage.getItem('hlCmTok') || ''; } catch { return ''; } };
  // the page's language: the <html lang> the site sets when the language is switched, else the address (?lang=en)
  const ko = () => { const l = document.documentElement.lang; return l === 'ko' ? true : l ? false : !/[?&]lang=(?!ko\b)/.test(location.search); };
  // a further language (site-i18n.js active): the English labels it cannot reach itself (a textarea's placeholder) from its dictionary
  const tl = s => { const I = window.HL_I18N, a = I && I.active; return a && a !== 'ko' && a !== 'en' && !ko() ? (I.t(s) || s) : s; };
  const T = {
    ko: {open: 'AI에게 묻기', title: 'AI 하늘', hint: '문제 위치, 풀이 설명, 커뮤니티 글, 웹 정보를 물어보세요.', ph: '질문을 입력하세요 (Enter 전송, Shift+Enter 줄바꿈)',
      send: '보내기', newChat: '새 채팅', chats: '저장된 채팅', noChats: '아직 저장된 채팅이 없어요.', delChat: '채팅 삭제', list: '채팅 목록', savedHere: '이 기기에 저장됩니다', clear: '대화 지우기', close: '닫기', style: {haneul: '말투: 하늘이', default: '말투: 존댓말', community: '말투: 커뮤'}, styleHint: '답변 말투 바꾸기', login: '로그인한 회원만 쓸 수 있습니다.', loginGo: '로그인하기', wait: '생각하는 중…', sources: '관련 링크',
      err: {guest_limit: '오늘 무료 질문 2번을 다 썼어요. 로그인하면 계속 쓸 수 있습니다.', rate_limited: '질문이 너무 많습니다. 잠시 후 다시 시도해 주세요.', login_required: '로그인이 필요합니다.', ai_unavailable: 'AI를 지금 쓸 수 없습니다.', daily_limit: '오늘 쓸 수 있는 만큼 다 썼어요. 내일 다시 시도해 주세요.', ai_failed: 'AI가 답하지 못했습니다. 다시 시도해 주세요.',
        invalid_image: '사진을 읽을 수 없어요. 다른 사진으로 다시 보내 주세요.', image_too_large: '사진이 너무 커요. 더 작은 사진으로 보내 주세요.', too_many_images: '사진은 한 번에 3장까지 보낼 수 있어요.', _: '답을 받지 못했습니다. 잠시 후 다시 시도해 주세요.'},
      note: 'AI 답변은 틀릴 수 있습니다. 중요한 내용은 원문과 해설로 확인하세요.',
      train: '내 대화를 AI 하늘 학습에 활용 동의 (끄면 남은 대화도 삭제)', edit: '수정', del: '삭제', resend: '다시 보내기', cancel: '취소', good: '도움이 됐어요', bad: '별로예요',
      ask: 'AI 하늘이 더 똑똑해지도록 대화를 학습에 활용해도 될까요? 관리자가 검토한 대화만 쓰고, 검토되지 않은 대화는 1년 뒤 지웁니다. 동의하지 않아도 AI는 그대로 쓸 수 있고, 아래 체크박스로 언제든 바꿀 수 있어요.',
      yes: '동의', later: '괜찮아요',
      guest: '로그인하지 않아도 하루 2번까지 물어볼 수 있어요. 로그인하면 계속 쓸 수 있습니다.', guestDone: '오늘 무료 질문 2번을 다 썼어요. 로그인하면 계속 쓸 수 있습니다.',
      pic: '사진 올리기', picTake: '사진 찍기', picPick: '앨범에서 고르기', picDel: '사진 빼기', picMax: '사진은 한 번에 3장까지 보낼 수 있어요.', picBad: '이 사진은 올릴 수 없어요. 다른 사진을 골라 주세요.',
      picBusy: '사진 줄이는 중…', picAsk: '사진 속 문제를 설명해 줘.', picMark: '사진', picAlt: '보낸 사진', refs: '참고한 문제',
      work: {on: '작업 모드 켜짐', off: '작업 모드 꺼짐', hint: '작업 모드를 켜거나 끄기', intro: '작업 모드: 하늘이가 열려 있는 제작 도구에서 직접 만들어 줄게. 만들고 싶은 걸 말해 줘! 한 단계씩 보여 주고, 끝나면 "되돌리기"로 한 번에 되돌릴 수 있어.',
        ph: '무엇을 만들까? 예: 이거 비슷한 문제 3개 만들어 줘 · 운동량 보존 문제 하나 만들어 줘', none: '열려 있는 제작 도구를 아직 못 찾았어. 문제·그림·시뮬레이션 제작 화면이 다 열린 뒤에 다시 말해 줘.', login: '작업 모드는 로그인한 회원만 쓸 수 있어.',
        plan: '계획 세우는 중…', working: '작업하는 중…', undo: '되돌리기', undone: '처음 상태로 되돌렸어.', undoFail: '되돌리지 못했어. 제작 화면이 다시 열렸다면 직접 고쳐 줘.', stop: '멈추기', stopped: '여기서 멈췄어.', limit: '여기까지 했어. 더 하려면 이어서 말해 줘.', done: '다 했어!'}},
    en: {open: 'Ask AI', title: 'Haneul AI', hint: 'Ask where a problem is, for an explanation, about posts, or for web information.', ph: 'Type a question (Enter to send, Shift+Enter for a new line)',
      send: 'Send', newChat: 'New chat', chats: 'Saved chats', noChats: 'No saved chats yet.', delChat: 'Delete chat', list: 'Chat list', savedHere: 'Kept on this device', clear: 'Clear chat', close: 'Close', style: {haneul: 'Tone: Haneul', default: 'Tone: polite', community: 'Tone: casual'}, styleHint: 'Change the answer tone', login: 'Members only.', loginGo: 'Log in', wait: 'Thinking…', sources: 'Links',
      err: {guest_limit: 'You have used today\'s two free questions. Log in to keep going.', rate_limited: 'Too many questions. Please try again shortly.', login_required: 'Please log in.', ai_unavailable: 'The assistant is unavailable right now.', daily_limit: 'You have reached today\'s limit. Please try again tomorrow.', ai_failed: 'The AI could not answer. Please try again.',
        invalid_image: 'That photo could not be read. Please send another one.', image_too_large: 'That photo is too large. Please send a smaller one.', too_many_images: 'You can send up to 3 photos at a time.', _: 'No answer came back. Please try again.'},
      note: 'AI answers can be wrong. Check important points against the papers and solutions.',
      train: 'Let Haneul AI learn from my chats (unticking deletes the kept chats)', edit: 'Edit', del: 'Delete', resend: 'Send again', cancel: 'Cancel', good: 'Helpful', bad: 'Not helpful',
      ask: 'May Haneul AI learn from your chats so it gets better? Only chats an admin reviews are used, and unreviewed ones are deleted after a year. You can use the AI either way and change this any time with the box below.',
      yes: 'Agree', later: 'No thanks',
      guest: 'You can ask twice a day without logging in. Log in to keep going.', guestDone: 'You have used today\'s two free questions. Log in to keep going.',
      pic: 'Add a photo', picTake: 'Take a photo', picPick: 'Choose from album', picDel: 'Remove photo', picMax: 'You can send up to 3 photos at a time.', picBad: 'That photo can\'t be added. Please choose another.',
      picBusy: 'Shrinking the photo…', picAsk: 'Explain the problem in the photo.', picMark: 'photo', picAlt: 'Photo sent', refs: 'Problems used',
      work: {on: 'Work mode on', off: 'Work mode off', hint: 'Turn work mode on or off', intro: 'Work mode: Haneul makes it for you in the open maker. Say what you want! Each step shows here, and "Undo" takes the whole run back.',
        ph: 'What should I make? E.g. three problems like this one · a momentum conservation problem', none: 'I can\'t find an open maker yet. Ask again once the problem, figure or simulation maker has loaded.', login: 'Work mode is for members who are logged in.',
        plan: 'Planning…', working: 'Working…', undo: 'Undo', undone: 'Back to how it was before.', undoFail: 'Could not undo. If the maker was reopened, change it by hand.', stop: 'Stop', stopped: 'Stopped here.', limit: 'That is as far as I got. Tell me to keep going for more.', done: 'Done!'}},
  };
  const t = () => T[ko() ? 'ko' : 'en'];
  /* work mode: one line per action the AI took in the maker (✓ done, ✗ refused or failed) */
  const part = a => '(' + String.fromCharCode(97 + (+a.part || 0)) + ')';
  const STEP = {
    ko: {set_text: a => a.q !== undefined ? '문제 글을 썼어' : a.sol !== undefined ? '해설을 썼어' : '수준·단원을 정했어', set_part: a => a.answer !== undefined ? `${part(a)}의 답을 정했어` : `${part(a)} 소문항을 썼어`,
      remove_part: a => `${part(a)} 소문항을 지웠어`, set_source: () => '출처를 적었어', set_figure: () => '그림을 그렸어', remove_figure: () => '그림을 뺐어', check: () => '검사했어', add_to_paper: () => '시험지에 넣었어',
      open_paper: () => '시험지 화면으로 옮겼어', open_writer: () => '직접 쓰기 화면으로 옮겼어', set_info: () => '정보를 바꿨어', set_options: () => '인쇄 설정을 바꿨어', search: a => `문제를 찾았어${a.query ? ` (${a.query})` : ''}`,
      add_problems: a => `문제 ${a.keys?.length || 0}개를 넣었어`, add_own: () => '직접 쓴 문제를 넣었어', remove: () => '문항을 뺐어', move: () => '순서를 바꿨어', set_points: () => '배점을 바꿨어',
      make_similar: (a, r) => r && r.ok ? `비슷한 문제 ${r.result?.made || a.count || 1}개를 만들어 넣었어` : '비슷한 문제를 만들지 못했어', generate_problem: (a, r) => r && r.ok ? `새 문제 ${r.result?.made || a.count || 1}개를 만들어 넣었어` : '새 문제를 만들지 못했어',
      set_code: () => '코드를 썼어', set_language: a => `언어를 ${a.language === 'c' ? 'C' : 'Python'}로 바꿨어`, set_title: () => '제목을 정했어', run: () => '실행했어', runBad: () => '실행했는데 오류가 났어',
      set_scene: () => '그림을 새로 그렸어', add_objects: a => `그림에 ${a.objects?.length || 0}개를 더했어`, update_object: a => `${a.id}를 고쳤어`, remove_objects: () => '그림에서 지웠어', other: a => a.type},
    en: {set_text: a => a.q !== undefined ? 'Wrote the problem' : a.sol !== undefined ? 'Wrote the solution' : 'Set the level and topic', set_part: a => a.answer !== undefined ? `Set the answer of part ${part(a)}` : `Wrote part ${part(a)}`,
      remove_part: a => `Removed part ${part(a)}`, set_source: () => 'Set the source', set_figure: () => 'Drew the figure', remove_figure: () => 'Removed the figure', check: () => 'Checked the problem', add_to_paper: () => 'Added it to the paper',
      open_paper: () => 'Opened the test paper', open_writer: () => 'Opened the problem writer', set_info: () => 'Changed the details', set_options: () => 'Changed the print options', search: a => `Searched for problems${a.query ? ` (${a.query})` : ''}`,
      add_problems: a => `Added ${a.keys?.length || 0} problem(s)`, add_own: () => 'Added a problem', remove: () => 'Removed an item', move: () => 'Reordered the items', set_points: () => 'Changed the points',
      make_similar: (a, r) => r && r.ok ? `Made ${r.result?.made || a.count || 1} similar problem(s) and put them in` : 'Could not make similar problems', generate_problem: (a, r) => r && r.ok ? `Made ${r.result?.made || a.count || 1} new problem(s) and put them in` : 'Could not make new problems',
      set_code: () => 'Wrote the code', set_language: a => `Switched to ${a.language === 'c' ? 'C' : 'Python'}`, set_title: () => 'Set the title', run: () => 'Ran the simulation', runBad: () => 'Ran it: the program failed',
      set_scene: () => 'Redrew the figure', add_objects: a => `Added ${a.objects?.length || 0} object(s) to the figure`, update_object: a => `Changed ${a.id}`, remove_objects: () => 'Removed objects', other: a => a.type}};
  function stepOf(action, res) {
    const L = STEP[ko() ? 'ko' : 'en'], a = action && typeof action === 'object' ? action : {type: '?'};
    const runBad = a.type === 'run' && res.ok && res.result && res.result.status !== 'finished';
    const label = (runBad ? L.runBad : L[a.type] || L.other)(a, res);
    const why = !res.ok ? res.error : runBad ? (res.result.failure || res.result.stderr || res.result.status) : (a.type === 'check' && Array.isArray(res.result?.problems) && res.result.problems.length ? res.result.problems.slice(0, 3).map(p => typeof p === 'string' ? p : p.code || '').join('; ') : '');
    return {ok: res.ok && !runBad, text: String(label).slice(0, 120), why: String(why || '').replace(/\s+/g, ' ').slice(0, 200)};
  }
  /* saved chats, kept on this device (localStorage hlAiChats, newest first, up to MAX_CHATS), listed on the left of the
     panel as in Gemini; the open one's id in sessionStorage. A chat of this tab from before (sessionStorage hlAiChat)
     becomes the first saved one. */
  const CHATS_KEY = 'hlAiChats', CUR_KEY = 'hlAiChatCur', MAX_CHATS = 40;
  const clean = list => (Array.isArray(list) ? list : []).filter(m => m && typeof m.content === 'string').slice(-MAX_TURNS);
  let chats = [];
  try { chats = (JSON.parse(localStorage.getItem(CHATS_KEY) || '[]') || []).filter(c => c && c.id && Array.isArray(c.messages)).map(c => ({...c, messages: clean(c.messages)})); } catch { chats = []; }
  try { const old = clean(JSON.parse(sessionStorage.getItem(KEY) || '[]')); if (old.length) { chats.unshift({id: 'c' + Date.now().toString(36), at: Date.now(), messages: old}); sessionStorage.removeItem(KEY); } } catch {}
  let cur = ''; try { cur = sessionStorage.getItem(CUR_KEY) || ''; } catch {}
  let history = chats.find(c => c.id === cur)?.messages || [];
  if (!history.length) cur = '';
  const chatTitle = c => { const q = c.messages.find(m => m.role === 'user')?.content || ''; return q.replace(/\s+/g, ' ').trim().slice(0, 40) || '…'; };
  /* a full storage drops the photo thumbnails of the older chats first, then of all; the «사진» marker and the text stay */
  const noThumbs = c => ({...c, messages: c.messages.map(m => (m.photos ? {...m, photos: m.photos.map(() => '')} : m))});
  const store = () => {
    const list = chats.slice(0, MAX_CHATS);
    for (const v of [list, list.map((c, i) => (i ? noThumbs(c) : c)), list.map(noThumbs)]) {
      try { localStorage.setItem(CHATS_KEY, JSON.stringify(v)); break; } catch {}
    }
    try { sessionStorage.setItem(CUR_KEY, cur); } catch {}
  };
  const save = () => {
    history = history.slice(-MAX_TURNS);
    if (!history.length) { if (cur) { cloudDel(cur); chats = chats.filter(c => c.id !== cur); cur = ''; } store(); paintList(); return; }
    if (!cur) cur = 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    const c = {id: cur, at: Date.now(), messages: history};
    chats = [c, ...chats.filter(x => x.id !== cur)].slice(0, MAX_CHATS);
    store(); paintList(); cloudPush(cur);
  };
  /* switching chats: no keyboard on a touch screen (the reader reads first); on a computer the box takes the typing */
  function openChat(id) { if (busy) return; const c = chats.find(x => x.id === id); cur = c ? id : ''; history = c ? c.messages.slice() : []; store(); paint(); paintList(); if (narrow()) side(false); if (touchy()) input.blur(); else input.focus(); }
  const touchy = () => { try { return matchMedia('(pointer:coarse)').matches || !matchMedia('(hover:hover)').matches; } catch { return false; } };
  function delChat(id) { if (busy) return; cloudDel(id); chats = chats.filter(x => x.id !== id); if (id === cur) { cur = ''; history = []; paint(); } store(); paintList(); }
  /* the chats follow the account (community ai-chats.js), so the app and the website list the same ones: on opening and
     when the panel opens, the account's chats join this device's (the newer copy of a chat wins, a chat deleted elsewhere
     goes), and each change here is sent. Only the text goes up: a photo stays on the device that took it, the other
     devices show the «사진» marker. */
  const CHAT_ID = /^c[a-z0-9]{4,30}$/, cloudWait = new Map();
  let cloudAt = 0;
  const fromCloud = (list, old) => (Array.isArray(list) ? list : []).filter(m => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string').map((m, i) => {
    const x = {...m};
    if (m.role === 'user') { const o = old && old[i]; x.photos = o && o.content === m.content && Array.isArray(o.photos) ? o.photos : Array.from({length: Math.min(3, m.photos | 0)}, () => ''); if (!x.photos.length) delete x.photos; }
    return x;
  }).slice(-MAX_TURNS);
  function cloudPush(id) {
    if (!token() || !CHAT_ID.test(id || '')) return;
    clearTimeout(cloudWait.get(id));
    cloudWait.set(id, setTimeout(() => {
      cloudWait.delete(id);
      const c = chats.find(x => x.id === id); if (!c || !c.messages.length) return;
      authed('POST', '/api/me/ai-chats/' + id, {at: c.at || Date.now(), messages: c.messages}).catch(() => {});
    }, 1200));
  }
  function cloudDel(id) {
    if (!token() || !CHAT_ID.test(id || '')) return;
    clearTimeout(cloudWait.get(id)); cloudWait.delete(id);
    authed('DELETE', '/api/me/ai-chats/' + id + '?at=' + Date.now()).catch(() => {});
  }
  async function cloudPull(force) {
    if (!token() || busy || (!force && Date.now() - cloudAt < 20000)) return;
    cloudAt = Date.now();
    let r; try { r = await authed('GET', '/api/me/ai-chats'); } catch { return; }
    if (busy || !r || !Array.isArray(r.chats)) return;
    const dead = new Map((r.deleted || []).filter(d => d && CHAT_ID.test(d.id)).map(d => [d.id, +d.at || 0]));
    const gone = c => dead.has(c.id) && dead.get(c.id) >= (c.at || 0);
    chats = chats.filter(c => !gone(c));
    const there = new Map();
    for (const sc of r.chats) {
      if (!sc || !CHAT_ID.test(sc.id) || !Array.isArray(sc.messages)) continue;
      there.set(sc.id, +sc.at || 0);
      const mine = chats.find(c => c.id === sc.id);
      if (!mine) { const messages = fromCloud(sc.messages, null); if (messages.length) chats.push({id: sc.id, at: +sc.at || 0, messages}); }
      else if ((+sc.at || 0) > (mine.at || 0)) { mine.messages = fromCloud(sc.messages, mine.messages); mine.at = +sc.at || 0; }
    }
    for (const c of chats) if (!there.has(c.id) || (c.at || 0) > there.get(c.id)) cloudPush(c.id);
    chats.sort((a, b) => (b.at || 0) - (a.at || 0)); chats = chats.slice(0, MAX_CHATS);
    if (cur) { const c = chats.find(x => x.id === cur); if (!c) { cur = ''; history = []; } else history = c.messages.slice(); }
    store(); paintList(); if (box && box.classList.contains('on')) paint();
  }
  const narrow = () => matchMedia('(max-width:720px)').matches;
  function side(on) { box.classList.toggle('side', on); try { localStorage.setItem('hlAiSide', on ? '1' : '0'); } catch {} }
  function paintList() {
    const ul = box?.querySelector('.hlai-list'); if (!ul) return;
    ul.innerHTML = chats.length ? chats.map(c => `<li class="${c.id === cur ? 'on' : ''}"><button type="button" data-open="${esc(c.id)}" title="${esc(chatTitle(c))}">${esc(chatTitle(c))}</button><button type="button" class="x" data-del="${esc(c.id)}" aria-label="${esc(t().delChat)}">✕</button></li>`).join('')
      : `<li class="none">${esc(t().noChats)}</li>`;
  }
  /* the tone: Haneul's own voice unless the reader chose another (here or in Settings → Learning → Haneul) */
  let style = 'haneul', train = null;   // train: the account's AI-chat consent, read from the server (null: not known)
  const readTone = () => { try { const v = localStorage.getItem(STYLE_KEY) || (localStorage.getItem(OLD_STYLE_KEY) === 'community' ? 'community' : ''); return TONES.includes(v) ? v : 'haneul'; } catch { return 'haneul'; } };
  style = readTone();
  /* the mascot's name (haneul.js; the reader may rename it): the chat's title and the AI's own name */
  const aiName = () => { try { return window.HL_HANEUL?.name?.() || ''; } catch { return ''; } };
  const title = () => { const n = aiName(); return n ? (ko() ? `AI ${n}` : `${n} AI`) : t().title; };

  const css = `
.hlai-btn{position:fixed;right:18px;bottom:18px;z-index:60;border:0;border-radius:999px;padding:11px 16px;background:var(--rail,#2E3945);color:#fff;
  font:600 14px var(--sans,sans-serif);box-shadow:0 6px 20px rgba(0,0,0,.18);cursor:pointer}
.hlai-btn:hover{background:var(--ink,#16212E)}
.hlai-btn{display:inline-flex;align-items:center;gap:6px;min-height:44px}.hlai-btn svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.75;stroke-linejoin:round;flex:none}
@media(max-width:640px){.hlai-btn{width:44px;height:44px;padding:0;justify-content:center;right:12px}.hlai-btn span{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}}
.hlai{position:fixed;right:18px;bottom:calc(18px + var(--hlai-kb,0px));z-index:61;width:min(420px,calc(100vw - 24px));height:min(620px,calc(100vh - 36px));height:min(620px,calc(100dvh - 36px - var(--hlai-kb,0px)));display:none;flex-direction:column;
  background:var(--paper,#FBFCFD);color:var(--ink,#16212E);border:1px solid var(--grid-bold,#B4CADC);border-radius:12px;box-shadow:0 12px 40px rgba(0,0,0,.22);overflow:hidden;font:14px/1.55 var(--sans,sans-serif)}
.hlai.on{display:flex;flex-direction:row}
.hlai-main{flex:1;min-width:0;display:flex;flex-direction:column}
.hlai-side{display:none;width:178px;flex:none;flex-direction:column;border-right:1px solid var(--grid-bold,#B4CADC);background:rgba(46,57,69,.035);padding:10px 8px;gap:6px;overflow:hidden}
.hlai.side .hlai-side{display:flex}
@media(min-width:721px){.hlai.side{width:min(600px,calc(100vw - 24px))}}
.hlai-new{border:1px solid var(--grid-bold,#B4CADC);background:var(--paper,#FBFCFD);color:inherit;border-radius:999px;padding:7px 12px;font:600 13px var(--sans,sans-serif);cursor:pointer;text-align:left}
.hlai-new:hover{border-color:var(--rail,#2E3945)}
.hlai-sh{font-size:11.5px;font-weight:700;color:var(--graphite,#5C6B7A);margin:6px 4px 0}
.hlai-list{list-style:none;padding:0;margin:0;flex:1;overflow:auto;display:flex;flex-direction:column;gap:1px}
.hlai-list li{display:flex;align-items:center;border-radius:8px}
.hlai-list li.on{background:rgba(46,57,69,.09)}
@media(hover:hover){.hlai-list li:hover{background:rgba(46,57,69,.09)}}
.hlai-list li.none{font-size:12px;color:var(--graphite,#5C6B7A);padding:6px 4px}
.hlai-list button{border:0;background:none;color:inherit;cursor:pointer;font:13px var(--sans,sans-serif);text-align:left;padding:7px 6px}
.hlai-list button[data-open]{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.hlai-list .x{opacity:0;font-size:11px;color:var(--graphite,#5C6B7A);padding:6px}
.hlai-list li.on .x,.hlai-list .x:focus-visible{opacity:.8}
@media(hover:hover){.hlai-list li:hover .x{opacity:.8}}
@media(hover:none){.hlai-list .x{opacity:.55}}
.hlai-sn{font-size:11px;color:var(--graphite,#5C6B7A);margin:0 4px}
.hlai-h .hlai-menu{font-size:16px;line-height:1;padding:4px 6px;color:inherit}
/* a narrow screen: the list slides over the chat */
@media(max-width:720px){.hlai{position:fixed}.hlai.side .hlai-side{position:absolute;left:0;top:0;bottom:0;z-index:2;width:min(250px,78%);background:var(--paper,#FBFCFD);box-shadow:6px 0 24px rgba(0,0,0,.18)}}
html[data-theme="dark"] .hlai-side{background:rgba(255,255,255,.03)}html[data-theme="dark"] .hlai-new{background:#151b22}
@media(max-width:720px){html[data-theme="dark"] .hlai.side .hlai-side{background:#151b22}}
/* phones: a sheet between the top of the screen and the bottom tab bar (which sits above everything, z-index 70),
   sized by top and bottom, not by 100vh, which on a phone counts the space under the browser's toolbars; the
   keyboard, when open, lifts it (--hlai-kb, from visualViewport) */
@media(max-width:640px){
  /* on a phone the chat is a full screen of its own, over the menus (like a chat app): edge to edge, the header below
     the status bar, the box above the keyboard */
  .hlai,html.hlx-has-tabs .hlai{left:0;right:0;top:0;bottom:var(--hlai-kb,0px);width:auto;height:auto!important;max-height:none;border:0;border-radius:0;box-shadow:none;z-index:90}
  .hlai-h{padding-top:calc(10px + env(safe-area-inset-top,0px))}
  .hlai .hlai-f{padding-bottom:calc(10px + env(safe-area-inset-bottom,0px))}
  .hlai .hlai-f textarea{height:52px}
  html.hlai-full,html.hlai-full body{overflow:hidden}
}
.hlai *{box-sizing:border-box;margin:0}
/* the tone and the AI-chat consent live in Settings; the chat does not show them */
.hlai [data-a=style],.hlai .hlai-train{display:none!important}
.hlai-h{display:flex;align-items:center;gap:8px;padding:10px 12px;border-bottom:1px solid var(--grid-bold,#B4CADC)}
.hlai-h b{flex:1;font-size:15px}
.hlai-h button{border:0;background:none;color:var(--graphite,#5C6B7A);cursor:pointer;font:12px var(--sans,sans-serif);padding:4px 6px}
.hlai-log{flex:1;overflow:auto;padding:12px;display:flex;flex-direction:column;gap:10px}
.hlai-m{max-width:88%;padding:8px 11px;border-radius:10px;white-space:pre-wrap;word-break:break-word}
.hlai-m.u{align-self:flex-end;background:var(--rail,#2E3945);color:#fff}
.hlai-act{align-self:flex-end;display:flex;gap:4px;margin-top:-6px}
.hlai-act button{border:0;background:none;color:var(--graphite,#5C6B7A);font:11px var(--sans,sans-serif);cursor:pointer;padding:2px 4px;opacity:.75}
.hlai-act button:hover{opacity:1;text-decoration:underline}
.hlai-edit{align-self:stretch;display:flex;flex-direction:column;gap:6px}
.hlai-edit textarea{width:100%;min-height:64px;resize:vertical;border:1px solid var(--grid-bold,#B4CADC);border-radius:8px;padding:8px;font:14px var(--sans,sans-serif);background:transparent;color:inherit}
.hlai-edit div{display:flex;gap:6px;justify-content:flex-end}
.hlai-edit button{border:1px solid var(--grid-bold,#B4CADC);background:transparent;color:inherit;border-radius:999px;padding:3px 12px;font:12px var(--sans,sans-serif);cursor:pointer}
.hlai-edit button.y{background:var(--rail,#2E3945);color:#fff;border-color:var(--rail,#2E3945)}
.hlai-m.a{align-self:flex-start;background:rgba(46,57,69,.07)}
.hlai-m.e{align-self:flex-start;color:var(--laser,#E02424)}
.hlai-m a{color:inherit;text-decoration:underline}
.hlai-m .katex{font-size:1.05em}
.hlai-m .hlai-dm{display:block;overflow-x:auto;overflow-y:hidden;padding:2px 0;white-space:normal}
.hlai-m code{font:12.5px ui-monospace,SFMono-Regular,Menlo,monospace;background:rgba(127,127,127,.15);border-radius:4px;padding:0 3px}
.hlai-m pre{white-space:pre;overflow-x:auto;background:rgba(127,127,127,.12);border-radius:6px;padding:6px 8px;font:12.5px ui-monospace,SFMono-Regular,Menlo,monospace}
.hlai-src{margin-top:6px;font-size:12px;color:var(--graphite,#5C6B7A)}
.hlai-src a{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.hlai-hint,.hlai-note{color:var(--graphite,#5C6B7A);font-size:12px}
.hlai-note{padding:0 12px 6px}
.hlai-note label{display:flex;gap:6px;align-items:center;margin-top:3px;cursor:pointer}
.hlai-note label[hidden]{display:none}
.hlai-ask{align-self:stretch;border:1px solid var(--grid-bold,#B4CADC);border-radius:10px;padding:9px 11px;font-size:13px}
.hlai-ask div{display:flex;gap:8px;margin-top:8px}
.hlai-ask button,.hlai-fb button{border:1px solid var(--grid-bold,#B4CADC);background:transparent;color:inherit;border-radius:999px;padding:3px 10px;font:12px var(--sans,sans-serif);cursor:pointer}
.hlai-ask button.y{background:var(--rail,#2E3945);color:#fff;border-color:var(--rail,#2E3945)}
.hlai-fb{display:flex;gap:6px;margin-top:6px;font-size:12px;color:var(--graphite,#5C6B7A);white-space:normal}
.hlai-fb button[aria-pressed=true]{background:var(--rail,#2E3945);color:#fff}
.hlai-f{display:flex;gap:8px;padding:10px 12px;border-top:1px solid var(--grid-bold,#B4CADC)}
.hlai-f textarea{flex:1;resize:none;height:44px;border:1px solid var(--grid-bold,#B4CADC);border-radius:8px;padding:8px;font:14px var(--sans,sans-serif);background:transparent;color:inherit}
.hlai-f button{border:0;border-radius:8px;padding:0 14px;background:var(--rail,#2E3945);color:#fff;font:600 13px var(--sans,sans-serif);cursor:pointer}
.hlai-f button:disabled{opacity:.5;cursor:default}
/* photos: the camera button, the menu on a phone, the thumbnails waiting to be sent, the ones in a sent message */
.hlai-f .hlai-pic{flex:none;width:40px;padding:0;background:transparent;color:var(--graphite,#5C6B7A);border:1px solid var(--grid-bold,#B4CADC);display:inline-flex;align-items:center;justify-content:center}
.hlai-f .hlai-pic svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linejoin:round}
.hlai-f .hlai-pic[hidden],.hlai-pics[hidden],.hlai-pmenu[hidden]{display:none}
.hlai-pmenu{display:flex;gap:6px;padding:0 12px 6px}
.hlai-pmenu button{flex:1;border:1px solid var(--grid-bold,#B4CADC);background:transparent;color:inherit;border-radius:999px;padding:7px 10px;font:13px var(--sans,sans-serif);cursor:pointer;min-height:40px}
.hlai-pics{display:flex;gap:8px;padding:8px 12px 0;flex-wrap:wrap;align-items:center}
.hlai-pv{position:relative;width:56px;height:56px;border-radius:8px;overflow:hidden;border:1px solid var(--grid-bold,#B4CADC);background:rgba(127,127,127,.12)}
.hlai-pv img{width:100%;height:100%;object-fit:cover;display:block}
.hlai-pv button{position:absolute;top:2px;right:2px;width:22px;height:22px;border:0;border-radius:50%;background:rgba(0,0,0,.6);color:#fff;font:12px/22px var(--sans,sans-serif);padding:0;cursor:pointer}
.hlai-pv.busy::after{content:"…";position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-weight:700}
.hlai-pics small{font-size:12px;color:var(--graphite,#5C6B7A)}
.hlai-thumbs{display:flex;gap:4px;margin-bottom:4px;flex-wrap:wrap}
.hlai-thumbs img{width:64px;height:64px;object-fit:cover;border-radius:6px;display:block}
.hlai-refs{margin-top:6px;font-size:12px;color:var(--graphite,#5C6B7A);white-space:normal}
.hlai-refs a{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.hlai.drop .hlai-log{outline:2px dashed var(--rail,#2E3945);outline-offset:-8px}
/* work mode: the switch in the header, the steps of a run, its undo */
.hlai-h button[data-a=work]{border:1px solid var(--grid-bold,#B4CADC);border-radius:999px;padding:3px 9px}
.hlai-h button[data-a=work][aria-pressed=true]{background:var(--rail,#2E3945);color:#fff;border-color:var(--rail,#2E3945)}
.hlai-h button[data-a=work][hidden]{display:none}
.hlai-steps{list-style:none;padding:0;margin:6px 0 0;font-size:12.5px;white-space:normal}
.hlai-steps li{padding:1px 0}.hlai-steps li.bad{color:var(--laser,#E02424)}
.hlai-steps small{display:block;margin-left:1.3em;color:var(--graphite,#5C6B7A);overflow-wrap:anywhere}
.hlai-wact{display:flex;gap:6px;margin-top:6px;white-space:normal}
.hlai-wact button{border:1px solid var(--grid-bold,#B4CADC);background:transparent;color:inherit;border-radius:999px;padding:3px 12px;font:12px var(--sans,sans-serif);cursor:pointer}
.hlai-wact span{font-size:12px;color:var(--graphite,#5C6B7A);align-self:center}
html[data-theme="dark"] .hlai{background:#151b22;color:#e6edf3;border-color:#2b3642}
html[data-theme="dark"] .hlai-m.a{background:rgba(255,255,255,.07)}
@media print{.hlai,.hlai-btn{display:none!important}}`;

  const esc = s => s.replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const linkify = s => esc(s).replace(/\bhttps?:\/\/[^\s<>"')\]]+/g, u => `<a href="${u}" target="_blank" rel="noopener">${u}</a>`);

  /* KaTeX (vendor/katex, the site's copy) is loaded the first time an answer has a formula; until then the source shows */
  let katexP = null;
  function loadKatex() {
    if (window.katex) return Promise.resolve(window.katex);
    if (!katexP) katexP = new Promise((resolve, reject) => {
      if (!document.querySelector('link[data-hlai-katex]')) {
        const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = BASE + 'vendor/katex/katex.min.css'; css.dataset.hlaiKatex = '1'; document.head.append(css);
      }
      const js = document.createElement('script'); js.src = BASE + 'vendor/katex/katex.min.js';
      js.onload = () => window.katex ? resolve(window.katex) : reject(new Error('katex'));
      js.onerror = () => { katexP = null; reject(new Error('katex')); };
      document.head.append(js);
    });
    return katexP;
  }
  /* $$…$$ and \[…\] on their own line, $…$ and \(…\) in the text (a $ followed or preceded by a space is a dollar) */
  const MATH = /\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\]|\\\(([\s\S]+?)\\\)|\$(?![\s$])((?:\\\$|[^$\n])+?)(?<![\s\\])\$/g;
  let pendingMath = false;
  function tex(src, display, raw) {
    if (window.katex) {
      try { const h = window.katex.renderToString(src.trim(), {displayMode: display, throwOnError: false, strict: 'ignore', trust: false, maxSize: 30, maxExpand: 1000}); return display ? `<span class="hlai-dm">${h}</span>` : h; }
      catch { return esc(raw); }
    }
    pendingMath = true;
    return esc(raw);
  }
  /* light Markdown: **bold**, `code`, ``` blocks, # headings as bold lines */
  const inline = s => linkify(s).replace(/\*\*([^*\n]+)\*\*/g, '<b>$1</b>').replace(/`([^`\n]+)`/g, '<code>$1</code>').replace(/^#{1,6}\s+(.+)$/gm, '<b>$1</b>');
  function rich(text) {
    let out = '';
    const parts = String(text).split(/```[a-zA-Z]*\n?([\s\S]*?)```/);
    parts.forEach((part, i) => {
      if (i % 2) { out += `<pre>${esc(part.replace(/\n$/, ''))}</pre>`; return; }
      let last = 0;
      for (const m of part.matchAll(MATH)) {
        const display = m[1] != null || m[2] != null;
        let before = part.slice(last, m.index);
        if (display) before = before.replace(/\n$/, '');
        out += inline(before) + tex(m[1] ?? m[2] ?? m[3] ?? m[4], display, m[0]);
        last = m.index + m[0].length;
        if (display && part[last] === '\n') last++;
      }
      out += inline(part.slice(last));
    });
    return out;
  }
  let box, log, input, sendBtn, busy = false;
  /* while an answer is being written, Haneul (haneul.js) shows that it is thinking */
  const thinking = on => { try { dispatchEvent(new CustomEvent('hl-ai-busy', {detail: {on: !!on}})); } catch {} };

  function bubble(role, text, sources, msg) {
    const d = document.createElement('div');
    d.className = 'hlai-m ' + role;
    d.innerHTML = role === 'a' ? rich(text) : linkify(text);
    if (msg && Array.isArray(msg.photos) && msg.photos.length) d.prepend(thumbs(msg.photos));
    if (msg && msg.work) workSteps(d, msg);
    if (msg && msg.id) d.appendChild(feedback(msg));
    if (sources && sources.length) {
      const s = document.createElement('div');
      s.className = 'hlai-src';
      s.innerHTML = `<div>${esc(t().sources)}</div>` + sources.map(x => `<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.title || x.url)}</a>`).join('');
      d.appendChild(s);
    }
    if (msg && Array.isArray(msg.refs) && msg.refs.length) d.appendChild(refList(msg.refs));
    log.appendChild(d);
    log.scrollTop = log.scrollHeight;
    return d;
  }
  /* the photos a message was sent with: the saved thumbnails (only image data URLs), or a «사진» marker when storage was
     too full to keep them */
  const THUMB_RE = /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;
  function thumbs(list) {
    const w = document.createElement('div'); w.className = 'hlai-thumbs';
    for (const src of list.slice(0, MAX_PICS)) {
      if (typeof src === 'string' && THUMB_RE.test(src)) { const im = document.createElement('img'); im.src = src; im.alt = t().picAlt; w.appendChild(im); }
      else { const sp = document.createElement('span'); sp.textContent = '📷 ' + t().picMark; w.appendChild(sp); }
    }
    return w;
  }
  /* «참고한 문제»: the HaslaLab problems the answer was built on (only links on the site) */
  function refList(refs) {
    const r = document.createElement('div'); r.className = 'hlai-refs';
    const h = document.createElement('div'); h.textContent = t().refs; r.appendChild(h);
    for (const x of refs.slice(0, 4)) {
      if (!x || typeof x.url !== 'string' || !/^https:\/\/haslalab\.org\//.test(x.url)) continue;
      const a = document.createElement('a'); a.href = x.url; a.target = '_blank'; a.rel = 'noopener'; a.textContent = String(x.title || x.url).slice(0, 120); r.appendChild(a);
    }
    return r;
  }
  /* 👍/👎 on an answer that was kept for review */
  function feedback(msg) {
    const f = document.createElement('div');
    f.className = 'hlai-fb';
    for (const [good, label] of [[true, '👍 ' + t().good], [false, '👎 ' + t().bad]]) {
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = label; b.setAttribute('aria-pressed', String(msg.fb === good));
      b.addEventListener('click', async () => {
        msg.fb = good; save();
        for (const x of f.querySelectorAll('button')) x.setAttribute('aria-pressed', String(x === b));
        try { await fetch(api() + '/api/ai/feedback', {method: 'POST', headers: {'Content-Type': 'application/json', Authorization: 'Bearer ' + token()}, body: JSON.stringify({id: msg.id, good})}); } catch {}
      });
      f.appendChild(b);
    }
    return f;
  }
  /* the AI-chat box of the member's consent: read when the chat opens, changed by the box under the chat */
  const authed = (method, path, body) => fetch(api() + path, {method, headers: {'Content-Type': 'application/json', Authorization: 'Bearer ' + token()}, ...(body ? {body: JSON.stringify(body)} : {})})
    .then(r => r.ok ? r.json() : Promise.reject(r.status));
  function showTrain() {
    const row = box.querySelector('.hlai-train'), cb = box.querySelector('[data-a=train]');
    row.hidden = !token() || train === null; cb.checked = train === true;
  }
  async function readTrain() {
    if (!token()) { train = null; return showTrain(); }
    try { const st = await authed('GET', '/api/me/consent'); train = st.consent_required ? null : st.ai_train_ok === true; } catch { train = null; }
    showTrain();
    /* the consent is asked at sign-up and changed in Settings → account, not in the chat */
  }
  /* asked once per browser of a member who has not agreed; declining changes nothing (the AI stays open to them) */
  function askOnce() {
    try { if (localStorage.getItem('hlAiAsked')) return; } catch { return; }
    if (box.querySelector('.hlai-ask')) return;
    const d = document.createElement('div'), row = document.createElement('div');
    d.className = 'hlai-ask'; d.textContent = t().ask;
    for (const [v, label, cls] of [[true, t().yes, 'y'], [false, t().later, '']]) {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.className = cls;
      b.addEventListener('click', () => { try { localStorage.setItem('hlAiAsked', '1'); } catch {} d.remove(); if (v) setTrain(true); });
      row.appendChild(b);
    }
    d.appendChild(row);
    log.appendChild(d);
    log.scrollTop = log.scrollHeight;
  }
  async function setTrain(v) {
    try { const r = await authed('POST', '/api/me/consent/ai-train', {on: v}); train = r.ai_train_ok === true; } catch { /* left as it was */ }
    showTrain();
  }
  function loginLink() {
    const a = document.createElement('a');
    a.href = '#/login'; a.textContent = t().loginGo;
    a.addEventListener('click', () => { try { sessionStorage.setItem('hlCmBack', location.hash); } catch {} toggle(false); });
    return a;
  }
  function paint() {
    log.innerHTML = '';
    if (work) { const h = document.createElement('div'); h.className = 'hlai-hint'; h.textContent = t().work.intro; log.appendChild(h); }
    else if (!history.length) { const h = document.createElement('div'); h.className = 'hlai-hint'; h.textContent = t().hint; log.appendChild(h); }
    if (!token()) {
      const d = document.createElement('div'); d.className = 'hlai-hint'; d.textContent = t().guest + ' ';
      d.appendChild(loginLink());
      log.appendChild(d);
    }
    pendingMath = false;
    history.forEach((m, i) => { bubble(m.role === 'user' ? 'u' : 'a', m.content, m.sources, m); if (m.role === 'user') log.appendChild(actions(i)); });
    if (pendingMath) loadKatex().then(() => { if (box.classList.contains('on') && !busy) paint(); }).catch(() => {});
  }
  /* the answer arrives as server-sent events: meta, delta (text), done (the whole answer, links, id) or error */
  async function readEvents(res, on) {
    const reader = res.body.getReader(), dec = new TextDecoder();
    let buf = '';
    for (;;) {
      const {value, done} = await reader.read();
      if (done) break;
      buf += dec.decode(value, {stream: true});
      let i;
      while ((i = buf.indexOf('\n\n')) >= 0) {
        const block = buf.slice(0, i); buf = buf.slice(i + 2);
        const ev = (/^event: (\w+)/m.exec(block) || [])[1], data = (/^data: (.*)$/m.exec(block) || [])[1];
        if (ev && data) { try { on(ev, JSON.parse(data)); } catch {} }
      }
    }
  }
  /* edit or delete one of the member's own messages, as other chat apps do. Deleting takes the message and the answer
     to it; editing drops everything from that message on and asks again. What the member allowed to be kept for
     training goes with it on the server too. */
  function dropFrom(i, n) {
    const gone = history.splice(i, n);
    const ids = gone.map(m => m.id).filter(Boolean);
    if (ids.length && token()) fetch(api() + '/api/ai/feedback', {method: 'POST', headers: {'Content-Type': 'application/json', Authorization: 'Bearer ' + token()}, body: JSON.stringify({remove: ids})}).catch(() => {});
    save();
  }
  function actions(i) {
    const row = document.createElement('div');
    row.className = 'hlai-act';
    const mk = (label, fn) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.addEventListener('click', () => { if (!busy) fn(); }); row.appendChild(b); };
    mk(t().edit, () => editAt(i, row));
    mk(t().del, () => { dropFrom(i, history[i + 1] && history[i + 1].role === 'assistant' ? 2 : 1); paint(); });
    return row;
  }
  function editAt(i, row) {
    const bubbleEl = row.previousElementSibling, box2 = document.createElement('div'), ta = document.createElement('textarea'), btns = document.createElement('div');
    box2.className = 'hlai-edit'; ta.value = history[i].content; ta.maxLength = 4000;
    const mk = (label, cls, fn) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.className = cls; b.addEventListener('click', fn); btns.appendChild(b); };
    mk(t().cancel, '', () => paint());
    mk(t().resend, 'y', () => { const v = ta.value.trim(); if (!v || busy) return; dropFrom(i, history.length - i); input.value = v; send(); });
    ta.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); btns.lastChild.click(); } else if (e.key === 'Escape') paint(); });
    box2.append(ta, btns);
    bubbleEl.replaceWith(box2); row.remove();
    ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length);
  }
  /* ── work mode (작업 모드) in the Workshop ─────────────────────────────────────────────────────────────────────
     On a maker page (#/workshop/make, /draw, /create) the chat opens in work mode: the request goes to /api/ai/agent
     (community/src/ai-agent.js) with the open maker's kind and state, and the AI answers with actions. Each action is
     checked and applied by the maker's registration (workshop-agent.js: HL_WORKSHOP_AGENT, in this page or in the
     maker's same-origin frame), its result goes back with the next round, up to WORK_ROUNDS rounds, until the AI says it
     is done. Before the first action the maker's state is kept, so "되돌리기" puts the whole run back. */
  const WORK_ROUNDS = 6;
  let work = false, stopWork = false;
  const runs = new Map();   // run id → the makers' states before it, for undo (this page only)
  function findAgent() {
    const pick = w => { try { return w && w.HL_WORKSHOP_AGENT && typeof w.HL_WORKSHOP_AGENT.current === 'function' ? w.HL_WORKSHOP_AGENT.current() : null; } catch { return null; } };
    let a = pick(window);
    if (a) return a;
    for (const f of document.querySelectorAll('iframe')) { a = pick(f.contentWindow); if (a) return a; }
    return null;
  }
  const workshopPage = () => /^#\/workshop\/(?:make|draw|create)(?:[?/]|$)/.test(location.hash) || !!findAgent();
  function paintWork() {
    const b = box.querySelector('[data-a=work]'), W = t().work, page = workshopPage();
    if (!page) work = false;
    b.hidden = !page; b.setAttribute('aria-pressed', String(work)); b.textContent = work ? W.on : W.off; b.title = W.hint;
    input.placeholder = tl(work ? W.ph : t().ph);
    const pb = box.querySelector('[data-a=pic]'); pb.hidden = work; pb.setAttribute('aria-label', t().pic); pb.title = t().pic;
    if (work && pics.length) { pics = []; paintPics(); }
    if (work) picMenu(false);
  }
  function workSteps(d, msg) {
    const w = msg.work, W = t().work;
    if (w.lines?.length) {
      const ul = document.createElement('ul'); ul.className = 'hlai-steps';
      for (const l of w.lines) {
        const li = document.createElement('li'); li.className = l.ok ? 'ok' : 'bad'; li.textContent = (l.ok ? '✓ ' : '✗ ') + l.text;
        if (l.why) { const sm = document.createElement('small'); sm.textContent = l.why; li.appendChild(sm); }
        ul.appendChild(li);
      }
      d.appendChild(ul);
    }
    const row = document.createElement('div'); row.className = 'hlai-wact';
    if (w.live) {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = W.stop; b.addEventListener('click', () => { stopWork = true; b.disabled = true; }); row.appendChild(b);
    } else if (w.undone) { const sp = document.createElement('span'); sp.textContent = W.undone; row.appendChild(sp); }
    else if (runs.has(w.run)) {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = W.undo;
      b.addEventListener('click', async () => {
        if (busy) return;
        b.disabled = true;
        try { for (const x of runs.get(w.run).slice().reverse()) await x.agent.restore(x.snap); w.undone = true; runs.delete(w.run); save(); paint(); }
        catch { b.disabled = false; const sp = document.createElement('span'); sp.textContent = W.undoFail; row.appendChild(sp); }
      });
      row.appendChild(b);
    }
    if (row.childNodes.length) d.appendChild(row);
  }
  async function workSend(q) {
    const W = t().work;
    const fail = (text, login) => { const e = bubble('e', text + ' '); if (login) e.appendChild(loginLink()); };
    if (!token()) return fail(W.login, true);
    let agent = findAgent();
    if (!agent) return fail(W.none);
    input.value = '';
    history.push({role: 'user', content: q.slice(0, 2000)});
    save(); paint();
    busy = true; sendBtn.disabled = true; stopWork = false; thinking(true);
    const run = 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), snaps = [], steps = [], says = [];
    const msg = {role: 'assistant', content: '', work: {run, kind: agent.kind, lines: [], live: true}};
    const live = bubble('a', W.plan, null, msg);
    const draw = note => { live.innerHTML = rich(says.join('\n\n') || note || W.working); workSteps(live, msg); log.scrollTop = log.scrollHeight; };
    let finished = false, error = null;
    try {
      try { localStorage.setItem('hlAiAsk', String((+localStorage.getItem('hlAiAsk') || 0) + 1)); } catch {}   /* Haneul's Buddy (home-show.js) */
      for (let round = 0; round < WORK_ROUNDS && !stopWork; round++) {
        agent = findAgent();
        if (!agent) break;
        /* the state of each maker the run touches, before its first change (the writer and the paper are two) */
        if (!snaps.some(x => x.kind === agent.kind)) snaps.push({kind: agent.kind, agent, snap: agent.snapshot()});
        const r = await fetch(api() + '/api/ai/agent', {method: 'POST', headers: {'Content-Type': 'application/json', Authorization: 'Bearer ' + token()},
          body: JSON.stringify({kind: agent.kind, request: q.slice(0, 2000), state: agent.describe(), steps, round, lang: ko() ? 'ko' : 'en', style, name: aiName()})});
        const data = await r.json().catch(() => ({}));
        if (!r.ok) throw Object.assign(new Error(data.error || '_'), {code: data.error});
        if (data.say) says.push(String(data.say));
        draw();
        const actions = Array.isArray(data.actions) ? data.actions : [], results = [];
        for (const action of actions) {
          if (stopWork) break;
          const res = await agent.run(action);
          results.push(res);
          msg.work.lines.push(stepOf(action, res));
          draw();
        }
        steps.push({say: data.say || '', actions: actions.slice(0, results.length), results});
        if (data.done && !stopWork) { finished = true; break; }
      }
    } catch (e) { error = e; }
    delete msg.work.live;
    const end = error ? (t().err[error.code] || t().err._) : stopWork ? W.stopped : finished ? '' : W.limit;
    msg.content = [...says, end].filter(Boolean).join('\n\n') || W.done;
    if (msg.work.lines.length && snaps.length) runs.set(run, snaps);
    history.push(msg); save(); paint();
    busy = false; sendBtn.disabled = false; input.focus(); thinking(false);
  }
  /* ── photos ────────────────────────────────────────────────────────────────────────────────────────────────
     Each picture is drawn on a canvas at most PIC_SIDE px on its long side and saved as WebP (JPEG where the browser
     cannot write WebP), lowering the quality and then the size until it is under PIC_BYTES; a THUMB px thumbnail is kept
     for the saved chat. */
  const MAX_PICS = 3, PIC_SIDE = 1600, PIC_BYTES = 950 * 1024, THUMB = 128;
  let pics = [];   // {data, thumb} or {busy: true} while it is being shrunk
  const viaImg = file => new Promise((resolve, reject) => {
    const u = URL.createObjectURL(file), im = new Image();
    im.onload = () => { resolve(im); setTimeout(() => URL.revokeObjectURL(u), 0); };
    im.onerror = () => { URL.revokeObjectURL(u); reject(new Error('img')); };
    im.src = u;
  });
  const decode = file => (window.createImageBitmap ? createImageBitmap(file, {imageOrientation: 'from-image'}).catch(() => viaImg(file)) : viaImg(file));
  const toBlob = (c, type, q) => new Promise(resolve => { try { c.toBlob(b => resolve(b), type, q); } catch { resolve(null); } });
  const toData = b => new Promise((resolve, reject) => { const r = new FileReader(); r.onload = () => resolve(String(r.result)); r.onerror = reject; r.readAsDataURL(b); });
  const scaled = (img, side) => {
    const w0 = img.width || img.naturalWidth, h0 = img.height || img.naturalHeight, k = Math.min(1, side / Math.max(w0, h0));
    const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w0 * k)); c.height = Math.max(1, Math.round(h0 * k));
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
    return c;
  };
  async function shrink(file) {
    if (!file || !/^image\//.test(file.type || '')) throw new Error('type');
    const img = await decode(file);
    if (!(img.width || img.naturalWidth)) throw new Error('img');
    let out = null;
    for (let side = PIC_SIDE; side >= 600 && !out; side = Math.round(side * 0.75)) {
      const c = scaled(img, side);
      for (const q of [0.85, 0.72, 0.6]) {
        let b = await toBlob(c, 'image/webp', q);
        if (!b || b.type !== 'image/webp') b = await toBlob(c, 'image/jpeg', q);
        if (b && b.size <= PIC_BYTES) { out = b; break; }
      }
    }
    if (!out) throw new Error('big');
    const thumb = scaled(img, THUMB).toDataURL('image/jpeg', 0.6);
    if (img.close) img.close();
    return {data: await toData(out), thumb};
  }
  function paintPics(note) {
    const strip = box.querySelector('.hlai-pics');
    strip.innerHTML = '';
    pics.forEach((p, i) => {
      const v = document.createElement('span'); v.className = 'hlai-pv' + (p.busy ? ' busy' : '');
      if (p.thumb) { const im = document.createElement('img'); im.src = p.thumb; im.alt = ''; v.appendChild(im); }
      if (!p.busy) { const x = document.createElement('button'); x.type = 'button'; x.textContent = '✕'; x.setAttribute('aria-label', t().picDel); x.addEventListener('click', () => { pics.splice(i, 1); paintPics(); }); v.appendChild(x); }
      strip.appendChild(v);
    });
    if (note) { const sm = document.createElement('small'); sm.textContent = note; sm.setAttribute('role', 'status'); strip.appendChild(sm); }
    strip.hidden = !pics.length && !note;
    sendBtn.disabled = busy || pics.some(p => p.busy);
  }
  async function addPics(files) {
    if (work || busy) return;
    const list = [...(files || [])].filter(f => /^image\//.test(f.type || ''));
    if (!list.length) return;
    let note = '';
    const room = MAX_PICS - pics.length;
    if (list.length > room) note = t().picMax;
    for (const f of list.slice(0, Math.max(0, room))) {
      const slot = {busy: true};
      pics.push(slot); paintPics(t().picBusy);
      try { Object.assign(slot, await shrink(f)); delete slot.busy; }
      catch { pics = pics.filter(p => p !== slot); note = t().picBad; }
      paintPics(note);
    }
  }
  function picMenu(on) { box.querySelector('.hlai-pmenu').hidden = !on; }
  /* the practice problem on screen (practice.html in the learn page's frame, same origin), for 하슬라랩 서칭 */
  const practiceItem = () => { try { const f = document.getElementById('learnPracticeFrame'); const v = f && f.contentWindow && f.contentWindow.HL_PRACTICE_ITEM ? f.contentWindow.HL_PRACTICE_ITEM() : ''; return /^[a-z0-9]+-[A-Za-z0-9~._-]{1,80}$/.test(v || '') ? v : ''; } catch { return ''; } };
  /* an earlier message as the Worker reads it: a photo goes as the text the AI read from it (or a marker) */
  const wire = m => {
    let c = m.content;
    if (m.role === 'user' && m.photoText) c += '\n\n' + m.photoText;
    else if (m.role === 'user' && Array.isArray(m.photos) && m.photos.length) c += `\n[${t().picMark} ${m.photos.length}]`;
    return {role: m.role, content: c.slice(0, 4000)};
  };
  async function send() {
    if (pics.some(p => p.busy) || busy) return;
    let q = input.value.trim();
    if (work) { if (q) workSend(q); return; }
    const sending = pics.filter(p => p.data);
    if (!q && !sending.length) return;
    if (!q) q = t().picAsk;
    input.value = '';
    pics = []; paintPics(); picMenu(false);
    const mine = {role: 'user', content: q.slice(0, 4000), ...(sending.length ? {photos: sending.map(p => p.thumb)} : {})};
    history.push(mine);
    save(); paint();
    busy = true; sendBtn.disabled = true; thinking(true);
    const live = bubble('a', t().wait);
    let text = '', final = null, failed = null, timer = 0;
    const draw = () => { timer = 0; live.innerHTML = rich(text.replace(/^\s+/, '')); log.scrollTop = log.scrollHeight; };
    try {
      try { localStorage.setItem('hlAiAsk', String((+localStorage.getItem('hlAiAsk') || 0) + 1)); } catch {}   /* Haneul's Buddy (home-show.js) */
      const r = await fetch(api() + '/api/ai/chat', {method: 'POST', headers: {'Content-Type': 'application/json', ...(token() ? {Authorization: 'Bearer ' + token()} : {})},
        body: JSON.stringify({lang: ko() ? 'ko' : 'en', style, name: aiName(), purposes: (() => { try { const v = JSON.parse(localStorage.getItem('hlPurposes') || 'null'); return Array.isArray(v) ? v.slice(0, 8) : undefined; } catch { return undefined; } })(), stream: true,
          messages: history.map((m, i) => (i === history.length - 1 ? {role: m.role, content: m.content} : wire(m))),
          ...(sending.length ? {images: sending.map(p => p.data)} : {}), page: String(location.hash || '').slice(0, 400), item: practiceItem()})});
      if (!r.ok) { const data = await r.json().catch(() => ({})); throw Object.assign(new Error(data.error || '_'), {code: data.error}); }
      if (/event-stream/.test(r.headers.get('Content-Type') || '') && r.body) {
        await readEvents(r, (ev, data) => {
          if (ev === 'delta') { text += data.t || ''; if (!timer) timer = setTimeout(draw, 60); }
          else if (ev === 'done') final = data;
          else if (ev === 'error') failed = data.error || '_';
        });
      } else final = await r.json();
      if (failed || !final) throw Object.assign(new Error(failed || '_'), {code: failed});
      clearTimeout(timer);
      if (final.photo && typeof final.photo.text === 'string') mine.photoText = final.photo.text.slice(0, 2000);
      history.push({role: 'assistant', content: String(final.answer || text), sources: Array.isArray(final.sources) ? final.sources : [], refs: Array.isArray(final.refs) ? final.refs.slice(0, 4) : [], id: final.id || null});
      save(); paint();
    } catch (e) {
      clearTimeout(timer);
      live.className = 'hlai-m e';
      live.textContent = (t().err[e.code] || t().err._) + ' ';
      if (e.code === 'guest_limit' || e.code === 'login_required') live.appendChild(loginLink());
      history.pop(); save();
      /* the photos come back to the input, so they can be sent again */
      if (sending.length && !pics.length) { pics = sending; if (!input.value) input.value = q === t().picAsk ? '' : q; }
    } finally { busy = false; paintPics(); input.focus(); thinking(false); }
  }
  /* the on-screen keyboard: how much of the bottom of the window it covers, so the input stays above it */
  const vv = window.visualViewport, keyboard = () => { if (!vv) return; const kb = Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop)); box.style.setProperty('--hlai-kb', (kb > 60 ? kb : 0) + 'px'); };
  function toggle(on) { box.classList.toggle('on', on); btn.style.display = on ? 'none' : '';
    if (vv) for (const ev of ['resize', 'scroll']) on ? vv.addEventListener(ev, keyboard) : vv.removeEventListener(ev, keyboard);
    if (on) { work = workshopPage(); paintWork(); keyboard(); paint(); readTrain(); cloudPull(false); input.focus(); } else box.style.removeProperty('--hlai-kb'); }

  const sheet = document.createElement('style'); sheet.textContent = css; document.head.appendChild(sheet);
  const btn = document.createElement('button');
  /* a chat icon and its label; on a phone only the icon shows, a 44 px circle above the tab bar (the label stays as its name) */
  const btnLabel = T => { btn.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5.5h14v10H11l-4.5 3.5v-3.5H5z"/></svg><span>${esc(T.open)}</span>`; btn.setAttribute('aria-label', T.open); };
  btn.className = 'hlai-btn'; btn.type = 'button'; btnLabel(t());
  btn.addEventListener('click', () => toggle(true));
  box = document.createElement('div');
  box.className = 'hlai'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', title());
  box.innerHTML = `<aside class="hlai-side" aria-label="${esc(t().chats)}"><button type="button" class="hlai-new" data-a="new">＋ <span data-t="newChat">${esc(t().newChat)}</span></button><p class="hlai-sh" data-t="chats">${esc(t().chats)}</p><ul class="hlai-list"></ul><p class="hlai-sn" data-t="savedHere">${esc(t().savedHere)}</p></aside><div class="hlai-main"><div class="hlai-h"><button type="button" class="hlai-menu" data-a="side" aria-label="${esc(t().list)}" title="${esc(t().list)}">☰</button><b data-title>${esc(title())}</b><button type="button" data-a="work" aria-pressed="false" hidden title="${esc(t().work.hint)}">${esc(t().work.off)}</button><button type="button" data-a="style" title="${esc(t().styleHint)}">${esc(t().style[style])}</button><button type="button" data-a="clear">${esc(t().clear)}</button><button type="button" data-a="close" aria-label="${esc(t().close)}">✕</button></div>
<div class="hlai-log" aria-live="polite"></div><div class="hlai-note"><span data-t="note">${esc(t().note)}</span><label class="hlai-train" hidden><input type="checkbox" data-a="train"><span data-t="train">${esc(t().train)}</span></label></div>
<div class="hlai-pics" hidden></div><div class="hlai-pmenu" hidden><button type="button" data-a="take" data-t="picTake">${esc(t().picTake)}</button><button type="button" data-a="pick" data-t="picPick">${esc(t().picPick)}</button></div>
<form class="hlai-f"><button type="button" class="hlai-pic" data-a="pic" aria-label="${esc(t().pic)}" title="${esc(t().pic)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3.5l1.6-2.5h5.8L16.5 8H20v11H4z"/><circle cx="12" cy="13.2" r="3.4"/></svg></button><input type="file" accept="image/*" capture="environment" data-in="camera" hidden><input type="file" accept="image/*" multiple data-in="album" hidden><textarea rows="2" maxlength="4000" placeholder="${esc(t().ph)}"></textarea><button type="submit" data-t="send">${esc(t().send)}</button></form></div>`;
  log = box.querySelector('.hlai-log'); input = box.querySelector('textarea'); sendBtn = box.querySelector('.hlai-f button[type=submit]');
  /* photos: on a phone the button offers the camera or the album; on a computer it opens the file chooser, and a pasted or
     dropped picture is added too */
  const camIn = box.querySelector('[data-in=camera]'), albumIn = box.querySelector('[data-in=album]');
  const coarse = () => { try { return matchMedia('(pointer:coarse)').matches; } catch { return false; } };
  box.querySelector('[data-a=pic]').addEventListener('click', () => { if (busy || work) return; if (coarse()) picMenu(box.querySelector('.hlai-pmenu').hidden); else albumIn.click(); });
  box.querySelector('[data-a=take]').addEventListener('click', () => { picMenu(false); camIn.click(); });
  box.querySelector('[data-a=pick]').addEventListener('click', () => { picMenu(false); albumIn.click(); });
  for (const el of [camIn, albumIn]) el.addEventListener('change', () => { const f = [...el.files]; el.value = ''; addPics(f); });
  input.addEventListener('paste', e => { const f = [...((e.clipboardData && e.clipboardData.files) || [])].filter(x => /^image\//.test(x.type)); if (f.length && !work) { e.preventDefault(); addPics(f); } });
  const hasFiles = e => !!e.dataTransfer && [...(e.dataTransfer.types || [])].includes('Files');
  box.addEventListener('dragover', e => { if (!hasFiles(e) || work) return; e.preventDefault(); box.classList.add('drop'); });
  box.addEventListener('dragleave', e => { if (e.target === box || !box.contains(e.relatedTarget)) box.classList.remove('drop'); });
  box.addEventListener('drop', e => { if (!hasFiles(e)) return; e.preventDefault(); box.classList.remove('drop'); addPics(e.dataTransfer.files); });
  box.querySelector('[data-a=close]').addEventListener('click', () => toggle(false));
  box.querySelector('[data-a=style]').addEventListener('click', e => {
    style = TONES[(TONES.indexOf(style) + 1) % TONES.length];
    try { localStorage.setItem(STYLE_KEY, style); } catch {}
    e.currentTarget.textContent = t().style[style];
  });
  box.querySelector('[data-a=train]').addEventListener('change', e => setTrain(e.currentTarget.checked));
  box.querySelector('[data-a=work]').addEventListener('click', () => { if (busy) return; work = !work; paintWork(); paint(); input.focus(); });
  /* leaving the Workshop turns work mode off; coming to a maker with the chat open shows the switch */
  addEventListener('hashchange', () => { if (!box.classList.contains('on') || busy) return; const was = work; if (!workshopPage()) work = false; paintWork(); if (was !== work) paint(); });
  box.querySelector('[data-a=clear]').addEventListener('click', () => { history = []; save(); paint(); });
  box.querySelector('[data-a=new]').addEventListener('click', () => openChat(''));
  box.querySelector('[data-a=side]').addEventListener('click', () => side(!box.classList.contains('side')));
  /* one tap opens a chat: a hover-only change no longer eats the first tap, and pressing a row keeps the box's focus
     where it is, so a closing keyboard does not move the list out from under the finger before the click lands */
  box.querySelector('.hlai-list').addEventListener('pointerdown', e => { if (e.target.closest('[data-open],[data-del]')) e.preventDefault(); });
  box.querySelector('[data-a=new]').addEventListener('pointerdown', e => e.preventDefault());
  box.querySelector('.hlai-list').addEventListener('click', e => { const o = e.target.closest('[data-open]'), d = e.target.closest('[data-del]'); if (d) delChat(d.dataset.del); else if (o) openChat(o.dataset.open); });
  try { if (localStorage.getItem('hlAiSide') !== '0' && !narrow()) box.classList.add('side'); } catch {}
  paintList();
  box.querySelector('form').addEventListener('submit', e => { e.preventDefault(); send(); });
  input.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(); } });
  /* another part of the site asks for the chat (the problem maker's "하늘 AI에게 말하기", teach.js in its frame): open it,
     with a request typed in when one is given and the box is empty */
  addEventListener('hl-ai-open', e => {
    if (!box.classList.contains('on')) toggle(true);
    const text = e && e.detail && typeof e.detail.text === 'string' ? e.detail.text.slice(0, 500) : '';
    if (text && !input.value.trim()) input.value = text;
    /* the camera (scan.js) hands over the photo of the problem */
    const files = e && e.detail && Array.isArray(e.detail.files) ? e.detail.files.filter(f => f instanceof Blob) : [];
    if (files.length) addPics(files);
    input.focus();
  });
  /* Settings changed the tone or the name */
  addEventListener('hl-haneul-change', () => { style = readTone(); relabel(); });
  addEventListener('storage', e => { if (e.key === 'hlCmTok' && box.classList.contains('on')) { paint(); readTrain(); } });
  addEventListener('storage', e => { if (e.key === 'hlCmTok' && e.newValue) cloudPull(true); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) cloudPull(false); });
  setTimeout(() => cloudPull(true), 1500);
  /* the site switches language without a reload (setLang sets <html lang>): every fixed label follows */
  function relabel() {
    const T = t();
    btnLabel(T);
    box.setAttribute('aria-label', title());box.querySelector('[data-title]').textContent = title();
    for (const el of box.querySelectorAll('[data-t]')) el.textContent = T[el.dataset.t];
    const sb = box.querySelector('[data-a=style]'); sb.textContent = T.style[style]; sb.title = T.styleHint;
    box.querySelector('[data-a=clear]').textContent = T.clear;
    box.querySelector('[data-a=side]').setAttribute('aria-label', T.list); box.querySelector('[data-a=side]').title = T.list; box.querySelector('.hlai-side').setAttribute('aria-label', T.chats); paintList();
    box.querySelector('[data-a=close]').setAttribute('aria-label', T.close);
    input.placeholder = tl(T.ph); paintWork();
    if (box.classList.contains('on') && !busy) paint();
  }
  let shown = ko();
  new MutationObserver(() => { if (ko() !== shown) { shown = ko(); relabel(); } }).observe(document.documentElement, {attributes: true, attributeFilter: ['lang']});
  if (window.HL_I18N && window.HL_I18N.ready) window.HL_I18N.ready.then(ok => { if (ok) relabel(); });
  document.body.append(btn, box);
})();
