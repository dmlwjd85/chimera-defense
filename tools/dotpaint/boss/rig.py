"""보스 공용 뼈대(멧돼지 puppet.py를 어느 몸에나 쓰게 고침). 자세 하나 → 온몸을 처음부터 다시 찍은 도트 한 장. 뼈 길이는 늘 같음, 선 자세 = 시안 그대로.
보스 파일(<보스>.py)이 정하는 것: 시안(색 번호 판) · 부위 · 뼈 · 자세. 자세 값(생략 = 선 자세), 길이는 그림 칸, 각도는 도:
  x y z  몸을 옮김(y 위 +)   pitch yaw roll  온몸(+ = 앞을 듦 · 보는 쪽으로 돎 · 숙임)   sq  납작(+)·길쭉(−)   zoom  크기   jaw  입
  <뼈>   [끄덕(앞 듦 +), 도리, 숙임]   <뼈>_t [앞, 위] 뼈를 옮김   <다리·팔 이름>  [앞, 위, 끝 숙임] 발·손을 선 자리에서 옮긴 양(무릎·팔꿈치는 저절로. rel에 넣은 팔은 몸의 x·y를 따라감)   <팔>_s  어깨를 앞으로 내밂
  face   얼굴 이름(시안 말고 다른 표정을 쓸 때)"""
import ctypes, os, subprocess, numpy as np
from kit import Z, MID, hexrgb
from scipy.ndimage import label, distance_transform_edt as edt, binary_erosion
from scipy.spatial.transform import Rotation as Ro
HERE = os.path.dirname(os.path.abspath(__file__)); SRC = os.path.join(HERE, '..', 'boar', 'skin.c'); SO = '/tmp/boss_skin.so'
if not os.path.exists(SO) or os.path.getmtime(SO) < os.path.getmtime(SRC): subprocess.run(['gcc', '-O3', '-march=native', '-ffast-math', '-shared', '-fPIC', SRC, '-o', SO, '-lm'], check=True)
CSO = '/tmp/boss_cell.so'; CSRC = os.path.join(HERE, 'cell.c')
if not os.path.exists(CSO) or os.path.getmtime(CSO) < os.path.getmtime(CSRC): subprocess.run(['gcc', '-O3', '-march=native', '-shared', '-fPIC', CSRC, '-o', CSO], check=True)
CELL = ctypes.CDLL(CSO)
def cellmode(col, grp, prev, nc, nl, ss):
    """칸마다 (덮인 표본 수, 가장 많은 부위, 가장 많은 색, 그 수, 앞 장 색의 수)"""
    H, W = col.shape[0] // ss, col.shape[1] // ss; o = [np.zeros((H, W), np.int32) for _ in range(5)]; p = lambda a: a.ctypes.data_as(ctypes.c_void_p); q = None if prev is None else np.ascontiguousarray(prev, np.int64); col, grp = np.ascontiguousarray(col, np.int16), np.ascontiguousarray(grp, np.int16)
    CELL.cellmode(H, W, ss, p(col), p(grp), None if q is None else p(q), nc, nl, *[p(a) for a in o]); return o
LIB = ctypes.CDLL(SO); SS = 4; UP = 4; F = 430.; PAD = 25; PF = int(PAD * Z)      # 길이는 모두 큰 칸(1), 그림은 Z배 잘게. 자리(OX·OY)와 PAD는 5의 배수라야 온 칸에 맞음
V = lambda *a: np.array(a, float)
sm = lambda x, a, b: np.clip((x - a) / (b - a + 1e-9), 0, 1) ** 2 * (3 - 2 * np.clip((x - a) / (b - a + 1e-9), 0, 1))
def R(pitch=0, yaw=0, nod=0):
    p, w, n = np.radians([-pitch, yaw, nod]); c, s = np.cos, np.sin
    return np.array([[c(p), -s(p), 0], [s(p), c(p), 0], [0, 0, 1]]) @ np.array([[c(w), 0, -s(w)], [0, 1, 0], [s(w), 0, c(w)]]) @ np.array([[1, 0, 0], [0, c(n), s(n)], [0, -s(n), c(n)]])
