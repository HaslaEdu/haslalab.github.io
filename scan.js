/* Camera search, laid out as the photo-search apps students already know: point the phone at a problem, take the
   picture, and the one problem nearest the middle is cut out on its own (the box can still be moved); then
   - 풀이 검색 (signed in): the problem is read on the server only — problem-bank /identify → community OCR → Gemini — and
     the photo is kept (scan-samples.js: 90 days; a year for training only when the member switches it on); the matching problems are listed with how alike
     they are (유사도: character 3-gram overlap of the text read and the problem's text, computed here); one opens on the
     search page with its solution. While it searches, a short waiting screen with an ad slot (a HaslaLab card while ads
     are off) and a progress bar.
   - AI 해설: the photo goes to 하늘 (ai-chat.js) with a request for a step-by-step explanation.
   - 질문하기: the photo and a short note become a Q&A post in the community (#/community/qna), where teachers and
     olympiad medalists answer, their badges beside their names; or the question goes to 하늘.
   A full-screen layer, not a page: window.HL_SCAN.open(mode) opens it (Home's camera button, the tab bar's camera), the
   back button or ✕ closes it. The live camera needs getUserMedia (the app asks for the camera permission); without it the
   phone's own camera opens through a file input. The picture leaves the device only when a search or a question is sent.
   Signed in, the photo goes to the server's reader at once (community /scan/locate, Gemini): it returns every problem's
   box and text, the one nearest the middle is picked, the others can be tapped, and 여러 문제 찾기 searches them all by
   their text. Until it answers (or without sign-in) the box is a plain projection-profile cut of text lines on the phone.
   The shot is the camera's full still (ImageCapture) where the phone offers one, else a 4K video frame. */
