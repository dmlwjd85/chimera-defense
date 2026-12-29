"""보스 새 원화 → 촘촘한 도트 판(2026-12-29 "적 몬스터 도트 해상도랑 모션 업그레이드").
원화는 옛 시안을 제미나이에 주고 자세 그대로 다시 칠하게 한 것(art-src/card_art/boss/<이름>.webp). 옛 시안을 촘촘하게(Z) 다시 찍은 판 위에 원화를 꼭 맞게 놓고 도트로 바꾼다.
그래서 부위 지도(own)·뼈·자세를 적은 <보스>.py를 그대로 쓴다"""
import os, sys, numpy as np, cv2
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..', '..'); sys.path.insert(0, os.path.join(HERE, '..', '..', 'carddot'))
import dot
from scipy.ndimage import binary_dilation, binary_erosion, distance_transform_edt as edt, label
SUB = 3      # 한 칸을 3×3으로 나누어 봄(원화가 한 칸에 2.8화소쯤)
KEY = {'frost': 'magenta', 'lich': 'magenta', 'witch': 'cyan', 'boar': 'cyan', 'mini': 'cyan'}
FILE = lambda n: os.path.join(ROOT, 'art-src', 'card_art', 'boss', n + '.webp')
def key(a, k):
    """배경색을 빼고(알파) 가장자리에 물든 배경색을 걷음. a = 원화(float RGB)"""
    r, g, b = a[..., 0], a[..., 1], a[..., 2]; over = {'green': g - np.maximum(r, b), 'magenta': np.minimum(r, b) - g, 'cyan': np.minimum(g, b) - r}[k]; bg = np.median(np.concatenate([a[:6].reshape(-1, 3), a[-6:].reshape(-1, 3), a[:, :6].reshape(-1, 3)]), 0)
    d = np.linalg.norm(a - bg, axis=-1); al = np.clip((d - 60) / 110, 0, 1); al[over < 24] = 1; lb, n = label(al > .5, np.ones((3, 3))); c = np.bincount(lb.ravel()); c[0] = 0; body = lb == c.argmax(); al = np.where(binary_dilation(body, iterations=2), al, 0)
    # 배경색이 스민 가장자리: 안쪽의 멀쩡한 색으로
    near = binary_dilation(al < .5, iterations=7) & (al > 0); bad = near & (over > 12); iy, ix = edt(bad | (al < .98), return_distances=False, return_indices=True)
    a = np.where(((al < .98) | bad)[..., None], a[iy, ix], a)
    if k == 'green': a[..., 1] = np.minimum(a[..., 1], np.maximum(a[..., 0], a[..., 2]) + 6)      # 초록 배경을 쓴 보스에는 초록이 없음: 가는 틈에 스민 초록 점을 걷음
    return a, al
def fit(al, own):
    """원화의 몸을 옛 시안의 몸 위에 꼭 맞춤: 원화 → 칸(×SUB) 변환"""
    H, W = own.shape; box = lambda m: (lambda y, x: (x.min(), x.max() + 1, y.min(), y.max() + 1))(*np.nonzero(m)); A, B = box(al > .5), box(own); sx, sy = (B[1] - B[0]) / (A[1] - A[0]), (B[3] - B[2]) / (A[3] - A[2]); s = np.sqrt(sx * sy)
    M = np.array([[s, 0, (B[0] + B[1]) / 2 - s * (A[0] + A[1]) / 2], [0, s, (B[2] + B[3]) / 2 - s * (A[2] + A[3]) / 2]], np.float32); T = cv2.GaussianBlur(own.astype(np.float32), (0, 0), 2.5)
    inv = cv2.invertAffineTransform(M).astype(np.float32); src = cv2.GaussianBlur(al.astype(np.float32), (0, 0), 2.5 / s)
    try: _, inv = cv2.findTransformECC(T, src, inv, cv2.MOTION_AFFINE, (cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_COUNT, 200, 1e-6), None, 5)
    except cv2.error as e: print('맞추기 실패, 네모로만 맞춤', e)
    return inv
def warp(a, al, inv, H, W):
    """칸 판(H×W)의 SUB배 그림으로"""
    S = np.array([[1 / SUB, 0, .5 / SUB - .5], [0, 1 / SUB, .5 / SUB - .5], [0, 0, 1]]); M = (np.vstack([inv, [0, 0, 1]]) @ S)[:2].astype(np.float32); f = cv2.INTER_AREA if False else cv2.INTER_LINEAR; k = dict(flags=f | cv2.WARP_INVERSE_MAP)
    return cv2.warpAffine(a.astype(np.float32), M, (W * SUB, H * SUB), borderMode=cv2.BORDER_REPLICATE, **k), cv2.warpAffine(al.astype(np.float32), M, (W * SUB, H * SUB), borderValue=0, **k)
def load(n):
    from PIL import Image
    return np.asarray(Image.open(FILE(n)).convert('RGB')).astype(np.float32)
