/* HaslaLab accounts, monthly problems, grading and rankings (front end).
   The account is the community account (same server, same sign-in token).  Routes:
     #/login  #/signup  #/me          sign in, sign up, my record
     #/monthly[/<YYYY-MM>]            monthly problems (old #/weekly links still work)
     #/monthly/p/<id>                 one problem: type the answer or photograph it (OCR), get it graded
     #/rank[/<month|all>]             rankings
     #/monthly/admin                  admins: add problems, grade what waits; exam tokens and marking schemes
     #/lab  #/lab/<id>                exam mode (sim/exam.html): my tokens and exams, one exam's marks and pages
   Uses cmApi, cmTok, cm, esc, lang and CMT from index.html. */
"use strict";
const AT = {
  ko: {nav: "월별 문제", login: "로그인", signup: "회원가입", me: "내 기록", logout: "로그아웃",
       weekH: "월별 문제", weekSub: "월별로 문제를 모아 풉니다. 마감 전에 제출한 답은 해당 월 랭킹에 반영되고, 마감 후에는 풀이가 공개됩니다. 마감 시각은 한국 시각 기준입니다.",
       closesIn: "마감까지", deadline: "마감", closed: "마감", opens: "열림", short: "단답", essay: "서술", pts: "점", level: "난이도", users: "명 도전", solvers: "명 만점",
       best: "내 최고", pending: "채점 대기", ai_suspected: "AI 작성 의심 · 채점 보류", solve: "풀기", archive: "지난 월별 문제", rank: "랭킹", rankWeek: "월별", rankAll: "전체", rankH: "랭킹",
       rankSub: "월별 랭킹은 마감 전에 제출한 답의 문제별 최고 점수를 더합니다(같으면 먼저 닿은 사람이 앞). 전체 랭킹은 레이팅 순입니다.",
       monthlyRewardsH: "월별 랭킹 보상",
       ratingHelp: "레이팅 = 푼 문제 중 어려운 100문제의 난이도 점수 합 + 푼 문제 수 보너스. 단답은 정답, 서술형은 80% 이상이면 푼 문제로 칩니다. 지난 월별 문제도 풀면 레이팅에 들어갑니다.",
       rating: "레이팅", nextTier: "다음 티어까지", solvedN: "푼 문제",
       nick: "닉네임", total: "점수", solved: "푼 문제", tier: "티어", empty: "아직 기록이 없습니다.", top: "해당 월 상위",
       answer: "답", answerPh: "숫자만 쓰세요 (예: 1.79)", essayPh: "풀이를 쓰세요. 수식은 $...$ 안에 LaTeX로 쓰거나 그냥 글로 써도 됩니다.",
       photo: "답안 사진 올리기", photoHint: "종이에 쓴 풀이를 찍어 올리면 글자로 읽어 줍니다(OCR). 읽은 글을 꼭 확인하고 고친 뒤 제출하세요.",
       mathMode: "수식이 많은 답안 (수식을 LaTeX로 읽기)", reading: "사진을 읽는 중…", readDone: "사진을 읽었습니다. 아래 글이 답안과 같은지 확인하고 고친 뒤 제출하세요.",
       scanPreparing: "사진의 기울기와 그림자를 보정하는 중…", scanCheck: "글씨와 수식이 잘리지 않았는지 확인한 뒤 읽기를 누르세요.",
       scanOriginal: "촬영 원본", scanClean: "보정 사진", scanRead: "이 사진으로 읽기", scanRetake: "다른 사진", scanCancel: "취소",
       scanFailed: "사진 보정에 실패했습니다. 촬영 원본을 확인하거나 다른 사진을 골라주세요.", scanUnavailable: "이 브라우저에서는 사진을 보정할 수 없습니다. 촬영 원본을 확인해 주세요.",
       scanWeak: "종이 모서리를 확실하게 찾지 못했습니다. 잘린 글씨가 있으면 촬영 원본을 선택하거나 다시 찍어주세요.",
       scanBlur: "사진이 흐립니다. 작은 수식과 첨자가 보이지 않으면 다시 찍어주세요.", scanSmall: "사진 해상도가 낮습니다. 작은 수식과 첨자가 보이도록 더 가까이 찍어주세요.",
       scanLong: "읽은 글이 답안 길이 제한을 넘었습니다. 아래 글을 확인하고 12,000자 이내로 정리한 뒤 제출하세요.",
       preview: "미리보기", submit: "제출하고 채점받기", grading: "채점 중… (서술형은 30초쯤 걸립니다)", loginToSubmit: "로그인하면 제출하고 채점받을 수 있습니다.",
       result: "채점 결과", score: "점수", criteria: "채점 항목", evidence: "근거", feedback: "첨삭", good: "잘한 점", fix: "고칠 점",
       met: "충족", partial: "부분", not_met: "미충족", uncertain: "불확실", right: "정답입니다", wrong: "오답입니다",
       pendingNote: "답안이 접수되어 채점을 기다리고 있습니다. 채점 결과는 여기와 랭킹에 반영됩니다.",
       errorNote: "채점 서버가 응답하지 않았습니다. 답안은 저장되었고 관리자가 다시 채점합니다.",
       evidenceIssue: "답안에 없는 내용을 근거로 든 항목은 0점으로 처리했습니다.",
       mine: "내 제출", solution: "풀이", solutionLater: "풀이는 해당 월 문제의 마감 후 공개됩니다.", grader: "채점",
       viaOcr: "사진에서 읽음", practice: "연습(랭킹 제외)", noProblems: "해당 월 문제가 아직 없습니다.",
       oldServer: "월별 문제 서버가 아직 업데이트되지 않았습니다. 잠시 후 다시 와 주세요.", ocrOff: "사진 인식(OCR)이 아직 서버에 연결되지 않았습니다. 답을 직접 입력해 주세요.",
       myH: "내 기록", myRank: "전체 순위", myTotal: "총점", mySolved: "만점 문제", recent: "최근 제출", settings: "계정 설정(비밀번호 · 탈퇴)",
       admin: "관리", addP: "문제 추가 / 고치기", queue: "채점 대기열", save: "저장", saved: "저장했습니다", giveScore: "점수 주기", regrade: "AI로 다시 채점",
       oauthWith: {google: "Google로 계속하기", kakao: "카카오로 계속하기", naver: "네이버로 계속하기", github: "GitHub로 계속하기", discord: "Discord로 계속하기"}, oauthOr: "또는 아이디로", oauthForeign: "로그인을 시작한 창에서만 완료할 수 있어요. 다시 로그인해 주세요.", oauthOff: "관리자가 아직 연결하지 않았습니다",
       oauthNew: "가입했습니다. 닉네임은 계정 이름에서 가져왔으니, 원하면 아래에서 바꾸세요.", linked: "연결했습니다", linkH: "연결된 로그인", link: "연결하기", connected: "연결됨",
       nickH: "닉네임 바꾸기", change: "바꾸기", pwSet: "비밀번호 만들기 (아이디로도 로그인)", pwNew: "새 비밀번호 (8자 이상)", done: "바꿨습니다",
       tiers: {bronze: "브론즈", silver: "실버", gold: "골드", platinum: "플래티넘", diamond: "다이아몬드", ruby: "루비", master: "마스터", unrated: "Unrated"},
       err: {bad_answer: "답을 입력하세요.", bad_image: "JPEG, PNG, WebP 사진 한 장만 올릴 수 있습니다.", image_too_big: "사진이 너무 큽니다(8 MB까지).",
             ocr_empty: "사진에서 글씨를 찾지 못했습니다. 원본을 확인하거나 더 선명하게 다시 찍어주세요.",
             ocr_image_too_big: "글씨의 선명도를 유지하면서 사진 용량을 줄이지 못했습니다. 종이가 화면을 채우게 다시 찍어주세요.",
             ocr_off: "사진 인식(OCR)이 아직 서버에 연결되지 않았습니다.", ocr_failed: "사진을 읽지 못했습니다. 더 밝고 반듯하게 찍어 보세요.", rate_limited: "요청이 너무 많습니다. 내일 다시 시도해 주세요.",
             forbidden: "관리자만 할 수 있습니다.", recent_login_required: "보안을 위해 다시 로그인한 뒤 진행해 주세요.", account_suspended: "채점 AI에 지시를 넣은 답안이 확인되어 계정이 정지되었습니다.", bad_code: "로그인 링크가 만료되었습니다. 다시 시도해 주세요.", oauth_off: "이 로그인은 아직 연결되지 않았습니다.",
             oauth_failed: "외부 로그인에 실패했습니다. 다시 시도해 주세요.", signup_limit: "이 네트워크에서는 오늘 새 계정을 더 만들 수 없습니다(하루 2개). 이미 가입한 계정으로 로그인하거나 내일 다시 시도해 주세요.", oauth_cancelled: "로그인을 취소했습니다.", oauth_in_use: "그 계정은 이미 다른 HaslaLab 계정에 연결되어 있습니다.", bad_week: "월은 2026-11 형식으로 쓰세요.", bad_rubric: "채점 기준(JSON)을 확인하세요.", bad_kind: "유형을 고르세요."}},
  en: {nav: "Monthly", login: "Sign in", signup: "Sign up", me: "My record", logout: "Sign out",
       weekH: "Problems of the month", weekSub: "Problems are grouped by month. Answers submitted before the deadline count towards that month's rankings; solutions are published after the deadline. All deadlines use Korean time (KST).",
       closesIn: "Closes in", deadline: "Deadline", closed: "Closed", opens: "Opened", short: "Short answer", essay: "Written", pts: "pts", level: "Level", users: "tried", solvers: "full marks",
       best: "My best", pending: "Waiting", ai_suspected: "Suspected AI writing · not graded", solve: "Solve", archive: "Past monthly problems", rank: "Rankings", rankWeek: "Monthly", rankAll: "All time", rankH: "Rankings",
       rankSub: "The monthly ranking adds your best score on each problem submitted before its deadline (ties go to whoever got there first). All time ranks by rating.",
       monthlyRewardsH: "Monthly ranking rewards",
       ratingHelp: "Rating = the difficulty points of your 100 hardest solved problems plus a bonus for the number solved. A short answer counts when right, a written one at 80 % or more. Past monthly problems count too.",
       rating: "Rating", nextTier: "to the next tier", solvedN: "Solved",
       nick: "Name", total: "Score", solved: "Solved", tier: "Tier", empty: "No results yet.", top: "Top this month",
       answer: "Answer", answerPh: "A number only (e.g. 1.79)", essayPh: "Write your solution. Put formulas in $...$ as LaTeX, or just write them out.",
       photo: "Upload a photo of your answer", photoHint: "Photograph your written solution and it is read into text (OCR). Check and correct the text before you submit.",
       mathMode: "Answer with many formulas (read them as LaTeX)", reading: "Reading the photo…", readDone: "The photo has been read. Check that the text below matches your answer, correct it, then submit.",
       scanPreparing: "Straightening the photo and removing shadows…", scanCheck: "Check that no writing or formulas were cut off, then read this photo.",
       scanOriginal: "Original photo", scanClean: "Straightened photo", scanRead: "Read this photo", scanRetake: "Choose another", scanCancel: "Cancel",
       scanFailed: "The photo could not be straightened. Check the original photo or choose another.", scanUnavailable: "This browser cannot straighten photos. Check the original photo before reading it.",
       scanWeak: "The page corners were not found for certain. If any writing is cut off, use the original photo or take another.",
       scanBlur: "The photo is blurred. Take another if small formulas or subscripts are unclear.", scanSmall: "The photo has low resolution. Move closer so small formulas and subscripts are clear.",
       scanLong: "The recognized text exceeds the answer limit. Check the text below and shorten it to 12,000 characters before submitting.",
       preview: "Preview", submit: "Submit and grade", grading: "Grading… (a written answer takes about 30 s)", loginToSubmit: "Sign in to submit and be graded.",
       result: "Result", score: "Score", criteria: "Criteria", evidence: "Evidence", feedback: "Comments", good: "Good", fix: "To fix",
       met: "met", partial: "partly", not_met: "not met", uncertain: "unsure", right: "Correct", wrong: "Not correct",
       pendingNote: "Your answer has been accepted and is waiting to be graded. Its result will appear here and in the rankings.",
       errorNote: "The grading server did not answer. Your answer is saved and an admin will grade it.",
       evidenceIssue: "Criteria whose evidence was not in your answer were given 0.",
       mine: "My submissions", solution: "Solution", solutionLater: "The solution is published after this month's deadline.", grader: "Graded by",
       viaOcr: "read from a photo", practice: "practice (not ranked)", noProblems: "No problems for this month yet.",
       oldServer: "The monthly-problem server has not been updated yet. Please come back shortly.", ocrOff: "Photo reading (OCR) is not connected yet. Please type your answer.",
       myH: "My record", myRank: "Overall rank", myTotal: "Total", mySolved: "Full marks", recent: "Recent submissions", settings: "Account settings (password, delete)",
       admin: "Admin", addP: "Add / edit a problem", queue: "Grading queue", save: "Save", saved: "Saved", giveScore: "Give score", regrade: "Regrade with AI",
       oauthWith: {google: "Continue with Google", github: "Continue with GitHub", discord: "Continue with Discord", kakao: "Continue with Kakao", naver: "Continue with NAVER"}, oauthOr: "or with a username", oauthForeign: "A sign-in can only be completed in the window that started it. Please sign in again.", oauthOff: "not connected by the admin yet",
       oauthNew: "Welcome! Your nickname was taken from that account; change it below if you like.", linked: "Connected", linkH: "Sign-in methods", link: "Connect", connected: "connected",
       nickH: "Change nickname", change: "Change", pwSet: "Create a password (to sign in with your username too)", pwNew: "New password (8+ characters)", done: "Changed",
       tiers: {bronze: "Bronze", silver: "Silver", gold: "Gold", platinum: "Platinum", diamond: "Diamond", ruby: "Ruby", master: "Master", unrated: "Unrated"},
       err: {bad_answer: "Enter an answer.", bad_image: "Only one JPEG, PNG or WebP photo.", image_too_big: "The photo is too large (8 MB max).",
             ocr_empty: "No writing was found. Check the original or take a clearer photo.",
             ocr_image_too_big: "The photo could not be made smaller while keeping the writing clear. Take another with the page filling the frame.",
             ocr_off: "Photo reading (OCR) is not connected yet.", ocr_failed: "The photo could not be read. Try a brighter, straighter shot.", rate_limited: "Too many requests. Try again tomorrow.",
             forbidden: "Admins only.", recent_login_required: "For your security, please sign in again before continuing.", account_suspended: "This account is suspended: an answer tried to instruct the grading AI.", bad_code: "The sign-in link has expired. Please try again.", oauth_off: "That sign-in is not connected yet.",
             oauth_failed: "The outside sign-in failed. Please try again.", signup_limit: "No more new accounts can be made from this network today (two a day). Sign in with an account you already have, or try again tomorrow.", oauth_cancelled: "Sign-in was cancelled.", oauth_in_use: "That account is already connected to another HaslaLab account.", bad_week: "Write the month as 2026-11.", bad_rubric: "Check the rubric JSON.", bad_kind: "Choose a kind."}}};
/* tiers after solved.ac: level 1–30 is Bronze V … Ruby I, 31 Master, 0 unrated */
const TIER_KEYS = ["bronze", "silver", "gold", "platinum", "diamond", "ruby"];
const TIER_COL = {bronze: "#ad5600", silver: "#435f7a", gold: "#ec9a00", platinum: "#27e2a4", diamond: "#00b4fc", ruby: "#ff0062", master: "#b300e0", unrated: "#2d2d2d"};
const ROMAN = ["V", "IV", "III", "II", "I"];
function tierKey(lv) { return lv >= 31 ? "master" : lv >= 1 ? TIER_KEYS[Math.floor((lv - 1) / 5)] : "unrated"; }
function tierName(lv, short) {
  const k = tierKey(lv), T = arT();
  if (k === "master" || k === "unrated") return short ? (k === "master" ? "M" : "–") : T.tiers[k];
  const r = ROMAN[(lv - 1) % 5];
  return short ? k[0].toUpperCase() + (5 - (lv - 1) % 5) : T.tiers[k] + " " + r;
}
/* the little shield solved.ac draws, in the tier's colour, with the step number inside */
function tierIcon(lv, size) {
  const c = TIER_COL[tierKey(lv)], n = lv >= 1 && lv <= 30 ? 5 - (lv - 1) % 5 : lv >= 31 ? "M" : "?";
  return `<svg class="artico" width="${size || 18}" height="${(size || 18) * 1.15}" viewBox="0 0 20 23" aria-hidden="true"><path d="M10 .8 19 5.2v6.9c0 5-3.7 8.6-9 10.1C4.7 20.7 1 17.1 1 12.1V5.2z" fill="${c}"/>
    <path d="M10 2.6 17.3 6.2v5.9c0 4.1-3 7.1-7.3 8.4-4.3-1.3-7.3-4.3-7.3-8.4V6.2z" fill="#fff" opacity=".18"/><text x="10" y="15.4" text-anchor="middle" font-size="10" font-weight="800" fill="#fff" font-family="system-ui,sans-serif">${n}</text></svg>`;
}
const ar = {seq: 0, health: null};
const arT = () => AT[lang];
const AR_VISION_ERRORS={
  vision_provider_auth:["판독 제공자의 인증 설정에 문제가 있습니다. 운영자에게 문의해 주세요.","The reading provider rejected its authentication settings. Contact the site operator."],
  vision_provider_credits:["판독 제공자의 API 잔액이 부족합니다. 운영자에게 문의해 주세요.","The reading provider has insufficient API credit. Contact the site operator."],
  vision_provider_rate_limited:["판독 제공자의 요청 한도에 걸렸습니다. 잠시 후 다시 읽기를 요청해 주세요.","The reading provider reached its request limit. Request reading again later."],
  vision_model_unavailable:["선택한 판독 모델을 사용할 수 없습니다. 운영자에게 문의해 주세요.","The selected reading model is unavailable. Contact the site operator."],
  vision_request_rejected:["판독 제공자가 이미지 요청을 거절했습니다. 운영자가 파일 형식·크기와 연결 설정을 확인해야 합니다.","The reading provider rejected the image request. The operator must check file format, size and connection settings."],
  vision_provider_failed:["판독 제공자의 서버 오류로 처리하지 못했습니다. 잠시 후 다시 읽기를 요청해 주세요.","The reading provider returned a server error. Request reading again later."],
  vision_provider_timeout:["판독 응답 시간이 초과됐습니다. 잠시 후 다시 읽기를 요청해 주세요.","The reading request timed out. Request reading again later."],
  vision_response_empty:["판독 모델의 응답이 비어 있어 처리하지 못했습니다. 다시 읽기를 요청하거나 운영자에게 알려 주세요.","The reading model returned an empty response. Request reading again or contact the operator."],
  vision_response_truncated:["판독 모델의 응답이 중간에 끊겼습니다. 운영자에게 문의해 주세요.","The reading model response was cut off. Contact the site operator."],
  vision_response_blocked:["판독 모델이 응답을 제한했습니다. 운영자에게 문의해 주세요.","The reading model restricted its response. Contact the site operator."],
  vision_invalid_response:["판독 모델의 응답 형식을 해석하지 못했습니다. 운영자에게 문의해 주세요.","The reading model response could not be decoded. Contact the site operator."],
  vision_response_schema:["판독 응답의 필수 항목을 확인하지 못했습니다. 운영자에게 문의해 주세요.","Required fields were missing or invalid in the reading response. Contact the operator."],
  ocr_bad_response:["판독 응답의 필수 항목을 확인하지 못했습니다. 운영자에게 문의해 주세요.","Required fields were missing or invalid in the reading response. Contact the operator."],
  ocr_storage_limit:["사진과 읽은 원문의 합계 용량이 큽니다. 파일 용량을 줄여 다시 올려 주세요.","The photo and full recognized text exceed the storage limit. Reduce the file size and upload again."],
};
function arVisionError(code){return typeof code==="string"&&Object.hasOwn(AR_VISION_ERRORS,code)?AR_VISION_ERRORS[code][lang==="en"?1:0]:"";}
const arErr = (e) => arVisionError(e?.code)||({provider_required:lang==="en"?"Choose a grading provider.":"채점 제공자를 선택하세요.",provider_unavailable:lang==="en"?"This provider is unavailable. Choose an available option before starting.":"선택한 제공자를 사용할 수 없습니다. 시작 전에 사용 가능한 항목을 선택하세요.",provider_locked:lang==="en"?"The provider is fixed after reading or grading starts.":"판독·채점을 시작한 뒤에는 제공자를 바꿀 수 없습니다."})[e?.code] || (arT().err[e && e.code]) || cmErr(e);
/* the name in the tier's text colour (site-design.css: one ladder that reads in both themes); the shield keeps the tier's own colour */
function arTier(lv) { return `<span class="artier" data-tier="${tierKey(lv)}" style="--c:${TIER_COL[tierKey(lv)]}">${tierIcon(lv, 14)}${esc(tierName(lv))}</span>`; }
function arLevel(lv) { return `<span class="arlvl" title="${esc(tierName(lv))}">${tierIcon(lv, 15)}</span>`; }
function arLeft(sec) { if (sec <= 0) return arT().closed; const d = Math.floor(sec / 86400), h = Math.floor(sec % 86400 / 3600), m = Math.floor(sec % 3600 / 60);
  return lang === "ko" ? (d ? d + "일 " : "") + h + "시간 " + m + "분" : (d ? d + "d " : "") + h + "h " + m + "m"; }
const arIsMonth = value => /^\d{4}-(?:0[1-9]|1[0-2])$/.test(value || "");
const arIsPeriod = value => arIsMonth(value) || /^\d{4}-W\d{2}$/.test(value || "");
const arPeriodId = value => typeof value === "string" ? value : value?.period || value?.month || value?.week || "";
const arPeriodQuery = value => arIsPeriod(value) ? "&" + (arIsMonth(value) ? "month=" : "week=") + encodeURIComponent(value) : "";
/* text the page translator cannot reach (a textarea's placeholder), in the reader's language */
const arLx = s => lang === "en" && typeof LX === "function" ? LX(s) : s;
function arPeriodLabel(value) {
  const period = arPeriodId(value);
  if (!arIsMonth(period)) return period;
  const [year, month] = period.split("-").map(Number);
  /* another reader language (zh, ja, …) gets the month in its own words; the English page stays "November 2026" */
  const locale = lang === "en" && typeof uiLang === "string" && /^[a-z]{2}$/.test(uiLang) && uiLang !== "ko" ? uiLang : "en";
  return lang === "ko" ? `${year}년 ${month}월` : new Intl.DateTimeFormat(locale, {year: "numeric", month: "long", timeZone: "Asia/Seoul"}).format(new Date(Date.UTC(year, month - 1, 1)));
}
function arDate(s) { const D = new Date((s + 9 * 3600) * 1000); return (D.getUTCMonth() + 1) + "." + D.getUTCDate(); }
function arDeadline(s) {
  const D = new Date((s - 1 + 9 * 3600) * 1000), pad = n => String(n).padStart(2, "0");
  return `${D.getUTCFullYear()}.${pad(D.getUTCMonth() + 1)}.${pad(D.getUTCDate())} ${pad(D.getUTCHours())}:${pad(D.getUTCMinutes())} ${lang === "ko" ? "(한국 시각)" : "KST"}`;
}
/* text with $...$ formulas: escaped, line breaks kept; KaTeX renders it afterwards */
function arText(s) { return esc(s || "").replace(/\n/g, "<br>"); }
/* Published problems have a deliberately small, escaped format. Student answers keep arText.
   Only repository-owned weekly diagrams are permitted; HTML and remote image URLs stay text. */