(() => {
  'use strict';
  const API = 'https://haslalab-problem-bank.haslalab.workers.dev/api/problem-bank/identify';
  const MAX_SIDE = 2600, MIN_CROP = 48, WAIT_MIN = 2200, MIN_SIM = 30, MIN_WHOLE = 45;
  const ko = () => (document.documentElement.lang || 'ko').toLowerCase().startsWith('ko');
  /* the site's language (site-i18n.js: ko en es fr de pt ru ja zh vi id hi bn ar). The problem bank keeps Korean and
     English texts, so its search runs in Korean for Korean and in English otherwise; a question to a tutor keeps the
     asker's own language. */
  const siteLang = () => (document.documentElement.lang || 'en').toLowerCase().split('-')[0];
  const bankLang = () => ko() ? 'ko' : 'en';
  const langName = code => { try { return new Intl.DisplayNames([document.documentElement.lang || 'en'], {type: 'language'}).of(code) || code; } catch (e) { return code; } };
  const T = {
    ko: {close: '닫기', find: '풀이 찾기', explain: 'AI 해설', tipFind: '문제 하나가 가운데 오도록 찍어 주세요', tipExplain: '모르는 문제를 찍으면 하늘이 설명해요',
      gallery: '앨범에서 고르기', shoot: '찍기', noCam: '카메라를 열 수 없어요. 아래 버튼으로 사진을 찍거나 골라 주세요.', takePhoto: '사진 찍기', camWait: '카메라 켜는 중…',
      crop: '한 문제만 잘라주세요', cropHelp: '모서리를 끌어 범위를 맞춰요', retake: '다시 찍기', go: '검색하기', goAi: '하늘에게 묻기',
      prep: '풀이 준비 중', reading: '문제를 읽는 중', searching: '비슷한 문제를 찾는 중',
      ad: '광고', house: '추천', count: n => `${n}개의 유사 문제가 검색되었어요`, none: '문제집에 같거나 비슷한 문제가 없어요. AI 해설에서 바로 풀이를 볼 수 있어요.',
      tabFind: '풀이 검색', tabAi: 'AI 해설', similar: '비슷한 문제', same: '같은 문제', sim: '유사도', open: '풀이 보기',
      askQ: '찾는 문제가 없나요?', askQ2: '선생님에게 직접 물어보세요!', askBadge: '올림피아드 메달리스트·선생님 뱃지가 있는 분들이 답해요', askBtn: '질문하기',
      askWho: '누구에게 물어볼까요?', askTeacher: '선생님·메달리스트에게', askTeacherSub: '같은 언어를 쓰는 선생님·메달리스트에게 배정돼요', askAiNow: '하늘(AI)에게', askAiSub: '바로 단계별로 설명해 줘요',
      qTitle: '제목', qBody: '어디서 막혔는지 적어 주세요 (선택)', qSend: '질문 올리기', qSent: '질문을 올렸어요. 답이 달리면 알림으로 알려드려요.', qTo: '{lang} 튜터 {who}님에게 질문을 배정했어요. 답이 달리면 알려드려요.', qPool: '{lang} 튜터 질문함에 올렸어요. 먼저 본 선생님이 답해요.', qFail: '질문을 올리지 못했어요. 잠시 뒤 다시 해 주세요.',
      qTitleDefault: '사진 질문', qRead: '사진에서 읽은 내용', login: '로그인하면 질문을 올릴 수 있어요.', loginBtn: '로그인',
      aiHead: '하늘이 이 문제를 풀어 줄게요', aiText: '사진을 하늘에게 보내면 풀이 과정을 단계별로 설명해요. 막힌 부분을 이어서 물어볼 수도 있어요.', aiBtn: 'AI 해설 받기',
      aiAsk: '이 문제를 단계별로 풀어서 설명해 줘.', limit: '사진 검색은 하루 7번까지예요. 오늘 몫을 다 썼어요. 내일 다시 쓸 수 있어요.', loginFind: '사진 검색은 로그인하면 쓸 수 있어요.', keepNote: '찍은 사진은 검색 품질을 살피려고 90일 보관해요.', trainLabel: 'AI 학습에도 써도 좋아요 (선택, 1년 보관)', unreadSrv: '글자를 읽지 못했어요. 문제가 잘 보이게 다시 찍어 주세요.', fail: '찾지 못했어요. 잠시 뒤 다시 해 주세요.',
      unread: '사진에서 글자를 읽지 못했어요. 문제가 화면에 크게, 밝게 들어오게 다시 찍어 주세요.', expand: '사진 크게 보기',
      light: '플래시', nativeCam: '휴대폰 카메라 앱으로 찍기 (가장 선명해요)', nativeShort: '폰 카메라', locating: '문제 찾는 중…', tidying: '종이를 반듯하게 펴는 중…', toAi: 'AI 해설 바로 보기', fbQ: '찾던 문제가 맞나요?', fbYes: '맞아요', fbNo: '아니에요', fbThanks: '알려주셔서 고마워요', save: '오답노트에 저장', saved: '저장됨 ✓', notes: '오답노트 보기', found: n => `문제 ${n}개를 찾았어요 · 눌러서 고르기`, findAll: n => `여러 문제 찾기 (${n})`, allHead: n => `문제 ${n}개 검색 결과`, problemN: n => `문제 ${n}`, more: '자세히', noneShort: '비슷한 문제 없음',
      houseT: '매일 10문제, 물리 실력', houseB: '오늘의 문제를 풀고 연속 기록을 이어 가세요.', houseGo: '오늘의 문제'},
    en: {close: 'Close', find: 'Find solution', explain: 'AI help', tipFind: 'Put one problem in the middle', tipExplain: 'Snap a problem you are stuck on and Haneul explains it',
      gallery: 'Choose from photos', shoot: 'Take photo', noCam: 'The camera could not open. Take or choose a photo with the button below.', takePhoto: 'Take a photo', camWait: 'Starting the camera…',
      crop: 'Crop just one problem', cropHelp: 'Drag the corners to fit it', retake: 'Retake', go: 'Search', goAi: 'Ask Haneul',
      prep: 'Getting solutions ready', reading: 'Reading the problem', searching: 'Looking for similar problems',
      ad: 'Ad', house: 'For you', count: n => `${n} similar problem${n === 1 ? '' : 's'} found`, none: 'This problem and anything close to it are not in the bank yet. AI help can solve it for you now.',
      tabFind: 'Solutions', tabAi: 'AI help', similar: 'Similar problem', same: 'Same problem', sim: 'Match', open: 'See solution',
      askQ: 'Not the one?', askQ2: 'Ask a teacher directly!', askBadge: 'Olympiad medalists and teachers with a badge answer', askBtn: 'Ask',
      askWho: 'Who should answer?', askTeacher: 'Teachers and medalists', askTeacherSub: 'Assigned to a teacher or medalist who reads your language', askAiNow: 'Haneul (AI)', askAiSub: 'Explains it step by step right away',
      qTitle: 'Title', qBody: 'Where are you stuck? (optional)', qSend: 'Post question', qSent: 'Your question is up. You will be notified when someone answers.', qTo: 'Assigned to {who}, a tutor who reads {lang}. You will be notified when they answer.', qPool: 'Posted to the {lang} tutors\' question list. The first tutor to see it will answer.', qFail: 'The question could not be posted. Please try again in a moment.',
      qTitleDefault: 'Photo question', qRead: 'Text read from the photo', login: 'Sign in to post a question.', loginBtn: 'Sign in',
      aiHead: 'Haneul can solve this with you', aiText: 'Send the photo to Haneul for a step-by-step explanation, then ask about the part you are stuck on.', aiBtn: 'Get AI help',
      aiAsk: 'Please solve this problem and explain it step by step.', limit: 'Photo search is limited to 7 a day, and you have used today’s. They come back tomorrow.', loginFind: 'Sign in to use photo search.', keepNote: 'Photos are kept for 90 days to check search quality.', trainLabel: 'Also use my photos to train the AI (optional, kept a year)', unreadSrv: 'The text could not be read. Please take the photo again with the problem in clear view.', fail: 'The search did not work. Please try again in a moment.',
      unread: 'No text could be read from the photo. Retake it with the problem large and well lit.', expand: 'Show the photo larger',
      light: 'Light', nativeCam: 'Take it with the phone’s camera app (sharpest)', nativeShort: 'Phone cam', locating: 'Finding the problems…', tidying: 'Straightening the page…', toAi: 'See AI help now', fbQ: 'Is this the problem you wanted?', fbYes: 'Yes', fbNo: 'No', fbThanks: 'Thanks for telling us', save: 'Save to my notes', saved: 'Saved ✓', notes: 'Open my notes', found: n => `${n} problems found · tap one to pick it`, findAll: n => `Search all problems (${n})`, allHead: n => `Results for ${n} problems`, problemN: n => `Problem ${n}`, more: 'Details', noneShort: 'No similar problem',
      houseT: 'Ten problems a day', houseB: 'Solve today’s set and keep your streak.', houseGo: 'Today’s problems'}
  };
  const t = () => T[ko() ? 'ko' : 'en'];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const token = () => { try { const v = localStorage.getItem('hlCmTok') || ''; return v.length <= 4096 && !/[\s\x00-\x1f]/.test(v) ? v : ''; } catch (e) { return ''; } };
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  const CSS = `
.hlsc{position:fixed;inset:0;z-index:2147482000;background:#000;color:#fff;font-family:var(--sans,system-ui,sans-serif);display:flex;flex-direction:column;
  padding:env(safe-area-inset-top,0) env(safe-area-inset-right,0) env(safe-area-inset-bottom,0) env(safe-area-inset-left,0);overscroll-behavior:contain}
.hlsc[hidden]{display:none}
.hlsc button{font-family:inherit}
.hlsc-top{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 10px;min-height:56px}
.hlsc-ic{width:44px;height:44px;border:0;border-radius:50%;background:none;color:inherit;display:grid;place-items:center;cursor:pointer}
.hlsc-ic svg{width:26px;height:26px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.hlsc-stage{position:relative;flex:1;min-height:0;overflow:hidden;background:#000}
.hlsc-stage video,.hlsc-stage .hlsc-img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.hlsc-stage .hlsc-img{object-fit:contain}
.hlsc-stage .hlsc-img.wait{opacity:.45}.hlsc-off{pointer-events:none}.hlsc-off>*{opacity:.45}
.hlsc-stage video{opacity:0;transition:opacity .15s}.hlsc-stage video.on{opacity:1}
.hlsc-wait{position:absolute;left:0;right:0;top:46%;margin:0;display:flex;justify-content:center;align-items:center;gap:10px;color:rgba(255,255,255,.75);font-size:14px}
.hlsc-wait i{width:18px;height:18px;border-radius:50%;border:2px solid rgba(255,255,255,.3);border-top-color:#fff;animation:hlsc-spin .8s linear infinite}
@keyframes hlsc-spin{to{transform:rotate(360deg)}}
.hlsc-guide{position:absolute;left:7%;right:7%;top:30%;height:26%;pointer-events:none;border-radius:6px;box-shadow:0 0 0 9999px rgba(0,0,0,.28)}
.hlsc-guide i,.hlsc-crop i{position:absolute;width:26px;height:26px;border:4px solid #fff;pointer-events:none}
.hlsc-guide i:nth-child(1),.hlsc-crop i:nth-child(1){left:-3px;top:-3px;border-right:0;border-bottom:0;border-top-left-radius:10px}
.hlsc-guide i:nth-child(2),.hlsc-crop i:nth-child(2){right:-3px;top:-3px;border-left:0;border-bottom:0;border-top-right-radius:10px}
.hlsc-guide i:nth-child(3),.hlsc-crop i:nth-child(3){left:-3px;bottom:-3px;border-right:0;border-top:0;border-bottom-left-radius:10px}
.hlsc-guide i:nth-child(4),.hlsc-crop i:nth-child(4){right:-3px;bottom:-3px;border-left:0;border-top:0;border-bottom-right-radius:10px}
.hlsc-pill{position:absolute;left:50%;transform:translateX(-50%);margin:0;padding:8px 14px;border-radius:8px;background:rgba(0,0,0,.72);color:#fff;font-size:15px;font-weight:600;white-space:nowrap;pointer-events:none}
.hlsc-guide+.hlsc-pill{top:calc(56% + 16px)}
.hlsc-nocam{position:absolute;inset:0;display:grid;place-content:center;gap:16px;padding:24px;text-align:center;font-size:15px;line-height:1.5;color:#ddd}
.hlsc-seg{display:flex;margin:12px 16px 4px;padding:4px;border-radius:999px;background:#3a3a3e}
.hlsc-seg button{flex:1;border:0;background:none;color:#9a9aa0;font-weight:700;font-size:16px;padding:12px 8px;border-radius:999px;cursor:pointer}
.hlsc-seg button[aria-pressed="true"]{background:#000;color:#fff}
.hlsc-bar{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;padding:14px 28px 18px}
.hlsc-gal{width:50px;height:50px;border-radius:12px;background:rgba(255,255,255,.16);display:grid;place-items:center;cursor:pointer;justify-self:start}
.hlsc-gal svg{width:26px;height:26px;fill:none;stroke:#fff;stroke-width:1.8;stroke-linejoin:round}
.hlsc-native{border:0;justify-self:end;color:#fff;font:inherit;grid-template-rows:auto auto;gap:1px;width:58px;height:54px}.hlsc-native svg{width:22px;height:22px}.hlsc-native small{font-size:10.5px;line-height:1;opacity:.9}
.hlsc-gal input,.hlsc-cap{position:absolute;width:1px;height:1px;opacity:0;pointer-events:none}
.hlsc-shot{width:76px;height:76px;border-radius:50%;border:5px solid rgba(255,255,255,.45);background:#fff;background-clip:padding-box;cursor:pointer}
.hlsc-shot:active{transform:scale(.94)}
.hlsc-crop{position:absolute;border-radius:6px;box-shadow:0 0 0 9999px rgba(0,0,0,.6);touch-action:none;transition:left .25s,top .25s,width .25s,height .25s}
.hlsc-crop>i{max-width:40%;max-height:55%;box-sizing:border-box}
.hlsc-crop.drag{transition:none}
.hlsc-crop b{position:absolute;width:44px;height:44px;margin:-22px;touch-action:none}
.hlsc-crop b[data-h=nw]{left:0;top:0}.hlsc-crop b[data-h=ne]{left:100%;top:0}.hlsc-crop b[data-h=sw]{left:0;top:100%}.hlsc-crop b[data-h=se]{left:100%;top:100%}
.hlsc-crop .hlsc-pill{top:calc(100% + 18px)}
.hlsc-big{display:block;width:calc(100% - 32px);margin:10px 16px 18px;min-height:56px;border:0;border-radius:14px;background:#fff;color:#111;font-size:18px;font-weight:700;cursor:pointer}
.hlsc-all{display:block;width:calc(100% - 32px);margin:-8px 16px 16px;min-height:48px;border:1.5px solid rgba(255,255,255,.7);border-radius:14px;background:transparent;color:#fff;font-size:16px;font-weight:700;cursor:pointer}
.hlsc-all[hidden]{display:block;visibility:hidden}.hlsc-pill[hidden]{display:none}
.hlsc-pb{position:absolute;border:2px dashed rgba(255,255,255,.75);background:rgba(255,255,255,.06);border-radius:6px;padding:0;cursor:pointer;z-index:2}
.hlsc-pb span{position:absolute;right:calc(100% + 4px);top:-2px;padding:2px 7px;border-radius:6px;white-space:nowrap;background:rgba(0,0,0,.7);color:#fff;font-size:12px;font-weight:700}
.hlsc-crop .hlsc-pill.busy::before{content:"";display:inline-block;width:12px;height:12px;margin:0 8px -1px 0;border:2px solid rgba(255,255,255,.4);border-top-color:#fff;border-radius:50%;animation:hlscspin .8s linear infinite}
@keyframes hlscspin{to{transform:rotate(360deg)}}
.hlsc-mp{margin:0 0 18px}.hlsc-mph{display:flex;align-items:center;justify-content:space-between;margin:0 0 8px;padding:0 16px}.hlsc-mph b{font-size:16px}
.hlsc-mp .hlsc-shotimg{margin:0 0 10px}
.hlsc-mp>.hlsc-n{padding:0 16px}
.hlsc-link{border:0;background:none;color:#3b5bdb;font-size:14.5px;font-weight:600;cursor:pointer;padding:6px 0}
.hlsc-btn{min-height:48px;border-radius:12px;border:1px solid #d9d9de;background:#fff;color:#111;font-size:16px;font-weight:600;cursor:pointer;padding:8px 16px}
.hlsc-btn.pri{background:#5d43b0;border-color:#5d43b0;color:#fff}
/* the waiting screen */
.hlsc.light{background:#f5f5f7;color:#16151a}
.hlsc-wt{flex:1;display:flex;flex-direction:column;justify-content:space-between;background:#fff;padding:24px 20px 30px}
.hlsc-ad{position:relative;flex:1;display:grid;place-items:center;min-height:240px}
.hlsc-ad>small{position:absolute;right:0;top:0;padding:3px 8px;border-radius:999px;background:#eee;color:#888;font-size:12px}
.hlsc-house{display:grid;justify-items:center;gap:12px;text-align:center;max-width:320px}
.hlsc-house img{width:96px;height:96px;border-radius:24px}
.hlsc-house b{font-size:24px;line-height:1.3}.hlsc-house p{margin:0;color:#555;font-size:16px;line-height:1.5}
.hlsc-house a{margin-top:6px;padding:14px 28px;border-radius:14px;background:#111;color:#fff;font-weight:700;text-decoration:none}
.hlsc-prog{position:relative;height:60px;border-radius:14px;background:#eee;overflow:hidden}
.hlsc-prog i{position:absolute;inset:0 auto 0 0;width:8%;background:#a3a3a8;transition:width .5s ease}
.hlsc-prog span{position:absolute;inset:0;display:grid;place-items:center;font-size:17px;font-weight:600;color:#222}
.hlsc-step{margin:12px 0 0;text-align:center;color:#888;font-size:14px}
/* the results */
.hlsc-head{display:flex;align-items:center;gap:6px;padding:6px 8px;background:#fff}
.hlsc-head .grow{flex:1}
.hlsc-res{flex:1;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch}
.hlsc-shotimg{position:relative;background:#e9e9ee;border:0;padding:0;width:100%;display:block;cursor:zoom-in}
.hlsc-shotimg img{display:block;width:100%;max-height:150px;object-fit:cover;object-position:top}
.hlsc-shotimg.open img{max-height:none;object-fit:contain}
.hlsc-shotimg i{position:absolute;right:10px;bottom:10px;width:40px;height:40px;border-radius:10px;background:rgba(30,30,34,.85);display:grid;place-items:center}
.hlsc-shotimg i svg{width:20px;height:20px;fill:none;stroke:#fff;stroke-width:2;stroke-linecap:round}
.hlsc-tabs{display:flex;margin:16px;padding:5px;border-radius:999px;background:#e8e8ec}
.hlsc-tabs button{flex:1;border:0;border-radius:999px;background:none;padding:13px 8px;font-size:17px;font-weight:700;color:#777;cursor:pointer}
.hlsc-tabs button[aria-selected="true"]{background:#fff;color:#111;box-shadow:0 1px 3px rgba(0,0,0,.08)}
.hlsc-n{margin:4px 20px 14px;color:#888;font-size:16px}
.hlsc-toai{display:block;width:calc(100% - 40px);margin:0 20px 16px}
.hlsc-fb{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:6px 20px 28px;padding:14px 16px;border-radius:16px;background:#f4f5f7;color:#333;font-size:15px}.hlsc-fb>span{flex:1 1 100%;font-weight:600}
.hlsc-chip{border:1px solid #d5d8de;background:#fff;color:#222;border-radius:999px;padding:8px 14px;font:inherit;font-size:14px;cursor:pointer}.hlsc-chip[aria-pressed=true]{background:#111;color:#fff;border-color:#111}.hlsc-save{margin-left:auto}.hlsc-notes{flex:1 1 100%;text-align:right;font-size:14px;font-weight:600;color:#2563eb}
.hlsc-card{margin:0 16px 14px;padding:18px;border-radius:16px;background:#fff}
.hlsc-ask{display:grid;grid-template-columns:1fr auto;gap:6px 12px;align-items:center}
.hlsc-ask p{margin:0;font-size:15px;color:#333}.hlsc-ask p b{display:block;font-size:18px;color:#111;margin-top:2px}
.hlsc-ask small{grid-column:1/-1;color:#666;font-size:13.5px;line-height:1.45;display:flex;gap:6px;align-items:center}
.hlsc-ask small svg{width:16px;height:16px;flex:none;fill:none;stroke:#5d43b0;stroke-width:2}
.hlsc-keep{margin:10px 16px 0;color:#bbb;font-size:12.5px;line-height:1.5;text-align:center}.hlsc-keep small{display:block}.hlsc-keep label{display:inline-flex;gap:6px;align-items:center;margin-top:4px;color:#ddd}
.hlsc-item{display:block;color:inherit;text-decoration:none;padding:0;overflow:hidden}
.hlsc-item .txt{padding:16px 18px 6px;font-size:15px;line-height:1.6;color:#222;max-height:9.6em;overflow:hidden;overflow-wrap:anywhere;-webkit-mask:linear-gradient(#000 70%,transparent)}
.hlsc-item .meta{display:flex;align-items:center;gap:10px;padding:12px 18px;border-top:1px solid #f0f0f2;font-size:15px}
.hlsc-item .meta b{font-weight:700}.hlsc-item .meta .bar{width:1px;height:14px;background:#ccc}
.hlsc-item .meta .go{margin-left:auto;color:#5d43b0;font-weight:700;white-space:nowrap}
.hlsc-item .src{padding:0 18px 4px;color:#777;font-size:13px}
.hlsc-msg{margin:20px;text-align:center;line-height:1.55;color:#555}
.hlsc-ai{text-align:center;display:grid;gap:12px;justify-items:center;padding:26px 18px}
.hlsc-ai img{width:84px;height:84px}
.hlsc-ai b{font-size:19px}.hlsc-ai p{margin:0;color:#555;line-height:1.55}
.hlsc-sheetbg{position:absolute;inset:0;background:rgba(0,0,0,.45);display:flex;align-items:flex-end;z-index:2}
.hlsc-sheet{width:100%;background:#fff;color:#111;border-radius:20px 20px 0 0;padding:20px 18px calc(20px + env(safe-area-inset-bottom,0));max-height:88%;overflow-y:auto}
.hlsc-sheet h2{margin:0 0 14px;font-size:19px}
.hlsc-opt{display:flex;width:100%;gap:12px;align-items:center;text-align:left;padding:16px;margin:0 0 10px;border:1px solid #e4e4e8;border-radius:14px;background:#fff;color:inherit;cursor:pointer}
.hlsc-opt svg{width:28px;height:28px;flex:none;fill:none;stroke:#5d43b0;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.hlsc-opt b{display:block;font-size:16px}.hlsc-opt small{color:#666;font-size:13.5px}
.hlsc-sheet label{display:block;font-size:14px;color:#555;margin:0 0 6px}
.hlsc-sheet input,.hlsc-sheet textarea{width:100%;box-sizing:border-box;border:1px solid #d9d9de;border-radius:12px;padding:12px;font:16px/1.45 inherit;font-family:inherit;margin:0 0 12px;background:#fff;color:#111}
.hlsc-sheet textarea{min-height:96px;resize:vertical}
.hlsc-sheet .row{display:flex;gap:10px}.hlsc-sheet .row>*{flex:1}
@media(prefers-color-scheme:dark){html[data-theme="dark"] .hlsc.light{background:#121016;color:#eee}}
`;
  const I = {
    x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    cam: '<svg viewBox="0 0 24 24"><path d="M4 8.5h3l1.6-2.5h6.8L17 8.5h3v10H4z"/><circle cx="12" cy="13.2" r="3.3"/></svg>',
    gal: '<svg viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="14" rx="2.5"/><circle cx="9" cy="10" r="1.6"/><path d="M4 17l5-5 4 4 2.5-2.5L20 17"/></svg>',
    exp: '<svg viewBox="0 0 24 24"><path d="M14 4h6v6M10 20H4v-6M20 4l-6.5 6.5M4 20l6.5-6.5"/></svg>',
    badge: '<svg viewBox="0 0 24 24"><circle cx="12" cy="9" r="5"/><path d="M8.5 13l-1.5 7 5-2.5 5 2.5-1.5-7"/></svg>',
    teacher: '<svg viewBox="0 0 24 24"><circle cx="12" cy="7.5" r="3.5"/><path d="M5 20c.6-4 3.4-6 7-6s6.4 2 7 6"/></svg>',
    ai: '<svg viewBox="0 0 24 24"><path d="M5 5.5h14v10H11l-4.5 3.5v-3.5H5z"/><path d="M9 10.5h.01M12 10.5h.01M15 10.5h.01"/></svg>'
  };

  let shotJob = null;
  let root = null, mode = 'find', stream = null, photo = null, crop = null, busy = null, pushed = false, last = null, trainP = null;
  /* what the server's reader found on this photo: [{box, label, text}] (null while it reads or when it could not), and the kept sample's id */
  let probs = null, page = null, locJob = null, sampleP = null, multi = null, locLimited = false, capturing = false;

  function build() {
    if (root) return;
    const st = document.createElement('style'); st.textContent = CSS; document.head.append(st);
    root = document.createElement('div'); root.className = 'hlsc'; root.hidden = true;
    root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true');
    document.body.append(root);
    root.addEventListener('click', onClick);
    root.addEventListener('change', e => { if (e.target.matches('input[type=file]')) { const f = e.target.files && e.target.files[0]; e.target.value = ''; if (f) usePhoto(f); } });
    root.addEventListener('submit', onSubmit);
  }
  const closeBtn = () => `<button type="button" class="hlsc-ic" data-a="close" aria-label="${esc(t().close)}">${I.x}</button>`;
  const seg = () => `<div class="hlsc-seg" role="group"><button type="button" data-m="find" aria-pressed="${mode === 'find'}">${esc(t().find)}</button><button type="button" data-m="explain" aria-pressed="${mode === 'explain'}">${esc(t().explain)}</button></div>`;
  const dark = () => root.classList.remove('light');

  /* 1. the camera */
  /* the app's own camera (app/android ScanCameraActivity through HlCameraPlugin): the phone's camera pipeline, as sharp
     as its camera app; the web camera below is for the website and for an app without it */
  let nativeFailed = false;
  function nativeCam() {
    try {
      const C = window.Capacitor;
      if (nativeFailed || !C || !C.isNativePlatform || !C.isNativePlatform() || !C.isPluginAvailable || !C.isPluginAvailable('HlCamera')) return null;
      return C.Plugins.HlCamera || (C.registerPlugin && C.registerPlugin('HlCamera'));
    } catch (e) { return null; }
  }
  function nativeView(nc) {
    root.setAttribute('aria-label', mode === 'find' ? t().find : t().explain);
    root.innerHTML = `<div class="hlsc-top">${closeBtn()}<span></span></div><div class="hlsc-stage"><p class="hlsc-wait" aria-live="polite"><i></i>${esc(t().camWait)}</p></div>`;
    const fail = () => { nativeFailed = true; if (!root.hidden) cameraView(); };
    nc.capture({hint: mode === 'find' ? t().tipFind : t().tipExplain, labels: [t().close, t().gallery, t().light, t().shoot]}).then(r => {
      if (root.hidden) return;
      if (r && r.path) {
        fetch(window.Capacitor.convertFileSrc(r.path)).then(x => { if (!x.ok) throw new Error('read'); return x.blob(); })
          .then(b => usePhoto(b, typeof r.focusY === 'number' ? r.focusY : 0.43)).catch(fail);
      } else if (r && r.error) fail();
      else close();
    }, fail);
  }
  function cameraView() {
    stopCam(); photo = null; crop = null; probs = null; page = null; locJob = null; sampleP = null; shotJob = null; dark();
    const nc = nativeCam(); if (nc) { nativeView(nc); return; }
    root.setAttribute('aria-label', mode === 'find' ? t().find : t().explain);
    root.innerHTML = `<div class="hlsc-top">${closeBtn()}<span></span></div><div class="hlsc-stage"><video playsinline muted autoplay poster="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"></video><p class="hlsc-wait" aria-live="polite"><i></i>${esc(t().camWait)}</p>
      <div class="hlsc-guide" aria-hidden="true"><i></i><i></i><i></i><i></i></div><p class="hlsc-pill">${esc(mode === 'find' ? t().tipFind : t().tipExplain)}</p></div>
      ${seg()}
      <div class="hlsc-bar"><label class="hlsc-gal" aria-label="${esc(t().gallery)}">${I.gal}<input type="file" accept="image/*"></label>
      <button type="button" class="hlsc-shot" data-a="shoot" aria-label="${esc(t().shoot)}"></button><button type="button" class="hlsc-gal hlsc-native" data-a="capture" aria-label="${esc(t().nativeCam)}">${I.cam}<small>${esc(t().nativeShort)}</small></button></div>
      <input class="hlsc-cap" type="file" accept="image/*" capture="environment" tabindex="-1" aria-hidden="true">`;
    const video = root.querySelector('video');
    /* Android's web view draws a grey "play" picture until the first frame: the video stays hidden (black stage, a small
       "camera starting" line) until it plays, and if no frame comes in 5 s the phone's own camera is offered */
    const shown = () => { video.classList.add('on'); root.querySelector('.hlsc-wait')?.remove(); };
    video.addEventListener('playing', shown, {once: true}); video.addEventListener('loadeddata', shown, {once: true});
    setTimeout(() => { if (video.isConnected && !video.classList.contains('on')) { const w = root.querySelector('.hlsc-wait'); if (w) w.innerHTML = `<button type="button" class="hlsc-btn pri" data-a="capture">${esc(t().takePhoto)}</button>`; } }, 5000);
    const noCam = () => { if (!root.querySelector('.hlsc-stage')) return; root.querySelector('.hlsc-stage').innerHTML = `<div class="hlsc-nocam"><p>${esc(t().noCam)}</p><button type="button" class="hlsc-btn pri" data-a="capture">${esc(t().takePhoto)}</button></div>`; };
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { noCam(); return; }
    /* the sharpest stream the camera gives (4K where it can), focusing on its own; the shot itself is a full still */
    if (!camId) try { camId = localStorage.getItem('hlScanCam') || ''; } catch (e) {}
    navigator.mediaDevices.getUserMedia({video: {...(camId ? {deviceId: {exact: camId}} : {facingMode: {ideal: 'environment'}}), width: {ideal: 3840}, height: {ideal: 2160}}, audio: false})
      .then(s => {
        if (root.hidden || !video.isConnected) { s.getTracks().forEach(x => x.stop()); return; }
        stream = s; video.srcObject = s; video.play().catch(() => {});
        const tr = s.getVideoTracks()[0];
        try { const cap = tr.getCapabilities ? tr.getCapabilities() : {}; if ((cap.focusMode || []).includes('continuous')) tr.applyConstraints({advanced: [{focusMode: 'continuous'}]}).catch(() => {}); } catch (e) {}
        mainCamera(tr).then(id => { if (id && stream === s && !root.hidden) { camId = id; try { localStorage.setItem('hlScanCam', id); } catch (e) {} cameraView(); } });
      })
      .catch(() => { if (camId) { camId = ''; try { localStorage.removeItem('hlScanCam'); } catch (e) {} cameraView(); } else noCam(); });
  }
  /* the phone's main back camera. A phone with several back lenses lists them all, and the one the web view takes for
     "environment" is often the ultra-wide, which has no autofocus: up close the page came out soft, much worse than the
     phone's own camera app. Android names them "camera2 N, facing back"; the main one is the lowest number that can
     focus. Returns its id when it is not the one already open (checked once; the choice is kept on the device). */
  let camId = '';
  async function mainCamera(track) {
    try {
      if (camId || !navigator.mediaDevices.enumerateDevices) return '';
      const cur = track.getSettings ? track.getSettings().deviceId : '';
      const back = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput' && /back|rear|environment|후면/i.test(d.label));
      if (back.length < 2) return '';
      const num = d => { const m = /camera2?\s*(\d+)/i.exec(d.label); return m ? +m[1] : 99; };
      back.sort((a, b) => num(a) - num(b));
      /* the open one focuses and is the first listed: keep it */
      const caps = track.getCapabilities ? track.getCapabilities() : {};
      if (back[0].deviceId === cur) return '';
      if (cur && (caps.focusMode || []).includes('continuous') && num(back.find(d => d.deviceId === cur) || {label: ''}) === num(back[0])) return '';
      return back[0].deviceId || '';
    } catch (e) { return ''; }
  }
  function stopCam() { if (stream) { stream.getTracks().forEach(x => x.stop()); stream = null; } }
  /* what the screen shows of a picture (the stage is object-fit: cover), as a canvas at most MAX_SIDE */
  function coverCut(src, vw, vh, sw, sh) {
    const k = Math.max(sw / vw, sh / vh), cw = sw / k, ch = sh / k, cx = (vw - cw) / 2, cy = (vh - ch) / 2, s = Math.min(1, MAX_SIDE / Math.max(cw, ch));
    const c = document.createElement('canvas'); c.width = Math.round(cw * s); c.height = Math.round(ch * s);
    const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(src, cx, cy, cw, ch, 0, 0, c.width, c.height);
    return c;
  }
  async function shoot() {
    const v = root.querySelector('video');
    if (!v || !stream || !v.videoWidth) { capturing = true; root.querySelector('.hlsc-cap')?.click(); return; }
    const sw = v.clientWidth, sh = v.clientHeight;
    root.querySelector('.hlsc-shot')?.setAttribute('disabled', '');
    /* a full-resolution still from the camera (sharper than a video frame) where the phone offers one, else the frame */
    let c = null;
    const track = stream.getVideoTracks()[0];
    if (window.ImageCapture && track) {
      try {
        const blob = await Promise.race([new ImageCapture(track).takePhoto(), sleep(4000).then(() => null)]);
        if (blob) { const bmp = await createImageBitmap(blob); c = coverCut(bmp, bmp.width, bmp.height, sw, sh); }
      } catch (e) { c = null; }
    }
    if (!c && v.videoWidth) c = coverCut(v, v.videoWidth, v.videoHeight, sw, sh);
    stopCam();
    if (!c) { cameraView(); return; }
    /* the guide box sat at 30–56 % of the screen's height: the problem there is the one cut out */
    usePhoto(c, 0.43);
  }

  /* 2. the problem nearest the middle, cut out on its own (auto-crop), then fitted by hand if need be */
  /* 1b. the page cut out and flattened before anything reads it, with the scanner of the olympiad answer sheets
     (sim/labscan/scanner.js: the paper's four edges found on the phone, the perspective undone from the full photo,
     uneven light and shadow evened out in its colour mode, so figures keep their colours). When no page is found for
     certain, the whole photo is only evened out. Nothing leaves the phone for this. */
  let scannerP = null;
  const scanner = () => scannerP ||= import(new URL('sim/labscan/scanner.js?v=83f84d19686e', document.baseURI).href).catch(e => { scannerP = null; throw e; });
  async function cleanPage(src, focusY) {
    const S = await scanner();
    if (!S.canProcess || !S.canProcess()) return null;
    let file = src;
    if (src instanceof HTMLCanvasElement) file = await toBlob(src, 0.95);
    if (!file) return null;
    /* flattened only (original colours, 300 dpi so small print stays sharp); the scanner's own colour mode evens the
       light by the local average, which greys out dense text, so the page is evened out here by its paper instead */
    const r = await Promise.race([S.processShot(file, {mode: 'original', pageFormat: 'auto', dpi: 300}), sleep(12000).then(() => null)]);
    if (r && r.blob && r.warpApplied && r.cornersReliable !== false && r.corners && r.baseH) {
      /* where the guide's line falls on the flattened page */
      const ys = r.corners.map(q => q.y / r.baseH), top = Math.min(...ys), bot = Math.max(...ys);
      const fy = bot - top > 0.05 ? Math.min(1, Math.max(0, (focusY - top) / (bot - top))) : focusY;
      const wb = await S.loadBitmap(r.blob);
      try { return {canvas: paperTidy(S.toCanvas(wb, MAX_SIDE)), focusY: fy}; }
      finally { try { wb.close && wb.close(); } catch (e) {} }
    }
    /* the page's edges not certain (one runs off the photo, a hand covers a corner): no flattening, which would bend
       the text if a corner is wrong, but the photo is cut to the paper the scanner saw (the keyboard, the desk around
       it go) and evened out; with no paper found at all, the whole photo is only evened out */
    const bmp = await S.loadBitmap(file);
    try {
      let c = S.toCanvas(bmp, MAX_SIDE);
      if (r && r.corners && r.baseW && r.baseH && (r.autoScore || 0) >= 0.5) {
        const xs = r.corners.map(q => q.x / r.baseW), ys = r.corners.map(q => q.y / r.baseH);
        const x0 = Math.max(0, Math.min(...xs) - 0.01), x1 = Math.min(1, Math.max(...xs) + 0.01), y0 = Math.max(0, Math.min(...ys) - 0.01), y1 = Math.min(1, Math.max(...ys) + 0.01);
        if ((x1 - x0) * (y1 - y0) > 0.25 && (x1 - x0) * (y1 - y0) < 0.97) {
          const cut = document.createElement('canvas'); cut.width = Math.round((x1 - x0) * c.width); cut.height = Math.round((y1 - y0) * c.height);
          cut.getContext('2d').drawImage(c, x0 * c.width, y0 * c.height, cut.width, cut.height, 0, 0, cut.width, cut.height);
          c = cut; focusY = Math.min(1, Math.max(0, (focusY - y0) / (y1 - y0)));
        }
      }
      return {canvas: paperTidy(c), focusY};
    }
    finally { try { bmp.close && bmp.close(); } catch (e) {} }
  }
  /* the paper made white and the print dark, without greying dense text: the paper's brightness is taken from the
     brightest pixels around each spot (ink is never the brightest), smoothed, and divided out; a gentle curve then
     deepens the ink. Shadows and a yellow lamp go, figures keep their colours. */
  function paperTidy(c) {
    const W = c.width, H = c.height; if (!W || !H) return c;
    const cell = Math.max(4, Math.round(Math.max(W, H) / 160)), sw = Math.ceil(W / cell), sh = Math.ceil(H / cell);
    const sm = document.createElement('canvas'); sm.width = sw; sm.height = sh;
    const sx = sm.getContext('2d', {willReadFrequently: true});
    /* each small cell keeps its brightest pixel: a max over the cell, taken from the full picture in strips */
    const ctx = c.getContext('2d', {willReadFrequently: true});
    const mx = new Float32Array(sw * sh);
    for (let y0 = 0; y0 < H; y0 += cell * 16) {
      const hh = Math.min(cell * 16, H - y0), d = ctx.getImageData(0, y0, W, hh).data;
      for (let y = 0; y < hh; y++) for (let x = 0; x < W; x++) {
        const o = (y * W + x) * 4, g = 0.3 * d[o] + 0.59 * d[o + 1] + 0.11 * d[o + 2], k = (((y0 + y) / cell) | 0) * sw + ((x / cell) | 0);
        if (g > mx[k]) mx[k] = g;
      }
    }
    /* a cell inside a figure or a thick formula has no paper: the paper around it stands in (max over 2 cells) */
    const bg = new Float32Array(sw * sh);
    for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) {
      let m = 0; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const yy = y + j, xx = x + i; if (yy >= 0 && yy < sh && xx >= 0 && xx < sw && mx[yy * sw + xx] > m) m = mx[yy * sw + xx]; }
      bg[y * sw + x] = m;
    }
    const im = sx.createImageData(sw, sh);
    for (let i = 0; i < sw * sh; i++) { const v = Math.max(60, bg[i]); im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = 255; }
    sx.putImageData(im, 0, 0);
    /* smoothed and stretched back to the picture's size */
    const big = document.createElement('canvas'); big.width = W; big.height = H;
    const bx = big.getContext('2d', {willReadFrequently: true}); bx.imageSmoothingEnabled = true; bx.imageSmoothingQuality = 'high';
    try { bx.filter = `blur(${Math.max(2, cell)}px)`; } catch (e) {}
    bx.drawImage(sm, 0, 0, W, H);
    const out = document.createElement('canvas'); out.width = W; out.height = H;
    const ox = out.getContext('2d');
    const lut = new Uint8ClampedArray(256); for (let v = 0; v < 256; v++) lut[v] = Math.round(255 * Math.pow(Math.min(1, v / 250), 1.45));
    for (let y0 = 0; y0 < H; y0 += 256) {
      const hh = Math.min(256, H - y0), d = ctx.getImageData(0, y0, W, hh), b = bx.getImageData(0, y0, W, hh).data, p = d.data;
      for (let i = 0; i < p.length; i += 4) {
        const k = 245 / Math.max(60, b[i]);
        p[i] = lut[Math.min(255, p[i] * k) | 0]; p[i + 1] = lut[Math.min(255, p[i + 1] * k) | 0]; p[i + 2] = lut[Math.min(255, p[i + 2] * k) | 0];
      }
      ox.putImageData(d, 0, y0);
    }
    return out;
  }
  async function usePhoto(src, focusY = 0.5) {
    stopCam(); capturing = false;
    const shot = shotJob = {};
    /* the photo just taken stays on screen, in the same place and size it has on the next screen, while it is tidied */
    root.innerHTML = `<div class="hlsc-top">${closeBtn()}<span></span></div><div class="hlsc-stage"><img class="hlsc-img wait" alt=""><p class="hlsc-wait" aria-live="polite"><i></i>${esc(t().tidying)}</p></div>
      <div class="hlsc-off" inert>${seg()}<button type="button" class="hlsc-big">${esc(mode === 'find' ? t().go : t().goAi)}</button><button type="button" class="hlsc-all" hidden>&nbsp;</button></div>`;
    dark(); const early = root.querySelector('.hlsc-img');
    if (src instanceof HTMLCanvasElement) early.src = src.toDataURL('image/jpeg', 0.7);
    else if (src instanceof Blob) { const u = URL.createObjectURL(src); early.onload = early.onerror = () => URL.revokeObjectURL(u); early.src = u; }
    try { const c = await cleanPage(src, focusY); if (shot !== shotJob || root.hidden) return; if (c) { src = c.canvas || c.blob; focusY = c.focusY; } }
    catch (e) { /* the scanner could not load or failed: the photo as taken */ }
    if (shot !== shotJob || root.hidden) return;
    let bmp = src;
    if (!(src instanceof HTMLCanvasElement)) {
      try { bmp = window.createImageBitmap ? await createImageBitmap(src, {imageOrientation: 'from-image'}) : await viaImg(src); }
      catch (e) { try { bmp = await viaImg(src); } catch (_) { return; } }
    }
    const s = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas'); c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    photo = c; probs = null; page = null; sampleP = null; multi = null; locLimited = false;
    try { crop = autoCrop(c, focusY); } catch (e) { crop = null; }
    cropView();
    locate(focusY);
  }
  /* the server's reader (scan-samples.js /scan/locate): the photo is kept as a sample and Gemini returns every
     problem's box and text. The box nearest the middle is picked unless the member already moved it; the others are
     drawn as outlines to tap. Without sign-in or when it fails, the box cut on the phone stays. */
  function locate(focusY) {
    if (!token() || typeof cmApi !== 'function' || !photo) return;
    const job = locJob = {}, shot = photo;
    const p = (async () => {
      const s = Math.min(1, 2400 / Math.max(shot.width, shot.height)), c = document.createElement('canvas');
      c.width = Math.round(shot.width * s); c.height = Math.round(shot.height * s); c.getContext('2d').drawImage(shot, 0, 0, c.width, c.height);
      const blob = await toBlob(c, 0.85); if (!blob) return null;
      const f = new FormData(); f.set('image', new File([blob], 'photo.jpg', {type: 'image/jpeg'}));
      const k = crop || {x: 0, y: 0, w: 1, h: 1};
      f.set('meta', JSON.stringify({crop: {x: k.x, y: k.y, w: k.w, h: k.h}, lang: siteLang()}));
      return cmApi('POST', '/scan/locate', f);
    })().catch(e => e && e.status === 429 ? {limited: true} : null);
    sampleP = p.then(r => r && r.id || null);
    setLocating(true);
    p.then(r => {
      if (job !== locJob || photo !== shot) return;
      setLocating(false);
      /* today's photo searches are used up: the search says so instead of reading the photo again */
      if (r && r.limited) { locLimited = true; return; }
      const list = r && Array.isArray(r.problems) ? r.problems.filter(x => x && x.box && typeof x.text === 'string') : [];
      if (!list.length) return;
      probs = grow(list); page = r.page && typeof r.page === 'object' ? r.page : null;
      if (!crop || !crop.moved) {
        const fy = focusY, d = b => fy < b.y ? b.y - fy : fy > b.y + b.h ? fy - b.y - b.h : 0;
        pick([...list].sort((a, b) => d(a.box) - d(b.box))[0]);
      } else drawProbs();
    });
  }
  /* a reader's box that holds only the problem's first line (a long statement in a box one line high, as the small
     model drew them) is grown down to where the next problem starts, or by the lines its text needs */
  function grow(list) {
    const byY = [...list].sort((a, b) => a.box.y - b.box.y);
    return list.map(pb => {
      const b = pb.box, chars = String(pb.text || '').replace(/\$[^$]*\$/g, 'xxxx').length;
      const lines = Math.max(1, Math.ceil(chars / Math.max(20, b.w * 90))), want = Math.min(0.45, lines * 0.03 + 0.01);
      /* a short statement keeps the reader's box: growing it put the box over the text below (an olympiad task of one line) */
      if (lines < 3 || b.h >= want * 0.6) return pb;
      const next = byY.find(o => o !== pb && o.box.y > b.y + b.h * 0.5 && o.box.x < b.x + b.w && o.box.x + o.box.w > b.x);
      const bottom = Math.min(1, next ? Math.max(b.y + b.h, next.box.y - 0.004) : b.y + want, b.y + want * 1.6);
      return {...pb, box: {...b, h: Math.max(b.h, bottom - b.y)}};
    });
  }
  function setLocating(on) {
    const pill = root && root.querySelector('.hlsc-crop .hlsc-pill'); if (!pill) return;
    pill.textContent = on ? t().locating : t().crop;
    pill.classList.toggle('busy', on);
    /* with several problems found, their outlines and the 여러 문제 찾기 button say it: the hint would cover one */
    pill.hidden = !on && !!probs && probs.length > 1;
  }
  function pick(pb) {
    if (!pb) return;
    crop = {...pb.box, view: crop && crop.view, text: pb.text, label: pb.label, figure: pb.figure};
    drawProbs(); placeCrop && placeCrop();
  }
  let placeCrop = null, stageWatch = null;
  /* the picture's rectangle on the stage (object-fit: contain) */
  function viewOf(stage) {
    const W = stage.clientWidth, H = stage.clientHeight, k = Math.min(W / photo.width, H / photo.height), pw = photo.width * k, ph = photo.height * k;
    return {px: (W - pw) / 2, py: (H - ph) / 2, pw, ph};
  }
  /* the other problems' outlines on the photo (tap one to pick it) and the 여러 문제 찾기 button */
  function drawProbs() {
    const stage = root.querySelector('.hlsc-stage'); if (!stage || !photo) return;
    stage.querySelectorAll('.hlsc-pb').forEach(x => x.remove());
    if (!crop || !probs) return;
    const v = viewOf(stage);   /* measured now: a size kept from before a layout change put every outline off its problem */
    probs.forEach((pb, i) => {
      const same = crop.text === pb.text; if (same) return;
      const b = document.createElement('button'); b.type = 'button'; b.className = 'hlsc-pb'; b.dataset.a = 'pick'; b.dataset.i = i;
      b.setAttribute('aria-label', t().problemN(pb.label || i + 1));
      Object.assign(b.style, {left: v.px + pb.box.x * v.pw + 'px', top: v.py + pb.box.y * v.ph + 'px', width: pb.box.w * v.pw + 'px', height: pb.box.h * v.ph + 'px'});
      b.innerHTML = `<span>${esc(pb.label || i + 1)}</span>`;
      stage.insertBefore(b, stage.querySelector('.hlsc-crop'));
    });
    const all = root.querySelector('.hlsc-all');
    if (all) { all.hidden = !(mode === 'find' && probs.length > 1); all.textContent = t().findAll(probs.length); }
    setLocating(false);
  }
  function viaImg(file) { return new Promise((ok, no) => { const u = URL.createObjectURL(file), im = new Image(); im.onload = () => { URL.revokeObjectURL(u); ok(im); }; im.onerror = () => { URL.revokeObjectURL(u); no(new Error('image')); }; im.src = u; }); }

  /* the text block around focusY: ink found against the local brightness (so shadows and paper colour do not count),
     rows with ink grouped into lines, lines into blocks wherever the gap is clearly wider than the usual line spacing
     (the space between two problems), and the block's columns trimmed to its ink. Returns the box as fractions. */
  function autoCrop(canvas, focusY) {
    const W = 720, H = Math.max(1, Math.round(canvas.height * W / canvas.width));
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d', {willReadFrequently: true}); g.drawImage(canvas, 0, 0, W, H);
    const px = g.getImageData(0, 0, W, H).data, gray = new Float32Array(W * H);
    for (let i = 0; i < W * H; i++) gray[i] = px[i * 4] * 0.299 + px[i * 4 + 1] * 0.587 + px[i * 4 + 2] * 0.114;
    /* integral image for the local mean in a 21 × 21 window */
    const S = new Float64Array((W + 1) * (H + 1));
    for (let y = 0; y < H; y++) { let row = 0; for (let x = 0; x < W; x++) { row += gray[y * W + x]; S[(y + 1) * (W + 1) + x + 1] = S[y * (W + 1) + x + 1] + row; } }
    const R = 10, ink = new Uint8Array(W * H);
    for (let y = 0; y < H; y++) {
      const y0 = Math.max(0, y - R), y1 = Math.min(H, y + R + 1);
      for (let x = 0; x < W; x++) {
        const x0 = Math.max(0, x - R), x1 = Math.min(W, x + R + 1), n = (x1 - x0) * (y1 - y0);
        const m = (S[y1 * (W + 1) + x1] - S[y0 * (W + 1) + x1] - S[y1 * (W + 1) + x0] + S[y0 * (W + 1) + x0]) / n;
        if (gray[y * W + x] < m - 14 && gray[y * W + x] < 200) ink[y * W + x] = 1;
      }
    }
    /* the side margins (often the desk or the next page) are left out of the row count */
    const mx0 = Math.round(W * 0.04), mx1 = Math.round(W * 0.96), rows = new Float32Array(H);
    for (let y = 0; y < H; y++) { let n = 0; for (let x = mx0; x < mx1; x++) n += ink[y * W + x]; rows[y] = n; }
    const on = Math.max(3, W * 0.012), lines = [];
    for (let y = 0; y < H; y++) {
      if (rows[y] < on) continue;
      const l = lines[lines.length - 1];
      if (l && y - l.b <= 2) l.b = y; else lines.push({t: y, b: y});
    }
    const real = lines.filter(l => l.b - l.t >= 3);
    if (real.length < 1) return null;
    /* a line of text is short: bands taller than 4 % of the photo (keyboards, figures, hands) do not set the line height */
    const hs0 = real.map(l => l.b - l.t).sort((a, b) => a - b), hs = hs0.filter(v => v <= H * 0.04), lineH = (hs.length ? hs : hs0)[(hs.length ? hs : hs0).length >> 1];
    const gaps = real.slice(1).map((l, i) => l.t - real[i].b), gs = [...gaps].sort((a, b) => a - b), gapM = gs.length ? gs[gs.length >> 1] : lineH;
    const split = Math.max(lineH * 1.1, gapM * 1.6);
    /* a band much taller than a line is a figure or handwriting between the problems: it ends a block and is not part of one */
    const blocks = []; let cur = null;
    real.forEach((l, i) => {
      if (l.b - l.t > lineH * 2.5) { cur = null; return; }
      if (!cur || gaps[i - 1] > split) { cur = {t: l.t, b: l.b, n: 1}; blocks.push(cur); } else { cur.b = l.b; cur.n++; }
    });
    const fy = focusY * H;
    const blk = blocks.filter(b => b.b - b.t > lineH * 0.8).sort((a, b) => dist(a) - dist(b))[0];
    function dist(b) { return fy < b.t ? b.t - fy : fy > b.b ? fy - b.b : 0; }
    if (!blk) return null;
    /* columns with ink inside the block; a wide empty gap (two columns of a page) splits them, the side nearest the middle kept */
    const cols = new Float32Array(W);
    for (let y = blk.t; y <= blk.b; y++) for (let x = 0; x < W; x++) cols[x] += ink[y * W + x];
    const segs = []; let sg = null;
    for (let x = 0; x < W; x++) {
      if (cols[x] < 1) continue;
      if (sg && x - sg.r <= W * 0.06) sg.r = x; else { sg = {l: x, r: x}; segs.push(sg); }
    }
    const big = segs.filter(s => s.r - s.l > W * 0.08);
    const pick = (big.length ? big : segs).sort((a, b) => Math.abs((a.l + a.r) / 2 - W / 2) - Math.abs((b.l + b.r) / 2 - W / 2))[0];
    if (!pick) return null;
    const pad = 0.025, x = Math.max(0, pick.l / W - pad), y = Math.max(0, blk.t / H - pad * W / H);
    const w = Math.min(1 - x, (pick.r - pick.l) / W + pad * 2), h = Math.min(1 - y, (blk.b - blk.t) / H + pad * 2 * W / H);
    if (w < 0.15 || h < 0.03) return null;
    return {x, y, w, h};
  }

  function cropView() {
    dark();
    root.innerHTML = `<div class="hlsc-top">${closeBtn()}<span></span></div><div class="hlsc-stage"><img class="hlsc-img" alt=""><div class="hlsc-crop" aria-label="${esc(t().cropHelp)}"><i></i><i></i><i></i><i></i><b data-h="nw"></b><b data-h="ne"></b><b data-h="sw"></b><b data-h="se"></b><p class="hlsc-pill">${esc(t().crop)}</p></div></div>
      ${seg()}<button type="button" class="hlsc-big" data-a="go">${esc(mode === 'find' ? t().go : t().goAi)}</button><button type="button" class="hlsc-all" data-a="all" hidden>&nbsp;</button>
`;
    /* keeping the photo and its use for training are agreed at sign-up (전체 동의) and changed in Settings → Privacy */
    const img = root.querySelector('.hlsc-img'), box = root.querySelector('.hlsc-crop'), stage = root.querySelector('.hlsc-stage');
    img.src = photo.toDataURL('image/jpeg', 0.85);
    const place = () => {
      const H = stage.clientHeight, {px, py, pw, ph} = viewOf(stage);
      if (!crop) crop = {x: .06, y: .3, w: .88, h: .26};
      crop.view = {px, py, pw, ph};
      box.style.left = px + crop.x * pw + 'px'; box.style.top = py + crop.y * ph + 'px';
      box.style.width = crop.w * pw + 'px'; box.style.height = crop.h * ph + 'px';
      /* the hint sits under the box, or above it when the box reaches the bottom */
      const pill = box.querySelector('.hlsc-pill'); if (pill) pill.style.top = (py + (crop.y + crop.h) * ph + 60 > H) ? '-52px' : '';
    };
    placeCrop = () => { place(); drawProbs(); };
    img.onload = placeCrop; requestAnimationFrame(placeCrop);
    if (locJob && !probs) setLocating(true); else if (probs) setLocating(false);
    let drag = null;
    box.addEventListener('pointerdown', e => {
      e.preventDefault(); box.setPointerCapture(e.pointerId); box.classList.add('drag');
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
      /* moved by hand: the box no longer is the problem the reader found, so its text is read again */
      if (x !== c.x || y !== c.y || w !== c.w || h !== c.h) { delete crop.text; crop.moved = true; }
      Object.assign(crop, {x, y, w, h}); place();
    });
    const end = () => { drag = null; box.classList.remove('drag'); };
    box.addEventListener('pointerup', end); box.addEventListener('pointercancel', end);
    /* the box and the outlines follow the picture whenever its room changes (a turned phone, a split screen, the bars) */
    if (stageWatch) stageWatch.disconnect();
    if (window.ResizeObserver) { stageWatch = new ResizeObserver(() => { if (stage.isConnected && !drag) placeCrop(); }); stageWatch.observe(stage); }
    else addEventListener('resize', () => { if (stage.isConnected) placeCrop(); });
  }
  function croppedCanvas() {
    const c = crop || {x: 0, y: 0, w: 1, h: 1}, sx = Math.round(c.x * photo.width), sy = Math.round(c.y * photo.height);
    const sw = Math.max(1, Math.round(c.w * photo.width)), sh = Math.max(1, Math.round(c.h * photo.height));
    const out = document.createElement('canvas'); out.width = sw; out.height = sh;
    out.getContext('2d').drawImage(photo, sx, sy, sw, sh, 0, 0, sw, sh);
    return out;
  }
  const toBlob = (canvas, q = 0.9) => new Promise(ok => canvas.toBlob(b => ok(b), 'image/jpeg', q));
  /* a photo for a post: at most 1400 px and under the server's 900 KB */
  async function smallBlob(canvas) {
    const s = Math.min(1, 1400 / Math.max(canvas.width, canvas.height)), c = document.createElement('canvas');
    c.width = Math.round(canvas.width * s); c.height = Math.round(canvas.height * s); c.getContext('2d').drawImage(canvas, 0, 0, c.width, c.height);
    for (const q of [0.85, 0.7, 0.55]) { const b = await toBlob(c, q); if (b && b.size < 880 * 1024) return b; }
    return null;
  }

  /* 3. reading the photo: on the server only (the problem bank's identify → community OCR → Gemini); a member's
     photo is also kept (community/src/scan-samples.js): the whole picture, the cut-out box, the transcript and results */
  async function serverRead(blob) {
    if (!token()) return {err: 'nologin'};
    const body = new FormData(); body.set('lang', bankLang()); body.set('limit', '8'); body.set('image', new File([blob], 'problem.jpg', {type: 'image/jpeg'}));
    try {
      const ac = new AbortController(), to = setTimeout(() => ac.abort(), 30000);
      const r = await fetch(API, {method: 'POST', headers: {Authorization: 'Bearer ' + token()}, body, credentials: 'omit', cache: 'no-store', signal: ac.signal});
      clearTimeout(to);
      const data = await r.json().catch(() => ({}));
      if (r.ok) return {data};
      return {err: r.status === 429 && !/ocr_rate/.test(String(data.error || '')) ? 'limit' : 'fail'};
    } catch (e) { return {err: 'fail'}; }
  }
  /* a problem the reader already transcribed: searched by its text (no second reading, no photo allowance spent) */
  /* signed in, the search also sees the members-only textbooks (Halliday, Savchenko, …: a quarter of the Korean
     statements), and the book's own number the reader printed (4.37) is sent apart so the bank can match it */
  /* a long problem's task is searched with what its page says around it: the paper and number in the heading and the
     setup the tasks share (scan-samples.js page). One more try when the bank's server is busy for a moment. */
  async function textSearch(text, label, turn = 0, bare = false) {
    const pg = {}; for (const k of ['contest', 'year', 'code', 'title']) if (!bare && page && typeof page[k] === 'string' && page[k]) pg[k] = page[k].slice(0, 160);
    const setup = !bare && page && typeof page.setup === 'string' && page.setup.length > 20 ? page.setup.slice(0, 1200) : '';
    try {
      const ac = new AbortController(), to = setTimeout(() => ac.abort(), 20000);
      const headers = {'Content-Type': 'application/json'}; if (token()) headers.Authorization = 'Bearer ' + token();
      const r = await fetch(API, {method: 'POST', headers, body: JSON.stringify({text: text.slice(0, 3000), lang: bankLang(), limit: 8, ...(label ? {label: String(label).slice(0, 24)} : {}), ...(setup ? {context: setup} : {}), ...(Object.keys(pg).length ? {page: pg} : {})}), credentials: 'omit', cache: 'no-store', signal: ac.signal});
      clearTimeout(to);
      if (r.status >= 500 && turn < 2) { await sleep(500 + 700 * turn); return textSearch(text, label, turn + 1, bare); }
      /* a server from before the page's heading was sent refuses it: the text alone, then */
      if (r.status === 400 && (setup || Object.keys(pg).length)) return textSearch(text, label, turn, true);
      const data = await r.json().catch(() => ({}));
      return r.ok ? {data: {...data, recognized_text: text}} : {err: 'fail'};
    } catch (e) { return {err: 'fail'}; }
  }
  const raw = data => data ? (Array.isArray(data.items) ? data.items : Array.isArray(data.candidates) ? data.candidates : []).filter(x => /^q_[a-f0-9]{64}$/.test(x && x.id)).slice(0, 8) : [];
  const matches = (data, text) => {
    const items = raw(data);
    /* the bank held the text against every passage of the whole statement (community/src/problem-match.js): the same
       problem reads 88 % and more there, another one about 26 %, hardly ever over 41 % */
    const whole = items.some(x => typeof x.match === 'number'), least = whole ? MIN_WHOLE : MIN_SIM;
    for (const x of items) if (typeof x.match === 'number') x.near = Math.round(Math.min(0.99, x.match) * 100);
    for (const x of items) x.sim = Math.round(Math.min(0.99, similarity(text, x.snippet || x.text || '')) * 100);
    /* the bank always answers with its nearest few, even for a problem it does not have (a textbook's 문제 4.37 came
       back as "Fig. 4.37" of another book, a rope on a floor, Earth's rotation, all under 5 %); the same problem reads
       57–92 % and a closely related one 45–60 %, so under MIN_SIM nothing is shown and the page says none was found */
    /* the same book number with a statement that agrees in part (a textbook's own translation words it otherwise than
       the bank's: 공/구, 전위/퍼텐셜) is the same problem */
    for (const x of items) {
      const agrees = x.label_match && x.sim >= 12 && (x.near === undefined || x.near >= 30);
      if (x.near !== undefined) x.sim = x.near;
      if (agrees) x.sim = Math.max(x.sim, 86);
    }
    return items.filter(x => x.sim >= least).sort((a, b) => !!b.page_match - !!a.page_match || b.sim - a.sim || (b.score || 0) - (a.score || 0));
  };
  /* the last look (community /scan/match): when the text alone does not settle it (nothing reads as the same problem, or
     two do), a small model holds the photo against the best five. It names the same problem even when a translation words
     it otherwise, and keeps the ones that practise the same idea as 비슷한 문제. No answer in 9 s: the text's order stays. */
  const settled = items => items.length > 0 && items[0].sim >= 86 && !(items[1] && items[1].sim >= 80 && items[1].sim > items[0].sim - 6 && !(items[0].page_match || items[0].label_match));
  async function lastLook(data, text, items, extra) {
    const five = [...items, ...raw(data).filter(x => !items.includes(x))].slice(0, 5);
    if (!five.length || settled(items) || !token() || typeof cmApi !== 'function') return items;
    const id = await Promise.race([Promise.resolve(extra.sample), sleep(1500)]).catch(() => null);
    const r = await Promise.race([cmApi('POST', '/scan/match', {sample: Number(id) || 0, text: text.slice(0, 2000), label: String(extra.label || ''), context: page && page.setup || '', figure: extra.figure || '',
      candidates: five.map(x => ({id: x.id, title: [x.source_title, x.original_number].filter(Boolean).join(' · ').slice(0, 160), text: String(x.snippet || '').slice(0, 900)}))}).catch(() => null), sleep(9000)]);
    const v = r && r.verdict; if (!v) return items;
    const order = [v.same, ...(v.similar || [])].filter(Boolean);
    const kept = five.filter(x => order.includes(x.id) || items.includes(x));
    for (const x of kept) { x.same = x.id === v.same; x.looked = true; }
    const at = x => { const i = order.indexOf(x.id); return i < 0 ? 99 : i; };
    return kept.sort((a, b) => at(a) - at(b) || b.sim - a.sim);
  }
  /* the bank's statements mark headings and task numbers with **: the card is plain text */
  const plain = s => String(s || '').replace(/\*\*/g, '').replace(/^#{1,4} /gm, '');
  const isSame = x => x.looked ? x.same : x.sim >= 85;
  /* a match the model saw but the letters do not show has no percentage to give */
  const simText = x => x.looked && x.sim < MIN_WHOLE ? '' : `${esc(t().sim)} ${x.sim}%`;

  /* how alike two texts are: character 3-grams (letters of any script and digits only, so OCR's stray symbols and LaTeX
     markup weigh little), the larger of the cosine and the share of the shorter text found in the longer */
  function grams(s) {
    const n = String(s || '').toLowerCase().replace(/\\[a-z]+/g, ' ').replace(/[^\p{L}\p{N}]+/gu, '');
    const m = new Map(); for (let i = 0; i + 3 <= n.length; i++) { const k = n.slice(i, i + 3); m.set(k, (m.get(k) || 0) + 1); }
    return m;
  }
  function similarity(a, b) {
    const A = grams(a), B = grams(b); if (!A.size || !B.size) return 0;
    let dot = 0, na = 0, nb = 0, shared = 0;
    for (const [k, v] of A) { na += v * v; const w = B.get(k); if (w) { dot += v * w; shared += Math.min(v, w); } }
    for (const v of B.values()) nb += v * v;
    const sa = [...A.values()].reduce((x, y) => x + y, 0), sb = [...B.values()].reduce((x, y) => x + y, 0);
    return Math.max(dot / Math.sqrt(na * nb), shared / Math.min(sa, sb) * 0.92);
  }

  /* 4. the waiting screen: an ad slot (a HaslaLab card while ads are off) and the progress bar */
  function waitView() {
    root.classList.add('light');
    const ads = typeof hlNoAds === 'function' && !hlNoAds() && typeof mountHaslaAdFit === 'function';
    root.innerHTML = `<div class="hlsc-top" style="background:#fff;color:#111">${closeBtn()}<span></span></div><div class="hlsc-wt">
      <div class="hlsc-ad">${ads ? `<small>${esc(t().ad)}</small><aside class="adfit-banner adfit-banner--secondary" aria-label="${esc(t().ad)}" style="margin:0"><div class="adfit-banner-slot haslalab-adfit-slot" data-ad-placement="secondary"></div></aside>`
        : `<small>${esc(t().house)}</small><div class="hlsc-house"><img src="logo/brand/haslalab-mark.png" alt=""><b>${esc(t().houseT)}</b><p>${esc(t().houseB)}</p><a href="#/learn/practice" data-a="leave">${esc(t().houseGo)}</a></div>`}</div>
      <div><div class="hlsc-prog" role="progressbar" aria-valuemin="0" aria-valuemax="100"><i></i><span>${esc(t().prep)}</span></div><p class="hlsc-step" aria-live="polite">${esc(t().reading)}</p></div></div>`;
    if (ads) try { mountHaslaAdFit(); } catch (e) {}
  }
  function progress(p, step) {
    const bar = root.querySelector('.hlsc-prog i'); if (bar) bar.style.width = Math.round(p) + '%';
    root.querySelector('.hlsc-prog')?.setAttribute('aria-valuenow', String(Math.round(p)));
    if (step) { const s = root.querySelector('.hlsc-step'); if (s) s.textContent = step; }
  }

  async function saveSample() {
    if (sampleP) { const id = await sampleP; if (id) return id; }
    if (typeof cmApi !== 'function' || !token() || !photo) return null;
    try {
      const s = Math.min(1, 1600 / Math.max(photo.width, photo.height)), c = document.createElement('canvas');
      c.width = Math.round(photo.width * s); c.height = Math.round(photo.height * s); c.getContext('2d').drawImage(photo, 0, 0, c.width, c.height);
      const blob = await toBlob(c, 0.82); if (!blob) return null;
      const f = new FormData(); f.set('image', new File([blob], 'photo.jpg', {type: 'image/jpeg'}));
      const k = crop || {x: 0, y: 0, w: 1, h: 1};
      f.set('meta', JSON.stringify({crop: {x: k.x, y: k.y, w: k.w, h: k.h}, lang: siteLang()}));
      const r = await cmApi('POST', '/scan/samples', f); return r && r.id || null;
    } catch (e) { return null; }
  }
  const noteSample = (idP, data) => Promise.resolve(idP).then(id => id && cmApi('PATCH', `/scan/samples/${id}`, data)).catch(() => {});

  async function find() {
    const canvas = croppedCanvas(), blob = await toBlob(canvas); if (!blob) return;
    const job = busy = {}, started = Date.now();
    waitView(); progress(12, t().reading);
    let creep = setInterval(() => { const b = root.querySelector('.hlsc-prog i'); if (!b) return; const w = parseFloat(b.style.width) || 0; if (w < 82) b.style.width = (w + (82 - w) * 0.06) + '%'; }, 400);
    let data = null, text = '', err = '';
    if (!token()) err = 'login';
    const sample = err ? null : saveSample(), known = crop && crop.text;
    const srv = err ? {} : known ? await textSearch(known, crop.label) : locLimited ? {err: 'limit'} : await serverRead(blob);
    if (job !== busy) return clearInterval(creep);
    if (srv.data) { data = srv.data; text = String(data.recognized_text || ''); if (!text.replace(/\s/g, '')) err = 'unread'; }
    else if (!err) err = srv.err === 'limit' ? 'limit' : 'fail';
    let items = matches(data, text);
    if (data && !err) items = await lastLook(data, text, items, {sample, label: crop && crop.label, figure: known && crop.figure});
    if (job !== busy) return clearInterval(creep);
    const wait = WAIT_MIN - (Date.now() - started); progress(100); if (wait > 0) await sleep(wait);
    clearInterval(creep);
    if (job !== busy || root.hidden) return;
    if (sample) noteSample(sample, {...(known ? {} : {ocr_text: text, ocr_model: 'gemini'}), ...(crop && crop.label ? {label: crop.label} : {}), results: items.map(x => ({id: x.id, sim: x.sim / 100}))});
    last = {canvas, blob, text, items, err, sample, tab: 'find', img: canvas.toDataURL('image/jpeg', 0.8)};
    resultView();
  }

  /* 4b. 여러 문제 찾기: every problem the reader found, each searched by its text at once; one list with a section
     per problem (its cut-out, its best matches); 자세히 opens that problem's full result */
  function cutOf(box) {
    const sx = Math.round(box.x * photo.width), sy = Math.round(box.y * photo.height), sw = Math.max(1, Math.round(box.w * photo.width)), sh = Math.max(1, Math.round(box.h * photo.height));
    const c = document.createElement('canvas'); c.width = sw; c.height = sh; c.getContext('2d').drawImage(photo, sx, sy, sw, sh, 0, 0, sw, sh); return c;
  }
  async function findAll() {
    if (!probs || !probs.length) return;
    const job = busy = {}, started = Date.now(), list = probs.slice(0, 8);
    waitView(); progress(20, t().searching);
    const sample = saveSample();
    let done = 0;
    /* two at a time: eight searches at once were more than the bank's server answered */
    const res = []; let next = 0;
    await Promise.all([0, 1].map(async () => { while (next < list.length) { const i = next++; res[i] = await textSearch(list[i].text, list[i].label); done++; progress(20 + 70 * done / list.length); } }));
    const wait = WAIT_MIN - (Date.now() - started); progress(100); if (wait > 0) await sleep(wait);
    if (job !== busy || root.hidden) return;
    multi = list.map((pb, i) => {
      const canvas = cutOf(pb.box), items = res[i].data ? matches(res[i].data, pb.text) : [];
      return {canvas, text: pb.text, label: pb.label || String(i + 1), items, err: res[i].err || '', sample, tab: 'find', img: canvas.toDataURL('image/jpeg', 0.8)};
    });
    noteSample(sample, {results: multi.flatMap(m => m.items.slice(0, 3)).map(x => ({id: x.id, sim: x.sim / 100}))});
    multiView();
  }
  function multiView() {
    root.classList.add('light'); last = null;
    const secs = multi.map((m, i) => `<section class="hlsc-mp"><div class="hlsc-mph"><b>${esc(t().problemN(m.label))}</b><button type="button" class="hlsc-link" data-a="one" data-i="${i}">${esc(t().more)} ›</button></div>
      <button type="button" class="hlsc-shotimg" data-a="one" data-i="${i}"><img src="${m.img}" alt=""></button>
      ${m.items.length ? m.items.slice(0, 2).map(x => `<a class="hlsc-card hlsc-item" href="#/learn/physics/search?${esc(new URLSearchParams({q: m.text.replace(/\s+/g, ' ').trim().slice(0, 180), open: x.id}))}" data-a="leave" data-id="${esc(x.id)}"><div class="txt">${esc(plain(x.snippet).slice(0, 300))}</div>
        <div class="meta"><b>${esc(isSame(x) ? t().same : t().similar)}</b><span>${simText(x)}</span><span class="go">${esc(t().open)} ›</span></div></a>`).join('') : `<p class="hlsc-n">${esc(m.err ? t().fail : t().noneShort)}</p>`}</section>`).join('');
    root.innerHTML = `<div class="hlsc-head">${closeBtn()}<button type="button" class="hlsc-ic" data-a="again" aria-label="${esc(t().retake)}">${I.cam}</button><span class="grow"></span></div>
      <div class="hlsc-res"><p class="hlsc-n">${esc(t().allHead(multi.length))}</p>${secs}</div>`;
    if (typeof archiveMath === 'function') try { archiveMath(root.querySelector('.hlsc-res')); } catch (e) {}
  }

  /* 5. the results: the cut-out problem on top, 풀이 검색 and AI 해설 tabs, the question card and the matches */
  function resultView() {
    root.classList.add('light');
    const L = last, q = L.text.replace(/\s+/g, ' ').trim().slice(0, 180);
    const link = id => `#/learn/physics/search?${new URLSearchParams({q, open: id})}`;
    const askCard = `<div class="hlsc-card hlsc-ask"><p>${esc(t().askQ)}<b>${esc(t().askQ2)}</b></p><button type="button" class="hlsc-btn pri" data-a="ask">${esc(t().askBtn)}</button><small>${I.badge}${esc(t().askBadge)}</small></div>`;
    const found = L.items.map(x => `<a class="hlsc-card hlsc-item" href="${esc(link(x.id))}" data-a="leave" data-id="${esc(x.id)}"><div class="txt">${esc(plain(x.snippet).slice(0, 600))}</div>
      <div class="src">${esc([String(x.source_title || '').slice(0, 80), x.original_number || x.locator || ''].filter(Boolean).join(' · '))}</div>
      <div class="meta"><b>${esc(isSame(x) ? t().same : t().similar)}</b>${simText(x) ? `<span class="bar"></span><span>${simText(x)}</span>` : ''}<span class="go">${esc(t().open)} ›</span></div></a>`).join('');
    const msg = L.err === 'limit' ? t().limit : L.err === 'unread' ? t().unreadSrv : L.err === 'login' ? t().loginFind : L.err ? t().fail : '';
    const body = L.tab === 'ai'
      ? `<div class="hlsc-card hlsc-ai"><img src="logo/brand/haslalab-mark.png" alt=""><b>${esc(t().aiHead)}</b><p>${esc(t().aiText)}</p><button type="button" class="hlsc-btn pri" data-a="ai">${esc(t().aiBtn)}</button></div>`
      : `${msg ? `<p class="hlsc-msg">${esc(msg)}</p>${L.err === 'login' ? `<a class="hlsc-btn pri" href="#/login" data-a="leave" style="display:grid;place-items:center;text-decoration:none;margin:0 0 14px">${esc(t().loginBtn)}</a>` : ''}` : `<p class="hlsc-n">${esc(L.items.length ? t().count(L.items.length) : t().none)}</p>${L.items.length ? '' : `<button type="button" class="hlsc-btn pri hlsc-toai" data-tab="ai">${esc(t().toAi)}</button>`}`}${askCard}${found}${L.sample && !L.err ? feedbackBar(L) : ''}`;
    root.innerHTML = `<div class="hlsc-head">${multi ? `<button type="button" class="hlsc-ic" data-a="list" aria-label="${esc(t().allHead(multi.length))}"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>` : closeBtn()}<button type="button" class="hlsc-ic" data-a="again" aria-label="${esc(t().retake)}">${I.cam}</button><span class="grow"></span></div>
      <div class="hlsc-res"><button type="button" class="hlsc-shotimg" data-a="expand" aria-label="${esc(t().expand)}"><img src="${L.img}" alt=""><i>${I.exp}</i></button>
      <div class="hlsc-tabs" role="tablist"><button type="button" role="tab" data-tab="find" aria-selected="${L.tab === 'find'}">${esc(t().tabFind)}</button><button type="button" role="tab" data-tab="ai" aria-selected="${L.tab === 'ai'}">${esc(t().tabAi)}</button></div>
      ${body}</div>`;
    const res = root.querySelector('.hlsc-res');
    if (L.items.length && typeof archiveMath === 'function') try { archiveMath(res); } catch (e) {}
  }

  /* did the search find it: 네 / 아니요 under the results (kept with the photo, so the bank's matching can be
     measured), and 저장 keeps the problem in 내 사진 검색 › 저장한 문제 (오답노트) */
  function feedbackBar(L) {
    const fb = L.feedback;
    return `<div class="hlsc-fb" role="group" aria-label="${esc(t().fbQ)}"><span>${esc(fb ? t().fbThanks : t().fbQ)}</span>
      <button type="button" class="hlsc-chip" data-a="fb" data-v="right" aria-pressed="${fb === 'right'}">${esc(t().fbYes)}</button>
      <button type="button" class="hlsc-chip" data-a="fb" data-v="wrong" aria-pressed="${fb === 'wrong'}">${esc(t().fbNo)}</button>
      <button type="button" class="hlsc-chip hlsc-save" data-a="save" aria-pressed="${!!L.saved}">${esc(L.saved ? t().saved : t().save)}</button>${L.saved ? `<a class="hlsc-notes" href="#/scan/saved" data-a="leave">${esc(t().notes)} ›</a>` : ''}</div>`;
  }

  /* 6. 질문하기: to the teachers and medalists (a Q&A post with the photo) or to 하늘 */
  function askSheet() {
    const bg = document.createElement('div'); bg.className = 'hlsc-sheetbg'; bg.dataset.a = 'unsheet';
    bg.innerHTML = `<div class="hlsc-sheet" role="dialog" aria-label="${esc(t().askWho)}"><h2>${esc(t().askWho)}</h2>
      <button type="button" class="hlsc-opt" data-a="askTeacher">${I.teacher}<span><b>${esc(t().askTeacher)}</b><small>${esc(t().askTeacherSub)}</small></span></button>
      <button type="button" class="hlsc-opt" data-a="ai">${I.ai}<span><b>${esc(t().askAiNow)}</b><small>${esc(t().askAiSub)}</small></span></button></div>`;
    root.append(bg);
  }
  function teacherForm() {
    const sh = root.querySelector('.hlsc-sheet'); if (!sh) return;
    if (!token()) { sh.innerHTML = `<h2>${esc(t().askTeacher)}</h2><p class="hlsc-msg" style="margin:8px 0 16px">${esc(t().login)}</p><div class="row"><a class="hlsc-btn pri" href="#/login" data-a="leave" style="display:grid;place-items:center;text-decoration:none">${esc(t().loginBtn)}</a></div>`; return; }
    const head = last.text.replace(/\s+/g, ' ').trim().slice(0, 40);
    sh.innerHTML = `<h2>${esc(t().askTeacher)}</h2><form class="hlsc-q"><label for="hlscT">${esc(t().qTitle)}</label><input id="hlscT" name="title" maxlength="100" required value="${esc(t().qTitleDefault + (head ? ': ' + head : ''))}">
      <label for="hlscB">${esc(t().qBody)}</label><textarea id="hlscB" name="body" maxlength="2000"></textarea>
      <div class="row"><button type="button" class="hlsc-btn" data-a="unsheet">${esc(t().close)}</button><button type="submit" class="hlsc-btn pri">${esc(t().qSend)}</button></div></form>`;
  }
  async function onSubmit(e) {
    const f = e.target.closest('form.hlsc-q'); if (!f) return;
    e.preventDefault();
    const btn = f.querySelector('[type=submit]'); btn.disabled = true;
    const read = last.text.trim().slice(0, 1500), note = f.body.value.trim();
    const body = [note, read ? `[${t().qRead}]\n${read}` : ''].filter(Boolean).join('\n\n') || t().qTitleDefault;
    try {
      if (typeof cmApi !== 'function') throw new Error('api');
      const r = await cmApi('POST', '/posts', {board: 'qna', title: f.title.value.trim().slice(0, 100) || t().qTitleDefault, body: body.slice(0, 5000), lang: siteLang()});
      const blob = await smallBlob(last.canvas);
      if (blob && r && r.id) await cmApi('PUT', `/posts/${r.id}/photo`, blob).catch(() => {});
      /* a tutor who reads the asker's language (community/src/tutor-questions.js) */
      const to = r && r.id ? await cmApi('POST', '/tutor/ask', {post_id: r.id}).catch(() => null) : null;
      const ln = to && langName(to.lang);
      const msg = !to ? t().qSent : to.tutor ? t().qTo.replace('{lang}', ln).replace('{who}', to.tutor.nickname) : t().qPool.replace('{lang}', ln);
      try { cmToast(msg); } catch (x) {}
      close(true); location.hash = `#/community/post/${r.id}`;
    } catch (x) { btn.disabled = false; try { cmToast(typeof cmErr === 'function' ? cmErr(x) : t().qFail); } catch (y) { alert(t().qFail); } }
  }

  /* 3b. hand it to 하늘 */
  async function explain(blob) {
    blob = blob || await toBlob(croppedCanvas()); if (!blob) return;
    const file = new File([blob], 'problem.jpg', {type: 'image/jpeg'});
    close();
    dispatchEvent(new CustomEvent('hl-ai-open', {detail: {text: t().aiAsk, files: [file]}}));
  }

  async function onClick(e) {
    const m = e.target.closest('[data-m]');
    if (m) { mode = m.dataset.m; if (photo) cropView(); else cameraView(); return; }
    const tb = e.target.closest('[data-tab]'); if (tb && last) { last.tab = tb.dataset.tab; resultView(); return; }
    const a = e.target.closest('[data-a]'); if (!a) return;
    const act = a.dataset.a;
    if (act === 'unsheet') { if (e.target === a || a.tagName === 'BUTTON') root.querySelector('.hlsc-sheetbg')?.remove(); return; }
    if (act === 'close') close();
    else if (act === 'shoot') shoot();
    else if (act === 'capture') { capturing = true; stopCam(); root.querySelector('.hlsc-cap')?.click(); }
    else if (act === 'retake' || act === 'again') { last = null; multi = null; probs = null; locJob = null; cameraView(); }
    else if (act === 'go') mode === 'find' ? find() : explain();
    else if (act === 'all') findAll();
    else if (act === 'pick') pick(probs && probs[+a.dataset.i]);
    else if (act === 'one') { last = multi && multi[+a.dataset.i]; if (last) resultView(); }
    else if (act === 'list') { if (multi) multiView(); }
    else if (act === 'ai') explain(last && last.blob);
    else if (act === 'ask') askSheet();
    else if (act === 'askTeacher') teacherForm();
    else if (act === 'expand') a.classList.toggle('open');
    else if (act === 'fb' && last && last.sample) { const v = a.dataset.v; last.feedback = last.feedback === v ? null : v; noteSample(last.sample, {feedback: last.feedback}); resultView(); }
    else if (act === 'save' && last && last.sample) { last.saved = !last.saved; noteSample(last.sample, {saved: last.saved, ...(last.items[0] && !last.chosen ? {chosen: last.items[0].id} : {})}); resultView(); }
    else if (act === 'leave') { if (a.dataset.id && last && last.sample) noteSample(last.sample, {chosen: a.dataset.id}); close(true); }
  }

  function open(m) {
    build(); mode = m === 'explain' ? 'explain' : 'find'; last = null;
    root.hidden = false; document.documentElement.classList.add('hlsc-on');
    /* the back button closes the camera first */
    if (!pushed) { try { history.pushState({hlScan: 1}, ''); pushed = true; } catch (e) {} }
    cameraView();
  }
  function close(leaving) {
    if (!root || root.hidden) return;
    stopCam(); busy = null; root.hidden = true; root.innerHTML = ''; photo = null; crop = null; probs = null; multi = null; locJob = null; sampleP = null; root.classList.remove('light');
    document.documentElement.classList.remove('hlsc-on');
    if (pushed) { pushed = false; if (!leaving) { try { history.back(); } catch (e) {} } }
  }
  addEventListener('popstate', () => { if (root && !root.hidden) { pushed = false; close(true); } });
  addEventListener('hashchange', () => { if (root && !root.hidden) { pushed = false; close(true); } });
  /* back from the phone's camera app: its photo arrives as a change event on the file input, so the screen is left as it
     is for a moment (redrawing it would drop that input); with no photo, the live camera comes back */
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { stopCam(); return; }
    if (!root || root.hidden || !root.querySelector('video')) return;
    if (capturing) { setTimeout(() => { if (capturing && !photo && root.querySelector('video')) { capturing = false; cameraView(); } }, 1500); return; }
    cameraView();
  });
  window.HL_SCAN = {open, close, isOpen: () => !!root && !root.hidden, autoCrop, similarity};
})();
