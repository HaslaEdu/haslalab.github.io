/* Camera search: photograph the whole page (no frame to aim with), every problem on it is cut out on its own, and the
   learner picks one or several of the cut-outs; then
   - 풀이 검색 (signed in): the problem is read on the server only — problem-bank /identify → community OCR → Gemini — and
     the photo is kept (scan-samples.js: 90 days; a year for training only when the member switches it on); the matching problems are listed with how alike
     they are (유사도: character 3-gram overlap of the text read and the problem's text, computed here); one opens on the
     search page with its solution. While it searches, a short waiting screen with an ad slot (a HaslaLab card while ads
     are off) and a progress bar.
   - 문제 만들기: new problems like the picked ones (only the numbers changed, another situation, or another question), each
     answer solved a second time by the server before it is called checked.
   - AI 해설: the photo goes to 하늘 (ai-chat.js) with a request for a step-by-step explanation.
   - 질문하기: the photo and a short note become a Q&A post in the community (#/community/qna), where teachers and
     olympiad medalists answer, their badges beside their names; or the question goes to 하늘.
   A full-screen layer, not a page: window.HL_SCAN.open(mode) opens it (Home's camera button, the tab bar's camera), the
   back button or ✕ closes it. The live camera needs getUserMedia (the app asks for the camera permission); without it the
   phone's own camera opens through a file input. The picture leaves the device only when a search or a question is sent.
   Signed in, the photo goes to the server's reader at once (community /scan/locate, Gemini): it returns every problem's
   box and text; a long olympiad problem comes back whole, as one cut-out, not task by task. Each is shown lit on the
   photo and as a card below it; what is picked (nothing picked: all of them) is searched by its text. Without sign-in,
   or when the reader fails, the phone cuts the page into its blocks of print. 직접 자르기 adds a cut-out made by hand.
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
    ko: {close: '닫기', find: '풀이 찾기', explain: 'AI 해설', make: '문제 만들기', tipFind: '페이지 전체를 찍으면 문제별로 잘라 드려요', tipExplain: '페이지 전체를 찍고, 물어볼 문제를 고르세요', tipMake: '페이지를 찍으면 비슷한 문제를 새로 만들어 드려요',
      gallery: '앨범에서 고르기', shoot: '찍기', noCam: '카메라를 열 수 없어요. 아래 버튼으로 사진을 찍거나 골라 주세요.', takePhoto: '사진 찍기', camWait: '카메라 켜는 중…',
      pickHint: n => `문제 ${n}개를 찾았어요`, pickOne: '문제를 찾았어요', pickSub: '검색할 문제를 고르세요', pickSubAi: '물어볼 문제를 고르세요 (3개까지)', none0: '문제를 찾지 못했어요. 직접 잘라 주세요.', selAll: '모두 선택', selNone: '선택 해제', goAll: n => `모두 검색 (${n})`, goN: n => `선택한 문제 검색 (${n})`, byHand: '직접 자르기', addCut: '이 부분 추가', back: '문제 다시 고르기',
      crop: '한 문제만 잘라주세요', cropHelp: '모서리를 끌어 범위를 맞춰요', retake: '다시 찍기', go: '검색하기', goAi: '하늘에게 묻기',
      prep: '풀이 준비 중', reading: '문제를 읽는 중', searching: '비슷한 문제를 찾는 중',
      ad: '광고', house: '추천', count: n => `${n}개의 유사 문제가 검색되었어요`, none: '문제집에 같거나 비슷한 문제가 없어요. AI 해설에서 바로 풀이를 볼 수 있어요.',
      tabFind: '풀이 검색', tabAi: 'AI 해설', similar: '비슷한 문제', same: '같은 문제', sim: '유사도', open: '풀이 보기',
      askQ: '찾는 문제가 없나요?', askQ2: '선생님에게 직접 물어보세요!', askBadge: '올림피아드 메달리스트·선생님 뱃지가 있는 분들이 답해요', askBtn: '질문하기',
      askWho: '누구에게 물어볼까요?', askTeacher: '선생님·메달리스트에게', askTeacherSub: '같은 언어를 쓰는 선생님·메달리스트에게 배정돼요', askAiNow: '하늘(AI)에게', askAiSub: '바로 단계별로 설명해 줘요',
      qTitle: '제목', qBody: '어디서 막혔는지 적어 주세요 (선택)', qSend: '질문 올리기', qSent: '질문을 올렸어요. 답이 달리면 알림으로 알려드려요.', qTo: '{lang} 튜터 {who}님에게 질문을 배정했어요. 답이 달리면 알려드려요.', qPool: '{lang} 튜터 질문함에 올렸어요. 먼저 본 선생님이 답해요.', qFail: '질문을 올리지 못했어요. 잠시 뒤 다시 해 주세요.',
      qTitleDefault: '사진 질문', qRead: '사진에서 읽은 내용', login: '로그인하면 질문을 올릴 수 있어요.', loginBtn: '로그인',
      aiHead: '하늘이 이 문제를 풀어 줄게요', aiText: '사진을 하늘에게 보내면 풀이 과정을 단계별로 설명해요. 막힌 부분을 이어서 물어볼 수도 있어요.', aiBtn: 'AI 해설 받기',
      aiAsk: '이 문제를 단계별로 풀어서 설명해 줘.', aiAskMany: '이 문제들을 하나씩 단계별로 풀어서 설명해 줘.', limit: '사진 검색은 하루 7번까지예요. 오늘 몫을 다 썼어요. 내일 다시 쓸 수 있어요.', loginFind: '사진 검색은 로그인하면 쓸 수 있어요.', keepNote: '찍은 사진은 검색 품질을 살피려고 90일 보관해요.', trainLabel: 'AI 학습에도 써도 좋아요 (선택, 1년 보관)', unreadSrv: '글자를 읽지 못했어요. 문제가 잘 보이게 다시 찍어 주세요.', fail: '찾지 못했어요. 잠시 뒤 다시 해 주세요.',
      unread: '사진에서 글자를 읽지 못했어요. 문제가 화면에 크게, 밝게 들어오게 다시 찍어 주세요.', expand: '사진 크게 보기',
      light: '플래시', nativeCam: '휴대폰 카메라 앱으로 찍기 (가장 선명해요)', nativeShort: '폰 카메라', locating: '문제 찾는 중…', toAi: 'AI 해설 바로 보기', fbQ: '찾던 문제가 맞나요?', fbYes: '맞아요', fbNo: '아니에요', fbThanks: '알려주셔서 고마워요', save: '오답노트에 저장', saved: '저장됨 ✓', notes: '오답노트 보기', allHead: n => `문제 ${n}개 검색 결과`, problemN: n => `문제 ${n}`, more: '자세히', noneShort: '비슷한 문제 없음',
      houseT: '매일 10문제, 물리 실력', houseB: '오늘의 문제를 풀고 연속 기록을 이어 가세요.', houseGo: '오늘의 문제',
      byNo: '번호와 내용이 같아요', from: '기출', makeUses: n => `오늘 만들기 횟수 중 ${n}번을 써요`, goMake: '비슷한 문제 만들기', pickSubMake: '비슷한 문제를 만들 문제를 고르세요 (3개까지)', makeHow: '어떻게 바꿀까요?', mNumbers: '숫자만 바꾸기', mNumbersSub: '상황은 그대로, 값만 새로', mContext: '상황 바꾸기', mContextSub: '같은 풀이법, 다른 상황', mNew: '같은 개념, 새 문제', mNewSub: '묻는 것을 다르게', easier: '더 쉽게', same0: '같은 난이도', harder: '더 어렵게', perN: n => `문제마다 ${n}개`, makeGo: '만들기', making: '문제를 만들고 답을 검산하는 중… 1분 넘게 걸릴 수 있어요', madeOf: n => `문제 ${n}번으로 만든 문제`, showAns: '정답과 풀이 보기', answer: '정답', checked: '검산 완료', unchecked: '검산 답이 달라요. 직접 확인해 주세요', copy: '모두 복사', copied: '복사했어요', makeMore: '다시 만들기', makeLeft: n => `오늘 ${n}번 더 만들 수 있어요`, makeLimit: '오늘 만들 수 있는 횟수를 다 썼어요. 내일 다시 만들 수 있어요.', makeFail: '문제를 만들지 못했어요. 잠시 뒤 다시 해 주세요.', makeLogin: '문제 만들기는 로그인하면 쓸 수 있어요.'},
    en: {close: 'Close', find: 'Find solution', explain: 'AI help', make: 'Make similar', tipFind: 'Photograph the whole page. Each problem is cut out for you', tipExplain: 'Photograph the whole page, then pick what to ask', tipMake: 'Photograph a page and get new problems like it',
      gallery: 'Choose from photos', shoot: 'Take photo', noCam: 'The camera could not open. Take or choose a photo with the button below.', takePhoto: 'Take a photo', camWait: 'Starting the camera…',
      pickHint: n => `${n} problems found`, pickOne: 'Problem found', pickSub: 'Pick what to search', pickSubAi: 'Pick what to ask (up to 3)', none0: 'No problem was found. Crop it by hand.', selAll: 'Select all', selNone: 'Clear', goAll: n => `Search all (${n})`, goN: n => `Search selected (${n})`, byHand: 'Crop by hand', addCut: 'Add this part', back: 'Pick again',
      crop: 'Crop just one problem', cropHelp: 'Drag the corners to fit it', retake: 'Retake', go: 'Search', goAi: 'Ask Haneul',
      prep: 'Getting solutions ready', reading: 'Reading the problem', searching: 'Looking for similar problems',
      ad: 'Ad', house: 'For you', count: n => `${n} similar problem${n === 1 ? '' : 's'} found`, none: 'This problem and anything close to it are not in the bank yet. AI help can solve it for you now.',
      tabFind: 'Solutions', tabAi: 'AI help', similar: 'Similar problem', same: 'Same problem', sim: 'Match', open: 'See solution',
      askQ: 'Not the one?', askQ2: 'Ask a teacher directly!', askBadge: 'Olympiad medalists and teachers with a badge answer', askBtn: 'Ask',
      askWho: 'Who should answer?', askTeacher: 'Teachers and medalists', askTeacherSub: 'Assigned to a teacher or medalist who reads your language', askAiNow: 'Haneul (AI)', askAiSub: 'Explains it step by step right away',
      qTitle: 'Title', qBody: 'Where are you stuck? (optional)', qSend: 'Post question', qSent: 'Your question is up. You will be notified when someone answers.', qTo: 'Assigned to {who}, a tutor who reads {lang}. You will be notified when they answer.', qPool: 'Posted to the {lang} tutors\' question list. The first tutor to see it will answer.', qFail: 'The question could not be posted. Please try again in a moment.',
      qTitleDefault: 'Photo question', qRead: 'Text read from the photo', login: 'Sign in to post a question.', loginBtn: 'Sign in',
      aiHead: 'Haneul can solve this with you', aiText: 'Send the photo to Haneul for a step-by-step explanation, then ask about the part you are stuck on.', aiBtn: 'Get AI help',
      aiAsk: 'Please solve this problem and explain it step by step.', aiAskMany: 'Please solve these problems one by one and explain each step by step.', limit: 'Photo search is limited to 7 a day, and you have used today’s. They come back tomorrow.', loginFind: 'Sign in to use photo search.', keepNote: 'Photos are kept for 90 days to check search quality.', trainLabel: 'Also use my photos to train the AI (optional, kept a year)', unreadSrv: 'The text could not be read. Please take the photo again with the problem in clear view.', fail: 'The search did not work. Please try again in a moment.',
      unread: 'No text could be read from the photo. Retake it with the problem large and well lit.', expand: 'Show the photo larger',
      light: 'Light', nativeCam: 'Take it with the phone’s camera app (sharpest)', nativeShort: 'Phone cam', locating: 'Finding the problems…', toAi: 'See AI help now', fbQ: 'Is this the problem you wanted?', fbYes: 'Yes', fbNo: 'No', fbThanks: 'Thanks for telling us', save: 'Save to my notes', saved: 'Saved ✓', notes: 'Open my notes', allHead: n => `Results for ${n} problems`, problemN: n => `Problem ${n}`, more: 'Details', noneShort: 'No similar problem',
      houseT: 'Ten problems a day', houseB: 'Solve today’s set and keep your streak.', houseGo: 'Today’s problems',
      byNo: 'Same number and content', from: 'past exam question', makeUses: n => `Uses ${n} of today’s runs`, goMake: 'Make similar problems', pickSubMake: 'Pick problems to make similar ones from (up to 3)', makeHow: 'What should change?', mNumbers: 'Only the numbers', mNumbersSub: 'Same situation, new values', mContext: 'The situation', mContextSub: 'Same method, another setting', mNew: 'A new question', mNewSub: 'Same idea, asked differently', easier: 'Easier', same0: 'Same level', harder: 'Harder', perN: n => `${n} for each problem`, makeGo: 'Make', making: 'Writing the problems and checking the answers. This can take over a minute', madeOf: n => `Made from problem ${n}`, showAns: 'Show answer and solution', answer: 'Answer', checked: 'Answer checked', unchecked: 'A second solution disagreed. Check this answer yourself', copy: 'Copy all', copied: 'Copied', makeMore: 'Make again', makeLeft: n => `${n} more runs today`, makeLimit: 'You have used all of today’s runs. They come back tomorrow.', makeFail: 'The problems could not be made. Please try again in a moment.', makeLogin: 'Sign in to make similar problems.'}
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
.hlsc-crop i{position:absolute;width:26px;height:26px;border:4px solid #fff;pointer-events:none}
.hlsc-crop i:nth-child(1){left:-3px;top:-3px;border-right:0;border-bottom:0;border-top-left-radius:10px}
.hlsc-crop i:nth-child(2){right:-3px;top:-3px;border-left:0;border-bottom:0;border-top-right-radius:10px}
.hlsc-crop i:nth-child(3){left:-3px;bottom:-3px;border-right:0;border-top:0;border-bottom-left-radius:10px}
.hlsc-crop i:nth-child(4){right:-3px;bottom:-3px;border-left:0;border-top:0;border-bottom-right-radius:10px}
.hlsc-pill{position:absolute;left:50%;transform:translateX(-50%);margin:0;padding:8px 14px;border-radius:8px;background:rgba(0,0,0,.72);color:#fff;font-size:15px;font-weight:600;white-space:nowrap;pointer-events:none}
.hlsc-pill.tip{bottom:14px;max-width:calc(100% - 24px);box-sizing:border-box;width:max-content;white-space:normal;text-align:center}.hlsc-pill.mid{top:46%}
.hlsc-nocam{position:absolute;inset:0;display:grid;place-content:center;gap:16px;padding:24px;text-align:center;font-size:15px;line-height:1.5;color:#ddd}
.hlsc-seg{display:flex;margin:12px 16px 4px;padding:4px;border-radius:999px;background:#3a3a3e}
.hlsc-seg button{flex:1 1 auto;min-width:0;border:0;background:none;color:#b4b4bb;font-weight:700;font-size:15px;line-height:1.2;padding:12px 6px;border-radius:999px;cursor:pointer}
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
.hlsc-big:disabled{opacity:.45;cursor:default}
.hlsc-hand{min-height:44px;padding:0 14px;border:1px solid rgba(255,255,255,.4);border-radius:999px;background:none;color:#fff;font-size:15px;font-weight:600;cursor:pointer}
.hlsc-shade{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.hlsc-pb{position:absolute;box-sizing:border-box;border:2px solid rgba(255,255,255,.9);background:none;border-radius:8px;padding:0;cursor:pointer}
.hlsc-pb[aria-pressed=true]{border:3px solid #a98bff;box-shadow:0 0 0 2px rgba(93,67,176,.55)}
.hlsc-no{display:inline-flex;align-items:center;justify-content:center;gap:4px;min-width:26px;height:26px;box-sizing:border-box;padding:0 8px;border-radius:999px;background:rgba(20,18,28,.88);color:#fff;font-size:13px;font-weight:700;white-space:nowrap;max-width:120px;overflow:hidden}
.hlsc-no svg{width:14px;height:14px;fill:none;stroke:currentColor;stroke-width:3;stroke-linecap:round;stroke-linejoin:round}
[aria-pressed=true]>.hlsc-no{background:#5d43b0}
.hlsc-pb .hlsc-no{position:absolute;right:4px;top:-14px}
.hlsc-tray{padding:12px 0 0}
.hlsc-trayh{display:flex;align-items:center;gap:10px;min-height:44px;padding:0 16px}.hlsc-trayh p{flex:1;margin:0;font-size:14px;color:#c9c7d1}.hlsc-trayh p b{display:block;color:#fff;font-size:16px}
.hlsc-trayh button{min-height:44px;padding:0 6px;border:0;background:none;color:#c9b8ff;font-size:15px;font-weight:600;cursor:pointer}
.hlsc-cuts{display:flex;gap:10px;overflow-x:auto;padding:8px 16px 4px;scrollbar-width:none;scroll-snap-type:x proximity}
.hlsc-cut{position:relative;flex:none;width:148px;height:92px;padding:0;border:2px solid transparent;border-radius:12px;background:#fff;overflow:hidden;cursor:pointer;scroll-snap-align:center}
.hlsc-cut img{display:block;width:100%;height:100%;object-fit:cover;object-position:left top}
.hlsc-cut[aria-pressed=true]{border-color:#a98bff;box-shadow:0 0 0 2px #5d43b0}
.hlsc-cut .hlsc-no{position:absolute;right:6px;bottom:6px}
.hlsc button:focus-visible{outline:3px solid #a98bff;outline-offset:2px}
.hlsc-pill[hidden]{display:none}
.hlsc-pill.busy::before{content:"";display:inline-block;width:12px;height:12px;margin:0 8px -1px 0;border:2px solid rgba(255,255,255,.4);border-top-color:#fff;border-radius:50%;animation:hlscspin .8s linear infinite}
@keyframes hlscspin{to{transform:rotate(360deg)}}
.hlsc-mp{margin:0 0 18px;padding:0}.hlsc-mph{display:flex;align-items:center;justify-content:space-between;margin:0 0 8px;padding:0 16px}.hlsc-mph b{font-size:16px}
.hlsc-mp .hlsc-shotimg{margin:0 0 10px}
.hlsc-mp>.hlsc-n{padding:0 16px}
.hlsc-res :is(.go,.hlsc-link,.hlsc-notes) i{font-style:normal}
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
.hlsc.light .hlsc-wtop{background:#fff;color:#111}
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
.hlsc-sch{font-weight:500;color:#666;font-size:14px}
.hlsc-mods{display:grid;gap:8px;margin:0 0 14px}.hlsc-mods .hlsc-opt{margin:0;padding:13px 16px}.hlsc-opt[aria-pressed=true]{border-color:#5d43b0;box-shadow:inset 0 0 0 1px #5d43b0}
.hlsc-row{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 14px}.hlsc-row .hlsc-chip{min-height:44px}
.hlsc-made{padding:16px 18px}.hlsc-made .q{font-size:16px;line-height:1.65;overflow-wrap:anywhere;white-space:pre-line}.hlsc-made .q+.q{margin-top:8px}
.hlsc-made details{margin-top:12px;border-top:1px solid #ececf0;padding-top:4px}.hlsc-made summary{min-height:44px;display:flex;align-items:center;cursor:pointer;color:#5d43b0;font-weight:700;font-size:15px}
.hlsc-made ol{margin:8px 0 0;padding-left:1.6em;line-height:1.65}
.hlsc-made .chk{display:inline-block;margin:0 0 8px;font-size:13px;font-weight:600;color:#1b7a43}.hlsc-made .chk.no{color:#9a5b00}
.hlsc-busy{display:flex;gap:10px;align-items:center;margin:0 16px 14px;color:#666;font-size:15px;line-height:1.5}.hlsc-busy::before{content:"";flex:none;width:16px;height:16px;border:2px solid #ccc;border-top-color:#5d43b0;border-radius:50%;animation:hlscspin .8s linear infinite}
.hlsc-acts{display:flex;gap:10px;margin:0 16px 24px}.hlsc-acts>*{flex:1}
/* dark theme: the white result screens too (their text turned light on white before) */
html[data-theme="dark"] .hlsc.light{background:#121016;color:#eee}
html[data-theme="dark"] .hlsc.light :is(.hlsc-head,.hlsc-top,.hlsc-wt){background:#1a1820!important;color:#eee!important}
html[data-theme="dark"] .hlsc.light :is(.hlsc-card,.hlsc-fb,.hlsc-sheet,.hlsc-opt,.hlsc-btn:not(.pri),.hlsc-chip,.hlsc-sheet input,.hlsc-sheet textarea){background:#23202b;color:#f1eff6;border-color:#443f52}
html[data-theme="dark"] .hlsc.light :is(.txt,.hlsc-ask p,.hlsc-ask p b,.hlsc-item .meta b,.hlsc-ai b,.hlsc-house b,.hlsc-prog span,.hlsc-fb>span){color:#f1eff6}
html[data-theme="dark"] .hlsc.light :is(.src,.hlsc-n,.hlsc-msg,.hlsc-step,.hlsc-sch,.hlsc-busy,.hlsc-ask small,.hlsc-ai p,.hlsc-house p,.hlsc-opt small,.hlsc-sheet label,.meta span:not(.go,.bar)){color:#b9b4c6}
html[data-theme="dark"] .hlsc.light :is(.go,.hlsc-link,.hlsc-notes,summary){color:#b9a5ff}
html[data-theme="dark"] .hlsc.light :is(.hlsc-item .meta,.hlsc-made details){border-color:#383343}
html[data-theme="dark"] .hlsc.light :is(.hlsc-tabs,.hlsc-prog){background:#2a2733}html[data-theme="dark"] .hlsc.light .hlsc-prog i{background:#5d43b0}
html[data-theme="dark"] .hlsc.light .hlsc-tabs button{color:#b9b4c6}html[data-theme="dark"] .hlsc.light .hlsc-tabs button[aria-selected=true]{background:#454052;color:#fff}
html[data-theme="dark"] .hlsc.light .hlsc-chip[aria-pressed=true]{background:#5d43b0;border-color:#5d43b0;color:#fff}html[data-theme="dark"] .hlsc.light .hlsc-opt[aria-pressed=true]{border-color:#a98bff;box-shadow:inset 0 0 0 1px #a98bff}
html[data-theme="dark"] .hlsc.light .hlsc-made .chk{color:#7fdca4}html[data-theme="dark"] .hlsc.light .hlsc-made .chk.no{color:#f2bd6b}
html[data-theme="dark"] .hlsc.light :is(.hlsc-opt,.hlsc-ask small) svg{stroke:#b9a5ff}
`;
  const I = {
    x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    cam: '<svg viewBox="0 0 24 24"><path d="M4 8.5h3l1.6-2.5h6.8L17 8.5h3v10H4z"/><circle cx="12" cy="13.2" r="3.3"/></svg>',
    gal: '<svg viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="14" rx="2.5"/><circle cx="9" cy="10" r="1.6"/><path d="M4 17l5-5 4 4 2.5-2.5L20 17"/></svg>',
    ok: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    back: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
    exp: '<svg viewBox="0 0 24 24"><path d="M14 4h6v6M10 20H4v-6M20 4l-6.5 6.5M4 20l6.5-6.5"/></svg>',
    badge: '<svg viewBox="0 0 24 24"><circle cx="12" cy="9" r="5"/><path d="M8.5 13l-1.5 7 5-2.5 5 2.5-1.5-7"/></svg>',
    teacher: '<svg viewBox="0 0 24 24"><circle cx="12" cy="7.5" r="3.5"/><path d="M5 20c.6-4 3.4-6 7-6s6.4 2 7 6"/></svg>',
    ai: '<svg viewBox="0 0 24 24"><path d="M5 5.5h14v10H11l-4.5 3.5v-3.5H5z"/><path d="M9 10.5h.01M12 10.5h.01M15 10.5h.01"/></svg>'
  };

  let shotJob = null, readingP = null, made = null;
  let root = null, mode = 'find', stream = null, photo = null, crop = null, busy = null, pushed = false, last = null, trainP = null;
  /* the cut-outs of this photo: [{box, label, text, figure, whole, hand}] (null while they are looked for) and which are picked */
  let cuts = null, picked = new Set(), page = null, locJob = null, sampleP = null, multi = null, locLimited = false, capturing = false;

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
  const seg = () => `<div class="hlsc-seg" role="group"><button type="button" data-m="find" aria-pressed="${mode === 'find'}">${esc(t().find)}</button><button type="button" data-m="explain" aria-pressed="${mode === 'explain'}">${esc(t().explain)}</button><button type="button" data-m="make" aria-pressed="${mode === 'make'}">${esc(t().make)}</button></div>`;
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
    root.setAttribute('aria-label', t()[mode]);
    root.innerHTML = `<div class="hlsc-top">${closeBtn()}<span></span></div><div class="hlsc-stage"><p class="hlsc-wait" aria-live="polite"><i></i>${esc(t().camWait)}</p></div>`;
    const fail = () => { nativeFailed = true; if (!root.hidden) cameraView(); };
    nc.capture({hint: mode === 'find' ? t().tipFind : mode === 'make' ? t().tipMake : t().tipExplain, labels: [t().close, t().gallery, t().light, t().shoot]}).then(r => {
      if (root.hidden) return;
      if (r && r.path) {
        fetch(window.Capacitor.convertFileSrc(r.path)).then(x => { if (!x.ok) throw new Error('read'); return x.blob(); })
          .then(b => usePhoto(b)).catch(fail);
      } else if (r && r.error) fail();
      else close();
    }, fail);
  }
  function cameraView() {
    stopCam(); photo = null; crop = null; cuts = null; picked = new Set(); page = null; locJob = null; sampleP = null; shotJob = null; dark();
    const nc = nativeCam(); if (nc) { nativeView(nc); return; }
    root.setAttribute('aria-label', t()[mode]);
    root.innerHTML = `<div class="hlsc-top">${closeBtn()}<span></span></div><div class="hlsc-stage"><video playsinline muted autoplay poster="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"></video><p class="hlsc-wait" aria-live="polite"><i></i>${esc(t().camWait)}</p>
      <p class="hlsc-pill tip">${esc(mode === 'find' ? t().tipFind : mode === 'make' ? t().tipMake : t().tipExplain)}</p></div>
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
    usePhoto(c);
  }

  /* the paper made white and the print dark, without greying dense text: the paper's brightness is taken from the
     brightest pixels around each spot (ink is never the brightest), smoothed, and divided out; a gentle curve then
     deepens the ink. Shadows and a yellow lamp go, figures keep their colours. */
  async function paperTidy(c) {
    const W = c.width, H = c.height; if (!W || !H) return c;
    const cell = Math.max(4, Math.round(Math.max(W, H) / 160)), sw = Math.ceil(W / cell), sh = Math.ceil(H / cell);
    const sm = document.createElement('canvas'); sm.width = sw; sm.height = sh;
    const sx = sm.getContext('2d', {willReadFrequently: true});
    /* each small cell keeps its brightest pixel: a max over the cell, taken from the full picture in strips */
    const ctx = c.getContext('2d', {willReadFrequently: true});
    const mx = new Float32Array(sw * sh);
    for (let y0 = 0; y0 < H; y0 += cell * 16) {
      await sleep(0);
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
      await sleep(0);
      const hh = Math.min(256, H - y0), d = ctx.getImageData(0, y0, W, hh), b = bx.getImageData(0, y0, W, hh).data, p = d.data;
      for (let i = 0; i < p.length; i += 4) {
        const k = 245 / Math.max(60, b[i]);
        p[i] = lut[Math.min(255, p[i] * k) | 0]; p[i + 1] = lut[Math.min(255, p[i + 1] * k) | 0]; p[i + 2] = lut[Math.min(255, p[i + 2] * k) | 0];
      }
      ox.putImageData(d, 0, y0);
    }
    return out;
  }
  async function usePhoto(src) {
    stopCam(); capturing = false;
    const shot = shotJob = {};
    /* the photo just taken stays on screen, in the same place and size it has on the next screen, while it is opened */
    root.innerHTML = `<div class="hlsc-top">${closeBtn()}<span></span></div><div class="hlsc-stage"><img class="hlsc-img wait" alt=""><p class="hlsc-wait" aria-live="polite"><i></i>${esc(t().locating)}</p></div>
      <div class="hlsc-off" inert>${trayHtml()}${seg()}<button type="button" class="hlsc-big">${esc(goText())}</button></div>`;
    dark(); const early = root.querySelector('.hlsc-img');
    if (src instanceof HTMLCanvasElement) early.src = src.toDataURL('image/jpeg', 0.7);
    else if (src instanceof Blob) { const u = URL.createObjectURL(src); early.onload = early.onerror = () => URL.revokeObjectURL(u); early.src = u; }
    let bmp = src;
    if (!(src instanceof HTMLCanvasElement)) {
      try { bmp = window.createImageBitmap ? await createImageBitmap(src, {imageOrientation: 'from-image'}) : await viaImg(src); }
      catch (e) { try { bmp = await viaImg(src); } catch (_) { return; } }
    }
    if (shot !== shotJob || root.hidden) return;
    const s = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas'); c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    photo = c; cuts = null; picked = new Set(); page = null; sampleP = null; multi = null; locLimited = false; crop = null; readingP = null;
    /* the photo goes to the reader as it was taken, at once; its light is evened out meanwhile, for the eye and for the
       cut-outs, without moving anything (it used to be flattened first: seconds of waiting for a page the reader reads
       as well slanted) */
    if (!locate()) phoneCuts();
    pickView();
    try {
      const tidy = await paperTidy(c); if (shot !== shotJob || root.hidden || photo !== c) return;
      photo = tidy; for (const x of cuts || []) x.img = null;
      const img = root.querySelector('.hlsc-stage .hlsc-img');
      if (img) { img.photo = photo; img.src = photo.toDataURL('image/jpeg', 0.85); }
      if (root.querySelector('.hlsc-tray')) pickView();
    } catch (e) { /* the photo as taken */ }
  }
  /* no reader (signed out, offline, today's photos used up): the page's blocks of print, cut on the phone */
  function phoneCuts() {
    try { cuts = blocks(photo).map(box => ({box})); } catch (e) { cuts = []; }
    cuts = cuts.concat(hands); hands = [];
    picked = new Set(cuts.length === 1 ? [0] : []);
  }
  /* cut by hand while the reader was still at work: kept beside what it finds */
  let hands = [];
  /* the server's reader (scan-samples.js /scan/locate): the photo is kept as a sample and Gemini returns every
     problem's box and text. False when there is nobody to ask. */
  function locate() {
    if (!token() || typeof cmApi !== 'function' || !photo) return false;
    const job = locJob = {}, shot = photo; hands = [];
    let early = null;
    const show = list => { picked = new Set(hands.length ? list.map((c, i) => i).filter(i => list[i].hand) : list.length === 1 ? [0] : []); cuts = list; hands = []; if (root.querySelector('.hlsc-tray')) pickView(); };
    /* the boxes come first: the problems can be picked while their texts are still being read */
    const onCuts = list => {
      if (job !== locJob || early) return;
      const good = (Array.isArray(list) ? list : []).filter(x => x && x.box); if (!good.length) return;
      early = good.map(x => ({...x, reading: true})); show(early.concat(hands));
    };
    const p = (async () => {
      const s = Math.min(1, 2000 / Math.max(shot.width, shot.height)), c = document.createElement('canvas');
      c.width = Math.round(shot.width * s); c.height = Math.round(shot.height * s);
      const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(shot, 0, 0, c.width, c.height);
      const blob = await toBlob(c, 0.82); if (!blob) return null;
      const f = new FormData(); f.set('image', new File([blob], 'photo.jpg', {type: 'image/jpeg'}));
      f.set('meta', JSON.stringify({crop: {x: 0, y: 0, w: 1, h: 1}, lang: siteLang()}));
      return askReader(f, onCuts);
    })().catch(e => e && e.status === 429 ? {limited: true} : null);
    sampleP = p.then(r => r && r.id || null);
    readingP = p.then(r => {
      if (job !== locJob) return;
      locJob = null;
      /* today's photo searches are used up: the search says so instead of reading the photo again */
      if (r && r.limited) locLimited = true;
      const all = r && Array.isArray(r.problems) ? r.problems.filter(x => x && x.box && typeof x.text === 'string') : [];
      page = r && r.page && typeof r.page === 'object' ? r.page : null;
      if (early) {
        /* the same problems in the same order: each cut-out gets its text, and what was picked stays picked */
        const fit = all.length === early.length;
        early.forEach((c, i) => { c.reading = false; const x = fit ? all[i] : null; if (x) for (const k of ['label', 'text', 'figure', 'whole']) if (x[k]) c[k] = x[k]; });
        if (root.querySelector('.hlsc-tray')) pickView();
      } else {
        const list = all.filter(x => x.text);
        if (list.length) show(grow(list).concat(hands));
        else { phoneCuts(); if (root.querySelector('.hlsc-tray')) pickView(); }
      }
      ahead();
    });
    return true;
  }
  /* the reader's answer: a line with the boxes, then a line with everything (community scan-samples.js); a server that
     answers in one piece is read as before */
  async function askReader(form, onCuts) {
    if (typeof cmBase !== 'function' || !window.ReadableStream) return cmApi('POST', '/scan/locate', form);
    const r = await fetch(cmBase() + '/api/scan/locate', {method: 'POST', headers: {Authorization: 'Bearer ' + token(), Accept: 'application/x-ndjson'}, body: form});
    if (!r.ok) throw {status: r.status};
    if (!/ndjson/.test(r.headers.get('Content-Type') || '') || !r.body) return r.json();
    const rd = r.body.getReader(), dec = new TextDecoder(); let buf = '', out = null;
    const take = l => { if (!l.trim()) return; const o = JSON.parse(l); if (o.cuts) onCuts(o.cuts); else out = o; };
    for (;;) {
      const {done, value} = await rd.read(); buf += dec.decode(value || new Uint8Array(), {stream: !done});
      const lines = buf.split('\n'); buf = done ? '' : lines.pop(); lines.forEach(take);
      if (done) break;
    }
    return out && !out.error ? out : null;
  }
  /* searched ahead: as soon as a problem's text is known its search starts, two at a time, so its result is there by the
     time the member has picked it */
  function seek(c) { return c.hit ||= textSearch(c.text, labelOf(c)).then(r => { if (r.err) c.hit = null; return r; }); }
  async function ahead() {
    if (mode !== 'find') return;
    const list = (cuts || []).filter(c => c.text && !c.hit).slice(0, 8), mine = cuts; let i = 0;
    await Promise.all([0, 1].map(async () => { while (i < list.length && cuts === mine && !root.hidden) await seek(list[i++]); }));
  }
  const readAll = async list => { if (readingP && list.some(c => c.reading)) await readingP; };
  /* a reader's box that holds only the problem's first line (a long statement in a box one line high, as the small
     model drew them) is grown down to where the next problem starts, or by the lines its text needs */
  function grow(list) {
    const byY = [...list].sort((a, b) => a.box.y - b.box.y);
    return list.map(pb => {
      const b = pb.box, chars = String(pb.text || '').replace(/\$[^$]*\$/g, 'xxxx').length;
      const lines = Math.max(1, Math.ceil(chars / Math.max(20, b.w * 90))), want = Math.min(0.45, lines * 0.03 + 0.01);
      /* a short statement keeps the reader's box: growing it put the box over the text below (an olympiad task of one line) */
      if (pb.whole || lines < 3 || b.h >= want * 0.6) return pb;
      const next = byY.find(o => o !== pb && o.box.y > b.y + b.h * 0.5 && o.box.x < b.x + b.w && o.box.x + o.box.w > b.x);
      const bottom = Math.min(1, next ? Math.max(b.y + b.h, next.box.y - 0.004) : b.y + want, b.y + want * 1.6);
      return {...pb, box: {...b, h: Math.max(b.h, bottom - b.y)}};
    });
  }

  /* 2. every problem cut out: lit on the photo with its number, and as a card in the tray below; a tap on either picks it */
  const nameOf = i => String(cuts[i].label || i + 1);
  const chosen = () => [...picked].filter(i => cuts && cuts[i]).sort((a, b) => a - b);
  const noHtml = i => `<span class="hlsc-no">${picked.has(i) ? I.ok : ''}${esc(nameOf(i))}</span>`;
  function trayHtml() {
    const n = cuts ? cuts.length : 0;
    return `<div class="hlsc-tray"><div class="hlsc-trayh"><p aria-live="polite">${cuts ? `<b>${esc(!n ? t().none0 : n === 1 ? t().pickOne : t().pickHint(n))}</b>${n > 1 ? esc(mode === 'find' ? t().pickSub : mode === 'make' ? t().pickSubMake : t().pickSubAi) : ''}` : `<b>${esc(t().locating)}</b>`}</p>${n > 1 && mode === 'find' ? `<button type="button" data-a="selall">${esc(picked.size === n ? t().selNone : t().selAll)}</button>` : ''}</div>
      ${n ? `<div class="hlsc-cuts" role="group" aria-label="${esc(t().pickSub)}">${cuts.map((c, i) => `<button type="button" class="hlsc-cut" data-a="pick" data-i="${i}" aria-pressed="${picked.has(i)}" aria-label="${esc(t().problemN(nameOf(i)))}"><img src="${c.img ||= cutOf(c.box, 420).toDataURL('image/jpeg', 0.75)}" alt="">${noHtml(i)}</button>`).join('')}</div>` : ''}</div>`;
  }
  const goText = () => { const k = chosen().length, n = cuts ? cuts.length : 0; return mode === 'make' ? t().goMake : mode !== 'find' ? t().goAi : n < 2 ? t().go : k ? t().goN(k) : t().goAll(n); };
  function pickView() {
    dark(); last = null; multi = null; crop = null;
    const left = root.querySelector('.hlsc-cuts')?.scrollLeft || 0, same = root.querySelector('.hlsc-stage.pick .hlsc-img');
    const foot = `${trayHtml()}${seg()}<button type="button" class="hlsc-big" data-a="go"${cuts && cuts.length ? '' : ' disabled'}>${esc(goText())}</button>`;
    if (same && same.photo === photo) root.querySelector('.hlsc-foot').innerHTML = foot;
    else {
      root.innerHTML = `<div class="hlsc-top">${closeBtn()}<button type="button" class="hlsc-hand" data-a="hand">${esc(t().byHand)}</button></div><div class="hlsc-stage pick"><img class="hlsc-img" alt=""></div><div class="hlsc-foot">${foot}</div>`;
      const img = root.querySelector('.hlsc-img'); img.photo = photo;
      img.src = photo.toDataURL('image/jpeg', 0.85); img.onload = drawCuts;
      watch(root.querySelector('.hlsc-stage'), drawCuts);
    }
    const row = root.querySelector('.hlsc-cuts'); if (row) row.scrollLeft = left;
    drawCuts(); requestAnimationFrame(drawCuts);
  }
  /* the outlines follow the picture whenever its room changes (a turned phone, a split screen, the bars) */
  let stageWatch = null;
  function watch(stage, draw) {
    if (stageWatch) stageWatch.disconnect();
    if (window.ResizeObserver) { stageWatch = new ResizeObserver(() => { if (stage.isConnected) draw(); }); stageWatch.observe(stage); }
    else addEventListener('resize', () => { if (stage.isConnected) draw(); });
  }
  /* the picture's rectangle on the stage (object-fit: contain) */
  function viewOf(stage) {
    const W = stage.clientWidth, H = stage.clientHeight, k = Math.min(W / photo.width, H / photo.height), pw = photo.width * k, ph = photo.height * k;
    return {px: (W - pw) / 2, py: (H - ph) / 2, pw, ph};
  }
  /* the photo dimmed but for the cut-outs, each with its number; measured at every draw (a size kept from before a layout
     change put every outline off its problem) */
  function drawCuts() {
    const stage = root.querySelector('.hlsc-stage.pick'); if (!stage || !photo) return;
    stage.querySelectorAll('.hlsc-pb,.hlsc-shade,.hlsc-pill').forEach(x => x.remove());
    if (!cuts) { stage.insertAdjacentHTML('beforeend', `<p class="hlsc-pill mid busy">${esc(t().locating)}</p>`); return; }
    if (!cuts.length) return;
    const v = viewOf(stage), W = stage.clientWidth, H = stage.clientHeight, r = c => ({x: v.px + c.box.x * v.pw, y: v.py + c.box.y * v.ph, w: c.box.w * v.pw, h: c.box.h * v.ph});
    const rects = (list, fill) => list.map(c => (q => `<rect x="${q.x}" y="${q.y}" width="${q.w}" height="${q.h}" rx="8" fill="${fill}"/>`)(r(c))).join('');
    /* once something is picked the others are half dimmed, so what will be searched stands out */
    const off = picked.size ? cuts.filter((c, i) => !picked.has(i)) : [], on = cuts.filter(c => !off.includes(c));
    stage.insertAdjacentHTML('beforeend', `<svg class="hlsc-shade" viewBox="0 0 ${W} ${H}" aria-hidden="true"><mask id="hlscCut" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="#fff"/>${rects(off, '#888')}${rects(on, '#000')}</mask><rect width="${W}" height="${H}" fill="rgba(0,0,0,.62)" mask="url(#hlscCut)"/></svg>`);
    /* the big ones first, so a small cut-out inside a larger one can still be tapped */
    cuts.map((c, i) => i).sort((a, b) => cuts[b].box.w * cuts[b].box.h - cuts[a].box.w * cuts[a].box.h).forEach(i => {
      const q = r(cuts[i]), b = document.createElement('button'); b.type = 'button'; b.className = 'hlsc-pb'; b.dataset.a = 'pick'; b.dataset.i = i; b.tabIndex = -1;
      b.setAttribute('aria-pressed', picked.has(i)); b.setAttribute('aria-label', t().problemN(nameOf(i)));
      Object.assign(b.style, {left: q.x + 'px', top: q.y + 'px', width: q.w + 'px', height: q.h + 'px'});
      b.innerHTML = noHtml(i); if (q.y < 14) b.firstChild.style.top = '4px';
      stage.append(b);
    });
  }
  function toggle(i) {
    if (!cuts || !cuts[i]) return;
    if (picked.has(i)) picked.delete(i);
    else { if (mode !== 'find' && picked.size >= 3) picked.delete([...picked][0]); picked.add(i); }
    pickView();
    root.querySelector(`.hlsc-cut[data-i="${i}"]`)?.scrollIntoView({block: 'nearest', inline: 'nearest'});
  }
  function viaImg(file) { return new Promise((ok, no) => { const u = URL.createObjectURL(file), im = new Image(); im.onload = () => { URL.revokeObjectURL(u); ok(im); }; im.onerror = () => { URL.revokeObjectURL(u); no(new Error('image')); }; im.src = u; }); }

  /* the text block around focusY: ink found against the local brightness (so shadows and paper colour do not count),
     rows with ink grouped into lines, lines into blocks wherever the gap is clearly wider than the usual line spacing
     (the space between two problems), and the block's columns trimmed to its ink. Returns the box as fractions. */
  function inkOf(canvas) {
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
    return {W, H, ink};
  }
  /* the whole page as blocks of print (the cut-outs without the reader): the page's columns first, then in each the
     lines grouped wherever the gap is clearly wider than the usual line spacing; a figure goes with the block above it,
     a lone line (a heading, a problem number) with the block under it. Reading order. */
  function blocks(canvas) {
    const {W, H, ink} = inkOf(canvas), out = [];
    /* a gutter: a strip near the middle with almost no ink beside two printed sides */
    const col = new Float32Array(W); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) col[x] += ink[y * W + x];
    const side = (a, b) => { let n = 0; for (let x = a; x < b; x++) n += col[x]; return n / Math.max(1, b - a); };
    let gut = 0; const strip = Math.round(W * 0.016);
    for (let x = Math.round(W * 0.36); x < W * 0.64; x++) if (side(x, x + strip) < 0.04 * Math.min(side(Math.round(W * 0.08), x), side(x + strip, Math.round(W * 0.92))) && (!gut || Math.abs(x - W / 2) < Math.abs(gut - W / 2))) gut = x + (strip >> 1);
    for (const [c0, c1] of gut ? [[Math.round(W * 0.02), gut], [gut, Math.round(W * 0.98)]] : [[Math.round(W * 0.03), Math.round(W * 0.97)]]) {
      const lines = [], on = Math.max(3, (c1 - c0) * 0.012);
      for (let y = 0; y < H; y++) {
        let n = 0; for (let x = c0; x < c1; x++) n += ink[y * W + x]; if (n < on) continue;
        const l = lines[lines.length - 1]; if (l && y - l.b <= 2) l.b = y; else lines.push({t: y, b: y});
      }
      const real = lines.filter(l => l.b - l.t >= 3); if (!real.length) continue;
      const mid = a => a.slice().sort((x, y) => x - y)[a.length >> 1], hs = real.map(l => l.b - l.t), small = hs.filter(v => v <= H * 0.04), lineH = mid(small.length ? small : hs);
      const gaps = real.slice(1).map((l, i) => l.t - real[i].b), split = Math.max(lineH * 1.1, (gaps.length ? mid(gaps) : lineH) * 1.6);
      let bl = [], cur = null;
      real.forEach((l, i) => {
        const fig = l.b - l.t > lineH * 2.5, near = cur && gaps[i - 1] <= split * (fig ? 2 : 1);
        if (near) { cur.b = l.b; cur.n += fig ? 3 : 1; } else bl.push(cur = {t: l.t, b: l.b, n: fig ? 0 : 1});
      });
      bl = bl.reduceRight((a, b) => { if (a.length && b.n === 1 && a[0].t - b.b < lineH * 4) { a[0].t = b.t; a[0].n += 1; } else a.unshift(b); return a; }, []);
      for (const b of bl) {
        if (b.n < 2) continue;
        let l = c1, r = c0; for (let x = c0; x < c1; x++) { let n = 0; for (let y = b.t; y <= b.b; y++) n += ink[y * W + x]; if (n > 1) { if (x < l) l = x; if (x > r) r = x; } }
        const x0 = Math.max(0, l - 8) / W, x1 = Math.min(W, r + 8) / W, y0 = Math.max(0, b.t - 6) / H, y1 = Math.min(H, b.b + 6) / H;
        if (x1 - x0 > 0.12 && y1 - y0 > 0.02) out.push({x: x0, y: y0, w: x1 - x0, h: y1 - y0});
      }
    }
    return out.slice(0, 12);
  }
  function autoCrop(canvas, focusY) {
    const {W, H, ink} = inkOf(canvas);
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

  /* 직접 자르기: a box fitted by hand, added to the cut-outs */
  function cropView() {
    dark(); if (!crop) { try { crop = autoCrop(photo, 0.45); } catch (e) {} }
    root.innerHTML = `<div class="hlsc-top"><button type="button" class="hlsc-ic" data-a="cuts" aria-label="${esc(t().back)}">${I.back}</button><span></span></div><div class="hlsc-stage"><img class="hlsc-img" alt=""><div class="hlsc-crop" aria-label="${esc(t().cropHelp)}"><i></i><i></i><i></i><i></i><b data-h="nw"></b><b data-h="ne"></b><b data-h="sw"></b><b data-h="se"></b><p class="hlsc-pill">${esc(t().cropHelp)}</p></div></div>
      <button type="button" class="hlsc-big" data-a="addcut">${esc(t().addCut)}</button>`;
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
    img.onload = place; requestAnimationFrame(place);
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
      Object.assign(crop, {x, y, w, h}); place();
    });
    const end = () => { drag = null; box.classList.remove('drag'); };
    box.addEventListener('pointerup', end); box.addEventListener('pointercancel', end);
    watch(stage, () => { if (!drag) place(); });
  }
  /* a cut-out as a picture (side: at most so many pixels wide, for the tray) */
  function cutOf(box, side) {
    const sx = Math.round(box.x * photo.width), sy = Math.round(box.y * photo.height), sw = Math.max(1, Math.round(box.w * photo.width)), sh = Math.max(1, Math.round(box.h * photo.height));
    const k = side ? Math.min(1, side / sw) : 1, h = side ? Math.min(sh, sw * 0.7) : sh, c = document.createElement('canvas'); c.width = Math.max(1, Math.round(sw * k)); c.height = Math.max(1, Math.round(h * k));
    const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(photo, sx, sy, sw, h, 0, 0, c.width, c.height); return c;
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
      /* the bank is sure by the book's number and the telling words, however its own wording differs (problem-bank.js) */
      x.sure = x.number_match === true;
      if (agrees || x.sure) x.sim = Math.max(x.sim, 86);
    }
    return items.filter(x => x.sim >= least).sort((a, b) => !!b.page_match - !!a.page_match || !!b.sure - !!a.sure || b.sim - a.sim || (b.score || 0) - (a.score || 0));
  };
  /* the last look (community /scan/match): when the text alone does not settle it (nothing reads as the same problem, or
     two do), a small model holds the photo against the best five. It names the same problem even when a translation words
     it otherwise, and keeps the ones that practise the same idea as 비슷한 문제. No answer in 6 s: the text's order stays.
     The photo goes along only when the text says little by itself; without it the answer comes in about a second. */
  const settled = items => items.length > 0 && items[0].sim >= 86 && (items[0].sure || !(items[1] && items[1].sim >= 80 && items[1].sim > items[0].sim - 6 && !(items[0].page_match || items[0].label_match)));
  async function lastLook(data, text, items, extra) {
    const five = [...items, ...raw(data).filter(x => !items.includes(x))].slice(0, 5);
    if (!five.length || settled(items) || !token() || typeof cmApi !== 'function') return items;
    const id = text.replace(/\s/g, '').length >= 60 ? 0 : await Promise.race([Promise.resolve(extra.sample), sleep(1500)]).catch(() => null);
    const r = await Promise.race([cmApi('POST', '/scan/match', {sample: Number(id) || 0, text: text.slice(0, 2000), label: String(extra.label || ''), context: page && page.setup || '', figure: extra.figure || '',
      candidates: five.map(x => ({id: x.id, title: [x.source_title, x.original_number].filter(Boolean).join(' · ').slice(0, 160), text: String(x.snippet || '').slice(0, 900)}))}).catch(() => null), sleep(6000)]);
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
  const simText = x => x.sure ? esc(t().byNo) : x.looked && x.sim < MIN_WHOLE ? '' : `${esc(t().sim)} ${x.sim}%`;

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
    root.innerHTML = `<div class="hlsc-top hlsc-wtop">${closeBtn()}<span></span></div><div class="hlsc-wt">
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
      f.set('meta', JSON.stringify({crop: {x: 0, y: 0, w: 1, h: 1}, lang: siteLang()}));
      const r = await cmApi('POST', '/scan/samples', f); return r && r.id || null;
    } catch (e) { return null; }
  }
  const noteSample = (idP, data) => Promise.resolve(idP).then(id => id && cmApi('PATCH', `/scan/samples/${id}`, data)).catch(() => {});

  /* a long problem is found by its page's heading; its number alone (2) would point at every problem 2 of the bank */
  const labelOf = c => c.whole ? '' : c.label || '';
  /* the shortest time the waiting screen stays: only where it carries an ad */
  const least = () => root.querySelector('.hlsc-ad .adfit-banner') ? WAIT_MIN : 0;
  async function find(cut) {
    const canvas = cutOf(cut.box), blob = await toBlob(canvas); if (!blob) return;
    const job = busy = {}, started = Date.now();
    waitView(); progress(12, t().reading);
    await readAll([cut]); if (job !== busy) return;
    let creep = setInterval(() => { const b = root.querySelector('.hlsc-prog i'); if (!b) return; const w = parseFloat(b.style.width) || 0; if (w < 82) b.style.width = (w + (82 - w) * 0.06) + '%'; }, 400);
    let data = null, text = '', err = '';
    if (!token()) err = 'login';
    const sample = err ? null : saveSample(), known = cut.text;
    const srv = err ? {} : known ? await seek(cut) : locLimited ? {err: 'limit'} : await serverRead(blob);
    if (job !== busy) return clearInterval(creep);
    if (srv.data) { data = srv.data; text = String(data.recognized_text || ''); if (!text.replace(/\s/g, '')) err = 'unread'; }
    else if (!err) err = srv.err === 'limit' ? 'limit' : 'fail';
    let items = matches(data, text);
    if (data && !err) items = await lastLook(data, text, items, {sample, label: cut.label, figure: known && cut.figure});
    if (job !== busy) return clearInterval(creep);
    const wait = least() - (Date.now() - started); progress(100); if (wait > 0) await sleep(wait);
    clearInterval(creep);
    if (job !== busy || root.hidden) return;
    if (sample) noteSample(sample, {...(known ? {} : {ocr_text: text, ocr_model: 'gemini'}), ...(cut.label ? {label: cut.label} : {}), results: items.map(x => ({id: x.id, sim: x.sim / 100}))});
    last = {canvas, blob, text, items, err, sample, label: cut.label, figure: cut.figure, tab: 'find', img: canvas.toDataURL('image/jpeg', 0.8)};
    resultView();
  }

  /* 4b. several cut-outs at once: each searched by its text (one cut by hand or on the phone is read first); one list
     with a section per problem (its cut-out, its best matches); 자세히 opens that problem's full result */
  async function findMany(list) {
    if (!token()) { find(list[0]); return; }
    const job = busy = {}, started = Date.now();
    waitView(); progress(20, t().searching);
    await readAll(list); if (job !== busy) return;
    const sample = saveSample();
    let done = 0;
    /* two at a time: eight searches at once were more than the bank's server answered */
    const res = []; let next = 0, spent = locLimited;
    await Promise.all([0, 1].map(async () => {
      while (next < list.length) {
        const i = next++, c = list[i]; let r;
        if (c.text) r = await seek(c);
        else if (spent) r = {err: 'limit'};
        else { const b = await toBlob(cutOf(c.box)); r = b ? await serverRead(b) : {err: 'fail'}; if (r.err === 'limit') spent = true; }
        /* and the same last look as for one problem, when the text does not settle it */
        const text = c.text || String(r.data && r.data.recognized_text || '');
        r = {...r, text, items: r.data ? matches(r.data, text) : []};
        if (r.data && text) r.items = await lastLook(r.data, text, r.items, {sample, label: c.label, figure: c.figure});
        res[i] = r; done++; progress(20 + 70 * done / list.length);
      }
    }));
    const wait = least() - (Date.now() - started); progress(100); if (wait > 0) await sleep(wait);
    if (job !== busy || root.hidden) return;
    multi = list.map((c, i) => {
      const canvas = cutOf(c.box), {text, items} = res[i];
      return {canvas, text, label: c.label || String(cuts.indexOf(c) + 1), items, err: res[i].err || (text ? '' : 'unread'), sample, tab: 'find', img: canvas.toDataURL('image/jpeg', 0.8)};
    });
    noteSample(sample, {results: multi.flatMap(m => m.items.slice(0, 3)).map(x => ({id: x.id, sim: x.sim / 100}))});
    multiView();
  }
  /* back (to the cut-outs, or from one problem to the list), a new photo, close */
  const headHtml = (act, label) => `<div class="hlsc-head"><button type="button" class="hlsc-ic" data-a="${act}" aria-label="${esc(label)}">${I.back}</button><span class="grow"></span><button type="button" class="hlsc-ic" data-a="again" aria-label="${esc(t().retake)}">${I.cam}</button>${closeBtn()}</div>`;
  const srcHtml = x => `<div class="src">${esc([String(x.source_title || '').slice(0, 80), x.original_number || x.locator || ''].filter(Boolean).join(' · '))}</div>`;
  /* the school whose exam the problem comes from, as books of qualifying-exam problems print it: "(Princeton)",
     "(Stony Brook)", "(UC, Berkeley)" */
  const SCHOOLS = /^(?:Princeton|MIT|Columbia|Stony Brook|SUNY.*|Wisconsin.*|(?:UC,? ?)?Berkeley|Chicago|Buffalo|CUSPEA|CUS|CCT|Harvard|Yale|Stanford|Caltech|Cornell|Michigan.*|Maryland.*|Rutgers|Boston.*|Tennessee.*|Colorado.*|Texas.*|Moscow.*|Kyiv|Kiev|St\.? Petersburg|Leningrad.*|Cambridge|Oxford|Toronto|서울대.*|KAIST|카이스트|포스텍|POSTECH|연세대.*|고려대.*)$/i;
  function schoolOf(text) {
    for (const m of String(text || '').matchAll(/\(([^()$\n]{2,60})\)/g)) { const v = m[1].trim(); if ((/^UC,/i.test(v) ? [v] : v.split(/\s*[,;]\s*/)).every(x => SCHOOLS.test(x))) return v; }
    return '';
  }
  const schoolHtml = text => { const v = schoolOf(text); return v ? ` <span class="hlsc-sch">· <span>${esc(v)}</span> <span>${esc(t().from)}</span></span>` : ''; };
  function multiView() {
    root.classList.add('light'); last = null;
    const secs = multi.map((m, i) => `<section class="hlsc-mp"><div class="hlsc-mph"><b>${esc(t().problemN(m.label))}${schoolHtml(m.text)}</b><button type="button" class="hlsc-link" data-a="one" data-i="${i}">${esc(t().more)}<i> ›</i></button></div>
      <button type="button" class="hlsc-shotimg" data-a="one" data-i="${i}"><img src="${m.img}" alt=""></button>
      ${m.items.length ? m.items.slice(0, 2).map(x => `<a class="hlsc-card hlsc-item" href="#/learn/physics/search?${esc(new URLSearchParams({q: m.text.replace(/\s+/g, ' ').trim().slice(0, 180), open: x.id}))}" data-a="leave" data-id="${esc(x.id)}"><div class="txt">${esc(plain(x.snippet).slice(0, 300))}</div>${srcHtml(x)}
        <div class="meta"><b>${esc(isSame(x) ? t().same : t().similar)}</b><span>${simText(x)}</span><span class="go">${esc(t().open)}<i> ›</i></span></div></a>`).join('') : `<p class="hlsc-n">${esc(m.err === 'limit' ? t().limit : m.err === 'unread' ? t().unreadSrv : m.err ? t().fail : t().noneShort)}</p>`}</section>`).join('');
    root.innerHTML = `${headHtml('cuts', t().back)}
      <div class="hlsc-res"><p class="hlsc-n">${esc(t().allHead(multi.length))}</p>${secs}<button type="button" class="hlsc-btn pri hlsc-toai" data-a="make">${esc(t().goMake)}</button></div>`;
    if (typeof archiveMath === 'function') try { archiveMath(root.querySelector('.hlsc-res')); } catch (e) {}
  }

  /* 5. the results: the cut-out problem on top, 풀이 검색 and AI 해설 tabs, the question card and the matches */
  function resultView() {
    root.classList.add('light');
    const L = last, q = L.text.replace(/\s+/g, ' ').trim().slice(0, 180);
    const link = id => `#/learn/physics/search?${new URLSearchParams({q, open: id})}`;
    const askCard = `<div class="hlsc-card hlsc-ask"><p>${esc(t().askQ)}<b>${esc(t().askQ2)}</b></p><button type="button" class="hlsc-btn pri" data-a="ask">${esc(t().askBtn)}</button><small>${I.badge}${esc(t().askBadge)}</small></div>`;
    const found = L.items.map(x => `<a class="hlsc-card hlsc-item" href="${esc(link(x.id))}" data-a="leave" data-id="${esc(x.id)}"><div class="txt">${esc(plain(x.snippet).slice(0, 600))}</div>
      ${srcHtml(x)}
      <div class="meta"><b>${esc(isSame(x) ? t().same : t().similar)}</b>${simText(x) ? `<span class="bar"></span><span>${simText(x)}</span>` : ''}<span class="go">${esc(t().open)}<i> ›</i></span></div></a>`).join('');
    const msg = L.err === 'limit' ? t().limit : L.err === 'unread' ? t().unreadSrv : L.err === 'login' ? t().loginFind : L.err ? t().fail : '';
    const body = L.tab === 'ai'
      ? `<div class="hlsc-card hlsc-ai"><img src="logo/brand/haslalab-mark.png" alt=""><b>${esc(t().aiHead)}</b><p>${esc(t().aiText)}</p><button type="button" class="hlsc-btn pri" data-a="ai">${esc(t().aiBtn)}</button></div>`
      : `${msg ? `<p class="hlsc-msg">${esc(msg)}</p>${L.err === 'login' ? `<a class="hlsc-btn pri" href="#/login" data-a="leave" style="display:grid;place-items:center;text-decoration:none;margin:0 0 14px">${esc(t().loginBtn)}</a>` : ''}` : `<p class="hlsc-n">${esc(L.items.length ? t().count(L.items.length) : t().none)}</p>${L.items.length ? '' : `<button type="button" class="hlsc-btn pri hlsc-toai" data-tab="ai">${esc(t().toAi)}</button>`}`}${found}${L.err ? '' : `<button type="button" class="hlsc-btn hlsc-toai" data-a="make">${esc(t().goMake)}</button>`}${askCard}${L.sample && !L.err ? feedbackBar(L) : ''}`;
    root.innerHTML = `${multi ? headHtml('list', t().allHead(multi.length)) : headHtml('cuts', t().back)}
      <div class="hlsc-res"><button type="button" class="hlsc-shotimg" data-a="expand" aria-label="${esc(t().expand)}"><img src="${L.img}" alt=""><i>${I.exp}</i></button>
      <div class="hlsc-tabs" role="tablist"><button type="button" role="tab" data-tab="find" aria-selected="${L.tab === 'find'}">${esc(t().tabFind)}</button><button type="button" role="tab" data-tab="ai" aria-selected="${L.tab === 'ai'}">${esc(t().tabAi)}</button></div>
      ${body}</div>`;
    const res = root.querySelector('.hlsc-res');
    if (L.items.length && typeof archiveMath === 'function') try { archiveMath(res); } catch (e) {}
  }

  /* 5b. 비슷한 문제 만들기: new problems from the picked ones, by the workshop's variant maker (/learn/variants: it writes them,
     then solves each a second time without seeing the answer; three runs a day free, one run per problem here) */
  const MODES = [['numbers', 'mNumbers'], ['context', 'mContext'], ['new', 'mNew']], LEVELS = [['easier', 'easier'], ['same', 'same0'], ['harder', 'harder']];
  let how = {mode: 'numbers', level: 'same', n: 1};
  function makeSheet(list) {
    if (list) made = {list, res: []};
    if (!made || !made.list.length) return;
    root.querySelector('.hlsc-sheetbg')?.remove();
    const bg = document.createElement('div'); bg.className = 'hlsc-sheetbg'; bg.dataset.a = 'unsheet';
    bg.innerHTML = !token() ? `<div class="hlsc-sheet" role="dialog" aria-label="${esc(t().goMake)}"><h2>${esc(t().goMake)}</h2><p class="hlsc-msg" style="margin:8px 0 16px">${esc(t().makeLogin)}</p><div class="row"><a class="hlsc-btn pri" href="#/login" data-a="leave" style="display:grid;place-items:center;text-decoration:none">${esc(t().loginBtn)}</a></div></div>`
      : `<div class="hlsc-sheet" role="dialog" aria-label="${esc(t().makeHow)}"><h2>${esc(t().makeHow)}</h2>
      <div class="hlsc-mods" role="group">${MODES.map(([v, k]) => `<button type="button" class="hlsc-opt" data-how="mode" data-v="${v}" aria-pressed="${how.mode === v}"><span><b>${esc(t()[k])}</b><small>${esc(t()[k + 'Sub'])}</small></span></button>`).join('')}</div>
      <div class="hlsc-row" role="group">${LEVELS.map(([v, k]) => `<button type="button" class="hlsc-chip" data-how="level" data-v="${v}" aria-pressed="${how.level === v}">${esc(t()[k])}</button>`).join('')}</div>
      <div class="hlsc-row" role="group">${[1, 2, 3].map(n => `<button type="button" class="hlsc-chip" data-how="n" data-v="${n}" aria-pressed="${how.n === n}">${esc(t().perN(n))}</button>`).join('')}</div>
      <button type="button" class="hlsc-btn pri" style="width:100%" data-a="makego">${esc(t().makeGo)}</button><p class="hlsc-n" style="margin:12px 0 0;text-align:center">${esc(t().makeUses(made.list.length))}</p></div>`;
    root.append(bg);
  }
  /* the answer's number, by the site's own parser; null for a formula */
  const value = v => { const M = window.HL_MATH, m = /^\s*([-+]?\d[\d.,]*(?:\s*[eE][-+]?\d+)?(?:\s*[*×x]\s*10\s*\^\s*\(?[-+]?\d+\)?)?)\s*[A-Za-zΩμ°/^·\s0-9-]*$/.exec(v || ''); try { const a = M.parse(m ? m[1].replace(/,/g, '').replace(/[×x]/, '*') : v); if (M.vars(a).size) return null; const n = M.evaluate(a, {}); return Number.isFinite(n) ? n : null; } catch (e) { return null; } };
  function agreed(v) {
    if (!v.check || !window.HL_MATH) return false;
    const a = value(v.answer), c = value(v.check);
    if (a !== null || c !== null) return a !== null && c !== null && Math.abs(a - c) <= 0.03 * Math.max(Math.abs(a), Math.abs(c), 1e-300);
    try { return window.HL_MATH.check(v.check, window.HL_MATH.answerOf(v.answer), 0.03).ok; } catch (e) { return false; }
  }
  let mathP = null;
  const needMath = () => window.HL_MATH ? Promise.resolve() : mathP ||= new Promise(ok => { const x = document.createElement('script'); x.src = 'math-input.js'; x.onload = ok; x.onerror = () => { mathP = null; ok(); }; document.head.append(x); });
  async function makeRun() {
    const M = made, job = busy = {}, o = {...how}; if (!M) return;
    M.res = M.list.map(() => ({wait: true})); M.left = null; makeView();
    await Promise.all([readAll(M.list), needMath()]);
    let spent = false;
    await Promise.all(M.list.map(async (c, i) => {
      let r;
      try {
        let text = c.text;
        if (!text && c.box) { const b = await toBlob(cutOf(c.box)), s = b ? await serverRead(b) : {err: 'fail'}; text = c.text = String(s.data && s.data.recognized_text || ''); }
        if (!String(text || '').trim()) r = {err: 'unread'};
        else {
          const a = await cmApi('POST', '/learn/variants', {source: {q: (text + (c.figure ? `\n(Figure: ${c.figure})` : '')).slice(0, 4000)}, n: o.n, mode: o.mode, level: o.level, format: 'free', lang: siteLang()});
          r = {list: (a.variants || []).filter(v => v && v.q).map(v => ({...v, ok: agreed(v)}))}; if (!r.list.length) r = {err: 'fail'};
          if (Number.isFinite(a.left)) M.left = M.left === null ? a.left : Math.min(M.left, a.left);
        }
      } catch (e) { r = {err: e && e.code === 'variant_limit' ? 'limit' : 'fail'}; if (r.err === 'limit') spent = true; }
      M.res[i] = r; if (spent) M.left = 0;
      if (job === busy && made === M && !root.hidden) makeView();
    }));
  }
  function makeView() {
    root.classList.add('light');
    const M = made, top = root.querySelector('.hlsc-made') && root.querySelector('.hlsc-res')?.scrollTop || 0, openNow = new Set([...root.querySelectorAll('.hlsc-made details[open]')].map(d => d.dataset.k));
    const secs = M.list.map((c, i) => {
      const r = M.res[i] || {}, no = c.label || String(i + 1);
      return `<section class="hlsc-mp"><div class="hlsc-mph"><b>${esc(/^[\d.]+$/.test(no) ? t().madeOf(no) : t().problemN(no))}</b></div>${r.wait ? `<p class="hlsc-busy" role="status">${esc(t().making)}</p>` : r.err ? `<p class="hlsc-n">${esc(r.err === 'limit' ? t().makeLimit : r.err === 'unread' ? t().unreadSrv : t().makeFail)}</p>`
        : r.list.map((v, k) => `<div class="hlsc-card hlsc-made"><div class="q">${esc(v.q)}</div><details data-k="${i}-${k}"${openNow.has(i + '-' + k) ? ' open' : ''}><summary>${esc(t().showAns)}</summary><span class="chk${v.ok ? '' : ' no'}">${esc(v.ok ? t().checked : t().unchecked)}</span><div class="q"><b>${esc(t().answer)}</b>: ${esc(v.answer)}${v.unit ? ' ' + esc(v.unit) : ''}</div>${v.sol ? `<div class="q">${esc(v.sol)}</div>` : ''}</details></div>`).join('')}</section>`;
    }).join('');
    const over = M.res.every(r => !r.wait), some = M.res.some(r => r.list);
    root.innerHTML = `${headHtml(M.from || 'cuts', t().back)}<div class="hlsc-res" style="padding-top:12px">${secs}${over && M.left !== null ? `<p class="hlsc-n">${esc(t().makeLeft(M.left))}</p>` : ''}${over ? `<div class="hlsc-acts">${some ? `<button type="button" class="hlsc-btn" data-a="makecopy">${esc(t().copy)}</button>` : ''}${M.left === 0 ? '' : `<button type="button" class="hlsc-btn pri" data-a="makeagain">${esc(t().makeMore)}</button>`}</div>` : ''}</div>`;
    const res = root.querySelector('.hlsc-res'); if (some && typeof archiveMath === 'function') try { archiveMath(res); } catch (e) {}
    res.scrollTop = top;
  }
  const madeText = () => made.list.flatMap((c, i) => (made.res[i].list || []).map(v => `${v.q}\n\n${t().answer}: ${v.answer}${v.unit ? ' ' + v.unit : ''}\n${v.sol || ''}`.trim())).join('\n\n---\n\n');

  /* did the search find it: 네 / 아니요 under the results (kept with the photo, so the bank's matching can be
     measured), and 저장 keeps the problem in 내 사진 검색 › 저장한 문제 (오답노트) */
  function feedbackBar(L) {
    const fb = L.feedback;
    return `<div class="hlsc-fb" role="group" aria-label="${esc(t().fbQ)}"><span>${esc(fb ? t().fbThanks : t().fbQ)}</span>
      <button type="button" class="hlsc-chip" data-a="fb" data-v="right" aria-pressed="${fb === 'right'}">${esc(t().fbYes)}</button>
      <button type="button" class="hlsc-chip" data-a="fb" data-v="wrong" aria-pressed="${fb === 'wrong'}">${esc(t().fbNo)}</button>
      <button type="button" class="hlsc-chip hlsc-save" data-a="save" aria-pressed="${!!L.saved}">${esc(L.saved ? t().saved : t().save)}</button>${L.saved ? `<a class="hlsc-notes" href="#/scan/saved" data-a="leave">${esc(t().notes)}<i> ›</i></a>` : ''}</div>`;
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
    const list = blob ? [blob] : chosen().length ? await Promise.all(chosen().slice(0, 3).map(i => toBlob(cutOf(cuts[i].box)))) : [await toBlob(photo)];
    const files = list.filter(Boolean).map((b, i) => new File([b], `problem-${i + 1}.jpg`, {type: 'image/jpeg'})); if (!files.length) return;
    close();
    dispatchEvent(new CustomEvent('hl-ai-open', {detail: {text: files.length > 1 ? t().aiAskMany : t().aiAsk, files}}));
  }

  async function onClick(e) {
    const m = e.target.closest('[data-m]');
    if (m) { mode = m.dataset.m; if (mode !== 'find') picked = new Set(chosen().slice(0, 3)); if (photo) { pickView(); ahead(); } else cameraView(); return; }
    const hw = e.target.closest('[data-how]');
    if (hw) { how[hw.dataset.how] = hw.dataset.how === 'n' ? +hw.dataset.v : hw.dataset.v; hw.parentNode.querySelectorAll('[data-how]').forEach(x => x.setAttribute('aria-pressed', x === hw)); return; }
    const tb = e.target.closest('[data-tab]'); if (tb && last) { last.tab = tb.dataset.tab; resultView(); return; }
    const a = e.target.closest('[data-a]'); if (!a) return;
    const act = a.dataset.a;
    if (act === 'unsheet') { if (e.target === a || a.tagName === 'BUTTON') root.querySelector('.hlsc-sheetbg')?.remove(); return; }
    if (act === 'close') close();
    else if (act === 'make') { const from = last ? (multi ? 'list1' : 'one0') : 'list'; makeSheet(last ? [{text: last.text, label: last.label || '', figure: last.figure}] : (multi || []).filter(m => m.text).slice(0, 3)); if (made) made.from = from; if (last) made.back = last; }
    else if (act === 'makego') makeRun();
    else if (act === 'makeagain') makeSheet();
    else if (act === 'makecopy') { try { await navigator.clipboard.writeText(madeText()); a.textContent = t().copied; } catch (x) {} }
    else if (act === 'list1' || act === 'one0') { busy = null; last = made && made.back; if (last) resultView(); }
    else if (act === 'shoot') shoot();
    else if (act === 'capture') { capturing = true; stopCam(); root.querySelector('.hlsc-cap')?.click(); }
    else if (act === 'retake' || act === 'again') { last = null; multi = null; cuts = null; locJob = null; cameraView(); }
    else if (act === 'go') {
      if (mode === 'make') { const l = (chosen().length ? chosen() : (cuts || []).map((c, i) => i).slice(0, 3)).map(i => cuts[i]); makeSheet(l); return; }
      if (mode !== 'find') { explain(); return; }
      const list = (chosen().length ? chosen() : (cuts || []).map((c, i) => i)).map(i => cuts[i]).slice(0, 12);
      if (list.length === 1) find(list[0]); else if (list.length) findMany(list);
    }
    else if (act === 'pick') toggle(+a.dataset.i);
    else if (act === 'selall') { picked = picked.size === cuts.length ? new Set() : new Set(cuts.map((c, i) => i)); pickView(); }
    else if (act === 'hand') { crop = null; cropView(); }
    else if (act === 'cuts') { busy = null; if (photo) pickView(); else cameraView(); }
    else if (act === 'addcut') {
      const c = {box: {x: crop.x, y: crop.y, w: crop.w, h: crop.h}, hand: true};
      /* a single problem picked by itself gives way to the part cut by hand */
      if (cuts) { const keep = cuts.length === 1 ? [] : chosen(); cuts.push(c); picked = new Set([...(mode === 'explain' ? keep.slice(0, 2) : keep), cuts.length - 1]); } else hands.push(c);
      pickView();
    }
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
    build(); mode = m === 'explain' || m === 'make' ? m : 'find'; last = null;
    root.hidden = false; document.documentElement.classList.add('hlsc-on');
    /* the back button closes the camera first */
    if (!pushed) { try { history.pushState({hlScan: 1}, ''); pushed = true; } catch (e) {} }
    cameraView();
  }
  function close(leaving) {
    if (!root || root.hidden) return;
    stopCam(); busy = null; root.hidden = true; root.innerHTML = ''; photo = null; crop = null; cuts = null; picked = new Set(); hands = []; multi = null; made = null; locJob = null; sampleP = null; readingP = null; shotJob = null; root.classList.remove('light');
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
  window.HL_SCAN = {open, close, isOpen: () => !!root && !root.hidden, autoCrop, blocks, similarity};
})();
