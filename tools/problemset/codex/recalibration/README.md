# Rating recalibration

`tools/problemset/codex/import.mjs` gives every archive problem the median of its Codex runs (`results/`), then applies
the steps of `manifest.json` in order:

1. `offsets`: added to the rating of every problem of a contest; a rule with `years` covers only those years (inclusive),
   and the first matching rule of a step wins.
2. `set`: the final rating of single problems that are still clearly out of place after the offsets.

Each step applies only to batches up to its `max_batch`, so problems rated later on the updated scale table
(`CODEX_PROMPT.md`, "Scale") are not shifted twice. Ratings are rounded to multiples of 100 and kept in 800–3500. In
`tools/problemset/ratings.json` a moved problem keeps the Codex median under `base` and the steps that moved it under
`recal`.

The manifest is append-only: never edit or remove a merged step; add a new step (`recal-02.json` …) instead. After any
change run `node tools/problemset/codex/import.mjs`, `node tools/problemset/build.cjs` and
`node tests/test-problemset-recalibration.cjs`.

## recal-01 (December 2026)

**Why.** Codex rated the archive batch by batch with IPhO as the anchor ("typical IPhO = 2000–2400"). Each batch was
consistent inside itself, but the offsets between contests were not: APhO (median 2500) and EuPhO (2900) sat far above
IPhO (2000), recent IPhO problems were rated harder than they are, and CPhO final problems were rated about the same
as IPhO problems although they are harder.

**How.** Blind comparisons by Claude sub-agents (no model API), judged on content only. Contest names and years were
removed from the texts (transcribed archive text, else `pdftotext` of the paper). A judge read a group of problems from
different contests, ordered them from easiest to hardest and put each on a content-based scale (number of ideas, how
non-standard they are, mathematical load, how much the statement guides, length), for a strong high-school student.

| Round | Problems | Groups | What the judge saw |
|---|---|---|---|
| 1 | 258, stratified by contest, year and current rating (IPhO in three eras) | 96 (eight problems from eight different contests, each problem in three groups) | problem text |
| 2 | 71 from the top contests (IPhO, APhO, EuPhO, CPhO final and R2, Physics Cup, USAPhO, RusPhO final, NBPhO) | 24 (six problems, each problem twice) | problem and official solution where it could be extracted; told to work out what a short statement really needs |
| 3 | Benelux PhO, IZhO, FiPhO (not covered by round 1) with eight linking problems already judged | 4 | problem text |
| 4 | IPhO of the three eras against each other; CPhO first round, second round and final with RusPhO | 6 | problem text |

In all 130 groups, 1,000 judgments of 271 problems and 3,406 ordered pairs (3,189 between different contests; every
pair of the major contests and IPhO eras is compared directly, median 9 pairs a pair). `recal-01-evidence.json` holds
every group (order and ratings; round 4 is filed with round 1) and, per problem, the Codex median, the judged ratings
and the rating after this step. The ratings agree with the judged order in 77.7 % of all pairs before this step and in
86.6 % after it (cross-contest pairs: 78.0 % → 87.5 %).

**Fit.** Per contest (IPhO per era), the median of judged − Codex rating over the judged problems, shrunk towards 0 for
small samples (× n/(n+1)) and rounded to 100. A Bradley–Terry fit of the pairwise orders with one offset per contest
gave the same order of contests (it is pulled by the 800 floor for KPhE, Physics Bowl and AzPhO, so the absolute fit
was used). The absolute level follows the judges' content scale, on which a recent IPhO problem is about 1900.

Three contests were then moved against the judges' medians, because outside evidence disagrees with judging the text:

- **CPhO final −100** (judges: −300 to −450). The judges put CPhO final problems level with recent IPhO problems
  (round 1: 1740 vs 1870; round 2 with solutions: 1750 vs 1800). A CPhO final problem carries about a third of an IPhO
  problem's text but must be solved in roughly a quarter of the time (8 problems in 3 hours) and its short statements
  hide long calculations, which text-only judging misses; the owner, who has worked both, finds CPhO final problems
  harder than IPhO problems. Set so that CPhO final sits a little above a typical recent IPhO problem.
