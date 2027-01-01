"""관절을 찍어 둔 도트 한 장 → 부위·이음매 무게 → 자세마다 몸 전체를 다시 찍기.
네발(quad) 자세 값은 tools/sculpt/quad.py와 같음(늑대 동작을 그대로 씀). 뼈 길이는 늘 같고, 그림을 자르거나 두 장을 섞지 않음."""
import ctypes, os, sys, numpy as np
from scipy.ndimage import binary_opening, distance_transform_edt, label
import dotimg as D
HERE = os.path.dirname(os.path.abspath(__file__))
def _lib():
    so = '/tmp/alive_warp.so'
    if not os.path.exists(so) or os.path.getmtime(so) < os.path.getmtime(os.path.join(HERE, 'warp.c')): os.system(f'gcc -O3 -march=native -ffast-math -shared -fPIC -o {so} {HERE}/warp.c -lm')
    return ctypes.CDLL(so)
LIB = _lib(); P = lambda a: a.ctypes.data_as(ctypes.c_void_p)
def pts(t): return np.array([[float(v) for v in q.split(',')] for q in t.split()])
def parse(t):
    """'종류 | hip 34,50 | chest … | r torso 13 17 …'"""
    f = [x.strip() for x in t.split('|')]; o = {'kind': f[0], 'r': {}}
    for x in f[1:]:
        k, v = x.split(None, 1)
        if k == 'r': n, *w = v.split(); o['r'][n] = [float(i) for i in w]
        else: o[k] = pts(v) if ',' in v else v
    return o
def rot(p, c, a): a = np.radians(a); d = np.asarray(p, float) - c; cs, sn = np.cos(a), np.sin(a); return np.stack([d[..., 0] * cs + d[..., 1] * sn, -d[..., 0] * sn + d[..., 1] * cs], -1) + c      # 화면 좌표(y 아래)에서 +각 = 반시계(앞이 들림)
LEN = {'torso', 'neck', 'head', 'f', 'ff', 'fn', 'h', 'hn', 'hf', 'm', 'mn', 'mf', 'tail', 'fan', 'coil', 'wn', 'wf', 'x1', 'x2', 'x3', 'x4', 'x5', 'x6'}      # 길이로 적은 굵기 값. 나머지 r 값은 비율·각도라 그대로
def scale(J, k):
    """관절을 k배 촘촘한 그림에 맞춤(바깥선 2칸은 그대로)"""
    o = {'kind': J['kind'], 'r': {n: list(np.array(v) * (k if n in LEN else 1)) for n, v in J['r'].items()}}; o['r']['unit'] = [J['r'].get('unit', [1])[0] * k]
    if 'jaw' in J['r']: q = J['r']['jaw']; o['r']['jaw'] = [q[0] * k, q[1] * k - 1, *q[2:]]
    for n, v in J.items():
        if n not in o: o[n] = (v - 2) * k + 2 if isinstance(v, np.ndarray) and n not in ('eyes',) else v
    return o
class M:
    """평면 변환: q = A p + t"""
    def __init__(s, A=None, t=None): s.A = np.eye(2) if A is None else A; s.t = np.zeros(2) if t is None else np.asarray(t, float)
    def __call__(s, p): return np.asarray(p, float) @ s.A.T + s.t
    def then(s, c, a, k=1.0, move=(0, 0)):
        """이 뼈를 따라 움직인 뒤, 원래 그림의 점 c를 축으로 a도 더 돌림(부모 좌표에서)"""
        a = np.radians(a); R = np.array([[np.cos(a), np.sin(a)], [-np.sin(a), np.cos(a)]]) * k; c2 = s(c); A = R @ s.A; return M(A, c2 + np.asarray(move, float) - A @ np.asarray(c, float))
def bone(a0, b0, a1, b1):
    """a0→b0 뼈를 a1→b1로(길이가 조금 다르면 그만큼만 늘임)"""
    u, v = b0 - a0, b1 - a1; k = np.hypot(*v) / max(1e-6, np.hypot(*u)); t = np.arctan2(v[1], v[0]) - np.arctan2(u[1], u[0]); c, s = np.cos(t), np.sin(t); n = u / max(1e-6, np.hypot(*u)); R = np.array([[c, -s], [s, c]]); A = R @ (np.eye(2) + (k - 1) * np.outer(n, n)); return M(A, a1 - A @ a0)
def ik(a, c, l1, l2, side, floor=None):
    """두 마디 다리. floor: 가운데 관절이 이 높이 아래로 내려가면(=땅속) 조금씩 앞쪽(보는 쪽)으로 굽은 것으로 보고 두 마디를 짧아 보이게(많아야 .78배)"""
    if floor is not None:
        for f in np.linspace(1, .78, 12):
            m, e = ik(a, c, l1 * f, l2 * f, side)
            if m[1] <= floor: break
        return m, e
    d = c - a; L = np.hypot(*d); m = (l1 + l2) * .999
    if L > m: c = a + d / L * m; L = m
    L = max(L, abs(l1 - l2) + 1e-3); u = (c - a) / max(1e-6, np.hypot(*(c - a))); h = (l1 * l1 - l2 * l2 + L * L) / (2 * L); q = np.sqrt(max(0, l1 * l1 - h * h)); n = np.array([-u[1], u[0]]) * side; return a + u * h + n * q, c
def smooth(x): x = np.clip(x, 0, 1); return x * x * (3 - 2 * x)
SIDE = {'f': 1, 'h': -1, 'm': -1}
def MID(q, l):
    """곤충 가운데 다리: 앞뒤 다리의 가운데 값(반대쪽 짝과 같이 디딤)"""
    if l[0] != 'm': return [0, 0, 0, 0]
    a, b = q.get('ff' if l == 'mn' else 'fn', [0] * 4), q.get('hf' if l == 'mn' else 'hn', [0] * 4); return [(u + v) / 2 for u, v in zip((list(a) + [0] * 4)[:4], (list(b) + [0] * 4)[:4])]
#      # 앞다리 팔꿈치는 뒤로, 뒷다리 무릎은 앞으로
def snap(r, src, e):
    """부위 경계를 원화의 먹선과 색 경계에 맞춤(2026-12-29 졸개를 촘촘히 다시 찍으며): 손으로 그은 다각형 둘레 e칸 띠만 물길 나누기로 다시 나눔. src = (원화, 투명도)"""
    import cv2
    Q = 3; H, W = r.H - 4, r.W - 4; im = cv2.resize(np.clip(src, 0, 255).astype(np.uint8), (W * Q, H * Q), interpolation=cv2.INTER_AREA); L = r.L; m = r.b >= 0; big = lambda z: np.repeat(np.repeat(z[2:-2, 2:-2], Q, 0), Q, 1); lay = [r.B[q][4] for q in r.names]; mk = np.zeros(L.shape, np.int32); sure = mk.copy(); n = len(r.layers)
    for i, l in enumerate(r.layers):
        q = L == i; oth = m & ~q
        if q.any(): d = distance_transform_edt(~oth) if oth.any() else np.full(q.shape, 99.); core = r.C[[j for j in range(len(lay)) if lay[j] == l]].min(0) < (.42 if l != 'body' else .3); mk[q & ((d > e) | (core & (d > 1)))] = i + 1
    for k in r.J:
        if k[0] == '=' and k[-1] == '!':      # '=x1! 다각형' = 이 안은 꼭 그 부위
            mk[r.inpoly(k) & m] = r.layers.index(k[1:-1].split('.')[0]) + 1
            sure[r.inpoly(k) & m] = r.layers.index(k[1:-1].split('.')[0]) + 1
    G = big(mk).copy(); out = ~big(m); G[out] = 99; lab = cv2.bilateralFilter(cv2.cvtColor(im, cv2.COLOR_RGB2LAB), 5, 18, 2); z = cv2.watershed(np.ascontiguousarray(lab), G); iy, ix = distance_transform_edt((z <= 0) | (z == 99), return_distances=False, return_indices=True); z = z[iy, ix]; dark = (lab[..., 0] < 62) & ~out
    for i in range(1, n):      # 경계의 먹선은 앞에 온 부위의 것
        f = z == i + 1
        if f.any(): z[(distance_transform_edt(~f) <= Q * .45 * r.u) & dark & (z < i + 1) & (z > 0)] = i + 1
    c = np.stack([(z == i + 1).reshape(H, Q, W, Q).sum((1, 3)) for i in range(n)], -1).argmax(-1); N = L.copy(); N[2:-2, 2:-2] = np.where(m[2:-2, 2:-2], c, L[2:-2, 2:-2]); N[~m] = -1
    for i in range(n):      # 떨어진 부스러기는 맞닿은 부위로
        lb, k = label(N == i, np.ones((3, 3))); ct = np.bincount(lb.ravel()); ct[0] = 0
        for t in range(1, k + 1):
            if ct[t] == ct.max() or ct[t] > .12 * ct.max(): continue
            q = lb == t
            if (sure[q] == i + 1).mean() > .4: continue      # 앞에 온 팔·무기가 끊어 놓았어도 손으로 못박은 데는 그대로
            nb = N[D.grow(q, 1) & ~q]; nb = nb[(nb >= 0) & (nb != i)]
            if len(nb): N[q] = np.bincount(nb).argmax()
    return N
