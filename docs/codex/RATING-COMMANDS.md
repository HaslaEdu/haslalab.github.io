# Codex 레이팅 명령문 (한국 수능·교육청 제외 전체)

2026-12-08 기준으로 남은 레이팅 작업 전부다. 한 줄이 Codex 작업 하나다. 그대로 복사해서 Codex에 붙여 넣는다.
결과가 PR로 올라오면 Claude가 검사하고 가져와서 반영한다.

한국 수능·교육청 문제(오늘의 문제 batch-01~05의 `kr-exam`)는 이번 범위에서 뺐다.

## A. 오늘의 문제: 아직 레이팅이 없는 149문제 (Codex 클라우드)

batch-12~15에서 레이팅이 없던 문제만 골라 두 묶음으로 다시 나눴다.

| 묶음 | 문제 | 내용 |
|---|---|---|
| batch-16 | 89 | AP Physics 2 24, AP C E&M 30, JEE Advanced 35 |
| batch-17 | 60 | 대학물리 30, USAPhO 30 |

```
main 브랜치에서 tools/problem-bank/difficulty-batches/CODEX_PROMPT.md 를 읽고 그대로 따라서 batch-16 을 라벨링해 줘. 모델 API는 쓰지 말고 직접 읽고 판단해. 결과는 tools/problem-bank/difficulty-results/batch-16.jsonl 에 저장하고, main에서 새 브랜치(difficulty/batch-16)를 만들어 그 파일만 커밋한 뒤 PR을 열어 줘. main에 직접 커밋하지 마.
```
```
main 브랜치에서 tools/problem-bank/difficulty-batches/CODEX_PROMPT.md 를 읽고 그대로 따라서 batch-17 을 라벨링해 줘. 모델 API는 쓰지 말고 직접 읽고 판단해. 결과는 tools/problem-bank/difficulty-results/batch-17.jsonl 에 저장하고, main에서 새 브랜치(difficulty/batch-17)를 만들어 그 파일만 커밋한 뒤 PR을 열어 줘. main에 직접 커밋하지 마.
```

## B. 올림피아드 아카이브: 2,321문제 (Codex 클라우드)

- batch-01은 PR #733과 #736으로 118/150이 들어왔다. 나머지 32문제만 다시 한다.
- batch-02~16은 아직 아무것도 하지 않았다. 묶음마다 150문제이고, batch-16만 71문제다.

batch-01의 나머지:
```
main 브랜치에서 tools/problemset/codex/CODEX_PROMPT.md 를 읽고 그대로 따라서 batch-01 중 tools/problemset/codex/results/batch-01.jsonl 과 열린 PR #733·#736에 없는 문제만 평가해 줘. 모델 API는 쓰지 말고 PDF를 직접 읽고 판단해. 결과는 tools/problemset/codex/results/batch-01.run3.jsonl 에 저장하고 node tools/problemset/codex/import.mjs --check 를 통과시킨 뒤, main에서 새 브랜치(archive-rating/batch-01-run3)를 만들어 그 파일만 커밋하고 PR을 열어 줘. main에 직접 커밋하지 마.
```

batch-02~16은 아래 문장에서 `batch-02` 두 곳만 바꿔서 15번 보낸다.
```
main 브랜치에서 tools/problemset/codex/CODEX_PROMPT.md 를 읽고 그대로 따라서 batch-02 를 평가해 줘. 모델 API는 쓰지 말고 PDF를 직접 읽고 판단해. 결과는 tools/problemset/codex/results/batch-02.jsonl 에 저장하고 node tools/problemset/codex/import.mjs --check 를 통과시킨 뒤, main에서 새 브랜치(archive-rating/batch-02)를 만들어 그 파일만 커밋하고 PR을 열어 줘. main에 직접 커밋하지 마.
```

## C. 교재·강좌: 아직 자동 점수(rubric-v1)만 있는 1,661문제 (로컬 Codex만)

원본 PDF가 비공개라서 GitHub에 없다. Codex 클라우드에서는 못 하고, PDF가 있는 컴퓨터의 로컬 Codex에서 해야 한다.
지난번 원장(`item-rating-priors.ndjson`)과 같은 형식으로 올린다.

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