- **APhO −600** (judges: −700 to −800). APhO medal cut-offs are as low as or lower than IPhO's (e.g. gold 19/50 in
  2023, 24/50 in 2018, 22/50 in 2021; Wikipedia, "Asian Physics Olympiad") with a field at least as strong, so APhO
  problems are not easier than IPhO problems; placed level with recent IPhO.
- **EuPhO −900** (judges: −1000). EuPhO's official results give theory solving rates of 29 / 51 / 21 % (2025) and
  T1 ≈ 68 / T2 ≈ 38 / T3 ≈ 24 % (2024), the gold threshold was 27.0/50 in 2019: like IPhO's. Short statements with one
  deep idea are under-rated from text; placed a little above recent IPhO.

USAPhO is one rating per whole paper; the judges rated whole papers about +300 over Codex, applied as +200.

### Offsets

| Contest | Offset | Problems judged | Codex median of judged → judged median |
|---|---|---|---|
| IPhO 1967–1989 | −500 | 9 | 1800 → 1300 |
| IPhO 1990–2006 | −400 | 10 | 2000 → 1650 |
| IPhO 2007– | −400 | 12 | 2300 → 1850 |
| APhO | −600 | 12 | 2350 → 1550 |
| EuPhO | −900 | 7 | 2800 → 1700 |
| CPhO final | −100 | 16 | 2050 → 1750 |
| CPhO second round | −100 | 10 | 1500 → 1425 |
| CPhO first round | −100 | 8 | 1200 → 1225 |
| Physics Cup | 0 | 10 | 2350 → 2350 |
| USAPhO (whole paper) | +200 | 6 | 1700 → 1900 |
| RusPhO (all-Russian) / final / regional / St Petersburg | 0 / −100 / −100 / +100 | 8 / 8 / 5 / 3 | 1750 → 1800, 1950 → 1800, 2000 → 1800, 1600 → 1700 |
| NBPhO | 0 | 8 | 1800 → 1800 |
| OPhO | −100 | 8 | 1700 → 1550 |
| JPhO | −100 | 10 | 1000 → 900 |
| KPhE | −100 | 10 | 1000 → 850 |
| Benelux PhO | −900 | 6 | 2150 → 1225 |
| BPhO round 2 | −700 | 3 | 2400 → 1500 |
| ISPhO | −500 | 3 | 2400 → 1700 |
| Australian SO | −500 | 3 | 1800 → 1200 |
| CAP prize exam | −500 | 3 | 1900 → 1300 |
| FiPhO | −600 | 1 (2 judgments) | 2300 → 1400 |
| Ibero-American | −300 | 4 | 1600 → 1150 |
| Eötvös | −300 | 5 | 1800 → 1500 |
| BPhO round 1 | −300 | 2 | 1700 → 1300 |
| Romanian Master | −300 | 4 | 2150 → 1850 |
| German PhO | −200 | 5 | 1200 → 1000 |
| F=ma | −200 | 2 | 1600 → 1400 |
| WoPhO | −200 | 2 | 2000 → 1650 |
| Polish PhO | +200 | 5 | 1300 → 1500 |
| Argentina ONF | +100 | 4 | 1450 → 1450 |
| Gulf PhO, IZhO, Indonesia OSN, PanPearl, SOIF, Singapore TST, Vietnam TST | −100 | 3, 6, 4, 4, 3, 2, 4 | see evidence |
| Estonian-Finnish, InPhO, OBF, Swiss, Taiwan, Vietnam, Singapore, AzPhO, Physics Bowl | 0 | 2–6 each | within ±100 |

Not judged and unchanged: the university contests (PLANCKS, Ortvay, BAUPC, rated for an undergraduate).

### Single problems (`set`)

Judged problems whose rating after the offset was still 400 or more away from the judges' rating (all judgments
agreeing) were moved three quarters of the way to it: `ipho-2003-T1`, `ipho-2012-T1` (1700 → 2100), `opho-2025-31`
(1900 → 2300), `nbpho-2024-T9` (1700 → 2000), `eotvos-1987-T-Q1` (1500 → 1900), `gpho-2016-T1` (2600 → 2200),
`rmph-2013-T2` (1800 → 1400), `polpho-2006-T1-Q3` (1600 → 1300).
