# Goldstein (Classical Mechanics, 3판) 문항 대조 보고서

작성일: 2026-12-10

## 요약

- 책에 실린 문항은 **340개**(1–13장)이고, 레코드는 **339개**였습니다. 빠진 문항은 **1장 Exercise 24** 하나뿐입니다.
- 잘못 나뉜 문항이 2건 있습니다.
  - 1장 Exercise 23의 영역·잘라 낸 이미지·OCR 본문에 Exercise 24 전체가 함께 들어 있었습니다.
  - 12장 Exercise 11의 그림이 Exercise 10의 잘라 낸 이미지에 들어가고, 11번 이미지에서는 빠져 있었습니다.
- 뷰어가 실제로 보여 주는 본문에서 잘린 문항은 없습니다. 이 본문은 `bilingual-overlays/viewer-merged.jsonl`에서 옵니다.
- 현재 뷰어 릴리스(`b802bd6c…`)는 339개를 모두 보여 줍니다. 장별 개수는 아래 표와 같습니다.
- 수정한 레코드 4개를 `fixes.jsonl`에 담았습니다. 교재 본문이 들어 있어 Git에는 넣지 않았고, R2 `textbook-intake/2026-11-21/goldstein-fix-20261210/fixes.jsonl`에만 있습니다. 내용은 1장 23번 교체, 1장 24번 추가, 12장 10·11번 교체입니다.
- 이 수정을 반영한 delta 릴리스 **`4d85a1e9b57f7fb89f90e424812aca3267747e417c7744acf11e86f91654ce57`**를 새 키로만 R2에 올리고, 모든 객체를 다시 읽어 검증했습니다. 뷰어 포인터 `BANK_TEXTBOOK_RELEASE`는 바꾸지 않았습니다.

## 대조 방법

1. 원본 PDF는 R2 `sources/dd08cabd2640c804e4b2982408e0946c6a7f14fc3c1675445645101cb0800156.pdf`(27,670,930 bytes, 647쪽)입니다. 레코드의 `source_sha256`과 같은 해시인지 확인한 뒤 저장소 밖 작업 폴더에 받았습니다. `viewer-v1/documents/`의 PDF 3개는 다른 책의 원본입니다. 이 PDF에는 텍스트 층이 없는 스캔본이어서, 문제 쪽을 이미지로 렌더링해 직접 읽었습니다.
2. 각 장 문제 구간의 모든 쪽(PDF 70쪽)에 레코드의 `spans` 상자를 그려 넣고 하나씩 봤습니다. 확인한 항목은 다음과 같습니다.
   - Derivations와 Exercises의 시작·끝 번호
   - 장 마지막 쪽 다음 쪽(다음 장 시작)
   - 상자 경계가 문항 경계와 맞는지
   - 그림이 상자 안에 있는지
3. 자동 점검도 했습니다.
   - 장마다 번호가 연속인지, `kind`(derivation/exercise)가 바뀌는 지점이 책과 같은지
   - 이웃한 상자 사이에 틈이 있거나 겹치는지. 틈은 "EXERCISES" 제목 줄뿐이었습니다.
   - 오버레이 본문과 원 OCR 단어를 비교해 빠진 단어가 있는지. 차이가 크게 난 것은 1장 23번뿐이었습니다.
   - 문장이 끊긴 채 끝나는지
   - "figure / shown / Fig." 같은 그림 참조가 있는데 그림이 연결되어 있는지
4. 뷰어 확인은 저장소의 `problem-bank/private-textbooks.mjs`를 그대로 import해서 했습니다. R2 객체를 읽는 모의 버킷 위에서 목록, 문항 1–340, 그리고 바뀐 문항의 모든 이미지를 호출했습니다.

## 장별 문항 수

PDF 쪽 = 인쇄 쪽 + 9.

