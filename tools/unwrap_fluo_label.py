"""Déroule l'étiquette FLUO TP depuis la photo packshot -> v2/assets/img/fluo-label.jpg.
Les bords haut/bas de l'étiquette sont des arcs sur la photo : chaque colonne est recalée entre ces arcs.
Usage : python3 tools/unwrap_fluo_label.py photo.jpg v2/assets/img/fluo-label.jpg"""
import math, sys
from PIL import Image
src, out = sys.argv[1], sys.argv[2]
im = Image.open(src).convert('RGB'); P = im.load()
cx, R = 599.5, 141.5
top = lambda s: 291 + 19 * s * s
bot = lambda s: 1081.5 - 30 * s * s
W, H = 2048, round(2048 * (bot(0) - top(0)) / (2 * math.pi * R))
bg = (29, 29, 27)
tex = Image.new('RGB', (W, H), bg); px = tex.load()
TH, FE = math.radians(70.5), math.radians(3)
def samp(x, y):
    x0, y0 = int(x), int(y); fx, fy = x - x0, y - y0
    a, b, c, d = P[x0, y0], P[x0 + 1, y0], P[x0, y0 + 1], P[x0 + 1, y0 + 1]
    return [(a[i] * (1 - fx) + b[i] * fx) * (1 - fy) + (c[i] * (1 - fx) + d[i] * fx) * fy for i in range(3)]
for X in range(W):
    th = (X / W - .5) * 2 * math.pi
    if abs(th) > TH: continue
    k = min(1, (TH - abs(th)) / FE); s = math.sin(th)
    xi, t0, t1 = cx + R * s, top(s), bot(s)
    for Y in range(H):
        c = samp(xi, t0 + (t1 - t0) * (Y + .5) / H)
        px[X, Y] = tuple(round(c[i] * k + bg[i] * (1 - k)) for i in range(3))
tex.save(out, quality=90)
print(W, H)
