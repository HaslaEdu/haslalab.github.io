#!/usr/bin/env python3
"""Check the members-only textbook rating ledgers (see RATING.md).

usage: python3 tools/problem-bank/private-books/check.py [batch ...] [--batches PRIVATE_BATCH_FOLDER]
Without --batches the ledgers are checked alone (format, duplicates, known books); with it every batch line needs
exactly one ledger line."""
import json, os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__))
BOOKS = {'goldstein', 'guopei', 'savchenko', 'estonian', 'russian', 'general', 'aptitude', 'halliday', 'perfect'}
FIELDS = {'mechanics', 'em', 'thermal', 'optics', 'waves', 'modern', 'astro', 'math'}
args = sys.argv[1:]
private = None
if '--batches' in args:
    i = args.index('--batches'); private = args[i + 1]; del args[i:i + 2]
folder = os.path.join(HERE, 'ratings')
names = args or sorted(f[:-6] for f in os.listdir(folder) if f.endswith('.jsonl'))
bad, total, everywhere = 0, 0, set()
for b in names:
    if not re.fullmatch(r'[a-z]+-\d{2}', b) or b.split('-')[0] not in BOOKS:
        print(b, 'bad batch name'); bad += 1; continue
    path = os.path.join(folder, b + '.jsonl')
    if not os.path.exists(path):
        print(b, 'no ledger'); bad += 1; continue
    got = {}
    for n, line in enumerate(open(path, encoding='utf-8'), 1):
        if not line.strip(): continue
        try: x = json.loads(line)
        except Exception as e: print(b, n, 'not JSON', e); bad += 1; continue
        err = []
        if set(x) - {'book', 'locator', 'rating', 'field', 'tags', 'why', 'read'}: err.append('extra keys')
        if x.get('book') != b.split('-')[0]: err.append('book')
        if not isinstance(x.get('locator'), str) or not x['locator'].strip(): err.append('locator')
        r = x.get('rating')
        if not isinstance(r, int) or isinstance(r, bool) or r % 50 or not 800 <= r <= 3500: err.append('rating')
        if x.get('field') not in FIELDS: err.append('field')
        t = x.get('tags')
        if not isinstance(t, list) or not 1 <= len(t) <= 3 or not all(isinstance(s, str) and 0 < len(s) <= 40 for s in t): err.append('tags')
        if not isinstance(x.get('why'), str) or not 0 < len(x['why']) <= 300: err.append('why')
        if x.get('read') not in ('text', 'source'): err.append('read')
        key = (x.get('book'), x.get('locator'))
        if key in got or key in everywhere: err.append('duplicate')
        if err: print(b, n, x.get('locator'), ','.join(err)); bad += 1
        got[key] = x
    everywhere |= set(got)
    if private:
        want = [(y['book'], y['locator']) for y in map(json.loads, filter(str.strip, open(os.path.join(private, b + '.jsonl'), encoding='utf-8')))]
        extra = [k for k in got if k not in set(want)]
        miss = [k for k in want if k not in got]
        if extra: print(b, 'unknown', len(extra), extra[:3]); bad += 1
        if miss: print(b, 'missing', len(miss), miss[:3]); bad += 1
    total += len(got)
    print(b, len(got))
print('ledgers', len(names), 'problems', total, 'errors', bad)
sys.exit(1 if bad else 0)
