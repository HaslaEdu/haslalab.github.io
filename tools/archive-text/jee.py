#!/usr/bin/env python3
"""JEE Main and JEE Advanced past papers (physics only) for the archive-text pipeline.

    python3 -I tools/archive-text/jee.py inventory           check every official paper and key URL, write jee-sources.json
    python3 -I tools/archive-text/jee.py batches --work WORK  download papers and keys into WORK, write batches/jee-NNN.jsonl

Sources are the official ones only: NTA (nta.ac.in, and jeemain.nta.nic.in's upload store cdnbbsr.s3waas.gov.in) for
JEE Main, jeeadv.ac.in for JEE Advanced. The papers come from the site's catalogue (tools/theory/jeem.json, jeea.json);
reprints on other sites are listed as excluded and never used.

One batch line = one paper or shift, physics section only (`section: "physics"`, `whole: true`: the PDF holds the whole
exam). The line carries what can be read off the PDF's text layer without any model or OCR:

  section_pages  [first, last] page of the physics section (null when the PDF has no text layer: find it by eye)
  numbers        the printed physics question numbers, in order (null when not parsed)
  expected_problems  len(numbers)
  questions      NTA papers: {n: {qid, type, option_ids}} (option_ids in printed order 1-4)
  answers        {n: answer} from the official answer key: {"kind": "choice", "accepted": [["2"]]} (printed option
                 labels; several lists = alternatives the key accepts), {"kind": "numeric", "accepted": [{"value": 25}]
                 or [{"min": 21, "max": 25}]}, or {"kind": "dropped"}; "key" holds the key's own text. Missing when no
                 official key is reachable.
  answer_key     the key's URL (for JEE Advanced 2025-2026 the key is printed in the paper itself)

Batches: about 8 papers each, in this order: papers with an official key first (JEE Advanced, then JEE Main, newest
first), then the rest. Nothing is downloaded into the checkout.
"""
import argparse, hashlib, json, re, subprocess, sys, urllib.request, shutil, datetime
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parents[2]
HERE = ROOT / 'tools/archive-text'
SOURCES = HERE / 'jee-sources.json'
OFFICIAL = {'jeem': {'nta.ac.in', 'cdnbbsr.s3waas.gov.in', 'jeemain.nta.nic.in', 'jeemain.nta.ac.in'}, 'jeea': {'jeeadv.ac.in'}}
NAMES = {'jeem': 'JEE Main', 'jeea': 'JEE Advanced'}
SIZE = 8


def sha256(path):
    h = hashlib.sha256()
    with open(path, 'rb') as f:
        for chunk in iter(lambda: f.read(1 << 20), b''):
            h.update(chunk)
    return h.hexdigest()


def fetch(url, target):
    if target.exists() and target.stat().st_size > 0:
        return target
    target.parent.mkdir(parents=True, exist_ok=True)
    tmp = target.with_suffix('.part')
    req = urllib.request.Request(url, headers={'User-Agent': 'archive-text-jee/1'})
    with urllib.request.urlopen(req, timeout=180) as r, open(tmp, 'wb') as f:
        shutil.copyfileobj(r, f)
    with open(tmp, 'rb') as f:
        if f.read(5) != b'%PDF-':
            tmp.unlink()
            raise RuntimeError(f'not a PDF: {url}')
    tmp.rename(target)
    return target


def reachable(url, tries=3):
    for _ in range(tries):
        req = urllib.request.Request(url, headers={'User-Agent': 'archive-text-jee/1', 'Range': 'bytes=0-4'})
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                if r.read(5) == b'%PDF-':
                    return True
        except Exception:
            pass
    return False


def pages_text(pdf):
    n = int(re.search(r'Pages:\s+(\d+)', subprocess.run(['pdfinfo', str(pdf)], capture_output=True, text=True).stdout).group(1))
    out = []
    for p in range(1, n + 1):
        t = subprocess.run(['pdftotext', '-layout', '-f', str(p), '-l', str(p), str(pdf), '-'], capture_output=True).stdout.decode('utf-8', 'replace')
        out.append(t)
    return out


