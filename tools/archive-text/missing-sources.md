# Missing sources: what was found, and what is left (checked 2026-12-11)

Official copies found for items the archive text lacks. Nothing here has been downloaded or transcribed yet: the session that
found them could not reach these hosts from its shell, and the PDF store needs its own upload. Each line says what to do.

## JEE Main answer keys (tools/theory/jeem.json)

Added as `kind: "key"` files (official NTA keys on cdnbbsr.s3waas.gov.in, one combined key per session; `nta_key` maps
question ids to option ids, so the same file serves every shift of its session):

| Year | Session | Key | Parts |
|---|---|---|---|
| 2025 | Session 1 (Jan) | `uploads/2025/02/2025021039.pdf` (final key as on 10.02.2025) | T1–T10 |
| 2023 | Session 1 (Jan–Feb) | `uploads/2023/02/2023020697.pdf` | T1–T12 |
| 2023 | Session 2 (Apr) | `uploads/2023/04/2023042419.pdf` | T13–T24 |
| 2022 | Session 1 (Jun) | `uploads/2022/07/2022070665.pdf` | T1–T15 |
| 2022 | Session 2 (Jul) | `uploads/2022/08/2022080776.pdf` | T16–T27 |
| 2021 | Feb | `uploads/2022/01/2022012115.pdf` | T1–T6 |
| 2021 | Mar | `uploads/2022/01/2022012131.pdf` | T7–T12 |
| 2021 | Session 3 (Jul–Aug 4) | `uploads/2022/01/2022012138.pdf` | T13–T23 |
| 2021 | Session 4 (Aug 26–Sep 1) | `uploads/2022/01/2022012189.pdf` | T24–T29 |

All under `https://cdnbbsr.s3waas.gov.in/s3f8e59f4b2fe7c5705bf878bbd494ccdf/`. Next: `jee.py inventory`, then
`jee.py batches` for these parts, from a machine that can reach cdnbbsr.s3waas.gov.in.

- The 2021 keys head each block "Exam Date : dd.mm.2021 Course : B.E./B.Tech" with no "Shift :", and mark drops with a bare
  "D": `nta_key` needs both handled before they load. The 2025 Session 1 key prints "Exam Date" and "Exam Shift" on separate
  lines, so check that its blocks are found.
- 2021 T30 (Sep 2) is not in the Session 4 key found; no key added.
- 2024: the keys are on nta.ac.in / jeemain.nta.ac.in (`Final_Answer_Key_P1_12022024.pdf`, and
  `FINAL_ANSWER_KEY_JEE_MAIN_SESSION_2_22.04.2024.pdf` for April), seen only in search results and not opened, so not added.
- 2020: not found (jeemain.nta.nic.in archive pages 1–12 and documents pages hold only the 2020 Paper 2 key).

## JEE Main papers

- jeem-2025-T11 ("Feb 1 · Shift 2", `Paper_20250910115723.pdf`) is a 2024 paper: 2025 had no Feb 1 shift, the paper has
  2024's layout (physics Q31–60), and it was uploaded with the 2024 papers. It is most likely the official copy of 2024
  Feb 1 Shift 2, which jeem.json lists as a reprint (2024-T10). Moving it changes question ids and ratings, so it is left.
- Second official copies of 2025 papers (jeemain.nta.nic.in/question-papers-2025, uploaded Nov 2026), including
  **Apr 4 Shift 1** (T16, whose NTA copy has no question text after page 23):
  `https://cdnbbsr.s3waas.gov.in/s3f8e59f4b2fe7c5705bf878bbd494ccdf/uploads/2026/11/2026112022376238.pdf`.
  No second copy was found for T1, T2 and T3 (Jan 22 Shift 1 and 2, Jan 23 Shift 1), whose NTA PDFs are damaged.

## JEE Advanced

- Keys 2007–2017 are printed inside the archive papers on jeeadv.ac.in (answer bubbles or "ANSWER" lines, mostly in page
  images); 2025 is the "Final Answer Key" printing. 2018–2024: no official key found (jeeadv.ac.in archive, index and
  reports pages; the organising IITs' sites).
- 2007 Papers 1 and 2: no official copy with the comprehension passages of Q14–19 was found.

## NBPhO and OIbF

- NBPhO 2011 full sheet (problems 2, 3 and 5 complete): `http://www.ioc.ee/~kalda/ipho/es/es2011_eng.pdf`, solutions
  `es2011_sol.pdf` (linked from https://nbpho.ee/archive/).
- NBPhO 2012 full sheet, with problem 6's decay-chain table: `http://www.ioc.ee/~kalda/ipho/es/es2012_eng.pdf`, solutions
  `es2012_sol.pdf`.
- OIbF 2020 problem 5 ("Descarga de una botella"): the two OAF files have swapped names. `experimental_oibf_2020.pdf`
  (our paper) holds problems 1–4; problem 5 is in
  `https://oaf.famaf.unc.edu.ar/wp-content/uploads/sites/18/2024/03/teorica_oibf_2020.pdf`.

Next for these: fetch the sheets, cut the problems, upload to the PDF store, and transcribe again.
