# 오늘의 문제: 레이팅 모델 (rating model)

일일 문제(daily problems)의 난이도, 채점 결과별 레이팅, 사용자 설정을 한 척도로 정리한 문서입니다.
구현: `community/src/practice-rating.js`(순수 계산), `community/src/practice-progress.js`(서버 기록·보정),
`community/src/practice-grade.js`(서술형 채점 → 레이팅), `community/src/learner-profile.js`(설정 저장),
`practice-tools.js`(페이지 쪽 같은 계산과 출제), `practice.js`(화면), `community/src/item-priors.js`(서버의 문항 prior),
`tools/problem-bank/export-difficulty-batches.mjs`·`import-difficulty.mjs`(문항 난이도 라벨링).

유지한 것(owner 결정): **힌트**(XP 힌트당 −25 %, 하한 25 %, 내일 한 번 재출제, 상승폭 힌트당 1/3 감소·3개부터 상승 없음,
하락은 그대로)와 **못 풀겠어요**(S=0, 레벨 레이팅 최소 K/2 하락, 재출제 없음)는 지금 동작 그대로입니다.

**자가 채점은 레이팅에서 뺍니다**(owner 결정, 2026-12). 채점 없이 누른 "풀었어요"(또는 "못 풀었어요")는 레벨·단원 레이팅도,
문항 보정도 움직이지 않습니다. 레이팅을 움직이는 것은 확인된 결과(서버 채점, 객관식·단답 확인)와 "못 풀겠어요"뿐입니다(3절).

## 1. 척도 하나 (one scale)

| 항목 | 값 |
|---|---|
| 척도 | Elo, 10진 로지스틱, 400점 |
| 문항 step s | R = 1000 + 100·s (1 step = 100 Elo ≈ 0.576 logit, 1 logit ≈ 173.7 Elo) |
| 예측 정답률 E (predicted p) | E = 1 / (1 + 10^((R_item − R_user)/400)) |
| 레벨 레이팅 R_L (practice_daily) | L1–L4 하나씩. 시작 = 레벨 step 중앙, 범위 = 레벨 step ±1. K = 48(처음 10회), 20(이후) |
| 단원 레이팅 R_U (practice_skills) | 기존 테이블 재사용. 일일 문제 이벤트의 K_U = 32 |
| 실효 레이팅 R_eff (effective) | R_eff = R_L + α·(R_U − R_L), α = min(0.5, n_U/(n_U+10)). 단원 기록이 없으면 R_eff = R_L |

다른 척도는 일일 문제에 쓰지 않습니다. 문제은행 모델(`problem-bank-model.js`)의 자연로그 logit은 그 모델 안에서만 씁니다.
환산이 필요하면 Elo = 173.7·logit 입니다.

### 문항 초기값 (item prior)

prior는 **서버가 정합니다**(`community/src/item-priors.js`).

1. 라벨이 있는 문항: `practice/item-priors.json`의 `r`(아래 "난이도 라벨링"). 페이지가 보내는 step은 쓰지 않습니다.
2. 라벨이 없는 문항: 아래 step 공식. step은 페이지가 보냅니다(라벨이 생기기 전까지의 임시 방법).

| 출처 | 초기 R_item (step 공식) |
|---|---|
| 트랙·한국 시험 계산 문항 (learn-path step s) | 1000 + 100·s |
| 대회 문항 (contests.json의 step c, 문항 위치 pos) | 1000 + 100·c + 50·clamp(pos − 2, −1, 2) → 1번 −50, 2번 0, 3번 +50, 4번 이후 +100 |
| 문제은행 별 ★1–5 (일일 풀에는 아직 없음) | step = ★ + 3 → 1300 + 100·★ (페이지의 교재 추천이 이미 쓰는 대응) |
| 4축 rubric-v1 점수 | 아직 대응 없음 (보류) |

모든 prior는 1100–2000으로 자릅니다. 페이지는 prior를 소수 step으로 보냅니다(예: 대회 7번 3번 문항 → step 7.5).
라벨이 없는 문항은 서버가 처음 본 step으로 prior를 고정하고 이후 값은 무시합니다. 나중에 라벨이 생기면 그 문항의 다음
이벤트에서 prior를 라벨로 옮기고, 그동안 모인 증거는 함께 옮깁니다(raw ← raw + (새 prior − 옛 prior), `prior_src = 'label'`).