function arPublishedText(s) {
  const prose = text => {
    const blocks = [], lines = [];
    const inline = text => esc(text).replace(/`([^`]+)`/g, '<code>$1</code>');
    const flush = () => { if (lines.length) blocks.push(`<p>${lines.splice(0).map(inline).join("<br>")}</p>`); };
    for (const line of text.replace(/\r\n?/g, "\n").split("\n")) {
      const heading = /^(#{2,3})\s+(.+)$/.exec(line);
      const figure = /^!\[([^\]\n]{1,300})\]\((weekly\/figures\/[a-z0-9][a-z0-9-]*\.svg)\)$/.exec(line);
      if (!line.trim()) { flush(); }
      else if (heading) { flush(); const level = heading[1].length; blocks.push(`<h${level}>${esc(heading[2])}</h${level}>`); }
      else if (figure) { flush(); const svg = typeof HL_MONTHLY_FIGURES !== "undefined" && HL_MONTHLY_FIGURES.render(figure[2]); blocks.push(`<figure class="arfigure">${svg || `<img src="${figure[2]}" alt="${esc(figure[1])}" loading="lazy" decoding="async">`}<figcaption>${esc(figure[1])}</figcaption></figure>`); }
      else lines.push(line);
    }
    flush(); return blocks.join("\n");
  };
  return String(s || "").split(/(\$\$[\s\S]*?\$\$)/).map(part => part.startsWith("$$") && part.endsWith("$$")
    ? `<div class="arformula">${esc(part)}</div>` : prose(part)).join("\n");
}
let arKatex = null;
function arMath(el) {
  if (!el) return;
  const go = () => { try { window.renderMathInElement(el, {delimiters: [{left: "$$", right: "$$", display: true}, {left: "$", right: "$", display: false}], throwOnError: false}); } catch (e) {} };
  if (window.renderMathInElement) return go();
  if (!arKatex) arKatex = new Promise((res) => {
    const base = "vendor/katex/",                                  /* KaTeX 0.16.9, MIT, kept in the site */ l = document.createElement("link"); l.rel = "stylesheet"; l.href = base + "katex.min.css"; document.head.append(l);
    const s1 = document.createElement("script"); s1.src = base + "katex.min.js"; s1.onload = () => { const s2 = document.createElement("script"); s2.src = base + "contrib/auto-render.min.js"; s2.onload = res; document.head.append(s2); }; document.head.append(s1);
  });
  arKatex.then(go);
}

/* ── the account chip in the header, on every page ── */
async function arChip() {
  let box = document.getElementById("acct");
  if (!box) { const l = document.querySelector("header .lang"); if (!l) return; box = document.createElement("div"); box.id = "acct"; box.className = "acct"; l.after(box); }
  await cmLoadMe();
  const T = arT();
  box.innerHTML = cm.me
    ? `<a href="#/me" class="acct-me" title="${esc(T.me)} · ${esc(cm.me.nickname)}" translate="no">${cmAv(cm.me.nickname, "s", cm.me.avatar)}<span>${esc(cm.me.nickname)}</span></a>`
    : `<a href="#/login" class="acct-in" data-ar="login">${T.login}</a>`;
  const a = box.querySelector("[data-ar=login]"); if (a) a.onclick = () => { try { sessionStorage.setItem("hlCmBack", location.hash); } catch (e) {} };
}

/* ads under the monthly problems and the ranking; none on the account, sign-in or exam pages */
const AR_AD_PAGES = new Set(["monthly", "weekly", "rank"]);
function viewArena(first) { return `<div class="shell cm ar"><div id="arRoot" data-r="${esc(first)}"><div class="cmnote">…</div></div></div>${AR_AD_PAGES.has(first) && typeof adFitBanner === "function" ? adFitBanner("primary") : ""}`; }
/* Cached HTML can load a newer lazy arena file while its inline helpers are still old. */
function arPageRead(path) {
  if(typeof cmPageRead==='function')return cmPageRead(path);
  const scope=cmIdentityScope();
  if(cm.meScope!==scope){cm.me=null;cm.meChecked=false;}cm.meScope=scope;
  const p=cmApi('GET',path).then(r=>{
    if(cmIdentityScope()!==scope)throw{code:'account_changed'};
    if(Object.prototype.hasOwnProperty.call(r,'user')){cm.me=r.user;cm.meChecked=true;}
    if(r.api_version)cm.v=r.api_version;
    return r;
  });
  const identity=p.then(r=>{
    if(Object.prototype.hasOwnProperty.call(r,'user'))return r.user;
    if(cmMeP===identity)cmMeP=null;
    return cmLoadMe();
  }).catch(()=>null).finally(()=>{if(cmMeP===identity)cmMeP=null;});
  cmMeP=identity;return p;
}
function arMeOverview() {
  if(typeof cmMeOverview==='function')return cmMeOverview();
  const scope=cmIdentityScope();
  if(ar.overviewP?.scope===scope)return ar.overviewP.promise;
  if(cm.meScope!==scope){cm.me=null;cm.meChecked=false;}cm.meScope=scope;
  const p=cmApi('GET','/me/overview').catch(async error=>{
    if(error.status!==404)throw error;
    if(cmIdentityScope()!==scope)throw{code:'account_changed'};
    const [identity,stats,ids,active,health]=await Promise.all([
      cmApi('GET','/me'),cmApi('GET','/me/stats'),cmApi('GET','/me/identities'),
      cmApi('GET','/lab/active').catch(e=>{if(e.status===404)return null;throw e;}),cmHealth()
    ]);
    return{user:identity.user,stats,identities:ids.identities,providers:ids.providers,has_password:ids.has_pw,active:active?.active,tokens:active?.tokens,health};
  }).then(r=>{
    if(cmIdentityScope()!==scope)throw{code:'account_changed'};
    cm.me=r.user;cm.meChecked=true;
    if(r.health){ar.health=r.health;cm.v=r.health.v||cm.v;cmHealthBase=cmBase();cmHealthUntil=Date.now()+600000;cmHealthP=Promise.resolve(r.health);}
    return r;
  }).finally(()=>{if(ar.overviewP?.promise===p)ar.overviewP=null;});
  ar.overviewP={scope,promise:p};
  const identity=p.then(r=>cmIdentityScope()===scope?r.user:null).catch(()=>null).finally(()=>{if(cmMeP===identity)cmMeP=null;});
  cmMeP=identity;return p;
}
async function arMount() {
  const root = document.getElementById("arRoot"); if (!root) return;
  ar.monthlyCaptureCleanup?.();ar.monthlyPhotoCleanup?.();ar.monthlyExperimentCleanup?.();
  const my = ++ar.seq,scope=cmIdentityScope(),currentLang=lang,routeAlive=()=>my === ar.seq && document.getElementById("arRoot") === root && lang===currentLang, alive = () => routeAlive() && cmIdentityScope()===scope;
  const parts = location.hash.replace(/^#\/?/, "").split("?")[0].split("/").filter(Boolean), [a, b, c] = parts;
  ar.poller?.dispose();ar.poller=null;let bootstrap=null,primary=null,version=0;
  const weekly=(a==='monthly'||a==='weekly')&&b!=='p'&&b!=='admin',problem=(a==='monthly'||a==='weekly')&&b==='p'&&/^\d+$/.test(c||'');
  if(weekly||problem||a==='rank'){
    const path=problem?'/problems/'+Number(c)+'?lang='+lang:weekly?(a==='weekly'?'/weekly':'/monthly')+'?lang='+lang+arPeriodQuery(b):'/rank?scope='+(b==='all'?'all':b==='week'?'week':'month')+arPeriodQuery(b);
    primary=arPageRead(path);primary.catch(()=>{});
  }
  try{if(a==='lab'&&!['model-test','server-guide','admin-stats'].includes(b)){
    const shop=!b?cmApi('GET','/pay/config').catch(()=>({})):null;
    const id=b&&/^\d+$/.test(b)?'&id='+encodeURIComponent(b):'';
    bootstrap=typeof cmLabBootstrap==='function'?await cmLabBootstrap(b?{id:+b,include:'health'}:{}):await cmApi('GET','/lab/bootstrap?include=health'+(!b?',sessions':'')+id);
    if(shop)bootstrap.shop=await shop;
    if(!alive())return;cm.me=bootstrap.user;cm.meChecked=true;ar.health=bootstrap.health||ar.health;
  }else if(a==='me'){
    /* signed out: no account request (it could only answer 401); the sign-in form, then back here */
    if(!cmTok()){try{sessionStorage.setItem('hlCmBack',b==='settings'?'#/me/settings':'#/me');}catch(_){}location.hash='#/login';return;}
    bootstrap=await arMeOverview();if(!alive())return;ar.health=bootstrap.health||ar.health;
  }else if(primary){
    const health=Promise.resolve(ar.health||cmHealth());health.then(h=>{if(alive())ar.health=h;},()=>{});
    primary=await primary;version=primary.api_version||0;
    if(!version){const [,h]=await Promise.all([cmLoadMe(),health]);ar.health=h;}
  }else{const [,h]=await Promise.all([cmLoadMe(),ar.health||cmHealth()]);ar.health=h;}}
  catch(e){if(routeAlive()&&e.code==='username_required'){await cmLoadMe();if(routeAlive()&&cm.me?.username_required)return arClaimUsername(root);}if(routeAlive()&&a==='me'&&e.status===401&&(!cmTok()||cmIdentityScope()===scope)){try{sessionStorage.setItem('hlCmBack',b==='settings'?'#/me/settings':'#/me');}catch(_){}location.hash='#/login';return;}if(alive())root.innerHTML=`<div class="cmnote">${esc(arErr(e))}</div>`;return;}
  if (!alive()) return;
  try {
    if (a === "login" || a === "signup") return arAuth(root, a);
    if (a === "oauth") return arOauthBack(root);
    if ((version || ar.health?.v || 0) < 4) { root.innerHTML = `<div class="cmnote">${arT().oldServer}</div>`; return; }
    if (a === "me") await (b === "settings" ? arSettings : arMe)(root, alive,bootstrap);
    else if (a === "rank") await arRank(root, alive, b,primary);
    else if ((a === "monthly" || a === "weekly") && b === "p" && c) await arProblem(root, alive, +c,primary);
    else if ((a === "monthly" || a === "weekly") && b === "admin") await arAdmin(root, alive);
    else if (a === "lab" && b === "model-test") await arModelTest(root, alive);
    else if (a === "lab" && b === "server-guide") await arServerGuide(root, alive);
    else if (a === "lab" && b === "admin-stats") await arAdminStats(root, alive);
    else if (a === "lab") await (b ? arLabOne(root, alive, +b,bootstrap?.session) : arLabList(root, alive,bootstrap));
    else await arWeekly(root, alive, b,primary);
  } catch (e) { if (alive()) root.innerHTML = `<div class="cmnote">${esc(arErr(e))}</div>`; }
}

/* ── sign in / up: the community forms, on the site's own pages ── */
function arAuth(root, which) {
  if(cm.me?.username_required)return arClaimUsername(root);
  if (cm.me) { cmBack(); return; }
  (which === "login" ? cmLogin : cmSignup)(root);
  for (const l of root.querySelectorAll("a[href='#/community/signup'],a[href='#/community/login']")) l.setAttribute("href", l.getAttribute("href").replace("/community", ""));
}
function arClaimUsername(root){
  if(typeof cmAccountUsername==='function'&&typeof window.HL_ACCOUNT_UI?.username==='function'){cmAccountUsername(root,()=>{if(location.hash==='#/me')arMount();else location.hash='#/me';});return;}
  const ko=lang==='ko';
  root.innerHTML=`<div class="cmauth"><div class="card"><h2>${ko?'아이디 생성':'Choose your username'}</h2><p class="lead">${ko?'외부 계정 인증을 마쳤습니다. 사용할 아이디를 만들어 회원가입을 완료하세요.':'Your external account is verified. Choose a username to complete sign-up.'}</p><form id="arClaimUsername"><label>${ko?'아이디':'Username'}<input name="username" autocomplete="username" required minlength="3" maxlength="20" pattern="[A-Za-z0-9_]{3,20}"><small>${ko?'영문·숫자·밑줄 3~20자. 한 번 정하면 변경할 수 없습니다.':'3–20 letters, numbers or underscores. This cannot be changed later.'}</small></label><p class="cmerr" role="status"></p><button class="cmbtn pri">${ko?'가입 완료':'Complete sign-up'}</button></form></div></div>`;
  const form=root.querySelector('form'),submit=form.querySelector('button'),error=form.querySelector('.cmerr');
  form.onsubmit=async event=>{event.preventDefault();if(submit.disabled||!form.reportValidity())return;submit.disabled=true;error.textContent='';try{const response=await cmApi('POST','/me/username',{username:form.username.value.trim()});cm.me=response.user;cm.meChecked=true;arChip();if(location.hash==='#/me')arMount();else location.hash='#/me';}catch(e){error.textContent=cmErr(e);submit.disabled=false;}};
}

/* ── sign in with Google plus Kakao and NAVER (readers in Korea, index.html hlIsKorea) or GitHub and Discord (everyone else) ── */
const OAUTH_BY_PLACE = {kr: ["google", "kakao", "naver"], world: ["google", "github", "discord"]};
const arProvs = () => OAUTH_BY_PLACE[(typeof hlIsKorea === "function" ? hlIsKorea() : lang !== "en") ? "kr" : "world"];
const OAUTH_ICON = {
  google: '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>',
  discord: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#fff" d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z"/></svg>',
  naver: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#fff" d="M16.273 12.845 7.376 0H0v24h7.726V11.156L16.624 24H24V0h-7.727v12.845z"/></svg>',
  github: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#fff" d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"/></svg>',
  kakao: '<svg viewBox="0 0 18 18" aria-hidden="true"><path fill="#000" d="M9 1.5C4.306 1.5.5 4.46.5 8.112c0 2.3 1.512 4.328 3.803 5.509l-.968 3.547c-.086.313.272.563.546.382l4.225-2.787c.294.028.592.042.894.042 4.694 0 8.5-2.96 8.5-6.693C17.5 4.46 13.694 1.5 9 1.5z"/></svg>'};
async function arHealth() { if (!ar.health || !ar.health.v) ar.health = await cmHealth(); return ar.health; }
/* the sign-in this window started: a random nonce kept in this tab's sessionStorage goes to the start and comes back
   with the one-time code; a code without it (a link someone else sent) is never redeemed here */
const AR_OAUTH_NONCE = "hlOauthNonce";
function arOauthNonce() {
  const b = crypto.getRandomValues(new Uint8Array(24));
  const n = btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  try { sessionStorage.setItem(AR_OAUTH_NONCE, n); } catch (e) { return ""; }
  return n;
}
function arOauthStart(p, ticket) {
  /* inside the phone app (app-bridge.js) the provider's page opens in the system browser instead */
  const app = typeof window !== "undefined" ? window.HL_APP : null;
  if (app && app.oauth) { app.oauth(p, ticket).catch((e) => cmToast(cmErr(e))); return; }
  try { if (!sessionStorage.getItem("hlCmBack")) sessionStorage.setItem("hlCmBack", "#/"); } catch (e) {}
  const n = arOauthNonce();
  location.href = cmBase() + "/api/oauth/" + p + "/start?return=" + encodeURIComponent(location.origin + location.pathname) + (ticket ? "&ticket=" + encodeURIComponent(ticket) : "") + (n ? "&nonce=" + encodeURIComponent(n) : "");
}
/* Settings → Learning: the language the site (and the app) reads in, kept with the account (index.html setLang) */
function arLangSetting(box) {
  if (!box) return;
  const L = (typeof window !== "undefined" && window.HL_I18N?.LANGS) || [{code: "ko", name: "한국어"}, {code: "en", name: "English"}];
  const cur = typeof uiLang === "string" ? uiLang : lang;
  box.innerHTML = `<h3>${lang === "en" ? "Language" : "사용 언어"}</h3><p class="set-help">${lang === "en" ? "The language of the site and the app on every device you sign in on." : "로그인한 모든 기기의 사이트와 앱에 같은 언어가 적용됩니다."}</p>
    <select id="setLangSel" aria-label="${lang === "en" ? "Language" : "사용 언어"}">${L.map((l) => `<option value="${l.code}"${l.code === cur ? " selected" : ""}>${esc(l.name)}</option>`).join("")}</select>`;
  box.querySelector("#setLangSel").onchange = (e) => { if (typeof setLang === "function") setLang(e.target.value); };
}
/* the three buttons at the top of the sign-in and sign-up cards */
async function arOauth(root) {
  const card = root.querySelector(".cmauth .card"), form = card && card.querySelector("form"); if (!form) return;
  const h = await arHealth(), on = h.oauth || [], T = arT();
  if (typeof hlKoreaCheck === "function") { await hlKoreaCheck(); if (!form.isConnected || card.querySelector(".oauth")) return; }
  const box = document.createElement("div"); box.className = "oauth";
  box.innerHTML = arProvs().map((p) => on.includes(p) ? `<a href="#" data-p="${p}" class="${p}">${OAUTH_ICON[p]}${T.oauthWith[p]}</a>`
    : `<span class="${p} off" title="${T.oauthOff}">${OAUTH_ICON[p]}${T.oauthWith[p]}</span>`).join("") + (arProvs().some((p) => on.includes(p)) ? "" : `<small>${T.oauthOff}</small>`);
  const or = document.createElement("div"); or.className = "oauth-or"; or.textContent = T.oauthOr;
  form.before(box, or);
  const wire = () => { for (const a of box.querySelectorAll("a[data-p]")) a.onclick = (e) => { e.preventDefault(); arOauthStart(a.dataset.p); }; };
  wire();
  /* the other place's buttons, one tap away: a browser's language does not always tell where its reader signs in */
  const rest = Object.keys(OAUTH_ICON).filter((p) => !arProvs().includes(p) && on.includes(p));
  if (rest.length) {
    const more = document.createElement("button"); more.type = "button"; more.className = "oauth-more"; more.textContent = lang === "en" ? "Other ways to sign in" : "다른 방법으로 로그인";
    more.onclick = () => { more.remove(); box.insertAdjacentHTML("beforeend", rest.map((p) => `<a href="#" data-p="${p}" class="${p}">${OAUTH_ICON[p]}${T.oauthWith[p]}</a>`).join("")); wire(); };
    box.append(more);
  }
}
/* back from the provider: trade the one-time code for a session */
async function arOauthBack(root) {
  const T = arT(), q = new URLSearchParams(location.hash.split("?")[1] || "");
  history.replaceState(null, "", location.pathname + location.search + "#/oauth");
  /* the provider's side of a failure (the step, its status and error code, e.g. token-401-invalid_client), shown small so it can be reported */
  const why = (q.get("d") || "").replace(/[^a-z0-9_-]/gi, "").slice(0, 60);
  let mine = null; try { mine = sessionStorage.getItem(AR_OAUTH_NONCE); } catch (e) {}
  if (q.get("e")) { try { sessionStorage.removeItem(AR_OAUTH_NONCE); } catch (e) {} }
  else if (q.get("c") && (!mine || q.get("n") !== mine)) {
    /* not the sign-in this window started: the current session stays as it is */
    root.innerHTML = `<div class="cmauth"><div class="card"><p class="cmerr" data-oauth-foreign>${esc(T.oauthForeign)}</p><a class="cmbtn pri" href="#/login">${T.login}</a></div></div>`; return;
  }
  if (q.get("e") || !q.get("c")) { root.innerHTML = `<div class="cmauth"><div class="card"><p class="cmerr">${esc(arErr({code: q.get("e") || "bad_code"}))}</p>${why ? `<p class="arnote" data-oauth-why>${lang === "en" ? "Error code" : "오류 코드"}: <code>${esc(why)}</code></p>` : ""}<a class="cmbtn pri" href="#/login">${T.login}</a></div></div>`; return; }
  try { sessionStorage.removeItem(AR_OAUTH_NONCE); } catch (e) {}
  try {
    const r = await cmApi("POST", "/oauth/redeem", {code: q.get("c")});
    cmTok(r.token); cm.me = r.user; cm.meChecked = true; arChip(); if (typeof cmLangSync === "function") cmLangSync(true);
    if(r.user?.username_required){location.hash='#/me';return;}
    if (q.get("linked")) { try { sessionStorage.removeItem("hlCmBack"); } catch (e) {} cmToast(T.linked); location.hash = "#/me"; return; }
    /* a new social account answers the two sign-up questions (country, daily goal) before going on */
    if (r.fresh) { try { sessionStorage.setItem("hlArNew", "1"); sessionStorage.removeItem("hlCmBack"); } catch (e) {} const on = () => { location.hash = "#/me"; };
      if (typeof cmLearnerStep === "function") cmLearner(true).then(v => v?.country ? on() : cmLearnerStep(root, on), () => cmLearnerStep(root, on)); else on(); return; }
    cmBack();
  } catch (e) { root.innerHTML = `<div class="cmauth"><div class="card"><p class="cmerr">${esc(arErr(e))}</p><a class="cmbtn pri" href="#/login">${T.login}</a></div></div>`; }
}

/* ── the month (legacy weekly links remain readable) ── */
function arProblemKindBadge(problem,period) {
  const monthly = /^\d{4}-\d{2}$/.test(arPeriodId(problem)||period||"") || !!problem.answerSheet;
  if (!monthly) return `<span class="arkind ${problem.kind}">${problem.kind === "short" ? arT().short : arT().essay}</span>`;
  const round = problem.round === "experiment" ? "experiment" : "theory";
  return `<span class="arkind essay ${round}" data-round="${round}">${round === "experiment" ? (lang === "ko" ? "실험" : "Experiment") : (lang === "ko" ? "이론" : "Theory")}</span>`;
}
/* the subject chip in the page's language; an unknown subject shows as the server sends it */
const AR_SUBJECTS = {physics: ["물리", "Physics"], astronomy: ["천문", "Astronomy"], chemistry: ["화학", "Chemistry"], biology: ["생명과학", "Biology"], earth: ["지구과학", "Earth science"], math: ["수학", "Mathematics"]};
function arSubject(s) { const k = AR_SUBJECTS[s]; return esc(k ? k[lang === "ko" ? 0 : 1] : s || ""); }
function arMonthlyRewardNotice(reward,period) {
  if(reward?.eligible===false||!/^\d{4}-\d{2}$/.test(period||"")||(period||"")<"2026-11")return"";
  const ko=lang==="ko",status=reward?.status,when=reward?.announcement_at?arDeadline(reward.announcement_at+1):"";
  const policy=ko?"월별 랭킹은 문제별 최고 점수를 합산합니다. 월말 마감 후 최종 결과 발표일에 1위 9개 · 2위 6개 · 3위 3개의 실전 토큰을 지급합니다. 전체 레이팅 랭킹은 보상 대상이 아닙니다.":"Monthly rankings add the highest score on each problem. After month-end close, 1st, 2nd and 3rd receive 9, 6 and 3 exam tokens when final results are published. All-time rating rankings are not eligible for rewards.";
  const state=status==="published"?(ko?"최종 결과 발표 · 토큰 지급 완료":"Final results published · tokens credited"):
    status==="awaiting_grading"?(ko?"남은 채점이 끝나면 최종 순위와 토큰 지급이 확정됩니다.":"Final standings and rewards will be confirmed when outstanding grading is complete."):
    when?(ko?`최종 결과 발표 예정: ${when}`:`Final results scheduled: ${when}`):"";
  return `<div class="cmnote armonthly-reward ar-monthly-rewards" role="note"><b>${arT().monthlyRewardsH}</b><p style="margin:6px 0 0">${policy}</p>${state?`<p class="arnote" style="margin:6px 0 0">${esc(state)}</p>`:""}</div>`;
}
async function arWeekly(root, alive, week,preloaded) {
  const T = arT(), q = arPeriodQuery(week);
  const j = preloaded||await cmApi("GET", "/monthly?lang=" + lang + q); if (!alive()) return;
  const period = arPeriodId(j), periods = j.months || j.weeks;
  const showArchive = periods?.length && (periods.length > 1 || periods.some(w => arPeriodId(w) !== period));
  let top = j.top ? {rows: j.top} : null;     // older servers leave the week's leaders out
  if (!top) { try { top = await cmApi("GET", "/rank?scope=month" + arPeriodQuery(period)); } catch (e) {} if (!alive()) return; }
  const P = j.problems, open = P.length && P[0].open, ends = P.length ? P[0].closes_at : 0, starts = P.length ? P[0].opens_at : 0;
  root.innerHTML = `
    <div class="cmtop"><div><h1>${T.weekH} <span class="arwk">${esc(arPeriodLabel(period))}</span></h1><p>${T.weekSub}</p></div>
      <div class="arwhen">${P.length ? `${arDate(starts)} – ${arDate(ends - 1)} · ${T.deadline} ${arDeadline(ends)}<br>${open ? `<b>${T.closesIn} ${arLeft(ends - j.now)}</b>` : T.closed}` : ""}</div></div>
    ${arMonthlyRewardNotice(j.reward,period)}<div class="argrid"><div>
      ${P.length ? P.map((p) => `
        <a class="arcard" href="#/monthly/p/${p.id}">
          <div class="arno">${p.no}</div>
          <div class="arbody"><h3>${esc(p.title)}</h3>
            <div class="armeta">${arProblemKindBadge(p,period)}<span>${arSubject(p.subject)}</span>
              ${arLevel(p.level)}<span>${p.points}${T.pts}</span>
              <span>${p.users} ${T.users} · ${p.solvers} ${T.solvers}</span></div></div>
          <div class="army">${p.best != null ? `<b>${p.best}</b><small>${T.best}</small>` : p.pending ? `<small>${T.pending}</small>` : `<span class="cmbtn sm pri">${T.solve}</span>`}</div>
        </a>`).join("") : `<div class="cmnote">${T.noProblems}</div>`}
      ${showArchive ? `<h3 class="arh3">${T.archive}</h3><div class="arweeks">${periods.map((w) => `<a href="#/monthly/${esc(arPeriodId(w))}" class="${arPeriodId(w) === period ? "on" : ""}">${esc(arPeriodLabel(w))}<small>${arDate(w.o)}–${arDate(w.c - 1)}</small></a>`).join("")}</div>` : ""}
    </div><aside class="arside">
      <div class="arpanel"><h3>${T.top}</h3>${top && top.rows.length ? `<ol class="ar-rank-top">${top.rows.slice(0, 8).map((r, i) => `<li><span class="ar-rank-position">${esc(r.rank ?? i + 1)}</span>${arRankPerson(r, true)}<span class="ar-rank-top-score"><b>${esc(r.total)}</b><small>${T.total}</small></span></li>`).join("")}</ol>` : `<p class="arempty">${T.empty}</p>`}
        <a class="cmbtn sm" href="#/rank/${esc(period)}">${T.rank} →</a></div>
      ${cm.me && cm.me.role === "admin" ? `<a class="cmbtn sm" href="#/monthly/admin">⚙ ${T.admin}</a>` : ""}
    </aside></div>`;
}

/* ── one problem ── */
function arResult(s, prob) {
  const T = arT(), d = s.detail || {};
  const S = arSheetT();
  const record=prob?.answerSheet&&Number.isFinite(s.best)?`<p class="arnote">${lang==="ko"?"문제 기록 (최고점)":"Problem record (best score)"}: <b>${s.best} / ${prob.points}${T.pts}</b></p>`:"";
  if (s.status === "ai_suspected") return `<div class="cmnote"><b>${S.aiSuspected}</b><p>${S.aiReview}</p></div>`;
  if (s.status === "pending") return `<div class="cmnote">${T.pendingNote}</div>`;
  if (s.status === "error") return `<div class="cmnote">${T.errorNote}</div>`;
  const releaseAt = arMonthlyFeedbackRelease(s, prob);
  /* The API withholds private details too. This also hides stale, cached details if a
     monthly result was loaded before the correction-release deadline. */
  if (prob?.answerSheet && (s.feedback_held || (releaseAt && Date.now() / 1000 < releaseAt))) {
    return `<div class="arres ${s.score >= prob.points ? "ok" : ""}"><b>${T.score}</b><span>${s.score} / ${prob.points}${T.pts}</span></div>${record}<p class="arnote">${S.release(releaseAt ? arDeadline(releaseAt + 1) : "")}</p>`;
  }
  if (d.kind === "short") return `<div class="arres ${d.ok ? "ok" : "no"}"><b>${d.ok ? "✓ " + T.right : "✗ " + T.wrong}</b><span>${s.score} / ${prob.points}${T.pts}</span></div>${arShareResult(s, prob)}`;
  return `<div class="arres ${s.score >= prob.points ? "ok" : ""}"><b>${T.score}</b><span>${s.score} / ${prob.points}${T.pts}</span>${d.grader && cm.me?.role === "admin" ? `<small>${T.grader}: ${esc(d.grader)}</small>` : ""}</div>${record}${arShareResult(s, prob)}
    ${d.evidenceIssue ? `<p class="arwarn">${T.evidenceIssue}</p>` : ""}
    ${(d.scores || []).length ? `<table class="cmtbl artbl"><thead><tr><th style="width:42%">${T.criteria}</th><th style="width:70px">${T.score}</th><th>${T.evidence}</th></tr></thead><tbody>
      ${d.scores.map((c) => `<tr><td class="t"><b>${esc(arMonthlyPartNumber(prob,c.id,c.display_id))}</b> ${esc(c.name)}<div class="arnote">${esc(c.note)}</div></td>
        <td><b>${c.got}</b>/${c.max}<div class="ardec ${c.decision}">${T[c.decision] || ""}</div></td>
        <td class="t">${(c.evidence || []).map((e) => `<q>${esc(arPhotoEvidenceLabel(e))}</q>`).join(" ")}</td></tr>`).join("")}</tbody></table>` : ""}
    ${(d.feedback || []).length ? `<h4 class="arh4">${T.feedback}</h4><ul class="arfb">${d.feedback.map((f) => `<li class="${f.kind}"><em>${f.kind === "good" ? T.good : T.fix}</em><q>${esc(f.quote)}</q> ${esc(f.note)}</li>`).join("")}</ul>` : ""}
    ${d.note ? `<p class="arnote">${esc(d.note)}</p>` : ""}`;
}
/* a share card of a graded result (share-card.js): the score and the problem's title, the nickname only if chosen */
function arShareResult(s, prob) {
  if (!window.HL_SHARE || !prob?.title || !Number.isFinite(Number(s?.score)) || !Number.isFinite(Number(prob.points))) return "";
  const weekly = location.hash.startsWith("#/weekly"), id = Number(prob.id);
  return `<p class="arnote">${HL_SHARE.button(weekly ? "weekly" : "contest", {score: Number(s.score), max: Number(prob.points), title: prob.title,
    ...(Number.isInteger(id) && id > 0 ? {route: (weekly ? "#/weekly/p/" : "#/monthly/p/") + id} : {})}, lang, "cmbtn sm")}</p>`;
}
function arMonthlyFeedbackRelease(submission, problem) {
  const dates = [submission?.feedback_available_at, problem?.closes_at].map(Number).filter(value => Number.isFinite(value) && value > 0);
  return dates.length ? Math.max(...dates) : null;
}
let arScanner = null;
const AR_VISION_PROVIDERS = ["deepseek", "gemini"];
function arVisionCapabilities(source) {
  const health = source?.health || source || {}, fallback = ar.health || {};
  const vision = health.vision || health.arena?.vision || fallback.vision || fallback.arena?.vision;
  return AR_VISION_PROVIDERS.map(id => ({id,available:vision?.providers ? vision.providers.some(row=>row.id===id&&row.available===true) : id==="gemini"}));
}
function arVisionHtml(source, provider = "gemini", locked = false) {
  const selected = AR_VISION_PROVIDERS.includes(provider) ? provider : "gemini";
  return `<label class="arnote" style="display:block;margin:10px 0">${lang==="en"?"OCR, grading and feedback":"OCR·채점·피드백"}<select data-vision-provider aria-label="${lang==="en"?"Grading provider":"채점 제공자"}" ${locked?"disabled":""}>${arVisionCapabilities(source).map(row=>`<option value="${row.id}" ${row.id===selected?"selected":""} ${row.available?"":"disabled"}>${row.id}</option>`).join("")}</select></label>`;
}
/* monthly problems: no provider picker (Terra grades, Gemini 3.8 Flash reads the photos); the field stays, hidden */
function arMonthlyVisionHtml() { return `<input type="hidden" data-vision-provider value="gemini">`; }
function arVisionField(root) { try { return root.querySelector("[data-vision-provider]"); } catch (_) { return null; } }
function arVisionProvider(root, fallback = "gemini") {
  const value=arVisionField(root)?.value||fallback;return AR_VISION_PROVIDERS.includes(value)?value:"gemini";
}
function arVisionAvailable(source, provider) { return arVisionCapabilities(source).some(row=>row.id===provider&&row.available); }
const arLoadScanner = () => arScanner || (arScanner = import("./sim/labscan/scanner.js?v=83f84d19686e").catch(error => { arScanner = null; throw error; }));
/* Weekly answers keep the same scanner and upload quality as exam photos. The student chooses
   which image to send; picking a file alone never starts a paid OCR request. */
function arBindAnswerPhoto(f, alive, T, onRead, options = {}) {
  const fi = f.querySelector("input[type=file]"), info = f.querySelector(".arinfo"), box = f.querySelector(".arshot");
  const authBase = cmBase(), authToken = cmTok();
  let photo = null, generation = 0, controller = null, disposed = false;
  const urls = new Set(), current = token => !disposed && alive() && token === generation && cmBase() === authBase && cmTok() === authToken;
  const imageUrl = blob => { const url = URL.createObjectURL(blob); urls.add(url); return url; };
  const note = (text, bad = false) => { info.hidden = false; info.textContent = text; info.className = "arinfo" + (bad ? " bad" : ""); };
  const clear = () => {
    generation++; controller?.abort(); controller = null; photo?.abort?.abort(); photo = null;
    for (const url of urls) URL.revokeObjectURL(url);
    urls.clear(); box.innerHTML = ""; box.hidden = true;
    options.onBusy?.(false);
  };
  const dispose = () => {
    if (disposed) return;
    clear(); disposed = true;
    window.removeEventListener("hashchange", dispose); window.removeEventListener("pagehide", dispose);
    window.removeEventListener("storage", identityChanged);window.removeEventListener("focus", identityChanged);
    if (ar.photoCleanup === dispose) ar.photoCleanup = null;
  };
  const identityChanged=()=>{if(!alive()||cmBase()!==authBase||cmTok()!==authToken)dispose();};
  ar.photoCleanup = dispose;
  window.addEventListener("hashchange", dispose); window.addEventListener("pagehide", dispose);
  window.addEventListener("storage", identityChanged);window.addEventListener("focus", identityChanged);
  const paint = () => {
    if (!photo || disposed || !alive()) return;
    const selected = photo.clean && photo.selected === "clean" ? "clean" : "original", busy = photo.preparing || photo.reading;
    options.onBusy?.(!!busy);
    const warnings = [];
    if (photo.warning) warnings.push(photo.warning);
    if (selected === "clean" && photo.result?.autoScore < 0.75) warnings.push(T.scanWeak);
    if (photo.result?.quality?.focus != null && photo.result.quality.focus < 22) warnings.push(T.scanBlur);
    if (photo.result?.sourceShortSide && photo.result.sourceShortSide < 1000) warnings.push(T.scanSmall);
    box.hidden = false;
    box.innerHTML = `<div class="arq" style="margin:12px 0 8px;flex-wrap:wrap">
      <button type="button" class="cmbtn sm${selected === "original" ? " pri" : ""}" data-photo="original" aria-pressed="${selected === "original"}" ${busy ? "disabled" : ""}>${T.scanOriginal}</button>
      ${photo.clean ? `<button type="button" class="cmbtn sm${selected === "clean" ? " pri" : ""}" data-photo="clean" aria-pressed="${selected === "clean"}" ${busy ? "disabled" : ""}>${T.scanClean}</button>` : ""}</div>
      <img alt="${selected === "clean" ? T.scanClean : T.scanOriginal}" src="${selected === "clean" ? photo.cleanUrl : photo.originalUrl}">
      <p class="arnote" aria-live="polite">${esc(photo.preparing ? T.scanPreparing : photo.reading ? T.reading : T.scanCheck)}</p>
      ${warnings.map(text => `<p class="arinfo bad">${esc(text)}</p>`).join("")}
      <div class="arq" style="gap:8px;flex-wrap:wrap;margin:8px 0 14px">
        ${photo.result?.baseUrl ? `<button type="button" class="cmbtn sm" data-fix-photo ${busy ? "disabled" : ""}>${lang==="en"?"Confirm corners and create scan":"모서리 확인·스캔 만들기"}</button>` : ""}
        <button type="button" class="cmbtn sm pri" data-read-photo ${busy || photo.done ? "disabled" : ""}>${T.scanRead}</button>
        <button type="button" class="cmbtn sm" data-new-photo>${T.scanRetake}</button>
        <button type="button" class="cmbtn sm" data-cancel-photo>${T.scanCancel}</button></div>`;
    for (const button of box.querySelectorAll("[data-photo]")) button.onclick = () => { photo.selected = button.dataset.photo; paint(); };
    box.querySelector("[data-new-photo]").onclick = () => fi.click();
    box.querySelector("[data-cancel-photo]").onclick = () => { clear(); info.hidden = true; };
    box.querySelector("[data-read-photo]").onclick = read;
    const fix=box.querySelector("[data-fix-photo]");if(fix)fix.onclick=fixPhoto;
  };
  async function fixPhoto() {
    if(!photo?.result?.baseUrl||photo.preparing||photo.reading)return;
    const token=generation,keep=photo;keep.preparing=true;paint();
    try {
      const scanner=await arLoadScanner();if(!current(token))return;
      const edit=await scanner.editCorners(keep.result.baseUrl,keep.result.corners,{marker:keep.result.method==="marker",lang,pageFormat:keep.result.outputFormat||"a4",signal:keep.abort.signal});
      if(!current(token)||!edit)return;
      const result=await scanner.reprocess(keep.result.baseUrl,edit.corners,"clean",undefined,edit.marker?scanner.MARKER_INSET:null,{preserveOriginal:false,pageFormat:edit.pageFormat||"a4",signal:keep.abort.signal,source:keep.result.sourceBlob});
      if(!current(token))return;
      if(keep.cleanUrl){URL.revokeObjectURL(keep.cleanUrl);urls.delete(keep.cleanUrl);}
      keep.result={...keep.result,...result,corners:edit.corners,cornersReliable:true,method:edit.marker?"marker":"manual",autoScore:1};
      keep.clean=result.blob;keep.cleanUrl=imageUrl(result.blob);keep.selected="clean";keep.warning=null;keep.done=false;
    } catch(error) { if(current(token))note(T.scanFailed,true); }
    finally{if(current(token)){keep.preparing=false;paint();}}
  }
  async function read() {
    if (!photo || photo.preparing || photo.reading || photo.done || options.blocked?.()) return;
    const token = generation, selected = photo.clean && photo.selected === "clean" ? photo.clean : photo.file, destination = options.target?.(), provider=options.provider?.()||arVisionProvider(f);
    if(!arVisionAvailable(options.capabilities,provider))return note(lang==="en"?"This provider is unavailable.":"선택한 제공자를 사용할 수 없습니다.",true);
    const request = options.request?.(destination) || {path:"/ocr"};
    photo.reading = true; paint(); note(T.reading);
    const ctrl = new AbortController(); controller = ctrl;
    try {
      /* An already-small JPEG keeps its bytes; a PNG or WebP becomes a JPEG (the server's strips and crops read JPEG
         only). Larger photos are encoded once through the shared 200dpi policy, with no repeated shrinking below the
         readable page size. */
      const scanner = await arLoadScanner(), blob = await scanner.encodeUpload(selected, { maxBytes: 4 * 1024 * 1024 }).catch(error => {
        if (error?.code === "image_too_big") throw { code: "ocr_image_too_big" };
        throw error;
      });
      if (!current(token)) return;
      const ext = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" }[blob.type];
      if (!ext) throw { code: "bad_image" };
      const fd = new FormData(); fd.append("image", blob, `answer.${ext}`);
      fd.append("provider",provider);
      if (request.original) {
        const original = selected === photo.file ? blob : await scanner.encodeUpload(photo.file, {maxBytes:4 * 1024 * 1024}).catch(error => {
          if (error?.code === "image_too_big") throw {code:"ocr_image_too_big"};
          throw error;
        });
        if (!current(token)) return;
        const originalExt = {"image/jpeg":"jpg","image/png":"png","image/webp":"webp"}[original.type];
        if (!originalExt) throw {code:"bad_image"};
        fd.append("original_image",original,`original.${originalExt}`);
      }
      for (const [name,value] of Object.entries(request.fields || {})) fd.append(name,String(value));
      if(options.provider&&options.provider()!==provider)return;
      const response = await fetch(authBase + "/api" + request.path + "?mode=" + (f.math.checked ? "math" : "text")+"&provider="+encodeURIComponent(provider)+(options.problemId?"&problem_id="+encodeURIComponent(options.problemId):""), {
        method: "POST", headers: { Authorization: "Bearer " + authToken }, body: fd, signal: ctrl.signal,
      });
      const result = await response.json().catch(() => ({ error: "server_error" }));
      if (!current(token)) return;
      if (!response.ok) throw { code: result.error };
      if (typeof result.text !== "string" || !result.text.trim()&&!(typeof result.photo_id==="string"&&result.visuals?.length)) throw { code: "ocr_empty" };
      options.onProviderPinned?.(provider);onRead(result.text, destination, result); photo.done = true;
      const ta = destination || f.querySelector("textarea");
      note(ta.value.length > ta.maxLength && ta.maxLength > 0 ? T.scanLong : !result.text.trim() ? (lang==="en"?"Graphical answer attached. The selected provider will inspect the photo when grading.":"그림 답안을 첨부했습니다. 채점할 때 선택한 제공자가 사진을 함께 확인합니다.") : T.readDone);
      info.className = "arinfo ok"; ta.focus();
    } catch (error) {
      if (current(token)) note(arErr(error), true);
    } finally {
      if (controller === ctrl) controller = null;
      if (current(token)) { photo.reading = false; paint(); }
      else if (cmBase() !== authBase || cmTok() !== authToken) dispose();
    }
  }
  fi.onchange = async () => {
    const file = fi.files[0]; fi.value = ""; if (!file) return;
    clear(); info.hidden = true;
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) { note(T.err.bad_image, true); return; }
    const token = generation;
    photo = { file, originalUrl: imageUrl(file), selected: "original", preparing: true,abort:new AbortController() }; paint();
    try {
      const scanner = await arLoadScanner(); if (!current(token)) return;
      if (!scanner.canProcess()) { photo.warning = T.scanUnavailable; return; }
      const result = await scanner.processShot(file, { mode: "clean",signal:photo.abort.signal });
      if (!current(token)) return;
      photo.result = result;
      if((result.warpApplied??result.a4WarpApplied)!==false){photo.clean=result.blob;photo.cleanUrl=imageUrl(result.blob);photo.selected="clean";}
      else photo.warning=lang==="en"?"The edges need confirmation. Use Confirm corners and create scan to convert the photo.":"모서리를 확인해야 합니다. ‘모서리 확인·스캔 만들기’를 누르면 사진을 스캔 이미지로 변환합니다.";
    } catch (error) {
      if (current(token)) photo.warning = T.scanFailed;
    } finally {
      if (current(token)) { photo.preparing = false; paint(); }
    }
  };
}

/* Monthly answer sheets mirror the printable, labelled answer/working boxes. The server
   validates these canonical part ids and owns the three-attempt limit. */
function arSheetT() {
  return lang === "ko" ? {
    h: "답안지", print: "답안지 양식 열기 · 인쇄", help: "소문항마다 최종 답과 풀이를 함께 작성하세요. 수식은 LaTeX로 입력할 수 있습니다. 풀지 않은 소문항은 두 칸을 모두 비워도 됩니다.",
    answer: "최종 답", answerHint: "LaTeX 예: \\omega(q)=\\sqrt{...} · 일반 글도 입력할 수 있습니다.", working: "풀이·근거", workingHint: "유도 과정과 근거를 적으세요. 수식은 $...$ 또는 $$...$$로 입력합니다.",
    typed: "LaTeX 입력", photo: "답안지 촬영", photoHelp: "실전모드처럼 답안지 전체를 한 쪽씩 촬영해 보내세요. 네 모서리의 검은 표식으로 보정한 사진과 판독된 내용을 확인한 뒤 제출합니다. 답안지에는 이름·학교·수험번호·연락처를 적지 마세요.",
    photoPart: "사진을 넣을 소문항", preview: "수식 미리보기", submit: "답안 제출 · 기회 1회 사용", total: "문제당 제출 기회 3회", remaining: n => `남은 제출 기회 ${n} / 3회`,
    saved: "작성 내용은 이 계정의 브라우저에 임시 저장됩니다. 임시 저장과 사진 읽기는 제출 기회를 사용하지 않습니다.", exhausted: "이 문제의 제출 기회 3회를 모두 사용했습니다. 기존 채점 결과는 아래에서 확인할 수 있습니다.",
    incomplete: id => `${id}: 최종 답과 풀이를 함께 입력하세요.`, empty: "한 소문항 이상에 최종 답과 풀이를 입력하세요.", tooLong: "답안이 너무 깁니다. 전체 답과 풀이를 60,000자 이내로 줄여주세요.", partLong: id => `${id}: 최종 답은 4,000자, 풀이는 16,000자 이내로 줄여주세요.`, photoLong: "읽은 풀이가 소문항당 16,000자를 넘었습니다. 내용을 확인하고 줄인 뒤 제출하세요.",
    processing: "이 답안은 이미 접수되어 채점 중입니다. 같은 답안을 다시 제출해도 기회가 추가로 사용되지 않습니다.", conflict: "이미 접수된 제출 번호입니다. 답안을 수정한 뒤 다시 제출하세요.", next: "답안을 수정하면 남은 기회로 다시 제출할 수 있습니다.",
    used: "제출이 접수되면 기회 1회가 사용됩니다. 통신 오류로 같은 제출을 다시 전송해도 중복 차감되지 않습니다.", bestOnly: "제출 점수는 누적되지 않으며, 문제별 최고 점수만 기록됩니다.",
    release: date => `제출 직후에는 총점만 표시됩니다. 소문항별 채점 내역과 첨삭은 마감 후${date ? ` ${date}부터` : ""} 공개됩니다.`,
    authorship: "직접 입력한 답안은 AI 작성 의심 여부를 확인합니다. AI 판별은 오판할 수 있으며, 의심 답안은 제출 기회 1회를 사용하고 채점하지 않습니다. 본인이 직접 푼 손글씨 답안 제출을 권장합니다. 손글씨 사진만으로 작성자를 확인할 수는 없습니다.",
    retained: "제출한 월별 문제 답안과 업로드한 답안 사진은 서버에 보관됩니다.",
    aiSuspected: "AI 작성 의심으로 채점 보류 · 제출 기회 1회 사용",
    aiReview: "AI 판별에는 오판 가능성이 있습니다. 오판이 의심되면 관리자에게 검토를 요청해 주세요.",
    photoReadDone: "사진을 읽고 촬영 원본을 서버에 보관했습니다. 읽은 풀이가 답안과 같은지 확인하고 최종 답도 채운 뒤 제출하세요.",
    originalPhoto: "제출한 촬영 원본 보기", photoFailed: "답안 사진을 불러오지 못했습니다. 다시 시도해 주세요.",
    grading: "답안을 확인하고 채점하는 중입니다. 최대 2분 정도 걸릴 수 있습니다."
  } : {
    h: "Answer sheet", print: "Open / print the answer sheet", help: "Enter the final answer and supporting work for each part. LaTeX is supported. Leave both boxes blank for any part you do not attempt.",
    answer: "Final answer", answerHint: "LaTeX, e.g. \\omega(q)=\\sqrt{...}, or ordinary text.", working: "Working and justification", workingHint: "Show your derivation and reasoning. Use $...$ or $$...$$ for formulas.",
    typed: "LaTeX input", photo: "Photograph answer sheets", photoHelp: "Use the exam-mode scanner to send each full answer-sheet page. Check the corrected image and recognized answers before submitting. Do not write your name, school, candidate number or contact details on the sheets.",
    photoPart: "Part shown in the photo", preview: "Formula preview", submit: "Submit answer · use 1 attempt", total: "3 submission attempts per problem", remaining: n => `${n} / 3 attempts remaining`,
    saved: "Drafts are saved for this account in this browser. Saving a draft or reading a photo does not use an attempt.", exhausted: "All 3 attempts for this problem have been used. Your existing grades remain below.",
    incomplete: id => `${id}: enter both a final answer and supporting work.`, empty: "Complete the final answer and working for at least one part.", tooLong: "Keep all answers and working within 60,000 characters.", partLong: id => `${id}: keep the answer within 4,000 characters and the working within 16,000.`, photoLong: "The recognized working exceeds 16,000 characters for this part. Check and shorten it before submitting.",
    processing: "This answer has already been accepted and is being graded. Retrying it does not use another attempt.", conflict: "This submission identifier has already been used. Edit your answer before submitting again.", next: "Edit your answer to submit again using a remaining attempt.",
    used: "An accepted submission uses one attempt. Resending the same submission after a network error does not use an additional attempt.", bestOnly: "Scores are not accumulated: only your highest score on each problem is recorded.",
    release: date => `Only the total score is shown immediately. Per-part marks and corrections are released after the deadline${date ? `, from ${date}` : ""}.`,
    authorship: "Typed answers are screened for suspected AI writing. This can produce false positives. A flagged answer uses one attempt and is not graded. We recommend submitting your own handwritten solution. A handwriting photo alone does not establish authorship.",
    retained: "Submitted monthly answers and uploaded answer photos are stored on the server.",
    aiSuspected: "Suspected AI writing · not graded · 1 attempt used",
    aiReview: "AI screening can produce false positives. If you believe this was a mistake, ask an administrator to review it.",
    photoReadDone: "The photo has been read and its capture saved on the server. Check the recognized working and complete the final answer before submitting.",
    originalPhoto: "View submitted capture", photoFailed: "The answer photo could not be loaded. Please try again.",
    grading: "Checking and grading your answer. This may take about 2 minutes."
  };
}
function arSheetPartLabel(part) { const id = String(part.displayId || part.id), label = (lang === "en" ? part.label_en : part.label_ko); return label ? `${id.includes(".") ? id : "("+id+")"} ${label}` : id; }
function arMonthlyPartNumber(problem,id,displayId) {
  /* a criterion belongs to the part whose id starts it (a.exact, 16.3 under part 16), as the grader's guard maps it */
  const parts = [...(problem?.answerSheet?.parts || [])].sort((x, y) => String(y.id).length - String(x.id).length);
  const part = parts.find(part => part.id === id) || parts.find(part => String(id).startsWith(String(part.id)));
  const displayed = displayId || part?.displayId;
  return displayed ? (String(displayed).includes(".") ? String(displayed) : "("+displayed+")") : String(id);
}
function arSheetFinalPreview(value) {
  const text = arPhotoEvidenceLabel(value).trim();
  if (!text) return "";
  return /\$/.test(text) || !/[\\_^{}=]|^[\d+−-]/.test(text) ? arSheetWorkingPreview(text) : `<div>$$${esc(text)}$$</div>`;
}
function arSheetWorkingPreview(value) {
  return arPhotoEvidenceLabel(value).split(/(\$\$[\s\S]*?\$\$)/).map(part => part.startsWith("$$") && part.endsWith("$$") ? `<div>${esc(part)}</div>` : arText(part)).join("");
}
function arPhotoEvidenceLabel(value) { return String(value||"").replace(/\[PHOTO(?::[A-Za-z0-9-]{1,100}:[A-Za-z0-9._-]{1,80}| [A-Za-z0-9-]{1,100})\]/g,lang==="en"?"[See the graph or diagram in the submitted photo]":"[제출한 사진의 그래프·그림 답안]"); }
function arSheetDraftKey(p) {
  const account = cm.me?.id != null ? "id:"+cm.me.id : cm.me?.username ? "legacy:"+cm.me.username : null;
  return account == null ? null : `hlMonthlySheet:${encodeURIComponent(typeof cmBase === "function" ? cmBase() : "")}:${encodeURIComponent(account)}:${p.id}:${p.answerSheet.version}`;
}
function arSheetParts(p, form) {
  const S = arSheetT();
  const parts = p.answerSheet.parts.map(part => ({id:part.id,
    answer:form.querySelector(`[data-sheet-answer="${part.id}"]`).value.trim(),
    working:form.querySelector(`[data-sheet-working="${part.id}"]`).value.trim()}));
  for (const part of parts) if (!!part.answer !== !!part.working) throw {sheetMessage:S.incomplete(arMonthlyPartNumber(p,part.id))};
  for (const part of parts) if (part.answer.length > 4000 || part.working.length > 16000) throw {sheetMessage:S.partLong(arMonthlyPartNumber(p,part.id))};
  if (!parts.some(part => part.answer)) throw {sheetMessage:S.empty};
  if (parts.reduce((n, part) => n + part.answer.length + part.working.length, 0) > 60000) throw {sheetMessage:S.tooLong};
  return parts;
}
function arSheetError(error) {
  const S = arSheetT();
  return error?.sheetMessage || ({attempts_exhausted:S.exhausted, incomplete_part:S.empty, bad_answer_sheet:S.empty,
    bad_answer:S.empty, request_conflict:S.conflict,capture_changed:lang==="ko"?"촬영 답안이 변경되었습니다. 갱신된 쪽과 판독 내용을 확인한 뒤 다시 제출하세요.":"The photographed answer changed. Check the refreshed pages and recognized answers, then submit again."}[error?.code]) || arErr(error);
}
function arCaptureT() {
  return lang === "ko" ? {
    h:"촬영 답안 제출",open:"이 기기에서 스캔 열기",qr:"휴대폰 촬영",connect:"QR 연결 시작",private:"이 QR로 보낸 답안은 현재 계정과 이 문제에만 연결됩니다.",renew:"QR 새로 만들기",newAnswer:"새 촬영 답안 준비",loading:"촬영 환경을 여는 중…",
    steps:["답안지 양식의 한 쪽 전체를 촬영합니다.","QR을 휴대폰으로 읽거나 이 기기에서 스캔을 여세요. 네 모서리 보정·회전·원본 비교를 사용할 수 있습니다.","보낸 쪽과 판독 내용을 확인하세요. 잘못 읽혔으면 빼고 다시 촬영합니다.","모든 답안지를 보낸 뒤 아래의 답안 제출 버튼을 누르세요."],
    pages:"보낸 쪽",none:"아직 보낸 쪽이 없습니다.",read:"판독된 답안",noEdit:"촬영 답안의 판독 내용은 직접 수정하지 않습니다. 잘못 읽혔거나 누락된 부분은 해당 쪽을 빼고 다시 촬영하세요.",
    remove:"빼기",removeQ:"이 쪽을 촬영 답안에서 뺄까요? 서버에 보관된 기존 제출 원본은 유지됩니다.",page:n=>`${n}쪽`,original:"촬영 원본 보기",refresh:"새로고침",zoom:"크게 보기",close:"닫기",partsOnPage:"이 쪽에서 읽은 소문항",loadingPhoto:"사진을 불러오는 중…",
    empty:"답안지를 촬영해 보내고 판독된 최종 답과 풀이를 확인하세요.",incomplete:"아직 판독하지 못한 답안이 있습니다. 답안지의 최종 답·풀이 칸과 쪽 번호를 확인하고 다시 촬영하세요.",
    closed:"이 촬영 답안은 접수되었습니다. 다른 답안을 제출하려면 새 촬영 답안을 준비하세요.",expired:"촬영 링크가 만료되었습니다. QR을 새로 만들어 주세요.",
    done:"읽음",reading:"판독 중",failed:"판독 실패 · 다시 촬영",noQr:"QR을 표시하지 못했습니다. 아래 링크에서 스캔을 여세요.",failedLoad:"촬영 답안 목록을 불러오지 못했습니다. 새로고침해 주세요."
  } : {
    h:"Photographed answer submission",open:"Open scanner on this device",qr:"Photograph with your phone",connect:"Connect phone scanner",private:"Photos sent through this QR code belong to your current account and this problem.",renew:"New QR code",newAnswer:"Prepare another photo answer",loading:"Opening the scanner…",
    steps:["Photograph one complete page of the provided answer sheet.","Scan the QR code or open the scanner here. Use corner correction, rotation and original comparison.","Check the uploaded pages and recognized answers. Remove and retake a page if it was read incorrectly.","Send all pages, then use the submit button below."],
    pages:"Sent pages",none:"No pages sent yet.",read:"Recognized answers",noEdit:"Recognized photo answers are read-only. Remove and retake a page if anything was read incorrectly or omitted.",
    remove:"Remove",removeQ:"Remove this page from the photo answer? Originals of previously submitted answers remain stored.",page:n=>`Page ${n}`,original:"View capture",refresh:"Refresh",zoom:"Enlarge",close:"Close",partsOnPage:"Parts read from this page",loadingPhoto:"Loading the photo…",
    empty:"Send an answer-sheet photo and check the recognized final answer and working.",incomplete:"Some answers have not been read completely. Check the final-answer and working boxes and page number, then retake the page.",
    closed:"This photographed answer was accepted. Prepare another photo answer to make a new submission.",expired:"The scanning link has expired. Create a new QR code.",
    done:"Read",reading:"Reading",failed:"Reading failed · retake",noQr:"The QR code could not be shown. Use the scanner link below.",failedLoad:"The photo-answer list could not be loaded. Refresh and try again."
  };
}
function arMonthlyCaptureHtml(p,ocrOn) {
  const C=arCaptureT(),S=arSheetT(),T=arT();
  return `<h4 class="arh4">${C.h}</h4><p class="arnote">${S.photoHelp}</p>
    <div class="armonthly-capture">
      <section class="arpanel armonthly-qr-card"><span class="armonthly-qr-eyebrow">HaslaLab · ${C.h}</span><h4 class="arh4">${C.qr}</h4><div data-capture-qr>${!cm.me||!ocrOn||p.attempts?.remaining===0?`<p class="arnote">${!cm.me?T.loginToSubmit:!ocrOn?T.ocrOff:S.exhausted}</p>`:`<button type="button" class="cmbtn pri" data-capture-start>${C.connect}</button>`}</div>
        <p class="armonthly-qr-private">${C.private}</p><ol class="arnote armonthly-qr-steps">${C.steps.map(step=>`<li>${step}</li>`).join("")}</ol></section>
      <section data-capture-pages><h4 class="arh4">${C.pages}</h4><p class="arnote">${C.none}</p></section>
    </div><p class="arinfo" data-capture-info role="status" hidden></p>`;
}
function arMonthlyCaptureUrl(token) {
  const url=new URL("sim/monthly-scan.html",document.baseURI),hash=new URLSearchParams({c:token,l:lang,a:cmBase()});
  url.hash=hash.toString();return url.href;
}
function arMonthlyCaptureReady(scan) {
  return !!(scan?.pages?.length && scan.pages.every(page=>page.ocr_status==="done") &&
    scan.parts?.some(part=>part.answer&&part.working) && scan.parts.every(part=>!!part.answer===!!part.working));
}
/* the enlarged view of one sent page, as in exam and contest grading: the photograph large beside the full recognized
   text and the parts read from that page (read-only; the photo is the one already loaded into the card) */
function arMonthlyPageZoom(p,scan,id,pagesRoot,C){
  const page=(scan?.pages||[]).find(x=>x.id===id);if(!page||typeof document==="undefined")return;
  const src=[...pagesRoot.querySelectorAll("img[data-capture-zoom]")].find(img=>img.dataset.captureZoom===id)?.getAttribute("src")||"";
  document.querySelector(".armonthly-zoom")?.remove();
  const parts=(page.parts||[]).filter(part=>part.answer||part.working),S=arSheetT();
  const box=document.createElement("div");box.className="armonthly-zoom";box.setAttribute("role","dialog");box.setAttribute("aria-modal","true");box.setAttribute("aria-label",C.page(page.page_no||page.no));
  box.innerHTML=`<div class="armonthly-zoom-card"><div class="armonthly-zoom-head"><b>${esc(C.page(page.page_no||page.task||page.no))}</b><button type="button" class="cmbtn sm" data-zoom-close>${C.close} ✕</button></div>
    <div class="armonthly-zoom-body"><div class="armonthly-zoom-photo">${src?`<img alt="${C.original}" src="${esc(src)}">`:`<p class="arnote">${C.loadingPhoto}</p>`}</div>
    <div class="armonthly-zoom-read"><h4 class="arh4">${C.read}</h4><div class="arsheet-preview">${arSheetWorkingPreview(page.text||"")}</div>
    ${parts.length?`<h4 class="arh4">${C.partsOnPage}</h4><div class="arsheet-saved">${parts.map(part=>`<section><h4>${esc(arMonthlyPartNumber(p,part.id))}</h4><b>${S.answer}</b><div>${arSheetFinalPreview(part.answer)}</div><b>${S.working}</b><div>${arSheetWorkingPreview(part.working)}</div></section>`).join("")}</div>`:""}</div></div></div>`;
  const close=()=>{box.remove();document.removeEventListener("keydown",key);window.removeEventListener("hashchange",close);};
  const key=e=>{if(e.key==="Escape")close();};
  box.onclick=e=>{if(e.target===box)close();};box.querySelector("[data-zoom-close]").onclick=close;
  document.addEventListener("keydown",key);window.addEventListener("hashchange",close);
  document.body.append(box);arMath(box);box.querySelector("[data-zoom-close]").focus?.();
}
// The photo workflow uses the same upload-only grant and scanner as exam mode.
// The API, rather than editable text fields, owns the photographed submission.
function arBindMonthlyCapture(root,p,alive,{scanId=null,onChange=()=>{},onBusy=()=>{},active=()=>true,provider=()=>"gemini"}={}) {
  const C=arCaptureT(),box=root.querySelector(".arsheet-photo"),qr=box.querySelector("[data-capture-qr]"),pages=box.querySelector("[data-capture-pages]"),info=box.querySelector("[data-capture-info]");
  const owner=cm.me?.id??cm.me?.username,base=cmBase(),auth=typeof cmTok==="function"?cmTok():null;
  let scan=null,grant=null,busy=false,disposed=false,timer=null,signature="";
  const current=()=>!disposed&&alive()&&!!cm.me&&(cm.me.id??cm.me.username)===owner&&cmBase()===base&&(typeof cmTok!=="function"||cmTok()===auth);
  const revokeLate=id=>{
    if(!id||!auth||typeof fetch!=="function")return;
    fetch(base+`/api/monthly/problems/${p.id}/scan?scan_id=${encodeURIComponent(id)}`,{method:"DELETE",credentials:"omit",cache:"no-store",referrerPolicy:"no-referrer",keepalive:true,headers:{Authorization:"Bearer "+auth}}).catch(()=>{});
  };
  const note=(text,bad=false)=>{if(!current())return;info.textContent=text;info.className="arinfo"+(bad?" bad":"");info.hidden=!text;};
  const setBusy=value=>{busy=value;if(current())onBusy(value);};
  const schedule=()=>{clearTimeout(timer);if(current()&&active())timer=setTimeout(()=>refresh(),3500);};
  const renderPages=()=>{
    if(!current()||!scan)return;
    const next=JSON.stringify([scan.id,scan.revision,scan.open,scan.status,scan.parts,scan.pages]);
    if(next===signature)return;signature=next;
    pages.innerHTML=`<div style="display:flex;align-items:center;justify-content:space-between;gap:10px"><h4 class="arh4">${C.pages} · ${scan.pages?.length||0}</h4><button type="button" class="cmbtn sm" data-capture-refresh>${C.refresh}</button></div><p class="arnote">${C.noEdit}</p>`+
      (scan.pages?.length?scan.pages.map(page=>`<article class="arpanel" style="padding:12px;margin:10px 0"><div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap"><b>${esc(C.page(page.page_no||page.task||page.no))}</b><span class="arnote">${page.ocr_status==="done"?C.done:page.ocr_status==="failed"?esc(arVisionError(page.ocr_error)||C.failed):C.reading}</span><button type="button" class="cmbtn sm" data-capture-remove="${esc(page.id)}" ${busy||!scan.open?"disabled":""}>${C.remove}</button></div>
        <div class="armonthly-page-grid"><div class="arsheet-photo-saved armonthly-page-photo"><button type="button" class="cmbtn sm" data-monthly-photo="${esc(page.id)}" data-monthly-photo-auto>${C.loadingPhoto}</button><p class="arinfo" hidden></p><img alt="${C.original}" hidden data-capture-zoom="${esc(page.id)}"></div>
        <div class="armonthly-page-read"><b class="armonthly-page-read-h">${C.read}</b><div class="arsheet-preview">${page.text?arSheetWorkingPreview(page.text):`<p class="arnote">${page.ocr_status==="failed"?C.failed:C.reading}</p>`}</div></div></div>
        <button type="button" class="cmbtn sm armonthly-page-zoom" data-capture-zoom="${esc(page.id)}">⤢ ${C.zoom}</button></article>`).join(""):`<p class="arnote">${C.none}</p>`)+
      (scan.parts?.some(part=>part.answer||part.working)?`<h4 class="arh4">${C.read}</h4><div class="arsheet-saved">${scan.parts.filter(part=>part.answer||part.working).map(part=>`<section><h4>${esc(arMonthlyPartNumber(p,part.id))}</h4><b>${arSheetT().answer}</b><div>${arSheetFinalPreview(part.answer)}</div><b>${arSheetT().working}</b><div>${arSheetWorkingPreview(part.working)}</div></section>`).join("")}</div>`:"")+
      (!scan.open?`<p class="cmnote">${scan.status==="submitted"?C.closed:C.expired}</p>${scan.status==="submitted"?`<button type="button" class="cmbtn sm" data-capture-new>${C.newAnswer}</button>`:""}`:"");
    pages.querySelector("[data-capture-refresh]").onclick=()=>refresh(true);
    for(const button of pages.querySelectorAll("[data-capture-remove]"))button.onclick=async()=>{
      if(!current()||busy)return;setBusy(true);
      try{await cmApi("DELETE",`/monthly/problems/${p.id}/scan/pages/${encodeURIComponent(button.dataset.captureRemove)}?scan_id=${encodeURIComponent(scan.id)}`);if(current())await refresh(true);}
      catch(error){note(arSheetError(error),true);}finally{setBusy(false);}
    };
    const nextButton=pages.querySelector("[data-capture-new]");if(nextButton)nextButton.onclick=()=>start(true);
    arMath(pages);arBindMonthlyPhotos(pages,current);
    for(const button of pages.querySelectorAll("[data-monthly-photo-auto]"))button.click();
    for(const el of pages.querySelectorAll("[data-capture-zoom]"))el.onclick=()=>arMonthlyPageZoom(p,scan,el.dataset.captureZoom,pages,C);
  };
  const apply=next=>{if(!current()||!next)return;const previous=scan;scan=next;scanId=next.id;renderPages();onChange(next,previous);};
  async function paintQr(){
    if(!current()||!grant)return;
    const url=arMonthlyCaptureUrl(grant);let svg="";
    try{await arLoad("vendor/qrcode/qrcode.js",()=>typeof window.qrcode==="function");if(!current())return;const q=window.qrcode(0,"M");q.addData(url);q.make();svg=q.createSvgTag({cellSize:4,margin:0,scalable:true});}catch(_){if(!current())return;}
    qr.innerHTML=`${svg?`<div class="armonthly-qr-code">${svg}</div>`:`<p class="arnote">${C.noQr}</p>`}<div class="armonthly-qr-actions"><a class="cmbtn sm pri" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${C.open} ↗</a><button type="button" class="cmbtn sm" data-capture-renew>${C.renew}</button></div>`;
    qr.querySelector("[data-capture-renew]").onclick=()=>start();
  }
  async function start(fresh=false){
    if(!current()){dispose();return;}if(busy)return;setBusy(true);note("");
    try{const selected=fresh?provider():scan?.provider||provider();if(!arVisionAvailable(p,selected))throw{code:"provider_unavailable"};const response=await cmApi("POST",`/monthly/problems/${p.id}/scan`,{provider:selected,...(fresh?{fresh:true}:scanId?{scan_id:scanId}:{})});if(!current()){revokeLate(response.scan?.id);dispose();return;}apply(response.scan);grant=response.scan?.token||response.token||grant;await paintQr();}
    catch(error){note(arSheetError(error),true);}finally{setBusy(false);schedule();}
  }
  async function refresh(force=false){
    if(!current()){dispose();return;}if(!scanId||!force&&(!active()||typeof document!=="undefined"&&document.hidden))return schedule();
    try{const response=await cmApi("GET",`/monthly/problems/${p.id}/scan?scan_id=${encodeURIComponent(scanId)}`);if(current()){apply(response.scan);note("");}}
    catch(error){note(C.failedLoad,true);}finally{schedule();}
  }
  const dispose=()=>{if(disposed)return;disposed=true;clearTimeout(timer);grant=null;qr.innerHTML="";pages.innerHTML="";window.removeEventListener("hashchange",dispose);window.removeEventListener("pagehide",dispose);if(ar.monthlyCaptureCleanup===dispose)ar.monthlyCaptureCleanup=null;};
  ar.monthlyCaptureCleanup?.();ar.monthlyCaptureCleanup=dispose;window.addEventListener("hashchange",dispose);window.addEventListener("pagehide",dispose);
  const connect=qr.querySelector("[data-capture-start]");if(connect)connect.onclick=()=>start();
  return{start,refresh,snapshot:()=>scan,setBusy,dispose,pause:()=>clearTimeout(timer),restore:()=>scanId?refresh(true):undefined,resume:()=>grant?refresh(true):start()};
}
function arMonthlyAnswerHtml(p, ocrOn) {
  const T = arT(), S = arSheetT(), signed = !!cm.me, attempts = p.attempts, exhausted = attempts?.remaining === 0;
  return `<h3>${S.h}</h3><div class="arsheet-top"><a class="cmbtn sm" href="sim/monthly-answer-sheet.html?id=${p.id}&lang=${lang}${lang==="en"&&typeof uiLang==="string"&&/^[a-z]{2}$/.test(uiLang)&&uiLang!=="en"&&uiLang!=="ko"?"&tl="+uiLang:""}" target="_blank" rel="noopener">${S.print} ↗</a>
      <b class="artries" id="arSheetAttempts">${Number.isInteger(attempts?.remaining) ? S.remaining(attempts.remaining) : S.total}</b></div>
    <p class="arnote">${S.help}</p><p class="arnote">${S.used} ${S.bestOnly}</p>
    <p class="arnote">${S.release(p.closes_at ? arDeadline(p.closes_at + 1) : "")}</p><p class="arnote">${S.authorship}</p><p class="arnote">${S.retained}</p>
    ${!signed ? `<p>${T.loginToSubmit} <a class="cmbtn sm pri" href="#/login" id="arLogin">${T.login}</a></p>` : ""}
    ${exhausted ? `<p class="cmnote">${S.exhausted}</p>` : ""}
    <form id="arSheetF" class="armonthly-sheet">${arMonthlyVisionHtml()}
      <div class="arsheet-modes" role="group" aria-label="${S.h}"><button type="button" class="cmbtn sm pri" data-sheet-mode="typed" aria-pressed="true">${S.typed}</button><button type="button" class="cmbtn sm" data-sheet-mode="photo" aria-pressed="false">${S.photo}</button></div>
      <div class="arsheet-photo" hidden>${arMonthlyCaptureHtml(p,ocrOn)}</div>
      <div class="arsheet-typed">
      ${p.answerSheet.parts.map(part => `<fieldset class="aranswer-part" data-sheet-part="${esc(part.id)}" ${!signed || exhausted ? "disabled" : ""}>
        <legend>${esc(arSheetPartLabel(part))}<span>${part.points}${T.pts}</span></legend>
        <label>${S.answer}<textarea data-sheet-answer="${esc(part.id)}" rows="2" maxlength="4000" placeholder="${esc(arLx(S.answerHint))}"></textarea></label>
        <div class="arsheet-preview" data-sheet-answer-preview="${esc(part.id)}" aria-label="${S.preview}"></div>
        <label>${S.working}<textarea data-sheet-working="${esc(part.id)}" rows="6" maxlength="16000" placeholder="${esc(arLx(S.workingHint))}"></textarea></label>
        <div class="arsheet-preview" data-sheet-working-preview="${esc(part.id)}" aria-label="${S.preview}"></div>
      </fieldset>`).join("")}
      </div>
      ${signed ? `<p class="arnote">${S.saved}</p>` : ""}<button class="cmbtn pri" type="submit" ${!signed || exhausted ? "disabled" : ""}>${S.submit}</button>
    </form>`;
}
function arMonthlySavedAnswer(submission,problem) {
  const sheet = submission.answer_sheet, S = arSheetT();
  const photos = (submission.photo_attachments || []).map(photo => `<div class="arsheet-photo-saved"><button class="cmbtn sm" type="button" data-monthly-photo="${esc(photo.id)}">${S.originalPhoto} · ${esc(arMonthlyPartNumber(problem,photo.part_id))}</button><p class="arinfo" hidden></p><img class="armonthly-original" alt="${S.originalPhoto} · ${esc(arMonthlyPartNumber(problem,photo.part_id))}" hidden style="max-width:100%;height:auto"></div>`).join("");
  if (!sheet?.parts) return `<pre class="aranswer">${esc(submission.answer)}</pre>`+photos;
  return `<div class="arsheet-saved">${sheet.parts.filter(part => part.answer || part.working).map(part => `<section><h4>${esc(arMonthlyPartNumber(problem,part.id))}</h4><b>${S.answer}</b><div>${arSheetFinalPreview(part.answer)}</div><b>${S.working}</b><div>${arSheetWorkingPreview(part.working)}</div></section>`).join("")}${photos}</div>`;
}
function arBindMonthlyPhotos(root, alive) {
  const buttons = [...(root.querySelectorAll?.("[data-monthly-photo]") || [])];
  if (!buttons.length || !cm.me) return;
  ar.monthlyPhotoCleanup?.();
  const S = arSheetT(), base = cmBase(), token = cmTok(), owner = cm.me.id ?? cm.me.username, urls = new Set(), controllers = new Set();
  let disposed = false;
  const current = () => !disposed && alive() && cmBase() === base && cmTok() === token && !!cm.me && (cm.me.id ?? cm.me.username) === owner;
  const dispose = () => {
    if (disposed) return; disposed = true;
    for (const controller of controllers) controller.abort(); controllers.clear();
    for (const url of urls) URL.revokeObjectURL(url); urls.clear();
    for (const button of buttons) { const image = button.parentElement.querySelector("img"); image.removeAttribute("src"); image.hidden = true; }
    window.removeEventListener("hashchange",dispose); window.removeEventListener("pagehide",dispose);
    if (ar.monthlyPhotoCleanup === dispose) ar.monthlyPhotoCleanup = null;
  };
  ar.monthlyPhotoCleanup = dispose;
  window.addEventListener("hashchange",dispose); window.addEventListener("pagehide",dispose);
  for (const button of buttons) button.onclick = async () => {
    if (!current()) { dispose(); return; }
    const box = button.parentElement, image = box.querySelector("img"), info = box.querySelector(".arinfo"), controller = new AbortController();
    controllers.add(controller); button.disabled = true; info.hidden = true;
    try {
      const response = await fetch(base+"/api/monthly/photos/"+encodeURIComponent(button.dataset.monthlyPhoto),{headers:{Authorization:"Bearer "+token},signal:controller.signal});
      if (!response.ok) throw new Error("photo_unavailable");
      const blob = await response.blob();
      if (!current()) { dispose(); return; }
      if (!/^image\/(jpeg|png|webp)$/.test(blob.type)) throw new Error("bad_image");
      const url = URL.createObjectURL(blob); urls.add(url); image.src = url; image.hidden = false; button.hidden = true;
    } catch (error) {
      if (current()) { info.textContent = S.photoFailed; info.hidden = false; info.className = "arinfo bad"; }
    } finally { controllers.delete(controller); if (current()) button.disabled = false; else dispose(); }
  };
}
function arBindMonthlyAnswer(root, p, alive, ocrOn) {
  const pageAlive = alive, owner = cm.me?.id ?? cm.me?.username, base = cmBase(), token = typeof cmTok === "function" ? cmTok() : null;
  alive = () => pageAlive() && (cm.me?.id ?? cm.me?.username) === owner && cmBase() === base && (typeof cmTok !== "function" || cmTok() === token);
  const f = root.querySelector("#arSheetF"), out = root.querySelector("#arOut"), S = arSheetT(), T = arT();
  const button = f.querySelector("button[type=submit]"), key = arSheetDraftKey(p), fields = [...f.querySelectorAll("[data-sheet-answer], [data-sheet-working]")],providerField=arVisionField(f);
  let requestId = null, accepted = false, viaOcr = false, busy = false, photoBusy = false, previewTimer = null, mode="typed",capture=null,scanId=null,photoSignature=null,draftMode="typed";
  const photos = new Map();
  const attempts = () => p.attempts?.remaining !== 0;
  const save = () => { if (!key || !alive()) return; try { localStorage.setItem(key, JSON.stringify({version:p.answerSheet.version,provider:arVisionProvider(f),mode,scan_id:scanId,photo_signature:photoSignature,request_id:requestId,accepted,via_ocr:viaOcr,photos:[...photos].map(([id,part_id])=>({id,part_id})),
    parts:p.answerSheet.parts.map(part => ({id:part.id, answer:f.querySelector(`[data-sheet-answer="${part.id}"]`).value,working:f.querySelector(`[data-sheet-working="${part.id}"]`).value}))})); } catch (_) {} };
  const preview = () => {
    for (const part of p.answerSheet.parts) {
      f.querySelector(`[data-sheet-answer-preview="${part.id}"]`).innerHTML = arSheetFinalPreview(f.querySelector(`[data-sheet-answer="${part.id}"]`).value);
      f.querySelector(`[data-sheet-working-preview="${part.id}"]`).innerHTML = arSheetWorkingPreview(f.querySelector(`[data-sheet-working="${part.id}"]`).value);
    }
    arMath(f);
  };
  if (key) try {
    const draft = JSON.parse(localStorage.getItem(key) || "null");
    if (draft?.version === p.answerSheet.version && Array.isArray(draft.parts)) {
      for (const part of p.answerSheet.parts) { const saved = draft.parts.find(x => x.id === part.id); if (!saved) continue;
        f.querySelector(`[data-sheet-answer="${part.id}"]`).value = typeof saved.answer === "string" ? saved.answer.slice(0,4000) : "";
        f.querySelector(`[data-sheet-working="${part.id}"]`).value = typeof saved.working === "string" ? saved.working.slice(0,16000) : ""; }
      requestId = typeof draft.request_id === "string" ? draft.request_id : null; accepted = !!draft.accepted; viaOcr = !!draft.via_ocr;
      if(providerField&&AR_VISION_PROVIDERS.includes(draft.provider)&&arVisionAvailable(p,draft.provider))providerField.value=draft.provider;
      draftMode=draft.mode==="photo"?"photo":"typed";scanId=typeof draft.scan_id==="string"?draft.scan_id:null;photoSignature=typeof draft.photo_signature==="string"?draft.photo_signature:null;
      for (const photo of draft.photos || []) if (typeof photo.id === "string" && photo.id.length <= 100 && p.answerSheet.parts.some(part=>part.id === photo.part_id)) photos.set(photo.id,photo.part_id);
    }
  } catch (_) {}
  const updateButton=()=>{const scan=capture?.snapshot();if(providerField){if(mode==="photo"&&scan?.provider)providerField.value=scan.provider;providerField.disabled=busy||photoBusy||mode==="photo"&&!!scan?.provider;}button.disabled=!cm.me||!attempts()||accepted||busy||photoBusy||!arVisionAvailable(p,mode==="photo"&&scan?.provider||arVisionProvider(f))||mode==="photo"&&(!arMonthlyCaptureReady(scan)||!scan.open&&!requestId);};
  updateButton();
  if (accepted && attempts()) out.innerHTML = `<p class="arnote">${S.next}</p>`;
  const edited = () => { if (busy || !alive()) return; requestId = null; accepted = false; updateButton(); save(); clearTimeout(previewTimer); previewTimer = setTimeout(preview,250); };
  if(providerField)providerField.onchange=()=>{if(!alive()||busy||photoBusy||providerField.disabled)return;edited();};
  for (const field of fields) field.oninput = edited;
  if (typeof attachMathEditor === "function") attachMathEditor(fields,"inline");
  preview();
  const switchMode=(selected,restore=false)=>{
    if(busy||photoBusy||!alive())return;const changed=mode!==selected;mode=selected;const photo=mode==="photo";
    f.querySelector(".arsheet-photo").hidden=!photo;f.querySelector(".arsheet-typed").hidden=photo;
    for(const item of f.querySelectorAll("[data-sheet-mode]")){const on=item.dataset.sheetMode===mode;item.classList.toggle("pri",on);item.setAttribute("aria-pressed",String(on));}
    if(changed&&!restore){requestId=null;accepted=false;}
    if(photo&&cm.me&&ocrOn&&attempts()){
      if(!capture){capture=arBindMonthlyCapture(f,p,alive,{scanId,provider:()=>arVisionProvider(f),active:()=>mode==="photo",onBusy:value=>{photoBusy=value;if(alive())updateButton();},
        onChange:next=>{if(!alive())return;scanId=next.id;const signature=JSON.stringify([next.id,next.parts,next.photo_ids]);
          if(mode==="photo"&&photoSignature!==null&&signature!==photoSignature&&!busy){requestId=null;accepted=false;}photoSignature=signature;save();updateButton();}});if(restore)capture.restore?.();else capture.start();}
      else capture.resume();
    }else capture?.pause();
    updateButton();save();
  };
  for(const item of f.querySelectorAll("[data-sheet-mode]"))item.onclick=()=>switchMode(item.dataset.sheetMode);
  if(draftMode==="photo")switchMode("photo",true);
  f.onsubmit = async event => {
    event.preventDefault(); if (busy || photoBusy || !cm.me || !attempts() || accepted || !alive()) return;
    if(!arVisionAvailable(p,arVisionProvider(f)))return;
    let parts,scan;try{if(mode==="photo"){scan=capture?.snapshot();if(!arMonthlyCaptureReady(scan))throw{sheetMessage:scan?.pages?.length?arCaptureT().incomplete:arCaptureT().empty};if(!scan.open&&!requestId)throw{sheetMessage:arCaptureT().closed};}
      else parts=arSheetParts(p,f);}catch(error){out.innerHTML=`<p class="arinfo bad">${esc(arSheetError(error))}</p>`;return;}
    if (!requestId) requestId = typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : "monthly-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2);
    save(); busy = true; button.disabled = true;
    if(providerField)providerField.disabled=true;
    if(mode==="photo")capture?.setBusy(true);
    for (const field of fields) field.disabled = true;
    for (const control of f.querySelectorAll("input[type=file],select[name=photo_part],input[name=math]")) control.disabled = true;
    out.innerHTML = `<p class="arinfo">${S.grading}</p>`;
    try {
      const photoIds = mode==="typed"?[...photos].filter(([,partId])=>parts.some(part=>part.id === partId && part.answer && part.working)).map(([id])=>id):[];
      const payload=mode==="photo"?{scan_id:scan.id,provider:scan.provider||arVisionProvider(f),request_id:requestId,sheet_version:p.answerSheet.version,lang}:{parts,provider:arVisionProvider(f),request_id:requestId,sheet_version:p.answerSheet.version,photo_ids:photoIds,via_ocr:viaOcr,lang};
      const result = await cmApi("POST",`/problems/${p.id}/submit`,payload);
      if (!alive()) return;
      if (result.attempts) { p.attempts = result.attempts; root.querySelector("#arSheetAttempts").textContent = S.remaining(result.attempts.remaining); }
      accepted = !result.processing; save();
      out.innerHTML = result.processing ? `<p class="arinfo">${S.processing}</p>` : `<h4 class="arh4">${T.result}</h4>`+arResult(result,p)+`<p class="arnote">${attempts() ? S.next : S.exhausted}</p>`; arMath(out);
      if(mode==="photo")capture?.refresh(true);
    } catch (error) {
      if (!alive()) return;
      if (error?.code === "attempts_exhausted") { p.attempts = {limit:3,used:3,remaining:0}; root.querySelector("#arSheetAttempts").textContent=S.remaining(0); }
      out.innerHTML = `<p class="arinfo bad">${esc(arSheetError(error))}</p>`;
      if(mode==="photo"&&error?.code==="capture_changed"){requestId=null;accepted=false;save();capture?.refresh(true);}
    } finally {
      busy = false; if (alive()) { for (const field of fields) field.disabled = !attempts();
        for (const control of f.querySelectorAll("input[type=file],select[name=photo_part],input[name=math]")) control.disabled = !attempts() || (control.type === "file" && !ocrOn);
        if(mode==="photo")capture?.setBusy(false);updateButton(); }
    }
  };
}
function arMonthlyExperimentHtml(p) {
  if(p.answerSheet?.key!=="pressure-wave-experiment-v1")return `<div class="arstmt" id="arStmt">${arPublishedText(p.body)}</div>`;
  /* a reader language other than Korean or English goes along as tl: the frame is drawn in English and site-i18n.js swaps its text */
  const en=lang==="en",ui=typeof uiLang==="string"?uiLang:lang,tl=en&&ui!=="ko"&&ui!=="en"&&/^[a-z]{2}$/.test(ui)?"&tl="+ui:"";
  const src=`sim/monthly-pressure-wave/index.html?embed=1&id=${Number(p.id)}&lang=${en?"en":"ko"}${tl}&view=cmd`;
  return `<div class="ar-experiment" data-mode="problem">
    <div class="ar-experiment-toolbar" role="group" aria-label="${en?"Problem and apparatus view":"문제와 실험 화면"}">
      <button type="button" class="cmbtn sm" data-experiment-mode="problem" aria-pressed="true" aria-controls="arStmt">${en?"Problem":"문제"}</button>
      <button type="button" class="cmbtn sm" data-experiment-mode="lab" aria-pressed="false" aria-controls="arExperimentLab">${en?"Experiment":"실험"}</button>
      <button type="button" class="cmbtn sm ar-experiment-split" data-experiment-mode="split" aria-pressed="false" aria-controls="arStmt arExperimentLab">${en?"Side by side":"나란히 보기"}</button>
      <span>${en?"CMD apparatus · measurements saved to your account":"CMD 실험 장치 · 계정별 측정 기록 저장"}</span>
    </div>
    <div class="ar-experiment-workspace">
      <div class="arstmt" id="arStmt">${arPublishedText(p.body)}</div>
      <aside class="ar-experiment-lab" id="arExperimentLab" aria-label="${en?"Pressure-wave simulator":"압력파 시뮬레이터"}" hidden>
        <div class="ar-experiment-lab-title"><b>${en?"Experiment console":"실험 콘솔"}</b><span>waterhammer</span></div>
        <iframe title="${en?"Pressure-wave CMD experiment":"압력파 CMD 실험"}" data-experiment-src="${esc(src)}"></iframe>
        <p class="arnote">${en?"Record your tables, graphs and analysis on the answer sheet below. Your instrument records are linked when you submit.":"표·그래프·분석은 아래 답안지에 작성하세요. 제출 시 계측 기록도 함께 연결됩니다."}</p>
      </aside>
    </div>
  </div>`;
}
function arBindMonthlyExperiment(root,p,alive) {
  if(p.answerSheet?.key!=="pressure-wave-experiment-v1")return;
  const workspace=root.querySelector(".ar-experiment"),frame=workspace?.querySelector("iframe");if(!frame)return;
  const statement=workspace.querySelector("#arStmt"),lab=workspace.querySelector("#arExperimentLab"),buttons=[...workspace.querySelectorAll("[data-experiment-mode]")],wide=window.matchMedia("(min-width: 1200px)");
  let disposed=false,loaded=false,mode=wide.matches?"split":"problem";
  const valid=()=>!disposed&&alive()&&workspace.isConnected;
  const theme=()=>document.documentElement.dataset.theme==="dark"?"dark":"light";
  const syncTheme=()=>{if(!valid()){dispose();return;}if(loaded)frame.contentWindow?.postMessage({type:"haslalab-experiment-theme",theme:theme()},location.origin);};
  const show=next=>{
    if(!valid()){dispose();return;}
    mode=next==="split"&&!wide.matches?"lab":next;workspace.dataset.mode=mode;
    statement.hidden=mode==="lab";lab.hidden=mode==="problem";
    for(const button of buttons)button.setAttribute("aria-pressed",String(button.dataset.experimentMode===mode));
    if(mode!=="problem"&&!loaded){loaded=true;frame.src=frame.dataset.experimentSrc+"&theme="+theme();}
  };
  const resize=()=>{if(mode==="split"&&!wide.matches)show("lab");};
  const identity=()=>{if(!valid())dispose();};
  const observer=new MutationObserver(syncTheme);
  const dispose=()=>{
    if(disposed)return;disposed=true;observer.disconnect();wide.removeEventListener("change",resize);frame.removeEventListener("load",syncTheme);
    window.removeEventListener("hashchange",dispose);window.removeEventListener("pagehide",dispose);window.removeEventListener("storage",identity);window.removeEventListener("focus",identity);
    for(const button of buttons)button.onclick=null;
    if(loaded)frame.src="about:blank";
    if(ar.monthlyExperimentCleanup===dispose)ar.monthlyExperimentCleanup=null;
  };
  ar.monthlyExperimentCleanup?.();ar.monthlyExperimentCleanup=dispose;
  for(const button of buttons)button.onclick=()=>show(button.dataset.experimentMode);
  frame.addEventListener("load",syncTheme);observer.observe(document.documentElement,{attributes:true,attributeFilter:["data-theme"]});wide.addEventListener("change",resize);
  window.addEventListener("hashchange",dispose);window.addEventListener("pagehide",dispose);window.addEventListener("storage",identity);window.addEventListener("focus",identity);
  show(mode);
}
async function arProblem(root, alive, id,preloaded) {
  const pageAlive=alive,owner=cm.me?.id??cm.me?.username,base=typeof cmBase==="function"?cmBase():null,auth=typeof cmTok==="function"?cmTok():null;
  alive=()=>pageAlive()&&(cm.me?.id??cm.me?.username)===owner&&(typeof cmBase!=="function"||cmBase()===base)&&(typeof cmTok!=="function"||cmTok()===auth);
  ar.photoCleanup?.();
  ar.monthlyPhotoCleanup?.();
  ar.monthlyCaptureCleanup?.();
  ar.monthlyExperimentCleanup?.();
  const T = arT(), j = preloaded||await cmApi("GET", `/problems/${id}?lang=${lang}`); if (!alive()) return;
  const p = j.problem, now = Math.floor(Date.now() / 1000), ocrOn = j.health && j.health.ocr;
  if(j.vision||j.health?.vision)p.vision=j.vision||j.health.vision;
  root.innerHTML = `
    <div class="arcrumb"><a href="#/monthly/${esc(arPeriodId(p))}">← <span>${T.weekH}</span> ${esc(arPeriodLabel(p))}</a></div>
    <div class="arprob">
      <div class="arph"><span class="arno">${p.no}</span><div><h1>${esc(p.title)}</h1>
        <div class="armeta">${arProblemKindBadge(p)}<span>${arSubject(p.subject)}</span>${arLevel(p.level)}<span>${esc(tierName(p.level))}</span>
          <span>${p.points}${T.pts}</span>${p.answerSheet&&Number.isFinite(p.best)?`<span>${T.best} ${p.best} / ${p.points}${T.pts}</span>`:""}<span>${T.deadline} ${arDeadline(p.closes_at)}</span><span>${p.open ? `${T.closesIn} ${arLeft(p.closes_at - now)}` : T.closed}</span>${p.source && !p.answerSheet ? `<span>${esc(p.source)}</span>` : ""}</div></div></div>
      ${arMonthlyExperimentHtml(p)}
      ${p.criteria && p.closed ? `<div class="arcrit">${p.criteria.map((c) => `<span><b>${esc(arMonthlyPartNumber(p,c.id,c.display_id))}</b> ${esc(c.name)} · ${c.max}${T.pts}</span>`).join("")}</div>` : ""}
    </div>
    <div class="arpanel" id="arAns">
      ${p.answerSheet?.parts?.length ? arMonthlyAnswerHtml(p,ocrOn) : `<h3>${T.answer}</h3>
      ${!cm.me ? `<p class="arempty">${T.loginToSubmit}</p><a class="cmbtn pri" href="#/login" id="arLogin">${T.login}</a>` : p.kind === "short" ? `
        <form id="arF" class="arshort"><input name="a" inputmode="decimal" autocomplete="off" placeholder="${T.answerPh}" maxlength="60">${p.unit ? `<span>${esc(p.unit)}</span>` : ""}
          <button class="cmbtn pri" type="submit">${T.submit}</button></form>` : `
        <form id="arF" class="aressay">
          ${arMonthlyVisionHtml()}
          <div class="arocr">
            <label class="cmbtn sm ${ocrOn ? "" : "dis"}">📷 ${T.photo}<input type="file" accept="image/jpeg,image/png,image/webp" capture="environment" hidden ${ocrOn ? "" : "disabled"}></label>
            <label class="archk"><input type="checkbox" name="math" checked> ${T.mathMode}</label>
            <small>${ocrOn ? T.photoHint : T.ocrOff}</small>
          </div>
          <div class="arshot" hidden><img alt=""></div>
          <p class="arinfo" hidden></p>
          <textarea name="a" rows="12" maxlength="12000" placeholder="${esc(arLx(T.essayPh))}"></textarea>
          <div class="arprevh">${T.preview}</div><div class="arprev" id="arPrev"></div>
          <button class="cmbtn pri" type="submit">${T.submit}</button></form>`}`}
      <div id="arOut"></div>
    </div>
    ${p.mine && p.mine.length ? `<div class="arpanel"><h3>${T.mine}</h3>${p.mine.map((s) => `
      <details class="arsub"><summary><b>${s.status === "graded" ? s.score + " / " + p.points : T[s.status] || s.status}</b>
        <span>${cmFull(s.created_at)}</span>${s.via_ocr ? `<small>${T.viaOcr}</small>` : ""}${s.in_week ? "" : `<small>${T.practice}</small>`}</summary>
        ${arMonthlySavedAnswer(s,p)}${arResult(s, p)}</details>`).join("")}</div>` : ""}
    <div class="arpanel"><h3>${T.solution}</h3>${p.solution ? `<div class="arstmt" id="arSol">${arPublishedText(p.solution)}</div>` : `<p class="arempty">${T.solutionLater}</p>`}</div>`;
  arMath(root);
  arBindMonthlyExperiment(root,p,alive);
  arBindMonthlyPhotos(root,alive);
  const lg = root.querySelector("#arLogin"); if (lg) lg.onclick = () => { try { sessionStorage.setItem("hlCmBack", location.hash); } catch (e) {} };
  if (p.answerSheet?.parts?.length) { arBindMonthlyAnswer(root,p,alive,ocrOn); return; }
  const f = root.querySelector("#arF"); if (!f) return;
  const out = root.querySelector("#arOut"); let viaOcr = false,providerPinned=null;const photoIds=new Set();
  const ta = f.querySelector("textarea");
  if (ta) {
    const key = "hlArDraft" + id; try { ta.value = localStorage.getItem(key) || ""; } catch (e) {}
    const prev = root.querySelector("#arPrev"); let tm = 0;
    const upd = () => { prev.innerHTML = arText(ta.value); arMath(prev); try { localStorage.setItem(key, ta.value); } catch (e) {} };
    ta.oninput = () => { clearTimeout(tm); tm = setTimeout(upd, 350); }; upd();
    if (typeof attachMathEditor === "function") attachMathEditor([ta],"inline");
    arBindAnswerPhoto(f, alive, T, (text,_destination,result) => { const content=text.trim()?text:(lang==="en"?"[Graphical answer in attached photo]":"[첨부한 사진의 그림 답안]");ta.value = (ta.value.trim() ? ta.value.trim() + "\n\n" : "") + content; viaOcr = true;if(typeof result?.photo_id==="string"&&result.photo_id.length<=100)photoIds.add(result.photo_id);upd(); },{problemId:id,provider:()=>providerPinned||arVisionProvider(f),capabilities:j,onProviderPinned:value=>{providerPinned=value;const select=arVisionField(f);if(select){select.value=value;select.disabled=true;}},onBusy:value=>{const select=arVisionField(f);if(select)select.disabled=value||!!providerPinned;}});
  }
  f.onsubmit = async (e) => {
    e.preventDefault();if(!alive())return;const provider=providerPinned||arVisionProvider(f),providerField=arVisionField(f);if(p.kind!=="short"&&!arVisionAvailable(j,provider))return;
    const btn = f.querySelector("button[type=submit]"); btn.disabled = true;if(providerField)providerField.disabled=true;
    out.innerHTML = `<p class="arinfo">${T.grading}</p>`;
    try {
      const r = await cmApi("POST", `/problems/${id}/submit`, {answer: f.a.value, via_ocr: viaOcr, lang,...(p.kind!=="short"?{provider}:{}) ,...(photoIds.size?{photo_ids:[...photoIds]}:{})});
      if(!alive())return;
      out.innerHTML = `<h4 class="arh4">${T.result}</h4>` + arResult(r, p); arMath(out);
      if (ta && r.status === "graded") try { localStorage.removeItem("hlArDraft" + id); } catch (e) {}
      setTimeout(() => { if (alive()) arProblem(root, alive, id).then(() => { const o = root.querySelector("#arOut"); if (o) { o.innerHTML = `<h4 class="arh4">${T.result}</h4>` + arResult(r, p); o.scrollIntoView({block: "nearest"}); } }); }, 50);
    } catch (er) { if(alive()){out.innerHTML = `<p class="arinfo bad">${esc(arErr(er))}</p>`; btn.disabled = false;} }
    finally{if(alive()&&providerField)providerField.disabled=!!providerPinned;}
  };
}

/* ── rankings ── */
function arRankPerson(row, compact = false) {
  const T = arT(), nickname = String(row.nickname || ""), avatar = row.av || row.avatar;
  const picture = avatar && /^[A-Za-z0-9_-]{8,32}$/.test(avatar) ? cmAv(nickname, "ar-rank-avatar", avatar) :
    `<span class="cmav ar-rank-avatar ar-rank-avatar-default" aria-hidden="true"><svg viewBox="0 0 32 32" focusable="false"><circle cx="16" cy="11" r="5"/><path d="M6 28v-3a10 10 0 0 1 20 0v3z"/></svg></span>`;
  return `<a class="ar-rank-person" href="${esc(cmProfileHref(nickname))}" title="${esc(nickname)} · ${lang === "en" ? "View public profile" : "공개 프로필 보기"}">${picture}<span class="ar-rank-identity"><span class="ar-rank-name">${esc(nickname)}</span><span class="ar-rank-meta${compact ? "" : " ar-rank-mobile-meta"}">${arTier(row.lv)}${compact ? "" : `<span>${esc(row.solved)} ${T.solvedN}</span>`}</span></span></a>`;
}
async function arRank(root, alive, which,preloaded) {
  const T = arT(), scope = which === "all" ? "all" : "month";
  const j = preloaded||await cmApi("GET", "/rank?scope=" + scope + arPeriodQuery(which)); if (!alive()) return;
  const period = arPeriodId(j);
  root.innerHTML = `
    <div class="cmtop"><div><h1>${T.rankH}${period ? ` <span class="arwk">${esc(arPeriodLabel(period))}</span>` : ""}</h1><p>${T.rankSub}</p></div>
      <div class="cmseg"><a href="#/rank/month" class="${scope === "month" ? "on" : ""}">${T.rankWeek}</a><a href="#/rank/all" class="${scope === "all" ? "on" : ""}">${T.rankAll}</a></div></div>
    ${scope==="month"?arMonthlyRewardNotice(j.reward,period):""}<div class="arpanel ar-rank-panel">${j.rows.length ? `<table class="ar-rank-table"><caption>${T.rankH} · ${scope === "all" ? T.rankAll : esc(arPeriodLabel(period))}</caption><thead><tr><th scope="col" class="ar-rank-number">#</th><th scope="col" class="ar-rank-user">${T.nick}</th><th scope="col" class="ar-rank-tier">${T.tier}</th>
      <th scope="col" class="ar-rank-score">${scope === "all" ? T.rating : T.total}</th><th scope="col" class="ar-rank-solved-cell">${T.solved}</th></tr></thead>
      <tbody>${j.rows.map((r) => `<tr class="${cm.me && r.nickname === cm.me.nickname ? "armine" : ""}"><td class="ar-rank-number"><b class="ar-rank-position">${esc(r.rank)}</b></td><td class="ar-rank-user">${arRankPerson(r)}</td>
        <td class="ar-rank-tier">${arTier(r.lv)}</td><td class="ar-rank-score"><b>${esc(scope === "all" ? (r.rating ?? r.total) : r.total)}</b></td><td class="ar-rank-solved-cell">${esc(r.solved)}</td></tr>`).join("")}</tbody></table>`
      : `<p class="arempty">${T.empty}</p>`}</div>
    <p class="arfoot">${T.ratingHelp}</p>`;
}

/* ── my record ── */
/* ── the member's own pages: #/me is the profile (what you did, where you stand, what you have), #/me/settings holds
   every setting once, in groups (?section=profile|learning|login|privacy|plan|danger). Both read one /me/overview. ── */
const ME_T = {
  ko: {profile: "프로필", settings: "설정", edit: "프로필 편집", publicView: "공개 프로필 보기", joined: "가입", unique: "고유번호",
       ratingH: "월별 문제 레이팅", rating: "레이팅", rank: "전체 순위", solved: "만점 문제", total: "총점",
       noRating: "월별 문제를 1개 풀면 레이팅이 생깁니다.", goMonthly: "이번 달 문제 보기",
       recentH: "최근 결과", noRecent: "아직 제출한 월별 문제가 없습니다.", planH: "요금제·토큰", free: "무료",
       tokens: "AI 채점 토큰", tokenCost: "채점 1회 0.3 · 이론·실험 세트 0.5", history: "응시·채점 기록", buy: "토큰 충전", active: "진행 중",
       posts: "내가 쓴 글", newAcc: "가입했습니다. 닉네임은 로그인한 계정의 이름에서 가져왔습니다.", newAccGo: "설정에서 바꾸기",
       usernameOpen: "아이디를 직접 정할 수 있습니다.", usernameGo: "설정에서 정하기",
       menu: "설정 메뉴", back: "설정 목록", groups: {profile: "프로필", learning: "학습", login: "계정·로그인", privacy: "개인정보·AI", plan: "요금제·토큰", danger: "위험 구역", dev: "개발자"},
       lines: {profile: "사진, 닉네임, 공개 프로필", learning: "하루 목표, 나라, 선생님 확인", login: "연결된 로그인, 비밀번호, 기기", privacy: "학습 데이터 동의, 약관",
               plan: "AI 채점 토큰, 기록, 친구 초대", danger: "계정 삭제", dev: "모델 테스트, 운영 가이드, 통계"},
       avatar: "프로필 사진", avatarHelp: "JPG · PNG · WebP. 정사각형으로 잘라 씁니다.", nickname: "닉네임", username: "아이디",
       publicH: "공개 학습 프로필", learningH: "하루 목표와 나라", teacherH: "선생님 확인", linkedH: "연결된 로그인", eduHelp: "HaslaEdu(수능·내신, 논술)도 이 계정 하나로 씁니다. 같은 아이디나 같은 소셜 로그인으로 들어가면 됩니다.", eduOpen: "HaslaEdu 열기",
       securityH: "비밀번호·복구 이메일", recover: "비밀번호를 잊었을 때", devicesH: "로그인된 기기",
       devicesHelp: "기기를 잃어버렸거나 다른 곳에 로그인한 채로 두었다면, 이 기기를 뺀 모든 기기에서 로그아웃하세요.",
       logoutOthers: "다른 기기에서 모두 로그아웃", signOut: "이 기기에서 로그아웃", tokensH: "AI 채점 토큰", inviteH: "친구 초대",
       deleteH: "계정 삭제", noPw: "첫 비밀번호를 만들려면 아래 ‘비밀번호·복구 이메일’에서 복구 이메일을 확인해 주세요."},
  en: {profile: "Profile", settings: "Settings", edit: "Edit profile", publicView: "View public profile", joined: "Joined", unique: "unique identifier",
       ratingH: "Monthly Problems rating", rating: "Rating", rank: "Overall rank", solved: "Full marks", total: "Total",
       noRating: "Solve one Monthly Problem to get a rating.", goMonthly: "See this month's problems",
       recentH: "Recent results", noRecent: "No Monthly Problem submissions yet.", planH: "Plan and tokens", free: "Free",
       tokens: "AI grading tokens", tokenCost: "0.3 per grading · 0.5 for a theory + experiment set", history: "Attempts & grading history", buy: "Get tokens", active: "In progress",
       posts: "My posts", newAcc: "Welcome! Your nickname was taken from the account you signed in with.", newAccGo: "Change it in Settings",
       usernameOpen: "You can choose your own username.", usernameGo: "Choose it in Settings",
       menu: "Settings menu", back: "All settings", groups: {profile: "Profile", learning: "Learning", login: "Account & sign-in", privacy: "Privacy & AI", plan: "Plan & tokens", danger: "Danger zone", dev: "Developer"},
       lines: {profile: "Picture, nickname, public profile", learning: "Daily goal, country, teacher verification", login: "Sign-in methods, password, devices", privacy: "Learning-data consent, terms",
               plan: "AI grading tokens, history, invites", danger: "Delete the account", dev: "Model test, operations guide, statistics"},
       avatar: "Profile picture", avatarHelp: "JPG, PNG or WebP, cropped to a square.", nickname: "Nickname", username: "Username",
       publicH: "Public learning profile", learningH: "Daily goal and country", teacherH: "Teacher verification", linkedH: "Sign-in methods", eduHelp: "HaslaEdu (Korean school exams and essay practice) uses this same account. Sign in there with the same username or the same social sign-in.", eduOpen: "Open HaslaEdu",
       securityH: "Password and recovery email", recover: "Forgot your password", devicesH: "Signed-in devices",
       devicesHelp: "Lost a device, or signed in somewhere you no longer use? End every other session; this device stays signed in.",
       logoutOthers: "Sign out on other devices", signOut: "Sign out on this device", tokensH: "AI grading tokens", inviteH: "Invite friends",
       deleteH: "Delete account", noPw: "To create your first password, verify a recovery email under ‘Password and recovery email’ below."}};
const meT = () => ME_T[lang === "en" ? "en" : "ko"];
const ME_GROUPS = ["profile", "learning", "login", "privacy", "plan", "danger"];
const ME_ICON = {back: '<svg class="ds-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>',
  next: '<svg class="ds-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18l6-6-6-6"/></svg>'};
/* the tabs shared by the profile and the settings */
function meTabs(current) {
  const M = meT();
  return `<div role="navigation" class="ds-tabs me-tabs" aria-label="${M.profile} · ${M.settings}"><a href="#/me"${current === "me" ? ' aria-current="page"' : ""}>${M.profile}</a><a href="#/me/settings"${current === "settings" ? ' aria-current="page"' : ""}>${M.settings}</a><a href="#/classes">${lang === "en" ? "Classes" : "학급·동아리"}</a></div>`;
}
function meHead(j, compact) {
  const M = meT(), me = cm.me, joined = me.created_at ? cmFull(me.created_at).slice(0, 10) : "";
  return `<div class="me-head${compact ? " compact" : ""}"><span class="me-av" id="meAv">${cmAv(me.nickname, "l", me.avatar)}</span>
    <div class="me-id"><h1 id="meName">${esc(me.nickname)}</h1><p class="me-sub">@${esc(me.username)}${me.username_kind === "generated" ? ` · ${M.unique}` : ""}${joined ? ` · ${M.joined} ${joined}` : ""}${me.role === "admin" ? ' · <span class="ds-chip">admin</span>' : ""}</p>
      ${j ? `<p class="me-chips"><span class="ds-chip">${lang === "en" ? "Monthly" : "월별"} ${arTier(j.lv)}${j.rating ? ` · ${j.rating}` : ""}</span></p>` : ""}</div>
    ${compact ? "" : `<div class="me-acts"><a class="ds-btn secondary sm" href="#/me/settings?section=profile">${M.edit}</a><a class="ds-btn ghost sm" href="#/community/user/${encodeURIComponent(me.nickname)}">${M.publicView}</a></div>`}</div>`;
}
async function arMe(root, alive,overview) {
  const T = arT(), M = meT();
  if (!cm.me) { try { sessionStorage.setItem("hlCmBack", "#/me"); } catch (e) {} location.hash = "#/login"; return; }
  overview=overview||await arMeOverview();if(!alive())return;
  const j = overview.stats;
  j.lv = j.lv || 0; j.rating = j.rating || 0;               // a server from before the rating sends neither
  const fresh = (() => { let n = false; try { n = sessionStorage.getItem("hlArNew") === "1"; sessionStorage.removeItem("hlArNew"); } catch (e) {} return n; })();
  const at = j.tierAt || [], lo = j.lv >= 1 ? at[j.lv - 1] : 0, hi = at[j.lv];
  const prog = hi == null ? "" : (() => { const f = Math.max(0, Math.min(1, (j.rating - lo) / (hi - lo)));
    return `<div class="me-prog"><div class="me-prog-h">${arTier(j.lv)}<span>${lang === "en" ? `<b>${hi - j.rating}</b> to ${tierName(j.lv + 1)}` : `${tierName(j.lv + 1)}까지 <b>${hi - j.rating}</b>`}</span></div>
      <div class="me-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(f * 100)}" aria-label="${esc(tierName(j.lv + 1))}"><i style="width:${(f * 100).toFixed(1)}%"></i></div></div>`; })();
  const status = (s) => s.status === "graded" ? `<span class="ds-chip ok">${s.score} / ${s.points}</span>` : `<span class="ds-chip warn">${T[s.status] || esc(s.status)}</span>`;
  const lab = (ar.health || overview.health || {}).lab;
  root.innerHTML = `<div class="me-page">
    ${meHead(j)}
    ${meTabs("me")}
    ${fresh ? `<aside class="ds-banner"><p>${M.newAcc} <a href="#/me/settings?section=profile">${M.newAccGo}</a></p></aside>` : ""}
    ${cm.me.username_setup_available ? `<aside class="ds-banner"><p>${M.usernameOpen} <a href="#/me/settings?section=profile">${M.usernameGo}</a></p></aside>` : ""}
    <div class="me-grid"><div class="me-col">
      <div id="meToday" class="me-slot"></div><div id="meHeat" class="me-slot"></div>
      <section class="ds-card" aria-labelledby="meRatingH"><div class="ds-card-h"><h2 id="meRatingH">${M.ratingH}</h2><a href="#/rank">${lang === "en" ? "Ranking" : "랭킹"}</a></div>
        ${j.subs.length || j.rating ? `<div class="me-stats"><div class="ds-stat"><b>${j.rating}</b><span>${M.rating}</span></div><div class="ds-stat"><b>${j.rank || "–"}</b><span>${M.rank}</span></div>
          <div class="ds-stat"><b>${j.solved}</b><span>${M.solved}</span></div><div class="ds-stat"><b>${j.total}</b><span>${M.total}</span></div></div><div id="meRatingGraph"></div>${prog}`
        : `<p class="ds-empty">${M.noRating} <a href="#/monthly">${M.goMonthly}</a></p>`}</section>
      <div id="meSkills" class="me-slot"></div>
    </div><div class="me-col">
      ${lab ? `<section class="ds-card" id="arLabMe" aria-labelledby="mePlanH"><div class="ds-card-h"><h2 id="mePlanH">${M.planH}</h2><span class="ds-chip">${M.free}</span></div>
        <ul class="ds-list"><li class="ds-row"><span class="ds-row-main"><span>${M.tokens}</span><small>${M.tokenCost}</small></span><span class="me-num"><b>${overview.tokens}</b></span></li>
        ${overview.active ? `<li><a class="ds-row" href="#/lab"><span class="ds-row-main"><span>${M.active}</span><small>${esc(overview.active.comp.toUpperCase())} ${overview.active.year} · ${esc(LBT[lang === "en" ? "en" : "ko"].st[overview.active.status] || overview.active.status)}</small></span>${ME_ICON.next}</a></li>` : ""}</ul>
        <p class="me-btns"><a class="ds-btn secondary sm" href="#/plus">${lang === "en" ? "Plus" : "플러스"}</a><a class="ds-btn secondary sm" href="#/lab">${M.buy}</a><a class="ds-btn ghost sm" href="#/lab">${M.history}</a></p></section>` : ""}
      <div id="meBadges" class="me-slot"></div>
      <section class="ds-card" aria-labelledby="meRecentH"><div class="ds-card-h"><h2 id="meRecentH">${M.recentH}</h2></div>
        ${j.subs.length ? `<ul class="ds-list">${j.subs.map((s) => `<li><a class="ds-row" href="#/monthly/p/${s.problem_id}"><span class="ds-row-main"><b>${s.no}. ${esc(lang === "en" ? s.title_en : s.title_ko)}</b><small>${esc(arPeriodLabel(s))} · ${cmShort(s.created_at)}</small></span>${status(s)}</a></li>`).join("")}</ul>`
        : `<p class="ds-empty">${M.noRecent}</p>`}</section>
      <section class="ds-card"><ul class="ds-list">
        <li><a class="ds-row" href="#/workshop"><span class="ds-row-main"><span>${lang === "en" ? "Workshop" : "워크샵"}</span><small>${lang === "en" ? "Make problems, papers and classes" : "문제·시험지·수업 만들기"}</small></span>${ME_ICON.next}</a></li>
        <li><a class="ds-row" href="#/community/user/${encodeURIComponent(cm.me.nickname)}"><span class="ds-row-main"><span>${M.posts}</span></span>${ME_ICON.next}</a></li>
        <li><a class="ds-row" href="#/me/settings?section=learning"><span class="ds-row-main"><span>${M.groups.learning}</span><small>${M.lines.learning}</small></span>${ME_ICON.next}</a></li>
        <li><a class="ds-row" href="#/me/settings?section=login"><span class="ds-row-main"><span>${M.groups.login}</span><small>${M.lines.login}</small></span>${ME_ICON.next}</a></li></ul></section>
    </div></div></div>`;
  /* today, the activity, the rating graph, unit skills and badges (profile-view.js): read after the page is drawn */
  if (window.HL_PROFILE?.mountMe) {
    let storage = null; try { storage = window.localStorage; } catch (e) {}
    window.HL_PROFILE.mountMe(root, {overview, alive, api: (m, p) => cmApi(m, p), storage, lang: lang === "en" ? "en" : "ko",
      tierName: (lv, group) => group ? (arT().tiers[tierKey(lv)] || "") : tierName(lv), leagueView: window.HL_LEAGUE_VIEW, paths: window.HL_LEARN_PATH}).catch(() => {});
  }
}

/* #/me/settings: a list of groups (the left column on wide screens, the whole page on a phone with no section chosen),
   and the chosen group's card. Each group shows its rows only; nothing else on the page loads with it. */
function meSection() {
  const s = new URLSearchParams(location.hash.split("?")[1] || "").get("section") || "";
  return ME_GROUPS.includes(s) || (s === "dev" && cm.me?.role === "admin") ? s : "";
}
async function arSettings(root, alive, overview) {
  const T = arT(), M = meT(), C = CMT[lang];
  if (!cm.me) { try { sessionStorage.setItem("hlCmBack", "#/me/settings"); } catch (e) {} location.hash = "#/login"; return; }
  overview = overview || await arMeOverview(); if (!alive()) return;
  const chosen = meSection(), sec = chosen || "profile", groups = ME_GROUPS.concat(cm.me.role === "admin" ? ["dev"] : []);
  const row = (main, end, cls) => `<div class="ds-row${cls ? " " + cls : ""}"><span class="ds-row-main">${main}</span>${end || ""}</div>`;
  const body = {
    profile: () => `
      <div class="set-item" id="arAv"><h3>${M.avatar}</h3>${row(`<span class="me-av-row"><span id="setAvBox">${cmAv(cm.me.nickname, "l", cm.me.avatar)}</span><small>${M.avatarHelp}</small></span>`,
        `<span class="me-btns"><label class="ds-btn secondary sm">${C.avatarPick}<input type="file" accept="image/jpeg,image/png,image/webp" hidden></label><button class="ds-btn ghost sm" type="button" data-del ${cm.me.avatar ? "" : "hidden"}>${C.avatarDel}</button></span>`)}<p class="cmerr" role="status"></p></div>
      <form class="set-item" id="arNick"><h3><label for="arNickIn">${M.nickname}</label></h3>
        <div class="set-inline"><input id="arNickIn" name="n" value="${esc(cm.me.nickname)}" required minlength="2" maxlength="16" autocomplete="nickname"><button class="ds-btn primary sm">${T.change}</button></div>
        <small class="set-help">${C.nicknameHelp}</small><span class="cmnick"></span><span class="arinfo" role="status"></span></form>
      ${cm.me.username_setup_available ? `<div class="set-item"><h3>${M.username}</h3><div id="arUsernameSetup"></div></div>` : ""}
      <div class="set-item" id="cmCountry"></div>
      <div class="set-item" id="cmIdentity"></div>
      <div class="set-item" id="hlgProfile"></div>
      <div class="set-item" id="hlOlyBadge"></div>`,
    learning: () => `<div class="set-item" id="setLang"></div><div class="set-item" id="ppPurpose"></div><div class="set-item" id="cmLearning" data-learning></div><div class="set-item" id="hlgTeacher"></div><div class="set-item" id="hnSetting"></div>`,
    login: () => `
      <div class="set-item"><h3>${M.linkedH}</h3><div id="arIds" class="arids"></div></div>
      <div class="set-item"><h3>HaslaEdu</h3><p class="set-help">${M.eduHelp}</p><p class="me-btns"><a class="ds-btn secondary sm" href="https://haslaedu.kr/" target="_blank" rel="noopener">${M.eduOpen} ↗</a></p></div>
      <div class="set-item" id="arSecurity"></div>
      <div class="set-item" data-sessions><h3>${M.devicesH}</h3><p class="set-help">${M.devicesHelp}</p>
        <p class="me-btns"><button type="button" class="ds-btn secondary sm" id="cmLogoutOthers">${M.logoutOthers}</button><button type="button" class="ds-btn ghost sm" id="arLogout">${M.signOut}</button></p><p class="set-help" id="cmLogoutOthersMsg" role="status"></p></div>`,
    privacy: () => `<div class="set-item" id="arTrain"></div><div class="set-item" id="cmAiTrain"></div><div class="set-item" id="cmScanTrain"></div>`,
    plan: () => `
      <div class="set-item" id="arLabMe"><h3>${M.tokensH}</h3>${row(`<span>${M.tokens}</span><small>${M.tokenCost}</small>`, `<span class="me-num"><b>${overview.tokens ?? 0}</b></span>`)}
        ${overview.active ? row(`<span>${M.active}</span><small>${esc(overview.active.comp.toUpperCase())} ${overview.active.year}</small>`, `<a class="ds-btn ghost sm" href="#/lab">${LBT[lang === "en" ? "en" : "ko"].resume}</a>`) : ""}
        <p class="me-btns"><a class="ds-btn primary sm" href="#/plus">${lang === "en" ? "Plus" : "플러스"}</a><a class="ds-btn secondary sm" href="#/lab">${M.buy}</a><a class="ds-btn ghost sm" href="#/lab">${M.history}</a></p></div>
      <div class="set-item"><h3>${M.inviteH}</h3><div id="hlgRef"></div></div>`,
    danger: () => `<div class="set-item"><h3>${M.deleteH}</h3><p class="set-help">${C.delAccHelp}</p><p class="me-btns"><button class="ds-btn danger sm" type="button" id="cmDelAcc">${C.delAcc}</button></p></div>`,
    dev: () => `<div role="navigation" class="set-item" aria-label="${M.groups.dev}"><ul class="ds-list">${[["#/lab/model-test", lang === "en" ? "Model test" : "모델 테스트"], ["#/lab/server-guide", lang === "en" ? "Server & operations guide" : "서버 구조·운영 가이드"],
      ["#/lab/admin-stats", lang === "en" ? "Site statistics" : "사이트 통계"], ["#/admin/teachers", lang === "en" ? "Teacher verification" : "선생님 확인"], ["#/admin/badges", lang === "en" ? "Olympiad badge review" : "올림피아드 배지 심사"]].map(([h, l]) => `<li><a class="ds-row" href="${h}"><span class="ds-row-main"><span>${l}</span></span>${ME_ICON.next}</a></li>`).join("")}</ul></div>`
  };
  root.innerHTML = `<div class="me-page me-settings${chosen ? " has-section" : ""}">
    ${meHead(null, true)}
    ${meTabs("settings")}
    <div class="set-layout">
      <div role="navigation" class="set-nav" aria-label="${M.menu}"><ul class="ds-list">${groups.map((g) => `<li><a class="ds-row${g === "danger" ? " set-danger" : ""}" href="#/me/settings?section=${g}"${g === sec ? ' aria-current="page"' : ""}><span class="ds-row-main"><b>${M.groups[g]}</b><small>${M.lines[g]}</small></span>${ME_ICON.next}</a></li>`).join("")}</ul>
        <ul class="ds-list set-about" aria-label="${lang === "en" ? "About HaslaLab" : "하슬라랩 정보"}">${[["#/about", lang === "en" ? "About HaslaLab" : "하슬라랩 소개"], ["#/support", lang === "en" ? "Support" : "후원과 참여"],
          ["terms.html" + (lang === "en" ? "#en" : ""), lang === "en" ? "Terms" : "이용약관"], ["privacy.html" + (lang === "en" ? "#en" : ""), lang === "en" ? "Privacy" : "개인정보 처리방침"]].map(([h, l]) => `<li><a class="ds-row" href="${h}"><span class="ds-row-main"><span>${l}</span></span>${ME_ICON.next}</a></li>`).join("")}</ul></div>
      <section class="ds-card set-group${sec === "danger" ? " set-danger" : ""}" id="set-${sec}" data-group="${sec}" aria-labelledby="setH">
        <a class="set-back" href="#/me/settings">${ME_ICON.back}${M.back}</a>
        <h2 id="setH">${M.groups[sec]}</h2>${body[sec]()}</section>
    </div></div>`;
  const G = window.HL_GROWTH;
  if (sec === "profile") {
    cmAvatarForm(root.querySelector("#arAv"), () => { for (const s of ["#setAvBox", "#meAv"]) { const b = root.querySelector(s); if (b) b.innerHTML = cmAv(cm.me.nickname, "l", cm.me.avatar); } });
    const nf = root.querySelector("#arNick"), nickFree = cmNickCheck(nf.n, nf.querySelector(".cmnick"), cm.me.nickname);
    nf.onsubmit = async (e) => { e.preventDefault(); const info = nf.querySelector(".arinfo"); info.textContent = "";
      if (await nickFree() === false) { info.textContent = cmErr({code: "nickname_taken"}); return; }
      try { const r = await cmApi("PATCH", "/me", {nickname: nf.n.value.trim()}); cm.me.nickname = r.nickname; nf.n.value = r.nickname; info.textContent = T.done; arChip();
        const h = root.querySelector("#meName"); if (h) h.textContent = r.nickname; } catch (er) { info.textContent = arErr(er); } };
    if (cm.me.username_setup_available && typeof cmAccountUsername === "function") cmAccountUsername(root.querySelector("#arUsernameSetup"), () => { if (alive()) arMount(); });
    if (typeof cmCountrySettings === "function") cmCountrySettings(root.querySelector("#cmCountry"), alive); else root.querySelector("#cmCountry")?.remove?.();
    if (typeof cmIdentitySettings === "function") cmIdentitySettings(root.querySelector("#cmIdentity"), alive); else root.querySelector("#cmIdentity")?.remove?.();
    const pub = root.querySelector("#hlgProfile"); if (G?.mountProfileToggle) G.mountProfileToggle(pub, alive); else pub?.remove?.();
    const oly = root.querySelector("#hlOlyBadge"); if (window.HL_OLYBADGE) HL_OLYBADGE.mountSettings(oly, alive); else oly?.remove?.();
  }
  if (sec === "learning") {
    arLangSetting(root.querySelector("#setLang"));
    if (typeof cmPurposeSettings === "function") cmPurposeSettings(root.querySelector("#ppPurpose"), alive);
    if (window.HL_HANEUL) HL_HANEUL.wireSettings(root.querySelector("#hnSetting")); else root.querySelector("#hnSetting")?.remove?.();
    if (typeof cmLearningSettings === "function") cmLearningSettings(root.querySelector("#cmLearning"), alive);
    const t = root.querySelector("#hlgTeacher"); if (G?.mountTeacher) G.mountTeacher(t, alive); else t?.remove?.();
  }
  if (sec === "login") {
    try {
      const idj = {identities: overview.identities || [], providers: overview.providers || ar.health?.oauth || [], has_pw: overview.has_password}, have = idj.identities.map((x) => x.provider), box = root.querySelector("#arIds");
      const name = (p) => (T.oauthWith[p] || p).replace(/로 계속하기|Continue with /g, "");
      box.innerHTML = `<div class="oauth">${[...new Set(arProvs().concat(have))].map((p) => have.includes(p) ? `<span class="${p}">${OAUTH_ICON[p]}${name(p)} · ${T.connected}</span>`
        : idj.providers.includes(p) && arProvs().includes(p) ? `<a href="#" data-p="${p}" class="${p}">${OAUTH_ICON[p]}${name(p)} · ${T.link}</a>` : "").join("")}</div>
        ${idj.has_pw ? "" : `<p class="set-help">${M.noPw}</p>`}`;
      for (const a of box.querySelectorAll("a[data-p]")) a.onclick = async (e) => { e.preventDefault(); try { const t = await cmApi("POST", "/oauth/ticket"); sessionStorage.setItem("hlCmBack", "#/me/settings?section=login"); arOauthStart(a.dataset.p, t.ticket); } catch (er) { cmToast(arErr(er)); } };
    } catch (e) {}
    const security = root.querySelector("#arSecurity");
    if (typeof cmAccountSecurity === "function") cmAccountSecurity(security, {lazy: true});
    else if (security) security.innerHTML = `<h3>${M.securityH}</h3><p class="set-help">${lang === "en" ? "Open the recovery page or refresh to manage account security." : "계정 보안 설정은 새로고침한 뒤 이용하거나 복구 페이지를 열어 주세요."}</p><a class="ds-btn secondary sm" href="account.html?lang=${lang === "en" ? "en" : "ko"}#/forgot-password">${M.recover}</a>`;
    root.querySelector("#cmLogoutOthers").onclick = async (e) => { const b = e.currentTarget, msg = root.querySelector("#cmLogoutOthersMsg"); b.disabled = true;
      try { const r = await cmApi("POST", "/logout/others"); msg.textContent = lang === "en" ? `Done: ${r.ended} other session(s) ended.` : `완료: 다른 기기 ${r.ended}곳에서 로그아웃했습니다.`; }
      catch (er) { msg.textContent = lang === "en" ? "Could not complete. Try again." : "처리하지 못했습니다. 다시 시도하세요."; } finally { b.disabled = false; } };
    root.querySelector("#arLogout").onclick = async () => { try { await cmApi("POST", "/logout"); } catch (e) {} cmTok(null); cm.me = null; location.hash = "#/"; arChip(); };
  }
  if (sec === "privacy") {
    /* the optional training consents (index.html); an older cached page without them just drops the rows */
    const train = root.querySelector("#arTrain"); if (typeof cmTrainToggle === "function") cmTrainToggle(train, overview.user || {}); else train?.remove?.();
    const ai = root.querySelector("#cmAiTrain"); if (typeof cmAiTrainToggle === "function") cmAiTrainToggle(ai); else ai?.remove?.();
    const sc = root.querySelector("#cmScanTrain"); if (typeof cmScanTrainToggle === "function") cmScanTrainToggle(sc); else sc?.remove?.();
  }
  if (sec === "plan") {
    if (!(ar.health || overview.health || {}).lab) root.querySelector("#arLabMe")?.remove?.();
    const ref = root.querySelector("#hlgRef"); if (G?.mountReferral) G.mountReferral(ref, alive); else ref?.closest?.(".set-item")?.remove?.();
  }
  if (sec === "danger") root.querySelector("#cmDelAcc").onclick = async () => {
    if (!confirm(C.confirmDelAcc)) return;
    try { await cmApi("DELETE", "/me"); cmTok(null); cm.me = null; location.hash = "#/"; arChip(); }
    catch (e) {
      /* deleting needs a sign-in from the last 15 minutes: sign out here, sign in again, and come back to this group */
      if (e && e.code === "recent_login_required" && confirm(cmErr(e) + (lang === "ko" ? "\n지금 다시 로그인할까요?" : "\nSign in again now?"))) {
        try { await cmApi("POST", "/logout"); } catch (x) {} cmTok(null); cm.me = null;
        try { sessionStorage.setItem("hlCmBack", "#/me/settings?section=danger"); } catch (x) {} location.hash = "#/login"; return; }
      cmToast(cmErr(e)); }
  };
  if (chosen) root.querySelector(".set-group")?.scrollIntoView?.({block: "nearest"});
}

/* ── exam mode: tokens, exams, marks ── */
const LBT = {
  ko: {h: "응시·채점 기록", sub: "실전 응시는 회차별 제한 시간에 맞춰 진행합니다. 이미 푼 답안은 시간 제한 없이 채점·첨삭만 받을 수 있습니다. 채점·첨삭은 한 시험 0.3토큰, 이론·실험 세트 합계 0.5토큰입니다.",
       tokens: (n) => `남은 실전 토큰 <b>${n}</b>개`, ledger: "토큰 기록", all: "응시·채점 기록", mine: "내 기록", none: "아직 응시·채점 기록이 없습니다.",
       start: "시작", grade: "채점 · 첨삭", half: "이전 채점 비용 (0.5)", grant: "받음", revoke: "회수", refund: "돌려받음", purchase: "구매", ad: "광고 시청 3회", cancel: "구매 환불",
       shopH: "토큰 충전", consent: "구매 안내를 읽었고, 만 19세 미만이면 보호자의 동의를 받았습니다.",
       buyNote: "카드 · 간편결제(토스페이먼츠). 쓰지 않은 토큰은 구매 후 7일 안에 환불을 요청할 수 있습니다(커뮤니티 문의). 토큰은 실전 답안과 별도 제출 답안의 채점·첨삭에 사용합니다.",
       payOff: "결제는 준비 중입니다.", tabP: "해외 카드 · USD", tabT: "국내 결제 · 원", tokU: () => "토큰", per: (x) => `개당 ${x}`, save: (p) => `${p}% 절약`,
       payTotal: "결제 금액", payNow: (x) => `${x} 결제하기`, methodsP: "Visa · Mastercard · AMEX · PayPal · Apple Pay · Google Pay", methodsT: "신용 · 체크카드 · 토스페이 · 카카오페이 · 네이버페이",
       morP: "결제는 Paddle.com이 판매자(Merchant of Record)로 처리하며, 현지 통화와 세금은 결제창에 표시됩니다. 쓰지 않은 토큰은 구매 후 14일 안에 환불을 요청할 수 있습니다.",
       payErr: "결제창을 열지 못했습니다. 잠시 뒤 다시 시도해 주세요.", payCfg: "결제 설정이 아직 끝나지 않아 결제창을 열 수 없습니다. 잠시 뒤 다시 시도해 주세요.", consentNeed: "구매 안내에 동의해 주세요.", adH: "광고 보고 충전", adWatch: "광고 보기", adParts: (k) => `광고 1편 = 토큰 1/3 · 지금 ${k}/3`,
       adNote: (d) => `휴대폰에서만 볼 수 있습니다. 하루 ${d}편까지(토큰 ${Math.floor(d / 3) || "1/3"}개분).`, adLoading: "광고를 불러오는 중…", adNone: "지금은 보여 줄 광고가 없습니다. 잠시 뒤 다시 시도해 주세요.",
       adMobile: "보상형 광고는 휴대폰 화면에서만 지원됩니다. 휴대폰으로 이 페이지를 열어 주세요.", adGot: (k, n) => `토큰 1/3을 받았습니다 (${k}/3)${n ? ` · 토큰 ${n}개` : ""}`, adToken: "광고 3편을 다 봐서 토큰 1개를 받았습니다!",
       adClosed: "광고를 끝까지 보지 않아 보상이 없습니다.", adDaily: (d) => `오늘은 광고를 ${d}편 다 보셨습니다. 내일 다시 오세요.`, adOff: "광고 충전은 준비 중입니다.", resume: "이어하기", active: "진행 중인 시험", total: "총점", pages: "보낸 쪽",
       st: {running: "실험 중", scanning: "스캔 중", grading: "채점 중", graded: "채점 완료", pending: "채점 대기", error: "채점 오류", empty: "제출 없음", ended: "채점 안 함", cancelled: "채점 취소됨"},
       payH: "채점 · 첨삭 받기", payNote: "채점하지 않고 끝낸 시험입니다. 보낸 답안은 7일 동안 보관되며, 그 안에 0.3토큰으로 채점과 첨삭(총평 · 고칠 습관 · 글씨)을 받을 수 있습니다.", payBtn: "0.3토큰으로 채점받기", payBusy: "채점하는 중… (1–2분)", payNo: "채점에 필요한 실전 토큰이 부족합니다. 위 «토큰 충전»에서 충전하세요.",
       why: {ocr_failed: "사진 원문을 읽지 못해 점수를 보류했습니다. 답안을 확인하고 재촬영 또는 검토가 필요합니다.", ocr_structure: "사진 원문은 보관했지만 풀이 구조를 확인하지 못해 점수를 보류했습니다. 관리자 검토가 필요합니다.", no_scheme: "이 실험의 채점 기준이 아직 등록되지 않아 관리자가 채점합니다.", no_grader: "AI 채점기가 연결되지 않아 관리자가 채점합니다.", no_solution: "이 실험은 공식 솔루션 파일이 없어 채점 기준표를 만들 수 없습니다.", no_official_points: "공식 해설에 배점이 없어 수치 점수를 확정하지 않았습니다."},
       err: "채점 서버가 응답하지 않았습니다. 관리자가 다시 채점합니다.", empty: "이 실험에서 보낸 쪽이 없습니다.", sol: "풀이 · 채점 기준", answer: "답안지", working: "Working sheet",
       del: "이 기록 지우기", delQ: "이 시험 기록과 사진을 지울까요? 토큰은 돌아오지 않습니다.", howGet: "응시는 무료이고, 실전 답안이나 이미 푼 답안의 채점·첨삭을 요청할 때 토큰을 씁니다. 토큰은 위 «토큰 충전»에서 사거나 광고로 모을 수 있습니다.",
       admin: "실전 모드 관리", grantH: "토큰 주기 / 회수 / 설정", user: "아이디 또는 닉네임", delta: "개수 (+2, -1 또는 설정값)", modeAdd: "더하기/빼기", modeSet: "이 개수로 설정", reLogin: "보안을 위해 다시 로그인한 뒤 해 주세요.", look: "조회", rubH: "채점 기준 (실험별)", load: "불러오기",
       queue: "채점 대기 시험", give: "점수 주기", regrade: "AI로 다시 채점", points: "만점",
       reportH: "성적표", examNo: "수험번호", cand: "응시자", exam: "시험", date: "응시일", pct: "백분율", rank: "순위", rankV: (k, n) => `${n}명 중 ${k}위`, top: "상위", avg: "응시자 평균", max: "최고",
       retryNote: "다시 응시한 시험입니다. 순위는 다른 응시자들의 첫 응시와 비교한 것입니다.", examList: "시험 목록",
       item: "채점 항목", evid: "근거", rulesH: "적용 규정", by: {code: "범위·검증", model: "AI 판단"}, sheetA: "답안지", sheetW: "연습지", page: "쪽",
       regH: "채점 규정", regNote: "엄격 채점: 읽을 수 없는 것은 응시자 책임이며 다시 읽어 주지 않습니다.", noSol: "이 실험은 공식 솔루션 파일이 없어 채점 기준표를 만들 수 없습니다.",
       rvH: "총평", rvGood: "잘한 점", rvHabits: "고쳐야 할 습관", rvHand: "글씨", rvPres: "답안 구성", rvRate: {clear: "또렷함", readable: "읽을 만함", hard: "알아보기 어려움"}, rvPages: "쪽",
       ref: "기준", refSave: "기준 점수 저장", refNote: "관리자만 보입니다: 사람이 매긴 기준 점수 — AI 채점 정확도 측정에 씁니다.", purged: "보관 기간이 지나 사진을 지웠습니다.",
       mH: "채점 비용 · 시간 · 정확도", mDays: "최근 30일", mExam: "시험 1회당", mUsd: "비용", mTok: "토큰 (입력 / 출력)", mCalls: "AI 호출", mTime: "채점 시간", mWait: "제출→채점 완료",
       mStep: "단계별", mAcc: "정확도 (관리자 기준 점수와 비교)", mMae: "문항당 평균 차이", mExact: "일치한 문항", mTaskDiff: "실험 총점 차이 (만점 대비)", mItems: "비교한 문항",
       mStore: "답안 사진", mKeep: (h) => h == null ? "보관 중 (파기 꺼짐)" : `채점 ${h}시간 뒤 파기`, mNone: "아직 기록이 없습니다.", mRecent: "최근 채점"},
  en: {h: "Attempts & grading history", sub: "Timed attempts follow each session's time limit. Submit work already solved for grading and feedback without a timer. Grading costs 0.3 token per exam, or 0.5 token total for a theory + experiment set.",
       tokens: (n) => `Exam tokens left: <b>${n}</b>`, ledger: "Token history", all: "Attempts & grading history", mine: "My records", none: "No attempts or grading submissions yet.",
       start: "start", grade: "grading and review", half: "Previous grading fee (0.5)", grant: "received", revoke: "taken back", refund: "refunded", purchase: "bought", ad: "3 ads watched", cancel: "purchase refunded",
       shopH: "Get tokens", consent: "I have read the purchase terms; if I am under 19, a parent or guardian agreed.",
       buyNote: "Card or easy pay (Toss Payments). Unused tokens can be refunded within 7 days of purchase (ask in the community). Tokens pay for grading timed attempts or work submitted separately.",
       payOff: "Payments are not open yet.", tabP: "International · USD", tabT: "Korea · KRW", tokU: (n) => n > 1 ? "tokens" : "token", per: (x) => `${x} each`, save: (p) => `save ${p}%`,
       payTotal: "Total", payNow: (x) => `Pay ${x}`, methodsP: "Visa · Mastercard · AMEX · PayPal · Apple Pay · Google Pay", methodsT: "Cards · Toss Pay · Kakao Pay · Naver Pay",
       morP: "Payments are processed by Paddle.com, our Merchant of Record; your local currency and tax are shown at checkout. Unused tokens can be refunded within 14 days of purchase.",
       payErr: "The checkout could not open. Please try again in a moment.", payCfg: "Checkout is not set up yet, so it cannot open. Please try again later.", consentNeed: "Please agree to the purchase terms.", adH: "Watch ads", adWatch: "Watch an ad", adParts: (k) => `1 ad = 1/3 token · now ${k}/3`,
       adNote: (d) => `Phones only. Up to ${d} ads a day.`, adLoading: "Loading the ad…", adNone: "No ad is available right now. Please try again later.",
       adMobile: "Rewarded ads only run on a phone screen. Open this page on your phone.", adGot: (k, n) => `You got 1/3 of a token (${k}/3)${n ? ` · ${n} tokens` : ""}`, adToken: "Three ads watched: you got a token!",
       adClosed: "The ad was closed before the end, so there is no reward.", adDaily: (d) => `You have watched today's ${d} ads. Come back tomorrow.`, adOff: "Ads are not open yet.", resume: "Resume", active: "In progress", total: "Total", pages: "Pages sent",
       st: {running: "experiments running", scanning: "scanning", grading: "grading", graded: "graded", pending: "waiting for a grader", error: "grading error", empty: "nothing sent", ended: "not graded", cancelled: "grading cancelled"},
       payH: "Get it graded and reviewed", payNote: "This sitting ended ungraded. Its pages are kept for 7 days; within that time 0.3 token gets them graded and reviewed (summary, habits to fix, handwriting).", payBtn: "Grade it for 0.3 token", payBusy: "Grading… (1–2 minutes)", payNo: "You do not have enough exam tokens for grading. Get some under «Get tokens» on the exam mode page.",
       why: {ocr_failed: "The original photo could not be read. The score is held for a retake or review.", ocr_structure: "The original text is saved, but the solution structure could not be verified. The score is held for manual review.", no_scheme: "This experiment's marking scheme is not entered yet, so an admin will grade it.", no_grader: "No AI grader is connected, so an admin will grade it.", no_solution: "This experiment has no official solution file, so no marking scheme could be drawn.", no_official_points: "The published solution has no point values, so no numerical score has been assigned."},
       err: "The grading server did not answer. An admin will grade it again.", empty: "No pages were sent for this experiment.", sol: "Solution & marking scheme", answer: "Answer sheet", working: "Working sheet",
       del: "Delete this record", delQ: "Delete this exam and its photos? The token is not given back.", howGet: "Sitting is free; tokens pay for grading and feedback on timed attempts or work already solved. Get tokens under «Get tokens» above, by buying them or watching ads.",
       admin: "Exam mode admin", grantH: "Give / take / set tokens", user: "username or nickname", delta: "how many (+2, -1, or the new balance)", modeAdd: "add / take", modeSet: "set balance to", reLogin: "For safety, log in again first.", look: "Look up", rubH: "Marking schemes (per experiment)", load: "Load",
       queue: "Exams waiting for a grader", give: "Give score", regrade: "Regrade with AI", points: "full marks",
       reportH: "Score report", examNo: "Candidate no.", cand: "Candidate", exam: "Exam", date: "Date", pct: "Percentage", rank: "Rank", rankV: (k, n) => `${k} of ${n}`, top: "top", avg: "Average", max: "Best",
       retryNote: "This was a second sitting; the rank compares it with the other candidates' first sittings.", examList: "Exam list",
       item: "Item", evid: "Evidence", rulesH: "Rules", by: {code: "interval / check", model: "AI judgement"}, sheetA: "answer sheet", sheetW: "working sheet", page: "p.",
       regH: "Grading regulation", regNote: "Strict marking: whatever cannot be read is the candidate's responsibility and is not re-read.", noSol: "This experiment has no official solution file, so no marking scheme could be drawn.",
       rvH: "Review", rvGood: "Done well", rvHabits: "Habits to fix", rvHand: "Handwriting", rvPres: "Presentation", rvRate: {clear: "clear", readable: "readable", hard: "hard to read"}, rvPages: "p.",
       ref: "Ref.", refSave: "Save reference marks", refNote: "Admins only: marks given by a person — used to measure how accurate the AI grading is.", purged: "The photo was removed after its keeping time.",
       mH: "Grading cost · time · accuracy", mDays: "last 30 days", mExam: "Per exam", mUsd: "Cost", mTok: "Tokens (in / out)", mCalls: "AI calls", mTime: "Grading time", mWait: "Submitted → graded",
       mStep: "By step", mAcc: "Accuracy (against the admins' reference marks)", mMae: "Mean difference per item", mExact: "Items that agree", mTaskDiff: "Experiment total difference (of full marks)", mItems: "Items compared",
       mStore: "Answer photos", mKeep: (h) => h == null ? "kept (removal off)" : `removed ${h} h after grading`, mNone: "Nothing recorded yet.", mRecent: "Recent gradings"}};
