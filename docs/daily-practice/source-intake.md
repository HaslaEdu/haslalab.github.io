# 시험 자료 수집과 문제은행 적재

## 수집 범위

출처 목록은 2026-12-02까지 확인한 시험별 원본 링크, 정답·해설 링크, 회차, 언어, 자료 공백을 추적합니다. 같은 시험에 문제지·정답표·해설·채점표가 따로 있으면 각각 기록합니다. 찾아낸 공식 자료 범위와 자료 이용 범위를 별도로 확인합니다.

| 자료 | 수집 기준과 주의점 |
|---|---|
| JEE Main | 물리·화학·수학이 함께 있는 Paper 1에서 물리만 추출할 수 있게 회차·날짜·교시·언어를 기록. NTA가 공개한 원본 및 최종 정답 우선. 이전 대회와 비공식 복원본은 출처를 확인한 뒤 별도 표시. [공식 아카이브](https://jeemain.nta.nic.in/documents/) · [출처 목록](sources/jee.json) |
| JEE Advanced | 연도별 Paper 1·2와 공식 최종 정답. 이전 IIT-JEE 명칭과 구분하고 구판은 당시 시험 형식과 언어를 유지. [공식 문제지](https://jeeadv.ac.in/archive.html) · [출처 목록](sources/jee.json) |
| F=ma | AAPT 공식 시험과 개정 해설 우선. A/B 회차를 별도 시험지로 기록. 이전 대표팀 선발·준준결승 자료는 별도 계열로 추적. [AAPT 원본](https://www.aapt.org/physicsteam/PT-exams.cfm) · [출처 목록](sources/aapt.json) |
| PhysicsBowl | 연도별 공식 시험지와 답안·해설. Division I·II가 한 PDF에 있는 해는 문항마다 공통·I 전용·II 전용 여부를 확인. 취소된 2020년과 비공개 기간은 공백으로 기록. [AAPT 원본](https://aapt.org/Programs/PhysicsBowl/printexams.cfm) · [출처 목록](sources/aapt.json) |
| AP Physics C Mechanics / Electricity and Magnetism | 공식 공개 FRQ, 채점 가이드, 공개 연습 시험과 샘플을 링크로 수집. 시험 형식이 바뀐 연도 구분. 연도별 보안 객관식은 공개 범위를 확인할 수 없는 자료로 기록. [Mechanics](https://apcentral.collegeboard.org/courses/ap-physics-c-mechanics/exam/past-exam-questions) · [E&M](https://apcentral.collegeboard.org/courses/ap-physics-c-electricity-and-magnetism/exam/past-exam-questions) · [출처 목록](sources/ap.json) |

기존 대회 PDF 카탈로그의 [JEE Main](../../tools/theory/jeem.json), [JEE Advanced](../../tools/theory/jeea.json), [F=ma](../../tools/theory/fma.json), [PhysicsBowl](../../tools/theory/physicsbowl.json)은 대조 자료입니다. HaslaLab의 JEE·F=ma·AP 형식 창작 문항은 [연습 트랙](../../practice/tracks.json)에서 출처를 표시하고 재사용합니다. 원본 PDF 카탈로그, 창작 문제, 구조화된 기출 문항은 서로 다른 수량으로 집계합니다.

## 자료 상태와 이용 범위

| 단계 | 확인 증거 |
|---|---|
| 링크 발견 | 공식 아카이브나 출처가 명시된 보존 사이트에서 확인한 주소·회차·자료 종류. 아카이브 검색 페이지만 확인한 경우에는 `archive-index` |
| 파일 검증 | 접근 가능한 원본의 실제 바이트·PDF 형식·크기·SHA-256·접근일·최종 URL 확인. 개정판과 정답표의 시험지 버전 일치 확인 |
| 문항 추출 | 물리 문항만 선별. 시험지·연도·회차·과목·번호·소문항 및 페이지 위치로 원본과 연결 |
| 문항 검토 | 지문·보기·그림·정답·해설 연결, 앞 문항 참조, 단위·부호·번역, 공식 정정 사항을 검토하고 분야·난이도 지정 |
| 일일 문제 적재 | 현재 사용 방식에 맞는 이용 근거가 있고, 서버가 답안 형식에 맞게 채점할 수 있는 정규 문항 |

매니페스트의 연도·회차는 출처 링크 범위입니다. F=ma 파일은 기존 HaslaLab 릴리스에서 확보한 문제지·답안·해설 PDF 72개를 GitHub Actions로 비공개 문제은행 R2에 복사했습니다. 신규 저장 63개와 기존 9개 모두 서버에서 다시 읽어 SHA-256을 확인했습니다. D1 접근은 기존 GitHub 자격 증명으로 HTTP 403을 반환했고, 문항 초안은 아직 적재되지 않았습니다. JEE·PhysicsBowl 및 AP Physics C는 출처 목록 단계입니다. [F=ma 저장 실행 기록](https://github.com/HaslaEdu/haslalab.github.io/actions/runs/46827514314)

- **AP Physics C**는 `link-only`로 기록합니다. College Board는 공식 사이트 링크를 허용하며, 저작물의 생성형 AI 활용에는 허가를 부여하지 않는다고 안내합니다. HaslaLab 창작 문제는 기존 출처와 자체 채점으로 이어갑니다. [College Board 저작권 안내](https://privacy.collegeboard.org/copyright-trademark/request-instructions) · [활용 허가 안내](https://privacy.collegeboard.org/copyright-trademark/request-form)
- **JEE**는 NTA의 복제 허가·출처 표시 조건과 JEE Advanced의 권리 표시를 파일별 이용 검토의 시작점으로 사용합니다. 원본 링크와 HaslaLab 내 원문 제공·번역·자동 채점에 필요한 이용 근거를 따로 기록합니다. [JEE Main 저작권 정책](https://jeemain.nta.nic.in/copyright-policy/) · [JEE Advanced 아카이브](https://jeeadv.ac.in/archive.html)
- **AAPT**는 현재 시험지 및 과거 보존본의 권리 표시를 기록합니다. 별도 방법으로 공개된 일부 이전 선발 자료에는 출처 표시를 전제로 하는 비상업 이용 문구가 붙어 있습니다. 당시 자료의 조건을 다른 연도나 보존본에 적용할 때는 개별 근거를 확인합니다. [AAPT 선발 자료](https://psrc.aapt.org/psrc/items/detail.cfm?ID=390) · [AAPT PhysicsBowl](https://aapt.org/Programs/PhysicsBowl/printexams.cfm)

## 적재 인수 절차

1. 목록을 구조 검증하고, 기존 서버의 공개 승인 문항을 `contest`, `book`, `course`로 각각 조회해 정규 출처·문항 ID를 확보합니다. 소유자 전용 교재 저장소의 자료도 현재 노출·이용 조건을 따른 경로로 조회합니다. [기존 문제은행과 비공개 독서 경로](../../problem-bank/README.md)
2. 사용할 수 있는 원본은 기존의 비공개 적재 절차로 보관합니다. 영수증에는 원본 URL, 가져온 시각, 파일 해시, 우선 출처, 버전, 이용 근거를 기록합니다. 링크만 허용되는 자료는 공식 사이트에서 읽기 위한 링크로 유지합니다.
3. 본문·정답·해설이 맞는지 확인합니다. 취소·오류 문항, 대체 정답, 복수 정답, JEE 물리가 포함된 혼합 시험지, PhysicsBowl 공통 문항, AP 연습 샘플을 각각 표시합니다.
4. 동일 출처·문항 위치, 원본 해시, 정규화한 지문·그림을 대조합니다. 번역, 시험지 재배포, 다른 출처에 재수록된 문항은 검토 후 문항 계열을 공유합니다. 원본 정규 ID를 유지합니다.
5. 기존 [문제은행 인덱스 준비 절차](../../problem-bank/README.md#data-preparation)를 사용해 승인 자료의 검색 및 일일 추천용 메타데이터를 만듭니다. 각 단계의 수량과 차이를 `출처 × 연도 × 회차 × 언어`로 집계합니다.

## 매니페스트 계약

세 JSON 파일의 `version`은 1입니다. `series`에는 시리즈 ID, 주최 기관, 범위 설명, 출처 페이지, 자료 공백, 회차 레코드가 있습니다. 각 회차는 `year`, `edition`, `scope`, `subject`(`mixed` 또는 `physics`)와 HTTPS 자산 목록을 갖습니다. 자산 종류는 `question`, `answer-key`, `solution`, `combined`, `booklet`, `archive-index` 또는 `marking-guide`입니다. `archive-index`의 수를 문제지 수에 합치지 않습니다. `acquisition`은 현재 목록에서 명시한 이용 방식이며, 필드가 비어 있어도 원문 활용을 승인한 것으로 해석하지 않습니다.

```sh
python tools/problem-bank/daily-practice-sources.py
```