페이지의 출제(5절)는 서버가 보정한 rating(n > 0) → 라벨 prior(`practice/item-priors.json`) → step 공식 순으로 씁니다
(`practice-tools.js pickRating`).

### 난이도 라벨링 (Codex, owner가 직접 실행)

API를 부르지 않고, owner가 Codex에서 묶음별로 라벨을 받습니다. 사용 순서는
`tools/problem-bank/difficulty-batches/HOWTO.ko.md`에 있습니다.

1. `node tools/problem-bank/export-difficulty-batches.mjs`
   - 일일 풀 전체(L1–L4의 계산·트랙·대회 문항, 1322문항)를 약 100문항씩 `difficulty-batches/batch-NN.jsonl`로 씁니다.
   - 한 줄: id, track, 답 형식, 현재 step prior, 문제 본문(정답·풀이·힌트 없음), 그림 경로.
   - `CODEX_PROMPT.md`(rubric, step 2–9마다 이 은행의 기준 문항 7개, 판정 3회, 출력 형식)도 함께 만듭니다.
2. Codex가 묶음마다 `difficulty-results/<batch>.jsonl`을 씁니다. 문항마다 독립 판정 3회입니다.
   - 판정 하나: step(1.0–10.0, 보통 학생이 루브릭의 약 50 %를 받는 레벨), p_median(그 레벨 중앙 학생의 점수 비율)
   - 결과(S)의 기준은 채점 방식 그대로: 서술형은 사진·그리기 풀이의 루브릭 득점/만점(부분 점수),
     객관식·숫자 답은 맞음/틀림. 객관식은 찍기 효과로 step을 조금(0.2–0.5) 낮추고, 그림을 못 본 문항은 `fig_unseen`
     (`daily-difficulty-v2`)
   - 하위 점수: concept 1–5, computation 1–5, steps 1–15, traps 1–5, minutes 1–90
3. `node tools/problem-bank/import-difficulty.mjs`
   - 검사: 모르는 id, 범위 밖 값, 한 파일 안 중복. 오류가 있으면 아무것도 쓰지 않습니다.
   - 문항마다 계산
     - step = 판정 step의 중앙값
     - r = 1000 + 100·step (1100–2000)
     - spread = (최대 − 최소 step)·100 Elo
     - k = shrinkOf(spread) (2절)
   - 출력: `practice/item-priors.json`(페이지), `community/src/item-priors-data.js`(Worker, `{id: [r, k]}`만)
   - 요약: 단계 분포, spread가 큰 문항, 라벨이 아직 없는 문항
   - 같은 묶음을 여러 번 돌린 파일(`batch-03.run2.jsonl`)은 판정을 합쳐 중앙값을 냅니다.
4. `tests/test-item-priors.cjs`가 확인하는 것
   - 묶음이 풀을 정확히 덮고, 묶음에 정답·풀이가 없음
   - 두 출력 파일이 서로 같음
   - 값이 범위 안에 있음
   - 라벨 없는 문항은 공식 prior를 씀

Worker 번들에 더해지는 크기는 문항당 약 50바이트(1322문항 전부 라벨이면 약 70 KB, gzip 약 15 KB)입니다.

## 2. 문항 난이도 보정 (item calibration)

테이블 `practice_item_stats(item_id, prior, raw, rating, n, users, sum_s, sum_p, last_at)`.

- 갱신 대상: 일일 문제의 **사용자별 첫 응답** 가운데 결과가 확인된 것(서버 채점, 객관식·단답 확인, 못 풀겠어요)만.
  자가 채점은 이벤트가 아니므로 보정에 들어가지 않습니다.
- 조작 방지 (manipulation guards)
  - 레벨 레이팅 기록이 5회 미만인 사용자는 반영하지 않음 (N_MIN = 5)
  - 사용자당 24시간에 문항 보정 20건까지 (ITEM_USER_DAY_CAP = 20)
  - 이상 패턴: 최근 이벤트 20개 중 15개 이상이 있고, 전부 S ≥ 0.99인데 평균 p ≤ 0.5이거나, 전부 S ≤ 0.01인데 평균 p ≥ 0.6이면 반영 안 함
