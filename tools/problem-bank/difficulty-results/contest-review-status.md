# 하슬라랩 대회 문항과 난이도 재검사 현황

**현재 우선 범위는 물리만이다. 천문과 다른 분야는 보류한다. 아래 기존 표는 전체 이력을 보존한 것이며, 물리 전용 현황은 [물리 레이팅 현황](../../../docs/daily-practice/physics-rating-status.md)을 따른다.**

2026년 12월 7일 기준. 대회 카탈로그, 이론·실험 문제 목록, `pdf-assets.json`, 저장소의 `pdfx`를 대조했다. 수능과 모의고사는 처리 범위에서 제외했다.

## 대회 자료 범위

- [대회별 대조표](contest-coverage.csv)는 대회 카드 75개와 별도로 관리되는 RuPhO 세 하위 목록을 포함한다.
- [회차별 대조표](contest-paper-coverage.csv)에는 대회·연도·파트 조합 4,544개가 있다. 저장 PDF가 연결된 조합은 2,888개이고 외부 링크만 있는 조합은 1,620개다. 36개 참조는 저장 위치를 확인하지 못했다. 한 문제지에 여러 문항이 있거나 한 파트에 여러 언어판이 연결될 수 있다.
- 저장 PDF가 연결된 대회·하위 목록 중 10개의 라벨 수가 0이다. 이 집계에는 물리 외 분야도 포함된다. BPhO Round 1은 2001~2024년 저장 문제지 40개의 과제 609개를 대조했다. 2025년 두 파트의 27개 과제는 출제기관의 웹 열람본과 채점표에 연결했다. IZhO 2010~2026년 이론 85문항과 실험 18문항을 평가했다. NBPhO 2003~2026년 보관 이론 170개와 실험 45개를 평가했다. CPhO는 2003~2026년 결선 이론, 2026년 지면 실험을 평가했다. 6,125개 PDF 자산에는 해설·답안지·번역본도 포함된다.
- 저장소 릴리스에서 BPhO 40개, CPhO 23개, IZhO 17개, NBPhO 24개 문제지를 받았다. PDF 형식과 등록 바이트 수를 확인했다. 이 중 BPhO 합본 8개는 스캔 원문과 손글씨 배점표를 대조했다. 회차별 대조표의 문항 수는 문항 경계를 확인한 회차부터 채운다.
- RuPhOX와 RuPhOY에서 같은 번호 아래 별도 PDF로 보관된 독립 문제 23개를 문항 인덱스에 반영했다. 문항 분리가 남은 문제지는 회차별 대조표에 기록했다.
- BPhO Round 2 22개, GPhO 이론 4개, INPhO 21개, APhO 이론 78개 PDF를 확보해 PDF 형식과 등록 바이트 수를 확인했다. APhO 2000~2026년의 이론 문제지 78개 중 2000년 T1은 기존 라벨 ID를 유지했다.
- KPhE, OBF, OIbF, Ortvay, PLANCKS, RMPh, RuPhO 본선과 세 하위 목록, TWPhO의 저장 문제지 336개를 확보했다. 등록 바이트 수와 PDF 형식을 확인했고, 8개는 OCR이 필요하다.
- JEE Advanced 40개 문제지와 JEE Main 118개 문제지를 로컬에서 확보했다. Main 자료 중 115개는 카탈로그의 공식 URL과 일치하고 3개는 같은 날짜·교시의 공식 별도 파일이다. 확보 경로와 SHA-256은 회차별 대조표에 기록했다. Main 2026년 4월 9회분의 물리 225개는 NTA 문항 ID, 시험지 페이지와 최종 정답까지 연결했다.
- JEE Main 2026년 1월 10회분의 전체 문제지 306쪽에서 물리 250문항을 분리했다. 250개 모두 원문과 도표를 읽고 NTA 문항 ID와 최종 정답표를 대조해 평가했다. 선택형 194개와 수치형 49개에 최종 정답을 연결했고, 공식 제외 7개는 일일 문제 채점에서 제외하도록 표시했다. [1월 문제지·문항 출처표](intake/jee/main-2026-january-question-source-index.json)
- JEE Main 212회차 중 136회분의 시험지 바이트와 SHA-256을 확인했고 71회분은 웹에서 읽을 수 있는 사본을 확인했다. 날짜나 시험 종류가 충돌하는 4회분은 보류했고, 2021년 T30은 B.Arch로 확인했다. 2021년 T19 이름으로 보관되던 PDF의 표지가 7월 20일 2교시 T13임을 확인했고, T19는 7월 27일 2교시 사본을 연결했다. [212회차 출처 목록](intake/jee/main-source-ledger.json) · [회차 불일치 근거](intake/jee/main-archive-edition-corrections.json)
- JEE Main 2024·2025년 9회분 245문항을 NTA 최종 정답표의 문항 ID와 대조했다. 2024년 1월 27일·29일 및 2월 1일 2교시에서는 수치형 30개와 제외 문항 1개를 확인했다. 객관식 59개 중 17개는 문항·보기 ID가 나온 사본과 연결했고, 40개는 정답 전사본과 실제 보기 문구를 대조했다. 1월 27일 33·34번은 보기 위치 확인 대기다. [2024·2025년 출처 목록](intake/jee/main-2024-2025-recovered-source-index.json) · [2024년 2월 1일 2교시 출처](intake/contest-archive/jee-main-2024-t10-stored-archive.sources.json)
- JEE Main 2021년 8월 4일 2교시 물리 30문항을 평가하고 표시 번호를 NTA 문항·정답 ID와 대조했다. 원본 도표 열람이 남은 8문항은 잠정값으로 표시했다. 13번은 지문과 정답표의 판단이 충돌해 자동 채점을 보류했다. 2023년 1월 12회분은 물리 정답표 360개를 확인했고 문제지 표시 번호와 정답표 ID의 개별 대조가 남아 있다. [2021년 T23 문항 출처와 채점 상태](intake/contest-archive/jee-main-2021-t23-stored-archive.sources.json) · [2023년 1월 정답표 인덱스](intake/jee/main-2023-january-publisher-key-index.json)

JEE Main 2021년 8월 3일 두 교시와 8월 4일 1교시의 원문·도표 90개와 최종 정답표를 대조했다. 8월 3일 2교시 17번 회로는 원본 기호로 계산하면 XOR이고 24번의 최초 추격 시점은 1초다. 최종 키는 각각 OR와 5초를 인정하므로 자동 채점을 보류했다. 8월 4일 1교시 18번은 버니어의 전체 눈금 수에 따라 음의 영점 오차가 달라진다. [8월 3일 1교시](intake/contest-archive/jee-main-2021-t20-stored-archive.sources.json) · [8월 3일 2교시](intake/contest-archive/jee-main-2021-t21-stored-archive.sources.json) · [8월 4일 1교시](intake/contest-archive/jee-main-2021-t22-stored-archive.sources.json)

JEE Main 2021년 8월 26·27·31일 여섯 교시 180문항의 원본과 최종 정답표를 대조했다. 8월 26일 2교시 교류 회로 15번은 공식 제외를 적용했다. 8월 27일 1교시 24번은 공식 키가 가리키는 질량비에서 부호 있는 중력 퍼텐셜 에너지는 최솟값이 된다. 8월 31일 1교시 15번은 계산값 174 K를 보기에 174°C로 인쇄했다. 해당 문항의 자동 채점 상태를 문항별로 기록했다. 8월 3~31일 T20~T29의 문항 위치 300개와 라벨 ID를 대조했고 누락과 중복은 0개다. 8월 4일 2교시 원본 도표 8개는 열람 대기 상태다. [회차별 대조표](contest-paper-coverage.csv) · [8월 26일 2교시](intake/contest-archive/jee-main-2021-t25-stored-archive.sources.json) · [8월 27일 1교시](intake/contest-archive/jee-main-2021-t26-stored-archive.sources.json) · [8월 31일 1교시](intake/contest-archive/jee-main-2021-t28-stored-archive.sources.json)

JEE Main 2021년 2월 24~26일 여섯 교시의 물리 180개를 원문 이미지·회로·도표와 NTA 최종 정답 ID로 대조했다. 공식 제외 2개와 원문 수치·단위·조건이 공식 답과 충돌하는 문항의 채점 보류를 기록했다. 기존 학습 분류의 주단원 ID 168개를 직접 연결했고 12개는 세부 분류 보완을 기다린다. [회차별 대조](intake/jee/main-2021-february-review-audit.json) · [물리 전용 초기 레이팅 목록](physics/item-rating-priors.ndjson)

AP Physics C의 공개 문제지 12회분에서 출제기관 PDF와 대체 PDF의 텍스트 및 페이지 표본 1,735줄을 대조했다. 40문항 중 38문항의 그림이나 그래프 축에 해당하는 페이지 링크를 찾았다. PDF 바이트를 확보하지 못해 도표는 확인 대기이며 난이도는 잠정값이다. [문항별 대체 PDF 링크](intake/ap/public-frq-alternate-question-figure-crosswalk.csv) · [회차별 대조 근거](intake/ap/public-frq-alternate-paper-crosswalk.json)

## 새로 평가한 문항

| 대회 | 확인한 범위 | 신규 라벨 |
| --- | --- | ---: |
| IPhO | 1968~2026년 보관 영어 이론 176개, 1967~2026년 보관 영어 실험 81개 | 257 |
| BPO | 2019~2026년 보관 한국어 이론 문제지 8회분 | 32 |
| ISPhO | 2023~2026년 이론 11개, 2024~2026년 실험 3개 | 14 |
| USAPhO | 1997~2026년 이론 30회 181개, 2022년 선발 실험 1개 | 182 |
| FiPhO | 2021년 이론 3개, 실험 1개 | 4 |
| IZhO | 2010~2026년 이론 17회 85개와 실험 18개 | 103 |
| BPhO | 2001~2024년 저장 40개와 2025년 출제기관 공개 2개. 과제 636개 중 동일 문항 1개 재사용 | 635 |
| BPhO Round 2 | 2003~2025년 저장 22회분의 이론 문항 전체. 2009년은 공식 목록에 문제지 없음 | 177 |
| CPhO | 2003~2026년 전국 결선 이론 179개, 2026년 지면 실험 2개 | 181 |
| NBPhO | 2003~2026년 이론 170개와 실험 45개. 기존 ID 재사용 1개 포함 | 214 |
| KPhE | 2023년 저장 5개 과정 110문항, 2024~2026년 24개 공식 문제지 462문항. 동일 문항 라벨 재사용 1개 | 571 |
| KPhC | 한국중학생물리대회 2015년 제2차와 2016~2022년 보관 문제지 10개 | 250 |
| RMPh | 저장 이론 31문항과 저장 실험 11문항 | 42 |
| RuPhO | 2010~2019년과 2021~2026년 9·10·11학년 본선 이론 문제지 48개, 문항 위치 240개. 두 학년에 나온 2023년 광학 문제는 ID를 공유하고 2013년 1개는 아카이브 위치만 기록 | 239 |
| RuPhOW | 2021~2026년 저장 이론 전체 | 17 |
| RuPhOX | 2016~2026년 저장 이론 75개. 기존 APhO 라벨 재사용 1개 포함 | 74 |
| RuPhOY | 2012~2026년 저장 이론 97개. 기존 라벨 재사용 2개 포함 | 95 |
| OIbF | 1991년, 1997~2023년, 2026년 저장본 29회분의 문항 위치 156개. 이 중 2개는 아카이브 위치만 기록 | 156 |
| EuPhO 실험 | 2017~2026년 저장 실험지의 독립 과제 26개 | 26 |
| Ortvay | 저장 문제지 9회분, 1997~2001년과 2023~2026년 문항 위치 296개. 재출제 1개는 ID 공유, 5개는 아카이브 위치만 기록 | 295 |
| PLANCKS | 2014~2026년 국제 결선 13회분, 대문항 129개. 2022년 2번은 아카이브 위치만 확인 | 129 |
| TWPhO | 2010~2026년 국가대표 2차 선발 17회분. 2016년 이후 66문항의 공식 소문항 배점 확인, 2011년 1번은 아카이브 위치만 확인 | 102 |
| OBF | 2006·2007·2009~2011·2014~2017·2020·2024·2025년 보관 Level III 서술형 12회분 | 96 |
| APhO | 2000~2026년 이론 26회 78개와 2018년 예비 2개. 독립 과제 분리 후 92문항, 기존 ID 재사용 1개 포함 | 91 |
| APhO 실험 | 2000~2026년 저장 실험 전체 42문항 | 42 |
| GPhO | 2016·2017·2019·2022년 보관 이론 12개와 실험 5개. 기존 라벨 재사용 2개 포함 | 15 |
| INPhO | 2005~2026년 보관 시험지 21회. 서술형 132개와 객관식 78개. 2021·2022년은 IOQP Part II | 210 |
| Physics Bowl | 1994~2000년, 2006~2013년, 2015~2019년, 2021~2024년, 2026년 문제지 | 1,180 |
| JEE Advanced | 2018~2020년 두 문제지 총 108개, 2021년 38개, 2022년 36개, 2023년 34개, 2024년 34개, 2025년 32개, 2026년 Paper 2 18개 | 300 |
| JEE Main | 2026년 4월 신규 8회분 200개, 2026년 1월 10회분 250개, 2025년 1월 5회분 125개, 2024년 4월 9일 2교시 30개와 1월 27일·29일 및 2월 1일 2교시 90개, 2021년 2월 24~26일의 여섯 교시 180개와 8월 3~31일의 T20~T29 열 교시 300개 | 1,175 |
| AP Physics C | 2023~2026년 공개 서술형 역학 20문항, 전자기학 20문항. 도표 확인 대기 | 40 |
| OPhO | 2021~2024년 Invitational 각 실험 1개와 2025년 Invitational 이론 4번 및 실험 1개 | 6 |
| IMO | 2014~2026년 본선 증명형 문제, 연도당 6개 | 78 |
| OWAO | 2022~2025년 실기 13개와 2022~2025년 이론 34개. 2025년 실기 3번은 저장 PDF에서 추가. 데이터 파일이나 영상이 필요한 실기 11개는 잠정 라벨 | 47 |
| IOAA | 2007~2026년 이론 290문항과 2007~2025년 자료분석·관측·그룹 205과제. 대체 관측 2개, 2016년 대체 이론 1개 및 보관 참조 전용 3개 포함 | 495 |
| IOAA-Jr | 2022년 객관식 10개, 서술형 2개, 관측 9과제와 2023년 이론 12개, 관측 6과제와 2024년 이론 12개, 관측 6과제, 팀 5과제와 2025년 이론 9개, 관측 7과제. 2022년 서술형 1개는 보관 위치만 기록 | 78 |
| USAAAO | 2014년 2차 객관식 16개와 서술형 3개, 2015년 1차 객관식 30개와 2차 서술형 14개, 2016년 1차 객관식 34개와 2차 서술형 14개, 2017년 1차 객관식 31개와 2차 서술형 9개, 2018년 1차 객관식 30개와 2차 서술형 14개, 2019년 1차 객관식 30개와 2차 서술형 11개, 2020년 1차 객관식 30개와 T2·T3 저장본의 고유 서술형 13개, 2021년 1차 객관식 30개와 2차 서술형 10개, 2022년 1차 객관식 30개와 2차 서술형 9개, 2023년 1차 객관식 30개와 2차 서술형 9개, 2024년 1차 객관식 30개와 2차 서술형 8개, 2025년 1차 객관식 30개와 2차 서술형 9개, 2026년 1차 객관식 30개, 2차 서술형 9개, 3차 이론 6개, 실기 6과제. 2025년 2차 중 2개는 보관 위치만 기록 | 525 |
| IAO | 2011·2014·2015년 이론 두 그룹의 고유 22개, 2011·2014~2016·2018·2019·2021·2022년 실기·관측 49개. 공통 이론 10개는 ID 재사용, 1개는 보관 참조 전용. 공식 배점 미확인 및 영상·실측 자료가 필요한 문항은 자동채점 보류 | 71 |
| **합계** | | **8,244** |

IPhO 1967년 이론 4개와 ISPhO 2024년 T3은 기존 ID를 사용해 재평가했다. 신규 문항 ID에 확보한 PDF의 페이지와 SHA-256 또는 공식 웹 열람본의 페이지 링크를 연결했다. 2017년과 2025년 IPhO T4는 예비 문제로, USAPhO 2008년 C1은 선택 보너스 문제로 기록했다. NBPhO 2019년 4번 실험은 사이트의 실험 목록에서 누락된 것을 확인해 대조표에 추가했다. 실험·시뮬레이션에 필요한 장비나 데이터가 있으면 표시했다. 기존 문항을 포함한 17,470개 ID를 대조했다. 교재 19종과 학교 강좌 10개의 라벨 출처도 확인할 수 있다. [신규 JSONL과 출처 목록](intake/contest-archive/) · [라벨 출처 목록](labelled-sources.csv)

IMO의 67개 본선 문제지에는 402개 출제 문항이 있다. 2014~2025년 평가에는 공식 Shortlist의 대응 문제 번호와 해설 페이지를 연결했다. 2026년 평가에는 공식 문제지와 공개 증명 풀이를 사용했다. 문항당 공식 7점을 기록했다. 2014년과 2020년 6번은 문제지가 제시한 부분점수 조건을 기록했고 세부 점수는 확인 대기다. 2016년 4번은 Shortlist와 본선의 시작 인덱스 차이를 반영해 예시를 대조했다. [IMO 회차별 대조표](contest-paper-coverage.csv) · [2026년 원문과 풀이 출처](intake/contest-archive/imo-2026-stored-archive.sources.json)

