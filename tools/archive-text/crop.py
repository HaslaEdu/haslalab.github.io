#!/usr/bin/env python3
"""Cut figures out of a paper PDF by page and normalized bbox, as PNG files that can be committed.

One figure:
    python3 tools/archive-text/crop.py --work WORK --id vntst-2021-T1 --fig fig1a --page 1 --bbox 0.65,0.19,0.93,0.36

Every figure of a result file (recommended): reads each record's "figures" (page, bbox), writes
tools/archive-text/figures/<id>/<fig>.png and fills in file, sha256, width and height in the result file.
    python3 tools/archive-text/crop.py --work WORK --apply tools/archive-text/results/<batch>.jsonl [--id ID]

bbox is [x0, y0, x1, y1] with a top-left origin, as fractions of the page (read them off the grid of pNN.png).
Zoom or preview (writes WORK/<id>/zoom.png, outside the repository; nothing is recorded):
    python3 tools/archive-text/crop.py --work WORK --id ID --page 2 --bbox 0.1,0.4,0.9,0.6 --zoom [--dpi 250]
Use it to read small formulas (subscripts, primes, vector arrows) and to try a figure box before recording it.

The crop is rendered from the PDF at --dpi (default 200) and its white margins are trimmed (Pillow), so a
slightly generous box is fine. The PDF itself (WORK/<id>/paper.pdf, made by extract.py) is never committed.
"""
import argparse, hashlib, json, subprocess, sys, tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
import os
# ARCHIVE_DIR=tools/archive-sol crops the solutions' figures into tools/archive-sol/figures instead
BASE_DIR = ROOT / os.environ.get('ARCHIVE_DIR', 'tools/archive-text')
FIG_DIR = BASE_DIR / 'figures'
MAX_SIDE = 1800


def page_size(pdf, page):
    """Size of the page as pdftoppm renders it: the MediaBox (pdftoppm's default, which may be larger than the
    CropBox that pdfinfo reports as "size"), turned by /Rotate (90 or 270 degrees swaps the sides)."""
    out = subprocess.run(['pdfinfo', '-box', '-f', str(page), '-l', str(page), str(pdf)], check=True, capture_output=True).stdout.decode('utf-8', 'replace')
    size, media, rot = None, None, 0
    for line in out.splitlines():
        if not line.startswith('Page'):
            continue
        if 'size:' in line:
            p = line.split('size:')[1].split()
            size = float(p[0]), float(p[2])
        elif 'MediaBox:' in line:
            x0, y0, x1, y1 = (float(v) for v in line.split('MediaBox:')[1].split()[:4])
            media = abs(x1 - x0), abs(y1 - y0)
        elif 'rot:' in line:
            rot = int(float(line.split('rot:')[1].split()[0])) % 360
    size = media or size
    if size is None:
        raise RuntimeError('page size not found')
    return (size[1], size[0]) if rot in (90, 270) else size


def trim(path):
    try:
        from PIL import Image, ImageChops
    except ImportError:
        return
    img = Image.open(path).convert('RGB')
    bg = Image.new('RGB', img.size, (255, 255, 255))
    diff = ImageChops.difference(img, bg).convert('L').point(lambda v: 255 if v > 24 else 0)
    box = diff.getbbox()
    if box:
        pad = 6
        box = (max(0, box[0] - pad), max(0, box[1] - pad), min(img.width, box[2] + pad), min(img.height, box[3] + pad))
        img = img.crop(box)
    if max(img.size) > MAX_SIDE:
        scale = MAX_SIDE / max(img.size)
        img = img.resize((round(img.width * scale), round(img.height * scale)), Image.LANCZOS)
    # Grayscale when the crop has no real colour: smaller files, same look.
    r, g, b = img.split()
    if ImageChops.difference(r, g).getbbox() is None and ImageChops.difference(g, b).getbbox() is None:
        img = img.convert('L')
    img.save(path, optimize=True)


def png_size(path):
    with open(path, 'rb') as f:
        head = f.read(24)
    return int.from_bytes(head[16:20], 'big'), int.from_bytes(head[20:24], 'big')


