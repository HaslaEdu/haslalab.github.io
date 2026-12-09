# Codex 레이팅 명령문 (한국 수능·교육청 제외 전체)

2026-12-08 오후 기준으로 남은 레이팅 작업 전부다. 한 줄이 Codex 작업 하나다. 그대로 복사해서 Codex에 붙여 넣는다.
결과가 PR로 올라오면 Claude가 검사하고 가져와서 반영한다.

- 오늘의 문제: batch-16·17까지 모두 반영했다. 남은 것은 범위에서 뺀 한국 수능·교육청(461문제)뿐이다.
- 올림피아드 아카이브: 5,588문제 중 1,349문제를 반영했다.
  - 문제지·책자를 문제 하나하나로 나눈 것(batch-101~119, 201~206)이 새로 생겼다. 문제마다 따로 레이팅한다.

## A. 아카이브: 일부만 된 묶음 (Codex 클라우드)

batch-01, 02, 03, 04, 06, 07, 08, 09, 10, 11에 빠진 문제가 있다(2~89문제씩). 아래 문장에서 `batch-06` 세 곳만 바꿔서 묶음마다 보낸다.
```
main 브랜치에서 tools/problemset/codex/CODEX_PROMPT.md 를 읽고 그대로 따라서 batch-06 중 tools/problemset/codex/results/ 아래 어느 파일에도 없는 문제만 평가해 줘. 모델 API는 쓰지 말고 PDF를 직접 읽고 판단해. 결과는 tools/problemset/codex/results/batch-06.run2.jsonl 에 저장하고 node tools/problemset/codex/import.mjs --check 를 통과시킨 뒤, main에서 새 브랜치(archive-rating/batch-06-run2)를 만들어 그 파일만 커밋하고 PR을 열어 줘. main에 직접 커밋하지 마.
```

## B. 아카이브: 아직 안 한 묶음 (Codex 클라우드)

batch-12~16, batch-101~119(책자를 문항별로 나눈 것), batch-201~206(문제지를 문제별로 나눈 것).
아래 문장에서 `batch-12` 세 곳만 바꿔서 묶음마다 보낸다. 101~ 이후 묶음은 한 줄이 문제지 안의 문제 하나다.
`paper_pages`에 적힌 쪽만 보고 그 문제 하나의 난이도를 매긴다.
```
main 브랜치에서 tools/problemset/codex/CODEX_PROMPT.md 를 읽고 그대로 따라서 batch-12 를 평가해 줘. 줄마다 paper_pages가 있으면 그 쪽의 그 문제 하나만 보고 판단해. 모델 API는 쓰지 말고 PDF를 직접 읽고 판단해. 결과는 tools/problemset/codex/results/batch-12.jsonl 에 저장하고 node tools/problemset/codex/import.mjs --check 를 통과시킨 뒤, main에서 새 브랜치(archive-rating/batch-12)를 만들어 그 파일만 커밋하고 PR을 열어 줘. main에 직접 커밋하지 마.
```

## C. 교재·강좌: 아직 자동 점수(rubric-v1)만 있는 1,661문제 (로컬 Codex만)

원본 PDF가 비공개라서 GitHub에 없다. Codex 클라우드에서는 못 하고, PDF가 있는 컴퓨터의 로컬 Codex에서 해야 한다.

| 교재 | 문제 |
|---|---|
| Carroll & Ostlie, An Introduction to Modern Astrophysics | 626 |
| Zangwill, Modern Electrodynamics | 578 (PR #732와 겹치는 부분은 빼기) |
| Zeilik, Introductory Astronomy and Astrophysics | 439 |
| Yale PHYS 200 기말·중간 예시 | 18 |

```
PR #726의 rating-design.md 방식 그대로, 로컬에 있는 Carroll & Ostlie "An Introduction to Modern Astrophysics" 원본 PDF를 직접 읽고 연습문제 전부를 1-C 원장 형식(문제 id, step, rating, 판단 근거)으로 평가해 줘. 모델 API는 쓰지 마. 결과는 tools/problem-bank/difficulty-results/ 아래 새 원장 파일 하나로 저장하고, 원본 PDF나 문제 본문은 커밋하지 말고, main에서 새 브랜치(codex/difficulty-ledger-carroll)를 만들어 PR을 열어 줘.
```
같은 문장에서 교재 이름과 브랜치 이름만 Zangwill(`-zangwill`, PR #732에 없는 장만), Zeilik(`-zeilik`), Yale PHYS 200(`-yale200`)으로 바꿔서 보낸다.

## D. 오늘의 문제 번역: 영어·한국어 외 11개 언어 (Codex 클라우드)

영어·한국어·일본어는 끝났다. 남은 언어는 zh, es, hi, vi, id, pt, fr, de, ru, bn이다.
AP·JEE(id가 ap1-, ap2-, apce-, apcm-, jeem-, jeea-)는 영어 시험이라 번역하지 않는다. F=ma·USAPhO 같은 올림피아드·경시대회는 번역한다.
그래서 언어마다 batch-13은 하지 않고, batch-12는 wopho 줄, batch-14·15는 fma 줄, batch-16은 univ·usapho 줄, batch-17은 전부 한다.
미리 번역해 두면 사이트가 AI 번역 API를 부르지 않는다. 아래 문장에서 `ja`와 `batch-01`만 바꿔서 보낸다.
일본어(ja)는 Claude 세션이 batch-01부터 하고 있으니 batch-05부터 보내면 된다.
```
main 브랜치에서 tools/i18n/problem-tr/CODEX_PROMPT.md 를 읽고 그대로 따라서 언어 ja, batch-01 을 번역해 줘. 모델 API나 번역 서비스는 쓰지 말고 직접 번역해. 결과는 tools/i18n/problem-tr/results/ja/batch-01.jsonl 에 저장하고 node tools/i18n/problem-tr/import.mjs --check 를 통과시킨 뒤, main에서 새 브랜치(tr/ja-batch-01)를 만들어 그 파일만 커밋하고 PR을 열어 줘. main에 직접 커밋하지 마.
```