def ang(v): return np.degrees(np.arctan2(v[1], v[0]))
def ik(a, t, l1, l2, side):
    d = t - a; L = np.hypot(d[0], d[1]); u = d / (L + 1e-9); u[2] = 0; L2 = np.clip(L, abs(l1 - l2) + .5, (l1 + l2) * .998); end = a + u * L2; x = (l1 * l1 - l2 * l2 + L2 * L2) / (2 * L2); h = np.sqrt(max(0, l1 * l1 - x * x)); n = V(-u[1], u[0], 0) * side; return a + u * x + n * h, end
def epx(a):
    p = np.pad(a, 1, mode='edge'); A_, B, C_, D = p[:-2, 1:-1], p[1:-1, 2:], p[1:-1, :-2], p[2:, 1:-1]; o = np.repeat(np.repeat(a, 2, 0), 2, 1)
    o[::2, ::2] = np.where((C_ == A_) & (C_ != D) & (A_ != B), A_, a); o[::2, 1::2] = np.where((A_ == B) & (A_ != C_) & (B != D), B, a); o[1::2, ::2] = np.where((D == C_) & (D != B) & (C_ != A_), C_, a); o[1::2, 1::2] = np.where((B == D) & (B != A_) & (D != C_), D, a); return o
big = lambda a: epx(epx(a.astype(np.int16)))
def near(a, good): i = edt(~good, return_distances=False, return_indices=True); return a[i[0], i[1]]
def melt(lv, good, m, it=900):
    """가려졌던 자리의 밝기를 둘레에서 스며들게(라플라스) → 단계로 나눔. lv = 밝기 단계(소수)"""
    x = near(np.where(good, lv, 0), good).astype(float); z = m & ~good
    for _ in range(it): x[z] = ((np.roll(x, 1, 0) + np.roll(x, -1, 0) + np.roll(x, 1, 1) + np.roll(x, -1, 1)) / 4)[z]
    return x
class Bone:
    def __init__(s, j, p, r): s.j, s.p, s.r = j, p, r
    def at(s, q): return (np.asarray(q, float) - s.j) @ s.r.T + s.p
def mixrot(b0, b1, w, q):
    a = b0.r; s0 = np.cbrt(np.linalg.det(a)); d = Ro.from_matrix(np.linalg.inv(a / s0) @ (b1.r / np.cbrt(np.linalg.det(b1.r)))).as_rotvec(); lv = np.round(w * 24) / 24; o = np.empty_like(q)
    for v in np.unique(lv): m = lv == v; r = (a / s0) @ Ro.from_rotvec(d * v).as_matrix() * s0; o[m] = (q[m] - b1.j) @ r.T + b1.p
    return o
def joint(b0, b1, w, q):
    """관절에서 이어짐. 뒤 뼈가 관절에서 떨어져 나갔으면(어깨를 옮긴 팔, 앞으로 뺀 턱) 떨어진 만큼을 고르게 나눠 늘임"""
    p = b0.at(b1.j); d = b1.p - p; return mixrot(b0, b1, w, q) if np.abs(d).max() < 1e-6 else mixrot(b0, Bone(b1.j, p, b1.r), w, q) + w[:, None] * d
