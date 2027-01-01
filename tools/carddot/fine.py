"""촘촘한 도트(2026-12-25 "이 품질로 전부 가자"): make.py와 같은 원화·종별 설정으로 칸을 2배 촘촘하게(어른 184칸·영물 212칸·키메라 208칸).
쓰는 법: python3 tools/carddot/fine.py <이름…>  이름 = wolf · wolf_spirit · auto_ant_bear …  → art-src/card_art/fine/<이름>.png
눈은 원화를 그대로 옮기되, EYE2(칸 그림)에 적은 것은 손으로 찍음"""
import os, sys; sys.dont_write_bytecode = True
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); import numpy as np, cv2, dot, make as M, facevar as V
OUT = os.path.join(M.ROOT, 'art-src', 'card_art', 'fine'); F = 2
COL = {**M.C, 'K': (0x1c, 0x10, 0x12), 'r': (0x8a, 0x36, 0x2a), 'p': (0xc8, 0x66, 0x50), 'b': (0x3a, 0xa0, 0xd0), 'B': (0x24, 0x60, 0xa8), 'g': (0xd8, 0x94, 0x30), 'd': (0x7a, 0x3a, 0x18)}
RED = ((0x8c, 0x26, 0x2c), (0xe0, 0x74, 0x78), (0xf8, 0xf0, 0xe4))      # 입속·혀·이빨 색은 모두에게(입 벌리는 동작에 씀)
# 졸개: (배경 빼는 법, 키(칸), 가는 부분 살리기). 동물 어른이 184칸
FOE = {'normal': ('green', 164), 'fast': ('green', 160), 'bat': ('green', 128, 'thin'), 'skeleton': ('green', 186), 'tough': ('cyan', 216), 'healer': ('cyan', 170), 'zombie': ('cyan', 180), 'miniboss': ('cyan', 196),
       'swarm': ('green', 118, 'thin'), 'flying': ('green', 150, 'thin'), 'ghost': ('green', 156), 'wisp': ('green', 150), 'burr': ('cyan', 156, 'thin'), 'pumpkin': ('cyan', 190), 'cactus': ('cyan', 184), 'toad': ('cyan', 150),
       'snowman': ('green', 172), 'salamander': ('green', 130), 'imp': ('green', 164), 'gargoyle': ('green', 176), 'pinecone': ('green', 156), 'miner': ('green', 156), 'mud': ('green', 176), 'scorpion': ('green', 150)}
