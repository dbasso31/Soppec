"""Déroule l'étiquette TRACING PRO à partir de la photo produit (vue de face) en texture cylindrique.
La photo montre ~±65° du cylindre : on la « déplie » (x = cx + R·sinθ), on la centre sur u = 0.5,
puis on prolonge l'arrière avec la couleur médiane de chaque ligne (noir étiquette / argent métal).
Usage : python3 tools/tracing_label.py assets/img/tracing/source-bleu.webp assets/img/tracing/label.jpg"""
import sys, math
import numpy as np
from PIL import Image, ImageFilter
src = np.array(Image.open(sys.argv[1]).convert('RGB')).astype(float)
CX, R = 383.5, 70.5            # axe et rayon de la bombe (px) dans la photo 800x800
Y0, Y1 = 146, 699              # du haut du corps (sous la bague) au bas de l'étiquette noire
W, H = 2048, 1536
TH = math.radians(62)          # demi-angle exploité
rows = np.linspace(Y0, Y1 - 1, H)
out = np.zeros((H, W, 3))
u = (np.arange(W) + .5) / W
theta = (u - .5) * 2 * math.pi
xs = CX + R * np.sin(np.clip(theta, -TH, TH))
x0 = np.floor(xs).astype(int); fx = xs - x0
for j, y in enumerate(rows):
    y0 = int(y); fy = y - y0
    r = src[y0] * (1 - fy) + src[min(y0 + 1, src.shape[0] - 1)] * fy
    out[j] = r[x0] * (1 - fx)[:, None] + r[x0 + 1] * fx[:, None]
# atténue l'ombrage cuit sur les bords de la photo (cos θ)
front = np.abs(theta) <= TH
gain = 1 / np.clip(.55 + .45 * np.cos(np.clip(theta, -TH, TH)), .55, 1)
out[:, front] *= gain[front][None, :, None] ** .6
# arrière : couleur médiane de la ligne, fondu sur ~20° de chaque côté
# couleur de fond de chaque ligne : noir de l'étiquette, ou argent mesuré sur les zones métal (haut/bas)
LBL0, LBL1 = 166, 699
med = np.zeros((H, 3))
for j, y in enumerate(rows):
    if LBL0 <= y <= LBL1: med[j] = (20, 22, 26)
    else: med[j] = np.median(out[j, (np.abs(theta) < math.radians(25))], axis=0)
w = np.clip((np.abs(theta) - (TH - math.radians(9))) / math.radians(9), 0, 1)
w = w * w * (3 - 2 * w)
out = out * (1 - w)[None, :, None] + med[:, None, :] * w[None, :, None]
Image.fromarray(np.clip(out, 0, 255).astype('uint8')).filter(ImageFilter.UnsharpMask(1.2, 60, 2)).save(sys.argv[2], quality=88)
print('ok', W, H)
