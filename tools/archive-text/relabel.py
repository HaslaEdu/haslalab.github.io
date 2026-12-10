#!/usr/bin/env python3
"""Replace non-English words inside cropped figures with English (or other) text.

    python3 tools/archive-text/relabel.py tools/archive-text/relabel/<set>.json [--only ID/FIG ...] [--preview DIR]

The spec maps "<archive id>/<fig>" to a list of edits on figures/<id>/<fig>.png (pixel coordinates of that PNG):
  {"box": [x0, y0, x1, y1], "text": "Polar\\nhead", "align": "left|center|right", "rot": 0|90|270,
   "size": <px, optional>, "bg": [r,g,b] (optional; default: the colour around the box),
   "color": [r,g,b] (optional; default: the darkest ink in the box), "font": "sans|sans-bold|serif",
   "erase": [[x0,y0,x1,y1], ...] (optional extra areas to clear, e.g. a two-line label),
   "mode": "box|inpaint", "dark": <0-255, inpaint only: pixels darker than this are text>, "halo": <px>}
Each box is filled with its background colour and the text is drawn in it, sized to the box height. With
"mode": "inpaint" only the text pixels (dark, unsaturated) are removed and filled from their surroundings, so a
label lying over a drawing or a grid does not cut it; the new text then gets a thin halo. A box with "text": ""
only erases. Run it after crop.py (a new crop overwrites the edits), then record the new hashes:
    python3 tools/archive-text/crop.py ... is not needed again; relabel.py rewrites sha256/width/height itself.
"""
import argparse, hashlib, json, sys
from collections import Counter
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
BASE = ROOT / 'tools/archive-text'
FONTS = {'sans': '/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf',
         'sans-bold': '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf',
         'serif': '/usr/share/fonts/truetype/liberation/LiberationSerif-Regular.ttf'}


