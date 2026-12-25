"""새 배경을 게임에 넣기: /tmp/bg/<그림>.png(960×540칸을 2배로) → 배경·작은 그림·폰용 반쪽·성문/차원문 덧그림·battlefield.json 자리.
쓰는 법: python3 tools/scenery/install.py [public 폴더] [그림…]   다음에 node tools/pack-art.mjs"""
import json, sys, os
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import binary_dilation, generate_binary_structure
ROOT = Path(__file__).resolve().parents[2]; ALL = ['forest-1', 'forest-2', 'forest-3'] + [f'stage-{i}' for i in range(4, 14)]
A = sys.argv[1:]; PUB = Path(A.pop(0)) if A and '/' in A[0] else ROOT / 'public'; ARTS = A or ALL
RIM, DARK = {'castle': (255, 216, 77), 'portal': (199, 125, 255)}, (26, 16, 32); GROUND, FEET, GMIN = 322, 558, 300
ring = lambda m, n: binary_dilation(m, structure=generate_binary_structure(2, 1), iterations=n) & ~m
def put(im, p, **k): p.parent.mkdir(parents=True, exist_ok=True); im.save(p, **k)
def main():
    sys.path.insert(0, str(ROOT / 'tools')); from gen_landmarks import write_bf; import gen_landmarks as GL; GL.DATA = PUB / 'data/battlefield.json'; bf = json.loads(GL.DATA.read_text()); bf['groundMin'], bf['feetBottom'] = GMIN, FEET
    for art in ARTS:
        src = Path('/tmp/bg') / f'{art.replace("-", "_")}.png'; im = Image.open(src).convert('RGB'); assert im.size == (1920, 1080); B = PUB / 'assets/bg'; th = im.crop((120, 40, 1800, 820)).resize((560, 260), Image.LANCZOS)
        put(im, B / f'bg-{art}.jpg', quality=90, subsampling=0); put(th, B / f'thumb-{art}.jpg', quality=88)
        if (PUB / f'assets/m/bg/bg-{art}.jpg').exists(): put(im.resize((960, 540), Image.BOX), PUB / f'assets/m/bg/bg-{art}.jpg', quality=90, subsampling=0); put(th.resize((280, 130), Image.LANCZOS), PUB / f'assets/m/bg/thumb-{art}.jpg', quality=86)
        rgb = np.array(im.resize((1280, 720), Image.LANCZOS)); bf['ground'][art] = GROUND; e = bf['landmarks'].setdefault(art, {})
        for kind in RIM:
            m = np.array(Image.open(str(src).replace('.png', f'-{kind}.png')).convert('L').resize((1280, 720), Image.BOX)) >= 128; ys, xs = np.nonzero(m); x0, x1, y0, y1 = max(0, xs.min() - 6), min(1280, xs.max() + 7), max(0, ys.min() - 6), min(720, ys.max() + 7); m = m[y0:y1, x0:x1]; dark = ring(m, 2); rim = ring(m | dark, 2); body, glow = np.zeros((*m.shape, 4), np.uint8), np.zeros((*m.shape, 4), np.uint8)
            body[m, :3] = rgb[y0:y1, x0:x1][m]; body[m, 3] = 255; body[dark] = (*DARK, 255); glow[rim] = (*RIM[kind], 255); put(Image.fromarray(body).quantize(256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE), B / f'lm/{art}-{kind}.png', optimize=True); put(Image.fromarray(glow), B / f'lm/{art}-{kind}-rim.png', optimize=True)
            e[kind] = dict(x=int(x0), y=int(y0), w=int(x1 - x0), h=int(y1 - y0), base=int(y0 + np.nonzero(m.any(1))[0].max()))
        print(art, os.path.getsize(B / f'bg-{art}.jpg') // 1024, 'KB', e)
    write_bf(bf)
if __name__ == '__main__': main()
