#!/usr/bin/env python3
"""Replace non-English words inside cropped figures with English (or other) text.

    python3 tools/archive-text/relabel.py tools/archive-text/relabel/<set>.json [--only ID/FIG ...] [--preview DIR]

The spec maps "<archive id>/<fig>" to a list of edits on figures/<id>/<fig>.png (pixel coordinates of that PNG):
  {"box": [x0, y0, x1, y1], "text": "Polar\\nhead", "align": "left|center|right", "rot": 0|90|270,
   "size": <px, optional>, "bg": [r,g,b] (optional; default: the colour around the box),
   "color": [r,g,b] (optional; default: the darkest ink in the box), "font": "sans|sans-bold|serif",
   "erase": [[x0,y0,x1,y1], ...] (optional extra areas to clear, e.g. a two-line label),
   "mode": "box|inpaint", "dark": <0-255, inpaint only: pixels darker than this are text>, "halo": <px>,
   "lines": [[x0, y0, x1, y1, width], ...] (optional: straight lines an erase removed, redrawn in "color"),
   "sat": <inpaint only: text pixels are less saturated than this, default 60; 256 also takes coloured text>,
   "keep": [[x0,y0,x1,y1,w], ...] (inpaint only: line segments of the drawing through the label, half-width w, left untouched)}
Each box is filled with its background colour and the text is drawn in it, sized to the box height. With
"mode": "inpaint" only the text pixels (dark, unsaturated) are removed and filled from their surroundings, so a
label lying over a drawing or a grid does not cut it; the new text then gets a thin halo. A box with "text": ""
only erases. "text" may also be {lang: text, ...}: the figure is then drawn once per site language (other than the
paper's source language) from the untouched <fig>.png into <fig>_<lang>.png and recorded as figures[].variants[lang];
a language missing from the dict takes the "en" text, and CJK, Devanagari, Bengali, Thai and Arabic get Noto fonts
(apt-get install fonts-noto-cjk fonts-noto-core). The site shows the reader's language, else English, else the original. Run it after crop.py (a new crop overwrites the edits), then record the new hashes:
    python3 tools/archive-text/crop.py ... is not needed again; relabel.py rewrites sha256/width/height itself.
"""
import argparse, copy, hashlib, json, sys
from collections import Counter
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
BASE = ROOT / 'tools/archive-text'
FONTS = {'sans': '/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf',
         'sans-bold': '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf',
         'serif': '/usr/share/fonts/truetype/liberation/LiberationSerif-Regular.ttf'}
