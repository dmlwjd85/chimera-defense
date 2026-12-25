"""관절을 찍어 둔 도트 한 장 → 부위·이음매 무게 → 자세마다 몸 전체를 다시 찍기.
네발(quad) 자세 값은 tools/sculpt/quad.py와 같음(늑대 동작을 그대로 씀). 뼈 길이는 늘 같고, 그림을 자르거나 두 장을 섞지 않음."""
import ctypes, os, sys, numpy as np
from scipy.ndimage import distance_transform_edt, label
import dotimg as D, look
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
def scale(J, k):
    """110칸짜리로 적은 관절을 k배 촘촘한 그림에 맞춤(바깥선 2칸은 그대로)"""
    o = {'kind': J['kind'], 'r': {n: list(np.array(v) * (1 if n in ('dip', 'tailgain') else k)) for n, v in J['r'].items()}}; o['r']['unit'] = [J['r'].get('unit', [1])[0] * k]
    if 'jaw' in J['r']: q = J['r']['jaw']; o['r']['jaw'] = [q[0] * k, q[1] * k - 1, *q[2:]]
    for n, v in J.items():
        if n not in o: o[n] = (v - 2) * k + 2 if isinstance(v, np.ndarray) else v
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
SIDE = {'f': 1, 'h': -1}      # 앞다리 팔꿈치는 뒤로, 뒷다리 무릎은 앞으로
class Rig:
    LIMB = ('fn', 'ff', 'hn', 'hf'); FAR = ('ff', 'hf')
    def __init__(s, path, spec, eyes=(), k=1):
        s.o, s.cols = D.load(path); s.b = D.strip(s.o); s.J = J = parse(spec) if k == 1 else scale(parse(spec), k); s.H, s.W = s.b.shape; c = None; s.u = J['r'].get('unit', [1])[0]; s.S = 8 if s.u < 1.5 else 4      # unit: 칸이 몇 배 촘촘한지(1 = 세로 110칸 안팎)
        if 'mouth' in J:
            look.ensure.keep = set(); c = []
            for want in (look.RED, look.PINK, look.WHITE): s.b, s.o, s.cols, k = look.ensure(s.b, s.o, s.cols, want, 60 if want != look.WHITE else 110); look.ensure.keep.add(k); c.append(k)
        s.dark = D.darker(s.cols); s.build(); s.looks = [0]; he = s.layers.index('head') if 'head' in s.layers else 0; base = {'': s.b}
        if eyes: base['z'] = look.closeeyes(s.b, eyes, u=int(round(s.u))); s.tex('z0', base['z'])
        if c:
            dp = J['r'].get('jaw', [6])[0]; fg = int((J['r'].get('jaw', [6, 3]) + [3])[1])
            for z, b in base.items():
                for i, a in enumerate((11, 25, 38), 1): o2, new = look.openmouth(b, s.L, he, J['mouth'], dp, a * (J['r'].get('jaw', [6, 3, 1]) + [3, 1])[2 if len(J['r'].get('jaw', [])) > 2 else -1], c, fg); s.tex(f'{z}{i}', o2, new)
        s.src['0'] = s.src['rest']
    # ── 뼈: 이름 → (선분, 굵기 양끝, 겹)
    def bones(s):
        J, r = s.J, s.J['r']; t = r.get('torso', [13, 12, 16]); B = {}; hip, ch, nk, hd = (J[k][0] for k in ('hip', 'chest', 'neck', 'head')); mid = J['loin'][0] if 'loin' in J else (hip + ch) / 2; s.mid = mid
        r = s.J['r']; B['pelvis'] = (hip, mid, t[0], t[1], 'body'); B['chestb'] = (mid, ch, t[1], t[2], 'body'); B['neckb'] = (ch, hd, t[2] * .8, r.get('neck', [11])[0], 'body'); B['headb'] = (hd, J['nose'][0], r.get('head', [13, 8])[0], r.get('head', [13, 8])[-1], 'head')
        for k in s.LIMB:
            if k in J: q = J[k]; w = r.get(k, r.get(k[0], [9, 6, 5, 6] if k[0] == 'f' else [11, 7, 4.5, 5.5])); B.update({k + str(i + 1): (q[i], q[i + 1], w[i], w[i + 1], k) for i in range(3)})
        if 'tail' in J:
            q = J['tail']; w = r.get('tail', [4, 4]); w = np.interp(np.linspace(0, 1, len(q)), np.linspace(0, 1, len(w)), w); B.update({f'tail{i}': (q[i], q[i + 1], w[i], w[i + 1], 'tail') for i in range(len(q) - 1)})
        for i in range(1, len(J.get('fan', []))): w = r.get('fan', [7, 9]); q = J['fan'][0] * .82 + J['fan'][i] * .18; B[f'fan{i}'] = (q, J['fan'][i], w[0], w[1], 'tail')
        return B
    def build(s):
        H, W = s.H, s.W; m = s.b >= 0; yy, xx = np.mgrid[0:H + 1, 0:W + 1].astype(float); s.B = B = s.bones(); names = list(B); s.names = names
        def dist(px, py, b): a, c, ra, rc, _ = b; d = c - a; L = max(1e-6, d @ d); t = np.clip(((px - a[0]) * d[0] + (py - a[1]) * d[1]) / L, 0, 1); return np.hypot(px - a[0] - t * d[0], py - a[1] - t * d[1]) / (ra + (rc - ra) * t), t
        cy, cx = np.mgrid[0:H, 0:W] + .5; C = np.stack([dist(cx, cy, B[n])[0] for n in names]); s.C = C
        lay = [B[n][4] for n in names]; s.layers = [l for l in ('ff', 'hf', 'tail', 'body', 'head', 'hn', 'fn') if l in lay]; order = s.J.get('order'); s.layers = order.split() if isinstance(order, str) else s.layers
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
                q = Path(s.J[k]).contains_points(np.stack([cx.ravel(), cy.ravel()], -1)).reshape(H, W) & m; L[q] = s.layers.index(k[1:].rstrip('0123456789'))
        s.L = L; s.V = np.stack([xx, yy], -1)
        # 꼭짓점마다 뼈 무게(겹마다 따로): 관절 근처에서만 부드럽게 섞음
        CV = np.stack([dist(xx, yy, B[n])[0] for n in names]); s.wt = {}
        for l in s.layers:
            own = [i for i in range(len(names)) if lay[i] == l]; w = np.zeros((len(names), H + 1, W + 1)); k = 5.0 if l != 'tail' else 1.6 if 'fan' in s.J else 2.2; e = np.exp(-k * (CV - CV[own].min(0)))
            for i in own: w[i] = e[i]
            if l == 'tail' and 'fan' in s.J:      # 부채 꼬리: 뿌리 둘레는 엉덩이를 따라감
                c0 = s.J['fan'][0]; g = 1 - smooth((np.hypot(xx - c0[0], yy - c0[1]) - 8 * s.u) / 26 / s.u); w /= w.sum(0); w *= 1 - g; w[names.index('pelvis')] += g
            elif l in s.LIMB or l == 'tail':      # 뿌리 관절에서는 몸통 무게로 이어짐
                a, c, ra, rc, _ = B[names[own[0]]]; d = c - a; LL = np.hypot(*d); t = ((xx - a[0]) * d[0] + (yy - a[1]) * d[1]) / LL; g = 1 - smooth((t + ra * .35) / (ra * .35 + LL * .75)); par = [names.index(n) for n in (('pelvis',) if l[0] in 'ht' else ('chestb', 'neckb'))]
                q = np.exp(-k * (CV[par] - CV[par].min(0))); q /= q.sum(0); own_sum = w.sum(0); w /= own_sum; w *= (1 - g)
                for i, z in zip(par, q): w[i] += g * z
            elif l == 'head':      # 목과 머리 사이
                a = B['headb'][0]; d = B['headb'][1] - a; d = d / np.hypot(*d); u = s.J['neck'][0]; d2 = a - u; d2 = d2 / np.hypot(*d2); d = d + d2; d /= np.hypot(*d); t = (xx - a[0]) * d[0] + (yy - a[1]) * d[1]; g = 1 - smooth((t + 9 * s.u) / 11 / s.u); w /= w.sum(0); w *= 1 - g; w[names.index('neckb')] += g
            else:      # 몸통: 다리 뿌리 둘레는 그 다리의 윗마디를 조금 따라감
                w /= w.sum(0)
            s.wt[l] = w / w.sum(0)
        s.edge = {l: D.grow(np.pad(s.L == i, ((0, 1), (0, 1))), 0) for i, l in enumerate(s.layers)}; s.src = {}; s.tex('rest', s.b)
    def face(s, q):
        """자세의 jaw(입)·eye(눈) 값 → 쓸 그림 이름"""
        j = q.get('jaw', 0); k = 0 if j < 7 else 1 if j < 20 else 2 if j < 40 else 3; z = 'z' if q.get('eye', 0) > .6 and 'z0' in s.src else ''; n = f'{z}{k}'; return n if n in s.src else f'{z}0' if f'{z}0' in s.src else 'rest'
    def tex(s, name, b, new=None):
        """부위마다 그릴 그림(8배). 가려져 있던 먼 다리·몸통은 가까운 제 색으로 이어 채움"""
        T = {}; m = b >= 0; cy, cx = np.mgrid[0:s.H, 0:s.W] + .5; he = s.layers.index('head') if 'head' in s.layers else -1
        for i, l in enumerate(s.layers):
            own = (s.L == i) & m & (~new if new is not None else True) | ((new & m) if new is not None and i == he else np.zeros_like(m)); ids = [j for j, n in enumerate(s.names) if s.B[n][4] == l]; inside = s.C[ids].min(0) < (.92 if l != 'body' else .95); ext = D.grow(own, 1)
            if l in s.FAR: ext |= inside & (s.L >= 0)
            if l == 'body': ext |= inside & (s.L >= 0)
            if l == 'tail' and 'fan' in s.J: ext |= (inside | (np.hypot(*(np.stack([cx - 0, cy - 0]) - s.J['fan'][0][:, None, None])) < 24 * s.u)) & (s.L >= 0)
            if l == 'head': ext = D.grow(own, 2) & (s.L >= 0) | own
            ext &= m | own; ext |= own
            near = distance_transform_edt(~own, return_distances=False, return_indices=True); g = np.where(ext, b[tuple(near)], -1); g[own] = b[own]
            T[l] = (np.ascontiguousarray(D.big(g.astype(np.int8), s.S)), np.ascontiguousarray((g >= 0).astype(np.uint8)), g)
        s.src[name] = T
    def solve(s, q):
        """자세 → 뼈마다 변환"""
        J = s.J; k = s.u; g = lambda n, d=0: q.get(n, d); T = {}; R = M(); hip, ch, nk, hd = (J[n][0] for n in ('hip', 'chest', 'neck', 'head')); dip = s.J['r'].get('dip', [.72])[0]; yv = g('y'); yv = yv if yv > 0 or g('loose') or g('lie') else yv * dip; mv = np.array([g('x'), -yv]) * k
        pit, b = g('pitch'), g('bend'); root = R.then(hip, pit, move=mv); T['pelvis'] = root.then(hip, b * .5); lo = T['pelvis'].then(s.mid, -b * .5); T['chestb'] = lo.then((s.mid + ch) / 2, -b * .5, 1 + .012 * g('sq')); n, h = (list(g('neck', [0])) + [0, 0])[:3], (list(g('head', [0])) + [0, 0])[:3]
        T['neckb'] = T['chestb'].then(nk if 'neckp' not in J else J['neckp'][0], n[0] * .8); T['headb'] = T['neckb'].then(hd, h[0] * .8 + h[2] * .35)
        W = np.degrees(np.arctan2(T['headb'].A[0, 1], T['headb'].A[0, 0])); hurt = q.get('eye', 0) * .45; w2 = W if g('free') else W * max(.12, hurt) if W > 0 else max(W * .75, -34); dl = w2 - W; T['neckb'] = T['neckb'].then(nk, dl * .35); T['headb'] = T['neckb'].then(hd, h[0] * .8 + h[2] * .35 + dl * .65)
        for l in s.LIMB:
            if l not in J: continue
            q4 = J[l]; f = (list(g(l, [0, 0, 0, 0])) + [0] * 4)[:4]; par = T['pelvis' if l[0] == 'h' else 'chestb']; top = par(q4[0]); toe = q4[3] + np.array([f[0], -f[1]]) * k; low = toe + rot(q4[2] - q4[3], np.zeros(2), -f[2] * .8)
            l1, l2 = np.hypot(*(q4[1] - q4[0])), np.hypot(*(q4[2] - q4[1])); u, v = q4[2] - q4[0], q4[1] - q4[0]; side = np.sign(u[0] * v[1] - u[1] * v[0]) or 1; fl = max(q4[3][1] - s.B[l + '2'][2] * .8, top[1] + 2); side = SIDE[l[0]] if s.J['kind'] == 'quad' else side; kn, low2 = ik(top, low, l1, l2, side, fl if abs(f[1]) < 2 else None); toe = toe + low2 - low
            T[l + '1'] = bone(q4[0], q4[1], top, kn); T[l + '2'] = bone(q4[1], q4[2], kn, low2); T[l + '3'] = bone(q4[2], q4[3], low2, toe)
        if 'tail' in J:
            t = g('tail', [[0, 0]] * 4); t = [list(x) for x in t] if isinstance(t[0], (list, tuple)) else [[t[2 * i], t[2 * i + 1]] for i in range(4)]; par = T['pelvis']; q5 = J['tail']; n5 = len(q5) - 1; gain = s.J['r'].get('tailgain', [.5])[0]
            for i in range(n5): a = t[min(3, i * 4 // n5)]; par = par.then(q5[i], gain * (1 - .55 * i / max(1, n5 - 1)) * (a[0] + .6 * a[1]) * 4 / max(4, n5)); T[f'tail{i}'] = par
        if 'fan' in J:
            t = g('tail', [[0, 0]] * 4); t = np.ravel(t); n5 = len(J['fan']) - 1; sp5 = g('spread'); c0 = J['fan'][0]
            for i in range(1, n5 + 1):
                k5 = (i - 1) / max(1, n5 - 1); a = .16 * np.interp((i * .37) % 1 * 3, range(4), t[::2]) + .5 * np.interp(k5 * 3, range(4), t[1::2]); T[f'fan{i}'] = T['pelvis'].then(c0, a + sp5 * .3 * (1 - 2 * k5), 1 + .0035 * max(-30, sp5))
        z = 1 + g('zoom', 0)      # moves.py는 1에서 벗어난 만큼을 줌
        if z != 1: c = np.array([ch[0], J['ground']]) if 'ground' in J else np.array([ch[0], s.H - 2.]); T = {a: M(v.A * z, (v.t - c) * z + c) for a, v in T.items()}
        sp = g('spin')      # 공중제비: 온몸을 한 점(몸 가운데)을 축으로
        if sp: c = T['chestb'](s.mid); X = M().then(c, sp); T = {a: M(X.A @ v.A, X.A @ v.t + X.t) for a, v in T.items()}
        return T
    def draw(s, q, gw=232, gh=232, ox=0, oy=0, tex=None, prev=None, hold=.62, snap=True):
        """돌려줌: 칸 색 번호판(gh×gw). ox, oy = 원화 왼쪽 위가 놓일 칸"""
        S = s.S; T = s.solve(q); tex = tex or s.face(q); ph = q.get('ph', 0)
        A = np.stack([T[n].A for n in s.names]); t = np.stack([T[n].t for n in s.names]); ow, oh = gw * S, gh * S; out = np.full((oh, ow), -1, np.int8); la = np.full((oh, ow), 0, np.int8); u, v = np.zeros((oh, ow), np.int16), np.zeros((oh, ow), np.int16)
        if q.get('rest') and q.get('belly', 0) > .5:      # 배를 깔고 쓰러짐: 몸통이 땅에 닿을 만큼 내린 뒤 다리를 다시 풂
            lo = max(float((np.einsum('nyx,na,yxa->yx', s.wt[l], A[:, 1], s.V) + np.einsum('nyx,n->yx', s.wt[l], t[:, 1]))[s.edge[l]].max()) for l in ('body',)); q = {**q, 'y': q.get('y', 0) - (s.H - 2 + s.J['r'].get('sink', [3])[0] * s.u - q.get('up', 0) * s.u - lo) / s.u * q['rest'], 'rest': 0, 'lie': 1}; T = s.solve(q); A = np.stack([T[n].A for n in s.names]); t = np.stack([T[n].t for n in s.names])
        gy = None
        if q.get('rest') and q.get('belly', 0) <= .5:      # 등·옆구리로 누움: 몸통 뼈 굵기로 땅에 얹고, 땅 밑으로 나가는 털은 바닥에 눌려 납작해짐
            lo = max(T[n](s.B[n][j])[1] + s.B[n][2 + j] * (.72 if n != 'headb' else .8) for n in ('pelvis', 'chestb', 'headb') for j in (0, 1)); t = t.copy(); t[:, 1] += (s.H - 2 - q.get('up', 0) * s.u - lo) * q['rest']; gy = s.H - 2 if q['rest'] > .8 else None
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
        cell, cl, fill, cu, cv = (a.reshape(gh, gw) for a in (cell, cl, fill, cu, cv)); m = fill >= .5; lb, k = label(m, np.ones((3, 3))); c = np.bincount(lb.ravel()); c[0] = 0; m = (c >= 14 * s.u ** 2)[lb]; b = np.where(m, cell, -1).astype(np.int8); s.last = b.copy()
        # 겹침 선: 앞에 온 부위의 가장자리 바로 뒤 칸을 한 단계 어둡게(원화에서 떨어져 있던 두 곳이 맞닿은 자리만)
        for dy, dx in D.N4:
            a = D.shift(m, dy, dx, False) & m; far = np.hypot(D.shift(cu, dy, dx, 0) - cu, D.shift(cv, dy, dx, 0) - cv) > 3.2 * S * s.u; up = D.shift(cl, dy, dx, -1) > cl; z = a & far & up; b[z] = s.dark[s.last[z]]
        return D.wrap(b)
