"""Prépare les assets de la homepage à partir des deux prototypes existants et de la maquette.
- assets/js/masks.js : masques des formes « Nos univers » en data-URI (mask-image exige CORS, donc pas d'URL file://)
- assets/img/*.jpg   : photos extraites de la maquette HP.png (hero, savoir-faire, catalogue, actu)
Usage : python3 tools/build_assets.py /chemin/vers/HP.png
"""
import base64, json, pathlib, sys
from PIL import Image, ImageFilter

home = pathlib.Path(__file__).resolve().parent.parent
proto = home.parent / 'soppec-proto'
old, v2 = proto / 'a', proto / 'v2' / 'a'

def uri(p, mime):
    return f'data:{mime};base64,' + base64.b64encode(p.read_bytes()).decode()

masks = {k: uri(old / f'{f}.png', 'image/png') for k, f in
         [('o1', 'o1'), ('o2', 'o2'), ('o3', 'o3'), ('b1', 'b1'), ('p', 'p1'), ('g', 'g1')]}
masks['trees'] = uri(old / 'trees.svg', 'image/svg+xml')
masks.update({f'f{i}': uri(v2 / f'f{i}.png', 'image/png') for i in range(1, 6)})
(home / 'assets/js/masks.js').write_text('window.MASKS=' + json.dumps(masks) + ';\n')

if len(sys.argv) > 1:
    im = Image.open(sys.argv[1]).convert('RGB')
    crops = {
        'hero-1': (560, 96, 1222, 868),
        'savoir': (628, 2365, 1087, 2677),
        'catalogue': (40, 4495, 440, 4800),
    }
    for name, box in crops.items():
        c = im.crop(box)
        if name == 'hero-1':  # efface les flèches 1/3 incrustées dans la maquette (remplacées par les vraies)
            c.paste(c.crop((500, 610, 640, 670)), (500, 680))
            c.paste(c.crop((500, 620, 640, 680)), (500, 720))
            r = (480, 660, 660, 772)
            c.paste(c.crop(r).filter(ImageFilter.GaussianBlur(9)), r[:2])
        c.save(home / 'assets/img' / f'{name}.jpg', quality=90)
print('ok')