# scripts Liberation lacks (apt-get install fonts-noto-cjk fonts-noto-core): (file, ttc index) per language
NOTO = '/usr/share/fonts/truetype/noto/'
CJK = '/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc'
CJK_BOLD = '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'
LANG_FONTS = {'ja': (CJK, 0), 'ko': (CJK, 1), 'zh': (CJK, 2),
              'hi': (NOTO + 'NotoSansDevanagari-Regular.ttf', 0), 'bn': (NOTO + 'NotoSansBengali-Regular.ttf', 0),
              'th': (NOTO + 'NotoSansThai-Regular.ttf', 0),
              'ar': ('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 0)}  # DejaVu: Arabic and Latin in one font
SPLIT = {LANG_FONTS[l][0] for l in ('hi', 'bn', 'th')}
LATIN = NOTO + 'NotoSans-Regular.ttf'  # for the Latin letters (z, 4a) the Devanagari, Bengali and Thai fonts lack
_CMAPS = {}


def runs(font, text):
    """Split text into (piece, font) runs: characters the font lacks go to Noto Sans."""
    path = font.path
    if path not in _CMAPS:
        from fontTools.ttLib import TTFont
        _CMAPS[path] = set(TTFont(path, fontNumber=getattr(font, 'index', 0) or 0).getBestCmap())
    cmap, out = _CMAPS[path], []
    for ch in text:
        f = font if ord(ch) in cmap or ch == ' ' else ImageFont.truetype(LATIN, font.size)
        if out and out[-1][1].path == f.path:
            out[-1][0] += ch
        else:
            out.append([ch, f])
    return out


def text_len(font, text):
    return sum(f.getlength(t) for t, f in runs(font, text)) if font.path in SPLIT else font.getlength(text)
# the site's languages: a figure whose spec gives "text" as {lang: text} gets <fig>_<lang>.png for each of them
SITE_LANGS = ['en', 'ko', 'ja', 'zh', 'es', 'pt', 'fr', 'de', 'ru', 'vi', 'id', 'hi', 'bn', 'ar', 'th']


def load_font(e, size):
    lang = e.get('_lang')
    if lang in LANG_FONTS:
        path, idx = LANG_FONTS[lang]
        if e.get('font') == 'sans-bold' and path == CJK and Path(CJK_BOLD).exists():
            path = CJK_BOLD
        return ImageFont.truetype(path, size, index=idx)
    return ImageFont.truetype(FONTS[e.get('font', 'sans')], size)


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


def inpaint(img, boxes, dark, bg=(255, 255, 255), clean=228, sat_max=60, keep=()):
    m = 12
    X0 = max(0, min(int(b[0]) for b in boxes) - m); Y0 = max(0, min(int(b[1]) for b in boxes) - m)
    X1 = min(img.width, max(int(b[2]) for b in boxes) + m); Y1 = min(img.height, max(int(b[3]) for b in boxes) + m)
    part = _inpaint(img.crop((X0, Y0, X1, Y1)), [[b[0] - X0, b[1] - Y0, b[2] - X0, b[3] - Y0] for b in boxes], dark, bg, clean, sat_max,
                    [[k[0] - X0, k[1] - Y0, k[2] - X0, k[3] - Y0, k[4]] for k in keep])
    img = img.copy()
    img.paste(part, (X0, Y0))
    return img


def _inpaint(img, boxes, dark, bg, clean, sat_max=60, keep=()):
    a = np.asarray(img).astype(np.float32)
    mask = np.zeros(a.shape[:2], bool)
    lum = a.mean(axis=2)
    sat = a.max(axis=2) - a.min(axis=2)
    for b in boxes:
        x0, y0, x1, y1 = [int(v) for v in b]
        mask[y0:y1, x0:x1] = (lum[y0:y1, x0:x1] < dark) & (sat[y0:y1, x0:x1] < sat_max)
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
    # "keep": [[x0, y0, x1, y1, w], ...] drawing lines through the label (segment, half-width w) stay untouched
    near = np.zeros_like(mask)
    yy, xx = np.mgrid[0:mask.shape[0], 0:mask.shape[1]]
    for x0, y0, x1, y1, w in keep:
        dx, dy = x1 - x0, y1 - y0
        t = np.clip(((xx - x0) * dx + (yy - y0) * dy) / max(dx * dx + dy * dy, 1e-9), 0, 1)
        near |= np.hypot(xx - x0 - t * dx, yy - y0 - t * dy) <= w
    mask &= ~near
    # one unknown pixel around the crop: np.roll wraps, and a box at the image edge must not fill from the far side
    a = np.pad(a, ((1, 1), (1, 1), (0, 0))); mask = np.pad(mask, 1); inbox = np.pad(inbox, 1); near = np.pad(near, 1)
    border = np.zeros_like(mask)
    border[0, :] = border[-1, :] = border[:, 0] = border[:, -1] = True
    known = ~mask & ~border
    a[mask] = 0
    for _ in range(400):
        if (known | border).all():
            break
        k = known.astype(np.float32)
        s = np.zeros_like(a); n = np.zeros_like(k)
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (1, -1), (-1, 1), (-1, -1)):
            s += np.roll(np.roll(a * k[..., None], dy, 0), dx, 1)
            n += np.roll(np.roll(k, dy, 0), dx, 1)
        new = (~known) & (n > 0) & ~border
        a[new] = s[new] / n[new][:, None]
        known = known | new
    # light-grey smudges left by the fill (not lines, which are darker or coloured) go to the background
    lum2 = a.mean(axis=2); sat2 = a.max(axis=2) - a.min(axis=2)
    smudge = inbox & (lum2 > clean) & (sat2 < 40) & ~near
    a[smudge] = bg
    return Image.fromarray(np.clip(a[1:-1, 1:-1], 0, 255).astype(np.uint8))


def draw_text(img, e, bg):
    text = e['text']
    if not text:
        return
    x0, y0, x1, y1 = e['box']
    rot = e.get('rot', 0)
    bw, bh = (x1 - x0, y1 - y0) if rot == 0 else (y1 - y0, x1 - x0)
    lines = text.split('\n')
    size = e.get('size') or e.get('_auto') or max(6, int(bh / len(lines) / 1.3))
    size = int(size * e.get('scale', 1.0))
    while True:
        font = load_font(e, size)
        widths = [text_len(font, l) for l in lines]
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
        lx = {'left': 0, 'center': (tw - w) / 2, 'right': tw - w - 4 - 2 * halo}[align]
        halo = e.get('halo', 3 if e.get('mode') == 'inpaint' else 0)
        if e.get('_lang') in LANG_FONTS:  # Noto's tall line box: centre the ink itself
            bb = font.getbbox(l or ' ')
            ty = i * lh + (lh - (bb[1] + bb[3])) / 2 + halo
        else:
            ty = i * lh + (lh - (asc + desc)) / 2 + 1 + halo
        x = lx + 2 + halo
        for t, f in (runs(font, l) if font.path in SPLIT else [(l, font)]):
            d.text((x, ty + font.getmetrics()[0]), t, font=f, anchor='ls', fill=colour + (255,),
                   stroke_width=halo, stroke_fill=bg + (255,))
            x += f.getlength(t)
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
            img = inpaint(img, [e['box']] + e.get('erase', []), e.get('dark', 210), bg, e.get('clean', 228), e.get('sat', 60), e.get('keep', ()))
    d = ImageDraw.Draw(img)
    for e, bg in plan:  # lines the erase had to take with it (e.g. under a watermark), drawn back before the text
        for x0, y0, x1, y1, w in e.get('lines', []):
            d.line([x0, y0, x1, y1], fill=tuple(e.get('color') or (0, 0, 0)), width=int(w))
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


def lang_edits(edits, lang):
    """The edits for one language: a {lang: text} text takes that language (else English, else nothing drawn)."""
    out = []
    for e in edits:
        e = copy.deepcopy(e)
        if isinstance(e.get('text'), dict):
            t = e['text']
            e['text'] = t.get(lang, t.get('en', ''))
        e['_lang'] = lang
        out.append(e)
    return out


def spec_langs(edits, src):
    """Languages a spec entry is drawn in: every site language when it has a {lang: text} text, except the source."""
    if not any(isinstance(e.get('text'), dict) for e in edits):
        return None
    given = set().union(*(e['text'].keys() for e in edits if isinstance(e.get('text'), dict)))
    return [l for l in SITE_LANGS if l != src and (l in given or 'en' in given)]


def source_langs():
    out = {}
    for res in sorted((BASE / 'results').glob('*.jsonl')):
        for line in res.read_text(encoding='utf-8').splitlines():
            if line.strip():
                rec = json.loads(line)
                out[rec['id']] = rec.get('source_language') or 'en'
    return out


def update_variants(made):
    """made: {"<id>/<fig>": [lang, ...]} -> figures[].variants[lang] = {file, sha256, width, height}"""
    for res in sorted((BASE / 'results').glob('*.jsonl')):
        lines, changed = res.read_text(encoding='utf-8').splitlines(), False
        out = []
        for line in lines:
            if not line.strip():
                continue
            rec = json.loads(line)
            for f in rec.get('figures', []):
                langs = made.get(f"{rec['id']}/{f['id']}")
                if not langs:
                    continue
                stem = Path(f['file']).with_suffix('')
                v = f.setdefault('variants', {})
                for lang in langs:
                    rel = f'{stem}_{lang}.png'
                    p = BASE / rel
                    w, h = Image.open(p).size
                    v[lang] = {'file': rel, 'sha256': hashlib.sha256(p.read_bytes()).hexdigest(), 'width': w, 'height': h}
                changed = True
            out.append(json.dumps(rec, ensure_ascii=False))
        if changed:
            res.write_text('\n'.join(out) + '\n', encoding='utf-8')


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('spec')
    ap.add_argument('--only', nargs='*')
    ap.add_argument('--lang', nargs='*', help='multilingual entries: draw only these languages')
    ap.add_argument('--preview', help='write edited copies here instead of changing the figures')
    a = ap.parse_args()
    spec = json.loads(Path(a.spec).read_text(encoding='utf-8'))
    keys = [k for k in spec if not k.startswith('_') and (not a.only or k in a.only or k.split('/')[0] in a.only)]
    srcs, plain, made = None, [], {}
    for k in keys:
        src = BASE / 'figures' / f'{k}.png'
        if a.preview:
            Path(a.preview).mkdir(parents=True, exist_ok=True)
        if any(isinstance(e.get('text'), dict) for e in spec[k]):
            srcs = srcs or source_langs()
            langs = [l for l in spec_langs(spec[k], srcs.get(k.split('/')[0], 'en')) if not a.lang or l in a.lang]
            for lang in langs:
                out = (Path(a.preview) / f"{k.replace('/', '__')}_{lang}.png") if a.preview else src.with_name(f'{src.stem}_{lang}.png')
                relabel(src, lang_edits(spec[k], lang), out)
            made[k] = langs
            continue
        out = (Path(a.preview) / f"{k.replace('/', '__')}.png") if a.preview else src
        relabel(src, spec[k], out)
        plain.append(k)
    if not a.preview:
        update_results(set(plain))
        update_variants(made)
    print(json.dumps({'relabelled': len(plain), 'multilingual': {k: len(v) for k, v in made.items()}}))


if __name__ == '__main__':
    main()
