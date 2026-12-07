#!/usr/bin/env python3
"""Textbook ratings on the problem list's scale.

Codex's ledger (item-rating-priors.ndjson) rates on its own step scale, 1000 + 100 * step: textbooks fall between
1100 and 1910, and IPhO problems sit near 1740. The rated problem list (#/problems, tools/problemset/ratings.json) uses
800-3500, where 800-1100 is a routine textbook problem, 2000-2400 a typical IPhO problem and 2500-2900 a Physics Cup
problem. This maps the ledger onto that scale.

The map is piecewise linear through anchors where the two scales meet. The anchors come from 962 olympiad problems rated
on both scales (IPhO, APhO, NBPhO, PLANCKS, RuPhO, ...) and the medians of each competition on both sides:

  ledger 1100 ->  800  easiest textbook exercise
  ledger 1300 ->  950  intro textbook, PhysicsBowl median
  ledger 1420 -> 1100  F=ma median
  ledger 1500 -> 1350  BPhO / JEE Advanced range
  ledger 1600 -> 1650  USAPhO, strong national olympiad
  ledger 1700 -> 2000  NBPhO top, easy IPhO
  ledger 1760 -> 2250  IPhO / APhO median
  ledger 1820 -> 2550  hard IPhO, EuPhO
  ledger 1880 -> 2850  Physics Cup
  ledger 1950 -> 3200  hardest

Ratings are rounded to 10. Stars follow the rating: 1 below 1100, 2 below 1400, 3 below 1700, 4 below 2000, 5 from 2000.

usage: python3 tools/problem-bank/bank-rating-scale.py
  reads tools/problem-bank/bank-ratings.json ({id: [ledger_rating, stars, confidence, source_kind]})
  writes tools/problem-bank/bank-ratings.json with the problem-list rating as a fifth field
"""
import json, os

KNOTS = [(1100, 800), (1300, 950), (1420, 1100), (1500, 1350), (1600, 1650), (1700, 2000),
         (1760, 2250), (1820, 2550), (1880, 2850), (1950, 3200)]
BANDS = [1100, 1400, 1700, 2000]


def to_list_scale(r):
    if r <= KNOTS[0][0]:
        return KNOTS[0][1]
    for (x0, y0), (x1, y1) in zip(KNOTS, KNOTS[1:]):
        if r <= x1:
            return int(round((y0 + (y1 - y0) * (r - x0) / (x1 - x0)) / 10) * 10)
    return KNOTS[-1][1]


def stars(rating):
    return 1 + sum(rating >= c for c in BANDS)


if __name__ == '__main__':
    root = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    path = os.path.join(root, 'tools/problem-bank/bank-ratings.json')
    data = json.load(open(path, encoding='utf-8'))
    for k, v in data.items():
        v[:] = v[:4] + [to_list_scale(v[0])]
    with open(path, 'w', encoding='utf-8') as f:
        f.write('{\n' + ',\n'.join(json.dumps(k) + ':' + json.dumps(v) for k, v in sorted(data.items())) + '\n}\n')
    print(len(data), 'questions')
