#!/usr/bin/env python3
"""Rough text and figure candidates from archive competition papers.

    python3 tools/archive-text/extract.py --work WORK --batch tools/archive-text/batches/b01-en-001.jsonl
    python3 tools/archive-text/extract.py --work WORK --id vntst-2021-T1 [--id ...]

For every archive problem it downloads the paper PDF into WORK/<id>/paper.pdf (WORK must be outside the
Git checkout: source PDFs are never committed) and writes, next to it:

  info.json     URL, SHA-256, page count, page sizes, which pages needed OCR
  text.txt      pdftotext -layout per page ("===== page N =====" separators); OCR (tesseract) for pages
                without a text layer. Rough: formulas are broken, use it for wording only.
  pNN.png       page image with a labelled 10 % grid, to read off figure boxes (normalized 0..1 coordinates)
  figures.json  candidate figure boxes per page (ink regions that are not body text). Only a hint.

A batch line with "section_pages": [first, last] (a whole exam of which one section is wanted, such as JEE physics)
gets only those pages, and one page either side.

No model API is called. Tools: pdftotext, pdftoppm, pdfinfo (poppler), optional tesseract, Pillow and numpy.
"""
import argparse, hashlib, json, os, shutil, subprocess, sys, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
INDEX_GLOB = 'tools/problemset/codex/batches/*.jsonl'
# Tesseract language data for scanned pages, by the paper's language (batch line "paper_language").
TESS = {'en': 'eng', 'vi': 'vie', 'ru': 'rus', 'ja': 'jpn', 'ro': 'ron', 'hu': 'hun', 'pl': 'pol', 'de': 'deu', 'et': 'est',
        'id': 'ind', 'zh': 'chi_sim', 'az': 'aze', 'pt': 'por', 'it': 'ita', 'ko': 'kor', 'es': 'spa', 'fr': 'fra'}


def archive_index():
    items = {}
    for path in sorted(ROOT.glob(INDEX_GLOB)):
        for line in path.read_text(encoding='utf-8').splitlines():
            if line.strip():
                item = json.loads(line)
                items[item['id']] = item
    return items


def sha256(path):
    h = hashlib.sha256()
    with open(path, 'rb') as f:
        for chunk in iter(lambda: f.read(1 << 20), b''):
            h.update(chunk)
    return h.hexdigest()


def run(*args, **kw):
    return subprocess.run(args, check=True, capture_output=True, **kw)


def inside_checkout(path):
    try:
        Path(path).resolve().relative_to(ROOT)
        return True
    except ValueError:
        return False


def download(url, target):
    if target.exists() and target.stat().st_size > 0:
        return
    tmp = target.with_suffix('.part')
    req = urllib.request.Request(url, headers={'User-Agent': 'archive-text-extract/1'})
    with urllib.request.urlopen(req, timeout=120) as r, open(tmp, 'wb') as f:
        shutil.copyfileobj(r, f)
    with open(tmp, 'rb') as f:
        if f.read(5) != b'%PDF-':
            tmp.unlink()
            raise RuntimeError(f'not a PDF: {url}')
    tmp.rename(target)


def page_sizes(pdf):
    out = run('pdfinfo', '-f', '1', '-l', '9999', str(pdf)).stdout.decode('utf-8', 'replace')
    sizes = []
    for line in out.splitlines():
        if line.startswith('Page') and 'size:' in line:
            parts = line.split('size:')[1].split()
            sizes.append([float(parts[0]), float(parts[2])])
    if not sizes:
        pages = int(next(l.split()[-1] for l in out.splitlines() if l.startswith('Pages:')))
        sizes = [[595.0, 842.0]] * pages
    return sizes


def render(pdf, page, dpi, prefix, gray=False):
    args = ['pdftoppm', '-r', str(dpi), '-f', str(page), '-l', str(page), '-png', '-singlefile']
    if gray:
        args.append('-gray')
    run(*args, str(pdf), str(prefix))
    return Path(str(prefix) + '.png')


