#!/usr/bin/env python3
"""Fetch what build-import.mjs needs from the private R2 bucket, read only, into a private folder.

usage: python3 -I tools/problem-bank/private-books/fetch-intake.py --release SHA --out DIR [--account ID]
       (CLOUDFLARE_API_TOKEN in the environment: a token that can read R2)

DIR receives:
  pack/       the viewer release: manifest.json (its SHA-256 must be --release), <book>/index.json, <book>/<n>.json,
              each checked against the manifest digest and taken from the release or its inherit_from release
  media/      the media packs holding figure / context_figure images, checked against their pack digest
  SOURCES.json  build-import.mjs receipts, from the intake's verified-sources.json: Drive ID, PDF SHA-256, byte length
              and the R2 key; the page count read from the PDF itself (downloaded, checked against SHA-256 and length,
              then deleted); revision "sha256:<pdf sha>"; subjects from the committed rating ledgers. A book with no
              receipt is left out (build-import.mjs then lists it as skipped). An optional
              verified-sources-extra.json next to verified-sources.json, same format, adds receipts for later books.
Nothing is written to R2 or D1. Requires PyMuPDF for the page counts.
"""
import argparse, collections, glob, hashlib, json, os, sys, urllib.error, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor

HERE = os.path.dirname(os.path.abspath(__file__))
BUCKET = 'haslalab-problem-library'
INTAKE = 'textbook-intake/2026-11-21/'
VIEWER = INTAKE + 'viewer-v1/'
BOOKS = ['goldstein', 'guopei', 'savchenko', 'estonian', 'russian', 'general', 'aptitude', 'halliday', 'perfect']
LANG = {'goldstein': 'en', 'guopei': 'zh', 'savchenko': 'ru', 'estonian': 'en', 'russian': 'en', 'general': 'en',
        'aptitude': 'en', 'halliday': 'en', 'perfect': 'ko'}
FIELD = {'mechanics': 'classical_mechanics', 'em': 'electromagnetism', 'thermal': 'thermodynamics', 'optics': 'optics',
         'waves': 'oscillations_waves', 'modern': 'quantum_mechanics', 'astro': 'astronomy_astrophysics',
         'math': 'mathematical_methods'}
sha = lambda b: hashlib.sha256(b).hexdigest()


class R2:
    def __init__(self, account):
        self.base = f'https://api.cloudflare.com/client/v4/accounts/{account}/r2/buckets/{BUCKET}/objects/'
        token = os.environ.get('CLOUDFLARE_API_TOKEN', '')
        self.headers = {'Authorization': 'Bearer ' + token} if token else {}

    def get(self, key, missing_ok=False):
        request = urllib.request.Request(self.base + urllib.parse.quote(key, safe='/'), headers=self.headers)
        try:
            with urllib.request.urlopen(request, timeout=300) as response:
                return response.read()
        except urllib.error.HTTPError as error:
            if missing_ok and error.code == 404:
                return None
            raise SystemExit(f'R2 read failed ({error.code}) for an intake object')