# ---------- inventory ----------

def inventory():
    rows, excluded = [], []
    for contest in ('jeem', 'jeea'):
        cat = json.loads((ROOT / f'tools/theory/{contest}.json').read_text(encoding='utf-8'))
        for y in cat['years']:
            parts = {}
            for f in y['files']:
                parts.setdefault(f['part'], []).append(f)
            for part, files in sorted(parts.items(), key=lambda kv: int(kv[0][1:])):
                papers = [f for f in files if f['kind'] == 'paper']
                title = next((f.get('title', {}).get('en') for f in papers if f.get('title')), '') or ''
                en = [f for f in papers if f.get('lang', 'EN').upper() == 'EN']
                official = [f for f in en if urlparse(f['url']).netloc in OFFICIAL[contest]]
                keys = [f for f in files if f['kind'] == 'key' and urlparse(f['url']).netloc in OFFICIAL[contest]]
                base = {'id': f"{contest}-{y['y']}-{part}", 'contest': contest, 'year': y['y'], 'code': part, 'title': title}
                if not official:
                    have = sorted({f"{urlparse(f['url']).netloc} {f.get('lang', '?')}" for f in papers})
                    excluded.append({**base, 'reason': 'no official English paper' + (' (catalogue has: ' + '; '.join(have) + ')' if have else '')})
                    continue
                rows.append({**base, 'paper': official[0]['url'], **({'key': keys[0]['url']} if keys else {})})
    urls = sorted({r['paper'] for r in rows} | {r['key'] for r in rows if 'key' in r})
    from concurrent.futures import ThreadPoolExecutor
    with ThreadPoolExecutor(8) as pool:
        ok = dict(zip(urls, pool.map(reachable, urls)))
    for r in rows:
        r['reachable'] = ok[r['paper']]
        if 'key' in r and not ok[r['key']]:
            r['key_reachable'] = False
    data = {'checked': datetime.date.today().isoformat(),
            'note': 'Official JEE papers (NTA for JEE Main, jeeadv.ac.in for JEE Advanced), English, one row per shift or paper. '
                    'jee.py inventory writes this file; jee.py batches turns reachable rows into batches/jee-NNN.jsonl.',
            'papers': rows, 'excluded': excluded}
    SOURCES.write_text(json.dumps(data, indent=1, ensure_ascii=False) + '\n', encoding='utf-8')
    n_ok = sum(r['reachable'] for r in rows)
    print(json.dumps({'official_papers': len(rows), 'reachable': n_ok, 'with_key': sum('key' in r for r in rows), 'excluded': len(excluded)}))


# ---------- parsing ----------

SUBJECT = re.compile(r'\b(PHYSICS|Physics|CHEMISTRY|Chemistry|MATHEMATICS|Mathematics)\b')


def nta_questions(texts):
    """NTA computer-based papers: 'Question Number : 26 Question Id : 603421926 Question Type : MCQ', each question
    printed twice (English, Hindi). Returns physics questions {n: {qid, type, option_ids, pages}} in printed order."""
    subject, qs, cur = None, {}, None
    for page, t in enumerate(texts, 1):
        for line in t.splitlines():
            m = re.match(r'\s*(Physics|Chemistry|Mathematics)\b.*Section', line, re.I)
            if m:
                subject = m.group(1).lower()
                cur = None
                continue
            m = re.search(r'Question Number\s*:\s*(\d+)\s+Question Id\s*:\s*(\d+)\s+Question Type\s*:\s*(\w+)', line)
            if m:
                n, qid, typ = m.groups()
                cur = None
                if subject == 'physics':
                    q = qs.setdefault(n, {'qid': qid, 'type': typ, 'option_ids': [], 'pages': []})
                    if page not in q['pages']:
                        q['pages'].append(page)
                    cur = q if not q['option_ids'] else None  # options of the first (English) printing
                continue
            if cur is not None:
                m = re.match(r'\s*(\d{8,})\.\s*$', line)
                if m and len(cur['option_ids']) < 4:
                    cur['option_ids'].append(m.group(1))
    return qs


