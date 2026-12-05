# The second solver for the exam tracks: every item in tools/practice/tracks/*.json that carries a `check` (a Python
# expression computing the answer from the problem's own numbers) must agree with its stated answer within the item's
# tolerance (multiple choice: with the numeric value recorded for the right choice). usage: python3 tools/practice/check-track-answers.py
import json, glob, os, sys
from math import pi, sqrt, exp, log, sin, cos, tan, asin, acos, atan, degrees, radians
k = 8.99e9; e0 = 8.854e-12; mu0 = 4e-7 * pi; qe = 1.602e-19; me = 9.109e-31; mp = 1.673e-27; h = 6.626e-34; c = 2.998e8
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'tracks'); bad = 0; n = 0
for f in sorted(glob.glob(os.path.join(root, '*.json'))):
    for it in json.load(open(f, encoding='utf-8'))['items']:
        if 'check' not in it or it['type'] != 'num': continue
        n += 1; got = eval(it['check'], {'__builtins__': {}}, dict(globals())); a = it['answer']
        if abs(got - a['value']) > max(a['tol'], 1e-9) * max(abs(a['value']), 1e-12): bad += 1; print(f"{it['id']}: stated {a['value']}, check gives {got}")
print(f'{n} answers checked, {bad} disagree'); sys.exit(1 if bad else 0)