- 가중치 w (출처별): 서술형 채점 1.0, 객관식·단답 0.75, 못 풀겠어요 0.75
- 갱신식 (K_I = 16)
  - raw ← raw + K_I · w · (p − S) · h, 여기서 h = max(0, 1 − 힌트/3)는 사용자가 이긴 경우(S > p, 문항이 쉬워지는 쪽)에만 곱함
  - raw는 prior ± 600 안으로 자름
  - n ← n + w
  - **rating = prior + n/(n+k) · (raw − prior)** (shrinkage: n=k이면 절반만 반영)
  - k는 prior의 의사 표본 수(pseudo-count)입니다. step 공식 prior는 k = 20입니다.
  - 라벨 prior는 판정 3회의 spread로 정합니다. spread ≤ 50 Elo면 40, spread ≥ 300 Elo면 10, 그 사이는 직선입니다(`shrinkOf`).
    판정이 잘 맞은 라벨일수록 학습자 결과가 더 많이 쌓여야 움직입니다. 판정이 3회 미만이면 k ≤ 20입니다.
  - k는 `practice_item_stats.shrink`, prior의 출처는 `prior_src`('label' | 'step')에 저장합니다.
- p는 이벤트에 기록한 예측값 E(R_eff, R_item)입니다.
- 공개: `GET /api/practice/items` (로그인 사용자, 시간당 60회)가 n > 0인 문항의 `{id: [rating, n]}`을 돌려줍니다.
  게스트는 라벨 prior, 없으면 step 공식을 씁니다.

### 수렴 보고 (라벨 prior vs 보정값)

`GET /api/admin/practice/item-priors?min_n=20` (관리자). 라벨 prior가 있고 가중 응답 수 n ≥ min_n인 문항을 비교합니다.

| 값 | 뜻 |
|---|---|
| `bias` | 평균(rating − prior). +면 라벨이 실제보다 쉽게 봤다는 뜻 |
| `raw_bias` | shrinkage 전 평균(raw − prior) |
| `rmse` | prior와 rating 차이의 RMSE |
| `corr` | prior와 rating의 상관 |
| `surprise` | 평균(S − p): 예측보다 잘 풀었으면 + |
| `largest` | 차이가 큰 20문항 |
| `sources` | prior 출처별 문항 수 / 응답 있음 / 수렴(n ≥ min_n) |

같은 숫자를 D1에서 직접 볼 때:

```sql
SELECT COUNT(*) AS items,
       ROUND(AVG(rating - prior), 1) AS bias,
       ROUND(AVG(raw - prior), 1) AS raw_bias,
       ROUND(SQRT(AVG((rating - prior) * (rating - prior))), 1) AS rmse,
       ROUND((AVG(prior * rating) - AVG(prior) * AVG(rating))
         / SQRT((AVG(prior * prior) - AVG(prior) * AVG(prior)) * (AVG(rating * rating) - AVG(rating) * AVG(rating))), 3) AS corr
FROM practice_item_stats WHERE prior_src = 'label' AND n >= 20;
```

(SQLite에 SQRT가 없는 빌드라면 관리자 API를 쓰세요.)

## 3. 채점 결과별 레이팅 (rating per grading outcome)

모든 레이팅 이벤트는 같은 식입니다.

- Δ = K · k_s · (S − E) · h
- 못 풀겠어요는 레벨에서 Δ = min(Δ, −K/2)
- 레벨 범위로 clamp

| 출처 source | 결과 S | k_s (K 배율) | 문항 가중치 w | 검증 |
|---|---|---|---|---|
| `graded` 서술형 (AI 루브릭 채점) | `gradeS`: 통과 1 · 계산 실수만 0.85 · 그 밖 득점/만점(최대 0.7) | 1 | 1.0 | 서버 채점 기록(practice_graded)만 사용 |
| `mc` 객관식·단답 | 정답 1 / 오답 0 | 1 | 0.75 | 브라우저가 정답표로 확인. 서버 검증은 아직 없음 → `verified=0` |
| `giveup` 못 풀겠어요 | 0, 레벨 하락 최소 K/2 | 1 | 0.75 | 자가 보고 |
| 힌트·건너뛰기 | 이벤트 없음 | – | – | – |