def ring_colour(img, box):
    x0, y0, x1, y1 = box
    px = []
    for d in (2, 3):
        for x in range(max(0, x0 - d), min(img.width, x1 + d)):
            for y in (y0 - d, y1 + d - 1):
                if 0 <= y < img.height:
                    px.append(img.getpixel((x, y)))
        for y in range(max(0, y0 - d), min(img.height, y1 + d)):
            for x in (x0 - d, x1 + d - 1):
                if 0 <= x < img.width:
                    px.append(img.getpixel((x, y)))
    q = Counter(tuple(v // 8 * 8 for v in p) for p in px).most_common(1)[0][0]
    near = [p for p in px if all(abs(a - b) < 12 for a, b in zip(p, q))]
    return tuple(sorted(c)[len(c) // 2] for c in zip(*near))


def ink_colour(img, box, bg):
    region = img.crop(box)
    far = [tuple(p) for p in np.asarray(region).reshape(-1, 3).tolist() if sum(abs(a - b) for a, b in zip(p, bg)) > 200]
    if not far:
        return (0, 0, 0) if sum(bg) > 380 else (255, 255, 255)
    far.sort(key=lambda p: -sum(abs(a - b) for a, b in zip(p, bg)))
    top = far[:max(1, len(far) // 5)]
    return tuple(sorted(c)[len(c) // 2] for c in zip(*top))


def auto_size(img, box, bg, rot, nlines):
    """Font size from the height of the old text: the median height of its ink bands (one per line)."""
    a = np.asarray(img.crop(box)).astype(int)
    ink = np.abs(a - np.array(bg)).sum(axis=2) > 120
    if rot:
        ink = ink.T
    rows = ink.any(axis=1)
    bands, start = [], None
    for i, v in enumerate(list(rows) + [False]):
        if v and start is None:
            start = i
        elif not v and start is not None:
            if i - start > 3:
                bands.append(i - start)
            start = None
    if not bands:
        return None
    bands.sort()
    h = bands[len(bands) // 2] if len(bands) >= nlines else sum(bands) / nlines / 1.1
    return max(8, int(h / 0.88))


def inpaint(img, boxes, dark, bg=(255, 255, 255), clean=228):
    m = 12
    X0 = max(0, min(int(b[0]) for b in boxes) - m); Y0 = max(0, min(int(b[1]) for b in boxes) - m)
    X1 = min(img.width, max(int(b[2]) for b in boxes) + m); Y1 = min(img.height, max(int(b[3]) for b in boxes) + m)
    part = _inpaint(img.crop((X0, Y0, X1, Y1)), [[b[0] - X0, b[1] - Y0, b[2] - X0, b[3] - Y0] for b in boxes], dark, bg, clean)
    img = img.copy()
    img.paste(part, (X0, Y0))
    return img


def _inpaint(img, boxes, dark, bg, clean):
    a = np.asarray(img).astype(np.float32)
    mask = np.zeros(a.shape[:2], bool)
    lum = a.mean(axis=2)
    sat = a.max(axis=2) - a.min(axis=2)
    for b in boxes:
        x0, y0, x1, y1 = [int(v) for v in b]
        mask[y0:y1, x0:x1] = (lum[y0:y1, x0:x1] < dark) & (sat[y0:y1, x0:x1] < 60)
    inbox = np.zeros_like(mask)
    for b in boxes:
        x0, y0, x1, y1 = [int(v) for v in b]
        inbox[y0:y1, x0:x1] = True

    def grow(mask):
        m = mask.copy()
        m[1:] |= mask[:-1]; m[:-1] |= mask[1:]; m[:, 1:] |= mask[:, :-1]; m[:, :-1] |= mask[:, 1:]
        return m
    # take the anti-aliased edges: grey pixels connected to the text cores, then one more pixel
    for _ in range(8):
        mask = grow(mask) & (lum < 240) & inbox
    mask = grow(mask) & inbox
    known = ~mask
    a[mask] = 0
    for _ in range(400):
        if known.all():
            break
        k = known.astype(np.float32)
        s = np.zeros_like(a); n = np.zeros_like(k)
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (1, -1), (-1, 1), (-1, -1)):
            s += np.roll(np.roll(a * k[..., None], dy, 0), dx, 1)
            n += np.roll(np.roll(k, dy, 0), dx, 1)
        new = (~known) & (n > 0)
        a[new] = s[new] / n[new][:, None]
        known = known | new
    # light-grey smudges left by the fill (not lines, which are darker or coloured) go to the background
    lum2 = a.mean(axis=2); sat2 = a.max(axis=2) - a.min(axis=2)
    smudge = inbox & (lum2 > clean) & (sat2 < 40)
    a[smudge] = bg
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))


def draw_text(img, e, bg):
    text = e['text']
    if not text:
        return
    x0, y0, x1, y1 = e['box']
    rot = e.get('rot', 0)
    bw, bh = (x1 - x0, y1 - y0) if rot == 0 else (y1 - y0, x1 - x0)
    lines = text.split('\n')
    path = FONTS[e.get('font', 'sans')]
    size = e.get('size') or e.get('_auto') or max(6, int(bh / len(lines) / 1.3))
    size = int(size * e.get('scale', 1.0))
    while True:
        font = ImageFont.truetype(path, size)
        widths = [font.getlength(l) for l in lines]
        if max(widths) <= bw * e.get('overflow', 1.0) or size <= 6:
            break
        size -= 1
    asc, desc = font.getmetrics()
    lh = int(size * 1.15)
    halo = e.get('halo', 3 if e.get('mode') == 'inpaint' else 0)
    tw, th = int(max(widths)) + 4 + 2 * halo, lh * len(lines) + 2 * halo
    layer = Image.new('RGBA', (tw, th), bg + (0,))
    d = ImageDraw.Draw(layer)
    colour = e.get('_color') or (tuple(e['color']) if e.get('color') else ink_colour(img, e['box'], bg))
    align = e.get('align', 'center')
    for i, (l, w) in enumerate(zip(lines, widths)):
        lx = {'left': 0, 'center': (tw - w) / 2, 'right': tw - w}[align]
        halo = e.get('halo', 3 if e.get('mode') == 'inpaint' else 0)
        d.text((lx + 2 + halo, i * lh + (lh - (asc + desc)) / 2 + 1 + halo), l, font=font, fill=colour + (255,),
               stroke_width=halo, stroke_fill=bg + (255,))
    if rot:
        layer = layer.rotate(rot, expand=True)
    W, H = layer.size
    cx = {'left': x0, 'center': (x0 + x1 - W) / 2, 'right': x1 - W}[align if rot == 0 else 'center']
    cy = (y0 + y1 - H) / 2
    if rot:
        cy = {'left': y1 - H, 'center': cy, 'right': y0}[align] if rot == 90 else cy
    img.alpha_composite(layer, (int(round(cx)), int(round(cy)))) if img.mode == 'RGBA' else img.paste(layer, (int(round(cx)), int(round(cy))), layer)


def relabel(path, edits, out):
    src = Image.open(path)
    gray = src.mode == 'L'
    img = src.convert('RGB')
    plan = []
    for e in edits:
        box = [int(v) for v in e['box']]
        bg = tuple(e['bg']) if e.get('bg') else ring_colour(img, box)
        if e.get('text') and not e.get('size'):
            e['_auto'] = auto_size(img, box, bg, e.get('rot', 0), len(e['text'].split('\n')))
        plan.append((e, bg))
    for e, bg in plan:
        if e.get('mode') == 'inpaint':
            e['_color'] = tuple(e['color']) if e.get('color') else ink_colour(img, e['box'], bg)
            img = inpaint(img, [e['box']] + e.get('erase', []), e.get('dark', 210), bg, e.get('clean', 228))
    d = ImageDraw.Draw(img)
    for e, bg in plan:
        if e.get('mode') != 'inpaint':
            for b in [e['box']] + e.get('erase', []):
                d.rectangle([int(b[0]), int(b[1]), int(b[2]) - 1, int(b[3]) - 1], fill=bg)
    for e, bg in plan:
        draw_text(img, e, bg)
    if gray:
        img = img.convert('L')
    img.save(out, optimize=True)


def update_results(keys):
    for res in sorted((BASE / 'results').glob('*.jsonl')):
        lines, changed = res.read_text(encoding='utf-8').splitlines(), False
        out = []
        for line in lines:
            if not line.strip():
                continue
            rec = json.loads(line)
            for f in rec.get('figures', []):
                if f"{rec['id']}/{f['id']}" in keys:
                    p = BASE / f['file']
                    data = p.read_bytes()
                    w, h = Image.open(p).size
                    f.update({'sha256': hashlib.sha256(data).hexdigest(), 'width': w, 'height': h})
                    changed = True
            out.append(json.dumps(rec, ensure_ascii=False))
        if changed:
            res.write_text('\n'.join(out) + '\n', encoding='utf-8')


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('spec')
    ap.add_argument('--only', nargs='*')
    ap.add_argument('--preview', help='write edited copies here instead of changing the figures')
    a = ap.parse_args()
    spec = json.loads(Path(a.spec).read_text(encoding='utf-8'))
    keys = [k for k in spec if not k.startswith('_') and (not a.only or k in a.only or k.split('/')[0] in a.only)]
    for k in keys:
        src = BASE / 'figures' / f'{k}.png'
        if a.preview:
            out = Path(a.preview) / f"{k.replace('/', '__')}.png"
            out.parent.mkdir(parents=True, exist_ok=True)
        else:
            out = src
        relabel(src, spec[k], out)
    if not a.preview:
        update_results(set(keys))
    print(json.dumps({'relabelled': len(keys)}))


if __name__ == '__main__':
    main()
