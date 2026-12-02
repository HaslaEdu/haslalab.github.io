# 오늘의 문제: 레이팅 모델 (rating model)

일일 문제(daily problems)의 난이도, 채점 결과별 레이팅, 사용자 설정을 한 척도로 정리한 문서입니다.
구현: `community/src/practice-rating.js`(순수 계산), `community/src/practice-progress.js`(서버 기록·보정),
`community/src/practice-grade.js`(서술형 채점 → 레이팅), `community/src/learner-profile.js`(설정 저장),
`practice-tools.js`(페이지 쪽 같은 계산과 출제), `practice.js`(화면).

유지한 것(owner 결정): **힌트**(XP 힌트당 −25 %, 하한 25 %, 내일 한 번 재출제, 상승폭 힌트당 1/3 감소·3개부터 상승 없음,
하락은 그대로)와 **못 풀겠어요**(S=0, 레벨 레이팅 최소 K/2 하락, 재출제 없음)는 지금 동작 그대로입니다.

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

| 출처 | 초기 R_item (prior) |
|---|---|
| 트랙·한국 시험 계산 문항 (learn-path step s) | 1000 + 100·s |
| 대회 문항 (contests.json의 step c, 문항 위치 pos) | 1000 + 100·c + 50·clamp(pos − 2, −1, 2) → 1번 −50, 2번 0, 3번 +50, 4번 이후 +100 |
| 문제은행 별 ★1–5 (일일 풀에는 아직 없음) | step = ★ + 3 → 1300 + 100·★ (페이지의 교재 추천이 이미 쓰는 대응) |
| 4축 rubric-v1 점수 | 아직 대응 없음 (보류) |

모든 prior는 1100–2000으로 자릅니다. 페이지는 prior를 소수 step으로 보냅니다(예: 대회 7번 3번 문항 → step 7.5).
서버는 그 문항을 처음 본 값으로 prior를 고정하고 이후 값은 무시합니다.

## 2. 문항 난이도 보정 (item calibration)

테이블 `practice_item_stats(item_id, prior, raw, rating, n, users, sum_s, sum_p, last_at)`.

- 갱신 대상: 일일 문제의 **사용자별 첫 응답**만 (그 사용자에게 같은 문항의 이전 이벤트나 이전 답이 없을 때).
- 조작 방지 (manipulation guards)
  - 레벨 레이팅 기록이 5회 미만인 사용자는 반영하지 않음 (N_MIN = 5)
  - 사용자당 24시간에 문항 보정 20건까지 (ITEM_USER_DAY_CAP = 20)
  - 이상 패턴: 최근 이벤트 20개 중 15개 이상이 있고, 전부 S ≥ 0.99인데 평균 p ≤ 0.5이거나, 전부 S ≤ 0.01인데 평균 p ≥ 0.6이면 반영 안 함
- 가중치 w (출처별): 서술형 채점 1.0, 객관식·단답 0.75, 못 풀겠어요 0.75, 자가 채점 0.5
- 갱신식 (K_I = 16)
  - raw ← raw + K_I · w · (p − S) · h, 여기서 h = max(0, 1 − 힌트/3)는 사용자가 이긴 경우(S > p, 문항이 쉬워지는 쪽)에만 곱함
  - raw는 prior ± 600 안으로 자름
  - n ← n + w
  - **rating = prior + n/(n+20) · (raw − prior)** (shrinkage: n=20이면 절반만 반영)
- p는 이벤트에 기록한 예측값 E(R_eff, R_item)입니다.
- 공개: `GET /api/practice/items` (로그인 사용자, 시간당 60회)가 n > 0인 문항의 `{id: [rating, n]}`을 돌려줍니다.
  게스트는 prior만 씁니다.

## 3. 채점 결과별 레이팅 (rating per grading outcome)

모든 레이팅 이벤트는 같은 식입니다.

- Δ = K · k_s · (S − E) · h
- 못 풀겠어요는 레벨에서 Δ = min(Δ, −K/2)
- 레벨 범위로 clamp

| 출처 source | 결과 S | k_s (K 배율) | 문항 가중치 w | 검증 |
|---|---|---|---|---|
| `graded` 서술형 (AI 루브릭 채점) | 득점/만점 (부분 점수) | 1 | 1.0 | 서버 채점 기록(practice_graded)만 사용 |
| `mc` 객관식·단답 | 정답 1 / 오답 0 | 1 | 0.75 | 브라우저가 정답표로 확인. 서버 검증은 아직 없음 → `verified=0` |
| `self` 채점 없이 "풀었어요" (게스트, 채점 횟수 소진) | 1 | **0.5** | 0.5 | 자가 보고 |
| `giveup` 못 풀겠어요 | 0, 레벨 하락 최소 K/2 | 1 | 0.75 | 자가 보고 |
| 힌트·건너뛰기 | 이벤트 없음 | – | – | – |

- **힌트**: 상승(Δ > 0)에만 h = max(0, 1 − 힌트/3)를 곱함. 하락은 그대로(현재 규칙). 서술형은 서버가 기록한 힌트 수를 씀.
- **예시** (K = 48, E = 0.5)
  - 서술형 6/10: Δ = 48 · (0.6 − 0.5) = +4.8
  - 서술형 3/10: Δ = −9.6
  - 힌트 1개 + 서술형 6/10: +3.2
  - 자가 채점 "풀었어요": +12 (객관식 정답이면 +24)
- **객관식에 K를 줄이지 않는 이유**: 클라이언트 보고값으로 바뀌는 것은 그 사용자 자신의 난이도뿐입니다. 다른 사람에게
  영향을 주는 문항 보정에서만 가중치를 0.75로 낮춥니다. 정답표를 서버에서 읽어 검증하는 일은 보류했습니다(6절).
- **하루 한 번 규칙**: 같은 문제는 하루 한 번만 레이팅을 움직이고, 하루 60개까지입니다(기존 규칙 유지). 서술형은 그날 첫 채점이 이벤트입니다.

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
- 채점 뒤에는 레이팅이 움직인 방향을 보여 줍니다: "보통 ↑ +4.8". 자가 채점이면 "(자가 채점: 절반만 반영)"을 덧붙입니다.

## 6. 보류 (deferred)

- 객관식·단답의 서버 검증: Worker가 `practice/track/*.json`과 `practice/data/*.json`의 정답을 item_id로 읽어 비교해야 합니다.
  지금은 `verified=0`으로 기록하고 문항 보정 가중치를 0.75로 둡니다.
- 문항 prior를 서버가 직접 정하기(지금은 처음 보고된 step으로 고정), 노출(served_at)·세션 이벤트, 4축 rubric-v1 대응.
- 단원 레이팅의 정확한 replay(일반 연습 답을 이벤트로 기록해야 가능).
- go/no-go 기준값: 보정 구간별 |p − S| ≤ 0.05, 기존 대비 Brier 개선. 로그가 쌓이면 정합니다.
