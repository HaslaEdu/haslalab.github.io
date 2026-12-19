/* Shared presentation; community data and authentication use the existing API. */
const SITE_DESIGN_TEXT = {
  ko: {recent:"커뮤니티 최신 글",updates:"공지 · 업데이트",more:"더보기",title:"제목",board:"게시판",date:"작성일",empty:"등록된 글이 없습니다.",notice:"공지",update:"업데이트",retry:"다시 불러오기",failed:"최신 글을 불러오지 못했습니다.",all:"전체",close:"닫기",pinned:"상단 고정",pin:"공지 상단 고정",unpin:"상단 고정 해제",loading:"공지를 불러오는 중…",noticeFailed:"공지를 불러오지 못했습니다.",loadMore:"이전 공지 더 보기",openPost:"게시글 열기",openArchive:"관련 페이지 열기",hint:"항목을 선택하면 내용을 펼쳐 볼 수 있습니다."},
  en: {recent:"Latest community posts",updates:"Notices & updates",more:"More",title:"Title",board:"Board",date:"Date",empty:"No posts yet.",notice:"Notice",update:"Update",retry:"Retry",failed:"Could not load the latest posts.",all:"All",close:"Close",pinned:"Pinned",pin:"Pin notice",unpin:"Unpin notice",loading:"Loading notices…",noticeFailed:"Could not load notices.",loadMore:"Load older notices",openPost:"Open post",openArchive:"Open related page",hint:"Select an item to expand and read it."}
};