def crop(work, archive_id, fig, page, bbox, dpi=200):
    if not all(0 <= v <= 1 for v in bbox) or bbox[0] >= bbox[2] or bbox[1] >= bbox[3]:
        raise ValueError(f'{archive_id}/{fig}: bbox must be [x0,y0,x1,y1] within 0..1')
    if not __import__('re').fullmatch(r'[a-z0-9][a-z0-9_-]{0,40}', fig):
        raise ValueError(f'{archive_id}/{fig}: figure id must be lower-case letters, digits, - or _')
    pdf = Path(work) / archive_id / 'paper.pdf'
    if not pdf.exists():
        raise FileNotFoundError(f'{pdf} missing: run extract.py first')
    w, h = page_size(pdf, page)
    scale = dpi / 72
    x, y = round(bbox[0] * w * scale), round(bbox[1] * h * scale)
    W, H = round((bbox[2] - bbox[0]) * w * scale), round((bbox[3] - bbox[1]) * h * scale)
    out = FIG_DIR / archive_id / f'{fig}.png'
    out.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        prefix = Path(tmp) / 'c'
        subprocess.run(['pdftoppm', '-r', str(dpi), '-f', str(page), '-l', str(page), '-x', str(x), '-y', str(y), '-W', str(W), '-H', str(H),
                        '-png', '-singlefile', str(pdf), str(prefix)], check=True, capture_output=True)
        Path(str(prefix) + '.png').replace(out)
    trim(out)
    data = out.read_bytes()
    width, height = png_size(out)
    return {'file': out.relative_to(BASE_DIR).as_posix(), 'sha256': hashlib.sha256(data).hexdigest(),
            'width': width, 'height': height, 'bytes': len(data)}


def apply(work, results, only=None, dpi=200):
    lines = Path(results).read_text(encoding='utf-8').splitlines()
    out, n = [], 0
    for line in lines:
        if not line.strip():
            continue
        rec = json.loads(line)
        if only is None or rec.get('id') in only:
            for f in rec.get('figures', []):
                got = crop(work, rec['id'], f['id'], f['page'], f['bbox'], dpi)
                got.pop('bytes')
                f.update(got)
                n += 1
        out.append(json.dumps(rec, ensure_ascii=False))
    Path(results).write_text('\n'.join(out) + '\n', encoding='utf-8')
    return n


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--work', required=True)
    ap.add_argument('--apply', help='result jsonl: crop every figure listed and record file/sha256/size')
    ap.add_argument('--id', action='append')
    ap.add_argument('--fig')
    ap.add_argument('--page', type=int)
    ap.add_argument('--bbox')
    ap.add_argument('--dpi', type=int)
    ap.add_argument('--zoom', action='store_true', help='render the box to WORK/<id>/zoom.png only')
    a = ap.parse_args()
    if a.apply:
        print(json.dumps({'cropped': apply(a.work, a.apply, set(a.id) if a.id else None, a.dpi or 200)}))
        return
    if not (a.id and a.page and a.bbox and (a.fig or a.zoom)):
        sys.exit('give --apply RESULTS, or --id --page --bbox with --fig or --zoom')
    bbox = [float(v) for v in a.bbox.split(',')]
    if a.zoom:
        pdf = Path(a.work) / a.id[0] / 'paper.pdf'
        w, h = page_size(pdf, a.page)
        sc = (a.dpi or 250) / 72
        out = Path(a.work) / a.id[0] / 'zoom'
        subprocess.run(['pdftoppm', '-r', str(a.dpi or 250), '-f', str(a.page), '-l', str(a.page), '-x', str(round(bbox[0] * w * sc)), '-y', str(round(bbox[1] * h * sc)),
                        '-W', str(round((bbox[2] - bbox[0]) * w * sc)), '-H', str(round((bbox[3] - bbox[1]) * h * sc)), '-png', '-singlefile', str(pdf), str(out)], check=True)
        print(str(out) + '.png')
        return
    print(json.dumps({'id': a.fig, 'page': a.page, 'bbox': bbox, **crop(a.work, a.id[0], a.fig, a.page, bbox, a.dpi or 200)}))


if __name__ == '__main__':
    main()