def nta_key(texts):
    """NTA final answer key: one block per exam date and shift, each Question ID → correct option ID(s) or numeric
    answer ('Drop' / 'Bonus' kept as text). Rows hold three (Question ID, answer) pairs, one per subject column."""
    blocks, cur, head = [], None, None
    tok = re.compile(r'^(?:\d+(?:\.\d+)?(?:,\d+(?:\.\d+)?)*|Drop\w*|Bonus\w*|DROP\w*|BONUS\w*)$')
    for t in texts:
        for line in t.splitlines():
            m = re.search(r'Exam Date\s*:\s*([\d.]+).*?Shift\s*:\s*(\w+)', line)
            if m:
                if head != m.groups():
                    head, cur = m.groups(), {}
                    blocks.append(cur)
                continue
            parts = re.sub(r'\s*,\s*', ',', line).split()
            if cur is None or not parts or len(parts) % 2 or not all(tok.match(x) for x in parts):
                continue
            for qid, val in zip(parts[::2], parts[1::2]):
                if re.fullmatch(r'\d{6,12}', qid):
                    cur.setdefault(qid, val)
    return blocks


def key_for(blocks, qids):
    """The key block (exam date and shift) that answers these questions."""
    best = max(blocks, key=lambda b: sum(q in b for q in qids), default={})
    return best if sum(q in best for q in qids) * 2 > len(qids) else {}


def nta_answer(q, raw):
    if raw is None:
        return None
    if re.match(r'(drop|bonus)', raw, re.I):
        return {'kind': 'dropped', 'key': raw}
    vals = [v.strip() for v in raw.split(',') if v.strip()]
    if q['option_ids'] and all(v in q['option_ids'] for v in vals):
        return {'kind': 'choice', 'key': raw, 'accepted': [[str(q['option_ids'].index(v) + 1)] for v in vals]}
    if all(re.fullmatch(r'-?\d+(?:\.\d+)?', v) and len(v) < 8 for v in vals):
        return {'kind': 'numeric', 'key': raw, 'accepted': [{'value': float(v) if '.' in v else int(v)} for v in vals]}
    return {'kind': 'unparsed', 'key': raw}


def adv_answer(text):
    """'A', 'B, D', 'ACD', 'BD or D', '2', '[21 to 25]', '0.5 OR 0.75', '[75 to 79] OR [94 to 95]'."""
    raw = ' '.join(text.split())
    plain = re.sub(r'\s*\band\b\s*', ', ', raw.replace('(', '').replace(')', ''))  # 2014: "(A), (B) and (C)"
    alts = [a.strip() for a in re.split(r'\s+(?:OR|or)\s+', plain)]
    if all(re.fullmatch(r'\(?[A-D](?:\s*,?\s*[A-D])*\)?', a) for a in alts):
        return {'kind': 'choice', 'key': raw, 'accepted': [sorted(set(re.findall(r'[A-D]', a))) for a in alts]}
    acc = []
    for a in alts:
        m = re.fullmatch(r'\[?\s*(-?\d+(?:\.\d+)?)\s*(?:to|-|–)\s*(-?\d+(?:\.\d+)?)\s*\]?', a)
        if m:
            lo, hi = (float(x) if '.' in x else int(x) for x in m.groups())
            acc.append({'min': lo, 'max': hi})
            continue
        m = re.fullmatch(r'\[?\s*(-?\d+(?:\.\d+)?)\s*\]?', a)
        if m:
            x = m.group(1)
            acc.append({'value': float(x) if '.' in x else int(x)})
            continue
        return {'kind': 'unparsed', 'key': raw}
    return {'kind': 'numeric', 'key': raw, 'accepted': acc}


VOCAB = {
    'physics': r'\b(?:velocity|mass|charge|field|current|resistance|wavelength|frequency|lens|spring|friction|potential|capacitor|photon|gas|temperature|momentum|oscillat\w*|magnetic|electric|light|energy)\b',
    'chemistry': r'\b(?:reaction|compound|mol|acid|base|solution|organic|bond|oxidation|ion|metal|complex|hydrogen|carbon|product|equilibrium|salt|isomer\w*)\b',
    'mathematics': r'\b(?:function|matrix|integral|equation of|real number|let|probability|polynomial|circle|ellipse|parabola|sequence|determinant|derivative|vector)\b'}


