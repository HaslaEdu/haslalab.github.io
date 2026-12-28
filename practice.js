/* Practice: short exam problems on the learning path, one at a time, graded at once.
   Like a language-learning app: a session of ten, the step rises after two right answers in a row and
   falls after a wrong one, and a daily streak. Progress stays in this browser (localStorage). */
(()=>{
  'use strict';
  const P=window.HL_LEARN_PATH,$=id=>document.getElementById(id);
  const params=new URL(location.href).searchParams;
  if(params.get('space')==='classes')document.documentElement.classList.add('space-classes');
  const embedded=params.get('embed')==='1'&&window.parent!==window;
  const SESSION=10;
  const copy={
    ko:{
      lvTitle:'레벨',lvPick:'어떤 문제를 풀까요?',lvIntro:'레벨을 고르면 오늘의 문제와 세트 만들기의 기본 출처가 그 레벨의 문제로 바뀝니다. 언제든 바꿀 수 있습니다.',lvHas:'들어 있는 문제',lvChange:'바꾸기',lvCurrent:'지금 레벨',lvBankNote:'교재 · 대학 문제는 "교재 · 대학 문제" 탭에서 풉니다.',ob_stage:'어느 레벨에서 시작할까요?',quickIntro:'고르면 바로 첫 문제가 나옵니다. 가입하지 않아도 풀 수 있고, 레벨은 언제든 바꿀 수 있습니다.',
      wTitle:'풀이 제출',wIntro:'종이에 풀어 사진을 찍거나, 패드에 쓰거나, 파일을 올리면 채점 기준표로 점수를 매깁니다.',wRule:'70% 이상이면 통과하고 다음 문제로 갑니다. 40–69%는 부분 점수: 복습 목록에 넣고 넘어갑니다. 40% 미만이면 힌트를 보고 다시 풀거나 넘어갈 수 있습니다.',
      wPhoto:'사진',wPad:'패드',wFile:'파일',wTake:'사진 찍기 · 고르기',wFilePick:'이미지나 PDF 고르기',wPdfNote:'PDF는 앞 4쪽까지 이미지로 바꿔 보냅니다.',wPdfFail:'이 PDF를 읽지 못했습니다. 페이지를 사진으로 올려 주세요.',wImgFail:'이 파일은 이미지로 읽을 수 없습니다.',
      wPen:'펜',wEraser:'지우개',wThin:'가늘게',wMid:'보통',wThick:'굵게',wUndo:'되돌리기',wClear:'지우기',wAddPage:'페이지로 추가',wPages:'보낼 페이지',wRemove:'빼기',wMax:'4쪽까지 보낼 수 있습니다.',wNone:'보낼 풀이가 없습니다. 사진을 올리거나 패드에 써 주세요.',
      wSend:'채점 받기',wReading:'읽는 중',wGrading:'채점 중',wLogin:'채점은 로그인해야 쓸 수 있습니다. 하루 10번까지 무료입니다.',wSoon:'채점 서버 준비 중입니다. 풀이는 이 화면에 남아 있으니 잠시 뒤에 다시 보내 주세요.',
      wLimit:'토큰이 부족합니다. 서술형 채점은 1번에 0.1토큰입니다. 토큰을 충전하거나 업적으로 모을 수 있습니다.',wUnreadable:'글씨를 읽지 못했습니다. 밝은 곳에서 다시 찍어 주세요. 횟수는 줄지 않았습니다.',wFail:'지금은 채점할 수 없습니다. 잠시 뒤에 다시 시도하세요. 횟수는 줄지 않았습니다.',wBad:'보낸 내용을 확인하세요.',
      wLeft:'채점 1회 0.1토큰 · 남은 채점',wFreeDiag:'수준 찾기 채점은 무료',ctxPrev:'앞 문제({n})의 공통 정보',wTranscript:'읽은 내용',wAiNote:'AI 채점이라 틀릴 수 있습니다. 이상하면 문제 신고로 알려 주세요.',wRubric:'채점 기준',wPoints:'점수',
      bandPass:'통과',bandPartial:'부분 점수',bandRetry:'다시 풀기',wRetry:'다시 풀기',wMoveOn:'넘어가기',wLast:'지난 채점',wNoText:'이 문제는 글로 옮겨 적지 않아 풀이 채점을 쓸 수 없습니다.',wUnitUp:'이 단원의 단계가 올랐습니다',wPassNote:'통과입니다. 다음 문제로 갑니다.',wPartialNote:'부분 점수입니다. 복습 목록에 넣었습니다.',wRetryNote:'힌트를 보고 다시 풀어 보세요.',wRetryPlain:'풀이를 고쳐서 다시 보내 보세요.',wOpen:'✎ 풀이 제출',wOpenOpt:'✎ 풀이도 채점받기 (선택)',
      rSentOk:'신고를 보냈습니다. 고치면 "내 신고"에서 상태가 바뀝니다.',rQueued:'지금은 보낼 수 없어 이 기기에 두었습니다. 연결되면 자동으로 다시 보냅니다.',rLimit:'오늘은 신고를 더 보낼 수 없습니다. 내일 다시 보내 주세요.',rStatus_open:'접수',rStatus_fixed:'고침',rStatus_rejected:'반려',rStatus_pending:'보내는 중',
      moreProblems:'10문제 더',mfPh:'답을 식으로 입력하세요',mfCond:'조건',mfPos:'모든 문자는 양수입니다',mfTabs:['문제 기호','연산','그리스 문자','삼각·로그'],mfBack:'지우기',mfHelp:'키보드로 바로 써도 됩니다: sqrt → √, / → 분수, ^ → 지수, _ → 아래 첨자. 곱하기 기호는 생략해도 됩니다.',numHelp:'숫자만 입력합니다. 10의 거듭제곱은 3.0e8처럼 e로 씁니다.',mfIncomplete:'아직 빈칸이 있거나 읽을 수 없는 식입니다',typeNumber:'숫자로 답하세요 (예: 12.5, 3e8)',typeFormula:'식으로 답하세요 (예: 2*sqrt(gL))',answer:'답',keypad:'수식 키패드',typeHelp:'곱하기는 생략해도 됩니다(2mg). 거듭제곱은 ^, 분수는 a⁄b, 10의 거듭제곱은 ×10ⁿ.',notYet:'식을 끝까지 입력하세요',onlyNumber:'숫자만 입력하세요',unknownVar:'이 문제에 없는 문자',showChoices:'보기 보기 (힌트로 셉니다)',ob_region:'어디에서 공부하나요?',ob_level:'지금 어느 단계인가요?',ob_goal:'무엇을 위해 공부하나요?',ob_oly:'올림피아드는 어디까지 해 봤나요?',ob_daily:'하루 목표를 정하세요',
      obKr:'AP Physics, 한국 시험 계산 문제, 올림피아드',obIn:'JEE Main · Advanced',obUs:'AP Physics, F=ma · USAPhO',obGlobal:'AP Physics와 국제 올림피아드 준비',
      goSchool:'학교 공부 · 내신',goExam:'입시 시험',goOly:'물리 올림피아드',goCurious:'그냥 물리가 좋아서',oly0:'처음 준비합니다',oly1:'1차(예선) 시험을 쳐 봤습니다',oly2:'본선 이상 진출했습니다',
      perDay:'문제',tabLeague:'리그',goalTitle:'하루 목표',goalToday:'오늘',goalSave:'저장',goalSaved:'저장했습니다.',goalFailed:'저장하지 못했습니다. 다시 해 보세요.',goalMember:'계정에 저장됩니다. 오늘 목표는 오늘 첫 문제를 맞힐 때 정해지고, 바꾼 목표는 다음 날부터 셉니다.',goalGuest:'이 기기에만 저장됩니다. 로그인하면 목표를 채운 날 보너스 리그 XP를 받습니다.',goalMet:'목표 달성',goalMetGuest:'로그인하면 +{n} XP를 받습니다',goalTomorrow:'내일부터 {n}문제',goalNext:'다음',goalOpen:'하루 목표 바꾸기',goalLeft:'{n}문제 남음',lfAsk:'나라와 하루 목표를 정해 주세요',lfAskSub:'한 번만 묻습니다. 기본 시험과 하루 목표에 쓰이고, 설정에서 바꿀 수 있습니다.',lfSave:'저장',lfLater:'나중에',lfPick:'나라와 하루 목표를 골라 주세요.',lfFailed:'저장하지 못했습니다. 다시 시도해 주세요.',leagueFailed:'리그를 불러오지 못했습니다.',back:'이전',obDone:'시작 단계',obNext:'모든 단원이 이 단계에서 시작하고, 첫 문제는 위 시험에서 나옵니다. 12문제 수준 찾기로 더 정확하게 맞출 수 있습니다.',
      editProfile:'학습 설정',myExams:'내 시험',otherExams:'다른 시험 보기',dailyGoal:'오늘 목표',
      tabClass:'학급',clLive:'진행 중인 회의',clLiveStart:'지금 회의 시작',clLiveOpenMeet:'Google Meet 새 회의 열기',clLiveOpenZoom:'Zoom 새 회의 열기',clLiveHelp:'① 새 회의를 열고 ② 회의 링크를 복사해 아래에 붙여 넣으면 학급 스트림에 올라가고, 구성원에게 "참여" 버튼이 생깁니다.',clLivePaste:'회의 링크 붙여 넣기 (meet.google.com/… 또는 zoom.us/j/…)',clLiveFound:'{p} 링크를 찾았습니다',clLiveNotFound:'Google Meet이나 Zoom 링크가 아닙니다',clLiveShare:'시작하고 학급에 알리기',clLiveTitle:'회의 제목 (선택)',clLiveAutoMeet:'Google Meet 자동 생성',clLiveAutoZoom:'Zoom 자동 생성',clLiveAutoHelp:'내 Google 캘린더나 Zoom 계정에 회의를 만들고 바로 학급에 올립니다. 처음에 권한을 묻습니다.',clLiveEnd:'회의 종료',clLiveEnded:'종료됨',clLiveMade:'회의를 만들고 학급에 올렸습니다.',clLiveHost:'호스트로 시작',clLiveBy:'회의를 시작했습니다',clLiveOr:'또는 링크 없이',cl_meet_api_off:'자동 생성이 아직 설정되지 않았습니다. 링크를 붙여 넣어 주세요.',cl_meet_api_failed:'회의를 만들지 못했습니다. 링크를 붙여 넣어 주세요.',cl_meet_api_unreachable:'회의 서비스에 연결하지 못했습니다. 링크를 붙여 넣어 주세요.',cl_meet_state_invalid:'회의 만들기 요청이 만료되었습니다. 다시 시도해 주세요.',cl_meet_scope_missing:'캘린더 권한을 받지 못해 Meet을 만들지 못했습니다.',cl_bad_minutes:'회의 길이를 확인해 주세요.',cl_bad_return:'이 주소에서는 자동 생성을 쓸 수 없습니다.',clFiles:'자료',clMembers:'구성원',clProgress:'학생별 진도',clWhisper:'귓속말',clWhisperTo:'{n}님에게 귓속말',clWhisperHelp:'나와 선생님(동아리장)만 볼 수 있습니다.',clWhisperLeadHelp:'구성원이 보낸 귓속말입니다. 나와 그 구성원만 볼 수 있습니다.',clWhisperNone:'아직 귓속말이 없습니다.',clWhisperPh:'메시지 입력…',clWhisperSend:'보내기',clWhisperBack:'귓속말 목록',clWhisperYou:'나',cl_bad_whisper:'메시지를 입력해 주세요 (1000자까지).',cl_member_not_found:'구성원을 찾을 수 없습니다.',clNewCode:'학급 코드 바꾸기',clNewCodeQ:'학급 코드를 바꿀까요? 지금 코드와 그 링크·QR은 더 이상 쓸 수 없습니다.',clInviteOnly:'학급 코드와 참여 링크는 선생님(동아리장)과 초대 권한을 받은 구성원만 볼 수 있습니다.',clJoinCode:'학급 코드 · 초대 코드',clJoinPending:'참여 요청을 보냈습니다. 승인되면 학급이 목록에 나타납니다.',cl_invite_not_found:'이 코드로 참여할 수 있는 학급이 없습니다.',cl_class_not_found:'이 코드로 참여할 수 있는 학급이 없습니다.',cl_invite_expired:'만료된 초대 코드입니다.',cl_invite_used_up:'사용 횟수를 모두 쓴 초대 코드입니다.',cl_join_locked:'잘못된 코드를 여러 번 입력해 잠겼습니다. 1시간 뒤에 다시 시도해 주세요.',cl_removed_from_group:'이 학급에서 내보내졌습니다. 새 초대 코드를 받아 주세요.',cl_join_pending:'참여 요청을 보냈습니다. 승인을 기다려 주세요.',cl_bad_code:'코드를 확인해 주세요. 학급 코드 6자리나 초대 코드 8자리(XXXX-XXXX)입니다.',clUpcoming:'다가오는 일정',clNoUpcoming:'다가오는 일정이 없습니다.',clViewAll:'모두 보기',clComments:'수업 댓글 {n}개',clCommentPh:'수업 댓글 추가…',clDelComment:'삭제',clAttachWs:'워크샵 자료',clAttachLink:'링크',clLinkUrl:'https:// 링크 붙여 넣기',clAdd:'추가',clAttachPick:'내가 공유한 워크샵 작품에서 고르세요',clNoWs:'아직 공유한 워크샵 작품이 없습니다. 워크샵에서 문제·그림·시뮬레이션을 만들어 공유하면 여기서 고를 수 있습니다.',clMakeWs:'워크샵에서 만들기',clTurnIn:'완료로 표시',clUnturn:'제출 취소',clTurned:'제출함',clTurnedN:'명 제출',clNoPractice:'연습 문제 없이 (워크샵 자료만)',clMaterials:'자료 첨부: 워크샵에서 만든 문제·그림·시뮬레이션, 또는 링크',clAssignTitle:'과제 제목',clKind_problem:'문제',clKind_set:'문제 세트',clKind_figure:'그림',clKind_sim:'시뮬레이션',clKind_code:'시뮬레이션 코드',clKind_link:'링크',cl_bad_attach:'첨부를 확인해 주세요. https 링크만 쓸 수 있습니다.',cl_bad_comment:'댓글을 입력해 주세요.',cl_bad_items:'연습 문제나 워크샵 자료를 하나 이상 넣어 주세요.',cl_bad_post:'내용이나 첨부를 넣어 주세요.',clMeet:'미팅·수업',clToday:'오늘의 미팅',clNoMeet:'예정된 미팅이 없습니다.',clJoinMeet:'참여',clBook:'예약',clUnbook:'예약 취소',clBooked:'예약됨',clFull:'마감',clSeats:'자리',clNewMeet:'미팅·수업 만들기',clKindMeeting:'모임·미팅 (모두 참여)',clKindLesson:'수업 예약 (자리 수 정해서 예약)',clMeetTitle:'제목 (예: 정기 모임, 1:1 질문 수업)',clMeetLink:'회의 링크 (Zoom · Google Meet · Teams · Webex)',clMeetWhen:'시작',clMeetLen:'길이',clMin:'분',clRepeat:'반복',clOnce:'한 번',clWeekly:'매주 · {n}번',clMakeZoom:'Zoom에서 새 회의 만들기',clMakeMeet:'Google Meet 새 회의 열기',clMeetHelp:'Zoom이나 Google Meet에서 회의를 만든 뒤 링크를 붙여 넣으세요. 학생은 시간이 되면 여기서 바로 들어갑니다.',clAddCal:'캘린더에 추가',clDelMeet:'삭제',clDelMeetQ:'이 미팅을 지울까요? 예약도 함께 지워집니다.',clLinkAfter:'예약하면 링크가 보입니다',clNow:'진행 중',cl_bad_meeting_url:'Zoom · Google Meet · Teams · Webex의 https 링크만 쓸 수 있습니다.',cl_bad_time:'시작 시간을 확인해 주세요.',cl_bad_title:'제목을 입력해 주세요.',cl_meeting_full:'자리가 다 찼습니다.',cl_meeting_started:'이미 시작한 수업은 예약할 수 없습니다.',clLink:'참여 링크',clLinkHelp:'학생이 이 링크나 QR 코드를 열고 로그인하면 버튼 하나로 학급에 들어옵니다.',clCopy:'링크 복사',clCopied:'링크를 복사했습니다.',clQrShow:'QR 크게 보기',clQrHide:'QR 작게',clQrAlt:'학급 참여 QR 코드',clAssignLinks:'과제 링크',clCopyA:'링크 복사',clCopiedA:'과제 링크를 복사했습니다. 학생이 열면 바로 이 과제가 열립니다.',classIntro:'선생님이 알려 준 6자리 코드로 학급에 들어가면 과제가 여기에 나옵니다. 선생님은 학급을 만들어 시험별 문제를 과제로 내고, 학생별 단원 실력과 과제 진행을 볼 수 있습니다.',myAssignments:'내 과제',clMine:'내 학급',clStream:'스트림',clWork:'과제',clPeople:'학생',clAnnounce:'학급에 공지할 내용을 입력하세요',clPost:'게시',clNoPosts:'아직 게시물이 없습니다.',clPostedA:'새 과제',clNote:'과제 설명 (선택)',clDelPost:'삭제',clDelPostQ:'이 게시물을 지울까요?',clFinished:'명 완료',clStart:'풀기',clDone:'완료',clNone:'아직 과제가 없습니다.',clTeacher:'선생님',clJoinOrMake:'학급 참여 · 만들기',clStudents:'명',noAssignments:'아직 과제가 없습니다.',classCode:'학급 코드',join:'참여',leave:'나가기',leaveConfirm:'이 학급에서 나갈까요?',teach:'가르치기',students:'명',className:'학급 이름',newClass:'학급 만들기',classFree:'무료: 학급 1개, 학생 30명까지. 학생은 이 학급의 학습 기록만 공유합니다.',due:'마감',shareCode:'학생에게 학급 코드를 알려 주세요. 학생이 문제 풀기의 "학급" 탭에서 코드를 입력하면 참여합니다.',student:'학생',answered:'푼 문제',lastActive:'최근 학습',remove:'내보내기',removeConfirm:'이 학생을 학급에서 내보낼까요?',noStudents:'아직 학생이 없습니다.',newAssignment:'과제 내기',allOf:'전체',assign:'과제 내기',closeClass:'학급 닫기',closeConfirm:'학급을 닫을까요? 학생들은 더 이상 과제를 볼 수 없습니다.',
      cl_bad_name:'학급 이름을 입력하세요.',cl_class_limit:'무료로는 학급을 1개까지 만들 수 있습니다.',cl_own_class:'내가 만든 학급입니다.',cl_class_full:'학급 정원이 찼습니다.',cl_bad_post:'게시물은 1~2000자로 써 주세요.',cl_not_member:'이 학급의 학생이 아닙니다.',cl_bad_items:'문제를 고르세요.',cl_bad_due:'마감일을 확인하세요.',cl_rate_limited:'잠시 뒤에 다시 시도하세요.',
      tabTracks:'시험별',tabPs:'올림피아드 기출',trackPick:'시험과 단원을 고르면 그 시험 형식의 문제 10개를 풉니다. 하슬라랩이 직접 만든 문제입니다.',mixed:'전체 섞어서',numPh:'답 (숫자)',check:'확인',keyRight:'정답이에요',keyWrong:'틀렸어요 · 정답: {a}',keyNote:'공식 정답으로 바로 확인',keyMulti:'답을 모두 고른 뒤 확인을 누르세요',keyDropped:'이 문제는 출제 기관이 채점에서 뺐습니다',seeSol:'풀이 보기',notNumber:'숫자로 입력하세요 (예: 3.2, 1.5e3, 2×10^4)',hint:'힌트',tutor:'AI 튜터',discuss:'이 문제 토론',seeDiscuss:'이 문제의 질문 보기',newDiscuss:'질문 올리기',byHasla:'하슬라랩 창작 문제',
      tutorLogin:'AI 튜터는 로그인하면 하루 5번까지 무료로 쓸 수 있습니다.',login:'로그인',tutorPh:'어디서 막혔는지 적어 보세요',tutorSend:'묻기',thinking:'생각하는 중…',tutorLimit:'오늘 무료 질문을 모두 썼습니다. 내일 다시 쓸 수 있습니다.',tutorFail:'지금은 답할 수 없습니다. 잠시 뒤에 다시 시도하세요.',tutorLeft:'오늘 남은 질문',aiNote:'AI가 만든 답변이라 틀릴 수 있습니다.',
      aiTranslated:'번역',showOriginal:'원문 보기',showTranslation:'번역 보기',translating:'번역하는 중…',withHints:'힌트 사용',
      diagTitle:'내 수준 찾기',diagSkip:'건너뛰고 오늘의 문제로',diagBody:'오늘의 문제를 풀기 전에 최대 20문제를 풉니다. 매번 아직 가장 불확실한 분야(역학·전자기·열통계·광학 등)에서 내 수준 근처 문제가 나오고, 분야마다 충분히 확실해지면 일찍 끝납니다. 끝나면 분야별 레이팅과 ± 범위가 정해집니다. 오늘의 문제는 분야마다 그 레이팅에 맞춰 나오고, 랭킹에는 분야별 레이팅의 평균이 들어갑니다.',diagFirst:'처음이니 분야별 실력부터 봅니다',diagFields:'분야별 레이팅',diagAgain:'다시 측정',goalPick:'목표',goalPlaced:'수준 찾기 완료',goalNow:'내 목표',goalChange:'설정에서 바꾸기',goalNote:'같은 목표를 고른 사람끼리 레이팅 순위를 겨룹니다',goalCarried:'목표를 바꿔서, 이전 목표의 레이팅을 바탕으로 시작 레이팅을 정했습니다. 처음 10문제는 크게 움직이며 빠르게 맞춰집니다.',diagFieldN:'{k}번째 문제 · 최대 {n}문제',diagGuess:'추정',diagRdNote:'± 범위는 아직 확실하지 않은 정도입니다. 문제를 더 풀수록 줄어듭니다. 「추정」은 그 분야 문제를 아직 풀지 않아 다른 분야 결과로 짐작한 값입니다.',diagResume:'이어서 풀기 ({n}문제 풂)',diagExpQ:'{lv}, 어느 정도 해 봤나요?',diagExpNote:'고른 정도에서 시작해 맞히면 어려워지고 틀리면 쉬워집니다. 진행은 이 기기에 저장되어 중간에 나가도 이어서 풀 수 있습니다.',diagExp0:'처음 배워요',diagExp0s:'개념부터 차근차근',diagExp1:'배우는 중이에요',diagExp1s:'기본 문제는 풀 수 있어요',diagExp2:'꽤 잘해요',diagExp2s:'시험 문제를 대부분 풀어요',diagExp3:'심화까지 해 봤어요',diagExp3s:'어려운 문제·대회 문제도 풀어요',diagStart:'수준 찾기 시작',diagDone:'분야별 시작 단계를 정했습니다. 오늘의 추천은 이제 이 단계에서 나옵니다.',
      lvBeginner:'입문',lvFamiliar:'익숙',lvProficient:'능숙',lvMaster:'마스터',tier:'XP 등급',
      noteTracks:'AP 문제는 하슬라랩이 AP 시험 형식에 맞춰 직접 만든 창작 문제입니다. AP와 Advanced Placement는 College Board의 상표이며, 하슬라랩은 College Board와 관계가 없습니다. 기록은 이 기기에 저장되고, 로그인하면 계정에도 저장됩니다.',
      title:'문제 풀기',streak:'일 연속',xp:'XP',solved:'문제 해결',pick:'단원을 고르면 내 단계에 맞는 문제 10개를 풉니다.',
      none:'아직 문제가 없습니다',step:'단계',start:'시작',again:'한 번 더',units:'단원 목록',next:'다음 문제',finish:'결과 보기',
      right:'정답입니다.',wrong:'오답입니다. 정답은',up:'단계가 올랐습니다',down:'한 단계 쉬운 문제로 갑니다',
      result:'맞힌 문제',of:'/',done:'세션 완료',loading:'문제를 불러오는 중…',failed:'문제를 불러오지 못했습니다.',retry:'다시 시도',
      fmt_mc:'객관식',fmt_short:'단답형',fmt_written:'서술형',calN:'풀이 {n}건으로 보정',calGuess:'추정',pdf:'원본 시험지',quit:'← 목록',time:'권장 시간',sec:'초',progress:'해결',skip:'건너뛰기',skipped:'건너뜀',
      tabUnits:'단원별',calcName:'계산 문제 (한국 시험 기출)',noteUnits:'단원마다 하슬라랩 창작 문제(AP · F=ma · USAPhO 형식)와 한국 시험 기출 계산 문제(출처: 한국교육과정평가원, 서울특별시교육청, 경기도교육청, 인천광역시교육청 · 웹·앱 배포 허가 범위 안에서 제공)를 함께 풉니다. 기록은 이 기기에 저장되고, 로그인하면 계정에도 저장됩니다.',synced:'계정에 저장됨',tabToday:'오늘의 추천·복습',tabList:'레이팅 문제',paperWhole:'이 PDF는 시험지 전체입니다. {code}번 문제를 찾아 푸세요.',paperPartly:'일부만 풀었다',lsOly:'올림피아드 기출 (국제·국가)',lsOurs:'하슬라랩 문제 전체',lsBook:'교재 전체',lsGPast:'기출 문제',lsGBook:'교재',lsGOurs:'하슬라랩 문제 (시험 대비)',lsGEtc:'그 밖',lsJee:'JEE 기출 (인도)',lsKexam:'수능·모의고사 기출 (한국)',lsAllBooks:'모든 교재',lsGPast:'기출 문제',lsGBook:'교재',lsGOurs:'하슬라랩 문제 (시험 대비)',lsGEtc:'그 밖',lsJee:'JEE 기출 (인도)',lsKexam:'수능·모의고사 기출 (한국)',lsAllBooks:'모든 교재',lsContest:'대회',lsAllContests:'모든 대회',lsAll:'전체',lsAllSrc:'모든 출처',lsGoal:'내 목표',lsAnyR:'모든 레이팅',lsNear:'내 레이팅에 맞게',lsEasy:'쉬운 순',lsHard:'어려운 순',lsHide:'푼 문제 숨기기',keepTitle:'실전용으로 아껴둘 기출',keepIntro:'시험 전에 실전처럼 풀고 싶은 대회는 끄세요. 끈 대회 문제는 오늘의 추천과 이 목록에 나오지 않습니다. 출처에서 그 대회를 고르면 언제든 볼 수 있습니다.',keepOn:'켜짐',keepOff:'꺼짐 (아껴두는 중)',lsCount:'{n}문제',lsSolved:'풂',lsMore:'더 보기 ({n}문제 남음)',ls_src:'출처',ls_c:'대회',ls_bk:'교재',ls_lv:'레이팅',ls_sort:'정렬',lsIntro:'내 레이팅에 맞춰 골라 푸는 문제입니다. 하슬라랩 문제, 수능·모의고사 계산 문제, 올림피아드 기출, 워크샵에서 공유된 문제를 레이팅과 티어로 모았습니다. 오늘의 추천·복습은 하슬라랩이 따로 골라 주는 문제입니다.',lsMine:'내 레이팅',lsFit:'내 레이팅에 맞는 문제 ({lo}–{hi})',lsFitShort:'맞춤 ({lo}–{hi})',lsWs:'워크샵',lsTier:'티어',lsProb:'문제',lsArea:'분야',lsState:'상태',lsTried:'시도함',lsPrev:'이전',lsNext:'다음',lsPages:'페이지',lsEmpty:'조건에 맞는 문제가 없습니다. 레이팅 범위나 분야를 바꿔 보세요.',lsProblems:'{n}문제',lsBy:'{a} 작성',lsSolvedBy:'{n}명 풂',tier_b:'브론즈',tier_s:'실버',tier_g:'골드',tier_p:'플래티넘',tier_d:'다이아몬드',tier_r:'루비',cxTitle:'CLASS',cxIntro:'티어마다 꼭 풀어 볼 문제 20개입니다. 분야와 출처(하슬라랩 문제, 수능·모의고사, 올림피아드 기출, 교재)를 고르게 골랐습니다. 모두 풀면 CLASS 배지를 받습니다.',cxName:'CLASS {n}',cxStart:'시작',cxContinue:'이어 풀기',cxAgain:'다시 풀기',cxDone:'완료',cxSolved:'{x}/{n} 풂',cxEarned:'완료한 CLASS',todayTitle:'오늘의 문제',whyReview:'복습',whyWeak:'약한 단원',whyStretch:'도전',whyNew:'새 단원',focus:'집중 단원',startToday:'시작하기',mySkills:'단원별 실력',mastery:'숙련도',masteryFew:'아직 푼 문제가 적어 어림값입니다',unit:'단원',accuracy:'정답률',noSkills:'단원별 실력은 그 단원 문제를 풀면 기록됩니다. 많이 풀수록 추천이 잘 맞습니다.',syncFailed:'저장 실패 · 다시 시도합니다',loginToSave:'로그인하면 기록이 계정에 저장됩니다 →',tabBank:'교재 · 대학 문제',tabContest:'대회 기출',tabMock:'모의고사',
      bankPick:'분야와 난이도를 고르면 교재와 대학 강의 문제를 하나씩 풉니다. 풀이를 확인하고 스스로 채점하세요.',stars:'난이도',rating:'레이팅',showSol:'풀이 보기',noSol:'아직 등록된 풀이가 없습니다. 커뮤니티 질문 · 답변 갤러리나 AI에게 물어보세요.',
      solvedIt:'풀었어요',missedIt:'못 풀었어요',original:'원문 보기',translated:'번역 보기',noKo:'한국어 번역이 아직 없어 원문을 보여 줍니다.',draft:'하슬라랩 작성 풀이 · 검수 전',refFig:'참고 그림',empty:'이 조건의 문제가 더 없습니다. 난이도나 분야를 바꿔 보세요.',
      contestPick:'대회를 고르면 기출 문제가 하나씩 나옵니다. PDF로 풀고, 풀이를 확인한 뒤 스스로 채점하세요.',paper:'문제',solution:'풀이',noContestSol:'이 문제는 공식 풀이가 없습니다.',solByUs:'하슬라랩이 쓴 풀이입니다. 공식 풀이가 아닙니다.',problems:'문제',another:'다른 문제',figInPdf:'그림은 아래 원본 PDF에서 볼 수 있습니다.',transcribed:'문제 글은 원본 PDF에서 옮겨 적은 것입니다. 원본과 다르면 PDF를 기준으로 하세요.',noteBank:'문항 출처는 문제마다 표시합니다(교재 · 대학 강의). 한국어 번역과 "하슬라랩 작성" 풀이는 검수 중입니다. 기록은 이 기기에 저장되고, 로그인하면 계정에도 저장되어 다른 기기에서 이어집니다.',noteContest:'각 대회의 공식 문제와 풀이이며, 한국어판은 하슬라랩 번역입니다. 기록은 이 기기에 저장되고, 로그인하면 계정에도 저장되어 다른 기기에서 이어집니다.',
      vcTitle:'가상 대회',vcIntro:'한 해의 문제를 실제 대회 시간 안에 한 번에 풉니다.',vcYear:'연도',vcStart:'시작',vcConfirm:'{name}: {n}문제, 제한 시간 {t}. 시작하면 시계가 멈추지 않습니다. 시작할까요?',vcLeft:'남은 시간',vcEnd:'끝내기',vcEndAsk:'가상 대회를 지금 끝낼까요?',vcOver:'시간이 끝났습니다',voteQ:'체감 난이도',voteEasy:'더 쉬움',voteOk:'적당함',voteHard:'더 어려움',voteLater:'기록이 저장된 뒤에 다시 눌러 주세요',tabReview:'복습',tabFind:'찾기',tabCustom:'세트 만들기',noteCustom:'세트, 복습 목록, 나중에 풀기는 이 기기에 저장됩니다. 정답 기록과 단원 실력은 로그인하면 계정에도 저장됩니다.',
      customIntro:'풀 문제의 출처, 주제, 난이도, 개수를 직접 정합니다. 조건에 맞는 문제 가운데 아직 풀지 않았고 최근에 보지 않은 문제가 먼저 나옵니다.',cSource:'문제 출처',cAll:'모든 문제',cCalc:'한국 학교 시험 기출',cContest:'대회 기출',cTopics:'주제',cAllTopics:'전체',cPickUnits:'단원별로 고르기',cDiff:'난이도 (단계)',cCount:'문제 수',cFormat:'답하는 방식',cChoice:'보기 고르기',cTyped:'직접 입력',cFormatNote:'직접 입력은 답이 숫자나 식인 문제만 남깁니다.',cCompetition:'대회',cAnyContest:'모든 대회',cYears:'연도',cTimer:'풀이 시간 재기',cMatch:'조건에 맞는 문제',cStartSet:'세트 시작',cNoMatch:'조건에 맞는 문제가 없습니다. 조건을 넓혀 보세요.',cContestNote:'대회 문제는 단원 구분이 없어 주제를 고르면 빠집니다. 풀이를 확인하고 스스로 채점합니다.',customName:'내 세트',weeklyName:'이번 주 추천 세트',
      reviewIntro:'틀린 문제와 힌트를 보고서야 맞힌 문제는 1일, 3일, 7일, 21일 뒤에 다시 나옵니다. 복습에서 맞히면 다음 간격으로 넘어가고, 틀리면 1일부터 다시 시작합니다.',dueToday:'오늘 복습',inQueue:'복습 대기',startReview:'복습 시작',noDue:'오늘 복습할 문제가 없습니다.',nextDue:'다음 복습',dueCard:'오늘 복습할 문제가 있습니다',
      laterTitle:'나중에 풀기',later:'나중에 풀기',laterOn:'저장됨',noLater:'저장한 문제가 없습니다. 문제 아래의 "나중에 풀기"를 누르면 여기에 모입니다.',startLater:'저장한 문제 풀기',removeLater:'빼기',
      report:'문제 신고',reportTitle:'이 문제에서 무엇이 잘못됐나요?',rWrongAnswer:'정답이 틀림',rTypo:'오타',rFigure:'그림',rTranslation:'번역',rOther:'기타',reportNote:'자세히 적어 주세요 (선택)',reportSend:'신고 보내기',reportCancel:'닫기',reportSent:'메일 앱에 신고 내용이 채워집니다. 열리지 않으면 이 주소로 보내 주세요:',myReports:'내 신고',noReports:'아직 보낸 신고가 없습니다.',reportPick:'무엇이 잘못됐는지 고르세요.',
      avgTime:'평균 풀이 시간',vsSuggested:'권장',strike:'이 보기 지우기',unstrike:'이 보기 되살리기',
      settings:'진도 관리',exportP:'진도 내보내기',importP:'불러오기',resetP:'초기화',resetConfirm:'이 기기의 진도를 모두 지울까요? 되돌릴 수 없습니다. 계정에 저장된 기록은 남습니다.',importDone:'불러왔습니다. 문제마다 더 최근 기록을 남겼습니다.',resetDone:'이 기기의 진도를 지웠습니다.',imp_not_json:'JSON 파일이 아닙니다.',imp_not_backup:'하슬라랩 진도 파일이 아닙니다.',imp_version:'이 페이지에서 읽을 수 없는 버전입니다.',imp_empty:'파일에 불러올 기록이 없습니다.',settingsNote:'진도는 이 기기에 저장됩니다. 파일로 내보내 두면 다른 브라우저로 옮기거나 나중에 되살릴 수 있습니다. 복습 목록과 나중에 풀기는 계정에 저장되지 않으니 파일로 옮기세요.',
      giveUp:'못 풀겠어요',dContinue:'계속',dLevel:'난이도',dHintNone:'이 문제에는 힌트가 없습니다',dHintCost:'힌트 {n}개 · 이 문제 XP {p}%',dHintTomorrow:'내일 오늘의 문제에 한 번 더 나옵니다.',dSolStep:'풀이 첫 단계',dChoicesHint:'보기를 보여 줍니다',
      dGiveUpNote:'괜찮습니다. 다음 문제는 조금 더 쉽게 고릅니다.',
      dSet:'오늘의 문제 설정',dSetNote:'고른 범위 안에서 날마다 같은 규칙으로 문제를 고릅니다. 계정에 저장되고, 로그인하지 않으면 이 기기에만 저장됩니다.',dSetLevels:'레벨 (여러 개 가능)',dSetSources:'출처',dSetUnits:'단원 (끄면 빼고 냅니다)',dSetFormats:'형식별 문제 수',dMixNote:'객관식은 보기를 고르고, 단답은 숫자나 식을 입력하고, 서술형은 풀이를 사진·펜으로 내면 AI가 채점합니다. 서술형 채점은 로그인해야 합니다.',dMixTotal:'모두 {n}문제',dMixLine:'객관식 {mc} · 단답 {short} · 서술형 {written}',dFmtTag_mc:'객관식',dFmtTag_short:'단답',dFmtTag_written:'서술형',dWrittenAsk:'서술형: 풀이 전체를 사진이나 펜으로 내 주세요. AI가 채점합니다.',dL_mix:'형식별 문제 수',dSetDiff:'난이도',dSetReview:'복습 비율',dSetCount:'하루 목표 (맞힌 문제)',dSetTime:'문제당 시간',dSetLang:'출처 언어',
      dFmt_mc:'객관식',dFmt_short:'단답 (숫자·식)',dFmt_written:'서술형',dDiff_easy:'쉽게',dDiff_mid:'적당히',dDiff_hard:'도전',dDiffNote:'예상 정답률 {p}% 근처의 문제를 고릅니다.',dTimeOff:'제한 없음',dMin:'{n}분',dLang_any:'상관없음',dLang_mine:'내 언어 원문 우선',
      dSetSave:'저장',dSetSaved:'저장했습니다. 오늘의 문제를 다시 골랐습니다.',dSetLocal:'이 기기에 저장했습니다.',dSetFail:'계정에 저장하지 못해 이 기기에 저장했습니다.',dSetClose:'닫기',dSetAll:'모두',dSetNone:'모두 끄기',
      dLoosened:'조건에 맞는 문제가 모자라 조건을 풀었습니다',dL_formats:'형식',dL_units:'단원',dL_sources:'출처',dL_all:'모든 조건',dPred:'예상 정답률',dMoveOn:'넘어가기',dTimeUp:'정한 시간이 지났어요. 계속 풀어도 됩니다.',dRateMove:'레이팅',dGot:'받은 점수',dSrc_calc:'한국 시험 계산 문제',dSkipNote:'건너뛰었습니다',dWait:'답을 고르거나 풀이를 채점받으면 누를 수 있습니다',dUnrated:'채점 받지 않은 문제는 레이팅에 반영되지 않습니다',dUnratedWhy:'풀이를 확인하고 넘어가세요. 로그인하고 채점 횟수가 남아 있으면 풀이를 채점받을 수 있습니다.',dSolvedWithHints:'힌트를 써서 풀었습니다',
      wPhone:'휴대폰으로',wMore:'다른 방법',hoTitle:'휴대폰으로 찍어 올리기',hoStep1:'휴대폰 카메라로 QR을 찍으세요.',hoStep2:'열린 화면에서 풀이를 찍어 보내세요. 로그인은 필요 없습니다.',hoStep3:'읽은 내용이 여기에 나오면 확인하고 채점하세요.',hoLink:'QR이 안 되면 휴대폰에서 이 주소를 여세요',hoWait:'휴대폰을 기다리는 중…',hoGot:'휴대폰에서 {n}쪽을 받았습니다. 아래에서 읽은 내용을 확인하세요.',hoExpired:'QR 시간이 지났습니다.',hoNew:'새 QR 받기',hoFail:'QR을 만들지 못했습니다. 잠시 뒤에 다시 시도하세요.',hoGraded:'이 QR로 보낸 풀이는 채점했습니다.',
      phTitle:'풀이 사진 보내기',phIntro:'컴퓨터에서 연 문제의 풀이를 찍어 보내세요. 보내면 컴퓨터 화면에 읽은 내용이 나옵니다.',phSend:'보내기',phSent:'보냈습니다. 컴퓨터 화면에서 읽은 내용을 확인하고 채점하세요.',phBad:'이 QR은 만료되었거나 잘못되었습니다. 컴퓨터에서 새 QR을 받으세요.',phUsed:'이 QR로는 더 보낼 수 없습니다. 컴퓨터에서 새 QR을 받으세요.',phAgain:'다른 사진으로 다시 보내기',phProblem:'문제',
      dHas:'이 문제에 쓰던 풀이가 있습니다',dHome:'쓰던 풀이가 있습니다',dPages:'페이지',dPad:'패드',dResume:'이어서 쓰기',dDrop:'지우기',dSaved:'이 기기에 자동 저장됩니다',
      wDraw:'그리기',wHow:'풀이를 내는 방법',wRuleBtn:'통과 기준 보기',wNeed:'풀이를 찍거나 그리면 채점을 받을 수 있어요',wResend:'고쳐서 다시 내기',
      wCriteria:'항목별 점수',wAnnN:'첨삭 {n}',wOfficial:'공식 채점 기준',wMarked:'첨삭',wMine:'내 풀이',wNotes:'첨삭 메모',wCompare:'모범 풀이와 비교',wModel:'모범 풀이',wOverall:'총평',wScoreSr:'{m}점 만점에 {s}점',wPageN:'{n}쪽',
      an_error:'고칠 곳',an_good:'잘한 곳',an_note:'참고',c_full:'만점',c_some:'부분 점수',c_none:'0점',
      wSendRead:'풀이 보내기',wReadTitle:'이렇게 읽었습니다. 틀린 곳을 고친 뒤 채점하세요.',wReadNote:'읽을 때 오늘 채점 1회가 쓰이고, 채점할 때는 더 쓰이지 않습니다. 읽은 내용은 1시간 동안 채점할 수 있습니다.',wGradeBtn:'채점하기',wReread:'다시 읽기',
      wConf:'확신',wLowConf:'확신 낮음 · 직접 확인해 보세요',wExpired:'읽은 지 1시간이 지났습니다. 풀이를 다시 보내 주세요.',wChanged:'고친 내용이 너무 많습니다. 잘못 읽은 글자만 고칠 수 있고, 사진에 없는 풀이는 더할 수 없습니다.',wUsed:'이 읽기는 이미 채점했습니다. 풀이를 다시 보내 주세요.',wEmptyT:'읽은 내용이 비어 있습니다.',
      apBtn:'이의 제기',apNote:'무엇이 잘못됐는지 한 줄 (적지 않아도 됩니다)',apSend:'보내기',apCancel:'취소',apStatus_open:'이의 제기 · 검토 중',apStatus_upheld:'이의 제기 · 점수 유지',apStatus_changed:'이의 제기 · 점수 바뀜',apExists:'이미 이의 제기한 채점입니다.',apFail:'보내지 못했습니다. 잠시 뒤에 다시 시도하세요.',
      apMine:'내 이의 제기',apNone:'이의 제기한 채점이 없습니다. 채점 결과 아래 "이의 제기"를 누르면 여기에 나옵니다.',apLogin:'로그인하면 이의 제기와 그 결과를 볼 수 있습니다.',apReply:'답변',
      skTitle:'연속 기록',skFreezeLeft:'이번 주 쉬는 날 1번 남음',skFreezeUsed:'이번 주 쉬는 날 씀',skFreezeNote:'하루를 건너뛰어도 한 주에 한 번은 연속 기록이 이어집니다. 매주 월요일에 다시 생깁니다.',skPause:'시험 기간 · 쉬기',
      skPauseNote:'켜 두면 최대 14일 동안 연속 기록이 멈춥니다. 문제는 그대로 풀 수 있습니다.',skPausedUntil:'쉬는 중 · {d}까지',skPauseWait:'다음 쉬기는 {d}부터 켤 수 있습니다.',skNoHearts:'틀려도 잃는 것은 없습니다. 하트나 에너지 같은 제한이 없습니다.',skClose:'닫기',
      icCovers:'이 단원에서 배우는 것',icFormula:'핵심 식',icGuide:'개념 노트 읽기',icSim:'개념 시뮬레이션 해 보기',icStart:'문제 풀기',icSkip:'건너뛰기',
      note:'문항 출처: 한국교육과정평가원, 서울특별시교육청, 경기도교육청, 인천광역시교육청 (웹·앱 배포 허가 범위 안에서 제공). 단원 분류 일부는 자동 분류이며 검수 중입니다. 기록은 이 기기에 저장되고, 로그인하면 계정에도 저장되어 다른 기기에서 이어집니다.'},
    en:{
      lvTitle:'Level',lvPick:'What do you want to practise?',lvIntro:'Your level decides where today’s problems and the set builder’s default source come from. You can change it at any time.',lvHas:'In the bank',lvChange:'Change',lvCurrent:'Your level',lvBankNote:'Textbook and university problems are in the Books & university tab.',ob_stage:'Which level do you want to start at?',quickIntro:'Pick one and the first problem opens. No account needed; you can change the level at any time.',
      wTitle:'Show your working',wIntro:'Solve on paper and take a photo, write on the pad, or upload a file. It is marked against a rubric.',wRule:'70% or more passes and moves you on. 40–69% is partial credit: the problem goes into your review queue and you move on. Below 40% you can look at a hint and try again, or move on.',
      wPhoto:'Photo',wPad:'Pad',wFile:'File',wTake:'Take or choose a photo',wFilePick:'Choose an image or a PDF',wPdfNote:'A PDF is sent as images of its first four pages.',wPdfFail:'This PDF could not be read. Upload the pages as photos.',wImgFail:'This file cannot be read as an image.',
      wPen:'Pen',wEraser:'Eraser',wThin:'Thin',wMid:'Medium',wThick:'Thick',wUndo:'Undo',wClear:'Clear',wAddPage:'Add as a page',wPages:'Pages to send',wRemove:'Remove',wMax:'You can send up to four pages.',wNone:'Nothing to send yet. Add a photo or write on the pad.',
      wSend:'Mark my working',wReading:'Reading',wGrading:'Marking',wLogin:'Marking needs an account. Ten markings a day are free.',wSoon:'The marking server is not ready yet. Your working stays here; send it again a little later.',
      wLimit:'Not enough tokens. A written-answer marking costs 0.1 token; top up or earn some from achievements.',wUnreadable:'The writing could not be read. Take the photo again in better light. This did not use a marking.',wFail:'Marking is not available right now. Try again in a moment. This did not use a marking.',wBad:'Check what you sent.',
      wLeft:'0.1 token a marking · markings left',wFreeDiag:'Marking is free while finding your level',ctxPrev:'Shared set-up from {n}',wTranscript:'What was read',wAiNote:'AI marking can be wrong. If something looks off, report the problem.',wRubric:'Rubric',wPoints:'Points',
      bandPass:'Pass',bandPartial:'Partial credit',bandRetry:'Try again',wRetry:'Try again',wMoveOn:'Move on',wLast:'Last marked',wNoText:'This problem is only in the PDF, so it cannot be marked from your working.',wUnitUp:'Up one step in this unit',wPassNote:'Passed. On to the next problem.',wPartialNote:'Partial credit. It is in your review queue.',wRetryNote:'Look at the hint and try again.',wRetryPlain:'Fix your working and send it again.',wOpen:'✎ Show your working',wOpenOpt:'✎ Also grade my working (optional)',
      rSentOk:'Report sent. When it is fixed, the status changes under My reports.',rQueued:'Could not send it now, so it is kept on this device and sent again when you are online.',rLimit:'No more reports today. Send it again tomorrow.',rStatus_open:'received',rStatus_fixed:'fixed',rStatus_rejected:'declined',rStatus_pending:'sending',
      moreProblems:'Ten more',mfPh:'Type the answer as a formula',mfCond:'Conditions',mfPos:'every symbol is positive',mfTabs:['This problem','Operations','Greek','Trig · log'],mfBack:'Delete',mfHelp:'You can type straight in: sqrt → √, / → fraction, ^ → power, _ → subscript. You can leave out ×.',numHelp:'Numbers only. Write powers of ten with e, as in 3.0e8.',mfIncomplete:'There is still an empty box, or the formula cannot be read',typeNumber:'Type a number (e.g. 12.5, 3e8)',typeFormula:'Type a formula (e.g. 2*sqrt(gL))',answer:'Answer',keypad:'Math keypad',typeHelp:'You can leave out ×: 2mg works. ^ for powers, a⁄b for a fraction, ×10ⁿ for powers of ten.',notYet:'Finish the expression',onlyNumber:'Numbers only',unknownVar:'Not in this problem',showChoices:'Show the choices (counts as a hint)',ob_region:'Where do you study?',ob_level:'Where are you now?',ob_goal:'What are you studying for?',ob_oly:'How far have you got in olympiads?',ob_daily:'Pick a daily goal',
      obKr:'AP Physics, calculation problems from Korean exams, olympiads',obIn:'JEE Main and Advanced',obUs:'AP Physics, F=ma and the USAPhO',obGlobal:'AP Physics and international olympiad prep',
      goSchool:'School physics',goExam:'An entrance or AP exam',goOly:'Physics olympiad',goCurious:'Just curious',oly0:'Starting out',oly1:'I have sat a first round',oly2:'I have reached a national final or beyond',
      perDay:'problems',tabLeague:'League',goalTitle:'Daily goal',goalToday:'Today',goalSave:'Save',goalSaved:'Saved.',goalFailed:'Could not save. Please try again.',goalMember:'Saved to your account. Today’s goal is fixed by your first right answer of the day; a new goal counts from the next day.',goalGuest:'Saved on this device only. Sign in to get bonus league XP on the days you reach it.',goalMet:'Goal reached',goalMetGuest:'Sign in to get +{n} XP',goalTomorrow:'{n} from tomorrow',goalNext:'Next',goalOpen:'Change your daily goal',goalLeft:'{n} to go',lfAsk:'Set your country and daily goal',lfAskSub:'Asked once. They set your default exams and daily goal, and you can change them in Settings.',lfSave:'Save',lfLater:'Later',lfPick:'Choose a country and a daily goal.',lfFailed:'Could not save. Please try again.',leagueFailed:'Could not load the league.',back:'Back',obDone:'Your starting step',obNext:'Every unit starts at this step and your first problems come from the exams above. A 12-problem level check can tune it further.',
      editProfile:'Settings',myExams:'Your exams',otherExams:'Other exams',dailyGoal:'today',
      tabClass:'Class',clLive:'Live now',clLiveStart:'Start a meeting now',clLiveOpenMeet:'Open a new Google Meet',clLiveOpenZoom:'Open a new Zoom meeting',clLiveHelp:'① Open a new meeting, ② copy its link and paste it below: it goes to the class stream and members get a Join button.',clLivePaste:'Paste the meeting link (meet.google.com/… or zoom.us/j/…)',clLiveFound:'{p} link found',clLiveNotFound:'Not a Google Meet or Zoom link',clLiveShare:'Start and tell the class',clLiveTitle:'Meeting title (optional)',clLiveAutoMeet:'Create a Google Meet',clLiveAutoZoom:'Create a Zoom meeting',clLiveAutoHelp:'Makes the meeting in your Google Calendar or Zoom account and posts it to the class. It asks for permission first.',clLiveEnd:'End meeting',clLiveEnded:'Ended',clLiveMade:'The meeting is made and posted to the class.',clLiveHost:'Start as host',clLiveBy:'started a meeting',clLiveOr:'or without a link',cl_meet_api_off:'Automatic creation is not set up yet. Paste a link instead.',cl_meet_api_failed:'Could not make the meeting. Paste a link instead.',cl_meet_api_unreachable:'Could not reach the meeting service. Paste a link instead.',cl_meet_state_invalid:'That request expired. Try again.',cl_meet_scope_missing:'Calendar permission was not given, so no Meet was made.',cl_bad_minutes:'Check the length.',cl_bad_return:'Automatic creation does not work from this address.',clFiles:'Materials',clMembers:'People',clProgress:'Student progress',clWhisper:'Whisper',clWhisperTo:'Whisper to {n}',clWhisperHelp:'Only you and the teacher (club leader) can see this.',clWhisperLeadHelp:'Whispers from members. Only you and that member can see each one.',clWhisperNone:'No whispers yet.',clWhisperPh:'Write a message…',clWhisperSend:'Send',clWhisperBack:'All whispers',clWhisperYou:'You',cl_bad_whisper:'Write a message (up to 1000 characters).',cl_member_not_found:'Member not found.',clNewCode:'Change the class code',clNewCodeQ:'Change the class code? The current code, its link and QR stop working.',clInviteOnly:'Only the teacher (club leader) and members given the invite permission see the class code and join link.',clJoinCode:'Class code or invite code',clJoinPending:'Request sent. The class appears here once approved.',cl_invite_not_found:'No class matches this code.',cl_class_not_found:'No class matches this code.',cl_invite_expired:'This invite code has expired.',cl_invite_used_up:'This invite code has no uses left.',cl_join_locked:'Too many wrong codes. Try again in an hour.',cl_removed_from_group:'You were removed from this class. Ask for a new invite code.',cl_join_pending:'Request sent. Wait for approval.',cl_bad_code:'Check the code: a six-letter class code or an eight-letter invite code (XXXX-XXXX).',clUpcoming:'Upcoming',clNoUpcoming:'Woohoo, no work due soon!',clViewAll:'View all',clComments:'{n} class comments',clCommentPh:'Add class comment…',clDelComment:'Delete',clAttachWs:'Workshop work',clAttachLink:'Link',clLinkUrl:'Paste an https:// link',clAdd:'Add',clAttachPick:'Pick from the Workshop work you have shared',clNoWs:'You have not shared any Workshop work yet. Make a problem, figure or simulation in the Workshop and share it to pick it here.',clMakeWs:'Make it in the Workshop',clTurnIn:'Mark as done',clUnturn:'Unsubmit',clTurned:'Turned in',clTurnedN:' turned in',clNoPractice:'No practice problems (Workshop materials only)',clMaterials:'Materials: problems, figures and simulations made in the Workshop, or a link',clAssignTitle:'Title',clKind_problem:'Problem',clKind_set:'Problem set',clKind_figure:'Figure',clKind_sim:'Simulation',clKind_code:'Simulation code',clKind_link:'Link',cl_bad_attach:'Check the attachment. Only https links work.',cl_bad_comment:'Write a comment first.',cl_bad_items:'Add practice problems or Workshop materials.',cl_bad_post:'Write something or attach a file.',clMeet:'Meetings',clToday:"Today's meetings",clNoMeet:'No meetings scheduled.',clJoinMeet:'Join',clBook:'Book',clUnbook:'Cancel booking',clBooked:'Booked',clFull:'Full',clSeats:'seats',clNewMeet:'New meeting or lesson',clKindMeeting:'Meeting (everyone joins)',clKindLesson:'Lesson slot (members book a seat)',clMeetTitle:'Title (e.g. weekly meeting, 1:1 questions)',clMeetLink:'Meeting link (Zoom · Google Meet · Teams · Webex)',clMeetWhen:'Starts',clMeetLen:'Length',clMin:'min',clRepeat:'Repeat',clOnce:'Once',clWeekly:'Weekly · {n} times',clMakeZoom:'Schedule a Zoom meeting',clMakeMeet:'Start a Google Meet',clMeetHelp:'Make the meeting in Zoom or Google Meet and paste its link here. Members join from here when it starts.',clAddCal:'Add to calendar',clDelMeet:'Delete',clDelMeetQ:'Delete this meeting? Its bookings go too.',clLinkAfter:'The link shows once you book',clNow:'Live now',cl_bad_meeting_url:'Use an https link from Zoom, Google Meet, Teams or Webex.',cl_bad_time:'Check the start time.',cl_bad_title:'Enter a title.',cl_meeting_full:'All seats are taken.',cl_meeting_started:'This lesson has already started.',clLink:'Join link',clLinkHelp:'Students open this link or scan the QR code, sign in, and join with one button.',clCopy:'Copy link',clCopied:'Link copied.',clQrShow:'Show QR large',clQrHide:'Smaller QR',clQrAlt:'QR code to join the class',clAssignLinks:'Assignment links',clCopyA:'Copy link',clCopiedA:'Assignment link copied. It opens this assignment directly.',classIntro:'Join your teacher’s class with its six-letter code and your assignments appear here. Teachers can make a class, set exam problems as assignments, and see each student’s units and progress.',myAssignments:'My assignments',clMine:'My classes',clStream:'Stream',clWork:'Classwork',clPeople:'Students',clAnnounce:'Announce something to your class',clPost:'Post',clNoPosts:'Nothing posted yet.',clPostedA:'New assignment',clNote:'Instructions (optional)',clDelPost:'Delete',clDelPostQ:'Delete this post?',clFinished:' finished',clStart:'Start',clDone:'Done',clNone:'No assignments yet.',clTeacher:'Teacher',clJoinOrMake:'Join or make a class',clStudents:' students',noAssignments:'No assignments yet.',classCode:'Class code',join:'Join',leave:'Leave',leaveConfirm:'Leave this class?',teach:'Teach',students:'students',className:'Class name',newClass:'Make a class',classFree:'Free: one class of up to 30 students. Students share only their Learn practice with the class.',due:'due',shareCode:'Give your students the class code. They enter it in the Class tab of Practice to join.',student:'Student',answered:'Answered',lastActive:'Last active',remove:'Remove',removeConfirm:'Remove this student from the class?',noStudents:'No students yet.',newAssignment:'Set an assignment',allOf:'All',assign:'Assign',closeClass:'Close class',closeConfirm:'Close this class? Students will no longer see its assignments.',
      cl_bad_name:'Enter a class name.',cl_class_limit:'A free account can have one class.',cl_own_class:'That is your own class.',cl_class_full:'This class is full.',cl_bad_post:'A post must be 1 to 2,000 characters.',cl_not_member:'You are not in this class.',cl_bad_items:'Pick problems.',cl_bad_due:'Check the due date.',cl_rate_limited:'Try again in a moment.',
      tabTracks:'By exam',tabPs:'Olympiad problems',trackPick:'Pick an exam and a unit to solve ten problems in that exam’s style. Every problem is written by HaslaLab.',mixed:'All units mixed',numPh:'Answer (number)',check:'Check',keyRight:'Correct',keyWrong:'Not quite · answer: {a}',keyNote:'Checked against the official key',keyMulti:'Pick every answer, then press Check',keyDropped:'The setters dropped this question from the marking',seeSol:'See the solution',notNumber:'Enter a number (e.g. 3.2, 1.5e3, 2×10^4)',hint:'Hint',tutor:'AI tutor',discuss:'Discuss',seeDiscuss:'Questions about this problem',newDiscuss:'Ask about it',byHasla:'Original problem by HaslaLab',
      tutorLogin:'Log in to use the AI tutor: five free questions a day.',login:'Log in',tutorPh:'Where are you stuck?',tutorSend:'Ask',thinking:'Thinking…',tutorLimit:'Today’s free questions are used up. More tomorrow.',tutorFail:'The tutor cannot answer right now. Try again in a moment.',tutorLeft:'Questions left today',aiNote:'AI answers can be wrong.',
      aiTranslated:'Translation',showOriginal:'Show original',showTranslation:'Show translation',translating:'Translating…',withHints:'with hints',
      diagTitle:'Find your level',diagSkip:'Skip to today’s problems',diagBody:'Before the daily problems: up to 20 problems. Each comes from the field you are least sure in so far (mechanics, E&M, thermal, optics and so on), near your level, and the test ends early once every field is sure enough. It sets a rating with a ± range for each field. Daily problems then come at each field’s rating, and the ranking uses the mean of your field ratings.',diagFirst:'First, your level in each field',diagFields:'Field ratings',diagAgain:'Retake',goalPick:'Goal',goalPlaced:'Level found',goalNow:'Your goal',goalChange:'Change in Settings',goalNote:'You are ranked against others with the same goal',goalCarried:'You changed goal, so your starting rating here comes from your rating at the previous goal. The first ten problems move it in big steps so it settles quickly.',diagFieldN:'Problem {k} · up to {n}',diagGuess:'estimated',diagRdNote:'± is how unsure the rating still is; it narrows as you answer more. “Estimated” means that field had no problem yet and was guessed from the others.',diagResume:'Continue ({n} done)',diagExpQ:'{lv}: how much have you done?',diagExpNote:'You start at the level you pick; right answers make it harder, wrong ones easier. Progress is kept on this device, so you can stop and come back.',diagExp0:'I’m just starting',diagExp0s:'Concepts first, step by step',diagExp1:'I’m learning it',diagExp1s:'I can do the basic problems',diagExp2:'I’m fairly good',diagExp2s:'I solve most exam problems',diagExp3:'I’ve gone beyond',diagExp3s:'Hard and competition problems too',diagStart:'Find my level',diagDone:'Your starting steps are set. Today’s picks now come from those steps.',
      lvBeginner:'Beginner',lvFamiliar:'Familiar',lvProficient:'Proficient',lvMaster:'Master',tier:'XP tier',
      noteTracks:'AP problems are original problems written by HaslaLab in the AP exam’s style. AP and Advanced Placement are trademarks of College Board; HaslaLab is not affiliated with College Board. Progress is kept on this device and, when you log in, on your account too.',
      title:'Practice',streak:'day streak',xp:'XP',solved:'solved',pick:'Pick a unit to solve ten problems at your step.',
      none:'No problems yet',step:'Step',start:'Start',again:'Again',units:'Units',next:'Next',finish:'See results',
      right:'Correct.',wrong:'Incorrect. The answer is',up:'Up one step',down:'Back one step',
      result:'Correct',of:'/',done:'Session complete',loading:'Loading problems…',failed:'Could not load the problems.',retry:'Retry',
      fmt_mc:'Multiple choice',fmt_short:'Short answer',fmt_written:'Written',calN:'set by {n} answers',calGuess:'estimate',pdf:'Original paper',quit:'← Back',time:'Suggested time',sec:'s',progress:'solved',skip:'Skip',skipped:'skipped',
      tabUnits:'By unit',calcName:'Calculation problems from Korean exams',noteUnits:'Each unit mixes HaslaLab’s original problems (in the style of AP, F=ma and the USAPhO) with calculation problems from Korean school exams (Korea Institute for Curriculum and Evaluation and the Seoul, Gyeonggi and Incheon education offices, shared within the permitted web and app use; shown in English as an AI translation). Progress is kept on this device and, when you log in, on your account too.',synced:'Saved to your account',tabToday:'Today & review',tabList:'Rated problems',paperWhole:'This PDF is the whole paper. Find problem {code} in it.',paperPartly:'Partly solved',lsOly:'Olympiad past papers (international · national)',lsOurs:'All HaslaLab problems',lsBook:'All textbooks',lsGPast:'Past papers',lsGBook:'Textbooks',lsGOurs:'HaslaLab problems (exam prep)',lsGEtc:'Other',lsJee:'JEE past papers (India)',lsKexam:'Korean CSAT · mock exam past papers',lsAllBooks:'All textbooks',lsContest:'Contest',lsAllContests:'All contests',lsAll:'All',lsAllSrc:'All sources',lsGoal:'My goal',lsAnyR:'Any rating',lsNear:'Near my rating',lsEasy:'Easiest first',lsHard:'Hardest first',lsHide:'Hide solved',keepTitle:'Past papers to keep for later',keepIntro:'Switch off a contest whose papers you want to sit as a mock before the real one. Its problems then stay out of today’s set and this list; pick the contest under the source to see them any time.',keepOn:'on',keepOff:'off (kept back)',lsCount:'{n} problems',lsSolved:'Solved',lsMore:'Show more ({n} left)',ls_src:'Source',ls_c:'Contest',ls_bk:'Textbook',ls_lv:'Rating',ls_sort:'Sort',lsIntro:'Problems to pick and solve at your own rating: HaslaLab problems, Korean exam calculation problems, olympiad papers and problem sets shared in the Workshop, with their rating and tier. Today’s picks and review are chosen for you by HaslaLab.',lsMine:'My rating',lsFit:'Problems at my rating ({lo}–{hi})',lsFitShort:'My range ({lo}–{hi})',lsWs:'Workshop',lsTier:'Tier',lsProb:'Problem',lsArea:'Field',lsState:'Status',lsTried:'Tried',lsPrev:'Prev',lsNext:'Next',lsPages:'Pages',lsEmpty:'No problems match. Try another rating range or field.',lsProblems:'{n} problems',lsBy:'by {a}',lsSolvedBy:'solved by {n}',tier_b:'Bronze',tier_s:'Silver',tier_g:'Gold',tier_p:'Platinum',tier_d:'Diamond',tier_r:'Ruby',cxTitle:'CLASS',cxIntro:'Twenty essential problems for each tier, spread over the fields and the sources (HaslaLab problems, Korean exams, olympiad papers, textbooks). Solve them all to earn the CLASS badge.',cxName:'CLASS {n}',cxStart:'Start',cxContinue:'Continue',cxAgain:'Solve again',cxDone:'Complete',cxSolved:'{x}/{n} solved',cxEarned:'Classes completed',todayTitle:'Today’s problems',whyReview:'review',whyWeak:'weak unit',whyStretch:'stretch',whyNew:'new unit',focus:'focus',startToday:'Start',mySkills:'Your units',mastery:'Mastery',masteryFew:'A rough guess until you answer more problems here',unit:'Unit',accuracy:'Correct',noSkills:'A unit gets a rating once you solve problems in it. The more you solve, the better the picks fit.',syncFailed:'Not saved · retrying',loginToSave:'Log in to keep your progress on your account →',tabBank:'Books & university',tabContest:'Competition problems',tabMock:'Mock exams',
      bankPick:'Pick a field and a difficulty to work through textbook and university course problems one at a time. Check the solution and mark yourself.',stars:'Difficulty',rating:'Rating',showSol:'Show solution',noSol:'No solution yet. Ask in the community Q&A gallery, or ask the AI.',
      solvedIt:'I solved it',missedIt:'I missed it',original:'Original',translated:'Translation',noKo:'',draft:'HaslaLab draft solution · not yet reviewed',refFig:'Reference figures',empty:'No more problems here. Try another difficulty or field.',
      contestPick:'Pick a competition to get its problems one at a time. Solve from the PDF, check the solution and mark yourself.',paper:'Problem',solution:'Solution',noContestSol:'This problem has no official solution.',solByUs:'Written by HaslaLab, not the official solution.',problems:'problems',another:'Another problem',figInPdf:'The figures are in the original PDF below.',transcribed:'The text is transcribed from the original paper; if they differ, the PDF is authoritative.',noteBank:'Each problem shows its source (textbook or university course). Translations and HaslaLab draft solutions are under review. Progress is kept on this device and, when you log in, on your account too.',noteContest:'Official problems and solutions of each competition; Korean versions are HaslaLab translations. Progress is kept on this device and, when you log in, on your account too.',
      vcTitle:'Virtual contest',vcIntro:'Sit one year’s papers in one go, against the real contest time.',vcYear:'Year',vcStart:'Start',vcConfirm:'{name}: {n} problems, {t} in all. The clock does not stop once it starts. Start now?',vcLeft:'Time left',vcEnd:'Finish',vcEndAsk:'Finish the virtual contest now?',vcOver:'Time is up',voteQ:'How hard was it?',voteEasy:'Easier',voteOk:'About right',voteHard:'Harder',voteLater:'Try again once your answer is saved',tabReview:'Review',tabFind:'Search',tabCustom:'Build a set',noteCustom:'Sets, the review queue and saved problems are kept on this device. Answers and unit ratings also go to your account when you log in.',
      customIntro:'Choose the source, topics, difficulty and number of problems yourself. Among the problems that match, ones you have not solved or seen lately come first.',cSource:'Source',cAll:'Everything',cCalc:'Korean school exams',cContest:'Competition problems',cTopics:'Topics',cAllTopics:'All',cPickUnits:'Pick single units',cDiff:'Difficulty (step)',cCount:'Problems',cFormat:'Answer by',cChoice:'Picking a choice',cTyped:'Typing it',cFormatNote:'Typing keeps only problems whose answer is a number or a formula.',cCompetition:'Competition',cAnyContest:'All competitions',cYears:'Years',cTimer:'Time each problem',cMatch:'Problems that match',cStartSet:'Start the set',cNoMatch:'Nothing matches. Widen the filters.',cContestNote:'Competition problems have no unit, so picking topics leaves them out. You check the solution and mark them yourself.',customName:'My set',weeklyName:"This week's set",
      reviewIntro:'Problems you missed, or got right only with hints, come back after 1, 3, 7 and 21 days. A right answer on review moves a problem to the next gap; a miss starts it again at 1 day.',dueToday:'Due today',inQueue:'In the queue',startReview:'Start review',noDue:'Nothing is due today.',nextDue:'Next review',dueCard:'Problems are due for review today',
      laterTitle:'Saved for later',later:'Save for later',laterOn:'Saved',noLater:'Nothing saved yet. Tap "Save for later" under a problem to keep it here.',startLater:'Solve saved problems',removeLater:'Remove',
      report:'Report',reportTitle:'What is wrong with this problem?',rWrongAnswer:'Wrong answer',rTypo:'Typo',rFigure:'Figure',rTranslation:'Translation',rOther:'Other',reportNote:'Details (optional)',reportSend:'Send report',reportCancel:'Close',reportSent:'Your mail app opens with the report filled in. If it does not, send it to:',myReports:'My reports',noReports:'No reports yet.',reportPick:'Pick what is wrong.',
      avgTime:'Average time',vsSuggested:'suggested',strike:'Cross out this choice',unstrike:'Bring this choice back',
      settings:'Progress backup',exportP:'Export progress',importP:'Import',resetP:'Reset',resetConfirm:'Clear all progress on this device? This cannot be undone. Progress saved on your account stays.',importDone:'Imported. For each problem the newer record was kept.',resetDone:'Progress on this device is cleared.',imp_not_json:'That is not a JSON file.',imp_not_backup:'That is not a HaslaLab progress file.',imp_version:'This page cannot read that file’s version.',imp_empty:'The file has no progress to import.',settingsNote:'Progress is kept on this device. Export it to a file to move it to another browser or restore it later. The review queue and saved problems are not stored on your account, so move them with a file.',
      giveUp:'I can’t solve this',dContinue:'Continue',dLevel:'Difficulty',dHintNone:'This problem has no hints',dHintCost:'{n} hint(s) · {p}% of this problem’s XP',dHintTomorrow:'It comes back once in tomorrow’s problems.',dSolStep:'First step of the solution',dChoicesHint:'Showing the choices',
      dGiveUpNote:'That’s fine. The next problems will be a little easier.',
      dSet:'Daily problem settings',dSetNote:'Problems are picked by the same rule every day within what you choose. Saved to your account, or on this device when you are not signed in.',dSetLevels:'Levels (one or more)',dSetSources:'Sources',dSetUnits:'Units (off: left out)',dSetFormats:'Problems by format',dMixNote:'Multiple choice: pick an option. Short answer: type a number or formula. Written: hand in your working as a photo or with the pen and AI marks it (sign-in needed).',dMixTotal:'{n} problems in all',dMixLine:'Multiple choice {mc} · Short answer {short} · Written {written}',dFmtTag_mc:'Multiple choice',dFmtTag_short:'Short answer',dFmtTag_written:'Written',dWrittenAsk:'Written: hand in your whole working as a photo or with the pen. AI marks it.',dL_mix:'problems by format',dSetDiff:'Difficulty',dSetReview:'Review share',dSetCount:'Daily goal (problems right)',dSetTime:'Time per problem',dSetLang:'Source language',
      dFmt_mc:'Multiple choice',dFmt_short:'Short answer (number or formula)',dFmt_written:'Written',dDiff_easy:'Easier',dDiff_mid:'Just right',dDiff_hard:'Challenge',dDiffNote:'Problems you are expected to get right about {p}% of the time.',dTimeOff:'No limit',dMin:'{n} min',dLang_any:'Any',dLang_mine:'Prefer originals in my language',
      dSetSave:'Save',dSetSaved:'Saved. Today’s problems were picked again.',dSetLocal:'Saved on this device.',dSetFail:'Could not save to your account; saved on this device.',dSetClose:'Close',dSetAll:'All',dSetNone:'None',
      dLoosened:'Too few problems matched, so some settings were loosened',dL_formats:'formats',dL_units:'units',dL_sources:'sources',dL_all:'all settings',dPred:'expected',dMoveOn:'Next',dTimeUp:'Your time is up. You can keep going.',dRateMove:'Rating',dGot:'scored',dSrc_calc:'Calculation problems from Korean exams',dSkipNote:'Skipped',dWait:'Pick an answer or get your working marked first',dUnrated:'Problems that are not marked do not count towards your rating',dUnratedWhy:'Check the solution and move on. Signed in with markings left, you can have your working marked.',dSolvedWithHints:'Solved with hints',
      wPhone:'With your phone',wMore:'Other ways',hoTitle:'Take the photo with your phone',hoStep1:'Scan the QR code with your phone’s camera.',hoStep2:'Photograph your working on the page that opens and send it. No sign-in needed.',hoStep3:'When the reading appears here, check it and get it marked.',hoLink:'If the QR does not work, open this address on your phone',hoWait:'Waiting for your phone…',hoGot:'{n} page(s) arrived from your phone. Check the reading below.',hoExpired:'The QR code has expired.',hoNew:'Get a new QR code',hoFail:'Could not make a QR code. Try again in a moment.',hoGraded:'The working sent with this QR has been marked.',
      phTitle:'Send a photo of your working',phIntro:'Photograph your working for the problem open on your computer and send it. The reading then shows on the computer.',phSend:'Send',phSent:'Sent. Check the reading on your computer and get it marked.',phBad:'This QR code has expired or is wrong. Get a new one on your computer.',phUsed:'No more sends with this QR code. Get a new one on your computer.',phAgain:'Send other photos instead',phProblem:'Problem',
      dHas:'You have unsent working for this problem',dHome:'You have unsent working',dPages:'pages',dPad:'pad',dResume:'Continue',dDrop:'Discard',dSaved:'Saved on this device as you go',
      wDraw:'Draw',wHow:'How to hand in your working',wRuleBtn:'How marks pass',wNeed:'Snap or draw your working to get it marked',wResend:'Fix and resubmit',
      wCriteria:'Score by criterion',wAnnN:'Note {n}',wOfficial:'Official marking scheme',wMarked:'Marked work',wMine:'My working',wNotes:'Marker’s notes',wCompare:'Compare with the model solution',wModel:'Model solution',wOverall:'Overall',wScoreSr:'{s} out of {m} points',wPageN:'page {n}',
      an_error:'Fix this',an_good:'Earned',an_note:'Note',c_full:'full marks',c_some:'part marks',c_none:'no marks',
      wSendRead:'Send my working',wReadTitle:'This is what we read. Fix anything misread, then mark it.',wReadNote:'Reading uses one of today’s markings; marking it uses no more. A reading can be marked for an hour.',wGradeBtn:'Mark it',wReread:'Read again',
      wConf:'Confidence',wLowConf:'Low confidence · check it yourself',wExpired:'This reading is over an hour old. Send your working again.',wChanged:'Too much was changed. You can fix misread symbols, but not add working that is not on the page.',wUsed:'This reading has already been marked. Send your working again.',wEmptyT:'The reading is empty.',
      apBtn:'Appeal',apNote:'What looks wrong, in one line (optional)',apSend:'Send',apCancel:'Cancel',apStatus_open:'Appeal · under review',apStatus_upheld:'Appeal · score kept',apStatus_changed:'Appeal · score changed',apExists:'You have already appealed this marking.',apFail:'Could not send. Try again in a moment.',
      apMine:'My appeals',apNone:'No appeals yet. Tap "Appeal" under a marking result and it shows here.',apLogin:'Log in to see your appeals and their results.',apReply:'Reply',
      skTitle:'Streak',skFreezeLeft:'1 free day left this week',skFreezeUsed:'This week’s free day is used',skFreezeNote:'Miss a day and the streak still holds, once a week. The free day comes back every Monday.',skPause:'Exam time · take a break',
      skPauseNote:'While on, the streak is held for up to 14 days. You can still practise.',skPausedUntil:'On a break until {d}',skPauseWait:'You can take the next break from {d}.',skNoHearts:'Mistakes cost nothing here. There are no hearts or energy limits.',skClose:'Close',
      icCovers:'What this unit covers',icFormula:'Key formula',icGuide:'Read the concept note',icSim:'Try the concept simulation',icStart:'Start problems',icSkip:'Skip',
      note:'Problems: Korea Institute for Curriculum and Evaluation and the Seoul, Gyeonggi and Incheon education offices (Korean only), shared within the permitted web and app use. Some unit labels are automatic and under review. Progress is kept on this device and, when you log in, on your account too.'}
  };
  /* Korean and English for now; tx() is where a further language would look up the English text */
  const LANGS=window.HL_I18N?.CODES||['ko','en'];
  const I18N=()=>window.HL_I18N||{};
  const state={lang:LANGS.includes(params.get('lang'))?params.get('lang'):'ko',index:null,shards:{},session:null};
  /* the problem on screen, for the AI chat on the page around this frame (ai-chat.js: 하슬라랩 서칭) */
  window.HL_PRACTICE_ITEM=()=>String(state.session?.current?.id||'');
  window.HL_PAGE_COPY=copy;   /* the strings, for the translation catalogue (tools/i18n) */
  const tx=en=>state.lang==='en'||state.lang==='ko'?en:(I18N().t?.(en,state.lang)??en);
  const tr=k=>copy[state.lang]?.[k]??tx(copy.en[k]);
  /* a language's name in the reader's language (Korean and English pages keep the names as written: 한국어, English, Magyar) */
  const langLabel=(code,own)=>{if(state.lang==='ko'||state.lang==='en')return own;try{return new Intl.DisplayNames([state.lang],{type:'language'}).of(code)||own;}catch(e){return own;}};
  /* the language a problem paper is printed in, read from its file name (…_EN.pdf, …_EST_2025_26.pdf, Estonian
     'ülesanded'): a paper whose name says nothing is called the original, never guessed to be English */
  const PAPER_LANG={EN:'en',ENG:'en',KO:'ko',KOR:'ko',HU:'hu',HUN:'hu',ET:'et',EST:'et',RU:'ru',RUS:'ru',DE:'de',FI:'fi',FIN:'fi',FR:'fr',ES:'es',ZH:'zh',CN:'zh',JA:'ja',JP:'ja',PL:'pl',UK:'uk',UA:'uk',LV:'lv',LT:'lt',CS:'cs',SK:'sk',RO:'ro',BG:'bg',TR:'tr',ID:'id',VI:'vi',PT:'pt',IT:'it',SV:'sv'};
  const PAPER_LANG_NAME={en:'English',ko:'한국어',hu:'Magyar',et:'Eesti',ru:'Русский',de:'Deutsch',fi:'Suomi',fr:'Français',es:'Español',zh:'中文',ja:'日本語',pl:'Polski',uk:'Українська',lv:'Latviešu',lt:'Lietuvių',cs:'Čeština',sk:'Slovenčina',ro:'Română',bg:'Български',tr:'Türkçe',id:'Bahasa Indonesia',vi:'Tiếng Việt',pt:'Português',it:'Italiano',sv:'Svenska'};
  function paperLangOf(u){
    let f=String(u||'').split('#')[0].split('?')[0].split('/').pop()||'';try{f=decodeURIComponent(f);}catch(e){}
    if(/ülesanded|küsimused|lahendused/i.test(f))return 'et';
    const m=f.replace(/\.pdf$/i,'').split(/[_\-\s.]+/).reverse().find(t=>PAPER_LANG[t]&&t===t.toUpperCase());
    return m?PAPER_LANG[m]:'';
  }
  const paperLangLabel=u=>{const c=paperLangOf(u);return c?langLabel(c,PAPER_LANG_NAME[c]||c.toUpperCase()):(state.lang==='ko'?'원문':'Original');};
  const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const store={
    read(){try{return JSON.parse(localStorage.getItem('hlPractice')||'{}')||{};}catch(e){return {};}},
    write(v){try{localStorage.setItem('hlPractice',JSON.stringify(v));}catch(e){}}
  };
  const H=window.HL_PRACTICE_TOOLS;
  /* review, later and recent stay on this device: the account's state (community/src/practice-progress.js) keeps
     only the fields it knows, so they travel in the exported file instead */
  const fill=v=>{v.solved||={};v.level||={};v.xp||=0;v.days||=[];v.skills||={};v.queue||=[];v.wrong||={};v.bank||={done:{},stars:{}};v.bank.band||={};v.contest||={done:{}};v.review||={};v.later||={};v.recent||={};v.graded||={};v.gradedHist||={};v.streakCfg||={pauses:[]};v.intro||={};v.appeals||={};v.dailyR||={};
    /* a level row made at an old start with no answers yet moves to the current start (practice-tools.js LEVEL_START) */
    for(const [lv,d] of Object.entries(v.dailyR))if(H.LEVEL_STEPS[lv]&&d&&!(d.n|0)&&H.dailyStartsOld(lv).includes(d.r))d.r=H.dailyStart(lv);
    return v;};
  let saved=fill(store.read());
  const save=()=>store.write(saved);
  /* the five levels (2026-12): a level saved under the old four moves once (practice-tools.js migrateLevel) */
  if(saved.lvVer!==2){const c=(()=>{try{return localStorage.getItem('hlCountry')||'';}catch(e){return '';}})(),m=k=>window.HL_PRACTICE_TOOLS.migrateLevel(k,c);
    if(/^L[1-4]$/.test(saved.studyLevel||''))saved.studyLevel=m(saved.studyLevel);
    if(Array.isArray(saved.dailyPrefs?.levels))saved.dailyPrefs.levels=[...new Set(saved.dailyPrefs.levels.map(m))];
    try{const w=localStorage.getItem('hlStudyLevel');if(/^L[1-4]$/.test(w||'')&&localStorage.getItem('hlStudyLevelV')!=='2'){localStorage.setItem('hlStudyLevel',m(w));localStorage.setItem('hlStudyLevelV','2');}}catch(e){}
    saved.lvVer=2;save();}

  /* ── progress on the account (community/src/practice-progress.js): the same Elo-style rating per unit is kept
     here so guests see it too; signed-in members' attempts go to the server in batches and their state merges
     with every other device ── */
  const START=1300,stepRating=st=>1000+100*st,ratingStep=r=>Math.max(1,Math.min(10,Math.round((r-1000)/100)));
  function updateRating(r,step,result){
    if(result==='skip')return r;
    const won=result==='right'||result==='solved'?1:0,expected=1/(1+10**((stepRating(step)-r)/400)),k=result==='right'||result==='wrong'?32:16;
    return Math.round((r+k*(won-expected))*10)/10;
  }
  const API=(()=>{let o='';try{o=localStorage.getItem('hlCmApi')||'';}catch(e){}return(/^https:\/\/[a-z0-9-]+\.haslalab\.workers\.dev\/?$/.test(o)?o:'https://haslalab-community-edge.haslalab.workers.dev').replace(/\/+$/,'');})();
  const token=()=>{try{const v=localStorage.getItem('hlCmTok')||'';return /^[A-Za-z0-9_-]{20,4096}$/.test(v)?v:'';}catch(e){return '';}};
  function record(item_id,mode,unit,step,result,extra){
    const at=Math.floor(Date.now()/1000),s=state.session;
    /* a daily problem's answer carries its context, study level and hints, and moves the daily difficulty (once a day per
       problem, as the server does; the server's value replaces this one for members) */
    if(!extra&&isDaily(s)&&s.current?.id===item_id)extra={ctx:'daily',level:s.current.lv||s.lv,hints:s.hints|0};
    /* a daily problem's step is its prior on the rating scale (a competition problem's place moves it): the server fixes
       the problem's starting difficulty from it */
    const cur=isDaily(s)&&s.current?.id===item_id?s.current:null;
    if(extra?.ctx==='daily'&&cur)step=Math.round(H.itemPriorStep(cur)*100)/100;
    /* one rating move per checked daily answer (practice-tools.js levelMove, the server's practice-rating.js): S from the
       result, against the problem's rating. A self-mark moves nothing anywhere; an answer bound to a grading moved
       nothing here: the grading did, on the server (applyGrade shows it) */
    let unitDone=false;const selfMark=H.selfMarked({result,mode,ctx:extra?.ctx,graded:extra?.graded});
    if(extra?.ctx==='daily'&&H.outcomeOf(result)&&!extra.graded){
      const d=today();if(saved.dailyDay?.d!==d)saved.dailyDay={d,ids:[]};
      if(!saved.dailyDay.ids.includes(item_id)){saved.dailyDay.ids.push(item_id);
        /* the field's rating moves; the level's is the fields' mean (practice-tools.js dailyApplyArea, the server the same) */
        const o=H.outcomeOf(result),rItem=Number.isFinite(cur?.r)?cur.r:H.priorOf(step),mv=H.dailyApplyArea(saved.dailyR,extra.level,rAreaOf(unit),rItem,o.s,o.source,extra.hints,at);
        state.lastMove={id:item_id,delta:mv.key?H.listDelta(mv.areaBefore,mv.areaAfter):H.listDelta(mv.before,mv.after),source:o.source};
        const k=saved.skills[unit]||{unit,rating:START,n:0,right_n:0,last_at:at};k.rating=H.unitMove({rating:k.rating,rItem,s:o.s,source:o.source,hints:extra.hints});k.n++;if(o.s>=0.7)k.right_n++;k.last_at=at;saved.skills[unit]=k;unitDone=true;}
    }
    if(extra?.graded||unitDone||selfMark){}
    else if(result==='place'){const k=saved.skills[unit];if(!k||!k.n)saved.skills[unit]={unit,rating:stepRating(step),n:0,right_n:0,last_at:at};}
    else if(result!=='skip'&&result!=='hint'){const k=saved.skills[unit]||{unit,rating:START,n:0,right_n:0,last_at:at};k.rating=updateRating(k.rating,step,result);k.n++;if(result==='right'||result==='solved')k.right_n++;k.last_at=at;saved.skills[unit]=k;}
    /* the daily goal counts problems got right (or marked solved), each once a day, as the server's league does */
    if(result==='right'||result==='solved'){const d=today();if(saved.goalDay?.d!==d||!Array.isArray(saved.goalDay.ids))saved.goalDay={d,n:saved.goalDay?.d===d?saved.goalDay.n|0:0,ids:[]};
      if(!saved.goalDay.ids.includes(item_id)){const before=goalNow();saved.goalDay.ids.push(item_id);saved.goalDay.n++;goalCrossed(before);}}
    /* how long the problem was open (practice-obs.js learns past-paper and textbook times from first solves) */
    const sec=state.pace?.id===item_id&&!['hint','place'].includes(result)?Math.min(86400,Math.max(0,Math.round((Date.now()-state.pace.t0)/1000))):null;
    saved.queue.push({item_id,mode,unit,step,result,at,...(sec!=null?{sec}:{}),...(extra?.hints?{hints:Math.min(5,extra.hints)}:{}),...(extra?.ctx?{ctx:extra.ctx,level:extra.level}:{}),...(extra?.graded?{graded:extra.graded}:{})});if(saved.queue.length>500)saved.queue=saved.queue.slice(-500);
    save();if(result==='hint')sync();else scheduleSync();
  }
  /* the merge rule lives in practice-tools.js (accountMerge), where the tests check a first sign-in carries a guest's progress over */
  const mergeState=H.accountMerge;
  const stateOf=()=>({resetSeen:saved.resetSeen|0,profile:saved.profile,xp:saved.xp,days:saved.days,level:saved.level,solved:saved.solved,wrong:saved.wrong,bank:saved.bank,contest:saved.contest,diagProg:saved.diagProg});
  async function api(path,method='GET',body){
    const r=await fetch(API+path,{method,headers:{Authorization:'Bearer '+token(),...(body?{'content-type':'application/json'}:{})},body:body?JSON.stringify(body):undefined});
    if(!r.ok)throw new Error('api '+r.status);return r.json();
  }
  let syncTimer=0,syncing=false;state.sync=token()?'pending':'local';
  function scheduleSync(){clearTimeout(syncTimer);syncTimer=setTimeout(sync,1500);}
  async function sync(){
    if(!token()){state.sync='local';paintStats();return;}
    if(syncing){scheduleSync();return;}syncing=true;
    try{
      /* a server not yet updated knows only the first three modes: the rest wait in the queue until it is */
      const sendable=a=>!state.serverOld||(['exam','bank','contest'].includes(a.mode)&&!['place','hint','giveup'].includes(a.result));
      for(let batch;(batch=saved.queue.filter(sendable).slice(0,50)).length;){
        let r;try{r=await api('/api/practice/attempts','POST',{attempts:batch});}
        catch(e){if(!state.serverOld&&/api 400/.test(e.message)){state.serverOld=true;continue;}throw e;}
        if(r.league_today){state.today={...(state.today||{}),...r.league_today};state.todayAt=today();}
        if(r.goal_bonus>0){state.today={...(state.today||{}),earned:true,earned_xp:r.goal_bonus};goalMoment(r.goal_bonus);}
        if(r.daily)dailyMerge(r.daily,true);
        for(const e of r.events||[])if(state.lastMove?.id===e.item_id&&e.level)state.lastMove={...state.lastMove,delta:Number.isFinite(e.before)&&Number.isFinite(e.after)?H.listDelta(e.before,e.after):Math.round(e.delta)};
        const sent=new Set(batch);saved.queue=saved.queue.filter(a=>!sent.has(a));saved.skills=state.serverOld?H.skillsMerge(saved.skills,r.skills):{...saved.skills,...Object.fromEntries((r.skills||[]).map(k=>[k.unit,k]))};save();
      }
      const r=await api('/api/practice/state','POST',{state:stateOf()});if(resetIfAsked(r.state)){syncing=false;paintStats();return;}Object.assign(saved,mergeState(stateOf(),r.state));save();state.sync='saved';
    }catch(e){state.sync='error';setTimeout(scheduleSync,30000);}
    syncing=false;paintStats();
  }
  /* the account's progress was reset (by an admin, on request): this device drops its own copy of the progress, keeping
     the settings (level, goal, country), so it is not merged back */
  function resetIfAsked(st){
    const R=Number(st?.resetAt)||0;if(R<=(saved.resetSeen|0))return false;
    for(const k of ['xp','days','level','solved','wrong','skills','bank','contest','review','later','recent','goalDay','diagAt','diagProg','diagExp','graded','gradedHist','dailyR','queue'])delete saved[k];
    fill(saved);saved.resetSeen=R;save();return true;
  }
  /* on opening: the account's state and ratings join this device's, then anything queued here is sent */
  async function pull(){
    if(!token())return;
    try{const r=await api('/api/practice/state');resetIfAsked(r.state);Object.assign(saved,mergeState(stateOf(),r.state));saved.skills=H.skillsMerge(saved.skills,r.skills);if(r.daily)dailyMerge(r.daily,false);save();state.sync='saved';
      /* the placement card on screen learns what the account holds (progress from another day or device) */
      if(state.mode==='today'&&!state.session&&$('diagGo'))todayHome();}catch(e){state.sync='error';}
    paintStats();scheduleSync();
  }
  /* the server's daily difficulty (practice-progress.js, worked out from the recorded answers) replaces this browser's; on
     opening, a level with more answers here than on the account (some still waiting to be sent) keeps this one */
  function dailyMerge(server,sent){
    for(const [lv,d] of Object.entries(server||{})){if(!dailyKeyOk(lv)||!Number.isFinite(d?.rating))continue;
      const cur=saved.dailyR[lv];if(!sent&&cur&&(cur.n|0)>(d.n|0))continue;
      saved.dailyR[lv]={r:d.rating,n:d.n|0,dir:d.dir|0,at:d.updated_at|0};}
  }
  const dailyKeyOk=k=>H.DAILY_KEY.test(k)&&!!H.LEVEL_STEPS[k.split('.')[0]];
  /* the learner's daily rating in a problem's field (the level's when the field has none yet) */
  const fieldR=(lv,item)=>H.dailyFieldR(saved.dailyR,lv,item?rAreaOf(item.u):null);
  /* placed at this level: the placement test gave its fields ratings, or daily answers already moved it */
  const placedAt=lv=>Object.keys(saved.dailyR||{}).some(k=>k.startsWith(lv+'.'))||(saved.dailyR?.[lv]?.n|0)>0;
  const isDaily=s=>!!s&&s.daily===true&&!s.diag;
  /* the level of the problem on screen (today's set can draw from several levels), else the study level */
  const curLv=()=>{const s=state.session;return isDaily(s)&&/^L[1-5]$/.test(s.current?.lv||'')?s.current.lv:isDaily(s)&&s.lv?s.lv:studyLevel();};
  const dailyNow=()=>saved.dailyR[curLv()]||{r:H.dailyStart(curLv()),n:0,dir:0,at:0};
  /* how the last answer moved the rating, shown after it: "+4.8" */
  const moveText=()=>{const m=state.lastMove,s=state.session;if(!m||!isDaily(s)||s.current?.id!==m.id||!Number.isFinite(m.delta))return '';
    return ' '+(m.delta>0?'+':m.delta<0?'−':'±')+Math.abs(m.delta);};
  /* the daily difficulty as words and a rating; the English words (easy, medium …) are looked up for the other languages */
  const dLabelText=(d,lv)=>{const x=H.dailyLabel(d,lv,state.lang==='ko'?'ko':'en');return state.lang==='ko'||state.lang==='en'?x.text:tx(x.word)+' '+x.rating+(x.arrow?' '+x.arrow:'');};
  const dailyText=()=>`${tr('dLevel')}: ${dLabelText(saved.dailyR[curLv()],curLv())}${moveText()}`;
  /* the problem relative to the learner: its predicted chance from the level's rating (pulled towards the unit's) and the
     problem's own rating */
  function probOf(item){
    if(!item)return null;const lv=/^L[1-5]$/.test(item.lv||'')?item.lv:curLv(),r=Number.isFinite(item.r)?item.r:itemRating(item);
    const rL=fieldR(lv,item);return H.expectedP(H.effRating(rL,saved.skills[item.u]),r);
  }
  function dailyChip(item){
    const p=probOf(item);if(p==null)return '';const L=H.probLabel(p,state.lang==='ko'?'ko':'en');
    /* the problem's own rating, on the same scale as the learner's (as Elo sites show it), then the predicted chance */
    const r=H.shownRating(Number.isFinite(item.r)?item.r:itemRating(item)),ko=state.lang==='ko';
    return `<span class="lvl dprob d-${L.band}" id="dprob" title="${esc(ko?`문제 레이팅 ${r} · ${tr('dPred')} ${L.pct}%`:`${tx('Problem rating')} ${r} · ${tr('dPred')} ${L.pct}%`)}">${esc(tx(L.word))} <b class="dprob-r">${r}</b> · ${esc(tr('dPred'))} ${L.pct}%</span>`;
  }
  /* a new learner (or a new level) starts at medium */
  function dailyEnsure(level){if(!saved.dailyR[level]){saved.dailyR[level]={r:H.dailyStart(level),n:0,dir:0,at:Math.floor(Date.now()/1000)};}}
  /* a short line at the bottom of the screen as the page moves on (skip, "I can't solve this") */
  function flash(text){
    document.querySelector('.flash')?.remove();const el=document.createElement('div');el.className='flash';el.setAttribute('role','status');el.textContent=text;
    document.body.append(el);setTimeout(()=>el.classList.add('out'),1400);setTimeout(()=>el.remove(),1900);
  }
  /* signing in on another tab (or the site around this frame) sets the token: this browser's progress joins the account then */
  addEventListener('storage',e=>{if(e.key==='hlCmTok'){state.sync=token()?'pending':'local';if(token())pull();else paintStats();}});
  const today=()=>new Date().toLocaleDateString('sv');   /* YYYY-MM-DD in local time */
  /* today not yet studied keeps the streak; a missed day uses the week's free day; a pause holds it (practice-tools.js) */
  const streakNow=()=>H.streakInfo(saved.days,saved.streakCfg,today());
  const streak=()=>streakNow().n;
  /* the frame's height for the page around it (index.html): after each paint, and again shortly after in case the
     browser holds back animation frames (an iframe partly out of view); the same height is not sent twice */
  let sentHeight=0,heightTimer=0;
  function sendHeight(){clearTimeout(heightTimer);heightTimer=0;const main=document.querySelector('main');if(!main)return;
    const h=Math.ceil(main.getBoundingClientRect().bottom+scrollY+12);if(h===sentHeight)return;sentHeight=h;
    window.parent.postMessage({type:'hl-practice-height',height:h},location.origin);}
  function reportHeight(){if(!embedded)return;requestAnimationFrame(sendHeight);if(!heightTimer)heightTimer=setTimeout(sendHeight,300);}
  function tellUnit(unit){if(embedded&&!document.documentElement.classList.contains('play'))window.parent.postMessage({type:'hl-practice-unit',unit:unit||''},location.origin);}
  function math(latex,display){try{return window.katex?katex.renderToString(latex,{displayMode:!!display,throwOnError:false,strict:false}):esc(latex);}catch(e){return esc(latex);}}
  function blocks(list){
    return list.map(b=>{
      if(b.p)return '<p>'+b.p.map(s=>s.m!==undefined?math(s.m):esc(s.t||'')).join('')+'</p>';
      if(b.mb!==undefined)return '<div class="mb">'+math(b.mb,true)+'</div>';
      if(b.f)return `<figure><img src="practice/fig/${encodeURIComponent(b.f)}" width="${b.w}" height="${b.h}" alt="${esc(b.alt||'')}" loading="lazy"></figure>`;
      return '';
    }).join('');
  }
  const unitPlace=u=>u.startsWith('contest/')?nameOf(state.contests?.find(c=>'contest/'+c.key===u)?.name)||u.slice(8):unitName(u);
  const itemPlace=i=>i.kind==='bank'?i.src+(i.num?' · '+i.num:''):i.kind==='paper'?`${contestLabel(i.c)} ${i.year} · ${i.code}`:i.kind==='contest'?unitPlace(i.u)+(i.year?' '+i.year:''):unitName(i.u);
  const unitName=key=>{if(/\/\*$/.test(key)){const a=P.AREAS.find(x=>x.key===key.slice(0,-2));if(a)return areaName(a);if(P.RATING_AREAS?.some(x=>x.key===key.slice(0,-2)))return rAreaName(key.slice(0,-2));}const e=P.SUBTOPICS.get(key);return e?(state.lang==='ko'?e.sub.name.ko:tx(e.sub.name.en)):key;};
  const areaName=a=>state.lang==='ko'?a.name.ko:tx(a.name.en);
  /* the rating areas (learn-path.js): how the rated list and the ratings are grouped */
  const rAreaOf=u=>P.ratingAreaOf?P.ratingAreaOf(u):String(u).split('/')[0];
  const rAreaName=k=>{const a=P.RATING_AREAS?.find(x=>x.key===k);return a?areaName(a):k;};
  function paintStats(){
    const solvedCount=Object.keys(saved.solved).length;
    const badge=state.sync==='saved'?`<span class="stat sync ok">☁ ${tr('synced')}</span>`:state.sync==='error'?`<span class="stat sync">⚠ ${tr('syncFailed')}</span>`:state.sync==='local'?`<a class="stat sync" href="/#/login" target="_top">${tr('loginToSave')}</a>`:'';
    const tier=tierOf(saved.xp),sk=streakNow();
    $('stats').innerHTML=`<span class="stat tier t-${tier[1].toLowerCase()}" title="${tr('tier')}"><b>◆</b>Lv.${TIERS.indexOf(tier)+1}</span><button type="button" class="stat fire${sk.pause?' paused':''}" id="streakBtn" aria-expanded="${!!state.streakOpen}" aria-controls="streakPanel"><b>🔥 ${sk.n}</b>${tr('streak')}<small class="sksub">${sk.pause?esc(tr('skPausedUntil').replace('{d}',shortDay(sk.pause.to))):tr(sk.freezeLeft?'skFreezeLeft':'skFreezeUsed')}</small></button><span class="stat"><b>${saved.xp}</b>${tr('xp')}</span>${goalStat()}<span class="stat"><b>${solvedCount}</b>${tr('solved')}</span>${cxStat()}${badge}`;
    $('stats').insertAdjacentHTML('beforeend',state.streakOpen?streakPanel(sk):'');
    $('streakBtn').onclick=()=>{state.streakOpen=!state.streakOpen;paintStats();reportHeight();};
    $('goalBtn').onclick=()=>{state.goalOpen=!state.goalOpen;paintStats();paintGoalPanel();reportHeight();};
    if($('skPause'))$('skPause').onchange=e=>{
      const next=e.target.checked?H.pauseStart(saved.streakCfg,today()):H.pauseStop(saved.streakCfg,today());
      if(next){saved.streakCfg=next;save();}paintStats();reportHeight();
    };
    if($('skClose'))$('skClose').onclick=()=>{state.streakOpen=false;paintStats();reportHeight();};
  }
  /* the CLASS badges earned (practice/class-sets.json, drawn by cxBadge below), small, after the solved count; the
     sets are fetched once, then the stats are drawn again */
  function cxStat(){
    if(!state.cxSets){if(!state.cxLoading)state.cxLoading=loadClassSets().then(()=>{if(state.cxSets?.classes?.length)paintStats();}).catch(()=>{});return '';}
    const won=H.classesEarned(state.cxSets,saved.solved,saved.contest?.done);if(!won.length)return '';
    const label=tr('cxEarned')+': '+won.map(n=>tr('cxName').replace('{n}',n)).join(', ');
    return `<span class="stat cxstat" title="${esc(label)}" aria-label="${esc(label)}">${won.map(n=>cxBadge(state.cxSets.classes.find(c=>c.n===n),18)).join('')}</span>`;
  }
  const shortDay=d=>{const [,m,dd]=d.split('-').map(Number);return state.lang==='ko'?`${m}월 ${dd}일`:new Date(Date.UTC(2000,m-1,dd)).toLocaleDateString('en',{month:'short',day:'numeric',timeZone:'UTC'});};
  /* the streak's two safety nets, said plainly next to it */
  function streakPanel(sk){
    const last=(saved.streakCfg?.pauses||[]).slice(-1)[0],waitTo=last?H.addDays(last.to,H.PAUSE_GAP+1):'';
    return `<section class="skpanel" id="streakPanel"><div class="skrow"><b>${tr('skTitle')} ${sk.n}</b><button type="button" class="mini quiet" id="skClose">${tr('skClose')}</button></div>
      <p><span class="tag${sk.freezeLeft?' ok':''}">${tr(sk.freezeLeft?'skFreezeLeft':'skFreezeUsed')}</span> ${tr('skFreezeNote')}</p>
      <label class="switch"><input type="checkbox" id="skPause"${sk.pause?' checked':''}${sk.pause||sk.canPause?'':' disabled'}><span>${tr('skPause')}</span></label>
      <p class="src">${sk.pause?esc(tr('skPausedUntil').replace('{d}',shortDay(sk.pause.to)))+' · ':''}${tr('skPauseNote')}${!sk.pause&&!sk.canPause&&waitTo?' '+esc(tr('skPauseWait').replace('{d}',shortDay(waitTo))):''}</p>
      <p class="src">${tr('skNoHearts')}</p></section>`;
  }
  /* ── the daily goal: a ring on the goal stat; tapping it opens a small panel with the stepper (learner-form.js) and
     Save. Members save to the account (PUT /api/me/learner), guests on this device. When the day's counted problems
     reach it, the member gets a one-time bonus from the server (league.js goalBonus) and the page shows it. ── */
  const LF=()=>window.HL_LEARNER_FORM;
  const goalLocal=()=>saved.goalDay?.d===today()?saved.goalDay.n|0:0;
  const serverToday=()=>token()&&state.today&&state.todayAt===today()?state.today:null;
  function goalNow(){
    const srv=serverToday(),g=srv?.goal||dailyGoal()||LF()?.DEFAULT_GOAL||10;
    const n=Math.max(goalLocal(),srv?.counted||0);
    return {n,g,met:n>=g,earned:!!srv?.earned,bonus:srv?(srv.earned?srv.earned_xp||srv.bonus_xp:srv.bonus_xp):LF()?LF().goalBonus(g):0,next:srv?.next_goal||0};
  }
  function goalRing(n,g){
    const r=8,c=2*Math.PI*r,f=Math.max(0,Math.min(1,g?n/g:0));
    return `<svg class="goalring" viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><circle cx="10" cy="10" r="${r}"/><circle class="on" cx="10" cy="10" r="${r}" stroke-dasharray="${(c*f).toFixed(2)} ${c.toFixed(2)}" transform="rotate(-90 10 10)"/></svg>`;
  }
  function goalStat(){
    const G=goalNow();
    return `<button type="button" class="stat goal${G.met?' met':''}" id="goalBtn" aria-expanded="${!!state.goalOpen}" aria-controls="goalPanel" title="${esc(tr('goalOpen'))}">${goalRing(G.n,G.g)}<b>${Math.min(G.n,G.g)}/${G.g}</b>${tr('dailyGoal')}<small class="sksub">${G.met?esc(tr('goalMet'))+(G.earned?' +'+G.bonus+' XP':''):esc(tr('goalLeft').replace('{n}',G.g-G.n))+' · +'+G.bonus+' XP'}</small></button>`;
  }
  /* the panel lives outside #stats, so repainting the stats never resets a value being chosen */
  function paintGoalPanel(){
    let box=$('goalBox');if(!box){box=document.createElement('div');box.id='goalBox';$('stats').after(box);}
    const lf=LF();if(!state.goalOpen||!lf){box.innerHTML='';return;}
    lf.addStyle(document);
    const member=!!token(),needCountry=member&&state.learnerDone&&!state.learner,G=goalNow(),cur=dailyGoal()||lf.DEFAULT_GOAL;
    box.innerHTML=`<section class="skpanel goalpanel" id="goalPanel" aria-labelledby="goalPanelH"><div class="skrow"><b id="goalPanelH">${tr('goalToday')} ${Math.min(G.n,G.g)}/${G.g} <small class="src">${G.met?esc(tr('goalMet')):'+'+G.bonus+' XP'}</small></b><button type="button" class="mini quiet" id="goalClose">${tr('skClose')}</button></div>
      <form id="goalForm">${needCountry?lf.fieldsHtml(state.lang,{daily_goal:cur}):lf.goalHtml(state.lang,cur)}<div class="actions start"><button type="submit" class="primary">${tr('goalSave')}</button><span class="src" id="goalMsg" role="status"></span></div></form>
      <p class="src">${tr(member?'goalMember':'goalGuest')}${G.next?' · '+esc(tr('goalTomorrow').replace('{n}',G.next)):''}</p></section>`;
    const f=$('goalForm'),read=needCountry?lf.wire(f,state.lang):lf.wireGoal(f,state.lang),msg=$('goalMsg');
    $('goalClose').onclick=()=>{state.goalOpen=false;paintStats();paintGoalPanel();reportHeight();};
    f.onsubmit=async e=>{e.preventDefault();const v=read(),g=needCountry?v?.daily_goal:v;if(!g){msg.textContent=tr('lfPick');return;}
      const btn=f.querySelector('button[type=submit]');btn.disabled=true;msg.textContent='';
      try{
        if(member){const r=await api('/api/me/learner','PUT',needCountry?v:{country:state.learner.country,daily_goal:g});state.learner=r&&r.country?r:state.learner;state.learnerMissing=false;loadToday();}
        else{saved.dailyGoal=g;if(saved.profile)saved.profile.daily=g;save();}
        msg.textContent=tr('goalSaved');paintStats();
      }catch(er){msg.textContent=tr('goalFailed');}
      btn.disabled=false;reportHeight();};
  }
  /* the goal reached: a short moment (inside the site, the page around this frame shows it where the learner looks) */
  function goalMoment(xp){haneul('cheer');
    const guest=!token(),G=goalNow(),line=guest?tr('goalMetGuest').replace('{n}',G.bonus):'';
    if(embedded){window.parent.postMessage({type:'hl-practice-goal',xp:xp|0,goal:G.g,guest,line},location.origin);return;}
    document.querySelector('.goalmoment')?.remove();
    const el=document.createElement('div');el.className='goalmoment';el.setAttribute('role','status');
    el.innerHTML=`${goalRing(1,1)}<b>${tr('goalMet')}${xp?` +${xp} XP`:''}</b>${line?`<small>${esc(line)}</small>`:''}`;
    document.body.append(el);setTimeout(()=>el.classList.add('out'),3600);setTimeout(()=>el.remove(),4200);
  }
  /* a guest's goal is local; a member's bonus is the server's (sync() shows it when the server pays it) */
  function goalCrossed(before){
    const after=goalNow();if(before.met||!after.met)return;
    if(!token()&&!saved.goalDay.met){saved.goalDay.met=true;goalMoment(0);}
  }
  async function loadToday(){
    if(!token())return;
    try{const r=await api('/api/league/me');if(r?.today){state.today=r.today;state.todayAt=today();paintStats();}}catch(e){}
  }
  async function loadIndex(){
    if(!state.index){const r=await fetch('practice/index.json',{cache:'no-cache'});if(!r.ok)throw new Error('index');state.index=await r.json();}
    return state.index;
  }
  async function loadArea(area){
    if(!state.shards[area]){const r=await fetch('practice/data/'+encodeURIComponent(area)+'.json');if(!r.ok)throw new Error('shard');state.shards[area]=(await r.json()).items;}
    return state.shards[area];
  }
  function failed(retry){$('app').innerHTML=`<p>${tr('failed')}</p><button type="button" id="retry">${tr('retry')}</button>`;$('retry').onclick=retry;reportHeight();}

  /* ── unit list ── */
  async function home(){
    state.mode='exam';paintTabs();if(params.get('space')==='classes'){document.body.classList.add('space-classes');const tb=$('tabbar');if(tb)tb.hidden=true;}
    state.session=null;tellUnit('');paintStats();
    $('app').innerHTML=`<p>${tr('loading')}</p>`;
    let index,tracked;try{[index,tracked]=await Promise.all([loadIndex(),allTrackItems()]);}catch(e){failed(home);return;}
    /* a unit's problems: the Korean exams' calculation problems and the exam tracks' problems together */
    const counts={};for(const [u,c] of Object.entries(index.counts))counts[u]={...c};
    for(const i of tracked){const c=counts[i.u]||={};c[i.s]=(c[i.s]||0)+1;}
    const solvedIn=unit=>Object.entries(saved.solved).filter(([,u])=>u===unit).length;
    $('app').innerHTML=`<p class="pick">${tr('pick')}</p><div class="areas">${P.AREAS.map(area=>{
      const units=area.subtopics.map(sub=>{const key=area.key+'/'+sub.key,c=counts[key];return{key,sub,total:c?Object.values(c).reduce((a,b)=>a+b,0):0,steps:c?Object.keys(c).map(Number):[]};}).filter(u=>u.total);
      if(!units.length)return '';
      return `<section class="area"><h2>${esc(areaName(area))}</h2>${units.map(u=>{
        const done=solvedIn(u.key),lvl=saved.level[u.key]||Math.min(...u.steps);
        return `<button type="button" class="unit" data-unit="${u.key}"><span class="name">${esc(unitName(u.key))}<small>${tr('step')} ${lvl} · ${done}/${u.total} ${tr('progress')}</small></span><span class="bar"><i style="width:${Math.round(100*done/u.total)}%"></i></span></button>`;}).join('')}</section>`;
    }).join('')}</div>`;
    $('app').querySelectorAll('[data-unit]').forEach(b=>b.addEventListener('click',()=>start(b.dataset.unit)));
    reportHeight();
  }

  /* ── a session ── */
  async function start(unit){
    $('app').innerHTML=`<p>${tr('loading')}</p>`;
    let items;
    try{const [kr,tracked]=await Promise.all([loadArea(unit.split('/')[0]).catch(()=>[]),allTrackItems()]);items=[...kr,...tracked].filter(i=>i.u===unit);}catch(e){failed(()=>start(unit));return;}
    if(!items.length){home();return;}
    const steps=[...new Set(items.map(i=>i.s))].sort((a,b)=>a-b);
    const level=saved.level[unit]&&steps.includes(saved.level[unit])?saved.level[unit]:steps[0];
    state.session={unit,items,steps,level,n:0,right:0,run:0,seen:new Set(),current:null,answered:false,xp:0};
    await draftFirst(state.session);
    tellUnit(unit);withIntro(unit,next,home);
  }
  /* after a reload or a crash: the problem with unsent working comes first, with its draft offered back */
  async function draftFirst(s){
    const d=await Drafts.latest().catch(()=>null),it=d&&s.items.find(i=>i.id===d.id);
    if(it&&state.session===s)s.first=it;
  }
  /* ── before a unit's first problems: one short card (what it covers, the key formula, the guide chapter, the concept
     simulation if there is one). Shown once per unit, and never to someone who has already answered there ── */
  function withIntro(unit,go,back){
    const card=H.unitCard(unit);
    if(!card||saved.intro[unit]||saved.skills[unit]?.n>0){go();return;}
    const seen=()=>{saved.intro[unit]=Math.floor(Date.now()/1000);save();};
    $('app').innerHTML=`<section class="session introcard"><div class="shead"><button type="button" class="back" id="quit">${tr('quit')}</button></div>
      <h2>${esc(unitName(unit))}</h2>
      <p class="sublabel">${tr('icCovers')}</p><p>${esc(state.lang==='ko'?card.ko:card.en)}</p>
      <p class="sublabel">${tr('icFormula')}</p><div class="icf">${math(card.f,true)}</div>
      <p class="iclinks"><a href="${H.guideHref(unit)}" target="_top">${tr('icGuide')} →</a>${card.sim?`<a href="${H.simHref(card.sim)}" target="_top">${tr('icSim')} →</a>`:''}</p>
      <div class="actions"><button type="button" class="primary" id="icGo">${tr('icStart')}</button><button type="button" class="linkbtn" id="icSkip">${tr('icSkip')}</button></div></section>`;
    $('quit').onclick=back;
    $('icGo').onclick=()=>{seen();go();};$('icSkip').onclick=()=>{seen();go();};
    $('app').querySelectorAll('.iclinks a').forEach(a=>a.addEventListener('click',seen));
    reportHeight();window.scrollTo?.(0,0);
  }
  function pick(s){
    if(s.first&&!s.seen.has(s.first.id))return s.first;
    if(isDaily(s))return pickDaily(s);
    if(s.fixed)return s.items.find(i=>!s.seen.has(i.id))||null;
    /* nearest step to the learner's level, unsolved and unseen first */
    const pool=s.items.filter(i=>!s.seen.has(i.id));
    const score=i=>Math.abs(i.s-s.level)*10+(saved.solved[i.id]?5:0)+Math.random();
    return pool.sort((a,b)=>score(a)-score(b))[0]||null;
  }
  /* the daily set: reviews as listed; any other planned problem while it is within a step of the current difficulty, else
     one picked near it now (after "I can't solve this" the next problems come easier at once) */
  function pickDaily(s){
    const plan=s.items.find(i=>!s.seen.has(i.id)),lv=plan?.lv||s.lv||studyLevel(),off=H.targetRating(0,H.DIFF_P[prefsNow().diff]);
    const r=fieldR(lv,plan);
    if(plan&&(plan.why==='review'||Math.abs((Number.isFinite(plan.r)?plan.r:H.itemPrior(plan))-(H.effRating(r,saved.skills[plan.u])+off))<=125))return plan;
    if(plan)s.seen.add(plan.id);
    const units=s.items.filter(i=>i.why==='weak').map(i=>i.u);
    const open=s.pool.filter(i=>!saved.wrong[i.id]||i.id===plan?.id),same=open.filter(i=>!i.lv||i.lv===lv);
    return H.dailyPick(same.length?same:open,r,{seen:s.seen,solved:solvedMap(),units,offset:off})||plan||null;
  }
  function next(){
    const s=state.session;
    if(s.n>=setTotal(s)&&!s.diag){summary();return;}
    const item=s.diag?pickDiag(s):pick(s);if(!item){summary();return;}
    s.current=item;s.answered=false;s.usedChoices=false;s.seen.add(item.id);s.n++;
    if(item.kind==='track'){showTrack(item);return;}
    if(item.kind==='contest'){contestShow(item.c,null,item);return;}
    if(item.kind==='paper'){paperShow(item);return;}
    if(item.kind==='bank'){bookShow(item);return;}
    const imageChoices=item.ch.every(c=>!c.c.length),daily=isDaily(s);
    $('app').innerHTML=`<div class="session${daily?' daily':''}">
      ${sessionHead(s,item)}
      <div class="q">${blocks(item.b)}</div>
      <div class="choices${imageChoices?' compact':''}" role="group">${item.ch.map(c=>`<button type="button" class="choice" data-n="${c.n}"><span class="no">${'①②③④⑤'[c.n-1]}</span>${imageChoices?'':`<span>${blocks(c.c).replace(/^<p>|<\/p>$/g,'')}</span>`}</button>`).join('')}</div>
      ${daily?'<div id="hints"></div>':''}<div id="feedback"></div>
      ${toolsHtml(item)}
      <div class="foot"><span class="src">${esc(item.src)} · ${esc(item.by)}${item.pdf?` · <a href="${esc(item.pdf)}" target="_blank" rel="noopener noreferrer">${tr('pdf')}</a>`:''}</span>${daily?dailyFoot():`<span class="footbtns"><button type="button" id="skip">${tr('skip')}</button><button type="button" class="primary" id="next" hidden>${s.n>=setTotal(s)?tr('finish'):tr('next')}</button></span>`}</div>
    </div>`;
    $('quit').onclick=s.back||(s.fixed?todayHome:home);
    addStrike($('app'));wireTools(item,item.src);startPace(item);
    $('skip').hidden=!!s.diag;
    if(state.lang!=='ko')localizeExam(item);
    $('app').querySelectorAll('.choice').forEach(b=>b.addEventListener('click',()=>answer(Number(b.dataset.n))));
    const want=daily?item.dfmt:'';
    const free=imageChoices||s.format==='choice'||want==='mc'||want==='written'?null:freeOfExam(item);s.freeExam=!!free;
    if(want==='written')asWritten(s,item);
    if(free){
      const ch=$('app').querySelector('.choices');ch.hidden=true;
      ch.insertAdjacentHTML('afterend',answerBox(free)+`<button type="button" class="linkbtn" id="showch"${daily?' hidden':''}>${tr('showChoices')}</button>`);
      $('showch').onclick=()=>{if(!$('ansbox'))return;ch.hidden=false;$('ansbox').remove();$('showch').remove();s.usedChoices=true;reportHeight();};
      wireAnswer(free,ok=>{answer(ok?item.a:0);$('feedback').innerHTML=`<p class="feedback ${ok?'ok':'bad'}">${ok?tr('right'):tr('wrong')+' '+freeAnswerTex(free)}</p>`+examSolHtml(item,!ok);typeset($('feedback'));$('showch')?.remove();reportHeight();});
    }
    $('next').onclick=next;
    const right=item.ch.find(c=>c.n===item.a);
    wireWritten(item,{source:'exam',mode:'exam',unit:item.u,step:item.s,xpItem:{kind:'exam',s:item.s},open:want==='written',optional:true,
      gradeItem:()=>({id:item.id,source:'exam',q:item.b.map(b=>b.p?segText(b.p):b.mb!==undefined?'$$'+b.mb+'$$':b.f?(state.lang==='ko'?'[그림]':'[figure]'):'').filter(Boolean).join('\n\n'),
        answer:right?'①②③④⑤'[item.a-1]+' '+choiceText(right):'',choices:item.ch.map(c=>'①②③④⑤'[c.n-1]+' '+(choiceText(c)||(state.lang==='ko'?'[그림]':'[figure]')))}),
      answered:()=>s.answered,solve:()=>{saved.solved[item.id]=item.u;delete saved.wrong[item.id];},miss:()=>{saved.wrong[item.id]=Math.floor(Date.now()/1000);},
      lock:ok=>{s.answered=true;$('app').querySelectorAll('.choice').forEach(b=>b.disabled=true);$('ansbox')?.remove();$('showch')?.remove();$('skip').hidden=true;ready(ok);reportHeight();}});
    $('skip').onclick=()=>{if(s.answered)return;record(item.id,'exam',item.u,item.s,'skip');if(daily)flash(tr('dSkipNote')+' →');s.skipped=(s.skipped||0)+1;s.n--;s.extra=(s.extra||0)+1;if(s.extra>30){summary();return;}next();};
    if(daily)wireDaily(s,item,()=>{$('showch')?.onclick?.();});
    if(want==='written'&&(!token()||state.plan?.gradeLeft===0))dailyUnrated(s,item);
    reportHeight();window.scrollTo?.(0,0);if(embedded)window.parent.postMessage({type:'hl-practice-top'},location.origin);
  }
  /* the Korean exams' calculation problems for English readers: each paragraph and choice goes to the cached AI
     translation as text with its math in $…$, figures stay; the Korean is one tap away */
  const segText=p=>p.map(x=>x.m!==undefined?'$'+x.m+'$':(x.t||'')).join('');
  async function localizeExam(item){
    const s=state.session,paras=item.b.filter(b=>b.p).map(b=>segText(b.p)),words=t=>/[^\s\d.,()+\-=]/.test(t.replace(/\$[^$]*\$/g,'')),
      chs=item.ch.map(c=>{const t=c.c.filter(b=>b.p).map(b=>segText(b.p)).join(' ');return words(t)?t:'';});   /* a choice that is only math needs no translation */
    if(!paras.length)return;
    const q=$('app').querySelector('.q');q.insertAdjacentHTML('afterend',`<p class="src" id="trnote">${tr('translating')}</p>`);
    trWithAsk([...paras,...chs],$('trnote'),out=>{
    const korean={q:q.innerHTML,ch:[...$('app').querySelectorAll('.choice')].map(b=>b.lastElementChild?.innerHTML)};let orig=false;
    const paint=()=>{
      if(orig)q.innerHTML=korean.q;
      else{let n=0;q.innerHTML=item.b.map(b=>{if(!b.p)return blocks([b]);const i=n++;return textHtml(out[i]||paras[i]);}).join('');typeset(q);}
      $('app').querySelectorAll('.choice').forEach((b,i)=>{const span=b.lastElementChild;if(!span||!chs[i]||span.classList.contains('no'))return;
        if(orig)span.innerHTML=korean.ch[i];else{span.innerHTML=textHtml(out[paras.length+i]||chs[i]).replace(/^<p>|<\/p>$/g,'');typeset(span);}});
      $('trnote').innerHTML=`${tr('aiTranslated')} · <a href="#" id="trtoggle">${orig?tr('showTranslation'):tr('showOriginal')}</a>`;$('trtoggle').onclick=e=>{e.preventDefault();orig=!orig;paint();};reportHeight();
    };
    paint();
    },()=>state.session===s&&s.current===item&&!!$('trnote'));
  }
  /* 하늘이 on the page around this frame (haneul.js) reacts to answers and the day's goal */
  function haneul(mood){if(embedded)try{window.parent.postMessage({type:'hl-haneul',mood},location.origin);}catch(e){}}
  function answer(choice){
    const s=state.session,item=s.current;if(s.answered)return;s.answered=true;
    const ok=choice===item.a;haneul(ok?'happy':'sad');stopPace(item);noteOutcome(item,ok?(s.usedChoices?'hinted':'right'):'wrong');
    $('app').querySelectorAll('.choice').forEach(b=>{b.disabled=true;const n=Number(b.dataset.n);if(n===item.a)b.classList.add('right');else if(n===choice)b.classList.add('wrong');});
    let note='';
    if(ok){
      s.right++;s.run++;const gain=Math.round((10+2*item.s)*(isDaily(s)?H.hintMult(s.hints):1));s.xp+=gain;saved.xp+=gain;saved.solved[item.id]=item.u;delete saved.wrong[item.id];
      if(s.fixed||s.diag){}else if(s.run>=2){const up=s.steps.find(x=>x>s.level);if(up){s.level=up;note=' · '+tr('up')+' ↑';}s.run=0;}
    }else{
      s.run=0;saved.wrong[item.id]=Math.floor(Date.now()/1000);
      if(!s.fixed&&!s.diag){const down=[...s.steps].reverse().find(x=>x<s.level);if(down){s.level=down;note=' · '+tr('down');}}
    }
    if(!s.fixed)saved.level[s.unit]=s.level;
    record(item.id,s.diag?'diag':'exam',item.u,item.s,ok?'right':'wrong');if(s.diag)diagStep(s,ok,item);
    if(!saved.days.includes(today())){saved.days.push(today());saved.days=saved.days.slice(-400);}
    save();paintStats();
    $('feedback').innerHTML=`<p class="feedback ${ok?'ok':'bad'}">${ok?tr('right'):tr('wrong')+' '+'①②③④⑤'[item.a-1]}${note}</p>`+examSolHtml(item,!ok);
    typeset($('feedback'));ready(ok);$('skip').hidden=true;$('next').focus();reportHeight();
  }
  /* the worked solution of a Korean exam item (tools/exam-sol), shown once it is answered: open after a miss, folded after a right answer */
  const examSolHtml=(item,open)=>typeof item.sol==='string'&&item.sol?`<details class="solution examsol"${open?' open':''}><summary>${tr('solution')}</summary>${textHtml(item.sol)}</details>`:'';
  /* share cards (share-card.js): only the numbers of a result and a title; the nickname only if the learner ticks it.
     Inside the site the dialog opens on the page around this frame */
  const shareBtn=(kind,input)=>window.HL_SHARE?HL_SHARE.button(kind,input,state.lang,'mini'):'';
  function summary(){
    const s=state.session;
    if(s.diag){diagSummary(s);return;}
    clearInterval(paceTick);if(s.deadline){s.vcDone=true;$('vclock')?.remove();clearInterval(vcTimer);}
    const times=s.times||[],avg=k=>times.reduce((a,x)=>a+x[k],0)/Math.max(1,times.length);
    $('app').innerHTML=`<div class="session summary"><p class="eyebrow">${tr('done')}</p><p class="big">${s.right}${tr('of')}${s.n}</p><p>${tr('result')} · +${s.xp} XP · ${s.mode==='bank'?tr('rating')+' '+ratingBandLabel(BANK_BANDS[s.band]):s.fixed?esc(s.label||tr('tabToday')):tr('step')+' '+s.level+' · '+tr(LEVELS[levelOf(s.level)])}${s.skipped?` · ${s.skipped} ${tr('skipped')}`:''} · 🔥 ${streak()}${tr('streak')}</p>
      ${times.length?`<p class="pacesum">${tr('avgTime')} <b class="${avg('t')>avg('sug')?'over':''}">${H.clock(avg('t'))}</b> · ${tr('vsSuggested')} ${H.clock(avg('sug'))}</p>`:''}
      <div class="actions"><button type="button" class="primary" id="again">${tr('again')}</button><button type="button" id="units">${tr('units')}</button>${s.n>0?shareBtn('daily',{right:s.right,n:s.n,streak:streak(),xp:s.xp,title:s.label||(P.SUBTOPICS.has(s.unit)?unitName(s.unit):tr('tabToday')),route:'#/learn/practice'}):''}</div></div>`;
    if(s.unit==='today'&&document.documentElement.classList.contains('play')){$('again').onclick=playHome;$('units').onclick=todayHome;$('again').textContent=tr('moreProblems');reportHeight();return;}
    if(s.custom){$('again').onclick=s.again;$('units').onclick=s.back;$('units').textContent=s.backLabel||(s.back===customHome?tr('tabCustom'):tr('tabReview'));reportHeight();return;}
    if(s.assignment){$('again').onclick=classHome;$('units').onclick=classHome;$('again').textContent=tr('tabClass');reportHeight();return;}
    $('again').onclick=()=>s.fixed?todayHome():s.mode==='bank'?bankStart(s.field,s.band):s.mode==='track'?trackStart(s.track,s.syl):start(s.unit);$('units').onclick=s.fixed?todayHome:s.mode==='bank'?bankHome:s.mode==='track'?tracksHome:home;reportHeight();
  }


  /* ── modes: Korean exams (graded), books & university (problem bank, self-marked), competitions (PDF, self-marked) ── */
  const BANK_API='https://haslalab-problem-bank.haslalab.workers.dev';
  const PDF_HOST=/^https:\/\/haslalab-pdf\.haslalab\.workers\.dev\/pdf\//;
  /* some archive PDFs print each problem with its solution right after it (Eötvös reports, "Combined" translations,
     papers whose solution link is the same file): never offer those as the problem paper, only behind the solution link */
  const bareUrl=u=>String(u||'').split('#')[0];
  const combinedPdf=(u,sols)=>!!u&&(/_TS\.pdf|Combined/i.test(bareUrl(u))||(sols||[]).some(x=>x&&bareUrl(x)===bareUrl(u)));
  const BANK_FIELDS=[['classical_mechanics','고전역학','Classical mechanics'],['electromagnetism','전자기학','Electromagnetism'],['oscillations_waves','진동과 파동','Oscillations and waves'],
    ['optics','광학','Optics'],['thermodynamics','열역학','Thermodynamics'],['statistical_mechanics','통계역학','Statistical mechanics'],['quantum_mechanics','양자역학','Quantum mechanics'],
    ['special_relativity','특수 상대성','Special relativity'],['general_relativity','일반 상대성','General relativity'],['mathematical_methods','수리물리','Mathematical methods']];
  /* Rating bands on the rated problem list's scale. A textbook exercise starts near 800; 2000+ is IPhO level. */
  const BANK_BANDS=[[800,1100],[1100,1400],[1400,1700],[1700,2000],[2000,3600]];
  const ratingBandLabel=b=>b[1]>=3600?b[0]+'+':b[0]+'–'+b[1];
  const bankStars=r=>1+[1100,1400,1700,2000].filter(c=>r>=c).length;
  const BANK_AREA={classical_mechanics:'mechanics',electromagnetism:'em',oscillations_waves:'waves',optics:'optics',thermodynamics:'thermal',statistical_mechanics:'thermal',quantum_mechanics:'modern',special_relativity:'modern',general_relativity:'modern',mathematical_methods:'math'};
  function studied(xp){saved.xp+=xp;if(!saved.days.includes(today())){saved.days.push(today());saved.days=saved.days.slice(-400);}save();paintStats();}
  function paintTabs(){
    /* no unit tab: the first-visit answers already say what to practise; a unit still opens from the unit map (?unit=) */
    const due=dueNow().length;
    /* today, the units by exam, review, sets, the class and the league first; then the books and past papers, and problem search
       (a page of the site, so a link beside the tabs rather than a tab) */
    /* kept simple: today's set, the exams, review, the rated olympiad past problems (#/problems, a
       page of the site), the class and the league. Sets, mock exams, books, university and competition modes still open by link. */
    /* three tabs: today's set with review under it, the exams, the league; the rated problem list is a page of the site */
    $('tabs').innerHTML=[['today',tr('tabToday')+(due?` <b class="badge">${due}</b>`:'')],['tracks',tr('tabTracks')],['list',tr('tabList')],['league',tr('tabLeague')]].map(([k,l])=>`<button type="button" role="tab" data-mode="${k}" aria-selected="${state.mode===k||(k==='today'&&state.mode==='review')||(k==='tracks'&&state.mode==='mock')}">${l}</button>`).join('');
    const find=$('tabFind');if(find)find.textContent=tr('tabFind');
    $('tabs').querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>MODES[b.dataset.mode]());
    $('note').textContent=tr(state.mode==='bank'?'noteBank':state.mode==='contest'?'noteContest':state.mode==='exam'?'noteUnits':state.mode==='custom'||state.mode==='review'?'noteCustom':'noteTracks');
  }
  /* bank text: paragraphs with $…$ and $$…$$ left to KaTeX auto-render */
  /* an answer blank (\_\_\_\_ or ____ in a transcription) is drawn as a line to write on, in text and in formulas */
  const blanks=h=>h.split(/(\$\$[\s\S]*?\$\$|\$[^$\n]*\$)/).map((x,i)=>i%2?x.replace(/(?:\\_){2,}/g,'\\underline{\\hspace{2.5em}}'):x.replace(/(?:\\_){2,}|_{3,}/g,'<span class="blank" role="img" aria-label="___"></span>')).join('');
  function textHtml(t){return blanks(esc(t||'')).split(/\n{2,}/).map(p=>'<p>'+p.replace(/\n/g,'<br>')+'</p>').join('');}
  function typeset(el){try{window.renderMathInElement?.(el,{delimiters:[{left:'$$',right:'$$',display:true},{left:'\\[',right:'\\]',display:true},{left:'$',right:'$',display:false},{left:'\\(',right:'\\)',display:false}],throwOnError:false});}catch(e){}}
  function pickVersion(item){
    const vs=item.versions||[],ko=vs.find(v=>v.language==='ko'),orig=vs.find(v=>v.role==='original')||vs[0];
    return state.lang==='ko'&&ko?{main:ko,alt:orig!==ko?orig:null}:{main:orig||ko,alt:null,missing:state.lang==='ko'&&!ko};
  }
  /* a signed-in learner's session goes with every bank read: verified members also get the members-only textbooks
     (problem-bank/private-textbooks.mjs), which the bank never shows to anyone else */
  async function bankGet(path){const t=token(),r=await fetch(BANK_API+path,{headers:{accept:'application/json',...(t?{Authorization:'Bearer '+t}:{})},credentials:'omit'});if(!r.ok)throw new Error('bank '+r.status);return r.json();}

  function bankHome(){
    state.mode='bank';state.session=null;paintTabs();paintStats();tellUnit('');
    const field=state.bankField||BANK_FIELDS[0][0];
    $('app').innerHTML=`<p class="pick">${tr('bankPick')}</p><div class="areas">${BANK_FIELDS.map(([k,ko,en])=>{
      const cur=saved.bank.band[k]??Math.max(0,(saved.bank.stars[k]||1)-1);
      return `<section class="area"><h2>${esc(state.lang==='ko'?ko:tx(en))}</h2><div class="starrow" role="group" aria-label="${tr('rating')}">${BANK_BANDS.map((b,n)=>`<button type="button" class="unit star${n===cur?' cur':''}" data-field="${k}" data-band="${n}"><b>${ratingBandLabel(b)}</b><small>${tr('step')} ${P.stepFromRating(b[0])}${P.stepFromRating(b[0])!==P.stepFromRating(Math.min(b[1],3000)-1)?'–'+P.stepFromRating(Math.min(b[1],3000)-1):''}</small></button>`).join('')}</div></section>`;}).join('')}</div>`;
    $('app').querySelectorAll('[data-field]').forEach(b=>b.onclick=()=>bankStart(b.dataset.field,Number(b.dataset.band)));
    reportHeight();
  }
  async function bankStart(field,band){
    $('app').innerHTML=`<p>${tr('loading')}</p>`;
    band=BANK_BANDS[band]?band:0;saved.bank.band[field]=band;save();
    const s=state.session={mode:'bank',field,band,stars:band+1,pool:[],cursor:null,more:true,n:0,right:0,skipped:0,xp:0,seen:new Set()};
    try{await bankFill(s);}catch(e){failed(()=>bankStart(field,band));return;}
    bankNext();
  }
  async function bankFill(s){
    for(let page=0;page<3&&s.more&&s.pool.length<40;page++){
      const q=new URLSearchParams({lang:bankLang(),limit:'20',collection:'physics',subject:s.field,rating_min:String(BANK_BANDS[s.band][0]),rating_max:String(BANK_BANDS[s.band][1])});if(s.cursor)q.set('cursor',s.cursor);
      const j=await bankGet('/api/problem-bank/search?'+q);
      s.pool.push(...(j.items||[]).filter(i=>!saved.bank.done[i.id]&&!s.seen.has(i.id)));s.cursor=j.next_cursor||null;s.more=!!(j.has_more&&s.cursor);
    }
    for(let i=s.pool.length-1;i>0;i--){const k=Math.floor(Math.random()*(i+1));[s.pool[i],s.pool[k]]=[s.pool[k],s.pool[i]];}
  }
  async function bankNext(){
    const s=state.session;
    if(s.n>=5){summary();return;}
    if(!s.pool.length&&s.more){try{await bankFill(s);}catch(e){}}
    const pick=s.pool.shift();
    if(!pick){$('app').innerHTML=`<div class="session"><p>${tr('empty')}</p><div class="actions"><button type="button" id="units">${tr('units')}</button></div></div>`;$('units').onclick=bankHome;reportHeight();return;}
    s.seen.add(pick.id);s.n++;s.answered=false;s.current=pick;
    $('app').innerHTML=`<div class="session"><p>${tr('loading')}</p></div>`;
    let item;try{item=(await bankGet('/api/problem-bank/questions/'+pick.id+'?lang='+bankLang())).question;}catch(e){failed(bankNext);return;}
    const v=pickVersion(item),figs=(item.assets||[]).filter(a=>a.role==='figure'&&/^\/api\/problem-bank\/assets\/a_[0-9a-f]{64}$/.test(a.url||''));
    const fig=a=>`<figure><img src="${BANK_API+a.url}" alt="" loading="lazy"></figure>`;
    const label=BANK_FIELDS.find(f=>f[0]===s.field);
    const rating=Number.isInteger(item.rating)?item.rating:Number.isInteger(pick.rating)?pick.rating:BANK_BANDS[s.band][0],itemStars=bankStars(rating),bankStep=P.stepFromRating(rating);
    $('app').innerHTML=`<div class="session">
      <div class="shead"><button type="button" class="back" id="quit">${tr('quit')}</button><span class="unitname">${esc(state.lang==='ko'?label[1]:tx(label[2]))}</span><span class="lvl" title="${tr('rating')}">${rating}</span><span class="progress" aria-hidden="true"><i style="width:${Math.round(100*(s.n-1)/5)}%"></i></span><span>${s.n}/5</span>${paceHtml({id:pick.id,s:bankStep})}</div>
      ${v.missing?`<p class="src">${tr('noKo')}</p>`:''}<div class="q" id="qtext">${textHtml(v.main?.text)}</div>
      ${v.alt?`<details class="alt"><summary>${tr('original')}</summary><div class="q" id="qalt">${textHtml(v.alt.text)}</div></details>`:''}
      ${figs.filter(a=>a.placement!=='reference').map(fig).join('')}
      ${figs.some(a=>a.placement==='reference')?`<details class="alt"><summary>${tr('refFig')}</summary>${figs.filter(a=>a.placement==='reference').map(fig).join('')}</details>`:''}
      <div id="sol"></div><div id="feedback"></div>
      ${toolsHtml(pick,{noLater:true})}
      <div class="foot"><span class="src">${esc(pick.source_title||'')}${item.original_number?' · '+esc(item.original_number):''}</span>
        <span class="footbtns"><button type="button" id="skip">${tr('skip')}</button><button type="button" id="giveup">${tr('giveUp')}</button><button type="button" class="primary" id="next" hidden>${s.n>=5?tr('finish'):tr('next')}</button></span></div></div>`;
    typeset($('app'));
    $('quit').onclick=bankHome;startPace({id:pick.id,s:bankStep});wireTools(pick,(pick.source_title||'')+(item.original_number?' · '+item.original_number:''));
    const bankUnit=(BANK_AREA[s.field]||'mechanics')+'/*';
    $('skip').onclick=()=>{if(s.answered)return;record(pick.id,'bank',bankUnit,bankStep,'skip');s.skipped++;s.n--;bankNext();};
    $('next').onclick=bankNext;
    $('giveup').onclick=()=>{if(s.answered)return;s.answered=true;W.locked=true;stopPace(pick);
      record(pick.id,'bank',bankUnit,bankStep,'giveup');saved.bank.done[pick.id]=0;studied(2);save();
      ['skip','giveup'].forEach(id=>{if($(id))$(id).hidden=true;});$('next').hidden=false;showBankSolution(pick.id);$('next').focus();reportHeight();};
    wireWritten(pick,{source:'bank',mode:'bank',unit:bankUnit,step:bankStep,xpItem:{kind:'bank',stars:itemStars},open:writtenDefault(true),noReview:true,noText:!v.main?.text,
      gradeItem:()=>({id:String(pick.id),source:'bank',q:v.main?.text||''}),
      answered:()=>s.answered,solve:()=>{saved.bank.done[pick.id]=1;},miss:()=>{saved.bank.done[pick.id]=0;},
      lock:()=>{s.answered=true;['giveup','skip'].forEach(id=>$(id).hidden=true);$('next').hidden=false;reportHeight();}});
    reportHeight();if(embedded)window.parent.postMessage({type:'hl-practice-top'},location.origin);
  }

  async function contestHome(){
    state.mode='contest';state.session=null;paintTabs();paintStats();tellUnit('');
    $('app').innerHTML=`<p>${tr('loading')}</p>`;
    try{await loadContests();}catch(e){failed(contestHome);return;}
    $('app').innerHTML=`<p class="pick">${tr('contestPick')}</p><div class="areas">${state.contests.map(c=>{
      const total=c.structured||c.problems.length,done=Object.entries(saved.contest.done).filter(([id,v])=>v===1&&id.startsWith(c.key+'-')&&(c.structured?id.includes('~'):!id.includes('~'))).length;
      return `<section class="area"><button type="button" class="unit" data-contest="${c.key}"><span class="name"><b>${esc(nameOf(c.name))}</b><small>${tr('step')} ${c.step} · ${total} ${tr('problems')} · ${done} ${tr('progress')}</small></span><span class="bar"><i style="width:${Math.round(100*done/Math.max(1,total))}%"></i></span></button></section>`;}).join('')}</div>`;
    $('app').querySelectorAll('[data-contest]').forEach(b=>b.onclick=()=>contestShow(b.dataset.contest));
    reportHeight();
  }
  /* PDFs are drawn page by page with pdf.js (the same build the HPhO exam uses), so phones show them too */
  const PDFJS='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
  let pdfjs=null;
  const loadPdfjs=()=>pdfjs||=new Promise((ok,fail)=>{if(window.pdfjsLib)return ok(window.pdfjsLib);const sc=document.createElement('script');sc.src=PDFJS+'pdf.min.js';
    sc.onload=()=>{if(!window.pdfjsLib){pdfjs=null;return fail(Error('pdfjs'));}window.pdfjsLib.GlobalWorkerOptions.workerSrc=PDFJS+'pdf.worker.min.js';ok(window.pdfjsLib);};sc.onerror=()=>{pdfjs=null;fail(Error('pdfjs'));};document.head.append(sc);});
  let pdfJob=0;
  async function showPdf(url,boxId='pdf'){
    const box=$(boxId);if(!box||!PDF_HOST.test(url))return;const job=++pdfJob;box.innerHTML=`<p class="src">${tr('loading')}</p>`;
    try{
      const lib=await loadPdfjs(),doc=await lib.getDocument({url,isEvalSupported:false}).promise;if(job!==pdfJob&&boxId==='pdf')return;
      box.innerHTML='';const width=Math.min(box.clientWidth||800,1000),dpr=Math.min(devicePixelRatio||1,2);
      for(let i=1;i<=Math.min(doc.numPages,16);i++){
        const page=await doc.getPage(i);if(job!==pdfJob)return;
        const vp=page.getViewport({scale:width/page.getViewport({scale:1}).width*dpr}),cv=document.createElement('canvas');
        cv.width=vp.width;cv.height=vp.height;cv.style.width='100%';box.append(cv);
        await page.render({canvasContext:cv.getContext('2d'),viewport:vp}).promise;reportHeight();
      }
    }catch(e){if(job===pdfJob)box.innerHTML=`<p class="src">${tr('failed')} <a href="${esc(url)}" target="_blank" rel="noopener">PDF ↗</a></p>`;}
    reportHeight();
  }
  /* a competition: problems transcribed per problem (text with LaTeX and the figures cut from the paper) when
     practice/contest/<key>.json has them; otherwise the paper itself, drawn with pdf.js */
  async function contestItems(key){
    state.contestItems||={};
    if(!(key in state.contestItems)){try{const r=await fetch('practice/contest/'+encodeURIComponent(key)+'.json');state.contestItems[key]=r.ok?(await r.json()).items:[];}catch(e){state.contestItems[key]=[];}}
    return state.contestItems[key];
  }
  /* fixed: a problem of a running set (custom, review): marked within the set, then on to the set's next problem */
  /* one archive problem: its paper drawn with pdf.js, the solution a link, and the learner marks how it went (solved,
     partly, not solved). It counts toward the field's rating (unit '<field>/*') like a competition problem. */
  /* an archive problem's text: its paper's file (tools/archive-text/site-text.mjs), problem n for `<paper>-Q<n>`, else
     every problem of the paper; the reader's language when the text has it, else English, else the paper's own */
  const paperTexts=new Map();
  /* the archive text's **bold** and *italic*, outside $…$ math */
  /* bold may hold inline math (**(2) Motion in a field $\vec B$**); italics only in plain text */
  /* a Markdown escape (\_ \* \+ \|) outside maths is the bare character: as an entity, so it can't open bold or italics */
  const mdUnesc=h=>h.split(/(\$\$[\s\S]*?\$\$|\$[^$]*\$)/).map((x,i)=>i%2?x:x.replace(/\\([*_+|])/g,(m,c)=>`&#${c.charCodeAt(0)};`)).join('');
  const mdLite=h=>mdUnesc(h).replace(/\*\*((?:\$[^$]*\$|[^*$])+?)\*\*/g,'<b>$1</b>').split(/(\$\$[\s\S]*?\$\$|\$[^$]*\$)/).map((x,i)=>i%2?x:x.replace(/(^|[\s(>])\*([^*\s][^*]*?)\*(?=[\s.,;:)!?<]|$)/g,'$1<i>$2</i>')).join('');
  async function paperText(item,dir='paper-text'){
    let m=String(item.id).match(/^(.*)-Q([0-9A-Za-z.]+)$/);
    /* a problem filed under its own id (inpho-2026-Q1 → paper-text/inpho-2026-Q1.json) is that whole file */
    if(m){const idx=dir==='paper-text'?state.paperTextIndex:await (solIndex||=fetch('practice/paper-sol/index.json').then(r=>r.ok?r.json():{}).catch(()=>({})));if(idx?.[item.id])m=null;}
    const base=m?m[1]:item.id,key=dir+'/'+base;
    if(dir==='paper-text'&&state.paperTextIndex&&!state.paperTextIndex[base])return '';
    if(!paperTexts.has(key))paperTexts.set(key,fetch('practice/'+dir+'/'+encodeURIComponent(base)+'.json').then(r=>r.ok?r.json():null).catch(()=>null));
    const d=await paperTexts.get(key);if(!d||!d.problems?.length)return '';
    /* problem n, or "9.1" for 1 where the paper numbers its problems by grade (rupho: 9.1 … 11.5) */
    let probs=m?d.problems.filter(p=>p.n===m[2]):d.problems;
    if(m&&!probs.length)probs=d.problems.filter(p=>String(p.n).split('.').pop()===m[2]);if(!probs.length)return '';
    const has=l=>probs.every(p=>p.blocks.every(b=>typeof b.text[l]==='string'));
    const lang=[state.lang,'en',d.src,'ko'].find(has);if(!lang)return '';
    /* a figure redrawn with its labels in the reader's language, else in English when the paper's own language isn't theirs */
    const figFile=f=>f.v?.[state.lang]||(state.lang!==d.src&&f.v?.en)||f.f;
    const fig=id=>{const f=d.figs?.[id];return f?`<figure><img src="practice/${dir==='paper-text'?'paper-fig':'paper-sol-fig'}/${figFile(f).split('/').map(encodeURIComponent).join('/')}" width="${f.w}" height="${f.h}" alt="" loading="lazy"></figure>`:'';};
    const html=probs.map(p=>{
      const head=probs.length>1||p.title?`<h3 class="ptitle">${probs.length>1?esc(p.n)+'. ':''}${esc(p.title?.[lang]||p.title?.en||'')}</h3>`:'';
      return head+p.blocks.map((b,i)=>{
        /* a block HaslaLab wrote where the official solution has none (tools/archive-sol/authored): say so once per run */
        const by=b.by&&!p.blocks[i-1]?.by?`<p class="src byus">${esc(tr('solByUs'))}</p>`:'';
        const pre=by+(b.label!=null?`<p class="plabel"><b>${esc(b.label)}.</b>${b.points!=null?` (${esc(b.points)})`:''}</p>`:'');
        return pre+String(b.text[lang]).split(/(\{\{fig:[a-z0-9_-]+\}\})/i).map(x=>{const f=x.match(/^\{\{fig:([a-z0-9_-]+)\}\}$/i);return f?fig(f[1]):x.trim()?paperBlockHtml(x):'';}).join('');
      }).join('')+paperChoicesHtml(p,lang,fig,dir==='paper-text'&&probs.length===1);
    }).join('');
    /* one problem with the official key's answer (JEE): practice checks the reader's choice or number against it */
    if(dir==='paper-text')item.key=probs.length===1&&['choice','numeric'].includes(probs[0].answer?.kind)&&(probs[0].answer.kind==='numeric'||probs[0].choices?.length)?probs[0].answer:null;
    return html;
  }
  /* a multiple-choice problem's options: buttons when the page can check the answer, else a plain list */
  function paperChoicesHtml(p,lang,fig,live){
    if(!p.choices?.length)return '';
    const txt=c=>String(c.text?.[lang]??c.text?.en??Object.values(c.text||{})[0]??'');
    const body=c=>txt(c).split(/(\{\{fig:[a-z0-9_-]+\}\})/i).map(x=>{const f=x.match(/^\{\{fig:([a-z0-9_-]+)\}\}$/i);return f?fig(f[1]):x.trim()?mdLite(esc(x.trim())):'';}).join(' ');
    const checkable=live&&p.answer?.kind==='choice';
    return `<div class="choices pchoices" role="group">${p.choices.map(c=>checkable
      ?`<button type="button" class="choice" data-l="${esc(c.label)}"><span class="no">(${esc(c.label)})</span><span class="ct">${body(c)}</span></button>`
      :`<div class="choice static"><span class="no">(${esc(c.label)})</span><span class="ct">${body(c)}</span></div>`).join('')}</div>`;
  }
  /* a block of transcribed text: paragraphs, and Markdown pipe tables (| a | b |, then |---|---|) as real tables.
     "30^0" in a transcription is a degree sign read as a power (a number to the power 0 is never written) */
  function paperBlockHtml(x){
    x=String(x).replace(/(\d)\s*\^\s*\{?0\}?(?![0-9])/g,'$1^\\circ');
    const isRow=l=>/^\s*\|.*\|\s*$/.test(l),isSep=l=>/^\s*\|(\s*:?-{2,}:?\s*\|)+\s*$/.test(l);
    const cells=l=>l.trim().replace(/^\||\|$/g,'').replace(/\\\|/g,'\u0001').split('|').map(c=>c.trim().replace(/\u0001/g,'\\|'));
    return x.split(/\n{2,}/).map(par=>{
      const ls=par.split('\n').filter(l=>l.trim());
      if(ls.length>=2&&ls.every(isRow)&&isSep(ls[1])){
        const head=cells(ls[0]),rows=ls.slice(2).map(cells),cell=(t,tag)=>`<${tag}>${mdLite(esc(t))}</${tag}>`;
        return `<div class="ptable"><table><thead><tr>${head.map(t=>cell(t,'th')).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map((t,i)=>cell(t,i===0&&!head[0]?'th':'td')).join('')}</tr>`).join('')}</tbody></table></div>`;
      }
      return mdLite(textHtml(par));
    }).join('');
  }
  /* "I can't solve this": the solution in the page, in the reader's language. The solution's text
     (practice/paper-sol/<paper>.json, the same layout as paper-text) when it is written out, else the solution PDF in
     the reader's language drawn here; the working box goes away (there is nothing left to hand in) */
  /* a transcribed competition problem (practice/contest/<key>.json: its paper pdf and number key) to its solution's text:
     the solutions are filed per paper (baupc-1995-T, problem 1), per problem (opho-2022-2, physcup-2012-T1) or per
     round (opho-2025-Ti1 for the paper opho-2025-T1i); practice/paper-sol/index.json lists each file's problems */
  let solIndex=null;
  async function contestSolId(pdf,key){
    solIndex||=fetch('practice/paper-sol/index.json').then(r=>r.ok?r.json():{}).catch(()=>({}));
    const idx=await solIndex,k=String(key??''),bare=x=>String(x).replace(/^[TP]/,'').replace(/^0+(?=.)/,''),nk=bare(k);
    if(!pdf||!idx)return '';
    for(const f of [pdf,pdf+k,pdf.replace(/-T$/,'-')+k,pdf.replace(/-T(\d*)i$/,'-Ti')+nk,pdf+nk]){
      const ns=idx[f];if(!Array.isArray(ns)||!ns.length)continue;
      const n=ns.find(n=>n===k||bare(n)===nk)??(ns.length===1?ns[0]:null);if(n!=null)return f+'-Q'+n;}
    return '';
  }
  async function showSolution(item,pdfs){
    for(const id of ['writeBtn','written'])if($(id))$(id).hidden=true;
    const box=$('feedback');if(!box)return;
    box.innerHTML=`<p class="feedback bad">${tr('giveUp')}</p><section class="solbox" aria-label="${esc(tr('solution'))}"><h3>${esc(tr('solution'))}</h3><div class="q" id="soltext"><p class="src">${tr('loading')}</p></div><div id="solpdf" class="pdf" hidden></div></section>`;
    reportHeight();
    const html=item.id?await paperText(item,'paper-sol').catch(()=>''):'';
    if(!$('soltext'))return;
    if(html){$('soltext').innerHTML=html;typeset($('soltext'));reportHeight();return;}
    const pick=(pdfs||[]).find(([l])=>l===state.lang)||(pdfs||[]).find(([l])=>l==='en')||(pdfs||[])[0];
    if(!pick){$('soltext').innerHTML=`<p class="src">${tr('noContestSol')}</p>`;reportHeight();return;}
    $('soltext').innerHTML=(pdfs.length>1?`<div class="langrow">${pdfs.map(([l,u])=>`<button type="button" class="${u===pick[1]?'cur':''}" data-solpdf="${esc(u)}">${esc(langLabel(l,PAPER_LANG_NAME[l]||String(l).toUpperCase()))}</button>`).join('')}</div>`:'')
      +`<p class="src"><a href="${esc(pick[1])}" target="_blank" rel="noopener" id="solOpen">PDF ↗</a></p>`;
    $('solpdf').hidden=false;showPdf(pick[1],'solpdf');
    $('soltext').querySelectorAll('[data-solpdf]').forEach(b=>b.onclick=()=>{showPdf(b.dataset.solpdf,'solpdf');$('solOpen').href=b.dataset.solpdf;$('soltext').querySelectorAll('[data-solpdf]').forEach(x=>x.classList.toggle('cur',x===b));});
    reportHeight();
  }
  function paperShow(item){
    const s=state.session,daily=isDaily(s),ko=state.lang==='ko',solUrls=[item.sol,item.solKo].filter(Boolean);
    /* a paper printed with its solutions is offered only as the solution */
    const langs=[[item.paper,paperLangLabel(item.paper)],...(item.paperKo?[[item.paperKo,langLabel('ko','한국어')]]:[])].filter(([u])=>u&&!combinedPdf(u,solUrls));
    const pref=(ko&&langs.find(([u])=>u===item.paperKo)||langs[0]||[])[0];
    const sol=(ko&&item.solKo)||item.sol||(combinedPdf(ko&&item.paperKo||item.paper,solUrls)?(ko&&item.paperKo||item.paper):'');
    $('app').innerHTML=`<div class="session${daily?' daily':''}">
      <div class="shead"><button type="button" class="back" id="quit">${tr('quit')}</button><span class="unitname">${s?esc(s.label||tr('tabToday'))+' · ':''}${esc(contestLabel(item.c))}</span><span class="lvl">${esc(item.year+' · '+item.code)}</span>${item.title?`<span>${esc(item.title)}</span>`:''}<span class="lsr ${rband(item.r)}">${item.r}</span>${s?`<span class="progress" aria-hidden="true"><i style="width:${Math.round(100*s.n/Math.max(1,setTotal(s)))}%"></i></span><span class="count">${s.n}/${setTotal(s)}</span>`:''}</div>${diagBanner(s)}
      ${item.whole?`<p class="src pwhole">${tr('paperWhole').replace('{code}',esc(item.code))}</p>`:''}
      ${pref?`<div class="langrow">${tr('paper')}: ${langs.map(([u,l])=>`<button type="button" class="${u===pref?'cur':''}" data-pdf="${esc(u)}">${l} PDF</button>`).join('')} <a href="${esc(pref)}" target="_blank" rel="noopener" id="openPdf">PDF ↗</a></div>`:''}
      <div class="q" id="qtext"><p class="src">${tr('loading')}</p></div>
      <div id="pdf" class="pdf" hidden role="document" aria-label="${esc(contestLabel(item.c)+' '+item.year+' '+item.code)}"><p class="src">${tr('loading')}</p></div>
      <div id="feedback"></div>${toolsHtml({id:item.id,kind:'contest',c:item.c})}
      <div class="foot"><span class="src">${sol?`${tr('solution')}: <a href="${esc(sol)}" target="_blank" rel="noopener">PDF ↗</a>`:tr('noContestSol')}</span>
        ${daily?dailyFoot():`<span class="footbtns"><button type="button" id="skip">${tr('skip')}</button><button type="button" id="giveup">${tr('giveUp')}</button><button type="button" class="primary" id="next" disabled title="${esc(tr('dWait'))}">${s?s.n>=setTotal(s)?tr('finish'):tr('next'):tr('another')}</button></span>`}</div></div>`;
    const pace={id:item.id,s:item.s,kind:'paper',c:item.c,code:item.code,r:item.r},tItem={id:item.id,kind:'contest',c:item.c};startPace(pace);wireTools(tItem,contestLabel(item.c)+' '+item.year+' · '+item.code);
    /* the result comes from the marked working (or "I can't solve this"), never from a button pressed before any marking */
    let qText='';
    wireWritten(tItem,{source:'contest',mode:'contest',unit:item.u,step:item.s,xpItem:{kind:'contest',s:item.s},open:false,
      gradeItem:()=>({id:item.id,source:'contest',q:(item.title?item.title+'\n\n':'')+(qText||`${contestLabel(item.c)} ${item.year} ${item.code}`)}),
      answered:()=>s?s.answered:W.locked,solve:()=>{saved.contest.done[item.id]=1;saved.solved[item.id]=item.u;},miss:()=>{saved.contest.done[item.id]=0;},
      lock:ok=>{if(s)s.answered=true;W.locked=true;stopPace(pace);['skip','giveup'].forEach(id=>{if($(id))$(id).hidden=true;});if(s?.diag)diagStep(s,ok?1:W.bandSeen==='partial'?0.5:0,item);ready(ok);reportHeight();}});
    /* the problem's text and figures (practice/paper-text, from the archive text) instead of the whole paper; the paper
       is drawn only when there is no text or the reader taps a PDF button */
    /* a problem with the official key's answer (JEE): the choice, or the number, is checked at once and counts like a
       marked problem; the solution stays one tap away */
    const solPdfs=()=>[[paperLangOf(item.sol)||'en',item.sol],['ko',item.solKo]].concat(!item.sol&&!item.solKo&&sol?[['en',sol]]:[]).filter(([,u])=>u&&PDF_HOST.test(u));
    const keyText=k=>k.kind==='choice'?k.accepted.map(a=>a.map(l=>'('+l+')').join(' ')).join(' / '):k.accepted.map(a=>a.value!=null?String(a.value):a.min+' – '+a.max).join(' / ');
    const showKey=k=>$('qtext').querySelectorAll('.pchoices .choice[data-l]').forEach(b=>{b.disabled=true;if(k.accepted.some(a=>a.includes(b.dataset.l)))b.classList.add('right');});
    function wireKey(){
      const k=item.key,box=$('feedback');
      const mark=(ok,given)=>{if(s?.answered||W.locked)return;if(s){s.answered=true;if(ok){s.right=(s.right||0)+1;s.xp=(s.xp||0)+20+5*item.s;}}W.locked=true;stopPace(pace);
        noteOutcome(item,ok?'right':'wrong');saved.contest.done[item.id]=ok?1:0;if(ok)saved.solved[item.id]=item.u;
        record(item.id,'contest',item.u,item.s,ok?'solved':'missed');if(s?.diag)diagStep(s,ok?1:0,item);studied(ok?20+5*item.s:2);
        ['skip','giveup','writeBtn','written'].forEach(id=>{if($(id))$(id).hidden=true;});$('keybox')?.remove();
        showKey(k);if(given)given.forEach(b=>{if(!b.classList.contains('right'))b.classList.add('wrong');});
        box.innerHTML=`<p class="feedback ${ok?'ok':'bad'}">${ok?'✓ '+tr('keyRight'):esc(tr('keyWrong').replace('{a}',keyText(k)))}</p><p><button type="button" id="keySol">${tr('seeSol')}</button></p>`;
        $('keySol').onclick=()=>{$('keySol').parentNode.remove();showSolution(item,solPdfs());reportHeight();};
        ready(ok);$('next')?.focus();reportHeight();};
      if(k.kind==='choice'){
        const btns=[...$('qtext').querySelectorAll('.pchoices .choice[data-l]')],multi=k.accepted.some(a=>a.length>1);
        if(!multi)btns.forEach(b=>b.onclick=()=>mark(k.accepted.some(a=>a[0]===b.dataset.l),[b]));
        else{
          btns.forEach(b=>b.onclick=()=>{b.classList.toggle('sel');b.setAttribute('aria-pressed',b.classList.contains('sel'));});
          $('qtext').insertAdjacentHTML('beforeend',`<div class="ansbox" id="keybox"><p class="src">${tr('keyMulti')}</p><button type="button" class="primary" id="keyGo">${tr('check')}</button></div>`);
          $('keyGo').onclick=()=>{const got=btns.filter(b=>b.classList.contains('sel'));if(!got.length)return;const set=got.map(b=>b.dataset.l).sort().join();
            mark(k.accepted.some(a=>[...a].sort().join()===set),got);};
        }
      }else{
        $('qtext').insertAdjacentHTML('beforeend',`<div class="ansbox num" id="keybox"><p class="src">${tr('keyNote')}</p><div class="ansline"><input id="keyAns" autocomplete="off" inputmode="decimal" placeholder="${esc(tr('typeNumber'))}" aria-label="${esc(tr('answer'))}"><button type="button" class="primary" id="keyGo">${tr('check')}</button></div></div>`);
        const go=()=>{const v=parseNum($('keyAns').value);if(!Number.isFinite(v)){$('keyAns').focus();return;}
          mark(k.accepted.some(a=>a.value!=null?Math.abs(v-a.value)<=Math.max(1e-9,0.005*Math.abs(a.value)):v>=a.min-1e-9&&v<=a.max+1e-9));};
        $('keyGo').onclick=go;$('keyAns').onkeydown=e=>{if(e.key==='Enter')go();};
      }
    }
    const job=state.paperJob=(state.paperJob||0)+1;
    paperText(item).then(html=>{
      if(state.paperJob!==job||!$('qtext'))return;
      if(html){$('qtext').innerHTML=html;qText=($('qtext').innerText||'').trim().slice(0,6000);$('app').querySelector('.pwhole')?.remove();if(item.key&&!daily)wireKey();else $('qtext').querySelectorAll('.pchoices button.choice').forEach(b=>b.disabled=true);typeset($('qtext'));$('app').querySelectorAll('[data-pdf]').forEach(b=>b.classList.remove('cur'));}
      else if(pref){$('qtext').remove();$('pdf').hidden=false;showPdf(pref);}else $('qtext').innerHTML=`<p class="src">${tr('failed')}</p>`;
      reportHeight();
    });
    $('app').querySelectorAll('[data-pdf]').forEach(b=>b.onclick=()=>{$('pdf').hidden=false;showPdf(b.dataset.pdf);$('openPdf').href=b.dataset.pdf;$('app').querySelectorAll('[data-pdf]').forEach(x=>x.classList.toggle('cur',x===b));});
    $('quit').onclick=s?s.back||(()=>todayHome()):listHome;
    $('skip').onclick=()=>{if(s?.answered)return;record(item.id,'contest',item.u,item.s,'skip');if(s){s.skipped=(s.skipped||0)+1;s.n--;next();return;}listHome();};
    $('next').onclick=()=>s?next():listHome();
    if(daily){wireDaily(s,item,()=>{});if(!token()||state.plan?.gradeLeft===0)dailyUnrated(s,item);}
    else $('giveup').onclick=()=>{if(s?.answered||W.locked)return;if(s)s.answered=true;W.locked=true;stopPace(pace);
      noteOutcome(item,'wrong');saved.contest.done[item.id]=0;record(item.id,'contest',item.u,item.s,'giveup');if(s?.diag)diagStep(s,0,item);save();
      ['skip','giveup'].forEach(id=>{if($(id))$(id).hidden=true;});
      if(item.key){$('keybox')?.remove();showKey(item.key);}
      ready(false);showSolution(item,solPdfs());$('next').focus();reportHeight();};
    reportHeight();if(embedded)window.parent.postMessage({type:'hl-practice-top'},location.origin);
  }
  /* a textbook problem in the daily set (bookItems): its text and figures from the problem bank, the book's solution on
     request, marked by the learner like a past-paper problem */
  /* "I can't solve this" on a problem-bank problem: its solution in the reader's language, the working box gone */
  async function showBankSolution(bid){
    for(const id of ['writeBtn','written'])if($(id))$(id).hidden=true;
    const box=$('feedback');if(!box)return;
    box.innerHTML=`<p class="feedback bad">${tr('giveUp')}</p><div id="banksol"><p class="src">${tr('loading')}</p></div>`;reportHeight();
    let html;
    try{const j=await bankGet('/api/problem-bank/questions/'+encodeURIComponent(bid)+'/solutions?lang='+bankLang());
      const sols=(j.solutions||[]).map(x=>({x,v:pickVersion(x).main})).filter(o=>o.v?.text);
      html=sols.length?sols.map(({x,v})=>`<section class="solution"><h3>${tr('solution')}${x.authorship==='haslalab_original_draft'?` <small>${tr('draft')}</small>`:''}</h3>${textHtml(v.text)}</section>`).join(''):`<p class="src">${tr('noSol')}</p>`;}
    catch(e){html=`<p class="feedback bad">${tr('failed')}</p>`;}
    if(!$('banksol'))return;$('banksol').innerHTML=html;typeset($('banksol'));reportHeight();
  }
  async function bookShow(item){
    const s=state.session,daily=isDaily(s);
    $('app').innerHTML=`<div class="session${daily?' daily':''}"><p>${tr('loading')}</p></div>`;
    let q;try{q=(await bankGet('/api/problem-bank/questions/'+encodeURIComponent(item.bid)+'?lang='+bankLang())).question;}catch(e){failed(()=>bookShow(item));return;}
    if(state.session!==s||s?.current?.id!==item.id)return;
    const v=pickVersion(q),figs=(q.assets||[]).filter(a=>a.role==='figure'&&/^\/api\/problem-bank\/assets\/a_[0-9a-f]{64}$/.test(a.url||''));
    const fig=a=>`<figure><img src="${BANK_API+a.url}" alt="" loading="lazy"></figure>`,label=item.src+(item.num?' · '+item.num:'');
    $('app').innerHTML=`<div class="session${daily?' daily':''}">
      <div class="shead"><button type="button" class="back" id="quit">${tr('quit')}</button><span class="unitname">${s?esc(s.label||tr('tabToday'))+' · ':''}${esc(item.src)}</span>${item.num?`<span class="lvl">${esc(item.num)}</span>`:''}<span class="lsr ${rband(item.r)}">${item.r}</span>${s?`<span class="progress" aria-hidden="true"><i style="width:${Math.round(100*s.n/Math.max(1,setTotal(s)))}%"></i></span><span class="count">${s.n}/${setTotal(s)}</span>`:''}</div>
      <div class="q" id="qtext">${textHtml(v.main?.text)}</div>
      ${v.alt?`<details class="alt"><summary>${tr('original')}</summary><div class="q">${textHtml(v.alt.text)}</div></details>`:''}
      ${figs.filter(a=>a.placement!=='reference').map(fig).join('')}
      ${figs.some(a=>a.placement==='reference')?`<details class="alt"><summary>${tr('refFig')}</summary>${figs.filter(a=>a.placement==='reference').map(fig).join('')}</details>`:''}
      <div id="sol"></div><div id="feedback"></div>${toolsHtml({id:item.id,kind:'bank'},{noLater:true})}
      <div class="foot"><span class="src">${esc(label)}</span>
        ${daily?dailyFoot():`<span class="footbtns"><button type="button" id="skip">${tr('skip')}</button><button type="button" id="giveup">${tr('giveUp')}</button><button type="button" class="primary" id="next" disabled title="${esc(tr('dWait'))}">${s?s.n>=setTotal(s)?tr('finish'):tr('next'):tr('another')}</button></span>`}</div></div>`;
    typeset($('app'));
    const pace={id:item.id,s:item.s,kind:'bank',r:item.r};startPace(pace);wireTools({id:item.id,kind:'bank'},label);
    $('quit').onclick=s?s.back||(()=>todayHome()):listHome;
    $('skip').onclick=()=>{if(s?.answered)return;record(item.id,'bank',item.u,item.s,'skip');if(s){s.skipped=(s.skipped||0)+1;s.n--;next();return;}listHome();};
    $('next').onclick=()=>s?next():listHome();
    /* marked from the handed-in working, or "I can't solve this" (the book's solution, in the reader's language); no
       self-marking buttons */
    const bItem={id:item.id,kind:'bank'};
    wireWritten(bItem,{source:'bank',mode:'bank',unit:item.u,step:item.s,xpItem:{kind:'contest',s:item.s},open:false,noText:!v.main?.text,
      gradeItem:()=>({id:String(item.bid),source:'bank',q:v.main?.text||''}),
      answered:()=>s?s.answered:W.locked,solve:()=>{saved.bank.done[item.bid]=1;saved.solved[item.id]=item.u;},miss:()=>{saved.bank.done[item.bid]=0;},
      lock:ok=>{if(s)s.answered=true;W.locked=true;stopPace(pace);['skip','giveup'].forEach(id=>{if($(id))$(id).hidden=true;});if(s?.diag)diagStep(s,ok?1:W.bandSeen==='partial'?0.5:0,item);ready(ok);reportHeight();}});
    if(daily){wireDaily(s,item,()=>{});if(!token()||state.plan?.gradeLeft===0)dailyUnrated(s,item);}
    else $('giveup').onclick=()=>{if(s?.answered||W.locked)return;if(s)s.answered=true;W.locked=true;stopPace(pace);
      noteOutcome(item,'wrong');saved.bank.done[item.bid]=0;record(item.id,'bank',item.u,item.s,'giveup');if(s?.diag)diagStep(s,0,item);save();
      ['skip','giveup'].forEach(id=>{if($(id))$(id).hidden=true;});ready(false);showBankSolution(item.bid);$('next').focus();reportHeight();};
    reportHeight();if(embedded)window.parent.postMessage({type:'hl-practice-top'},location.origin);
  }
  async function contestShow(key,skipId,fixed){
    const c=state.contests.find(x=>x.key===key);if(!c){contestHome();return;}
    const items=await contestItems(key);
    const L={ko:langLabel('ko','한국어'),en:langLabel('en','English'),hu:langLabel('hu','Magyar')},safe=u=>PDF_HOST.test(u||'')?u:'';
    const s=fixed?state.session:null;
    let item=null,p;
    if(fixed){item=fixed;p=c.problems.find(x=>x.id===item.pdf);if(!p){next();return;}}
    else if(items.length){
      const open=items.filter(i=>saved.contest.done[i.id]!==1&&i.id!==skipId),pool=open.length?open:items;
      item=pool[Math.floor(Math.random()*pool.length)];p=c.problems.find(x=>x.id===item.pdf);
    }else{
      const open=c.problems.filter(x=>saved.contest.done[x.id]!==1&&x.id!==skipId),pool=open.length?open:c.problems;
      p=pool[Math.floor(Math.random()*pool.length)];
    }
    const doneId=item?item.id:p.id,tItem={id:doneId,kind:'contest',c:key};
    /* the time from the rated paper (EuPhO, Physics Cup, … a problem of most of an hour), the contest's step otherwise */
    await allPaperItems().catch(()=>[]);const pr=state.paperRated?.get(item?.pdf||p.id),paceItem=pr?{id:doneId,kind:'paper',c:key,code:pr.code,r:pr.r}:{id:doneId,s:c.step};
    /* the skill it counts toward: its physics unit (practice/contest-units.json), the contest only for a whole paper */
    const skillUnit=state.contestUnits?.[doneId]||'contest/'+key;
    const solsAll=Object.entries(p.sols||{}).filter(([,u])=>safe(u)),solUrls=solsAll.map(([,u])=>u);
    const all=Object.entries(p.papers).filter(([,u])=>safe(u)),langs=all.filter(([,u])=>!combinedPdf(u,solUrls)),pref=langs.find(([l])=>l===state.lang)||langs[0];
    if(!item&&!pref){if(s){s.n--;next();}else contestHome();return;}
    /* a combined paper (problems with their solutions) stays reachable, but only as a solution */
    const sols=[...solsAll,...all.filter(([l,u])=>combinedPdf(u,solUrls)&&!solsAll.some(([,v])=>bareUrl(v)===bareUrl(u))&&!solsAll.some(([k])=>k===l))];
    /* paper codes read as words: T theory, Ti the invitational round's theory, T1… the first paper; T3 inside a paper is problem 3 */
    const paperName=k=>{const ko=state.lang==='ko',m=String(k||'').match(/^T(\d*)(i?)$/);if(!m)return k;
      const inv=m[2]?(ko?'초청 라운드 ':'Invitational '):'',out=inv+(m[1]?(ko?`이론 ${m[1]}`:`Theory ${m[1]}`):(ko?'이론':'Theory'));return ko?out:tx(out);};
    const probName=k=>{const m=String(k||'').match(/^T?(\d+)$/);return m?(state.lang==='ko'?`${m[1]}번`:tx(`Problem ${m[1]}`)):k;};
    const label=item?`${item.year} · ${paperName(p.key)}${item.key&&item.key!==p.key?' · '+probName(item.key):''}`:`${p.year} · ${paperName(p.key)}`;
    const title=item?.title||p.title||'';
    const blocksHtml=bs=>bs.map(b=>b.f?`<figure><img src="practice/contest/fig/${encodeURIComponent(b.f)}" width="${b.w}" height="${b.h}" alt="" loading="lazy"></figure>`:textHtml(b.t)).join('');
    /* a problem that builds on an earlier one ("see problem 13") carries ctx: that problem's text, folded above it */
    const ctxItem=item?.ctx?items.find(i=>i.id===item.ctx):null;
    const body=item?(ctxItem?`<details class="qctx" open><summary>${tr('ctxPrev').replace('{n}',esc(probName(ctxItem.key)))}</summary>${blocksHtml(ctxItem.b)}</details>`:'')+blocksHtml(item.b):'';
    const daily=isDaily(s);
    $('app').innerHTML=`<div class="session${daily?' daily':''}">
      <div class="shead"><button type="button" class="back" id="quit">${tr('quit')}</button><span class="unitname">${s?esc(s.label||tr('tabToday'))+' · ':''}${esc(nameOf(c.name))}</span>${daily?`<span class="lvl dlv" id="dlv">${esc(dailyText())}</span>${dailyChip(s.current)}`:''}<span class="lvl">${esc(label)}</span>${title?`<span>${esc(title)}</span>`:''}${s?`<span class="progress" aria-hidden="true"><i style="width:${Math.round(100*(s.n-1)/setTotal(s))}%"></i></span><span>${s.n}/${setTotal(s)}</span>`:''}${paceHtml(paceItem)}</div>${diagBanner(s)}
      ${item?`<div class="q" id="qtext">${body}</div>`:''}
      ${pref?`<div class="langrow">${tr('paper')}: ${langs.map(([l,u])=>`<button type="button" class="${!item&&l===pref[0]?'cur':''}" data-pdf="${esc(u)}">${L[l]||l} PDF</button>`).join('')} <a href="${esc(pref[1])}" target="_blank" rel="noopener" id="openPdf">PDF ↗</a></div>`:''}
      <div id="pdf" class="pdf"${item?' hidden':''} role="document" aria-label="${esc(nameOf(c.name))} ${esc(label)}"><p class="src">${tr('loading')}</p></div>
      ${daily?'<div id="hints"></div>':''}<div id="feedback"></div>
      ${toolsHtml(tItem)}
      <div class="foot"><span class="src">${sols.length?`${tr('solution')}: `+sols.map(([l,u])=>`<a href="${esc(u)}" target="_blank" rel="noopener">${L[l]||l} ↗</a>`).join(' · '):tr('noContestSol')}${item?' · '+tr('transcribed'):''}</span>
        ${daily?dailyFoot():item?`<span class="footbtns"><button type="button" id="skip">${tr('skip')}</button><button type="button" id="giveup">${tr('giveUp')}</button><button type="button" class="primary" id="next" disabled title="${esc(tr('dWait'))}">${s?s.n>=setTotal(s)?tr('finish'):tr('next'):tr('another')}</button></span>`:`<span class="footbtns"><button type="button" id="skip">${tr('skip')}</button><button type="button" class="primary" id="good">${tr('solvedIt')}</button><button type="button" id="miss">${tr('missedIt')}</button><button type="button" class="primary" id="next" hidden>${s?s.n>=setTotal(s)?tr('finish'):tr('next'):tr('another')}</button></span>`}</div></div>`;
    startPace(paceItem);wireTools(tItem,nameOf(c.name)+' · '+label);
    wireWritten(tItem,{source:'contest',mode:'contest',unit:skillUnit,step:c.step,xpItem:{kind:'contest',s:c.step},open:!!item&&writtenDefault(true),noText:!item,
      gradeItem:()=>({id:doneId,source:'contest',q:(title?title+'\n\n':'')+[...(ctxItem?ctxItem.b:[]),...item.b].filter(b=>b.t).map(b=>b.t).join('\n\n')}),
      answered:()=>s?s.answered:W.locked,solve:()=>{saved.contest.done[doneId]=1;},miss:()=>{saved.contest.done[doneId]=0;},
      lock:ok=>{if(s)s.answered=true;W.locked=true;['good','miss','skip','giveup'].forEach(id=>{if($(id))$(id).hidden=true;});if(s?.diag)diagStep(s,ok?1:W.bandSeen==='partial'?0.5:0,item);ready(ok);reportHeight();}});
    if(item)typeset($('qtext'));
    /* the transcriptions are Korean: other readers get an AI translation, with the Korean one tap away */
    if(item&&state.lang!=='ko'){
      const job=state.contestJob=(state.contestJob||0)+1,texts=item.b.filter(b=>b.t).map(b=>b.t);
      $('qtext').insertAdjacentHTML('beforebegin',`<p class="src" id="trnote">${tr('translating')}</p>`);
      trWithAsk(texts,$('trnote'),out=>{
        let orig=false;const map=new Map(texts.map((t,i)=>[t,out[i]||t]));
        const paint=()=>{$('qtext').innerHTML=item.b.map(b=>b.f?`<figure><img src="practice/contest/fig/${encodeURIComponent(b.f)}" width="${b.w}" height="${b.h}" alt="" loading="lazy"></figure>`:textHtml(orig?b.t:map.get(b.t))).join('');typeset($('qtext'));
          $('trnote').innerHTML=`${tr('aiTranslated')} · <a href="#" id="trtoggle">${orig?tr('showTranslation'):tr('showOriginal')}</a>`;$('trtoggle').onclick=e=>{e.preventDefault();orig=!orig;paint();};reportHeight();};
        paint();
      },()=>state.contestJob===job&&!!$('qtext')&&!!$('trnote'));
    }
    /* a figure that could not be cut out is described in brackets: point to the paper */
    if(item&&item.b.some(b=>/\[(그림|Figure)[^\]]*\]/.test(b.t||''))&&!item.b.some(b=>b.f))$('qtext').insertAdjacentHTML('beforeend',`<p class="src">${tr('figInPdf')}</p>`);
    $('app').querySelectorAll('[data-pdf]').forEach(b=>b.onclick=()=>{$('pdf').hidden=false;showPdf(b.dataset.pdf);$('openPdf').href=b.dataset.pdf;$('app').querySelectorAll('[data-pdf]').forEach(x=>x.classList.toggle('cur',x===b));});
    if(!item)showPdf(pref[1]);
    $('quit').onclick=s?s.back:contestHome;
    $('skip').onclick=()=>{if(s?.answered)return;record(doneId,'contest',skillUnit,c.step,'skip');if(s){if(daily)flash(tr('dSkipNote')+' →');s.skipped=(s.skipped||0)+1;s.n--;next();return;}contestShow(key,doneId);};
    $('next').onclick=()=>s?next():contestShow(key,doneId);
    const mark=ok=>{if(W.locked&&W.item===tItem)return;W.locked=true;if(s){if(s.answered)return;s.answered=true;if(ok){s.right++;s.xp+=20+5*c.step;}}
      stopPace(paceItem);noteOutcome({id:doneId,kind:'contest',c:key},ok?'right':'wrong');
      saved.contest.done[doneId]=ok?1:0;record(doneId,'contest',skillUnit,c.step,ok?'solved':'missed');if(s?.diag)diagStep(s,ok,item);studied(ok?20+5*c.step:2);['good','miss','skip'].forEach(id=>{if($(id))$(id).hidden=true;});ready(ok);
      $('feedback').innerHTML=`<p class="feedback ${ok?'ok':'bad'}">${ok?'✓ '+tr('solvedIt'):tr('missedIt')}</p>`;reportHeight();};
    if($('good')){$('good').onclick=()=>mark(true);$('miss').onclick=()=>mark(false);
      /* in the placement test a written problem counts as solved only when its working is marked: "I solved it" is not offered */
      if(s?.diag)$('good').hidden=true;}
    /* a daily competition problem is marked from the working; where it cannot be (no account, or no markings left
       today) the learner reads the solution and moves on: no rating, no XP (docs/daily-practice/rating-model.md §3) */
    if(daily){wireDaily(s,item,()=>{});if(!token()||state.plan?.gradeLeft===0)dailyUnrated(s,item);}
    /* a transcribed problem outside the daily set: marked from the working, or given up (its solution shown) */
    else if($('giveup'))$('giveup').onclick=()=>{if(s?.answered||W.locked)return;if(s)s.answered=true;W.locked=true;stopPace(paceItem);
      noteOutcome({id:doneId,kind:'contest',c:key},'wrong');saved.contest.done[doneId]=0;record(doneId,'contest',skillUnit,c.step,'giveup');if(s?.diag)diagStep(s,0,item);save();
      ['skip','giveup'].forEach(id=>{if($(id))$(id).hidden=true;});
      ready(false);contestSolId(item?.pdf,item?.key).catch(()=>'').then(id=>showSolution({id},sols));$('next').focus();reportHeight();};
    reportHeight();if(embedded)window.parent.postMessage({type:'hl-practice-top'},location.origin);
  }


  /* ── today: ten graded problems chosen from the ratings — review of earlier mistakes, the weakest and the
     longest-untouched units at the learner's step, and one stretch problem — plus a textbook and a competition
     suggestion ── */
  async function allExamItems(){
    const index=await loadIndex(),areas=[...new Set(Object.keys(index.counts).map(u=>u.split('/')[0]))];
    return (await Promise.all(areas.map(loadArea))).flat();
  }
  function unitStatus(units){
    const nowS=Date.now()/1000;
    return units.map(u=>{const k=saved.skills[u];const r=k?k.rating:START,days=k?(nowS-k.last_at)/86400:99;
      /* lower is more urgent: a weak rating, few attempts, or a long gap since the last one */
      return{u,k,r,step:ratingStep(r),urgency:r-Math.min(days,30)*4-(k?0:60)+(k&&k.n>=6&&k.right_n/k.n>0.8?80:0)};}).sort((a,b)=>a.urgency-b.urgency);
  }
  /* today's problems (practice-tools.js dailyPlan, docs/daily-practice/rating-model.md §5): due reviews first (a hint's
     "again tomorrow" among them), then problems near the rating that gives the chosen chance of success, within the
     learner's settings, weak units first and a mix of units and formats. The same all day: seeded by learner and day */
  const onceDue=()=>new Set(Object.entries(saved.review).filter(([,r])=>r.once&&r.due<=today()).map(([id])=>id));
  const fmtOf=i=>i.kind==='contest'||i.kind==='paper'||i.kind==='bank'?'written':canType(i)?'short':'mc';
  /* the ways a problem can be shown: choices when it has them, typed when its answer can be checked typed, and any
     problem as written working (marked against its answer and solution); a competition problem only as written */
  const canFmt=(i,f)=>f==='written'?true:i.kind==='contest'||i.kind==='paper'||i.kind==='bank'?false:f==='mc'?hasChoices(i):f==='short'?canType(i):false;
  const todayCount=()=>Math.max(1,Math.min(50,H.mixTotal(prefsNow().mix)||dailyGoal()||10));
  function chooseToday(items){
    const plan=H.dailyPlan(items,{prefs:prefsNow(),count:todayCount(),rLevel:(lv,i)=>fieldR(lv,i),skills:saved.skills,
      due:dueNow(),once:onceDue(),wrong:saved.wrong,recent:saved.recent,solved:solvedMap(),seed:String(saved.profile?.at||'')+'|'+today(),lang:state.lang,fmt:fmtOf,can:canFmt});
    return{chosen:plan.items,status:unitStatus([...new Set(items.map(i=>i.u))]),notes:plan.notes,pool:plan.pool};
  }
  /* the goal line above today's picks: the goal set at sign-up (Settings → Learning changes it), not a picker here */
  function goalBar(){
    const cur=levelsHere().find(L=>L.key===studyLevel());
    return `<nav class="goalbar goalline" aria-label="${esc(tr('goalNow'))}"><span class="glabel">${tr('goalNow')}</span><b class="gnow">${esc(cur?nameOf(cur.name):studyLevel())}</b><a class="gchange" href="/#/me/settings?section=learning" target="_top">${tr('goalChange')}</a><small class="gnote">${tr('goalNote')}${state.goalCarried?' · '+tr('goalCarried'):''}</small></nav>`;
  }
  function wireGoalBar(){}
  /* a change of goal: when the new goal has no rating of its own yet, it starts from the old goal's ratings (each field's,
     kept inside the new goal's range) instead of a fresh placement test; the account hears them as placement verdicts */
  function carryGoal(from,to){
    if(!from||from===to||placedAt(to)||!H.LEVEL_STEPS[to])return false;
    const src=Object.entries(saved.dailyR).filter(([k,d])=>k.startsWith(from+'.')&&Number.isFinite(d?.r)).map(([k,d])=>[k.slice(from.length+1),d.r]);
    const base=saved.dailyR[from];
    const fields=src.length?src:((base?.n|0)>0&&Number.isFinite(base.r)?DIAG_FIELDS.map(f=>[f,base.r]):[]);
    if(!fields.length)return false;
    const [lo,hi]=H.dailyBounds(to),at=Math.floor(Date.now()/1000);
    for(const [f,r0] of fields){const r=Math.round(Math.max(lo,Math.min(hi,r0))*10)/10;
      saved.dailyR[to+'.'+f]={r,n:0,dir:0,at};
      saved.queue.push({item_id:'diag-daily-'+f,mode:'diag',unit:diagUnits(f)[0]||'mechanics/kinematics',step:Math.max(1,Math.min(10,(r-1000)/100)),result:'place',at,ctx:'placement',level:to});}
    saved.dailyR[to]={r:H.dailyComposite(saved.dailyR,to),n:0,dir:0,at};
    return true;
  }
  function setGoal(lv){
    const from=studyLevel();if(!/^L[1-5]$/.test(lv||'')||lv===from&&saved.studyLevel===lv)return;
    if(carryGoal(from,lv))state.goalCarried=true;
    saved.studyLevel=lv;dailyEnsure(lv);delete saved.customOpts?.source;save();scheduleSync();
    try{localStorage.setItem('hlStudyLevel',lv);localStorage.setItem('hlStudyLevelV','2');}catch(e){}
  }
  /* the site's setting (hlStudyLevel, chosen at sign-up and in Settings) is the goal; follow it when it changed */
  function followSiteGoal(){try{const v=localStorage.getItem('hlStudyLevel')||'';if(/^L[1-5]$/.test(v)&&v!==studyLevel())setGoal(v);}catch(e){}}
  async function todayHome(){
    /* the first visit: the four level cards, then the first problem (the full questions stay in Settings) */
    if(!saved.profile){quickStart();return;}
    followSiteGoal();
    state.mode='today';state.session=null;paintTabs();paintStats();tellUnit('');
    /* the first daily problems wait for the placement test at this level: each field gets its rating first */
    if(!placedAt(studyLevel())){
      $('app').innerHTML=`${goalBar()}<section class="session diagcard"><p class="eyebrow">${tr('diagFirst')}</p><h2>${tr('diagTitle')}</h2><p class="src">${tr('diagBody')}</p>
        <div class="actions"><button type="button" class="primary" id="diagGo">${diagSaved(studyLevel())?tr('diagResume').replace('{n}',diagSaved(studyLevel()).n):tr('diagStart')}</button></div></section>`;
      $('diagGo').onclick=()=>diagStart();wireGoalBar();reportHeight();return;}
    $('app').innerHTML=`<p>${tr('loading')}</p>`;
    let items;try{items=await startPool();}catch(e){failed(todayHome);return;}
    const {chosen,status,notes,pool}=chooseToday(items);
    const why={review:tr('whyReview'),weak:tr('whyWeak'),stretch:tr('whyStretch'),new:tr('whyNew')};
    const counts=chosen.reduce((m,i)=>(m[i.why]=(m[i.why]||0)+1,m),{});
    const weakUnits=[...new Set(chosen.filter(i=>i.why==='weak').map(i=>i.u))];
    /* textbook: the field whose area rating is lowest; competition: the one closest to the learner's best step */
    const areaRating=a=>saved.skills[a+'/*']?.rating??(()=>{const ks=Object.values(saved.skills).filter(k=>k.unit.startsWith(a+'/'));return ks.length?ks.reduce((x,k)=>x+k.rating,0)/ks.length:START;})();
    const field=[...BANK_FIELDS].sort((x,y)=>areaRating(BANK_AREA[x[0]])-areaRating(BANK_AREA[y[0]]))[0];
    const fieldStars=Math.max(1,Math.min(5,ratingStep(areaRating(BANK_AREA[field[0]]))-3));
    const best=Math.max(START,...Object.values(saved.skills).map(k=>k.rating)),bestStep=ratingStep(best);
    let contests=state.contests;try{if(!contests)contests=await loadContests();}catch(e){contests=[];}
    const contest=[...contests].sort((a,b)=>Math.abs(a.step-(bestStep+3))-Math.abs(b.step-(bestStep+3)))[0];
    /* skills by the physics units everyone uses; older records filed under a contest's name are left out */
    const top=status.filter(x=>x.k&&!String(x.u).startsWith('contest/')).sort((a,b)=>a.r-b.r);
    const answers=Object.values(saved.skills).reduce((n,k)=>n+(k.n||0),0);
    const lvNow=studyLevel(),fieldsNow=Object.entries(saved.dailyR).filter(([k,d])=>k.startsWith(lvNow+'.')&&Number.isFinite(d?.r)).map(([k,d])=>[k.slice(lvNow.length+1),d.r]);
    const placeCard=fieldsNow.length?`<p class="src dfields">${tr('diagFields')}: ${fieldsNow.map(([f,r])=>`${esc(rAreaName(f))} <b>${H.shownRating(r)}</b>`).join(' · ')}</p>`:'';
    const due=dueNow().length;
    const dueCard=due?`<button type="button" class="area unit duecard" id="dueGo"><span class="name"><b>${tr('dueCard')}</b><small>${tr('dueToday')} ${due} · ${tr('startReview')}</small></span><span>→</span></button>`:'';
    $('app').innerHTML=`${goalBar()}<div id="draftHome"></div>${placeCard}${dueCard}<section class="session today">
        <h2>${tr('todayTitle')} <a href="#" class="src" id="editProfile">${tr('editProfile')}</a> <button type="button" class="mini" id="dSetBtn" aria-expanded="${!!state.dSetOpen}" aria-controls="dSetBox">⚙ ${tr('dSet')}</button></h2>
        <div id="dSetBox"></div>
        <p class="dlvline"><span class="tag">${esc(dailyText())}</span> <span class="src">${esc(tr('dDiffNote').replace('{p}',Math.round(100*H.DIFF_P[prefsNow().diff])))}</span></p>
        ${notes.length?`<p class="src dnote" id="dNote">${tr('dLoosened')}: ${notes.map(n=>tr('dL_'+n)).join(', ')}</p>`:''}
        <p class="src">${Object.entries(counts).map(([k,n])=>`${why[k]} ${n}`).join(' · ')}${weakUnits.length?` · ${tr('focus')}: ${weakUnits.map(u=>esc(unitPlace(u))).join(', ')}`:''}</p>
        <p class="dmixline">${esc(mixLine(prefsNow().mix))}</p>
        <ol class="todaylist">${chosen.map(i=>{const L=H.probLabel(probOf(i),state.lang==='ko'?'ko':'en');return `<li><span class="tag ${i.why}">${why[i.why]}</span>${i.dfmt?` <span class="dfmt f-${i.dfmt}">${tr('dFmtTag_'+i.dfmt)}</span>`:''} ${esc(itemPlace(i))} <small class="dprob d-${L.band}">${esc(tx(L.word))} · ${L.pct}%</small></li>`;}).join('')}</ol>
        <div class="actions"><button type="button" class="primary" id="startToday"${chosen.length?'':' disabled'}>${tr('startToday')}</button>${window.HL_SHARE?HL_SHARE.embedButton('daily',state.lang,'mini'):''}</div>
      </section>
      <div class="areas suggest">
        <button type="button" class="area unit" id="sugBank"><span class="name"><b>${tr('tabBank')}</b><small>${esc(state.lang==='ko'?field[1]:tx(field[2]))} · ${'★'.repeat(fieldStars)}</small></span><span>→</span></button>
        ${contest?`<button type="button" class="area unit" id="sugContest"><span class="name"><b>${tr('tabContest')}</b><small>${esc(nameOf(contest.name))} · ${tr('step')} ${contest.step}</small></span><span>→</span></button>`:''}
      </div>
      ${top.length?`<section class="area skills"><h2>${tr('mySkills')}</h2><table><thead><tr><th>${tr('unit')}</th><th>${tr('step')}</th><th>${tr('accuracy')}</th><th>${tr('mastery')}</th></tr></thead><tbody>${top.slice(0,12).map(x=>{const m=mastery(x.k);return`<tr><td>${esc(unitPlace(x.u))}</td><td>${x.step} <span class="lv lv${levelOf(x.step)}">${tr(LEVELS[levelOf(x.step)])}</span></td><td>${Math.round(100*x.k.right_n/Math.max(1,x.k.n))}% <small>(${x.k.n})</small></td><td class="mast${m.sure?'':' unsure'}" title="${m.sure?'':esc(tr('masteryFew'))}"><span class="mbar"><i style="width:${m.pct}%"></i></span> ${m.pct}</td></tr>`}).join('')}</tbody></table></section>`:`<p class="src">${tr('noSkills')}</p>`}
      ${reviewBlock()}${settingsHtml()}`;
    if($('dueGo'))$('dueGo').onclick=e=>{e.preventDefault();$('reviewBlock')?.scrollIntoView({block:'start',behavior:'smooth'});};wireSettings(todayHome);wireReview(todayHome);wireGoalBar();
    $('startToday').onclick=()=>startTodaySession(chosen,pool);
    $('dSetBtn').onclick=()=>{state.dSetOpen=!state.dSetOpen;paintDailySettings();};if(state.dSetOpen)paintDailySettings();
    $('sugBank').onclick=()=>{state.bankField=field[0];bankStart(field[0],fieldStars);};
    $('editProfile').onclick=e=>{e.preventDefault();startHome(true);};
    if($('sugContest'))$('sugContest').onclick=()=>{paintTabs();contestShow(contest.key);};
    reportHeight();
    draftHomeCard(todayHome);
  }
  /* ── "오늘의 문제 설정": levels, sources, units, formats, difficulty, review share, problems a day, time per problem and
     source language. Saved to the account (POST /api/me/learner/daily) and on this device; saving picks today's set
     again. The problems a day are the daily goal (1–50, the goal's own rules) ── */
  const chk=(name,value,on,label)=>`<label class="dchk"><input type="checkbox" name="${name}" value="${esc(value)}"${on?' checked':''}><span>${esc(label)}</span></label>`;
  const mixLine=m=>tr('dMixLine').replace('{mc}',m?.mc|0).replace('{short}',m?.short|0).replace('{written}',m?.written|0);
  function readDailyForm(){
    const f=$('dSetForm');if(!f)return prefsNow();
    const vals=n=>[...f.querySelectorAll(`input[name="${n}"]`)],on=n=>vals(n).filter(x=>x.checked).map(x=>x.value),off=n=>vals(n).filter(x=>!x.checked).map(x=>x.value);
    const prev=state.dSetDraft||prefsNow();
    return H.cleanDailyPrefs({levels:on('dl'),off:[...prev.off.filter(k=>!vals('ds').some(x=>x.value===k)),...off('ds')],units:[],unitsOff:off('du'),formats:H.PREF_FORMATS.filter(x=>Number($('dm_'+x)?.value)>0),mix:Object.fromEntries(H.PREF_FORMATS.map(x=>[x,Number($('dm_'+x)?.value)||0])),
      diff:f.querySelector('input[name="dd"]:checked')?.value,review:Number($('dRev').value),time:Number($('dTime').value),lang:$('dLang').value,at:prev.at});
  }
  async function paintDailySettings(){
    const box=$('dSetBox');if(!box)return;$('dSetBtn')?.setAttribute('aria-expanded',String(!!state.dSetOpen));
    if(!state.dSetOpen){box.innerHTML='';state.dSetDraft=null;reportHeight();return;}
    await Promise.all([loadTracks().catch(()=>[]),loadContests().catch(()=>[])]);
    const P=state.dSetDraft||prefsNow(),levels=P.levels.length?P.levels:[studyLevel()],count=Number($('dCount')?.value)||todayCount();
    const srcs=new Map();
    for(const L of levelsHere().filter(L=>levels.includes(L.key))){
      if(L.calc)srcs.set('calc',tr('dSrc_calc'));
      for(const t of L.tracks)srcs.set('track:'+t,nameOf(state.tracks?.find(x=>x.key===t)?.name)||t);
      for(const c of L.contests)srcs.set('contest:'+c,nameOf(state.contests?.find(x=>x.key===c)?.name)||c);
    }
    const times=[0,1,2,3,5,10,15,20,30];
    box.innerHTML=`<form class="dset" id="dSetForm"><p class="src">${tr('dSetNote')}</p>
      <fieldset><legend>${tr('dSetLevels')}</legend><div class="dchks">${levelsHere().map(L=>chk('dl',L.key,levels.includes(L.key),L.key.slice(1)+' · '+nameOf(L.name))).join('')}</div></fieldset>
      <fieldset><legend>${tr('dSetSources')}</legend><div class="dchks">${[...srcs].map(([k,n])=>chk('ds',k,!P.off.includes(k),n)).join('')}</div></fieldset>
      <fieldset><legend>${tr('dSetFormats')}</legend><div class="dmix">${H.PREF_FORMATS.map(f=>`<label>${tr('dFmt_'+f)} <input type="number" id="dm_${f}" min="0" max="${H.MIX_MAX}" step="1" inputmode="numeric" value="${(P.mix||{})[f]|0}"></label>`).join('')}<output id="dMixOut">${esc(tr('dMixTotal').replace('{n}',H.mixTotal(P.mix)))}</output></div>
        <p class="src">${tr('dMixNote')}</p></fieldset>
      <fieldset><legend>${tr('dSetDiff')}</legend><div class="dseg" role="radiogroup">${H.PREF_DIFFS.map(d=>`<label><input type="radio" name="dd" value="${d}"${P.diff===d?' checked':''}><span>${tr('dDiff_'+d)} <small>${Math.round(100*H.DIFF_P[d])}%</small></span></label>`).join('')}</div>
        <p class="src">${esc(tr('dDiffNote').replace('{p}',Math.round(100*H.DIFF_P[P.diff])))}</p></fieldset>
      <div class="drow"><label>${tr('dSetCount')} <input type="number" id="dCount" min="1" max="50" step="1" value="${count}" inputmode="numeric"></label>
        <label>${tr('dSetReview')} <input type="range" id="dRev" min="0" max="50" step="5" value="${P.review}"> <output id="dRevOut">${P.review}%</output></label>
        <label>${tr('dSetTime')} <select id="dTime">${times.map(t=>`<option value="${t}"${P.time===t?' selected':''}>${t?esc(tr('dMin').replace('{n}',t)):tr('dTimeOff')}</option>`).join('')}</select></label>
        <label>${tr('dSetLang')} <select id="dLang">${H.PREF_LANGS.map(l=>`<option value="${l}"${P.lang===l?' selected':''}>${tr('dLang_'+l)}</option>`).join('')}</select></label></div>
      <details class="alt dunits"${P.unitsOff.length?' open':''}><summary>${tr('dSetUnits')}${P.unitsOff.length?` <small>(−${P.unitsOff.length})</small>`:''}</summary>
        ${P_AREAS().map(a=>`<fieldset><legend>${esc(areaName(a))}</legend><div class="dchks">${a.subtopics.map(sub=>{const k=a.key+'/'+sub.key;return chk('du',k,!P.unitsOff.includes(k),unitName(k));}).join('')}</div></fieldset>`).join('')}</details>
      <div class="actions start"><button type="submit" class="primary" id="dSetSave">${tr('dSetSave')}</button><button type="button" id="dSetClose">${tr('dSetClose')}</button><span class="src" id="dSetMsg" role="status"></span></div></form>`;
    const f=$('dSetForm');
    $('dRev').oninput=()=>{$('dRevOut').textContent=$('dRev').value+'%';};
    for(const x of H.PREF_FORMATS)$('dm_'+x).oninput=()=>{const n=H.PREF_FORMATS.reduce((a,y)=>a+Math.max(0,Number($('dm_'+y).value)||0),0);$('dMixOut').textContent=tr('dMixTotal').replace('{n}',n);$('dSetSave').disabled=n<1;};
    f.querySelectorAll('input[name="dl"]').forEach(x=>x.onchange=()=>{state.dSetDraft=readDailyForm();paintDailySettings();});
    f.querySelectorAll('input[name="dd"]').forEach(x=>x.onchange=()=>{f.querySelector('.dseg+.src').textContent=tr('dDiffNote').replace('{p}',Math.round(100*H.DIFF_P[x.value]));});
    $('dSetClose').onclick=()=>{state.dSetOpen=false;paintDailySettings();};
    f.onsubmit=async e=>{
      e.preventDefault();const v=readDailyForm(),g=Math.floor(Number($('dCount').value));
      v.at=Math.floor(Date.now()/1000);saved.dailyPrefs=v;state.dSetDraft=null;
      let msg=tr('dSetLocal');$('dSetSave').disabled=true;
      if(LF()?.isDailyGoal?.(g)??(g>=1&&g<=50)){if(token()&&state.learner?.country){try{const r=await api('/api/me/learner','PUT',{country:state.learner.country,daily_goal:g});if(r?.country)state.learner=r;}catch(err){}}
        else{saved.dailyGoal=g;if(saved.profile)saved.profile.daily=g;}}
      if(token()){try{const r=await api('/api/me/learner/daily','POST',{prefs:v});if(r?.daily_prefs){state.learnerPrefs=r.daily_prefs;saved.dailyPrefs=r.daily_prefs;}msg=tr('dSetSaved');}catch(err){msg=tr('dSetFail');}}
      save();state.dSetOpen=false;todayHome();flash(msg);
    };
    reportHeight();
  }
  const P_AREAS=()=>P.AREAS||[];
  /* after a reload or a crash: the newest unsent working, one tap from where it was */
  async function draftHomeCard(back){
    const d=await Drafts.latest().catch(()=>null),box=$('draftHome');
    if(!d||!box||!['exam','track','contest'].includes(d.meta?.k))return;
    box.innerHTML=`<div class="draftbar home"><span><b>${tr('dHome')}</b><small>${esc(d.t||d.id)} · ${draftSummary(d)}</small></span><span class="dbtns"><button type="button" class="primary" id="dhGo">${tr('dResume')}</button><button type="button" id="dhDrop">${tr('dDrop')}</button></span></div>`;
    $('dhDrop').onclick=()=>{Drafts.del(d.id);box.innerHTML='';reportHeight();};
    $('dhGo').onclick=async()=>{
      $('app').innerHTML=`<p>${tr('loading')}</p>`;
      await loadContests().catch(()=>{});
      const items=await resolveItems([d.id],{[d.id]:d.meta});
      if(!items.length){Drafts.del(d.id);back();return;}
      state.autoResume=d.id;runSet({items,label:tr('dHome'),back,again:back});
    };
    reportHeight();
  }

  /* ── typed answers (math-input.js): a number or a formula entered on a calculator keypad, no LaTeX. A problem whose
     correct choice is a number or a formula is answered this way; a concept question keeps its choices. The choices stay
     one tap away as a hint. ── */
  const MI=()=>window.HL_MATH;
  /* tolerance: 1 %, or less when a wrong choice lies closer than 2 % to the answer */
  function tolFor(ans,choices){
    let tol=ans.tol??0.01;
    for(const c of choices||[]){const d=c&&MI().answerOf(c);if(d&&d.kind==='num'&&d.value!==ans.value&&ans.value)tol=Math.min(tol,Math.abs(d.value-ans.value)/Math.abs(ans.value)/2);}
    return tol;
  }
  function freeOfTrack(item){
    if(!MI())return null;
    if(item.type==='num')return{kind:'num',value:item.answer.value,unit:item.answer.unit||'',tol:item.answer.tol,tex:String(item.answer.value)};
    const a=MI().answerOf(item.choices[item.answer]);if(!a)return null;
    if(a.kind==='num')a.tol=tolFor(a,item.choices.filter((c,i)=>i!==item.answer));
    return a;
  }
  const choiceText=c=>c.c.filter(b=>b.p).map(b=>segText(b.p)).join(' ');
  function freeOfExam(item){
    if(!MI()||item.ch.some(c=>c.c.some(b=>b.f)))return null;
    const right=item.ch.find(c=>c.n===item.a);if(!right)return null;
    const a=MI().answerOf(choiceText(right));if(!a)return null;
    if(a.kind==='num')a.tol=tolFor(a,item.ch.filter(c=>c!==right).map(choiceText));
    return a;
  }
  const KEYS=[['7','8','9','÷','⌫'],['4','5','6','×','('],['1','2','3','−',')'],['0','.','π','+','^'],['√','×10ⁿ','frac','←','→']];
  const KEY_IN={'÷':'/','×':'*','−':'-','√':'sqrt(','×10ⁿ':'*10^(','π':'π','frac':')/('};
  /* a number answer's keys: ×10ⁿ writes the e of 3e8 */
  const NUM_KEYS=[['7','8','9','⌫'],['4','5','6','←'],['1','2','3','→'],['0','.','−','e']];
  /* the formula box: MathLive (vendor/mathlive, MIT) shows the answer as it is written, fractions and roots in place; a
     palette in tabs (this problem's symbols, operations, greek letters, trig and logs) inserts with the empty boxes to
     fill; the conditions say what the symbols may be (the checker tries positive values). A number keeps a plain box
     with its unit. Until MathLive has loaded, or where it cannot, the calculator keypad below is used. */
  let mlP=null;
  function ensureMathLive(){
    if(window.MathfieldElement)return Promise.resolve(true);if(mlP)return mlP;
    return mlP=new Promise(res=>{const sc=document.createElement('script');sc.src='vendor/mathlive/mathlive.min.js?v=0.111.4';sc.defer=true;
      sc.onload=()=>{try{MathfieldElement.fontsDirectory=new URL('vendor/mathlive/fonts/',location.href).href;MathfieldElement.soundsDirectory=null;MathfieldElement.plonkSound=null;}catch(e){}res(!!window.MathfieldElement);};
      sc.onerror=()=>res(false);document.head.appendChild(sc);});
  }
  const MF_OPS=[['+','+'],['−','-'],['×','\\times'],['÷','\\div'],['a⁄b','\\frac{#@}{#?}'],['xⁿ','#@^{#?}'],['xₙ','#@_{#?}'],['√','\\sqrt{#0}'],['ⁿ√','\\sqrt[#?]{#0}'],
    ['×10ⁿ','\\times10^{#?}'],['(',' \\left(#0\\right)'],['|x|','\\left|#0\\right|'],['π','\\pi'],['eˣ','\\exp\\left(#0\\right)'],['ln','\\ln\\left(#0\\right)'],['log₁₀','\\log_{10}\\left(#0\\right)']];
  const MF_GREEK=['alpha','beta','gamma','delta','epsilon','theta','lambda','mu','nu','rho','sigma','tau','phi','omega','Delta','Omega'];
  const MF_TRIG=['sin','cos','tan','arcsin','arccos','arctan'].map(f=>[f,`\\${f}\\left(#0\\right)`]).concat([['°','^{\\circ}']]);
  function mfPalette(vs){
    const btn=(label,tex,cls)=>`<button type="button" class="mfk${cls?' '+cls:''}" data-tex="${esc(tex)}">${label}</button>`;
    const sym=vs.map(v=>btn(math(MI().texVar(v)),MI().texVar(v),'sym')),ops=MF_OPS.map(([l,t])=>btn(esc(l),t)),gr=MF_GREEK.map(g=>btn(MI().GREEK_CHAR[g]||g,'\\'+g)),tr2=MF_TRIG.map(([l,t])=>btn(esc(l),t));
    const dig=['7','8','9','4','5','6','1','2','3','0','.'].map(d=>btn(d,d,'dig')).concat([btn('×10ⁿ','\\times10^{#?}'),btn('−','-')]);
    const touch=matchMedia('(pointer:coarse)').matches;
    const tabs=[dig,sym,ops,gr,tr2],names=['123',...tr('mfTabs')],first=touch?0:vs.length?1:2;
    return `<div class="keypad mfpal"><div class="mftabs" role="tablist">${names.map((n,i)=>tabs[i].length?`<button type="button" role="tab" class="mftab" data-tab="${i}" aria-selected="${i===first}">${esc(n)}</button>`:'').join('')}
      <button type="button" class="mfk op mfdel" data-cmd="deleteBackward" aria-label="${tr('mfBack')}">⌫</button></div>
      ${tabs.map((t,i)=>t.length?`<div class="mfkeys" role="tabpanel" data-pane="${i}"${i===first?'':' hidden'}>${t.join('')}</div>`:'').join('')}</div>`;
  }
  function answerBox(free){
    const ml=free.kind==='expr'&&!!window.MathfieldElement&&!state.noMathLive;
    /* a phone or a tablet gets the page's own number keys: the system keyboard does not always open inside the embedded page */
    if(free.kind==='num'){const touch=matchMedia('(pointer:coarse)').matches;
      return `<div class="ansbox num" id="ansbox">
      <div class="ansline"><input id="ans" autocomplete="off" autocapitalize="off" spellcheck="false" inputmode="${touch?'none':'decimal'}" placeholder="${tr('typeNumber')}" aria-label="${tr('answer')}">${free.unit?`<span class="unitlbl">${unitHtml(free.unit)}</span>`:''}<button type="button" class="primary" id="ansgo">${tr('check')}</button></div>
      <div class="anspreview" id="anspreview" aria-live="polite"></div><div class="keypad numpad" role="group" aria-label="${tr('keypad')}"${touch?'':' hidden'}>${NUM_KEYS.map(r=>`<div class="keyrow">${r.map(k=>`<button type="button" data-k="${k}"${/[⌫←→]/.test(k)?' class="op"':''}>${k==='e'?'×10ⁿ':k}</button>`).join('')}</div>`).join('')}</div><p class="src ansnote">${tr('numHelp')}</p></div>`;}
    if(ml){const vs=free.vars||[];
      return `<div class="ansbox mf" id="ansbox">
        ${vs.length?`<p class="anscond"><b>${tr('mfCond')}</b> ${vs.map(v=>math(MI().texVar(v)+'>0')).join(', ')} <span class="src">(${tr('mfPos')})</span></p>`:''}
        <div class="ansline"><math-field id="ans" math-virtual-keyboard-policy="manual" aria-label="${tr('answer')}" placeholder="\\text{${esc(tr('mfPh'))}}"></math-field>${free.unit?`<span class="unitlbl">${unitHtml(free.unit)}</span>`:''}<button type="button" class="primary" id="ansgo">${tr('check')}</button></div>
        <div class="anspreview" id="anspreview" aria-live="polite"></div>${mfPalette(vs)}<p class="src ansnote">${tr('mfHelp')}</p></div>`;}
    ensureMathLive();
    const vs=free.kind==='expr'?free.vars:[],show=v=>{const[n,s]=v.split('_');return (MI().GREEK_CHAR[n]||n)+(s?`<sub>${esc(s)}</sub>`:'');};
    const ins=v=>{const[n,s]=v.split('_');return (MI().GREEK_CHAR[n]||n)+(s?'_'+s:'');};
    return `<div class="ansbox" id="ansbox">
      <div class="ansline"><input id="ans" autocomplete="off" autocapitalize="off" spellcheck="false"${matchMedia('(pointer:coarse)').matches?' inputmode="none"':''} placeholder="${tr(free.kind==='num'?'typeNumber':'typeFormula')}" aria-label="${tr('answer')}">${free.unit?`<span class="unitlbl">${unitHtml(free.unit)}</span>`:''}<button type="button" class="primary" id="ansgo">${tr('check')}</button></div>
      <div class="anspreview" id="anspreview" aria-live="polite"></div>
      <div class="keypad" role="group" aria-label="${tr('keypad')}">${vs.length?`<div class="keyrow vars">${vs.map(v=>`<button type="button" data-k="${esc(ins(v))}">${show(v)}</button>`).join('')}</div>`:''}
        ${KEYS.map(r=>`<div class="keyrow">${r.map(k=>`<button type="button" data-k="${k}"${/[⌫←→]/.test(k)?' class="op"':''}>${k==='frac'?'a⁄b':k}</button>`).join('')}</div>`).join('')}</div>
      <p class="src ansnote">${tr('typeHelp')}</p></div>`;
  }
  /* wires the box: the formula field or the plain box; Enter or the button checks it, once */
  function wireAnswer(free,onDone){
    const inp=$('ans'),pv=$('anspreview'),box=$('ansbox'),mf=inp.tagName==='MATH-FIELD';
    const read=()=>mf?MI().fromLatex(inp.getValue('latex-unstyled')||''):inp.value.trim();
    if(mf){
      try{inp.menuItems=[];inp.inlineShortcuts={...inp.inlineShortcuts,pi:'\\pi',sqrt:'\\sqrt{#?}'};}catch(e){}
      /* MathLive's own keyboard would open at the bottom of the embedded page, out of sight: the palette below is the keypad */
      try{inp.mathVirtualKeyboardPolicy='manual';}catch(e){}
      inp.addEventListener('focusin',()=>{try{window.mathVirtualKeyboard?.hide();}catch(e){}});
      box.querySelectorAll('.mftab').forEach(t=>t.onclick=()=>{box.querySelectorAll('.mftab').forEach(x=>x.setAttribute('aria-selected',String(x===t)));
        box.querySelectorAll('.mfkeys').forEach(p=>p.hidden=p.dataset.pane!==t.dataset.tab);reportHeight();});
      box.querySelectorAll('[data-tex]').forEach(b=>b.onclick=()=>{inp.insert(b.dataset.tex,{selectionMode:'placeholder',focus:true,format:'latex'});pv.innerHTML='';});
      box.querySelector('[data-cmd]').onclick=()=>{inp.executeCommand('deleteBackward');inp.focus();};
      inp.addEventListener('input',()=>{pv.innerHTML='';});
      inp.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();go();}},{capture:true});
    }else{
      const paint=()=>{const v=inp.value.trim();if(!v){pv.innerHTML='';return;}if(free.kind==='num'){pv.innerHTML='';return;}const t=MI().preview(v);pv.innerHTML=t?math(t):`<span class="src">${tr('notYet')}</span>`;reportHeight();};
      const put=t=>{const a=inp.selectionStart??inp.value.length,b=inp.selectionEnd??a;inp.value=inp.value.slice(0,a)+t+inp.value.slice(b);const p=a+t.length;inp.setSelectionRange?.(p,p);paint();};
      box.querySelectorAll('[data-k]').forEach(btn=>btn.onclick=()=>{
        const k=btn.dataset.k,a=inp.selectionStart??inp.value.length;
        if(k==='⌫'){if(a>0){inp.value=inp.value.slice(0,a-1)+inp.value.slice(a);inp.setSelectionRange?.(a-1,a-1);}paint();}
        else if(k==='←')inp.setSelectionRange?.(Math.max(0,a-1),Math.max(0,a-1));
        else if(k==='→')inp.setSelectionRange?.(a+1,a+1);
        else if(k==='frac'){inp.value='('+inp.value+')/(';inp.setSelectionRange?.(inp.value.length,inp.value.length);paint();}
        else put(KEY_IN[k]??k);
        if(!matchMedia('(pointer:coarse)').matches)inp.focus();
      });
      inp.oninput=paint;inp.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();go();}};
    }
    let done=false;
    /* MathLive arrived after the box was drawn: the formula field takes the box's place while nothing is typed yet */
    let touched=false;box.addEventListener('pointerdown',()=>{touched=true;},{once:true,passive:true});
    if(!mf&&free.kind==='expr'&&!state.noMathLive&&!window.MathfieldElement)ensureMathLive().then(ok=>{
      if(!ok||done||touched||!box.isConnected||inp.value.trim())return;const t=document.createElement('div');t.innerHTML=answerBox(free);box.replaceWith(t.firstElementChild);wireAnswer(free,onDone);reportHeight();});
    function go(){
      if(done)return;let v;try{v=read();}catch(e){pv.innerHTML=`<span class="numerr">${tr(mf?'mfIncomplete':'notYet')}</span>`;reportHeight();return;}
      if(!v)return;
      const r=MI().check(v,free,free.tol??0.01);
      if(r.error==='syntax'){pv.innerHTML=`<span class="numerr">${tr(mf?'mfIncomplete':'notYet')}</span>`;reportHeight();return;}
      if(r.error==='vars'){pv.innerHTML=`<span class="numerr">${tr(free.kind==='num'?'onlyNumber':'unknownVar')}${r.extra?': '+esc(r.extra.join(', ')):''}</span>`;reportHeight();return;}
      done=true;if(mf){inp.readOnly=true;inp.blur();}else inp.disabled=true;$('ansgo').disabled=true;box.classList.add(r.ok?'right':'wrong');box.querySelector('.keypad').hidden=true;
      /* a wrong answer says how it is off when that is telling (close, sign, power of ten), never what the answer is */
      if(!r.ok&&MI().grade){const g=MI().grade(v,free,free.tol??0.01),why=MI().STATES[g.state];if(why&&['close','sign','units'].includes(g.state))pv.innerHTML=`<span class="numerr">${esc(state.lang==="ko"?why[0]:tx(why[1]))}</span>`;}
      onDone(r.ok);reportHeight();
    }
    $('ansgo').onclick=go;
  }
  /* a unit as it is printed: m/s^2 → m/s², kg*m → kg·m, \\Omega → Ω (plain HTML, so it shows before KaTeX loads) */
  const SUPS={'-':'⁻',0:'⁰',1:'¹',2:'²',3:'³',4:'⁴',5:'⁵',6:'⁶',7:'⁷',8:'⁸',9:'⁹'},UNIT_SYM={Omega:'Ω',mu:'μ',circ:'°',degree:'°',AA:'Å',hbar:'ℏ',cdot:'·',times:'×',pi:'π',epsilon:'ε',varepsilon:'ε',lambda:'λ'};
  const unitHtml=u=>esc(String(u||'').replace(/\\text\{([^}]*)\}|\\mathrm\{([^}]*)\}/g,(m,a,b)=>a??b).replace(/\\([A-Za-z]+)\s*/g,(m,k)=>UNIT_SYM[k]||k).replace(/\s*\*\s*/g,'·')).replace(/\^(?:\{\s*([^}]*?)\s*\}|([−-]?[0-9]+))/g,(m,a,b)=>{const e=(a??b).replace(/−/g,'-');return /^-?[0-9]+$/.test(e)?[...e].map(c=>SUPS[c]).join(''):'^('+e+')';});
  const freeAnswerTex=free=>`${math(free.tex)}${free.unit?' '+unitHtml(free.unit):''}`;

  /* ── levels: a unit's step reads as a level name; all XP together gives a tier, like a competitive-programming judge ── */
  const LEVELS=['lvBeginner','lvFamiliar','lvProficient','lvMaster'];
  /* unit mastery on 0–100: rating 1000 (step 0) is 0, 2000 (step 10, the top) is 100; under 5 answers it is a guess */
  const mastery=k=>({pct:Math.max(0,Math.min(100,Math.round(((k?.rating??START)-1000)/10))),sure:(k?.n||0)>=5});
  const levelOf=step=>step<=2?0:step<=4?1:step<=6?2:3;
  const TIERS=[[0,'Bronze'],[500,'Silver'],[2000,'Gold'],[6000,'Platinum'],[15000,'Diamond'],[40000,'Ruby']];
  const tierOf=xp=>[...TIERS].reverse().find(t=>xp>=t[0]);
  function diagBanner(s){
    const d=s?.diag;if(!d)return '';const f=d.area||d.areas[0];
    return `<div class="diagnow"><span class="dfield">${esc(rAreaName(f))}</span><span class="dcount">${tr('diagFieldN').replace('{k}',d.total+1).replace('{n}',H.DIAG_MAX)}</span>
      <ol class="dsteps">${d.areas.map(a=>{const v=d.st[a];return `<li class="${a===f?'now':v.n?'done':''}">${esc(rAreaName(a))}${v.n?` <small>±${Math.round(v.rd)}</small>`:''}</li>`;}).join('')}</ol></div>`;
  }
  function sessionHead(s,item){
    const name=s.diag?tr('diagTitle'):s.assignment?s.label:s.fixed?(s.label||tr('tabToday'))+' · '+unitName(item.u):s.mode==='track'?s.label:unitName(s.unit);
    const total=setTotal(s);
    /* the placement test names the field being measured, and shows every field with the ones done and the one now */
    if(s.diag)return `<div class="shead"><button type="button" class="back" id="quit">${tr('quit')}</button><span class="unitname">${esc(name)}</span><span class="progress" aria-hidden="true"><i style="width:${Math.round(100*(s.n-1)/total)}%"></i></span><span>${s.n}/${total}</span>${paceHtml(item)}</div>${diagBanner(s)}`;
    return `<div class="shead"><button type="button" class="back" id="quit">${tr('quit')}</button><span class="unitname">${esc(name)}</span>${isDaily(s)?`<span class="lvl dlv" id="dlv">${esc(dailyText())}</span>${dailyChip(item)}`:`<span class="lvl">${tr('step')} ${item.s}</span>`}<span class="progress" aria-hidden="true"><i style="width:${Math.round(100*(s.n-1)/total)}%"></i></span><span>${s.n}/${total}</span>${paceHtml(item)}</div>${itemMeta(item)}`;
  }
  /* one line about the problem: its topic (field › unit), format, difficulty step out of 10 with whether learners' answers
     have set it yet ("n명 풀이로 보정" once the server has answers, else "추정"), and the suggested time */
  function itemMeta(item){
    if(!item)return '';
    const u=String(item.u||''),area=P.RATING_AREAS?.find(a=>u.startsWith(a.key+'/'))||P.AREAS?.find(a=>u.startsWith(a.key+'/'));
    const topic=item.kind==='bank'||item.kind==='paper'?itemPlace(item):(area&&!u.startsWith('contest/')?areaName(area)+' › ':'')+unitName(u);
    const r=Number.isFinite(Number(item.r))&&Number(item.r)>0?Number(item.r):itemRating(item),step=Math.max(1,Math.min(10,Math.round((r-1000)/100)));
    const c=state.itemR?.[item.id],n=Array.isArray(c)?Math.round(Number(c[1])||0):0;
    const fmt=tr('fmt_'+fmtOf(item));
    const cal=n>=1?tr('calN').replace('{n}',n):tr('calGuess');
    return `<p class="imeta"><span class="it">${esc(topic)}</span><span>${esc(fmt)}</span><span title="${esc(cal)}">${tr('step')} ${step}/10 <small>${esc(cal)}</small></span>${state.session?.timer===false?`<span>${tr('time')} ${H.clock(paceOf(item))}</span>`:''}</p>`;
  }

  /* ── the member's plan: tutor questions left today (GET /api/learn/plan) ── */
  /* ── the member's country and daily goal (GET /api/me/learner, set at sign-up and in Settings): the goal is fixed
     for members who have one (the first questions skip it), the country picks the default exams; guests choose here ── */
  const SETTINGS_HREF='/#/me/settings?section=learning';
  async function loadLearner(){
    if(!token()){state.learner=null;state.learnerDone=true;return null;}
    try{const r=await api('/api/me/learner');state.learner=r&&r.country?r:null;state.learnerPrefs=r?.daily_prefs||null;state.learnerMissing=!state.learner;}catch(e){state.learner=null;state.learnerMissing=false;}
    state.learnerDone=true;return state.learner;
  }
  const dailyGoal=()=>state.learner?.daily_goal||saved.profile?.daily||saved.dailyGoal||0;
  /* the daily problems' settings: the newer of the account's (GET /api/me/learner) and this browser's */
  /* the set by format: the learner's, else one made from the daily goal (half multiple choice, about a third short
     answer, the rest written), leaving out the formats they unticked before counts existed */
  /* the default format mix: most choices at school levels; at olympiad and university levels real problems are written
     ones with a final answer, so mostly written and some short answers, no choices (which only the site's own sets have) */
  const mixFor=(P,n)=>{const g=Math.max(1,Math.min(50,n||10)),hi=/^L[45]$/.test(studyLevel()),w=hi?Math.max(1,Math.round(g*0.7)):Math.max(1,Math.round(g*0.2)),sh=hi?g-w:Math.round(g*0.3),m={mc:Math.max(0,g-w-sh),short:sh,written:w};
    for(const f of H.PREF_FORMATS)if(!P.formats.includes(f))m[f]=0;return H.mixTotal(m)?m:{...H.DEFAULT_MIX};};
  const prefsNow=()=>{const P=H.newerPrefs(saved.dailyPrefs,state.learnerPrefs)||H.cleanDailyPrefs({});return P.mix?P:{...P,mix:mixFor(P,dailyGoal())};};
  /* the account's country, else the one this device kept from the first-visit sheet */
  const countryOf=()=>state.learner?.country||(()=>{try{const c=localStorage.getItem('hlCountry')||'';return /^[A-Z]{2}$/.test(c)?c:'';}catch(e){return '';}})();
  async function loadPlan(){if(!token()){state.plan={plan:'guest',tutorLeft:0};return;}try{state.plan=await api('/api/learn/plan');}catch(e){state.plan=null;if(/api 404/.test(e.message))state.serverOld=true;}}

  /* ── AI translation of English problem text into the learner's language: cached on the server for everyone; the
     original is one tap away and is shown whenever a translation is missing or loses the math ── */
  const trCache=new Map();
  /* translations written ahead of time (tools/i18n/problem-tr: Codex, checked by import.mjs) in practice/tr/<lang>/<0-f>.json,
     keyed by the first 32 hex digits of SHA-256 of the source text; looked up before the server is asked */
  const trShards=new Map();let trIndex=null;
  const trKey=async t=>{const d=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t));return [...new Uint8Array(d)].slice(0,16).map(b=>b.toString(16).padStart(2,'0')).join('');};
  async function staticTranslate(to,texts){
    try{
      trIndex||=await fetch('practice/tr/index.json').then(r=>r.ok?r.json():{}).catch(()=>({}));
      if(!trIndex[to]||!crypto?.subtle)return;
      const todo=[...new Set(texts.filter(t=>t&&!trCache.has(to+'\n'+t)))];   /* all keys and shards at once, not one after another */
      const keys=await Promise.all(todo.map(trKey));
      for(const k of keys){const id=to+'/'+k[0];if(!trShards.has(id))trShards.set(id,fetch('practice/tr/'+to+'/'+k[0]+'.json?n='+trIndex[to]).then(r=>r.ok?r.json():{}).catch(()=>({})));}
      const shards=await Promise.all(keys.map(k=>trShards.get(to+'/'+k[0])));
      todo.forEach((t,i)=>{const v=shards[i][keys[i]];if(v)trCache.set(to+'\n'+t,v);});
    }catch(e){}
  }
  /* no AI call per visit (it cost money and was slow): only what tools/i18n/problem-tr wrote ahead of time */
  async function aiTranslate(texts){
    await staticTranslate(state.lang,texts);
    return texts.map(t=>trCache.get(state.lang+'\n'+t)||null);
  }
  /* only the translations written ahead of time; none for this text, the original stays and the note goes */
  async function trWithAsk(texts,note,done,alive){
    const out=await aiTranslate(texts);
    if(!alive())return;
    if(out.some(Boolean)){done(out);return;}
    note?.remove();
  }

  /* ── exam tracks: AP Physics 1 · 2 · C: Mechanics and JEE Main — original problems in each exam's style, graded at
     once (a choice, or a number within a tolerance), with hints, a worked solution, the AI tutor and a discussion link ── */
  async function loadTracks(){if(!state.tracks){const r=await fetch('practice/tracks.json');if(!r.ok)throw new Error('tracks');state.tracks=(await r.json()).tracks;}return state.tracks;}
  async function trackItems(key){
    state.trackData||={};
    if(!state.trackData[key]){const r=await fetch('practice/track/'+encodeURIComponent(key)+'.json');if(!r.ok)throw new Error('track');state.trackData[key]=(await r.json()).items.map(i=>({...i,kind:'track',track:key,u:i.unit,s:i.step}));}
    return state.trackData[key];
  }
  /* the learner's own country's syllabus (learn-path.js CURRICULA): the school-level problems (AP 1, 2, C) whose unit
     the syllabus covers, in its sections. A virtual track 'cur'; the problems keep their own ids, so progress is shared. */
  async function curTrack(){
    const C=P.curriculumOf?.(countryOf());if(!C||C.code==='KR')return null;
    if(state.cur?.code===C.code)return state.cur.t;
    const base=(await Promise.all(P.CUR_SOURCES.map(k=>trackItems(k).catch(()=>[])))).flat(),sec=new Map();
    for(const x of C.sections)for(const u of x.units)sec.set(u,x.key);
    const items=base.filter(i=>sec.has(i.u)).map(i=>({...i,syl:sec.get(i.u)}));
    const syl=C.sections.map(x=>({key:x.key,name:x.name,ids:items.filter(i=>i.syl===x.key).map(i=>i.id)})).filter(x=>x.ids.length).map(x=>({...x,n:x.ids.length}));
    const t={key:'cur',cur:true,name:C.name,blurb:{ko:`${C.sub.ko}. 이 교육과정 범위의 단원만 모은 하슬라랩 연습 문제입니다(실제 기출은 아닙니다).`,en:`${C.sub.en}. HaslaLab practice problems from the units this syllabus covers (not past papers).`,
      /* another language: the syllabus line and the sentence are looked up one by one */
      get tl(){return tx(C.sub.en)+({zh:'。',ja:'。',hi:'। ',bn:'। '}[state.lang]||'. ')+tx('HaslaLab practice problems from the units this syllabus covers (not past papers).');}},syl,n:items.length,ids:items.map(i=>i.id)};
    state.trackData||={};state.trackData.cur=items;state.cur={code:C.code,t};return t;
  }
  /* the study levels offered here: JEE (L2) only in India */
  const regionNow=()=>countryOf()?P.guessRegion(state.lang,'',countryOf()):saved.profile?.region||(state.lang==='ko'?'kr':'global');
  const levelsHere=()=>H.STUDY_LEVELS.map(L=>H.levelFor(L,countryOf(),P.curriculumOf?.(countryOf())));
  async function allTrackItems(){return (await Promise.all((await loadTracks()).map(t=>trackItems(t.key)))).flat();}
  const nameOf=o=>o?(state.lang==='ko'?o.ko||o.en:state.lang!=='en'&&o.tl?o.tl:tx(o.en||'')):'';
  const sylName=(t,key)=>nameOf(t.syl.find(u=>u.key===key)?.name)||key;
  async function tracksHome(){
    state.mode='tracks';state.session=null;paintTabs();paintStats();tellUnit('');
    $('app').innerHTML=`<p>${tr('loading')}</p>`;
    let tracks;try{tracks=await loadTracks();}catch(e){failed(tracksHome);return;}
    const done=prefix=>Object.keys(saved.solved).filter(id=>id.startsWith(prefix)).length,doneIds=ids=>ids.filter(id=>saved.solved[id]).length;
    const cur=await curTrack().catch(()=>null);
    /* the learner's own exams first (their region's school exam and olympiad), the rest folded away */
    const R=P.REGIONS[countryOf()?P.guessRegion(state.lang,'',countryOf()):saved.profile?.region]||(state.lang==='ko'?P.REGIONS.kr:P.REGIONS.global),mine=new Set([...R.exam,...R.olympiad]);
    const card=t=>`<section class="area"><h2>${esc(nameOf(t.name))}</h2><p class="src">${esc(nameOf(t.blurb))}</p>
      ${t.syl.map(u=>{const d=t.cur?doneIds(u.ids):done(t.key+'-'+u.key+'-');return `<button type="button" class="unit" data-track="${t.key}" data-syl="${u.key}"><span class="name">${esc(nameOf(u.name))}<small>${u.n} ${tr('problems')} · ${d} ${tr('progress')}</small></span><span class="bar"><i style="width:${Math.round(100*d/Math.max(1,u.n))}%"></i></span></button>`;}).join('')}
      <button type="button" class="unit mixed" data-track="${t.key}" data-syl=""><span class="name"><b>${tr('mixed')}</b><small>${t.n} ${tr('problems')} · ${t.cur?doneIds(t.ids):done(t.key+'-')} ${tr('progress')}</small></span><span>→</span></button></section>`;
    const region=countryOf()?P.guessRegion(state.lang,'',countryOf()):saved.profile?.region||(state.lang==='ko'?'kr':'global');
    tracks=tracks.filter(t=>P.trackAllowed(t.key,region)&&t.key!=='univ');   /* JEE only for India; university problems are not a school exam */
    /* a country with its own syllabus: that first, AP with the other exams */
    if(cur)for(const k of R.exam)mine.delete(k);
    const first=[...(cur?[cur]:[]),...tracks.filter(t=>mine.has(t.key))],rest=tracks.filter(t=>!mine.has(t.key));
    $('app').innerHTML=`<p class="pick">${tr('trackPick')}</p>${first.length?`<h3 class="trackhead">${tr('myExams')} · ${esc(cur?nameOf(cur.name):nameOf(R.name))}</h3><div class="areas">${first.map(card).join('')}</div>`:''}
      ${rest.length?`<details class="alt otherexams"${first.length?'':' open'}><summary>${tr('otherExams')}</summary><div class="areas">${rest.map(card).join('')}</div></details>`:''}`;
    $('app').querySelectorAll('[data-track]').forEach(b=>b.onclick=()=>trackStart(b.dataset.track,b.dataset.syl));
    reportHeight();
  }
  async function trackStart(key,syl,opts){
    state.mode='tracks';paintTabs();
    $('app').innerHTML=`<p>${tr('loading')}</p>`;
    let t,items;try{t=key==='cur'?await curTrack():(await loadTracks()).find(x=>x.key===key);if(!t){tracksHome();return;}items=(await trackItems(key)).filter(i=>!syl||i.syl===syl);}catch(e){failed(()=>trackStart(key,syl));return;}
    if(!items.length){tracksHome();return;}
    const steps=[...new Set(items.map(i=>i.s))].sort((a,b)=>a-b),lk='track:'+key+'/'+(syl||'*');
    const own=ratingStep(saved.skills[items[0].u]?.rating??START),level=saved.level[lk]&&steps.includes(saved.level[lk])?saved.level[lk]:steps.reduce((b,x)=>Math.abs(x-own)<Math.abs(b-own)?x:b,steps[0]);
    state.session={mode:'track',track:key,syl,levelKey:lk,label:nameOf(t.name)+(syl?' · '+sylName(t,syl):''),items,steps,level,n:0,right:0,run:0,seen:new Set(),current:null,answered:false,xp:0};
    /* a syllabus unit: the card of the path unit most of its problems belong to (a mixed set goes straight in) */
    if(!opts?.noIntro)await draftFirst(state.session);
    const counts=items.reduce((m,i)=>(m[i.u]=(m[i.u]||0)+1,m),{}),main=syl?Object.entries(counts).sort((a,b)=>b[1]-a[1])[0]?.[0]:null;
    if(main&&!opts?.noIntro)withIntro(main,next,tracksHome);else next();
  }
  /* a problem opened by its link (a search page, a discussion): that one first, then its unit */
  async function openItem(id){
    const key=id.split('-')[0];let items;
    /* a competition problem (practice/contest/<key>.json, ids like eupho-2017-T1~T1): that problem, then the contest's next */
    if(id.includes('~')){
      try{await loadContests();}catch(e){contestHome();return;}
      if(!state.contests.some(c=>c.key===key)){contestHome();return;}
      const it=(await contestItems(key)).find(i=>i.id===id);
      state.mode='contest';state.session=null;paintTabs();
      if(!it||!state.contests.find(c=>c.key===key).problems.some(x=>x.id===it.pdf)){contestShow(key);return;}
      contestShow(key,null,it);return true;
    }
    /* a rated archive problem (practice/problemset.json): its text and figures, the paper one tap away */
    /* a paper's own id whose problems were split into questions (capphysics-1994-T → capphysics-1994-T-QA1, …) opens its first question */
    await allPaperItems().catch(()=>[]);const papers=state.papersAll||[],paper=papers.find(i=>i.id===id)||papers.find(i=>i.id.startsWith(id+'-'));
    if(paper){state.mode='list';state.session=null;paintTabs();paperShow(paper);return true;}
    try{items=await trackItems(key);}catch(e){todayHome();return;}
    const it=items.find(i=>i.id===id);if(!it){tracksHome();return;}
    await trackStart(key,it.syl,{noIntro:true});const s=state.session;if(!s)return;
    s.seen.clear();s.n=0;s.first=it;next();return true;
  }
  /* "3.2e4", "3,2", "3.2×10^4", "3.2 x 10^4", "-1/2" → a number, or NaN */
  function parseNum(raw){
    let t=String(raw||'').trim().replace(/\s+/g,'').replace(/−/g,'-');
    if(/^-?\d+,\d+$/.test(t))t=t.replace(',','.');
    t=t.replace(/,/g,'');
    let m=/^(-?\d*\.?\d+)(?:[x×*·]10\^?\(?(-?\d+)\)?)$/i.exec(t);if(m)return Number(m[1])*10**Number(m[2]);
    m=/^(-?\d+)\/(\d+)$/.exec(t);if(m)return Number(m[1])/Number(m[2]);
    return /^-?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(t)?Number(t):NaN;
  }
  const numOk=(v,a)=>a.tol>0?Math.abs(v-a.value)<=a.tol*Math.abs(a.value)+1e-12:Math.abs(v-a.value)<1e-9;
  const fmtNum=a=>`${a.value} ${a.unit||''}`.trim();
  function showTrack(item){
    const s=state.session,want=isDaily(s)?item.dfmt:'';s.hints=0;s.answered=false;s.view=null;s.chat=[];
    s.free=(s.format==='choice'||want==='mc')&&item.type==='mc'||want==='written'?null:freeOfTrack(item);
    const L='ABCDE',daily=isDaily(s);
    $('app').innerHTML=`<div class="session${daily?' daily':''}">
      ${sessionHead(s,item)}
      <div class="q" id="qtext">${textHtml(item.q)}</div><p class="src" id="trnote"></p>
      ${s.free?answerBox(s.free)+`<button type="button" class="linkbtn" id="showch">${tr('showChoices')}</button>`:''}
      ${item.type==='mc'?`<div class="choices" role="group"${s.free?' hidden':''}>${item.choices.map((c,i)=>`<button type="button" class="choice" data-i="${i}"><span class="no">${L[i]}</span><span class="ct">${esc(c)}</span></button>`).join('')}</div>`
        :s.free?'':`<form class="numrow" id="numf"><input id="num" inputmode="decimal" autocomplete="off" placeholder="${tr('numPh')}" aria-label="${tr('numPh')}"><span class="unitlbl">${unitHtml(item.answer.unit||'')}</span><button type="submit" class="primary">${tr('check')}</button><span class="numerr" id="numerr"></span></form>`}
      <div id="hints"></div><div id="feedback"></div><div id="sol"></div><div id="tutor"></div><div id="disc"></div>
      ${toolsHtml(item)}
      <div class="foot"><span class="src">${esc(s.fixed?unitName(item.u):s.label)} · ${tr('byHasla')} · <a href="#" id="discuss">${tr('discuss')}</a></span>
        ${daily?dailyFoot(`<button type="button" id="ask">✦ ${tr('tutor')}</button>`):`<span class="footbtns"><button type="button" id="hint">${tr('hint')} (0/${item.hints.length})</button><button type="button" id="ask">✦ ${tr('tutor')}</button><button type="button" id="skip">${tr('skip')}</button><button type="button" class="primary" id="next" hidden>${s.n>=setTotal(s)?tr('finish'):tr('next')}</button></span>`}</div></div>`;
    typeset($('qtext'));typeset($('app').querySelector('.choices')||$('app'));
    $('quit').onclick=s.back||(s.assignment?classHome:s.diag||s.fixed?todayHome:s.mode==='track'?tracksHome:home);
    $('skip').hidden=!!s.diag;
    addStrike($('app'));wireTools(item,(s.fixed?unitName(item.u):s.label)+' · '+item.id);startPace(item);
    if(s.free){
      wireAnswer(s.free,ok=>trackAnswer(null,ok));
      $('showch').onclick=()=>{if(item.type!=='mc'||s.answered)return;$('app').querySelector('.choices').hidden=false;$('ansbox').remove();$('showch').remove();s.free=null;if(daily)useHint(s,item);else s.hints++;reportHeight();};
      if(item.type!=='mc')$('showch').remove();
    }
    if(item.type==='mc')$('app').querySelectorAll('.choice').forEach(b=>b.onclick=()=>trackAnswer(Number(b.dataset.i)));
    else if(!s.free)$('numf').onsubmit=e=>{e.preventDefault();const v=parseNum($('num').value);if(!Number.isFinite(v)){$('numerr').textContent=tr('notNumber');return;}trackAnswer(v);};
    $('hint').onclick=()=>{if(s.hints>=item.hints.length)return;s.hints++;paintHints(item);$('hint').textContent=`${tr('hint')} (${s.hints}/${item.hints.length})`;if(s.hints>=item.hints.length)$('hint').disabled=true;reportHeight();};
    $('ask').onclick=()=>openTutor(item);
    $('skip').onclick=()=>{if(s.answered)return;record(item.id,'track',item.u,item.s,'skip');if(daily)flash(tr('dSkipNote')+' →');s.skipped=(s.skipped||0)+1;s.n--;s.extra=(s.extra||0)+1;if(s.extra>30){summary();return;}next();};
    $('next').onclick=next;
    if(daily)wireDaily(s,item,()=>{});
    if(want==='written'){asWritten(s,item);if(!token()||state.plan?.gradeLeft===0)dailyUnrated(s,item);}
    $('discuss').onclick=e=>{e.preventDefault();discuss(item);};
    wireWritten(item,{source:'track',mode:'track',unit:item.u,step:item.s,xpItem:{kind:'track',s:item.s},open:want==='written'||(item.type!=='mc'&&writtenDefault(true)),optional:item.type==='mc',
      gradeItem:()=>({id:item.id,source:'track',q:item.q,answer:item.type==='mc'?'ABCDE'[item.answer]+'. '+item.choices[item.answer]:fmtNum(item.answer),sol:item.sol,choices:item.type==='mc'?item.choices:undefined}),
      answered:()=>s.answered,solve:()=>{saved.solved[item.id]=item.u;delete saved.wrong[item.id];},miss:()=>{saved.wrong[item.id]=Math.floor(Date.now()/1000);},
      /* a daily problem's hints cost XP: they are the learner's choice, never opened for them */
      hint:daily?undefined:()=>{if(!s.hints&&item.hints.length)$('hint')?.click();},
      lock:ok=>{s.answered=true;$('app').querySelectorAll('.choice').forEach(b=>b.disabled=true);
        if($('ans')){$('ans').disabled=true;$('ans').readOnly=true;$('ansgo').disabled=true;$('ansbox').querySelector('.keypad').hidden=true;}
        if($('numf')){$('num').disabled=true;$('numf').querySelector('button').disabled=true;}
        $('showch')?.remove();paintSolution(item);$('hint').hidden=true;$('skip').hidden=true;ready(ok);reportHeight();}});
    if(state.lang!=='en')localizeTrack(item);
    reportHeight();window.scrollTo?.(0,0);if(embedded)window.parent.postMessage({type:'hl-practice-top'},location.origin);
  }
  const viewOf=item=>state.session?.view&&!state.session.showOriginal?state.session.view:{q:item.q,choices:item.choices||[],hints:item.hints,sol:item.sol};
  function paintHints(item){const v=viewOf(item),s=state.session;if(isDaily(s)){paintDailyHints(item);return;}$('hints').innerHTML=v.hints.slice(0,s.hints).map((h,i)=>`<p class="hintbox"><b>${tr('hint')} ${i+1}</b> ${esc(h)}</p>`).join('');typeset($('hints'));}
  function paintTexts(item){
    const v=viewOf(item),s=state.session;
    $('qtext').innerHTML=textHtml(v.q);typeset($('qtext'));
    $('app').querySelectorAll('.choice .ct').forEach((el,i)=>{el.textContent=v.choices[i]??'';typeset(el);});
    paintHints(item);if(s.answered)paintSolution(item);
    $('trnote').innerHTML=s.view?`${tr('aiTranslated')} · <a href="#" id="trtoggle">${s.showOriginal?tr('showTranslation'):tr('showOriginal')}</a>`:'';
    if($('trtoggle'))$('trtoggle').onclick=e=>{e.preventDefault();s.showOriginal=!s.showOriginal;paintTexts(item);};
    reportHeight();
  }
  async function localizeTrack(item){
    const s=state.session;$('trnote').textContent=tr('translating');
    const src=[item.q,...(item.choices||[]),...item.hints,item.sol];
    trWithAsk(src,$('trnote'),out=>{
    const nc=(item.choices||[]).length,nh=item.hints.length,pickT=(i)=>out[i]||src[i];
    s.view={q:pickT(0),choices:(item.choices||[]).map((c,i)=>pickT(1+i)),hints:item.hints.map((h,i)=>pickT(1+nc+i)),sol:pickT(1+nc+nh)};
    paintTexts(item);
    },()=>state.session===s&&s.current===item&&!!$('trnote'));
  }
  function paintSolution(item){const v=viewOf(item);$('sol').innerHTML=`<section class="solution"><h3>${tr('solution')}</h3>${textHtml(v.sol)}</section>`;typeset($('sol'));}
  function trackAnswer(given,typedOk){
    const s=state.session,item=s.current;if(s.answered)return;s.answered=true;
    const ok=typedOk!==undefined?typedOk:item.type==='mc'?given===item.answer:numOk(given,item.answer);
    /* a daily problem counts as right with its hints recorded (the league takes 25 % off per hint); elsewhere a hinted
       answer is "solved" (half) */
    const result=ok?(s.hints&&!isDaily(s)?'solved':'right'):'wrong';haneul(ok?'happy':'sad');stopPace(item);noteOutcome(item,ok?(s.hints?'hinted':'right'):'wrong');
    if(item.type==='mc')$('app').querySelectorAll('.choice').forEach(b=>{b.disabled=true;const i=Number(b.dataset.i);if(i===item.answer)b.classList.add('right');else if(i===given)b.classList.add('wrong');});
    else if($('numf')){$('num').disabled=true;$('numf').querySelector('button').disabled=true;$('numf').classList.add(ok?'right':'wrong');}
    $('showch')?.remove();
    let note='';
    /* Mind the Gap: a measured value from an optics or experiment problem, right within 1 % */
    if(ok&&item.type!=='mc'&&/^(optics|experiment)\//.test(item.u||'')&&(item.answer?.tol??0.01)<=0.01)try{const t=JSON.parse(localStorage.getItem('hlAchTrack')||'null')||{};t.precise=1;localStorage.setItem('hlAchTrack',JSON.stringify(t));}catch(e){}
    if(ok){
      s.right++;s.run++;const gain=isDaily(s)?Math.round((10+2*item.s)*H.hintMult(s.hints)):Math.max(4,10+2*item.s-3*s.hints);s.xp+=gain;saved.xp+=gain;saved.solved[item.id]=item.u;delete saved.wrong[item.id];
      if(!s.fixed&&!s.diag&&s.run>=2){const up=s.steps.find(x=>x>s.level);if(up){s.level=up;note=' · '+tr('up')+' ↑';}s.run=0;}
    }else{
      s.run=0;saved.wrong[item.id]=Math.floor(Date.now()/1000);
      if(!s.fixed&&!s.diag){const down=[...s.steps].reverse().find(x=>x<s.level);if(down){s.level=down;note=' · '+tr('down');}}
    }
    if(s.levelKey)saved.level[s.levelKey]=s.level;
    record(item.id,s.diag?'diag':'track',item.u,item.s,result);if(s.diag)diagStep(s,ok,item);
    if(!saved.days.includes(today())){saved.days.push(today());saved.days=saved.days.slice(-400);}
    save();paintStats();
    const answerText=s.free?null:item.type==='mc'?'ABCDE'[item.answer]+'. '+(viewOf(item).choices[item.answer]||''):fmtNum(item.answer);
    $('feedback').innerHTML=`<p class="feedback ${ok?'ok':'bad'}">${ok?tr('right'):tr('wrong')+' '+(s.free?freeAnswerTex(s.free):item.type==='mc'?esc(answerText):`${esc(String(item.answer.value))} ${unitHtml(item.answer.unit||'')}`)}${note}${ok&&s.hints?' · '+tr('withHints'):''}</p>`;
    typeset($('feedback'));if(!s.diag)paintSolution(item);
    ready(ok);$('skip').hidden=true;$('hint').hidden=true;$('next').focus();reportHeight();
  }
  function discuss(item){
    const link=`https://haslalab.org/?lang=${state.lang}#/learn/practice?item=${item.id}`;
    const title=`[${item.id}] `+String(item.q).replace(/\$[^$]*\$/g,'…').replace(/\s+/g,' ').slice(0,70);
    const write='/#/community/write/qna?'+new URLSearchParams({title,body:`${link}\n\n`}),list='/#/community/qna/1?'+new URLSearchParams({q:item.id,field:'title'});
    $('disc').innerHTML=`<div class="discuss"><a class="btnlink" href="${esc(list)}" target="_top">${tr('seeDiscuss')}</a><a class="btnlink primary" href="${esc(write)}" target="_top">${tr('newDiscuss')}</a></div>`;reportHeight();
  }

  /* ── the AI tutor beside the problem: a guiding step, never the answer before the learner has tried; free members get
     a few questions a day (community/src/learn-services.js) ── */
  function openTutor(item){
    const s=state.session;
    if(!token()){$('tutor').innerHTML=`<div class="tutor"><p class="src">${tr('tutorLogin')} <a href="/#/login" target="_top">${tr('login')}</a></p></div>`;reportHeight();return;}
    $('tutor').innerHTML=`<div class="tutor"><div class="tutorlog" id="tutorlog">${s.chat.map(chatHtml).join('')}</div>
      <form id="tutorf" class="tutorf"><textarea id="tutorq" rows="2" maxlength="1500" placeholder="${tr('tutorPh')}"></textarea><button type="submit" class="primary">${tr('tutorSend')}</button></form>
      <p class="src" id="tutorleft">${leftText()}</p></div>`;
    typeset($('tutorlog'));
    $('tutorf').onsubmit=async e=>{
      e.preventDefault();const q=$('tutorq').value.trim();if(!q)return;
      const btn=$('tutorf').querySelector('button');btn.disabled=true;$('tutorleft').textContent=tr('thinking');
      const v=viewOf(item);
      try{
        const r=await fetch(API+'/api/learn/tutor',{method:'POST',headers:{'content-type':'application/json',Authorization:'Bearer '+token()},
          body:JSON.stringify({problem:v.q,choices:v.choices,question:q,lang:state.lang,solved:s.answered,hintsSeen:s.hints,history:s.chat})});
        const j=await r.json().catch(()=>({}));
        if(!r.ok){$('tutorleft').textContent=j.error==='tutor_limit'?tr('tutorLimit'):tr('tutorFail');if(j.error==='tutor_limit'&&state.plan)state.plan.tutorLeft=0;btn.disabled=false;return;}
        s.chat.push({role:'user',content:q},{role:'assistant',content:j.answer});if(state.plan)state.plan.tutorLeft=j.tutorLeft;
        $('tutorlog').innerHTML=s.chat.map(chatHtml).join('');typeset($('tutorlog'));$('tutorq').value='';$('tutorleft').textContent=leftText();
      }catch(err){$('tutorleft').textContent=tr('tutorFail');}
      btn.disabled=false;reportHeight();
    };
    reportHeight();$('tutorq').focus();
  }
  const chatHtml=m=>`<div class="msg ${m.role}">${m.role==='assistant'?'<b>✦</b> ':''}${textHtml(m.content)}</div>`;
  const leftText=()=>state.plan&&Number.isFinite(state.plan.tutorLeft)?`${tr('tutorLeft')}: ${state.plan.tutorLeft} · ${tr('aiNote')}`:tr('aiNote');

  /* ── placement test: five problems per field (mechanics, fluids, waves, E&M, heat and statistics, optics, modern),
     starting at the goal's base rating (the study level's middle, practice-tools.js dailyStart). Each answer moves that
     field's rating Elo-style against the problem's rating with a large K that shrinks (160 → 60), and the next problem is
     the one nearest the new rating. At the end each field's units start at the step found (only units with no answers
     yet) and the daily rating of the study level starts at the fields' mean. ── */
  /* the fields are the rating fields (learn-path.js RATING_AREAS: mechanics, E&M, thermal and statistical, optics,
     fluids, quantum, relativity, solid state, nuclear, particle, astro) that the study level's own problems cover: a
     high-school level has no solid state or astrophysics, so it is not tested on them */
  const DIAG_FIELDS=(P.RATING_AREAS||[]).map(a=>a.key);
  const diagField=it=>rAreaOf(it.u);
  const diagUnits=f=>P.AREAS.flatMap(a=>a.subtopics.map(sub=>a.key+'/'+sub.key)).filter(u=>rAreaOf(u)===f);
  /* where to begin: like a language app, the learner says how much physics they have done at this level, and every
     field starts from that rating (the problems then move it). An unfinished test resumes where it stopped. */
  const DIAG_EXP=[['diagExp0',-200],['diagExp1',-75],['diagExp2',75],['diagExp3',225]];
  const diagSaved=lv=>{const g=saved.diagProg;return g&&!g.done&&g.lv===lv&&Date.now()/1000-(g.at|0)<30*86400&&Array.isArray(g.seen)&&Array.isArray(g.areas)&&g.areas.length&&g.st&&typeof g.st==='object'?g:null;};
  function diagIntro(){
    const lv=studyLevel(),g=diagSaved(lv);
    if(g){diagStart({resume:g});return;}
    state.mode='today';state.session=null;paintTabs();
    $('app').innerHTML=`<section class="session diagcard"><p class="eyebrow">${tr('diagTitle')}</p><h2>${tr('diagExpQ').replace('{lv}',esc(levelName(lv)))}</h2><p class="src">${tr('diagExpNote')}</p>
      <div class="obopts">${DIAG_EXP.map(([k],n)=>`<button type="button" class="unit" data-exp="${n}"><span class="name"><b>${tr(k)}</b><small>${tr(k+'s')}</small></span></button>`).join('')}</div></section>`;
    $('app').querySelectorAll('[data-exp]').forEach(b=>b.onclick=()=>{saved.diagExp=+b.dataset.exp;save();diagStart({exp:+b.dataset.exp});});
    reportHeight();
  }
  const diagKeep=s=>{const d=s.diag;saved.diagProg={lv:d.lv,base:d.base,areas:d.areas,st:d.st,total:d.total,area:d.area||null,seen:[...s.seen].slice(-200),n:s.n,right:s.right,at:Math.floor(Date.now()/1000)};save();scheduleSync();};
  async function diagStart(opt={}){
    if(placedAt(studyLevel())){todayHome();return;}
    if(!opt.resume&&opt.exp===undefined){diagIntro();return;}
    $('app').innerHTML=`<p>${tr('loading')}</p>`;
    let items;try{items=await startPool();}catch(e){failed(()=>diagStart(opt));return;}
    /* only problems checked on the spot (a choice or a typed answer): a written olympiad problem has no instant verdict */
    /* problems checked on the spot (a choice or a typed answer) first; olympiad and university levels have few of those,
       so their contest and past-paper problems count too, marked by the learner (solved / partly / not) */
    const quick=it=>!it.kind||it.kind==='exam'||it.kind==='track';
    const byArea={};for(const it of items)if(quick(it)||it.kind==='contest'&&!it.whole)(byArea[diagField(it)]||=[]).push(it);
    const lv=studyLevel(),[lo,hi]=H.dailyBounds(lv),g=opt.resume;
    const base=g?g.base:Math.round(Math.max(lo+50,Math.min(hi-50,H.dailyStart(lv)+(DIAG_EXP[opt.exp]||[0,0])[1])));
    const areas=g?g.areas:DIAG_FIELDS.filter(a=>(byArea[a]||[]).length>=3);
    const fresh=H.diagInit(areas,base),st=g?Object.fromEntries(areas.map(a=>[a,g.st[a]&&Number.isFinite(g.st[a].r)?{r:+g.st[a].r,rd:+g.st[a].rd||H.DIAG_RD0,n:g.st[a].n|0}:fresh.st[a]])):fresh.st;
    state.session={mode:'diag',label:tr('diagTitle'),fixed:true,diag:{areas,byArea,base,lv,st,total:g?g.total|0:0,area:null},items,steps:[],level:0,n:g?g.n:0,right:g?g.right:0,run:0,seen:new Set(g?g.seen:[]),current:null,answered:false,xp:0};
    if(!g)diagKeep(state.session);
    next();
  }
  /* the next field is the one least sure so far (practice-tools.js diagNextArea), the problem a random one near its rating */
  function pickDiag(s){
    const d=s.diag,open=a=>(d.byArea[a]||[]).some(i=>!s.seen.has(i.id));
    if(H.diagDone(d,open))return null;
    const area=H.diagNextArea(d,open);if(!area)return null;
    d.area=area;
    const pool=d.byArea[area].filter(i=>!s.seen.has(i.id)),r=d.st[area].r;
    const [lo,hi]=H.dailyBounds(d.lv),inLv=pool.filter(i=>i.r>=lo-100&&i.r<=hi+100),from=inLv.length?inLv:pool;
    const quick=i=>!i.kind||i.kind==='exam'||i.kind==='track';
    let near=null;for(const w of [100,175,275,400]){const n=from.filter(i=>Math.abs(i.r-r)<=w);if(n.length>=4){near=n;break;}}
    near||=[...from].sort((a,b)=>Math.abs(a.r-r)-Math.abs(b.r-r)).slice(0,4);
    const q=near.filter(quick);if(q.length>=2)near=q;
    return near[Math.floor(Math.random()*near.length)];
  }
  function diagStep(s,ok,item){
    const d=s.diag,area=d.area&&d.st[d.area]?d.area:diagField(item);if(!d.st[area])return;
    const sc=typeof ok==='number'?ok:ok?1:0,[lo,hi]=H.dailyBounds(d.lv);
    H.diagUpdate(d,area,Number(item?.r),sc,[Math.min(1100,lo),Math.max(2000,hi)]);
    diagKeep(s);
  }
  function diagSummary(s){
    const d=s.diag;saved.diagAt=Math.floor(Date.now()/1000);saved.diagProg={lv:d.lv,done:1,at:saved.diagAt};
    d.res=Object.fromEntries(Object.entries(d.st).map(([f,v])=>[f,Math.round(v.r)]));
    const stepOf=r=>Math.max(1,Math.min(10,Math.round((r-1000)/100)));
    for(const [f,r] of Object.entries(d.res))for(const unit of diagUnits(f))record('diag-'+f,'diag',unit,stepOf(r),'place');
    const [lo,hi]=H.dailyBounds(d.lv),at=Math.floor(Date.now()/1000);
    /* each field starts the daily problems at the rating found for it; the level's rating is their mean. The account
       learns each as a 'place' answer in the placement context (practice-progress.js, 'diag-daily-<field>') */
    for(const [f,r0] of Object.entries(d.res)){const r=Math.round(Math.max(lo,Math.min(hi,r0))*10)/10;
      saved.dailyR[d.lv+'.'+f]={r,n:saved.dailyR[d.lv+'.'+f]?.n|0,dir:0,at};
      saved.queue.push({item_id:'diag-daily-'+f,mode:'diag',unit:diagUnits(f)[0]||'mechanics/kinematics',step:Math.max(1,Math.min(10,Math.round(r-1000)/100)),result:'place',at,ctx:'placement',level:d.lv});}
    if(Object.keys(d.res).length)saved.dailyR[d.lv]={r:H.dailyComposite(saved.dailyR,d.lv),n:saved.dailyR[d.lv]?.n|0,dir:0,at};
    save();scheduleSync();
    const fname=f=>rAreaName(f);
    $('app').innerHTML=`<div class="session summary"><p class="eyebrow">${tr('diagTitle')}</p><p class="big">${s.right}${tr('of')}${s.n}</p><p>${tr('diagDone')}</p>
      <table class="diagres">${Object.entries(d.res).map(([f,r])=>{const v=d.st[f];return `<tr><td>${esc(fname(f))}</td><td>${H.shownRating(r)}<small class="drd"> ±${Math.round(v.rd)}</small>${v.n?'':`<small class="drd"> · ${tr('diagGuess')}</small>`}</td><td><span class="lv lv${levelOf(stepOf(r))}">${tr(LEVELS[levelOf(stepOf(r))])}</span></td></tr>`;}).join('')}</table><p class="src">${tr('diagRdNote')}</p>
      <div class="actions"><button type="button" class="primary" id="units">${tr('startToday')}</button></div></div>`;
    $('units').onclick=todayHome;reportHeight();
  }
  /* ── classes: a teacher makes a class, students join with its six-letter code, the teacher sets exam-track problems and
     sees each student's units and assignments (community/src/learn-services.js). Free: one class of 30. ── */
  async function classApi(path,method='GET',body){
    const r=await fetch(API+'/api/learn/classes'+path,{method,headers:{Authorization:'Bearer '+token(),...(body?{'content-type':'application/json'}:{})},body:body?JSON.stringify(body):undefined});
    const j=await r.json().catch(()=>({}));if(!r.ok)throw Object.assign(new Error(j.error||'api'),{code:j.error});return j;
  }
  const classErr=e=>copy.en['cl_'+e.code]?tr('cl_'+e.code):tr('failed');
  /* the Workshop storage's group and shared-material routes, for the class page's 자료 and 구성원 tabs (workshop-class-storage.js) */
  async function wsApi(method,path,body){
    const r=await fetch(API+'/api'+path,{method,headers:{Authorization:'Bearer '+token(),...(body?{'content-type':'application/json'}:{})},body:body?JSON.stringify(body):undefined});
    const j=await r.json().catch(()=>({}));if(!r.ok)throw{code:j.error||'other',status:r.status};return j;
  }
  async function wsFile(method,path){const r=await fetch(API+'/api/workshop/storage'+path,{method,headers:{Authorization:'Bearer '+token()}});
    if(!r.ok){const j=await r.json().catch(()=>({}));throw{code:j.error||'other'};}return r;}
  function mountGroup(host,id,part){
    if(!window.HL_WS_CLASS_STORAGE){host.innerHTML=`<p class="src">${tr('failed')}</p>`;return;}
    window.HL_WS_CLASS_STORAGE({host,root:document.body,api:wsApi,fetchFile:wsFile,text:(ko,en)=>state.lang==='ko'?ko:tx(en),esc,error:()=>tr('failed'),
      here:()=>host.isConnected,group:id,part,invitePage:location.origin+'/',onGone:()=>classHome()});
  }
  /* an eight-letter invite code (XXXX-XXXX) joins through the groups' route; the six-letter class code through Learn's */
  const joinCodeOf=v=>String(v||'').toUpperCase().replace(/[\s-]/g,'');
  async function joinWithCode(raw){
    const c=joinCodeOf(raw);
    if(c.length===8){const r=await wsApi('POST','/workshop/storage/groups/join',{code:c});return {id:r.group.id,pending:r.status==='pending'};}
    if(!/^[A-Z0-9]{6}$/.test(c))throw {code:'bad_code'};
    try{const r=await classApi('/join','POST',{code:c});return {id:r.id};}catch(err){if(err.code==='join_pending')return {pending:true};throw err;}
  }
  /* a meeting made through Google Calendar or Zoom: back from the provider, the page finishes it as this member */
  async function finishMeet(id){
    $('app').innerHTML=`<p>${tr('loading')}</p>`;
    try{const r=await classApi('/'+id+'/live/finish','POST',{provider:params.get('meet'),state:params.get('mstate'),code:params.get('mcode')});classStream(id,'stream',{note:tr('clLiveMade'),host:r.start_url||''});}
    catch(err){classStream(id,'stream',{note:classErr(err)});}
  }
  /* meetings of the classes and clubs (a Workshop group is a class): Zoom / Google Meet / Teams / Webex links the teacher
     schedules, and lesson slots members book (learn-services.js) */
  async function meetingsBetween(from,to){
    const r=await fetch(API+'/api/learn/meetings?from='+Math.floor(from/1000)+'&to='+Math.floor(to/1000),{headers:{Authorization:'Bearer '+token()}});
    const j=await r.json().catch(()=>({}));if(!r.ok)throw Object.assign(new Error(j.error||'api'),{code:j.error});return j.meetings||[];
  }
  const PROV={zoom:'Zoom',meet:'Google Meet',teams:'Teams',webex:'Webex'};
  const calLink=m=>{const f=d=>new Date(d*1000).toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');
    return 'https://calendar.google.com/calendar/render?'+new URLSearchParams({action:'TEMPLATE',text:m.title+(m.class_name?' · '+m.class_name:''),dates:f(m.starts_at)+'/'+f(m.starts_at+m.minutes*60),details:(m.url||'')+(m.note?'\n'+m.note:'')});};
  function meetRow(m,{showClass=false}={}){
    const now=Date.now()/1000,live=m.starts_at<=now&&now<m.starts_at+m.minutes*60,soon=m.starts_at-now<15*60;
    const t=new Date(m.starts_at*1000),time=t.toLocaleString(state.lang,{weekday:'short',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'});
    const full=m.seats&&m.booked>=m.seats&&!m.mine;
    const act=m.url?`<a class="btnlink${live||soon?' primary':''}" href="${esc(m.url)}" target="_blank" rel="noopener noreferrer">${tr('clJoinMeet')}</a>`:'';
    const book=m.seats&&m.role!=='teacher'?(m.mine?`<button type="button" class="mini" data-unbook="${m.id}" data-cls="${m.class_id}">${tr('clUnbook')}</button>`:full?`<span class="tag">${tr('clFull')}</span>`:`<button type="button" class="mini primary" data-book="${m.id}" data-cls="${m.class_id}">${tr('clBook')}</button>`):'';
    return `<li class="clmeet${live?' live':''}"><span class="clmeet-when"><b>${esc(time)}</b><small>${m.minutes}${tr('clMin')} · ${PROV[m.provider]||''}</small></span>
      <span class="clmeet-what"><b>${esc(m.title)}</b><small>${[showClass?esc(m.class_name):'',live?`<em>${tr('clNow')}</em>`:'',m.seats?`${m.booked}/${m.seats} ${tr('clSeats')}`:'',m.mine?tr('clBooked'):'',!m.url&&m.seats?tr('clLinkAfter'):''].filter(Boolean).join(' · ')}</small>${m.note?`<small>${esc(m.note)}</small>`:''}</span>
      <span class="clmeet-act">${act}${book}${m.url?`<a class="mini cal" href="${esc(calLink(m))}" target="_blank" rel="noopener noreferrer">${tr('clAddCal')}</a>`:''}${m.role==='teacher'?`<a href="#" class="cldel" data-delmeet="${m.id}" data-cls="${m.class_id}">${tr('clDelMeet')}</a>`:''}</span></li>`;
  }
  function wireMeetings(root,after){
    root.querySelectorAll('[data-book],[data-unbook]').forEach(b=>b.onclick=async()=>{const id=b.dataset.book||b.dataset.unbook;
      try{await classApi('/'+b.dataset.cls+'/meetings/'+id+'/book','POST',{book:!!b.dataset.book});}catch(err){alert(classErr(err));}after();});
    root.querySelectorAll('[data-delmeet]').forEach(a=>a.onclick=async e=>{e.preventDefault();if(!confirm(tr('clDelMeetQ')))return;try{await classApi('/'+a.dataset.cls+'/meetings/'+a.dataset.delmeet,'DELETE');}catch(err){}after();});
  }
  const day=sec=>sec?new Date(sec*1000).toLocaleDateString(state.lang):'—';
  async function classHome(){
    state.mode='class';state.session=null;paintTabs();paintStats();tellUnit('');
    if(!token()){$('app').innerHTML=`<p class="pick">${tr('classIntro')}</p><p><a class="btnlink primary" href="/#/login" target="_top">${tr('login')}</a></p>`;reportHeight();return;}
    $('app').innerHTML=`<p>${tr('loading')}</p>`;
    let d,today=[];try{const s0=new Date();s0.setHours(0,0,0,0);[d,today]=await Promise.all([classApi(''),meetingsBetween(s0.getTime(),s0.getTime()+86400e3).catch(()=>[])]);}catch(e){failed(classHome);return;}
    /* like Google Classroom: a card per class (taught or joined), each opening its stream; joining and making below */
    const card=(c,teaching)=>`<button type="button" class="clcard${teaching?' t':''}" data-open="${c.id}"><span class="clcard-top"><b>${esc(c.name)}${c.whispers?` <span class="clbadge" title="${esc(tr('clWhisper'))}">💬 ${c.whispers}</span>`:''}</b><small>${teaching?`${tr('classCode')} ${esc(c.code)} · ${c.n}${tr('clStudents')}`:esc(c.teacher||'')+(c.code?` · ${tr('classCode')} ${esc(c.code)}`:'')}</small></span>
      <span class="clcard-body">${teaching?esc(tr('teach')):(()=>{const left=d.assignments.filter(a=>a.class_id===c.id&&a.done<a.items.length);return left.length?`${esc(tr('myAssignments'))} ${left.length} · ${esc(left[0].title)}`:esc(tr('clDone'));})()}</span></button>`;
    const all=[...d.teaching.map(c=>card(c,true)),...d.joined.map(c=>card(c,false))];
    $('app').innerHTML=`${today.length?`<h3 class="trackhead">${tr('clToday')}</h3><ul class="clmeets">${today.map(m=>meetRow(m,{showClass:true})).join('')}</ul>`:''}${all.length?`<h3 class="trackhead">${tr('clMine')}</h3><div class="clcards">${all.join('')}</div>`:`<p class="pick">${tr('classIntro')}</p>`}
      <details class="alt cljoinmake"${all.length&&!params.get('invite')?'':' open'}><summary>${tr('clJoinOrMake')}</summary><div class="areas">
      <section class="area"><h2>${tr('join')}</h2>
        <form id="joinf" class="numrow"><input id="joincode" maxlength="9" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="${tr('clJoinCode')}" aria-label="${tr('clJoinCode')}" value="${esc(state.inviteShown?'':joinCodeOf(params.get('invite')).slice(0,8).replace(/^(.{4})(.{4})$/,'$1-$2'))}"><button type="submit" class="primary">${tr('join')}</button><span class="numerr" id="joinerr"></span></form>
        ${d.joined.length?`<p class="src">${d.joined.map(c=>`${esc(c.name)}${c.teacher?' · '+esc(c.teacher):''} <a href="#" data-leave="${c.id}">${tr('leave')}</a>`).join('<br>')}</p>`:''}
      </section>
      <section class="area"><h2>${tr('teach')}</h2>
        <form id="newclass" class="numrow"><input id="classname" maxlength="60" autocomplete="off" placeholder="${tr('className')}" aria-label="${tr('className')}"><button type="submit">${tr('newClass')}</button><span class="numerr" id="newerr"></span></form>
        <p class="src">${tr('classFree')}</p>
      </section></div></details>`;
    $('app').querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>classStream(Number(b.dataset.open)));
    wireMeetings($('app'),classHome);
    state.inviteShown=true;
    $('joinf').onsubmit=async e=>{e.preventDefault();try{const r=await joinWithCode($('joincode').value);if(r.pending){$('joinerr').textContent=tr('clJoinPending');return;}classStream(r.id);}catch(err){$('joinerr').textContent=classErr(err);}};
    $('newclass').onsubmit=async e=>{e.preventDefault();try{const c=await classApi('','POST',{name:$('classname').value});classStream(c.id);}catch(err){$('newerr').textContent=classErr(err);}};
    $('app').querySelectorAll('[data-leave]').forEach(a=>a.onclick=async e=>{e.preventDefault();if(!confirm(tr('leaveConfirm')))return;try{await classApi('/'+a.dataset.leave+'/leave','POST',{});}catch(err){}classHome();});
    $('app').querySelectorAll('[data-class]').forEach(b=>b.onclick=()=>classView(Number(b.dataset.class)));
    $('app').querySelectorAll('[data-assign]').forEach(b=>b.onclick=()=>{const a=d.assignments.find(x=>x.id===Number(b.dataset.assign));assignmentStart(a);});
    reportHeight();
    /* an assignment's own link (#/join/CODE?a=ID): straight into it, once */
    const wanted=Number(params.get('assignment'));
    if(wanted&&!state.assignmentOpened){state.assignmentOpened=true;const a=d.assignments.find(x=>x.id===wanted);if(a)assignmentStart(a);}
    /* a class's own address (#/classes?class=N), and a meeting coming back from Google or Zoom: once */
    const mc=params.get('class');
    if(/^\d{1,12}$/.test(mc||'')&&!state.classOpened){state.classOpened=true;
      if(params.get('mstate')&&params.get('mcode'))finishMeet(Number(mc));
      else classStream(Number(mc),'stream',params.get('meet_error')?{note:tr('cl_meet_api_failed')}:{});}
  }
  /* the class's join link and QR code (growth.js opens it: sign in, then one button), and each assignment's link */
  const joinLink=(code,a)=>'https://haslalab.org/go/join.html?c='+encodeURIComponent(code)+(a?'&a='+a:'');
  async function copyText(text){try{await navigator.clipboard.writeText(text);return true;}catch(e){}
    try{const t=document.createElement('textarea');t.value=text;t.style.position='fixed';t.style.opacity='0';document.body.append(t);t.select();const ok=document.execCommand('copy');t.remove();return ok;}catch(e){return false;}}
  function loadQr(){
    if(typeof window.qrcode==='function')return Promise.resolve();
    return new Promise((ok,no)=>{const sc=document.createElement('script');sc.src='vendor/qrcode/qrcode.js';sc.onload=()=>typeof window.qrcode==='function'?ok():no();sc.onerror=no;document.head.append(sc);});
  }
  async function paintJoinQr(box,url){
    try{await loadQr();if(!box.isConnected)return;const q=window.qrcode(0,'M');q.addData(url);q.make();
      box.innerHTML=q.createSvgTag({cellSize:4,margin:2,scalable:true}).replace('<svg ','<svg role="img" aria-label="'+esc(tr('clQrAlt'))+'" ');reportHeight();}
    catch(e){box.remove();reportHeight();}
  }
  async function assignmentStart(a){
    $('app').innerHTML=`<p>${tr('loading')}</p>`;
    let pool;try{pool=await allTrackItems();}catch(e){failed(()=>assignmentStart(a));return;}
    const byId=new Map(pool.map(i=>[i.id,i])),items=a.items.map(id=>byId.get(id)).filter(Boolean);
    if(!items.length){classHome();return;}
    state.session={unit:'assignment',fixed:true,assignment:true,label:a.title,items,steps:[],level:0,n:0,right:0,run:0,seen:new Set(),current:null,answered:false,xp:0};
    next();
  }
  /* a class's page, as in Google Classroom: a banner, then the stream (announcements and assignment posts), the
     classwork (each assignment and its progress; a teacher sets new ones here) and, for the teacher, the students */
  /* a class's page, as in Google Classroom: a banner; at the side the class code (teacher) and what is coming up; the
     stream (announcements with attachments, assignment posts, class comments); the classwork (each assignment with its
     practice problems and Workshop materials, turned in by the student); meetings; and, for the teacher, the students */
  const ATT_ICON={problem:'📝',set:'📚',figure:'🖼️',sim:'🧪',code:'💻',link:'🔗'};
  const attHref=a=>a.kind==='link'?a.url:'/#/workshop/share/'+(+a.id);
  const attChips=list=>(list&&list.length)?`<ul class="clatt">${list.map(a=>`<li><a href="${esc(attHref(a))}" target="${a.kind==='link'?'_blank':'_top'}" rel="noopener noreferrer"><span aria-hidden="true">${ATT_ICON[a.kind]||'📎'}</span><span><b>${esc(a.title||tr('clKind_'+a.kind))}</b><small>${esc(tr('clKind_'+a.kind))}</small></span></a></li>`).join('')}</ul>`:'';
  let myShares=null;
  async function loadMyShares(){
    if(myShares)return myShares;
    let id=null;try{const me=await api('/api/me');id=me?.id??me?.user?.id??me?.me?.id;}catch(e){}
    if(!id)return myShares=[];
    try{const r=await fetch(API+'/api/share/user/'+id+'?sort=new',{headers:{Authorization:'Bearer '+token()}});const j=await r.json();
      myShares=(j.items||[]).slice(0,60).map(x=>({kind:x.type==='python'?'code':x.type==='set'?'set':x.type==='figure'?'figure':'sim',id:+x.id,title:String(x.title||'').slice(0,80)}));}
    catch(e){myShares=[];}
    return myShares;
  }
  /* the attach row of a composer: Workshop work picked from one's shares, or an https link */
  function attachRow(host,list){
    const paint=()=>{host.querySelector('.clatt-sel').innerHTML=list.map((a,k)=>`<li><span aria-hidden="true">${ATT_ICON[a.kind]}</span>${esc(a.title||tr('clKind_'+a.kind))}<button type="button" class="mini" data-unatt="${k}" aria-label="${tr('clDelPost')}">×</button></li>`).join('');
      host.querySelectorAll('[data-unatt]').forEach(b=>b.onclick=()=>{list.splice(Number(b.dataset.unatt),1);paint();});reportHeight();};
    host.innerHTML=`<div class="clatt-btns"><button type="button" class="mini" data-att="ws">＋ ${tr('clAttachWs')}</button><button type="button" class="mini" data-att="link">＋ ${tr('clAttachLink')}</button></div><ul class="clatt-sel"></ul><div class="clatt-pick" hidden></div>`;
    const pick=host.querySelector('.clatt-pick');
    host.querySelector('[data-att="ws"]').onclick=async()=>{pick.hidden=false;pick.innerHTML=`<p class="src">${tr('loading')}</p>`;reportHeight();
      const mine=await loadMyShares();
      pick.innerHTML=mine.length?`<p class="src">${tr('clAttachPick')}</p><ul class="clatt">${mine.map((a,k)=>`<li><button type="button" data-pick="${k}"><span aria-hidden="true">${ATT_ICON[a.kind]}</span><span><b>${esc(a.title)}</b><small>${esc(tr('clKind_'+a.kind))}</small></span></button></li>`).join('')}</ul>`
        :`<p class="src">${tr('clNoWs')} <a href="/#/workshop" target="_top">${tr('clMakeWs')}</a></p>`;
      pick.querySelectorAll('[data-pick]').forEach(b=>b.onclick=()=>{const a=mine[Number(b.dataset.pick)];if(list.length<8&&!list.some(x=>x.kind===a.kind&&x.id===a.id))list.push({...a});pick.hidden=true;paint();});reportHeight();};
    host.querySelector('[data-att="link"]').onclick=()=>{pick.hidden=false;pick.innerHTML=`<div class="numrow"><input type="url" class="clatt-url" placeholder="${tr('clLinkUrl')}" aria-label="${tr('clLinkUrl')}"><button type="button" class="mini primary">${tr('clAdd')}</button></div>`;
      const inp=pick.querySelector('input');inp.focus();
      pick.querySelector('button').onclick=()=>{const v=inp.value.trim();let u;try{u=new URL(v);}catch(e){}
        if(!u||u.protocol!=='https:'){inp.setCustomValidity(tr('cl_bad_attach'));inp.reportValidity();return;}
        /* a Workshop share link becomes that work */
        const m=/#\/workshop\/share\/(\d+)/.exec(u.hash||'');if(list.length<8)list.push(m&&/haslalab\.org$/.test(u.hostname)?{kind:'sim',id:+m[1],title:''}:{kind:'link',url:u.href,title:u.hostname});pick.hidden=true;paint();};reportHeight();};
    paint();
  }
  /* 지금 회의 시작 (the teacher): open a new Meet or Zoom, paste its link (recognised as it is pasted), and it becomes the
     class's live meeting with a join button in the stream; where the owner set up the API, one button makes it */
  const liveBox=(s,open)=>`<details class="cllivebox"${open?' open':''}><summary>🎥 ${tr('clLiveStart')}</summary><form id="livef" class="clform">
      <div class="numrow"><a class="btnlink" href="https://meet.google.com/new" target="_blank" rel="noopener noreferrer">${tr('clLiveOpenMeet')}</a><a class="btnlink" href="https://zoom.us/start/videomeeting" target="_blank" rel="noopener noreferrer">${tr('clLiveOpenZoom')}</a></div>
      <p class="src">${tr('clLiveHelp')}</p>
      <input id="liveUrl" required placeholder="${tr('clLivePaste')}" aria-label="${tr('clLivePaste')}" autocomplete="off"><span class="src" id="liveSeen" role="status"></span>
      <div class="numrow"><input id="liveTitle" maxlength="80" placeholder="${tr('clLiveTitle')}" aria-label="${tr('clLiveTitle')}"><label>${tr('clMeetLen')} <select id="liveLen">${[30,45,60,90,120].map(n=>`<option value="${n}"${n===60?' selected':''}>${n}${tr('clMin')}</option>`).join('')}</select></label></div>
      <div class="numrow"><button type="submit" class="primary" id="liveGo" disabled>${tr('clLiveShare')}</button><span class="numerr" id="liveErr"></span></div>
      ${s.meet_api?.google||s.meet_api?.zoom?`<p class="src">${tr('clLiveAutoHelp')}</p><div class="numrow">${s.meet_api.google?`<button type="button" data-liveapi="google">${tr('clLiveAutoMeet')}</button>`:''}${s.meet_api.zoom?`<button type="button" data-liveapi="zoom">${tr('clLiveAutoZoom')}</button>`:''}</div>`:''}</form></details>`;
  function wireLive(id,s){
    const url=$('liveUrl');if(!url)return;
    url.oninput=()=>{const m=H.meetLinkOf(url.value);$('liveGo').disabled=!m;$('liveSeen').textContent=url.value.trim()?(m?'✓ '+tr('clLiveFound').replace('{p}',PROV[m.provider]):tr('clLiveNotFound')):'';};
    $('livef').onsubmit=async e=>{e.preventDefault();const m=H.meetLinkOf(url.value);if(!m)return;$('liveGo').disabled=true;
      try{await classApi('/'+id+'/live','POST',{url:m.url,title:$('liveTitle').value,minutes:Number($('liveLen').value)});classStream(id,'stream');}catch(err){$('liveErr').textContent=classErr(err);$('liveGo').disabled=false;}};
    document.querySelectorAll('[data-liveapi]').forEach(b=>b.onclick=async()=>{b.disabled=true;
      try{const r=await classApi('/'+id+'/live/start','POST',{provider:b.dataset.liveapi,title:$('liveTitle').value,minutes:Number($('liveLen').value),return:location.origin+'/'});(window.top||window).location.href=r.url;}
      catch(err){$('liveErr').textContent=classErr(err);b.disabled=false;}});
  }
  /* a live meeting: its join button for everyone, and the teacher's end button */
  const liveRow=(m,T)=>{const now=Date.now()/1000,on=m.starts_at<=now+300&&now<m.starts_at+m.minutes*60;
    return `<div class="cllive${on?' on':''}"><span>${on?`<b>🔴 ${tr('clLive')}</b>`:`<b>🎥 ${esc(new Date(m.starts_at*1000).toLocaleString(state.lang,{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'}))}</b>`} ${esc(m.title)} <small>${PROV[m.provider]||''}</small></span>
      ${on||m.starts_at>now?`<a class="btnlink${on?' primary':''}" href="${esc(m.url)}" target="_blank" rel="noopener noreferrer">${tr('clJoinMeet')}</a>${T&&on?`<button type="button" class="mini" data-endlive="${m.id}">${tr('clLiveEnd')}</button>`:''}`:`<small>${tr('clLiveEnded')}</small>`}</div>`;};
  /* 귓속말: a member's thread with the teacher (club leader); the leader's list of threads, then one thread */
  async function whisperPane(host,id,member){
    host.innerHTML=`<p>${tr('loading')}</p>`;
    let d;try{d=await classApi('/'+id+'/whispers'+(member?'/'+member:''));}catch(err){host.innerHTML=`<p class="numerr">${esc(classErr(err))}</p>`;return;}
    if(!host.isConnected)return;
    const when=sec=>new Date(sec*1000).toLocaleString(state.lang,{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'});
    if(d.threads){
      host.innerHTML=`<p class="src">${tr('clWhisperLeadHelp')}</p>${d.threads.length?`<ul class="clwlist">${d.threads.map(x=>`<li><button type="button" data-wthread="${x.member_id}"><span class="clav">${esc(String(x.nickname||'?').charAt(0).toUpperCase())}</span><span class="clwho"><b>${esc(x.nickname)}</b><small>${x.last.mine?tr('clWhisperYou')+': ':''}${esc(x.last.body)} · ${when(x.last.created_at)}</small></span>${x.unread?`<span class="clbadge">${x.unread}</span>`:''}</button></li>`).join('')}</ul>`:`<p class="src">${tr('clWhisperNone')}</p>`}`;
      host.querySelectorAll('[data-wthread]').forEach(b=>b.onclick=()=>whisperPane(host,id,Number(b.dataset.wthread)));
      return;
    }
    host.innerHTML=`${d.role==='leader'?`<button type="button" class="mini" id="wBack">← ${tr('clWhisperBack')}</button>`:''}
      <h3>💬 ${esc(tr('clWhisperTo').replace('{n}',d.with||tr('clTeacher')))}</h3><p class="src">🔒 ${tr(d.role==='leader'?'clWhisperLeadHelp':'clWhisperHelp')}</p>
      <ol class="clwhisper">${d.messages.map(x=>`<li class="${x.mine?'mine':''}"><p>${esc(x.body)}</p><small>${when(x.created_at)}</small></li>`).join('')||`<li class="none"><p class="src">${tr('clWhisperNone')}</p></li>`}</ol>
      <form id="whisperf" class="clcmtf"><input maxlength="1000" required placeholder="${tr('clWhisperPh')}" aria-label="${tr('clWhisperPh')}"><button type="submit" class="mini primary">${tr('clWhisperSend')}</button></form><span class="numerr" id="wErr"></span>`;
    if($('wBack'))$('wBack').onclick=()=>whisperPane(host,id,null);
    $('whisperf').onsubmit=async e=>{e.preventDefault();const inp=$('whisperf').querySelector('input'),v=inp.value.trim();if(!v)return;
      try{await classApi('/'+id+'/whispers'+(member?'/'+member:''),'POST',{body:v});whisperPane(host,id,member);}catch(err){$('wErr').textContent=classErr(err);}};
  }
  async function classStream(id,tab='stream',opt={}){
    state.mode='class';paintTabs();
    $('app').innerHTML=`<p>${tr('loading')}</p>`;
    let s,tracks=[],meets=[];
    try{[s,meets]=await Promise.all([classApi('/'+id+'/stream'),classApi('/'+id+'/meetings').then(j=>j.meetings||[]).catch(()=>[])]);
      if(s.role==='teacher'&&tab==='work')tracks=(await loadTracks()).filter(t=>P.trackAllowed(t.key,regionNow())&&t.key!=='univ');}
    catch(e){if(e.code==='not_member'||e.code==='class_not_found'){classHome();return;}failed(()=>classStream(id,tab,opt));return;}
    const T=s.role==='teacher',A=new Map(s.assignments.map(a=>[a.id,a])),when=sec=>new Date(sec*1000).toLocaleString(state.lang,{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'});
    const nowS=Date.now()/1000;
    const prog=a=>T?(a.items.length?`${a.finished||0}/${s.n}${tr('clFinished')}`:`${a.turned_in||0}/${s.n}${tr('clTurnedN')}`):a.items.length?`${a.done||0}/${a.items.length}`:(a.turned_in?tr('clTurned'):'');
    const isDone=a=>a.items.length?(a.done||0)>=a.items.length:!!a.turned_in;
    const actBtns=a=>T?'':`${a.items.length?`<button type="button" class="mini${isDone(a)?'':' primary'}" data-start="${a.id}">${(a.done||0)>=a.items.length?tr('clDone'):tr('clStart')}</button>`:''}<button type="button" class="mini" data-turnin="${a.id}" data-on="${a.turned_in?1:0}">${a.turned_in?tr('clUnturn'):tr('clTurnIn')}</button>`;
    const tabs=[['stream',tr('clStream')],['work',tr('clWork')],['meet',tr('clMeet')],['files',tr('clFiles')],['people',tr('clMembers')],['whisper',tr('clWhisper')+(s.whispers?` <span class="clbadge">${s.whispers}</span>`:'')]].map(([k,l])=>`<button type="button" role="tab" data-tab="${k}" aria-selected="${k===tab}">${l}</button>`).join('');
    const initial=n=>esc(String(n||'?').trim().charAt(0).toUpperCase()||'?');
    const comments=p=>`<div class="clcmts">${p.comments?.length?`<p class="clcmt-n">👥 ${tr('clComments').replace('{n}',p.comments.length)}</p>${p.comments.map(k=>`<div class="clcmt"><span class="clav">${initial(k.author)}</span><div><b>${esc(k.author||'')}</b> <small>${when(k.created_at)}</small>${k.mine||T?` <a href="#" class="cldel" data-delcmt="${k.id}">${tr('clDelComment')}</a>`:''}<p>${esc(k.body)}</p></div></div>`).join('')}`:''}
      <form class="clcmtf" data-cmt="${p.id}"><input maxlength="1000" placeholder="${tr('clCommentPh')}" aria-label="${tr('clCommentPh')}"><button type="submit" class="mini" aria-label="${tr('clPost')}">➤</button></form></div>`;
    const post=p=>{const a=p.assignment_id?A.get(p.assignment_id):null;
      const mt=p.meeting;
      return `<article class="clpost${a?' asg':''}${mt?' mtg':''}"><header><span class="clav">${a?'📝':initial(p.author)}</span><span class="clwho"><b>${a?`${esc(p.author||tr('clTeacher'))} · ${tr('clPostedA')}: ${esc(a.title)}`:esc(p.author||tr('clTeacher'))}</b><small>${when(p.created_at)}</small></span>${T?`<a href="#" class="cldel" data-delpost="${p.id}">${tr('clDelPost')}</a>`:''}</header>
        ${a?`<div class="clasg"><span><small>${a.due_at?tr('due')+' '+when(a.due_at)+' · ':''}${prog(a)}</small></span>${actBtns(a)}</div>${attChips(a.materials)}`:''}
        ${mt?`<p class="clbody">🎥 ${tr('clLiveBy')}</p>${liveRow(mt,T)}`:p.body?`<p class="clbody">${esc(p.body)}</p>`:''}${attChips(p.attach)}${comments(p)}</article>`;};
    /* coming up in the next week: unfinished assignments with a due date, and meetings */
    const soon=[...s.assignments.filter(a=>a.due_at&&a.due_at>nowS&&a.due_at<nowS+7*86400&&(T||!isDone(a))).map(a=>({at:a.due_at,html:`<a href="#" data-goto="work">${tr('due')} ${esc(new Date(a.due_at*1000).toLocaleDateString(state.lang,{month:'short',day:'numeric'}))} · ${esc(a.title)}</a>`})),
      ...meets.filter(m=>m.starts_at+m.minutes*60>nowS&&m.starts_at<nowS+7*86400).map(m=>({at:m.starts_at,html:`<a href="#" data-goto="meet">${esc(when(m.starts_at))} · ${esc(m.title)}</a>`}))].sort((x,y)=>x.at-y.at).slice(0,5);
    const side=`<aside class="clside">${s.code?`<section class="clbox"><h4>${tr('classCode')}</h4><p class="clcode">${esc(s.code)}</p><button type="button" class="mini" data-goto="people">${tr('clLink')}</button></section>`:''}
      <section class="clbox"><h4>${tr('clUpcoming')}</h4>${soon.length?`<ul>${soon.map(x=>`<li>${x.html}</li>`).join('')}</ul>`:`<p class="src">${tr('clNoUpcoming')}</p>`}<a href="#" class="clmore" data-goto="work">${tr('clViewAll')}</a></section></aside>`;
    const work=()=>`${s.assignments.length?`<ul class="clwork">${s.assignments.map(a=>`<li><span class="clasg-i" aria-hidden="true">📝</span><span class="clwork-b"><b>${esc(a.title)}</b><small>${a.due_at?tr('due')+' '+when(a.due_at)+' · ':''}${prog(a)}</small>${attChips(a.materials)}</span><span class="clwork-a">${actBtns(a)}</span></li>`).join('')}</ul>`:`<p class="src">${tr('clNone')}</p>`}
      ${T?`<h3>${tr('newAssignment')}</h3><form id="assignf" class="clform"><input id="asTitle" maxlength="80" placeholder="${tr('clAssignTitle')}" aria-label="${tr('clAssignTitle')}">
        <div class="numrow"><select id="asTrack"><option value="">${tr('clNoPractice')}</option>${tracks.map(t=>`<optgroup label="${esc(nameOf(t.name))}">${t.syl.map(u=>`<option value="${t.key}|${u.key}">${esc(nameOf(t.name))} · ${esc(nameOf(u.name))}</option>`).join('')}</optgroup>`).join('')}</select>
        <select id="asN"><option value="5">5</option><option value="10" selected>10</option><option value="0">${tr('allOf')}</option></select><input id="asDue" type="date" aria-label="${tr('due')}"></div>
        <textarea id="asNote" maxlength="2000" rows="3" placeholder="${tr('clNote')}"></textarea><p class="src">${tr('clMaterials')}</p><div id="asAtt"></div><div class="numrow"><button type="submit" class="primary">${tr('assign')}</button><span class="numerr" id="aserr"></span></div></form>`:''}`;
    const pad=n=>String(n).padStart(2,'0'),dflt=(()=>{const d=new Date(Date.now()+86400e3);d.setHours(19,0,0,0);return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T19:00`;})();
    const meet=()=>`${T?liveBox(s,true):''}${meets.length?`<ul class="clmeets">${meets.map(m=>meetRow(m)).join('')}</ul>`:`<p class="src">${tr('clNoMeet')}</p>`}
      ${T?`<h3>${tr('clNewMeet')}</h3><form id="meetf" class="clform">
        <div class="numrow"><select id="mKind"><option value="meeting">${tr('clKindMeeting')}</option><option value="lesson">${tr('clKindLesson')}</option></select></div>
        <input id="mTitle" maxlength="80" required placeholder="${tr('clMeetTitle')}" aria-label="${tr('clMeetTitle')}">
        <input id="mUrl" required placeholder="${tr('clMeetLink')}" aria-label="${tr('clMeetLink')}" autocomplete="off">
        <p class="src clmk">${tr('clMeetHelp')} <a href="https://zoom.us/meeting/schedule" target="_blank" rel="noopener noreferrer">${tr('clMakeZoom')}</a> · <a href="https://meet.google.com/new" target="_blank" rel="noopener noreferrer">${tr('clMakeMeet')}</a></p>
        <div class="numrow"><label>${tr('clMeetWhen')} <input id="mWhen" type="datetime-local" required value="${dflt}"></label>
          <label>${tr('clMeetLen')} <select id="mLen">${[30,45,50,60,90,120].map(n=>`<option value="${n}"${n===60?' selected':''}>${n}${tr('clMin')}</option>`).join('')}</select></label>
          <label id="mSeatsL" hidden>${tr('clSeats')} <select id="mSeats">${[1,2,3,4,5,6,8,10,15,20,30].map(n=>`<option value="${n}">${n}</option>`).join('')}</select></label>
          <label>${tr('clRepeat')} <select id="mRep"><option value="1">${tr('clOnce')}</option>${[4,8,12].map(n=>`<option value="${n}">${tr('clWeekly').replace('{n}',n)}</option>`).join('')}</select></label></div>
        <textarea id="mNote" maxlength="500" rows="2" placeholder="${tr('clNote')}"></textarea>
        <div class="numrow"><button type="submit" class="primary">${tr('clNewMeet')}</button><span class="numerr" id="meeterr"></span></div></form>`:''}`;
    $('app').innerHTML=`<div class="clpage"><button type="button" class="back" id="quit">${tr('quit')}</button>
      <div class="clbanner"><h2>${esc(s.name)}</h2><p>${esc(s.teacher)}${s.teacher?' · ':''}${s.n}${tr('clStudents')}</p>
        <p>${T?`<button type="button" class="mini" data-goto="whisper">💬 ${tr('clWhisper')}${s.whispers?` <span class="clbadge">${s.whispers}</span>`:''}</button>`:`<button type="button" class="mini" data-goto="whisper">💬 ${esc(tr('clWhisperTo').replace('{n}',s.teacher||tr('clTeacher')))}${s.whispers?` <span class="clbadge">${s.whispers}</span>`:''}</button>`}</p></div>
      ${opt.note?`<p class="clnote" role="status">${esc(opt.note)}${opt.host&&H.meetLinkOf(opt.host)?` <a class="btnlink primary" href="${esc(H.meetLinkOf(opt.host).url)}" target="_blank" rel="noopener noreferrer">${tr('clLiveHost')}</a>`:''}</p>`:''}
      ${(s.live||[]).length&&tab!=='meet'?`<div class="cllives">${s.live.map(m=>liveRow(m,T)).join('')}</div>`:''}
      <div class="cltabs" role="tablist">${tabs}</div>
      ${tab==='work'?work():tab==='meet'?meet():tab==='files'||tab==='people'||tab==='whisper'?`<div id="clPane"></div>`:`<div class="clgrid">${side}<div class="clmain">${T?liveBox(s,false):''}${T?`<form id="postf" class="clcompose"><textarea id="postIn" maxlength="2000" rows="2" placeholder="${tr('clAnnounce')}"></textarea><div id="postAtt"></div><div class="numrow"><button type="submit" class="primary">${tr('clPost')}</button><span class="numerr" id="posterr"></span></div></form>`:''}
        ${s.posts.length?s.posts.map(post).join(''):`<p class="src">${tr('clNoPosts')}</p>`}</div></div>`}</div>`;
    $('quit').onclick=classHome;
    $('app').querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>classStream(id,b.dataset.tab));
    $('app').querySelectorAll('[data-goto]').forEach(a=>a.onclick=e=>{e.preventDefault();classStream(id,a.dataset.goto);});
    $('app').querySelectorAll('[data-start]').forEach(b=>b.onclick=()=>{const a=A.get(Number(b.dataset.start));if(a)assignmentStart(a);});
    $('app').querySelectorAll('[data-turnin]').forEach(b=>b.onclick=async()=>{b.disabled=true;try{await classApi('/'+id+'/assignments/'+b.dataset.turnin+'/turnin','POST',{done:b.dataset.on!=='1'});}catch(err){}classStream(id,tab);});
    $('app').querySelectorAll('[data-delpost]').forEach(a=>a.onclick=async e=>{e.preventDefault();if(!confirm(tr('clDelPostQ')))return;try{await classApi('/'+id+'/posts/'+a.dataset.delpost,'DELETE');}catch(err){}classStream(id,tab);});
    $('app').querySelectorAll('[data-delcmt]').forEach(a=>a.onclick=async e=>{e.preventDefault();try{await classApi('/'+id+'/comments/'+a.dataset.delcmt,'DELETE');}catch(err){}classStream(id,tab);});
    $('app').querySelectorAll('[data-cmt]').forEach(f=>f.onsubmit=async e=>{e.preventDefault();const v=f.querySelector('input').value.trim();if(!v)return;
      try{await classApi('/'+id+'/posts/'+f.dataset.cmt+'/comments','POST',{body:v});classStream(id,tab);}catch(err){f.querySelector('input').setCustomValidity(classErr(err));f.querySelector('input').reportValidity();}});
    wireMeetings($('app'),()=>classStream(id,tab));
    wireLive(id,s);
    $('app').querySelectorAll('[data-endlive]').forEach(b=>b.onclick=async()=>{b.disabled=true;try{await classApi('/'+id+'/live/end','POST',{meeting_id:Number(b.dataset.endlive)});}catch(err){}classStream(id,tab);});
    if($('mUrl'))$('mUrl').addEventListener('change',()=>{const m=H.meetLinkOf($('mUrl').value);if(m)$('mUrl').value=m.url;});
    /* 자료 and 구성원 are the group's (workshop-class-storage.js); the join link and the teacher's progress table here */
    if(tab==='files')mountGroup($('clPane'),id,'files');
    if(tab==='people'){const pane=$('clPane');
      pane.innerHTML=`${s.code?`<div class="cljoin"><div class="cljoinqr" id="clQr"></div><div class="cljoinbody"><b>${tr('clLink')}</b><p class="src">${tr('clLinkHelp')}</p>
        <div class="numrow"><input id="clLinkIn" readonly value="${esc(joinLink(s.code))}" aria-label="${tr('clLink')}"><button type="button" id="clCopy">${tr('clCopy')}</button><button type="button" id="clQrBig">${tr('clQrShow')}</button>${T?`<button type="button" id="clNewCode">${tr('clNewCode')}</button>`:''}</div><span class="src" id="clMsg" role="status"></span></div></div>`
        :`<p class="src">🔒 ${tr('clInviteOnly')}</p>`}${T?`<p><button type="button" class="primary" id="clProg">${tr('clProgress')}</button></p>`:''}<div id="clGroup"></div>`;
      if(s.code){$('clCopy').onclick=async()=>{$('clMsg').textContent=(await copyText(joinLink(s.code)))?tr('clCopied'):joinLink(s.code);};$('clLinkIn').onfocus=e=>e.target.select();
        $('clQrBig').onclick=()=>{const q=$('clQr');q.classList.toggle('big');$('clQrBig').textContent=tr(q.classList.contains('big')?'clQrHide':'clQrShow');reportHeight();};
        paintJoinQr($('clQr'),joinLink(s.code));
        if($('clNewCode'))$('clNewCode').onclick=async()=>{if(!confirm(tr('clNewCodeQ')))return;try{await classApi('/'+id+'/code','POST',{});}catch(err){}classStream(id,'people');};}
      if($('clProg'))$('clProg').onclick=()=>classView(id);
      mountGroup($('clGroup'),id,'people');}
    if(tab==='whisper')whisperPane($('clPane'),id,null);
    const postAtt=[],asAtt=[];
    if($('postAtt'))attachRow($('postAtt'),postAtt);
    if($('asAtt'))attachRow($('asAtt'),asAtt);
    $('mKind')&&($('mKind').onchange=()=>{$('mSeatsL').hidden=$('mKind').value!=='lesson';reportHeight();});
    $('meetf')&&($('meetf').onsubmit=async e=>{e.preventDefault();const lesson=$('mKind').value==='lesson',when=new Date($('mWhen').value).getTime();
      try{await classApi('/'+id+'/meetings','POST',{kind:$('mKind').value,title:$('mTitle').value,url:(H.meetLinkOf($('mUrl').value)||{url:$('mUrl').value}).url,starts_at:Math.floor(when/1000),minutes:Number($('mLen').value),seats:lesson?Number($('mSeats').value):null,repeat_weeks:Number($('mRep').value),note:$('mNote').value});classStream(id,'meet');}
      catch(err){$('meeterr').textContent=classErr(err);}});
    $('postf')&&($('postf').onsubmit=async e=>{e.preventDefault();try{await classApi('/'+id+'/posts','POST',{body:$('postIn').value,attach:postAtt});classStream(id,'stream');}catch(err){$('posterr').textContent=classErr(err);}});
    $('assignf')&&($('assignf').onsubmit=async e=>{e.preventDefault();const pick=$('asTrack').value,n=Number($('asN').value);
      try{let ids=[],title=$('asTitle').value.trim();
        if(pick){const [tk,syl]=pick.split('|'),t=tracks.find(x=>x.key===tk),items=(await trackItems(tk)).filter(i=>i.syl===syl).sort((a,b)=>a.s-b.s);
          ids=(n?items.slice(0,n):items).map(i=>i.id).slice(0,40);if(!title)title=nameOf(t.name)+' · '+nameOf(t.syl.find(u=>u.key===syl).name);}
        if(!title&&asAtt[0])title=asAtt[0].title||tr('clKind_'+asAtt[0].kind);
        const due=$('asDue').value?Math.floor(new Date($('asDue').value+'T23:59').getTime()/1000):null;
        await classApi('/'+id+'/assignments','POST',{title,items:ids,materials:asAtt,due_at:due,note:$('asNote').value});classStream(id,'stream');}
      catch(err){$('aserr').textContent=classErr(err);}});
    reportHeight();
  }
  async function classView(id){
    state.mode='class';paintTabs();
    $('app').innerHTML=`<p>${tr('loading')}</p>`;
    let c,tracks;try{[c,tracks]=await Promise.all([classApi('/'+id),loadTracks()]);}catch(e){failed(()=>classView(id));return;}
    $('app').innerHTML=`<div class="session"><div class="shead"><button type="button" class="back" id="quit">${tr('quit')}</button><span class="unitname">${esc(c.name)}</span><span class="lvl">${tr('classCode')} ${esc(c.code)}</span></div>
      <p class="src">${tr('shareCode')}</p>
      <div class="cljoin"><div class="cljoinqr" id="clQr" aria-hidden="false"></div><div class="cljoinbody"><b>${tr('clLink')}</b><p class="src">${tr('clLinkHelp')}</p>
        <div class="numrow"><input id="clLinkIn" readonly value="${esc(joinLink(c.code))}" aria-label="${tr('clLink')}"><button type="button" id="clCopy">${tr('clCopy')}</button><button type="button" id="clQrBig">${tr('clQrShow')}</button></div><span class="src" id="clMsg" role="status"></span></div></div>
      <div class="skills"><table><thead><tr><th>${tr('student')}</th><th>${tr('answered')}</th><th>${tr('lastActive')}</th>${c.assignments.map(a=>`<th>${esc(a.title)}</th>`).join('')}<th></th></tr></thead><tbody>
      ${c.members.map(m=>`<tr><td>${esc(m.nickname||'#'+m.id)}<br><small>${m.units.sort((x,y)=>x.rating-y.rating).slice(0,2).map(u=>esc(unitName(u.unit))+' '+tr(LEVELS[levelOf(ratingStep(u.rating))])).join(' · ')}</small></td><td>${m.answered}</td><td>${day(m.lastAt)}</td>${c.assignments.map(a=>`<td>${m.assignments[a.id]||0}/${a.items.length}</td>`).join('')}<td><a href="#" data-remove="${m.id}">${tr('remove')}</a></td></tr>`).join('')||`<tr><td colspan="${4+c.assignments.length}">${tr('noStudents')}</td></tr>`}
      </tbody></table></div>
      ${c.assignments.length?`<h3>${tr('clAssignLinks')}</h3><ul class="clalinks">${c.assignments.map(a=>`<li><span>${esc(a.title)}${a.due_at?' · '+tr('due')+' '+day(a.due_at):''}</span> <button type="button" class="mini" data-alink="${a.id}">${tr('clCopyA')}</button></li>`).join('')}</ul>`:''}
      <h3>${tr('newAssignment')}</h3>
      <form id="assignf" class="numrow"><select id="asTrack">${tracks.map(t=>`<optgroup label="${esc(nameOf(t.name))}">${t.syl.map(u=>`<option value="${t.key}|${u.key}">${esc(nameOf(t.name))} · ${esc(nameOf(u.name))}</option>`).join('')}</optgroup>`).join('')}</select>
        <select id="asN"><option value="5">5</option><option value="10" selected>10</option><option value="0">${tr('allOf')}</option></select>
        <input id="asDue" type="date" aria-label="${tr('due')}"><button type="submit" class="primary">${tr('assign')}</button><span class="numerr" id="aserr"></span></form>
      <div class="actions"><button type="button" id="closeClass">${tr('closeClass')}</button></div></div>`;
    $('quit').onclick=()=>classStream(id,'people');
    const say=t=>{$('clMsg').textContent=t;};
    $('clCopy').onclick=async()=>say((await copyText(joinLink(c.code)))?tr('clCopied'):joinLink(c.code));
    $('clLinkIn').onfocus=e=>e.target.select();
    $('clQrBig').onclick=()=>{const q=$('clQr');q.classList.toggle('big');$('clQrBig').textContent=tr(q.classList.contains('big')?'clQrHide':'clQrShow');reportHeight();};
    $('app').querySelectorAll('[data-alink]').forEach(b=>b.onclick=async()=>{const u=joinLink(c.code,Number(b.dataset.alink));say((await copyText(u))?tr('clCopiedA'):u);});
    paintJoinQr($('clQr'),joinLink(c.code));
    $('assignf').onsubmit=async e=>{
      e.preventDefault();const [tk,syl]=$('asTrack').value.split('|'),n=Number($('asN').value);
      try{const t=tracks.find(x=>x.key===tk),items=(await trackItems(tk)).filter(i=>i.syl===syl).sort((a,b)=>a.s-b.s);
        const ids=(n?items.slice(0,n):items).map(i=>i.id).slice(0,40),due=$('asDue').value?Math.floor(new Date($('asDue').value+'T23:59').getTime()/1000):null;
        await classApi('/'+id+'/assignments','POST',{title:nameOf(t.name)+' · '+nameOf(t.syl.find(u=>u.key===syl).name),items:ids,due_at:due});classView(id);}
      catch(err){$('aserr').textContent=classErr(err);}
    };
    $('app').querySelectorAll('[data-remove]').forEach(a=>a.onclick=async e=>{e.preventDefault();if(!confirm(tr('removeConfirm')))return;try{await classApi('/'+id+'/members/'+a.dataset.remove,'DELETE');}catch(err){}classView(id);});
    $('closeClass').onclick=async()=>{if(!confirm(tr('closeConfirm')))return;try{await classApi('/'+id,'DELETE');}catch(err){}classHome();};
    reportHeight();
  }
  /* ── first visit (and right after sign-up): who are you? Like a language app's first questions — region, school level,
     goal, olympiad experience, daily goal — then every unit starts at the step this suggests (learn-path.js startStep) and
     the first problems come from the region's exams (startExams): Korea the CSAT, India JEE, the US F=ma and the USAPhO,
     elsewhere AP Physics. The placement test can then refine it. ── */
  const pickName=o=>o?(state.lang==='ko'?o.ko:o.en):'';
  function startHome(edit){
    if(token()&&!state.learnerDone){(state.learnerP||(state.learnerP=loadLearner())).finally(()=>startHome(edit));return;}
    state.mode='start';state.session=null;paintTabs();paintStats();tellUnit('');
    const old=saved.profile||{},tz=(()=>{try{return Intl.DateTimeFormat().resolvedOptions().timeZone;}catch(e){return '';}})();
    const a={region:old.region||P.guessRegion(state.lang,tz,countryOf()),level:old.level||'',goal:old.goal||'',oly:old.oly??0,daily:state.learner?.daily_goal||old.daily||10,stage:saved.studyLevel||''};
    /* a member's daily goal was set at sign-up (the goal panel and Settings change it): only guests choose it here */
    const steps=['region','level','goal','oly','stage',...(state.learner?.daily_goal?[]:['daily'])];let i=0;
    const q=()=>{
      const key=steps[i];if(key==='oly'&&a.goal!=='olympiad'){i+=dir;return q();}
      const R=P.REGIONS[a.region]||P.REGIONS.global;
      if(key==='stage'){
        const cur=a.stage||H.defaultLevel(a);
        $('app').innerHTML=`<div class="session onboard"><div class="shead"><button type="button" class="back" id="obBack">← ${tr('back')}</button><span class="progress" aria-hidden="true"><i style="width:${Math.round(100*i/steps.length)}%"></i></span></div>
          <h2>${tr('ob_stage')}</h2><p class="src">${tr('lvIntro')}</p><div class="obopts">${levelCards(cur)}</div></div>`;
        $('app').querySelectorAll('[data-level]').forEach(b=>b.onclick=()=>{a.stage=b.dataset.level;dir=1;i++;q();});
        $('obBack').onclick=()=>{dir=-1;i--;q();};
        reportHeight();return;
      }
      const opts={
        region:Object.entries(P.REGIONS).map(([k,r])=>[k,pickName(r.name),k==='kr'?tr('obKr'):k==='in'?tr('obIn'):k==='us'?tr('obUs'):tr('obGlobal')]),
        level:P.LEVELS.map(([k,n])=>[k,pickName(n),'']),
        goal:[['school',tr('goSchool'),''],['exam',tr('goExam'),pickName(R.examName)],['olympiad',tr('goOly'),pickName(R.olyName)],['curious',tr('goCurious'),'']],
        oly:[[0,tr('oly0'),''],[1,tr('oly1'),''],[2,tr('oly2'),'']],
      }[key];
      /* a guest's daily goal: the stepper from learner-form.js, 1 to 50, 10 suggested */
      if(key==='daily'&&LF()){
        LF().addStyle(document);
        $('app').innerHTML=`<div class="session onboard"><div class="shead"><button type="button" class="back" id="obBack">← ${tr('back')}</button><span class="progress" aria-hidden="true"><i style="width:${Math.round(100*i/steps.length)}%"></i></span></div>
          <h2>${tr('ob_daily')}</h2><form id="obGoal">${LF().goalHtml(state.lang,a.daily)}<div class="actions"><button type="submit" class="primary">${tr('goalNext')}</button></div></form></div>`;
        const read=LF().wireGoal($('obGoal'),state.lang);
        $('obGoal').onsubmit=e=>{e.preventDefault();const g=read();if(!g)return;a.daily=g;dir=1;i++;if(i>=steps.length)finish();else q();};
        $('obBack').onclick=()=>{dir=-1;i--;q();};
        reportHeight();return;
      }
      $('app').innerHTML=`<div class="session onboard"><div class="shead">${i?`<button type="button" class="back" id="obBack">← ${tr('back')}</button>`:edit?`<button type="button" class="back" id="obBack">${tr('quit')}</button>`:''}<span class="progress" aria-hidden="true"><i style="width:${Math.round(100*i/steps.length)}%"></i></span></div>
        <h2>${tr('ob_'+key)}</h2><div class="obopts">${opts.map(([v,label,note])=>`<button type="button" class="unit${String(a[key])===String(v)?' cur':''}" data-v="${v}"><span class="name"><b>${esc(label)}</b>${note?`<small>${esc(note)}</small>`:''}</span></button>`).join('')}</div></div>`;
      $('app').querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>{a[key]=key==='oly'?Number(b.dataset.v):b.dataset.v;dir=1;i++;if(i>=steps.length)finish();else q();});
      if($('obBack'))$('obBack').onclick=()=>{if(!i){todayHome();return;}dir=-1;i--;q();};
      reportHeight();
    };
    let dir=1;
    const finish=()=>{
      const {stage,...rest}=a,profile={...rest,at:Math.floor(Date.now()/1000)},step=P.startStep(profile);
      saved.profile=profile;saved.studyLevel=stage||H.defaultLevel(profile);dailyEnsure(saved.studyLevel);
      /* the daily problems follow the goal just chosen: their levels become that one level (the rest of the settings stay) */
      {const cur=H.newerPrefs(saved.dailyPrefs,state.learnerPrefs)||H.cleanDailyPrefs({}),v={...cur,levels:[saved.studyLevel],at:Math.floor(Date.now()/1000)};saved.dailyPrefs=v;state.learnerPrefs=null;
        if(token())api('/api/me/learner/daily','POST',{prefs:v}).then(r=>{if(r?.daily_prefs){state.learnerPrefs=r.daily_prefs;saved.dailyPrefs=r.daily_prefs;save();}}).catch(()=>{});}
      /* every unit with no answers yet starts at that step (the answers that follow move each one on its own) */
      for(const area of P.AREAS)for(const sub of area.subtopics){const unit=area.key+'/'+sub.key,k=saved.skills[unit];
        if(!k||!k.n)record('start-'+area.key,'diag',unit,step,'place');}
      save();scheduleSync();
      const exams=[tr('lvTitle')+' '+saved.studyLevel.slice(1)+' · '+levelName(saved.studyLevel)];
      $('app').innerHTML=`<div class="session summary onboard"><p class="eyebrow">${tr('obDone')}</p><p class="big">${tr('step')} ${step}</p>
        <p>${tr(LEVELS[levelOf(step)])} · ${esc(exams.join(' · '))}</p><p class="src">${tr('obNext')}</p>
        <p class="src">${tr('diagBody')}</p><div class="actions"><button type="button" class="primary" id="obDiag">${tr('diagStart')}</button></div></div>`;
      $('obDiag').onclick=()=>diagStart();reportHeight();
    };
    loadTracks().catch(()=>{}).finally(q);
  }
  /* the problems a learner starts on: their exams, as graded items */
  /* the problems a learner starts on: the chosen level's pool (practice-tools.js STUDY_LEVELS), as set items */
  /* the daily settings' levels (or the study level), each problem tagged with its level and carrying its rating: the
     calibrated one from the server (GET /api/practice/items) when it has answers behind it, else its prior */
  async function startPool(){
    const P=prefsNow(),levels=P.levels.length?P.levels:[studyLevel()],seen=new Set(),out=[];
    await loadItemRatings();
    const lists=await Promise.all(levels.map(lv=>levelItems(lv).then(a=>a.map(i=>({...i,lv}))).catch(()=>[])));
    for(const i of lists.flat())if(!seen.has(i.id)){seen.add(i.id);out.push(i);}
    const items=out.length?out:(await allTrackItems()).map(i=>({...i,lv:studyLevel()}));
    return items.map(i=>({...i,r:itemRating(i)}));
  }
  /* calibrated on the server, else the labelled prior (practice/item-priors.json), else the step formula */
  const itemRating=i=>H.pickRating(i,state.itemR,state.itemPriors);
  async function loadItemPriors(){
    if(state.itemPriors)return;
    try{const r=await fetch('practice/item-priors.json',{cache:'no-cache'});const j=r.ok?await r.json():null;state.itemPriors=j&&typeof j.items==='object'&&j.items?j.items:{};}catch(e){state.itemPriors={};}
  }
  async function loadItemRatings(){
    await loadItemPriors();
    if(!token()||state.itemRAt>Date.now()-600000)return;
    try{const r=await api('/api/practice/items');if(r&&typeof r.items==='object')state.itemR=r.items;if(r&&typeof r.obs==='object')state.obs=r.obs;state.itemRAt=Date.now();}catch(e){state.itemRAt=Date.now();}
  }
  /* the home page's own problem: today's set starts at once, one problem after another, no list in between */
  function startTodaySession(chosen,pool){dailyEnsure(studyLevel());for(const lv of new Set(chosen.map(i=>i.lv).filter(Boolean)))dailyEnsure(lv);state.lastMove=null;
    state.session={unit:'today',fixed:true,daily:true,lv:studyLevel(),pool:pool||chosen,items:chosen,steps:[],level:0,n:0,right:0,run:0,seen:new Set(),current:null,answered:false,xp:0,total:todayCount()};next();}
  /* the home page's first visit: only the four level cards, then the first problem. The full questions (region, school
     year, goal, daily target) stay in the settings; until then every unit starts at the step startStep() gives the level. */
  const QUICK_PROFILE={L1:{},L2:{goal:'ap'},L3:{goal:'contest'},L4:{goal:'olympiad',oly:1},L5:{level:'uni'}};
  function quickStart(){
    const wl=welcomeLevel();if(wl&&QUICK_PROFILE[wl]){applyQuickLevel(wl);return;}
    state.mode='start';state.session=null;paintTabs();paintStats();tellUnit('');
    $('app').innerHTML=`<div class="session onboard"><h2>${tr('lvPick')}</h2><p class="src">${tr('quickIntro')}</p><div class="obopts">${levelCards('')}</div></div>`;
    $('app').querySelectorAll('[data-level]').forEach(b=>b.onclick=()=>applyQuickLevel(b.dataset.level));
    reportHeight();
  }
  /* the level picked on the first visit (purpose.js, the welcome sheet) is used as if picked here: no second question */
  const welcomeLevel=()=>{try{const v=localStorage.getItem('hlStudyLevel')||'';return /^L[1-5]$/.test(v)?v:'';}catch(e){return '';}};
  function applyQuickLevel(key){
      const tz=(()=>{try{return Intl.DateTimeFormat().resolvedOptions().timeZone;}catch(e){return '';}})();
      const profile={region:P.guessRegion(state.lang,tz,countryOf()),level:'',goal:'',oly:0,daily:state.learner?.daily_goal||10,...QUICK_PROFILE[key],quick:true,at:Math.floor(Date.now()/1000)},step=P.startStep(profile);
      saved.profile=profile;saved.studyLevel=key;dailyEnsure(key);
      for(const area of P.AREAS)for(const sub of area.subtopics){const unit=area.key+'/'+sub.key,k=saved.skills[unit];
        if(!k||!k.n)record('start-'+area.key,'diag',unit,step,'place');}
      save();scheduleSync();playHome();
  }
  async function playHome(){
    if(!saved.profile){quickStart();return;}
    if(!placedAt(studyLevel())){todayHome();return;}
    state.mode='today';state.session=null;paintTabs();paintStats();
    $('app').innerHTML=`<p>${tr('loading')}</p>`;
    let items;try{items=await startPool();}catch(e){failed(playHome);return;}
    const {chosen,pool}=chooseToday(items);
    if(!chosen.length){todayHome();return;}
    startTodaySession(chosen,pool);
  }
  /* ── pace: a suggested time from the problem's step and a running clock that turns amber past it; it never stops
     the learner from answering. The time taken goes into the session summary. ── */
  const setTotal=s=>s.diag?Math.min(H.DIAG_MAX,s.diag.areas.reduce((n,a)=>n+Math.min(H.DIAG_AREA_MAX,s.diag.byArea[a].length),0)):s.total||SESSION;
  let paceTick=0;
  /* the suggested time; in today's problems the settings' time per problem when one is set */
  const limitOf=()=>{const s=state.session;if(!isDaily(s))return 0;const t=prefsNow().time;return t>0?t*60:0;};
  /* the daily time setting holds for ordinary problems; a long or hard one (more than twice that) keeps its own time */
  const paceOf=item=>{const L=limitOf(),p=H.paceFor(item);return L&&p<=L*2?L:p;};
  const paceHtml=item=>state.session?.timer===false?'':`<span class="pace" id="pace" title="${tr('time')} ${H.clock(paceOf(item))}"><span class="pt" id="pacet">0:00</span><small>/ ${H.clock(paceOf(item))}</small></span>`;
  function paintPace(){
    const p=state.pace,el=$('pace');if(!p||!el){clearInterval(paceTick);return;}
    const t=((p.end||Date.now())-p.t0)/1000;$('pacet').textContent=H.clock(t);el.classList.toggle('over',t>p.sug);
    if(p.limit&&!p.end&&!p.warned&&t>p.sug){p.warned=true;flash(tr('dTimeUp'));}
  }
  /* the starting time: the official paper's share (practice/paper-time.json) or the rating's; blended with learners' own
     solving times once the server has a few (GET /api/practice/items obs) */
  const timed=item=>{if(!item)return item;const o=state.obs?.[item.id],base=Number.isFinite(item.sec)&&item.sec>0?item.sec:state.paperSec?.[item.id]||0;
    const start=base||H.paceFor(item);return {...item,sec:Array.isArray(o)&&o[2]>0?H.blendPace(start,o[2],o[3]):start};};
  function startPace(item){clearInterval(paceTick);state.pace={id:item.id,t0:Date.now(),sug:paceOf(timed(item)),limit:!!limitOf()};paintPace();if($('pace'))paceTick=setInterval(paintPace,1000);}
  /* stops the clock for this item and adds the time to the running set */
  function stopPace(item){
    const p=state.pace;if(!p||p.id!==item.id||p.end)return;p.end=Date.now();clearInterval(paceTick);paintPace();
    const s=state.session;if(s)(s.times||=[]).push({t:(p.end-p.t0)/1000,sug:p.sug});
  }
  /* ── strike-out: a small ✕ beside each choice (or a long press on the choice) crosses it out; it stays clickable ── */
  function addStrike(root){
    root.querySelectorAll('.choice').forEach(b=>{
      const w=document.createElement('div');w.className='chrow';b.before(w);
      const x=document.createElement('button');x.type='button';x.className='strike';x.textContent='✕';x.setAttribute('aria-label',tr('strike'));x.setAttribute('aria-pressed','false');x.title=tr('strike');
      const flip=()=>{const on=!b.classList.contains('struck');b.classList.toggle('struck',on);x.setAttribute('aria-pressed',String(on));x.setAttribute('aria-label',tr(on?'unstrike':'strike'));x.title=tr(on?'unstrike':'strike');x.textContent=on?'↺':'✕';};
      x.onclick=flip;w.append(b,x);
      /* no long-press strike on touch: a slow tap struck the choice instead of answering (the ✕ button strikes) */
      b.addEventListener('contextmenu',e=>{if(e.pointerType!=='mouse')e.preventDefault();});
    });
  }
  /* ── the review queue (1, 3, 7, 21 days) and the record of when each problem was last tried ── */
  /* t: a readable name for the lists (the exam and question for school items, competition, year and problem for contest items) */
  const titleOf=item=>String(item.src||(item.kind==='contest'?[item.c,item.year,item.key].filter(Boolean).join(' · '):'')||'').slice(0,120);
  const metaOf=item=>({...(item.kind==='contest'?{k:'contest',c:item.c}:{k:item.kind==='track'?'track':'exam',u:item.u}),...(titleOf(item)?{t:titleOf(item)}:{})});
  /* the achievements this page sees (home-show.js reads hlAchTrack): wrong tries before a right one, a first try under a
     minute, the run of right answers, the languages solved in, a problem above one's own rating solved first time */
  function achTrack(item,outcome){
    let t;try{t=JSON.parse(localStorage.getItem('hlAchTrack')||'null')||{};}catch(e){t={};}
    const ok=outcome!=='wrong',hinted=outcome==='hinted',wrongs=t.wrongs&&typeof t.wrongs==='object'?t.wrongs:{},first=!(item.id in saved.recent)&&!(item.id in wrongs);
    if(!ok){wrongs[item.id]=(wrongs[item.id]|0)+1;t.run=0;}
    else{
      if((wrongs[item.id]|0)>=3)t.edison=1;
      t.run=(t.run|0)+1;t.bestRun=Math.max(t.bestRun|0,t.run);
      const p=state.pace;if(first&&!hinted&&p&&p.id===item.id&&p.end&&(p.end-p.t0)<60000)t.tachyon=1;
      const own=saved.skills?.[item.u]?.rating??START;if(first&&!hinted&&Number.isFinite(item.s)&&stepRating(item.s)>own)t.leap=1;
      (t.langs||={})[state.lang||'ko']=1;
      delete wrongs[item.id];
    }
    const ids=Object.keys(wrongs);if(ids.length>300)for(const id of ids.slice(0,ids.length-300))delete wrongs[id];
    t.wrongs=wrongs;try{localStorage.setItem('hlAchTrack',JSON.stringify(t));}catch(e){}
  }
  function noteOutcome(item,outcome){
    achTrack(item,outcome);
    saved.review=H.reviewUpdate(saved.review,item.id,outcome,today(),metaOf(item));
    saved.recent[item.id]=Math.floor(Date.now()/1000);
    const ids=Object.keys(saved.recent);if(ids.length>800)for(const [id] of Object.entries(saved.recent).sort((a,b)=>a[1]-b[1]).slice(0,ids.length-800))delete saved.recent[id];
    save();
  }
  const dueNow=()=>H.dueIds(saved.review,today());
  /* ── a daily problem ("오늘의 문제"), one per screen as in a language app: skip moves on at once; a hint costs 25 % of
     the problem's XP (never below 25 %, league.js hintMult on the server) and brings the problem back once tomorrow;
     "I can't solve this" moves on, lowers the daily difficulty and does not bring it back; "I solved it" opens only
     once the answer has been checked (a choice, a typed answer, or the marked working) ── */
  function dailyFoot(extra){
    return `<span class="footbtns dfoot">${extra||''}<button type="button" id="skip">${tr('skip')}</button><button type="button" id="hint">💡 ${tr('hint')}</button><button type="button" id="giveup">${tr('giveUp')}</button><button type="button" class="primary" id="next" disabled title="${esc(tr('dWait'))}">${tr('solvedIt')}</button></span>`;
  }
  const kindMode=item=>item.kind==='track'?'track':item.kind==='contest'?'contest':'exam';
  function hintsOf(item){
    if(item.kind==='track'){const v=viewOf(item);return H.hintList({...item,hints:v.hints,sol:v.sol});}
    return H.hintList(item,{choices:item.kind!=='contest'&&!!state.session?.freeExam});
  }
  function paintDailyHints(item){
    const s=state.session,box=$('hints');if(!box||!s)return;
    const shown=hintsOf(item).slice(0,s.shown||0);
    box.innerHTML=shown.map((h,i)=>`<p class="hintbox"><b>${h.kind==='solstep'?tr('dSolStep'):tr('hint')+' '+(i+1)}</b> ${h.kind==='choices'?esc(tr('dChoicesHint')):esc(h.text)}</p>`).join('')
      +(s.hints?`<p class="src hintcost" id="hintcost">${esc(tr('dHintCost').replace('{n}',s.hints).replace('{p}',Math.round(100*H.hintMult(s.hints))))} · ${tr('dHintTomorrow')}</p>`:'');
    typeset(box);reportHeight();
  }
  /* a hint used: recorded at once (the server counts it against the problem's league XP whatever the answer says), and the
     problem goes into tomorrow's set once (practice-tools.js reviewUpdate, "once") */
  function useHint(s,item){
    s.hints=(s.hints|0)+1;
    record(item.id,kindMode(item),item.u,item.s,'hint');
    saved.review=H.reviewUpdate(saved.review,item.id,'hinted',today(),{...metaOf(item),once:1});save();
    paintDailyHints(item);
  }
  function wireDaily(s,item,showChoices){
    s.hints=0;s.shown=0;
    const hb=$('hint'),label=()=>{const l=hintsOf(item);hb.disabled=s.answered||!l.length||s.shown>=l.length;hb.title=l.length?'':tr('dHintNone');hb.innerHTML=`💡 ${tr('hint')}${l.length?` <small>${s.shown}/${l.length}</small>`:''}`;};
    label();
    hb.onclick=()=>{const l=hintsOf(item);if(s.answered||s.shown>=l.length)return;const h=l[s.shown++];if(h.kind==='choices')showChoices();useHint(s,item);label();};
    $('giveup').onclick=()=>giveUp(s,item);
  }
  function giveUp(s,item){
    if(s.answered||state.session!==s)return;s.answered=true;stopPace(item);
    record(item.id,kindMode(item),item.u,item.s,'giveup');
    delete saved.wrong[item.id];delete saved.review[item.id];saved.recent[item.id]=Math.floor(Date.now()/1000);
    if(!saved.days.includes(today())){saved.days.push(today());saved.days=saved.days.slice(-400);}
    save();paintStats();paintTabs();clearTimeout(draftTimer);Drafts.del(item.id).catch(()=>{});
    flash(tr('dGiveUpNote'));next();
  }
  /* a daily written problem that cannot be marked (a guest, or no markings left today): "Next" opens at once and only
     moves on. Recorded as a skip in the daily context, so it moves no rating, teaches the problem nothing and earns no XP;
     a short line says so */
  /* a daily problem set as written: no choices and no typed box, only the working, handed in and marked */
  function asWritten(s,item){
    const app=$('app');app.querySelectorAll('.choices,#ansbox,#showch,#numf').forEach(el=>el.remove());
    s.free=null;s.freeExam=false;
    app.querySelector('.q')?.insertAdjacentHTML('afterend',`<p class="dwrit" id="dWrit">${esc(tr('dWrittenAsk'))}</p>`);
  }
  function dailyUnrated(s,item){
    const nb=$('next');if(!nb||state.session!==s||s.answered)return;
    nb.disabled=false;nb.removeAttribute('title');nb.textContent=tr('dMoveOn')+' →';nb.classList.add('dunr');
    if(!$('dUnrated'))$('feedback').insertAdjacentHTML('beforeend',`<p class="dunrated" id="dUnrated"><b>${esc(tr('dUnrated'))}</b><br><span class="src">${esc(tr('dUnratedWhy'))}</span></p>`);
    nb.onclick=()=>{
      if(state.session!==s)return;
      if(!s.answered){s.answered=true;stopPace(item);record(item.id,kindMode(item),item.u,item.s,'skip');
        saved.recent[item.id]=Math.floor(Date.now()/1000);if(!saved.days.includes(today())){saved.days.push(today());saved.days=saved.days.slice(-400);}
        save();paintStats();clearTimeout(draftTimer);}
      next();
    };
    reportHeight();
  }
  /* the answer is checked: "next" (in a daily problem "I solved it", or "Continue" after a miss) opens; after a grading
     it only moves on ("Next"): the grading already moved the rating, once */
  /* ── how hard it felt: after an answer, a member says easier / about right / harder than the rating shown; the counts
     sit beside it (POST /api/practice/vote; the server takes a vote only from someone who tried the problem) ── */
  function voteRow(){
    const item=state.session?.current||state.contestItem,fb=$('feedback');
    if(!token()||!item?.id||!fb||$('dvote'))return;
    fb.insertAdjacentHTML('afterend',`<div class="dvote" id="dvote" role="group" aria-label="${tr('voteQ')}"><span class="src">${tr('voteQ')}</span>${[-1,0,1].map(v=>`<button type="button" class="mini" data-vote="${v}">${tr(['voteEasy','voteOk','voteHard'][v+1])} <b></b></button>`).join('')}</div>`);
    const box=$('dvote'),paint=r=>{const c=r?.votes?.[item.id]||[0,0,0],mine=r?.mine?.[item.id];
      box.querySelectorAll('[data-vote]').forEach(b=>{const v=Number(b.dataset.vote);b.querySelector('b').textContent=c[v+1]?String(c[v+1]):'';b.setAttribute('aria-pressed',String(mine===v));});};
    api('/api/practice/votes','POST',{ids:[item.id]}).then(paint).catch(()=>{});
    box.querySelectorAll('[data-vote]').forEach(b=>b.onclick=async()=>{
      clearTimeout(syncTimer);try{await sync();}catch(e){}
      try{paint(await api('/api/practice/vote','POST',{item_id:item.id,vote:Number(b.dataset.vote)}));}catch(e){flash(tr('voteLater'));}
    });
  }
  function ready(ok){
    const b=$('next');if(!b)return;b.hidden=false;b.disabled=false;
    try{voteRow();}catch(e){}
    if(isDaily(state.session)){const graded=!!W.gradedId&&W.item?.id===state.session.current?.id;b.removeAttribute('title');b.textContent=(graded?tr('dMoveOn'):ok===false?tr('dContinue'):tr('solvedIt'))+' →';for(const id of ['hint','giveup'])if($(id))$(id).hidden=true;if($('dlv'))$('dlv').textContent=dailyText();}
  }
  /* ── under each problem: show your working, save for later, and report a problem ── */
  const REASONS=['rWrongAnswer','rTypo','rFigure','rTranslation','rOther'];
  const REASON_API={rWrongAnswer:'wrong_answer',rTypo:'typo',rFigure:'figure',rTranslation:'translation',rOther:'other'};
  const laterLabel=on=>on?'★ '+tr('laterOn'):'☆ '+tr('later');
  const bandLabel=b=>tr(b==='pass'?'bandPass':b==='partial'?'bandPartial':'bandRetry');
  const lastGradedHtml=id=>{const g=saved.graded[id];return g?`<span class="lastgr band-${g.band}" id="lastgr">${tr('wLast')} ${Math.round(100*g.fraction)}% · ${bandLabel(g.band)} · ${day(g.at)}</span>`:'<span id="lastgr" hidden></span>';};
  function toolsHtml(item,opt){return `<div class="ptools"><button type="button" class="mini" id="writeBtn" aria-expanded="false">${tr('wOpen')}</button>${opt?.noLater?'':`<button type="button" class="mini" id="laterBtn" aria-pressed="${!!saved.later[item.id]}">${laterLabel(saved.later[item.id])}</button>`}<button type="button" class="mini quiet" id="reportBtn" aria-expanded="false">${tr('report')}</button>${lastGradedHtml(item.id)}</div><div id="draftBar"></div><div id="written"></div><div id="report"></div>`;}
  function wireTools(item,label){
    W.toolLabel=label;
    if($('laterBtn'))$('laterBtn').onclick=()=>{
      if(saved.later[item.id])delete saved.later[item.id];else saved.later[item.id]={...metaOf(item),at:Math.floor(Date.now()/1000),t:String(label||item.id).slice(0,120)};
      save();const on=!!saved.later[item.id];$('laterBtn').textContent=laterLabel(on);$('laterBtn').setAttribute('aria-pressed',String(on));paintTabs();
    };
    $('reportBtn').onclick=()=>openReport(item,label);
  }

  /* ── written answers: the working (photos, the pad, or a file) goes to POST /api/learn/grade and is marked against a
     rubric. The band decides what happens next (practice-tools.js moveOn); the last result per problem stays in
     saved.graded. ctx (from each mode): source, mode, unit, step, xpItem, open, noText, gradeItem(), answered(),
     solve(), miss(), lock(), hint() ── */
  const W={pages:[],mode:'photo',sub:null};
  const writtenDefault=noChoices=>H.levelInfo(studyLevel()).written||!!noChoices;
  const BAND_RANK={retry:0,partial:1,pass:2};
  function wireWritten(item,ctx){
    const btn=$('writeBtn');if(!btn)return;
    clearTimeout(W.hoTimer);
    /* the grading carries the problem's unit and step, so it can be the answer's one rating move */
    const gi=ctx.gradeItem;if(gi&&!gi.withUnit){ctx.gradeItem=()=>({...gi(),unit:ctx.unit,step:gradeStepOf(item,ctx)});ctx.gradeItem.withUnit=true;}
    Object.assign(W,{item,ctx,pages:[],sub:null,padState:null,busy:false,bandSeen:null,locked:false,penSeen:false,read:null,draftHeld:false,handoff:null,gradedId:null});
    /* a choice problem is answered by its choices: the working is an option, offered on the button */
    if(ctx.optional)btn.textContent=tr('wOpenOpt');
    btn.onclick=()=>$('written').innerHTML?closeWritten():openWritten();
    if(ctx.open)openWritten();
    if(ctx.noText)return;
    Drafts.get(item.id).then(d=>{
      if(!d||W.item!==item||H.draftEmpty(d))return;
      if(state.autoResume===item.id){state.autoResume=null;resumeDraft(d);return;}
      W.draftHeld=true;
      const bar=$('draftBar');if(!bar)return;
      bar.innerHTML=`<div class="draftbar" role="status"><span><b>${tr('dHas')}</b><small>${draftSummary(d)}</small></span><span class="dbtns"><button type="button" class="primary" id="dResume">${tr('dResume')}</button><button type="button" id="dDrop">${tr('dDrop')}</button></span></div>`;
      $('dResume').onclick=()=>resumeDraft(d);
      $('dDrop').onclick=()=>{W.draftHeld=false;bar.innerHTML='';Drafts.del(item.id);saveDraft();reportHeight();};
      reportHeight();
    }).catch(()=>{});
  }
  const draftSummary=d=>[d.pages.length?`${tr('dPages')} ${d.pages.length}`:'',d.strokes.length?tr('dPad'):'',day(d.at)].filter(Boolean).join(' · ');
  function resumeDraft(d){
    W.draftHeld=false;if($('draftBar'))$('draftBar').innerHTML='';
    W.pages=d.pages.slice(0,H.MAX_PAGES).map(url=>({url,from:'draft'}));
    W.padState={tool:'pen',size:1,strokes:d.strokes.map(st=>({...st}))};
    if(d.strokes.length&&!d.pages.length){W.mode='pad';W.modeChosen=true;}
    openWritten();
    reportHeight();
  }
  /* saved a moment after each change; held while the learner has not yet chosen between an old draft and a fresh start */
  let draftTimer=0;
  function saveDraft(){
    workChanged();
    clearTimeout(draftTimer);const item=W.item;if(!item||W.draftHeld||W.ctx?.noText)return;
    draftTimer=setTimeout(()=>{if(W.item!==item)return;
      Drafts.put(H.draftOf(item.id,{pages:W.pages.map(p=>p.url),strokes:W.padState?.strokes,meta:metaOf(item),t:String(W.toolLabel||titleOf(item)||item.id)})).catch(()=>{});},600);
  }
  /* ── drafts (practice-tools.js draftOf): kept in IndexedDB; without it, a smaller copy in localStorage ── */
  const Drafts=(()=>{
    const now=()=>Math.floor(Date.now()/1000),idb=()=>{try{return typeof indexedDB!=='undefined'&&!!indexedDB;}catch(e){return false;}};
    let dbp=null;
    const open=()=>dbp||=new Promise((ok,no)=>{try{const r=indexedDB.open('hlPracticeDrafts',1);r.onupgradeneeded=()=>r.result.createObjectStore('drafts',{keyPath:'id'});r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);}catch(e){no(e);}});
    const run=async(mode,fn)=>{const db=await open();return new Promise((ok,no)=>{const t=db.transaction('drafts',mode),r=fn(t.objectStore('drafts'));t.oncomplete=()=>ok(r?.result);t.onerror=t.onabort=()=>no(t.error);});};
    const LS='hlPracticeDrafts',lsRead=()=>{try{const v=JSON.parse(localStorage.getItem(LS)||'{}');return v&&typeof v==='object'?v:{};}catch(e){return {};}};
    const lsWrite=v=>{try{localStorage.setItem(LS,JSON.stringify(v));return true;}catch(e){return false;}};
    async function all(){if(idb()){try{return (await run('readonly',st=>st.getAll()))||[];}catch(e){}}return Object.values(lsRead());}
    async function get(id){let d=null;if(idb()){try{d=await run('readonly',st=>st.get(id));}catch(e){}}if(!d)d=lsRead()[id]||null;return H.draftOk(d,now())?d:null;}
    async function del(id){if(idb()){try{await run('readwrite',st=>st.delete(id));}catch(e){}}const m=lsRead();if(m[id]){delete m[id];lsWrite(m);}}
    async function put(d){
      if(H.draftEmpty(d))return del(d.id);
      let done=false;if(idb()){try{await run('readwrite',st=>st.put(d));done=true;}catch(e){}}
      if(!done){const m=lsRead(),small=H.localDraft(d);if(small)m[d.id]=small;else delete m[d.id];if(!lsWrite(m)){delete m[d.id];lsWrite(m);}}
      for(const id of H.pruneDrafts(await all(),now()).drop)await del(id);
    }
    async function latest(){return (await all()).filter(d=>H.draftOk(d,now())&&!H.draftEmpty(d)).sort((a,b)=>b.at-a.at)[0]||null;}
    return{get,put,del,latest};
  })();
  function closeWritten(){$('written').innerHTML='';$('writeBtn').setAttribute('aria-expanded','false');reportHeight();}
  const msgW=(t,cls)=>{const m=$('wMsg');if(m){m.innerHTML=t;m.className='src wmsg'+(cls?' '+cls:'');}reportHeight();};
  /* ── the composer: one box, a chip per way of answering (photo, draw; file and the phone under ⋯), one big button.
     Its state (practice-tools.js submitNext): empty → ready → reading → check → grading → graded. The working is
     always handed in as written (a photo, a drawing or a file): there is no typing of the solution ── */
  const reduceMotion=()=>{try{return matchMedia('(prefers-reduced-motion: reduce)').matches;}catch(e){return false;}};
  /* a short tap on the phones that have it; never with reduced motion */
  const buzz=p=>{try{if(!reduceMotion()&&typeof navigator.vibrate==='function')navigator.vibrate(p);}catch(e){}};
  const hasWork=()=>W.mode==='phone'?false:W.pages.length>0||!!W.padState?.strokes?.length;
  const subEvent=ev=>{W.sub=H.submitNext(W.sub,ev);syncSubmit();};
  function syncSubmit(){
    const b=$('wSend'),box=$('wbox');if(!b||!box)return;
    const st=W.sub||H.submitStart(hasWork()),busy=st.name==='reading'||st.name==='grading';
    box.dataset.state=st.name;
    b.querySelector('.wlbl').textContent=tr(H.submitLabel(st))+(busy?'…':'');
    b.disabled=!token()||(!H.submitCan(st)&&st.name!=='graded');b.setAttribute('aria-busy',String(busy));
    b.classList.toggle('busy',busy);b.classList.toggle('quiet',st.name==='graded');
    if($('wHint'))$('wHint').hidden=st.name!=='empty'||!token()||W.mode==='phone';
    if($('wReread'))$('wReread').hidden=st.name!=='check'||!!W.read?.phone;
  }
  function openWritten(){
    const ctx=W.ctx;$('writeBtn').setAttribute('aria-expanded','true');
    /* the ways to hand in the working, this device's first (practice-tools.js deviceKind, submitOptions) */
    const opt=H.submitOptions(deviceNow());if(!W.modeChosen||![...opt.main,...opt.more].includes(W.mode))W.mode=opt.main[0];
    if(ctx.noText){$('written').innerHTML=`<section class="written"><p class="src">${tr('wNoText')}</p></section>`;reportHeight();return;}
    const left=state.session?.diag?`<span class="wleft" id="wLeftTop">${tr('wFreeDiag')}</span>`:state.plan&&Number.isFinite(state.plan.gradeLeft)?`<span class="wleft" id="wLeftTop">${tr('wLeft')} <b>${state.plan.gradeLeft}</b></span>`:'';
    $('written').innerHTML=`<section class="written composer" id="wbox" data-state="empty" aria-label="${tr('wTitle')}">
      <div class="whd"><h3>${tr('wTitle')}</h3>${left}<button type="button" class="winfo" id="wInfo" aria-expanded="false" aria-controls="wRuleTxt" aria-label="${tr('wRuleBtn')}">?</button></div>
      <p class="wrule src" id="wRuleTxt" hidden>${tr('wRule')}</p>
      ${token()?'':`<p class="wlogin">${tr('wLogin')} <a class="btnlink primary" href="/#/login" target="_top">${tr('login')}</a></p>`}
      ${modeButtons(opt)}
      <div id="wPane" class="wpane"></div>
      <div class="wpages" id="wPagesBox" hidden><div class="thumbs" id="wThumbs"></div><span class="src wcount" id="wCount"></span></div>
      <div id="wRead"></div>
      <button type="button" class="primary wsubmit" id="wSend" disabled><span class="wlbl">${tr('wSend')}</span><span class="wprog" aria-hidden="true"><i></i></span></button>
      <p class="src whint" id="wHint">${tr('wNeed')}</p>
      <p class="src wmsg" id="wMsg" role="status"></p>
      <div id="wResult" aria-live="polite"></div></section>`;
    $('wInfo').onclick=()=>{const p=$('wRuleTxt');p.hidden=!p.hidden;$('wInfo').setAttribute('aria-expanded',String(!p.hidden));reportHeight();};
    $('wbox').querySelectorAll('[data-w]').forEach(b=>b.onclick=()=>{
      if(W.busy)return;W.mode=b.dataset.w;W.modeChosen=true;buzz(6);
      $('wbox').querySelectorAll('[data-w]').forEach(x=>x.setAttribute('aria-checked',String(x===b)));
      if(!W.read&&W.sub?.name!=='graded')W.sub=H.submitStart(hasWork());paintPane();paintThumbs();syncSubmit();
    });
    if($('wMoreBtn'))$('wMoreBtn').onclick=()=>{const m=$('wMoreRow');m.hidden=!m.hidden;$('wMoreBtn').setAttribute('aria-expanded',String(!m.hidden));reportHeight();};
    $('wSend').onclick=submitWritten;
    W.sub=W.read?{name:'check',back:null}:W.sub?.name==='graded'?W.sub:H.submitStart(hasWork());
    paintPane();paintThumbs();if(W.read)paintRead();syncSubmit();reportHeight();
  }
  /* phone, tablet or computer: the pointer (coarse or fine), the screen's short side, touch points, and an iPad that
     reports itself as a Mac. ?device= overrides it (for checking each layout) */
  function deviceNow(){
    const o=params.get('device');if(['phone','tablet','computer'].includes(o))return o;
    const mm=q=>{try{return matchMedia(q).matches;}catch(e){return false;}};
    return H.deviceKind({coarse:mm('(pointer:coarse)'),fine:mm('(any-pointer:fine)'),w:screen?.width,h:screen?.height,touch:navigator.maxTouchPoints||0,ua:navigator.userAgent,platform:navigator.platform});
  }
  const MODE_LABEL={photo:['📷','wPhoto'],pad:['✎','wDraw'],file:['📄','wFile'],phone:['📱','wPhone']};
  /* compact chips (a radio group); the rarer ways open under ⋯ */
  function modeButtons(opt){
    const chip=k=>`<button type="button" class="wchip" role="radio" data-w="${k}" aria-checked="${W.mode===k}"><span aria-hidden="true">${MODE_LABEL[k][0]}</span> ${tr(MODE_LABEL[k][1])}</button>`;
    const moreOpen=opt.more.includes(W.mode);
    return `<div class="wchips" role="radiogroup" aria-label="${tr('wHow')}" id="wMode">${opt.main.map(chip).join('')}${opt.more.length?`<button type="button" class="wchip wmorebtn" id="wMoreBtn" aria-expanded="${moreOpen}" aria-controls="wMoreRow" aria-label="${tr('wMore')}" title="${tr('wMore')}">⋯</button>`:''}</div>`
      +(opt.more.length?`<div class="wchips wmorerow" role="radiogroup" aria-label="${tr('wMore')}" id="wMoreRow"${moreOpen?'':' hidden'}>${opt.more.map(chip).join('')}</div>`:'');
  }
  function paintPane(){
    const pane=$('wPane');if(!pane)return;
    $('wbox')?.classList.toggle('phonemode',W.mode==='phone');$('wbox')?.setAttribute('data-mode',W.mode);
    if(W.mode==='pad'){paintPad();return;}
    if(W.mode==='phone'){paintHandoff();return;}
    const photo=W.mode==='photo';
    pane.innerHTML=`<label class="filebtn big"><input type="file" id="wIn" accept="${photo?'image/*':'image/*,application/pdf,.pdf'}"${photo?' capture="environment"':''} multiple><span>${photo?'📷 '+tr('wTake'):'📄 '+tr('wFilePick')}</span></label>${photo?'':`<p class="src">${tr('wPdfNote')}</p>`}`;
    $('wIn').onchange=e=>{addFiles(e.target.files);e.target.value='';};
    reportHeight();
  }
  /* ── the phone hand-off, the computer's side (practice-grade.js /api/learn/grade/handoff): a QR code and a short link for
     this problem; the phone opens practice.html#ph=<code> with no sign-in and sends its photos, which are read for this
     account; this page asks every 2.5 s and shows the reading to check and mark, as if the pages had been sent here ── */
  let qrLib=null;
  const qrSvg=async url=>{
    qrLib||=window.qrcode?Promise.resolve(window.qrcode):new Promise((ok,no)=>{const sc=document.createElement('script');sc.src='vendor/qrcode/qrcode.js';sc.onload=()=>window.qrcode?ok(window.qrcode):no(Error('qr'));sc.onerror=()=>{qrLib=null;no(Error('qr'));};document.head.append(sc);});
    const q=(await qrLib)(0,'M');q.addData(url);q.make();return q.createSvgTag({cellSize:5,margin:2,scalable:true});
  };
  async function paintHandoff(){
    const pane=$('wPane'),item=W.item,ctx=W.ctx;if(!pane)return;
    if(!token()){pane.innerHTML=`<p class="wlogin">${tr('wLogin')} <a class="btnlink primary" href="/#/login" target="_top">${tr('login')}</a></p>`;reportHeight();return;}
    pane.innerHTML=`<div class="handoff"><div class="hoqr" id="hoQr"><p class="src">${tr('loading')}</p></div><div class="hotext"><b>📱 ${tr('hoTitle')}</b><ol><li>${tr('hoStep1')}</li><li>${tr('hoStep2')}</li><li>${tr('hoStep3')}</li></ol>
      <p class="src">${tr('hoLink')}:<br><code id="hoLink"></code></p><p class="hostate" id="hoState" role="status"><span class="dots" aria-hidden="true"></span> ${tr('hoWait')}</p></div></div>`;
    reportHeight();
    let h=W.handoff;
    if(!h||h.item!==item||h.expires_at<Date.now()/1000+60){
      try{const r=await api('/api/learn/grade/handoff','POST',{item:H.gradeItem(ctx.gradeItem()),level:studyLevel(),lang:state.lang});h={item,id:r.id,code:r.code,expires_at:r.expires_at,readId:null};}
      catch(e){if(W.item===item&&$('hoQr'))$('hoQr').innerHTML=`<p class="numerr">${tr('hoFail')}</p>`;reportHeight();return;}
      if(W.item!==item)return;W.handoff=h;
    }
    if(W.mode!=='phone'||!$('hoQr'))return;
    const link=H.handoffLink(location.origin+location.pathname,h.code);
    $('hoLink').textContent=link.replace(/^https?:\/\//,'');
    $('hoQr').innerHTML=await qrSvg(link).catch(()=>`<p class="numerr">${tr('hoFail')}</p>`);
    if(h.readId&&$('hoState'))$('hoState').textContent=tr('hoGot').replace('{n}',W.read?.phone||1);
    reportHeight();pollHandoff(h);
  }
  function pollHandoff(h){
    clearTimeout(W.hoTimer);
    const tick=async()=>{
      if(W.handoff!==h||W.mode!=='phone'||!$('wbox'))return;
      if(Date.now()/1000>h.expires_at){if($('hoState')){$('hoState').innerHTML=`${tr('hoExpired')} <button type="button" class="mini" id="hoNew">${tr('hoNew')}</button>`;$('hoNew').onclick=()=>{W.handoff=null;paintHandoff();};}return;}
      let r=null;try{r=await api('/api/learn/grade/handoff?id='+h.id);}catch(e){}
      if(W.handoff!==h)return;
      if(r?.status==='read'&&r.read_id&&r.read_id!==h.readId){
        h.readId=r.read_id;W.read={id:r.read_id,transcript:String(r.transcript||''),confidence:r.confidence,phone:r.pages||1};
        if($('hoState'))$('hoState').textContent=tr('hoGot').replace('{n}',r.pages||1);paintRead();
      }
      if(r?.status==='graded'){if($('hoState'))$('hoState').textContent=tr('hoGraded');return;}
      W.hoTimer=setTimeout(tick,2500);
    };
    W.hoTimer=setTimeout(tick,1500);
  }
  /* ── the phone's side: practice.html#ph=<code>, opened from the QR. Photos (or files) of the working go to the hand-off;
     the reading shows on the computer, where it is checked and marked ── */
  async function phoneHome(code){
    document.documentElement.classList.add('phonepage');
    state.mode='phone';state.session=null;$('tabs').innerHTML='';$('stats').innerHTML='';$('note').textContent='';
    $('app').innerHTML=`<p>${tr('loading')}</p>`;
    const url=API+'/api/learn/grade/handoff/'+code,bad=t=>{$('app').innerHTML=`<section class="session phone"><h2>📱 ${tr('phTitle')}</h2><p class="feedback bad">${t}</p></section>`;};
    let info;try{const r=await fetch(url);info=await r.json().catch(()=>({}));if(!r.ok){bad(tr('phBad'));return;}}catch(e){bad(tr('wFail'));return;}
    if(LANGS.includes(info.lang)&&!params.get('lang')&&info.lang!==state.lang){state.lang=info.lang;translate();}
    Object.assign(W,{item:{id:'phone-'+code},ctx:{noText:true},pages:[],padState:null,busy:false,read:null,draftHeld:true,mode:'photo'});
    $('app').innerHTML=`<section class="session phone written" id="wbox"><h2>📱 ${tr('phTitle')}</h2><p class="src">${tr('phIntro')}</p>
      ${info.q?`<details class="alt"><summary>${tr('phProblem')}</summary><div class="q" id="phq">${textHtml(info.q)}</div></details>`:''}
      <div class="phbtns"><label class="filebtn big"><input type="file" id="phCam" accept="image/*" capture="environment" multiple><span>📷 ${tr('wTake')}</span></label><label class="filebtn"><input type="file" id="phFile" accept="image/*,application/pdf,.pdf" multiple><span>📄 ${tr('wFilePick')}</span></label></div>
      <div class="wpages"><p class="sublabel">${tr('wPages')} <span id="wCount"></span></p><div class="thumbs" id="wThumbs"></div></div>
      <div class="ractions"><button type="button" class="primary" id="phSend">${tr('phSend')}</button><span class="src wmsg" id="wMsg" role="status"></span></div></section>`;
    if($('phq'))typeset($('phq'));
    for(const id of ['phCam','phFile'])$(id).onchange=e=>{addFiles(e.target.files);e.target.value='';};
    paintThumbs();
    $('phSend').onclick=async()=>{
      if(W.busy)return;if(!W.pages.length){msgW(`<span class="numerr">${tr('wNone')}</span>`);return;}
      W.busy=true;$('phSend').disabled=true;msgW(wsteps('read'));
      let r=null,j={};try{r=await fetch(url,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({pages:W.pages.map(p=>p.url)})});j=await r.json().catch(()=>({}));}catch(e){r=null;}
      W.busy=false;$('phSend').disabled=false;
      if(r?.ok){W.pages=[];paintThumbs();msgW(`<span class="feedback ok">✓ ${tr('phSent')}</span>`);$('phSend').textContent=tr('phAgain');if(j.uploads>=j.max_uploads)$('phSend').disabled=true;return;}
      msgW(`<span class="numerr">${!r?tr('wFail'):r.status===404||r.status===410?tr('phBad'):j.error==='handoff_used'?tr('phUsed'):j.error==='grade_limit'||r.status===402?tr('wLimit'):r.status===422?tr('wUnreadable'):tr('wFail')}</span>`);
    };
  }
  /* an image file → a drawable (createImageBitmap where it exists; else a data URL, which the page's CSP allows) */
  async function loadImage(file){
    if(window.createImageBitmap){try{return await createImageBitmap(file,{imageOrientation:'from-image'});}catch(e){}}
    const url=await new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=no;r.readAsDataURL(file);});
    const img=new Image();await new Promise((ok,no)=>{img.onload=ok;img.onerror=no;img.src=url;});return img;
  }
  /* any drawable → a JPEG data URL with the long side <= 1600 px and at most 1.5 MB (smaller and lower quality until it fits) */
  function toJpeg(src,w,h){
    for(const [side,q] of H.ENCODE_STEPS){
      const f=H.fitSize(w,h,side),c=document.createElement('canvas');c.width=f.w;c.height=f.h;
      const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,f.w,f.h);g.drawImage(src,0,0,f.w,f.h);
      const u=c.toDataURL('image/jpeg',q);if(H.pageOk(u))return u;
    }
    return null;
  }
  async function addFiles(list){
    let err='';
    for(const f of [...(list||[])]){
      if(W.pages.length>=H.MAX_PAGES){err=tr('wMax');break;}
      const pdf=f.type==='application/pdf'||/\.pdf$/i.test(f.name||'');
      try{
        if(pdf){msgW(tr('wReading')+'…');await addPdf(f);}
        else if(!f.type||/^image\//.test(f.type)){const img=await loadImage(f),u=toJpeg(img,img.width||img.naturalWidth,img.height||img.naturalHeight);img.close?.();if(!u)throw new Error('size');W.pages.push({url:u,from:'photo'});}
        else err=tr('wImgFail');
      }catch(e){err=tr(pdf?'wPdfFail':'wImgFail');}
      pagesChanged();paintThumbs();
    }
    msgW(err?`<span class="numerr">${err}</span>`:'');
  }
  async function addPdf(file){
    const lib=await loadPdfjs(),doc=await lib.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false}).promise;
    for(let i=1;i<=doc.numPages&&W.pages.length<H.MAX_PAGES;i++){
      const page=await doc.getPage(i),v1=page.getViewport({scale:1}),vp=page.getViewport({scale:H.PAGE_SIDE/Math.max(v1.width,v1.height)});
      const cv=document.createElement('canvas');cv.width=Math.round(vp.width);cv.height=Math.round(vp.height);
      const g=cv.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,cv.width,cv.height);
      await page.render({canvasContext:g,viewport:vp}).promise;
      const u=toJpeg(cv,cv.width,cv.height);if(u)W.pages.push({url:u,from:'pdf'});
    }
  }
  function paintThumbs(){
    const t=$('wThumbs');if(!t)return;
    t.innerHTML=W.pages.map((p,i)=>`<figure class="thumb"><img src="${p.url}" alt="${tr('dPages')} ${i+1}"><figcaption>${i+1}</figcaption><button type="button" class="rm" data-rm="${i}" aria-label="${tr('wRemove')} ${i+1}" title="${tr('wRemove')}">✕</button></figure>`).join('')||`<p class="src">${tr('wNone')}</p>`;
    $('wCount').textContent=W.pages.length+'/'+H.MAX_PAGES;
    /* the composer shows the pages only where pages are sent, and only once there is one */
    if($('wPagesBox'))$('wPagesBox').hidden=!W.pages.length||W.mode==='phone';
    t.querySelectorAll('[data-rm]').forEach(b=>b.onclick=()=>{W.pages.splice(Number(b.dataset.rm),1);pagesChanged();paintThumbs();});
    reportHeight();
  }
  /* the pad: a white page 1200 × 1600 drawn with pointer events (finger, stylus or mouse); once a stylus touches it,
     touches of the palm are ignored. Strokes are kept so undo can redraw. */
  const PAD_W=1200,PAD_H=1600,PAD_SIZES=[4,9,18];
  const pressW=(w,p)=>p==null?w:w*(0.45+1.1*p);
  function drawStroke(g,st,from){
    const p=st.pts,i0=Math.max(0,from||0);g.save();g.lineCap='round';g.lineJoin='round';g.strokeStyle=st.tool==='eraser'?'#fff':'#14161c';g.lineWidth=st.w;
    if(st.tool!=='eraser'&&p.some(x=>x.length>2)){
      /* with pressure: each segment at its own width */
      if(p.length===1||i0===0){g.beginPath();g.lineWidth=pressW(st.w,p[0][2]);g.moveTo(p[0][0],p[0][1]);g.lineTo(p[0][0]+0.01,p[0][1]);g.stroke();}
      for(let i=Math.max(1,i0);i<p.length;i++){g.beginPath();g.lineWidth=pressW(st.w,((p[i][2]??0.5)+(p[i-1][2]??0.5))/2);g.moveTo(p[i-1][0],p[i-1][1]);g.lineTo(p[i][0],p[i][1]);g.stroke();}
      g.restore();return;
    }
    g.beginPath();g.moveTo(p[i0][0],p[i0][1]);if(p.length===1)g.lineTo(p[0][0]+0.01,p[0][1]);for(let i=i0+1;i<p.length;i++)g.lineTo(p[i][0],p[i][1]);g.stroke();g.restore();
  }
  function padRender(c){const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,PAD_W,PAD_H);for(const st of W.padState?.strokes||[])drawStroke(g,st);}
  function padToJpeg(){const c=document.createElement('canvas');c.width=PAD_W;c.height=PAD_H;padRender(c);return toJpeg(c,PAD_W,PAD_H);}
  function padAddPage(){
    const P0=W.padState;if(!P0?.strokes.length)return false;
    if(W.pages.length>=H.MAX_PAGES){msgW(`<span class="numerr">${tr('wMax')}</span>`);return false;}
    const u=padToJpeg();if(!u)return false;W.pages.push({url:u,from:'pad'});P0.strokes=[];if($('wCanvas'))padRender($('wCanvas'));pagesChanged();paintThumbs();return true;
  }
  function paintPad(){
    const P0=W.padState||=({tool:'pen',size:1,strokes:[]});
    const seg=(name,list,cur)=>`<div class="seg" role="group">${list.map(([v,l])=>`<button type="button" data-${name}="${v}" aria-pressed="${String(cur)===String(v)}">${l}</button>`).join('')}</div>`;
    $('wPane').innerHTML=`<div class="padbar">${seg('tool',[['pen','✎ '+tr('wPen')],['eraser','⌫ '+tr('wEraser')]],P0.tool)}${seg('size',[[0,tr('wThin')],[1,tr('wMid')],[2,tr('wThick')]],P0.size)}
      <button type="button" class="mini" id="padUndo">↶ ${tr('wUndo')}</button><button type="button" class="mini" id="padClear">${tr('wClear')}</button><button type="button" class="mini" id="padAdd">＋ ${tr('wAddPage')}</button></div>
      <canvas id="wCanvas" class="padcv" width="${PAD_W}" height="${PAD_H}" aria-label="${tr('wPad')}"></canvas>`;
    const cv=$('wCanvas'),g=cv.getContext('2d');padRender(cv);
    let cur=null;
    /* a stylus's pressure (0–1) is kept with each point and widens the line; a mouse or finger draws at the set width */
    const pt=e=>{const r=cv.getBoundingClientRect(),p=[(e.clientX-r.left)*PAD_W/r.width,(e.clientY-r.top)*PAD_H/r.height];if(e.pointerType==='pen'&&e.pressure>0)p.push(Math.round(e.pressure*100)/100);return p;};
    cv.addEventListener('pointerdown',e=>{
      if(e.pointerType==='pen')W.penSeen=true;else if(e.pointerType==='touch'&&W.penSeen)return;
      if(e.button>0||cur)return;e.preventDefault();try{cv.setPointerCapture(e.pointerId);}catch(err){}
      cur={tool:P0.tool,w:PAD_SIZES[P0.size]*(P0.tool==='eraser'?3:1),pts:[pt(e)],id:e.pointerId};P0.strokes.push(cur);drawStroke(g,cur);
    });
    cv.addEventListener('pointermove',e=>{
      if(!cur||e.pointerId!==cur.id)return;e.preventDefault();
      const n=cur.pts.length,evs=e.getCoalescedEvents?.()||[];for(const x of evs.length?evs:[e])cur.pts.push(pt(x));drawStroke(g,cur,n-1);
    });
    const end=e=>{if(cur&&e.pointerId===cur.id){cur=null;saveDraft();}};
    cv.addEventListener('pointerup',end);cv.addEventListener('pointercancel',end);
    cv.addEventListener('touchmove',e=>e.preventDefault(),{passive:false});
    $('wPane').querySelectorAll('[data-tool]').forEach(b=>b.onclick=()=>{P0.tool=b.dataset.tool;$('wPane').querySelectorAll('[data-tool]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));});
    $('wPane').querySelectorAll('[data-size]').forEach(b=>b.onclick=()=>{P0.size=Number(b.dataset.size);$('wPane').querySelectorAll('[data-size]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));});
    $('padUndo').onclick=()=>{P0.strokes.pop();padRender(cv);saveDraft();};
    $('padClear').onclick=()=>{P0.strokes=[];padRender(cv);saveDraft();};
    $('padAdd').onclick=padAddPage;
    reportHeight();
  }
  const wsteps=stage=>`<span class="wsteps"><span class="${stage==='read'?'on':'done'}">${tr('wReading')}</span> → <span class="${stage==='grade'?'on':''}">${tr('wGrading')}</span><span class="dots" aria-hidden="true"></span></span>`;
  /* the pages changed: an earlier reading no longer matches them */
  function pagesChanged(){if(W.read){W.read=null;if($('wRead'))$('wRead').innerHTML='';subEvent({type:'readLost',hasWork:hasWork()});}saveDraft();}
  /* any change to the working: the button wakes up (or sleeps) at once */
  const workChanged=()=>{if(!W.busy&&W.sub&&W.sub.name!=='check')subEvent({type:'input',hasWork:hasWork()});};
  const gradeError=(r,code)=>r.status===404&&code!=='read_not_found'?tr('wSoon'):code==='login_required'||r.status===401?tr('wLogin'):code==='grade_limit'||r.status===402||r.status===429?tr('wLimit'):
    code==='read_expired'||code==='read_not_found'?tr('wExpired'):code==='read_used'?tr('wUsed'):code==='transcript_changed'?tr('wChanged'):code==='unreadable'||r.status===422?tr('wUnreadable'):r.status===400?tr('wBad'):tr('wFail');
  async function gradePost(body){
    /* a daily problem's grading is its one rating move on the server: it says so, with the problem's level */
    const s=state.session;if(isDaily(s)&&s.current&&W.item?.id===s.current.id)body={...body,ctx:'daily',level:s.current.lv||s.lv||body.level};
    /* the placement test's written answers are graded free (up to a monthly allowance on the server) */
    if(s?.diag)body={...body,ctx:'placement'};
    let r=null,j={};
    try{r=await fetch(API+'/api/learn/grade',{method:'POST',headers:{'content-type':'application/json',Authorization:'Bearer '+token()},body:JSON.stringify(body)});j=await r.json().catch(()=>({}));}
    catch(e){r=null;}
    return{r,j};
  }
  const confHtml=c=>Number.isFinite(c)?(c<0.6?`<span class="conf low">${tr('wLowConf')}</span>`:`<span class="conf">${tr('wConf')} ${Math.round(100*c)}%</span>`):'';
  const setLeft=j=>{if(state.plan&&Number.isFinite(j.left)){state.plan.gradeLeft=j.left;if($('wLeftTop')&&!state.session?.diag)$('wLeftTop').innerHTML=`${tr('wLeft')} <b>${j.left}</b>`;}};
  /* the one button: send the pages to be read, or mark the checked reading */
  function submitWritten(){
    const st=W.sub?.name;
    if(st==='graded'){$('wResult').innerHTML='';W.sub=H.submitStart(hasWork());syncSubmit();$('wSend')?.focus?.();reportHeight();return;}
    if(st==='check'){gradeRead();return;}
    sendWritten();
  }
  /* step 1: the pages are read (one model call, one of today's markings); the learner fixes the reading, then step 2
     marks it */
  async function sendWritten(){
    if(W.busy)return;const item=W.item,ctx=W.ctx;
    if(!token()){msgW(tr('wLogin'));return;}
    if(W.padState?.strokes.length)padAddPage();
    if(!hasWork()){msgW(`<span class="numerr">${tr('wNone')}</span>`);return;}
    buzz(10);W.busy=true;W.sub=H.submitStart(true);subEvent({type:'submit',mode:W.mode});msgW(wsteps('read'));$('wResult').innerHTML='';$('wRead').innerHTML='';W.read=null;
    const {r,j}=await gradePost({step:'read',item:H.gradeItem(ctx.gradeItem()),pages:W.pages.map(p=>p.url),level:studyLevel(),lang:state.lang});
    W.busy=false;
    if(W.item!==item||!$('wSend'))return;
    if(!r){subEvent({type:'fail'});msgW(tr('wFail'),'bad');return;}
    if(!r.ok){subEvent({type:'fail'});if(j.error==='grade_limit'&&state.plan){state.plan.gradeLeft=0;const s=state.session;if(isDaily(s)&&s.current?.id===item.id&&(item.kind==='contest'||s.current.dfmt==='written'))dailyUnrated(s,s.current);}msgW(gradeError(r,j.error),r.status===404?'soon':'bad');return;}
    msgW('');setLeft(j);
    /* a server from before the two steps comes back marked */
    if(j.step!=='read'||!Number.isInteger(j.read_id)){subEvent({type:'graded'});gradeDone(item,ctx,j);return;}
    W.read={id:j.read_id,transcript:String(j.transcript||''),confidence:j.confidence};
    subEvent({type:'read'});paintRead();
  }
  /* the reading to check: the learner fixes misread symbols, then the big button marks it */
  function paintRead(){
    const R=W.read,box=$('wRead');if(!R||!box)return;
    if(W.sub?.name!=='check'&&W.sub?.name!=='grading')W.sub=H.submitNext(W.sub,{type:'read',handoff:true});
    box.innerHTML=`<section class="wread"><p class="wrhead"><b>${tr('wReadTitle')}</b> ${confHtml(R.confidence)}</p>
      <div class="wrbody"><div class="thumbs mini">${R.phone?`<span class="src">📱 ${R.phone} ${tr('dPages')}</span>`:W.pages.map((p,i)=>`<a href="${p.url}" target="_blank" rel="noopener"><img src="${p.url}" alt="${tr('dPages')} ${i+1}"></a>`).join('')}</div>
      <textarea id="wTx" rows="8" spellcheck="false" aria-label="${tr('wTranscript')}">${esc(R.transcript)}</textarea></div>
      <div id="wTxPrev" class="wtrans"></div>
      <p class="src">${tr('wReadNote')} <button type="button" class="linkbtn" id="wReread">${tr('wReread')}</button></p></section>`;
    const prev=()=>{$('wTxPrev').innerHTML=textHtml($('wTx').value);typeset($('wTxPrev'));reportHeight();};
    let pt=0;$('wTx').oninput=()=>{clearTimeout(pt);pt=setTimeout(prev,400);};prev();
    $('wReread').onclick=()=>{if(W.busy)return;W.read=null;box.innerHTML='';W.sub=H.submitStart(hasWork());syncSubmit();sendWritten();};
    syncSubmit();reportHeight();$('wRead').scrollIntoView?.({block:'nearest'});
  }
  async function gradeRead(){
    if(W.busy||!W.read)return;const item=W.item,ctx=W.ctx,R=W.read,text=$('wTx').value.trim();
    if(!text){msgW(`<span class="numerr">${tr('wEmptyT')}</span>`);return;}
    buzz(10);W.busy=true;subEvent({type:'submit'});msgW(wsteps('grade'));
    const {r,j}=await gradePost({step:'grade',read_id:R.id,transcript:text,item:H.gradeItem(ctx.gradeItem()),level:studyLevel(),lang:state.lang});
    W.busy=false;
    if(W.item!==item||!$('wSend'))return;
    if(!r){subEvent({type:'fail'});msgW(tr('wFail'),'bad');return;}
    if(!r.ok){
      subEvent({type:'fail'});msgW(gradeError(r,j.error),'bad');
      /* the reading cannot be marked any more: back to sending the pages */
      if(['read_expired','read_not_found','read_used'].includes(j.error)){W.read=null;$('wRead').innerHTML='';subEvent({type:'readLost',hasWork:hasWork()});}
      return;
    }
    msgW('');W.read=null;$('wRead').innerHTML='';subEvent({type:'graded'});
    gradeDone(item,ctx,j);
  }
  function gradeDone(item,ctx,j){
    /* graded: the draft is done with */
    clearTimeout(draftTimer);Drafts.del(item.id).catch(()=>{});
    applyGrade(item,ctx,j);
  }
  function stepUp(unit){
    const k=saved.skills[unit],cur=Math.max(saved.level[unit]||0,ratingStep(k?k.rating:START)),nx=Math.min(10,cur+1);
    saved.level[unit]=nx;if(k)k.rating=Math.max(k.rating,stepRating(nx));
    const s=state.session;if(s&&s.unit===unit&&s.steps?.length){const up=s.steps.find(x=>x>s.level);if(up)s.level=up;}
  }
  const gradeStepOf=(item,ctx)=>{const s=state.session;return isDaily(s)&&s.current?.id===item.id?Math.round(H.itemPriorStep(s.current)*100)/100:ctx.step;};
  /* pass and partial settle the problem at once; a retry settles only when the learner moves on. A graded answer is
     sent bound to its grading ({graded: id}): the grading already moved the ratings, once */
  function settle(item,ctx,mv){
    const s=state.session;stopPace(item);
    if(!ctx.noReview)noteOutcome(item,mv.review);
    const bound=W.gradedId?{...(isDaily(s)&&s.current?.id===item.id?{ctx:'daily',level:s.current.lv||s.lv,hints:s.hints|0}:{}),graded:W.gradedId}:undefined;
    record(item.id,ctx.mode,ctx.unit,ctx.step,mv.result,bound);
    if(mv.solved){ctx.solve();if(s)s.right++;}else if(mv.review==='wrong')ctx.miss();
    if(!saved.days.includes(today())){saved.days.push(today());saved.days=saved.days.slice(-400);}
    ctx.lock(!!mv.solved);save();paintStats();
  }
  const pts=v=>{const x=Number(v)||0;return String(Math.round(x*10)/10);};
  function applyGrade(item,ctx,j){
    const fraction=Math.max(0,Math.min(1,Number.isFinite(Number(j.fraction))?Number(j.fraction):j.max?j.score/j.max:0));
    const band=H.BANDS.includes(j.band)?j.band:H.bandOf(fraction),was=ctx.answered(),s=state.session;
    saved.graded[item.id]={fraction,band,at:Math.floor(Date.now()/1000)};
    /* the grading's rating move, worked out on the server (S = points / total): shown here, never applied again */
    if(Number.isInteger(j.attempt_id))W.gradedId=j.attempt_id;
    const R=j.rating&&j.rating.rated!==false&&Number.isFinite(j.rating.after)?j.rating:null;
    if(R){for(const [lv,d] of Object.entries(R.daily||{}))if(dailyKeyOk(lv)&&Number.isFinite(d?.rating))saved.dailyR[lv]={r:d.rating,n:d.n|0,dir:d.dir|0,at:d.updated_at|0};
      const k=saved.skills[ctx.unit];if(Number.isFinite(R.unit_after))saved.skills[ctx.unit]={unit:ctx.unit,n:0,right_n:0,...(k||{}),rating:R.unit_after,last_at:Math.floor(Date.now()/1000)};
      if(isDaily(s)&&R.level)state.lastMove={id:s.current?.id,delta:Number.isFinite(R.before)&&Number.isFinite(R.after)?H.listDelta(R.before,R.after):Math.round(R.delta),source:'graded'};}
    const rateLine=R&&R.level?`<p class="wrate" id="wRate">${esc(tr('dLevel'))}: ${esc(dLabelText(saved.dailyR[R.level],R.level))} ${(d=>`<b>${d>0?'+':d<0?'−':'±'}${Math.abs(d)}</b>`)(Number.isFinite(R.before)&&Number.isFinite(R.after)?H.listDelta(R.before,R.after):Math.round(R.delta))} <small>${esc(tr('dPred'))} ${Math.round(100*R.p)}% → ${esc(tr('dGot'))} ${Math.round(100*R.s)}%</small></p>`:'';
    let gain=0,note='';
    if(!was){
      gain=Math.round(H.gradedGain(H.baseXp(ctx.xpItem),band,W.bandSeen)*(isDaily(s)?H.hintMult(s.hints):1));
      if(!W.bandSeen||BAND_RANK[band]>BAND_RANK[W.bandSeen])W.bandSeen=band;
      if(gain){if(s)s.xp+=gain;saved.xp+=gain;}
      const h=H.pushGraded(saved.gradedHist,ctx.unit,fraction);saved.gradedHist=h.hist;if(h.up){stepUp(ctx.unit);note=tr('wUnitUp')+' ↑';}
    }
    save();paintStats();
    const last=$('lastgr');if(last)last.outerHTML=lastGradedHtml(item.id);
    const v=H.gradeView(j),mv=H.moveOn(band),gi=ctx.gradeItem?.()||{};
    const share={title:titleOf(item)||(ctx.unit&&P.SUBTOPICS.has(ctx.unit)?unitName(ctx.unit):''),...(/^[a-z0-9]+-[A-Za-z0-9~._-]{1,60}$/.test(item.id||'')?{route:'#/learn/practice?item='+item.id}:{})};
    $('wResult').innerHTML=resultHtml(v,{band,fraction,gain,note,rateLine,was,mv,daily:isDaily(s),hint:!!ctx.hint,left:j.left,conf:j.confidence,attempt:j.attempt_id,model:{sol:gi.sol||'',answer:gi.answer||''},share});
    typeset($('wResult'));
    wireResult(v);revealScore(v,band);
    /* graded: the editor folds away; "fix and resubmit" opens it again with the same work */
    $('wEdit').onclick=()=>{unmirrorNext();submitWritten();$('wbox')?.scrollIntoView?.({block:'start'});};
    if(Number.isInteger(j.attempt_id))wireAppeal(j.attempt_id,item);
    if(!was&&mv.next)settle(item,ctx,mv);
    if($('wAgain')){
      $('wAgain').onclick=()=>{$('wResult').innerHTML='';unmirrorNext();W.sub=H.submitStart(hasWork());syncSubmit();ctx.hint?.();msgW(tr(ctx.hint?'wRetryNote':'wRetryPlain'));$('written').scrollIntoView?.({block:'nearest'});reportHeight();};
      if($('wOn'))$('wOn').onclick=()=>{settle(item,ctx,mv);$('next')?.click();};
    }
    /* a daily problem: the marks are back, so "continue" opens; moving on settles a retry as a miss */
    if(isDaily(s)&&mv.retry&&!was&&$('next')){ready(false);const nb=$('next'),go=nb.onclick;nb.onclick=()=>{if(!ctx.answered())settle(item,ctx,mv);go?.call(nb);};}
    mirrorNext(mv.retry&&!was);
    reportHeight();
  }
  /* the result: the score (counted up), each criterion's bar and comment, the working with the marker's notes beside
     it (red pen), the model solution to compare, then the one way on */
  const critClass=c=>c.awarded>=c.max-1e-9&&c.max>0?'full':c.awarded>0?'some':'none';
  const CRIT_ICON={full:'✓',some:'◐',none:'✗'},ANN_ICON={error:'✗',good:'✓',note:'✎'};
  const annNumbers=v=>{const order=H.markSegments(v.transcript,v.annotations).filter(x=>x.ann!=null).map(x=>x.ann);
    v.annotations.forEach((a,i)=>{if(!order.includes(i))order.push(i);});const n={};order.forEach((i,k)=>{n[i]=k+1;});return{order,n};};
  const annBadge=(a,n)=>`<span class="anb an-b-${a.kind}" role="img" aria-label="${esc(tr('wAnnN').replace('{n}',n))}">${n}</span>`;
  function markedHtml(v,nums){
    const label=a=>tr('an_'+a.kind);
    return H.markSegments(v.transcript,v.annotations).map(sg=>{
      if(sg.ann==null)return esc(sg.text);
      const a=v.annotations[sg.ann];
      /* the number is a round badge set apart from the text, never a superscript ("(L−a)²" then 2 must not read "²²") */
      return `<mark class="an an-${a.kind}" data-an="${sg.ann}" tabindex="0" aria-describedby="ann-${sg.ann}"><span class="sr">${esc(label(a))}: </span>${esc(sg.text)}${annBadge(a,nums.n[sg.ann])}</mark>`;
    }).join('');
  }
  function resultHtml(v,o){
    const nums=annNumbers(v),critName=id=>v.criteria.find(c=>c.id===id)?.label||'';
    const pct=Math.round(100*o.fraction),hasModel=!!(o.model.sol||o.model.answer);
    const crits=v.criteria.length?`<section class="wcrit" aria-labelledby="wCritH"><h4 id="wCritH">${tr('wCriteria')}${v.official?` <span class="tag">${tr('wOfficial')}</span>`:''}</h4><ol class="crits">${v.criteria.map((c,i)=>{const k=critClass(c);
      return `<li class="crit c-${k}" style="--d:${i*90}ms"><div class="ctop"><span class="cico" aria-hidden="true">${CRIT_ICON[k]}</span><span class="clabel">${esc(c.label)}</span><span class="cpts"><b>${pts(c.awarded)}</b>/${pts(c.max)}<span class="sr"> · ${tr('c_'+k)}</span></span></div>
        <div class="cbar" aria-hidden="true"><i data-w="${c.max>0?Math.round(100*c.awarded/c.max):0}"></i></div>${c.comment?`<p class="ccom">${esc(c.comment)}</p>`:''}${c.desc?`<details class="cdesc"><summary>${tr('wRubric')}</summary><p>${esc(c.desc)}</p></details>`:''}</li>`;}).join('')}</ol></section>`:'';
    const notes=v.annotations.length?`<ol class="annlist" aria-label="${tr('wNotes')}">${nums.order.map(i=>{const a=v.annotations[i];
      return `<li id="ann-${i}" class="ann an-${a.kind}" data-an="${i}"><span class="anum" role="img" aria-label="${esc(tr('wAnnN').replace('{n}',nums.n[i]))}">${nums.n[i]}</span><span class="atxt"><b><span aria-hidden="true">${ANN_ICON[a.kind]}</span> ${tr('an_'+a.kind)}</b>${a.item&&critName(a.item)?` <small>· ${esc(critName(a.item))}</small>`:''}${a.start==null&&a.page?` <small>· ${tr('wPageN').replace('{n}',a.page)}</small>`:''}<br>${esc(a.text)}</span></li>`;}).join('')}</ol>`:'';
    const work=v.transcript?`<section class="wwork" id="wWork" aria-labelledby="wWorkH"><div class="wworkhd"><h4 id="wWorkH">${tr(v.annotations.length?'wMarked':v.typed?'wMine':'wTranscript')}</h4>${hasModel?`<button type="button" class="mini wcmpbtn" id="wCmp" aria-expanded="false" aria-controls="wModel">${tr('wCompare')}</button>`:''}</div>
      <div class="wsheet"><div class="wpaper"><p class="wworktxt">${markedHtml(v,nums)}</p></div>${notes}</div>
      ${hasModel?`<div class="wmodel" id="wModel" hidden><h4>${tr('wModel')}</h4>${o.model.answer?`<p class="wans"><b>${tr('answer')}</b> ${esc(o.model.answer)}</p>`:''}${o.model.sol?textHtml(o.model.sol):''}</div>`:''}</section>`:notes;
    const fb=v.feedback?`<div class="wfb"><span class="wfbh">${tr('wOverall')}</span>${textHtml(v.feedback)}</div>`:'';
    const label=`${tr('wScoreSr').replace('{s}',pts(v.score)).replace('{m}',pts(v.max))} · ${pct}% · ${bandLabel(o.band)}`;
    return `<div class="wres band-${o.band}">
      <div class="whero" role="group" aria-label="${esc(label)}"><div class="wring" aria-hidden="true" style="--p:0"><span class="wnum" data-to="${v.score}">${pts(v.score)}</span><span class="wmax">/ ${pts(v.max)}</span></div>
        <div class="wherotxt"><span class="bandtag ${o.band}">${CRIT_ICON[o.band==='pass'?'full':o.band==='partial'?'some':'none']} ${bandLabel(o.band)}</span><span class="wpct">${pct}%</span>${o.gain?`<span class="wxp">+${o.gain} XP</span>`:''}${confHtml(o.conf)}
        ${o.was?'':`<p class="wnote">${tr(o.band==='pass'?'wPassNote':o.band==='partial'?'wPartialNote':o.hint?'wRetryNote':'wRetryPlain')}${o.note?' · <b>'+o.note+'</b>':''}</p>`}</div></div>
      ${o.rateLine}${crits}${fb}${work}
      <div class="wgo" id="wGo">${o.mv.retry&&!o.was?`<button type="button" class="primary big" id="wAgain">${tr('wRetry')}</button>${o.daily?'':`<button type="button" class="big2" id="wOn">${tr('wMoveOn')} →</button>`}`:''}</div>
      <p class="wedit"><button type="button" class="linkbtn" id="wEdit">✎ ${tr('wResend')}</button>${o.share?' '+shareBtn('graded',{score:v.score,max:v.max,band:o.band,...o.share}):''}</p>
      <p class="src wfoot">${Number.isFinite(o.left)?`${tr('wLeft')} <b>${o.left}</b> · `:''}${tr('wAiNote')}</p>
      ${Number.isInteger(o.attempt)?`<div class="appeal" id="wAppeal">${appealHtml(o.attempt)}</div>`:''}</div>`;
  }
  function wireResult(v){
    const box=$('wResult');if(!box)return;
    if($('wCmp'))$('wCmp').onclick=()=>{const m=$('wModel'),open=m.hidden;m.hidden=!open;$('wCmp').setAttribute('aria-expanded',String(open));$('wWork').classList.toggle('cmp',open);if(open)typeset(m);reportHeight();};
    /* a mark and its note light up together */
    const pair=(i,on)=>box.querySelectorAll(`[data-an="${i}"]`).forEach(x=>x.classList.toggle('hot',on));
    box.querySelectorAll('[data-an]').forEach(el=>{const i=el.dataset.an;
      el.addEventListener('pointerenter',()=>pair(i,true));el.addEventListener('pointerleave',()=>pair(i,false));
      el.addEventListener('focus',()=>pair(i,true));el.addEventListener('blur',()=>pair(i,false));
      if(el.tagName==='MARK')el.addEventListener('click',()=>{box.querySelectorAll('.hot').forEach(x=>x.classList.remove('hot'));pair(i,true);$('ann-'+i)?.scrollIntoView?.({block:'nearest'});});});
  }
  /* the score counts up, the ring fills, then each bar; at once with reduced motion. A short buzz: longer for a pass */
  function revealScore(v,band){
    const box=$('wResult'),num=box?.querySelector('.wnum'),ring=box?.querySelector('.wring');if(!num||!ring)return;
    const bars=[...box.querySelectorAll('.cbar i')],to=v.score,f=v.max>0?v.score/v.max:0;
    const done=()=>{num.textContent=pts(to);ring.style.setProperty('--p',String(f));bars.forEach(b=>{b.style.width=b.dataset.w+'%';});};
    buzz(band==='pass'?[12,60,24]:band==='partial'?[12,60,12]:14);
    if(reduceMotion()||!window.requestAnimationFrame){box.querySelector('.wres')?.classList.add('still');done();return;}
    const t0=performance.now(),T=Math.min(1100,500+to*60),ease=x=>1-Math.pow(1-x,3);
    num.textContent='0';
    const step=t=>{const k=Math.min(1,(t-t0)/T),e=ease(k);if(!num.isConnected)return;
      num.textContent=pts(Math.round(to*e*10)/10);ring.style.setProperty('--p',String(f*e));
      if(k<1)requestAnimationFrame(step);else{done();num.classList.add('pop');}};
    requestAnimationFrame(step);
    requestAnimationFrame(()=>requestAnimationFrame(()=>bars.forEach(b=>{b.style.width=b.dataset.w+'%';})));
  }
  /* after a grading the way on is one big button in the result (it presses the page's own next button, which stays
     where it was for the keyboard but out of sight) */
  function mirrorNext(retry){
    const nb=$('next'),go=$('wGo');if(!nb||!go||nb.hidden||retry&&!isDaily(state.session))return;
    if(retry){go.insertAdjacentHTML('beforeend',`<button type="button" class="big2" id="wNext">${esc(nb.textContent)}</button>`);}
    else go.insertAdjacentHTML('afterbegin',`<button type="button" class="primary big" id="wNext">${esc(nb.textContent)}</button>`);
    nb.dataset.mirrored='1';nb.hidden=true;
    $('wNext').onclick=()=>{buzz(8);nb.click();};
  }
  function unmirrorNext(){const nb=$('next');if(nb?.dataset.mirrored){nb.hidden=false;delete nb.dataset.mirrored;}}

  /* ── appeals: one tap and an optional line (POST /api/learn/grade/appeal); the status shows here and in the Review tab ── */
  const apLabel=st=>tr('apStatus_'+(['open','upheld','changed'].includes(st)?st:'open'));
  function appealHtml(id){
    const a=saved.appeals?.[id];
    if(a)return `<span class="tag ap-${esc(a.status)}">${apLabel(a.status)}</span>`;
    return `<button type="button" class="mini" id="apBtn" aria-expanded="false">${tr('apBtn')}</button><div id="apForm" hidden><input type="text" id="apNote" maxlength="500" placeholder="${tr('apNote')}" aria-label="${tr('apNote')}"><span class="dbtns"><button type="button" class="primary" id="apSend">${tr('apSend')}</button><button type="button" id="apCancel">${tr('apCancel')}</button></span><span class="src" id="apMsg" role="status"></span></div>`;
  }
  function wireAppeal(id,item){
    if(!$('apBtn'))return;
    const form=$('apForm');
    $('apBtn').onclick=()=>{form.hidden=!form.hidden;$('apBtn').setAttribute('aria-expanded',String(!form.hidden));if(!form.hidden)$('apNote').focus();reportHeight();};
    $('apCancel').onclick=()=>{form.hidden=true;$('apBtn').setAttribute('aria-expanded','false');reportHeight();};
    $('apSend').onclick=async()=>{
      $('apSend').disabled=true;let r=null,j={};
      try{r=await fetch(API+'/api/learn/grade/appeal',{method:'POST',headers:{'content-type':'application/json',Authorization:'Bearer '+token()},body:JSON.stringify({attempt_id:id,note:$('apNote').value.trim()})});j=await r.json().catch(()=>({}));}catch(e){r=null;}
      if(!$('wAppeal'))return;
      if(r&&(r.ok||j.error==='appeal_exists')){
        (saved.appeals||={})[id]={item:item.id,t:String(W.toolLabel||titleOf(item)||item.id).slice(0,120),status:r.ok&&j.status?j.status:'open',at:Math.floor(Date.now()/1000)};
        const keys=Object.keys(saved.appeals);if(keys.length>100)for(const k of keys.slice(0,keys.length-100))delete saved.appeals[k];
        save();$('wAppeal').innerHTML=appealHtml(id);reportHeight();return;
      }
      $('apSend').disabled=false;$('apMsg').textContent=tr('apFail');reportHeight();
    };
  }
  async function myAppealsHtml(){
    if(!token())return `<p class="src">${tr('apLogin')}</p>`;
    let list=[];try{const j=await api('/api/learn/grade/appeals/mine');list=Array.isArray(j.appeals)?j.appeals:[];}catch(e){return `<p class="src">${tr('failed')}</p>`;}
    for(const a of list)if(saved.appeals?.[a.attempt_id])saved.appeals[a.attempt_id].status=a.status;
    if(!list.length)return `<p class="src">${tr('apNone')}</p>`;
    return `<ul class="plainlist">${list.slice(0,20).map(a=>`<li><span class="name">${esc(saved.appeals?.[a.attempt_id]?.t||a.item_id)}<small>${pts(a.old_score)}${a.status==='changed'&&a.new_score!=null?' → '+pts(a.new_score):''} / ${pts(a.max)} · ${day(a.created_at)}${a.note?' · '+esc(String(a.note).slice(0,80)):''}</small>${a.reply?`<small>${tr('apReply')}: ${esc(String(a.reply).slice(0,300))}</small>`:''}</span><span class="tag ap-${esc(a.status)}">${apLabel(a.status)}</span></li>`).join('')}</ul>`;
  }

  /* ── problem reports go to the server (POST /api/learn/report), signed in or not. A report that cannot be sent stays in
     this browser and goes out later; "My reports" shows the server's status for a signed-in learner ── */
  const readReports=()=>{try{const v=JSON.parse(localStorage.getItem('hlPracticeReports')||'[]');return Array.isArray(v)?v:[];}catch(e){return [];}};
  const writeReports=list=>{try{localStorage.setItem('hlPracticeReports',JSON.stringify(list.slice(-50)));}catch(e){}};
  const sourceOf=item=>item.kind==='track'||item.kind==='contest'?item.kind:item.ch?'exam':'bank';
  async function postReport(body){
    const r=await fetch(API+'/api/learn/report',{method:'POST',headers:{'content-type':'application/json',...(token()?{Authorization:'Bearer '+token()}:{})},body:JSON.stringify(body)});
    return{status:r.status,ok:r.ok,j:await r.json().catch(()=>({}))};
  }
  /* sends what is waiting; a 400 drops the report (it will never be accepted), anything else waits for the next try */
  let flushing=false;
  async function flushReports(){
    if(flushing)return;flushing=true;
    try{
      for(const e of readReports().filter(x=>x.pending&&x.body)){
        let res;try{res=await postReport(e.body);}catch(err){break;}
        if(res.status===404||res.status>=500||res.status===429)break;
        const list=readReports(),k=list.findIndex(x=>x.at===e.at&&x.id===e.id);if(k<0)continue;
        if(res.ok)list[k]={...list[k],pending:false,sid:res.j.id??null,status:'open'};else list.splice(k,1);
        writeReports(list);
      }
    }finally{flushing=false;}
  }
  function openReport(item,label){
    const box=$('report');if(box.innerHTML){box.innerHTML='';$('reportBtn').setAttribute('aria-expanded','false');reportHeight();return;}
    $('reportBtn').setAttribute('aria-expanded','true');
    box.innerHTML=`<form class="reportf" id="reportf"><p class="rtitle">${tr('reportTitle')}</p>
      <div class="chips" role="radiogroup" aria-label="${tr('reportTitle')}">${REASONS.map(r=>`<label class="chip"><input type="radio" name="rr" value="${r}"><span>${tr(r)}</span></label>`).join('')}</div>
      <textarea id="rnote" rows="3" maxlength="1000" placeholder="${tr('reportNote')}" aria-label="${tr('reportNote')}"></textarea>
      <div class="ractions"><button type="submit" class="primary" id="rsend">${tr('reportSend')}</button><button type="button" id="rcancel">${tr('reportCancel')}</button><span class="numerr" id="rerr"></span></div></form>`;
    const f=$('reportf'),reason=()=>f.querySelector('input[name=rr]:checked')?.value;
    $('rcancel').onclick=()=>{box.innerHTML='';$('reportBtn').setAttribute('aria-expanded','false');reportHeight();};
    f.onchange=()=>{$('rerr').textContent='';};
    f.onsubmit=async e=>{
      e.preventDefault();const r=reason();if(!r){$('rerr').textContent=tr('reportPick');return;}
      const note=$('rnote').value.trim().slice(0,1000),page=`https://haslalab.org/?lang=${state.lang}#/learn/practice${/^[a-z0-9]+-[a-z0-9-]{1,40}$/.test(item.id)?'?item='+item.id:''}`;
      const body={item_id:String(item.id).slice(0,80),source:sourceOf(item),reason:REASON_API[r],note:(label?String(label).slice(0,120)+'\n':'')+note,page:page.slice(0,300),lang:state.lang};
      body.note=body.note.slice(0,1000);
      const entry={id:item.id,r,note:note.slice(0,800),at:Math.floor(Date.now()/1000),t:String(label||'').slice(0,120),body,pending:true};
      writeReports([...readReports(),entry]);
      $('rsend').disabled=true;
      let res=null;try{res=await postReport(body);}catch(err){}
      const list=readReports(),k=list.findIndex(x=>x.at===entry.at&&x.id===entry.id);
      let text;
      if(res?.ok){if(k>=0){list[k]={...list[k],pending:false,sid:res.j.id??null,status:'open'};writeReports(list);}text=tr('rSentOk');}
      else if(res&&res.status===400){if(k>=0){list.splice(k,1);writeReports(list);}$('rerr').textContent=tr('wBad');$('rsend').disabled=false;return;}
      else{text=res?.status===429?tr('rLimit'):tr('rQueued');setTimeout(flushReports,60000);}
      box.innerHTML=`<p class="src reportdone" role="status">${text}</p>`;$('reportBtn').setAttribute('aria-expanded','false');reportHeight();
    };
    reportHeight();
  }
  /* the learner's own reports with the server's status (GET /api/learn/reports/mine) joined to this browser's list */
  async function myReportsHtml(){
    const local=readReports().slice().reverse();let server=[];
    if(token()){try{const j=await api('/api/learn/reports/mine');server=Array.isArray(j)?j:Array.isArray(j.reports)?j.reports:[];}catch(e){}}
    const bySid=new Map(server.map(x=>[x.id,x])),seen=new Set();
    const rows=local.map(r=>{const sv=r.sid!=null?bySid.get(r.sid):null;if(sv)seen.add(sv.id);return{t:r.t||r.id,id:r.id,reason:r.r,note:r.note,at:r.at,status:r.pending?'pending':sv?.status||r.status||'open'};});
    const inv=Object.fromEntries(Object.entries(REASON_API).map(([k,v])=>[v,k]));
    for(const sv of server)if(!seen.has(sv.id))rows.push({t:sv.item_id,id:sv.item_id,reason:inv[sv.reason]||'rOther',note:sv.note,at:sv.created_at,status:sv.status});
    if(!rows.length)return `<p class="src">${tr('noReports')}</p>`;
    return `<ul class="plainlist">${rows.slice(0,20).map(r=>`<li><span class="name">${esc(r.t)}<small>${esc(r.id)} · ${tr(REASONS.includes(r.reason)?r.reason:'rOther')}${r.note?' · '+esc(String(r.note).slice(0,80)):''} · ${day(r.at)}</small></span><span class="tag rst-${esc(r.status)}">${tr('rStatus_'+(['open','fixed','rejected','pending'].includes(r.status)?r.status:'open'))}</span></li>`).join('')}</ul>`;
  }
  /* ── one set of fixed problems run through the usual session (custom sets, review, saved problems) ── */
  /* ── a virtual contest: one year's papers of a competition in one sitting, against the official time (the papers'
     shares in practice/paper-time.json, one hour for a paper without one). The clock keeps running between problems and
     ends the set when it runs out; marking stays the learner's own, as in the list ── */
  const vcSecs=list=>list.reduce((a,i)=>a+(state.paperSec?.[i.id]||3600),0);
  function vcHtml(papers){
    const years=[...new Set(papers.map(i=>String(i.year)))].sort((a,b)=>b.localeCompare(a));
    if(!years.length)return '';
    return `<div class="vcbox"><b>${tr('vcTitle')}</b> <span class="src">${tr('vcIntro')}</span> <select id="vcYear" aria-label="${tr('vcYear')}">${years.map(y=>`<option>${esc(y)}</option>`).join('')}</select> <button type="button" class="primary" id="vcGo">${tr('vcStart')}</button></div>`;
  }
  async function virtualContest(papers){
    if(!papers.length)return;
    if(!state.paperSec){try{const j=await fetch('practice/paper-time.json').then(r=>r.ok?r.json():null);state.paperSec=j?.sec||{};}catch(e){state.paperSec={};}}
    const list=[...papers].sort((a,b)=>String(a.code).localeCompare(String(b.code),undefined,{numeric:true})),secs=vcSecs(list);
    const name=`${contestLabel(list[0].c)} ${list[0].year}`;
    if(!confirm(tr('vcConfirm').replace('{name}',name).replace('{n}',list.length).replace('{t}',H.clock(secs))))return;
    runSet({items:list,label:name+' · '+tr('vcTitle'),back:listHome,backLabel:tr('tabList'),again:listHome,timer:false,deadline:Date.now()+secs*1000,vc:{name,secs}});
    vcTick();
  }
  let vcTimer=0;
  function vcTick(){
    clearInterval(vcTimer);
    const paint=()=>{
      const s=state.session;let el=$('vclock');
      if(!s?.deadline||s.vcDone){el?.remove();clearInterval(vcTimer);return;}
      if(!el){el=document.createElement('div');el.id='vclock';el.className='vclock';el.setAttribute('role','timer');document.body.append(el);}
      const left=Math.max(0,(s.deadline-Date.now())/1000);
      el.innerHTML=`${esc(s.vc?.name||'')} · ${tr('vcLeft')} <b>${H.clock(left)}</b> <button type="button" id="vcEnd">${tr('vcEnd')}</button>`;
      el.classList.toggle('low',left<600);
      $('vcEnd').onclick=()=>{if(confirm(tr('vcEndAsk'))){s.vcDone=true;el.remove();clearInterval(vcTimer);summary();}};
      if(left<=0){s.vcDone=true;el.remove();clearInterval(vcTimer);flash(tr('vcOver'));summary();}
    };
    paint();vcTimer=setInterval(paint,1000);
  }
  function runSet(o){
    if(!o.items.length){o.back();return;}
    state.session={mode:'custom',unit:'custom',fixed:true,custom:true,label:o.label,back:o.back,backLabel:o.backLabel,again:o.again,timer:o.timer!==false,format:o.format,deadline:o.deadline||0,vc:o.vc||null,total:o.items.length,items:o.items,steps:[],level:0,n:0,right:0,run:0,seen:new Set(),current:null,answered:false,xp:0,times:[]};
    next();
  }
  /* this week's set from the Olympiad home (weekly-set.js setHref): ?mode=set&ids=a,b,… — each id must be a problem in
     the bank (a transcribed competition problem or an exam-track item); unknown ones are dropped, at most ten */
  async function idSet(raw){
    const ids=[...new Set(String(raw||'').split(',').filter(id=>/^[a-z0-9]+-[A-Za-z0-9~._-]{1,60}$/.test(id)))].slice(0,10);
    state.mode='today';state.session=null;paintTabs();paintStats();
    if(!ids.length){todayHome();return;}
    $('app').innerHTML=`<p>${tr('loading')}</p>`;
    const parts=[];
    if(ids.some(id=>id.includes('~')))parts.push(allContestItems().catch(()=>[]));
    const keys=new Set(ids.filter(id=>!id.includes('~')).map(id=>id.split('-')[0]));
    if(keys.size){const known=await loadTracks().catch(()=>[]);for(const t of known)if(keys.has(t.key))parts.push(trackItems(t.key).catch(()=>[]));}
    const byId=new Map((await Promise.all(parts)).flat().map(i=>[i.id,i]));
    const items=ids.map(id=>byId.get(id)).filter(Boolean);
    if(!items.length){todayHome();return;}
    runSet({items,label:tr('weeklyName'),back:todayHome,backLabel:tr('tabToday'),again:todayHome,timer:true});
  }
  /* competition problems transcribed per problem, as set items (self-marked) */
  async function loadContests(){if(!state.contests){const [r,u]=await Promise.all([fetch('practice/contests.json'),fetch('practice/contest-units.json').catch(()=>null)]);if(!r.ok)throw new Error('contests');state.contests=(await r.json()).contests;
    try{state.contestUnits=u&&u.ok?(await u.json()).units||{}:{};}catch(e){state.contestUnits={};}}return state.contests;}
  async function allContestItems(){
    if(state.allContest)return state.allContest;
    const cs=await loadContests(),lists=await Promise.all(cs.map(c=>contestItems(c.key)));
    return state.allContest=cs.flatMap((c,k)=>lists[k].filter(i=>c.problems.some(p=>p.id===i.pdf)).map(i=>({...i,kind:'contest',from:'contest',c:c.key,s:c.step,u:state.contestUnits?.[i.id]||'contest/'+c.key,year:Number(i.year)||0})));
  }
  /* ── study level: picked in the first questions or on the today page; it picks the pool ── */
  const studyLevel=()=>/^L[1-5]$/.test(saved.studyLevel||'')?saved.studyLevel:H.defaultLevel(saved.profile);
  /* the olympiad archive's problems (practice/problemset.json, rated; practice/archive-links.json, their PDFs): solved from
     the paper and marked by the learner */
  const PAPER_BASE='https://haslalab-pdf.haslalab.workers.dev/pdf/';
  const paperUrl=x=>!x?'':/^https:/.test(x)?x:PAPER_BASE+x;
  /* past papers kept back for a mock exam before the contest: left out of today's set and the rated list until switched back on */
  const keptBack=()=>new Set(Array.isArray(saved.keepPapers)?saved.keepPapers.filter(c=>H.KEEP_CONTESTS.includes(c)):[]);
  const isKept=i=>i?.kind==='paper'&&keptBack().has(i.c);
  async function allPaperItems(){
    if(state.papers)return state.papers;
    const [ps,ln,tx,pt]=await Promise.all([fetch('practice/problemset.json').then(r=>r.json()),fetch('practice/archive-links.json').then(r=>r.json()),
      fetch('practice/paper-text/index.json').then(r=>r.ok?r.json():null).catch(()=>null),fetch('practice/paper-time.json').then(r=>r.ok?r.json():null).catch(()=>null)]);
    state.paperSec=pt&&typeof pt.sec==='object'?pt.sec:{};
    state.paperTextIndex=tx;
    state.paperContests=ps.contests;
    state.paperRated=new Map(ps.items.map(([id,,,code,,,,r])=>[id,{code,r}]));
    /* only the problems written out as text (practice/paper-text, tools/archive-text): one still only in its PDF waits
       until it is, so no problem opens a whole exam paper. Without the index (a local copy) every problem stays. */
    /* filed under the problem's own id (inpho-2026-Q1), or under its paper with the problem's number, which may carry a
       grade in front (rupho-2018-T1 holds 9.1 … 9.5 for -Q1 … -Q5) */
    const hasText=id=>{if(!tx)return true;if(tx[id])return true;const m=String(id).match(/^(.*)-Q([0-9A-Za-z.]+)$/),ns=m&&tx[m[1]];
      return !!ns&&(ns.includes(m[2])||ns.some(n=>String(n).split('.').pop()===m[2]));};
    /* every linked problem stays in state.papersAll, so a direct link to one not yet written out still opens it (its PDF) */
    state.papersAll=ps.items.filter(([id])=>ln.links[id]).map(([id,c,y,code,title,field,tags,r])=>{const L=ln.links[id];
      return {id,kind:'paper',from:'paper',c,year:+y||0,code,title,field,tags:tags||[],r,base:r,s:ratingStep(r),u:field+'/*',
        paper:paperUrl(L[0]),sol:paperUrl(L[1]),whole:!!L[2],paperKo:paperUrl(L[3]),solKo:paperUrl(L[4])};});
    return state.papers=state.papersAll.filter(i=>hasText(i.id));
  }
  const contestLabel=c=>state.paperContests?.[c]||String(c).toUpperCase();
  /* textbook problems for the olympiad and university levels (the problem bank's books: 200 Puzzling Physics Problems,
     Problems and Solutions, A Guide to Physics Problems, Kalda, …), rated on the same scale, so the daily set takes
     them by rating like the past papers. One page a field, in parallel; a field whose page is mostly done moves on to
     its next page next time (hlBookCursor). The bank has text in Korean and English only. */
  const BOOK_FIELD={classical_mechanics:'mechanics',electromagnetism:'em',oscillations_waves:'mechanics',optics:'optics',thermodynamics:'thermal',
    statistical_mechanics:'thermal',quantum_mechanics:'quantum',special_relativity:'relativity',general_relativity:'relativity'};
  const bankLang=()=>state.lang==='ko'?'ko':'en';
  async function bookItems(key,L){
    /* cached per level and per session: signing in or out changes which books the bank returns */
    const ck0=key+(token()?':member':'');state.books||={};if(state.books[ck0])return state.books[ck0];
    const [lo,hi]=H.dailyBounds(key),skip=new Set(L.books?.skip||[]);
    let cur={};try{cur=JSON.parse(localStorage.getItem('hlBookCursor')||'{}')||{};}catch(e){}
    const fields=BANK_FIELDS.map(f=>f[0]).filter(f=>BOOK_FIELD[f]&&!skip.has(f));
    const pages=await Promise.all(fields.map(async f=>{
      const ck=key+'.'+f,q=new URLSearchParams({lang:bankLang(),limit:'20',collection:'physics',kind:'book',subject:f,rating_min:String(lo-100),rating_max:String(hi+100)});
      if(cur[ck])q.set('cursor',cur[ck]);
      let j=await bankGet('/api/problem-bank/search?'+q).catch(()=>null);
      if(cur[ck]&&!(j?.items||[]).length){delete cur[ck];q.delete('cursor');j=await bankGet('/api/problem-bank/search?'+q).catch(()=>null);}
      const items=(j?.items||[]).filter(i=>i.source_kind!=='contest'&&Number.isFinite(Number(i.rating)));
      const done=items.filter(i=>saved.recent['bank:'+i.id]).length;
      if(items.length&&done>=items.length*0.75&&j.next_cursor)cur[ck]=j.next_cursor;
      return items.map(i=>{const r=Number(i.rating);
        return {id:'bank:'+i.id,bid:i.id,kind:'bank',from:'book',field:f,r,base:r,s:ratingStep(r),u:BOOK_FIELD[f]+'/*',
          src:String(i.source_title||'').split(' · ')[0],num:i.original_number||'',title:String(i.source_title||'')};});
    }));
    try{localStorage.setItem('hlBookCursor',JSON.stringify(cur));}catch(e){}
    return state.books[ck0]=pages.flat();
  }
  async function levelItems(key){
    const L=H.levelFor(H.levelInfo(key),countryOf(),P.curriculumOf?.(countryOf())),parts=[];
    if(L.cur)parts.push(schoolItems().then(a=>a.map(i=>({...i,from:'track:cur'}))).catch(()=>[]));
    if(L.papers==='all'||L.papers?.length)parts.push(allPaperItems().then(a=>a.filter(i=>H.inLevel(i,key)&&!isKept(i))).catch(()=>[]));
    if(L.calc)parts.push(allExamItems().then(a=>a.map(i=>({...i,from:'calc'}))).catch(()=>[]));
    if(L.trackDaily!==false)for(const k of L.tracks)parts.push(trackItems(k).then(a=>a.map(i=>({...i,from:'track:'+k}))).catch(()=>[]));
    if(L.contests.length)parts.push(allContestItems().then(a=>a.filter(i=>L.contests.includes(i.c))).catch(()=>[]));
    if(L.books)parts.push(bookItems(key,L).catch(()=>[]));
    return (await Promise.all(parts)).flat();
  }
  const levelName=key=>nameOf(H.levelFor(H.levelInfo(key),countryOf(),P.curriculumOf?.(countryOf())).name);
  /* a country's high-school problems: its syllabus's units, or AP 1 and 2 where there is no syllabus here */
  async function schoolItems(){
    if(await curTrack().catch(()=>null))return state.trackData.cur;
    return (await Promise.all(['ap1','ap2'].map(k=>trackItems(k).catch(()=>[])))).flat();
  }
  /* a level's sources, each translated on its own; a country's syllabus line is a template around the syllabus name */
  const hasTx=h=>{const m=/^Practice problems in the (.+) syllabus$/.exec(h);return m?tx('Practice problems in the {name} syllabus').replace('{name}',tx(m[1])):tx(h);};
  function levelCards(cur){
    /* each level lists what it holds today; sources still being added are not shown */
    return levelsHere().map((L,n)=>`<button type="button" class="unit lvcard${L.key===cur?' cur':''}" data-level="${L.key}" aria-pressed="${L.key===cur}"><span class="lvno">${n+1}</span><span class="name">${lvCardName(L)}</span></button>`).join('');
  }
  const lvCardName=L=>{const has=L.has[state.lang]||L.has.en;return `<b>${esc(nameOf(L.name))}</b><small>${tr('lvHas')}: ${has.map(h=>esc(hasTx(h))).join(' · ')}</small>${L.bank?`<small>${tr('lvBankNote')}</small>`:''}`;};
  /* the cards can be drawn before the translation dictionary has loaded: redraw their text (not the buttons) once it has */
  I18N().ready?.then(ok=>{if(!ok)return;const by=Object.fromEntries(levelsHere().map(L=>[L.key,L]));
    document.querySelectorAll('#app .lvcard[data-level]').forEach(b=>{const L=by[b.dataset.level],n=L&&b.querySelector('.name');if(n)n.innerHTML=lvCardName(L);});});
  function levelHome(){
    state.mode='level';state.session=null;paintTabs();paintStats();tellUnit('');
    $('app').innerHTML=`<section class="session onboard"><div class="shead"><button type="button" class="back" id="quit">${tr('quit')}</button><span class="unitname">${tr('lvTitle')}</span></div>
      <h2>${tr('lvPick')}</h2><p class="src">${tr('lvIntro')}</p><div class="obopts">${levelCards(studyLevel())}</div></section>`;
    $('quit').onclick=todayHome;
    $('app').querySelectorAll('[data-level]').forEach(b=>b.onclick=()=>{setGoal(b.dataset.level);todayHome();});
    reportHeight();
  }
  /* the problems a set can draw from: each source tagged (from) so the filter can tell them apart */
  async function setPool(source){
    state.setPools||={};if(state.setPools[source])return state.setPools[source];
    if(source.startsWith('level:'))return state.setPools[source]=await levelItems(source.slice(6));
    const tracks=await loadTracks(),parts=[];
    if(source==='all'||source==='calc')parts.push(allExamItems().then(a=>a.map(i=>({...i,from:'calc'}))));
    for(const t of tracks)if(source==='all'||source==='track:'+t.key)parts.push(trackItems(t.key).then(a=>a.map(i=>({...i,from:'track:'+t.key}))));
    if(source==='all'||source==='contest')parts.push(allContestItems().catch(()=>[]));
    return state.setPools[source]=(await Promise.all(parts)).flat();
  }
  const typeable=new Map();
  const canType=i=>{if(i.kind==='contest'||i.kind==='paper'||i.kind==='bank')return false;if(!typeable.has(i.id))typeable.set(i.id,i.kind==='track'?i.type==='num'||!!freeOfTrack(i):!i.ch.every(c=>!c.c.length)&&!!freeOfExam(i));return typeable.get(i.id);};
  const hasChoices=i=>i.kind==='track'?i.type==='mc':i.kind!=='contest';
  const solvedMap=()=>({...saved.solved,...Object.fromEntries(Object.entries(saved.contest.done).filter(([,v])=>v===1))});
  const setOpts=()=>{const d={source:'all',units:[],min:1,max:10,count:10,format:'typed',contest:'',yearMin:0,yearMax:0,timer:true};
    d.source='level:'+studyLevel();
    return{...d,...(saved.customOpts||{})};};
  async function customHome(){
    state.mode='custom';state.session=null;paintTabs();paintStats();tellUnit('');
    $('app').innerHTML=`<p>${tr('loading')}</p>`;
    let tracks;try{tracks=await loadTracks();await loadContests().catch(()=>[]);}catch(e){failed(customHome);return;}
    const o=setOpts();let unitsOpen=false,job=0;
    const seg=(id,list,cur)=>`<div class="seg" role="group" id="${id}">${list.map(([v,l])=>`<button type="button" data-v="${v}" aria-pressed="${String(cur)===String(v)}">${l}</button>`).join('')}</div>`;
    const render=async()=>{
      const my=++job;
      $('app').innerHTML=`<section class="session builder"><h2>${tr('tabCustom')}</h2><p class="src">${tr('customIntro')}</p><p id="cMatch" class="matchline">${tr('loading')}</p></section>`;
      let pool;try{pool=await setPool(o.source);}catch(e){failed(customHome);return;}
      if(my!==job)return;
      const graded=pool.filter(i=>i.from!=='contest'),contests=pool.filter(i=>i.from==='contest');
      const unitSet=new Set(graded.map(i=>i.u));o.units=o.units.filter(u=>unitSet.has(u));
      const areas=P.AREAS.map(a=>({a,subs:a.subtopics.map(s=>a.key+'/'+s.key).filter(u=>unitSet.has(u))})).filter(x=>x.subs.length);
      const steps=[...new Set(pool.map(i=>i.s))].sort((x,y)=>x-y);
      const lo=steps[0]||1,hi=steps[steps.length-1]||10;o.min=Math.max(lo,Math.min(o.min,hi));o.max=Math.min(hi,Math.max(o.max,o.min));
      const inC=contests.filter(i=>!o.contest||i.c===o.contest),years=[...new Set(inC.map(i=>i.year))].sort((x,y)=>x-y);
      if(o.yearMin&&!years.includes(o.yearMin))o.yearMin=0;if(o.yearMax&&!years.includes(o.yearMax))o.yearMax=0;
      const chosen=new Set(o.units),areaOn=x=>x.subs.every(u=>chosen.has(u));
      const stepOpt=(v)=>steps.map(st=>`<option value="${st}"${st===v?' selected':''}>${st} · ${tr(LEVELS[levelOf(st)])}</option>`).join('');
      const srcOpts=[...levelsHere().map(L=>['level:'+L.key,tr('lvTitle')+' '+L.key.slice(1)+' · '+nameOf(L.name)]),['all',tr('cAll')],...tracks.filter(t=>P.trackAllowed(t.key,regionNow())).map(t=>['track:'+t.key,nameOf(t.name)]),['calc',tr('cCalc')],['contest',tr('cContest')]];
      $('app').innerHTML=`<section class="session builder"><h2>${tr('tabCustom')}</h2><p class="src">${tr('customIntro')}</p>
        <div class="field"><label class="flabel" for="cSrc">${tr('cSource')}</label><select id="cSrc">${srcOpts.map(([v,l])=>`<option value="${v}"${v===o.source?' selected':''}>${esc(l)}</option>`).join('')}</select></div>
        ${areas.length?`<div class="field"><span class="flabel">${tr('cTopics')}</span><div class="chips" id="cAreas"><button type="button" class="chipbtn" data-area="" aria-pressed="${!chosen.size}">${tr('cAllTopics')}</button>${areas.map(x=>`<button type="button" class="chipbtn" data-area="${x.a.key}" aria-pressed="${chosen.size>0&&areaOn(x)}">${esc(areaName(x.a))}</button>`).join('')}</div>
          <details class="alt units" id="cUnits"${unitsOpen?' open':''}><summary>${tr('cPickUnits')}${chosen.size?` (${chosen.size})`:''}</summary>${areas.map(x=>`<p class="sublabel">${esc(areaName(x.a))}</p><div class="chips">${x.subs.map(u=>`<button type="button" class="chipbtn" data-u="${u}" aria-pressed="${chosen.has(u)}">${esc(unitName(u))}</button>`).join('')}</div>`).join('')}</details></div>`:''}
        <div class="field"><span class="flabel">${tr('cDiff')}</span><div class="range"><select id="cMin" aria-label="${tr('cDiff')} min">${stepOpt(o.min)}</select><span>–</span><select id="cMax" aria-label="${tr('cDiff')} max">${stepOpt(o.max)}</select></div></div>
        <div class="field"><span class="flabel">${tr('cCount')}</span>${seg('cCount',[[5,'5'],[10,'10'],[20,'20']],o.count)}</div>
        ${graded.length?`<div class="field"><span class="flabel">${tr('cFormat')}</span>${seg('cFormat',[['choice',tr('cChoice')],['typed',tr('cTyped')]],o.format)}<p class="src">${tr('cFormatNote')}</p></div>`:''}
        ${contests.length?`<div class="field"><label class="flabel" for="cComp">${tr('cCompetition')}</label><select id="cComp"><option value="">${tr('cAnyContest')}</option>${state.contests.filter(c=>contests.some(i=>i.c===c.key)).map(c=>`<option value="${c.key}"${c.key===o.contest?' selected':''}>${esc(nameOf(c.name))}</option>`).join('')}</select>
          <span class="flabel">${tr('cYears')}</span><div class="range"><select id="cY1" aria-label="${tr('cYears')} min">${years.map(y=>`<option value="${y}"${y===(o.yearMin||years[0])?' selected':''}>${y}</option>`).join('')}</select><span>–</span><select id="cY2" aria-label="${tr('cYears')} max">${years.map(y=>`<option value="${y}"${y===(o.yearMax||years[years.length-1])?' selected':''}>${y}</option>`).join('')}</select></div>
          ${graded.length?`<p class="src">${tr('cContestNote')}</p>`:''}</div>`:''}
        <div class="field"><label class="check"><input type="checkbox" id="cTimer"${o.timer?' checked':''}> ${tr('cTimer')}</label></div>
        <p class="matchline" id="cMatch"></p>
        <div class="actions"><button type="button" class="primary" id="cGo">${tr('cStartSet')}</button></div></section>`;
      const count=H.matchSet(pool,o,canType,hasChoices).length;
      $('cMatch').innerHTML=count?`${tr('cMatch')}: <b>${count}</b>${count<o.count?` · ${count} ${tr('problems')}`:''}`:`<span class="numerr">${tr('cNoMatch')}</span>`;
      $('cGo').disabled=!count;
      const keep=()=>{saved.customOpts={...o};save();};
      $('cSrc').onchange=()=>{o.source=$('cSrc').value;o.units=[];o.min=1;o.max=10;o.yearMin=o.yearMax=0;o.contest='';keep();render();};
      $('app').querySelectorAll('[data-area]').forEach(b=>b.onclick=()=>{const x=areas.find(y=>y.a.key===b.dataset.area);
        if(!x)o.units=[];else if(chosen.size&&areaOn(x))o.units=o.units.filter(u=>!x.subs.includes(u));else o.units=[...new Set([...o.units,...x.subs])];keep();render();});
      $('app').querySelectorAll('[data-u]').forEach(b=>b.onclick=()=>{const u=b.dataset.u;o.units=chosen.has(u)?o.units.filter(x=>x!==u):[...o.units,u];unitsOpen=true;keep();render();});
      if($('cUnits'))$('cUnits').ontoggle=()=>{unitsOpen=$('cUnits').open;reportHeight();};
      $('cMin').onchange=()=>{o.min=Number($('cMin').value);if(o.max<o.min)o.max=o.min;keep();render();};
      $('cMax').onchange=()=>{o.max=Number($('cMax').value);if(o.min>o.max)o.min=o.max;keep();render();};
      $('cCount').querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>{o.count=Number(b.dataset.v);keep();render();});
      $('cFormat')?.querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>{o.format=b.dataset.v;keep();render();});
      if($('cComp')){$('cComp').onchange=()=>{o.contest=$('cComp').value;o.yearMin=o.yearMax=0;keep();render();};
        $('cY1').onchange=()=>{o.yearMin=Number($('cY1').value);if(o.yearMax&&o.yearMax<o.yearMin)o.yearMax=o.yearMin;keep();render();};
        $('cY2').onchange=()=>{o.yearMax=Number($('cY2').value);if(o.yearMin&&o.yearMin>o.yearMax)o.yearMin=o.yearMax;keep();render();};}
      $('cTimer').onchange=()=>{o.timer=$('cTimer').checked;keep();};
      $('cGo').onclick=()=>customStart({...o});
      reportHeight();
    };
    render();
  }
  async function customStart(o){
    $('app').innerHTML=`<p>${tr('loading')}</p>`;
    let pool;try{pool=await setPool(o.source);}catch(e){failed(()=>customStart(o));return;}
    const {items}=H.buildSet(pool,o,{recent:saved.recent,solved:solvedMap(),canType,hasChoices});
    runSet({items,label:tr('customName'),back:customHome,again:()=>customStart(o),timer:o.timer,format:o.format});
  }
  /* ── review: what is due today, the saved problems, my reports, and the progress backup ── */
  async function resolveItems(ids,extra){
    const meta=id=>saved.review[id]||saved.later[id]||extra?.[id]||{},parts=[];
    if(ids.some(id=>meta(id).k==='exam'))parts.push(allExamItems().catch(()=>[]));
    for(const k of new Set(ids.filter(id=>meta(id).k==='track').map(id=>id.split('-')[0])))parts.push(trackItems(k).catch(()=>[]));
    if(ids.some(id=>meta(id).k==='contest'))parts.push(allContestItems().catch(()=>[]));
    const byId=new Map((await Promise.all(parts)).flat().map(i=>[i.id,i]));
    return ids.map(id=>byId.get(id)).filter(Boolean);
  }
  const entryName=e=>e.k==='contest'?nameOf(state.contests?.find(c=>c.key===e.c)?.name)||e.c:unitName(e.u||'');
  /* ── 레이팅 문제 (tab «레이팅 문제»): every rated problem in one dense table, as on Baekjoon / solved.ac — its tier badge and
     rating, the problem, field, source and my state (solved, tried); by default the problems that fit my rating
     ([mine−150, mine+300]), unsolved first; 50 a page. HaslaLab's practice problems, Korean exam problems, olympiad
     papers and the problem sets shared in the Workshop. Today's picks and review are HaslaLab's own choice (tab «오늘»). ── */
  /* tiers from rating bands, each in five steps of 60 (V lowest … I highest): Bronze below 1200, then Silver, Gold,
     Platinum and Diamond 300 points each, Ruby from 2400. The badge is a small gem drawn here (practice.css colours it). */
  const RTIERS=[{k:'b'},{k:'s'},{k:'g'},{k:'p'},{k:'d'},{k:'r'}],RROMAN=['','I','II','III','IV','V'];
  function rTierOf(r){r=Math.round(r)||0;const i=r<1200?0:Math.min(5,Math.floor((r-1200)/300)+1),base=900+300*i;
    return {k:RTIERS[i].k,i,sub:5-Math.max(0,Math.min(4,Math.floor((r-base)/60)))};}
  /* a tier with its step ("Gold IV") or its range ("Silver 1200–1499"): Korean from copy.ko, any other language as one
     whole English phrase (the single word "Gold" alone would read as a medal) */
  const rTierText=(k,rest)=>state.lang==='ko'?tr('tier_'+k)+rest:tx(copy.en['tier_'+k]+rest);
  const rTierName=r=>{const t=rTierOf(r);return rTierText(t.k,' '+RROMAN[t.sub]);};
  const rTierBadge=(r,big)=>{const t=rTierOf(r),s=big?34:20;
    return `<svg class="tgem t-${t.k}" width="${s}" height="${s}" viewBox="0 0 20 20" role="img" aria-label="${esc(rTierName(r))}"><path d="M10 1 18 5.5v9L10 19 2 14.5v-9z" fill="currentColor"/><path d="M10 1 18 5.5 10 10 2 5.5z" fill="#fff" opacity=".25"/><text x="10" y="14.2" text-anchor="middle" font-size="${t.sub>=3?7:8.5}" font-weight="800" fill="#fff" font-family="system-ui,sans-serif">${RROMAN[t.sub]}</text></svg>`;};
  const rband=r=>'t-'+rTierOf(r).k;
  /* ── CLASS (practice/class-sets.json, chosen by tools/problemset/class-sets.mjs): one fixed set of essential problems
     per tier, as solved.ac CLASS or a LeetCode Study Plan. A card each on top of «레이팅 문제» with its progress from
     saved.solved; «start / continue» runs the unsolved ones through runSet; all solved earns the badge (also in the
     stats). The progress is practice-tools.js classProgress. ── */
  async function loadClassSets(){
    if(state.cxSets)return state.cxSets;
    const r=await fetch('practice/class-sets.json');if(!r.ok)throw new Error('class-sets');
    const j=await r.json();return state.cxSets={classes:(Array.isArray(j.classes)?j.classes:[]).filter(c=>Number.isInteger(c.n)&&RTIERS.some(t=>t.k===c.tier))};
  }
  const cxBadge=(c,s)=>c?`<svg class="tgem cxgem t-${c.tier}" width="${s}" height="${s}" viewBox="0 0 20 20" role="img" aria-label="${esc(tr('cxName').replace('{n}',c.n)+' · '+rTierText(c.tier,''))}"><path d="M10 1 18 5.5v9L10 19 2 14.5v-9z" fill="currentColor"/><path d="M10 1 18 5.5 10 10 2 5.5z" fill="#fff" opacity=".25"/><text x="10" y="14.2" text-anchor="middle" font-size="9" font-weight="800" fill="#fff" font-family="system-ui,sans-serif">${c.n}</text></svg>`:'';
  function cxRow(){
    const sets=state.cxSets?.classes||[];if(!sets.length)return '';
    return `<section class="cxbox" aria-labelledby="cxTitle"><h3 id="cxTitle">${tr('cxTitle')}</h3><p class="src">${tr('cxIntro')}</p><ul class="cxrow">${sets.map(c=>{
      const p=H.classProgress(c,saved.solved,saved.contest?.done),pct=Math.round(100*p.n/Math.max(1,p.total));
      return `<li class="cxcard t-${c.tier}${p.complete?' done':''}"><div class="cxhead">${cxBadge(c,30)}<div class="cxname"><b>${esc(tr('cxName').replace('{n}',c.n))}</b><small>${esc(rTierText(c.tier,''))}</small></div>${p.complete?`<span class="cxdone" title="${tr('cxDone')}">✓<span class="sr">${tr('cxDone')}</span></span>`:''}</div>
        <div class="cxbar" role="progressbar" aria-valuemin="0" aria-valuemax="${p.total}" aria-valuenow="${p.n}" aria-label="${esc(tr('cxName').replace('{n}',c.n))}"><i style="width:${pct}%"></i></div>
        <div class="cxfoot"><span class="src">${tr('cxSolved').replace('{x}',p.n).replace('{n}',p.total)}</span><button type="button" class="mini${p.complete?'':' cxgo'}" data-cx="${c.n}">${tr(p.complete?'cxAgain':p.n?'cxContinue':'cxStart')}</button></div></li>`;}).join('')}</ul></section>`;
  }
  /* a class run as a fixed set: its unsolved problems in order (all of them again once complete), from the tab's own list */
  function cxStart(n,items){
    const c=state.cxSets?.classes.find(x=>x.n===n);if(!c)return;
    const byId=new Map(items.map(i=>[i.id,i])),run=H.classRun(c,saved.solved,saved.contest?.done).map(id=>byId.get(id)).filter(i=>i&&i.kind!=='ws');
    if(!run.length){listHome();return;}
    state.session=null;runSet({items:run,label:tr('cxName').replace('{n}',n),back:listHome,backLabel:tr('tabList'),again:()=>cxStart(n,items),timer:true});
  }
  /* a statement's first words for a table row, never cut inside $…$ */
  function shortTex(t,n){t=String(t||'').replace(/\s+/g,' ').trim();if(t.length<=n)return t;let out='';
    for(const part of t.split(/(\$[^$]*\$)/)){if(out.length>=n)break;out+=/^\$.*\$$/.test(part)?part:part.slice(0,n-out.length);}return out.trim()+' …';}
  /* problem sets shared in the Workshop with a gradeable problem (GET /api/share/rated): solved on their share page */
  async function wsRated(){
    try{const ac=window.AbortController?new AbortController():null,tm=setTimeout(()=>ac?.abort(),6000);
      const r=await fetch(API+'/api/share/rated',{headers:token()?{Authorization:'Bearer '+token()}:{},signal:ac?.signal});clearTimeout(tm);
      if(!r.ok)return [];const d=await r.json();
      return (d.items||[]).filter(x=>x&&Number.isInteger(x.id)&&Number.isFinite(x.rating)).map(x=>({id:'ws:'+x.id,kind:'ws',ws:x,r:Math.round(x.rating),u:String(x.topic||'other')+'/*'}));}
    catch(e){return [];}
  }
  function previewOf(i){
    let text='',fig='';
    if(i.q)text=i.q;
    else if(Array.isArray(i.b))for(const b of i.b){if(b.f&&!fig)fig='practice/fig/'+encodeURIComponent(b.f);
      else if(b.p)text+=(text?' ':'')+b.p.map(x=>x.m!==undefined?'$'+x.m+'$':(x.t||'')).join('');else if(b.mb!==undefined)text+=' $'+b.mb+'$';}
    /* cut at about 170 characters, never inside $…$ */
    if(text.length>170){let cut='',inM=false;for(const part of text.split(/(\$[^$]*\$)/)){if(cut.length>150)break;cut+=part.startsWith('$')?part:part.slice(0,Math.max(0,170-cut.length));}text=cut.trim()+' …';}
    return {text,fig};
  }
  const srcOf=i=>i.kind==='track'?(nameOf(state.tracks?.find(t=>t.key===i.track)?.name)||i.track.toUpperCase()):(state.lang==='ko'?(i.src||'한국 시험'):tr('calcName'));
  /* every public textbook question of the problem bank with its rating (practice/book-index.json, written by
     tools/problemset/book-index.mjs): listed under «교재» and opened from the bank like the daily set's book problems */
  async function allBookIndex(){
    if(state.bookIdx)return state.bookIdx;
    const j=await fetch('practice/book-index.json').then(r=>r.ok?r.json():{sources:[],items:[]});
    const src=(j.sources||[]).map(([,t])=>String(t||''));
    return state.bookIdx=(j.items||[]).filter(r=>BOOK_FIELD[r[3]]&&Number.isFinite(r[4])).map(([id,si,num,f,r])=>({id:'bank:'+id,bid:id,kind:'bank',from:'book',field:f,r,base:r,
      s:ratingStep(r),u:BOOK_FIELD[f]+'/*',src:src[si].split(' · ')[0],num:String(num||''),title:src[si]}));
  }
  async function listHome(){
    state.mode='list';state.session=null;paintTabs();paintStats();tellUnit('');
    $('app').innerHTML=`<p>${tr('loading')}</p>`;
    let items;
    try{await loadTracks();await loadItemRatings();
      const [tr1,ex,pa0,ws,bk0]=await Promise.all([allTrackItems().catch(()=>[]),allExamItems().catch(()=>[]),allPaperItems().catch(()=>[]),wsRated(),allBookIndex().catch(()=>[]),loadItemRatings().catch(()=>{}),loadClassSets().catch(()=>null)]);
      /* past papers and textbook rows are on the list's own scale; learners' answers correct them (practice-obs.js) */
      const obsR=i=>{const o=state.obs?.[i.id];return Array.isArray(o)&&o[1]>0?{...i,r:o[0],s:ratingStep(o[0])}:i;},pa=pa0.map(obsR),bk=bk0.map(obsR);
      const seen=new Set();items=[...tr1.filter(i=>i.track!=='cur'),...ex.map(i=>({...i,kind:'exam'}))].filter(i=>!seen.has(i.id)&&seen.add(i.id)).map(i=>({...i,r:H.shownRating(itemRating(i))})).concat(pa,ws,bk);}
    catch(e){failed(listHome);return;}
    const F=state.listF||={area:'all',src:'goal',c:'all',lv:'fit',sort:'near',hide:false,page:1};
    /* «내 목표»: the problems of the study level picked in the settings (its exams, tracks and contests) */
    const lvNow=studyLevel(),goalIds=new Set((await levelItems(lvNow).catch(()=>[])).map(i=>i.id));
    /* a problem for my goal: one of the level's own sources, or a textbook problem in the level's fields and range; these
       come first in every source and every order */
    const LvG=H.levelFor(H.levelInfo(lvNow),countryOf(),P.curriculumOf?.(countryOf())),[gLo,gHi]=LvG.books?H.dailyBounds(lvNow):[0,0],gSkip=new Set(LvG.books?.skip||[]);
    const isGoal=i=>goalIds.has(i.id)||(!!LvG.books&&i.kind==='bank'&&!gSkip.has(i.field)&&i.r>=gLo-100&&i.r<=gHi+100);
    if(items.some(isGoal))items.filter(isGoal).forEach(i=>goalIds.add(i.id));
    const areas=(P.RATING_AREAS||[]).map(a=>a.key).filter(k=>items.some(i=>rAreaOf(i.u)===k));
    if(F.area!=='all'&&!areas.includes(F.area))F.area='all';   /* a filter saved under the old areas */
    /* my rating: the study level's (the mean of its fields); each problem is matched against my rating in its own field */
    const mine=H.shownRating((saved.dailyR[lvNow]||{r:H.dailyStart(lvNow)}).r);
    const fit=[mine-150,mine+300],mineOf=i=>H.shownRating(fieldR(lvNow,i));
    const isJee=i=>i.kind==='paper'&&(i.c==='jeem'||i.c==='jeea');
    const contests=[...new Set(items.filter(i=>i.kind==='paper'&&!isJee(i)).map(i=>i.c))].sort((a,b)=>contestLabel(a).localeCompare(contestLabel(b)));
    /* sources in groups: past papers (olympiads, JEE, Korean exams), textbooks (one book at a time), HaslaLab's own
       problems by the exam they prepare for, and the Workshop */
    const books=[...new Set(items.filter(i=>i.kind==='bank').map(i=>i.src))].sort((a,b)=>a.localeCompare(b));
    const tracksIn=(state.tracks||[]).filter(t=>t.key!=='cur'&&items.some(i=>i.track===t.key));
    const srcs=[...(goalIds.size?[['goal',tr('lsGoal')]]:[]),['all',tr('lsAllSrc')],
      {g:tr('lsGPast'),o:[['oly',tr('lsOly')],...(items.some(isJee)?[['jee',tr('lsJee')]]:[]),...(items.some(i=>i.kind==='exam')?[['exam',tr('lsKexam')]]:[])]},
      ...(books.length?[{g:tr('lsGBook'),o:[['book',tr('lsBook')]]}]:[]),
      {g:tr('lsGOurs'),o:[['ours',tr('lsOurs')],...tracksIn.map(t=>['t:'+t.key,nameOf(t.name)])]},
      ...(items.some(i=>i.kind==='ws')?[{g:tr('lsGEtc'),o:[['ws',tr('lsWs')]]}]:[])];
    const isSolved=i=>i.kind==='ws'?i.ws.mine==='solved':!!(saved.solved[i.id]||saved.contest.done[i.id]===1);
    const isTried=i=>i.kind==='ws'?i.ws.mine==='tried':!!(saved.wrong[i.id]||saved.contest.done[i.id]===0);
    const PER=50;
    const paint=()=>{
      if(F.src==='goal'&&!goalIds.size)F.src='all';
      if(!srcs.flatMap(o=>Array.isArray(o)?[o]:o.o).some(([v])=>v===F.src))F.src='all';
      const band=({a:[0,1199],b:[1200,1499],c:[1500,1799],d:[1800,2099],e:[2100,2399],f:[2400,9999]}[F.lv]||[0,9999]);
      const inBand=i=>{if(F.lv!=='fit')return i.r>=band[0]&&i.r<=band[1];const m=mineOf(i);return i.r>=m-150&&i.r<=m+300;};
      const srcOk=i=>F.src==='all'||(F.src==='goal'?goalIds.has(i.id):false)||(F.src==='oly'?i.kind==='paper'&&!isJee(i)&&(F.c==='all'||i.c===F.c):F.src==='ours'?i.kind==='track':F.src==='exam'?i.kind==='exam':F.src==='jee'?isJee(i):F.src==='ws'?i.kind==='ws':F.src==='book'?i.kind==='bank'&&(!F.bk||F.bk==='all'||i.src===F.bk):i.track===F.src.slice(2));
      let list=items.filter(i=>(F.area==='all'||rAreaOf(i.u)===F.area)&&srcOk(i)&&inBand(i)&&(!F.hide||!isSolved(i))&&(!isKept(i)||F.c===i.c&&F.src==='oly'));
      const by={near:(a,b)=>(isSolved(a)-isSolved(b))||Math.abs(a.r-mineOf(a)-100)-Math.abs(b.r-mineOf(b)-100),easy:(a,b)=>a.r-b.r,hard:(a,b)=>b.r-a.r};
      const sortBy=by[F.sort]||by.near;list.sort((a,b)=>(goalIds.has(b.id)-goalIds.has(a.id))||sortBy(a,b));
      const pages=Math.max(1,Math.ceil(list.length/PER));F.page=Math.min(Math.max(1,F.page||1),pages);
      const shown=list.slice((F.page-1)*PER,F.page*PER);
      const opt=([v,l])=>`<option value="${esc(v)}"${F[k0]===v?' selected':''}>${esc(l)}</option>`;let k0='';
      const sel=(k,opts)=>{k0=k;return `<select data-lf="${k}" aria-label="${tr('ls_'+k)}">${opts.map(o=>Array.isArray(o)?opt(o):`<optgroup label="${esc(o.g)}">${o.o.map(opt).join('')}</optgroup>`).join('')}</select>`;};
      const mt=rTierOf(mine);
      const row=i=>{
        const t=rTierOf(i.r),done=isSolved(i),tried=!done&&isTried(i);
        let title,sub,area=rAreaOf(i.u),src;
        if(i.kind==='paper'){title=`${esc(contestLabel(i.c))} ${esc(i.year)} · ${esc(i.code)}${i.title?' — '+esc(i.title):''}`;src=esc(contestLabel(i.c));}
        else if(i.kind==='bank'){title=esc(i.src)+(i.num?' · '+esc(i.num):'');src=esc(i.src);}
        else if(i.kind==='ws'){title=esc(i.ws.title)+(i.ws.problems>1?` <span class="ptn">${tr('lsProblems').replace('{n}',i.ws.problems)}</span>`:'');src=esc(tr('lsWs'));}
        else{const pv=previewOf(i).text;title=pv?esc(shortTex(pv,90)):esc(itemPlace(i));src=esc(srcOf(i));}
        const who=i.kind==='ws'?[i.ws.author?tr('lsBy').replace('{a}',i.ws.author):'',i.ws.solved?tr('lsSolvedBy').replace('{n}',i.ws.solved):''].filter(Boolean).map(esc).join(' · '):'';
        sub=[area?esc(rAreaName(area)):'',src,who].filter(Boolean).join(' · ');
        const st=done?`<span class="pst ok" title="${tr('lsSolved')}">✓<span class="sr">${tr('lsSolved')}</span></span>`:tried?`<span class="pst no" title="${tr('lsTried')}">✗<span class="sr">${tr('lsTried')}</span></span>`:'';
        const href=i.kind==='ws'?`/#/workshop/share/${i.ws.id}`:'';
        return `<tr data-li="${esc(i.id)}" class="${done?'solved':tried?'tried':''}">
          <td class="ptier">${rTierBadge(i.r)}<span class="prt t-${t.k}">${i.r}</span></td>
          <td class="ptitle">${href?`<a href="${href}" target="_top">${title}</a>`:`<button type="button">${title}</button>`}<small class="psub">${sub}</small></td>
          <td class="parea">${area?esc(rAreaName(area)):'—'}</td>
          <td class="psrc">${src}${who?`<small>${who}</small>`:''}</td>
          <td class="pstate">${st}</td></tr>`;
      };
      const pageNos=[...new Set([1,...Array.from({length:9},(_,k)=>F.page-4+k),pages])].filter(n=>n>=1&&n<=pages).sort((a,b)=>a-b);
      const pager=pages>1?`<nav class="ppager" aria-label="${tr('lsPages')}"><button type="button" data-pg="${F.page-1}"${F.page>1?'':' disabled'}>‹ ${tr('lsPrev')}</button>${pageNos.map((n,k)=>`${k&&n-pageNos[k-1]>1?'<span class="pgap">…</span>':''}<button type="button" data-pg="${n}"${n===F.page?' aria-current="page"':''}>${n}</button>`).join('')}<button type="button" data-pg="${F.page+1}"${F.page<pages?'':' disabled'}>${tr('lsNext')} ›</button></nav>`:'';
      $('app').innerHTML=`<section class="lshead"><h2>${tr('tabList')}</h2><p class="src">${tr('lsIntro')}</p>
        <div class="pmine">${rTierBadge(mine,true)}<div><span class="src">${tr('lsMine')}</span><b class="t-${mt.k}">${mine}</b> <span class="ptiername t-${mt.k}">${esc(rTierName(mine))}</span></div>
          <button type="button" class="pfit" data-lv="fit" aria-pressed="${F.lv==='fit'}">${tr('lsFit').replace('{lo}',fit[0]).replace('{hi}',fit[1])}</button></div>
        ${cxRow()}
        <div class="lsareas" role="group">${['all',...areas].map(a=>`<button type="button" data-la="${a}" aria-pressed="${F.area===a}">${a==='all'?tr('lsAll'):esc(rAreaName(a))}</button>`).join('')}</div>
        <div class="lstools">${sel('src',srcs)}${F.src==='oly'?sel('c',[['all',tr('lsAllContests')],...contests.map(c=>[c,contestLabel(c)])]):''}${F.src==='book'?sel('bk',[['all',tr('lsAllBooks')],...books.map(b=>[b,b])]):''}${sel('lv',[['fit',tr('lsFitShort').replace('{lo}',fit[0]).replace('{hi}',fit[1])],['all',tr('lsAnyR')],...RTIERS.map((t,k)=>[['a','b','c','d','e','f'][k],rTierText(t.k,k===0?' ~1199':k===5?' 2400+':` ${1200+300*(k-1)}–${1499+300*(k-1)}`)])])}${sel('sort',[['near',tr('lsNear')],['easy',tr('lsEasy')],['hard',tr('lsHard')]])}
          <label class="lshide"><input type="checkbox" data-lf="hide"${F.hide?' checked':''}> ${tr('lsHide')}</label><span class="src">${tr('lsCount').replace('{n}',list.length)}</span></div>
        ${F.src==='oly'&&F.c!=='all'?vcHtml(items.filter(i=>i.kind==='paper'&&i.c===F.c)):''}
        <details class="lskeep"${keptBack().size?' open':''}><summary>${tr('keepTitle')}${keptBack().size?` <small>(${keptBack().size})</small>`:''}</summary><p class="src">${tr('keepIntro')}</p>
          <div class="lskeepbtns" role="group">${H.KEEP_CONTESTS.filter(c=>contests.includes(c)).map(c=>{const on=!keptBack().has(c);return `<button type="button" data-keep="${esc(c)}" aria-pressed="${on}">${esc(contestLabel(c))} · ${on?tr('keepOn'):tr('keepOff')}</button>`;}).join('')}</div></details></section>
        ${list.length?`<div class="ptable-wrap"><table class="ptable"><thead><tr><th class="ptier">${tr('lsTier')}</th><th class="ptitle">${tr('lsProb')}</th><th class="parea">${tr('lsArea')}</th><th class="psrc">${tr('ls_src')}</th><th class="pstate">${tr('lsState')}</th></tr></thead>
          <tbody>${shown.map(row).join('')}</tbody></table></div>${pager}`:`<p class="pempty">${tr('lsEmpty')}</p>`}`;
      typeset($('app'));
      /* the titles are the problems' first lines in their source language: swapped for the translation written ahead of time */
      const want=shown.filter(i=>i.kind!=='paper'&&i.kind!=='ws'&&i.kind!=='bank'),tok=F.tok={};
      if(want.length&&state.lang!=='en'){const keysOf=i=>i.q?[i.q]:(i.b||[]).filter(b=>b.p).map(b=>segText(b.p)),all=want.flatMap(keysOf);
        aiTranslate(all).then(out=>{if(F.tok!==tok)return;const m=new Map(all.map((t,k)=>[t,out[k]]));
          for(const i of want){const parts=keysOf(i).map(t=>m.get(t));if(!parts.length||parts.some(x=>!x))continue;
            const b=$('app').querySelector(`tr[data-li="${CSS.escape(i.id)}"] td.ptitle button`);if(!b)continue;b.innerHTML=esc(shortTex(parts.join(' '),90));typeset(b);}
          reportHeight();});}
      const again=()=>{F.page=1;paint();};
      $('app').querySelectorAll('[data-la]').forEach(b=>b.onclick=()=>{F.area=b.dataset.la;again();});
      $('app').querySelectorAll('[data-cx]').forEach(b=>b.onclick=()=>cxStart(+b.dataset.cx,items));
      $('app').querySelectorAll('select[data-lf]').forEach(x=>x.onchange=()=>{F[x.dataset.lf]=x.value;again();});
      $('app').querySelector('input[data-lf=hide]').onchange=e=>{F.hide=e.target.checked;again();};
      if($('vcGo'))$('vcGo').onclick=()=>virtualContest(items.filter(i=>i.kind==='paper'&&i.c===F.c&&String(i.year)===$('vcYear').value));
      $('app').querySelector('[data-lv]').onclick=()=>{F.lv=F.lv==='fit'?'all':'fit';again();};
      $('app').querySelectorAll('[data-keep]').forEach(b=>b.onclick=()=>{const k=keptBack(),c=b.dataset.keep;k.has(c)?k.delete(c):k.add(c);saved.keepPapers=[...k];save();again();});
      $('app').querySelectorAll('[data-pg]').forEach(b=>b.onclick=()=>{F.page=+b.dataset.pg;paint();$('app').querySelector('.ptable-wrap')?.scrollIntoView?.({block:'start'});if(embedded)window.parent.postMessage({type:'hl-practice-top'},location.origin);});
      $('app').querySelectorAll('tr[data-li]').forEach(tr0=>tr0.onclick=e=>{const k=list.findIndex(i=>i.id===tr0.dataset.li),it=list[k];if(!it)return;
        if(it.kind==='ws'){if(e.target.closest('a'))return;(window.top||window).location.href=`/#/workshop/share/${it.ws.id}`;return;}
        if(it.kind==='paper'){state.session=null;paperShow(it);return;}
        /* the problem picked, then the next ones of the same list, as a short set */
        runSet({items:list.slice(k,k+5).filter(i=>i.kind!=='paper'&&i.kind!=='ws'),label:tr('tabList'),back:listHome,again:listHome});});
      reportHeight();
    };
    paint();
  }
  /* review lives inside today (one tab, «오늘의 추천·복습»): the review queue, saved-for-later and one's reports below today's set */
  async function reviewHome(){await todayHome();setTimeout(()=>{const b=$('reviewBlock');if(b){b.scrollIntoView({block:'start'});reportHeight();}},60);}
  function reviewBlock(){
    const due=dueNow(),all=Object.entries(saved.review),later=Object.entries(saved.later).sort((a,b)=>b[1].at-a[1].at);
    const upcoming=all.filter(([,r])=>r.due>today()).sort((a,b)=>a[1].due<b[1].due?-1:1)[0];
    return `<div id="reviewBlock"><section class="session reviewcard"><h2>${tr('tabReview')}</h2><p class="src">${tr('reviewIntro')}</p>
        <div class="stats rstats"><span class="stat"><b>${due.length}</b>${tr('dueToday')}</span><span class="stat"><b>${all.length}</b>${tr('inQueue')}</span>${upcoming?`<span class="stat"><b>${esc(upcoming[1].due.slice(5))}</b>${tr('nextDue')}</span>`:''}</div>
        ${due.length?`<ol class="todaylist">${due.slice(0,20).map(id=>{const r=saved.review[id];return `<li><span class="tag review">${H.REVIEW_DAYS[r.box]}d</span> ${esc(r.t||entryName(r))} <small>${esc(r.t?entryName(r):'')}</small></li>`;}).join('')}</ol>`:`<p>${tr('noDue')}</p>`}
        <div class="actions"><button type="button" class="primary" id="goReview"${due.length?'':' disabled'}>${tr('startReview')}${due.length?` (${Math.min(20,due.length)})`:''}</button></div></section>
      <section class="area laterlist"><h2>${tr('laterTitle')}</h2>${later.length?`<ul class="plainlist">${later.map(([id,e])=>`<li><span class="name">${esc(e.t||id)}<small>${esc(entryName(e))}</small></span><button type="button" class="mini" data-unlater="${esc(id)}">${tr('removeLater')}</button></li>`).join('')}</ul>
        <div class="actions"><button type="button" class="primary" id="goLater">${tr('startLater')} (${Math.min(20,later.length)})</button></div>`:`<p class="src">${tr('noLater')}</p>`}</section>
      <details class="area laterlist"><summary>${tr('apMine')} · ${tr('myReports')}</summary><h3>${tr('apMine')}</h3><div id="myAppeals"><p class="src">${tr('loading')}</p></div><h3>${tr('myReports')}</h3><div id="myReports"><p class="src">${tr('loading')}</p></div></details></div>`;
  }
  async function wireReview(again){
    await loadContests().catch(()=>{});
    const due=dueNow(),later=Object.entries(saved.later).sort((a,b)=>b[1].at-a[1].at);
    $('goReview').onclick=async()=>{$('app').innerHTML=`<p>${tr('loading')}</p>`;const items=await resolveItems(due.slice(0,20));runSet({items,label:tr('tabReview'),back:again,again});};
    if($('goLater'))$('goLater').onclick=async()=>{$('app').innerHTML=`<p>${tr('loading')}</p>`;const items=await resolveItems(later.slice(0,20).map(([id])=>id));runSet({items,label:tr('laterTitle'),back:again,again});};
    $('app').querySelectorAll('[data-unlater]').forEach(b=>b.onclick=()=>{delete saved.later[b.dataset.unlater];save();again();});
    flushReports().catch(()=>{}).then(myReportsHtml).then(h=>{if($('myReports')){$('myReports').innerHTML=h;reportHeight();}});
    myAppealsHtml().then(h=>{if($('myAppeals')){$('myAppeals').innerHTML=h;save();reportHeight();}});
  }
  /* ── progress backup: export the saved state as a file, import one (checked, then merged item by item), reset ── */
  function settingsHtml(){return `<details class="area settings" id="settings"><summary>${tr('settings')}</summary><p class="src">${tr('settingsNote')}</p>
    <div class="actions start"><button type="button" id="exportP">${tr('exportP')}</button><button type="button" id="importP">${tr('importP')}</button><input type="file" id="importFile" accept="application/json,.json" hidden><button type="button" class="danger" id="resetP">${tr('resetP')}</button></div><p class="src" id="setMsg" role="status"></p></details>`;}
  function wireSettings(again){
    const msg=t=>{$('setMsg').textContent=t;reportHeight();};
    $('settings').ontoggle=reportHeight;
    $('exportP').onclick=()=>{
      const blob=new Blob([JSON.stringify(H.exportOf(saved),null,1)],{type:'application/json'}),a=document.createElement('a');
      a.href=URL.createObjectURL(blob);a.download=`haslalab-practice-${today()}.json`;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);
    };
    $('importP').onclick=()=>$('importFile').click();
    $('importFile').onchange=async()=>{
      const file=$('importFile').files?.[0];if(!file)return;
      if(file.size>4e6){msg(tr('imp_not_backup'));return;}
      const v=H.validateBackup(await file.text());
      if(!v.ok){msg(tr('imp_'+v.error));return;}
      saved=fill(Object.assign(saved,H.mergeBackup(saved,v.state)));save();scheduleSync();paintStats();
      await again();if($('settings')){$('settings').open=true;msg(tr('importDone'));}
    };
    $('resetP').onclick=async()=>{
      if(!confirm(tr('resetConfirm')))return;
      saved=fill({});save();paintStats();await again();if($('settings')){$('settings').open=true;msg(tr('resetDone'));}
    };
  }
  /* ── the weekly league (community/src/league.js, drawn by league-view.js): the member's group this week with the
     promotion, demotion and (in Master) rebirth zones; guests see how it works and a sign-in button ── */
  async function leagueHome(){
    state.mode='league';state.session=null;paintTabs();paintStats();tellUnit('');
    const V=window.HL_LEAGUE_VIEW;if(!V){failed(leagueHome);return;}
    V.addStyle(document);
    if(!token()){$('app').innerHTML=V.guestHtml(state.lang);reportHeight();return;}
    $('app').innerHTML=`<p>${tr('loading')}</p>`;
    let data;try{data=await api('/api/league/me');}catch(e){if(state.mode==='league'){$('app').innerHTML=`<p>${tr('leagueFailed')}</p><button type="button" id="retry">${tr('retry')}</button>`;$('retry').onclick=leagueHome;reportHeight();}return;}
    if(state.mode!=='league'||state.session)return;
    if(data.today){state.today=data.today;state.todayAt=today();paintStats();}
    $('app').innerHTML=V.meHtml(data,state.lang,{rankingHref:'/#/ranking',settingsHref:SETTINGS_HREF,avatarSrc:k=>API+'/api/avatar/'+k});
    if(data.joined&&window.HL_SHARE)$('app').querySelector('.lg-acts')?.insertAdjacentHTML('beforeend',shareBtn('league',{tier:V.tierName(data.tier,state.lang),rank:data.rank||0,xp:Number(data.xp)||0,rebirths:data.rebirths||0,title:state.lang==='ko'?'이번 주 리그':'This week’s league',route:'#/ranking'}));
    reportHeight();
  }
  /* a member from before the sign-up questions, on the practice page opened on its own (inside the site, the page
     around this frame asks): the two fields once, "Later" asks again next visit */
  function learnerPrompt(){
    const lf=window.HL_LEARNER_FORM;if(!lf||embedded||!state.learnerMissing||$('lfPrompt'))return;
    try{if(sessionStorage.getItem('hlLearnerLater'))return;}catch(e){}
    lf.addStyle(document);
    const box=document.createElement('section');box.id='lfPrompt';box.className='lf-prompt';
    box.innerHTML=`<h2>${tr('lfAsk')}</h2><p>${tr('lfAskSub')}</p><form>${lf.fieldsHtml(state.lang,{})}<div class="lf-acts"><button type="submit" class="primary">${tr('lfSave')}</button><button type="button" data-later>${tr('lfLater')}</button><span class="lf-err" role="status"></span></div></form>`;
    $('app').before(box);
    const f=box.querySelector('form'),read=lf.wire(f,state.lang),err=box.querySelector('.lf-err');
    box.querySelector('[data-later]').onclick=()=>{try{sessionStorage.setItem('hlLearnerLater','1');}catch(e){}box.remove();reportHeight();};
    f.onsubmit=async e=>{e.preventDefault();const v=read();if(!v){err.textContent=tr('lfPick');return;}
      try{const r=await api('/api/me/learner','PUT',v);state.learner=r;state.learnerMissing=false;box.remove();paintStats();reportHeight();}catch(er){err.textContent=tr('lfFailed');}};
    reportHeight();
  }
  /* mock exams (mock-exam.js): timed papers of the tracks' items; they do not touch the rating */
  let mockView=null;
  function mockHome(){
    state.mode='mock';state.session=null;paintTabs();paintStats();tellUnit('');mockView?.stop();
    if(!window.HL_MOCK){failed(mockHome);return;}
    mockView=HL_MOCK.mount($('app'),{lang:state.lang,loadItems:trackItems,typeset,height:reportHeight,unitName,drafts:params.get('mock')==='draft',
      practise:(track,syl)=>{mockView?.stop();trackStart(track,syl);}});
  }
  const MODES={level:levelHome,start:startHome,play:playHome,today:todayHome,review:reviewHome,list:listHome,custom:customHome,tracks:tracksHome,exam:home,bank:bankHome,contest:contestHome,class:classHome,league:leagueHome,mock:mockHome};

  function applyTheme(){const t=params.get('theme'),dark=t==='dark'||(t!=='light'&&matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.dataset.theme=dark?'dark':'light';}
  function translate(){document.documentElement.lang=state.lang;document.querySelectorAll('[data-i18n]').forEach(el=>{el.textContent=tr(el.dataset.i18n);});$('note').textContent=tr('note');document.title=tr('title')+' · HaslaLab';}
  window.addEventListener('message',event=>{
    if(embedded&&event.origin===location.origin&&event.source===window.parent&&event.data?.type==='hl-practice-learner'){loadLearner().then(()=>paintStats());return;}
    if(!embedded||event.origin!==location.origin||event.source!==window.parent||event.data?.type!=='hl-practice-settings')return;
    if(['light','dark'].includes(event.data.theme))document.documentElement.dataset.theme=event.data.theme;
    if(LANGS.includes(event.data.lang)&&event.data.lang!==state.lang){state.lang=event.data.lang;translate();paintStats();paintTabs();if(!state.session)(MODES[state.mode]||todayHome)();}
  });
  addEventListener('keydown',e=>{
    const s=state.session;if(!s||s.mode==='bank'||/^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName||''))return;
    if(document.activeElement?.id==='ans')return;
    if(s.current?.kind==='contest')return;
    if(s.current?.kind==='track'){if(!s.answered&&!s.free&&s.current.type==='mc'&&/^[1-5a-eA-E]$/.test(e.key)){const i='abcde'.indexOf(e.key.toLowerCase());const n=i>=0?i:Number(e.key)-1;if(n<s.current.choices.length)trackAnswer(n);}else if(s.answered&&e.key==='Enter'&&document.activeElement?.id!=='next'){e.preventDefault();$('next')?.click();}return;}
    if(!s.answered&&!$('ansbox')&&/^[1-5]$/.test(e.key))answer(Number(e.key));
    else if(s.answered&&e.key==='Enter'&&document.activeElement?.id!=='next'){e.preventDefault();$('next')?.click();}
  });
  /* anything that changes the height: layout (ResizeObserver), figures and fonts that arrive late, opened <details> */
  if(embedded){
    if(typeof ResizeObserver==='function'){const ro=new ResizeObserver(reportHeight);ro.observe(document.documentElement);ro.observe(document.body);}
    addEventListener('load',reportHeight);
    document.addEventListener('load',e=>{if(e.target?.tagName==='IMG')reportHeight();},true);
    document.addEventListener('error',e=>{if(e.target?.tagName==='IMG')reportHeight();},true);
    document.addEventListener('toggle',reportHeight,true);
    try{document.fonts?.ready?.then(reportHeight);document.fonts?.addEventListener?.('loadingdone',reportHeight);}catch(e){}
  }
  document.documentElement.classList.toggle('embedded',embedded);
  applyTheme();translate();
  addEventListener('online',()=>flushReports().catch(()=>{}));
  /* a course's unit link (#/learn/courses): the set builder opens on that level's problems in that unit */
  function presetCustom(level,unit){
    if(!H.STUDY_LEVELS.some(L=>L.key===level))return;
    saved.customOpts={...(saved.customOpts||{}),source:'level:'+level,units:unit&&P.SUBTOPICS.has(unit)?[unit]:[],min:1,max:10,contest:'',yearMin:0,yearMax:0};
  }
  const boot=()=>{
    /* the phone opened from a hand-off QR: only the photo page */
    const ph=/^#ph=([A-HJ-NP-Z2-9]{8})$/.exec(location.hash);if(ph){phoneHome(ph[1]);return;}
    paintStats();pull();loadPlan();ensureMathLive();(state.learnerP=loadLearner()).then(()=>{paintStats();learnerPrompt();loadToday();});setTimeout(()=>flushReports().catch(()=>{}),4000);const unit=params.get('unit'),mode=params.get('mode'),item=params.get('item'),track=params.get('track');state.mode='exam';paintTabs();
    /* a problem's own link (the home cards, the search pages, 863 static problem pages): the problem comes first, with the
       stats, the tabs and the note out of the way until the learner leaves it (its back button or any tab) */
    if(item&&/^[a-z0-9]+-[A-Za-z0-9~._-]{1,60}$/.test(item)){document.documentElement.classList.add('focus-item');
      const unfocus=()=>{document.documentElement.classList.remove('focus-item');setTimeout(reportHeight,0);};
      document.addEventListener('click',e=>{if(e.target.closest('#app .back,#tabs [data-mode]'))unfocus();});
      /* an unknown or retired problem falls back to a home view, which needs its tabs */
      openItem(item).then(ok=>{if(!ok)unfocus();},unfocus);}
    else if(mode==='bank')bankHome();else if(mode==='contest')contestHome();else if(mode==='tracks'||track)track&&/^[a-z0-9]{2,8}$/.test(track)?trackStart(track,params.get('syl')||''):tracksHome();
    else if(mode==='play'){document.documentElement.classList.add('play');playHome();}
    else if(mode==='diag')diagStart();else if(mode==='start')startHome(!!saved.profile);else if(mode==='class')classHome();else if(mode==='league')leagueHome();else if(mode==='review')reviewHome();else if(mode==='list'&&params.get('open')){/* one problem from home: shown alone at the top, as a problem's own link is */document.documentElement.classList.add('focus-item');
      const unfocus=()=>{document.documentElement.classList.remove('focus-item');setTimeout(reportHeight,0);};
      document.addEventListener('click',e=>{if(e.target.closest('#app .back,#tabs [data-mode]'))unfocus();});
      allPaperItems().then(a=>{const it=a.find(i=>i.id===params.get('open'));if(it)paperShow(it);else{unfocus();listHome();}}).catch(()=>{unfocus();listHome();});}else if(mode==='list')listHome();else if(mode==='set')idSet(params.get('ids'));else if(mode==='custom'){presetCustom(params.get('level'),unit);customHome();}else if(unit&&P.SUBTOPICS.has(unit))start(unit);else if(mode==='exam')home();else todayHome();};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
})();
