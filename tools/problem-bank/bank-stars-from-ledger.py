#!/usr/bin/env python3
"""Textbook and bank difficulty from Codex's rating ledger.

The ledger is item-rating-priors.ndjson (PR #732, tools/problem-bank/difficulty-results/physics/). This keeps the
problem bank's questions (ids q_…) and writes:

- tools/problem-bank/bank-ratings.json: {id: [rating, stars, confidence, source_kind]}
- SQL files in an output folder. Each one updates bank_question_facets (D1 haslalab-problem-bank-search):
  - stars from the rating
  - difficulty_status 'reviewed' when Codex read the source, else 'provisional'
  - method_version 'codex-ledger-v1'

Stars, from the rating 1000 + 100·step (median rating 1540):
  1 below 1350 · 2 below 1500 · 3 below 1650 · 4 below 1800 · 5 from 1800

usage: python3 tools/problem-bank/bank-stars-from-ledger.py LEDGER.ndjson OUT_SQL_DIR
The statements applied are in tools/problem-bank/bank-stars-codex.sql: they match ids by their first 8 hex digits
after q_ to keep the file small; these prefixes are unique among the ledger's ids.
"""
import json, sys, os, collections, datetime
ledger, out = sys.argv[1], sys.argv[2]
CUTS = [1350, 1500, 1650, 1800]
READ = {'direct_source_label', 'source_reassessed', 'source_reassessed_added', 'archive_text_reassessed'}
rows = {}
for line in open(ledger, encoding='utf-8'):
    x = json.loads(line)
    if not x['id'].startswith('q_') or not x.get('initial_item_rating'):
        continue
    r = int(round(float(x['initial_item_rating'])))
    stars = 1 + sum(r >= c for c in CUTS)
    read = x.get('source_review_state') in READ
    rows[x['id']] = [r, stars, 'medium' if read else 'low', x.get('source_kind') or '']
root = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
with open(os.path.join(root, 'tools/problem-bank/bank-ratings.json'), 'w', encoding='utf-8') as f:
    f.write('{\n' + ',\n'.join(json.dumps(k) + ':' + json.dumps(v) for k, v in sorted(rows.items())) + '\n}\n')
groups = collections.defaultdict(list)
for k, (r, s, conf, _) in rows.items():
    groups[(s, conf)].append(k)
now = datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
os.makedirs(out, exist_ok=True)
n = 0
for (s, conf), ids in sorted(groups.items()):
    status = 'reviewed' if conf == 'medium' else 'provisional'
    for i in range(0, len(ids), 700):
        part = ids[i:i + 700]
        sql = (f"UPDATE bank_question_facets SET stars={s},difficulty_status='{status}',confidence='{conf}',"
               f"method_version='codex-ledger-v1',updated_at='{now}' WHERE question_id IN ("
               + ','.join("'" + k + "'" for k in part) + ");")
        n += 1
        open(os.path.join(out, f'{n:03d}.sql'), 'w').write(sql)
print(len(rows), 'questions;', n, 'SQL files;', dict(collections.Counter(v[1] for v in rows.values())))
