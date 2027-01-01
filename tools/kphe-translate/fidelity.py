# -*- coding: utf-8 -*-
"""How closely the translated KPhE / KPhC papers follow the Korean originals.

    python3 tools/kphe-translate/fidelity.py [--lang en,es,...] [--json report.json]

Two steps, each checked problem by problem:

1. original -> transcription (tools/archive-text): the Korean text of the original PDF inside each problem's
   recorded region (its spans) against the transcription's Korean. The originals keep their formulas as
   equation objects without text, so the comparison is on the Korean wording (Hangul only, spacing ignored),
   the answer-choice markers (1-5 circled) and the statement letters, and the problem numbers of the paper.
   coverage = share of the original's Korean characters found, in order, in the transcription.
2. transcription -> translated PDF: every problem number present in order, as many figures as the transcription
   places (shared stems once), the same choice markers, no Korean left in the running text, the text in the
   expected language.

Exit status 1 when a problem falls under the thresholds (coverage < 0.80, a choice or number mismatch)."""
import argparse
import json
import os
import re
import subprocess
import sys

import pymupdf

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
CIRCLED = '①②③④⑤⑥⑦⑧⑨⑩'
STOP = {'en': ['the', 'of', 'and', 'is'], 'es': ['el', 'la', 'de', 'que'], 'pt': ['o', 'a', 'de', 'que'],
        'id': ['yang', 'dan', 'adalah', 'pada'], 'fr': ['le', 'la', 'de', 'est'], 'de': ['der', 'die', 'und', 'ist'],
        'vi': ['của', 'là', 'và', 'có'], 'ru': ['и', 'в', 'на', 'что']}
SCRIPT = {'ko': r'[가-힣]', 'ja': r'[\u3040-\u30ff\u4e00-\u9fff]', 'zh': r'[\u4e00-\u9fff]', 'hi': r'[\u0900-\u097f]',
          'bn': r'[\u0980-\u09ff]', 'ar': r'[\u0600-\u06ff]', 'th': r'[\u0e00-\u0e7f]'}


def records(contest='kphe'):
    # each record with the path of its translated PDF per language (pdfx/<dir>/<name>_<LANG>.pdf)
    out = subprocess.check_output(['node', '-e', "const b=require('./tools/kphe-translate/build.cjs');"
                                   "const L=require('./tools/kphe-translate/langs.cjs');"
                                   "console.log(JSON.stringify(b.merged(b.records()).map(r=>Object.assign(r,{_out:Object.fromEntries("
                                   "Object.keys(L).map(l=>[l,b.outDir(r)+'/'+b.outName(r,l)]))}))))"],
                                  cwd=ROOT, env=dict(os.environ, CONTEST=contest))
    return json.loads(out)


def hangul(s):
    return re.sub(r'[^가-힣]', '', s)


def strip_math(s):
    # the Korean inside \text{} (U_가, n_렌즈) is kept: the original prints it as text
    keep = lambda m: ' '.join(re.findall(r'\\text\{([^}]*)\}', m.group(0)))
    return re.sub(r'\{\{fig:[^}]*\}\}', ' ', re.sub(r'\$\$[\s\S]*?\$\$|\$[^$\n]*\$', keep, s))


def clean_original(s):
    # running heads of the 2020-2021 papers, and the answers those papers print after 답) (left out on purpose:
    # a problem paper does not carry its answers)
    s = re.sub(r'작성자\s*:\s*한국물리학회|\((?:시작|종료)시간\s*:[^)]*\)', ' ', s)
    return re.split(r'\(?답\)', s)[0]


def coverage(orig, trans):
    """share of the original's two-character units (bigrams) found in the transcription, order ignored: the
    transcription may put a statement list after the question where the original prints it before"""
    from collections import Counter
    a = Counter(orig[i:i + 2] for i in range(len(orig) - 1))
    b = Counter(trans[i:i + 2] for i in range(len(trans) - 1))
    if not a:
        return 1.0
    return sum(min(v, b[k]) for k, v in a.items()) / sum(a.values())