const lbt = () => LBT[lang === "en" ? "en" : "ko"];
const arIsContest = s => s && s.comp === "kmo" && s.purpose === "review" && typeof s.examId === "string";
const arReviewOnly = s => !!(s && (s.review_only || arIsContest(s)));
const arQualitative = x => !!(x && (x.grading_mode === "qualitative_review" || x.reference === "published_problem_only"));
const arLabHasScore = x => !!(x && Number.isFinite(x.score) && Number.isFinite(x.points) && x.points > 0);
/* the states in which a sitting's grading can still be cancelled (the Worker's LAB_CANCELLABLE) */
const AR_LAB_CANCELLABLE = ["running", "scanning", "grading", "pending", "error"];
/* the language a sitting was taken in (and is graded and reported in); older records without one follow the page */
const arLabLang = s => s && (s.lang === "en" || s.lang === "ko") ? s.lang : lang;
const arLabModeLabel = s => arReviewOnly(s) ? (lang === "en" ? "Grading & feedback" : "채점·첨삭") : (lang === "en" ? "Timed attempt" : "실전 응시");
const arLabScoreLabel = x => arLabHasScore(x) ? `${x.score} / ${x.points}` : x.status === "graded" ? (lang === "en" ? "Feedback complete · no score" : "첨삭 완료 · 점수 없음") : "–";
const arLabCost = s => Number.isFinite(s?.cost) && s.cost >= 0 ? s.cost : s?.kind === "mixed" ? 0.5 : 0.3;
function arLabLabels(s) {
  const english = lang === "en", cost = arLabCost(s), L = {...lbt(),
    payNote: english ? `This work has not been graded. Its pages are kept for seven days; grading and feedback cost ${cost} token.` : `아직 채점하지 않은 답안입니다. 제출한 쪽은 7일 동안 보관되며, 채점·첨삭 비용은 ${cost}토큰입니다.`,
    payBtn: english ? `Grade it for ${cost} token` : `${cost}토큰으로 채점받기`};
  return arReviewOnly(s) ? {...L,
    reportH: english ? "Grading & feedback report" : "채점·첨삭 결과",
    examNo: english ? "Submission no." : "접수번호", cand: english ? "Submitted by" : "제출자",
    exam: english ? "Competition / paper" : "대회·문제", date: english ? "Received" : "접수일",
    examList: english ? "Papers for grading" : "채점할 문제 목록", active: english ? "Submission in progress" : "답안 제출 중",
    empty: english ? "No answer pages were submitted for this task." : "이 문항에 제출한 답안이 없습니다.",
    regH: english ? "Learning-review rules" : "학습용 검토 규정",
    regNote: english ? "This is a learning review. If no official solution or marking scheme is available, the work and its evidence are reviewed without a numerical score." : "학습용 채점·첨삭입니다. 공식 해설·채점 기준이 없으면 점수 없이 풀이와 근거를 검토합니다.",
    delQ: english ? "Delete this submission record and its photos? The token is not given back." : "이 제출 기록과 사진을 지울까요? 토큰은 돌아오지 않습니다.",
    st: {...L.st,running:english?"preparing answers":"답안 준비 중",scanning:english?"submitting answers":"답안 제출 중",graded:english?"review complete":"채점·첨삭 완료"}
  } : L;
}
function arLabHref(s) {
  if (arIsContest(s)) return `sim/contest-exam.html?id=${encodeURIComponent(s.examId)}&review=${encodeURIComponent(s.id)}&lang=${lang === "en" ? "en" : "ko"}`;
  return s && s.entry ? `sim/exam.html${s.entry}&lang=${lang}` : "";
}
/* the catalogue's solution sheet for an exam's experiment, when the site has one */
function arLabSol(s, task) {
  if (arIsContest(s)) return "";
  const c = DATA[s.comp], y = c && c.years.find((x) => x.y === s.year), p = y && y.problems.find((x) => x.id === task || (typeof examTask === "function" && examTask(x) === task)), v = p && p.files && p.files.sol;
  return typeof v === "string" ? v : v ? (v[lang] || v.ko || v.en) : "";
}
function arLedgerHtml(rows){
  const L=lbt(),english=lang==='en';
  return rows.length?`<table class="cmtbl artbl"><tbody>${rows.map(x=>{
    let pricing=null;try{const v=JSON.parse(x.note);if(v?.pricing_version===2&&Number.isFinite(v.cost))pricing=v;}catch(e){}
    const delta=x.note==='half'?-0.5:Number(x.delta),amount=Number.isFinite(delta)?Math.round(delta*10)/10:0;
    const pair=pricing&&Number.isSafeInteger(pricing.paired_with)&&pricing.paired_with>0?pricing.paired_with:null;
    const extra=pricing?(pair?` · ${english?'Set discount':'세트 할인'} ${Number(pricing.discount)||0.1}${english?' token':'토큰'} · <a href="#/lab/${pair}">#${pair}</a>`:'')
      :x.note==='half'?' · '+L.half:x.note?' · '+esc(x.note):'';
    return `<tr><td style="width:80px"><b style="color:${amount<0?'#c0392b':'#1e8449'}">${amount>0?'+':amount<0?'−':''}${Math.abs(amount)}</b></td><td class="t">${L[x.reason]||esc(x.reason)}${x.exam_key?' · '+esc(x.exam_key.toUpperCase()):''}${extra}</td><td style="width:130px">${cmShort(x.created_at)}</td></tr>`;
  }).join('')}</tbody></table>`:'';
}
async function arLabList(root, alive,bootstrap) {
  const L = lbt();
  const [boot,shop]=await Promise.all([bootstrap||(typeof cmLabBootstrap==='function'?cmLabBootstrap():cmApi('GET','/lab/bootstrap?include=sessions,health')),bootstrap?.shop||cmApi('GET','/pay/config').catch(()=>({}))]);if(!alive())return;
  if(!boot.user){try{sessionStorage.setItem('hlCmBack','#/lab');}catch(e){}location.hash='#/login';return;}
  cm.me=boot.user;const act=boot.active,tk=boot,ls={sessions:boot.sessions||[]};
  root.innerHTML = `
    <div class="cmtop"><div><h1>📄 ${L.h}</h1><p>${L.sub}</p></div>${arModelTestLink()}</div>
    <div class="arstats"><div><small>${lang === "en" ? "Tokens" : "실전 토큰"}</small><b id="lbTokN">${tk.tokens}</b></div><div><small>${L.mine}</small><b>${ls.sessions.length}</b></div></div>
    ${arShopHtml(shop, tk.parts || 0)}
    ${act ? `<div class="arpanel"><h3>${arLabLabels(act).active}</h3><p style="margin:0 0 8px"><b>${esc(act.comp.toUpperCase())} ${act.year}</b> · ${arLabModeLabel(act)} · ${arLabLabels(act).st[act.status]}</p>
      ${arLabHref(act) ? `<a class="cmbtn pri" href="${esc(arLabHref(act))}">${L.resume}</a>` : ""}</div>` : ""}
    <div class="arpanel"><h3>${L.mine}</h3>${ls.sessions.length ? `<table class="cmtbl artbl"><tbody>${ls.sessions.map((x) => `<tr>
      <td class="t"><a href="#/lab/${x.id}"><b>${esc(x.comp.toUpperCase())} ${x.year}</b> ${esc(x.tasks.join(" + "))}</a><small class="arnote">${arLabModeLabel(x)}</small></td>
      <td style="width:150px">${arLabLabels(x).st[x.status] || esc(x.status)}</td><td style="width:110px"><b>${arLabScoreLabel(x)}</b></td>
      <td style="width:130px">${cmShort(x.created_at)}</td></tr>`).join("")}</tbody></table>` : `<p class="arempty">${L.none}</p>`}</div>
    <div class="arpanel"><details id="lbLedger"><summary style="cursor:pointer;font-weight:700">${L.ledger}</summary><p class="arempty">${L.howGet}</p><div id="lbLedgerBody"></div></details></div>`;
  arShopWire(root,shop);
  const ledger=root.querySelector('#lbLedger');let loading=false,loaded=false;
  if(ledger)ledger.addEventListener('toggle',async()=>{if(!ledger.open||loaded||loading)return;loading=true;const owner=cmTok();try{const r=await cmApi('GET','/lab/tokens');if(!alive()||owner!==cmTok())return;root.querySelector('#lbLedgerBody').innerHTML=arLedgerHtml(r.ledger||[]);loaded=true;}catch(e){if(alive())root.querySelector('#lbLedgerBody').textContent=arErr(e);}finally{loading=false;}});
}

/* ── getting tokens: buying (Paddle in USD, Toss Payments in KRW) and rewarded video ads (a third each) ──
   laid out like a top-up page: pick a pack, one total, one pay button */
function arShopLists(c) {
  const L = lbt(), out = [];
  const usd = (v) => v == null ? "" : "$" + (+v).toFixed(2), krw = (v) => lang === "en" ? "₩" + Math.round(v).toLocaleString() : Math.round(v).toLocaleString() + "원";
  if (c.paddle) out.push({k: "p", tab: L.tabP, attr: "data-ppack", fmt: usd, methods: L.methodsP, note: L.morP, packs: c.paddle.packs.map((p) => ({id: p.id, n: p.tokens, v: p.usd}))});
  if (c.pay) out.push({k: "t", tab: L.tabT, attr: "data-pack", fmt: krw, methods: L.methodsT, note: L.buyNote, packs: c.pay.packs.map((p) => ({id: p.id, n: p.tokens, v: p.krw}))});
  for (const x of out) {
    const base = x.packs.reduce((m, p) => p.v != null && (!m || p.n < m.n) ? p : m, null);
    x.packs.forEach((p) => { p.save = base && p.v != null ? Math.round((1 - p.v / p.n / (base.v / base.n)) * 100) : 0; });
    x.sel = x.packs[Math.min(1, x.packs.length - 1)].id;                       // the middle pack, as most top-up pages do
  }
  return out;
}
/* Paddle's sandbox (a test_ client token) takes only test cards: a member would fill in a real card and be refused,
   so the sandbox checkout is shown to admins alone, for testing, until the live token is in place */
const arShopFor = (c) => c && c.paddle && c.paddle.env === "sandbox" && (typeof cm === "undefined" || cm.me?.role !== "admin") ? {...c, paddle: null} : c;
function arShopHtml(c, parts) {
  const L = lbt();
  c = arShopFor(c);
  if (!c || (!c.pay && !c.paddle && !c.ads)) return "";
  const lists = arShopLists(c), cur = lists[0];
  const row = (x, p) => `<button type="button" class="arpk" ${x.attr}="${esc(p.id)}" aria-pressed="${p.id === x.sel}">
      <span class="arpk-n"><b>${p.n}</b>${L.tokU(p.n)}</span>
      <span class="arpk-u">${p.v != null ? L.per(x.fmt(p.v / p.n)) : ""}${p.save >= 5 ? `<em>${L.save(p.save)}</em>` : ""}</span>
      <span class="arpk-v">${x.fmt(p.v)}</span></button>`;
  const selV = cur ? cur.packs.find((p) => p.id === cur.sel).v : null;
  return `<div class="arpanel arshop" id="lbShop"><h3>${L.shopH}</h3>
    ${lists.length > 1 ? `<div class="arseg" role="tablist">${lists.map((x, i) => `<button type="button" role="tab" data-tab="${x.k}" aria-selected="${i === 0}">${x.tab}</button>`).join("")}</div>` : ""}
    ${lists.map((x, i) => `<div class="arpks" data-list="${x.k}"${i ? " hidden" : ""}>${x.packs.map((p) => row(x, p)).join("")}</div>`).join("")}
    ${cur ? `<div class="arpay">
      <div class="arpay-sum"><span>${L.payTotal}</span><b id="lbTotal">${cur.fmt(selV)}</b></div>
      <label class="arpay-ok"><input type="checkbox" id="lbConsent"> <span>${L.consent}</span></label>
      <button type="button" class="cmbtn pri arpay-go" id="lbPay">${L.payNow(cur.fmt(selV))}</button>
      <p class="arpay-fine" id="lbFine">${cur.methods}<br>${cur.note}</p></div>` : `<p class="arempty">${L.payOff}</p>`}
    ${c.ads ? `<div class="arad"><div><b>${L.adH}</b>
      <div class="arad-row"><span class="arad-bar" id="lbBar">${[0, 1, 2].map((i) => `<i${i < parts ? ' class="on"' : ""}></i>`).join("")}</span><small id="lbParts">${L.adParts(parts)}</small></div></div><button type="button" class="cmbtn" id="lbAd">${L.adWatch}</button></div>
      <p class="arpay-fine">${L.adNote(c.ads.daily)}</p>` : ""}
    <p id="lbShopMsg" class="arinfo" style="margin:8px 0 0"></p></div>`;
}
function arLoad(src, test) {
  return new Promise((ok, no) => { if (test()) return ok(); const sc = document.createElement("script"); sc.src = src; sc.async = true; sc.onload = () => ok(); sc.onerror = () => no(new Error("load")); document.head.append(sc); });
}
let arAd = null, arPaddle = {ready: false, order: null, loaded: false, done: null};                                                                  // the rewarded ad being shown: {slot, nonce, granted}
function arShopWire(root, c) {
  c = arShopFor(c);
  const L = lbt(), msg = (t) => { const m = document.querySelector("#lbShopMsg"); if (m) m.textContent = t; };
  const lists = arShopLists(c || {}), pay = root.querySelector("#lbPay");
  let cur = lists[0];
  const show = () => {
    const p = cur.packs.find((x) => x.id === cur.sel);
    root.querySelector("#lbTotal").textContent = cur.fmt(p.v);
    pay.textContent = L.payNow(cur.fmt(p.v));
    root.querySelector("#lbFine").innerHTML = `${cur.methods}<br>${cur.note}`;
  };
  root.querySelectorAll("#lbShop [data-tab]").forEach((t) => t.onclick = () => {
    cur = lists.find((x) => x.k === t.dataset.tab);
    root.querySelectorAll("#lbShop [data-tab]").forEach((x) => x.setAttribute("aria-selected", x === t));
    root.querySelectorAll("#lbShop [data-list]").forEach((x) => x.hidden = x.dataset.list !== cur.k);
    show();
  });
  for (const x of lists) root.querySelectorAll(`#lbShop [${x.attr}]`).forEach((b) => b.onclick = () => {
    x.sel = b.getAttribute(x.attr);
    root.querySelectorAll(`#lbShop [${x.attr}]`).forEach((y) => y.setAttribute("aria-pressed", y === b));
    if (x === cur) show();
  });
  if (pay) pay.onclick = async () => {
    if (!root.querySelector("#lbConsent").checked) { msg(L.consentNeed); return; }
    pay.disabled = true; msg("");
    try { await (cur.k === "p" ? arPaddleOpen(cur.sel) : arTossOpen(cur.sel)); }
    catch (e) { msg(e && e.code ? arErr(e) : (e && e.message) || "error"); pay.disabled = false; }
  };
  const back = location.origin + location.pathname.replace(/[^/]*$/, "") + "pay.html";
  async function arTossOpen(pack) {
    const o = await cmApi("POST", "/pay/order", {pack});
    await arLoad("https://js.tosspayments.com/v2/standard", () => !!window.TossPayments);
    const payment = window.TossPayments(c.pay.client_key).payment({customerKey: window.TossPayments.ANONYMOUS});
    await payment.requestPayment({method: "CARD", amount: {currency: "KRW", value: o.amount}, orderId: o.order_id, orderName: o.order_name, successUrl: back, failUrl: back});
  }
  /* Paddle: Paddle.js once per page, the overlay checkout with the pack's price and our order id; after payment
     pay.html is told the transaction, and the server checks it with Paddle (the signed webhook adds the tokens too).
     A checkout that fails before it has loaded (e.g. the account's default payment link not set) is closed and
     explained here instead of Paddle's bare «Something went wrong». */
  async function arPaddleOpen(pack) {
    const o = await cmApi("POST", "/pay/order", {pack, provider: "paddle"});
    await arLoad("https://cdn.paddle.com/paddle/v2/paddle.js", () => !!window.Paddle);
    arPaddle.order = o.order_id; arPaddle.loaded = false;
    arPaddle.done = (text) => { const b = document.querySelector("#lbPay"); if (b) b.disabled = false; if (text) { const m = document.querySelector("#lbShopMsg"); if (m) m.textContent = text; } };
    if (!arPaddle.ready) {
      if (c.paddle.env === "sandbox") window.Paddle.Environment.set("sandbox");
      window.Paddle.Initialize({token: c.paddle.token, eventCallback: (ev) => {
        const n = ev && ev.name;
        if (n === "checkout.loaded") arPaddle.loaded = true;
        if (n === "checkout.completed" && arPaddle.order) location.href = `${back}?paddle=1&order=${encodeURIComponent(arPaddle.order)}&txn=${encodeURIComponent((ev.data && ev.data.transaction_id) || "")}`;
        if (n === "checkout.closed") arPaddle.done();
        if (n === "checkout.error" && !arPaddle.loaded) {
          console.warn("Paddle checkout", ev.detail || ev.code);
          try { window.Paddle.Checkout.close(); } catch (e) {}
          arPaddle.done(/default_checkout_url|domain|not_approved|forbidden/.test(ev.detail || "") ? lbt().payCfg : lbt().payErr);
        }
      }});
      arPaddle.ready = true;
    }
    window.Paddle.Checkout.open({items: [{priceId: o.price_id, quantity: 1}], customData: {order_id: o.order_id},
      settings: {displayMode: "overlay", locale: lang === "en" ? "en" : "ko", successUrl: `${back}?paddle=1&order=${encodeURIComponent(o.order_id)}`}});
  }
  const ad = root.querySelector("#lbAd");
  if (ad) ad.onclick = async () => {
    ad.disabled = true; msg(L.adLoading);
    let st;
    try { st = await cmApi("POST", "/ads/start"); }
    catch (e) { msg(e.code === "ads_daily" ? L.adDaily(c.ads.daily) : e.code === "ads_off" ? L.adOff : arErr(e)); ad.disabled = false; return; }
    try { await arLoad("https://securepubads.g.doubleclick.net/tag/js/gpt.js", () => !!(window.googletag && window.googletag.apiReady)); } catch (e) { msg(L.adNone); ad.disabled = false; return; }
    const gt = window.googletag;
    gt.cmd.push(() => {
      const slot = gt.defineOutOfPageSlot(c.ads.unit, gt.enums.OutOfPageFormat.REWARDED);
      if (!slot) { msg(L.adMobile); ad.disabled = false; return; }                 // not a phone screen
      arAd = {slot, nonce: st.nonce, granted: false, end: arAdEnd, claim: arAdClaim};     // the listeners below call this page's own handlers
      slot.addService(gt.pubads());
      if (!arShopWire.hooked) {
        arShopWire.hooked = true;
        gt.pubads().addEventListener("rewardedSlotReady", (e) => { if (arAd && e.slot === arAd.slot) e.makeRewardedVisible(); });
        gt.pubads().addEventListener("slotRenderEnded", (e) => { if (arAd && e.slot === arAd.slot && e.isEmpty) arAd.end(lbt().adNone); });
        gt.pubads().addEventListener("rewardedSlotGranted", (e) => { if (arAd && e.slot === arAd.slot) { arAd.granted = true; arAd.claim(arAd.nonce); } });
        gt.pubads().addEventListener("rewardedSlotClosed", (e) => { if (arAd && e.slot === arAd.slot) arAd.end(arAd.granted ? null : lbt().adClosed); });
      }
      gt.enableServices(); gt.display(slot);
    });
  };
  function arAdEnd(text) { if (arAd) { try { window.googletag.destroySlots([arAd.slot]); } catch (e) {} } arAd = null; if (text) msg(text); if (ad) ad.disabled = false; }
  async function arAdClaim(nonce, again) {
    try {
      const r = await cmApi("POST", "/ads/claim", {nonce});
      const n = root.querySelector("#lbTokN"), pp = root.querySelector("#lbParts"); if (n) n.textContent = r.tokens; if (pp) pp.textContent = L.adParts(r.parts); root.querySelectorAll("#lbBar i").forEach((x, i) => x.classList.toggle("on", i < r.parts));
      msg(r.parts === 0 ? L.adToken : L.adGot(r.parts, 0));
    } catch (e) {
      if (e.code === "too_soon" && !again) { setTimeout(() => arAdClaim(nonce, true), 6000); return; }
      msg(e.code === "ads_daily" ? L.adDaily(c.ads.daily) : arErr(e));
    }
  }
}
/* one experiment graded from the images: per item the mark, how it was decided, where its evidence is and the rules that cost marks */
function arLabItems(x, reg, rev) {
  if (arQualitative(x)) return arLabQualitative(x);
  const L = lbt(), T = arT(), ref = (id) => { const r = rev && rev.list.find((y) => y.task === rev.task && y.item_id === id); return r ? r.ref_points : ""; }, rule = (id) => { const r = reg && reg.rules.find((y) => y.id === id); return `<span class="arrule" title="${esc(r ? (lang === "en" ? r.en : r.ko) : id)}">${esc(id)}</span>`; };
  return `<div class="arres ${x.score >= x.points ? "ok" : ""}"><b>${T.score}</b><span>${x.score} / ${x.points}${T.pts}</span>${x.grader ? `<small>${T.grader}: ${esc(x.grader)}${x.regulation ? " · " + esc(x.regulation) : ""}</small>` : ""}</div>
    <table class="cmtbl artbl"><thead><tr><th style="width:40%">${L.item}</th><th style="width:96px">${T.score}</th><th>${L.evid}</th><th style="width:90px">${L.rulesH}</th>${rev ? `<th style="width:76px">${L.ref}</th>` : ""}</tr></thead><tbody>
    ${x.items.map((i) => `<tr><td class="t"><b>${esc(i.id)}</b> ${esc(i.what || "")}${i.note ? `<div class="arnote">${esc(i.note)}</div>` : ""}</td>
      <td><b>${i.got}</b>/${i.points}<div class="ardec ${i.decision}">${T[i.decision] || ""}</div><div class="arby">${L.by[i.by] || ""}</div></td>
      <td class="t">${i.page ? `${L.page === "p." ? "p." + i.page : i.page + L.page} · ${i.sheet === "answer" ? L.sheetA : L.sheetW}` : "—"}${i.value != null ? ` · <q>${esc(i.value)}</q>` : ""}</td>
      <td>${(i.rules || []).map(rule).join(" ")}</td>${rev ? `<td><input data-ref="${esc(i.id)}" type="number" step="0.1" min="0" max="${i.points}" value="${ref(i.id)}" style="width:64px"></td>` : ""}</tr>`).join("")}</tbody></table>
    ${rev ? `<p class="arempty" style="margin:6px 0">${L.refNote} <button class="cmbtn sm" data-rev="${esc(rev.task)}">${L.refSave}</button></p>` : ""}
    ${(x.feedback || []).length ? `<h4 class="arh4">${T.feedback}</h4><ul class="arfb">${x.feedback.map((f) => `<li class="${f.kind}"><em>${f.kind === "good" ? T.good : T.fix}</em>${f.label ? `<q>${esc(f.label)}</q> ` : ""}${esc(f.note)}</li>`).join("")}</ul>` : ""}
    ${arLabReview(x.review)}`;
}
/* A problem-based learning review has evidence and feedback, without a fabricated mark. */
function arLabQualitative(x) {
  const english=lang==="en", L=lbt(), T=arT();
  return `<div class="cmnote">${english?"Learning feedback based on the published problem and your submitted work. No official solution or marking scheme is available, so no numerical score is assigned.":"공개 문제와 제출한 답안을 바탕으로 한 학습용 첨삭입니다. 공식 해설·채점 기준이 없어 수치 점수를 매기지 않습니다."}</div>
    ${Array.isArray(x.evidence)&&x.evidence.length?`<table class="cmtbl artbl"><thead><tr><th>${L.page}</th><th>${L.evid}</th><th>${T.feedback}</th></tr></thead><tbody>${x.evidence.map(e=>`<tr><td>${e.page?esc(e.page):"—"}</td><td class="t">${esc(e.quote||e.description||"")}</td><td class="t">${esc(e.note||"")}</td></tr>`).join("")}</tbody></table>`:""}
    ${(x.feedback||[]).length?`<h4 class="arh4">${T.feedback}</h4><ul class="arfb">${x.feedback.map(f=>`<li class="${f.kind==="good"?"good":"fix"}"><em>${f.kind==="good"?T.good:T.fix}</em>${f.label?`<q>${esc(f.label)}</q> `:""}${esc(f.note||"")}</li>`).join("")}</ul>`:""}
    ${arLabReview(x.review)}`;
}
/* the coach's review of one experiment: overall, what went well, habits to fix, handwriting, presentation */
function arLabReview(r) {
  if (!r || !r.summary) return "";
  const L = lbt();
  return `<div class="arpanel" data-review style="margin:12px 0 0;background:var(--paper,rgba(127,127,127,.05))"><h4 class="arh4" style="margin-top:0">📝 ${L.rvH}</h4><p style="margin:0 0 8px">${esc(r.summary)}</p>
    ${(r.strengths || []).length ? `<b>${L.rvGood}</b><ul class="arfb">${r.strengths.map((x) => `<li class="good">${esc(x)}</li>`).join("")}</ul>` : ""}
    ${(r.habits || []).length ? `<b>${L.rvHabits}</b><ul class="arfb">${r.habits.map((h) => `<li class="fix"><em>${esc(h.habit)}</em> → ${esc(h.fix)}${(h.pages || []).length ? ` <small>(${h.pages.map((n) => L.rvPages === "p." ? "p." + n : n + L.rvPages).join(", ")})</small>` : ""}</li>`).join("")}</ul>` : ""}
    ${r.handwriting ? `<p style="margin:6px 0 0"><b>${L.rvHand}</b> · ${L.rvRate[r.handwriting.rating] || ""} — ${esc(r.handwriting.notes)}</p>` : ""}
    ${r.presentation ? `<p style="margin:6px 0 0"><b>${L.rvPres}</b> — ${esc(r.presentation)}</p>` : ""}</div>`;
}
let arNetworkPromise=null;
async function arWatchLab(root,alive,id,session){
  if(typeof document!=='object')return;
  try{const network=window.HLExamNetwork||await(arNetworkPromise||(arNetworkPromise=import('./sim/exam-network.js?v=78b6a42ed001').then(()=>window.HLExamNetwork).catch(e=>{arNetworkPromise=null;throw e;})));if(!alive())return;
    let signature=network.sessionSignature(session);
    ar.poller?.dispose();ar.poller=network.createPoll({active:()=>{if(!alive()){ar.poller?.dispose();return false;}return true;},task:async()=>{const r=await cmApi('GET','/lab/sessions/'+id);if(!alive())return false;const next=network.sessionSignature(r.session),changed=signature!==next;signature=next;if(changed)await arLabOne(root,alive,id,r.session);return changed;}});ar.poller.start();
  }catch(e){}
}
async function arLabOne(root, alive, id,preloaded) {
  const pageAlive=alive,owner=cm.me?.id??cm.me?.username,base=typeof cmBase==="function"?cmBase():null,auth=typeof cmTok==="function"?cmTok():null;
  alive=()=>pageAlive()&&(cm.me?.id??cm.me?.username)===owner&&(typeof cmBase!=="function"||cmBase()===base)&&(typeof cmTok!=="function"||cmTok()===auth);
  ar.poller?.dispose();ar.poller=null;
  if (!cm.me) { try { sessionStorage.setItem("hlCmBack", "#/lab/" + id); } catch (e) {} location.hash = "#/login"; return; }
  const s = preloaded||(await cmApi("GET", `/lab/sessions/${id}`)).session; if (!alive()) return;
  /* a report is written in the language the exam was sat in, labels included: the page's language is lent to it until this
     synchronous render ends (the microtask runs even if the render throws) */
  const siteLang = lang, viewLang = arLabLang(s);
  lang = viewLang; Promise.resolve().then(() => { if (lang === viewLang) lang = siteLang; });
  const T = arT();
  const isContest = arIsContest(s), reviewOnly = arReviewOnly(s), english = lang === "en", L = isContest ? {...arLabLabels(s),
    resume: english ? "Open answer submission / review" : "답안 제출·검토 화면 열기",
    reportH: english ? "Written-proof learning review" : "서술형 학습용 검토 기록", total: english ? "Reference score" : "학습용 참고점수",
    date: english ? "Review received" : "채점 접수 시각", empty: english ? "No proof was submitted for this question." : "이 문항에 제출된 풀이가 없습니다.",
    regH: english ? "HaslaLab learning-review rules" : "HaslaLab 학습용 검토 규칙",
    regNote: english ? "AI reference scores are not official KMO marking. Uncertain scans or arguments await manual review; compare OCR with the original before submitting." : "AI 참고점수는 공식 KMO 채점이 아닙니다. 판독·논증이 불확실하면 관리자 검토를 기다리며, OCR은 원본과 대조해 제출합니다.",
    st: {...lbt().st, scanning: english ? "preparing answers" : "답안 제출 준비", grading: english ? "under review" : "검토 중", graded: english ? "review complete" : "검토 완료", pending: english ? "awaiting manual review" : "관리자 검토 대기", ended: english ? "review not requested" : "검토 미신청"},
    why: Object.fromEntries(["needs_confirmation", "no_grader", "problem_unavailable", "uncertain_proof", "review_disagreement", "grader_unavailable", "answer_too_long", "scan_unavailable", "scan_too_large"].map(key => [key, english ? "The proof or review evidence needs manual checking. No score is final yet." : "답안 또는 검토 근거를 확인할 필요가 있어 관리자 검토를 기다립니다. 아직 확정된 점수는 없습니다."]))
  } : arLabLabels(s);
  const per = (s.detail && s.detail.tasks) || {}, open = s.status === "running" || s.status === "scanning";
  const retryOcr=!isContest&&!!s.paid&&["pending","error"].includes(s.status)&&AR_VISION_PROVIDERS.includes(s.provider)&&(s.pages||[]).some(p=>p.ocr_status==="failed");
  const comparison = !isContest && window.labComparison?.hasScore?.(s) && typeof window.labComparison.mount === 'function';
  if (!alive()) return;
  root.innerHTML = `
    <div class="cmtop"><div><h1>${reviewOnly?"✎":"⏱"} ${esc(s.comp.toUpperCase())} ${s.year} · ${esc(s.tasks.join(" + "))}</h1><p>${arLabModeLabel(s)} · ${cmFull(s.started_at).slice(0, 16)} · ${L.st[s.status] || esc(s.status)}</p></div>
      <div style="display:flex;gap:6px"><a class="cmbtn sm" href="#/${esc(s.comp)}/${reviewOnly?"review":"exam"}">${L.examList}</a><a class="cmbtn sm" href="#/lab">${L.all}</a>${(open || isContest) && arLabHref(s) ? `<a class="cmbtn sm pri" href="${esc(arLabHref(s))}">${L.resume}</a>` : ""}${AR_LAB_CANCELLABLE.includes(s.status) ? `<button class="cmbtn sm" id="arLabCancel">${english ? "Cancel grading" : "채점 취소"}</button>` : ""}</div></div>
    ${isContest ? `<div class="cmnote">${L.regNote}</div>` : ""}
    <div class="arpanel arrep"><h3>📄 ${L.reportH}</h3><table class="cmtbl artbl ar-score-meta"><tbody>
      <tr><th>${L.examNo}</th><td><b>HL-${esc((s.comp + s.year).toUpperCase())}-${String(s.id).padStart(6, "0")}</b></td><th>${L.cand}</th><td>${esc(s.nickname || cm.me.nickname)}</td></tr>
      <tr><th>${L.exam}</th><td>${esc(s.comp.toUpperCase())} ${s.year} · ${esc(s.tasks.join(" + "))}</td><th>${L.date}</th><td>${cmFull(s.started_at).slice(0, 16)}</td></tr></tbody></table>
      ${s.status === "graded" && !comparison ? `<div class="arstats" style="margin:14px 0 0"><div><small>${arLabHasScore(s)?L.total:L.grade}</small><b>${arLabScoreLabel(s)}</b></div>
        ${!s.sample_standing && !reviewOnly && arLabHasScore(s) && s.standing ? `<div><small>${L.pct}</small><b>${s.standing.mine}%</b></div><div><small>HaslaLab · ${L.rank}</small><b>${L.rankV(s.standing.rank, s.standing.n)}</b></div>
        <div><small>${L.top}</small><b>${s.standing.top_pct}%</b></div><div><small>${L.avg} · ${L.max}</small><b>${s.standing.avg}% · ${s.standing.max}%</b></div>` : ""}</div>
        ${!s.sample_standing && !reviewOnly && arLabHasScore(s) && s.standing && !s.standing.first ? `<p class="arempty" style="margin:8px 0 0">${L.retryNote}</p>` : ""}` : ""}
      ${comparison?'<div id="arLabComparison"></div>':''}</div>
    ${s.status === "ended" && !isContest ? `<div class="arpanel"><h3>${L.payH}</h3><p class="arempty" style="margin-top:0">${L.payNote}</p>
      ${(s.vision||ar.health?.vision)?.pipeline==="mixed"?`<p class="arnote">${english?"Reading and moderation: Gemini · grading: DeepSeek (theory and experiments)":"판독·검토 Gemini · 채점 DeepSeek (이론·실험 공통)"}</p>`:arVisionHtml(s,s.provider||"gemini",!!s.provider_locked)}<button class="cmbtn pri" id="arLabPay">${L.payBtn}</button><p class="arinfo" id="arLabPayMsg"></p></div>` : ""}
    ${retryOcr?`<div class="arpanel"><p>${english?"Read the failed pages again from the saved answer photos with the same provider.":"보관된 답안 사진에서 실패한 쪽을 같은 제공자로 다시 판독합니다."}</p><button class="cmbtn pri" id="arLabRetryOcr">${english?"Retry failed reading · no additional exam token":"실패한 판독 다시 시도 · 추가 토큰 없음"}</button><p class="arinfo" id="arLabRetryOcrMsg" role="status"></p></div>`:""}
    ${s.tasks.map((t) => { const x = per[t] || {}, sol = arLabSol(s, t);
      const body = x.status === "graded" && arQualitative(x) ? arLabQualitative(x)
        : x.status === "graded" && Array.isArray(x.items) ? arLabItems(x, s.regulation, s.reviews ? {task: t, list: s.reviews} : null)
        : x.status === "graded" ? arResult({status: "graded", score: x.score, detail: {...x, kind: "essay"}}, {points: x.points})
        : x.status === "pending" ? `<div class="cmnote">${L.why[x.why] || L.st.pending}</div>` : x.status === "error" ? `<div class="cmnote">${L.err}</div>`
        : x.status === "empty" ? `<div class="cmnote">${L.empty}</div>` : `<div class="cmnote">${L.st[s.status] || ""}</div>`;
      return `<div class="arpanel"><h3>${esc(t)} ${x.status ? "· " + (L.st[x.status] || "") : ""} ${sol ? `<a style="float:right;font-weight:500;font-size:13px" href="${esc(sol)}" target="_blank" rel="noopener">${L.sol} ↗</a>` : ""}</h3>${body}</div>`; }).join("")}
    ${s.regulation ? `<div class="arpanel"><details><summary style="cursor:pointer;font-weight:700">${L.regH} <span style="font-weight:400;color:var(--graphite)">${s.regulation.title ? esc(lang === "en" ? s.regulation.title.en : s.regulation.title.ko) + " · " : ""}${esc(s.regulation.version)}</span></summary>
      <p class="arempty" style="margin:8px 0">${L.regNote}</p><ol class="arreg">${s.regulation.rules.map((r) => `<li><b>${esc(r.id)}</b> ${esc(lang === "en" ? r.en : r.ko)}</li>`).join("")}</ol></details></div>` : ""}
    <div class="arpanel"><h3>${L.pages} · ${s.pages.length}</h3>${s.pages.map((p) => `<details class="arsub"><summary><b>${esc(p.task)}</b> ${p.kind === "answer" ? L.answer : L.working} #${p.no}${p.edited ? " ✎" : ""}</summary>
      ${p.ocr_status==="failed"?`<p class="arinfo bad">${esc(arVisionError(p.ocr_error||p.read?.ocr?.error)||(lang==="en"?"Reading failed. Contact the operator if it continues.":"판독에 실패했습니다. 계속 실패하면 운영자에게 알려 주세요."))}</p>`:""}
      <div style="display:grid;grid-template-columns:minmax(0,220px) minmax(0,1fr);gap:12px;margin-top:8px"><div data-img="${p.id}" style="background:#f3f4f6;border-radius:8px;min-height:120px"></div><pre class="aranswer">${esc(p.text)}</pre></div></details>`).join("") || `<p class="arempty">${T.empty}</p>`}
      ${open ? "" : `<p style="margin:12px 0 0"><button class="cmbtn sm" id="arLabDel">${L.del}</button></p>`}</div>
    ${cm.me?.role === "admin" ? `<div class="arpanel" id="arLabDev"><details><summary style="cursor:pointer;font-weight:700">🛠 ${siteLang === "en" ? "Developers: AI tokens, cost and time of this grading" : "개발자 전용: 이 채점의 AI 토큰 · 비용 · 시간"}</summary><div data-dev class="arempty">…</div></details></div>` : ""}`;
  arMath(root);
  const dev = root.querySelector("#arLabDev details");
  if (dev) dev.ontoggle = () => { if (dev.open && !dev.loaded) { dev.loaded = true; arLabDevCalls(dev.querySelector("[data-dev]"), s.id, siteLang); } };
  if (comparison) window.labComparison.mount(root.querySelector('#arLabComparison'), s, lang, {base:'sim/results/',isCurrent:alive});
  const retryButton=root.querySelector("#arLabRetryOcr");
  if(retryButton&&retryOcr){
    let retrying=false;
    retryButton.onclick=async()=>{
      if(retrying||!alive())return;retrying=true;retryButton.disabled=true;
      const message=root.querySelector("#arLabRetryOcrMsg");if(message)message.textContent=english?"Requesting reading…":"다시 판독을 요청하는 중…";
      try{const response=await cmApi("POST",`/lab/sessions/${s.id}/retry-ocr`,{provider:s.provider});if(!alive())return;await arLabOne(root,alive,id,response.session);}
      catch(error){if(!alive())return;if(message){message.textContent=arErr(error);message.className="arinfo bad";}retrying=false;retryButton.disabled=false;}
    };
  }
  const pay = root.querySelector("#arLabPay");
  if (pay) pay.onclick = async () => {
    if(!alive())return;const provider=s.provider_locked&&AR_VISION_PROVIDERS.includes(s.provider)?s.provider:arVisionProvider(root,s.provider||"gemini");if(!arVisionAvailable(s,provider))return;
    const providerField=arVisionField(root);if(providerField)providerField.disabled=true;
    pay.disabled = true; pay.textContent = L.payBusy;
    try { await cmApi("POST", `/lab/sessions/${s.id}/pay?lang=${viewLang}`, {lang:viewLang,provider,max_cost:arLabCost(s)}); if (alive()) arLabOne(root, alive, id); }
    catch (e) {
      if(!alive())return;
      if(e.code==='price_changed'){
        await arLabOne(root,alive,id);
        const message=root.querySelector('#arLabPayMsg');if(message)message.textContent=english?'The fee changed. Check the updated fee and request grading again.':'채점 비용이 갱신되었습니다. 새 비용을 확인한 뒤 다시 신청해 주세요.';
      }else{pay.disabled=false;if(providerField)providerField.disabled=!!s.provider_locked;pay.textContent=L.payBtn;root.querySelector('#arLabPayMsg').textContent=e.code==='no_tokens'?L.payNo:arErr(e);}
    }
  };
  root.querySelectorAll("details.arsub").forEach((d) => d.addEventListener("toggle", async () => {
    const box = d.querySelector("[data-img]"); if (!d.open || !box || box.firstChild) return;
    try { const r = await fetch(cmBase() + `/api/lab/pages/${box.dataset.img}/img`, {headers: {Authorization: "Bearer " + cmTok()}});
      if (r.ok) box.innerHTML = `<img alt="" style="width:100%;border-radius:8px" src="${URL.createObjectURL(await r.blob())}">`;
      else if (r.status === 410) box.innerHTML = `<p class="arempty" style="padding:10px">${L.purged}</p>`; } catch (e) {}
  }));
  if(s.status==='grading')void arWatchLab(root,alive,id,s);
  /* admins: the reference marks for this experiment */
  root.querySelectorAll("[data-rev]").forEach((b) => b.onclick = async () => {
    const panel = b.closest(".arpanel"), items = [...panel.querySelectorAll("[data-ref]")].filter((x) => x.value !== "").map((x) => ({id: x.dataset.ref, ref: +x.value}));
    try { const r = await cmApi("POST", `/admin/lab/${id}/review`, {task: b.dataset.rev, items}); cmToast(T.saved + " · " + r.saved); } catch (e) { cmToast(arErr(e)); }
  });
  /* cancelling stops reading and grading where they stand; the token already spent is not refunded */
  const cancel = root.querySelector("#arLabCancel");
  if (cancel) cancel.onclick = async () => {
    if (!alive() || !confirm(english ? "Cancel this grading? The exam token already spent is not refunded." : "채점을 취소할까요? 이미 사용한 실전 토큰은 돌려받을 수 없습니다.")) return;
    cancel.disabled = true;
    try { const r = await cmApi("POST", `/lab/sessions/${s.id}/cancel`, {}); if (alive()) await arLabOne(root, alive, id, r.session); }
    catch (e) { cancel.disabled = false; cmToast(arErr(e)); }
  };
  const del = root.querySelector("#arLabDel");
  if (del) del.onclick = async () => { if (!confirm(L.delQ)) return; try { await cmApi("DELETE", `/lab/sessions/${id}`); location.hash = "#/lab"; } catch (e) { cmToast(arErr(e)); } };
}
/* what grading costs, how long it takes and how right it is (admins) */
/* developers only: every AI call a grading made, with totals by step and by task (tokens in / cached / out, cost, time) */
async function arLabDevCalls(box, id, language) {
  const en = language === "en", n = v => v == null ? "—" : (+v).toLocaleString(), usd = v => v == null ? "—" : "$" + (+v).toFixed(4), sec = ms => ms == null ? "—" : (ms / 1000).toFixed(1) + " s";
  let r; try { r = await cmApi("GET", `/admin/lab/${id}/calls`); } catch (e) { box.textContent = arErr(e); return; }
  const row = (k, x) => `<tr><td>${esc(k)}</td><td>${x.calls}${x.failed ? ` <span style="color:#c0392b">(${x.failed}✗)</span>` : ""}</td><td>${n(x.in_tok)}</td><td>${n(x.cached_tok)}</td><td>${n(x.out_tok)}</td><td>${usd(x.usd)}${x.unknown_cost ? " +?" : ""}</td><td>${sec(x.ms)}</td></tr>`;
  const head = `<thead><tr><th></th><th>${en ? "calls" : "호출"}</th><th>${en ? "input" : "입력"}</th><th>${en ? "cached" : "캐시"}</th><th>${en ? "output" : "출력"}</th><th>${en ? "cost" : "비용"}</th><th>${en ? "time" : "시간"}</th></tr></thead>`;
  const t = r.total;
  box.className = "";
  box.innerHTML = `<div class="arstats"><div><small>${en ? "Total cost" : "총 비용"}</small><b>${usd(t.usd)}</b></div><div><small>${en ? "Tokens in / cached / out" : "토큰 입력 / 캐시 / 출력"}</small><b>${n(t.in_tok)} / ${n(t.cached_tok)} / ${n(t.out_tok)}</b></div>
      <div><small>${en ? "AI calls" : "AI 호출"}</small><b>${t.calls}${t.failed ? ` (${t.failed}✗)` : ""}</b></div><div><small>${en ? "AI time (sum)" : "AI 시간 (합계)"}</small><b>${sec(t.ms)}</b></div></div>
    <h4 class="arh4">${en ? "By step" : "단계별"}</h4><table class="cmtbl artbl">${head}<tbody>${Object.entries(r.by_step).map(([k, x]) => row(k, x)).join("")}</tbody></table>
    <h4 class="arh4">${en ? "By task" : "과제별"}</h4><table class="cmtbl artbl">${head}<tbody>${Object.entries(r.by_task).map(([k, x]) => row(k, x)).join("")}</tbody></table>
    <details class="arsub"><summary>${en ? "Every call" : "호출 전체"} (${r.calls.length})</summary><table class="cmtbl artbl"><thead><tr><th>#</th><th>${en ? "step" : "단계"}</th><th>${en ? "task" : "과제"}</th><th>model</th><th>${en ? "in / cached / out" : "입력 / 캐시 / 출력"}</th><th>${en ? "cost" : "비용"}</th><th>${en ? "time" : "시간"}</th></tr></thead><tbody>
      ${r.calls.map(c => `<tr${c.ok ? "" : ' style="color:#c0392b"'}><td>${c.id}</td><td>${esc(c.step)}</td><td>${esc(c.task || "")}${c.page_id ? " · p" + c.page_id : ""}</td><td>${esc(c.provider)}:${esc(c.model || "")}</td><td>${n(c.in_tok)} / ${n(c.cached_tok)} / ${n(c.out_tok)}</td><td>${usd(c.usd)}</td><td>${sec(c.ms)}${c.error ? " · " + esc(c.error) : ""}</td></tr>`).join("")}</tbody></table></details>`;
}
function arLabMetrics(m) {
  const L = lbt(), e = m.per_exam, n = (v, d) => v == null ? "—" : (+v).toLocaleString(undefined, {maximumFractionDigits: d ?? 0}), usd = (v) => v == null ? "—" : "$" + (+v).toFixed(4);
  const a = m.accuracy, st = m.storage || {};
  return `<h4 class="arh4">${L.mH} <small style="font-weight:400;color:var(--graphite)">${L.mDays}</small></h4>
    ${e.n ? `<div class="arstats"><div><small>${L.mExam} · ${L.mUsd}${e.partial ? ` (${lang === "en" ? `${e.partial} partial reckoned whole` : `부분 제출 ${e.partial}건 전체 환산`})` : ""}</small><b>${usd(e.avg_usd)}</b></div><div><small>${L.mTok}</small><b>${n(e.avg_in_tok)} / ${n(e.avg_out_tok)}</b></div>
      <div><small>${L.mCalls}</small><b>${n(e.avg_calls, 1)}</b></div><div><small>${L.mTime}</small><b>${e.avg_grade_ms == null ? "—" : n(e.avg_grade_ms / 1000, 1) + " s"}</b></div><div><small>${L.mWait}</small><b>${e.avg_wait_s == null ? "—" : n(e.avg_wait_s) + " s"}</b></div></div>` : `<p class="arempty">${L.mNone}</p>`}
    ${m.providers && Object.keys(m.providers).length ? `<table class="cmtbl artbl" style="margin-top:8px"><thead><tr><th>${lang === "en" ? "provider" : "제공자"}</th><th>n</th><th>${lang === "en" ? "mean" : "평균"}</th><th>${lang === "en" ? "median" : "중앙값"}</th><th>p90</th><th>max</th><th>${lang === "en" ? "per page" : "쪽당"}</th><th>${lang === "en" ? "tokens in / out" : "토큰 입력 / 출력"}</th><th>${L.mWait}</th></tr></thead><tbody>
      ${Object.entries(m.providers).map(([p, x]) => `<tr><td>${esc(p)}</td><td>${x.n}</td><td>${usd(x.mean_usd)}</td><td>${usd(x.median_usd)}</td><td>${usd(x.p90_usd)}</td><td>${usd(x.max_usd)}</td><td>${usd(x.usd_per_page)}</td><td>${n(x.mean_in_tok)} / ${n(x.mean_out_tok)}</td><td>${x.mean_wait_s == null ? "—" : n(x.mean_wait_s) + " s"}</td></tr>`).join("")}</tbody></table>` : ""}
    ${m.steps.length ? `<details class="arsub"><summary>${L.mStep}</summary><table class="cmtbl artbl"><thead><tr><th>step</th><th>model</th><th>n</th><th>in / out / cached</th><th>${L.mUsd}</th><th>ms</th></tr></thead><tbody>
      ${m.steps.map((x) => `<tr><td>${esc(x.step)}</td><td>${esc(x.provider)}:${esc(x.model || "")}</td><td>${x.n}${x.failed ? ` <span style="color:#c0392b">(${x.failed}✗)</span>` : ""}</td><td>${n(x.in_tok)} / ${n(x.out_tok)} / ${n(x.cached_tok)}${x.pages ? ` · ${x.pages}p` : ""}</td><td>${usd(x.usd)}</td><td>${n(x.avg_ms)}</td></tr>`).join("")}</tbody></table></details>` : ""}
    ${m.sessions.length ? `<details class="arsub"><summary>${L.mRecent} (${m.sessions.length})</summary><table class="cmtbl artbl"><tbody>${m.sessions.slice(0, 30).map((x) => `<tr><td><a href="#/lab/${x.id}">#${x.id}</a> ${esc(x.exam_key)}</td><td>${esc(x.status)}${x.score != null ? ` · ${x.score}/${x.points}` : ""}</td><td>${x.pages}p · ${x.calls || 0} calls</td><td>${usd(x.usd)}${x.full?.partial ? ` → <span title="${lang === "en" ? `handed in ${x.full.handed} of ${x.full.papers} papers: reckoned as the whole sitting, (min + max) × 3/4` : `${x.full.papers}문제 중 ${x.full.handed}문제 제출: 전체 응시로 환산, (최소 + 최대) × 3/4`}">${usd(x.full.usd)}</span>` : ""}</td><td>${x.grade_ms == null ? "—" : n(x.grade_ms / 1000, 1) + " s"}</td></tr>`).join("")}</tbody></table></details>` : ""}
    <p style="margin:8px 0 0"><b>${L.mAcc}</b> — ${a.items ? `${L.mItems} ${a.items} · ${L.mMae} ${a.mae} · ${L.mExact} ${a.exact}% · ${L.mTaskDiff} ${a.task_diff_pct ?? "—"}%` : L.mNone}</p>
    <p style="margin:4px 0 0"><b>${L.mStore}</b> — ${n(st.pages)} · D1 ${n((st.d1_bytes || 0) / 1048576, 1)} MB${m.r2 ? ` · R2 ${n(st.in_r2)}` : ""} · ${L.mKeep(m.keep_hours)}${st.purged ? ` · −${n(st.purged)}` : ""}</p>`;
}
async function arLabAdmin(box) {
  const L = lbt();
  let q; try { q = await cmApi("GET", "/admin/lab/queue"); } catch (e) { box.remove(); return; }
  const mx = await cmApi("GET", "/admin/lab/metrics?days=30").catch(() => null);
  box.innerHTML = `<h3>⏱ ${L.admin}</h3>${mx ? arLabMetrics(mx) : ""}
    <h4 class="arh4">${L.grantH}</h4>
    <form class="arq" id="lbTok"><input name="u" placeholder="${L.user}"><select name="mode" class="cmsel"><option value="add">${L.modeAdd}</option><option value="set">${L.modeSet}</option></select><input name="d" type="number" step="0.1" placeholder="${L.delta}" style="width:150px"><input name="n" placeholder="note">
      <button class="cmbtn sm pri">${T0(L.grantH)}</button><button class="cmbtn sm" type="button" data-look>${L.look}</button><span class="arinfo"></span></form>
    <h4 class="arh4">${L.rubH}</h4>
    <form id="lbRub" class="arpf"><label>exam_key<input name="exam_key" placeholder="ipho2024"></label><label>task<input name="task" placeholder="E1"></label><label>${L.points}<input name="points" type="number" step="0.1" placeholder="10"></label>
      <label>rubric<textarea name="rubric" rows="5" placeholder='[{"id":"A.1","name":"R0","max":0.5,"requirement":"R0 = 108 ± 2 Ω","partial":"…"}]'></textarea></label>
      <label>reference<textarea name="reference" rows="4" placeholder="official answers, tolerances"></textarea></label>
      <button class="cmbtn sm" type="button" data-load>${L.load}</button> <button class="cmbtn pri" type="submit">${arT().save}</button><span class="arinfo"></span></form>
    <h4 class="arh4">${L.queue} (${q.sessions.length})</h4>${q.sessions.map((x) => `<details class="arsub"><summary><b>#${x.id}</b> ${esc(x.exam_key.toUpperCase())} · ${esc(x.nickname)} · ${esc(x.status)} · ${x.n_pages}p</summary>
      <p><a href="#/lab/${x.id}">#/lab/${x.id}</a></p>${x.tasks.map((t) => { const d = (x.detail && x.detail.tasks || {})[t] || {};
        return `<form class="arq" data-lab="${x.id}" data-task="${esc(t)}"><b>${esc(t)}</b> <span>${esc(d.status || "")}${d.why ? " (" + esc(d.why) + ")" : ""}</span>
          <input name="score" type="number" step="0.1" min="0" placeholder="score" style="width:90px"><input name="points" type="number" step="0.1" value="${d.points || 10}" style="width:80px" title="${L.points}"><input name="note" placeholder="note">
          <button class="cmbtn sm pri" type="submit">${L.give}</button><button class="cmbtn sm" type="button" data-re>${L.regrade}</button></form>`; }).join("")}</details>`).join("") || `<p class="arempty">${arT().empty}</p>`}`;
  function T0(x) { return lang === "en" ? "Apply" : "적용"; }
  const tf = box.querySelector("#lbTok"), info = tf.querySelector(".arinfo");
  tf.onsubmit = async (e) => { e.preventDefault(); const amount = {[tf.mode.value === "set" ? "set" : "delta"]: +tf.d.value};
    try { const r = await cmApi("POST", "/admin/lab/tokens", {user: tf.u.value.trim(), ...amount, note: tf.n.value}); info.textContent = `${tf.u.value.trim()} → ${r.tokens}`; }
    catch (er) { info.textContent = er && (er.code === "recent_login_required" || er.error === "recent_login_required") ? L.reLogin : arErr(er); } };
  tf.querySelector("[data-look]").onclick = async () => { try { const r = await cmApi("GET", "/admin/lab/tokens?user=" + encodeURIComponent(tf.u.value.trim())); info.textContent = `${r.user.nickname} (@${r.user.username}): ${r.user.exam_tokens} · ` + r.ledger.slice(0, 5).map((l) => (l.delta > 0 ? "+" : "") + l.delta + " " + l.reason).join(", "); } catch (er) { info.textContent = arErr(er); } };
  const rf = box.querySelector("#lbRub"), ri = rf.querySelector(".arinfo");
  rf.querySelector("[data-load]").onclick = async () => { try { const r = await cmApi("GET", "/admin/lab/rubrics?key=" + encodeURIComponent(rf.exam_key.value.trim()));
    const x = r.rubrics.find((y) => y.task === rf.task.value.trim()) || r.rubrics[0]; if (!x) { ri.textContent = "—"; return; }
    rf.task.value = x.task; rf.points.value = x.points; rf.rubric.value = JSON.stringify(JSON.parse(x.rubric), null, 1); rf.reference.value = x.reference || ""; ri.textContent = r.rubrics.map((y) => y.task).join(", "); } catch (er) { ri.textContent = arErr(er); } };
  rf.onsubmit = async (e) => { e.preventDefault(); try { await cmApi("POST", "/admin/lab/rubrics", {exam_key: rf.exam_key.value.trim(), task: rf.task.value.trim(), points: +rf.points.value, rubric: rf.rubric.value, reference: rf.reference.value}); ri.textContent = arT().saved; } catch (er) { ri.textContent = arErr(er); } };
  for (const f of box.querySelectorAll("[data-lab]")) {
    const send = async (b) => { try { await cmApi("POST", `/admin/lab/${f.dataset.lab}`, {task: f.dataset.task, ...b}); arLabAdmin(box); } catch (er) { cmToast(arErr(er)); } };
    f.onsubmit = (e) => { e.preventDefault(); send({score: +f.score.value, points: +f.points.value, note: f.note.value}); };
    f.querySelector("[data-re]").onclick = () => send({regrade: true});
  }
}