def ocr(png, lang):
    if not shutil.which('tesseract'):
        return None
    available = run('tesseract', '--list-langs').stdout.decode().split()
    langs = '+'.join(l for l in lang.split('+') if l in available) or 'eng'
    return run('tesseract', str(png), '-', '-l', langs, '--psm', '4').stdout.decode('utf-8', 'replace')


def word_boxes(pdf, page, size):
    """Word boxes (normalized) of body-text lines from the text layer: lines with three or more words.
    Short lines (figure labels such as "A", "Hình 1a", "x") are left so they stay inside their drawing."""
    import re
    out = run('pdftotext', '-bbox-layout', '-f', str(page), '-l', str(page), str(pdf), '-').stdout.decode('utf-8', 'replace')
    boxes = []
    word = re.compile(r'<word xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)">([^<]*)</word>')
    for line in re.findall(r'<line [^>]*>(.*?)</line>', out, re.S):
        words = word.findall(line)
        if len(words) < 3:
            continue
        for x0, y0, x1, y1, text in words:
            boxes.append((float(x0) / size[0], float(y0) / size[1], float(x1) / size[0], float(y1) / size[1], text))
    return boxes


def figure_candidates(png_gray, words):
    """Ink regions left after erasing text words: likely drawings. Needs Pillow+numpy; returns [] without them."""
    try:
        import numpy as np
        from PIL import Image
    except ImportError:
        return []
    img = np.asarray(Image.open(png_gray).convert('L'))
    h, w = img.shape
    ink = img < 200
    # Erase body text: long words and words in long lines. Short labels inside drawings stay.
    for x0, y0, x1, y1, text in words:
        if True:
            ink[int(y0 * h) - 1:int(y1 * h) + 2, int(x0 * w) - 1:int(x1 * w) + 2] = False
    cell = 6
    gh, gw = h // cell, w // cell
    grid = ink[:gh * cell, :gw * cell].reshape(gh, cell, gw, cell).any(axis=(1, 3))
    # Close small gaps so a drawing's strokes join into one region.
    pad = 2
    grown = grid.copy()
    for dy in range(-pad, pad + 1):
        for dx in range(-pad, pad + 1):
            grown |= np.roll(np.roll(grid, dy, 0), dx, 1)
    seen = np.zeros_like(grown)
    regions = []
    for sy in range(gh):
        for sx in range(gw):
            if not grown[sy, sx] or seen[sy, sx]:
                continue
            stack, cells = [(sy, sx)], 0
            seen[sy, sx] = True
            y0 = y1 = sy
            x0 = x1 = sx
            inked = 0
            while stack:
                y, x = stack.pop()
                cells += 1
                inked += grid[y, x]
                y0, y1, x0, x1 = min(y0, y), max(y1, y), min(x0, x), max(x1, x)
                for ny, nx in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
                    if 0 <= ny < gh and 0 <= nx < gw and grown[ny, nx] and not seen[ny, nx]:
                        seen[ny, nx] = True
                        stack.append((ny, nx))
            bw, bh = (x1 - x0 + 1) / gw, (y1 - y0 + 1) / gh
            if bw > 0.08 and bh > 0.04 and inked > 60 and not (bw > 0.9 and bh < 0.02):
                regions.append([round(x0 / gw, 3), round(y0 / gh, 3), round(min(1, (x1 + 1) / gw), 3), round(min(1, (y1 + 1) / gh), 3)])
    return regions


def grid_overlay(png, out):
    try:
        from PIL import Image, ImageDraw
    except ImportError:
        shutil.copy(png, out)
        return
    img = Image.open(png).convert('RGB')
    d = ImageDraw.Draw(img)
    w, h = img.size
    for i in range(1, 10):
        x, y = w * i // 10, h * i // 10
        d.line([(x, 0), (x, h)], fill=(255, 120, 120), width=1)
        d.line([(0, y), (w, y)], fill=(255, 120, 120), width=1)
        d.text((x + 2, 2), f'{i/10:.1f}', fill=(220, 0, 0))
        d.text((2, y + 2), f'{i/10:.1f}', fill=(220, 0, 0))
    img.save(out, optimize=True)


