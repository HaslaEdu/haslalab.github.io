#!/usr/bin/env python3
"""Merge the rerate results into tools/problem-bank/bank-ratings.json and write D1 SQL.

Each result line rates one bank question on the problem list's scale (800-3500). bank-ratings.json keeps
[ledger_rating, stars, confidence, source_kind, list_rating]; the ledger rating is recovered with the inverse of
bank-rating-scale.py's map, stars use bank-stars-from-ledger.py's cuts, and the confidence is 'medium' (reviewed).

usage: python3 tools/problem-bank/rerate/merge.py OUT_SQL_DIR
"""
import json, os, sys, glob, datetime, collections
here = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(here))
KNOTS = [(1100, 800), (1300, 950), (1420, 1100), (1500, 1350), (1600, 1650), (1700, 2000),
         (1760, 2250), (1820, 2550), (1880, 2850), (1950, 3200)]
CUTS = [1350, 1500, 1650, 1800]


def to_ledger(y):
    if y <= KNOTS[0][1]:
        return KNOTS[0][0]
    for (x0, y0), (x1, y1) in zip(KNOTS, KNOTS[1:]):
        if y <= y1:
            return int(round(x0 + (x1 - x0) * (y - y0) / (y1 - y0)))
    return KNOTS[-1][0]


path = os.path.join(os.path.dirname(here), 'bank-ratings.json')
data = json.load(open(path, encoding='utf-8'))
rows = {}
for f in sorted(glob.glob(os.path.join(here, 'results', 'batch-*.jsonl'))):
    for line in open(f, encoding='utf-8'):
        if line.strip():
            x = json.loads(line)
            rows[x['id']] = x
for k, x in rows.items():
    led = to_ledger(x['rating'])
    kind = data.get(k, [0, 0, '', ''])[3] if k in data else ''
    data[k] = [led, 1 + sum(led >= c for c in CUTS), 'medium', kind, x['rating']]
with open(path, 'w', encoding='utf-8') as f:
    f.write('{\n' + ',\n'.join(json.dumps(k) + ':' + json.dumps(v) for k, v in sorted(data.items())) + '\n}\n')
out = sys.argv[1]
os.makedirs(out, exist_ok=True)
now = datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
# the rating column is what the site reads; stars on the site's bands (1 <1100, 2 <1400, 3 <1700, 4 <2000, 5)
site_stars = lambda r: 1 + sum(r >= c for c in (1100, 1400, 1700, 2000))
ids = sorted(rows)
n = 0
for i in range(0, len(ids), 400):
    n += 1
    ch = ids[i:i + 400]
    open(os.path.join(out, f'{n:03d}.sql'), 'w').write(
        "UPDATE bank_question_facets SET rating=CASE question_id "
        + ' '.join(f"WHEN '{k}' THEN {int(rows[k]['rating'])}" for k in ch)
        + " END,stars=CASE question_id "
        + ' '.join(f"WHEN '{k}' THEN {site_stars(int(rows[k]['rating']))}" for k in ch)
        + f" END,difficulty_status='reviewed',confidence='medium',method_version='claude-rerate-v1',updated_at='{now}'"
        + " WHERE question_id IN (" + ','.join("'" + k + "'" for k in ch) + ");")
print(len(rows), 'rerated;', len(data), 'total;', n, 'SQL files;', dict(collections.Counter(data[k][1] for k in rows)))