| 장 | 문제 구간(PDF 쪽) | 책: Derivations | 책: Exercises | 책 합계 | 기존 레코드 | 현재 뷰어(b802) | 수정 후(4d85) |
|---|---|---|---|---|---|---|---|
| 1 | 38–42 | 1–10 | 11–**24** | **24** | **23** | **23** | 24 |
| 2 | 72–78 | 1–4 | 5–26 | 26 | 26 | 26 | 26 |
| 3 | 135–142 | 1–9 | 10–36 | 36 | 36 | 36 | 36 |
| 4 | 189–192 | 1–20 | 21–25 | 25 | 25 | 25 | 25 |
| 5 | 241–246 | 1–12 | 13–30 | 30 | 30 | 30 | 30 |
| 6 | 281–284 | 1–2 | 3–23 | 23 | 23 | 23 | 23 |
| 7 | 337–342 | 1–12 | 13–32 | 32 | 32 | 32 | 32 |
| 8 | 371–376 | 1–10 | 11–35 | 35 | 35 | 35 | 35 |
| 9 | 430–438 | 1–20 | 21–41 | 41 | 41 | 41 | 41 |
| 10 | 487–491 | 1–4 | 5–28 | 28 | 28 | 28 | 28 |
| 11 | 531–534 | 1–4 | 5–16 | 16 | 16 | 16 | 16 |
| 12 | 564–566 | 없음 | 1–11 | 11 | 11 | 11 | 11 |
| 13 | 607–609 | 없음 | 1–13 | 13 | 13 | 13 | 13 |
| **합계** | | | | **340** | **339** | **339** | **340** |

모든 장에서 derivation과 exercise가 갈리는 번호는 레코드와 책이 같습니다.

## 발견 사항

### 1. 빠진 문항

| 레코드 id | 위치 | 내용 |
|---|---|---|
| `goldstein:chapter-1/exercise-24` | PDF 42쪽(인쇄 33쪽) 아래쪽 | 질량 `M`을 단 용수철 진자. 소문항 (a)–(e)가 있고, (d)·(e)는 컴퓨터 문제입니다. 레코드가 없었습니다. 오버레이의 23번 검토 메모에도 뒤따르는 용수철 문제가 24번이라고 적혀 있었지만, 24번 레코드는 만들어지지 않았습니다. |

### 2. 잘못 나뉜 문항

| 레코드 | 문제 | 고친 내용 |
|---|---|---|
| `chapter-1/exercise-23` | 영역이 42쪽 y 0.524–0.906이어서 24번 전체가 들어 있었습니다. OCR `statement_en`(1,628자)에도 24번 본문이 붙어 있었습니다. 뷰어 본문(오버레이)은 23번만 담고 있었지만, 원본 이미지에는 24번이 함께 보였습니다. | 영역을 y 0.524–0.587로 줄였습니다(23·24번 사이 공백 띠는 0.5835–0.5903). 이미지를 새로 잘랐고, 본문은 23번만 남겼습니다. |
| `chapter-12/exercise-10` | 두 번째 영역(566쪽 y 0.147–0.26)에 11번의 경사면 그림만 들어 있었습니다. 10번 본문은 565쪽에서 끝납니다. | 영역을 565쪽 하나로 줄였습니다. 원본 쪽 이미지도 565쪽만 붙습니다. |

### 3. 그림이 빠진 문항

| 레코드 | 문제 | 고친 내용 |
|---|---|---|
| `chapter-12/exercise-11` | 본문이 함께 실린 그림을 참조하는데, 잘라 낸 이미지(566쪽 y 0.259–0.906)가 그 위에 있는 그림(y 0.16–0.22)을 빼먹었습니다. 원본 쪽 전체 이미지에는 그림이 있습니다. | 영역을 566쪽 y 0.147–0.906으로 넓혀 그림을 넣었습니다. |

다른 문항의 그림은 모두 해당 문항 영역 안에 있거나, 오버레이 `figures`의 `source_page`로 본문 쪽 이미지가 붙어 있었습니다. 예를 들어 1장 22번은 23쪽의 그림 1.4, 6장 1·2·5·7번은 262쪽, 11장 13번은 508–510쪽입니다.

### 4. 본문이 잘린 문항

뷰어 본문 기준으로는 없습니다.