/* ── admin ── */
async function arAdmin(root, alive) {
  const T = arT(), [pj, qj] = await Promise.all([cmApi("GET", "/admin/problems"), cmApi("GET", "/admin/queue")]); if (!alive()) return;
  const F = ["id", "week", "no", "kind", "subject", "level", "points", "title_ko", "title_en", "body_ko", "body_en", "unit", "answer", "rubric", "model_ko", "model_en", "source", "opens_at", "closes_at"];
  const big = ["body_ko", "body_en", "rubric", "model_ko", "model_en"];
  root.innerHTML = `
    <div class="cmtop"><div><h1>${T.admin}</h1></div>${arModelTestLink()}</div>
    <div class="arpanel"><h3>${T.queue} (${qj.subs.length})</h3>${qj.subs.map((s) => `
      <details class="arsub"><summary><b>#${s.id}</b> ${esc(s.title_ko)} · ${esc(s.nickname)} · ${esc(s.status)}</summary><pre class="aranswer">${esc(s.answer)}</pre>
        <pre class="aranswer small">${esc(s.rubric || "")}</pre>
        <form class="arq" data-id="${s.id}"><input name="score" type="number" min="0" max="${s.points}" placeholder="0–${s.points}"><input name="note" placeholder="note">
          <button class="cmbtn sm pri" type="submit">${T.giveScore}</button><button class="cmbtn sm" type="button" data-re="1">${T.regrade}</button></form></details>`).join("") || `<p class="arempty">${T.empty}</p>`}</div>
    <div class="arpanel"><h3>${T.addP}</h3>
      <select id="arPick" class="cmsel"><option value="">— new —</option>${pj.problems.map((x) => `<option value="${x.id}">${esc(arPeriodLabel(x))} #${x.no} ${esc(x.title_ko)}</option>`).join("")}</select>
      <form id="arPF" class="arpf">${F.map((k) => big.includes(k) ? `<label>${k}<textarea name="${k}" rows="4"></textarea></label>` : `<label>${k === "week" ? (lang === "ko" ? "월 (YYYY-MM)" : "Month (YYYY-MM)") : k}<input name="${k}"${k === "week" ? ' placeholder="2026-11"' : ""}></label>`).join("")}
        <p class="arempty">answer (short): {"value":1.79,"rel":0.005} or {"value":5.19,"abs":0.02} · rubric (essay): [{"id":"A","name":"…","max":25,"requirement":"…","partial":"…"}] · level: 1–30 (Bronze V = 1 … Bronze I = 5, Silver V = 6 … Ruby I = 30) · opens_at/closes_at: unix seconds</p>
        <button class="cmbtn pri" type="submit">${T.save}</button><span class="arinfo"></span></form></div>
    <div class="arpanel" id="arLabAdm"></div>
    <div class="arpanel" id="arGuardAdm"></div>`;
  arGuardAdmin(root.querySelector("#arGuardAdm"));
  if ((ar.health || {}).lab) arLabAdmin(root.querySelector("#arLabAdm")); else root.querySelector("#arLabAdm").remove();
  const pf = root.querySelector("#arPF");
  root.querySelector("#arPick").onchange = (e) => { const x = pj.problems.find((y) => y.id == e.target.value) || {}; for (const k of F) pf[k].value = x[k] == null ? "" : x[k]; };
  pf.onsubmit = async (e) => { e.preventDefault(); const d = {}; for (const k of F) d[k] = pf[k].value;
    for (const k of ["no", "level", "points", "opens_at", "closes_at"]) d[k] = d[k] === "" ? undefined : +d[k];
    try { const r = await cmApi("POST", "/admin/problems", d); pf.id.value = r.id; pf.querySelector(".arinfo").textContent = T.saved + " #" + r.id; } catch (er) { pf.querySelector(".arinfo").textContent = arErr(er); } };
  for (const q of root.querySelectorAll(".arq")) {
    const send = async (b) => { try { await cmApi("POST", `/admin/submissions/${q.dataset.id}`, b); arAdmin(root, alive); } catch (er) { cmToast(arErr(er)); } };
    q.onsubmit = (e) => { e.preventDefault(); send({score: q.score.value, note: q.note.value}); };
    q.querySelector("[data-re]").onclick = () => send({regrade: true, lang});
  }
}

/* admins: accounts suspended for an answer that instructed the grader, and answers flagged for review (injection-guard.js) */
async function arGuardAdmin(box) {
  const en = lang === "en", L = en ? {h: "Answers that tried to instruct the grader", sus: "Suspended accounts", flags: "Flagged for review (graded as usual, account untouched)", none: "None", lift: "Lift suspension", clear: "Reviewed", lifted: "lifted", cleared: "reviewed", reLogin: "For safety, log in again first."}
    : {h: "채점 AI에게 지시하려 한 답안", sus: "정지된 계정", flags: "검토 필요 (채점은 그대로 진행, 계정 조치 없음)", none: "없음", lift: "정지 해제", clear: "검토 완료", lifted: "해제됨", cleared: "검토함", reLogin: "보안을 위해 다시 로그인한 뒤 해 주세요."};
  let d; try { d = await cmApi("GET", "/admin/suspensions"); } catch (e) { box.innerHTML = `<h3>${L.h}</h3><p class="arempty">${esc(arErr(e))}</p>`; return; }
  const when = (t) => new Date(t * 1000).toLocaleString(en ? "en-GB" : "ko-KR", {timeZone: "Asia/Seoul"});
  const ev = (list) => (list || []).map((x) => `<li><code>${esc(x.rule)}</code> ${esc(x.passage)}</li>`).join("");
  const sus = d.suspensions || [], flags = d.flags || [], open = flags.filter((f) => !f.cleared_at).length;
  box.innerHTML = `<h3>${L.h}</h3>
    <h4 style="margin:10px 0 6px">${L.sus} (${sus.filter((x) => !x.lifted_at).length})</h4>
    ${sus.map((x) => `<details class="arsub"><summary>${esc(x.nickname || "#" + x.user_id)} · ${esc(x.source)} · ${when(x.created_at)}${x.lifted_at ? ` · ${L.lifted}` : ""}</summary><ul>${ev(x.evidence)}</ul>
      ${x.lifted_at ? "" : `<button class="cmbtn sm" type="button" data-lift="${x.user_id}">${L.lift}</button>`}</details>`).join("") || `<p class="arempty">${L.none}</p>`}
    <h4 style="margin:14px 0 6px">${L.flags} (${open})</h4>
    ${flags.map((f) => `<details class="arsub"${f.cleared_at ? ' style="opacity:.6"' : ""}><summary>${esc(f.nickname || "#" + f.user_id)} · ${esc(f.source)} · ${when(f.created_at)}${f.cleared_at ? ` · ${L.cleared}` : ""}</summary><ul>${ev(f.evidence)}</ul>
      ${f.cleared_at ? "" : `<button class="cmbtn sm" type="button" data-clear="${f.id}">${L.clear}</button>`}</details>`).join("") || `<p class="arempty">${L.none}</p>`}`;
  for (const b of box.querySelectorAll("[data-lift]")) b.onclick = async () => { try { await cmApi("POST", `/admin/suspensions/${b.dataset.lift}/lift`); arGuardAdmin(box); } catch (e) { cmToast(e.code === "recent_login_required" ? L.reLogin : arErr(e)); } };
  for (const b of box.querySelectorAll("[data-clear]")) b.onclick = async () => { try { await cmApi("POST", `/admin/flags/${b.dataset.clear}/clear`); arGuardAdmin(box); } catch (e) { cmToast(arErr(e)); } };
}

/* Developer-only provider comparison. It does not create an exam or submit marks. */
async function arServerGuide(root, alive) {
  const english = lang === "en", T = english ? {
    denied: "The operations guide is available to developer accounts.", login: "Sign in", retry: "Try again", failed: "Unable to load the operations guide."
  } : {denied: "개발자 계정만 운영 가이드를 열 수 있습니다.", login: "로그인", retry: "다시 시도", failed: "운영 가이드를 불러오지 못했습니다."};
  if (!alive()) return;
  const denied = () => {
    if (!cm.me) try { sessionStorage.setItem("hlCmBack", "#/lab/server-guide"); } catch (_) {}
    root.innerHTML = `<div class="cmnote">${T.denied}${!cm.me ? ` <a class="cmbtn sm" href="#/login">${T.login}</a>` : ""}</div>`;
  };
  if (!cmTok()) { denied(); return; }
  try {
    // Revalidate against primary before downloading the developer-only UI.
    // The guide contains no credentials; the server role remains authoritative.
    const identity = await cmApi("GET", "/me", undefined, {forcePrimary:true});
    if (!alive()) return;
    cm.me = identity.user || null; cm.meChecked = true;
    if (cm.me?.role !== "admin") { denied(); return; }
    await siteDataLoader.load("developer-guide");
    if (!alive() || cm.me?.role !== "admin") return;
    ar.poller = window.HL_SERVER_GUIDE.mount(root, {language:lang, apiBase:cmBase(), alive:() => alive() && cm.me?.role === "admin"});
  } catch (_) {
    if (!alive()) return;
    root.innerHTML = `<div class="cmnote">${T.failed} <button type="button" class="cmbtn sm" data-retry-server-guide>${T.retry}</button></div>`;
    root.querySelector("[data-retry-server-guide]").onclick = () => arServerGuide(root, alive);
  }
}

const AR_MODEL_PIPELINES = ["gemini-gemini", "gemini-deepseek", "deepseek-deepseek"];
function arModelTestLabels() {
  return lang === "en" ? {
    title: "Developer model test", link: "Model test · developer", back: "My exams",
    intro: "Select a past exam and compare OCR and grading on the same answer pages.",
    examMode: "Select past exam", manualMode: "Advanced · enter manually", competition: "Competition", year: "Year / stage", exam: "Problem / task", wholePaper: "Whole paper",
    loadingExams: "Loading past exams…", noExams: "No selectable past exams were found.", badExam: "Select a past-exam problem or task.", examLoadFailed: "The past-exam list could not be loaded. Select the year again to retry.",
    paper: "Problem PDF", answerSheet: "Answer sheet", solution: "Published solution", mark: "Published marking criteria", publishedReference: "Published reference material is available. Scoring depends on the criteria verified by the server.",
    independentReference: "No official marking criteria are available. The common reference is independently prepared and the result provides qualitative feedback without a numeric score.",
    reference: "Common reference preparation", referenceCached: "Reused common reference · no preparation API call in this run", pipelineCost: "OCR + grading cost", referenceCost: "Common reference preparation cost", qualitative: "Qualitative feedback · no official marking criteria",
    runCost: "Running a test uses external model APIs and may incur charges. The first run may also prepare a shared Gemini reference; later combinations reuse it. Selecting an exam or photos makes no AI calls.",
    referenceBusy: "Another paper reference is being prepared. Try again after it finishes.", referenceLarge: "The reference PDFs exceed the size limit. Choose another paper or use manual input.", referenceScope: "The selected paper or question range could not be verified. Choose another item or use manual input.", referenceUnavailable: "Common reference preparation is unavailable. Gemini must be connected before running an exam test.", referenceFailed: "The common reference could not be prepared. OCR and grading were not completed.",
    separate: "These test results do not enter learning records or rankings and do not use exam tokens.",
    denied: "This test is available only to developer accounts.", login: "Sign in", retry: "Try again",
    problem: "Problem statement", rubric: "Reference answer and marking criteria", points: "Full marks",
    images: "Answer images", imageHint: n => `Choose up to ${n} JPEG, PNG or WebP images, in page order.`,
    choice: "OCR and grading combination", run: "Run selected test", preparing: "Preparing images…", running: "Running OCR and grading…",
    empty: "Run another combination with the same inputs to compare the results here.",
    unavailable: "Not connected", ocr: "OCR", grading: "Grading", text: "Recognized answer", uncertain: "Check the transcription",
    feedback: "Grading feedback", review: "Needs review · no final score", incomplete: "Grading incomplete", testIncomplete: "Test incomplete", elapsed: "Total time", usage: "API usage", partialUsage: "Known API usage · partial total",
    totalCost: "Estimated total · USD", costRange: "Estimated range · USD", partialCost: "Known subtotal · USD", unknown: "Unconfirmed", totalUnknown: "Final total unconfirmed",
    totalTokens: "Total tokens", knownTokens: "Known tokens", details: "Stage timing, tokens and prices", requestedModel: "Requested model", resolvedModel: "Response model",
    started: "Started", finished: "Finished", latency: "Response time", tokenRate: "Output tokens/s · reference", inputAll: "Input · includes cache", uncached: "Uncached input", cacheInput: "Cached input", outputAll: "Output · includes thinking", thinking: "Thinking · part of output",
    item: "Billing item", unitPrice: "Price · USD", itemCost: "Estimated cost · USD", perMillion: "per 1M tokens", perToken: "per token", subtotal: "Stage subtotal", priceSource: "Official prices", checked: "Checked",
    pricingNote: "Estimated from public paid Standard token prices; your actual bill may differ.", accountingNote: "Cached input is part of input; thinking tokens are part of output. They are not added twice to totals or costs.", speedNote: "Output tokens/s uses the full request response time and is only a reference.", noOcrResult: "No OCR result was returned.",
    calls: "API calls", input: "input", output: "output", cached: "cached", seconds: "s",
    failed: "The test could not be completed.", geminiOff: "Gemini is not connected.", deepseekOff: "DeepSeek is not connected.",
    badPipeline: "Choose one of the available combinations.", badProblem: "Enter a problem statement within the text limit.",
    badRubric: "Enter the reference answer and marking criteria within the text limit.", badPoints: "Check the full-mark value.",
    badImages: "Choose valid answer images.", tooMany: n => `Choose at most ${n} images.`, tooLarge: "An image is too large to send clearly. Choose a smaller original.",
    auth: "The model provider rejected its API credentials.", limited: "The request limit was reached. Try again later.",
    model: "The configured model is unavailable for this test.", timeout: "The model test timed out. Try again.",
    invalid: "The model did not return a valid result.", noText: "No answer text could be read from the images.",
    network: "The server could not be reached. Check the connection and try again.",
    pipeline: ["1. Gemini OCR + Gemini grading", "2. Gemini OCR + DeepSeek grading", "3. DeepSeek OCR + DeepSeek grading"]
  } : {
    title: "개발자 모델 테스트", link: "모델 테스트 · 개발자", back: "내 시험",
    intro: "기출을 선택하고 같은 답안으로 OCR·채점 조합을 비교합니다.",
    examMode: "기출 선택", manualMode: "고급 · 직접 입력", competition: "대회", year: "연도·차수", exam: "문제·과제", wholePaper: "시험지 전체",
    loadingExams: "기출 목록을 불러오고 있습니다…", noExams: "선택할 수 있는 기출이 없습니다.", badExam: "기출 문제·과제를 선택하세요.", examLoadFailed: "기출 목록을 불러오지 못했습니다. 연도를 다시 선택해 재시도하세요.",
    paper: "문제 PDF", answerSheet: "답안지", solution: "공개 정답·해설", mark: "공개 채점 기준", publishedReference: "공개된 참고 자료가 있습니다. 서버가 확인한 채점 기준에 따라 점수 제공 여부가 결정됩니다.",
    independentReference: "공식 채점 기준이 없어 공통 기준을 독립적으로 준비합니다. 점수 없이 정성 피드백을 제공합니다.",
    reference: "공통 기준 준비", referenceCached: "공통 기준 재사용 · 이번 실행의 준비 API 호출 없음", pipelineCost: "OCR·채점 비용", referenceCost: "공통 기준 준비 비용", qualitative: "정성 피드백 · 공식 채점 기준 없음",
    runCost: "테스트 실행 시 외부 모델 API 사용료가 발생할 수 있습니다. 첫 실행은 Gemini 공통 기준 준비가 추가될 수 있으며 이후 조합은 이를 재사용합니다. 기출·사진 선택만으로 AI를 호출하지 않습니다.",
    referenceBusy: "다른 기출의 공통 기준을 준비 중입니다. 완료 후 다시 실행해 주세요.", referenceLarge: "참조 PDF가 용량 제한을 넘었습니다. 다른 문항이나 직접 입력 방식을 선택해 주세요.", referenceScope: "선택한 문제·교시의 문항 범위를 확인하지 못했습니다. 다른 항목이나 직접 입력 방식을 선택해 주세요.", referenceUnavailable: "공통 기준을 준비할 수 없습니다. 기출 테스트를 실행하려면 Gemini 연결이 필요합니다.", referenceFailed: "공통 기준을 준비하지 못해 OCR·채점을 완료하지 못했습니다.",
    separate: "테스트 결과는 학습 기록·랭킹에 반영되지 않으며 실전 토큰을 사용하지 않습니다.",
    denied: "개발자 계정만 사용할 수 있는 테스트입니다.", login: "로그인", retry: "다시 시도",
    problem: "문제", rubric: "기준 정답·채점 기준", points: "만점",
    images: "답안 사진", imageHint: n => `JPEG·PNG·WebP 사진을 쪽 순서대로 최대 ${n}장 선택하세요.`,
    choice: "OCR·채점 조합", run: "선택한 조합 테스트", preparing: "사진을 준비하고 있습니다…", running: "OCR·채점을 실행하고 있습니다…",
    empty: "같은 입력으로 다른 조합도 실행하면 결과를 나란히 비교할 수 있습니다.",
    unavailable: "연결 안 됨", ocr: "OCR", grading: "채점", text: "OCR 원문", uncertain: "판독 확인",
    feedback: "채점 피드백", review: "검토 필요 · 점수 미확정", incomplete: "채점 미완료", testIncomplete: "테스트 미완료", elapsed: "전체 시간", usage: "API 사용량", partialUsage: "확인된 API 사용량 · 부분 집계",
    totalCost: "예상 총비용 · USD", costRange: "예상 비용 범위 · USD", partialCost: "확인된 부분합 · USD", unknown: "미확정", totalUnknown: "총액 미확정",
    totalTokens: "총 토큰", knownTokens: "확인된 토큰", details: "단계별 시간·토큰·단가", requestedModel: "요청 모델", resolvedModel: "응답 모델",
    started: "시작", finished: "종료", latency: "응답 시간", tokenRate: "출력 토큰/초 · 참고", inputAll: "입력 · 캐시 포함", uncached: "비캐시 입력", cacheInput: "캐시 입력", outputAll: "출력 · 생각 포함", thinking: "생각 · 출력의 일부",
    item: "비용 항목", unitPrice: "단가 · USD", itemCost: "예상 비용 · USD", perMillion: "100만 토큰당", perToken: "1토큰당", subtotal: "단계 합계", priceSource: "공식 단가", checked: "확인일",
    pricingNote: "유료 Standard 공개 단가 기준 예상비용이며 실제 청구액과 다를 수 있습니다.", accountingNote: "캐시 입력은 입력에, 생각 토큰은 출력에 포함됩니다. 합계·비용에 다시 더하지 않습니다.", speedNote: "출력 토큰/초는 요청 전체 응답시간 기준 참고값입니다.", noOcrResult: "반환된 OCR 결과가 없습니다.",
    calls: "API 호출수", input: "입력", output: "출력", cached: "캐시", seconds: "초",
    failed: "테스트를 완료하지 못했습니다.", geminiOff: "Gemini가 연결되지 않았습니다.", deepseekOff: "DeepSeek가 연결되지 않았습니다.",
    badPipeline: "사용할 수 있는 조합을 선택하세요.", badProblem: "문제를 글자 수 제한 안에서 입력하세요.",
    badRubric: "기준 정답·채점 기준을 글자 수 제한 안에서 입력하세요.", badPoints: "만점을 확인하세요.",
    badImages: "올바른 답안 사진을 선택하세요.", tooMany: n => `사진을 최대 ${n}장 선택하세요.`, tooLarge: "사진을 선명하게 전송하기에는 용량이 큽니다. 더 작은 원본을 선택하세요.",
    auth: "모델 제공업체가 API 인증을 거부했습니다.", limited: "요청 한도에 도달했습니다. 잠시 후 다시 시도하세요.",
    model: "설정된 모델로 이 테스트를 실행할 수 없습니다.", timeout: "모델 테스트 응답 시간이 초과됐습니다. 다시 시도하세요.",
    invalid: "모델이 올바른 결과를 반환하지 않았습니다.", noText: "사진에서 답안 글씨를 읽지 못했습니다.",
    network: "서버에 연결하지 못했습니다. 연결 상태를 확인한 뒤 다시 시도하세요.",
    pipeline: ["1. Gemini OCR + Gemini 채점", "2. Gemini OCR + DeepSeek 채점", "3. DeepSeek OCR + DeepSeek 채점"]
  };
}
/* Admins: sign-ups, grading and Hasla AI use. The numbers come from /api/admin/stats, which the server answers
   only for an admin session; this page holds nothing of its own, so opening it without that role shows nothing. */
async function arAdminStats(root, alive, days) {
  const en = lang === "en", L = en ? {
    h: "Site statistics", note: "The statistics exclude admin accounts. Dates follow Korea Standard Time.", denied: "Only admin accounts can see the site statistics.", login: "Sign in",
    people: "Members", graded: "Graded at least once", labGraded: "Exam-mode gradings", monthly: "Monthly problem gradings", ai: "Hasla AI questions",
    today: "today", d7: "last 7 days", period: "last %d days", of: "people", guests: "guests", membersAsked: "members",
    accounts: "Accounts", created: "Accounts ever made", active: "Active", deleted: "Deleted", suspended: "Suspended", admins: "Admin accounts", pending: "Signed in but no username yet",
    methods: "How members sign in", password: "Username & password", daily: "By day", day: "Day", signups: "Sign-ups", lab: "Exam gradings", mo: "Monthly gradings",
    exams: "Most graded exams", exam: "Exam", times: "Gradings", statuses: "Exam sessions by state", status: "State", all: "All", members: "Members only",
    waiting: "waiting for grading", visitors: "Visitors", views: "Page loads", visitNote: "Visitors are counted once per browser per day; counting started on 10 November 2026.", byCountry: "Visitors by country", byRegion: "Visitors by region", country: "Country", region: "Region", unknown: "Unknown", countriesN: "%d countries", pay: "Payments", orders: "Orders", amount: "Amount", none: "None yet", table: "Show as a table", refresh: "Refresh", failed: "Could not load the statistics.", at: "As of"
  } : {
    h: "사이트 통계", note: "통계 집계에서 관리자 계정을 제외합니다. 날짜는 한국 시간 기준입니다.", denied: "관리자 계정만 사이트 통계를 볼 수 있습니다.", login: "로그인",
    people: "회원", graded: "채점 받은 사람", labGraded: "실전 모드 채점", monthly: "월간 문제 채점", ai: "Hasla AI 질문",
    today: "오늘", d7: "최근 7일", period: "최근 %d일", of: "명", guests: "비회원", membersAsked: "회원",
    accounts: "계정", created: "지금까지 만들어진 계정", active: "활성", deleted: "탈퇴·삭제", suspended: "정지", admins: "관리자 계정", pending: "인증만 하고 아이디를 안 정함",
    methods: "로그인 방법 (활성 회원)", password: "아이디·비밀번호", daily: "날짜별", day: "날짜", signups: "가입", lab: "실전 채점", mo: "월간 채점",
    exams: "많이 채점된 시험", exam: "시험", times: "채점 수", statuses: "실전 모드 세션 상태", status: "상태", all: "전체", members: "회원만",
    waiting: "채점 대기", visitors: "방문자", views: "페이지 열람", visitNote: "방문자는 브라우저마다 하루에 한 번 셉니다. 2026년 11월 10일부터 세기 시작했습니다.", byCountry: "국가별 방문자", byRegion: "지역별 방문자", country: "국가", region: "지역", unknown: "알 수 없음", countriesN: "%d개 국가", pay: "결제", orders: "주문", amount: "금액", none: "아직 없음", table: "표로 보기", refresh: "새로고침", failed: "통계를 불러오지 못했습니다.", at: "기준 시각"
  };
  const denied = () => {
    if (!cm.me) try { sessionStorage.setItem("hlCmBack", "#/lab/admin-stats"); } catch (_) {}
    root.innerHTML = `<div class="cmnote">${L.denied}${!cm.me ? ` <a class="cmbtn sm" href="#/login">${L.login}</a>` : ""}</div>`;
  };
  if (!cmTok() || cm.me?.role !== "admin") { denied(); return; }
  root.innerHTML = `<div class="cmtop"><div><h1>${L.h}</h1></div></div>${arModelTestLink("admin-stats")}<p class="arempty">…</p>`;
  let d;
  try { d = await cmApi("GET", "/admin/stats?days=" + (days || 30)); }
  catch (e) { if (!alive()) return; if (e.status === 401 || e.status === 403) { denied(); return; }
    root.querySelector(".arempty").innerHTML = `${L.failed} ${esc(arErr(e))}`; return; }
  if (!alive()) return;
  const n = (v) => Number(v || 0).toLocaleString(en ? "en-US" : "ko-KR"), u = d.users, per = L.period.replace("%d", d.days);
  const signupLabels = en ? {lab: "HaslaLab", nonsul: "Hasla Nonsul", unknown: "Unknown source"}
    : {lab: "하슬라랩 가입", nonsul: "하슬라논술 가입", unknown: "가입 경로 확인 불가"};
  const tile = (label, big, sub) => `<div class="arstat-tile"><span>${label}</span><b>${big}</b>${sub ? `<small>${sub}</small>` : ""}</div>`;
  const sum = (k) => d.series.reduce((a, x) => a + x[k], 0);
  /* one small bar chart per measure, each on its own scale (no shared axis across different measures) */
  const bars = (k, label) => {
    const max = Math.max(1, ...d.series.map((x) => x[k])), w = 300 / d.series.length;
    return `<figure class="arstat-chart"><figcaption><b>${label}</b><span>${per} · ${n(sum(k))} · max ${n(max)}</span></figcaption>
      <svg viewBox="0 0 300 64" preserveAspectRatio="none" role="img" aria-label="${esc(label)}">
        <line x1="0" y1="63.5" x2="300" y2="63.5" class="arstat-base"/>
        ${d.series.map((x, i) => { const h = x[k] ? Math.max(2, (x[k] / max) * 60) : 0;
          return `<g><rect class="arstat-hit" x="${i * w}" y="0" width="${w}" height="64"/>${h ? `<rect class="arstat-bar" x="${i * w + 1}" y="${64 - h}" width="${Math.max(1, w - 2)}" height="${h}" rx="1.5"/>` : ""}<title>${x.day}: ${n(x[k])}</title></g>`; }).join("")}
      </svg><div class="arstat-axis"><span>${d.series[0].day.slice(5)}</span><span>${d.series.at(-1).day.slice(5)}</span></div></figure>`;
  };
  let names = null; try { names = new Intl.DisplayNames([en ? "en" : "ko"], {type: "region"}); } catch (_) {}
  const country = (c) => c === "XX" || !c ? L.unknown : ((names && names.of(c)) || c);
  const v = d.visits || {views: 0, visitors: 0, views_today: 0, visitors_today: 0, countries: 0, by_country: [], by_region: []};
  const provider = (k) => k === "password" ? L.password : ({google: "Google", github: "GitHub", discord: "Discord", kakao: en ? "Kakao" : "카카오", naver: "NAVER"})[k] || k;
  const methods = Object.entries(u.methods || {}).sort((a, b) => b[1] - a[1]);
  const statuses = Object.entries(d.lab.statuses || {}).sort((a, b) => b[1].all - a[1].all);
  root.innerHTML = `<div class="cmtop"><div><h1>${L.h}</h1><p class="arempty" style="margin:4px 0 0">${L.note} ${L.at}: ${esc(new Date(d.generated_at * 1000).toLocaleString(en ? "en-GB" : "ko-KR", {timeZone: "Asia/Seoul"}))}</p></div>
      <div style="display:flex;gap:6px;align-items:center">${[7, 30, 90].map((x) => `<button type="button" class="cmbtn sm" data-days="${x}" ${x === d.days ? 'aria-pressed="true" style="font-weight:700"' : ""}>${en ? x + "d" : x + "일"}</button>`).join("")}
      <button type="button" class="cmbtn sm" data-refresh>${L.refresh}</button></div></div>
    ${arModelTestLink("admin-stats")}
    <style>.arstat-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;margin-bottom:14px}
      .arstat-tile{border:1px solid var(--cm-line);border-radius:12px;padding:12px 14px;display:flex;flex-direction:column;gap:2px}
      .arstat-tile span{font-size:12.5px;opacity:.75}.arstat-tile b{font-size:26px;line-height:1.15;font-variant-numeric:tabular-nums}.arstat-tile small{font-size:12px;opacity:.7}
      .arstat-charts{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:14px}
      .arstat-chart{margin:0}.arstat-chart figcaption{display:flex;justify-content:space-between;gap:8px;font-size:12.5px;margin-bottom:4px}.arstat-chart figcaption span{opacity:.7}
      .arstat-chart svg{width:100%;height:64px;display:block}.arstat-bar{fill:var(--cm-acc,#3b5bdb)}.arstat-hit{fill:transparent}.arstat-hit:hover+.arstat-bar,g:hover>.arstat-bar{opacity:.75}
      .arstat-base{stroke:var(--cm-line,#e3e8ee);stroke-width:1}.arstat-axis{display:flex;justify-content:space-between;font-size:11px;opacity:.6}
      .arstat-t{width:100%;border-collapse:collapse;font-size:13px}.arstat-t th,.arstat-t td{text-align:left;padding:5px 8px;border-bottom:1px solid var(--cm-line)}.arstat-t td.r,.arstat-t th.r{text-align:right;font-variant-numeric:tabular-nums}</style>
    <details class="arpanel" data-member-countries><summary>${en?"Country by member":"회원별 국가 조회"}</summary>
      <p>${en?"Country selected in the member’s learning profile.":"회원이 학습 프로필에 직접 선택한 국가입니다."}</p>
      <form class="aractions"><input name="q" class="cmfield" type="search" maxlength="64" aria-label="${en?"Username, nickname or member ID":"아이디, 닉네임 또는 회원 번호"}" placeholder="${en?"Username, nickname or member ID":"아이디, 닉네임 또는 회원 번호"}"><button type="submit" class="cmbtn sm">${en?"Search":"검색"}</button></form>
      <div data-country-results aria-live="polite"></div><button type="button" class="cmbtn sm" data-country-more hidden>${en?"Next page":"다음 페이지"}</button>
    </details>
    ${d.signup_sources ? `<div class="arpanel"><h3>${en ? "Sign-ups by first service" : "최초 가입 서비스별 통계"}</h3>
      <div class="arstat-grid">${Object.entries(signupLabels).map(([key, label]) => {
        const s = d.signup_sources[key] || {};
        return tile(label, n(s.period), `${per} · ${L.today} ${n(s.today)} · ${L.active} ${n(s.active)}`);
      }).join("")}</div><p class="arempty">${en ? "Older accounts without a recorded sign-up source are listed as unknown." : "가입 경로 기록이 없는 기존 계정은 확인 불가로 표시합니다."}</p></div>` : ""}
    ${d.funnel ? (() => { const f = d.funnel, paid = (d.pay || []).filter((x) => x.status === "paid" || x.status === "done").reduce((a, x) => a + x.orders, 0);
      const pct = (a, b) => b ? Math.round(a / b * 100) + "%" : "–";
      const step = (label, val, base, hint) => `<div class="arstat-tile arfun"><span>${label}</span><b>${n(val)}</b><small>${base == null ? hint : pct(val, base) + " · " + hint}</small></div>`;
      return `<div class="arpanel"><h3>${en ? "Weekly growth metrics" : "주간 핵심 지표"}</h3>
        <p class="arempty" style="margin:0 0 8px">${en ? `HaslaLab sign-ups in the ${per.toLowerCase()}, followed through. Admin accounts excluded.` : `${per} 하슬라랩 가입자를 끝까지 따라간 수치입니다. 관리자 계정은 뺐습니다.`}</p>
        <div class="arstat-grid">
          ${step(en ? "1. Visitors" : "1. 방문", v.visitors, null, `${L.today} ${n(v.visitors_today)}`)}
          ${step(en ? "2. Sign-ups (HaslaLab)" : "2. 가입 (하슬라랩)", f.signed, v.visitors, en ? "of visitors" : "방문 대비")}
          ${step(en ? "3. First real problem" : "3. 첫 실제 문제 풀이", f.first_real, f.signed, en ? `of sign-ups · placement ${n(f.placed)}` : `가입 대비 · 수준 찾기만 ${n(f.placed)}`)}
          ${step(en ? "4. Came back (2+ days)" : "4. 재방문 (2일 이상)", f.second_day, f.signed, en ? `of sign-ups · active 7d ${n(f.active_7d)}` : `가입 대비 · 최근 7일 활동 ${n(f.active_7d)}`)}
          ${step(en ? "5. Paid" : "5. 결제 완료", paid, f.signed, en ? "of sign-ups" : "가입 대비")}
        </div>
        ${f.weeks.length ? `<table class="arstat-t"><thead><tr><th>${en ? "Sign-up week" : "가입 주"}</th><th class="r">${en ? "Sign-ups" : "가입"}</th><th class="r">${en ? "First real problem" : "첫 문제"}</th><th class="r">${en ? "2+ days" : "2일+"}</th></tr></thead>
          <tbody>${f.weeks.map((w) => `<tr><td>${esc(w.week)}</td><td class="r">${n(w.signed)}</td><td class="r">${n(w.first_real)} <small style="opacity:.6">${pct(w.first_real, w.signed)}</small></td><td class="r">${n(w.second_day)} <small style="opacity:.6">${pct(w.second_day, w.signed)}</small></td></tr>`).join("")}</tbody></table>` : ""}
      </div>`; })() : ""}
    <div class="arstat-grid">
      ${tile(L.visitors, n(v.visitors), `${L.today} ${n(v.visitors_today)} · ${L.views} ${n(v.views)} · ${L.countriesN.replace("%d", n(v.countries))}`)}
      ${tile(L.people, n(u.people) + (en ? "" : L.of), `${L.today} +${n(u.new_today)} · ${L.d7} +${n(u.new_7d)}`)}
      ${tile(L.graded, n(d.graded.people) + (en ? "" : L.of), `${L.lab} ${n(d.lab.graded_people)} · ${L.mo} ${n(d.monthly.graded_people)}`)}
      ${tile(L.labGraded, n(d.lab.graded), `${L.d7} ${n(d.lab.graded_7d)}`)}
      ${tile(L.monthly, n(d.monthly.graded), d.monthly.waiting ? `${L.waiting} ${n(d.monthly.waiting)}` : "")}
      ${tile(L.ai, n(d.ai.asked), `${L.d7} ${n(d.ai.asked_7d)} · ${L.guests} ${n(d.ai.guests)} · ${L.membersAsked} ${n(d.ai.members)}`)}
    </div>
    <div class="arpanel"><h3>${L.daily}</h3><div class="arstat-charts">${bars("visitors", L.visitors)}${bars("signups", L.signups)}${d.signup_sources ? Object.entries(signupLabels).map(([key, label]) => bars("signup_" + key, label)).join("") : ""}${bars("lab", L.lab)}${bars("monthly", L.mo)}${bars("ai", L.ai)}</div>
      <details style="margin-top:10px"><summary style="cursor:pointer">${L.table}</summary><table class="arstat-t"><thead><tr><th>${L.day}</th><th class="r">${L.visitors}</th><th class="r">${L.views}</th><th class="r">${L.signups}</th><th class="r">${L.lab}</th><th class="r">${L.mo}</th><th class="r">${L.ai}</th></tr></thead>
        <tbody>${d.series.slice().reverse().map((x) => `<tr><td>${x.day}</td><td class="r">${n(x.visitors)}</td><td class="r">${n(x.views)}</td><td class="r">${n(x.signups)}</td><td class="r">${n(x.lab)}</td><td class="r">${n(x.monthly)}</td><td class="r">${n(x.ai)}</td></tr>`).join("")}</tbody></table></details></div>
    <div class="arstat-charts">
      <div class="arpanel"><h3>${L.byCountry}</h3>${v.by_country.length ? `<table class="arstat-t"><thead><tr><th>${L.country}</th><th class="r">${L.visitors}</th><th class="r">${L.views}</th></tr></thead><tbody>${v.by_country.map((x) => `<tr><td>${esc(country(x.country))}</td><td class="r">${n(x.visitors)}</td><td class="r">${n(x.views)}</td></tr>`).join("")}</tbody></table>` : `<p class="arempty">${L.none}</p>`}</div>
      <div class="arpanel"><h3>${L.byRegion}</h3>${v.by_region.length ? `<table class="arstat-t"><thead><tr><th>${L.region}</th><th class="r">${L.visitors}</th><th class="r">${L.views}</th></tr></thead><tbody>${v.by_region.map((x) => `<tr><td>${esc(x.region)} <small style="opacity:.65">${esc(country(x.country))}</small></td><td class="r">${n(x.visitors)}</td><td class="r">${n(x.views)}</td></tr>`).join("")}</tbody></table>` : `<p class="arempty">${L.none}</p>`}</div>
    </div>
    <p class="arempty" style="margin:-4px 0 14px">${L.visitNote}</p>
    <div class="arstat-charts">
      <div class="arpanel"><h3>${L.accounts}</h3><table class="arstat-t"><tbody>
        ${[[L.created, u.created], [L.active, u.active], [L.people, u.people], [L.admins, u.admins], [L.pending, u.pending_username], [L.deleted, u.deleted], [L.suspended, u.suspended]].map(([k, v]) => `<tr><td>${k}</td><td class="r">${n(v)}</td></tr>`).join("")}
      </tbody></table></div>
      <div class="arpanel"><h3>${L.methods}</h3>${methods.length ? `<table class="arstat-t"><tbody>${methods.map(([k, v]) => `<tr><td>${esc(provider(k))}</td><td class="r">${n(v)}</td></tr>`).join("")}</tbody></table>` : `<p class="arempty">${L.none}</p>`}</div>
    </div>
    <div class="arstat-charts">
      <div class="arpanel"><h3>${L.exams}</h3>${d.lab.exams.length ? `<table class="arstat-t"><thead><tr><th>${L.exam}</th><th class="r">${L.times}</th><th class="r">${L.people}</th></tr></thead><tbody>${d.lab.exams.map((x) => `<tr><td><code>${esc(x.exam_key)}</code></td><td class="r">${n(x.graded)}</td><td class="r">${n(x.people)}</td></tr>`).join("")}</tbody></table>` : `<p class="arempty">${L.none}</p>`}</div>
      <div class="arpanel"><h3>${L.statuses}</h3>${statuses.length ? `<table class="arstat-t"><thead><tr><th>${L.status}</th><th class="r">${L.all}</th><th class="r">${L.members}</th></tr></thead><tbody>${statuses.map(([k, v]) => `<tr><td><code>${esc(k)}</code></td><td class="r">${n(v.all)}</td><td class="r">${n(v.people)}</td></tr>`).join("")}</tbody></table>` : `<p class="arempty">${L.none}</p>`}</div>
      <div class="arpanel"><h3>${L.pay}</h3>${d.pay.length ? `<table class="arstat-t"><thead><tr><th>${L.status}</th><th class="r">${L.orders}</th><th class="r">${L.amount}</th></tr></thead><tbody>${d.pay.map((x) => `<tr><td><code>${esc(x.status)}</code></td><td class="r">${n(x.orders)}</td><td class="r">${n(x.amount)} ${esc(x.currency)}</td></tr>`).join("")}</tbody></table>` : `<p class="arempty">${L.none}</p>`}</div>
    </div>`;
  for (const b of root.querySelectorAll("[data-days]")) b.onclick = () => arAdminStats(root, alive, +b.dataset.days);
  root.querySelector("[data-refresh]").onclick = () => arAdminStats(root, alive, d.days);
  const panel = root.querySelector("[data-member-countries]"), form = panel.querySelector("form");
  const results = panel.querySelector("[data-country-results]"), more = panel.querySelector("[data-country-more]");
  let q = "", next = null, seq = 0;
  async function loadCountries(before = null) {
    const request = ++seq;
    more.hidden = true;
    results.textContent = en ? "Loading…" : "불러오는 중…";
    const params = new URLSearchParams({q});
    if (before) params.set("before",before);
    try {
      const data = await cmApi("GET","/admin/member-countries?"+params);
      if (!alive() || !panel.isConnected || request !== seq) return;
      next = data.next;
      more.hidden = !next;
      const cols = en ? ["Member ID","Username","Nickname","Selected country"] : ["회원 번호","아이디","닉네임","등록 국가"];
      results.innerHTML = data.users.length ? `<table class="arstat-t"><thead><tr>${cols.map(t=>`<th scope="col">${t}</th>`).join("")}</tr></thead>
        <tbody>${data.users.map(u=>`<tr><td>${esc(u.id)}</td><td>${esc(u.username||"—")}</td><td>${esc(u.nickname||"—")}</td>
        <td>${esc(u.country ? country(u.country) : en ? "Not set" : "미등록")}</td></tr>`).join("")}</tbody></table>`
        : (en ? "No matching members." : "해당 회원이 없습니다.");
    } catch (_) {
      if (alive() && panel.isConnected && request === seq) results.textContent = en ? "Could not load member countries." : "회원 국가를 불러오지 못했습니다.";
    }
  }
  panel.addEventListener("toggle",()=>{if(panel.open&&!seq)loadCountries();});
  form.onsubmit = e => {e.preventDefault();q=form.elements.q.value.trim();loadCountries();};
  more.onclick = () => {if(next)loadCountries(next);};
}

function arModelTestLink(active) {
  if (cm.me?.role !== "admin") return "";
  const english = lang === "en";
  return `<nav aria-label="${english ? "Developer tools" : "개발자 도구"}" style="display:flex;flex-wrap:wrap;gap:8px;margin:8px 0 16px">
    <a class="cmbtn sm" href="#/lab/model-test" ${active === "model-test" ? 'aria-current="page"' : ""}>${arModelTestLabels().link}</a>
    <a class="cmbtn sm" href="#/lab/server-guide" ${active === "server-guide" ? 'aria-current="page"' : ""}>${english ? "Server & operations guide" : "서버 구조·운영 가이드"}</a>
    <a class="cmbtn sm" href="#/lab/admin-stats" ${active === "admin-stats" ? 'aria-current="page"' : ""}>${english ? "Site statistics" : "사이트 통계"}</a></nav>`;
}
function arModelTestError(error, T, maxImages = 3) {
  const code = String(error?.code || error?.error || ""), messages = {
    gemini_not_configured: T.geminiOff, deepseek_not_configured: T.deepseekOff,
    model_test_bad_pipeline: T.badPipeline, model_test_bad_problem: T.badProblem,
    model_test_bad_rubric: T.badRubric, model_test_bad_points: T.badPoints,
    model_test_bad_images: T.badImages, model_test_bad_image: T.badImages, bad_image: T.badImages,
    model_test_bad_exam: T.badExam, model_test_exam_override: T.badExam,
    model_test_reference_source: T.referenceFailed, model_test_reference_unavailable: T.referenceFailed,
    model_test_reference_not_pdf: T.referenceFailed, model_test_reference_scope_unclear: T.referenceScope,
    model_test_reference_invalid: T.referenceFailed, model_test_reference_too_large: T.referenceLarge,
    model_test_reference_busy: T.referenceBusy,
    model_test_too_many_images: T.tooMany(maxImages), model_test_image_too_large: T.tooLarge, image_too_big: T.tooLarge,
    model_test_provider_auth: T.auth, model_test_provider_rate_limited: T.limited, rate_limited: T.limited,
    model_test_model_unavailable: T.model, model_test_ocr_model_unsupported: T.model, model_test_invalid_config: T.model,
    model_test_timeout: T.timeout, model_test_reference_timeout: T.timeout, model_test_invalid_response: T.invalid, model_test_ocr_empty: T.noText,
    forbidden: T.denied, login_required: T.denied, network: T.network
  };
  const stage = error?.stage === "reference" ? T.reference : error?.stage === "ocr" ? T.ocr : error?.stage === "grading" || error?.stage === "grade" ? T.grading : "";
  const model = [error?.provider, error?.model].filter(x => typeof x === "string" && x).join(" · ");
  return [stage, model, messages[code] || T.failed].filter(Boolean).join(" · ");
}
const arModelTestKnown = n => Number.isFinite(n) && n >= 0;
function arModelTestNumber(n, T, digits = 3) {
  return arModelTestKnown(n) ? n.toLocaleString(lang === "en" ? "en" : "ko", {maximumFractionDigits:digits}) : T.unknown;
}
function arModelTestUsd(n, T) {
  if (!arModelTestKnown(n)) return T.unknown;
  const value = Number(n.toPrecision(6)).toLocaleString("en-US", {maximumFractionDigits:12,useGrouping:false});
  return "$" + (n > 0 && Number(value) === 0 ? n.toExponential(4) : value);
}
function arModelTestMoneyRange(range, T) {
  if (!range || !arModelTestKnown(range.min) || !arModelTestKnown(range.max) || range.min > range.max) return T.unknown;
  return arModelTestUsd(range.min, T) + (range.min === range.max ? "" : " – " + arModelTestUsd(range.max, T));
}
function arModelTestPriceSummary(pricing, T) {
  const p = pricing || {};
  if (p.incomplete || p.status === "incomplete") return {label:T.partialCost,
    value:p.priced_calls > 0 ? (p.known_range_usd ? arModelTestMoneyRange(p.known_range_usd, T) : arModelTestUsd(p.known_usd, T)) : T.unknown,
    note:T.totalUnknown};
  if (p.status === "estimated") return {label:T.totalCost,value:arModelTestUsd(p.total_usd, T),note:""};
  if (p.status === "range") return {label:T.costRange,value:arModelTestMoneyRange(p.range_usd, T),note:""};
  return {label:T.totalCost,value:T.unknown,note:T.totalUnknown};
}
function arModelTestPriceLink(value) {
  try {
    if (typeof value !== "string" || value.length > 2048) return "";
    const url = new URL(value);
    if (url.protocol !== "https:" || !["ai.google.dev", "api-docs.deepseek.com"].includes(url.hostname) || url.username || url.password || (url.port && url.port !== "443")) return "";
    return url.href;
  } catch (_) { return ""; }
}
function arModelTestStage(stage, T) {
  const p = stage.pricing || {}, price = arModelTestPriceSummary(p, T);
  const phase = stage.stage === "reference" ? T.reference : stage.stage === "ocr" ? T.ocr : stage.stage === "grading" ? T.grading : String(stage.stage || T.unknown);
  const provider = ({gemini:"Gemini",deepseek:"DeepSeek"})[stage.provider] || stage.provider || T.unknown;
  const time = arModelTestKnown(stage.ms) ? arModelTestNumber(stage.ms / 1000, T) + T.seconds + " · " + arModelTestNumber(stage.ms, T) + " ms" : T.unknown;
  const pairs = [
    [T.requestedModel, stage.model || T.unknown], [T.resolvedModel, stage.resolved_model || T.unknown],
    [T.started + " · UTC", stage.started_at || T.unknown], [T.finished + " · UTC", stage.finished_at || T.unknown],
    [T.calls, arModelTestNumber(stage.calls, T)], [T.latency, time], [T.tokenRate, arModelTestNumber(stage.output_tokens_per_second, T, 2)]
  ];
  const tokens = [[T.inputAll,stage.input_tokens],[T.uncached,stage.uncached_input_tokens],[T.cacheInput,stage.cached_tokens],
    [T.outputAll,stage.output_tokens],[T.thinking,stage.reasoning_tokens],[T.totalTokens,stage.total_tokens]];
  const rate = (key, unit) => {
    const fixed = p["unit_prices_per_" + unit]?.[key], ranges = p["unit_price_ranges_per_" + unit];
    return arModelTestKnown(fixed) ? arModelTestUsd(fixed, T) : arModelTestMoneyRange(ranges && {min:ranges.min?.[key],max:ranges.max?.[key]}, T);
  };
  const component = key => arModelTestKnown(p.components_usd?.[key]) ? arModelTestUsd(p.components_usd[key], T) :
    arModelTestMoneyRange(p.component_ranges_usd && {min:p.component_ranges_usd.min?.[key],max:p.component_ranges_usd.max?.[key]}, T);
  const source = arModelTestPriceLink(p.source_url);
  return `<section style="margin:18px 0;padding:14px;border:1px solid var(--line);border-radius:10px;min-width:0;overflow-wrap:anywhere">
    <h4 class="arh4" style="margin-top:0">${esc(phase)} · ${esc(provider)}</h4>
    <dl style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.5fr);gap:6px 14px;margin:0 0 14px;font-size:.84rem">
      ${pairs.map(([label,value]) => `<dt style="word-break:keep-all">${esc(label)}</dt><dd style="margin:0;min-width:0;overflow-wrap:anywhere">${esc(value)}</dd>`).join("")}</dl>
    <table class="cmtbl artbl" style="table-layout:fixed;width:100%;margin-bottom:14px;word-break:keep-all"><tbody>${tokens.map(([label,value]) => `<tr><th style="width:60%;text-align:left;overflow-wrap:anywhere">${esc(label)}</th><td style="display:table-cell;white-space:normal;overflow-wrap:anywhere;text-overflow:clip">${esc(arModelTestNumber(value,T))}</td></tr>`).join("")}</tbody></table>
    <table class="cmtbl artbl" style="table-layout:fixed;width:100%;font-size:.79rem;overflow-wrap:anywhere;word-break:keep-all"><thead style="display:table-header-group"><tr><th style="width:27%">${T.item}</th><th style="width:43%">${T.unitPrice}</th><th style="width:30%">${T.itemCost}</th></tr></thead><tbody>
      ${[["input_uncached",T.uncached],["input_cached",T.cacheInput],["output",T.outputAll]].map(([key,label]) => `<tr><td style="display:table-cell;white-space:normal;overflow-wrap:anywhere;text-overflow:clip">${esc(label)}<small style="display:block">${esc(arModelTestNumber(p.billing_tokens?.[key],T))}</small></td>
        <td style="display:table-cell;white-space:normal;overflow-wrap:anywhere;text-overflow:clip">${esc(rate(key,"million"))}<small style="display:block">${T.perMillion}</small>${esc(rate(key,"token"))}<small style="display:block">${T.perToken}</small></td><td style="display:table-cell;white-space:normal;overflow-wrap:anywhere;text-overflow:clip">${esc(component(key))}</td></tr>`).join("")}
      <tr><th colspan="2" style="text-align:left">${T.subtotal}</th><td style="display:table-cell;white-space:normal;overflow-wrap:anywhere;text-overflow:clip"><b>${esc(price.value)}</b></td></tr></tbody></table>
    ${source ? `<p class="arnote" style="margin-bottom:0"><a href="${esc(source)}" target="_blank" rel="noopener noreferrer">${T.priceSource}</a> · ${T.checked} ${esc(p.checked_at || T.unknown)}</p>` : ""}
  </section>`;
}
function arModelTestExamLabel(entry, T) {
  const title = typeof entry?.title === "string" ? entry.title : entry?.title?.[lang] || entry?.title?.ko || entry?.title?.en || entry?.task || entry?.id || "";
  const whole = entry?.wholePaper === true || entry?.task === "T";
  const named = !whole && entry?.task && title !== entry.task ? entry.task + " · " + title : String(title);
  return named + (whole ? " · " + T.wholePaper : "");
}
function arModelTestSourceLink(value) {
  try {
    if (typeof value !== "string" || !value || value.length > 2048 || /[\\\u0000-\u001f]/.test(value)) return "";
    let target = value;
    if (!/^https:\/\//i.test(target)) {
      if (/^pdfx\//.test(target) && !target.split("/").some(x => x === "." || x === "..") && !/[?#]/.test(target)) target = /\.pdf$/.test(target) ? "https://haslalab-pdf.haslalab.workers.dev/pdf/" + target.replace(/^pdfx\/(?:([a-z]+)\/)?/, (m, d) => "l/" + (d ? d + "/" : "")) : "https://haslalab.org/" + target;   // pdfx PDFs: tools/pdfx_release.py
      else if (!/[/:?#]/.test(target) && target !== "." && target !== "..") target = "https://haslalab-pdf.haslalab.workers.dev/pdf/" + encodeURIComponent(target);
      else return "";
    }
    const url = new URL(target);
    return url.protocol === "https:" && !url.username && !url.password ? url.href : "";
  } catch (_) { return ""; }
}
function arModelTestResult(result, T) {
  const index = AR_MODEL_PIPELINES.indexOf(typeof result.pipeline === "string" ? result.pipeline : result.pipeline?.id);
  const o = result.ocr || {}, g = result.grading || {}, u = result.usage || {}, stages = Array.isArray(u.stages) ? u.stages : [];
  const time = n => arModelTestKnown(n) ? arModelTestNumber(n / 1000,T) + T.seconds : T.unknown;
  const price = arModelTestPriceSummary(u.pricing,T), knownTokens = arModelTestKnown(u.known_tokens?.total_tokens);
  const partialTokens = !arModelTestKnown(u.total_tokens) && u.incomplete && knownTokens;
  const stat = (label,value,note = "") => `<div style="min-width:0;overflow-wrap:anywhere"><small>${esc(label)}</small><b style="display:block;font-size:clamp(16px,3vw,22px);overflow-wrap:anywhere">${esc(value)}</b>${note ? `<small style="display:block;overflow-wrap:anywhere">${esc(note)}</small>` : ""}</div>`;
  const reference = result.reference, qualitative = reference?.scoring === "qualitative";
  const scored = !qualitative && g.status === "graded" && Number.isFinite(g.score) && Number.isFinite(g.points);
  const pipelinePrice = arModelTestPriceSummary(u.pipeline_pricing, T), referencePrice = arModelTestPriceSummary(u.reference_pricing, T);
  return `<article class="arpanel" data-model-result="${esc(AR_MODEL_PIPELINES[index] || "")}" style="min-width:0;overflow-wrap:anywhere">
    <h3>${esc(T.pipeline[index] || T.title)}</h3>
    ${reference?.entry ? `<p class="arnote">${esc(arModelTestExamLabel(reference.entry, T))}</p>` : ""}
    <div class="arstats" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,150px),1fr));gap:12px">
      ${stat(price.label,price.value,price.note)}${stat(T.elapsed,time(result.elapsed_ms))}
      ${stat(T.ocr,time(o.ms),[o.provider,o.model].filter(Boolean).join(" · "))}${stat(T.grading,time(g.ms),[g.provider,g.model].filter(Boolean).join(" · "))}
      ${stat(partialTokens ? T.knownTokens : T.totalTokens,partialTokens ? arModelTestNumber(u.known_tokens.total_tokens,T) + " + ?" : arModelTestNumber(u.total_tokens,T))}${stat(T.calls,arModelTestNumber(u.calls,T))}
      ${reference && u.pipeline_pricing ? stat(T.pipelineCost,pipelinePrice.value,pipelinePrice.note) : ""}
      ${reference && reference.cached !== true && u.reference_pricing ? stat(T.referenceCost,referencePrice.value,referencePrice.note) : ""}</div>
    ${reference?.cached === true ? `<p class="arnote">${T.referenceCached}</p>` : ""}
    ${result.failure ? `<p class="arinfo bad">${esc(result.failure)}</p>` : ""}
    <div class="arres${scored ? " ok" : ""}"><b>${T.grading}</b><span>${scored ? esc(g.score.toLocaleString(lang === "en" ? "en" : "ko", {maximumFractionDigits:3})) + " / " + arModelTestNumber(g.points,T) : result.failure ? (["ocr","reference"].includes(result.failureStage) ? T.testIncomplete : T.incomplete) : qualitative ? T.qualitative : T.review}</span></div>
    ${g.feedback ? `<h4 class="arh4">${T.feedback}</h4><p style="white-space:pre-wrap">${esc(g.feedback)}</p>` : ""}
    <details open><summary>${T.text}</summary><pre class="aranswer">${esc(o.text || (o.visuals?.length ? (lang==="en"?"Graphical answer: inspect the submitted image.":"그림 답안: 제출한 이미지를 함께 확인하세요.") : T.noOcrResult))}</pre></details>
    ${o.visuals?.length ? `<ul>${o.visuals.map(v=>`<li>${esc(v.page)} · ${esc(v.description)}</li>`).join("")}</ul>` : ""}
    ${g.evidence?.length ? `<details open><summary>${lang==="en"?"Grading evidence":"채점 근거"}</summary><ul>${g.evidence.map(e=>`<li>${e.source==="image"?`${lang==="en"?"Image page":"이미지 쪽"} ${esc(e.page)} · `:""}${esc(e.quote||e.description||"")} · ${esc(e.reason||"")}</li>`).join("")}</ul></details>` : ""}
    ${(o.uncertainties || []).length ? `<h4 class="arh4">${T.uncertain}</h4><ul>${o.uncertainties.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}
    <details style="margin-top:16px" data-model-metrics><summary style="font-weight:700;cursor:pointer">${T.details}</summary>
      ${stages.map(stage => arModelTestStage(stage,T)).join("") || `<p class="arnote">${T.unknown}</p>`}
      <p class="arnote">${T.accountingNote}<br>${T.speedNote}</p></details>
    <p class="arnote">${T.pricingNote}</p>
  </article>`;
}
async function arModelTest(root, alive) {
  const T = arModelTestLabels();
  const scope = { base: cmBase(), token: cmTok(), language: lang };
  const inScope = () => alive() && scope.base === cmBase() && scope.token === cmTok() && scope.language === lang;
  if (!alive()) return;
  if (cm.me?.role !== "admin") {
    if (!cm.me) try { sessionStorage.setItem("hlCmBack", "#/lab/model-test"); } catch (_) {}
    root.innerHTML = `<div class="cmnote">${T.denied}${!cm.me ? ` <a class="cmbtn sm" href="#/login">${T.login}</a>` : ""}</div>`;
    return;
  }
  let config;
  try { config = await cmApi("GET", "/admin/lab/model-test"); }
  catch (error) {
    if (!inScope()) return;
    root.innerHTML = `<div class="cmnote">${esc(arModelTestError(error, T))} <button class="cmbtn sm" data-retry-model-test>${T.retry}</button></div>`;
    root.querySelector("[data-retry-model-test]").onclick = () => arModelTest(root, alive);
    return;
  }
  if (!inScope() || cm.me?.role !== "admin") return;
  const limits = { maxImages: 3, maxImageBytes: 1900000, maxTotalImageBytes: 5700000, maxText: 12000, maxRubric: 20000, maxPoints: 1000, ...config.limits };
  const pipelines = AR_MODEL_PIPELINES.map(id => (config.pipelines || []).find(x => x.id === id) || { id, available: false });
  const first = pipelines.find(x => x.available === true)?.id;
  const competitions = (Array.isArray(config.examCompetitions) ? config.examCompetitions : []).filter(x => typeof x.id === "string" && Array.isArray(x.years) && x.years.length);
  const hasExams = competitions.length > 0;
  const label = value => typeof value === "string" ? value : value?.[lang] || value?.ko || value?.en || "";
  root.innerHTML = `<div class="cmtop"><div><h1>${T.title}</h1><p>${T.intro}</p></div><a class="cmbtn sm" href="#/lab">${T.back}</a></div>
    ${arModelTestLink("model-test")}
    <p class="arnote">${T.separate}</p>
    <form id="arModelTestForm"><fieldset style="border:0;padding:0;margin:0;min-width:0">
      <div class="arpanel arpf"><label>${T.examMode} / ${T.manualMode}<select name="mode" aria-label="${T.examMode} / ${T.manualMode}">
        ${hasExams ? `<option value="exam">${T.examMode}</option>` : ""}<option value="manual">${T.manualMode}</option></select></label></div>
      ${hasExams ? `<div class="arpanel arpf" id="arModelExamFields"><label>${T.competition}<select name="comp" aria-label="${T.competition}">${competitions.map(c => `<option value="${esc(c.id)}">${esc(label(c.title) || c.id)}</option>`).join("")}</select></label>
        <label>${T.year}<select name="year" aria-label="${T.year}"></select></label><label>${T.exam}<select name="entryId" aria-label="${T.exam}"></select></label><div id="arModelExamInfo" class="arnote" role="status" aria-live="polite"></div></div>` : ""}
      <div class="arpanel"><h3>${T.choice}</h3>${pipelines.map((p, i) => `<label style="display:flex;align-items:flex-start;gap:10px;margin:14px 0">
        <input type="radio" name="pipeline" value="${p.id}" ${p.id === first ? "checked" : ""} ${p.available === true ? "" : "disabled"} style="margin-top:5px">
        <span><b>${T.pipeline[i]}</b><small class="arnote" style="display:block">${p.available === true ? esc([p.ocr?.model, p.grading?.model].filter(Boolean).join(" → ")) : esc(p.reason ? arModelTestError({code:p.reason}, T, limits.maxImages) : T.unavailable)}</small></span></label>`).join("")}</div>
      <div class="arpanel arpf" id="arModelManualFields" ${hasExams ? "hidden" : ""}><label>${T.problem}<textarea name="problem" rows="5" ${hasExams ? "disabled" : "required"} maxlength="${limits.maxText}"></textarea></label>
        <label>${T.rubric}<textarea name="rubric" rows="5" ${hasExams ? "disabled" : "required"} maxlength="${limits.maxRubric}"></textarea></label>
        <label>${T.points}<input name="points" type="number" min="0.01" max="${limits.maxPoints}" step="any" value="10" ${hasExams ? "disabled" : "required"}></label></div>
      <div class="arpanel arpf"><label>${T.images}<input name="images" type="file" accept="image/jpeg,image/png,image/webp" multiple required><small class="arnote">${T.imageHint(limits.maxImages)}</small></label></div>
      <div id="arModelPhotos" style="display:flex;gap:12px;flex-wrap:wrap;margin:14px 0"></div>
      <p class="arnote">${T.runCost}</p><button class="cmbtn pri" id="arModelRun" type="submit" ${first && !hasExams ? "" : "disabled"}>${T.run}</button>
    </fieldset></form><p id="arModelStatus" class="arinfo" role="status" aria-live="polite"></p>
    <p id="arModelEmpty" class="arnote">${T.empty}</p><div id="arModelResults"></div>`;
  const form = root.querySelector("#arModelTestForm"), controls = form.querySelector("fieldset"), status = root.querySelector("#arModelStatus");
  const field = name => form.elements.namedItem(name), results = new Map(), urls = new Set();
  let busy = false, disposed = false, controller = null, revision = 0, selectionRequest = 0, exams = [];
  const current = () => !disposed && inScope() && cm.me?.role === "admin";
  const mode = () => hasExams && field("mode")?.value !== "manual" ? "exam" : "manual";
  const selected = () => exams.find(x => x.id === field("entryId")?.value);
  const runButton = root.querySelector("#arModelRun");
  const updateRun = () => { if (runButton) runButton.disabled = !first || (mode() === "exam" && (!selected() || config.reference?.available !== true)); };
  const paintResults = () => {
    root.querySelector("#arModelResults").innerHTML = AR_MODEL_PIPELINES.map(id => results.has(id) ? arModelTestResult(results.get(id), T) : "").join("");
    root.querySelector("#arModelEmpty").hidden = results.size > 0;
  };
  const clearResults = () => { results.clear(); paintResults(); status.textContent = ""; };
  const revoke = () => { for (const url of urls) URL.revokeObjectURL(url); urls.clear(); };
  const invalidate = (clearImages = false) => {
    revision++; controller?.abort(); clearResults();
    if (clearImages) { field("images").value = ""; revoke(); root.querySelector("#arModelPhotos").innerHTML = ""; }
  };
  const paintExam = () => {
    const entry = selected(), box = root.querySelector("#arModelExamInfo");
    if (!box) return;
    const sheets = Array.isArray(entry?.answerSheets) ? entry.answerSheets : [];
    const links = entry ? [[lang === "ko" && entry.paperKo || entry.paper,T.paper],[entry.solution,T.solution],[entry.mark,T.mark],
      ...sheets.map((value,index) => [value,T.answerSheet + (sheets.length > 1 ? " " + (index + 1) : "")])].map(([value,text]) => {
      const href = arModelTestSourceLink(value);
      return href ? `<a class="cmbtn sm" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(text)}</a>` : "";
    }).filter(Boolean).join(" ") : "";
    box.innerHTML = entry ? `<b>${esc(arModelTestExamLabel(entry,T))}</b><p>${links}</p><p>${entry.referenceStatus === "published" ? T.publishedReference : T.independentReference}</p>${config.reference?.available !== true ? `<p>${T.referenceUnavailable}</p>` : ""}` : T.noExams;
    updateRun();
  };
  const loadExams = async () => {
    const request = ++selectionRequest, comp = field("comp").value, year = field("year").value;
    exams = []; field("entryId").innerHTML = ""; field("entryId").value = ""; updateRun();
    root.querySelector("#arModelExamInfo").textContent = T.loadingExams;
    try {
      const response = await cmApi("GET", "/admin/lab/model-test?comp=" + encodeURIComponent(comp) + "&year=" + encodeURIComponent(year));
      if (!current() || request !== selectionRequest || comp !== field("comp").value || year !== field("year").value) return;
      exams = (Array.isArray(response.exams) ? response.exams : []).filter(x => typeof x.id === "string");
      field("entryId").innerHTML = exams.map(x => `<option value="${esc(x.id)}">${esc(arModelTestExamLabel(x,T))}</option>`).join("");
      field("entryId").value = exams[0]?.id || ""; paintExam();
    } catch (_) { if (current() && request === selectionRequest) { root.querySelector("#arModelExamInfo").textContent = T.examLoadFailed; updateRun(); } }
  };
  const chooseCompetition = () => {
    const competition = competitions.find(x => x.id === field("comp").value);
    const years = (competition?.years || []).map(String);
    field("year").innerHTML = years.map(year => `<option value="${esc(year)}">${esc(year)}</option>`).join("");
    field("year").value = years[0] || "";
    return loadExams();
  };
  const paintMode = () => {
    const manual = mode() === "manual";
    root.querySelector("#arModelManualFields").hidden = !manual;
    for (const name of ["problem","rubric","points"]) { field(name).disabled = !manual; field(name).required = manual; }
    if (hasExams) {
      root.querySelector("#arModelExamFields").hidden = manual;
      for (const name of ["comp","year","entryId"]) field(name).disabled = manual;
    }
    updateRun();
  };
  const dispose = () => { disposed = true; controller?.abort(); revoke(); window.removeEventListener("hashchange", dispose); window.removeEventListener("pagehide", dispose); };
  window.addEventListener("hashchange", dispose); window.addEventListener("pagehide", dispose);
  form.addEventListener("input", event => { if (current() && !["pipeline","mode","comp","year","entryId","images"].includes(event.target.name)) invalidate(); });
  if (field("mode")) field("mode").onchange = () => { if (current()) { invalidate(true); paintMode(); } };
  if (hasExams) {
    field("comp").value = competitions[0].id;
    field("comp").onchange = () => { if (current()) { invalidate(true); return chooseCompetition(); } };
    field("year").onchange = () => { if (current()) { invalidate(true); return loadExams(); } };
    field("entryId").onchange = () => { if (current()) { invalidate(true); paintExam(); } };
  }
  field("images").onchange = () => {
    if (!current()) return;
    revoke(); invalidate();
    const box = root.querySelector("#arModelPhotos"); box.innerHTML = "";
    for (const file of Array.from(field("images").files || []).slice(0, limits.maxImages)) {
      const url = URL.createObjectURL(file); urls.add(url);
      box.innerHTML += `<figure style="margin:0;max-width:150px"><img src="${esc(url)}" alt="${esc(file.name)}" style="width:120px;height:150px;object-fit:contain;border:1px solid var(--line)"><figcaption class="arnote" style="overflow-wrap:anywhere">${esc(file.name)}</figcaption></figure>`;
    }
  };
  form.onsubmit = async event => {
    event.preventDefault(); if (busy || !current()) return;
    const pipeline = field("pipeline").value, examMode = mode() === "exam", entry = selected();
    const problem = field("problem").value.trim(), rubric = field("rubric").value.trim(), points = Number(field("points").value);
    const files = Array.from(field("images").files || []);
    const fail = code => { status.className = "arinfo bad"; status.textContent = arModelTestError({code}, T, limits.maxImages); };
    if (!pipelines.some(p => p.id === pipeline && p.available === true)) return fail("model_test_bad_pipeline");
    if (examMode && !entry) return fail("model_test_bad_exam");
    if (examMode && config.reference?.available !== true) return fail("gemini_not_configured");
    if (!examMode && (!problem || problem.length > limits.maxText)) return fail("model_test_bad_problem");
    if (!examMode && (!rubric || rubric.length > limits.maxRubric)) return fail("model_test_bad_rubric");
    if (!examMode && (!Number.isFinite(points) || points <= 0 || points > limits.maxPoints)) return fail("model_test_bad_points");
    if (!files.length) return fail("model_test_bad_images");
    if (files.length > limits.maxImages) return fail("model_test_too_many_images");
    busy = true; controls.disabled = true; status.className = "arinfo"; status.textContent = T.preparing;
    const runRevision = revision, currentRun = () => current() && runRevision === revision;
    let timeout, timedOut = false;
    try {
      const scanner = await arLoadScanner(), images = []; let totalBytes = 0;
      for (const file of files) {
        if (!currentRun()) return;
        if (file.type && !["image/jpeg", "image/png", "image/webp"].includes(file.type)) throw {code:"model_test_bad_image"};
        const blob = await scanner.encodeUpload(file, {maxBytes:limits.maxImageBytes});
        if (!currentRun()) return;
        if (!["image/jpeg", "image/png", "image/webp"].includes(blob.type)) throw {code:"model_test_bad_image"};
        const bytes = new Uint8Array(await blob.arrayBuffer());
        totalBytes += bytes.length;
        if (bytes.length > limits.maxImageBytes || totalBytes > limits.maxTotalImageBytes) throw {code:"model_test_image_too_large"};
        let raw = ""; for (let n = 0; n < bytes.length; n += 32768) raw += String.fromCharCode(...bytes.subarray(n, n + 32768));
        images.push({mime:blob.type,data:btoa(raw)});
      }
      if (!currentRun()) return;
      status.textContent = T.running; controller = new AbortController();
      timeout = setTimeout(() => { timedOut = true; controller?.abort(); }, 240000);
      const body = examMode ? {mode:"exam",entryId:entry.id,pipeline,images,lang:scope.language} : {pipeline,problem,rubric,points,images,lang:scope.language};
      let response;
      try { response = await fetch(scope.base + "/api/admin/lab/model-test", {method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer " + scope.token},body:JSON.stringify(body),signal:controller.signal}); }
      catch (error) { throw {code:timedOut ? "model_test_timeout" : "network"}; }
      const result = await response.json().catch(() => ({error:"model_test_invalid_response"}));
      if (!currentRun()) return;
      if (!response.ok || result.error) throw {...result,code:result.error || "model_test_invalid_response"};
      if (!result.ocr || !result.grading) throw {code:"model_test_invalid_response"};
      results.set(pipeline, {...result,pipeline}); paintResults(); status.textContent = "";
    } catch (error) { if (currentRun()) {
      const message = arModelTestError(error, T, limits.maxImages);
      results.delete(pipeline);
      if (error.ocr || error.reference || error.usage || arModelTestKnown(error.elapsed_ms)) {
        const stages = Array.isArray(error.usage?.stages) ? error.usage.stages : [];
        const metadata = key => { const stage = stages.find(x => x.stage === key); return stage ? {provider:stage.provider,model:stage.model,resolved_model:stage.resolved_model,ms:stage.ms} : {}; };
        results.set(pipeline, {...error,pipeline,failure:message,failureStage:error.stage,
          ocr:error.ocr || metadata("ocr"), grading:{...metadata("grading"),status:"error"}});
      }
      paintResults(); status.className = "arinfo bad"; status.textContent = message;
    } }
    finally { clearTimeout(timeout); controller = null; busy = false; if (current()) { controls.disabled = false; updateRun(); } }
  };
  paintMode();
  if (hasExams) await chooseCompetition();
}