class Rig:
    LIMB = ('fn', 'ff', 'hn', 'hf', 'mn', 'mf'); FAR = ('ff', 'hf', 'mf'); EXT = ('wn', 'wf', 'x1', 'x2', 'x3', 'x4', 'x5', 'x6')
    def __init__(s, path, spec, faces=None, k=1, art=None):
        s.art = art      # 졸개: 원화(경계를 맞출 때 씀)
        s.o, s.cols = D.load(path); s.b = D.strip(s.o); s.J = J = parse(spec) if k == 1 else scale(parse(spec), k)
        if J['kind'] == 'serp': J.setdefault('hip', J['coil'][1:2]); J.setdefault('chest', J['x1'][:1]); J.setdefault('neck', J['x1'][-1:])      # 다리 없는 몸: 똬리(coil) 마디들 + 목(x1) 사슬
        s.H, s.W = s.b.shape; s.u = J['r'].get('unit', [1])[0]; s.k = s.u * J['r'].get('gait', [1])[0]; s.S = 8 if s.u < 1.5 else 4      # unit: 칸이 몇 배 촘촘한지(1 = 세로 110칸 안팎)
        V = {}
        for q, im in (faces or {}).items():      # 표정 그림(입 1~3, 눈 감음 z0~z2): 같은 색표로 읽어 둠
            v, vc = D.load(im); ix = []
            for col in vc:
                if col not in s.cols and len(s.cols) < 32: s.cols = s.cols + [col]
                ix.append(s.cols.index(col) if col in s.cols else int(np.argmin([sum((int(a) - int(b)) ** 2 for a, b in zip(c[:3], col[:3])) for c in s.cols])))      # 색은 32개까지. 넘치면 가장 가까운 색으로
            V[q] = np.where(v >= 0, np.array(ix)[np.maximum(v, 0)], -1).astype(np.int8)
        s.cols = s.cols[:32]
        s.dark = D.darker(s.cols); s.lit = np.array([sum(c[:3]) > 170 for c in s.cols]); s.build();      # lit: 가려진 곳을 채울 때 외곽선·주름 색은 빼고 고름

        nh = distance_transform_edt(s.L != s.layers.index('head')) < 14 * s.u if 'head' in s.layers else np.ones_like(s.b, bool)      # 표정은 머리 둘레만
        he = s.L == s.layers.index('head') if 'head' in s.layers else np.ones_like(s.b, bool); lim = np.isin(s.L, [i for i, l in enumerate(s.layers) if l not in ('head', 'body')])      # 얼굴에서 떨어진 다리·꼬리 칸은 표정 그림이 조금 달라도 다리 그대로(머리를 따라가 부스러기가 되지 않게)
        for q, v in V.items():
            v = np.where(nh, D.strip(v), s.b); d = (v != s.b) & (v >= 0) & ~he; lb, k = label(d, np.ones((3, 3))); near = np.unique(lb[D.grow(he, 1) & d]); far = d & ~np.isin(lb, near[near > 0]); v = np.where(far | (d & lim & (distance_transform_edt(~he) > 3 * s.u)), s.b, v); s.tex(q, v, (v != s.b) & (v >= 0))
        s.src['0'] = s.src['rest']
    # ── 뼈: 이름 → (선분, 굵기 양끝, 겹)
    def bones(s):
        J, r = s.J, s.J['r']; t = r.get('torso', [13, 12, 16]); B = {}; hip, ch, nk, hd = (J[k][0] for k in ('hip', 'chest', 'neck', 'head')); mid = J['loin'][0] if 'loin' in J else (hip + ch) / 2; s.mid = mid
        if J['kind'] == 'serp':      # 똬리는 왼쪽에서 오른쪽으로 이어진 마디, 목은 뿌리에서 머리까지 사슬(마지막 마디 = neckb)
            q = J['coil']; w = np.interp(np.linspace(0, 1, len(q)), np.linspace(0, 1, len(r.get('coil', [34]))), r.get('coil', [34])); s.coil = ['pelvis', 'chestb', 'c2', 'c3', 'c4'][:len(q) - 1]
            for i, n in enumerate(s.coil): B[n] = (q[i], q[i + 1], w[i], w[i + 1], 'body')
            q = np.vstack([J['x1'], hd]); w = np.interp(np.linspace(0, 1, len(q)), np.linspace(0, 1, len(r.get('x1', [28, 18]))), r.get('x1', [28, 18])); s.chain = [f'x1_{i}' for i in range(len(q) - 2)] + ['neckb']
            for i, n in enumerate(s.chain): B[n] = (q[i], q[i + 1], w[i], w[i + 1], 'x1')
            B['headb'] = (hd, J['nose'][0], r.get('head', [13, 8])[0], r.get('head', [13, 8])[-1], 'head')
        r = s.J['r']
        if J['kind'] != 'serp': B['pelvis'] = (hip, mid, t[0], t[1], 'body'); B['chestb'] = (mid, ch, t[1], t[2], 'body'); B['neckb'] = (ch, hd, t[2] * .8, r.get('neck', [11])[0], 'body'); B['headb'] = (hd, J['nose'][0], r.get('head', [13, 8])[0], r.get('head', [13, 8])[-1], 'head')
        for k in s.LIMB:
            if k in J: q = J[k]; w = r.get(k, r.get(k[0], [9, 6, 5, 6] if k[0] == 'f' else [11, 7, 4.5, 5.5])); B.update({k + str(i + 1): (q[i], q[i + 1], w[i], w[i + 1], k) for i in range(3)})
        if 'tail' in J:
            q = J['tail']; w = r.get('tail', [4, 4]); w = np.interp(np.linspace(0, 1, len(q)), np.linspace(0, 1, len(w)), w); B.update({f'tail{i}': (q[i], q[i + 1], w[i], w[i + 1], 'tail') for i in range(len(q) - 1)})
        for k in s.EXT:
            if k in J and not (k == 'x1' and J['kind'] == 'serp'): q = J[k]; w = r.get(k, [8 * s.u]); w = np.interp(np.linspace(0, 1, len(q)), np.linspace(0, 1, len(w)), w); B.update({f'{k}_{i}': (q[i], q[i + 1], w[i], w[i + 1], k) for i in range(len(q) - 1)})
        for i in range(1, len(J.get('fan', []))): w = r.get('fan', [7, 9]); q = J['fan'][0] * .82 + J['fan'][i] * .18; B[f'fan{i}'] = (q, J['fan'][i], w[0], w[1], 'tail')
        return B
    def inpoly(s, k):
        from matplotlib.path import Path
        cy, cx = np.mgrid[0:s.H, 0:s.W] + .5; return Path(s.J[k]).contains_points(np.stack([cx.ravel(), cy.ravel()], -1)).reshape(s.H, s.W)
    def armb(s, l):
        """다리 없는 몸에서 팔·날개가 매달린 목 마디(armb x2 x1_1 …)"""
        v = str(s.J.get('armb', '')).split(); return dict(zip(v[::2], v[1::2])).get(l, s.chain[min(1, len(s.chain) - 1)])
    def build(s):
        J_serp = s.J['kind'] == 'serp'; H, W = s.H, s.W; m = s.b >= 0; yy, xx = np.mgrid[0:H + 1, 0:W + 1].astype(float); s.B = B = s.bones(); names = list(B); s.names = names; s.onhead = str(s.J.get('onhead', '')).split(); s.hold = str(s.J.get('hold', '')).split(); q9 = str(s.J.get('inhand', '')).split(); s.inhand = dict(zip(q9[::2], q9[1::2])); s.grp = str(s.J.get('grp', '')).split(); s.hips = str(s.J.get('hips', '')).split()      # hips x3: 엉덩이에 붙은 곁가지(곤충 뒷다리·꽁지깃)
        def dist(px, py, b): a, c, ra, rc, _ = b; d = c - a; L = max(1e-6, d @ d); t = np.clip(((px - a[0]) * d[0] + (py - a[1]) * d[1]) / L, 0, 1); return np.hypot(px - a[0] - t * d[0], py - a[1] - t * d[1]) / (ra + (rc - ra) * t), t
        cy, cx = np.mgrid[0:H, 0:W] + .5; C = np.stack([dist(cx, cy, B[n])[0] for n in names]); s.C = C
        lay = [B[n][4] for n in names]; s.layers = [l for l in ('wf', 'x4', 'x5', 'x6', 'ff', 'mf', 'hf', 'tail', 'x3', 'x2', 'body', 'x1', 'head', 'wn', 'hn', 'mn', 'fn') if l in lay]; order = s.J.get('order'); s.layers = [l for l in order.split() if l in lay] if isinstance(order, str) else s.layers
        # 부위 나누기: 뼈까지 거리 ÷ 굵기가 가장 작은 곳. 몸 안에서 끊긴 조각은 이웃 부위로
        cost = np.stack([np.min([C[i] for i in range(len(names)) if lay[i] == l], 0) for l in s.layers]); L = cost.argmin(0); L[~m] = -1
        for _ in range(3):
            for i in range(len(s.layers)):
                lb, k = label(L == i); c = np.bincount(lb.ravel()); c[0] = 0
                if k > 1:
                    bad = (lb > 0) & (lb != c.argmax()); co = cost.copy(); co[i] = 1e9
                    for j in range(len(s.layers)):      # 붙어 있는 이웃 부위로만
                        near = D.grow(L == j); q = bad & near & (co.argmin(0) == j); L[q] = j; bad &= ~q
                    L[bad] = co.argmin(0)[bad]
        for k in s.J:
            if k[0] == '=':
                from matplotlib.path import Path
                q = Path(s.J[k]).contains_points(np.stack([cx.ravel(), cy.ravel()], -1)).reshape(H, W) & m; w9 = k[1:].rstrip('!'); L[q] = s.layers.index(w9.split('.')[0] if w9.split('.')[0] in s.layers else w9.rstrip('0123456789'))
        for i in range(len(s.layers)):      # 부위에서 떨어져 나온 작은 조각은 맞닿은 부위로(움직일 때 부스러기가 떠다니지 않게)
            lb, k = label(L == i, np.ones((3, 3))); c = np.bincount(lb.ravel()); c[0] = 0
            for z in range(1, k + 1):
                if c[z] >= 20 * s.u ** 2 or c[z] == c.max(): continue
                q = lb == z; nb = L[D.grow(q, 2) & ~q]; nb = nb[(nb >= 0) & (nb != i)]
                if len(nb): L[q] = np.bincount(nb).argmax()
        if 'body' in s.layers and s.J["kind"] != "biped" and s.J['r'].get('thin', [1])[0]:      # 다리 옆에 몸통으로 남은 좁은 띠(다리의 가장자리)는 그 다리로: 다리가 움직일 때 배 밑에 뾰족하게 남지 않게
            i = s.layers.index('body'); r = int(round(3 * s.u)); yy2, xx2 = np.mgrid[-r:r + 1, -r:r + 1]; bod = L == i; thin = bod & ~binary_opening(np.pad(bod, r + 1), xx2 ** 2 + yy2 ** 2 <= r * r)[r + 1:-r - 1, r + 1:-r - 1]; lb, k = label(thin)
            for z in range(1, k + 1):
                q = lb == z; nb = L[D.grow(q, 1) & ~q]; nb = nb[nb >= 0]; legs = [(int((nb == j).sum()), j) for j, l in enumerate(s.layers) if l in s.LIMB]
                if not legs or max(legs)[0] < 4: continue
                j = max(legs)[1]; root = B[[n for n in names if B[n][4] == s.layers[j]][0]][0]; c = np.argwhere(q).mean(0)
                if c[0] > root[1] + 4 * s.u: L[q] = j
        s.L = L
        if s.art is not None: s.L = L = snap(s, s.art, s.J['r'].get('snap', [3.6])[0] * s.u)
        s.V = np.stack([xx, yy], -1)
        # 꼭짓점마다 뼈 무게(겹마다 따로): 관절 근처에서만 부드럽게 섞음
        CV = np.stack([dist(xx, yy, B[n])[0] for n in names]); s.wt = {}
        for l in s.layers:
            own = [i for i in range(len(names)) if lay[i] == l]; w = np.zeros((len(names), H + 1, W + 1)); k = 5.0 if l != 'tail' and l not in s.EXT else 1.6 if 'fan' in s.J else 2.2; e = np.exp(-k * (CV - CV[own].min(0)))
            for i in own: w[i] = e[i]
            if l == 'tail' and 'fan' in s.J:      # 부채 꼬리: 뿌리 둘레는 엉덩이를 따라감
                c0 = s.J['fan'][0]; g = 1 - smooth((np.hypot(xx - c0[0], yy - c0[1]) - 8 * s.u) / 26 / s.u); w /= w.sum(0); w *= 1 - g; w[names.index('pelvis')] += g
            elif l in s.LIMB or l == 'tail' or l in s.EXT:      # 뿌리 관절에서는 몸통 무게로 이어짐
                a, c, ra, rc, _ = B[names[own[0]]]; d = c - a; LL = np.hypot(*d); t = ((xx - a[0]) * d[0] + (yy - a[1]) * d[1]) / LL; am = s.J['r'].get('arm', [0])[0] if l in ('fn', 'ff') else 0; g = 1 - smooth((t + ra * am) / (2 * ra * am)) if am else 1 - smooth((t + ra * .35) / (ra * .35 + LL * .75)); g = g * np.clip(w[own[0]] / w[own].sum(0) * 1.2, 0, 1) if l in s.LIMB or l == 'tail' and (s.J['r'].get('curl', [0])[0] or s.art is not None) else g * 0 if l in s.inhand and (s.steady(l) or s.art is not None) else g; par = [names.index(n) for n in (('headb',) if l in s.onhead else tuple(s.coil) if J_serp and l == 'x1' else (str(s.J.get('tailb', s.coil[0])).split()[0],) if J_serp and l == 'tail' else (s.armb(l),) if J_serp else (s.inhand[l] + '3',) if l in s.inhand else (s.grp[0] + '1',) if l in s.grp else ('pelvis',) if l[0] in 'ht' or l in s.hips else ('pelvis', 'chestb') if l[0] in 'mw' else ('chestb', 'neckb'))]
                q = np.exp(-k * (CV[par] - CV[par].min(0))); q /= q.sum(0); own_sum = w.sum(0); w /= own_sum; w *= (1 - g)
                for i, z in zip(par, q): w[i] += g * z
            elif l == 'head':      # 목과 머리 사이
                a = B['headb'][0]; d = B['headb'][1] - a; d = d / np.hypot(*d); u = s.J['neck'][0]; d2 = a - u; d2 = d2 / np.hypot(*d2); d = d + d2; d /= np.hypot(*d); t = (xx - a[0]) * d[0] + (yy - a[1]) * d[1]; g = 1 - smooth((t + 9 * s.u) / 11 / s.u); g = g * (1 - smooth((CV[names.index('neckb')] - 1.15) / .55)); w /= w.sum(0); w *= 1 - g; w[names.index('neckb')] += g
            else:      # 몸통: 다리 뿌리 둘레는 그 다리의 윗마디를 조금 따라감
                w /= w.sum(0)
            for k9 in s.J:      # '@ff3 다각형' = 이 안의 점은 그 뼈만 따라감(가까이 있는 다른 마디에 끌려 늘어나지 않게)
                if k9[0] == '@' and (h9 := k9[1:].split('.')[0]) in names and B[h9][4] == l:
                    from matplotlib.path import Path
                    q = Path(s.J[k9]).contains_points(np.stack([xx.ravel(), yy.ravel()], -1)).reshape(xx.shape); w[:, q] = 0; w[names.index(h9)][q] = 1
            s.wt[l] = w / w.sum(0)
        s.edge = {l: D.grow(np.pad(s.L == i, ((0, 1), (0, 1))), 0) for i, l in enumerate(s.layers)}; s.src = {}; s.tex('rest', s.b)
    def face(s, q):
        """자세의 jaw(입)·eye(눈) 값 → 쓸 그림 이름"""
        j = q.get('jaw', 0); k = 0 if j < 7 else 1 if j < 20 else 2 if j < 40 else 3; z = 'z' if q.get('eye', 0) > .6 and 'z0' in s.src else ''; n = f'{z}{k}'; return n if n in s.src else f'{z}0' if f'{z}0' in s.src else 'rest'
    def tex(s, name, b, new=None):
        """부위마다 그릴 그림(8배). 가려져 있던 먼 다리·몸통은 가까운 제 색으로 이어 채움"""
        T = {}; m = b >= 0; cy, cx = np.mgrid[0:s.H, 0:s.W] + .5; he = s.layers.index('head') if 'head' in s.layers else -1
        for i, l in enumerate(s.layers):
            if s.art is not None and name != 'rest' and i != he: T[l] = s.src['rest'][l]; continue      # 표정은 머리만 다름
            own = (s.L == i) & m & (~new if new is not None else True) | ((new & m) if new is not None and i == he else np.zeros_like(m)); ids = [j for j, n in enumerate(s.names) if s.B[n][4] == l]; inside = s.C[ids].min(0) < (.92 if l != 'body' else .95); ext = D.grow(own, 1)
            if s.art is not None and l in s.inhand: ext |= inside & (s.L == s.layers.index(s.inhand[l]))      # 손에 든 것은 손에 가려진 자루만 이음
            elif l in s.FAR or l in s.EXT and not (l == 'x1' and s.J['kind'] == 'serp'): ext |= inside & (s.L >= 0)      # 뱀 목은 맨 앞에 오므로 뒤로 이어 채우지 않음(똬리가 목 뒤로 이어짐)
            if l == 'x1' and s.J['kind'] == 'serp': ext |= (np.hypot(*(np.stack([cx, cy]) - s.J['head'][0][:, None, None])) < s.J['r'].get('x1', [22])[-1] * 1.12) & (s.L >= 0)      # 목 끝은 머리 밑으로 둥글게 이어 둠(고개를 들고 숙일 때 목덜미가 벌어지지 않게)
            if l == 'body':      # 다리 뒤로 이어 채우되, 보이는 배보다 아래로는 안 내려감(앞발가락 모양이 배 밑에 비치지 않게)
                low = np.nonzero(own.any(1))[0]; ext |= inside & (s.L >= 0) & (cy < (low.max() + 2 * s.u if len(low) else s.H))
            if l == 'body' or l == 'tail' and not s.J['r'].get('open', [0])[0]: z = int((9 if l == 'body' else 13) * s.u); pad = np.pad(own, z); ext |= ~D.grow(~D.grow(pad, z), z)[z:-z, z:-z] & (s.L >= 0)      # 앞에 온 다리가 가로질러 끊어 놓은 몸통은 다리 뒤로 이어 둠
            if l == 'tail' and 'fan' in s.J: ext |= (inside | (np.hypot(*(np.stack([cx - 0, cy - 0]) - s.J['fan'][0][:, None, None])) < 24 * s.u)) & (s.L >= 0)
            if l == 'tail' and 'fan' not in s.J: ext |= (np.hypot(*(np.stack([cx, cy]) - s.J['tail'][0][:, None, None])) < s.J['r'].get('root', [9])[0] * s.u) & (s.L >= 0)      # 꼬리 뿌리는 몸 뒤로 더 이어 둠(흔들 때 틈이 안 보이게)
            for k9 in s.J:      # '+body 다각형': 앞에 온 것(날개 따위)에 가려진 곳을 손으로 짚어 이어 채움
                if k9[0] == '+' and k9[1:].split('.')[0] == l: ext |= s.inpoly(k9) & (s.L >= 0)
            flat9 = np.zeros_like(own)
            for k9 in s.J:
                if k9[0] == '+' and k9[1:].split('.')[0] == l: flat9 |= s.inpoly(k9)      # 이런 곳은 무늬를 비추지 않고 가까운 색으로만
            if l == 'head': ext = D.grow(own, 2) & (s.L >= 0) | own | (flat9 & (s.L >= 0) if s.art is not None else own)
            if s.art is not None and l[0] == 'w': ext &= (distance_transform_edt(~own) < 5 * s.u) & (np.hypot(*(np.stack([cx, cy]) - s.J[l][0][:, None, None])) < s.J['r'].get('wroot', [11])[0] * s.u)      # 날개는 몸 뒤로 조금만 이음(접을 때 덧칠한 곳이 삐져나오지 않게)
            if s.art is not None and l in s.inhand:      # 손에 든 것은 앞에 온 것(손)에 가린 데와, 다른 것이 파먹은 자국만 이어 채움
                near9 = True; gr = s.J['r'].get('grip_' + l)
                if gr:      # 자루 굵기만큼만(손 모양대로 뭉툭하게 채워지지 않게)
                    near9 = np.full(own.shape, 1e9)
                    for a9, b9 in zip(s.J[l][:-1], s.J[l][1:]): v9 = b9 - a9; t9 = np.clip(((cx - a9[0]) * v9[0] + (cy - a9[1]) * v9[1]) / max(1e-6, v9 @ v9), 0, 1); near9 = np.minimum(near9, np.hypot(cx - a9[0] - t9 * v9[0], cy - a9[1] - t9 * v9[1]))
                    near9 = near9 < gr[0] * s.u
                z = int(3.4 * s.u); o9 = np.pad(own, z); hole = ~D.grow(~D.grow(o9, z), z)[z:-z, z:-z] & (s.L >= 0); ext = own.copy() if s.J['r'].get('bare_' + l, [0])[0] else ext & np.isin(s.L, range(i + 1, len(s.layers))) & near9 | flat9 & (s.L >= 0) | hole | own
                if gr:      # 손 뒤에서 끊긴 자루를 이음
                    import cv2
                    for _ in range(3):
                        lb9, k9 = label(ext, np.ones((3, 3))); ct9 = np.bincount(lb9.ravel()); ct9[0] = 0; big9 = [j for j in np.argsort(-ct9) if ct9[j] > 4 * s.u ** 2]
                        if len(big9) < 2: break
                        d9, (y9, x9) = distance_transform_edt(lb9 != big9[0], return_indices=True); q9 = np.argwhere(lb9 == big9[1]); y1, x1 = q9[d9[q9[:, 0], q9[:, 1]].argmin()]; y0, x0 = y9[y1, x1], x9[y1, x1]; v9 = np.array([x1 - x0, y1 - y0], float); v9 *= (2.2 * s.u if np.hypot(*v9) > 2.5 * s.u else 0) / max(1, np.hypot(*v9)); ln = np.zeros(own.shape, np.uint8); cv2.line(ln, (int(x0 - v9[0]), int(y0 - v9[1])), (int(x1 + v9[0]), int(y1 + v9[1])), 1, max(1, int(round(1.5 * gr[0] * s.u)))); ext |= ln > 0
            if l == 'body' and s.J['r'].get('hollow', [0])[0]: ext = own.copy()      # 얼굴이 몸 전체인 것: 몸은 덧칠하지 않음
            if l == 'body' and s.J['r'].get('skirt', [0])[0]: ext &= ~np.isin(s.L, [i9 for i9, l9 in enumerate(s.layers) if l9 in ('hn', 'hf')])      # 다리 앞에 온 치마는 다리 쪽으로 늘이지 않음
            ext &= m | own; ext |= own
            lb, k = label(ext, np.ones((3, 3))); hit = np.zeros(k + 1, bool); hit[np.unique(lb[own])] = True; hit[0] = False; ext &= hit[lb]      # 이어진 곳만(멀리 떨어진 조각이 떠다니지 않게)
            lit = own & s.lit[np.maximum(b, 0)]; near = distance_transform_edt(~(lit if lit.sum() > own.sum() * .7 else own), return_distances=False, return_indices=True); iy, ix = np.mgrid[0:s.H, 0:s.W]; g = np.where(ext, b[tuple(near)], -1)
            for z in (2, 1.6, 2.6):      # 가려져 있던 곳: 경계 너머를 거울처럼 비춰 결까지 이어 채움
                my, mx = (np.clip(np.round(a + (e - a) * z).astype(int), 0, h - 1) for a, e, h in ((iy, near[0], s.H), (ix, near[1], s.W))); q = ext & ~own & ~flat9 & own[my, mx] & ((np.hypot(my - near[0], mx - near[1]) < 26 * s.u) if z == 2 else ~fill9); g[q] = b[my, mx][q]; fill9 = q if z == 2 else fill9 | q
            if s.art is not None and (ext & ~own).any():
                bar = np.zeros_like(own)
                for k9 in s.J:
                    if k9[0] == '-' and k9[1:].split('.')[0] == l: bar |= s.inpoly(k9)
                fr9 = np.isin(s.L, range(i + 1, len(s.layers))); q9 = lit & ~bar; q8 = q9 & (distance_transform_edt(~fr9) > 1.5 * s.u) if fr9.any() else q9; g = s.blendin(b, own, q8 if q8.sum() > .35 * q9.sum() else q9, ext, g)      # 앞에 온 것과 맞닿은 가장자리 색은 남의 색이 섞였을 수 있어 뺌
            g[own] = b[own]
            if l in s.EXT and max(s.J['r'].get(l, [99])) <= 5:      # 더듬이처럼 한 칸 굵기인 것: 돌리면 끊기므로 한 칸 두껍게
                for dy, dx in ((0, 1), (1, 0)): add = D.shift(own, dy, dx, False) & (s.L < 0) & (g < 0); g[add] = D.shift(b, dy, dx, -1)[add]
            T[l] = (np.ascontiguousarray(D.big(g.astype(np.int8), s.S)), np.ascontiguousarray((g >= 0).astype(np.uint8)), g)
        s.src[name] = T
    def blendin(s, b, own, lit, ext, g):
        """가려져 있던 곳을 둘레 색에서 번져 들어오게 칠함(무늬를 거울처럼 비추면 큰 화면에서 어색함). 색은 색판의 것만"""
        import cv2
        C = np.array([c[:3] for c in s.cols], np.uint8); ok = own & lit; ys, xs = np.nonzero(ext); q = slice(max(0, ys.min() - 3), ys.max() + 4), slice(max(0, xs.min() - 3), xs.max() + 4)
        if ok[q].sum() < 12: return g
        im = np.zeros((*b.shape, 3), np.uint8); im[ok] = C[b[ok]]
        iy, ix = distance_transform_edt(~ok[q], return_distances=False, return_indices=True); base = cv2.medianBlur(np.ascontiguousarray(im[q][iy, ix]), int(7 * s.u) | 1); L2 = lambda c: cv2.cvtColor(c, cv2.COLOR_RGB2LAB).astype(np.float32); far = np.sqrt(((L2(np.ascontiguousarray(im[q])) - L2(base)) ** 2).sum(-1)) > 34; k2 = ok.copy(); k2[q] &= ~far; ok = k2 if k2[q].sum() > .5 * ok[q].sum() else ok; im[~ok] = 0      # 별무늬·보석·단추 같은 점무늬 색은 번지지 않게 뺌
        o = cv2.inpaint(np.ascontiguousarray(im[q]), (~ok[q]).astype(np.uint8), 5, cv2.INPAINT_TELEA); o = o if s.J['r'].get('shade', [1])[0] == 1 else np.clip(o * s.J['r']['shade'][0], 0, 255).astype(np.uint8); lab = lambda c: cv2.cvtColor(np.asarray(c, np.uint8).reshape(-1, 1, 3), cv2.COLOR_RGB2LAB).reshape(-1, 3).astype(np.float32); use = np.unique(b[ok]); P9 = lab(C[use]); d = ((lab(o)[:, None] - P9[None]) ** 2).sum(-1); pick = use[d.argmin(1)].reshape(o.shape[:2]); z = ext[q] & ~own[q]; g = g.copy(); w = g[q]; t9 = distance_transform_edt(np.pad(ext[q], 1))[1:-1, 1:-1]; e9 = 3.2 * s.u; pick = np.where(t9 < e9, np.asarray(s.dark)[np.maximum(pick, 0)], pick); w[z] = pick[z]; return g      # 덧칠한 곳의 가장자리는 한 단 어둡게(둥근 몸처럼 보이게)
    def steady(s, l):
        """손에 든 것이 손목을 따라 도는 것을 얼마나 막을지(지팡이·등불·책은 세워 듦). 1 = 늘 제 각도"""
        return s.J['r'].get('steady_' + l, s.J['r'].get('steady', [0]))[0]
    def solve(s, q):
        """자세 → 뼈마다 변환. 졸개(q['gr'])는 손에 든 것과 꼬리가 땅을 뚫지 않게 마무리"""
        if s.J['kind'] == 'serp': return s.solve_serp(q)
        T = s._solve(q); return s.settle(T, q) if q.get('gr') and not q.get('rest') else T
    def hull(s, l):
        """부위 그림의 둘레 점(표정은 모두 합침)과 그 점들의 뼈 무게"""
        H9 = s.__dict__.setdefault('_hull', {})
        if l not in H9:
            import cv2
            m = np.any([s.src[f][l][2] >= 0 for f in (s.src if l == 'head' else ('rest',))], 0); ys, xs = np.nonzero(m); p = cv2.convexHull(np.stack([xs, ys], 1).astype(np.int32))[:, 0]; p = p[::max(1, len(p) // 24)]; H9[l] = p + .5, s.wt[l][:, p[:, 1], p[:, 0]]
        return H9[l]
    def edge_at(s, T, l):
        p, w = s.hull(l); ns = [i for i, n in enumerate(s.names) if w[i].any()]; return sum(w[i][:, None] * (p @ T[s.names[i]].A.T + T[s.names[i]].t) for i in ns)
    def settle(s, T, q):
        """땅에 맞추기: 꼬리는 땅에 끌리고(r drag 1), 손에 든 것은 먼저 손안에서 미끄러져 올라온 뒤(r slide_x1 칸) 모자라면 손을 축으로 돌아 땅 위에 얹힘"""
        G9 = s.H - 2; J = s.J; T = dict(T)
        def turn(ns, c, d): z = np.array([[np.cos(d), -np.sin(d)], [np.sin(d), np.cos(d)]]); T.update({n: M(z @ T[n].A, z @ (T[n].t - c) + c) for n in ns})
        if 'tail' in J and 'fan' not in J and J['r'].get('drag', [0])[0]:
            q5 = J['tail']; ns = [f'tail{i}' for i in range(len(q5) - 1)]
            for i, m in ((len(ns) - 2, 34), (len(ns) - 1, 24)):      # 끝 두 마디는 아래로 뚝 꺾이지 않고 땅을 따라 누움
                v = T[ns[i]](q5[i + 1]) - T[ns[i]](q5[i]); d = np.degrees(np.arctan2(v[1], abs(v[0]) + 1e-6))
                if d > m: turn(ns[i:], T[ns[i]](q5[i]), np.radians(m - d) * (1 if v[0] >= 0 else -1))
            for i, n in enumerate(ns):
                a, b = T[n](q5[i]), T[n](q5[i + 1]); lim = G9 + 3 * s.u - s.B[n][3] * .6; LL = np.hypot(*(b - a))
                if b[1] <= lim or LL < 1: continue
                dy = float(np.clip(lim - a[1], -.94 * LL, .94 * LL)); dx = np.sqrt(LL * LL - dy * dy) * (1 if b[0] >= a[0] else -1); turn(ns[i:], a, np.arctan2(dy, dx) - np.arctan2(*(b - a)[::-1]))
        for l, h in s.inhand.items():
            if l not in J or l in q.get('hide', ()) or h in s.grp: continue
            lim = G9 + 4 * s.u; Q = s.edge_at(T, l); ex = Q[:, 1].max() - lim
            if ex <= 0: continue
            ns = [n for n in s.names if s.B[n][4] == l]; up = min(ex, J['r'].get('slide_' + l, [5])[0] * s.u); T.update({n: M(T[n].A, T[n].t - (0, up)) for n in ns}); Q = Q - (0, up)
            if ex <= up: continue
            c = T[h + '3'](J[h][3]); V = Q - c; k = V[:, 1].argmax(); sg = -1 if V[k, 0] > -.35 * np.hypot(*V[k]) else 1
            for d in range(2, 100, 2):
                z = np.radians(d * sg)
                if (V @ np.array([np.sin(z), np.cos(z)])).max() + c[1] <= lim: break
            turn(ns, c, np.radians(d * sg))
        return T
    def _solve(s, q):
        J = s.J
        J = s.J; k = s.k; g = lambda n, d=0: q.get(n, d); T = {}; R = M(); hip, ch, nk, hd = (J[n][0] for n in ('hip', 'chest', 'neck', 'head')); dip = s.J['r'].get('dip', [.72])[0]; yv = g('y'); yv = yv if yv > 0 or g('lie') or q.get('rest') else yv * J['r'].get('sag', [1])[0] if g('loose') else yv * dip; mv = np.array([g('x'), -yv]) * k
        v0 = ch - hip; al = np.degrees(np.arctan2(-v0[1], max(1e-6, v0[0]))); up = float(np.clip((al - 22) / 50, 0, 1)); biped = J['kind'] == 'biped'; air = 'air' in J      # up: 0 = 네발로 엎드림, 1 = 등을 세움(두 발·앉은 자세)
        pit, b = g('pitch') * (1 - .66 * up), g('bend') * (1 - .3 * up); root = R.then(hip, pit, move=mv); T['pelvis'] = root.then(hip, b * .5); lo = T['pelvis'].then(s.mid, -b * .5); T['chestb'] = lo.then((s.mid + ch) / 2, -b * .5, 1 + .012 * g('sq')); n, h = (list(g('neck', [0])) + [0, 0])[:3], (list(g('head', [0])) + [0, 0])[:3]
        n[0] -= max(0, min(80, np.degrees(np.arctan2(ch[1] - hd[1], hd[0] - ch[0]))) - 14) * .95 * g('rest') if g('fall') else 0; T['neckb'] = T['chestb'].then(nk if 'neckp' not in J else J['neckp'][0], n[0] * .8); T['headb'] = T['neckb'].then(hd, h[0] * .8 + h[2] * .35)
        W = np.degrees(np.arctan2(T['headb'].A[0, 1], T['headb'].A[0, 0])); hurt = q.get('eye', 0) * .45; w2 = W if g('free') else W * max(.12, hurt) if W > 0 else max(W * .75, -34); dl = w2 - W; T['neckb'] = T['neckb'].then(nk, dl * .35); T['headb'] = T['neckb'].then(hd, h[0] * .8 + h[2] * .35 + dl * .65)
        if s.grp: pv = T['chestb'].then(J['pivot'][0], g('sw') * s.J['r'].get('swing', [.75])[0])      # 두 손으로 든 무기: 팔과 무기를 한 덩어리로 휘두름
        for l in s.LIMB:
            if l not in J: continue
            q4 = J[l]; par = T['pelvis' if l[0] == 'h' else 'chestb']
            if l in s.grp:
                for i in '123': T[l + i] = pv
                continue
            if biped and l[0] == 'f':      # 팔: 쉬는 자세에서 어깨 둘레로 흔들고(as), 겨눌 곳(an·af)으로 뻗음
                ar = par.then(q4[0], g('as') * (1 if l == 'fn' else -1)); hand = l[1] if s.J.get('lead') != 'ff' else 'n' if l == 'ff' else 'f'; tg = (list(g('a' + hand, [0])) + [0] * 4)[:4]; sh = par(q4[0])
                if g('tw'): wd = (J['ff'][0] - J['fn'][0]) * .5 if 'ff' in J and 'fn' in J else np.array([12. * s.u, 0]); t9 = float(np.clip(g('tw'), -1, 1)) * (1 if l == 'fn' else -1); w9 = np.hypot(*wd); sh = sh + par.A @ wd * (t9 * (.95 if t9 > 0 and l == 'fn' or t9 < 0 and l == 'ff' else .5)) * min(1, 23 * s.k / max(1, w9))      # 몸통 비틀기: 가까운 어깨는 앞으로, 먼 어깨는 뒤로(+). 비스듬히 본 몸이라 바깥으로는 조금만, 어깨가 넓은 몸은 덜
                po = g('p' + hand, None); l1, l2, l3 = (np.hypot(*(q4[i + 1] - q4[i])) for i in range(3)); w9 = float(np.clip(tg[0], 0, 1)); c0 = ar(q4[2]) + sh - par(q4[0]); r0, r1 = c0 - sh, np.array([tg[1], -tg[2]]) * (l1 + l2) * 1.02; a0, a1 = np.arctan2(r0[1], r0[0]), np.arctan2(r1[1], r1[0]); da = (a1 - a0 + np.pi) % (2 * np.pi) - np.pi
                if po is not None and po[0] > 1e-3: w9 = float(np.clip(po[0], 0, 1)); r1 = np.array([po[2] * (l1 + l2) * 1.02, 0.]); da = -np.radians(po[1]) - a0      # 돌려 가며 겨눔 [따르는 정도, 각도(0 앞 · 90 위 · -90 아래 · 넘어가도 이어서 셈), 뻗은 정도]. 적은 각도 쪽으로 그대로 돌아감
                aa, rr = a0 + da * w9, np.hypot(*r0) * (1 - w9) + np.hypot(*r1) * w9; e0 = np.hypot(*(q4[2] - q4[0])); th = np.arccos(np.clip((l1 * l1 + l2 * l2 - e0 * e0) / (2 * l1 * l2), -1, 1)) + np.radians(s.J['r'].get('unfold', [62])[0]); rr = min(rr, np.sqrt(l1 * l1 + l2 * l2 - 2 * l1 * l2 * np.cos(min(np.pi, th))))      # 접혀 있던 팔은 그린 것보다 62도까지만 더 폄(다 펴면 팔꿈치 안쪽 그림이 찢어짐)
                u, v = q4[2] - q4[0], q4[1] - q4[0]; side = np.sign(u[0] * v[1] - u[1] * v[0]) or 1; bow = s.J['r'].get('elbow', [0])[0]; kn, wr = ik(sh, sh + rr * np.array([np.cos(aa), np.sin(aa)]), l1, l2, side + (-side + bow) * smooth(w9 / .45) if bow and bow != side else side); T[l + '1'] = bone(q4[0], q4[1], sh, kn); T[l + '2'] = X2 = bone(q4[1], q4[2], kn, wr); T[l + '3'] = X2; continue
            f = g(l, None); given = f is not None; f = (list(f or MID(q, l)) + [0] * 4)[:4]; top = par(q4[0]); toe = q4[3] + np.array([f[0], -f[1]]) * k
            if air: toe = par(q4[3]) + (np.array([f[0] - g('x'), -(f[1] - max(0, g('y')))]) * k * g('reach', .55) * (abs(f[0]) + abs(f[1]) > .5) if given else 0)      # 나는 동물: 다리가 몸에 매달려 다님
            low = toe + rot(q4[2] - q4[3], np.zeros(2), -f[2] * .8)
            if l == 'ff' and J['r'].get('slide') and not air:      # 바짝 엎드릴 때 먼 앞발은 접히지 않고 앞으로 미끄러져 나감(짧은 팔이 배 밑에서 토막 나 보이지 않게)
                LL = .84 * (np.hypot(*(q4[1] - q4[0])) + np.hypot(*(q4[2] - q4[1]))); w8 = low - top
                if np.hypot(*w8) < LL: sx = max(0., np.sqrt(max(0., LL * LL - min(LL, abs(w8[1])) ** 2)) - w8[0]); low = low + np.array([sx, 0.]); toe = toe + np.array([sx, 0.])
            l1, l2 = np.hypot(*(q4[1] - q4[0])), np.hypot(*(q4[2] - q4[1])); u, v = q4[2] - q4[0], q4[1] - q4[0]; side = np.sign(u[0] * v[1] - u[1] * v[0]) or 1; fl = max(q4[3][1] - s.B[l + '2'][2] * .8, top[1] + 2); side = SIDE[l[0]] if s.J['kind'] == 'quad' and abs(u[0] * v[1] - u[1] * v[0]) < .3 * np.hypot(*u) * np.hypot(*v) else side; kn, low2 = ik(top, low, l1, l2, side, fl if abs(f[1]) < 2 and not air else None); toe = toe + low2 - low
            T[l + '1'] = bone(q4[0], q4[1], top, kn); T[l + '2'] = bone(q4[1], q4[2], kn, low2); T[l + '3'] = bone(q4[2], q4[3], low2, toe)
        if 'tail' in J:
            t = g('tail', [[0, 0]] * 4); t = [list(x) for x in t] if isinstance(t[0], (list, tuple)) else [[t[2 * i], t[2 * i + 1]] for i in range(4)]; par = T['pelvis']; q5 = J['tail']; n5 = len(q5) - 1; gain = s.J['r'].get('tailgain', [.5])[0]
            sec9 = g('sec', {}).get('tail')
            for i in range(n5 if sec9 is not None else 0): par = par.then(q5[i], sec9[i]); T[f'tail{i}'] = par
            for i in range(n5 if sec9 is None else 0):
                a = t[min(3, i * 4 // n5)]; par = par.then(q5[i], gain * (1 - .55 * i / max(1, n5 - 1)) * (a[0] + .6 * a[1]) * 4 / max(4, n5))
                if s.J['r'].get('curl', [0])[0] and not g('rest') and not g('spin') and g('y') < 6:      # 뱀 꼬리가 땅을 뚫고 내려가지 않게 땅에 얹힘
                    A9, B9 = par(q5[i]), par(q5[i + 1]); lim = s.H - 2 - s.B[f'tail{i}'][3] * .8; LL = np.hypot(*(B9 - A9))
                    if B9[1] > lim: dy = float(np.clip(lim - A9[1], -.9 * LL, .9 * LL)); dx = np.sqrt(max(1e-6, LL * LL - dy * dy)) * (1 if q5[i + 1][0] >= q5[i][0] else -1); par = par.then(q5[i], -np.degrees(np.arctan2(dy, dx) - np.arctan2(B9[1] - A9[1], B9[0] - A9[0])))
                T[f'tail{i}'] = par
        for l in s.EXT:
            if l not in J: continue
            q5 = J[l]; n5 = len(q5) - 1
            if l[0] == 'w':      # 날개: 위로 +, 아래로 -. 끝으로 갈수록 늦게 따라 휨
                par = T['chestb']; sg = 1 if q5[-1][0] > q5[0][0] else -1; w0, w1 = g('wing'), g('wing2', g('wing')); c = [1.0, .5, .35, .25] if n5 > 1 else [1.0]
                for i in range(n5): par = par.then(q5[i], sg * (w0 if i == 0 else w1) * c[min(i, 3)] * s.J['r'].get('flap', [1])[0]); T[f'{l}_{i}'] = par
            else:      # 곁가지: 몸이 기울면 스스로 바로 서려 하고(다른 머리), 꼬리처럼 살랑임
                par = pv if l in s.grp else T['headb'] if l in s.onhead else T[s.inhand[l] + '3'] if l in s.inhand else T['pelvis'] if l in s.hips else T['chestb']; W5 = np.degrees(np.arctan2(par.A[0, 1], par.A[0, 0])); t5 = np.ravel(g('tail', [[0, 0]] * 4)); sw = g('sway') * (1 if l in ('x1', 'x3', 'x5') else -1)
                aim9 = g('wp' if l == 'x1' else 'wq', None) if l in s.inhand else None
                if aim9 is not None and abs(aim9[0]) > 1e-3: v5 = q5[-1] - q5[0]; a9 = np.degrees(np.arctan2(-v5[1], v5[0])); par = par.then(J[s.inhand[l]][3], (aim9[1] - a9 - W5) * aim9[0])      # 무기 끝이 가리키는 각도 [따르는 정도, 각도(0 앞 · 90 위)]
                if aim9 is not None and not g('rest') and not g('spin') and abs(aim9[0]) > 1e-3:
                    A9, B9 = par(J[s.inhand[l]][3]), par(q5[-1]); lim = s.H - 2 - 1.5 * s.u - min(0, g('y')) * 0; LL = np.hypot(*(B9 - A9))
                    if B9[1] > lim and LL > 1: dy = float(np.clip(lim - A9[1], -.96 * LL, .96 * LL)); dx = np.sqrt(max(1e-6, LL * LL - dy * dy)) * (1 if B9[0] >= A9[0] else -1); par = par.then(J[s.inhand[l]][3], -np.degrees(np.arctan2(dy, dx) - np.arctan2(B9[1] - A9[1], B9[0] - A9[0])))      # 무기 끝이 땅을 뚫으면 땅에 끌림
                sec9 = g('sec', {}).get(l)
                if sec9 is not None:      # 흔들리는 것(망토·등불·모자 끝): 미리 셈해 둔 각도(spring.py)
                    for i in range(n5): par = par.then(J[s.inhand[l]][3] if l in s.inhand and i == 0 else q5[i], sec9[i]); T[f'{l}_{i}'] = par
                    continue
                for i in range(n5): par = par.then(J[s.inhand[l]][3] if l in s.inhand and i == 0 and s.steady(l) else q5[i], (-W5 * s.steady(l) * (i == 0) * (1 - (aim9[0] if aim9 is not None else 0)) if l in s.inhand else 0 if l in s.hold or l in s.grp else -.55 * W5 * (l not in s.onhead) / n5) + s.J['r'].get('sway', [1])[0] * (sw * .6 + .10 * float(t5[1::2][min(3, i)])) * (1 if l not in s.hold and l not in s.inhand and l not in s.grp else 0)); T[f'{l}_{i}'] = par
        if 'fan' in J:
            t = g('tail', [[0, 0]] * 4); t = np.ravel(t); n5 = len(J['fan']) - 1; sp5 = g('spread'); c0 = J['fan'][0]
            for i in range(1, n5 + 1):
                k5 = (i - 1) / max(1, n5 - 1); a = .16 * np.interp((i * .37) % 1 * 3, range(4), t[::2]) + .5 * np.interp(k5 * 3, range(4), t[1::2]); T[f'fan{i}'] = T['pelvis'].then(c0, a + sp5 * .3 * (1 - 2 * k5), 1 + .0035 * max(-30, sp5))
        for l in g('hide', ()):      # 던져서 손에 없는 것: 손 안의 한 점으로 줄여 안 보이게
            if l in s.inhand: c9 = T[s.inhand[l] + '3'](J[s.inhand[l]][3]); T.update({n9: M(np.zeros((2, 2)), c9) for n9 in s.names if s.B[n9][4] == l})
        z = 1 + g('zoom', 0)      # moves.py는 1에서 벗어난 만큼을 줌
        if z != 1: c = np.array([ch[0], J['ground']]) if 'ground' in J else np.array([ch[0], s.H - 2.]); T = {a: M(v.A * z, (v.t - c) * z + c) for a, v in T.items()}
        if g('st'): e9 = 1 + g('st'); Q9 = np.diag([e9 ** -.62, e9]); c = np.array([ch[0] * .5 + hip[0] * .5 + g('x') * k, s.H - 2. - max(0, g('y')) * k]); T = {a: M(Q9 @ v.A, Q9 @ (v.t - c) + c) for a, v in T.items()}      # 온몸을 위아래로 늘이거나(+) 누름(-). 부피는 그대로
        vh = hd - hip; sp = g('spin') * (1 - min(1, up * 2.5) * np.clip(np.degrees(np.arctan2(-vh[1], vh[0])) + 4, 0, 100) / 173 if g('fall') else 1)      # 공중제비: 온몸을 한 점(몸 가운데)을 축으로
        if sp: c = T['chestb'](s.mid); X = M().then(c, sp); T = {a: M(X.A @ v.A, X.A @ v.t + X.t) for a, v in T.items()}
        return T
    def solve_serp(s, q):
        """다리 없는 몸. x y pitch zoom spin jaw eye tail은 네발과 같고, 그 밖에
        c 목 마디마다 꺾는 각(+ 뒤로, - 앞으로) · head[0] 머리가 보는 각(목이 굽어도 앞을 봄) · free 0~1 머리가 목을 따라 돎
        y가 0보다 작으면 똬리가 납작해짐 · sx 똬리 옆으로 늘이기 · sh 똬리 앞으로 기울이기 · wv 물결 높이 · wp 물결 박자 · na·fa 가까운·먼 팔 마디 각 · wing 날개"""
        J = s.J; k = s.k; r = J['r']; g = lambda n, d=0: q.get(n, d); T = {}; hd = J['head'][0]; coil = J['coil']; G = s.H - 2.; cx = coil[:, 0].mean(); yv = g('y'); up = max(0, yv); dn = max(0, -yv); sy = 1 - min(.34, dn * .013) + .010 * g('sq'); sx = 1 + g('sx') + (1 - sy) * .45
        c0 = np.array([cx, G]); A = np.array([[sx, -g('sh')], [0, sy]]); R = M(A, c0 - A @ c0 + np.array([g('x'), -up]) * k)
        if g('pitch'): R = R.then(np.array([coil[0][0] * .35 + cx * .65, G]), g('pitch'))
        n = len(s.coil); wv, wp = g('wv') * k * .5, float(np.ravel(g('wp'))[0])      # (무기 각도와 이름이 같아 두 값으로 올 때가 있음: 첫 값이 물결)
        for i, b in enumerate(s.coil): m = (coil[i] + coil[i + 1]) / 2; T[b] = R.then(m, 1.5 * g('wv') * np.cos(wp - i * 1.35), move=(0, -wv * max(-.25, np.sin(wp - i * 1.35))))
        q1 = J['x1']; ch = np.vstack([q1, hd]); ib = int(np.argmin([abs((coil[i] + coil[i + 1])[0] / 2 - q1[0][0]) for i in range(n)])); par = M(None, T[s.coil[ib]](q1[0]) - q1[0]).then(q1[0], g('pitch') * .7); cc = list(np.ravel(g('c', [0]))) + [0] * 6; bend = r.get('lim', [1])[0]
        if len(s.chain) == 3: cc = [cc[0], cc[1] + cc[2] * .5, cc[3] + cc[2] * .5]
        def up9(m, a, b, rad):      # 마디 끝이 땅을 뚫으면 땅에 얹히는 각까지 들어 올림
            A9, B9 = m(a), m(b); lim = G - rad
            if g('y') > 6 or B9[1] <= lim: return m
            LL = np.hypot(*(B9 - A9)); dy = float(np.clip(lim - A9[1], -.9 * LL, .9 * LL)); dx = np.sqrt(max(1e-6, LL * LL - dy * dy)) * (1 if B9[0] >= A9[0] else -1); return m.then(a, -np.degrees(np.arctan2(dy, dx) - np.arctan2(B9[1] - A9[1], B9[0] - A9[0])))
        for i, b in enumerate(s.chain): par = up9(par.then(ch[i], cc[i] * bend), ch[i], ch[i + 1], s.B[b][3] * .92); T[b] = par
        ang = lambda m: np.degrees(np.arctan2(m.A[0, 1], m.A[0, 0])); Wn = ang(par); h = (list(np.ravel(g('head', [0]))) + [0, 0, 0])[:3]; want = h[0] * .8 + h[2] * .35 + Wn * (.12 + .88 * g('free')); T['headb'] = up9(par.then(hd, want - Wn), hd, J['nose'][0], s.B['headb'][3] * 1.25)
        if 'tail' in J:
            t = np.ravel(g('tail', [[0, 0]] * 4)).reshape(4, 2); q5 = J['tail']; n5 = len(q5) - 1; gain = r.get('tailgain', [.5])[0]; tb = str(J.get('tailb', s.coil[0])).split()[0]; p = M(None, T[tb](q5[0]) - q5[0]).then(q5[0], g('pitch'))
            for i in range(n5): a = t[min(3, i * 4 // n5)]; p = up9(p.then(q5[i], gain * (a[0] + .6 * a[1]) * 4 / max(4, n5)), q5[i], q5[i + 1], s.B[f'tail{i}'][3] * .5) if 'tailb' not in J and J.get('order', '').find('tail') < J.get('order', '').find('body') else p.then(q5[i], gain * (a[0] + .6 * a[1]) * 4 / max(4, n5)); T[f'tail{i}'] = p
        for l in s.EXT:
            if l not in J or l == 'x1': continue
            q5 = J[l]; n5 = len(q5) - 1; p = T['headb'] if l in s.onhead else T[s.coil[0]] if s.armb(l) == 'pelvis' else T[s.armb(l)]; w5 = ang(p)
            if l[0] == 'w':
                sg = 1 if q5[-1][0] > q5[0][0] else -1; w0, w1 = g('wing'), g('wing2', g('wing')); c = [1., .5, .35, .25]
                for i in range(n5): p = p.then(q5[i], sg * (w0 if i == 0 else w1) * c[min(i, 3)] * r.get('flap', [1])[0] - (.55 * w5 if i == 0 else 0)); T[f'{l}_{i}'] = p
            else:
                v = list(np.ravel(g({'x3': 'na', 'x2': 'fa'}.get(l, '_'), [0]))) + [0] * 5; sw = g('sway') * (1 if l in ('x3', 'x5') else -1); free = l not in s.hold
                for i in range(n5): p = up9(p.then(q5[i], v[i] + (-r.get('right', [.6])[0] * w5 if i == 0 and l not in s.onhead else 0) + (sw * .6 * r.get('sway', [1])[0] if free else 0)), q5[i], q5[i + 1], s.B[f'{l}_{i}'][3] * .9); T[f'{l}_{i}'] = p
        z = 1 + g('zoom', 0)
        if z != 1: c = np.array([q1[0][0], G]); T = {a: M(v.A * z, (v.t - c) * z + c) for a, v in T.items()}
        sp = g('spin')
        if sp: c = T['x1_0'](q1[0]); X = M().then(c, sp); T = {a: M(X.A @ v.A, X.A @ v.t + X.t) for a, v in T.items()}
        return T
    def lay(s, A, t, q):
        """누웠을 때 꼬리·더듬이·날개·딸린 물건이 땅을 뚫고 내려가면, 땅에 걸치도록 그 마디를 돌려 눕힘(땅 밑에서 끊긴 조각이 따로 놓이지 않게)"""
        gy = s.H - 2 + (1 - q['rest']) * 60 * s.u
        for i in range(1, len(s.J['fan']) if 'fan' in s.J else 0):      # 부채 꼬리는 깃 하나하나
            k = s.names.index(f'fan{i}'); a, b = A[k] @ s.J['fan'][0] + t[k], A[k] @ s.J['fan'][i] + t[k]; lim = gy - s.B[f'fan{i}'][3] * 1.2; LL = np.hypot(*(b - a))
            if b[1] > lim and LL > 1: dy = float(np.clip(lim - a[1], -.96 * LL, .96 * LL)); dx = np.sqrt(LL * LL - dy * dy) * (1 if b[0] >= a[0] else -1); d = np.arctan2(dy, dx) - np.arctan2(*(b - a)[::-1]); Z = np.array([[np.cos(d), -np.sin(d)], [np.sin(d), np.cos(d)]]); A[k] = Z @ A[k]; t[k] = Z @ (t[k] - a) + a
        for l in [*(['tail'] if 'tail' in s.J and 'fan' not in s.J else []), *[l for l in s.EXT if l in s.J]]:
            J = s.J[l]; ns = [s.names.index(n) for i in range(len(J) - 1) for n in (f'tail{i}' if l == 'tail' else f'{l}_{i}',) if n in s.names]
            for i, k in enumerate(ns):
                a, b = A[k] @ J[i] + t[k], A[k] @ J[i + 1] + t[k]; lim = gy - s.B[s.names[k]][3] * (.35 if l[0] == 'w' else 1.05 if l != 'tail' else .7); LL = np.hypot(*(b - a))
                if b[1] <= lim or LL < 1: continue
                dy = float(np.clip(lim - a[1], -.96 * LL, .96 * LL)); dx = np.sqrt(LL * LL - dy * dy) * (s.J['r'].get('lay_' + l, [0])[0] or (1 if b[0] >= a[0] else -1)); c0, c1 = np.arctan2(*(b - a)[::-1]), np.arctan2(dy, dx); c, z = np.cos(c1 - c0), np.sin(c1 - c0); Z = np.array([[c, -z], [z, c]])
                for j in ns[i:]: A[j] = Z @ A[j]; t[j] = Z @ (t[j] - a) + a
    def draw(s, q, gw=232, gh=232, ox=0, oy=0, tex=None, prev=None, hold=.62, snap=True):
        """돌려줌: 칸 색 번호판(gh×gw). ox, oy = 원화 왼쪽 위가 놓일 칸"""
        S = s.S; T = s.solve(q); tex = tex or s.face(q); ph = q.get('ph', 0)
        A = np.stack([T[n].A for n in s.names]); t = np.stack([T[n].t for n in s.names]); ow, oh = gw * S, gh * S; out = np.full((oh, ow), -1, np.int8); la = np.full((oh, ow), 0, np.int8); u, v = np.zeros((oh, ow), np.int16), np.zeros((oh, ow), np.int16)
        if q.get('rest') and q.get('belly', 0) > .5:      # 배를 깔고 쓰러짐: 몸통이 땅에 닿을 만큼 내린 뒤 다리를 다시 풂
            lo = max(float((np.einsum('nyx,na,yxa->yx', s.wt[l], A[:, 1], s.V) + np.einsum('nyx,n->yx', s.wt[l], t[:, 1]))[s.edge[l]].max()) for l in ('body',)); q = {**q, 'y': q.get('y', 0) - (s.H - 2 + s.J['r'].get('sink', [3])[0] * s.u - q.get('up', 0) * s.u - lo) / s.k * q['rest'], 'rest': 0, 'lie': 1}; T = s.solve(q); A = np.stack([T[n].A for n in s.names]); t = np.stack([T[n].t for n in s.names])
        gy = None
        if q.get('rest') and q.get('belly', 0) <= .5:      # 등·옆구리로 누움: 몸통 뼈 굵기로 땅에 얹고, 땅 밑으로 나가는 털은 바닥에 눌려 납작해짐
            lo = max(T[n](s.B[n][j])[1] + s.B[n][2 + j] * (s.J['r'].get('rup', [.72])[0] if n != 'headb' else s.J['r'].get('hup', [.8])[0]) for n in ('pelvis', 'chestb', 'headb') for j in (0, 1)); t = t.copy(); t[:, 1] += (s.H - 2 - q.get('up', 0) * s.u - lo) * q['rest']; gy = s.H - 2 if q['rest'] > .8 else None; A = A.copy(); s.lay(A, t, q)
        for i, l in enumerate(s.layers):
            w = s.wt[l]; p = s.V; Q = np.einsum('nyx,nab,yxb->yxa', w, A, p) + np.einsum('nyx,na->yxa', w, t)
            if gy is not None: Q[..., 1] = np.where(Q[..., 1] > gy - 6 * s.u, gy - 6 * s.u + 7 * s.u * np.tanh((Q[..., 1] - gy + 6 * s.u) / (13 * s.u)), Q[..., 1])
            if 'flame' in s.J and l in ('body', 'head'):      # 불꽃 갈기: 뿌리 선에서 멀수록 크게 일렁임
                fl = s.J['flame']; w9 = np.clip((np.interp(p[..., 0], fl[:, 0], fl[:, 1]) - p[..., 1]) / (30 * s.u), 0, 1.3) * ((p[..., 0] > fl[0, 0]) & (p[..., 0] < fl[-1, 0])); Q = Q + np.stack([w9 * 3.2 * s.u * np.sin(ph - p[..., 1] * .09 / s.u * 2 + p[..., 0] * .03), w9 * 2.2 * s.u * np.sin(ph * 2 + p[..., 0] * .16 / s.u * 2)], -1) * (1 + .6 * q.get('blaze', 0))
            if l == 'head' and snap and gy is None:      # 얼굴은 칸에 맞춰 옮김(자글거림 막기)
                c = s.J['head'][0]; d = T['headb'](c) - c
                if abs(np.degrees(np.arctan2(T['headb'].A[0, 1], T['headb'].A[0, 0]))) < 3.5 and abs(T['headb'].A[0, 0] - 1) < .03: Q = np.where((w[s.names.index('headb')] > .97)[..., None], p + np.round(d), Q)
                else: Q = Q + (np.round(d) - d)
            Vx = np.ascontiguousarray(((Q + (ox, oy)) * S).astype(np.float32)); src, use, _ = s.src[tex][l]; LIB.layer(P(src), src.shape[1], s.W, s.H, S, P(Vx), P(use), i, P(out), P(la), P(u), P(v), ow, oh)
        n = gw * gh; cell, cl = np.empty(n, np.int8), np.empty(n, np.int8); fill, cu, cv, cf = (np.zeros(n, np.float32) for _ in range(4)); cs = np.zeros(n, np.int32); LIB.vote(P(out), P(la), P(u), P(v), gw, gh, S, len(s.cols), ctypes.c_float(1.15), P(prev) if prev is not None else None, ctypes.c_float(hold), P(cell), P(fill), P(cl), P(cu), P(cv), P(cs), P(cf))
        z = np.nonzero((cf >= .8) & (cs >= 0))[0]; G = np.stack([s.src[tex][l][2] for l in s.layers]); c0 = G[cl[z], cs[z] // 4096, cs[z] % 4096]; cell[z] = np.where(c0 >= 0, c0, cell[z])      # 돌지 않은 자리는 원화 칸 그대로
        cell, cl, fill, cu, cv = (a.reshape(gh, gw) for a in (cell, cl, fill, cu, cv)); m = fill >= .5; lb, k = label(m, np.ones((3, 3))); c = np.bincount(lb.ravel()); c[0] = 0; m = (c >= s.J['r'].get('blob', [14])[0] * s.u ** 2)[lb]; b = np.where(m, cell, -1).astype(np.int8); s.last = b.copy()
        # 겹침 선: 앞에 온 부위의 가장자리 바로 뒤 칸을 한 단계 어둡게(원화에서 떨어져 있던 두 곳이 맞닿은 자리만)
        for dy, dx in D.N4:
            a = D.shift(m, dy, dx, False) & m; far = np.hypot(D.shift(cu, dy, dx, 0) - cu, D.shift(cv, dy, dx, 0) - cv) > 3.2 * S * s.u; up = D.shift(cl, dy, dx, -1) > cl; z = a & far & up; b[z] = s.dark[s.last[z]]
        return D.wrap(b)
