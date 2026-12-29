"""보스 새 원화의 도트 한 장 → 도감·이야기·전투 준비 화면의 얼굴 그림 public/assets/units/enemy-<이름>.png (2026-12-29)
쓰는 법: python3 tools/dotpaint/boss/portrait.py [보스 …]"""
import os, sys
os.environ.setdefault('DOT_Z', '3.6'); HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import importlib, numpy as np, newart as N
from PIL import Image
ALL = ['boar', 'mini', 'frost', 'bat', 'bone', 'lich', 'lava', 'witch', 'knight', 'gate', 'mole', 'shadow', 'overlord', 'destroyer']; ID = lambda n: {'mini': 'miniboss', 'overlord': 'overlord', 'destroyer': 'destroyer'}.get(n, 'boss_' + n)
def make(n):
    g = importlib.import_module({'mini': 'boar'}.get(n, n) + '_still').g; o, pal, *_ = N.dots(n, g.k >= 0); P = np.array(pal, np.uint8); ys, xs = np.nonzero(o >= 0); o = o[ys.min():ys.max() + 1, xs.min():xs.max() + 1]; h, w = o.shape; S = max(w, h) + 16; im = np.zeros((S, S, 4), np.uint8); x, y = (S - w) // 2, S - 8 - h; q = im[y:y + h, x:x + w]; m = o >= 0; q[m, :3] = P[o[m]]; q[m, 3] = 255
    p = os.path.join(N.ROOT, 'public', 'assets', 'units', f'enemy-{ID(n)}.png'); k = np.zeros((S, S), np.uint8); k[y:y + h, x:x + w][m] = o[m] + 1; a = Image.fromarray(k, 'P'); a.putpalette([0, 0, 0] + [int(v) for c in P for v in c]); a.save(p, transparency=0, optimize=True); print(n, S, f'{os.path.getsize(p) // 1024}KB', flush=True)
if __name__ == '__main__':
    for n in sys.argv[1:] or ALL: make(n)