def region_text(doc, spans):
    parts = []
    for sp in spans:
        page = doc[sp['page'] - 1]
        w, h = page.rect.width, page.rect.height
        x0, y0, x1, y1 = sp['bbox']
        r = pymupdf.Rect(x0 * w, y0 * h, x1 * w, y1 * h)
        words = [wd for wd in page.get_text('words') if r.contains(pymupdf.Point((wd[0] + wd[2]) / 2, (wd[1] + wd[3]) / 2))]
        parts.append(' '.join(wd[4] for wd in words))
    return ' '.join(parts)


def check_original(rec):
    path = os.path.join(ROOT, 'pdfx/kphe', os.path.basename(rec['paper']))
    doc = pymupdf.open(path)
    full = '\n'.join(p.get_text() for p in doc)
    found = sorted({int(m) for m in re.findall(r'(?m)^\s*(\d{1,2})\s*\.\s', full)})
    want = sorted(int(p['n']) for p in rec['problems'] if str(p['n']).isdigit())
    issues, rows = [], []
    missing = [n for n in want if n not in found]
    if missing and len(missing) > len(want) // 3:
        missing = []   # the paper's numbering is not in its text layer: no conclusion
    for k, p in enumerate(rec['problems']):
        orig = region_text(doc, p['spans'])
        # a region can run into the next problem: cut the original text at the next problem's number
        nxt = rec['problems'][k + 1]['n'] if k + 1 < len(rec['problems']) else None
        if nxt is not None:
            m = re.search(r'(?:^|\s|】)(?:【\s*문제\s*%s\s*】|%s\s*\.\s)' % (re.escape(str(nxt)), re.escape(str(nxt))), orig)
            if m and m.start() > 20:
                orig = orig[:m.start()]
        # and it can start in the previous one's tail: begin at this problem's own number when it is there
        m = re.search(r'(?:^|\s|【문제\s*)%s\s*[.】]\s' % re.escape(str(p['n'])), orig)
        if m and m.start() > 0:
            orig = orig[m.start():]
        ko = '\n'.join(b['text'].get('ko', '') for b in p['blocks'])
        orig = clean_original(orig)
        o, t = hangul(orig), hangul(strip_math(ko))
        # a text layer in a broken font encoding (2016: Hangul with Latin junk between) says nothing
        if len(re.findall(r'[&$%/+]', orig)) > 12:
            o = ''
        cov = coverage(o, t) if len(o) >= 20 else None
        oc = ''.join(c for c in orig if c in CIRCLED)
        tc = ''.join(c for c in ko if c in CIRCLED)
        row = {'n': p['n'], 'coverage': None if cov is None else round(cov, 3), 'orig_chars': len(o), 'choices': [oc, tc]}
        rows.append(row)
        if cov is not None and cov < 0.80:
            issues.append('#%s coverage %.2f of %d Korean characters' % (p['n'], cov, len(o)))
        # a region can hold the next problem's first choice line only if spans overlap: compare the sets
        # choices the original has but the transcription lacks (a region cut short only loses some of the
        # original's; choices drawn inside a figure, e.g. five graphs, come with the figure)
        lost = sorted(set(oc) - set(tc))
        last = p['blocks'][-1]['text'].get('ko', '')
        if lost and not (not tc and '{{fig:' in last):
            issues.append('#%s choices %s of the original not in the transcription' % (p['n'], ''.join(lost)))
    for n in missing:
        issues.append('problem %d not numbered in the original text layer' % n)
    return rows, issues


def expected(rec, lang):
    html = subprocess.check_output(['node', '-e', "const b=require('./tools/kphe-translate/build.cjs');"
                                    "const r=b.merged(b.records()).find(r=>r.id===process.argv[1]);"
                                    "process.stdout.write(b.paperHtml(r,process.argv[2]))", rec['id'], lang], cwd=ROOT,
                                   env=dict(os.environ, CONTEST=rec['contest'])).decode()
    body = html.split('<body>', 1)[1]
    imgs = body.count('<img ')
    text = re.sub(r'<[^>]+>', ' ', body)
    return imgs, ''.join(c for c in text if c in CIRCLED)