- 3장 18번은 마침표 없이 끝나는데, 책에 인쇄된 그대로입니다.
- 마지막 문항이 다음 쪽으로 넘어가는 경우(10장 28번 → 491쪽 등)도 영역이 이어져 있습니다.

### 5. 참고: 아카이브 레코드 자체의 품질

이 항목은 뷰어 표시에는 영향이 없고, 이번에 고치지 않았습니다.

- 339개 중 331개의 `statement_en`과 `versions[en]`이 Tesseract OCR 원문 그대로입니다. 문항 번호가 섞여 있고, 수식이 깨져 있습니다(예: 1장 Derivation 5의 수식, 1장 Exercise 17의 지수 표기).
- `statement_ko`는 3개에만 있습니다.
- 뷰어는 오버레이(`viewer-merged.jsonl`, 339개)의 `text_en`/`text_ko`를 보여 주므로, 사용자가 보는 본문은 LaTeX로 정리된 영어·한국어입니다. 오버레이 검토 상태는 `source_compared` 81개, `model_source_reviewed` 258개입니다.
- 오버레이와 릴리스 본문이 다른 문항이 2개 있는데, 둘 다 릴리스 쪽이 맞습니다.
  - 2장 12번: `\overset{…\cdots}{x}` ↔ `\dddot{x}`
  - 7장 13번: 오버레이의 `$ $` 오타를 릴리스가 `$$`로 고침

## 뷰어(viewer-v1) 확인

- 가장 최근 릴리스 매니페스트는 `releases/b802bd6c…/manifest.json`(2026-11-25 02:18Z)이고, `inherit_from`은 `1b163611…`입니다.
  - goldstein `count` 339, `korean_count` 339, batch 15개. index와 batch는 `1b163611…`과 같습니다.
  - Worker 코드로 1–339번을 모두 호출해 장별 개수가 위 표의 "현재 뷰어" 열과 같음을 확인했습니다. 340번은 404였습니다.
- 지금 Worker에 설정된 `BANK_TEXTBOOK_RELEASE` 값은 이 환경에서 읽을 수 없었습니다. Cloudflare API 토큰에 Worker 설정 읽기 권한이 없기 때문입니다(`No access to the specified resource`). 그래서 가장 최근 매니페스트인 `b802…`를 현재 포인터로 가정했습니다. 다른 값이라면 아래 "다시 만들기"로 그 릴리스를 기준으로 다시 빌드하면 됩니다.

## 고친 것: `fixes.jsonl` (R2에만 보관)

각 줄은 기존 레코드와 같은 스키마입니다. 영어 원문과 한국어 번역, LaTeX, `spans`, `question_crops`가 들어 있습니다. 여기에 `"fix": {"action", "target", "reason"}` 필드 하나를 더했습니다.

| id | action | 내용 |
|---|---|---|
| `goldstein:chapter-1/exercise-23` | replace | 영역 42쪽 [0.285, 0.524, 0.94, 0.587], 새 crop, 본문은 23번만 |
| `goldstein:chapter-1/exercise-24` | insert_after 23 | 새 문항. 영역 42쪽 [0.285, 0.587, 0.94, 0.906] |
| `goldstein:chapter-12/exercise-10` | replace | 영역 565쪽 하나 |
| `goldstein:chapter-12/exercise-11` | replace | 영역 566쪽 [0.285, 0.147, 0.94, 0.906], 그림 포함 |

- 24번의 영어 본문은 원본 쪽을 보고 직접 옮겼습니다. 한국어 번역도 직접 썼습니다.
  - (a)에서 책이 spring 대신 다른 단어를 쓰고 질량을 소문자로 적은 부분은 인쇄된 그대로 두었습니다.
- 23·10·11번 본문은 기존 오버레이 본문을 그대로 쓰되, 원본 이미지와 다시 대조했습니다. 그래서 검토 상태를 `source_compared`로 적었습니다.
- crop은 기존과 같은 배율(2.17 px/pt, 너비 846 px)로 만든 WebP입니다. crop 이미지와 PDF는 저장소에 넣지 않았습니다.
- [`apply_fixes.py`](apply_fixes.py)는 원 `goldstein.jsonl`에 이 파일을 적용해 340개짜리 레코드 파일을 만듭니다. 입출력은 저장소 밖으로만 받습니다.

