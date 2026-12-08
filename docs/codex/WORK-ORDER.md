# Codex 작업 지시서: 레이팅과 번역 전체

모델 API는 쓰지 않는다. Codex가 파일과 PDF를 직접 읽고 판단·번역한다. 작업 하나에 묶음 하나씩 맡기고, 결과 파일 하나만
담은 PR을 연다. main에 직접 커밋하지 않는다. 결과를 사이트에 반영하는 일(검사 → 가져오기 → 빌드 → 배포)은 Claude가 한다.

진행 상황은 이슈 #727에 적는다.

## 0. 기존 로컬 결과 올리기 (로컬 Codex에서 한 번)

PR #726 인수인계에 적힌 로컬 결과를 GitHub에 올린다. 원본 PDF처럼 권리가 있는 파일은 올리지 않는다.
업로드할 파일:
- 물리 초기 레이팅 16,176개: `item-rating-priors.ndjson`
- 재검토 결과: `rereview/`, `rereview-added/`
- 기타 결과: `book-review-queue.json`, `*-source-reviews.json`, `progress-snapshot.json`

```
기존 Codex 작업공간의 tools/problem-bank/difficulty-results/ 아래 결과 파일(원본 PDF 제외)을 main에서 만든 새 브랜치 codex/difficulty-ledger-upload 에 커밋하고 PR을 열어 줘. 각 줄에 문제 id, step, rating, 판단 근거 필드가 그대로 남아 있어야 해. main에 직접 커밋하지 마.
```

## 1. 레이팅

| 작업 | 범위 | 지시서 | 묶음 | 결과 위치 |
|---|---|---|---|---|
| 1-A 오늘의 문제 | 모의고사·수능, AP, JEE, F=ma, USAPhO, 대학물리, 대회 본문 1,417문제 | `tools/problem-bank/difficulty-batches/CODEX_PROMPT.md` | batch-01 ~ 15 | `tools/problem-bank/difficulty-results/<batch>.jsonl` |
| 1-B 올림피아드 아카이브 | 문제 목록(#/problems)의 국제·국가 올림피아드 2,321문제 | `tools/problemset/codex/CODEX_PROMPT.md` | batch-01 ~ 16 | `tools/problemset/codex/results/<batch>.jsonl` |
| 1-C 교재·JEE·학교 강좌 | 문제은행 교재 약 6,900문제, JEE Main·Advanced, 학교 강좌 | PR #726의 `rating-design.md` 방식 그대로 | 로컬 작업 순서대로 | 0번과 같은 원장 형식으로 올린다 |

1-C의 진행 순서는 인수인계 문서를 따른다:
1. Zangwill 13장 이후를 검토한다.
2. Physics Bowl·IPhO의 도표 누락을 메운다.
3. JEE의 남은 회차를 문항 단위로 나눈다.
4. AP의 공식 도표와 대조한다.
5. 나머지 교재를 검토한다.

명령 예시:
```
main 브랜치에서 tools/problem-bank/difficulty-batches/CODEX_PROMPT.md 를 읽고 그대로 따라서 batch-01 을 라벨링해 줘. 모델 API는 쓰지 말고 직접 읽고 판단해. 결과는 tools/problem-bank/difficulty-results/batch-01.jsonl 에 저장하고, main에서 새 브랜치(difficulty/batch-01)를 만들어 그 파일만 커밋한 뒤 PR을 열어 줘. main에 직접 커밋하지 마.
```
```
main 브랜치에서 tools/problemset/codex/CODEX_PROMPT.md 를 읽고 그대로 따라서 batch-01 을 평가해 줘. 모델 API는 쓰지 말고 PDF를 직접 읽고 판단해. 결과는 tools/problemset/codex/results/batch-01.jsonl 에 저장하고 node tools/problemset/codex/import.mjs --check 를 통과시킨 뒤, main에서 새 브랜치(archive-rating/batch-01)를 만들어 그 파일만 커밋하고 PR을 열어 줘. main에 직접 커밋하지 마.
```

## 2. 연습 문제 본문 번역

- 지시서: `tools/i18n/problem-tr/CODEX_PROMPT.md`
- 묶음: `batch-01` ~ `batch-17`
- 결과: `tools/i18n/problem-tr/results/<lang>/<batch>.jsonl`

대회 문제(OPhO·EuPhO·Physics Cup·WoPhO·BAUPC·Eötvös)는 사이트 본문이 한국어 전사본이다. 영어는 원문 PDF의 문장을
옮겨 적고, 한국어를 다시 영어로 번역하지 않는다. 각 줄의 `original` 필드에 원문 PDF가 있다.

| 순서 | 언어 | 묶음 | 내용 |
|---|---|---|---|
| 1 | en | 02 ~ 12 | 01은 끝났다. 모의고사는 번역, 대회 문제는 원문 영어 |
| 2 | ko | 12 ~ 17 | AP·JEE·F=ma·USAPhO·대학물리 |
| 3 | ja, zh, es, hi, vi, id, pt, fr, de, ru, bn | 각 01 ~ 17 | |

```
main 브랜치에서 tools/i18n/problem-tr/CODEX_PROMPT.md 를 읽고 그대로 따라서 언어 en, batch-02 를 번역해 줘. 모델 API는 쓰지 말고 직접 번역해. 결과는 tools/i18n/problem-tr/results/en/batch-02.jsonl 에 저장하고 node tools/i18n/problem-tr/import.mjs --check 를 통과시킨 뒤, main에서 새 브랜치(tr/en-batch-02)를 만들어 그 파일만 커밋하고 PR을 열어 줘. main에 직접 커밋하지 마.
```

## 3. 기출 PDF 번역 (영어·한국어가 없는 문제지)

- 목록: `docs/codex/paper-language-gaps.csv`. 문제지 844개에 영어나 한국어가 없다.
  - 영어 없음 425개. 대부분 TST와 국가 대회(러시아, 베트남, 일본, 독일, 폴란드, 에스토니아, 아르헨티나 등)다.
  - 한국어 없음 713개. IPhO 98, JPhO 46, ONF 42, VPhO 41, BPhO 40, F=ma 36 등이다.
  - 둘 다 없음 294개.
- 방법: 지난번 번역 PDF 업로드(`codex/translated-pdf-upload-20261117`, `_translation_staging/`)와 같은 방식이다.
  - 원문 PDF의 배치와 도표를 유지한 번역 PDF를 만든다.
  - 검증 후 `<대회>_<연도>_<문제>_EN.pdf`, `_KO.pdf`로 올린다.
  - 카탈로그(`catalogue/theory-*.js`)의 `papers`에 새 언어를 넣는다.
- 순서:
  1. TST·국가 대회의 영어
  2. IPhO·APhO의 한국어
  3. 나머지 한국어
- 목록 다시 만들기: `node tools/seo/paper-language-gaps.mjs`
- 새 방식(문제별 텍스트): PDF 번역 대신 문제마다 원문·영어·한국어 텍스트와 그림을 만들어 문제 은행에 넣는다.
  지시서 `tools/archive-text/PROMPT.md`, 묶음 `tools/archive-text/batches/` (p1 영어 없음 → p2 한국어 없음 → p3 나머지).

```
docs/codex/WORK-ORDER.md 3번과 docs/codex/paper-language-gaps.csv 를 읽고, 영어가 없는 vntst 문제지들을 지난번 번역 PDF 업로드(_translation_staging) 방식대로 영어로 번역해 올려 줘. 수식·도표·배점은 원문 그대로 두고, main에서 새 브랜치를 만들어 PR을 열어 줘. main에 직접 커밋하지 마.
```