IOAA 이론·관측 카탈로그에서 원문, 해설, 채점표, 답안지와 지시문 PDF 247개의 바이트 수와 SHA-256을 확인했다. 2007~2026년 이론 290문항을 등록했다. 2007년은 1.1~1.15와 장문제 2~4의 원문 번호 및 총점 60점을 대조했다. 장문제 2번의 세부 채점 합계는 원문 10점과 달리 11점이며, 4번의 e·f 배점은 문제지와 해설에서 반대로 실렸다. 2008년 단문제 10번과 장문제 1번은 문제지와 해설의 책자·번호가 달라 지문과 수치를 대조해 연결했다. 장문제 1번의 두 별 반지름 배정과 단문제 5번의 진공 에너지 밀도 판본 차이를 수동 채점 대상으로 기록했다. 2009년 장문제 17번의 마지막 수식은 거리 모듈러스 상수의 부호가 앞쪽 풀이와 다르다. 단문제 15번은 두 별의 표면 밝기가 같다는 가정을 명시했고, 장문제 16번은 보관 위치를 기록했다. 2010년 금성 일면통과의 문제지 상한은 10점이고 채점 기준 합계는 13점이다. 두 값을 보존하고 자동 채점을 보류했다. 장문제는 문제지의 연속 번호 16·17을 유지했다. 2011년 장문제 3번은 두 별의 시선속도가 없어 결합 여부가 정해지지 않는다. 단문제 6번의 자전 각속도 변화 부호와 8번의 반지름·지름 차이를 채점 근거에 기록했다. 2012년 저장 문제지의 장문제 2.5는 3,000광년이고, 해설과 후속 문제집은 30,000광년을 사용한다. 해당 문항의 회전 주기와 별 개수도 가정에 따라 달라져 수동 채점 대상으로 기록했다. 2013년 단문제 4번은 소광을 빼야 하고, 장문제 2번은 대안 풀이의 중복 배점을 제외한 공식 해설에서 42점을 확인했다. 문제와 해설이 한 페이지인 경우를 표시했다. 2014년 단문제 9번의 공식 채점표에서 총 8점을 확인했다. L3 위치와 상현 밝기의 공식 수치를 원문 조건으로 재계산했고, 장문제 2번은 보관 위치를 기록했다. 2015년 단문제 15개와 장문제 3개는 공개 채점표에 적힌 문항당 100점 척도를 기록했다. 2016년 문제지 T12 AstroSat과 채점표 T12 Exoplanets는 각각 50점의 별도 문제다. AstroSat은 원문과 배점을 확인했고 대응 공식 해설을 기다린다. 2017년 T10.a·d는 원문에 적힌 배점을 유지하고, 공식 해설의 배점이 반대로 적힌 점을 표시했다. 2018년은 FAST의 수신 시야, 암흑물질 질량비, 흡수선 채널별 검출 조건을 공식 풀이와 대조했다. 2019년 T11의 본문·정답·배점과 c의 도표를 확인했고, a·b에 쓰인 별도 광도곡선 8개는 확보 대기다. 2020년은 GeCAA 대회 명칭과 8문항 총점 150점을 원문대로 기록했다. 2021년 15번은 공개 문제집에서 문제·도표·배점을 찾아 공식 채점표와 연결했다. 2021년 한 문항은 보관 위치만 기록했다. 2022년은 은하 여행의 최소 속도, 수성의 각속도, 상대론적 비밍 수치 등 공식 해설의 오류를 문항별 채점 근거에 기록했다. 2023년은 단·중·장문제 세 권의 문항 번호를 대조했다. T09.B와 T13.c는 공식 해설 수식을, T11.c·d는 문제지와 채점표의 배점 차이를 기록해 수동 검토 대상으로 표시했다. 2024년 T01.e는 진태양 정오와 평균태양시의 설명이 충돌하고, T08.c는 공식 풀이의 속도 분포 조건이 지문에 빠져 있다. 2025년 T09.1은 문제지의 지름과 해설의 반지름이 일치하지 않는다. 해당 소문항은 수동 채점 대상으로 표시했다. 2026년 T06의 대안 풀이 부분점수, T11의 축 단위 누락 감점, T12의 수치 허용 범위를 기록했다. [등록 PDF 확인 기록](intake/ioaa/registered-pdf-evidence.json) · [2007년 출처와 배점](intake/contest-archive/ioaa-2007-t-stored-archive.sources.json) · [2008년 출처와 배점](intake/contest-archive/ioaa-2008-t-stored-archive.sources.json) · [2009년 출처와 배점](intake/contest-archive/ioaa-2009-t-stored-archive.sources.json) · [2010년 출처와 배점](intake/contest-archive/ioaa-2010-t-stored-archive.sources.json) · [2011년 출처와 배점](intake/contest-archive/ioaa-2011-t-stored-archive.sources.json) · [2012년 출처와 배점](intake/contest-archive/ioaa-2012-t-stored-archive.sources.json) · [2013년 출처와 배점](intake/contest-archive/ioaa-2013-t-stored-archive.sources.json) · [2013년 상수표 사본](https://ligadeastronomia.com/storage/arquivos/provas/ioaa-2013-teorica.pdf#page=1) · [2014년 출처와 배점](intake/contest-archive/ioaa-2014-t-stored-archive.sources.json) · [2015년 출처와 배점](intake/contest-archive/ioaa-2015-t-stored-archive.sources.json) · [2016년 출처와 배점](intake/contest-archive/ioaa-2016-t-stored-archive.sources.json) · [2017년 출처와 배점](intake/contest-archive/ioaa-2017-t-stored-archive.sources.json) · [2018년 출처와 배점](intake/contest-archive/ioaa-2018-t-stored-archive.sources.json) · [2019년 출처와 배점](intake/contest-archive/ioaa-2019-t-stored-archive.sources.json) · [2020년 출처와 배점](intake/contest-archive/ioaa-2020-t-stored-archive.sources.json) · [2021년 출처와 배점](intake/contest-archive/ioaa-2021-t-stored-archive.sources.json) · [2022년 출처와 배점](intake/contest-archive/ioaa-2022-t-stored-archive.sources.json) · [2023년 출처와 배점](intake/contest-archive/ioaa-2023-t-stored-archive.sources.json) · [2024년 출처와 배점](intake/contest-archive/ioaa-2024-t-stored-archive.sources.json) · [2025년 출처와 배점](intake/contest-archive/ioaa-2025-t-stored-archive.sources.json) · [2026년 출처와 배점](intake/contest-archive/ioaa-2026-t-stored-archive.sources.json)

IOAA-Jr 2022년 객관식 10개와 서술형·관측 11개를 대조했다. 객관식 5·9번의 해설은 저장 문제와 다른 판본에 해당해 원문으로 각각 685억 년과 275,633 km를 계산했다. 황도 서술형은 해설의 두 시작 날짜를 기준으로 계산한 간격이 242일이다. 관측지에 적힌 정확도는 문항별로 옮겼다. 무표기 성도와 실제 관측 시각은 확인 대기다. [객관식 출처와 대조](intake/contest-archive/ioaajr-2022-mc-stored-archive.sources.json) · [서술형과 관측 출처](intake/contest-archive/ioaajr-2022-long-stored-archive.sources.json)

IOAA-Jr 2023년 이론 12개와 관측 6과제를 각각 180점으로 대조했다. 성도 원본을 항성 목록과 맞춰 남반구 지도에서 누락된 리겔을 찾았다. 북반구 지도의 낯선 두 점 가운데 하나는 대회 첫날의 토성 위치와 일치하며, 나머지 한 점이 초신성 후보에 해당한다. 성도 과제는 요구 개수보다 하나 더 표시해도 감점하지 않고, 별·메시에 목록 과제는 각 열의 처음 열 개만 평가한다. [이론 출처](intake/contest-archive/ioaajr-2023-t-stored-archive.sources.json) · [관측 출처](intake/contest-archive/ioaajr-2023-observation-stored-archive.sources.json) · [성도 좌표 대조](intake/ioaajr/2023-sky-chart-catalogue-match.json)

IOAA-Jr 2024년 이론 12개를 180점으로 대조했다. 카트만두와 란치의 같은 자오선 통과에서 란치 시계는 20시 20분이다. 사가르마타의 출몰 시각은 날짜와 항성시를 적용하면 현지 평균태양시 약 04시 45분으로, 해설의 06시 10분과 다르다. 관측은 72점판과 75점판의 중복 두 과제를 같은 ID에 연결하고, 이미지 3장이 추가된 분류 과제를 따로 평가했다. 합본 17~26쪽에서 팀 과제 다섯 개를 확인했다. 달과 목성 관측에 사용된 원본 영상과 팀 세부 점수는 확인 대기다. [이론 출처](intake/contest-archive/ioaajr-2024-t-stored-archive.sources.json) · [관측과 팀 출처](intake/contest-archive/ioaajr-2024-practical-stored-archive.sources.json)

IOAA-Jr 2025년 이론 9개를 180점, 성도 3개와 망원경 4개를 각 60점으로 대조했다. 월식 해설의 지구–달 거리 오기는 그림의 각지름과 대조해 바로잡았다. 망원경 문제는 18개 관측 위치의 정답과 적경 ±10분·적위 ±2° 허용 범위를 연결했다. 이론 합본 일부 페이지에는 해설도 함께 있어 일일 문제에 제시할 원문 범위를 기록했다. [이론 출처](intake/contest-archive/ioaajr-2025-t-stored-archive.sources.json) · [관측 출처](intake/contest-archive/ioaajr-2025-practical-stored-archive.sources.json) · [등록 PDF 확인](intake/ioaajr/registered-pdf-evidence.json)

IAO 등록 PDF 56개를 한국어판까지 확보해 등록 바이트와 SHA-256을 확인했다. 이론 6개 문제지의 문항 참조 32개는 고유 22개와 공통 참조 10개에 연결했다. 실기·관측 49개를 더해 고유 라벨은 71개다. 72개 회차·파트 중 38개에 라벨이 연결되었고 34개는 남아 있다. 원본 이론 페이지에 빠진 목성 사진과 Sombrero 은하 스펙트럼, 관측 영상·현장 장비가 필요한 과제는 잠정값으로 표시했다. 공식 배점을 확보하지 못한 문항은 점수를 만들어 넣지 않고 자동채점을 보류했다. 2015년 소광 회귀의 천정 등급은 약 8.963, 변광성 주기는 약 0.533892일이다. 2022년 초신성 자료의 허블상수 평균은 약 71.33 km/s/Mpc다. 2019년 관측의 공식 20점 배점과 각거리 전점·반점 조건을 연결했다. 2011년 성운 이름과 파장의 원문 오기, 2019년 아날레마 수평 변위 식의 누락 항, 2021년 정확한 구각이 제시된 ±105일 범위 바로 밖에 놓이는 문제도 기록했다. [등록 PDF 확인](intake/iao/registered-pdf-evidence.json) · [2016년 혜성 검산](intake/iao/independent-checks/2016-comet-independent-fit.json) · [2022년 원문과 검산](intake/contest-archive/iao-2022-practical-stored-archive.sources.json)

USAAAO 2014년 2차의 객관식 16개와 서술형 3개를 공식 66점 배점에 연결했다. 서술형의 오류 이월 인정과 최종 오답 1점 감점 기준을 기록했다. 화성 출발 시의 지구 기준 이각은 약 94.89°이며 태양 중심 위상 약 44.15°와 구분했다. 태양 수명과 암흑물질 문항은 추가 모형 가정을 기록하고 자동채점을 보류했다. 저장된 USAAAO 28개 회차의 문항 참조 536개는 고유 ID 525개와 중복 참조 11개에 연결되며 미라벨 참조는 0개다. [2014년 출처와 배점](intake/contest-archive/usaaao-2014-t2-stored-archive.sources.json) · [회차별 완료 대조](intake/usaaao/stored-paper-completion-audit.json)

USAAAO 2015년 1차 30문항을 공식 정답표 및 원본 시차 도표와 대조했다. 23번은 원문에서 준 금성 궤도와 전달 궤도로 계산한 시작 위상이 약 299.15°로 선택지에 없고, 30번은 레일리 기준의 구경 약 1.05 m가 원문 C에 해당해 공식 답 B와 다르다. 계산 조건을 기록하고 자동채점에서 제외했다. [1차 원문과 정답](intake/contest-archive/usaaao-2015-t1-stored-archive.sources.json)

USAAAO 2015년 2차 14문항을 원문과 공식 해설에 연결했다. 인쇄된 67점 중 3점의 5번은 공식 채점에서 제외되었다. 11번은 이심률 약 0.8003, 거리 약 38.67 pc로 재계산했고, 13번의 리겔 위치각은 베텔게우스에서 동쪽으로 재면 약 213.17°다. 장문항은 원본 그래프의 387개 색상 점으로 맞춘 두 주기가 약 11.3일과 214일임을 기록했다. 온도와 별의 대응 및 식의 기하 가정이 필요한 자동채점 조건도 표시했다. [2차 원문과 검산](intake/contest-archive/usaaao-2015-t2-stored-archive.sources.json)

USAAAO 2016년 1차 34문항을 공식 정답표와 대조했다. 18번은 공식 무효 처리 사실을 기록했다. 2번 타원 면적은 선택지에 정답이 없고, 5번의 원운동 질량은 약 71.23억 태양질량으로 공식 답의 두 배다. 7번도 주어진 높이로 계산한 속도 변화 약 2,457 m/s가 공식 선택지와 달라 자동채점에서 제외했다. [1차 원문과 정답](intake/contest-archive/usaaao-2016-t1-stored-archive.sources.json)

USAAAO 2016년 2차 14문항을 원문 배점 합계 139점과 대조했다. 저장된 공식 해설이 없어 직접 계산한 기준값과 가정을 기록했다. 시선속도 극값의 이심률 문제, 두 식의 극소값에서 평상시 광도를 묻는 문제, 서로 다른 필터의 영점 없이 등급을 묻는 문제는 추가 정보가 필요해 자동채점에서 제외했다. [2차 원문과 독립 검산](intake/contest-archive/usaaao-2016-t2-stored-archive.sources.json)

USAAAO 2017년 1차 저장본의 31문항을 모두 대조했다. 정답이 포함된 지문은 답 표기와 해설을 제거할 범위를 표시했다. 27번은 단위 오류로 주최 측이 채점에서 제외한 사실을 남겼고, 쌍성의 거리 문제는 앞선 온도·반지름 답을 사용하면 약 259 pc로 선택지 범위를 벗어나 자동채점에서 제외했다. 10·11번은 보관 위치만 기록했다. [1차 원문과 정답](intake/contest-archive/usaaao-2017-t1-stored-archive.sources.json)

USAAAO 2017년 2차 9문항의 원문, 배점 총 90점, 문제지 안에 포함된 해설을 대조했다. 일일문제용 지문 범위에서 해설을 빼고, 8번은 해설 표기 뒤 페이지에 있는 원본 도표까지 연결했다. 이 문항은 방출 속도에 따라 궤도가 열린 형태가 되어 가장 먼 지점이 없을 수 있다는 조건을 보완했다. [2차 원문과 배점](intake/contest-archive/usaaao-2017-t2-stored-archive.sources.json)

USAAAO 2018년 1차 객관식 30개를 대조했다. 1번은 중심 별의 질량이 지문에 없고 4번은 카펠라를 천정에 둔 공식 해설이 기준 적위와 달라 자동채점에서 제외했다. 카펠라 질량 문제는 답이 같은 2019년 판본과 연결하고 각 판본의 원래 선택지를 기록했다. [1차 원문과 정답](intake/contest-archive/usaaao-2018-t1-stored-archive.sources.json)

USAAAO 2018년 2차 14문항을 배점 총 100점과 대조했다. 태양과 지구 사이 거리의 지문 단위 오기를 기록했고, WASP-14b는 원본 그래프에서 시선속도 극값을 읽어 이심률 0.09645를 재현했다. 공식 해설에 풀이가 빠진 수알로킨·로타네브 문제는 별 사이 거리 47.02 pc와 로타네브에서 보이는 수알로킨과 태양의 밝기 비 약 53.7을 직접 계산했다. [2차 원문과 배점](intake/contest-archive/usaaao-2018-t2-stored-archive.sources.json)

USAAAO 2019년 1차 객관식 30개를 원문 선택지와 대조했다. 퀘이사 문항의 광도 거리로 계산한 값은 태양 광도의 약 3.78조 배로 원문 B에 해당한다. 공식 해설의 B 옆 숫자는 원문 A의 숫자다. 24번은 수평면과 지형상 보이는 지평선 어느 쪽을 기준으로 해도 공식 D와 맞지 않아 자동채점에서 제외했다. [1차 원문과 정답](intake/contest-archive/usaaao-2019-t1-stored-archive.sources.json)

USAAAO 2019년 2차 11문항을 배점 총 153점과 대조했다. 10번은 전체 25점과 소문항 합계 30점이 일치하지 않아 두 값을 보존했다. 백조자리 X-1의 강착원반은 해설이 사용한 반지름 관계로 계산하면 스핀 약 0.610이지만 지문 식을 그대로 적용하면 허용 범위를 벗어난다. [2차 원문과 배점](intake/contest-archive/usaaao-2019-t2-stored-archive.sources.json)

USAAAO 2020년 1차 객관식 30개를 원문과 대조했다. 16·17·24·30번은 주최 측이 무효 처리했고, 16·17번이 요구하는 그래프도 저장 문제지에 없다. 23번은 지문에 적힌 반지름 1 km가 계산한 사건의 지평선 반지름 약 68.52 km보다 작아, 공식 풀이의 뉴턴 역학 계산값을 보존하고 자동채점에서 제외했다. [1차 원문과 정답](intake/contest-archive/usaaao-2020-t1-stored-archive.sources.json)

USAAAO 2020년 T2·T3 저장본을 페이지별로 대조했다. 두 문제지에 배점 175점의 12문항이 있고, 11개는 원문과 해설을 공유한다. TRAPPIST-1d 문제는 두 판본에서 입력 질량이 달라 각각 약 0.600 m/s와 0.849 m/s로 계산하고 고유 문항 ID를 부여했다. 화성 문제의 원궤도 모형에서는 2020년 5월 말과 12월 말에 모두 구각이 생긴다. 별의 거리 표는 기하학적 연주시차와 소광 보정이 적용되는 광도 거리를 구분했다. 태양 흑점 문제는 공식 해설이 지문과 반대 방향으로 제시한 면적비를 확인해 두 비율을 모두 기록했다. [T2 원문과 배점](intake/contest-archive/usaaao-2020-t2-stored-archive.sources.json) · [T3 원문과 배점](intake/contest-archive/usaaao-2020-t3-stored-archive.sources.json)

USAAAO 2021년 1차 객관식 30개를 검토했다. 9번 공식 풀이는 원문에 주어진 성단의 각지름을 반지름으로 사용해, 원문대로 계산한 속도 약 1,088 m/s와 공식 답 약 771 m/s를 함께 기록하고 자동채점에서 제외했다. 27번은 시험 당일 선택지에 정답이 없어 주최 측이 무효 처리한 사실을 남겼다. [1차 원문과 정답](intake/contest-archive/usaaao-2021-t1-stored-archive.sources.json)

USAAAO 2021년 2차 10문항을 공식 180점 채점표에 연결했다. 위성 분리 문제는 지문의 두 물체 질량이 같아 공식 풀이에서 사용한 부등호를 바로잡고, 상대속도의 기준에 따른 두 풀이를 기록했다. 초기 우주 문제는 공식 추정 200초에서 등식 우변이 약 13.15이며, 등식의 수치해는 약 172초다. [2차 원문과 배점](intake/contest-archive/usaaao-2021-t2-stored-archive.sources.json)

USAAAO 2022년 1차 객관식 30개를 원본 은하 사진, 별자리 지도, 잡음 분포도와 쌍성 광도곡선까지 대조했다. 쌍성은 원본 광도곡선의 두 극소점으로 공전 주기 약 8.4년과 질량 약 45.94 태양질량을 계산했다. 15번의 별 수명은 지문 조건만으로 질량의 거듭제곱을 정할 수 없어 공식 풀이의 질량–광도 가정을 기록하고 자동채점에서 제외했다. [1차 원문과 정답](intake/contest-archive/usaaao-2022-t1-stored-archive.sources.json)

USAAAO 2022년 2차 9문항을 공식 200점 채점표에 연결했다. 뢰머 문제의 광속은 지구의 공전만 반영하면 약 4.79억 m/s이고, 목성 속도의 시선 성분까지 반영하면 약 4.39억 m/s다. 제임스웹 우주망원경 문제에는 궤도면 안팎의 복원력이 달라 등속 원운동을 적용하려면 별도 가정이 필요하다고 기록했다. [2차 원문과 배점](intake/contest-archive/usaaao-2022-t2-stored-archive.sources.json)

USAAAO 2023년 1차 객관식 30개를 원본 별자리 지도와 찰스강 지도까지 대조했다. 12번은 PDF 텍스트 추출에서 분수 순서가 바뀌지만 원문에 표시된 거리는 근일점 거리의 5/2배다. 이 거리 바깥의 체류 시간은 69.10%다. 21번의 쌍성 질량에는 최대 투영 간격을 궤도의 긴반지름으로 보는 원궤도 가정을 명시했다. [1차 원문과 정답](intake/contest-archive/usaaao-2023-t1-stored-archive.sources.json)

USAAAO 2023년 2차 서술형 9개를 공식 240점 채점표에 연결했다. 백색왜성 문제는 지문과 해설의 축퇴압 계수가 달라 두 식의 밀도 계수를 모두 기록했다. 혜성은 황도면을 두 번 통과해 두 교점의 적경·적위 변화율을 각각 계산했다. 별을 추적하는 배의 최적 경로는 20시간 45.35초로 재현했다. [2차 원문과 배점](intake/contest-archive/usaaao-2023-t2-stored-archive.sources.json)

USAAAO 2024년 1차 객관식 30개를 검토했다. 23번과 30번은 주최 측에서 무효 처리해 원문 위치와 난이도만 보존했다. 12번은 햇빛이 통로 바닥 중앙에 닿는 시간을 약 161초, 바닥 어느 곳이든 닿는 시간을 약 189초로 계산했다. 8번은 원반 중력장에 구대칭 근사를 적용한 조건을 남기고 자동채점에서 제외했다. [1차 원문과 정답](intake/contest-archive/usaaao-2024-t1-stored-archive.sources.json)

USAAAO 2024년 2차 서술형 8개를 공식 225점 채점표에 연결했다. 별이 정십이면체 꼭짓점 20개에 놓인 그림의 모형에서는 가장 가까운 다섯 별을 포함하는 각반경이 37.38°다. 지문의 12개를 면 중심 방향으로 해석하면 63.43°가 된다. 태양 아날렘마 문제에도 지문 정의에 맞춰 춘분에서 황경이 0이 되도록 보정한 식을 남겼다. [2차 원문과 배점](intake/contest-archive/usaaao-2024-t2-stored-archive.sources.json)

USAAAO 2025년 1차 객관식 30개를 원본 도표와 공식 풀이에 연결했다. 20번의 공식 풀이에 적힌 식과 UTC를 그대로 적용하면 경도는 동경 43°다. 선택지에는 서경만 있어 자동채점에서 제외했다. 21번에서는 두 별이 동시에 지평선 위에 있다는 조건을 적용해 위도 한계를 남위 55.25°와 북위 55.02°로 계산했다. [1차 원문과 정답](intake/contest-archive/usaaao-2025-t1-stored-archive.sources.json)

USAAAO 2025년 2차 저장지의 180점을 대조했다. 태양돛 모형의 이동 시간은 주어진 조건에서 약 16.67일이다. 성단 문제에는 태양 대비 철 원자 수 비율과 태양 철 함량을 가정한 절대 비율을 함께 기록했다. 공식 해설의 중력 조우 모형과 별 표면이 실제로 닿는 모형은 충돌 시간 추정이 달라 두 조건을 문항에 남겼다. [2차 원문과 배점](intake/contest-archive/usaaao-2025-t2-stored-archive.sources.json)

USAAAO 2026년 1차 객관식 30개를 공식 풀이 및 원래 선택지와 대조했다. 목성 통과에 해당하는 밝기 변화는 약 0.0115등급, 첫 접촉부터 마지막 접촉까지는 약 32.64시간이다. 소행성대 그래프의 화살표는 목성과 5:2 공명을 이루는 약 2.82 AU에 해당한다. [1차 원문과 정답](intake/contest-archive/usaaao-2026-t1-stored-archive.sources.json)

USAAAO 2026년 2차 서술형 9개를 공식 300점 채점표와 대조했다. 아크룩스와 미모사의 원문 좌표로 계산한 거리는 39.77광년이다. 상대론 문항의 신호 배점은 소문항을 합산한 27점으로 맞췄다. 중성자별의 중력파 식은 원문에서 정한 위상에 따른 코사인 항을 기록했다. [2차 원문과 배점](intake/contest-archive/usaaao-2026-t2-stored-archive.sources.json)

USAAAO 2026년 3차 이론 6개를 공식 260점 채점표와 대조했다. 두베의 세차 문제는 좌표 회전으로 적위 약 45.441°와 적경 13시간 32분을 재현했다. 달의 조석 지연각 약 2.451°와 일정한 지연각 모형으로 거슬러 계산한 15.56억 년을 구분해 기록했다. 중성미자 배경 문제에는 이전 답을 일관되게 사용했을 때 점수를 인정하는 공식 오류 이월 기준을 붙였다. [이론 출처와 배점](intake/contest-archive/usaaao-2026-t3-stored-archive.sources.json)

USAAAO 2026년 3차 자료분석·관측 6과제를 공식 230점 채점표에 연결했다. 초신성의 밝기와 주변 물질 밀도 지수는 각각 약 −0.974와 −1.808로 재현했다. 최근접 거리를 최원거리로 나눈 비는 약 0.147이고 공식 풀이의 6.8은 그 역수다. 망원경 시야는 별의 그림 속 이동량을 측정했을 때 약 0.694°이고 채점표의 반지름 근사는 약 0.674°다. [문제지와 세부 배점](intake/contest-archive/usaaao-2026-t4-stored-archive.sources.json)

OWAO 2022년 이론 8개를 공식 80점 채점표와 대조했다. 북극에서 보이는 위성은 뜰 때와 질 때 도플러 편이가 약 ±5.01 kHz다. 제임스 웹 망원경 문항은 주어진 파장 범위의 광자 비율 89.13%를 계산하고 도달률 시간 지연 가정에 따른 값도 기록했다. 성운 문항은 낮과 밤의 온도비가 2일 때 직접광과 산란광의 비가 15임을 확인해 채점표의 16 표기와 거리 추정의 모델 의존성을 문항에 남겼다. [2022년 이론 출처와 배점](intake/contest-archive/owao-2022-t-stored-archive.sources.json)

OWAO 2023년 이론 9개를 총 100점으로 대조했다. 별의 고유운동·시차·도플러 편이로 2만 년 뒤 시선속도 약 −80.5 km/s를 계산했다. 외계 행성의 최대 각거리 약 0.739초각과 망원경의 회절 한계 약 0.147초각을 비교했다. 정지주기 위성의 지상 궤적은 케플러 방정식과 지구 자전을 적용해 공식 그림과 대조했다. [2023년 이론 출처와 배점](intake/contest-archive/owao-2023-t-stored-archive.sources.json)

OWAO 2024년 이론 9개를 공식 180점 채점표와 대조했다. 두 별의 겉보기 각거리가 절반이 되는 시점은 주어진 속도로 계산하면 약 5만 7,640년과 14만 6,027년 뒤다. 지구 온도 과제는 균일 열 재분배 약 1,626 K와 태양 직하점 약 2,300 K의 계산 조건을 기록했다. 목성 문항에서 태양 적경 174.5°를 시·분 단위로 읽으면 약 11시간 38분이다. [2024년 이론 출처와 배점](intake/contest-archive/owao-2024-t-stored-archive.sources.json)

OWAO 2025년 이론 8개의 문제지와 채점표 160점을 대조했다. 겨울철 대삼각형의 세 별이 동시에 지평선 위에 올 수 있는 지표 면적 비율 97.46%를 계산했다. 연주광행차 문항의 표면밝기 식에서 부호가 인쇄 수치와 달라 올바른 식을 기록했다. 우주선 궤도는 벡터로 다시 계산해 목성 궤도 위 교차점의 높이 0.541 AU를 재현했다. [2025년 이론 출처와 배점](intake/contest-archive/owao-2025-t-stored-archive.sources.json)

OWAO 2022년 실기 4개와 2023년 실기 3개를 각각 80점과 60점으로 대조했다. 칼라크물 지도는 문제 PDF에서 1,400×1,000 픽셀 원본을 꺼내 방위각을 측정했다. 북쪽 탑 방향의 태양 적위 상한 약 20.13°는 하짓날의 23.4°에 미치지 않는다. 포르낙스 은하단 가로·세로 크기는 해설에 제시된 거리와 각도로 다시 계산하면 약 1.40과 1.01 Mpc다. 2023년 시베리아 금환일식의 태양 고도는 채점표의 근삿값과 별도 예보 4.1°를 대조했다. [2022년 실기 출처와 배점](intake/contest-archive/owao-2022-practical-stored-archive.sources.json) · [2023년 실기 출처와 배점](intake/contest-archive/owao-2023-practical-stored-archive.sources.json) · [일식 예보](https://www.eclipsewise.com/solar/SEprime/2101-2200/SE2120Jul25Aprime.html)

OWAO 2024년 실기 3개의 채점표를 총 60점으로 대조했다. 원문 그래프와 상수로 균시차 범위를 지구 약 −16.44~14.21분, 화성 약 −39.93~51.08현지분으로 재계산했다. 근일점 경도의 정의가 달라도 감점하지 않는 공식 규칙을 확인했다. 소행성 측광과 천체 위치 계산에 필요한 참가자용 데이터는 확인 대기다. [2024년 실기 출처와 배점](intake/contest-archive/owao-2024-practical-stored-archive.sources.json)

OWAO 2025년 실기의 세 과제와 공식 채점표 60점을 대조했다. 저장 PDF에 실린 초신성 분석 문제를 목록과 JSONL에 추가했다. 백색왜성 보정·관측치 표, 월식 표와 초신성 CSV의 출제기관 공개 링크를 확인했다. 파일을 열람할 수 없어 세 과제에 잠정 난이도를 부여했다. [2025년 실기 출처와 배점](intake/contest-archive/owao-2025-practical-stored-archive.sources.json) · [대회 자료 아카이브](https://astroedu.ru/hq/problems/owao)

IOAA 2007년 자료분석 3개와 관측 7개를 대조했다. 태양계 과제의 365일 위치표를 대회 편찬본에서 찾아 기하학적 지평선 기준으로 목성이 가장 오래 보이는 날짜인 2월 3일을 재현했다. 옛 채점표의 이각과 원문 좌표에서 계산한 실제 각거리를 함께 기록했다. 자료분석의 문제지와 채점표는 총점이 20점으로 같고, 개별 과제 배점은 다르다. 갈릴레이 위성의 원본 애니메이션은 확인 대기다. [2007년 출처와 배점](intake/contest-archive/ioaa-2007-practical-stored-archive.sources.json) · [365일 위치표](https://astroarena.github.io/astroarena/olympiads/ioaa/compilation%202007-2012/ioaa_2007-2012.pdf#page=26)

IOAA 2008년 자료분석 3개와 관측 2개를 총 550점으로 대조했다. 처녀자리 은하단의 가중평균 거리는 15.765 Mpc, 허블 시간은 13.57 Gyr다. 루비듐–스트론튬 자료로 운석 두 종류의 나이와 회귀 오차를 다시 계산해 채점표의 서로 다른 오차 표기를 기록했다. 망원경 CCD 과제의 식별 점수는 같은 회차 참가자 중 최다 식별 개수에 비례한다. [2008년 출처와 배점](intake/contest-archive/ioaa-2008-practical-stored-archive.sources.json)

IOAA 2009년 자료분석 2개와 관측 3개를 총 320점으로 대조했다. CCD 문제의 50×50 픽셀 표를 대회 합본에서 확보해 별 2·5의 등급 9.93과 11.40을 재현했다. 금성 궤도의 반장축은 0.7234 AU, 이심률은 0.00690으로 계산했다. 원본 성도와 관측 채점의 각도·등급 오차 구간을 문항별로 연결했다. [2009년 출처와 배점](intake/contest-archive/ioaa-2009-practical-stored-archive.sources.json) · [CCD 픽셀 표](https://raw.githubusercontent.com/bunchofcellulose/aoxiv/HEAD/static/aoxiv/ioaa/2009/da.pdf#page=6)

IOAA 2010년 자료분석 2개와 관측·조립 7개를 대조했다. 보관 관측 파일 두 쌍의 문제지와 해설 페이지가 일치하며 두 파트가 공유한 과제 위치 5개는 같은 ID로 연결했다. CCD 영상의 두 노출 시각 차는 1,087.1초다. 맥동변광성 KZ Hydrae 문제의 V·R 대역 표본 36개씩으로 검증별 등급 차이의 산포를 다시 계산했다. 플라네타륨 채점표의 별자리 목록은 국제천문연맹 경계 자료와 일치하지 않아 수동 검토 대상으로 표시했다. [2010년 출처와 배점](intake/contest-archive/ioaa-2010-practical-stored-archive.sources.json) · [중복 PDF 대응](intake/ioaa/2010-practical-equivalent-pdf-ranges.json)

IOAA 2011년 자료분석 2개, 야간 관측 2개, 플라네타륨 2개를 총 150점으로 대조했다. 식쌍성의 세 번째 극소 시각은 공식 식에서 HJD 2455806.5733이다. 은하 회전 속도는 채점표에 제시된 측정값으로 계산하면 약 176 km/s다. 화성 플라네타륨에서 폴룩스의 하중천 고도는 관측자 위도와 상중천 고도로부터 약 −74°로 계산된다. 세 수치와 보관 해설의 차이를 기록했다. [2011년 출처와 배점](intake/contest-archive/ioaa-2011-practical-stored-archive.sources.json)

IOAA 2012년 자료분석 2개와 두 야간 관측의 10개를 대조했다. 소행성 관측 채점표는 B일과 C일의 자료를 바꿔 사용했다. 원문에서 다시 계산한 비교별 소광 회귀 잔차는 B일 0.0045등급과 C일 0.0571등급이다. 세페이드 거리 19.10 Mpc와 18.43 Mpc를 재현했다. 야간 관측은 원본 성도 6장과 정답 허용 범위를 확인했고, 대문항 배점은 확인되지 않았다. [2012년 출처와 배점](intake/contest-archive/ioaa-2012-practical-stored-archive.sources.json)

IOAA 2013년 자료분석 4개와 관측 3개를 대조했다. 야외 관측과 실내 관측에 실린 같은 극축 정렬 과제는 한 ID를 공유한다. 자료분석 문제지와 해설의 11개 페이지 이미지가 일치한다. 히아데스 식별 문제는 9개 별의 확인·등급 추정 기준을 더하면 9점이고, 채점표의 표기 배점은 18점이다. 촬영본의 정답 표시와 배점 차이를 기록했다. [2013년 출처와 배점](intake/contest-archive/ioaa-2013-practical-stored-archive.sources.json) · [PDF와 중복 문항 확인](intake/ioaa/2013-practical-equivalent-pdf-ranges.json)

IOAA 2014년 자료분석 3개, 야외 관측 7개와 플라네타륨·성도 11개를 대조했다. 열역학 문제의 연결 해설 파일은 다른 굴절 문제를 다루고 있어 같은 회차 합본에서 대응 페이지를 찾았다. 미자르 문제는 보관 해설이 다른 별 무리를 쓰며, 문제지 좌표로 다시 구한 각거리는 109.17°다. 야외 관측 7개는 공식 배점 확인 대기다. [2014년 원문과 배점](intake/contest-archive/ioaa-2014-practical-stored-archive.sources.json)

IOAA 2015년 20과제와 2016년 13과제를 대조했다. 2015년 세페이드 거리 해설에서 계통속도 제거와 기준 플럭스 수치에 수정이 필요하다. 같은 해 망원경 관측은 문제지와 보관 채점 예시의 배점 차이를 기록했다. 2016년 관측은 문제지에 적힌 배점과 5분 이후 망원경 지향 감점 규칙을 기록했다. 2016년 자료분석은 주어진 값으로 지구–태양 거리 약 1억 4,340만 km와 허블상수 약 58.45 km/s/Mpc를 다시 계산했다. [2015년 원문과 배점](intake/contest-archive/ioaa-2015-practical-stored-archive.sources.json) · [2016년 원문과 배점](intake/contest-archive/ioaa-2016-practical-stored-archive.sources.json)

IOAA 2017년 자료분석 2개와 관측 9개를 저장했다. 세페이드 과제의 D1.1·D1.3 배점이 문제지와 채점표에서 달라 양쪽 배점을 기록했다. 2017년 관측은 별도 공식 채점표를 확인하지 못해 배점 수치를 비워 두었다. 2018년은 자료분석 2개와 관측 6개다. 자료분석 D1의 75점 중 12점은 채점표에서 삭제되어 유효 배점 63점을 함께 기록했다. D2의 관측값으로 공전주기 83.14일과 시선속도 반진폭 44.63 km/s를 재현했다. [2017년 원문과 배점](intake/contest-archive/ioaa-2017-practical-stored-archive.sources.json) · [2018년 원문과 배점](intake/contest-archive/ioaa-2018-practical-stored-archive.sources.json)

IOAA 2019년 자료분석 2개, 야간 관측 5개와 대체 관측 2개, 플라네타륨 3개를 저장했다. 표준 과제 배점은 총 300점이다. 공식 사이트의 자료분석 해설 링크는 빈 답안지였고, 별도 출제진 채점표와 보관 편집본에서 원문·도표와 부분점수를 대조했다. 삼중성의 외부 질량비 0.621을 다시 계산했다. 플라네타륨 2번의 방위각은 문제지와 채점표의 기준점이 180° 달라 채점 검토로 표시했다. [2019년 원문과 배점](intake/contest-archive/ioaa-2019-practical-stored-archive.sources.json)

GeCAA 2020년 자료분석 3개와 관측 4개를 총 200점으로 대조했다. 소행성 원문에 적힌 시차 기준선은 지구 지름이고 해설 계산은 지구 반지름을 쓴다. 해설의 각도 규약으로 다시 맞춘 공전주기는 5.11년이다. 전천 관측의 지문 세부 배점 합은 28점이지만 출제기관 채점 내보내기에는 1점씩 26개 표적이 지정되어 있다. 탈린 성도의 잘못 고른 행성별 감점과 0점 하한을 기록했다. [2020년 원문과 배점](intake/contest-archive/ioaa-2020-practical-stored-archive.sources.json)

IOAA 2021년 자료분석 2개, 태양 관측 1개, 플라네타륨 17개를 총 300점으로 대조했다. 별·외계행성 표의 시그마 클리핑으로 38→34→29→24개를 재현하고 두 그룹의 사분위수와 중앙값을 확인했다. 태양 분출 해설은 511 km/s를 511 m/s로 사용했다. 같은 속도에서 양성자와 알파 입자의 에너지는 약 1.36 keV와 5.41 keV다. 플라네타륨의 25장짜리 원본 투영 자료를 확보해 관련 14문항을 재평가했다. 10번 슬라이드에 M16의 별자리를 뱀자리로 바꾸는 시험 중 정정이 있어 1.9번에 연결했다. [투영 자료와 문항 대응](intake/ioaa/2021-planetarium-projection-evidence.json) · [수정 난이도](rereview-added/ioaa-2021-planetarium.jsonl) [2021년 원문과 배점](intake/contest-archive/ioaa-2021-practical-stored-archive.sources.json)

IOAA 2022년 자료분석 2개와 주·야간 관측 9개를 총 295점으로 대조했다. 중력파 문제의 보관 예비 해설과 최종 문제지는 데이터 개수와 배점이 다르다. 은하 문제의 예비 해설과 최종 채점표 사본은 좌표계 방향이 다르다. 야간 O3·O4는 배점과 문항 구성이 다른 대체 시험의 채점표가 보관되어 있다. 주간 O8의 지문은 누락된 별 2개를 언급하고, 문제지의 번호와 채점표는 3개를 지정한다. 해당 채점 상태와 보조 출처를 문항별로 기록했다. [2022년 원문과 배점](intake/contest-archive/ioaa-2022-practical-stored-archive.sources.json)

IOAA 2023년 자료분석 2개와 관측·플라네타륨 7개를 총 250점으로 대조했다. 자료분석 분할 PDF 2개와 관측 해설 파일 7개의 페이지 이미지를 해당 합본·문제지와 대조했다. TRAPPIST-1e의 주기는 공식 해설에 166.4시간으로 적혀 있고, 제시된 회합 주기로 계산하면 146.4시간이다. 현장 영상이나 별도 성도가 필요한 관측 과제는 표시했다. [2023년 원문과 배점](intake/contest-archive/ioaa-2023-practical-stored-archive.sources.json) · [2023년 분할 PDF 대응](intake/ioaa/2023-practical-equivalent-pdf-ranges.json)

IOAA 2024년 자료분석 2개, 관측 5개, 플라네타륨 2개를 대조했다. 총 300점이며 플라네타륨 원점수 20점은 공식 환산 후 75점이다. D2의 a·b 배점은 문제지 25·15점, 해설 20·20점이다. 관측 망원경의 테이블별 표적과 플라네타륨 원본 상영을 확인할 수 없는 3개 과제를 표시했다. 자료분석 분할 PDF 4개의 텍스트와 페이지 이미지가 합본과 일치한다. 별도 공식 채점표에서 그래프 면적·눈금·단위 감점과 문항별 세부 배점을 확인했다. [2024년 원문과 배점](intake/contest-archive/ioaa-2024-practical-stored-archive.sources.json) · [2024년 자료분석 공식 채점표](https://cdn.ioaastrophysics.org/assets/IOAA%20problems/17th%20IOAA%202024/Data%20Analysis%20Marking%20Scheme%20rules%202024%20IOAA.pdf) · [분할 PDF 페이지 대응](intake/ioaa/2024-practical-equivalent-pdf-ranges.json)

IOAA 2025년 자료분석·관측·그룹 과제 10개의 총점은 450점이다. 문제와 해설의 분할 PDF 17개는 원본과 페이지 이미지가 일치해 같은 문항으로 연결했다. OP01·OP02·OT01·OT02는 공식 정적 도표와 배점을 대조했고, 돔 투영이나 관측 영상 원본이 필요한 과제는 잠정 상태로 표시했다. [실기 과제 원문과 배점](intake/contest-archive/ioaa-2025-practical-stored-archive.sources.json) · [분할 PDF 페이지 대응](intake/ioaa/2025-practical-equivalent-pdf-ranges.json)

EuPhO 2017~2026년 이론 30문항을 다시 평가했고 실험 과제 26개를 추가했다. 번호 누락과 새로 발생한 중복 ID는 0개다. 2017년 진동 밧줄의 기존 아카이브 ID는 동일 문항을 가리키므로 두 ID의 난이도 판단과 원본 근거를 일치시켰다. 2017년 이론 두 문항과 실험 한 문항은 공식 총점과 해설을 확인했고, 세부 배점표는 확보하지 못했다. 2020·2021년은 온라인 실험 인터페이스와 공식 해설을 확인했으며 실행 검증이 남아 있다. 2019·2022·2026년 공통 실험지에서 독립 과제를 각각 5·3·7개로 등록했다. 2026년 장비 손상 감점은 전체 시험에 한 번 적용한다. [이론 재평가](rereview/eupho-theory.jsonl) · [이론 원본과 배점](rereview/eupho-theory.sources.json) · [회차별 대조표](contest-paper-coverage.csv)

BAUPC 1995~2004년 보관 10회분 60문항을 원문과 공식 해설로 재평가했다. 1995년 1·2번의 기존 아카이브 ID 두 개는 해당 문항과 동일한 판단값으로 연결했다. 원문에서 대문항당 10점을 확인했다. 1995년 LC 회로와 1996년 정육면체 회로에 필요한 도표가 보관 문제지에서 빠져 있어 공식 해설에서 토폴로지를 확인하고 도표 확인 플래그를 남겼다. 1997년 5번의 개정 해설은 출제기관에서 링크를 확인했고 파일 확보가 남아 있다. [재평가 JSONL](rereview/baupc-theory.jsonl) · [문항별 출처와 채점 주의사항](rereview/baupc-theory.sources.json) · [출제기관 아카이브](https://liquids.seas.harvard.edu/oleg/competition/prev.html)

WoPhO의 2011~2013년 보관 36문항을 재평가했다. 2011·2012년 결선 6문항과 선발 30문항의 원문과 도표를 확인했다. 20문항은 공개 해설을 연결했고 나머지 16문항은 원문과 도표로 재평가했다. 2012년 음향관 문항은 확대 스펙트로그램 두 장을 확인했고, 무지개 공식 해설에는 마지막 소문항의 풀이가 빠져 있다. 2013년 자기권 문항은 원문 소문항 합계인 9.5점을 사용했다. [재평가 JSONL](rereview/wopho-theory.jsonl) · [문항별 출처와 채점 주의사항](rereview/wopho-theory.sources.json) · [공개 아카이브](https://wopho.olimpicos.net/)

외트뵈시 대회 1949~2026년 저장본 45회분의 136문항을 모두 재평가했다. 회차별 문항 누락과 중복 ID는 0개다. 공식 해설 126문항을 연결했고, 1949년 4개와 1966년 3개는 원문을 읽어 평가했다. 1962~1965년, 1970년, 1987~1991년은 쾨말에 보존된 당시 해설을 대조했다. 2001년 모래의 열량 단위 오기, 2003년 원통 문항의 한국어 제목, 2004년 전자 운동 문항의 판본별 요구 범위를 기록했다. 2012년 꿰인 코일의 두 공식 전압값을 감는 방향 가정과 함께 기록했다. 2015년 렌즈와 2016년 초점 흐림 문항은 원본 사진의 눈금과 크기 비를 확인했다. 2023년 회절 문제의 파장은 출제기관 정정에 따라 격자 간격보다 짧아야 한다. 2025년 탐사선의 다리는 헝가리어 원문과 한국어 본문에서 두 개로 확인했고, 제목 수정 사항을 출처표에 기록했다. 2026년 3문항은 원문으로 평가했다. 주최 측은 2027년 1월호에 해설을 게재한다고 안내한다. [재평가 JSONL](rereview/eotvos-theory.jsonl) · [문항별 출처](rereview/eotvos-theory.sources.json) · [출제기관 공지](https://eik.bme.hu/~vanko/fizika/eotvos.htm)


OBF 보관 문제지 12회분의 서술형 96개를 문항별로 대조했다. 2006년은 출제기관 해설에서 문항당 6점을 확인했고, 2010·2011·2014·2016·2017년은 표지에서 문항당 10점을 확인했다. 2007년 공식 해설에는 숫자 배점이 없다. 2015년 표지의 2차 표기는 공식 일정과 답안지에서 3차로 확인했다. 2009년에는 경사각 누락, 충돌 문항의 질량 조건, 광자 유효 질량식의 차원 오류를 기록했다. 2016년 열역학 문항은 문제지의 융해열 상수 오류로 채점을 보류했다. 공식 소문항 배점 미확보 상태는 각 출처에 기록했다. [2006년 자료](intake/contest-archive/obf-2006-stored-archive.sources.json) · [2009년 자료](intake/contest-archive/obf-2009-stored-archive.sources.json) · [2015년 자료](intake/contest-archive/obf-2015-stored-archive.sources.json) · [2016년 자료](intake/contest-archive/obf-2016-stored-archive.sources.json)

TWPhO 2023~2025년 18문항은 회차별 150점을 원문과 공식 세부 채점표로 대조했다. 2023년 3번은 자유 피스톤 해제에 가역 조건을 동시에 적용하면 에너지 보존과 충돌한다. 2024년 1번 해설은 물어본 사거리 증가량 대신 최종 사거리를 제시했고, 6번의 벽 접촉 기준은 원형 단면에서 두 방향 변위를 합쳐 적용해야 한다. 2024년 5번은 질량 항이 복원된 수정 배점표를 사용했다. 2025년 6번은 사각 위상 격자의 고차 회절을 포함할 때 1차 효율이 공식 근사와 달라진다. 해당 차이를 문항별 채점 상태에 기록했다. [2023년 자료](intake/contest-archive/twpho-2023-stored-archive.sources.json) · [2024년 자료](intake/contest-archive/twpho-2024-stored-archive.sources.json) · [2025년 자료](intake/contest-archive/twpho-2025-stored-archive.sources.json)

TWPhO 2020~2022년 18문항도 회차별 150점을 대조했다. 2020년 에탈론 문항의 해설은 내부 굴절각을 외부 스크린 각도로 사용한다. 2021년 기타 줄 문항은 정상적인 전류를 계산할 폐회로가 빠져 있다. 2022년 원형 트랙 문항의 채점표는 마찰의 일에 에너지 소산량의 양의 부호를 사용한다. [2020년 자료](intake/contest-archive/twpho-2020-stored-archive.sources.json) · [2021년 자료](intake/contest-archive/twpho-2021-stored-archive.sources.json) · [2022년 자료](intake/contest-archive/twpho-2022-stored-archive.sources.json)

TWPhO 2016~2019년 24문항의 공식 소문항 배점을 대조했다. 2016년 스프링 문제의 첫 재접촉은 원문의 초기 조건과 위치식으로 다시 계산하면 약 0.53초이고, 채점표의 값은 0.26초다. 2017년 음의 미분 저항 문항은 C항 3점 표제와 4점 채점 행을 모두 기록했다. 2018년 합본의 중복 채점표는 문항 수에서 한 번만 집계했다. 2019년 수정 발진자 품질계수도 채점표의 수치와 주어진 공식의 대입 결과가 다르다. [2016년 자료](intake/contest-archive/twpho-2016-stored-archive.sources.json) · [2017년 자료](intake/contest-archive/twpho-2017-stored-archive.sources.json) · [2018년 자료](intake/contest-archive/twpho-2018-stored-archive.sources.json) · [2019년 자료](intake/contest-archive/twpho-2019-stored-archive.sources.json)

TWPhO 2010~2015년은 6회분 36개 ID와 문제지 표지의 대문항당 25점을 확인했다. 35문항의 원문과 도표를 읽어 난이도를 판단했고, 2011년 1번은 아카이브 위치와 배점만 기록했다. 이 기간의 공식 소문항 채점표는 찾지 못했다. 2011년 렌즈 문제의 두께 가정, 2012년 단차 충돌의 반발 조건, 2015년 퓨즈의 엄격한 임계값은 채점 주의사항에 포함했다. [2010년 자료](intake/contest-archive/twpho-2010-stored-archive.sources.json) · [2011년 자료](intake/contest-archive/twpho-2011-stored-archive.sources.json) · [2012년 자료](intake/contest-archive/twpho-2012-stored-archive.sources.json) · [2013년 자료](intake/contest-archive/twpho-2013-stored-archive.sources.json) · [2014년 자료](intake/contest-archive/twpho-2014-stored-archive.sources.json) · [2015년 자료](intake/contest-archive/twpho-2015-stored-archive.sources.json)

KPhE 2026년 제1회 73문항을 단계별 원문과 공식 답안으로 평가했다. 중급 2번은 주어진 충격량으로 두 물체가 충돌 뒤 분리될 수 없다. 전문가 5번은 거리만 주어져 자기장 크기를 유일하게 정할 수 없고, 학회의 정정 공지는 ②와 ③을 복수 정답으로 인정한다. [초급](intake/contest-archive/kphe-2026-1-t1a-stored-archive.sources.json) · [중급](intake/contest-archive/kphe-2026-1-t1b-stored-archive.sources.json) · [고급](intake/contest-archive/kphe-2026-1-t1c-stored-archive.sources.json) · [전문가](intake/contest-archive/kphe-2026-1-t1d-stored-archive.sources.json) · [학회 공지](https://kphe.kps.or.kr/notice/notice_detail/355)

KPhE 2025년 제2회는 네 과정 79개 문항 ID를 대조했다. 고급 1번은 아카이브 위치만 기록했고, 고급 3번은 학회의 전원 정답 정정에 따라 일일문제 채점에서 제외했다. 초급 15번은 비열의 SI 단위와 그램 기준 단위가 달라 사용 단위를 명시해야 한다. 회차·과정별 예상 문항 수와 빠진 문항 수를 대조표에 추가했다. [초급](intake/contest-archive/kphe-2025-2-t2a-stored-archive.sources.json) · [중급](intake/contest-archive/kphe-2025-2-t2b-stored-archive.sources.json) · [고급](intake/contest-archive/kphe-2025-2-t2c-stored-archive.sources.json) · [전문가](intake/contest-archive/kphe-2025-2-t2d-stored-archive.sources.json) · [학회 공지](https://kphe.kps.or.kr/notice/notice_detail/319) · [회차별 대조표](contest-paper-coverage.csv)

KPhE 2025년 제1회 79개 문항 위치를 확인했다. 중급 15번과 고급 9번은 등속 자석이 코일을 통과하는 같은 회로도와 선택지를 사용해 하나의 라벨로 연결했다. 고급 7번은 학회 정답지의 정정 표시를 확인했다. 전문가 5번은 유한한 마찰계수에서 접촉이 끊길 때까지 순수 구름을 유지할 수 없어 이상화한 구름 조건을 기록했다. [초급](intake/contest-archive/kphe-2025-1-t1a-stored-archive.sources.json) · [중급](intake/contest-archive/kphe-2025-1-t1b-stored-archive.sources.json) · [고급](intake/contest-archive/kphe-2025-1-t1c-stored-archive.sources.json) · [전문가](intake/contest-archive/kphe-2025-1-t1d-stored-archive.sources.json)

KPhE 2024년 제2회 네 과정 79개 문항 위치를 대조했다. 초급 4번은 법선 기준 굴절각과 입사 방향에서 꺾인 각을 구별해야 하고, 10번 공식 답안은 전자석 세기를 묻는 데 전지 극성 반전을 선택한다. 중급 7번은 아카이브 위치만 기록했다. 고급 17번은 눈금이 생략된 압력축으로는 등적 과정과 압력 두 배를 판정할 수 없다. [초급](intake/contest-archive/kphe-2024-2-t2a-stored-archive.sources.json) · [중급](intake/contest-archive/kphe-2024-2-t2b-stored-archive.sources.json) · [고급](intake/contest-archive/kphe-2024-2-t2c-stored-archive.sources.json) · [전문가](intake/contest-archive/kphe-2024-2-t2d-stored-archive.sources.json)

KPhE 2024년 제1회 네 과정 79개 문항 위치를 대조했다. 중급 11·18번의 정답지 정정을 반영했고, 중급 10번 열화상 사진으로 공기 온도나 의류의 온도 차이 원인을 판단할 수 없음을 기록했다. 초급 14번은 진폭에 따라 알짜힘 비교가 바뀌고, 고급 12번은 주극대와 부극대를 구별해야 한다. 고급 13번은 아카이브 위치만 기록했다. [초급](intake/contest-archive/kphe-2024-1-t1a-stored-archive.sources.json) · [중급](intake/contest-archive/kphe-2024-1-t1b-stored-archive.sources.json) · [고급](intake/contest-archive/kphe-2024-1-t1c-stored-archive.sources.json) · [전문가](intake/contest-archive/kphe-2024-1-t1d-stored-archive.sources.json)

KPhE 2023년 1·2회는 저장된 다섯 과정의 문항 110개를 대조했다. 하슬라랩에 남은 편집 문제지와 답안지의 문항 번호 및 정답을 저장 목록과 비교했다. 원래 스캔 첨부 파일은 등록된 SHA-256으로 확보할 수 없었다. 2회 중급 11번은 전류계 그림과 정답표가 다르고, 고급 9번은 뮤온 정지계에서의 이동거리 설명에 오류가 있어 채점을 보류했다. 이와 별도로 1회 고급 5번과 2회 중급 1번은 아카이브 위치만 기록했다. [1회 중급](intake/contest-archive/kphe-2023-1-t1b-stored-archive.sources.json) · [1회 고급](intake/contest-archive/kphe-2023-1-t1c-stored-archive.sources.json) · [2회 중급](intake/contest-archive/kphe-2023-2-t2b-stored-archive.sources.json) · [2회 고급](intake/contest-archive/kphe-2023-2-t2c-stored-archive.sources.json) · [2회 전문가](intake/contest-archive/kphe-2023-2-t2d-stored-archive.sources.json)

KPhC는 2015년 제2차 40문항과 2016~2022년 연 30문항씩 210문항을 대조했다. 편집 문제지의 문항 번호와 도표를 읽고, 공식 답안 보존본과 2020·2021년 원문 수식 발췌본의 SHA-256을 저장 기록과 비교했다. 네 문항은 아카이브 위치를 기록했다. 2015년 1교시 2번은 전원 득점 처리에 따라 일일문제 채점에서 제외했다. 2019년 7번은 ③ 또는 ④ 각각을 인정하며, 28번은 ①과 ⑤를 함께 선택해야 한다. 명시된 굴절률에서 반사가 남는 2018년 26번과 운동량 보존을 충족하지 않는 2020년 30번은 채점을 보류했다. [회차별 대조표](contest-paper-coverage.csv) · [공식 답안 근거](../../kphc_answer_provenance.md) · [2019년 문항 기록](intake/contest-archive/kphc-2019-t-stored-archive.sources.json) · [2020년 문항 기록](intake/contest-archive/kphc-2020-t-stored-archive.sources.json)

CPhO 2022년 4번의 회절 과제는 채점표의 배점이 따로 있어 독립 문항으로 분리했다. 2016년 8번은 저장 문제지에서 번호와 배점을 읽을 수 없고, 해설 제목과 시험 총점으로 확인한 값을 기록했다. 2020·2021년 일부 해설에는 세부 배점표가 없어 문제지와 출제기관 공개 자료에서 확인한 총점을 연결했다. [2016년 출처 목록](intake/contest-archive/cpho-2016-stored-archive.sources.json) · [2020년 출처 목록](intake/contest-archive/cpho-2020-stored-archive.sources.json) · [2021년 출처 목록](intake/contest-archive/cpho-2021-stored-archive.sources.json) · [2022년 출처 목록](intake/contest-archive/cpho-2022-stored-archive.sources.json)

CPhO 2009년 도파관 해설의 식 6과 9는 앞 식을 정리한 결과와 다르다. 2010년 7번은 완전한 해설 사본에서 빠진 4점을 복원했고, 8번의 마지막 풀이와 5·5점 배점은 2008년 PDF 끝에 섞인 쪽을 연결했다. 두 문항을 다시 평가했다. 2011년 4번의 가열기와 다공성 마개 과제는 별도 문항으로 분리했다. 2012년 4번의 두 공식 풀이에는 서로 다른 소문항 배점이 적용된다. [2009년 출처 목록](intake/contest-archive/cpho-2009-stored-archive.sources.json) · [2010년 출처 목록](intake/contest-archive/cpho-2010-stored-archive.sources.json) · [2010년 재평가](rereview-added/cpho-2010-recovered-rubrics.jsonl) · [2011년 출처 목록](intake/contest-archive/cpho-2011-stored-archive.sources.json) · [2012년 출처 목록](intake/contest-archive/cpho-2012-stored-archive.sources.json)

CPhO 2014년 보관 문제지와 해설은 같은 21쪽 PDF이며 서로 다른 스캔은 14장이다. 반복으로 누락된 본문과 풀이를 공개 중국어 사본에서 대조해 이론 8문항을 기록했다. 5번은 최초 장치 도표가 남아 잠정 라벨이며, 마지막 21쪽에 붙은 실험 조각은 첫 페이지와 회차를 확인하고 있다. [2014년 출처 목록](intake/contest-archive/cpho-2014-stored-archive.sources.json) · [누락 쪽 목록](intake/cpho/2014-scan-gap-index.json) · [출제기관 목록](https://cpho.pku.edu.cn/info/1053/1138.htm)

CPhO 2003·2004년은 문제지와 해설 파일의 SHA-256이 같은 합본이며 각각 6문항을 평가했다. 2003년 3번은 회전 회로 그림과 정답 연결표가 있지만 선택할 그래프 12개가 빠져 있다. 배점도 숫자로 인쇄돼 있지 않다. 2004년은 문제지의 총점 140점을 대조했다. 6번의 강성비 4:1 풀이를 그대로 연장하면 질점 사이 간격이 음수가 되는 구간이 있어 접촉 조건의 확인 전까지 채점을 보류한다. [2003년 출처 목록](intake/contest-archive/cpho-2003-stored-archive.sources.json) · [2004년 출처 목록](intake/contest-archive/cpho-2004-stored-archive.sources.json)

CPhO 2005·2006년 보관 문제지는 중국어 공개 풀이 사본과 대조했다. 2007년 보관 해설에는 배점이 표시돼 있지 않아 공식 배점을 대기 상태로 기록했다. 2008년은 배점이 적힌 문제지 사본에서 합계 140점을 확인했고, 헬륨과 안개상자 과제는 각각 11점과 14점으로 나눴다. [2005년 출처 목록](intake/contest-archive/cpho-2005-stored-archive.sources.json) · [2006년 출처 목록](intake/contest-archive/cpho-2006-stored-archive.sources.json) · [2007년 출처 목록](intake/contest-archive/cpho-2007-stored-archive.sources.json) · [2008년 출처 목록](intake/contest-archive/cpho-2008-stored-archive.sources.json)

JEE Main 2026년 1월 22일 1교시 37번은 계산한 렌즈 배율비가 선택지에 없어 NTA가 채점에서 제외했다. 같은 교시 47번은 코일의 자기 에너지 밀도를 정할 형상이나 부피가 빠져 있다. 1월 21일 2교시 31번은 액체 밀도가 같다는 조건만으로 두 표면장력이 같다고 결론 낼 수 없다. 관련 채점 상태와 근거를 문항별로 저장했다. [1월 21일 2교시 출처 목록](intake/contest-archive/jee-main-2026-january-t2-stored-archive.sources.json) · [1월 22일 1교시 출처 목록](intake/contest-archive/jee-main-2026-january-t3-stored-archive.sources.json)

JEE Main 1월 28일 1교시 43번은 최종 면적이 초기의 225%라는 값을 증가율로 표시했다. 문제에서 요구한 증가율은 125%다. 2교시 46번은 플라이휠의 질량 분포가, 48번은 자기 에너지가 주기 평균인지 최댓값인지 빠져 있다. [1월 28일 1교시 출처 목록](intake/contest-archive/jee-main-2026-january-t9-stored-archive.sources.json) · [1월 28일 2교시 출처 목록](intake/contest-archive/jee-main-2026-january-t10-stored-archive.sources.json)

JEE Main 2025년 1월 22일 1교시는 물리 25문항의 원문·도표를 NTA 최종 정답과 대조했다. 43번은 바닥 상태에서 들뜬 상태 순으로 묻는 드브로이 파장비에 역수가 정답으로 지정돼 있어 자동 채점을 보류한다. 27번은 정답표의 값이 일의 양이 아닌 공급 열량에 해당한다. [2025년 1월 22일 1교시 출처 목록](intake/contest-archive/jee-main-2025-t1-stored-archive.sources.json)

JEE Main 2025년 1월 24일 1교시에는 기체의 압력·절대온도 비례 조건, 단진동의 초기 위상과 전하에서 정사각형까지의 거리가 빠져 있다. 2024년 4월 9일 2교시 34번은 위상식의 전파 속도와 정답표가 사용하는 진공 광속이 다르다. 같은 회차의 39번은 그래프에 적힌 끝점 압력과 경로식이 충돌한다. [2025년 1월 24일 1교시 출처](intake/contest-archive/jee-main-2025-t5-stored-archive.sources.json) · [2024년 4월 9일 2교시 출처](intake/contest-archive/jee-main-2024-t20-stored-archive.sources.json)

AP Physics C 역학·전자기학 2023~2026년 공개 12회분의 서술형 40문항을 공식 문제지와 배점표에 연결했다. 40문항을 공식 문제지 본문과 배점표로 잠정 평가했다. 2023·2024년은 각 회차 15점씩 세 문항이고, 2025·2026년은 10·12·10·8점 네 문항이다. 공식 PDF의 도표는 연결 오류로 확인 대기 상태다. 2024년 역학 Set 1의 세 문항 페이지 범위를 수정했고, 2023년 전자기학 Set 2의 3번에서는 이상적인 RC 충전 에너지 곡선에 변곡점이 있지만 채점표는 아래로 굽는 곡선만 명시한다. 차이를 채점 보류 사유로 기록했다. [AP Physics C 문항 출처표](intake/ap/official-physics-c-public-frq-source-index.json) · [회차별 평가 현황](intake/ap/official-physics-c-public-frq-review-coverage.csv)

GPhO 2016년 T1·T2는 각각 RuPhOX 2018년 T6와 RuPhOY 2018년 T3의 기존 라벨에 연결했다. 2016년 T3은 문제지와 세부 배점 합계가 9점이며 공식 해설 제목에 11점으로 적혀 있다. 두 값을 모두 기록했다. [GPhO 출처 목록](intake/contest-archive/gpho-remaining-stored-archive.sources.json)

INPhO 2025년 T3은 공식 해설이 인정한 두 가지 축 배치를 기록했다. 2023년 T1은 연속 반발의 에너지 비율을 사용한 공식 풀이와 허용 범위를 연결했다. 2024년 T6은 혼합된 두 공명 차수의 판별을 별도 채점 항목으로 기록했다. 2017년은 저장본에 풀이가 포함돼 공식 문제 전용 링크를 연결했다. 2016년 T1·T5도 저장본에 답이 표시돼 있다. 2014년 3번은 간섭과 굴절률을 각각 독립 문항으로 나누고 공식 4점과 6점을 적용했다. [INPhO 출처 목록](intake/contest-archive/inpho-recent-stored-archive.sources.json)

2009년 59문항과 2010년 25문항을 객관식과 서술형으로 나눠 채점표에 연결했다. 2009년 A37은 공식 채점 제외로 표시했고, A27은 공식 정답이 한 면의 수직력 성분만 계산해 채점 보류 사유를 기록했다. 2008년 7문항은 출제기관 해설집과 대조했다. 2005년 11문항은 문제지와 배점을 확인했으며 공식 해설이 확보되지 않았다. [2009·2010년 출처 목록](intake/contest-archive/inpho-mixed-stored-archive.sources.json) · [2008년 출제기관 해설집](https://olympiads.hbcse.tifr.res.in/wp-content/uploads/2026/10/INPhO-2006-09.pdf#page=74)

BPhO Round 1은 2009~2015년 14개 문제지를 추가했다. 2015년 4번의 공식 정정 배점은 7·7·6점이고 4b 풀이 스캔은 누락됐다. 2012년 Section 2는 표지의 8개와 달리 문제지와 해설에 Q2~Q8 7개가 있다. 2010년에는 출제기관 해설 PDF에서 Q2~Q6 풀이를 확인할 수 없어, 해당 원문과 배점 및 잠정 채점 상태를 기록했다. 2009년과 2012년에 출제 수치와 과제가 같은 회로 문제는 기존 ID를 연결했다. [BPhO 출처 목록](intake/contest-archive/bpho-older-round-one-stored-archive.sources.json) · [2010년 공식 해설 PDF](https://www.bpho.org.uk/Papers/R1/BPhO_Paper2_2011_MS.pdf)

BPhO 2001~2008년의 합본 8개에서 과제 206개를 원문과 공식 손글씨 배점표에 연결했다. 2001년 축전기 전하 그래프와 2004년 가속도 그래프는 원문 조건과 충돌한다. 2006년 유도전압 문항의 런던 항목은 해설에만 자기장 방향이 제시돼 있다. 2007년 5번은 문제지 12·8점과 해설 10·10점을 모두 기록했다. 2002년 9번 c는 고립된 양전자가 광자 두 개로 붕괴한다는 전제가 전하 보존과 충돌해 채점을 보류한다. [2001년 출처 목록](intake/contest-archive/bpho-combined-stored-archive.sources.json) · [2002년 출처 목록](intake/contest-archive/bpho-2002-stored-archive.sources.json) · [2004년 출처 목록](intake/contest-archive/bpho-2004-stored-archive.sources.json) · [2006년 출처 목록](intake/contest-archive/bpho-2006-stored-archive.sources.json) · [2007년 출처 목록](intake/contest-archive/bpho-2007-stored-archive.sources.json)

BPhO 2025년 두 파트는 출제기관 원문과 채점표의 웹 열람본에서 대조했다. 27개 라벨 중 8개는 원본 그림 확인이 남아 있다. 카탈로그에 기록된 SHA-256을 출처에 보존했으며 이번 환경에서는 PDF 바이트를 받지 못했다. 제2파트 2a는 공식 해설의 방위각 계산식과 인쇄된 값이 맞지 않아 채점 보류 사유를 기록했다. 제1파트 q는 최고 속도에 정확히 도달하는 거리와 실용적인 속도 기준까지의 유한 거리를 구분했다. [2025년 출처 목록](intake/contest-archive/bpho-2025-web-stored-archive.sources.json)

Physics Bowl 2026년 23·44번은 공식 정답표가 인정한 두 보기를 기록했다. 49번은 부호가 잘못된 보기를 수정할 때까지 채점 대상에서 보류할 수 있도록 출처 목록에 표시했다. 6·37번은 확인 가능한 설명으로 잠정 평가했으며 원본 도표가 남아 있다. [Physics Bowl 2026 출처 목록](intake/contest-archive/physicsbowl-2026.sources.json)

Physics Bowl은 하슬라랩 카탈로그에 문제지가 있는 27회분 1,280문항을 확인했다. 27회분 모두 라벨이 있다. 2014·2025년 100개는 기존 라벨이다. 1994~2000년 280문항은 공식 정답표와 대조했고, 64개는 원본 도표 확인 전까지 잠정 라벨로 남겼다. 2015년 14개와 2016년 11개는 원본 도표 확인이 남아 있어 잠정 평가로 표시했다. 1994~2000년 자료는 Metrologic 문제지이고 2006년은 AAPT 허가를 명시한 PhysicsLAB 전사본이다. 1997년은 원래 링크가 열리지 않아 출처를 확인할 수 있는 사본을 연결했다. 2001~2005년과 2020년은 카탈로그에 문제지가 없다. [회차별 대조표](contest-paper-coverage.csv)

Physics Bowl 2008년 50문항을 AAPT 공식 해설과 정답표로 평가했다. 도표 대기였던 14개 중 13·31·36번은 공개 사본을 확인해 재평가했고, 11개는 도표 확보가 남아 있다. 14·15번에는 공통 원운동 도표가 필요하고, 37번 막대의 토크는 지문에 적힌 눈금만으로 계산할 수 있다. 30번 반사 위상은 수직 입사 조건을 명시해야 한다. [2008년 출처 목록](intake/contest-archive/physicsbowl-2008.sources.json) · [도표 사본과 원본 대조](intake/physicsbowl-figure-evidence/additional-figure-evidence.json)

Physics Bowl 2007년 50문항을 공식 문제지와 해설로 평가했다. 전사본에서 빠진 15·16번 공통 지문을 원본 4쪽에 연결했다. 11번은 저항력이 일정하다는 조건이, 42번은 도체 표면의 바깥쪽 극한 조건이 필요해 채점 보류 사유를 남겼다. 원본 도표가 필요한 11개도 표시했다. [2007년 출처 목록](intake/contest-archive/physicsbowl-2007.sources.json)

IPhO 실험 초기 61문항을 추가 평가해 저장 영어 실험 81문항의 ID를 모두 대조했다. 1995년 광학 문항은 세부 배점표의 8·2·1·9점을 적용했다. 1982년 두 실험은 공통 배점표의 8점과 12점을 적용했고, 편집상 이웃 문항과 해설이 붙은 페이지에는 표시 범위를 남겼다. 1998년과 2000년 두 문항은 별도 공식 해설이 저장 목록에서 확인되지 않아 그 상태를 기록했다. [1967~2023년 실험 출처 목록](intake/contest-archive/ipho-experiment-older.sources.json) · [최근 실험 출처 목록](intake/contest-archive/ipho-experiment.sources.json)

IZhO 이론 문제지의 1번은 각 회차에서 독립 문항 세 개로 분리했다. 2023년 1A와 2025년 1A·1B는 문제지와 해설의 배점이 다르다. 두 배점을 함께 기록했다. 2012년 1A의 도표와 1C의 수식은 저장 러시아어판에 연결했다. 2010년 이론 3번은 저장 공식 해설 범위 밖이고, 2010년 실험은 해설에 항목별 배점이 없다. 2022년 실험은 문제지에 실린 데이터로 푸는 독립 문제 두 개이며 각 10점이다. 2023년 실험의 응시자용 원본 데이터 별지는 확인 대기다. [IZhO 이론 1번 출처 목록](intake/contest-archive/izho-independent-stored-archive.sources.json) · [IZhO 이론 2·3번 출처 목록](intake/contest-archive/izho-theory.sources.json) · [IZhO 실험 출처 목록](intake/contest-archive/izho-experiment-stored-archive.sources.json)

RuPhOW 2023년 1번의 저장 PDF 세 언어판에는 답안지만 있어 주최 측 원문과 연결했다. 2021년 4번은 지문과 그림의 축 방향과 전류 단자가 달라 채점을 보류했다. RuPhOX 2021년 7번은 APhO 2018년 예비 5번과 장치, 수치, 과제 순서와 배점이 일치해 같은 난이도 ID를 사용한다. [RuPhOW 출처 목록](intake/contest-archive/ruphow-stored-archive.sources.json) · [RuPhOX 출처 목록](intake/contest-archive/ruphox-stored-archive.sources.json)

RuPhOX 2020년 4·7번은 저장 해설과 주최 측 해설 페이지에 지문만 있어 풀이 근거 미확인으로 기록했다. 2025년 기포 문항은 존재하지 않는 A15를 참조하고 밀도 단위에도 오타가 있다. RuPhOY 2012년과 2013년의 열대저기압 문항은 같은 원문을 사용한다. 2016년 에어하키 문항은 《200 More Puzzling Physics Problems》 P42의 도표와 두 과제에 일치한다. 두 사례 모두 원본 참조를 보존하고 난이도 ID를 재사용했다. [RuPhOX 출처 목록](intake/contest-archive/ruphox-stored-archive.sources.json) · [RuPhOY 출처 목록](intake/contest-archive/ruphoy-stored-archive.sources.json)

Physics Bowl 2006년 50문항은 AAPT 문제지 웹 보존본과 PhysicsLAB 전사본을 근거로 평가했다. 출제기관 정답표가 확인되지 않아 복원한 정답의 상태를 별도 필드에 기록했다. 8문항은 원본 도표 확인 전까지 잠정 라벨이다. 18번은 제동력 조건이 빠졌고, 24번은 물체를 세워 균형 잡는 난이도를 관성모멘트만으로 비교할 수 없어 채점을 보류했다. [2006년 출처 목록](intake/contest-archive/physicsbowl-2006.sources.json) · [AAPT 문제지 보존본](https://njsci.org/Physics/Bowl/PhysicsBowl_2006.pdf#page=1)

Physics Bowl 1994~2000년의 도표 대기 문항 64개와 2006년 8개에 원본 페이지와 그림 설명 근거를 연결했다. 1999년 20번은 보존 스캔에서 확인되는 보기 B와 전사본의 그래프 설명이 다르다. 2006년은 공개 해설에 선택지가 명시된 42개와 해설 결과가 원문 선택지와 일치하는 8개를 기록했다. 해당 도표 파일과 2006년 별도 공식 정답표는 확보 대기다. [초기 도표 근거](intake/physicsbowl-figure-evidence/early-question-figure-evidence.json) · [2006년 답안 근거](intake/physicsbowl-figure-evidence/physicsbowl-2006-worksheet-answers.json)

Physics Bowl 2022년 9번은 정답표가 가리키는 보기와 지문이 일치하지 않고, 50번은 기체에 한 일과 기체가 한 일의 부호가 바뀌어 있다. 2023년 22번은 라그랑주 점의 조건이 잘못 적혀 있다. 해당 문항의 채점 보류 사유를 기록했다. 2022년 4·24번에는 문제지 공통 지시인 중력가속도 10.0 m/s²를 적용했다. [2022년 출처 목록](intake/contest-archive/physicsbowl-2022.sources.json) · [2023년 출처 목록](intake/contest-archive/physicsbowl-2023.sources.json)

Physics Bowl 2019년 6번은 잘못된 단위 환산식 때문에 두 답을 인정했다. 26번은 보기 오타로 AAPT가 PDF 응시자 전원에게 점수를 줬다. 30번은 공식 해설이 구르는 바퀴에 작용하는 지면 마찰을 토크 계산에 반영하지 않아 채점 보류 사유를 기록했다. JEE Main 2026년 4월 4일 1교시 36번은 NTA 최종 정답표에서 제외됐다. [Physics Bowl 2019 출처 목록](intake/contest-archive/physicsbowl-2019.sources.json) · [JEE Main T13 출처 목록](intake/contest-archive/jee-main-2026-t13.sources.json)

BPhO 2023년 1번 o항의 줄 진동 에너지는 공식 해설이 최대 운동에너지를 두 배로 계산했다. 3번은 해설 소문항의 배점 합이 26점인데 시험지의 배점은 25점이다. 두 항목의 채점 조건을 기록했다. JEE Advanced 2025년 Paper 2의 4번은 공식 정답표가 전원 만점으로 처리해 레이팅 반영 보류로 표시했다. [BPhO 출처 목록](intake/contest-archive/bpho-round-one-theory.sources.json) · [JEE Paper 2 출처 목록](intake/contest-archive/jee-advanced-2025-p2.sources.json)

RuPhOY 2026년 T5의 기본 상수에 전자 전하 지수와 환산 플랑크 상수 단위 오타가 있다. RuPhO 본선 11학년 5번은 계측값이 임피던스의 크기만 제공해 공식 해설이 두 해를 인정한다. OIbF 실험은 각각 10점인 두 독립 문항으로 기록했다. [RuPhOY 출처 목록](intake/contest-archive/ruphoy-stored-archive.sources.json) · [RuPhO 출처 목록](intake/contest-archive/rupho-stored-archive.sources.json) · [OIbF 출처 목록](intake/contest-archive/oibf-stored-archive.sources.json)

RuPhO 2023~2025년 본선 9·10·11학년 이론 문제지와 공식 해설 9쌍을 대조했다. 2023년 10학년 3번과 11학년 1번은 동일한 광학 문제여서 두 문제지 위치를 난이도 기록 하나에 연결했다. 2023년 11학년 2번은 적도에서의 전기장 크기에 절댓값이 필요하며 공식 해설의 마지막 전하 밀도 식에서 π가 빠졌다. 2024년 11학년 5번은 임계각에서 굴절광이 면과 평행해지는 경계를 별도로 표시했다. 2025년 9학년 4번은 해설의 기울기 단위가 초로 잘못 표기됐고, 11학년 5번은 공식 해설이 근사와 끝 가장자리 처리에 따라 20과 21을 모두 인정한다. [2023년 출처](intake/contest-archive/rupho-2023-stored-archive.sources.json) · [2024년 출처](intake/contest-archive/rupho-2024-stored-archive.sources.json) · [2025년 출처](intake/contest-archive/rupho-2025-stored-archive.sources.json)

RuPhO 2022년 본선 9·10·11학년 15문항에 원문과 공식 풀이 페이지를 연결했다. 별도 공식 채점표의 행 번호, 인쇄 배점, 페이지도 기록했다. 서로 다른 풀이의 배점과 수치 허용 범위가 한 표에 함께 있어 합산 전에 해당 표의 채점 조건을 적용해야 한다. [2022년 출처와 배점표](intake/contest-archive/rupho-2022-stored-archive.sources.json)

RuPhO 2021년 본선 15문항의 두 단 문제지와 공식 스캔 해설을 대조했다. 10학년 1번은 주기 수를 누락한 식에 해당하는 0.50점 감점, 3번은 결과별 단위 누락에 해당하는 0.20점 감점을 기록했다. 10학년 2번은 공식 풀이가 있으나 채점표 배점이 비어 있다. [2021년 출처와 배점표 페이지](intake/contest-archive/rupho-2021-stored-archive.sources.json)

RuPhO 2016~2019년 본선 60문항을 문제지와 공식 해설에 대조했다. 2017년 10학년 3번의 원문은 30% 증발을 제시하고 채점표는 40%를 기준으로 삼는다. 같은 해 11학년 5번은 풀이가 제시하는 본그림자 길이 40만 8천 km와 채점표의 38만 9천 km가 달라, 주어진 대기 모형의 스넬 법칙으로 확인했다. 2019년 11학년 5번의 두 번째 역코사인 식은 입사각 부호를 고쳐야 공식 수치와 일치한다. [2016년 출처](intake/contest-archive/rupho-2016-stored-archive.sources.json) · [2017년 출처와 배점표](intake/contest-archive/rupho-2017-stored-archive.sources.json) · [2018년 출처](intake/contest-archive/rupho-2018-stored-archive.sources.json) · [2019년 출처](intake/contest-archive/rupho-2019-stored-archive.sources.json)

RuPhO 2010~2015년 본선 90개 문항 위치를 학년별 원본과 대조했다. 2010년 10학년 5번은 저장 해설에 풀이가 있고 채점표 쪽이 빠져 있다. 11학년 1번은 출제자가 《Kvant》에 공개한 풀이로 검토했고 공식 배점은 미확인이다. 2011년 9학년 5번의 그래프 풀이와 대수 풀이 배점은 각각 6점이며 공통 답안은 4점이다. 2011년 11학년 1번은 해설의 미분방정식 분모와 뒤의 진동수 식이 다르다. 2013년 11학년 5번은 보관 위치를 확인했다. 2015년 10학년 2번은 해설의 그래프 접선 중간값과 최종 온도가 불일치해 수치 채점을 보류했다. 등록된 48개 문제지마다 1~5번을 대조했다. 문항 번호 누락과 중복 레코드는 0개다. [2010년 출처](intake/contest-archive/rupho-2010-stored-archive.sources.json) · [2011년 출처](intake/contest-archive/rupho-2011-stored-archive.sources.json) · [2012년 출처](intake/contest-archive/rupho-2012-stored-archive.sources.json) · [2013년 출처](intake/contest-archive/rupho-2013-stored-archive.sources.json) · [2014년 출처](intake/contest-archive/rupho-2014-stored-archive.sources.json) · [2015년 출처](intake/contest-archive/rupho-2015-stored-archive.sources.json)

JEE Main 2026년 4월 물리 225개에 모두 라벨이 있다. 4월 6일 2교시 45번은 NTA가 두 보기를 인정했다. 4월 8일 2교시 35번은 공식 정답이 두 개여도 지문의 피스톤 이동량과 온도 변화가 양립하지 않아 채점을 보류하도록 기록했다. 4월 6일 1교시 50번은 체적탄성률과 압력을 동일시한 공식 값이 주어진 조건에서 성립하지 않는다. [4월 6일 1교시](intake/contest-archive/jee-main-2026-t17.sources.json) · [4월 6일 2교시](intake/contest-archive/jee-main-2026-t18.sources.json) · [4월 8일 2교시](intake/contest-archive/jee-main-2026-t19.sources.json)

PLANCKS 2026년 9번은 첫 클래딩이 충분히 두꺼우면 멀리 있는 층의 굴절률이 실제 전반사를 결정하지 않으므로 다층 조건을 다시 쓰기 전까지 채점을 보류했다. Ortvay 2026년 23번은 문제의 생성·소멸 연산자 이름이 뒤바뀌어 연산자 정의에 맞춰 검토했다. [PLANCKS 출처 목록](intake/contest-archive/plancks-stored-archive.sources.json) · [Ortvay 출처 목록](intake/contest-archive/ortvay-stored-archive.sources.json)

OIbF의 저장 참조 63개에 대응하는 서로 다른 PDF 60개를 확인했다. 2007년에는 이론 합본에 포함된 결정 회절 실험을 별도 참조로 추가했다. 64개 참조에서 156개 문항 위치를 대조했으며 누락 번호와 중복 라벨 ID는 0개다. 한국어판과 영어판의 동일 문항은 한 번 집계했다. 주최 측 스페인어 원문으로 저장 영문판에서 빠진 1997·1999~2003년 배점을 보완했다. 2003년 세페이드 문항은 원문 10점과 해설 세부 항목 합계 10.5점의 차이를 기록했다. 2008년 번개 문항은 빈 답안지와 공식 해설의 항목별 배점이 다르며, 2009년 뉴턴 중력 문항의 공식 해설은 b 대신 다음 문제의 풀이를 싣고 있다. [회차별 대조표](contest-paper-coverage.csv) · [주최 측 원문 목록](https://www1.fisica.org.br/~oibf/home/enunciados-das-provas/index.html) · [2003년 출처](intake/contest-archive/oibf-2003-stored-archive.sources.json) · [2007년 출처](intake/contest-archive/oibf-2007-stored-archive.sources.json) · [2008년 출처](intake/contest-archive/oibf-2008-stored-archive.sources.json) · [2009년 출처](intake/contest-archive/oibf-2009-stored-archive.sources.json)

OIbF 2014~2017년 19문항에서 문제지 배점과 도표를 확인했다. 2014년 사이클로트론 문제의 고정 반경은 초기 속도와 별개의 에너지 상한을 정한다. 2015년 입자 계수 문항은 주당 평균과 한 달의 주 수를 명시하도록 기록했다. 2016년 중력파 공식 해설의 변형률 지수 오타와 스마트폰 문제의 대안 풀이 배점을 정리했다. 2017년 실험 합본은 두 과제로 분리했다. 2014·2015·2017년 및 2016년 실험은 공식 풀이 미확보 상태를 기록했다. [2014년 출처](intake/contest-archive/oibf-2014-stored-archive.sources.json) · [2015년 출처](intake/contest-archive/oibf-2015-stored-archive.sources.json) · [2016년 출처](intake/contest-archive/oibf-2016-stored-archive.sources.json) · [2017년 출처](intake/contest-archive/oibf-2017-stored-archive.sources.json)

OIbF 2018~2023년 문제지에서 문항 경계와 공식 배점 또는 문제지 기재 배점을 대조했다. 2019년에는 이론 합본의 3번과 실험 합본의 두 번째 과제를 추가했다. 2020년 영문 저장본에 빠진 마지막 실험은 주최 측 스페인어 원문과 해설에서 확인했고 실험 영상은 확인 대기 상태다. 2021년 이중 진동자 B.3은 공식 포르투갈어 채점표의 1.0점을 적용했다. 2022년 빙산 문제는 배점 합계 105와 주기 식에 인쇄된 수치의 차이를 표시했다. 2023년 공식 해설 파일은 출처 링크를 확인했고 PDF 열람과 대조가 남아 있다. [2018년 출처](intake/contest-archive/oibf-2018-stored-archive.sources.json) · [2019년 출처](intake/contest-archive/oibf-2019-stored-archive.sources.json) · [2020년 출처](intake/contest-archive/oibf-2020-stored-archive.sources.json) · [2021년 출처](intake/contest-archive/oibf-2021-stored-archive.sources.json) · [2022년 출처](intake/contest-archive/oibf-2022-stored-archive.sources.json) · [2023년 출처](intake/contest-archive/oibf-2023-stored-archive.sources.json)

Ortvay의 저장 문제지 9개에서 각 문항의 위치와 배점 상한 100점을 대조했다. 2023년 3번과 2024년 18번은 같은 태양광 출력자료와 핵심 과제를 사용한다. 2024년 판에는 대기를 지나는 빛의 지수 감쇠 조건이 추가돼 재출제 링크에 차이를 기록했다. 2023~2026년 공식 결과표의 문항별 제출 수와 득점 합계를 저장했다. 제출 문제를 참가자가 선택하므로 이 집계는 난이도 라벨의 예상 정답률과 별도로 기록했다. 2023년 결과표의 문항별 득점을 합하면 참가자별 총점 합과 50점 차이가 있어 원문 수치를 보존했다. [회차별 대조표](contest-paper-coverage.csv) · [2023년 출처](intake/contest-archive/ortvay-2023-stored-archive.sources.json) · [2024년 출처](intake/contest-archive/ortvay-2024-stored-archive.sources.json) · [2025년 출처](intake/contest-archive/ortvay-2025-stored-archive.sources.json) · [2026년 출처](intake/contest-archive/ortvay-stored-archive.sources.json)

Ortvay 2024년 27번의 연산자 표현 독립성은 원문 조건을 만족하는 두 파울리 행렬 표현에서 고윳값이 달라 성립하지 않는다. 31번의 가우스 위상공간 분포는 공분산을 대조한 결과 제시된 광학 규약에서 위그너 함수가 될 수 있다. 2000년 31번 문항에 예시된 동시 결과표는 요구 확률을 만족할 수 없다. 2001년 18번의 설계 주파수는 주어진 두 유전체의 굴절률을 포함해야 한다. 1999년 23번에서는 입사 평면파의 위상이 반경만의 함수로 인쇄됐다. 각 문항에 원문과 채점 조건을 연결했다. [1997년 출처](intake/contest-archive/ortvay-1997-stored-archive.sources.json) · [1998년 출처](intake/contest-archive/ortvay-1998-stored-archive.sources.json) · [1999년 출처](intake/contest-archive/ortvay-1999-stored-archive.sources.json) · [2000년 출처](intake/contest-archive/ortvay-2000-stored-archive.sources.json) · [2001년 출처](intake/contest-archive/ortvay-2001-stored-archive.sources.json)

PLANCKS 2022~2024년은 각 10문항·100점, 2025년은 9문항·95점을 대조했다. 2022년 3번은 지구 곡률을 무시하는 극한에서 길이비가 0으로 가야 한다. 2023년 5번은 한 바퀴를 도는 조건을 명시해야 하며, 10번의 주파수 변화율 식은 차원이 맞지 않는다. 2024년 3번 해설에는 재현 주기의 \(2\pi\)가 빠졌고, 5번의 주어진 자기장이 맥스웰 방정식을 위반한다는 점은 공식 해설에도 기록돼 있다. 2025년 2번의 마지막 소문항은 입자 수 대신 점유 가능한 표면 자리 수의 절반을 사용해야 하며, 9번에는 문제지의 공식 15점을 적용했다. [2022년 출처](intake/contest-archive/plancks-2022-stored-archive.sources.json) · [2023년 출처](intake/contest-archive/plancks-2023-stored-archive.sources.json) · [2024년 출처](intake/contest-archive/plancks-2024-stored-archive.sources.json) · [2025년 출처](intake/contest-archive/plancks-2025-stored-archive.sources.json)

PLANCKS 2020년은 9문항·90점, 2021년은 12문항·1,200점을 대조했다. 2020년 4번 해설은 그래프의 마이크로초 범위와 양립하지 않는 이동도를 제시해 수치 채점을 보류했다. 2021년 4번 해설의 감쇠 응답 식은 비영점 정상값을 갖는 해설 그래프와 일치하지 않는다. 5번 해설은 압력에 따른 기체 속도 보정항의 부호가 반대이고, 12번의 수치 계산에는 군속도 분산과 비선형 주파수 이동의 영점 조건을 명시해야 한다. [2020년 출처](intake/contest-archive/plancks-2020-stored-archive.sources.json) · [2021년 출처](intake/contest-archive/plancks-2021-stored-archive.sources.json)

PLANCKS 2014~2019년 6회분 60문항을 대조했다. 2014년 1번의 소문항 배점은 13점인데 표지는 대문항당 10점으로 안내한다. 두 수치를 기록하고 자동 환산을 보류했다. 2015년 8번의 태양돛 궤도는 주어진 값으로 계산하면 공식 해설과 달리 화성 궤도 반지름을 넘는다. 2016년 공식 상세 배점 중 확인된 합계는 91점이다. 2017년은 대문항당 10점을 문제지 표지에서 확인했다. 2018·2019년은 각 100점의 소문항 배점을 확인했다. 2017~2019년 전체 공식 채점표는 확인되지 않았고 2019년 2·3번은 출제자가 공개한 논문도 대조했다. 2018년 8번에는 유효 퍼텐셜의 반지름 제곱이 빠져 있다. 2014~2026년 13회분의 대문항 번호와 129개 고유 ID를 대조해 빠진 번호가 없음을 확인했다. [2014년 출처](intake/contest-archive/plancks-2014-stored-archive.sources.json) · [2015년 출처](intake/contest-archive/plancks-2015-stored-archive.sources.json) · [2016년 출처](intake/contest-archive/plancks-2016-stored-archive.sources.json) · [2017년 출처](intake/contest-archive/plancks-2017-stored-archive.sources.json) · [2018년 출처](intake/contest-archive/plancks-2018-stored-archive.sources.json) · [2019년 출처](intake/contest-archive/plancks-2019-stored-archive.sources.json) · [출제자 논문](https://doi.org/10.1088/1361-6404/ab7492)

NBPhO 2003·2004·2005·2007·2009년 공식 합본 5개에 있는 44문항을 추가 평가했다. 2007년 도선 문제는 아카이브의 기존 한국어판 ID를 유지하고 영어 원문·해설을 연결했다. 2005년 유속계 해설은 속도와 주파수의 단위가 섞였고, 2003년 터널 다이오드 해설은 증폭량의 부호를 바로잡아야 한다. [초기 회차 출처 목록](intake/contest-archive/nbpho-stored-archive.sources.json) · [2007년 도선 수정 JSONL](rereview/initial-archive-contests.jsonl)

NBPhO 2006·2008·2010·2011년 단독 PDF 38문항도 평가했다. 2006년 축전기 실험 해설의 단위 환산, 2008년 미세열량계의 온도 위상과 감도 최적점, 2010년 물뿌리개의 지면 단위 면적 조건을 기록했다. 2011년 낱장 PDF에서 잘린 지문 세 건은 공식 합본을 연결했다. [NBPhO 출처 목록](intake/contest-archive/nbpho-local.sources.json)

NBPhO 2012~2016년 50문항을 원문과 공식 배점표로 평가했다. 2012년 단독 PDF에서 빠진 붕괴 표는 합본 2쪽에 연결했다. 2014년 열복사 운동량은 해설의 각도 평균 정규화를 바로잡았다. 2015년 증기압 실험 PDF에는 다른 문항의 확대 도표가 붙어 있었고, 2016년 자유낙하 편향 해설 한 곳의 단위는 m를 mm로 고쳤다. [NBPhO 출처 목록](intake/contest-archive/nbpho-local.sources.json)

NBPhO 2017·2018년 19문항을 공식 배점 및 합본 도표로 평가했다. 2018년 잠수함 문항의 구멍 면적은 원문 20 cm²와 해설 10 cm²가 다르다. 2017년 도선 고리의 순간 가속도는 자체 인덕턴스를 무시한 해설의 전제를 명시했다. [NBPhO 출처 목록](intake/contest-archive/nbpho-local.sources.json)

NBPhO 2019·2020년 13문항을 평가했다. 2020년 물의 상도표와 드론 문제의 별도 그림은 공식 합본의 해당 페이지를 연결했다. 2019년 자체 중력 기체 문제는 유한한 질량을 다루기 위한 바깥 경계 조건을 명시했다. [NBPhO 출처 목록](intake/contest-archive/nbpho-local.sources.json)

NBPhO 2021·2022년 13문항을 원본과 공식 배점표로 평가했다. 2022년 자성 띠 실험의 폭 방향 평균에는 지문에 빠진 폭으로 나누는 항을 적용하도록 기록했다. [NBPhO 출처 목록](intake/contest-archive/nbpho-local.sources.json)

NBPhO 2023~2025년 28문항에 원본 그림과 공식 풀이·배점을 연결했다. 2025년 블랙박스 실험은 측정과 일치하는 복수 회로를 인정한다. 2024년 비행기 문항의 최솟값은 공통 바람 벡터를 가정하고, 2023년 종이 쌓기 해설은 시간과 가속도가 바뀌어 적힌 한 줄이 있어 그래프와 운동방정식을 기준으로 표시했다. [NBPhO 출처 목록](intake/contest-archive/nbpho-local.sources.json)

JEE Advanced 2018·2019년 두 문제지씩 물리 72문항을 평가했다. 2018년 Paper 1의 12번과 Paper 2의 6번은 출제기관 최종 정답이 허용한 대체 답안을 연결했다. 2019년 문제지는 스캔 원본의 문항과 도표를 직접 확인했다. Paper 1의 12번은 계기의 연결 방식을, Paper 2의 14번은 공통 렌즈 위치 오차를 처리하는 방식을 명확히 할 때까지 채점 보류로 기록했다. [2018 Paper 1](intake/contest-archive/jee-advanced-2018-p1.sources.json) · [2018 Paper 2](intake/contest-archive/jee-advanced-2018-p2.sources.json) · [2019 Paper 1](intake/contest-archive/jee-advanced-2019-p1.sources.json) · [2019 Paper 2](intake/contest-archive/jee-advanced-2019-p2.sources.json)

JEE Advanced 2020년 두 문제지 물리 36개를 평가했다. Paper 2의 1·6번은 최종 정답 주석본에서 전원 배점으로 처리됐다. 10번의 X선 세기와 17번의 상호 인덕턴스 부호는 문제 조건을 명확히 할 때까지 채점 보류로 기록했다. [2020 Paper 1](intake/contest-archive/jee-advanced-2020-p1.sources.json) · [2020 Paper 2](intake/contest-archive/jee-advanced-2020-p2.sources.json)

JEE Advanced 2021년 두 문제지 물리 38개를 평가했다. 최종 정답표는 출제기관 형식의 공개 사본과 별도 전사본을 대조했다. Paper 1의 12번은 두 종류의 선택 조합이 만점이다. 2023년 물리 34문항도 평가했다. Paper 1의 3번은 전류 방향에 따라 다른 해가 가능하며, Paper 2의 16·17번은 최종 정답 주석본에서 전원 배점으로 처리됐다. 두 문항은 레이팅 제외로 표시했다. [2021 Paper 1](intake/contest-archive/jee-advanced-2021-p1.sources.json) · [2021 Paper 2](intake/contest-archive/jee-advanced-2021-p2.sources.json) · [2023 Paper 1](intake/contest-archive/jee-advanced-2023-p1.sources.json) · [2023 Paper 2](intake/contest-archive/jee-advanced-2023-p2.sources.json)

JEE Advanced 2022년 두 문제지의 물리 36문항을 원문과 도표로 평가했다. Paper 2의 14·17번은 최종판이 전원 만점으로 처리해 레이팅에서 제외한다. Paper 1의 15번은 발표된 잠정 전원 배점 표시를 기록했다. 나머지는 최종 정답을 직접 대조할 때까지 채점 보류 상태다. Paper 1은 숫자 답안 오답 0점, Paper 2는 한 자리 숫자 답안 오답 −1점이다. [2022 Paper 1](intake/contest-archive/jee-advanced-2022-p1.sources.json) · [2022 Paper 2](intake/contest-archive/jee-advanced-2022-p2.sources.json)

JEE Advanced 2024년의 두 문제지 원본으로 물리 34개를 평가했다. 최종 정답표 보존 링크와 보조 정답 자료 위치를 기록했고, 공식 최종판 정답 대조가 필요한 상태를 명시했다. Paper 2의 6번은 제시된 물과 속력에서 스토크스 항력 근사를 적용하기 어려워 검토 사유를 남겼다. [Paper 1 출처 목록](intake/contest-archive/jee-advanced-2024-p1.sources.json) · [Paper 2 출처 목록](intake/contest-archive/jee-advanced-2024-p2.sources.json)

APhO 2023년 T2의 C.4는 초기조건만으로 두 운동 계수를 결정할 수 없다. 해설에만 있는 임계조건을 명시하기 전까지 C.4와 C.5를 보류하도록 기록했다. T3 B.3은 원문 값으로 계산한 기체 분압과 해설의 수치가 다르다. APhO 2022·2023년 이론 6문항의 공식 해설과 페이지 정보를 연결했다. [APhO 출처 목록](intake/contest-archive/apho-theory.sources.json)

APhO 2018년 이론 3개에 공식 해설을 연결했다. 광학 포획은 구름의 폭을 정의하는 방식에 따라 공식 채점표가 배율 차이를 허용한다. 열전 발전기는 최대 출력과 최대 효율에 필요한 부하 조건을 구분했다. [APhO 출처 목록](intake/contest-archive/apho-theory.sources.json)

APhO 2013·2014년 이론 6개를 공식 해설로 평가했다. GPS 시계 문제는 지표와 위성 사이의 중력 퍼텐셜 차에 해설의 부호 오타가 있다. 해들리 순환 문제는 열기관이 한 순환 동안 한 일을 에너지 수지에 포함했고, 중력렌즈 문제는 슈바르츠실트 반경과 아인슈타인 반경의 규모를 구분해 채점 근거에 기록했다. [APhO 출처 목록](intake/contest-archive/apho-theory.sources.json)

APhO 2015~2017년 이론 9개를 공식 해설과 배점표로 평가했다. 2016년 격자 문제 해설의 평형 조건에 계수와 부호 오타가 있다. 2017년 우주 잔해 문제는 소문항 배점 합을 적용해 10점으로 맞췄다. 2015년 오로라 문제의 e항은 주어진 쌍극자 자기장 선에서 명시한 고도와 위도를 동시에 만족할 수 있어야 하므로 채점을 보류한다. [APhO 출처 목록](intake/contest-archive/apho-theory.sources.json)

APhO 2019·2021년 이론 6개를 공식 배점표로 평가했다. 2019년 제트 문제는 단위 에너지당 전자 수를 변환할 때 에너지 구간 폭과 부피 변화를 함께 반영해야 한다. 2021년 광학 문제는 시험지와 해설의 C.3 배점이 달라 시험지의 10점 만점을 적용하고 편광자 각도 부호를 점검하도록 표시했다. [APhO 출처 목록](intake/contest-archive/apho-theory.sources.json)

APhO 2000~2012년의 원본과 공식 해설을 대조해 이론 정규 문제지 78개를 문항 ID에 연결했다. 2018년 예비 문제 두 편도 공식 해설과 함께 평가했다. 2000년 목성 위성 문제는 기존 ID를 유지했다. 2004년 광섬유와 기체 문제는 각각 12점 만점을 적용했다. 2006년 마찰 진동 문제의 B4는 해설 본문의 1.5점 대신 문제지와 최종 배점표의 2.0점을 적용했다. 2003년 광섬유 자이로스코프는 움직이는 매질과 실험실의 광속을 구분할 때까지 공식 수치 채점을 보류했다. [APhO 이론 출처 목록](intake/contest-archive/apho-theory.sources.json)

APhO 실험은 저장 42문항 전체를 난이도 평가했다. 원본을 모두 확인했고 39문항에는 공식 해설을 연결했다. 2002년 소리굽쇠의 채점표 세부 배점 합은 100점인데 합계 칸은 50점으로 적혀 있어 자동 채점 보류 사유를 기록했다. 2024년 자이로스코프 문제의 F항은 해설 머리글과 달리 세부 배점과 문제지에서 1.5점이다. B.2는 0.8점으로 표기되지만 공개 채점표 세부 항목의 합은 0.7점이어서 확인 사유를 남겼다. 실제 장비나 시뮬레이션 측정 데이터가 필요한 문항을 출처 목록에 표시했다. [APhO 실험 출처 목록](intake/contest-archive/apho-experiment.sources.json)

RMPh 2010년 합본에 들어 있는 가속 우주선 문항을 별도 ID로 기록했다. 2013년 T3의 마지막 과제는 영문 지문이 160 m를, 보기와 공식 루마니아어판이 200 m를 사용한다. 2018년으로 등록된 문제지 세 편의 머리글에는 2017년이 인쇄돼 있어 회차 식별 근거를 남겼다. 2016년 세 문제는 공식 해설 대조가 남아 있다. [RMPh 출처 목록](intake/contest-archive/rmph-stored-archive.sources.json)

RMPh 실험은 2012~2014년에 2개씩, 2017·2018·2021·2023·2024년에 1개씩 총 11개를 저장 목록과 대조했다. 2012년 E1의 공식 열거에서 속력 구간 안의 조합 하나가 빠졌고 E2는 마지막 거울 번호가 잘못 인쇄됐다. 2013년 E2는 RC 식의 지수 부호와 정전용량이 문제지와 해설 사이에서 일치하지 않는다. 2021년 저장 답안 파일은 문제지와 동일해 주최 측이 별도로 게시한 20점 채점표를 대조했다. 2023년은 부록 지도 3종의 공식 링크와 페이지 수를 확인했으며 지도 표본으로 계산하는 수치 채점은 보류했다. 2024년은 공식 20점 배점과 시뮬레이션 측정의 조건을 기록했다. [문항 대조표](contest-paper-coverage.csv) · [2021년 공식 채점표](https://rmph.lbi.ro/2021/docs/Solutions/RMPh_solutions_Experimental_2021_v2.pdf)

Physics Bowl 2009년 50문항을 공식 정답표와 해설로 평가했다. 해설을 통해 전사에서 깨진 숫자와 단위를 복원했고, 원본 도표나 그림 보기가 필요한 17문항은 채점을 보류했다. 50번은 전자 정지 에너지와 비교해 상대론을 적용해야 한다. [2009년 출처 목록](intake/contest-archive/physicsbowl-2009.sources.json)

Physics Bowl 2010년 50문항을 AAPT 공식 정답과 해설로 평가했다. 원본 그림이 필요한 9문항은 채점을 보류했다. 37번은 양 끝의 전위로 이동 경로의 평균 전기장은 알 수 있으나 곳곳에서 전기장이 어느 방향인지 정할 수 없어 채점 보류 사유를 기록했다. [2010년 출처 목록](intake/contest-archive/physicsbowl-2010.sources.json)

Physics Bowl 2011년 50문항을 AAPT 공식 정답과 해설로 평가했다. 원본 그림이 필요한 8문항과 단위 글자가 깨진 9번은 채점을 보류했다. 41번은 PDF 전사 과정에서 45번 뒤에 붙었던 보기를 복원했고, 49번은 두 보가 접촉점에서 모멘트를 전달하지 않는다는 해설의 가정을 기록했다. [2011년 출처 목록](intake/contest-archive/physicsbowl-2011.sources.json)

Physics Bowl 2012·2013년 100문항은 AAPT 공식 정답과 해설로 평가했다. 원본 그림이 필요한 20문항은 채점 보류 상태다. 2012년 상대 운동 문제는 지구를 고정한 근사를, 2013년 렌즈 문제는 물체 거리가 초점 거리와 그 두 배 사이에 있어야 확대 실상이 생긴다는 조건을 기록했다. 과학사나 약어만 묻는 6문항은 물리 실력 레이팅에서 제외한다. [2012년 출처 목록](intake/contest-archive/physicsbowl-2012.sources.json) · [2013년 출처 목록](intake/contest-archive/physicsbowl-2013.sources.json)

Physics Bowl 2015년 33번은 구면파의 진폭이 같다는 조건 없이 완전 상쇄 지점의 개수를 묻는다. 43번은 운동량의 부호를 정할 정보가 없어 성분의 크기로 질문을 수정하도록 표시했다. 원본 도표가 필요한 14문항에는 도표 확인 표시를 유지했다. [2015년 출처 목록](intake/contest-archive/physicsbowl-2015.sources.json)

BPhO Round 2 2019년 9문항을 공식 예시 해설과 대조했다. 보트 문제는 사람이 뱃머리에 도착한 순간과 보트가 완전히 멈춘 뒤를 구분했다. 균형 장난감 문제는 몸체가 추가됐을 때의 관성모멘트와 위치에너지 부호를 채점 기록에 남겼다. [BPhO Round 2 출처 목록](intake/contest-archive/bphoii-stored-archive.sources.json)

BPhO Round 2 2020년 7문항을 평가했다. 회절 문제의 1% 기준은 곁봉우리 세기를 중앙 최대 세기로 나눈 비율에 적용해야 한다. 도체 문제에는 전도도 단위와 전자 수밀도 근거의 차이를 기록했다. [BPhO Round 2 출처 목록](intake/contest-archive/bphoii-stored-archive.sources.json)

BPhO Round 2 2021·2022년 15문항을 추가 평가했다. 2021년 이중 슬릿 문제는 유한한 스크린 거리에서도 경로차가 일정한 쌍곡선이 생긴다. 2022년 구름 문제는 표에 제시된 최고 고도에서도 포화에 이르지 않아, 고도를 추정하려면 표 밖의 온도와 압력을 외삽해야 한다. [BPhO Round 2 출처 목록](intake/contest-archive/bphoii-stored-archive.sources.json)

BPhO Round 2 2023·2024년은 1번의 독립 과제를 각각 분리해 총 15문항을 난이도 평가했다. 2023년 원자 에너지 문제의 공식 해설은 수소와 삼중수소의 파장 순서를 뒤집었다. 2024년 형광 문제에서는 시료 희석률만으로 흡수된 광자 비율을 정할 수 없어 해당 소문항의 채점을 보류한다. [BPhO Round 2 출처 목록](intake/contest-archive/bphoii-stored-archive.sources.json)

BPhO Round 2는 저장된 22회분 177문항을 원본 페이지와 대조했다. 2025년 1번의 독립 과제 세 개는 각각 라벨링하고 이전 합본 ID를 출처 목록에 보존했다. 같은 기록으로 출제된 2005·2021년 라인강 시간표는 두 ID를 연결했다. 2004년 회로 문제의 0전류 가지 번호와 2003년 등가저항 식의 저항 번호는 도표와 달라 채점 수정이 필요하다. BPhO가 공개한 해설은 일부 회차와 문항만 포함하므로 해설 대조 여부를 문항별로 표시했다. [BPhO 공식 회차 목록](https://www.bpho.org.uk/Papers/R2/) · [2003~2024년 출처 목록](intake/contest-archive/bphoii-stored-archive.sources.json) · [2025년 출처 목록](intake/contest-archive/bphoii-2025.sources.json)

BPhO 2016~2018년 70문항을 원본 도표와 손글씨 공식 배점표로 평가했다. 2016년 회전 고리 문제는 지문에 제시한 자기장 공식에 원주율이 하나 더 붙어 있다. 2017년 박막 문제는 가시광에서 가능한 두 차수를, 프리즘은 최솟값과 최댓값의 지문·해설 차이를 기록했다. 2018년 은하 문제는 해설이 원문의 거리를 1,000배 작게 계산했고, LED 문제는 마이크로패럿과 마이크로암페어의 단위 처리를 바로잡아야 한다. [BPhO 출처 목록](intake/contest-archive/bpho-round-one-theory.sources.json)

BPhO 2019년 25문항은 원본과 손글씨 공식 배점표를 대조했다. 2번의 음향 반사율 유도에서는 물리적으로 가능한 해를 고르기 위해 경계의 응력 연속 조건을 함께 적용하도록 기록했다. [BPhO 출처 목록](intake/contest-archive/bpho-round-one-theory.sources.json)

BPhO 2020년은 손글씨 공식 배점표에 적힌 개정 배점을 반영했다. 2번 d의 라듐 붕괴 방식과 시간 그래프, 6번 c의 조화진동 가정과 f의 자기 에너지 중복 합산에는 채점 보류 사유를 남겼다. [BPhO 출처 목록](intake/contest-archive/bpho-round-one-theory.sources.json)

BPhO 2022년 Section 1의 c·d·f·n·r·u는 문제지와 공식 해설의 배점이 달라 조정 필요를 표시했다. Section 2의 3번은 압력 계산 결과에 전력 단위를 적은 공식 해설을 확인했다. 2021년에는 손으로 작성된 공식 해설의 해당 페이지를 별도로 대조했다. [BPhO 출처 목록](intake/contest-archive/bpho-round-one-theory.sources.json)

## 기존 난이도 재검사

기존 9,226개에 대해 ID, JSONL 형식, 점수 범위, 세 판단값의 배열과 원문·도표 플래그를 확인했다. 이 중 2,084개를 문항별로 재평가했고 중앙값이 바뀐 문항은 1,922개다. 내부 F=ma 연습 40개와 JEE Main 연습 60개를 추가로 대조했다. 재평가 중 5개는 아카이브 전사본에서 확인했고 공식 PDF의 판독을 기다린다. 7,142개는 형식 검사를 마쳤으며 문항별 재검사가 남아 있다. [기존 문항 재검사 기록](difficulty-rereview-audit.csv)

- OPhO 2026년 23문항을 출제기관의 개정 원문과 해설로 재평가했다. 1~19번은 시도당 감점과 팀별 정답 빈도에 따라 점수가 달라지고, 23번은 시뮬레이션 측정이 필요하다. 8번은 안정 조건의 비가 지문과 해설에서 역수로 적혀 있다. 20번은 문제지 소문항 배점의 합이 10점, 해설 머리글의 합이 7.5점이어서 두 배점을 보존하고 자동 채점 보류 사유를 남겼다. [문항별 원본과 배점](rereview/opho-theory.sources.json) · [수정 JSONL](rereview/opho-theory.jsonl)
- Physics Cup 저장 문제 61개와 2026년 1번의 아카이브 ID를 대조했다. 평가할 수 있는 60개는 원문과 도표를 읽었고, 2012년 1번은 아카이브 위치만 기록해 일일 문제에서 제외했다. 2020년 다섯 문제의 공식 힌트와 보관 모범 풀이를 연결했다. 2024년 1번의 실험 영상은 공식 해설에 실린 충돌 전후 프레임을 확인했다. [문항별 근거](rereview/physcup-theory.sources.json) · [수정 JSONL](rereview/physcup-theory.jsonl)
- OPhO 2025년 Open Round는 출제된 34문항을 재평가했다. 삭제된 24번은 출제기관 기록에 연결했다. Invitational 이론 1~3은 공식 해설과 정정문을 대조했다. 이론 1의 A.2~A.4는 출제기관이 풀이 오류를 확인해 핵심 구성에 4.5점 전부를 인정했다. 이론 4와 실험의 예시 풀이는 하슬라랩 작성 자료로 표시했고, 원문 배점을 연결했다. [재검사 근거](rereview/opho-theory.sources.json) · [신규 문항의 출처와 배점](intake/contest-archive/opho-2025-supplement-stored-archive.sources.json)
- OPhO 2024년은 Open Round 출제 34개, Invitational 이론 4개와 실험 1개를 원본과 대조했다. Open Round에서 삭제된 34번은 출제기관 기록에 연결했다. 이론 주관식 세 문제의 공식 배점과 실험의 공식 25점을 확인했다. 네 번째 이론 문제는 공개 해설로 개념별 평가 근거를 작성했다. 일일 문제 대상에서 제외한 항목은 출처표에 표시했다. [이론 검토](rereview/opho-theory.sources.json) · [실험 출처와 배점](intake/contest-archive/opho-2024-experiment-stored-archive.sources.json)
- OPhO 2023년은 Open Round 출제 34개, Invitational 이론 3개 및 실험 1개의 저장 위치와 ID를 대조했다. Open Round 6번은 주최 측 삭제 기록을 연결했다. Invitational 실험의 25점 총점은 공식 문제지에 있고, 수치와 그래프 예시는 하슬라랩 풀이에서 확인했다. [이론 근거](rereview/opho-theory.sources.json) · [실험 출처](intake/contest-archive/opho-2023-experiment-stored-archive.sources.json)
- OPhO 2022년은 한국어 Open Round 35문항, Invitational 이론 5문항과 실험 1문항을 대조했다. Open 4번과 19번은 공식 해설의 계산과 정답 상자가 달라 채점을 보류했다. Invitational 3~5번은 문제지와 대회 결과표의 만점 차이를 기록했다. 실험 공식 40점과 출제기관 정정문을 연결했고, 하슬라랩 시뮬레이션 예시의 측정값을 별도로 표시했다. [이론 근거](rereview/opho-theory.sources.json) · [실험 출처](intake/contest-archive/opho-2022-experiment-stored-archive.sources.json) · [출제기관 결과표](https://opho.physoly.org/results/2022-invitational)
- OPhO 2021년은 Open Round 35문항, Invitational 이론 4문항과 실험 1문항을 대조했다. Open 19번의 복수 인정 답안과 27번의 별도 수치 허용 구간을 기록했다. Invitational 이론은 문제지와 루브릭의 배점 차이와 공식 감점 항목을 보존했다. 실험은 50점 배점과 그래프 두 가지를 확인했다. [이론 근거](rereview/opho-theory.sources.json) · [실험 출처](intake/contest-archive/opho-2021-experiment-stored-archive.sources.json)
- OPhO 2020년은 Open Round 52문항과 Invitational 이론 10문항을 대조했다. 재번호가 매겨진 공식 해설은 제목과 본문으로 연결했고, 취소된 세 문항은 정정문에 연결했다. Open 19번은 문제지와 공식 정정문을 확인했으며 공개 해설에서 빠져 있다. Invitational은 공개 해설이 비어 있는 소문항에 하슬라랩 보충 자료와 페이지를 연결했다. 출제기관 결과 페이지는 실험을 언급하지만 2020년 별도 실험 문제지는 아카이브 목록과 출제기관 공개 링크에서 확인되지 않았다. [문항별 대조 근거](rereview/opho-theory.sources.json) · [출제기관 결과표](https://opho.physoly.org/results/2020-invitational)
- F=ma 1997~2026년 저장 문제지 36회분 661문항을 원본과 공식 정답 또는 배점표로 다시 평가했다. 602개의 중앙값을 조정했고, 기존 문항 ID를 모두 유지했다. 1997년은 20점 서술형, 1998~2006년과 2008·2009년 Quarterfinal은 25점 서술형이다. 2007년 26~38번은 선택 답안과 풀이를 모두 제출하는 70점 구간이다. 회차별 ID 대조에서 F=ma의 미재검사와 중복은 0이다. [회차별 대조표](contest-paper-coverage.csv) · [2007년 수정 JSONL](rereview/fma-2007.jsonl)
- F=ma 2009년 예선 1번은 충돌 중 접촉력을 구할 때 무게가 빠졌으며, Quarterfinal 3번은 전기장과 외부에서 한 일의 부호가 달라 채점 보류로 기록했다. 2026년 17번은 벽 접촉이 끊긴 뒤의 운동까지 계산한 값과 접촉이 이어진다고 근사한 값을 AAPT가 모두 인정했다. [2009년 예선 수정 JSONL](rereview/fma-2009-t1.jsonl) · [2009년 Quarterfinal 수정 JSONL](rereview/fma-2009-t2.jsonl) · [2026년 수정 JSONL](rereview/fma-2026.jsonl)
- 기존 아카이브 대회 등록분 11개, JEE Advanced 2026 Paper 1 물리 16개, JEE Main 2026년 4월 2일 1교시 물리 25개도 재평가했다. F=ma 2023년 15번은 공식 해설이 두 보기를 인정한다. 13번은 공식 선택지보다 적용 범위가 좁은 다른 선택지도 같은 가정에서 참이므로 채점 보류 사유를 기록했다. [F=ma 2023 수정 JSONL](rereview/fma-2023.jsonl)
- F=ma 2010~2013년 100문항을 다시 평가해 중앙값 92개를 조정했다. 2010년 16번은 두 질량의 대소관계에 따라 선택지의 속력이 음수가 될 수 있어 채점을 보류했다. 2011년 4번은 그래프 아래쪽 면적까지 양수로 합산해야 하고, 2012년 17번은 절편에서 계수를 구할 때 상용로그를 적용해야 한다. 2013년 21번의 주기 비는 두 진자가 같은 각도에서 출발하면 소각도 근사 없이도 성립한다. [2010년 수정 JSONL](rereview/fma-2010.jsonl) · [2011년 수정 JSONL](rereview/fma-2011.jsonl) · [2012년 수정 JSONL](rereview/fma-2012.jsonl) · [2013년 수정 JSONL](rereview/fma-2013.jsonl)
- F=ma 2016·2017년 50문항을 공식 시험지와 정답표로 재평가했다. 중앙값 38개를 조정했다. 2016년 1번은 두 바퀴의 궤도 반경을 정할 조향 조건이 빠져 있다. 2017년 21번은 유한한 양의 질량비에서 도달할 수 없는 극한을 최댓값으로 묻는다. 두 문항의 채점 보류 사유를 남겼다. [2016년 수정 JSONL](rereview/fma-2016.jsonl) · [2017년 수정 JSONL](rereview/fma-2017.jsonl)
- F=ma 2014·2015년 50문항을 원본과 공식 해설로 다시 평가해 중앙값 44개를 조정했다. 2014년 19번 케이블은 단위 길이당 공기 저항을 일정하다고 가정해야 공식 답이 성립한다. 2015년 17번 회전 원반은 차원 분석에 더해 원반 두께가 한계 응력에 영향을 주지 않는다는 모형 가정이 필요하다. [2014년 수정 JSONL](rereview/fma-2014.jsonl) · [2015년 수정 JSONL](rereview/fma-2015.jsonl)
- F=ma 2018년 A·B형 50개를 원본과 공식 해설로 재평가했다. 중앙값 48개를 조정했다. A형 12번의 오차 제곱합에는 독립 측정 전제가 필요하다. B형 14번 실감개의 미끄러짐 조건에는 운동 마찰 모델이 빠져 있어 채점을 보류한다. [A형 수정 JSONL](rereview/fma-2018-t1.jsonl) · [B형 수정 JSONL](rereview/fma-2018-t2.jsonl)
- F=ma 2019년 A·B형 50개를 원문과 공식 해설로 다시 평가했다. A형 16번은 오차가 깊이에 따라 증가해 AAPT가 두 답을 인정했다. B형 22번은 평균 접촉 압력에 포함되는 사과의 무게가 공식 해설에 빠져 있어 채점 보류로 기록했다. [A형 수정 JSONL](rereview/fma-2019-t1.jsonl) · [B형 수정 JSONL](rereview/fma-2019-t2.jsonl)
- F=ma 2020년 A·B형 50개를 다시 평가했다. A형 14번의 마찰계수 부등호 오타로 AAPT는 전원 정답을 인정했고, A형 21번은 삼각함수 표현이 같은 두 보기를 정답으로 인정했다. A형 14번은 레이팅 반영에서 제외하도록 기록했다. [A형 수정 JSONL](rereview/fma-2020-t1.jsonl) · [B형 수정 JSONL](rereview/fma-2020-t2.jsonl)
- F=ma 2021년 25개를 원문, 도표, 공식 해설로 다시 평가했다. 16번의 직선 속도-위치 관계에서는 입자가 끝점에 유한한 시간에 도달할 수 없어서 공식 채점을 보류하도록 기록했다. 20번은 달의 삭망월을 사용하도록 근거를 보완했다. [2021년 수정 JSONL](rereview/fma-2021.jsonl)
- F=ma 2022년 A·B형 50개를 공식 시험지와 해설로 재검사했다. A형 9번은 고정 도르래라는 지문과 움직도르래 그림이 충돌한다. B형 2번은 지문과 해설의 회전축이 다르고, 23번은 해설의 결론에 서로 다른 선택지가 적혀 있다. [A형 수정 JSONL](rereview/fma-2022-t1.jsonl) · [B형 수정 JSONL](rereview/fma-2022-t2.jsonl)
- Google Drive에서 찾은 《Study Guides for IPhO》 229쪽 분량 원본의 SHA-256이 아카이브에 기록된 파일과 일치했다. 기존 라벨에 도표 누락 표시가 있던 회로 문항 24개는 실제 회로도와 그래프를 읽고 재평가했다.
- 《Mechanics Landau》 저장 문항 11개를 제3판 원본과 대조했다. 5절 4번은 원본 그림 4에서 링크 기구를 확인했다. 그림을 제공해야 풀 수 있어, 아카이브에 그림을 연결할 때까지 채점 보류 사유를 남겼다. [수정 JSONL](rereview/landau-mechanics.jsonl)
- 《200 Puzzling Physics Problems》의 도표 누락 16문항은 아카이브에 등록된 SHA-256과 일치하는 원본 PDF의 그림과 풀이를 읽고 재평가했다. 원본 그림을 확인한 결과와 응시 화면에 그림을 붙여야 하는 상태를 재검사 기록에 표시했다. [수정 JSONL](rereview/gnadig-200-figures.jsonl)
- 《Problems and Solutions on Electromagnetism》 도표 누락 61문항을 SHA-256이 일치하는 원본 PDF와 대조했다. 2098번의 공진 진동수 식에 제곱근이 빠져 있고, 3020번은 문제에서 최댓값을 요구하는데 해설에서 실효값을 구한다. 4034번은 모드당 편광 수를 두 배로 센 해설을 확인했다. 원본 PDF 페이지와 채점 수정 사항은 재검사 기록에 남겼다. [수정 JSONL](rereview/lim-electro-figures.jsonl)
- Zangwill의 《Modern Electrodynamics》 18개, Lim의 광학·열역학 각 4개, Griffiths의 전자기학 1개, Cahn의 《A Guide to Physics Problems》 두 권 6개를 Google Drive 원본 도표로 재평가했다. Lim 광학 2087번의 X선 파장 하한과 3030번의 각도 정의는 출판 해설을 수정해야 한다. Cahn 3.30의 해설은 지문에 없는 단일 모드 가정을 사용한다. [재검사 기록](difficulty-rereview-audit.csv)
- MIT 8.022 Fall 2004의 아카이브 등록 과제 49문항을 재평가했다. 과제 0의 5번 (b)는 원문이 거리 제곱을 요구하지만 식을 전개하면 역제곱으로 떨어진다. 과제 11의 1번 (d)는 관측자 위치만 주어져 있어서 채점에서 제외하도록 기록했다. 과제 9의 7번과 과제 10의 4문항은 아카이브 전사본을 읽었고, 원본 도표가 필요한 문항에는 해당 표시를 남겼다. [과제 0~2 수정 JSONL](rereview/mit-8022-assignments-0-2.jsonl) · [과제 3~11 수정 JSONL](rereview/mit-8022-assignments-3-11.jsonl)
- JEE Main 2026년 4월 2일 1교시 32·36·37·39·41번은 확보한 원본 PDF의 도표와 NTA 최종 정답표를 대조했다. 37번은 그림에서 입력 전원과 출력이 같은 두 단자에 연결돼 있어 클리핑에 필요한 직렬 임피던스 조건을 명시할 때까지 채점을 보류해야 한다. JEE Advanced 2026 Paper 1의 4·13·15·16번도 원본 도표를 반영했다.
- Physics Bowl 2014년 50문항을 AAPT의 문제 원문과 해설로 다시 평가했다. 44개의 중앙값을 조정했고, 원본 그림이 필요한 10개는 표시를 유지했다. 22번의 전구 번호는 공식 해설과 PhysicsLAB 설명에서 다르다. 2014·2015·2016·2025년 문항 40개의 보조 도표 설명과 2015년 24·34번 그림 사본을 연결했다. [2014년 수정 JSONL](rereview/pb-2014-rereview.jsonl) · [도표 근거 목록](intake/physicsbowl-figure-evidence/question-figure-evidence.json)
- Physics Bowl 2025년 50개를 AAPT 개정 해설과 대조했고, 46개의 중앙값을 조정했다. 3·15·22·37·41번은 원본 도표 플래그를 유지했다. 4·14·19번에는 과학사 지식 단독 문항이라는 표시를 추가했다. [2025년 수정 JSONL](rereview/pb-2025-rereview.jsonl)
- AP Physics C 역학·전자기학 공식 자료는 문제지·채점 기준·샘플의 링크 48개를 기록했다. 2019년 4개 공개 문제지와 2012년 전자기학 문제지·채점 기준 등을 추가했다. 하슬라랩 창작 AP 연습 문항 108개를 원문과 저장 정답으로 다시 평가했다. AP Physics 1은 48개, AP Physics 2 전자기학은 18개, AP Physics C Mechanics는 42개다. [공식 시험 출처 목록](../../../docs/daily-practice/sources/ap.json) · [GitHub 반영 커밋](https://github.com/HaslaEdu/haslalab.github.io/commit/b49e9fe4f41831e4c8abe107aa9787b09adb4d70) · [AP 1 수정 JSONL](rereview/track-ap1-rereview.jsonl) · [AP 2 전자기학 수정 JSONL](rereview/track-ap2-em-rereview.jsonl) · [AP C 역학 수정 JSONL](rereview/track-apcm-rereview.jsonl)
- 기존 8,440개에서 세 판단값이 작성 순서대로 증가했다. 개별 문항의 오류 여부는 원문을 다시 평가해 확인할 수 있다. `fig_unseen` 표시가 있던 200개 중 57개는 도표 확인을 기다리고 있다.
- 신규 라벨은 USAPhO 2026 이론 6문항과 NBPhO 2026 10문항을 공식 해설로 다시 평가했다. NBPhO의 그네 문제는 최고점 통과에 필요한 부등호를, 자석 실험은 각도 허용 범위의 단위 오타를 수정 대상으로 기록했다. [NBPhO 수정 JSONL](rereview-added/nbpho-2026.jsonl)
- TWPhO 2026년 6문항을 원문 도표와 공식 채점표로 재검사했다. 당구공 문항의 최저 속도 경곗값은 타격 높이의 엄격한 범위에서 제외했다. 깁스 역설은 2월 11일 수정 채점표의 화학 퍼텐셜 항을 연결했다. [수정 JSONL](rereview-added/twpho-2026.jsonl)

- USAPhO 2026 이론 6문항을 공식 해설과 다시 대조했다. 여섯 문항의 중앙값을 조정했다. 신규 문항의 재검사 상태, 수정 전후 값과 근거 PDF는 비교표에 기록했다. [신규 문항 재검사 기록](added-difficulty-rereview-audit.csv) · [수정 JSONL](rereview-added/usapho-2026.jsonl)

- IPhO 2016~2026년 저장 실험 20문항을 공식 해설과 다시 대조했다. 2022년 E2는 중앙값을 0.2 낮췄고 2026년 E1은 0.1 높였다. 2026년 두 실험은 문제지와 해설의 일부 번호와 배점이 달라 과제 내용으로 항목을 연결했다. [2016~2023년 수정 JSONL](rereview-added/ipho-experiment-2016-2023.jsonl) · [2024~2026년 수정 JSONL](rereview-added/ipho-experiment-2024-2026.jsonl)

서술형은 공식 배점에서 어느 수준의 학생이 약 50%를 얻는지를, 객관식은 정답 확률이 약 50%인 수준을 기준으로 평가했다. JEE 복수선택형은 공식 부분점수 조건도 반영했다. 숫자는 실제 풀이 기록으로 보정하기 전의 초기 추정치다. [재평가 JSONL](rereview/)