DEN = {'en_tough': 1.6, 'en_mud': 1.7, 'en_zombie': 1.6}      # 졸개는 화면에서 동물보다 크게 나오므로 그만큼 더 촘촘히 찍음(2026-12-29 "도트 해상도 … 지금 톤이 안맞아"): 화면에 놓인 점 하나의 크기가 동물과 같아짐
den = lambda n: DEN.get(n, 1.85) if n.startswith('en_') else 1.
at = lambda v, k: (np.asarray(v, float) - 2) * k + 2      # 바깥선 두 칸은 그대로 두고 자리만 늘림
def big_face(f, k): return f if k == 1 else {**f, **({'eyes': [(*at(e[:2], k), e[2] * k, e[3] * k, e[4]) for e in f['eyes']]} if 'eyes' in f else {}), **({'mouth': [tuple(at(m, k)) for m in f['mouth']], 'depth': f['depth'] * k} if 'mouth' in f else {})}
TINT = {'wolf': (.94, .95, 1.17)}      # 새끼 원화의 털빛을 어른 쪽으로(노란 눈은 그대로)
def source(n):
    """원화와 자름·설정"""
    A = os.path.join(M.ROOT, 'art-src', 'card_art')
    if n.endswith(('_baby', '_teen')):      # 어린·성장기: 자주 배경으로 받음. 성체 키의 56%·78%(도트 크기는 같음)
        sp, st = n.rsplit('_', 1); g = .56 if st == 'baby' else .78; thin = sp in M.THIN; a, al = dot.cut(os.path.join(A, 'young', n + '.webp'), 'magenta' if sp in ('frog', 'grasshopper') else 'mag', thin=thin); a = a * (np.array(TINT[sp]) * (1 - (a.max(2) - a.min(2) > 70)[..., None]) + (a.max(2) - a.min(2) > 70)[..., None]) if sp in TINT else a; a = np.clip(a, 0, 255).astype(np.float32); mw, mh = round(M.WIDE.get(sp, M.W) * g), round(M.H * g); p = min(.5, M.POP.get(sp, .5)); must = M.MUST.get(sp, ()); e = M.EDGE.get(sp, 0)
    elif n.startswith('en_'):      # 졸개: foe/<이름>.webp, 키는 종류마다 다름(FOE = 칸 높이)
        g = FOE[n[3:]]; key, tall = g[:2]; thin = 'thin' in g; a, al = dot.cut(os.path.join(A, 'foe', n[3:] + '.webp'), key, thin=thin); mw, mh = 120, tall // 2; p = .5; must = (); e = 0
    elif os.path.exists(os.path.join(A, f'{n}_closed.webp')) or n.endswith('_spirit'):
        sp = n.replace('_spirit', ''); s = n.endswith('_spirit'); thin = sp in M.THIN; a, al = dot.cut(os.path.join(A, n + ('' if s else '_closed') + '.webp'), M.KEY.get(n, 'green'), thin=thin, tol=M.TOL.get(n, 12)); mw, mh = (M.SW, M.SH) if s else (M.WIDE.get(sp, M.W), M.H); p = M.POP.get(n, .4 if s else .6); must = M.MUST.get(n, ()); e = M.EDGE.get(n, 0)
    else:
        thin = M.CTHIN(n); key = 'mag' if n in MAG2 else 'magenta' if n in MAG else 'green'; a, al = dot.cut(os.path.join(A, 'chimera', n + '.webp'), key, flip=n in M.CFLIP, thin=thin, tol=M.CTOL.get(n, 12)); mw, mh = M.CW, M.CH; p = M.CPOP.get(n, .4); must = M.CMUST.get(n, ()); e = M.CEDGE.get(n, 0)
    h, w = al.shape; k = mh if w * mh / h <= mw else round(mw * h / w)
    if n in M.CUT: al = al.astype(np.float32).copy(); cv2.fillPoly(al, [np.array([[(float(v) - 2) * h / k for v in q.split(',')] for q in M.CUT[n].split()]).round().astype(np.int32)], 0.)
    return a, al, k, p, must, e, thin
sub = lambda n: 8 if den(n) == 1 else 5      # 한 칸을 몇으로 나누어 볼지(촘촘할수록 원화 화소가 적어 덜 나눠도 됨)
cells = lambda n, k: int(round(k * F * den(n)))      # 세로 칸 수
def base(n):
    a, al, k, p, must, e, thin = source(n)
    if p: a = dot.pop(a, al, p)
    return a, al, k, dot.palette(a, al, n=26, must=(*must, *RED, M.C['Y'], *PAL.get(n, ()))), e, thin
