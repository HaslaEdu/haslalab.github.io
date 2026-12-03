# 문제 난이도 라벨링 (Codex) — 사용 순서

휴대폰이나 Codex 웹에서 할 수 있도록 정리한 순서입니다. API 키는 필요 없습니다.

채점 방식이 바뀌었습니다: 서술형은 사진·그리기로 낸 풀이를 루브릭으로 채점해 **부분 점수(득점/만점)** 로 레이팅을
움직이고, 객관식·숫자 답은 맞음/틀림입니다. 라벨의 step은 "보통 학생이 루브릭의 약 50 %를 받는 레벨",
p_median은 "그 레벨 중앙 학생의 점수 비율"입니다 (`CODEX_PROMPT.md`, daily-difficulty-v2).

## 준비 (한 번)

- Codex에 저장소 **HaslaEdu/haslalab.github.io** 를 연결하고 **`main` 브랜치**에서 작업하게 합니다
  (이 라벨링 도구는 main에 합쳐져 있습니다).
- 문제 묶음은 `tools/problem-bank/difficulty-batches/batch-01.jsonl` … `batch-14.jsonl` 입니다
  (모두 1322문제, 묶음당 약 95문제). 풀이·정답은 들어 있지 않습니다.

## 묶음 하나 라벨링하기 (묶음마다 반복)

1. Codex에 새 작업을 열고(저장소 HaslaEdu/haslalab.github.io, 브랜치 `main`) 아래를 붙여 넣습니다.
   `batch-01` 부분만 바꿉니다.

   ```
   main 브랜치에서 tools/problem-bank/difficulty-batches/CODEX_PROMPT.md 를 읽고 그대로 따라서 batch-01 을 라벨링해 줘. 결과는 tools/problem-bank/difficulty-results/batch-01.jsonl 에 저장하고, main에서 새 브랜치(예: difficulty/batch-01)를 만들어 그 파일만 커밋한 뒤 PR을 열어 줘. main에 직접 커밋하지 마.
   ```

2. Codex가 끝나면 PR에 `tools/problem-bank/difficulty-results/batch-01.jsonl` 하나만 들어 있는지 확인합니다.
   한 줄이 한 문제입니다. 다른 파일은 바뀌지 않아야 합니다.
3. PR(또는 브랜치) 이름을 Claude에게 알려 주고 **"넣어줘"** 라고 하면 됩니다. Claude가 결과를 가져와 검사하고
   (`import-difficulty.mjs`) 사이트에 반영합니다. PR을 직접 main에 합치지 않아도 됩니다.
4. 같은 묶음을 한 번 더 돌리고 싶으면 결과 파일 이름을 `batch-01.run2.jsonl` 처럼 바꿔 저장하게 하세요.
   가져오기 스크립트가 같은 문제의 판정을 모두 모아 중앙값을 씁니다.

한 번에 여러 묶음을 맡기지 마세요. 묶음 하나가 한 작업에 알맞은 크기입니다.

## 결과 가져오기 (보통은 Claude가 "넣어줘"로 합니다)

결과 파일이 모이면 (일부만 있어도 됩니다) 컴퓨터에서 직접 할 때는:

```
node tools/problem-bank/import-difficulty.mjs --model "codex"
```

- 잘못된 줄(모르는 id, 범위 밖 값, 중복)을 먼저 알려 주고, 오류가 있으면 아무것도 쓰지 않습니다.
  고친 뒤 다시 실행하세요. `--check` 를 붙이면 검사만 합니다.
- 통과하면 `practice/item-priors.json` 과 `community/src/item-priors-data.js` 를 씁니다.
  단계 분포, 판정이 많이 갈린 문제, 아직 라벨이 없는 문제를 출력합니다.
- 라벨이 없는 문제는 지금처럼 단계 공식(1000 + 100·step)을 그대로 씁니다.
- 그다음 `node tools/build-site-catalogue.cjs` 와 테스트(`node --test tests/test-item-priors.cjs`)를 돌리고 커밋합니다.
  main에 올리면 배포 워크플로가 Worker와 페이지를 함께 배포합니다.

## 문제 목록이 바뀌었을 때

문제가 추가·수정되면 `node tools/problem-bank/export-difficulty-batches.mjs` 로 묶음을 다시 만듭니다.
이미 받은 결과는 id로 합쳐지므로 그대로 두면 됩니다. 새 문제만 라벨이 없다고 나옵니다.
