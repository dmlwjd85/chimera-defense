"""이미 찍어 둔 시트를 다시 촘촘히 담음(동작은 그대로). python3 repack.py boss_bat …"""
import sys, json, os, numpy as np; from PIL import Image; from anim import pack; from kit import ROOT
for b in sys.argv[1:]:
    p = f'{ROOT}/public'; d = json.load(open(f'{p}/data/dotm/en_{b}.dot.json')); im = Image.open(f'{p}/assets/dotm/en_{b}.png'); a = np.asarray(im); R = d['rects']; t = im.info['transparency']; cells = {k: a[r[1]:r[1] + r[3], r[0]:r[0] + r[2]].copy() for k, r in R.items()}; W, H = pack(cells, R); sh = np.full((H, W), t, np.uint8)
    for k, c in cells.items(): x, y = R[k][:2]; sh[y:y + c.shape[0], x:x + c.shape[1]] = c
    o = Image.fromarray(sh, 'P'); o.putpalette(im.getpalette()); o.save(f'{p}/assets/dotm/en_{b}.png', transparency=t, optimize=True, bits=8); json.dump(d, open(f'{p}/data/dotm/en_{b}.dot.json', 'w'), ensure_ascii=False, separators=(',', ':'))
    for s in ('_t1', '_t2'): f = f'{p}/data/dotm/en_{b}{s}.dot.json'; e = json.load(open(f)); e['rects'] = {k.replace(f'en_{b}_', f'en_{b}{s}_', 1): r for k, r in R.items()}; json.dump(e, open(f, 'w'), ensure_ascii=False, separators=(',', ':'))
    print(b, W, H, os.path.getsize(f'{p}/assets/dotm/en_{b}.png'))
