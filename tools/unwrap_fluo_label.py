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

# ---------- dos de l'étiquette : panneau blanc, petits textes, pictogrammes (d'après la vidéo) ----------
from PIL import ImageDraw, ImageFont
F = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'; FB = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
tex = Image.open(out).convert('RGB')
EDGE = .5 - 84 / 360                      # le noir de face couvre ±84°, le reste est blanc
Wb = round(W * 2 * EDGE)
back = Image.new('RGB', (Wb, H), (236, 236, 233)); d = ImageDraw.Draw(back)
f_s, f_b, f_t = ImageFont.truetype(F, 17), ImageFont.truetype(FB, 19), ImageFont.truetype(FB, 24)
TXT = ("Aérosol extrêmement inflammable. Récipient sous pression : peut éclater sous l'effet de la chaleur. "
       "Tenir à l'écart de la chaleur, des surfaces chaudes, des étincelles, des flammes nues et de toute autre source d'inflammation. "
       "Ne pas fumer. Ne pas vaporiser sur une flamme nue ou sur toute autre source d'ignition. Ne pas perforer, ni brûler, même après usage. "
       "Protéger du rayonnement solaire. Ne pas exposer à une température supérieure à 50 °C. Tenir hors de portée des enfants. "
       "Utiliser seulement en plein air ou dans un endroit bien ventilé. Mode d'emploi : bien agiter avant usage, tête en bas, appuyer sur la gâchette. ")
def para(x, y, w, text, lines):
    words = (text * 3).split(); i = 0
    for _ in range(lines):
        line = ''
        while i < len(words) and d.textlength(line + words[i] + ' ', font=f_s) < w: line += words[i] + ' '; i += 1
        d.text((x, y), line, fill=(70, 70, 72), font=f_s); y += 23
    return y + 14
cols = [(70, 'FR'), (Wb // 2 + 20, 'EN')]
for x, lang in cols:
    y = 120
    d.text((x, y), 'MODE D\'EMPLOI' if lang == 'FR' else 'DIRECTIONS FOR USE', fill=(30, 30, 32), font=f_t); y += 40
    y = para(x, y, Wb // 2 - 100, TXT, 9)
    d.text((x, y), 'PRÉCAUTIONS' if lang == 'FR' else 'WARNINGS', fill=(30, 30, 32), font=f_b); y += 30
    y = para(x, y, Wb // 2 - 100, TXT[200:] + TXT, 16)
# pictogramme inflammable (losange rouge, flamme noire)
cx0, cy0, r = Wb // 2 - 150, 1180, 78
dia = [(cx0, cy0 - r), (cx0 + r, cy0), (cx0, cy0 + r), (cx0 - r, cy0)]
d.polygon(dia, fill=(255, 255, 255), outline=(214, 30, 30)); d.line(dia + [dia[0]], fill=(214, 30, 30), width=9)
d.polygon([(cx0 - 26, cy0 + 34), (cx0 + 26, cy0 + 34), (cx0 + 28, cy0 + 4), (cx0 + 12, cy0 - 30), (cx0 + 6, cy0 - 6), (cx0 - 4, cy0 - 46),
           (cx0 - 14, cy0 - 10), (cx0 - 24, cy0 - 20), (cx0 - 30, cy0 + 8)], fill=(15, 15, 15))
d.rectangle((cx0 - 32, cy0 + 40, cx0 + 32, cy0 + 47), fill=(15, 15, 15))
d.text((cx0 + 110, cy0 - 20), 'DANGER', fill=(20, 20, 22), font=f_t)
# logos ronds (recyclage, environnement) + code-barres
for k, x in enumerate((Wb // 2 + 120, Wb // 2 + 230)):
    d.ellipse((x - 42, cy0 + 120, x + 42, cy0 + 204), outline=(60, 60, 62), width=5)
    d.text((x - 18 if k else x - 14, cy0 + 147), '♻' if k else 'Eco', fill=(60, 60, 62), font=ImageFont.truetype(FB, 28 if k else 20))
bx, by = Wb // 2 - 330, H - 290
d.rectangle((bx - 14, by - 14, bx + 300, by + 150), fill=(255, 255, 255))
import random; random.seed(3); x = bx
while x < bx + 286:
    w = random.choice((2, 3, 4, 6)); d.rectangle((x, by, x + w - 1, by + 110), fill=(15, 15, 15)); x += w + random.choice((2, 3, 5))
d.text((bx + 20, by + 116), '3 2 1 0 8 5 4 0 1 2 0 3 7', fill=(15, 15, 15), font=f_s)
d.text((70, H - 120), 'SOPPEC — Technima', fill=(80, 80, 82), font=f_s)
d.text((70, H - 92), '500 ml', fill=(80, 80, 82), font=f_s)
# graduation pointillée le long du bord avant (visible sur le côté dans la vidéo)
for k in range(28):
    y = 150 + k * 52; d.rectangle((Wb - 34, y, Wb - 26, y + 3), fill=(120, 120, 122)); d.rectangle((26, y, 34, y + 3), fill=(120, 120, 122))
# collage : le centre du dos est en X = 0 (bord de texture), on enroule
half = Wb // 2
tex.paste(back.crop((half, 0, Wb, H)), (0, 0))
tex.paste(back.crop((0, 0, half, H)), (W - half, 0))
tex.save(out, quality=90)
