# -*- coding: utf-8 -*-
"""Recompress the figures of translated KPhE / KPhC PDFs in place (Chromium embeds the 200 dpi PNG crops losslessly):
images above 200 dpi on the page are resampled to 170 dpi and stored as JPEG (quality 85) or lossless where that is
smaller. Text and vector content are untouched. A file is only replaced when the result is smaller.

    python3 tools/kphe-translate/compress.py pdfx/kphe/KPhE_2024_T2a_ES.pdf [...]"""
import os
import sys

import pymupdf

for path in sys.argv[1:]:
    before = os.path.getsize(path)
    doc = pymupdf.open(path)
    doc.rewrite_images(dpi_threshold=200, dpi_target=170, quality=85, lossy=True, lossless=True,
                       bitonal=False, color=True, gray=True)
    tmp = path + '.tmp'
    doc.save(tmp, garbage=4, deflate=True)
    doc.close()
    if os.path.getsize(tmp) < before:
        os.replace(tmp, path)
    else:
        os.remove(tmp)
    print('%s %d -> %d' % (os.path.basename(path), before, os.path.getsize(path)))