- **힌트**: 상승(Δ > 0)에만 h = max(0, 1 − 힌트/3)를 곱함. 하락은 그대로(현재 규칙). 서술형은 서버가 기록한 힌트 수를 씀.
- **예시** (K = 48, E = 0.5)
  - 서술형 6/10: Δ = 48 · (0.6 − 0.5) = +4.8
  - 서술형 3/10: Δ = −9.6
  - 힌트 1개 + 서술형 6/10: +3.2
  - 객관식 정답: +24
- **객관식에 K를 줄이지 않는 이유**: 클라이언트 보고값으로 바뀌는 것은 그 사용자 자신의 난이도뿐입니다. 다른 사람에게
  영향을 주는 문항 보정에서만 가중치를 0.75로 낮춥니다. 정답표를 서버에서 읽어 검증하는 일은 보류했습니다(6절).
- **하루 한 번 규칙**: 같은 문제는 하루 한 번만 레이팅을 움직이고, 하루 60개까지입니다(기존 규칙 유지). 서술형은 그날 첫 채점이 이벤트입니다.
  자가 채점은 이 횟수를 쓰지 않습니다(`RATED_RESULTS = right, wrong, giveup`).

### 자가 채점은 반영하지 않음 (no self-marks)

- 채점 없는 "풀었어요"/"못 풀었어요"(`solved`/`missed`, 채점 id 없음)는 어디서든 레이팅 이벤트가 아닙니다.
  - 서버는 시도로 기록만 합니다. 레벨·단원 레이팅, 문항 보정은 움직이지 않습니다.
  - 일일 문제에서는 리그 XP도 없습니다(`league.js attemptXp`, 전에는 절반을 줬습니다).
  - 대회·교재 탭의 자가 채점 "풀었어요"는 리그 XP 절반을 그대로 받습니다. 단원 레이팅은 움직이지 않습니다.
  - 트랙 문제를 힌트를 보고 맞힌 `solved`는 확인된 답이므로 일일 문제 밖에서 지금처럼 단원 레이팅을 절반으로 움직입니다
    (`selfMarked`가 이 경우를 뺍니다).
  - 예전 페이지가 보내는 일일 `solved`도 같은 규칙으로 무시합니다. 배치 전체를 거부하지 않습니다(대기열이 막히지 않도록).
- 서술형(사진·필기) 일일 문제의 화면
  - 채점 전: "풀었어요"는 꺼져 있습니다.
  - 채점 뒤: 단추가 **"넘어가기"**가 되고 다음 문제로 가기만 합니다. 레이팅은 채점이 이미 한 번 움직였습니다.
  - 게스트, 채점 횟수 소진(도중에 `grade_limit`이 와도 같음): 풀이 링크를 보고 바로 **"넘어가기"**를 누를 수 있습니다.
    - 화면에 "채점 받지 않은 문제는 레이팅에 반영되지 않습니다"를 보여 줍니다.
    - 기록은 일일 문맥의 `skip`입니다. 레이팅·문항 보정·XP·하루 목표에 들어가지 않습니다. 연속 학습일은 셉니다.
- 객관식·단답은 지금 그대로입니다(페이지가 확인한 S = 1/0).
- **서술형 S 규칙** (owner 결정, 2026-12; `practice-grade.js` `gradeS`, 기출 목록과 일일 문제가 같은 규칙):
  - 채점기는 루브릭 점수와 함께 `final_ok`(묻는 최종 답이 모두 맞음, 단위 포함), `slip_only`(최종 답이 틀린 이유가 맞는 방법 안의
    산수·대수 실수뿐) 두 값을 냅니다. S는 코드가 계산합니다.
  - `final_ok` 이고 득점 ≥ 70 % → 통과, S = 1.
  - `slip_only` 이고 득점 ≥ 70 % → S = `SLIP_S` = 0.85. 깨끗한 통과(1)보다 분명히 낮고, 방법이 틀린 답(최대 0.7)보다 분명히 높은 값입니다.
  - 그 밖 → S = 득점/만점, 최대 `CAP_S` = 0.7. 방법이 틀리면 실수·통과를 넘지 못합니다.
  - 띠(band): 통과만 `pass`, S ≥ 0.4는 `partial`(계산 실수도 복습으로), 그 아래 `retry`. 시도 결과 `right`는 S ≥ 0.85.
  - 모델이 값을 빼먹으면 `final_ok`는 루브릭의 final 항목 만점 여부로, `slip_only`는 거짓으로 봅니다.
  - 이의제기는 저장된 두 값(직원이 고칠 수 있음)으로 새 S를 계산해 replay합니다. 두 값이 없는 예전 채점은 70 % 이상이면 통과로 봅니다.
