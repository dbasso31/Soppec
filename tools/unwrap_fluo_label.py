"""Déroule l étiquette FLUO TP depuis la photo packshot (v2/assets/img/fluo-label.jpg).
Usage : python3 tools/unwrap_fluo_label.py photo.jpg v2/assets/img/fluo-label.jpg"""
import math, sys
from PIL import Image, ImageFilter
src, out = sys.argv[1], sys.argv[2]
im = Image.open(src).convert('RGB')
cx, R, y0, y1 = 599.5, 141.5, 312, 1046
W, H = 2048, round(2048 * (y1 - y0) / (2 * math.pi * R))
crop = im.crop((0, y0, im.width, y1)).resize((im.width, H), Image.LANCZOS)
bg = (29, 29, 27)
tex = Image.new('RGB', (W, H), bg)
px, cp = tex.load(), crop.load()
TH, FE = math.radians(70.5), math.radians(3)
for X in range(W):
    th = (X / W - .5) * 2 * math.pi
    if abs(th) > TH: continue
    k = min(1, (TH - abs(th)) / FE)
    xi = cx + R * math.sin(th); x0 = int(xi); f = xi - x0
    for Y in range(H):
        a, b = cp[x0, Y], cp[x0 + 1, Y]
        c = [a[i] * (1 - f) + b[i] * f for i in range(3)]
        px[X, Y] = tuple(round(c[i] * k + bg[i] * (1 - k)) for i in range(3))
tex.save(out, quality=90)
print(W, H)
