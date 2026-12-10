"""Build a delta viewer release for the Goldstein fixes without touching existing R2 objects.

The release manifest sets inherit_from to BASE (the last release without inherit_from) and lists
every book of LATEST. Objects whose digest matches BASE are served from BASE; the rest (all
Goldstein texts, and the LATEST-only objects of other books) are written under the new release
prefix. New crops go into one new content-addressed media pack. Output: OUT/<object key> plus
OUT/viewer-object-manifest.json (upload ledger). Read-only against R2 (curl via the account API).

    CF_ACCOUNT_ID=... python build_delta_release.py --fixes fixes.jsonl --crops-root DIR_WITH_crops/ \
        --cache /private/r2cache --output /private/new-delta
"""
import argparse, json, hashlib, subprocess, urllib.parse, os
from pathlib import Path

ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
ap.add_argument('--fixes', type=Path, required=True)
ap.add_argument('--crops-root', type=Path, required=True, help='directory that contains the crops/ named in fixes.jsonl')
ap.add_argument('--cache', type=Path, required=True)
ap.add_argument('--output', type=Path, required=True)
args = ap.parse_args()
OUT = args.output
if OUT.exists():
    ap.error('Choose a new output directory')
PREFIX = 'textbook-intake/2026-11-21/viewer-v1'
BASE = '1b163611923e552ebea500d0142eefb534be5f1345886201e6b596ae2d3648b4'
LATEST = 'b802bd6cf0489c506afb761d2321388237f6e28ddfdeb5b825d9f0b0212744a9'
ACC = os.environ['CF_ACCOUNT_ID']
API = f'https://api.cloudflare.com/client/v4/accounts/{ACC}/r2/buckets/haslalab-problem-library/objects/'
BATCH = 24

def sha(b): return hashlib.sha256(b).hexdigest()
def jdata(v): return (json.dumps(v, ensure_ascii=False, sort_keys=True, separators=(",", ":")) + "\n").encode()
CACHE = args.cache
def fetch(key):
    p = CACHE / key
    if not p.exists():
        p.parent.mkdir(parents=True, exist_ok=True)
        subprocess.run(['curl', '-sf', '-o', str(p), API + urllib.parse.quote(key, safe='')], check=True)
    return p.read_bytes()
def fetch_json(key, expect):
    b = fetch(key); assert sha(b) == expect, key; return json.loads(b)

base = fetch_json(f'{PREFIX}/releases/{BASE}/manifest.json', BASE)
latest = fetch_json(f'{PREFIX}/releases/{LATEST}/manifest.json', LATEST)
assert latest['inherit_from'] == BASE and 'inherit_from' not in base
written = {}
def put(key, data):
    p = OUT / key; p.parent.mkdir(parents=True, exist_ok=True); p.write_bytes(data)
    written[key] = {'sha256': sha(data), 'byte_length': len(data)}

# ---- Goldstein rows from the base release (unchanged in LATEST) ----
gb = next(b for b in base['books'] if b['id'] == 'goldstein')
gl = next(b for b in latest['books'] if b['id'] == 'goldstein')
assert gb['index_sha256'] == gl['index_sha256'] and gb['batches'] == gl['batches']
rows = []
for i, s in enumerate(gb['batches']):
    rows += fetch_json(f'{PREFIX}/releases/{BASE}/goldstein/batches/{i}.json', s)
index = fetch_json(f'{PREFIX}/releases/{BASE}/goldstein/index.json', gb['index_sha256'])
assert len(rows) == 339 == len(index)

fixes = [json.loads(l) for l in open(args.fixes, encoding='utf-8')]
# ---- media pack with the four new crops ----
pack = b''; slices = {}
for f in fixes:
    for c in f['question_crops']:
        data = (args.crops_root / c['file']).read_bytes(); assert sha(data) == c['sha256']
        slices[c['file']] = (len(pack), len(data), c['sha256'], c['span']['page']); pack += data
pack_sha = sha(pack)
put(f'{PREFIX}/media/{pack_sha}.bin', pack)
def crop_media(c):
    off, ln, s, pg = slices[c['file']]
    return {'kind': 'question_crop', 'label': '', 'length': ln, 'offset': off, 'pack_sha256': pack_sha,
            'pack_size': len(pack), 'page': pg, 'sha256': s}

def find(chapter, number):
    return next(i for i, r in enumerate(rows) if r['chapter'] == chapter and r['number'] == number)
def page_media(row, pg):
    return next({k: v for k, v in m.items() if k != 'id'} for m in row['media'] if m['kind'] == 'source_page' and m['page'] == pg)
def page_media_any(pg):
    for r in rows:
        for m in r['media']:
            if m['kind'] == 'source_page' and m['page'] == pg:
                return {k: v for k, v in m.items() if k != 'id'}
    raise KeyError(pg)