def dots(n, own, colors=40, pop=.22, must=(), sharp=.55, under=0):
    """새 원화의 색 번호판(칸)과 색표. 0번 = 먹색. under = 밑그림(팔·무기를 치운 그림 <이름>_p1, _p2 …) 수 → 밑그림마다 (색 번호판, 칸×SUB 그림)"""
    k = KEY.get(n, 'green'); a, al = key(load(n), k); inv = fit(al, own); A, B = warp(a, al, inv, *own.shape); ps = []; put = lambda A, B: dot.dots(A, B, pal, own.shape[0], inkw=1.35, line=0, sub=SUB, small=4, sharp=sharp); up = lambda A, B: dot.pop(A, B, pop, 1.04) if pop else A
    A = up(A, B); pal = dot.palette(A, B, n=colors, must=must)
    for j in range(under): q, ql = key(load(f'{n}_p{j + 1}'), k); Q, QB = warp(q, ql, onto(a, al, q, ql) @ np.vstack([inv, [0, 0, 1]]), *own.shape); Q = up(Q, QB); ps.append((put(Q, QB), Q))
    return put(A, B), pal, A, B, ps
def onto(a, al, q, ql):
    """밑그림을 원화 위에 꼭 맞춤(둘 다 그대로인 데만 보고): 원화 자리 → 밑그림 자리"""
    s = 3; f = lambda x, m: cv2.resize(np.where(m[..., None] > .5, x, 128).astype(np.float32), None, fx=1 / s, fy=1 / s, interpolation=cv2.INTER_AREA); sz = al.shape[::-1]; r = ql.shape[1] / al.shape[1]; q2, m2 = cv2.resize(q.astype(np.float32), sz), cv2.resize(ql.astype(np.float32), sz); A, Q = f(a, al), f(q2, m2)
    d = cv2.GaussianBlur(np.abs(A - Q).max(-1), (0, 0), 5); ok = (d < 26) & (cv2.resize(al.astype(np.float32), A.shape[1::-1]) > .5); g = lambda x: cv2.GaussianBlur(cv2.cvtColor(x, cv2.COLOR_RGB2GRAY), (0, 0), 1.5); E = np.eye(2, 3, dtype=np.float32)
    try: c, E = cv2.findTransformECC(g(A), g(Q), E, cv2.MOTION_AFFINE, (cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_COUNT, 120, 1e-6), (binary_erosion(ok, iterations=2) * 255).astype(np.uint8), 3); print('  밑그림 맞춤 %.4f' % c, np.round(E, 4).tolist(), '같은 자리', round(float(ok.mean()), 2))
    except cv2.error as e: print('  밑그림 맞추기 실패: 그대로 둠', e)
    E = E.astype(np.float64); E[:, 2] = E[:, 2] * s + (s - 1) / 2 * (1 - E[:, :2].sum(1)); return np.array([[r, 0], [0, ql.shape[0] / al.shape[0]]]) @ E
def merge(o, lb, ids, k):
    """부위 k의 조각들(lb 번호 ids)을 둘레에 가장 많이 맞닿은 다른 부위로"""
    from scipy.ndimage import find_objects
    B = find_objects(lb)
    for t in ids:
        q = tuple(slice(max(0, w.start - 1), w.stop + 1) for w in B[t - 1]); m = lb[q] == t; nb = o[q][binary_dilation(m, iterations=1) & ~m]; nb = nb[(nb >= 0) & (nb != k)]
        if len(nb): o[q][m] = np.bincount(nb).argmax()
def snap(A, own, body, e=5):
    """부위 지도의 경계를 새 원화의 먹선과 색 경계에 맞춤: 옛 경계 둘레 e칸 띠만 물길 나누기로 다시 나눔. A = 칸×SUB배 원화"""
    from scipy.ndimage import grey_dilation
    big = lambda z: np.repeat(np.repeat(z, SUB, 0), SUB, 1); n = int(own.max()) + 1; mk = np.zeros(own.shape, np.int32); y0, y1, x0, x1 = (lambda y, x: (max(0, y.min() - 2), y.max() + 3, max(0, x.min() - 2), x.max() + 3))(*np.nonzero(body))
    for i in range(n):
        q = (own == i) & body
        if not q.any(): continue
        oth = body & ~q; d = edt(~oth) if oth.any() else np.full(q.shape, 99.); d = np.where(q, d, 0); top = grey_dilation(d[y0:y1, x0:x1], size=(2 * e + 1, 2 * e + 1)); t = np.zeros_like(d); t[y0:y1, x0:x1] = top; mk[q & ((d > e) | ((d >= .62 * t) & (d > 1)))] = i + 1
    G = big(mk).copy(); out = ~big(body); G[out] = 99; im = cv2.bilateralFilter(cv2.cvtColor(np.clip(A, 0, 255).astype(np.uint8), cv2.COLOR_RGB2LAB), 5, 18, 2); z = cv2.watershed(np.ascontiguousarray(im), G); i = edt((z <= 0) | (z == 99), return_distances=False, return_indices=True); z = z[i[0], i[1]]
    H, W = own.shape; c = np.stack([(z == k + 1).reshape(H, SUB, W, SUB).sum((1, 3)) for k in range(n)], -1).argmax(-1); o = np.where(body, c, -1)
    for k in range(n):      # 떨어진 부스러기는 맞닿은 부위로
        lb, m = label(o == k, np.ones((3, 3))); ct = np.bincount(lb.ravel()); ct[0] = 0; merge(o, lb, np.nonzero((ct > 0) & (ct < 40) & (ct < .5 * ct.max()) | (ct > 0) & (ct < 220) & (ct < .03 * ct.max()))[0], k)
    return o