## R2에 새로 올린 객체

기존 객체는 하나도 덮어쓰거나 지우지 않았습니다. 올리기 전에 모든 키가 비어 있는지 확인했고, 올린 뒤 모든 객체를 다시 받아 SHA-256과 크기를 비교했습니다.

### 1. delta 뷰어 릴리스: 52개, `textbook-intake/2026-11-21/viewer-v1/` 아래

- `releases/4d85a1e9b57f7fb89f90e424812aca3267747e417c7744acf11e86f91654ce57/manifest.json`
  - `inherit_from: 1b163611…`. 책 목록은 `b802…`와 같고, goldstein만 바뀌었습니다(count 340, korean_count 340, batch 15).
- `releases/4d85…/goldstein/index.json`과 `goldstein/batches/0–14.json`
- `releases/4d85…/{general,halliday,perfect,russian,savchenko}/…` 34개
  - `b802…`에만 있던 객체(1b16과 해시가 다른 것)를 바이트 그대로 복사했습니다.
  - Worker는 `inherit_from` 릴리스와 해시가 같은 객체만 이전 경로에서 읽으므로, 나머지는 새 릴리스 경로에 있어야 합니다.
- `media/418313aedc2dd064bf7c980e097884f04c2fa786d075dcd3e316a0aa68e76e18.bin`
  - 새 crop 4장을 담은 미디어 팩입니다.
  - 원본 쪽 이미지(42·565·566쪽)는 기존 팩의 slice를 그대로 가리킵니다.
- 검증: 올린 R2 객체만으로 Worker 코드를 실행했습니다.
  - 10권 목록, 각 책의 마지막 쪽과 마지막 문항, goldstein 1–340번 전부, 바뀐 문항의 이미지가 모두 200이었습니다.
  - 장별 개수는 1장 24 … 13장 13, 합계 340이었습니다.

### 2. 인테이크 보관용: 6개, `textbook-intake/2026-11-21/goldstein-fix-20261210/` 아래

| 키 | bytes | SHA-256 |
|---|---|---|
| `records/goldstein.jsonl`(수정 적용, 340개) | 776110 | `8e5c5dbf662f30a15862d7f88c7d10c50c5acb72fd5b5f4a77014843d252c7c3` |
| `fixes.jsonl` | 21782 | `4d756e552df5094d942bbe36a1d0013e94a426f48923a2ff6f2e2cf390ea9227` |
| `crops/c01-exercise-23-p042-fix1.webp` | 22962 | `258108192dae0e57bbd1fc90a81d7132b86ac29ad8bebdb8e14f051b9683caa0` |
| `crops/c01-exercise-24-p042.webp` | 91602 | `065199675d6552b4424f68c051a0b9cec96e4a0c0dff86bf9175e89f7da9baa9` |
| `crops/c12-exercise-10-p565-fix1.webp` | 14994 | `c15ad33d6c8a9cbf6aade0d049732fea38df5b0d2feacd8deb188ff38d794586` |
| `crops/c12-exercise-11-p566-fix1.webp` | 21460 | `bd2be78864d2a1ac8167aded51042fedb1234daf1f19ac00d2ad3a8b2da9de14` |

## 뷰어에 반영하는 단계

포인터는 바꾸지 않았습니다. 반영 여부는 운영자가 정합니다.

1. (선택) 릴리스를 다시 검증합니다. R2의 `viewer-v1/releases/4d85…/manifest.json` SHA-256이 `4d85a1e9…`인지 확인합니다. 그 매니페스트에 적힌 index와 batch 해시도 각 객체와 맞는지 확인합니다. `build_delta_release.py` 출력의 `viewer-object-manifest.json`에 키·크기·해시가 모두 있습니다.
2. Worker `haslalab-problem-bank` 설정에서 `BANK_TEXTBOOK_RELEASE`를 `4d85a1e9b57f7fb89f90e424812aca3267747e417c7744acf11e86f91654ce57`로 바꿉니다.
   - 이 값은 공개 Git 밖의 Worker 설정입니다(`wrangler.toml`은 `keep_vars = true`).
   - 바꾸는 방법은 Cloudflare 대시보드의 Worker → Settings → Variables, 또는 `problem-bank/`에서 `npx wrangler secret put BANK_TEXTBOOK_RELEASE`입니다. 지금 비밀값으로 들어 있다면 후자를 씁니다.
   - 코드는 바꿀 필요가 없습니다.