def ver(f, lang):
    best = [v for v in f['versions'] if v['language'] == lang and v['review_status'] == 'source_compared'][0]
    return {'review_status': 'source_compared', 'text': best['text']}

byid = {f['id']: f for f in fixes}
# Ch.1 Ex.23: new crop, same source page
i = find('Chapter 1', '23'); r = rows[i]; f = byid['goldstein:chapter-1/exercise-23']
extra = [{k: v for k, v in m.items() if k != 'id'} for m in r['media'] if m['kind'] != 'question_crop']
r['media'] = [crop_media(c) for c in f['question_crops']] + extra
r['en'], r['ko'] = ver(f, 'en'), ver(f, 'ko')
# Ch.1 Ex.24: inserted after Ex.23
f = byid['goldstein:chapter-1/exercise-24']
new = {'chapter': 'Chapter 1', 'kind': 'exercise', 'label': '', 'number': '24', 'has_korean': True,
       'en': ver(f, 'en'), 'ko': ver(f, 'ko'),
       'media': [crop_media(c) for c in f['question_crops']] + [page_media(r, 42)]}
rows.insert(i + 1, new)
# Ch.12 Ex.10 / Ex.11
for num in ('10', '11'):
    i = find('Chapter 12', num); r = rows[i]; f = byid[f'goldstein:chapter-12/exercise-{num}']
    pages = list(dict.fromkeys(s['page'] for s in f['spans']))
    keep_fig = [{k: v for k, v in m.items() if k != 'id'} for m in r['media'] if m['kind'] == 'source_page' and m['page'] not in pages]
    r['media'] = [crop_media(c) for c in f['question_crops']] + [page_media_any(p) for p in pages]
    if num == '10':
        keep_fig = []  # p.566 was only listed because of the wrong span
    r['media'] += keep_fig
    r['en'], r['ko'] = ver(f, 'en'), ver(f, 'ko')
# renumber ordinals and media ids
for n, r in enumerate(rows, 1):
    r['ordinal'] = n
    r['media'] = [{'id': k, **m} for k, m in enumerate(r['media'], 1)]
directory = [{'chapter': r['chapter'], 'has_korean': bool(r['ko']), 'kind': r['kind'], 'label': r['label'],
              'number': r['number'], 'ordinal': r['ordinal']} for r in rows]
# keep the index entry layout identical to the base release
assert set(index[0]) == set(directory[0]), (index[0].keys(), directory[0].keys())

books = []
for book in latest['books']:
    if book['id'] != 'goldstein':
        books.append(book); continue
    nb = dict(book)
    tmp = {}
    nb['batches'] = []
    for k in range(0, len(rows), BATCH):
        d = jdata(rows[k:k + BATCH]); nb['batches'].append(sha(d)); tmp[k // BATCH] = d
    di = jdata(directory); nb['index_sha256'] = sha(di)
    nb['count'] = len(rows); nb['korean_count'] = sum(x['has_korean'] for x in directory)
    books.append(nb)
    new_books_goldstein = (tmp, di)
man = {'schema': latest['schema'], 'inherit_from': BASE, 'books': books}
mdata = jdata(man); release = sha(mdata)
rbase = f'{PREFIX}/releases/{release}'
put(f'{rbase}/manifest.json', mdata)
tmp, di = new_books_goldstein
put(f'{rbase}/goldstein/index.json', di)
for k, d in tmp.items(): put(f'{rbase}/goldstein/batches/{k}.json', d)
# other books: objects not identical to the base release must be served from the new prefix -> copy from LATEST
copied = []
for book in books:
    if book['id'] in ('goldstein',) or book.get('kind') == 'lectures':
        continue
    pb = next((b for b in base['books'] if b['id'] == book['id']), None)
    need = []
    if not pb or pb['index_sha256'] != book['index_sha256']: need.append(('index.json', book['index_sha256']))
    for k, s in enumerate(book['batches']):
        if not pb or k >= len(pb['batches']) or pb['batches'][k] != s: need.append((f'batches/{k}.json', s))
    for rel, s in need:
        b = fetch(f'{PREFIX}/releases/{LATEST}/{book["id"]}/{rel}'); assert sha(b) == s
        put(f'{rbase}/{book["id"]}/{rel}', b); copied.append(f'{book["id"]}/{rel}')
ledger = {'release': release, 'inherit_from': BASE, 'based_on_manifest': LATEST,
          'objects': [{'key': k, **v} for k, v in sorted(written.items())],
          'copied_from_latest': copied}
(OUT / 'viewer-object-manifest.json').write_text(json.dumps(ledger, indent=1))
print(json.dumps({'release': release, 'pack': pack_sha, 'objects': len(written), 'copied': len(copied),
                  'goldstein_count': len(rows), 'korean': nb['korean_count']}))
