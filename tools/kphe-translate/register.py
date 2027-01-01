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
         'DE': 'German', 'RU': 'Russian', 'JA': 'Japanese', 'ZH': 'Chinese', 'HI': 'Hindi', 'BN': 'Bengali', 'AR': 'Arabic', 'TH': 'Thai', 'KO': 'Korean'}


SOURCE = {'KO': 'Korean', 'EN': 'English', 'RU': 'Russian', 'ZH': 'Chinese', 'ID': 'Indonesian', 'HU': 'Hungarian', 'JA': 'Japanese',
          'IT': 'Italian', 'DE': 'German', 'FR': 'French', 'PL': 'Polish', 'ES': 'Spanish', 'PT': 'Portuguese', 'RO': 'Romanian', 'ET': 'Estonian',
          'AZ': 'Azerbaijani', 'VI': 'Vietnamese'}

# translations the organisers published themselves: linked where they are, and HaslaLab's own is not listed for them
# (eupho.ee/eupho2020_translations/, eupho.ee/eupho-2025-translations/; the 2020 Chinese is Traditional Chinese)
EUPHO = 'https://eupho.ee/wp-content/uploads/'
OFFICIAL = {
    ('eupho', 2020): {'ES': EUPHO + '2020/07/EuPhO2020_Theory__Spanish.pdf', 'PT': EUPHO + '2020/07/EuPhO2020_Theory__Portugese.pdf',
                      'ID': EUPHO + '2020/07/EuPhO2020_Theory__Indonesian.pdf', 'FR': EUPHO + '2020/07/EuPhO2020_Theory__French.pdf',
                      'DE': EUPHO + '2020/07/EuPhO2020_Theory__German.pdf', 'RU': EUPHO + '2020/07/EuPhO2020_Theory__Russian.pdf',
                      'JA': EUPHO + '2020/08/EuPhO_2020_Theory_Japanese_final.pdf', 'ZH': EUPHO + '2020/07/EuPhO2020_Theory__Chinese.pdf',
                      'AR': EUPHO + '2020/07/EuPhO2020_Theory__Arabic.pdf'},
    ('eupho', 2025): {'AR': EUPHO + '2025/06/EuPhO_2025_Theory_for_translation__Arabic_-1.pdf'},
}

# papers whose only original the site holds is listed elsewhere (tools/theory_ko.json), not among the manifest's files:
# (contest, year) -> [(part, original file)]
ORIGINALS = {('opho', 2022): [('T', 'OPhO_2022_T_KO.pdf')]}


def main(contests=None):
    """kphe (default: kphe.json + kphc.json, Korean originals) or other contests by name (python3 register.py usapho fma):
    their originals are the manifest's own papers, the translations pdfx/<contest>/<name>_<LANG>.pdf."""
    jobs = [(m, 'pdfx/kphe/', 'KO') for m in ('kphe.json', 'kphc.json')] if not contests else [(c + '.json', 'pdfx/%s/' % c, None) for c in contests]
    for manifest, folder, only in jobs:
        path = os.path.join(ROOT, 'tools', 'theory', manifest)
        data = json.load(open(path, encoding='utf-8'))
        added = 0
        korean = json.load(open(os.path.join(ROOT, 'tools', 'theory_ko.json'), encoding='utf-8')).get(manifest[:-5], {})
        for year in data['years']:
            year['files'] = [f for f in year['files'] if not f.get('beside_original')]
            extra = []
            # a language the year already has as a paper of its own (an original or an official version) gets no
            # HaslaLab translation for that part: the paper itself is listed instead
            own = {(f.get('part'), m.group(1)) for f in year['files'] if f.get('kind') == 'paper'
                   for m in [re.search(r'_([A-Z]{2})\.pdf$', f['file'])] if m}
            elsewhere = [{'file': name, 'part': part, 'kind': 'paper'} for part, name in ORIGINALS.get((manifest[:-5], year['y']), [])]
            for f in year['files'] + elsewhere:
                m = re.search(r'_([A-Z]{2})\.pdf$', f['file'])
                if f.get('kind') != 'paper' or not m or (only and m.group(1) != only):
                    continue
                source = m.group(1)
                official = OFFICIAL.get((manifest[:-5], year['y']), {})
                for language in NAMES:
                    if language == source or (f['part'], language) in own:
                        continue
                    # the Korean edition tools/theory_ko.json lists for the part stays the only one
                    if language == 'KO' and (korean.get(str(year['y']), {}).get(f['part']) or {}).get('paper'):
                        continue
                    name = f['file'][:-len('_XX.pdf')] + '_' + language + '.pdf'
                    if language in official:
                        extra.append({'file': name, 'part': f['part'], 'kind': 'paper', 'lang': language, 'url': official[language],
                                      'direct': True, 'source_type': 'official_translation', 'beside_original': True,
                                      'note': 'Official %s translation published by the organisers.' % NAMES[language]})
                        continue
                    local = folder + name
                    full = os.path.join(ROOT, local)
                    if not os.path.exists(full):
                        continue
                    blob = open(full, 'rb').read()
                    extra.append({
                        'file': name, 'part': f['part'], 'kind': 'paper', 'lang': language, 'local': local,
                        'source_type': 'unofficial_translation', 'beside_original': True,
                        'translated_from': f['file'],
                        'note': 'Unofficial %s translation by HaslaLab, typeset from the checked transcription; '
                                'the %s original is authoritative.' % (NAMES[language], SOURCE.get(source, source)),
                        'pages': len(pymupdf.open(full)), 'bytes': len(blob),
                        'sha256': hashlib.sha256(blob).hexdigest()})
            year['files'] += extra
            added += len(extra)
        open(path, 'w', encoding='utf-8').write(json.dumps(data, ensure_ascii=False, indent=1) + '\n')
        print('%s: %d translations listed' % (manifest, added))


if __name__ == '__main__':
    import sys
    main(sys.argv[1:] or None)
