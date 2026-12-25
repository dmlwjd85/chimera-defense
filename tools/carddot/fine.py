"""촘촘한 도트(2026-12-25 "이 품질로 전부 가자"): make.py와 같은 원화·종별 설정으로 칸을 2배 촘촘하게(어른 184칸·영물 212칸·키메라 208칸).
쓰는 법: python3 tools/carddot/fine.py <이름…>  이름 = wolf · wolf_spirit · auto_ant_bear …  → art-src/card_art/fine/<이름>.png
눈은 원화를 그대로 옮기되, EYE2(칸 그림)에 적은 것은 손으로 찍음"""
import os, sys; sys.dont_write_bytecode = True
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); import numpy as np, cv2, dot, make as M, facevar as V
OUT = os.path.join(M.ROOT, 'art-src', 'card_art', 'fine'); F = 2
COL = {**M.C, 'K': (0x1c, 0x10, 0x12), 'r': (0x8a, 0x36, 0x2a), 'p': (0xc8, 0x66, 0x50), 'b': (0x3a, 0xa0, 0xd0), 'B': (0x24, 0x60, 0xa8), 'g': (0xd8, 0x94, 0x30), 'd': (0x7a, 0x3a, 0x18)}
RED = ((0x8c, 0x26, 0x2c), (0xe0, 0x74, 0x78), (0xf8, 0xf0, 0xe4))      # 입속·혀·이빨 색은 모두에게(입 벌리는 동작에 씀)
def source(n):
    """원화와 자름·설정"""
    A = os.path.join(M.ROOT, 'art-src', 'card_art')
    if os.path.exists(os.path.join(A, f'{n}_closed.webp')) or n.endswith('_spirit'):
        sp = n.replace('_spirit', ''); s = n.endswith('_spirit'); thin = sp in M.THIN; a, al = dot.cut(os.path.join(A, n + ('' if s else '_closed') + '.webp'), M.KEY.get(n, 'green'), thin=thin, tol=M.TOL.get(n, 12)); mw, mh = (M.SW, M.SH) if s else (M.WIDE.get(sp, M.W), M.H); p = M.POP.get(n, .4 if s else .6); must = M.MUST.get(n, ()); e = M.EDGE.get(n, 0)
    else:
        thin = M.CTHIN(n); key = 'magenta' if n in MAG else 'green'; a, al = dot.cut(os.path.join(A, 'chimera', n + '.webp'), key, flip=n in M.CFLIP, thin=thin, tol=M.CTOL.get(n, 12)); mw, mh = M.CW, M.CH; p = M.CPOP.get(n, .4); must = M.CMUST.get(n, ()); e = M.CEDGE.get(n, 0)
    h, w = al.shape; k = mh if w * mh / h <= mw else round(mw * h / w)
    if n in M.CUT: al = al.astype(np.float32).copy(); cv2.fillPoly(al, [np.array([[(float(v) - 2) * h / k for v in q.split(',')] for q in M.CUT[n].split()]).round().astype(np.int32)], 0.)
    return a, al, k, p, must, e, thin
def base(n):
    a, al, k, p, must, e, thin = source(n)
    if p: a = dot.pop(a, al, p)
    return a, al, k, dot.palette(a, al, n=26, must=(*must, *RED, M.C['Y'], *PAL.get(n, ()))), e, thin
def face(n, jaw=0, shut=False):
    """표정을 바꾼 도트(그림 크기·자리는 그대로). jaw 0~3"""
    a, al, k, pal, e, thin = base(n); h, w = al.shape; s = h / (k * F); f = FACES[n]; q = int(round(14 * s)); a = cv2.copyMakeBorder(a, 0, q, 0, 0, cv2.BORDER_REPLICATE).astype(np.float32); al = cv2.copyMakeBorder(al.astype(np.float32), 0, q, 0, 0, cv2.BORDER_CONSTANT, value=0)
    if shut and f.get('eyes'): a, al = V.lids(a, al, s, f['eyes'])
    if jaw and f.get('mouth') is not None: a, al = V.mouth(a, al, s, f['mouth'], f.get('depth', 9), (0, 13, 26, 40)[jaw] * f.get('gape', 1), f.get('kind', 'fang'))
    a, al = a[:h], al[:h]; o = dot.dots(a, al, pal, k * F, inkw=1.5, line=2, small=5, sharp=.6, thin=thin, edge=e * .6)
    for x, y, rows in EYE2.get(n, []) if not shut else []: dot.eye(o, pal, x, y, rows, COL)
    return dot.paint(o, pal)
def draw(n, eyes=True):
    a, al, k, pal, e, thin = base(n); o = dot.dots(a, al, pal, k * F, inkw=1.5, line=2, small=5, sharp=.6, thin=thin, edge=e * .6)
    for x, y, rows in EYE2.get(n, []) if eyes else []: dot.eye(o, pal, x, y, rows, COL)
    return dot.paint(o, pal)
MAG, EYE2, PAL, FACES = set(), {}, {}, {}
from fine_eyes import *      # 손으로 찍은 눈·코
if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for n in sys.argv[1:]: im = draw(n); im.save(os.path.join(OUT, n + '.png')); print(n, im.size, flush=True)
