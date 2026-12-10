"""Favicons à partir du « S » SOPPEC (symbole i-mark de index.html).
- favicon.svg : S noir, blanc si l'onglet est en thème sombre
- favicon-32.png, apple-touch-icon.png (180, fond blanc), favicon.ico (16/32/48)
Usage : python3 tools/make_favicon.py   (nécessite rsvg-convert)"""
import re, subprocess, io, pathlib
from PIL import Image
root = pathlib.Path(__file__).resolve().parent.parent
html = (root / 'index.html').read_text()
d = re.search(r'<symbol id="i-mark"[^>]*><path[^>]* d="([^"]+)"', html).group(1)
out = root / 'assets' / 'img'

def svg(fill, bg=None, pad=0.0):
    s = 28.5 * (1 + 2*pad); o = -28.5 * pad
    rect = f'<rect x="{o}" y="{o}" width="{s}" height="{s}" fill="{bg}"/>' if bg else ''
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{o} {o} {s} {s}">{rect}<path fill="{fill}" fill-rule="evenodd" d="{d}"/></svg>'

(root / 'favicon.svg').write_text(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 28.5 28.5"><style>path{fill:#18171a}'
    '@media (prefers-color-scheme:dark){path{fill:#fff}}</style>'
    f'<path fill-rule="evenodd" d="{d}"/></svg>')

def png(src, size):
    r = subprocess.run(['rsvg-convert', '-w', str(size), '-h', str(size)], input=src.encode(), capture_output=True, check=True)
    return Image.open(io.BytesIO(r.stdout)).convert('RGBA')

png(svg('#18171a'), 32).save(root / 'favicon-32.png')
png(svg('#18171a', '#ffffff', .16), 180).convert('RGB').save(root / 'apple-touch-icon.png')
png(svg('#18171a'), 48).save(root / 'favicon.ico', sizes=[(16,16),(32,32),(48,48)])
print('ok')