3. `problem-bank/README.md`의 절차대로 확인합니다.
   - 소유자 계정으로 `#/archive/books/phys?view=private-textbooks`에서 Goldstein이 340문항인지 봅니다.
   - 1장 24번의 영어·한국어 본문과 crop을 확인합니다.
   - 12장 11번 crop에 그림이 있는지 확인합니다.
   - 익명과 일반 회원은 403/401이 나오는지 확인합니다.
4. 되돌리려면 `BANK_TEXTBOOK_RELEASE`를 이전 값으로 돌립니다. 기존 객체는 그대로 있습니다.

### 다시 만들기 (기준 릴리스가 다를 때)

[`build_delta_release.py`](build_delta_release.py)를 씁니다.

```bash
CF_ACCOUNT_ID=<계정 id> python tools/problem-bank/goldstein-fix/build_delta_release.py \
  --fixes <R2 goldstein-fix-20261210/fixes.jsonl 을 받은 경로> \
  --crops-root <crops/ 폴더의 부모: R2 goldstein-fix-20261210/ 를 받은 곳> \
  --cache <저장소 밖 캐시> --output <저장소 밖 새 폴더>
```

- R2를 읽기만 하고, 새 객체는 `--output`에만 씁니다.
- 스크립트 안의 `BASE`(inherit_from이 없는 릴리스)와 `LATEST`(현재 포인터)를 실제 값으로 바꿔 실행합니다.
- 결과물의 `viewer-object-manifest.json`에 있는 키를 R2에 없는 경우에만 올립니다. 헤더는 `Cache-Control: private, no-store`입니다. 올린 뒤에는 다시 읽어 해시를 비교합니다.
- 이번 결과는 같은 입력으로 다시 돌렸을 때 바이트 단위로 같았습니다.

### 장기적으로: 전체 재빌드

`tools/problem-bank/pack-private-textbook-viewer.py`로 전체를 다시 만들 수도 있습니다. 다만 이 packer에는 제약이 있습니다.

- 인테이크 경로 `textbook-intake/2026-11-21`이 코드에 고정되어 있습니다.
- `verified-records.json` 영수증(키·크기·해시)으로 `records/goldstein.jsonl`을 검사합니다.

따라서 R2의 기존 인테이크 객체를 바꾸지 않으려면, 로컬 인테이크 사본에서 다음을 해야 합니다.

1. `records/goldstein.jsonl`을 `goldstein-fix-20261210/records/goldstein.jsonl`로 바꿉니다.
2. 새 crop 4장을 `goldstein/crops/`에 넣습니다.
3. `records/catalog.json`의 goldstein `problem_count`를 340으로 고칩니다.
4. `verified-records.json`의 해당 영수증을 갱신합니다.

그다음 기존 오버레이와 함께 `--reuse-media-from/--reuse-release`로 빌드합니다. 이때 halliday·perfect·feynman은 packer가 만들지 않습니다. 그래서 현재 체계에서는 위의 delta 방식이 맞습니다.

## 남은 것

- 아카이브 레코드 331개의 `statement_en`은 OCR 원문이고, 336개에 `statement_ko`가 없습니다. 뷰어는 오버레이 본문을 쓰므로 표시에는 문제가 없습니다. 이번 범위에서는 다시 쓰지 않았습니다.
- 오버레이 본문 258개는 `model_source_reviewed` 상태입니다. 이번에는 번호, 경계, 그림, 잘림만 대조했고, 수식을 한 글자씩 대조하지는 않았습니다.
- `BANK_TEXTBOOK_RELEASE`를 바꾸는 것과 소유자 화면 확인은 운영자가 해야 합니다.
