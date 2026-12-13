# HaslaLab (haslalab.org)

HaslaLab is HaslaEdu's physics site: past olympiad and exam problems to practise with, and olympiad experiments
rebuilt as working apparatus in the browser. Korean and English.

- **Practice** (`practice.html`): rated problem list from 50+ olympiads and exams (IPhO, APhO, EuPhO, USAPhO, JEE,
  …) with statement text and solutions in English and Korean, step-by-step learn path, daily mix, exam tracks.
- **Olympiad archive** (`index.html#/problems`, `problems.html`): papers by contest and year, experiment simulators
  in `sim/`.
- **Community, classes and workshop**: `community/`, `teach.html`, `create.html`.

## Layout

- Static pages and scripts at the root, served from `haslalab.org` (GitHub Pages via `.github/workflows/pages.yml`).
- `practice/`: generated practice data (`problemset.json`, `archive-links.json`, `paper-text/` and `paper-sol/` at
  publish time).
- `tools/archive-text/`, `tools/archive-sol/`: problem statements and official solutions transcribed to text
  (original, English, Korean); see each folder's `PROMPT.md`.
- `tools/problemset/`, `tools/problem-bank/`: ratings and the problem bank build.
- `tests/`: `node tests/<name>.cjs`.

## Local preview

```
python3 -m http.server 8765
# open http://localhost:8765/practice.html?mode=list&lang=ko
```
