"""새 배경을 게임에 넣기: /tmp/bg/<그림>.png(960×540칸을 2배로) → 배경·작은 그림·폰용 반쪽·성문/차원문 덧그림·battlefield.json 자리.
쓰는 법: python3 tools/scenery/install.py [public 폴더] [그림…]   다음에 node tools/pack-art.mjs"""
import json, sys, os
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import binary_dilation, generate_binary_structure
ROOT = Path(__file__).resolve().parents[2]; ALL = ['forest-1', 'forest-2', 'forest-3'] + [f'stage-{i}' for i in range(4, 14)]
A = sys.argv[1:]; PUB = Path(A.pop(0)) if A and '/' in A[0] else ROOT / 'public'; ARTS = A or ALL
RIM, DARK = {'castle': (255, 216, 77), 'portal': (199, 125, 255)}, (26, 16, 32); GROUND, FEET, GMIN, FTOP = 322, 558, 300, 240
ring = lambda m, n: binary_dilation(m, structure=generate_binary_structure(2, 1), iterations=n) & ~m
MT = lambda m: json.dumps(m, ensure_ascii=False, indent=1)
def put(im, p, **k): p.parent.mkdir(parents=True, exist_ok=True); im.save(p, **k)
def write_bf(bf, p):
    """사람이 읽기 쉽게(원래 모양대로): 배경별 자리·설명 붙은 묶음은 여러 줄로"""
    J = lambda v: json.dumps(v, ensure_ascii=False); o = []
    for k, v in bf.items(): o.append(f' "{k}": ' + ('{\n' + ',\n'.join(f'  "{a}": {J(b)}' for a, b in v.items()) + '\n }' if isinstance(v, dict) and ('_설명' in v or all(isinstance(x, dict) for x in v.values())) else J(v)))
    p.write_text('{\n' + ',\n'.join(o) + '\n}\n')
def main():
    BF = PUB / 'data/battlefield.json'; bf = json.loads(BF.read_text()); bf['groundMin'], bf['feetBottom'], bf['fieldTop'] = GMIN, FEET, FTOP; MF = PUB / 'assets/manifest.json'; man = json.loads(MF.read_text())
    for art in ARTS:
        src = Path('/tmp/bg') / f'{art.replace("-", "_")}.png'; im = Image.open(src).convert('RGB'); assert im.size == (1920, 1080); B = PUB / 'assets/bg'; th = im.crop((120, 40, 1800, 820)).resize((560, 260), Image.LANCZOS)
        put(im, B / f'bg-{art}.webp', lossless=True, method=6, quality=100); put(th, B / f'thumb-{art}.jpg', quality=88); (B / f'bg-{art}.jpg').unlink(missing_ok=True)      # 도트라 무손실 webp가 jpg보다 작고 깨끗함
        M = PUB / 'assets/m/bg'; put(im.resize((960, 540), Image.NEAREST), M / f'bg-{art}.webp', lossless=True, method=6, quality=100); (M / f'bg-{art}.jpg').unlink(missing_ok=True); put(th.resize((280, 130), Image.LANCZOS), M / f'thumb-{art}.jpg', quality=86); man['images'][f'bg-{art}'] = f'assets/bg/bg-{art}.webp'
        rgb = np.array(im.resize((1280, 720), Image.LANCZOS)); bf['ground'][art] = GROUND; e = bf['landmarks'].setdefault(art, {})
        for kind in RIM:
            m = np.array(Image.open(str(src).replace('.png', f'-{kind}.png')).convert('L').resize((1280, 720), Image.BOX)) >= 128; ys, xs = np.nonzero(m); x0, x1, y0, y1 = max(0, xs.min() - 6), min(1280, xs.max() + 7), max(0, ys.min() - 6), min(720, ys.max() + 7); m = m[y0:y1, x0:x1]; dark = ring(m, 2); rim = ring(m | dark, 2); body, glow = np.zeros((*m.shape, 4), np.uint8), np.zeros((*m.shape, 4), np.uint8)
            body[m, :3] = rgb[y0:y1, x0:x1][m]; body[m, 3] = 255; body[dark] = (*DARK, 255); glow[rim] = (*RIM[kind], 255); put(Image.fromarray(body).quantize(256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE), B / f'lm/{art}-{kind}.png', optimize=True); put(Image.fromarray(glow), B / f'lm/{art}-{kind}-rim.png', optimize=True)
            e[kind] = dict(x=int(x0), y=int(y0), w=int(x1 - x0), h=int(y1 - y0), base=int(y0 + np.nonzero(m.any(1))[0].max()))
        print(art, os.path.getsize(B / f'bg-{art}.webp') // 1024, 'KB', e)
    write_bf(bf, BF); MF.write_text(MT(man))
if __name__ == '__main__': main()