def adv_questions(texts):
    """JEE Advanced papers with a text layer: the physics pages and question numbers, and, when the paper prints them,
    the answers. The subject is named in the page header (2019-2025) or, where it is not (2026: the subject title is a
    picture), the subjects are the runs of question numbers restarting at Q.1, told apart by their vocabulary."""
    runs, subject_named, named = [], False, None
    # Questions are "Q.1" (2015 on) or "1." (2014's "Questions with Answers"), the latter only when there is no "Q.".
    qnum = r'\s*Q\.?\s*(\d+)\b' if any(re.search(r'(?m)^\s*Q\.\s*1\b', t) for t in texts) else r'\s*(\d{1,2})\.\s+\S'
    for page, t in enumerate(texts, 1):
        head = '\n'.join(t.splitlines()[:6])
        m = SUBJECT.search(head)
        named = m.group(1).lower() if m else named  # a subject title starts a section; later pages keep it
        subject_named |= bool(m)
        for line in t.splitlines():
            part = re.search(r'PART\s*[–-]?\s*\d\s*:?\s*(PHYSICS|CHEMISTRY|MATHEMATICS)\b', line)
            if part:
                named, subject_named = part.group(1).lower(), True
            q = re.match(qnum, line)
            if q:
                n = q.group(1)
                if not runs or (named and runs[-1]['named'] != named) or (n == '1' and '1' in runs[-1]['numbers']):
                    runs.append({'named': named, 'numbers': [], 'pages': [], 'answers': {}, 'text': '', 'last': None})
                r = runs[-1]
                if n not in r['numbers']:
                    r['numbers'].append(n)
                if page not in r['pages']:
                    r['pages'].append(page)
                r['last'] = n
            if not runs:
                continue
            r = runs[-1]
            r['text'] += line + '\n'
            a = re.match(r'\s*Answer(?:\s*Q(\d+))?\s*(?::\s*|(?=\())(.+?)\s*$', line)
            if a:
                n = a.group(1) or r['last']
                if n and n not in r['answers']:
                    r['answers'][n] = adv_answer(a.group(2))
            elif re.match(r'\s*(MARKS TO ALL|BONUS|DROPPED)\b', line, re.I) and r['last'] and r['last'] not in r['answers']:
                r['answers'][r['last']] = {'kind': 'dropped', 'key': ' '.join(line.split())}
    if subject_named:
        phys = [r for r in runs if r['named'] == 'physics']
    else:
        score = lambda r, k: len(re.findall(VOCAB[k], r['text'], re.I))
        phys = [r for r in runs if max(VOCAB, key=lambda k: score(r, k)) == 'physics']
    if len(phys) != 1 or len(phys[0]['numbers']) < 10:
        return None, None, {}
    r = phys[0]
    return r['numbers'], (min(r['pages']), max(r['pages'])), r['answers']


