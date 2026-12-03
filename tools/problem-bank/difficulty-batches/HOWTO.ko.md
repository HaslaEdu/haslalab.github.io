# 문제 난이도 라벨링 (Codex) — 사용 순서

휴대폰이나 Codex 웹에서 할 수 있도록 정리한 순서입니다. API 키는 필요 없습니다.

## 준비 (한 번)

- Codex에 이 저장소(haslalab.github.io)를 연결하고, 이 브랜치를 엽니다.
- 문제 묶음은 `tools/problem-bank/difficulty-batches/batch-01.jsonl` … `batch-14.jsonl` 입니다
  (모두 1322문제, 묶음당 약 95문제). 풀이·정답은 들어 있지 않습니다.

## 묶음 하나 라벨링하기 (묶음마다 반복)

1. Codex에 새 작업을 열고 아래 한 줄을 붙여 넣습니다. `batch-01` 부분만 바꿉니다.

   ```
   tools/problem-bank/difficulty-batches/CODEX_PROMPT.md 를 읽고 그대로 따라서 batch-01 을 라벨링해 줘. 결과는 tools/problem-bank/difficulty-results/batch-01.jsonl 에 저장해.
   ```

2. Codex가 끝나면 `tools/problem-bank/difficulty-results/batch-01.jsonl` 파일이 생겼는지 확인합니다.
   한 줄이 한 문제입니다. 다른 파일은 바뀌지 않아야 합니다.
3. Codex에서 그 결과 파일만 커밋(또는 PR)합니다.
4. 같은 묶음을 한 번 더 돌리고 싶으면 결과 파일 이름을 `batch-01.run2.jsonl` 처럼 바꿔 저장하게 하세요.
   가져오기 스크립트가 같은 문제의 판정을 모두 모아 중앙값을 씁니다.

한 번에 여러 묶음을 맡기지 마세요. 묶음 하나가 한 작업에 알맞은 크기입니다.

## 결과 가져오기

결과 파일이 모이면 (일부만 있어도 됩니다) Codex 또는 컴퓨터에서:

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
