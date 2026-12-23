#!/usr/bin/env python3
"""Official JEE answer keys into papers already transcribed, without moving any paper to another batch.

    python3 -I tools/archive-text/jee-answers.py --work WORK

jee.py batches would rebuild every jee-NNN batch (and re-sort them), which no longer matches the results already written.
This reads each paper of jee-sources.json that has a reachable key, works out its answers the same way jee.py does
(the paper's question ids and option ids, the key's text layer), and then, where the paper's batch line and its result
are already in the checkout:

  batches/jee-NNN.jsonl   the line gains questions, answers and answer_key (as jee.py batches would have written them)
  results/jee-NNN.jsonl   each problem gains answer = the key's answer for its printed number (check.mjs wants the same)

A paper whose PDF is not the one transcribed (paper_sha256 differs) is left alone. Downloads go to WORK only.
"""
import argparse, json, sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import jee  # noqa: E402

HERE = jee.HERE


def load(path):
    return [json.loads(l) for l in path.read_text(encoding='utf-8').splitlines() if l.strip()]


def dump(path, rows):
    path.write_text(''.join(json.dumps(r, ensure_ascii=False) + '\n' for r in rows), encoding='utf-8')


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--work', required=True)
    a = ap.parse_args()
    src = json.loads(jee.SOURCES.read_text(encoding='utf-8'))
    rows = {r['id']: r for r in src['papers'] if r.get('key') and r.get('key_reachable', True) and r['reachable']}
    where = {}
    for f in sorted(HERE.glob('batches/jee-*.jsonl')):
        for i, line in enumerate(load(f)):
            if line['id'] in rows:
                where[line['id']] = (f.name, i)
    todo = [rows[k] for k in where]
    from concurrent.futures import ThreadPoolExecutor

    def one(r):
        try:
            return r['id'], jee.batch_line(r, a.work), None
        except Exception as e:  # keep going; report at the end
            return r['id'], None, str(e)
    with ThreadPoolExecutor(6) as pool:
        made = list(pool.map(one, todo))
    report = {'papers': 0, 'answers': 0, 'skipped': [], 'failed': []}
    files = {}
    for pid, line, err in made:
        if err:
            report['failed'].append({'id': pid, 'error': err})
            continue
        name, i = where[pid]
        b = files.setdefault(('batches', name), load(HERE / 'batches' / name))
        res_path = HERE / 'results' / name
        if not res_path.exists():
            report['skipped'].append({'id': pid, 'why': 'no result file'})
            continue
        res = files.setdefault(('results', name), load(res_path))
        rr = next((x for x in res if x['id'] == pid), None)
        if not line.get('answers'):
            report['skipped'].append({'id': pid, 'why': line.get('parse_note') or 'no answers parsed'})
            continue
        bad = [n for n, x in line['answers'].items() if x.get('kind') not in ('choice', 'numeric', 'dropped')]
        if bad:  # the key's option ids are not this paper's: a wrong key, so none of its answers is trusted
            report['skipped'].append({'id': pid, 'why': f'{len(bad)} of {len(line["answers"])} key answers do not match the paper'})
            continue
        if line['paper_sha256'] != b[i].get('paper_sha256') or not rr or rr.get('paper_sha256') != line['paper_sha256']:
            report['skipped'].append({'id': pid, 'why': 'not the transcribed PDF'})
            continue
        ns = {p['n'] for p in rr.get('problems', [])}
        if not set(line['answers']) <= ns:
            report['skipped'].append({'id': pid, 'why': f"key numbers {sorted(set(line['answers']) - ns)} not in the result"})
            continue
        for k in ('questions', 'answers', 'answer_key'):
            if k in line:
                b[i][k] = line[k]
        for p in rr['problems']:
            if p['n'] in line['answers']:
                p['answer'] = line['answers'][p['n']]
                report['answers'] += 1
        report['papers'] += 1
    for (kind, name), data in files.items():
        dump(HERE / kind / name, data)
    print(json.dumps(report, indent=1))


if __name__ == '__main__':
    main()