def batch_line(row, work):
    pdf = fetch(row['paper'], Path(work) / row['id'] / 'paper.pdf')
    texts = pages_text(pdf)
    has_text = sum(len(''.join(t.split())) > 200 for t in texts) > len(texts) // 2
    line = {'id': row['id'], 'contest': row['contest'], 'contest_name': NAMES[row['contest']], 'year': row['year'], 'code': row['code'],
            'title': row['title'], 'round': round_of(row), 'paper': row['paper'], 'paper_language': 'en', 'original_language': 'en',
            'need': ['en', 'ko'], 'whole': True, 'section': 'physics', 'level': 'high_school', 'field': None,
            'paper_sha256': sha256(pdf), 'pages': len(texts)}
    numbers, span, answers, questions, key_url = None, None, {}, None, None
    if row['contest'] == 'jeem' and any('Question Id' in t for t in texts):
        qs = nta_questions(texts)
        if qs:
            numbers = list(qs)
            ps = [p for q in qs.values() for p in q['pages']]
            span = (min(ps), min(max(ps) + 1, len(texts)))  # the last question's text can run onto the next page
            questions = {n: {'qid': q['qid'], 'type': q['type'], 'option_ids': q['option_ids']} for n, q in qs.items()}
            if row.get('key') and row.get('key_reachable', True):
                blocks = nta_key(pages_text(fetch(row['key'], Path(work) / '_keys' / (hashlib.sha1(row['key'].encode()).hexdigest() + '.pdf'))))
                key = key_for(blocks, [q['qid'] for q in qs.values()])
                answers = {n: a for n, q in qs.items() if (a := nta_answer(q, key.get(q['qid'])))}
                key_url = row['key']
    elif row['contest'] == 'jeea' and has_text:
        numbers, span, answers = adv_questions(texts)
        key_url = row['paper'] if answers else None
        if row.get('key') and row.get('key_reachable', True):  # a separate key: the paper again, with the answers
            k_numbers, _, k_answers = adv_questions(pages_text(fetch(row['key'], Path(work) / '_keys' / (hashlib.sha1(row['key'].encode()).hexdigest() + '.pdf'))))
            if k_numbers == numbers and k_answers:
                answers, key_url = k_answers, row['key']
    note = None
    if numbers and [int(n) for n in numbers] != list(range(int(numbers[0]), int(numbers[0]) + len(numbers))):
        note = f"The text layer gave physics question numbers {','.join(numbers)} (not consecutive): check the section's pages and numbers on the page images."
        numbers, answers = None, {}
    line['section_pages'] = list(span) if span else None
    line['numbers'] = numbers or None
    if numbers:
        line['expected_problems'] = len(numbers)
    if questions:
        line['questions'] = questions
    if answers:
        line['answers'] = answers
        line['answer_key'] = key_url
    if note:
        line['parse_note'] = note
    elif not has_text:
        line['parse_note'] = 'The PDF has no usable text layer: find the physics section and question numbers on the page images.'
    elif not numbers:
        line['parse_note'] = 'Physics questions were not found in the text layer: find them on the page images.'
    return line


def round_of(row):
    t = row['title'] or row['code']
    return re.split(r'\s+·\s+(?:Physics|with)', t)[0]


def batches(work):
    data = json.loads(SOURCES.read_text(encoding='utf-8'))
    rows = [r for r in data['papers'] if r['reachable']]
    lines, failed = [], []

    def one(r):
        try:
            return batch_line(r, work), None
        except Exception as e:  # keep going; report at the end
            return None, {'id': r['id'], 'error': str(e)}
    from concurrent.futures import ThreadPoolExecutor
    with ThreadPoolExecutor(6) as pool:
        for r, (line, err) in zip(rows, pool.map(one, rows)):
            (lines.append(line) if line else failed.append(err))
            print(json.dumps({'id': r['id'], 'ok': not err}), flush=True)
    keyed = lambda x: 0 if x.get('answers') else 1
    order = lambda x: (keyed(x), 0 if x['contest'] == 'jeea' else 1, -x['year'], int(x['code'][1:]))
    lines.sort(key=order)
    for f in HERE.glob('batches/jee-*.jsonl'):
        f.unlink()
    out = [lines[i:i + SIZE] for i in range(0, len(lines), SIZE)]
    for i, b in enumerate(out, 1):
        (HERE / f'batches/jee-{i:03d}.jsonl').write_text(''.join(json.dumps(x, ensure_ascii=False) + '\n' for x in b), encoding='utf-8')
    print(json.dumps({'batches': len(out), 'papers': len(lines), 'with_answers': sum(1 for x in lines if x.get('answers')),
                      'questions_parsed': sum(x.get('expected_problems', 0) for x in lines), 'failed': failed}))


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('command', choices=['inventory', 'batches'])
    ap.add_argument('--work', help='download directory outside the Git checkout')
    a = ap.parse_args()
    if a.command == 'inventory':
        inventory()
    else:
        if not a.work or Path(a.work).resolve().is_relative_to(ROOT):
            sys.exit('--work must be outside the Git checkout (source PDFs are never committed)')
        batches(a.work)


if __name__ == '__main__':
    main()
