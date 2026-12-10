# 기출 레이팅 (olympiad list rating, `#/problems`)

`community/src/problemset.js`가 계산합니다. 2026-12 owner 결정으로 **확인된 결과만** 레이팅을 움직입니다.

| 행동 | S | 반영 |
|---|---|---|
| 객관식 답 확인 (`POST /api/problemset/answer`) | 맞음 1 / 틀림 0 (시험지 전체는 맞은 비율) | 정답 키가 서버에 있는 문제만: KPhE 2023–2026 (`omr-catalog.js`) |
| 서술형 서버 채점 (`POST /api/learn/grade`, source `contest`) | `gradeS`: 통과 1 · 계산 실수만 0.85 · 그 밖 득점 비율 최대 0.7 | 연습 페이지(`#/learn/practice?mode=list&open=<id>&write=1`)에서 문제 텍스트가 있는 문제 |
| 못 풀겠어요 (`POST /api/problemset/giveup`) | 0, 하락 최소 K/2 | 모든 문제, 일부러 레이팅을 내리는 행동 |
| 풀었다 · 일부만 · 못 풀었다 (`POST /api/problemset/mark`) | — | **체크리스트만**: 저장·표시·집계하지만 레이팅은 그대로 |

- 회원·문제마다 **첫 확인 결과 한 번만** 레이팅을 움직입니다(다시 답하거나 다시 채점받아도 기록만).
- 정답 키가 없는 객관식(F=ma, Physics Bowl, 예전 KPhE)은 키가 추가될 때까지 체크리스트만입니다(`MC_NO_KEY`).
  키는 응답 전에 보내지 않습니다.
- K: 회원 48 / 32 / 20 (확인 결과 15·40개 기준), 문제 오프셋 24 / 12 (10개 기준), 오프셋 ±500.
- **시작 레이팅**: 학습 수준의 표시 시작값 `round(listRating(dailyStart(level)))` — L1 838, L2 913, L3 1194, L4 1825, L5 2450.
  페이지가 첫 확인 결과와 함께 `hlStudyLevel`을 보내고, 서버는 L1–L5만 받으며 없으면 L4입니다.
- 이의제기로 채점 점수가 바뀌면 그 이벤트의 한 걸음 차이만큼 회원 레이팅과 문제 오프셋을 고칩니다(`psReplayGraded`).
- 모든 확인 결과는 `ps_events`에 남습니다(출처, S, 채점 id, 수준, 전후 값).

## 처음부터 다시 계산 (replay)

`psReplayAll`이 `ps_events`를 시간 순서로 다시 읽어 모든 회원의 기출 레이팅과 문제 오프셋을 새 규칙과
**지금 배포된** `practice/problemset.json` 기준 레이팅으로 계산합니다.

- 확인 결과만 셉니다. 예전 자가 표시는 체크리스트로 남고 그 레이팅 변화는 사라집니다(`ps_marks.delta = 0`).
- 확인 결과가 없는 회원은 자기 수준의 시작값으로 돌아갑니다.
- 결과는 이벤트에만 달려 있어 여러 번 돌려도 같습니다(idempotent).

레이팅 재보정(tools/problemset ratings) PR이 배포된 **뒤에** 관리자가 실행합니다. 기본은 dry run입니다.

```sh
# 1) 요약만 (아무것도 쓰지 않음)
curl -X POST https://haslalab-community.haslalab.workers.dev/api/problemset/admin/replay \
  -H "Authorization: Bearer $ADMIN_TOKEN" -H 'content-type: application/json' -d '{}'
# 2) 실제 다시 계산
curl -X POST https://haslalab-community.haslalab.workers.dev/api/problemset/admin/replay \
  -H "Authorization: Bearer $ADMIN_TOKEN" -H 'content-type: application/json' -d '{"dry_run":false}'
```

응답: `{events, counted, users, problems, dry_run}` (dry run이면 앞의 50명 레이팅 미리보기 `ratings` 포함).
관리자 계정(`role = admin`)만 부를 수 있습니다.
