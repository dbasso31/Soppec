"""Redresse la couverture du catalogue (photo en perspective) en image à plat pour le livre 3D CSS.
Usage : python3 tools/catalogue_cover.py assets/img/catalogue.jpg assets/img/catalogue-cover.jpg"""
import sys
import numpy as np
from PIL import Image
src = Image.open(sys.argv[1]).convert('RGB')
quad = [(180,12),(385,53),(258,298),(14,225)]   # HG, HD, BD, BG de la zone imprimée
W, H = 600, 848                                  # format A4
dst = [(0,0),(W,0),(W,H),(0,H)]
A, b = [], []
for (x,y),(u,v) in zip(quad, dst):               # homographie sortie -> source
    A += [[u,v,1,0,0,0,-x*u,-x*v],[0,0,0,u,v,1,-y*u,-y*v]]; b += [x,y]
coef = np.linalg.solve(np.array(A,float), np.array(b,float))
out = src.transform((W,H), Image.PERSPECTIVE, tuple(coef), Image.BICUBIC)
out.save(sys.argv[2], quality=88)
# retire la marge blanche résiduelle (droite/bas) et remet au format
out = out.crop((6, 6, 566, 806)).resize((W, H), Image.LANCZOS)
out.save(sys.argv[2], quality=88)
