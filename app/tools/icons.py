"""Draws the app's icons, splash screens and store images from the site logo (logo/brand/haslalab-light.png).
Run from app/: python3 tools/icons.py"""
import os
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RES = os.path.join(ROOT, 'android/app/src/main/res')
logo = Image.open(os.path.join(ROOT, '../logo/brand/haslalab-light.png')).convert('RGBA')
# the mark without the white rounded tile it sits on: the ring spans about 40..472 of the 512 tile
mark = logo.crop((36, 36, 476, 476))
mask = Image.new('L', mark.size, 0)
ImageDraw.Draw(mask).ellipse((0, 0, mark.size[0] - 1, mark.size[1] - 1), fill=255)
DENS = {'mdpi': 1, 'hdpi': 1.5, 'xhdpi': 2, 'xxhdpi': 3, 'xxxhdpi': 4}


def on_white(size, frac):
    im = Image.new('RGBA', (size, size), (255, 255, 255, 255))
    m = mark.resize((int(size * frac),) * 2, Image.LANCZOS)
    im.alpha_composite(m, ((size - m.size[0]) // 2,) * 2)
    return im


for d, k in DENS.items():
    out = os.path.join(RES, 'mipmap-' + d)
    os.makedirs(out, exist_ok=True)
    s = int(48 * k)
    on_white(s, 0.86).convert('RGB').save(os.path.join(out, 'ic_launcher.png'))
    r = on_white(s, 0.86)
    rm = Image.new('L', (s, s), 0)
    ImageDraw.Draw(rm).ellipse((0, 0, s - 1, s - 1), fill=255)
    r.putalpha(rm)
    r.save(os.path.join(out, 'ic_launcher_round.png'))
    # adaptive foreground: 108dp canvas, the mark inside the 66dp safe zone
    f = int(108 * k)
    fg = Image.new('RGBA', (f, f), (0, 0, 0, 0))
    m = mark.resize((int(f * 0.6),) * 2, Image.LANCZOS)
    fg.alpha_composite(m, ((f - m.size[0]) // 2,) * 2)
    fg.save(os.path.join(out, 'ic_launcher_foreground.png'))
    # notification icon: white on transparent, from the coloured parts of the mark
    n = int(24 * k)
    src = mark.resize((n, n), Image.LANCZOS)
    st = Image.new('RGBA', (n, n), (0, 0, 0, 0))
    px, sp = st.load(), src.load()
    for y in range(n):
        for x in range(n):
            r_, g_, b_, a_ = sp[x, y]
            ink = a_ > 60 and (255 * 3 - r_ - g_ - b_) > 90
            if ink:
                px[x, y] = (255, 255, 255, 255)
    dd = os.path.join(RES, 'drawable-' + d)
    os.makedirs(dd, exist_ok=True)
    st.save(os.path.join(dd, 'ic_stat_haslalab.png'))

# the bare mark: the ring and the H with the white tile taken out (white turned to transparency), as HaslaEdu's
# 하슬라논술 app shows its mark on a plain light screen
import numpy as np
px = np.asarray(logo.crop((36, 36, 476, 476))).astype(np.float64) / 255.0
rgb, a0 = px[..., :3], px[..., 3]
# a pixel is the mark's once it differs from white at all (its pastel colours stay as they are, fully opaque); only the
# few edge pixels in between fade
alpha = np.clip(((1.0 - rgb).max(axis=2) - 0.025) / 0.09, 0, 1) * a0
col = rgb
# the tile's faint shading (nearly white) is dropped, the ring, the dot and the H kept
bare = Image.fromarray((np.dstack([np.clip(col, 0, 1), alpha]) * 255).round().astype(np.uint8), 'RGBA')
# the tile's corners leave a few faint specks: everything beyond the ring and its dot is cleared
_bw, _bh = bare.size
_yy, _xx = np.mgrid[0:_bh, 0:_bw]
_far = np.hypot(_xx - (_bw - 1) / 2, _yy - (_bh - 1) / 2) > 0.56 * min(_bw, _bh)
_ba = np.array(bare); _ba[..., 3][_far] = 0
bare = Image.fromarray(_ba, 'RGBA')
SPLASH_BG = (31, 24, 53, 255)   # #1F1835, values/splash_colors.xml; the app's loading screen (app-bridge.js) goes on from it
ICON_BG = SPLASH_BG   # the launcher icon sits on the loading screen's purple, so whatever launch screen the phone draws from it matches
# the bare mark for the web loading screen
bare.resize((256, 256), Image.LANCZOS).save(os.path.join(ROOT, '../logo/brand/haslalab-mark.png'))
for folder in os.listdir(RES):
    p = os.path.join(RES, folder, 'splash.png')
    if os.path.exists(p):
        w, h = Image.open(p).size
        im = Image.new('RGBA', (w, h), SPLASH_BG)
        m = bare.resize((int(min(w, h) * 0.26),) * 2, Image.LANCZOS)
        im.alpha_composite(m, ((w - m.size[0]) // 2, (h - m.size[1]) // 2))
        im.convert('RGB').save(p)
# Android 12+: windowSplashScreenAnimatedIcon on a 288 dp canvas whose middle 192 dp circle shows; the mark is 150 dp,
# well inside it. The branding image (200 x 80 dp) is the name at the bottom of the screen.
font_serif = '/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf'
for d, k in DENS.items():
    c = int(288 * k)
    im = Image.new('RGBA', (c, c), (0, 0, 0, 0))
    m = bare.resize((int(150 * k),) * 2, Image.LANCZOS)
    im.alpha_composite(m, ((c - m.size[0]) // 2,) * 2)
    dd = os.path.join(RES, 'drawable-' + d)
    os.makedirs(dd, exist_ok=True)
    im.save(os.path.join(dd, 'splash_icon.png'))
    bw, bh = int(200 * k), int(80 * k)
    br = Image.new('RGBA', (bw, bh), (0, 0, 0, 0))
    if os.path.exists(font_serif):
        f = ImageFont.truetype(font_serif, int(26 * k))
        dr = ImageDraw.Draw(br)
        tw = dr.textlength('HaslaLab', font=f)
        dr.text(((bw - tw) / 2, bh * 0.28), 'HaslaLab', font=f, fill=(230, 224, 250, 255))
    br.save(os.path.join(dd, 'splash_brand.png'))
# the launcher icon: the same bare mark inside the adaptive icon's safe zone on the purple background
for d, k in DENS.items():
    out = os.path.join(RES, 'mipmap-' + d)
    f = int(108 * k)
    fg = Image.new('RGBA', (f, f), (0, 0, 0, 0))
    m = bare.resize((int(f * 0.58),) * 2, Image.LANCZOS)
    fg.alpha_composite(m, ((f - m.size[0]) // 2,) * 2)
    fg.save(os.path.join(out, 'ic_launcher_foreground.png'))
    # phones older than Android 8 take the square and the round icon as they are
    s_ = int(48 * k)
    sq = Image.new('RGBA', (s_, s_), ICON_BG)
    m = bare.resize((int(s_ * 0.8),) * 2, Image.LANCZOS)
    sq.alpha_composite(m, ((s_ - m.size[0]) // 2,) * 2)
    sq.convert('RGB').save(os.path.join(out, 'ic_launcher.png'))
    rm = Image.new('L', (s_, s_), 0)
    ImageDraw.Draw(rm).ellipse((0, 0, s_ - 1, s_ - 1), fill=255)
    sq.putalpha(rm)
    sq.save(os.path.join(out, 'ic_launcher_round.png'))

# store images: the 512 icon and the 1024x500 feature graphic
store = os.path.join(ROOT, 'store')
os.makedirs(store, exist_ok=True)
on_white(512, 0.86).convert('RGB').save(os.path.join(store, 'icon-512.png'))
fg = Image.new('RGB', (1024, 500), (92, 67, 143))
m = on_white(300, 0.9)
mm = Image.new('L', (300, 300), 0)
ImageDraw.Draw(mm).rounded_rectangle((0, 0, 299, 299), 64, fill=255)
m.putalpha(mm)
fg.paste(m, (90, 100), m)
font = None
for cand in ['/usr/share/fonts/truetype/noto/NotoSansCJK-Bold.ttc', '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc',
             '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf']:
    if os.path.exists(cand):
        font = cand
        break
dr = ImageDraw.Draw(fg)
big = ImageFont.truetype(font, 76) if font else ImageFont.load_default()
small = ImageFont.truetype(font, 34) if font else ImageFont.load_default()
dr.text((450, 160), 'HaslaLab', font=big, fill=(255, 255, 255))
dr.text((452, 270), 'Physics practice, every day', font=small, fill=(225, 216, 245))
fg.save(os.path.join(store, 'feature-graphic.png'))
print('icons written')
