#!/usr/bin/env python3
"""Check a bank-rerate result file against its batch: python3 tools/problem-bank/rerate/check.py batch-03 [...]
Every batch line needs exactly one result line, in any order; rating a multiple of 50 in 800..3500; a known field;
1-3 tags; read 'text' or 'source'."""
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
FIELDS = {'mechanics', 'em', 'thermal', 'optics', 'waves', 'modern', 'astro', 'math'}
bad = 0
for b in sys.argv[1:] or sorted(f[:-6] for f in os.listdir(os.path.join(HERE, 'results')) if f.endswith('.jsonl')):
    want = [json.loads(l)['id'] for l in open(os.path.join(HERE, 'batches', b + '.jsonl')) if l.strip()]
    path = os.path.join(HERE, 'results', b + '.jsonl')
    if not os.path.exists(path):
        print(b, 'no result file'); bad += 1; continue
    got = {}
    for n, l in enumerate(open(path, encoding='utf-8'), 1):
        if not l.strip(): continue
        try: x = json.loads(l)
        except Exception as e: print(b, n, 'not JSON', e); bad += 1; continue
        err = []
        if x.get('id') not in want: err.append('unknown id')
        if x.get('id') in got: err.append('duplicate')
        r = x.get('rating')
        if not isinstance(r, int) or r % 50 or not 800 <= r <= 3500: err.append('rating')
        if x.get('field') not in FIELDS: err.append('field')
        t = x.get('tags')
        if not isinstance(t, list) or not 1 <= len(t) <= 3: err.append('tags')
        if x.get('read') not in ('text', 'source'): err.append('read')
        if err: print(b, n, x.get('id'), ','.join(err)); bad += 1
        got[x.get('id')] = x
    miss = [i for i in want if i not in got]
    if miss: print(b, 'missing', len(miss), miss[:5]); bad += 1
    print(b, len(got), '/', len(want))
print('errors', bad)
sys.exit(1 if bad else 0)
