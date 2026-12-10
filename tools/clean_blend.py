"""Efface le pager « ← 1/3 → » incrusté dans coverBlend.png (les vrais boutons sont en HTML).
Usage : python3 tools/clean_blend.py coverBlend.png assets/img/cover-blend.png"""
import sys
from PIL import Image
import numpy as np
a = np.array(Image.open(sys.argv[1]).convert('RGBA')).astype(float)
Y0, Y1, X0, X1 = 822, 880, 1095, 1260
def edges(y):
    row = a[y, 1060:1280, 3] > 128
    i1 = np.argmax(row); rest = row[i1:]
    i2 = np.argmax(~rest) if (~rest).any() else None
    return 1060 + i1, (1060 + i1 + i2) if i2 else None
ys = list(range(806, 822)) + list(range(880, 896))
E = [edges(y) for y in ys]
p1 = np.polyfit(ys, [e[0] for e in E], 2)
y2 = [y for y, e in zip(ys, E) if e[1]]
p2 = np.polyfit(y2, [e[1] for e in E if e[1]], 1)
ring = [(y, x) for y in range(Y0 - 30, Y1 + 30) for x in range(X0 - 10, 1280)
        if not (Y0 <= y < Y1 and X0 <= x < X1) and a[y, x, 3] >= 255]
Ys = np.array([r[0] for r in ring]); Xs = np.array([r[1] for r in ring]); M = np.c_[np.ones(len(ring)), Xs, Ys]
coef = [np.linalg.lstsq(M, a[Ys, Xs, c], rcond=None)[0] for c in range(3)]
for y in range(Y0, Y1):
    e1, e2 = np.polyval(p1, y), np.polyval(p2, y)
    for x in range(X0, X1):
        for c in range(3): a[y, x, c] = coef[c][0] + coef[c][1] * x + coef[c][2] * y
        a[y, x, 3] = 255 * np.clip(x - e1 + .5, 0, 1) * np.clip(e2 - x + .5, 0, 1)
Image.fromarray(np.clip(a, 0, 255).astype('uint8')).save(sys.argv[2], optimize=True)
