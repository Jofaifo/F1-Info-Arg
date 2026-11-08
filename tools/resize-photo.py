#!/usr/bin/env python3
"""Prepara la foto de un piloto: recorta al formato del sitio (300×320) y la guarda en img/drivers/.

Uso:
    python3 tools/resize-photo.py FOTO_ORIGINAL.jpg yuki-tsunoda
    python3 tools/resize-photo.py FOTO_ORIGINAL.png ryo-hirakawa --arriba   # prioriza la parte de arriba (cara)

El segundo argumento es el "slug" del piloto (el mismo de data.js). Necesita Pillow:  pip install pillow
"""
import os
import sys
from PIL import Image, ImageOps

W, H = 300, 320

def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    if len(args) != 2:
        print(__doc__)
        sys.exit(1)
    src, slug = args
    top = '--arriba' in sys.argv
    img = ImageOps.exif_transpose(Image.open(src)).convert('RGB')
    # recorte al aspecto 300:320 (centrado, o pegado arriba con --arriba)
    target = W / H
    w, h = img.size
    if w / h > target:                       # muy ancha: recortar a los costados
        nw = int(h * target); x0 = (w - nw) // 2
        box = (x0, 0, x0 + nw, h)
    else:                                    # muy alta: recortar arriba/abajo
        nh = int(w / target); y0 = 0 if top else (h - nh) // 3
        box = (0, y0, w, y0 + nh)
    out = img.crop(box).resize((W, H), Image.LANCZOS)
    dest = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'img', 'drivers', f'{slug}.jpg')
    out.save(dest, quality=88, optimize=True)
    print(f'✔ Guardada en img/drivers/{slug}.jpg ({W}×{H})')

if __name__ == '__main__':
    main()
