# -*- coding: utf-8 -*-
"""Recompress the figures of translated KPhE / KPhC PDFs in place (Chromium embeds the 200 dpi PNG crops losslessly):
images above 200 dpi on the page are resampled to 170 dpi and stored as JPEG (quality 85) or lossless where that is
smaller. Text and vector content are untouched. A file is only replaced when the result is smaller.

    python3 tools/kphe-translate/compress.py pdfx/kphe/KPhE_2024_T2a_ES.pdf [...]"""
import os
import re
import sys

import pymupdf

def fonts(doc):
    """[{font name: object number}] for every page."""
    out = []
    for page in doc:
        kind, value = doc.xref_get_key(page.xref, 'Resources/Font')
        if kind == 'xref':
            value = doc.xref_object(int(value.split()[0]), compressed=True)
        out.append({n: int(x) for n, x in re.findall(r'/(\S+) (\d+) 0 R', value or '')})
    return out


def one_to_one(pages):
    """Chromium gives every font one name for the whole file."""
    seen = {}
    return all(seen.setdefault(n, x) == x for page in pages for n, x in page.items())


def damaged(doc, text, steady):
    """Text changed, a font name that points at something else than a font, or at different fonts on different pages.
    MuPDF's clean-up of unused objects (garbage >= 2) has done both after the pictures were rewritten: letters were
    missing (CAP 2014 in Chinese, last page) or were drawn with a neighbouring font (APhO 2023 T1 in Chinese)."""
    pages = fonts(doc)
    return ([p.get_text() for p in doc] != text
            or any(doc.xref_get_key(x, 'Type')[1] != '/Font' for page in pages for x in page.values())
            or (steady and not one_to_one(pages)))


def compress(path):
    size = os.path.getsize(path)
    with pymupdf.open(path) as doc:
        text, steady = [p.get_text() for p in doc], one_to_one(fonts(doc))
    tmp = path + '.tmp'
    for garbage in (4, 1):   # the thorough clean-up, or only the dropping of unused objects where that one does damage
        doc = pymupdf.open(path)
        doc.rewrite_images(dpi_threshold=200, dpi_target=170, quality=85, lossy=True, lossless=True,
                           bitonal=False, color=True, gray=True)
        doc.save(tmp, garbage=garbage, deflate=True)
        doc.close()
        with pymupdf.open(tmp) as out:
            ok = not damaged(out, text, steady)
        if ok and os.path.getsize(tmp) < size:
            os.replace(tmp, path)
            break
        os.remove(tmp)
        if ok:
            break
    print('%s %d -> %d' % (os.path.basename(path), size, os.path.getsize(path)))


if __name__ == '__main__':
    for p in sys.argv[1:]:
        compress(p)