- 이미 기록된 `self` 이벤트는 이의제기 replay 때 기록된 `kscale`(0.5)로 다시 계산합니다.

### 서술형: 반영 경로를 하나로 (single update path, M4)

1. `POST /api/learn/grade`가 채점 기록(`practice_graded.id`)을 만듭니다. 같은 요청 안에서 레이팅 이벤트 하나를 기록합니다.
   이벤트는 `practice_rating_events.graded_id`에 연결되고 UNIQUE입니다. 단원 레이팅은 항상 갱신하고,
   페이지가 `ctx:'daily'`를 보냈으면 레벨 레이팅과 문항 보정도 갱신합니다.
2. 이어서 페이지가 "풀었어요/계속"을 누르면 시도(`practice_attempts`)를 `graded:<id>`와 함께 보냅니다. 서버는
   이 시도를 기록만 하고, 레이팅·문항 보정·리그 XP에는 **반영하지 않습니다**. 이중 반영이 없어집니다.
3. 이의제기(appeal)로 점수가 바뀌면(`changed`) 이벤트의 S를 새 점수/만점으로 바꾸고 다시 계산(replay)합니다.
   - 레벨: 그 이벤트부터 같은 사용자·레벨의 이후 이벤트를 기록된 (R_item, K, k_s, 힌트, source)로 순서대로 다시 계산하고
     `practice_daily`를 마지막 값으로 덮어씁니다.
   - 단원: 연습 탭의 일반 답도 단원 레이팅을 움직이므로 정확한 재생이 안 됩니다. 차이(Δ_new − Δ_old)만 더합니다.
   - 문항: 반영된 이벤트였다면 raw에 차이를 더하고 rating을 다시 계산합니다.
   - 같은 점수로 다시 바꿔도 결과가 같습니다(idempotent). `s_orig`에 처음 점수가 남습니다.

## 4. 측정 로그 (measurement, M6)

`practice_rating_events` 한 행이 레이팅 이벤트 하나입니다.

| 열 | 내용 |
|---|---|
| `created_at` | 서버 시각 |
| `user_id`, `item_id`, `level`, `unit`, `source`, `hints` | 무엇을 누가 어디서 |
| `graded_id`, `verified` | 서버 채점 연결, 서버 검증 여부 (graded = 1) |
| `r_level_before/after`, `r_unit_before/after` | 레이팅 직전·직후 |
| `r_eff`, `r_item`, `p` | 예측에 쓴 실효 레이팅, 문항 레이팅, 예측 확률 E |
| `s`, `s_orig`, `k`, `kscale`, `delta` | 결과, 처음 결과, K, 배율, 레벨 변화량 |
| `item_counted`, `item_w` | 문항 보정 반영 여부와 가중치 |
| `replayed_at` | 이의제기로 다시 계산한 시각 |

이 로그로 계산할 수 있는 것은 Brier = mean((p − S)²), 예측 구간별 |평균 p − 평균 S|, 출처별 정답률입니다.
`practice_attempts`에는 `level`, `graded_id` 열을 추가했습니다(런타임 ALTER).
본인 기록은 `GET /api/practice/rating-events`로 최근 50개를 볼 수 있습니다.

## 5. 사용자 설정 "오늘의 문제 설정" (customization)

저장: `learner_profile.daily_prefs`(JSON, 런타임 ALTER), `PUT /api/me/learner/daily`, `GET /api/me/learner`.
게스트와 오프라인은 `localStorage`(`saved.dailyPrefs`)에 저장하고, `at`이 새로운 쪽이 이깁니다.