def soft(n, o, pal):
    """몸에 흰 실금으로 남는 반짝임(CSOFT)을 어두운 색으로. 눈 둘레는 그대로"""
    if n in SPECK:      # 어두운 짐승의 흰 테두리 부스러기: 둘레가 어두운데 혼자 밝은 칸을 둘레 색으로
        L = dot.lab(pal)[:, 0]; ok = np.zeros(o.shape, bool); yy, xx = np.mgrid[0:o.shape[0], 0:o.shape[1]]; f = FACES.get(n, {}); o = o.copy()
        for x, y, rx, ry, t in f.get('eyes', []): ok |= (abs(xx - x) < rx + 4) & (abs(yy - y) < ry + 4)
        for x, y in f.get('mouth') or []: ok |= (abs(xx - x) < 12) & (abs(yy - y) < 16)
        for _ in range(3):
            br = (o > 0) & (L[np.maximum(o, 0)] > 58); w = cv2.blur(br.astype(np.float32), (7, 7)); a = cv2.blur((o >= 0).astype(np.float32), (7, 7)); z = br & ~ok & (w < .42 * a)
            for y, x in zip(*np.nonzero(z)):
                q = o[max(0, y - 2):y + 3, max(0, x - 2):x + 3].ravel(); q = q[(q > 0) & (L[np.maximum(q, 0)] <= 58)]
                if len(q): o[y, x] = np.bincount(q).argmax()
        return o
    if n not in M.CSOFT: return o
    L = dot.lab(pal)[:, 0]; yy, xx = np.mgrid[0:o.shape[0], 0:o.shape[1]]; ok = np.zeros(o.shape, bool)
    for x, y, rx, ry, t in FACES.get(n, {}).get('eyes', []): ok |= (abs(xx - x) < rx + 3) & (abs(yy - y) < ry + 3)
    top = L.argsort()[::-1]; lim = np.sort(L[np.unique(o[o > 0])])[-4]; z = (o > 0) & (L[np.maximum(o, 0)] > lim) & ~ok; o = o.copy()
    for _ in range(4):
        for y, x in zip(*np.nonzero(z)):
            q = o[max(0, y - 1):y + 2, max(0, x - 1):x + 2].ravel(); q = q[(q > 0) & (L[np.maximum(q, 0)] <= lim)]
            if len(q): o[y, x] = np.bincount(q).argmax(); z[y, x] = False
    return o
def glint(n, o, pal):
    """어린·성장기 눈의 반짝임: 작은 눈이 까만 점으로 뭉치지 않게 왼쪽 위에 흰 점, 어린 눈에는 아래쪽에 밝은 눈동자빛"""
    if not n.endswith(('_baby', '_teen')): return
    for x, y, rx, ry, t in FACES.get(n, {}).get('eyes', []):
        x, y = int(round(x)), int(round(y)); big = n.endswith('_baby')
        if rx >= 3: dot.eye(o, pal, x - 2, y - (3 if big else 2), ['ww', 'ww'] if big else ['ww'], COL)
        else: dot.eye(o, pal, x - 1, y - 2, ['w', 'w'], COL)
        if big and rx >= 4: dot.eye(o, pal, x, y + 2, ['g.', '.g'][:1] if ry < 5 else ['gg'], COL)