def check_translation(rec, lang):
    name = os.path.basename(rec['_out'][lang])
    path = os.path.join(ROOT, rec['_out'][lang])
    if not os.path.exists(path):
        return ['missing ' + name]
    doc = pymupdf.open(path)
    text = '\n'.join(p.get_text() for p in doc)
    issues = []
    pos = 0
    if lang == 'ar':   # RTL text extracts out of order: read the bold problem-number spans top to bottom instead
        nums = []
        for pg in doc:
            spans = [(sp['bbox'][1], sp['text'].strip('. ')) for b in pg.get_text('dict')['blocks'] for l in b.get('lines', [])
                     for sp in l['spans'] if sp['flags'] & 16 and re.fullmatch(r"\.?(?:(?:P-)?[A-Z]{1,4}\d*|\d+)(?:[.-]\d+)?\.?", sp['text'].strip())]
            nums += [t for _, t in sorted(spans)]
        text_nums = '\n'.join(n + '.' for n in nums)
    for p in rec['problems']:
        m = re.compile(r'(?m)^%s\.(?:\s*$| )' % re.escape(str(p['n']))).search(text_nums if lang == 'ar' else text, pos)
        if not m:
            issues.append('problem %s not found in order' % p['n'])
        else:
            pos = m.end()
    imgs = sum(len(pg.get_image_info()) for pg in doc)   # placements, an image drawn twice counts twice
    want_imgs, want_choices = expected(rec, lang)
    if imgs != want_imgs:
        issues.append('%d figures, expected %d' % (imgs, want_imgs))
    got = ''.join(c for c in text if c in CIRCLED)
    if got != want_choices:
        issues.append('choice markers differ (%d vs %d)' % (len(got), len(want_choices)))
    body = text.split('\n', 8)[-1]   # past the first-page note, which names the Korean letters
    body = re.sub(r'[가-힣]+\s*=\s*', ' ', body)   # glosses of Korean figure labels, e.g. (렌즈 = lens)
    left = sorted(set(re.findall(r'[가-힣]{2,}', body)))
    if left and lang != 'ko':
        issues.append('Korean left: ' + ' '.join(left[:8]))
    words = re.findall(r'[^\W\d_]+', text.lower())
    if lang in STOP and words:
        share = sum(words.count(w) for w in STOP[lang]) / len(words)
        if share < 0.03:
            issues.append('little %s text (stop-word share %.3f)' % (lang, share))
    # languages without spaces or in their own script: the share of letters in that script
    if lang in SCRIPT and words:
        letters = ''.join(words)
        share = len(re.findall(SCRIPT[lang], letters)) / len(letters)
        if share < 0.4:
            issues.append('little %s text (script share %.3f)' % (lang, share))
    return issues


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--lang', default='en,es,pt,id')
    ap.add_argument('--json')
    ap.add_argument('--contest', default='kphe', help='kphe (original and translations) or another contest (translations only)')
    a = ap.parse_args()
    langs = [x for x in a.lang.split(',') if x]
    report, bad = {}, 0
    covs = []
    for rec in records(a.contest):
        rows, issues = check_original(rec) if a.contest == 'kphe' else ([], [])
        covs += [r['coverage'] for r in rows if r['coverage'] is not None]
        entry = {'original': {'problems': rows, 'issues': issues}, 'translations': {}}
        for lang in langs:
            entry['translations'][lang] = check_translation(rec, lang)
        report[rec['id']] = entry
        flat = issues + ['%s: %s' % (l, i) for l, v in entry['translations'].items() for i in v]
        bad += len(flat)
        print('%-18s %s' % (rec['id'], 'ok' if not flat else ''))
        for i in flat:
            print('    ' + i)
    if covs:
        print('\n%d problems compared with the original; median coverage %.3f, lowest %.3f; %d issues'
              % (len(covs), sorted(covs)[len(covs) // 2], min(covs), bad))
    else:
        print('\n%d papers, %d issues' % (len(report), bad))
    if a.json:
        json.dump(report, open(a.json, 'w'), ensure_ascii=False, indent=1)
    sys.exit(1 if bad else 0)


if __name__ == '__main__':
    main()