class Boss:
    def __init__(s, k, pal, size, off, center, ground, bones, limbs=None, thin=(), keep=(), lines=(0, 1)):
        """k 시안(색 번호, 빈칸 -1) · size 한 장 크기 · off 시안이 놓일 자리 · center 원근의 가운데 · ground 발밑 y(시안 칸)
        bones {이름: (부모, (x,y,z))}, 부모 None = 온몸 · limbs {이름: (부모 뼈, 어깨, 팔꿈치, 끝, …)}"""
        s.A = np.pad(k, PF, constant_values=-1); s.S = s.A.shape; s.U, s.Y = np.meshgrid((np.arange(s.S[1]) + .5) / Z - PAD, (np.arange(s.S[0]) + .5) / Z - PAD); s.pal = pal
        i_ = s.A >= 0; s.EDGE = i_ & np.isin(s.A, lines) & ~(np.roll(i_, 1, 0) & np.roll(i_, -1, 0) & np.roll(i_, 1, 1) & np.roll(i_, -1, 1)); assert not any(v % 5 for v in (*size, *off)), '크기와 자리는 5의 배수'; s.W, s.H = size; s.OX, s.OY = off; s.w, s.h = [int(round(v * Z)) for v in size]; s.ox, s.oy = [int(round(v * Z)) for v in off]; s.sole = s.oy + int(np.nonzero((k >= 0).any(1))[0].max()); s.C = V(*center); s.ground = ground; s.J = {n: s.lift(V(*j)) for n, (p, j) in bones.items()}; s.par = {n: p for n, (p, j) in bones.items()}; s.limbs = {}
        for n, L_ in (limbs or {}).items(): S_, K_, E_ = [s.lift(V(*q)) for q in L_[1:4]]; d = E_ - S_; s.limbs[n] = (L_[0], S_, K_, E_, 1 if (K_ - S_)[:2] @ [-d[1], d[0]] > 0 else -1)      # 굽는 쪽은 시안대로
        s.L = []; s.thin = set(thin); s.keep = {frozenset(x) for x in keep}; s.lines = lines; s.warp = {}; s.rel = (); s.last = None; s.face = 'head'
    RGB = property(lambda s: np.array([hexrgb(c) for c in s.pal], np.uint8))
    def lift(s, q): q = np.asarray(q, float); k = (F - q[..., 2:]) / F; return np.concatenate([s.C + (q[..., :2] - s.C) * k, q[..., 2:]], -1)
    def poly(s, pts, sc=8):
        from PIL import Image, ImageDraw
        im = Image.new('L', (s.S[1] * sc, s.S[0] * sc)); ImageDraw.Draw(im).polygon([((x + PAD) * sc * Z, (y + PAD) * sc * Z) for x, y in pts], fill=255); return np.asarray(im.resize((s.S[1], s.S[0]), Image.BOX)) > 127
    def pad(s, m): return np.pad(m, PF)
    def layer(s, name, mask, chain, depth, bulge=0, more=(), ramp=None, bad=None, r=7, faces=None, clean=True, fill=None):
        """mask 보이는 칸(시안 판) · chain [뼈…] 앞 뼈부터 차례로 이어짐 · more 가려졌던 자리 다각형들 · ramp 그 자리를 채울 색 단계 · bad 채울 때 본뜨지 않을 칸"""
        A = s.A; m = s.pad(mask) if mask.shape != s.S else mask; m = m & (A >= 0) & ~s.EDGE; O = s.lines; ring = m & ~binary_erosion(m, np.ones((3, 3))); good = m & ~(ring & np.isin(A, O) & clean); a = near(A, good); e = np.zeros(s.S, bool)
        for p in more: e |= s.poly(p) if isinstance(p, (list, tuple)) else (s.pad(p) if p.shape != s.S else p)
        e &= ~m
        if e.any():
            if fill is not None: a = np.where(e, fill, a)      # 가려졌던 자리에 옷 주름 등을 그려 넣음
            elif ramp:
                ok = good & np.isin(A, ramp) & (True if bad is None else ~s.pad(bad)); lut = np.zeros(64); lut[list(ramp)] = np.arange(len(ramp)); f = melt(lut[np.clip(A, 0, 63)], ok, ok | e); a = np.where(e, np.array(ramp)[np.clip(np.round(f), 0, len(ramp) - 1).astype(int)], a)
        full = m | e; F_ = {None: a}
        for n, fn in (faces or {}).items(): F_[n] = fn(a.copy())
        d = edt(full); st = 3; ys, xs = np.nonzero(full); x0, x1, y0, y1 = max(0, xs.min() - 3), xs.max() + 4, max(0, ys.min() - 3), ys.max() + 4; gx, gy = np.arange(x0, x1 + st, st), np.arange(y0, y1 + st, st); X, Y = np.meshgrid(gx, gy); n = len(gx); X = np.clip(X, 0, s.S[1] - 1); Y = np.clip(Y, 0, s.S[0] - 1)
        dd = np.minimum(d[Y, X] / Z, 12) / 12; z = depth + bulge * np.sqrt(1 - (1 - dd) ** 2); uv = np.stack([X.ravel() / Z - PAD, Y.ravel() / Z - PAD], 1).astype(np.float32); q0 = np.c_[uv, z.ravel()].astype(float); i = np.arange((len(gy) - 1) * n).reshape(-1, n)[:, :-1].ravel()
        s.L.append(dict(name=name, chain=chain, r=r, uv=uv, q0=q0, q=s.lift(q0), tri=np.concatenate([np.stack([i, i + 1, i + n], 1), np.stack([i + 1, i + n + 1, i + n], 1)]).astype(np.int32), tex={k: big(v) for k, v in F_.items()}, msk=(big(full.astype(int)) > 0).astype(np.uint8), raw=(full, a)))
        s.idx = {l['name']: i for i, l in enumerate(s.L)}; return full, a
    def bones(s, P):
        g = lambda k, d=0: P.get(k, d); l3 = lambda k: (list(np.ravel(g(k, [0, 0, 0]))) + [0, 0, 0])[:3]; b = {}
        late = {}
        for n, p in s.par.items():
            if p is not None and p not in b: late[n] = p; continue      # 손에 든 것(무기): 팔을 다 맞춘 뒤
            r = R(*l3(n)); o = l3(n + '_t'); o = V(o[0], -o[1], o[2])
            if p is None: b[n] = Bone(s.J[n], s.J[n] + V(g('x'), g('sink') - g('y'), g('z')) + o, R(g('pitch'), g('yaw'), g('roll')) @ r)
            else: b[n] = Bone(s.J[n], b[p].at(s.J[n]) + b[p].r @ o, b[p].r @ r)
            if n == s.face:      # 얼굴: 조금 도는 것은 안 돌린 것으로, 자리는 온 칸으로(자글거리지 않게)
                q = b[n].r; a_ = np.degrees(np.arccos(np.clip((np.trace(q / np.cbrt(np.linalg.det(q))) - 1) / 2, -1, 1))); s.small = a_ < 3.2
                if s.small: b[n].r = np.eye(3)
                b[n].raw = (b[n].p - s.J[n])[:2].copy()
                if 'lock' in P: b[n].p = s.J[n] + V(*P['lock'], 0 if s.small else (b[n].p - s.J[n])[2])
        for n, (p, S_, K_, E_, side) in s.limbs.items():
            f = l3(n); q_ = l3(n + '_s'); a = b[p].at(S_ + V(q_[0], -q_[1], q_[2])); toe = np.radians(max(0, f[2])); t = E_ + V(f[0], -f[1] - 6 * np.sin(toe), 0) + (V(g('x'), -g('y'), 0) if n in s.rel else 0); l1, l2 = np.hypot(*(K_ - S_)[:2]), np.hypot(*(E_ - K_)[:2]); kn, en = ik(a, t, l1, l2, side); kn[2] = a[2] + K_[2] - S_[2]; en[2] = a[2] + E_[2] - S_[2]; w = R(0, g('yaw') * .35, 0)
            b[n + '0'] = b[p]; b[n + '1'] = Bone(S_, a, R(-(ang(kn - a) - ang(K_ - S_)), 0, 0) @ w); b[n + '2'] = Bone(K_, kn, R(-(ang(en - kn) - ang(E_ - K_)), 0, 0) @ w); b[n + '3'] = Bone(E_, en, R(-f[2], 0, 0) @ w)
        for n, p in late.items(): o = l3(n + '_t'); q = b[p]; free = Bone(q.j, q.p, R(0, g('yaw') * .35, 0)) if p[-1] == "3" and p[:-1] in s.limbs else q; b[n] = Bone(s.J[n], free.at(s.J[n]) + free.r @ V(o[0], -o[1], o[2]), free.r @ R(*l3(n)))
        return b
    def pose(s, l, b, P):
        ch, q, u = l['chain'], l['q'], l['q0']; o = b[ch[0]].at(q)
        for i in range(1, len(ch)):
            j = b[ch[i]].j; prv = b[ch[i - 1]].j; nxt = b[ch[i + 1]].j if i + 1 < len(ch) else None; d1 = (j - prv)[:2]; d1 = d1 / (np.hypot(*d1) + 1e-6)
            if nxt is not None: d2 = (nxt - j)[:2]; d2 = d2 / (np.hypot(*d2) + 1e-6); d = d2 if i == 1 else d1 + d2
            else: d = l.get('tip', d1)
            d = np.asarray(d, float); d = d / (np.hypot(*d) + 1e-6); r = l['r'] if np.isscalar(l['r']) else l['r'][i - 1]; t = (q[:, :2] - j[:2]) @ d + (l.get('up', 0) if nxt is None else 0); w = sm(t, -r, r); m = w > 0
            if i > 1: m &= reach
            if m.any(): o[m] = (b[ch[i - 1]].at(q[m]) * (1 - w[m, None]) + b[ch[i]].at(q[m]) * w[m, None]) if l.get('lbs') else joint(b[ch[i - 1]], b[ch[i]], w[m], q[m])      # lbs = 이어지지 않은 두 뼈(골반과 땅에 붙은 옷자락) 사이를 고르게 늘임
            reach = t > -r if i == 1 else reach & (t > -r)
        f = s.warp.get(l['name'])
        return f(o, u, b, P) if f else o
    def screen(s, o, P):
        z = 1 + P.get('zoom', 0); k = F / (F - np.clip(o[:, 2], -200, 200)) * z; x = s.C[0] + (o[:, 0] - s.C[0]) * k; y = s.C[1] + (o[:, 1] - s.C[1]) * k; q = P.get('sq', 0) * .01; px = s.C[0] + P.get('x', 0); x = px + (x - px) * (1 + q * .8); y = s.ground + (y - s.ground) * (1 - q)
        return np.stack([(x + s.OX) * SS * Z, (y + s.OY) * SS * Z, o[:, 2]], 1).astype(np.float32)
    def hires(s, P):
        b = s.bones(P); w, h = s.w * SS, s.h * SS; col = np.full(w * h, -1, np.int16); grp = np.full(w * h, -1, np.int16); ptr = lambda a: a.ctypes.data_as(ctypes.c_void_p); order = P.get('order', {}); hide = P.get('hide', ())
        for i, l in sorted(enumerate(s.L), key=lambda t: t[0] + order.get(t[1]['name'], 0)):
            if l['name'] in hide: continue
            v = s.screen(s.pose(l, b, P), P); x0, y0 = np.floor(v[:, :2].min(0)).astype(int) - 1; x1, y1 = np.ceil(v[:, :2].max(0)).astype(int) + 2; x0, y0, x1, y1 = max(0, x0), max(0, y0), min(w, x1), min(h, y1)
            if x1 <= x0 or y1 <= y0: continue
            bw, bh = int(x1 - x0), int(y1 - y0); v[:, 0] -= x0; v[:, 1] -= y0; zb = np.full(bw * bh, -1e9, np.float32); ub = np.empty(bw * bh, np.float32); vb = np.empty(bw * bh, np.float32); mk = l['msk']; LIB.skin(len(l['tri']), ptr(l['tri']), ptr(v), ptr(l['uv']), bw, bh, ptr(mk), mk.shape[1], mk.shape[0], ctypes.c_float(UP * Z), ctypes.c_float(PAD), ptr(zb), ptr(ub), ptr(vb))      # 이 부위가 놓이는 자리만
            m = np.flatnonzero(zb > -1e8); tx = l['tex'].get(P.get('face'), l['tex'][None]); at = (m // bw + y0) * w + m % bw + x0; col[at] = tx[np.clip(((vb[m] + PAD) * UP * Z).astype(int), 0, tx.shape[0] - 1), np.clip(((ub[m] + PAD) * UP * Z).astype(int), 0, tx.shape[1] - 1)]; grp[at] = i
        return col.reshape(h, w), grp.reshape(h, w)
    def draw(s, P, prev=None, hold=1.):
        W, H = s.w, s.h; O, DK = s.lines[0], s.lines[-1]; col, grp = s.hires(P); n = len(s.L); cov, top, best, mx, cp = cellmode(col, grp, prev, len(s.pal), n, SS); rk = np.arange(n) + [P.get('order', {}).get(l['name'], 0) for l in s.L]; rank = np.argsort(np.argsort(rk, kind='stable')); need = np.where(np.isin(top, [s.idx[t] for t in s.thin if t in s.idx]), 6, 8); ins = cov >= need
        if prev is not None: ins = cov >= np.where(prev >= 0, need - 3 * (1 - hold), need + 3 * (1 - hold))
        if prev is not None: best = np.where(ins & (prev >= 0) & (cp >= hold * mx) & (cp > 0), prev, best)
        out = np.where(ins, best, -1); s.last = out.copy(); keep = np.zeros((n, n), bool)
        for i, l in enumerate(s.L):
            for j, m_ in enumerate(s.L): keep[i, j] = frozenset((l['name'], m_['name'])) in s.keep
        tr = np.where(ins, rank[top], -1); tt = np.where(ins, top, -1)
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
            q, qt = np.roll(tr, (dy, dx), (0, 1)), np.roll(tt, (dy, dx), (0, 1)); f = ins & (q > tr) & (tr >= 0) & (qt >= 0); f &= ~keep[np.clip(qt, 0, n - 1), np.clip(tt, 0, n - 1)]; out[f & ~np.isin(out, s.lines)] = O
        ins[[0, -1]] = False; ins[:, [0, -1]] = False; lb, k = label(ins, np.ones((3, 3))); cn = np.bincount(lb.ravel()); cn[0] = 0; ins &= cn[lb] >= 14; out[~ins] = -1
        e = ~ins & (np.roll(ins, 1, 0) | np.roll(ins, -1, 0) | np.roll(ins, 1, 1) | np.roll(ins, -1, 1)); out[e] = O; return out
    def image(s, o): im = np.zeros((*o.shape, 4), np.uint8); k = o >= 0; im[k, :3] = s.RGB[o[k]]; im[k, 3] = 255; return im
    def steady(s, Ps, loop):
        """장을 차례로 보며 얼굴을 온 칸 자리에 둠: 한 칸 가까이 움직이기 전에는 앞 장 자리"""
        d = None; o = [dict(p) for p in Ps]
        if s.face not in s.par: return o      # 목 없는 기사
        for _ in range(2 if loop else 1):
            for p in o: q = s.bones({k: v for k, v in p.items() if k != 'lock'})[s.face].raw; rd = lambda v: np.round(v * Z) / Z; d = rd(q) if d is None else np.where(np.abs(q - d) > .8 / Z, rd(q), d); p['lock'] = d.tolist()
        return o
    def rest(s, k):
        """선 자세가 시안과 같은지"""
        a = s.draw({}); h, w = k.shape; b = a[s.oy:s.oy + h, s.ox:s.ox + w]; s.diff = b != k; return round(((b >= 0) & (k >= 0)).sum() / ((b >= 0) | (k >= 0)).sum(), 4), round((b == k)[k >= 0].mean(), 4), a
    def parts(s, f, sc=2):
        from PIL import Image
        n = len(s.L); w, h = s.S[1] * sc, s.S[0] * sc; o = Image.new('RGB', (5 * w, ((n + 4) // 5) * h))
        for i, l in enumerate(s.L): m, a = l['raw']; im = s.RGB[np.clip(a, 0, None)].copy(); im[~m] = (150, 180, 150); o.paste(Image.fromarray(im).resize((w, h), 0), (i % 5 * w, i // 5 * h))
        o.save(f)

def drape(b, lim=None, soft=12.):
    """긴 천: 땅에 닿으면 접혀 쌓이고 옆으로 조금 퍼짐(B.warp에 넣음)"""
    lim = b.ground - 1.5 if lim is None else lim
    def f(o, u, bn, P):
        e = o[:, 1] - (lim - soft); m = e > 0
        if m.any(): o = o.copy(); o[m, 1] = lim - soft + soft * np.tanh(e[m] / soft); o[m, 0] -= .35 * np.maximum(0, e[m] - soft * .6)
        return o
    return f

def folds(b, ramp, deg=80, wide=9., seed=1, bend=.02):
    """가려졌던 옷자락에 그려 넣을 주름(layer의 fill). deg = 주름이 흐르는 쪽(90 = 아래로), wide = 주름 너비"""
    from scipy.ndimage import gaussian_filter as gf
    g = np.random.default_rng(seed); n = gf(g.normal(size=b.S), 5 * Z); n /= np.abs(n).max(); q = np.radians(deg); t = b.U * np.sin(q) - b.Y * np.cos(q); l = b.U * np.cos(q) + b.Y * np.sin(q); v = np.sin(t * 2 * np.pi / wide + 2.2 * n + l * bend) * .62 + np.sin(t * 2 * np.pi / wide * 2.3 + 1 + 3 * n) * .3 + n * .5
    return np.array(ramp)[np.clip(np.digitize(v, np.linspace(-.72, .85, len(ramp) - 1)), 0, len(ramp) - 1)]
