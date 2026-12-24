# -*- coding: utf-8 -*-
"""List the translated KPhE / KPhC papers (pdfx/kphe/<Name>_<LANG>.pdf, built by tools/kphe-translate/build.cjs) in
the manifests tools/theory/kphe.json and kphc.json, beside each Korean original:

    python3 tools/kphe-translate/register.py && python3 tools/theory_build.py && node tools/build-site-catalogue.cjs

Each entry is marked unofficial_translation and beside_original (theory_build.py never makes it the part's default
paper), with its size and hash. Entries are rewritten from the files present, so a removed PDF drops out."""
import hashlib
import json
import os
import re

import pymupdf

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
NAMES = {'EN': 'English', 'ES': 'Spanish', 'PT': 'Portuguese', 'ID': 'Indonesian', 'VI': 'Vietnamese', 'FR': 'French',
         'DE': 'German', 'RU': 'Russian', 'JA': 'Japanese', 'ZH': 'Chinese', 'HI': 'Hindi', 'BN': 'Bengali', 'AR': 'Arabic'}


def main():
    for manifest in ('kphe.json', 'kphc.json'):
        path = os.path.join(ROOT, 'tools', 'theory', manifest)
        data = json.load(open(path, encoding='utf-8'))
        added = 0
        for year in data['years']:
            year['files'] = [f for f in year['files'] if not f.get('beside_original')]
            extra = []
            for f in year['files']:
                if f.get('kind') != 'paper' or not f['file'].endswith('_KO.pdf'):
                    continue
                for language in NAMES:
                    name = f['file'][:-len('_KO.pdf')] + '_' + language + '.pdf'
                    local = 'pdfx/kphe/' + name
                    full = os.path.join(ROOT, local)
                    if not os.path.exists(full):
                        continue
                    blob = open(full, 'rb').read()
                    extra.append({
                        'file': name, 'part': f['part'], 'kind': 'paper', 'lang': language, 'local': local,
                        'source_type': 'unofficial_translation', 'beside_original': True,
                        'translated_from': f['file'],
                        'note': 'Unofficial %s translation by HaslaLab, typeset from the checked transcription; '
                                'the Korean original is authoritative.' % NAMES[language],
                        'pages': len(pymupdf.open(full)), 'bytes': len(blob),
                        'sha256': hashlib.sha256(blob).hexdigest()})
            year['files'] += extra
            added += len(extra)
        open(path, 'w', encoding='utf-8').write(json.dumps(data, ensure_ascii=False, indent=1) + '\n')
        print('%s: %d translations listed' % (manifest, added))


if __name__ == '__main__':
    main()