| 설정 | 값 | 기본값 |
|---|---|---|
| `levels` 레벨(트랙 묶음) | L1 AP·Physics Bowl·F=ma / L2 JEE / L3 올림피아드 / L4 대학, 1–4개 | 현재 학습 레벨 |
| `off` 제외할 출처 | `track:<key>`, `calc`, `contest:<key>` | 없음 |
| `units` / `unitsOff` 단원 포함·제외 | learn-path 단원 키 | 전체 |
| `formats` 형식 | `mc` 객관식, `short` 단답(숫자·식 입력), `written` 서술형 | 셋 다 |
| `diff` 난이도 | `easy` 쉽게 p=0.80 / `mid` 적당히 p=0.70 / `hard` 도전 p=0.55 | `mid` |
| `review` 복습 비율 | 0–50 % | 20 % |
| 문제 수 | 기존 하루 목표 1–50 그대로 (규칙 동일) | 10 |
| `time` 문제당 시간 | 0(끔) 또는 1–30분 | 0 |
| `lang` 출처 언어 | `any` / `mine` (내 언어로 된 원문 우선, 제외하지는 않음) | `any` |

### 출제 (selection), 날짜·사용자 seed로 결정적(deterministic)

1. **목표 문항 레이팅**: R_target = R_eff + 400·log10(1/p − 1)
   - 쉽게 −241, 적당히 −147, 도전 −35
   - (요청서의 "R_user − 400·log10(1/p − 1)"은 부호가 반대여서, p = 0.8일 때 더 어려운 문항이 나옵니다.)
2. **복습 먼저**: 오늘 기한인 복습(어제 힌트 본 문제 포함)과 예전 오답을 넣습니다.
   - 개수 N_rev = min(기한 수, max(round(문제수 · 비율), min(힌트 재출제 수, ⌈문제수/2⌉)))
   - 힌트로 "내일 다시"를 약속한 문제는 비율이 0 %여도 절반까지 나옵니다.
3. **새 문항**은 비용(cost)이 가장 낮은 것부터 하나씩(greedy) 고릅니다.
   - 기본: |R_item − R_target|/100
   - 최근 14일에 본 문제 +3, 푼 적 있는 문제 +2, 오답 목록에 있는 문제는 제외
   - 약한 단원 −weak(u)
     - weak(u) = clamp((R_L − R_U)/200, 0, 1) (n_U ≥ 3)
     - 기록 없는 단원은 0.3, 그 밖에는 0
   - 언어 불일치 +0.5 (`mine`일 때)
   - 다양성: 이미 고른 같은 단원 1개당 +1.0, 같은 형식 1개당 +0.3
   - 흔들기: seed 난수 0–0.6
4. **조건 완화 (fallback)**: 후보가 문제 수보다 적으면 다음 순서로 조건을 풉니다. 푼 조건은 화면에 한 줄로 알립니다.
   1. 형식
   2. 단원
   3. 제외 출처
   4. 레벨 전체
5. **문제를 푸는 중**: "못 풀겠어요" 뒤 다음 문제는 바로 낮아진 R_eff에 맞춰 다시 고릅니다(기존 동작).

### 화면

- 문제마다 사용자 기준 난이도를 보여 줍니다: p ≥ 0.75 쉬움, 0.5 ≤ p < 0.75 보통, p < 0.5 어려움.
  예: "보통 · 예상 정답률 68%"
- 채점 뒤에는 레이팅이 움직인 방향을 보여 줍니다: "보통 ↑ +4.8".

## 6. 보류 (deferred)

- 객관식·단답의 서버 검증: Worker가 `practice/track/*.json`과 `practice/data/*.json`의 정답을 item_id로 읽어 비교해야 합니다.
  지금은 `verified=0`으로 기록하고 문항 보정 가중치를 0.75로 둡니다.
- 라벨이 없는 문항의 step 공식을 서버가 직접 계산하기(지금은 페이지가 보낸 step), 노출(served_at)·세션 이벤트, 4축 rubric-v1 대응.
- 단원 레이팅의 정확한 replay(일반 연습 답을 이벤트로 기록해야 가능).
- go/no-go 기준값: 보정 구간별 |p − S| ≤ 0.05, 기존 대비 Brier 개선. 로그가 쌓이면 정합니다.