def verified(data, digest, what):
    if data is None or sha(data) != digest:
        raise SystemExit('digest mismatch: ' + what)
    return data


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--release', required=True)
    ap.add_argument('--out', required=True)
    ap.add_argument('--account', default='3bcdf2f586d9d8486b3e473f27515f26')
    args = ap.parse_args()
    root = os.path.realpath(os.path.join(HERE, '..', '..', '..'))
    out = os.path.realpath(args.out)
    if out == root or out.startswith(root + os.sep):
        raise SystemExit('Refusing to write private intake inside the public checkout')
    r2 = R2(args.account)
    os.makedirs(os.path.join(out, 'pack'), exist_ok=True)
    os.makedirs(os.path.join(out, 'media'), exist_ok=True)

    # the pack
    manifest_bytes = verified(r2.get(VIEWER + 'releases/' + args.release + '/manifest.json'), args.release, 'manifest')
    manifest = json.loads(manifest_bytes)
    open(os.path.join(out, 'pack', 'manifest.json'), 'wb').write(manifest_bytes)
    bases = [args.release] + ([manifest['inherit_from']] if manifest.get('inherit_from') else [])
    jobs = []
    for book in manifest['books']:
        if book.get('kind') == 'lectures':
            continue
        os.makedirs(os.path.join(out, 'pack', book['id']), exist_ok=True)
        jobs.append((book['id'] + '/index.json', book['index_sha256']))
        jobs += [(f"{book['id']}/batches/{i}.json", d) for i, d in enumerate(book['batches'])]

    def fetch(job):
        rel, digest = job
        target = os.path.join(out, 'pack', rel.replace('/batches/', '/'))
        for base in bases:
            data = r2.get(VIEWER + 'releases/' + base + '/' + rel, missing_ok=True)
            if data is not None and sha(data) == digest:
                open(target, 'wb').write(data)
                return
        raise SystemExit('pack object missing or mismatched: ' + rel)
    with ThreadPoolExecutor(8) as pool:
        list(pool.map(fetch, jobs))

    # media packs with figures
    packs = set()
    for book in manifest['books']:
        if book.get('kind') == 'lectures':
            continue
        for i in range(len(book['batches'])):
            for row in json.load(open(os.path.join(out, 'pack', book['id'], f'{i}.json'), encoding='utf-8')):
                packs |= {m['pack_sha256'] for m in row.get('media', []) if m.get('kind') in ('figure', 'context_figure')}
    for digest in sorted(packs):
        open(os.path.join(out, 'media', digest + '.bin'), 'wb').write(
            verified(r2.get(VIEWER + 'media/' + digest + '.bin'), digest, 'media pack'))

    # receipts
    receipts = json.loads(r2.get(INTAKE + 'verified-sources.json'))['sources']
    extra = r2.get(INTAKE + 'verified-sources-extra.json', missing_ok=True)
    if extra is not None:
        receipts += json.loads(extra)['sources']
    subjects = collections.defaultdict(set)
    for f in glob.glob(os.path.join(HERE, 'ratings', '*.jsonl')):
        for line in open(f, encoding='utf-8'):
            if line.strip():
                x = json.loads(line)
                subjects[x['book']].add(FIELD[x['field']])
    import pymupdf
    books = {}
    for s in receipts:
        if s.get('id') not in BOOKS or s.get('verified') is not True:
            continue
        pdf = verified(r2.get(s['key']), s['sha256'], 'source PDF ' + s['id'])
        if len(pdf) != s['byte_length'] or s['key'] != 'sources/' + s['sha256'] + '.pdf':
            raise SystemExit('source receipt mismatch: ' + s['id'])
        pages = pymupdf.open(stream=pdf, filetype='pdf').page_count
        books[s['id']] = {'drive_id': s['drive_id'], 'revision': 'sha256:' + s['sha256'], 'title': s['title'],
                          'mime_type': 'application/pdf', 'sha256': s['sha256'], 'page_count': pages,
                          'subjects': sorted(subjects[s['id']]) or ['mixed'], 'source_language': LANG[s['id']],
                          'private_object_key': s['key']}
    json.dump({'version': 1, 'books': books}, open(os.path.join(out, 'SOURCES.json'), 'w', encoding='utf-8'),
              ensure_ascii=False, indent=1)
    # text fixes: statements typed from the scan for rows the pack has only as a placeholder (private, never in git)
    fixes = r2.get(INTAKE + 'text-fixes.json', missing_ok=True)
    if fixes is not None:
        open(os.path.join(out, 'text-fixes.json'), 'wb').write(fixes)
    print(json.dumps({'release': args.release, 'pack_objects': len(jobs) + 1, 'media_packs': len(packs),
                      'receipts': sorted(books), 'no_receipt': [b for b in BOOKS if b not in books]}))


if __name__ == '__main__':
    main()