def extract(item, work, dpi_view=100, force_ocr=False):
    out = Path(work) / item['id']
    out.mkdir(parents=True, exist_ok=True)
    pdf = out / 'paper.pdf'
    download(item['paper'], pdf)
    sizes = page_sizes(pdf)
    lang = TESS.get(item.get('paper_language'), 'eng') + ('+eng' if item.get('paper_language') not in (None, 'en') else '')
    texts, ocr_pages, candidates = [], [], {}
    tmp = out / '_tmp'
    # A whole exam of which only one section is wanted (JEE: physics): only that section's pages, one page either side.
    sec = item.get('section_pages')
    wanted = range(max(1, sec[0] - 1), min(len(sizes), sec[1] + 1) + 1) if sec else range(1, len(sizes) + 1)
    for page, size in enumerate(sizes, 1):
        if page not in wanted:
            continue
        text = run('pdftotext', '-layout', '-f', str(page), '-l', str(page), str(pdf), '-').stdout.decode('utf-8', 'replace')
        gray = render(pdf, page, 150, tmp, gray=True)
        words = word_boxes(pdf, page, size)
        if force_ocr or len(''.join(text.split())) < 40:
            text = ocr(render(pdf, page, 300, Path(str(tmp) + '_ocr'), gray=True), lang)
            if text is None:
                text = '[no text layer and tesseract is not installed: read the page image]\n'
            else:
                ocr_pages.append(page)
        texts.append(f'===== page {page} =====\n{text.rstrip()}\n')
        candidates[page] = figure_candidates(gray, words)
        view = render(pdf, page, dpi_view, tmp)
        grid_overlay(view, out / f'p{page:02d}.png')
    for f in out.glob('_tmp*'):
        f.unlink()
    (out / 'text.txt').write_text('\n'.join(texts), encoding='utf-8')
    (out / 'figures.json').write_text(json.dumps({str(k): v for k, v in candidates.items()}, indent=1), encoding='utf-8')
    info = {'id': item['id'], 'contest': item['contest'], 'year': item['year'], 'code': item['code'], 'paper': item['paper'],
            'sha256': sha256(pdf), 'pages': len(sizes), 'page_sizes': sizes, 'ocr_pages': ocr_pages, 'ocr_lang': lang if ocr_pages else None}
    (out / 'info.json').write_text(json.dumps(info, indent=1), encoding='utf-8')
    return info


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--work', required=True, help='work directory outside the Git checkout')
    ap.add_argument('--batch', help='tools/archive-text/batches/<batch>.jsonl')
    ap.add_argument('--id', action='append', default=[], help='archive problem id (repeatable)')
    ap.add_argument('--ocr', action='store_true', help='OCR every page even when a text layer exists')
    a = ap.parse_args()
    if inside_checkout(a.work):
        sys.exit('--work must be outside the Git checkout (source PDFs are never committed)')
    index = archive_index()
    items = []
    if a.batch:
        for line in Path(a.batch).read_text(encoding='utf-8').splitlines():
            if line.strip():
                items.append(json.loads(line))  # the batch line names the PDF to use and its language
    batch_lines = {}
    for f in sorted((ROOT / 'tools/archive-text/batches').glob('*.jsonl')):
        for line in f.read_text(encoding='utf-8').splitlines():
            if line.strip():
                x = json.loads(line)
                batch_lines[x['id']] = x
    for i in a.id:
        if i not in index and i not in batch_lines:
            sys.exit(f'unknown archive id: {i}')
        items.append(batch_lines.get(i) or index[i])
    if not items:
        sys.exit('give --batch or --id')
    failed = 0
    for item in items:
        try:
            info = extract(item, a.work, force_ocr=a.ocr)
            print(json.dumps({'id': info['id'], 'pages': info['pages'], 'ocr_pages': info['ocr_pages'], 'dir': str(Path(a.work) / item['id'])}))
        except Exception as e:  # keep going; report at the end
            failed += 1
            print(json.dumps({'id': item['id'], 'error': str(e)}))
    sys.exit(1 if failed else 0)


if __name__ == '__main__':
    main()
