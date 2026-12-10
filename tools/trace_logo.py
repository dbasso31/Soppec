"""Vectorise le logo PNG fourni (154x29) en SVG (couleur = currentColor) pour qu'il reste net partout.
Usage : python3 tools/trace_logo.py logo.png assets/img/logo-soppec.svg"""
import sys, cv2, numpy as np
from PIL import Image
S = 12
im = Image.open(sys.argv[1]).convert('RGBA')
a = np.array(im)[:, :, 3]
big = cv2.resize(a, (a.shape[1] * S, a.shape[0] * S), interpolation=cv2.INTER_CUBIC)
big = cv2.GaussianBlur(big, (0, 0), S * .35)
_, bw = cv2.threshold(big, 127, 255, cv2.THRESH_BINARY)
cs, _ = cv2.findContours(bw, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
d = []
for c in cs:
    c = cv2.approxPolyDP(c, S * .06, True).reshape(-1, 2) / S
    if len(c) < 3: continue
    d.append('M' + 'L'.join(f'{x:.2f} {y:.2f}' for x, y in c) + 'Z')
w, h = im.size
open(sys.argv[2], 'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}"><path fill="currentColor" fill-rule="evenodd" d="{"".join(d)}"/></svg>\n')
print(len(d), 'contours')
