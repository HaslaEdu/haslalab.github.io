# Sky data: sources and licences

The files in this directory are derived data, built by `node tools/sky/build-sky-data.mjs`
(`--check` verifies the committed files). Derived files are licensed **CC BY-SA 4.0**
(https://creativecommons.org/licenses/by-sa/4.0/), as their sources require.

| File | Source (pinned) | Licence | What was kept |
| --- | --- | --- | --- |
| `stars.json` | HYG Database v4.4, David Nash / astronexus — codeberg.org/astronexus/hyg, commit `53e3df31`, `data/hyg/CURRENT/hyg_v44.csv.gz` | CC BY-SA 4.0 | 8,922 stars with V ≤ 6.5 plus every star a constellation figure uses: HYG id, HIP, RA/Dec (J2000, degrees), V mag, B−V, proper motion (only when ≥ 20 mas/yr), constellation, Bayer, Flamsteed, proper name |
| `dso.json` | OpenNGC, Mattia Verga — github.com/mattiaverga/OpenNGC, commit `be3cd6c5`, `database_files/NGC.csv` and `addendum.csv` | CC BY-SA 4.0 | 557 objects: all Messier objects (M102 is listed by OpenNGC as a duplicate of M101 and is left out) and NGC/IC objects brighter than mag 10: id, NGC id, type, RA/Dec, mag, size, position angle, constellation, common name |
| `constellations.json` | Stellarium sky culture “modern” (Stellarium team), github.com/Stellarium/stellarium, commit `8149c83c`, `skycultures/modern/index.json`; its IAU boundaries come from P. Barbier's `edges_18.txt` | CC BY-SA 4.0 (text and data) | 88 constellation figures as lines of HIP numbers, Latin and English names; IAU boundaries (B1875) sampled every ≤ 2° and precessed to J2000 |

Korean names of constellations, stars, planets and a few deep-sky objects (`sky/sky-catalog.js`) and the
seed questions (`sky/items/seed.json`) are HaslaLab's own.

Planet, Sun and Moon positions are computed in `sky/sky-engine.js` from published formulas, not from a data file:
E. M. Standish, *Keplerian Elements for Approximate Positions of the Major Planets* (JPL, table 1, 1800–2050), and the
main periodic terms of the Moon in J. Meeus, *Astronomical Algorithms* (2nd ed.), ch. 47.

## Attribution

Star data: HYG Database v4.4 by David Nash (astronexus.com), CC BY-SA 4.0.
Deep-sky data: OpenNGC by Mattia Verga, CC BY-SA 4.0.
Constellation figures and boundaries: Stellarium “modern” sky culture by the Stellarium team, CC BY-SA 4.0.
Changes: trimmed to the fields and objects above, converted to compact JSON, boundaries precessed to J2000.