/* an update about a competition the English site does not show (index.html: EN_HIDDEN) is not listed there either */
const updateShown=item=>{ const k=(/^#\/([a-z0-9]+)/.exec(item.href||"")||[])[1]; return !k||typeof compShown!=="function"||compShown(k); };
/* Actual repository changes. Add new entries here when publishing archive updates. */
const SITE_UPDATES = [
  {date:"2026-11-17",ko:"IPhO 2025 실험 1·2도 문제지 사진과 같은 장비의 3D 실험대로",en:"IPhO 2025 Experiments 1 and 2 on a 3-D bench with the apparatus of the paper's photographs",body:{ko:"IPhO 2025 실험 1(지구 자기장)과 실험 2(모래 크레이터와 사구)를 3D 실험대로 다시 만들었습니다. 실험 1은 그림 1–3의 아두이노 보드(1602 LCD, 슬롯 i–vii), 앤티-헬름홀츠 코일, 초록 자기장 센서 자, 힘 센서, 멀티미터, 9 V 전지, 40 cm 자, 나무 받침의 스탠드와 각도판 f1a·f2a, 포드를 그대로 옮겼고 전지·센서·전선을 직접 꽂습니다. 실험 2는 그림 2·4·5의 플라스틱 상자, 그릇, 강철 공, 줄자, 스탠드, 1 m 레일, 나무 트랙, 강철 자를 다루며 크레이터 지름과 멈춘 거리를 자로 읽습니다.",en:"IPhO 2025 Experiment 1 (the Earth's magnetic field) and Experiment 2 (sand craters and dunes) are rebuilt on a 3-D bench. Experiment 1 has the Arduino board of Figs. 1–3 (1602 LCD, slots i–vii), the anti-Helmholtz coils, the green field-sensor ruler, the force sensor, the multimeter, the 9 V batteries, the 40 cm ruler and the stand on its wooden base with the angle disks f1a and f2a and the pod, all plugged and wired by hand. Experiment 2 has the plastic box, bowl, steel balls, tape, stand, 1 m rail, wooden track and steel ruler of Figs. 2, 4 and 5; crater diameters and stopping distances are read on the ruler."},href:"#/ipho/2025"},
  {date:"2026-11-17",ko:"IPhO 2024 실험 1·2: 문제지 사진과 같은 장비를 3D 실험대로",en:"IPhO 2024 Experiments 1 and 2: the apparatus of the paper's photographs on a 3-D bench",body:{ko:"IPhO 2024 실험 1(구리 막대의 열전도)과 실험 2(위상 계단에 의한 회절)를 다른 3D 시뮬레이션처럼 돌려 보고 확대하는 3D 실험대로 다시 만들었습니다. 실험 1은 그림 1·3·4·5·6의 금속 상자, 팬 4개, 구리 막대와 서미스터, 짧은 막대, 명판, AVA-T403 제어판(로커 스위치, NEXT·START/STOP·PREV·LAP 버튼, θb–R9 스위치, 화면 배치)을 그대로 옮겼고, 전원 플러그를 꽂아 켭니다. 실험 2는 그림 4의 회전 각도기와 기준 표시, 레이저·렌즈 높이 손잡이, 각도 조절 손잡이, 홀더 S1·S2, 스크린, 보호 종이가 붙은 액체 용기, 레이저 전류 제어 보드, 보조배터리와 케이블을 직접 꽂고 돌리며 다룹니다.",en:"IPhO 2024 Experiment 1 (heat conduction in a copper rod) and Experiment 2 (diffraction from phase steps) are rebuilt on a 3-D bench you turn and zoom like the other 3-D simulators. Experiment 1 has the metal box, the four fans, the copper rod with its thermistors, the short rod, the name plate and the AVA-T403 panel of Figs. 1, 3, 4, 5 and 6 (rocker switches, the NEXT, START/STOP, PREV and LAP keys, the θb–R9 switch, the monitor layout), switched on by plugging in its supply. Experiment 2 has the turning protractor and reference mark of Fig. 4, the laser and lens height knobs, the angle adjustment knob, holders S1 and S2, the screen, the container with its protective paper, the laser current board and the power bank, plugged in and turned by hand."},href:"#/ipho/2024"},
  {date:"2026-11-02",ko:"IPhO 2011 실험 2: 테이프를 원하는 곳에 붙이고, 붙인 방식에 따라 버티거나 떨어짐",en:"IPhO 2011 Experiment 2: tape it down where you like; how it is stuck decides whether it holds",body:{ko:"IPhO 2011 실험 2에서 테이프를 집은 뒤 받침판 위 원하는 곳을 클릭하면 그 자리에 한 줄씩 붙습니다(휠로 방향을 돌림). 붙인 테이프마다 판을 붙잡는 힘이 다릅니다. 판을 가로질러 양쪽 책상에 붙고 모서리에서 뒤쪽일수록 단단하고, 한쪽에만 붙었거나 모서리 가까이 붙은 테이프는 원통을 걸거나 세게 흔들면 떨어지며 받침판도 함께 넘어갑니다. 핀 뚜껑은 주변을 넓게 클릭해도 빠지고, 「새 장치」 버튼과 진자 기울기 표시는 없앴습니다.",en:"In IPhO 2011 Experiment 2 you pick up the tape and click on the base plate where each strip should go (the wheel turns it). Each strip holds as it is stuck: across the plate onto the table on both sides and well behind the edge it holds firm; stuck on one side only or near the edge it peels off when the cylinder hangs or swings hard, and the plate goes over with it. The pin cap comes off with a click anywhere near it, and the «New apparatus» button and the pendulum's angle read-out are gone."},href:"#/ipho/2011"},
  {date:"2026-11-02",ko:"IPhO 2011 실험 2: 진자에 공기 저항과 핀 마찰, 시뮬레이터 캐시 문제 해결",en:"IPhO 2011 Experiment 2: air drag and pin friction on the pendulum; simulators no longer served stale",body:{ko:"IPhO 2011 실험 2의 원통 진자가 APhO 2023 진자처럼 실제 손실만으로 감쇠합니다. 원통 길이 전체에 걸리는 공기 저항(레이놀즈 수에 따라 바뀌는 항력 계수, 진폭이 클수록 큼)과 가는 핀에 걸린 구멍의 마찰이 감쇠를 만들고, 무게중심에 가까운 구멍일수록 더 빨리 멈춥니다. 또 모든 시뮬레이터의 「브라우저에서 실행」 링크가 시뮬레이터 내용이 바뀔 때마다 새 주소를 쓰도록 해서, 고친 시뮬레이터가 브라우저 캐시 때문에 예전 모습으로 열리지 않습니다.",en:"The cylinder pendulum of IPhO 2011 Experiment 2 now dies down by real losses only, as the APhO 2023 pendulum does: air drag along the whole tube (a drag coefficient that follows the Reynolds number, larger at large amplitude) and the friction of the hole on the thin pin, so it stops sooner on the holes near the centre of mass. The «Run in browser» links of every simulator now change whenever the simulator does, so an updated simulator is never opened from a stale browser cache."},href:"#/ipho/2011"},
  {date:"2026-11-02",ko:"IPhO 2011 실험 2: 테이프·초시계 모델, 받침판 고정과 추락, 실 고리 무게중심",en:"IPhO 2011 Experiment 2: tape and stopwatch, a loose base plate falls, the thread-loop centre of mass",body:{ko:"IPhO 2011 실험 2(공이 든 원통) 가상 실험실을 고쳤습니다. 접착테이프는 종이 심에 감긴 투명 테이프 롤이 되었고, 받침판에 붙이면 두 줄이 판을 가로질러 모서리에서 살짝 떠서 책상까지 붙습니다. 초시계는 버튼과 액정이 있는 실제 디지털 초시계 모양입니다. 테이프로 고정하지 않은 받침판에 원통을 걸면(구멍이든 실 고리든) 받침판이 모서리 밖으로 넘어가 원통과 함께 아래로 떨어지고, 테이프로 붙인 받침판은 테이프를 클릭해 떼기 전에는 옮길 수 없습니다. 자·연필·지우개가 시점을 바꾸면 공중에 떠 보이던 문제를 고쳤습니다. 실 고리로 무게중심을 재는 과정도 다시 다듬었습니다. 핀에 건 실 고리가 보이고, 받친 원통을 좌우로 끌어 고리 속으로 밀다가 손을 떼면 기우는 쪽이 보입니다. 수평이 되는 곳을 연필로 표시해 자로 재면 됩니다.",en:"The virtual lab of IPhO 2011 Experiment 2 (a cylinder with a ball inside) is reworked. The adhesive tape is a roll of clear tape on a cardboard core, and taping the base plate lays two strips across it that tent off its edges down onto the table; the stopwatch is a real digital stopwatch with its buttons and LCD. A base plate that is not taped down tips over the edge and falls with the cylinder as soon as the cylinder hangs on its pin (by a hole or in the thread loop), and a taped plate cannot be moved until you click the tape to peel it off. The ruler, pencil and rubber no longer seem to float when you turn the view. Finding the centre of mass with the thread is back in full: the loop hangs visibly from the pin, you drag the held cylinder to push it through the loop, let go and see which end goes down, then mark the level point with the pencil and measure it with the ruler."},href:"#/ipho/2011"},
  {date:"2026-11-02",ko:"영어 화면 문제 카드에서 한국어 제목 제거",en:"English problem cards no longer show the Korean title",body:{ko:"영어 화면의 문제 선택 카드(IPhO·ISPhO·APhO 등 모든 대회)에서 영어 제목 아래에 한국어 제목이 함께 나오던 것을 없앴습니다. 영어 화면은 영어 제목만 보여 줍니다.",en:"The problem cards of the English site (IPhO, ISPhO, APhO and every other competition) showed the Korean title under the English one; they now show the English title only."},href:"#/ipho/2025"},
  {date:"2026-11-02",ko:"ISPhO 답안지 표·그래프 크기, 실험 답안지 PDF 바로 열기, 이론 카드 버튼 배치",en:"ISPhO answer-sheet tables and graphs resized, experiment sheets open as PDFs, theory card buttons laid out",body:{ko:"ISPhO 2023–2025 이론·실험 답안지의 그래프 칸을 IPhO 2025·ISPhO 2026 공식 답안지처럼 1.5배 높게(가로:세로 약 2:1, 나란한 두 그래프는 거의 정사각형) 키우고, 표는 열 수에 맞춰 폭을 넓히고 행 높이·글자를 키웠습니다. ISPhO 2024·2025·2026 실험 카드의 답안지·워킹시트 버튼은 채점 모드 페이지를 거치지 않고 PDF를 바로 엽니다(한국어 화면에서는 한국어판). 이론 문제 카드는 문제지·해설 / 답안지·워킹시트·파이썬 소스 / 큰 «브라우저에서 실행» 순서로 배치하고, T2·T3 버튼이 카드 아래로 밀려나지 않게 고쳤습니다.",en:"The graph boxes of the ISPhO 2023–2025 theory and experiment answer sheets are half as tall again, as on the official IPhO 2025 and ISPhO 2026 sheets (about 2:1, two side by side nearly square), and the tables are as wide as their columns need, with taller rows and larger type. The answer and working sheet buttons of the ISPhO 2024, 2025 and 2026 experiment cards open the PDF directly (the Korean one on the Korean site) instead of the grading page. The theory cards show the paper and the solution, then the answer sheet, the working sheet and the Python source, then a large «Run in browser», and the T2 and T3 buttons no longer drop to the foot of the card."},href:"#/ispho/2025"},
  {date:"2026-11-02",ko:"ISPhO 이론 문제 카드에서 채점 기준 버튼 제외",en:"ISPhO theory cards no longer offer the marking scheme",body:{ko:"ISPhO 이론 문제 카드에는 문제지·해설·답안지·워킹시트만 둡니다. 채점 기준은 저장소에만 두고, 실전 모드와 채점·첨삭에서 채점할 때만 채점기에 보냅니다.",en:"The ISPhO theory cards show the problem, the solution and the answer and working sheets. The marking scheme stays in the repository and goes only to the grader, in exam mode and in grading & feedback."},href:"#/ispho/2026"},
  {date:"2026-11-02",ko:"ISPhO 2025 이론 한국어 해설, 해설 머리를 2025 양식으로, 답안지 그래프에 모눈·축",en:"ISPhO 2025 theory solutions in Korean, solution heads as in 2025, graph paper on the answer sheets",body:{ko:"ISPhO 2025 이론 T1–T3 공식 해설을 한국어로 옮겼습니다(원문 그림·표 포함, 원문의 오기는 편집자 주로 표시). 2023·2026 해설은 2025 공식 해설과 같은 머리로 바꿨습니다: 위쪽에 PT Serif 기울임체 ISPhO·날짜와 가는 검은 선, 남색 밑줄 제목 «풀이»(영어판은 «Solution»), 12pt 본문. ISPhO 2023–2025 답안지의 그래프 칸에는 IPhO 2025 이론 답안지처럼 5 mm 모눈(5칸마다 진한 선)과 화살표가 있는 기본 축을 그렸습니다.",en:"The official solutions of ISPhO 2025 theory T1–T3 are now in Korean (with the original figures and tables; slips in the original are marked as editor's notes). The 2023 and 2026 solutions take the head of the official 2025 solutions: ISPhO and the date in PT Serif italic over a thin black rule, the navy underlined title «Solution» («풀이» in Korean) and a 12 pt body. The graph boxes of the ISPhO 2023–2025 answer sheets are graph paper as on the IPhO 2025 theory answer sheets: a 5 mm grid, every fifth line darker, with the two axes drawn in."},href:"#/ispho/2025"},
  {date:"2026-11-02",ko:"ISPhO 엑셀: 2025·2024 실험 표 파일, 가상 PC의 Excel, 엑셀·CSV 채점",en:"ISPhO Excel: the 2025/2024 experiment tables, Excel on the virtual PC, spreadsheets graded",body:{ko:"ISPhO 2025 실험(LED의 색)이 폴더마다 채우게 한 표(A2-ans.xlsx … F2-ans.xlsx)와 2024 실험의 Results 폴더(Report·Calibration 표), 2025 T1이 report 폴더에 요구한 B3·C2·C6 엑셀 파일을 문제지·공식 해설의 항목대로 만들어 문제 카드에서 내려받을 수 있게 했습니다(2024 T1은 주최측 프로그램이 그래프를 그려 엑셀이 필요 없습니다). 2025·2024 실험 시뮬레이터의 노트북에 Excel을 넣었습니다: 바탕 화면의 표를 열어 값을 넣고, 수식(SUM·AVERAGE·SLOPE·INTERCEPT·RSQ·LN·MAX·MATCH·INDEX 등)과 분산형·꺾은선형 차트(로그 축, 추세선 수식·R²)를 만들어 저장하며, 진짜 .xlsx로 내려받을 수도 있습니다. 실전 모드에서 시험이 끝나면 노트북에 저장한 표와 CSV가 답안과 함께 자동 제출되고, 실전·채점 첨삭의 답안 제출 화면에서 엑셀·CSV·텍스트 파일을 직접 첨부할 수도 있습니다. 첨부한 파일은 셀 값·수식·차트까지 읽어 답안지와 함께 채점합니다.",en:"The tables ISPhO 2025's experiment (LED colour) has filled folder by folder (A2-ans.xlsx … F2-ans.xlsx), the 2024 experiment's Results folder (report and calibration tables) and the B3, C2 and C6 Excel files 2025 T1 asks for in its report folder are made as the papers and official solutions describe them, to download from the problem cards (2024 T1 needs no Excel: the organisers' programs draw its graphs). The laptops of the 2025 and 2024 experiment simulators now have Excel: open the tables on the desktop, enter values, write formulas (SUM, AVERAGE, SLOPE, INTERCEPT, RSQ, LN, MAX, MATCH, INDEX …), make scatter and line charts (log axes, trendlines with their equation and R²), save them, or download a real .xlsx. In exam mode the tables and CSV files saved on the laptop are handed in with your pages when the exam ends, and on the submission screen of exam mode and of grading & feedback you can attach Excel, CSV and text files yourself. Attached files are read down to their cells, formulas and charts and graded with your answer sheets."},href:"#/ispho/2025"},
  {date:"2026-11-02",ko:"ISPhO 2023 영어 문제지와 2023·2026 해설을 2024–2026 양식으로",en:"ISPhO 2023 English papers and the 2023 and 2026 solutions in the 2024–2026 layout",body:{ko:"ISPhO 2023 이론 영어 문제지를 2024–2026 한국어 문제지와 같은 양식(Theory, ISPhO 로고, Q1-1, English (Official))으로 다시 조판했습니다. T1에서 두 번 나오던 «A2»는 답안지·공식 해설처럼 A3로 고쳤습니다(한국어판도 동일). 2023 해설은 영어·한국어 모두 2024·2025 해설 양식(문항 번호 뒤에 바로 풀이, 최종 답 상자, ISPhO·December, 2023 머리글)으로 새로 만들었고, 한국어 해설은 처음 추가됩니다. 2026 영어 해설도 같은 양식으로 바꿨습니다.",en:"The English ISPhO 2023 theory papers are retypeset in the layout of the 2024–2026 papers (Theory, the ISPhO logo, Q1-1, English (Official)); the second «A2» of T1 is numbered A3, as on the answer sheet and in the official solution (in Korean too). The 2023 solutions are set in the 2024/2025 solution layout (the task code, then its solution, boxed answers, an ISPhO · December, 2023 header) in English and, for the first time, in Korean, and the 2026 English solutions follow the same layout."},href:"#/ispho/2023"},
  {date:"2026-11-02",ko:"ISPhO 답안지 배점은 pt로, 한국어 문제지 머리글은 Theory/Experiment, 2023 답안지·워킹시트와 2026 한국어 해설 양식 통일",en:"ISPhO: points in pt on the Korean answer sheets, Theory/Experiment on the Korean papers, 2023 sheets and the 2026 Korean solutions in the common layout",body:{ko:"ISPhO 한국어 답안지의 문항 배점을 IPhO 2025 공식 한국어 답안지처럼 (0.2pt)로 표기합니다. ISPhO 2023–2026 한국어 문제지 왼쪽 위의 '이론'/'실험'은 Theory/Experiment로 바꿨습니다. 2023 답안지는 2024–2026과 같은 양식으로 다시 만들고 2023 워킹시트를 추가했습니다. 2026 한국어 해설은 2024·2025 해설처럼 문항을 다시 적지 않고 번호 뒤에 바로 풀이가 오는 양식으로 바꿨습니다.",en:"The Korean ISPhO answer sheets write a question's points as (0.2pt), as the official IPhO 2025 Korean sheets do. The Korean ISPhO 2023–2026 papers keep Theory/Experiment in English at the top left. The 2023 answer sheets are set in the 2024–2026 layout, with new 2023 working sheets, and the 2026 Korean solutions follow the 2024/2025 solutions: the task code, then its solution, without restating the question."},href:"#/ispho/2026"},
  {date:"2026-11-02",ko:"ISPhO 2023–2026 답안지·워킹시트, T1 시뮬레이터 문제는 이론으로",en:"ISPhO 2023–2026 answer and working sheets; the T1 simulator problems move to theory",body:{ko:"ISPhO 2024·2025 이론·실험 답안지를 2026 공식 답안지 양식으로, 2023 이론 답안지를 2023 문제지 양식으로 영어·한국어로 만들었습니다(문항과 배점은 공식 문제지·해설에서 확인, 2024 T2·T3는 배점 미공개). 2026 실험 답안지 한국어판을 추가하고, 2026 한국어 이론 답안지 왼쪽 위는 공식 번역본처럼 Theory로 두었습니다. 2024–2026 워킹시트는 답안지 머리글에 W 번호와 빈 큰 틀 하나로 만들었고, 모든 답안지·워킹시트 네 모서리에 스캔용 검은 사각형을 넣었습니다. ISPhO 2023–2025 T1(주최측 프로그램으로 푸는 이론 문제)은 실험 탭에서 이론 탭으로 옮겨 문제지 옆에서 시뮬레이터를 열고, 이론 시험과 함께 응시합니다.",en:"ISPhO 2024 and 2025 theory and experiment answer sheets in the official 2026 layout, and 2023 theory answer sheets in the 2023 papers' layout, in English and Korean (questions and points from the official papers and solutions; 2024 T2 and T3 published no points). The 2026 experiment answer sheet is in Korean too, and the Korean 2026 theory sheets keep Theory at the top left as official translations do. Working sheets for 2024–2026 carry the answer sheets' head with a W number and one large empty frame, and every answer and working sheet has the scan squares in its corners. ISPhO 2023–2025 T1 (theory problems solved on the organisers' program) move from the experiment track to theory: the simulator opens beside the paper and the problem is sat with the theory exam."},href:"#/ispho/2025"},
  {date:"2026-11-01",ko:"문제 카드에 답안지·워킹시트, IPhO 2017 한국어 해설의 표 넘침 수정, Shortlist 머리글 Theory-Backup",en:"Answer and working sheets on every problem card; IPhO 2017 Korean solutions kept inside their tables; shortlist heads read Theory-Backup",body:{ko:"실험·이론 문제 카드의 문제지·해설 옆에 답안지와 워킹시트를 두었습니다. 공식(또는 한국어) 파일이 있으면 그 파일을, 없으면 스캔 마커가 있는 HaslaLab 양식을 엽니다. IPhO 2017 이론 T1·T2와 실험 E1·E2 한국어 해설에서 표의 칸을 넘던 수식과 데이터 표를 칸 안으로 줄였고, T2의 좁은 배점 칸 숫자가 서로 겹치지 않게 했습니다. IPhO 2017·APhO 2018 shortlist 문서 머리글은 IPhO 2025처럼 Theory-Backup입니다. 영어 화면의 이론 문제 카드는 영어 문제지 하나(Problems)만 보여 줍니다.",en:"Experiment and theory problem cards now carry the answer and working sheets next to the problem and the solution: the official (or Korean) file where there is one, else HaslaLab's with the scan markers. In the Korean solutions of IPhO 2017 T1, T2, E1 and E2, equations and data tables that ran over their table columns are drawn inside them, and T2's narrow marks columns no longer overlap. The IPhO 2017 and APhO 2018 shortlist documents are headed Theory-Backup, as IPhO 2025's are. In English a theory card shows the English paper alone (Problems)."},href:"#/ipho/2017"},
  {date:"2026-11-01",ko:"실전·채점 목록에서 답안지·워킹시트를 바로 인쇄",en:"Answer and working sheets to print from every exam and grading row",body:{ko:"대회 연도의 실전 모드와 채점·첨삭 목록의 모든 시험(실험·이론·shortlist)에 «답안지·워킹시트» 버튼을 두었습니다. 시험을 시작하거나 이미 푼 답안을 채점받기 전에 그 시험의 공식(또는 한국어 번역) 답안지·워킹시트를, 없으면 HaslaLab 양식을 스캔 마커와 함께 인쇄할 수 있습니다.",en:"Every exam in a year's exam-mode and grading lists (experiments, theory, shortlist problems) now has an «Answer & working sheets» button: print that exam's official (or translated) answer and working sheets, or HaslaLab's where none were published, with the scan markers, before starting or before sending written answers for grading."},href:"#/ipho/2017/exam"},
  {date:"2026-11-01",ko:"Shortlist 문서를 IPhO 2017·APhO 2018 공식 양식 그대로, IPhO 2017 한국어 시험지 머리글은 Theory/Experiment",en:"Shortlist documents in the exact IPhO 2017 and APhO 2018 layouts; IPhO 2017 Korean papers headed Theory/Experiment",body:{ko:"IPhO 2017 T4와 APhO 2018 T4·T5 shortlist 시험지·답안지·해설지의 머리글·바닥글·로고·워터마크를 그해 공식 문서에서 잰 위치·크기·글꼴 그대로 다시 만들었고, 언어 표기는 공식 번역본처럼 Korean (Korea (Republic of))로, 하단 출처 문구는 없앴습니다. IPhO 2017 한국어 이론·실험 시험지, 답안지, 워킹시트 왼쪽 위의 '이론'/'실험'은 IPhO 2025 공식 번역본처럼 영어 'Theory'/'Experiment'로 두었습니다.",en:"The heads, feet, logos and watermark of the IPhO 2017 T4 and APhO 2018 T4/T5 shortlist papers, answer sheets and solutions now follow the official documents at their measured positions, sizes and fonts; the language reads Korean (Korea (Republic of)) as on the official translations and the source footer is gone. The IPhO 2017 Korean theory and experiment papers, answer sheets and working sheet keep 'Theory'/'Experiment' in English at the top left, as the official IPhO 2025 translations do."},href:"#/ipho/2017"},
  {date:"2026-11-01",ko:"이론 답안지·워킹시트를 IPhO 2025 공식 양식으로, 모든 답안지에 스캔 마커",en:"Theory answer and working sheets in the IPhO 2025 official layout, scan markers on every sheet",body:{ko:"공식 답안지가 없는 IPhO·APhO·EuPhO 이론 문제의 HaslaLab 답안지와 워킹시트를 IPhO 2025 공식(한국어·영어) 답안지·워킹시트 양식(«Theory», «A1-2»·«W» 표기, 문항 칸)으로 바꾸고, 시험지에서 문항 번호와 배점을 확인할 수 있는 28문제는 문항을 미리 인쇄합니다. 대회가 공개한 공식·한국어 답안지와 워킹시트도 «스캔 마커 넣어 열기»로 네 귀퉁이에 검은 사각형을 찍어 인쇄할 수 있습니다(귀퉁이에 인쇄된 내용이 있는 쪽은 그대로 둠).",en:"HaslaLab's answer and working sheets for IPhO, APhO and EuPhO theory problems without an official answer sheet now follow the IPhO 2025 official (Korean and English) sheets: «Theory», «A1-2» / «W» and boxed items; the 28 problems whose item labels and points can be read from the paper have them pre-printed. Official and Korean answer and working sheets can be printed with «Open with scan markers», which adds the black corner squares (pages with print in a corner are left as they are)."},href:"#/ipho/2025"},
  {date:"2026-11-01",ko:"IPhO 2017·APhO 2018 shortlist 문제 추가",en:"IPhO 2017 and APhO 2018 shortlist problems added",body:{ko:"IPhO 2017 T4(별의 반지름 측정)와 APhO 2018 T4(자기 분리)·T5(공기 쿠션) shortlist 문제를 그해 시험지·답안지·해설지 양식 그대로 영어·한국어로 만들어 추가했습니다(pho.rs 공개본을 번역). 본 시험과 따로 한 문제씩 응시하고 0.1토큰에 채점받을 수 있으며, 답안지에는 스캔용 검은 사각형이 네 귀퉁이에 있습니다.",en:"The shortlist problems IPhO 2017 T4 (measuring the radius of a star) and APhO 2018 T4 (magnetic separation) and T5 (air cushion) are added in English and Korean, laid out as that year's paper, answer sheet and solution (translated from pho.rs's published versions). Each is sat on its own and graded for 0.1 token; the answer sheets carry the black scan squares in their corners."},href:"#/ipho/2017"},
  {date:"2026-11-01",ko:"Shortlist(예비) 문제를 본 시험과 따로 0.1토큰에 채점",en:"Shortlist (backup) problems graded on their own for 0.1 token",body:{ko:"IPhO 2025 T4(강상관 페르미 기체)처럼 대회가 함께 공개한 예비 문제는 본 시험 세트에 섞이지 않고 한 문제씩 따로 응시·채점하며, 채점은 0.1토큰입니다. 공식 풀이가 공개되지 않은 IPhO 2025 T4는 HaslaLab이 풀이와 채점 기준을 작성해(비공식 표시) 채점할 수 있게 했습니다.",en:"Backup problems published with a competition, such as IPhO 2025 T4 (strongly correlated Fermi gases), are sat and graded one at a time, apart from the day's paper, for 0.1 token. IPhO 2025 T4 has no published solution, so HaslaLab wrote a worked solution and marking scheme (marked unofficial) for grading."},href:"#/ipho/2025"},
  {date:"2026-10-31",ko:"APhO 2000–2026 모든 연도의 메달 컷과 1위 점수",en:"APhO 2000–2026: medal thresholds and best scores for every edition",body:{ko:"순위표가 공개되지 않은 APhO 연도에도 금·은·동·장려 컷과 1위 점수를 비교합니다. 2000–2017년은 공식 회의록에서 읽어 위키백과 표와 모든 컷이 일치함을 확인했고, 1위 점수는 회의록을 우선했습니다(2015년 45.50점). 2018–2024년은 위키백과 표를 썼습니다. 금메달권이면 성적표에 1위 점수와 그 차이가 함께 나오고, 이론과 실험을 모두 채점했으면 합산 총점으로 메달을 바로 보여줍니다. 이론 최고점이 알려진 해에는 이론 기준 금메달권일 때 이론 1위 점수도 표시합니다.",en:"APhO editions without a public ranking now compare against the gold, silver, bronze and honourable-mention thresholds and the best score. 2000–2017 come from the official minutes, which agree with the Wikipedia table on every threshold, and the minutes take precedence for the best score (45.50 in 2015); 2018–2024 use the Wikipedia table. Within the gold range reports show the best score and the gap to it, and with both rounds graded the combined total's medal appears at once. Where the best theory score is known, it is shown too for the theory gold range."},href:"#/apho/2019"},
  {date:"2026-10-31",ko:"APhO·EuPhO도 이론·실험 따로 채점 시 라운드별 메달권과 전체 순위 표시",en:"APhO and EuPhO: round medal bands and full-field ranks for separately graded rounds",body:{ko:"EuPhO 2021·2022는 결과표가 메달을 행 색으로만 표시해 그 색 구간을 읽어 수상 인원을 셌고, 2025는 특별상만 적힌 3명을 총점 기준 규정에 따라 금메달로 세어 이론·실험 기준 메달권과 총점 메달 기준을 새로 보여줍니다. APhO 2025·2026과 IPhO 2018은 결과표에 장려상까지 모든 수상자가 있어 최저 수상 총점 이상이면 이론·실험·총점 순위를 전체 참가자 기준으로 확정합니다. EuPhO 2020도 끝의 0점 행을 빼면 전체 순위가 확정됩니다. 이미 받은 성적표에도 바로 반영됩니다.",en:"EuPhO 2021 and 2022 show awards only by row colour, so award counts are read from those bands; in 2025 the three rows carrying only a special prize are counted as gold by the total-threshold rule. These editions now show theory/experiment medal bands and total medal thresholds. APhO 2025/2026 and IPhO 2018 list every awardee down to honourable mention, so at or above the lowest awarded total the theory, experiment and total ranks are exact in the whole field; so are EuPhO 2020 ranks above its trailing zero rows. Existing reports update immediately."},href:"#/eupho/2025"},
  {date:"2026-10-31",ko:"IPhO 이론·실험 따로 채점해도 라운드별 메달권과 전체 순위 표시",en:"IPhO theory and experiment graded separately: round medal bands and full-field ranks",body:{ko:"이론·실험 점수가 공개된 IPhO 연도(2025·2024·2023·2022·2021·2018·2016·2015·2012)는 이론만, 또는 실험만 채점해도 그해 실제 금·은·동 인원을 해당 라운드 순위에 적용한 이론/실험 기준 메달권을 보여줍니다. 비공개 참가자는 모두 총점이 최저 수상점 미만이므로, 그 점수 이상이면 이론·실험 순위도 전체 참가자 기준으로 확정해 표시합니다(2025·2024·2023·2021·2016). 두 라운드를 모두 채점했으면 라운드별 카드와 합산 총점 카드가 함께 나옵니다. 이미 받은 성적표에도 바로 반영됩니다.",en:"For the IPhO editions with public theory and experiment scores (2025, 2024, 2023, 2022, 2021, 2018, 2016, 2015, 2012), a theory-only or experiment-only grade shows the round medal band, using that year's actual gold, silver and bronze counts on the round ranking. Every unpublished contestant totalled below the lowest award, so at or above that score the round rank is exact in the whole field (2025, 2024, 2023, 2021, 2016). With both rounds graded, each round keeps its own card beside the combined total. Existing reports update immediately."},href:"#/ipho/2025"},
  {date:"2026-10-31",ko:"IPhO 2011 실험 2 장비를 부품함에서 꺼내고 받침판 고정",en:"IPhO 2011 Experiment 2: apparatus from the parts box, the base plate taped down",body:{ko:"원통·받침판·테이프·실·초시계·자·연필·지우개가 모두 부품함에서 시작하며 끌어서 꺼냅니다. 받침판은 문제지 그림대로 끝면에 가는 핀이 꽂힌 두꺼운 투명판이고, 책상 모서리에 놓은 뒤 테이프로 붙이고 핀 뚜껑을 빼야 원통을 걸 수 있습니다. 원통을 책상 위에 눕혀 놓고 자를 옆에 대어 잴 수 있습니다.",en:"The cylinder, base plate, tape, thread, stopwatch, ruler, pencil and rubber all start in the parts box and are dragged out. The base plate is the thick clear plate with the thin pin in its end face, as drawn in the paper; put it at the table edge, tape it down and take the cap off the pin before hanging the cylinder. The cylinder can lie on the table, with the ruler laid beside it to measure."},href:"#/ipho/2011"},
  {date:"2026-10-31",ko:"IPhO 2011 실험 1·2 장비 디자인과 배선·부품함 조작 개선",en:"IPhO 2011 Experiments 1 and 2: equipment after the photographs, cables and the parts box",body:{ko:"실험 1의 장비를 문제지 사진대로 다시 만들었습니다. 나무결 밑판과 블랙박스, 바인딩 포스트·램프·토글 스위치가 달린 회색 발진기, 스냅이 끼워진 건전지, 나사 고리 단자, 벨크로 패드와 끝 블록, MASTECH MY64의 실제 다이얼(32단, ON/OFF 버튼)을 구현했습니다. 리드선 끝을 잡으면 커서를 정확히 따라오고, 케이블 길이만큼만 닿으며 장비를 통과하지 않고 위로 지나갑니다. 부품함의 축전기·건전지·자·연필·지우개는 끌어서 꺼내거나 클릭 후 놓을 곳을 클릭합니다.",en:"Experiment 1 is rebuilt after the photographs in the paper: wood-grain base and blackbox, the grey oscillator with its binding posts, lamp and toggle switch, the battery with its snap, the screw-eye terminals, the velcro pads and end block, and the real dial of the MASTECH MY64 (32 positions, ON/OFF button). A lead end you take follows the pointer exactly, reaches only as far as its cable and runs over the equipment, never through it. Capacitors, batteries, the ruler, pencil and rubber are dragged out of the parts box, or clicked and then put down with a click."},href:"#/ipho/2011"},
  {date:"2026-10-31",ko:"IPhO 2011 실험 2 역학 블랙박스 3D 실험대",en:"IPhO 2011 Experiment 2: the mechanical blackbox bench in 3D",body:{ko:"IPhO 2011 실험 2를 문제지 사진대로 3D 실험대로 다시 만들었습니다. 책상에 고정한 투명 받침판의 핀, 균형용 실 고리, 구멍이 줄지은 알루미늄 원통, 자·연필·지우개, 초시계를 그대로 다룹니다. 실 고리 균형과 미끄러짐, 핀에 건 진자, 초시계 반응 시간은 기존 시뮬레이터와 같고, 공식 풀이대로 풀면 무게중심 17.8 cm, z ≈ 25.3 cm, M/m ≈ 2.7, g ≈ 9.78 m/s²가 나옵니다.",en:"IPhO 2011 Experiment 2 is rebuilt as a 3D bench after the photograph in the paper: the pin on the clear base plate clamped to the table, the thread loop for balancing, the aluminium tube with its row of holes, the ruler, pencil and rubber, and the stopwatch. The balancing loop, slipping, the pendulum on the pin and the reaction time on the stopwatch are those of the previous simulator; solved as in the official solution it gives x_CM = 17.8 cm, z ≈ 25.3 cm, M/m ≈ 2.7 and g ≈ 9.78 m/s²."},href:"#/ipho/2011"},
  {date:"2026-10-31",ko:"IPhO 2011 실험 1 전기 블랙박스 3D 실험대",en:"IPhO 2011 Experiment 1: the electrical blackbox bench in 3D",body:{ko:"IPhO 2011 실험 1을 문제지 사진대로 3D 실험대로 다시 만들었습니다. 나무 밑판 위의 9 V 건전지와 이완 발진기, 블랙박스와 미닫이 위 극판, mm 눈금, MASTECH 멀티미터, 표 1의 축전기를 직접 연결하고 읽습니다. 블랙박스는 이빨이 줄지은 빗살 극판의 실제 겹침으로 계산하며, 공식 해설의 f–x 표와 같은 모양이 나오고 풀이하면 α ≈ 714 nF/s, C_s ≈ 18 pF, 마디당 19.9 pF(b = 60 mm), 분해능 0.016 mm가 나옵니다.",en:"IPhO 2011 Experiment 1 is rebuilt as a 3D bench after the photographs in the paper: the 9 V battery and relaxation oscillator on the wooden base, the blackbox with its sliding upper plate over a millimetre scale, the MASTECH multimeter and the capacitors of Table 1, all wired and read by hand. The blackbox is computed from the real overlap of two toothed combs and follows the shape of the official f–x table; solved, it gives α ≈ 714 nF/s, C_s ≈ 18 pF, 19.9 pF per node (b = 60 mm) and a 0.016 mm resolution."},href:"#/ipho/2011"},
  {date:"2026-10-31",ko:"APhO 2023 실험 2 실제 열변형 광학 모형과 초점 링",en:"APhO 2023 Experiment 2: a real thermal-bump optics model and a focusing ring",body:{ko:"스크린의 간섭무늬를 가열된 PMMA 표면의 열변형에서 반사된 빔의 회절로 직접 계산합니다. 바깥쪽 고리가 가장 밝고 고리 간격이 바깥으로 갈수록 넓어지며, 초점을 맞춘 판에서 항복 전력 363.6 mW, 화면 거리 49.2 cm일 때 바깥 지름 27.5 cm 등 공식 결과가 나옵니다. 레이저 앞의 초점 링을 돌릴 수 있고, 초점이 어긋나면 무늬가 작아지고 항복 전력이 올라갑니다.",en:"The fringes are now computed as the diffraction of the beam reflected from the thermal bump on the heated PMMA surface. The outermost ring is the brightest and the rings open out towards the edge. In focus the plate gives the official results, such as a 363.6 mW yield power and a 27.5 cm outer diameter on a screen 49.2 cm away. The focusing ring at the front of the laser can be turned; out of focus the pattern shrinks and the yield power rises."},href:"#/apho/2023"},
  {date:"2026-10-31",ko:"IPhO 2019 실험 1 부품함 광학 소자와 소등 시간",en:"IPhO 2019 Experiment 1: optics from the tray and the blackout schedule",body:{ko:"회절격자 12C와 프리즘 12D를 부품함에서 꺼내 홀더 12B에 끼워 씁니다. 상단 시점 탭을 없애고 원판·스크린·자를 클릭하면 확대 화면이 열리며, 우클릭으로 부품함에 되돌리고 더블클릭으로 시점을 처음으로 돌립니다. 연습 모드에서는 조명을 마음대로 켜고 끌 수 있고, 실전 모드에서는 실제 시험처럼 정해진 소등 시간에만 어두워집니다. 실험 공간은 앞면이 열린 검은 암실 상자로 바꿨습니다. APhO 2023 실험 2의 판마다 다른 오차도 줄여 공식 값에 더 가깝게 나옵니다.",en:"Grating 12C and prism 12D now come from the tray and fit into holder 12B. The view tabs are gone: click the disk, screen or ruler for a close-up, right-click to put an item back, and double-click to reset the view. Practice mode has a free light switch; exam mode darkens the hall only during the real blackout. The bench sits in a black chamber open at the front. APhO 2023 Experiment 2 plates now vary less, so results sit closer to the official values."},href:"#/ipho/2019"},
  {date:"2026-10-31",ko:"APhO 2023 실험 1·2 배선 보드와 공유 컨트롤 박스",en:"APhO 2023 Experiments 1 and 2: wiring board and a shared control box",body:{ko:"컨트롤 박스의 옆면을 펼친 배선 보드에서 실제 플러그를 끌어 꽂을 수 있습니다. 오실로스코프에 전원 코드를 추가했고, 공을 끌어 전자석에 붙이거나 상자 스위치로 놓을 수 있습니다. 실전 모드에서는 두 실험이 컨트롤 박스 하나를 옮겨 가며 씁니다.",en:"Plugs are dragged into the control box on a board that opens its walls out flat. The oscilloscope has a mains cord, the ball can be dragged onto the magnet and released with the box switch, and in exam mode both experiments share one control box."},href:"#/apho/2023"},
  {date:"2026-10-31",ko:"IPhO 2019 실험 1 광학 측정 3D 실험실",en:"IPhO 2019 Experiment 1 optics lab in 3D",body:{ko:"IPhO 2019 실험 1을 다른 실험 시뮬레이터와 같은 3D 실험대로 다시 만들었습니다. 레이저 슬라이더, 각도기 원판, 회전 홀더, 회절격자·프리즘을 문제지 사진대로 만들었고, 광학 계산은 원본 시뮬레이터와 같습니다.",en:"IPhO 2019 Experiment 1 now runs on the same 3D bench as the other simulators. The laser slider, protractor disk, rotating holder, grating and prism follow the photographs in the problem paper, and the optics match the original simulator."},href:"#/ipho/2019"},
  {date:"2026-10-31",ko:"공지·업데이트 편지함과 공지 상단 고정",en:"Notice mailbox and pinned announcements",body:{ko:"홈의 공지·업데이트 ‘더보기’에서 전체 목록을 펼쳐 읽을 수 있습니다. 관리자는 공지 작성 버튼으로 새 공지를 등록하고 상단에 고정할 수 있습니다. 고정 공지는 홈 요약과 전체 목록에 먼저 표시됩니다.",en:"Open More in the home notice panel to read all announcements and updates without leaving the page. Admins can write and pin notices. Pinned notices appear first in the summary and full list."},href:"#/"},
  {date:"2026-10-31",ko:"랭킹 프로필 표시와 모바일 목록 개선",en:"Leaderboard profiles and mobile layout improved",body:{ko:"랭킹에서 프로필 사진과 닉네임을 더 읽기 쉽게 정리하고, 화면이 좁아도 사용자와 점수를 확인할 수 있게 개선했습니다.",en:"Leaderboard profile pictures and nicknames are easier to read, with user identities and scores kept visible on smaller screens."},href:"#/rank"},
  {date:"2026-10-31",ko:"AI 채점 0.3토큰 · 이론·실험 세트 0.5토큰",en:"AI grading: 0.3 tokens, theory + experiment set: 0.5",body:{ko:"AI 채점 비용을 단일 채점 0.3토큰, 이론·실험 세트 채점 0.5토큰으로 조정했습니다. 채점을 시작하기 전에 표시되는 비용을 확인할 수 있습니다.",en:"AI grading now costs 0.3 tokens for a single grading and 0.5 tokens for a theory + experiment set. The cost is shown before starting."},href:"#/lab"},
  {date:"2026-10-30",ko:"PLANCKS 국제 결선 2014~2026 기출 추가",en:"PLANCKS international finals 2014–2026 added",body:{ko:"PLANCKS 국제 결선의 2014~2026년 문제 자료를 연도별 기출에서 확인할 수 있습니다.",en:"Problem papers from the 2014–2026 PLANCKS international finals are available in the archive by year."},href:"#/plancks"},
  {date:"2026-10-30",ko:"Eötvös 기출·보고서 45개 연도로 확대",en:"Eötvös archive expanded to 45 years",body:{ko:"확인된 45개 연도의 문제와 보고서를 추가했습니다. 해설이 함께 있는 보고서와 일부 문제만 수록한 자료는 자료 설명에 구분해 표시합니다.",en:"Verified papers and reports now cover 45 years. Reports containing solutions and sources with only part of a year's problems are labelled in the archive."},href:"#/eotvos"},
  {date:"2026-10-30",ko:"중학생생물챌린지 공식 예시문항 추가",en:"Official MSKBO sample questions added",body:{ko:"중학생생물챌린지 대회 안내에서 공식 예시문항과 출처를 확인할 수 있습니다.",en:"The MSKBO page now links to official sample questions and their source."},href:"#/mskbo"},
  {date:"2026-10-30",ko:"AMC 8·10·12 문제·해설 130회차 추가",en:"130 AMC 8, 10 and 12 papers with solutions added",body:{ko:"AMC 8·10·12의 총 130회차 문제와 해설을 대회·연도별로 찾아볼 수 있습니다.",en:"Browse 130 AMC 8, 10 and 12 papers and their solutions by contest and year."},href:"#/amc"},
  {date:"2026-10-30",ko:"IZhO 2024 한국어 풀이 수식 보완",en:"Full equations restored in IZhO 2024 Korean solutions",body:{ko:"IZhO 2024 한국어 풀이에 누락되었던 수식을 보완했습니다. 해당 연도의 한국어 해설에서 확인할 수 있습니다.",en:"Missing equations in the IZhO 2024 Korean solutions have been restored. Open the year's Korean solution files to read the corrected version."},href:"#/izho/2024"},
  {date:"2026-10-30",ko:"RuPhO 단계 선택 화면 통합",en:"RuPhO stage selection unified",body:{ko:"RuPhO 대회 화면에서 연도와 단계를 함께 선택하고 해당 자료로 이동할 수 있게 정리했습니다.",en:"RuPhO year and stage selection are now available together on the competition page."},href:"#/rupho"},
  {date:"2026-10-30",ko:"CPhO 2006 한국어 · 영어 자료 추가",en:"CPhO 2006 papers added in Korean and English",body:{ko:"CPhO 2006년 자료에 한국어와 영어 버전을 추가했습니다. 연도별 자료의 언어 선택에서 열 수 있습니다.",en:"Korean and English versions of the CPhO 2006 papers are available through the year's paper language options."},href:"#/cpho/2006"},
  {date:"2026-10-30",ko:"커뮤니티 글쓴이 프로필 · 글과 댓글 조회",en:"Public community profiles and activity history",body:{ko:"커뮤니티의 글쓴이 이름을 선택하면 공개 프로필과 작성한 글·댓글을 모아 볼 수 있습니다.",en:"Select an author's name in the community to view their public profile, posts and comments."},href:"#/community"}
];

function paintSiteTheme(){
  const dark=document.documentElement.dataset.theme==="dark",button=document.getElementById("siteTheme");
  /* the footer's switch: its words name the dark theme and aria-pressed says whether it is on */
  if(button){button.removeAttribute("aria-label");button.removeAttribute("title");button.setAttribute("aria-pressed",String(dark));
    button.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5z"/></svg><span>'+(lang==="ko"?"다크 모드":"Dark mode")+'</span>';}
  document.querySelector('meta[name="theme-color"]').content=dark?"#111017":"#2E3945";
  const icon=document.getElementById("siteFavicon"),href="favicon-"+(dark?"dark":"light")+".svg?v=20261112-logo";
  if(icon&&icon.getAttribute("href")!==href)icon.setAttribute("href",href);
  [[".mark img,.cmrail .srv img","haslalab"],[".about img.wm","haslaedu"]].forEach(([selector,brand])=>{
    const src="logo/brand/"+brand+"-"+(dark?"dark":"light")+".svg?v=20261112-logo";
    document.querySelectorAll(selector).forEach(img=>{if(img.getAttribute("src")!==src)img.setAttribute("src",src);});
  });
  document.querySelectorAll("img[data-logo-key]").forEach(img=>{
    const src=logoSource(img.dataset.logoKey)+"?v="+LOGO_V;
    img.dataset.logoVariant=src.match(/\/(dark|light)\//)?.[1]||"original";
    if(img.getAttribute("src")!==src)img.setAttribute("src",src);
  });
}

function applySiteAppearance(value){
  if(!value||typeof value!=="object"||Array.isArray(value)||value.version!==1||
    !["system","light","dark"].includes(value.preference)||!["light","dark"].includes(value.theme)||
    value.preference!=="system"&&value.preference!==value.theme)return false;
  document.documentElement.dataset.themePreference=value.preference;document.documentElement.dataset.theme=value.theme;
  try{localStorage.setItem("hlTheme",value.theme);localStorage.setItem("hlThemePreference",value.preference);}catch(e){}
  try{const url=new URL(location.href);if(url.searchParams.has("theme")){url.searchParams.set("theme",value.preference);history.replaceState(history.state,"",url);}}catch(e){}
  paintSiteTheme();return true;
}
function initSiteDesign(){
  const themeButton=document.getElementById("siteTheme");if(themeButton)themeButton.onclick=()=>{
    const theme=document.documentElement.dataset.theme==="dark"?"light":"dark";
    applySiteAppearance({version:1,preference:theme,theme});
  };
  addEventListener("haslaedu:appearance",event=>applySiteAppearance(event.detail));
  if(typeof matchMedia==="function"){
    const media=matchMedia("(prefers-color-scheme: dark)"),changed=event=>{
      if(document.documentElement.dataset.themePreference==="system")applySiteAppearance({version:1,preference:"system",theme:event.matches?"dark":"light"});
    };
    if(typeof media.addEventListener==="function")media.addEventListener("change",changed);
    else if(typeof media.addListener==="function")media.addListener(changed);
  }
}

const HOME_STUDIO_TEXT = {
  ko: {
    title:"문제 제작소",intro:"사진 한 장이나 원하는 주제로 시작해 보세요.",open:"제작소 열기",login:"AI 제작·디지털화는 로그인 후 이용하며 일일 한도가 적용됩니다. 문제 검색은 바로 이용할 수 있어요.",
    export:"결과를 확인한 뒤 Markdown · JSON · 그림 파일로 저장하거나 PDF로 인쇄하세요.",
    features:[
      {mode:"generate",title:"문제 제작",description:"원하는 주제를 적거나 원본 사진을 올려, 난이도와 문제 수를 선택해 새 문제를 만드세요.",detail:"사진 없이도 가능 · 1~3문제",action:"문제 만들기"},
      {mode:"digitize",title:"문제 디지털화",description:"문제 사진의 글과 수식을 옮기고 그림을 함께 정리하세요. 원본과 결과를 나란히 확인할 수 있어요.",detail:"원본 사진 필요 · 글·수식·그림",action:"사진으로 시작하기"},
      {mode:"search",title:"문제 검색",description:"아카이브에서 글과 수식으로 문제를 찾고, 한국어·영어 본문을 확인해 보세요.",detail:"분야별 검색 · 한국어와 영어",action:"문제 검색하기"}
    ]
  },
  en: {
    title:"Problem Studio",intro:"Start with an image or a topic you want to explore.",open:"Open Studio",login:"AI creation and digitization require sign-in and have daily limits. Problem search is available immediately.",
    export:"Review your result, then save Markdown, JSON or figure files, or print to PDF.",
    features:[
      {mode:"generate",title:"Create a problem",description:"Describe a topic or upload a source image, then choose the difficulty and number of new problems.",detail:"An image is optional · 1–3 problems",action:"Create a problem"},
      {mode:"digitize",title:"Digitize a problem",description:"Turn a problem photo into text and equations with its figures. Compare the source and result side by side.",detail:"Source image required · Text, math & figures",action:"Start with a photo"},
      {mode:"search",title:"Search problems",description:"Find problems by text or equation in the archive and read their Korean or English statements.",detail:"Subject filters · Korean and English",action:"Search problems"}
    ]
  }
};
function viewHomeStudio(){
  const T=HOME_STUDIO_TEXT[lang],icons=[
    '<path d="M7 4h12v16H7zM10 9h6M10 12h4M23 9v8M19 13h8"/>',
    '<path d="M5 5h9M5 5v6M27 5h-9M27 5v6M5 23h9M5 23v-6M27 23h-9M27 23v-6M10 11h12M10 15h9M10 19h7"/>',
    '<circle cx="14" cy="14" r="8"/><path d="m20 20 7 7M10 12h8M10 16h5"/>'
  ];
  return `<section class="hl-home-studio" aria-labelledby="homeStudioTitle">
    <div class="hl-studio-heading"><div><p class="hl-studio-kicker">HASLALAB / STUDIO</p><h2 id="homeStudioTitle">${T.title}</h2><p>${T.intro}</p></div><a class="hl-studio-open" href="#/learn/physics/studio">${T.open} →</a></div>
    <div class="hl-studio-features">${T.features.map((feature,index)=>`<a class="hl-studio-feature" href="${feature.mode==='search'?'#/learn/physics/search':'#/learn/physics/studio?mode='+feature.mode}">
      <div class="hl-studio-feature-top"><span class="hl-studio-number">0${index+1}</span><svg viewBox="0 0 32 32" width="32" height="32" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${icons[index]}</svg></div>
      <h3>${feature.title}</h3><p>${feature.description}</p><span class="hl-studio-detail">${feature.detail}</span><span class="hl-studio-action">${feature.action}<span aria-hidden="true">↗</span></span>
    </a>`).join("")}</div>
    <div class="hl-studio-foot"><p class="hl-studio-login">${T.login}</p><p>${T.export}</p></div>
  </section>`;
}

/* The home page (viewHome) and the Learn page are in index.html; the former HaslaLab home is the Olympiad home. */

/* The Olympiad home (#/olympiad): the experiment hero, then four small cards about olympiads only. Upcoming contests
   (data/schedule.json through guides.js), this month's problems and HPhO's next round (the server's /monthly and
   /hpho, as #/monthly and hpho.js read them; links only when it cannot be reached), the archive's latest additions
   (SITE_UPDATES entries that add papers) and this week's set: five competition problems picked from the learner's own
   practice record (weekly-set.js, mountWeeklySet). */
const OLY_TEXT={
  ko:{upcoming:"다가오는 대회",schedule:"전체 일정",live:"오늘의 상황",monthly:"월별문제",hpho:"HPhO",recent:"최근 추가된 기출",archive:"업데이트 전체",
    loading:"불러오는 중…",noEvents:"정해진 날짜가 있는 대회가 아직 없습니다.",failed:"일정을 불러오지 못했습니다.",today:"진행 중",days:n=>`${n}일 남음`,usual:m=>`예년 기준 ${m}월`,usualBadge:"날짜 미정",
    deadline:"마감",closed:"이번 달 마감",none:"이번 달 문제 준비 중",open:"보기",hphoNone:"다음 대회 일정 준비 중",
    hphoState:{open:"접수 중",closed:"접수 마감",soon:"접수 예정",rehearsal:"점검 중",finished:"종료"},regClose:"접수 마감",exam:"시험",cardMonthly:"이번 달 월별문제 · HPhO",
    week:{title:"이번 주 추천 세트",open:"문제 풀기",go:"세트 풀기",again:"새 세트",doneAll:"이번 주 세트를 다 풀었습니다.",failed:"추천 세트를 불러오지 못했습니다.",
      weak:u=>`약한 단원: ${u}`,missed:"최근 틀림",fresh:u=>`아직 안 푼 단원: ${u}`,level:"내 수준",stretch:"한 단계 위 도전",starter:"기본 단원",
      line:(t,acc,n)=>`목표 난이도 ${t}단계${acc==null?"":` · 최근 ${n}문제 정답률 ${acc}%`}`,starterLine:"풀수록 내 약점에 맞춰집니다.",diag:"레벨 찾기",
      right:"맞힘",wrong:"틀림",todo:"아직",step:s=>`${s}단계`}},
  en:{upcoming:"Upcoming",schedule:"Full calendar",live:"Now",monthly:"Monthly problems",hpho:"HPhO",recent:"Recently added papers",archive:"All updates",
    loading:"Loading…",noEvents:"No contest with a set date yet.",failed:"Could not load the calendar.",today:"On now",days:n=>n===1?"1 day left":`${n} days left`,usual:m=>`Usually ${new Date(Date.UTC(2000,m-1,1)).toLocaleDateString("en",{month:"long",timeZone:"UTC"})}`,usualBadge:"Date TBA",
    deadline:"Deadline",closed:"This month is closed",none:"This month's problems are coming",open:"Open",hphoNone:"Next round to be announced",
    hphoState:{open:"Registration open",closed:"Registration closed",soon:"Registration soon",rehearsal:"Test round",finished:"Finished"},regClose:"closes",exam:"exam",cardMonthly:"Monthly problems · HPhO",
    week:{title:"This week's set",open:"Practice",go:"Start the set",again:"New set",doneAll:"You finished this week's set.",failed:"Could not load this week's set.",
      weak:u=>`Weak unit: ${u}`,missed:"Missed recently",fresh:u=>`Not tried yet: ${u}`,level:"At your level",stretch:"One step up",starter:"Core unit",
      line:(t,acc,n)=>`Target step ${t}${acc==null?"":` · ${acc}% right in your last ${n}`}`,starterLine:"The more you solve, the more it fits your weak spots.",diag:"Find my level",
      right:"right",wrong:"missed",todo:"not yet",step:s=>`step ${s}`}}
};
/* recently added papers: the newest SITE_UPDATES entries whose title says papers were added, newest first */
const olyRecent=(n=4)=>SITE_UPDATES.filter(updateShown).filter(u=>/^#\/[a-z0-9]/.test(u.href||"")&&(/추가/.test(u.ko)||/\badded\b/i.test(u.en))).slice(0,n);
const olyCard=(id,title,href,label,body)=>`<section class="oly-card" aria-labelledby="${id}H"><div class="oly-head"><h2 id="${id}H">${title}</h2>${href?`<a href="${href}">${label} →</a>`:`<button type="button" class="oly-more" aria-haspopup="dialog" onclick="openSiteMailbox(this)">${label} →</button>`}</div><div id="${id}" class="oly-body">${body}</div></section>`;
const olyShortDate=(iso,ko)=>{const [,m,d]=iso.split("-").map(Number);return ko?`${m}월 ${d}일`:new Date(Date.UTC(2000,m-1,d)).toLocaleDateString("en",{month:"short",day:"numeric",timeZone:"UTC"});};
function viewOlympiadHome(){
  const O=OLY_TEXT[lang],ko=lang==="ko",original=document.createElement("div");
  original.innerHTML=viewOriginalHome();
  const experiment=original.querySelector("figure.screen").outerHTML;
  const homeText=original.querySelector(".hero > div").innerHTML;
  const recent=olyRecent().map(u=>`<li><a href="${esc(u.href)}"><span>${esc(u[lang]||u.en)}</span><time datetime="${u.date}">${olyShortDate(u.date,ko)}</time></a></li>`).join("");
  const wait=`<p class="oly-note">${O.loading}</p>`;
  return `<div class="shell hl-home oly-home">
    <section class="hl-home-cover">${experiment}<div class="hl-cover-info">${homeText}</div></section>
    <div class="oly-cards">
      ${olyCard("olyUpcoming",O.upcoming,"#/olympiad/schedule",O.schedule,wait)}
      ${olyCard("olyNow",O.cardMonthly,"#/monthly",O.open,`<ul class="oly-list"><li><a href="#/monthly"><span>${O.monthly}</span></a></li><li><a href="#/hpho"><span>${O.hpho}</span></a></li></ul>`)}
      ${olyCard("olyRecent",O.recent,"",O.archive,recent?`<ul class="oly-list">${recent}</ul>`:"")}
      ${olyCard("olyWeekly",O.week.title,"#/learn/practice",O.week.open,wait)}
    </div>
  </div>${adFitBanner("home")}`;
}
/* this week's set (weekly-set.js): this browser's practice record (practice.js keeps it in localStorage hlPractice)
   joined with the account's (/api/practice/state and /recent), then five problems with the reason for each, the
   answers given since the set was made, one button that opens practice with exactly these problems, and a new set
   once all five are done. The set itself stays on this device (hlWeeklySet) for the week. */
const olyStore={get:k=>{try{return JSON.parse(localStorage.getItem(k)||"null");}catch(e){return null;}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}}};
let olyPoolP=null;
/* a guest's set is seeded by a random id kept on this device, a member's by the account */
function olyWeekId(){
  let id="";
  try{id=localStorage.getItem("hlWeeklyId")||"";if(!/^[a-z0-9]{8,32}$/.test(id)){id=Math.random().toString(36).slice(2,12)+Date.now().toString(36);localStorage.setItem("hlWeeklyId",id);}}catch(e){id="guest";}
  return id;
}
function mountWeeklySet(country){
  const box=document.getElementById("olyWeekly");if(!box)return;
  const W=window.HL_WEEKLY_SET,current=lang,T=OLY_TEXT[current].week,alive=()=>box.isConnected!==false&&lang===current;
  const plain=`<ul class="oly-list"><li><a href="#/learn/practice"><span>${T.open}</span></a></li></ul>`;
  if(!W||typeof fetch!=="function"){box.innerHTML=plain;return;}
  const signed=typeof cmTok==="function"&&!!cmTok()&&typeof cmApi==="function";
  const server=signed?Promise.all([cmApi("GET","/practice/state").catch(()=>null),cmApi("GET","/practice/recent").catch(()=>null),
    typeof cmLoadMe==="function"?cmLoadMe().catch(()=>null):null,typeof cmLearner==="function"?Promise.resolve().then(()=>cmLearner()).catch(()=>null):null]):Promise.resolve([]);
  const poolP=olyPoolP||(olyPoolP=fetch(W.POOL_URL).then(r=>{if(!r.ok)throw Error("pool");return r.json();}).catch(e=>{olyPoolP=null;throw e;}));
  Promise.all([poolP,server]).then(([pool,[st,rec,me,learner]])=>{
    if(!alive())return;
    const inp=W.inputsFrom({local:olyStore.get("hlPractice"),serverState:st?.state,serverSkills:st?.skills,serverAttempts:rec?.attempts,reports:olyStore.get("hlPracticeReports")});
    const ctx={...inp,pool:pool.items,country:String(learner?.country||country||"").toLowerCase(),user:me?.id?"u"+me.id:olyWeekId(),now:Date.now()};
    const P=window.HL_LEARN_PATH,names=pool.names||{};
    const unitName=u=>{const x=P?.SUBTOPICS?.get?.(u);return x?x.sub.name[current]||x.sub.name.en:u;};
    const detail=i=>i.why==="weak"?T.weak(unitName(i.u)):i.why==="new"?T.fresh(unitName(i.u)):unitName(i.u)+" · "+(T[i.why]||"");
    const paint=set=>{
      const pr=W.progress(set,inp.attempts),acc=set.accuracy==null?null:Math.round(set.accuracy*100);
      const head=set.starter?`<p class="oly-note">${T.starterLine} <a href="#/learn/practice?mode=diag">${T.diag} →</a></p>`:`<p class="oly-note">${esc(T.line(set.target,acc,set.recentN))}</p>`;
      const rows=set.items.map(i=>{
        const mark=pr.marks[i.id],name=(names[i.c]?.[current]||names[i.c]?.en||i.c)+(i.y?" "+i.y:"")+(i.k?" · "+i.k:"");
        return `<li class="oly-wk${mark?" "+mark:""}"><a href="#/learn/practice?item=${encodeURIComponent(i.id)}"><b class="oly-tick" title="${mark?T[mark]:T.todo}">${mark==="right"?"✓":mark==="wrong"?"✗":""}</b><span>${esc(name)}<small><i class="oly-dots" title="${esc(T.step(i.s))}">${W.dots(i.s)}</i> ${esc(detail(i))}</small></span></a></li>`;
      }).join("");
      const foot=pr.complete?`<div class="oly-wk-foot"><span>${T.doneAll}</span><button type="button" class="oly-go" id="olyWeekNew">${T.again}</button></div>`
        :`<div class="oly-wk-foot"><span class="oly-wk-n">${pr.done}/${pr.total}</span><a class="oly-go" href="${W.setHref(set)}">${T.go}</a></div>`;
      box.innerHTML=head+`<ol class="oly-list oly-week">${rows}</ol>`+foot;
      const again=box.querySelector?.("#olyWeekNew");
      if(again)again.onclick=()=>{set=W.nextSet(set,{...ctx,now:Date.now()});olyStore.set("hlWeeklySet",set);paint(set);};
    };
    const set=W.weekSet(olyStore.get("hlWeeklySet"),ctx);olyStore.set("hlWeeklySet",set);paint(set);
  }).catch(()=>{if(alive())box.innerHTML=`<p class="oly-note">${T.failed}</p>${plain}`;});
}
/* fills the cards that need data; each stays a plain link when its source does not answer */
function mountOlympiadHome(){
  mountWeeklySet(window.HL_GUIDES?.homeCountry?window.HL_GUIDES.homeCountry(lang):(lang==="ko"?"kr":""));
  const up=document.getElementById("olyUpcoming"),now=document.getElementById("olyNow");if(!up||!now)return;
  const current=lang,O=OLY_TEXT[current],ko=current==="ko",alive=el=>el.isConnected&&lang===current;
  /* upcoming contests for the visitor's country (guides.js upcomingFor): its own selection stages and the events open
     to everyone, never another country's national rounds. The country: the learner profile's when signed in, else the
     calendar page's choice on this device, else the site language's (Korean site: Korea; English site: none) */
  const G=window.HL_GUIDES;
  let want=G?.homeCountry?G.homeCountry(current):(ko?"kr":"");
  const paintUpcoming=(country,list)=>{
    if(!alive(up)||country!==want)return;
    if(up.dataset)up.dataset.country=country;
    up.innerHTML=list.length?`<ul class="oly-list">${list.map(e=>{const name=esc(ko?e.name_ko||e.name:e.name),dated=!!e.start,
        when=dated?`${olyShortDate(e.start,ko)}${e.end!==e.start?" – "+olyShortDate(e.end,ko):""}`:O.usual(e.month),
        flag=e.own&&e.country&&e.country!=="intl"&&typeof flagImg==="function"?flagImg(e.country,"sc-flag")+" ":"";
      return `<li>${e.url?`<a href="${esc(e.url)}" target="_blank" rel="noopener">`:"<div>"}<span>${flag}${name}<small>${when}</small></span><b class="oly-dday${e.days===0?" on":""}">${!dated?O.usualBadge:e.days===0?O.today:O.days(e.days)}</b>${e.url?"</a>":"</div>"}</li>`;}).join("")}</ul>`:`<p class="oly-note">${O.noEvents}</p>`;
  };
  const loadUpcoming=country=>(G?.upcomingForCountry?G.upcomingForCountry(country,5):G?.upcoming?G.upcoming(3):Promise.reject(Error("guides")))
    .then(list=>paintUpcoming(country,list)).catch(()=>{if(alive(up)&&country===want)up.innerHTML=`<p class="oly-note">${O.failed}</p>`;});
  loadUpcoming(want);
  if(G?.upcomingForCountry&&typeof cmLearner==="function")Promise.resolve().then(()=>cmLearner()).then(v=>{
    const c=String(v?.country||"").toLowerCase();
    if(/^[a-z]{2}$/.test(c)&&c!==want&&alive(up)){want=c;loadUpcoming(c);}
  }).catch(()=>{});
  const kst=s=>new Date(s*1000).toLocaleString(ko?"ko-KR":"en",{timeZone:"Asia/Seoul",month:ko?"long":"short",day:"numeric",hour:"2-digit",minute:"2-digit",hour12:false})+(ko?"":" KST");
  const daysTo=(at,t)=>Math.max(0,Math.ceil((at-t)/86400));
  const row=(href,name,line,badge)=>`<li><a href="${href}"><span>${name}${line?`<small>${line}</small>`:""}</span>${badge?`<b class="oly-dday">${badge}</b>`:""}</a></li>`;
  const monthlyP=typeof cmApi==="function"?cmApi("GET","/monthly?lang="+current).catch(()=>null):Promise.resolve(null);
  const hphoP=typeof cmApi==="function"?cmApi("GET","/hpho").catch(()=>null):Promise.resolve(null);
  Promise.all([monthlyP,hphoP]).then(([m,h])=>{
    if(!alive(now))return;
    let monthly=row("#/monthly",O.monthly,"","");
    if(m&&Array.isArray(m.problems)){
      const p=m.problems[0],t=Number(m.now)||Date.now()/1000;
      monthly=!p?row("#/monthly",O.monthly,O.none,""):p.open?row("#/monthly",O.monthly,`${O.deadline} ${esc(kst(p.closes_at))}`,O.days(daysTo(p.closes_at,t))):row("#/monthly",O.monthly,O.closed,"");
    }
    let hpho=row("#/hpho",O.hpho,"","");
    if(h&&Array.isArray(h.rounds)){
      const st=window.HL_HPHO?.roundStatus,r=st?h.rounds.find(x=>st(x)!=="finished"&&st(x)!=="rehearsal"):null;
      if(!r)hpho=row("#/hpho",O.hpho,O.hphoNone,"");
      else{const s=st(r),t=Number(h.now)||Number(m?.now)||Date.now()/1000,start=Math.min(...(r.tracks?.length?r.tracks:[r]).map(k=>k.start_at));
        hpho=row("#/hpho",esc(r.title?.[current]||r.title?.en||r.title?.ko||O.hpho),`${O.hphoState[s]||""}${s==="open"?` · ${O.regClose} ${esc(kst(r.reg_close))}`:""}`,start>t?O.days(daysTo(start,t)):"");}
    }
    now.innerHTML=`<ul class="oly-list">${monthly}${hpho}</ul>`;
  });
}

async function mountHomeActivity(){
  const latest=document.getElementById("homeLatest"),notices=document.getElementById("homeNotices"),current=lang,T=SITE_DESIGN_TEXT[lang];
  if(!latest||!notices)return;
  const alive=()=>lang===current&&document.getElementById("homeLatest")===latest;
  const paintWriter=()=>{const slot=document.getElementById('homeNoticeWrite');if(alive()&&slot)slot.innerHTML=siteNoticeWriteLink();};
  paintWriter();cmLoadMe().then(paintWriter).catch(()=>{});
  try{
    const result=await cmApi("GET","/posts?lang="+current+"&page=1");
    if(!alive())return;
    latest.innerHTML=result.posts.length?`<table class="hl-post-table"><thead><tr><th>${T.title}</th><th>${T.board}</th><th>${T.date}</th></tr></thead><tbody>${result.posts.slice(0,7).map(post=>`<tr><td><a href="#/community/post/${post.id}">${esc(post.title)}</a>${post.n_comments?` <span class="hl-comment-count">[${post.n_comments}]</span>`:""}</td><td>${esc(CMT[current].boards[post.board]||post.board)}</td><td><time>${cmShort(post.created_at)}</time></td></tr>`).join("")}</tbody></table>`:`<p class="hl-empty">${T.empty}</p>`;
    notices.innerHTML=(result.notices||[]).slice(0,2).map(post=>`<a class="hl-update" href="#/community/post/${post.id}"><span class="hl-update-type">${post.pinned?"⌖ "+T.pinned:T.notice}</span><b>${esc(post.title)}</b><time>${cmShort(post.created_at)}</time></a>`).join("");
  }catch(error){
    if(!alive())return;
    latest.innerHTML=`<p class="hl-empty">${T.failed} <button type="button" class="cmbtn sm">${T.retry}</button></p>`;
    latest.querySelector("button").onclick=mountHomeActivity;
  }
}

// A native modal keeps the current page in place and makes the background inert.
// Notice bodies remain escaped text, formatted exactly like community posts.
let siteMailboxState = null;
function siteNoticeWriteLink(){
  return cm.me?.role==='admin'?`<a class="cmbtn sm hl-notice-write" href="#/community/write/free?tag=notice">＋ ${lang==='ko'?'공지 작성':'Write a notice'}</a>`:'';
}
function siteMailboxRows(state){
  const T=SITE_DESIGN_TEXT[state.language],items=[];
  if(state.filter!=="updates")for(const post of state.posts)items.push({kind:"notice",id:String(post.id),at:post.created_at,pinned:!!post.pinned,post});
  if(state.filter!=="notices")SITE_UPDATES.forEach((item,index)=>updateShown(item)&&items.push({kind:"update",id:String(index),at:Date.parse(item.date+"T00:00:00+09:00")/1000,pinned:false,item}));
  items.sort((a,b)=>Number(b.pinned)-Number(a.pinned)||b.at-a.at||(a.kind===b.kind?(a.kind==="notice"?Number(b.id)-Number(a.id):Number(a.id)-Number(b.id)):a.kind==="notice"?-1:1));
  return items.map(row=>{
    const notice=row.kind==="notice",post=row.post,item=row.item,key=row.kind+":"+row.id;
    const title=notice?post.title:item[state.language],date=notice?cmFull(post.created_at):item.date;
    return `<details class="hl-mail-item${row.pinned?" is-pinned":""}" data-mail-key="${key}"${state.expanded.has(key)?" open":""}>
      <summary><span class="hl-mail-kind">${notice?T.notice:T.update}</span><span class="hl-mail-title">${row.pinned?`<span class="hl-pin-badge">⌖ ${T.pinned}</span>`:""}${esc(title)}</span><time>${esc(date)}</time><span class="hl-mail-chevron" aria-hidden="true">⌄</span></summary>
      <div class="hl-mail-body">${notice?`<div class="hl-mail-copy">${cmFmt(post.body||"")}</div>`:`<p>${esc(item.body?.[state.language]||title)}</p>`}
        <div class="hl-mail-actions"><a class="cmbtn sm" href="${notice?"#/community/post/"+post.id:item.href}">${notice?T.openPost:T.openArchive} →</a>
        ${notice&&cm.me?.role==="admin"?`<button class="cmbtn sm" type="button" data-mail-pin="${post.id}" aria-pressed="${row.pinned}"${state.loading||state.pinning?" disabled":""}>${row.pinned?T.unpin:T.pin}</button>`:""}</div>
      </div></details>`;
  }).join("")||`<p class="hl-empty">${T.empty}</p>`;
}
function paintSiteMailbox(state){
  if(siteMailboxState!==state||!state.dialog.open)return;
  if(lang!==state.language){state.dialog.close();return;}
  const T=SITE_DESIGN_TEXT[state.language],dialog=state.dialog;
  const compose=dialog.querySelector('.hl-mail-compose');if(compose)compose.innerHTML=siteNoticeWriteLink();
  dialog.querySelector(".hl-mail-list").innerHTML=siteMailboxRows(state);
  dialog.querySelectorAll("[data-mail-filter]").forEach(button=>button.setAttribute("aria-pressed",String(button.dataset.mailFilter===state.filter)));
  const status=dialog.querySelector(".hl-mail-status"),more=dialog.querySelector(".hl-mail-more");
  status.innerHTML=state.error?`${T.noticeFailed} <button type="button" class="cmbtn sm" data-mail-retry>${T.retry}</button>`:state.loading?T.loading:"";
  more.hidden=state.filter==="updates"||state.posts.length>=state.total||!!state.error;
  more.disabled=state.loading;more.textContent=T.loadMore;
  dialog.querySelectorAll("[data-mail-key]").forEach(details=>details.ontoggle=()=>{
    if(details.open)state.expanded.add(details.dataset.mailKey);else state.expanded.delete(details.dataset.mailKey);
  });
  const retry=dialog.querySelector("[data-mail-retry]");if(retry)retry.onclick=()=>loadSiteMailboxNotices(state);
  dialog.querySelectorAll("[data-mail-pin]").forEach(button=>button.onclick=async()=>{
    const post=state.posts.find(item=>item.id===Number(button.dataset.mailPin));if(!post)return;
    if(state.loading||state.pinning)return;state.pinning=true;paintSiteMailbox(state);
    try{
      const result=await cmApi("PATCH",`/posts/${post.id}/pin`,{pinned:!post.pinned});
      if(siteMailboxState!==state||lang!==state.language)return;
      post.pinned=result.pinned;state.posts=[];state.page=1;state.total=Infinity;state.pinning=false;
      await loadSiteMailboxNotices(state);
      dialog.querySelector(`[data-mail-pin="${post.id}"]`)?.focus();
      if(document.getElementById("homeLatest"))mountHomeActivity();
    }catch(error){if(siteMailboxState===state){state.pinning=false;paintSiteMailbox(state);cmToast(cmErr(error));}}
  });
}
async function loadSiteMailboxNotices(state){
  if(state.loading||siteMailboxState!==state)return;
  state.loading=true;state.error=false;paintSiteMailbox(state);
  try{
    const result=await cmApi("GET",`/posts?notices=1&lang=${state.language}&page=${state.page}`);
    if(siteMailboxState!==state||lang!==state.language)return;
    const seen=new Set(state.posts.map(post=>post.id));
    state.posts.push(...result.posts.filter(post=>!seen.has(post.id)));
    state.total=result.total;state.page++;
  }catch(error){if(siteMailboxState===state)state.error=true;}
  finally{state.loading=false;paintSiteMailbox(state);}
}
function openSiteMailbox(trigger){
  if(siteMailboxState?.dialog.open){siteMailboxState.dialog.querySelector(".hl-mail-close").focus();return;}
  const T=SITE_DESIGN_TEXT[lang],dialog=document.createElement("dialog"),previousOverflow=document.body.style.overflow;
  dialog.className="hl-mailbox";dialog.setAttribute("aria-labelledby","hlMailboxTitle");dialog.setAttribute("aria-describedby","hlMailboxHint");
  dialog.innerHTML=`<div class="hl-mail-head"><div><h2 id="hlMailboxTitle">${T.updates}</h2><p id="hlMailboxHint">${T.hint}</p></div><div class="hl-mail-head-actions"><span class="hl-mail-compose"></span><button type="button" class="hl-mail-close" aria-label="${T.close}" autofocus>×</button></div></div>
    <div class="hl-mail-tabs" role="group" aria-label="${T.updates}">${[["all",T.all],["notices",T.notice],["updates",T.update]].map(([key,label])=>`<button type="button" data-mail-filter="${key}" aria-pressed="${key==="all"}">${label}</button>`).join("")}</div>
    <div class="hl-mail-scroll"><div class="hl-mail-list"></div><p class="hl-mail-status" role="status" aria-live="polite"></p><button class="cmbtn hl-mail-more" type="button" hidden>${T.loadMore}</button></div>`;
  const state={dialog,language:lang,posts:[],page:1,total:Infinity,loading:false,error:false,filter:"all",expanded:new Set()};siteMailboxState=state;
  document.body.append(dialog);
  dialog.addEventListener("close",()=>{
    if(siteMailboxState===state)siteMailboxState=null;
    document.body.style.overflow=previousOverflow;dialog.remove();
    if(trigger?.isConnected)trigger.focus();
  },{once:true});
  dialog.querySelector(".hl-mail-close").onclick=()=>dialog.close();
  dialog.querySelector(".hl-mail-more").onclick=()=>loadSiteMailboxNotices(state);
  dialog.querySelectorAll("[data-mail-filter]").forEach(button=>button.onclick=()=>{state.filter=button.dataset.mailFilter;paintSiteMailbox(state);});
  dialog.addEventListener("click",event=>{if(event.target.closest?.('a[href^="#/"]'))dialog.close();});
  dialog.showModal();document.body.style.overflow="hidden";
  paintSiteMailbox(state);loadSiteMailboxNotices(state);
  cmLoadMe().then(()=>paintSiteMailbox(state)).catch(()=>{});
}