def faces(n, L, U=5):
    """표정을 바꾼 도트 여러 장(그림 크기·자리는 그대로). L = [(입 0~3, 눈 감음)…]. 얼굴 둘레만 잘라 빠르게"""
    a, al, k, pal, e, thin = base(n); f = FACES[n]; o0 = dot.dots(a, al, pal, cells(n, k), sub=sub(n), inkw=1.5, line=2, small=5, sharp=.6, thin=thin, edge=e * .6); o0 = soft(n, o0, pal); H, W = o0.shape[0] - 4, o0.shape[1] - 4; yy, xx = np.mgrid[0:H + 4, 0:W + 4]; E = f.get('eyes', []); M0 = np.array(f['mouth'], float) if f.get('mouth') is not None else None; d = f.get('depth', 9)
    for x, y, rows in EYE2.get(n, []): dot.eye(o0, pal, x, y, rows, COL)
    glint(n, o0, pal)
    P = [(x - rx - 3, y - ry - 3) for x, y, rx, ry, t in E] + [(x + rx + 3, y + ry + 3) for x, y, rx, ry, t in E]
    if M0 is not None: LL = np.hypot(*(M0[-1] - M0[0])); P += [(M0[:, 0].min() - 8, M0[:, 1].min() - 6), (M0[:, 0].max() + 8 + LL * .35, M0[:, 1].max() + d * 2.8 + LL * .75)]
    P = np.array(P); q = 10; x0, y0 = np.maximum(0, np.floor(P.min(0) - 2 - q)).astype(int); x1 = min(W, int(P[:, 0].max() + q)); y1 = int(P[:, 1].max() + q)
    big = cv2.resize(a.astype(np.float32), (W * U, H * U), interpolation=cv2.INTER_AREA if al.shape[0] > H * U else cv2.INTER_CUBIC); bl = np.clip(cv2.resize(al.astype(np.float32), (W * U, H * U), interpolation=cv2.INTER_AREA), 0, 1); t = max(0, y1 - H); big = cv2.copyMakeBorder(big, 0, t * U, 0, 0, cv2.BORDER_REPLICATE); bl = cv2.copyMakeBorder(bl, 0, t * U, 0, 0, cv2.BORDER_CONSTANT, value=0)
    A, B = big[y0 * U:y1 * U, x0 * U:x1 * U], bl[y0 * U:y1 * U, x0 * U:x1 * U]; out = []
    for jaw, shut in L:
        a2, b2 = A.copy(), B.copy(); R = np.zeros(o0.shape, bool)
        if shut and E:
            a2, b2 = V.lids(a2, b2, U, [(x - x0, y - y0, rx, ry, r) for x, y, rx, ry, r in E])
            for x, y, rx, ry, r in E: R |= ((xx - x) / (rx * 1.4 + 3)) ** 2 + ((yy - y) / (ry * 1.5 + 3)) ** 2 < 1
        if jaw and M0 is not None: a2, b2 = V.mouth(a2, b2, U, M0 - (x0, y0), d, (0, 13, 26, 40)[jaw] * f.get('gape', 1), f.get('kind', 'fang')); R |= (xx > M0[:, 0].min() - 4) & (xx < M0[:, 0].max() + 6 + LL * .3) & (yy > M0[:, 1].min() - 3) & (yy < M0[:, 1].max() + d * 2.4 + LL * .7)
        z = dot.dots(a2, b2, pal, y1 - y0, sub=sub(n), inkw=1.5, line=2, small=5, sharp=.6, thin=thin, edge=e * .6); o = o0.copy(); G = np.full((H + 4 + t, W + 4), -1, z.dtype); G[y0:y0 + z.shape[0], x0:x0 + z.shape[1]] = z; G = G[:H + 4]; I = np.zeros_like(R); I[y0 + 4:min(H + 4, y1), x0 + 4:x1 + (4 if x1 == W else 0)] = True; o = np.where(R & I, G, o0); out.append(dot.paint(o, pal))
    return out
def face(n, jaw=0, shut=False): return faces(n, [(jaw, shut)])[0]
def draw(n, eyes=True):
    a, al, k, pal, e, thin = base(n); o = soft(n, dot.dots(a, al, pal, cells(n, k), sub=sub(n), inkw=1.5, line=2, small=5, sharp=.6, thin=thin, edge=e * .6), pal)
    for x, y, rows in EYE2.get(n, []) if eyes else []: dot.eye(o, pal, x, y, rows, COL)
    if eyes: glint(n, o, pal)
    return dot.paint(o, pal)
MAG, MAG2, EYE2, PAL, FACES = set(), set(), {}, {}, {}
SPECK = ('auto_bighorn_crow', 'auto_bear_crow', 'auto_bison_crow', 'auto_crow_dog', 'auto_crow_rabbit', 'auto_crow_frog', 'auto_ant_crow', 'auto_crow_rooster', 'auto_crow_grasshopper', 'crow')
from fine_eyes import *      # 손으로 찍은 눈·코
MAG = MAG - M.FZ.IDS; MAG2 = (MAG2 - M.FZ.IDS) | set(M.FZ.MAGENTA); EYE2 = {k: v for k, v in EYE2.items() if k not in M.FZ.IDS}; PAL = {k: v for k, v in PAL.items() if k not in M.FZ.IDS}; SPECK = tuple(n for n in SPECK if n not in M.FZ.IDS)
sys.path.insert(0, os.path.join(HERE, '..', 'alive')); import specs
for _n in specs.FINE:
    if specs.face(_n): FACES[_n] = big_face(specs.face(_n), den(_n))
if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for n in sys.argv[1:]: im = draw(n); im.save(os.path.join(OUT, n + '.png')); print(n, im.size, flush=True)
