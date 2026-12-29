"""두 발 보스들이 함께 쓰는 몸틀(2026-12-30 "오 다른 보스들도 이렇게 해줘" — 파괴의 왕처럼 원화부터 새로 디자인한 보스들).
원화에서 딴 부위와 관절 자리만 적으면 뼈·부위·동작이 나옴. 보스 파일(<보스>.py)에는 그 보스만의 기술과 다른 점만 적음.
  팔은 어깨에서 본 각도와 뻗은 만큼으로: an=[각도, 뻗기] (0 아래 · 90 앞 · 180 위 · −90 뒤, 뻗기 1 = 다 폄), an_s=[앞, 위] 어깨를 옮김 → 휘두르면 저절로 둥근 길을 그림
  든 것은 gn=[끝이 가리킬 각도] (같은 눈금). an·gn = 가까운 팔(그림 왼쪽), af·gf = 먼 팔
그래서 팔 길이가 다른 보스끼리 같은 동작을 나눠 씀. 때리는 때(초)는 보스마다 그대로"""
import json, os
from types import SimpleNamespace as NS
from kit import *; from rig import *; from anim import *
import newart as N
from scipy.ndimage import distance_transform_edt as edt, label
VIEW = 1050 / 1728      # 부위 좌표를 적는 눈금: 원화(1728×2304)를 가로 1050으로 본 칸. 가로 그림도 같은 배율
INK = '#291a1f'

# ---- 원화에서 부위 따기
def still(n, P, order, cell, pal=36, join={}, drop=None, isle=0, cut=(), crumb={}):
    """P = {부위: [다각형, …]} · order = 뒤에서 앞으로(뒤에 적은 것이 위) · cell = 원화 몇 화소가 큰 칸 하나인지 · join = {작은 조각: 붙일 부위} · drop = 색표에서 뺄 색을 고르는 함수(L, C, h) · isle = 이보다 작은 외딴 조각(떠 있는 불티)은 지움(도트 수) · cut = 지울 자리(다각형들) · crumb = {부위: 도트 수} 앞 부위에 끊겨 떨어진 작은 조각을 지움(움직이면 허공에 떠다님)
    색표는 원화에서 뽑음(옷 갈아입힐 때 쓰는 대표 색들)"""
    f = N.FILE(n); w, h = Image.open(f).size; a = Art(f, (0, 0, w, h), VIEW, K=1); C_, AL = N.key(a.C.copy(), N.KEY.get(n, 'green')); a.C[:] = C_; order = list(order); I = order.index
    body = AL > .5; PAL = [INK] if isinstance(pal, int) else list(pal)
    if isinstance(pal, int): S_ = N.SUB; k = max(1, int(cell / Z)); q = cv2.resize(a.C, None, fx=1 / k, fy=1 / k, interpolation=cv2.INTER_AREA); m = cv2.resize(AL, None, fx=1 / k, fy=1 / k, interpolation=cv2.INTER_AREA); c = N.dot.palette(q, m, n=pal, must=()); PAL += ['#%02x%02x%02x' % tuple(int(v) for v in x) for x in c]; PAL = list(dict.fromkeys(PAL))
    if drop: L_ = N.dot.lab(np.array([hexrgb(c) for c in PAL], np.float32)); PAL = [c for c, l in zip(PAL, L_) if not drop(l[0], np.hypot(l[1], l[2]), np.degrees(np.arctan2(l[2], l[1])) % 360) or c == INK]
    g = Grid(a, body, cell, PAL); Pc = {k: np.max([g.pcov(q) for q in v], 0) for k, v in P.items()}; on = g.cov(body.astype(np.float32)) >= .5; own = np.full(on.shape, -1)
    for k in order: own[(Pc[k] >= .5) & on] = I(k)
    i_ = edt(own < 0, return_distances=False, return_indices=True); own = np.where(on, own[i_[0], i_[1]], -1)
    for k, to in join.items(): own[own == I(k)] = I(to)
    L_ = N.dot.lab(np.stack([g.cells(a.C[..., c]).mean(-1) for c in range(3)], -1).reshape(-1, 3)).reshape(*on.shape, 3); P_ = N.dot.lab(g.RGB.astype(np.float32)); g.k[:] = np.where(on, ((L_[..., None, :] - P_[None, None]) ** 2 * [1, 1.3, 1.3]).sum(-1).argmin(-1), -1); g.own[:] = own; g.outline(0); g.own[g.k < 0] = -1
    if cut: q = np.max([g.pcov(q) for q in cut], 0) >= .5; g.k[q] = -1; g.own[q] = -1
    for k, m in crumb.items(): lb, c = label((g.own == I(k)) & (g.k >= 0), np.ones((3, 3))); q = (np.bincount(lb.ravel())[lb] < m) & (lb > 0); g.k[q] = -1; g.own[q] = -1
    if isle: lb, k = label(g.k >= 0, np.ones((3, 3))); c = np.bincount(lb.ravel()); q = (c[lb] < isle) & (g.k >= 0); g.k[q] = -1; g.own[q] = -1
    return NS(g=g, ORDER=order, CELL=cell, VIEW=VIEW, PAL=PAL, n=n, art=a, AL=AL)
def look(S, f, sc=1):
    """부위 지도 미리보기: 원화 옆에 부위마다 다른 색"""
    import colorsys
    g = S.g; im = view(g.image(), sc); co = np.array([[int(v * 255) for v in colorsys.hsv_to_rgb((q * .381) % 1, .75 if q % 2 else .5, .95 if q % 3 else .7)] for q in range(len(S.ORDER))], np.uint8); m = np.where(g.own[..., None] >= 0, co[np.clip(g.own, 0, None)], 60).astype(np.uint8); m = np.repeat(np.repeat(m, sc, 0), sc, 1); A_ = np.asarray(im); Image.fromarray(np.concatenate([A_, (m * .6 + A_ * .4).astype(np.uint8)], 1)).save(f); return g.w, g.h
def ramps(S, **G):
    """난이도 옷: G = {갈래: (고르는 함수(L, C, h), [어두운 색 … 밝은 색])}. 대표 색들을 갈래로 나눠, 밝기 차례대로 새 색 줄에서 고름. L 0~100, C 진하기, h 색 각도(0 빨강 · 90 노랑 · 180 초록 · 270 파랑)"""
    L = N.dot.lab(np.array([hexrgb(c) for c in S.PAL], np.float32)); C_ = np.hypot(L[:, 1], L[:, 2]); h = np.degrees(np.arctan2(L[:, 2], L[:, 1])) % 360; o = {}; used = np.zeros(len(L), bool); used[0] = True
    for k, (f, ramp) in G.items():
        q = np.array([bool(f(*v)) for v in zip(L[:, 0], C_, h)]) & ~used; used |= q; ids = np.nonzero(q)[0]
        if not len(ids): continue
        R_ = N.dot.lab(np.array([hexrgb(c) for c in ramp], np.float32)); lo, hi = L[ids, 0].min(), L[ids, 0].max(); t = (L[ids, 0] - lo) / max(1e-3, hi - lo) * (len(ramp) - 1); a = np.floor(t).astype(int); b = np.minimum(a + 1, len(ramp) - 1); u = (t - a)[:, None]; Q = R_[a] * (1 - u) + R_[b] * u
        rgb = cv2.cvtColor(Q.reshape(-1, 1, 3).astype(np.float32), cv2.COLOR_LAB2RGB).reshape(-1, 3) * 255
        for i, c in zip(ids, rgb): o[S.PAL[i]] = '#%02x%02x%02x' % tuple(int(v) for v in np.clip(np.round(c), 0, 255))
    return o

# ---- 뼈와 부위
DEF = dict(cape=(['chest', 'c1', 'c2'], -12, 3, (12, 14)), capeF=(['chest', 'c3', 'c4'], -13, 3, (12, 12)), upF=(['pF', 'armF1'], -5, 9, 9), armF=(['chest', 'armF1', 'armF2'], -4, 9, (9, 7)), foF=(['armF1', 'armF2'], -2, 9, 7), handF=(['armF2', 'hf'], 4, 7, 5), itemF=(['hf'], 8, 6, 7), fingF=(['hf', 'fg'], 7, 6, 6),
           footF=(['legF2', 'legF3'], -1, 8, 5), legF=(['pelvis', 'legF1', 'legF2'], -4, 10, (9, 6)), shinF=(['legF1', 'legF2'], 0, 10, 6), footN=(['legN2', 'legN3'], 9, 8, 5), legN=(['pelvis', 'legN1', 'legN2'], 6, 10, (9, 6)), shinN=(['legN1', 'legN2'], 10, 10, 6),
           torso=(['pelvis', 'chest'], 4, 14, 11), loin=(['pelvis', 't1', 't2'], 12, 3, (6, 10)), belt=(['pelvis'], 14, 7, 7), skirt=(['pelvis', 's1'], 10, 6, 8), padF=(['pF'], 4, 8, 7), padN=(['pN'], 26, 10, 7), collar=(['chest'], 12, 6, 7), mane=(['head', 'm1', 'm2'], 8, 4, (12, 12)), beard=(['jw', 'b1', 'b2'], 16, 5, (8, 9)), hair=(['head', 'm1', 'm2'], 8, 4, (10, 12)),
           maw=(['head', 'jw'], 11, 2, 7), jaw=(['jw'], 13, 6, 7), head=(['head'], 18, 14, 7), hornF=(['head'], 10, 5, 7), hornN=(['head'], 20, 6, 7), crown=(['head'], 19, 8, 7), upN=(['pN', 'armN1'], 18, 11, 10), armN=(['chest', 'armN1', 'armN2'], 20, 10, (10, 7)), foN=(['armN1', 'armN2'], 24, 10, 7), fistN=(['armN2', 'wn'], 27, 8, 5), handN=(['armN2', 'wn'], 27, 8, 5), itemN=(['wn'], 25, 4, 7), fingN=(['wn', 'fn'], 28, 6, 6))
hull = lambda p: cv2.convexHull(np.round(np.array(p, float) * 8).astype(np.int32)).reshape(-1, 2) / 8
class Titan:
    def __init__(s, S, J, size=(460, 400), off=(140, 175), center=None, thin=(), keep=(), rel=('armN', 'armF'), kids={}, pads=True, elbow={}, legs={}):
        """J = 관절 {뼈: (x, y)} (원화 눈금). 팔다리는 armN·armF·legN·legF = [뿌리, 가운데, 끝]. kids = 더 붙일 뼈 {이름: (부모, (x, y), 깊이)}. legs = 네 발처럼 이름을 따로 짓는 다리 {이름: (부모 뼈, 뿌리, 가운데, 끝, 깊이)}"""
        s.S = S; g = S.g; s.g = g; K = g.k.copy(); s.K = K; s.NM = S.ORDER; s.ground = int(np.nonzero((K >= 0).any(1))[0].max() / Z); own = g.own.copy(); q = (K >= 0) & (own < 0); s.own = np.where(q, near(own, own >= 0), own); s.J = J; s.U = 1 / (S.CELL * S.VIEW)
        p = lambda k, z=0: s.at(*J[k], z); b = dict(pelvis=(None, p('pelvis')), chest=('pelvis', p('chest', 4)))
        if 'head' in J: b['head'] = ('chest', p('head', 16))
        if 'jw' in J: b['jw'] = ('head', p('jw', 18))
        for k, par, z in (('m1', 'head', 8), ('m2', 'm1', 6), ('m3', 'head', 8), ('m4', 'm3', 6), ('b1', 'jw' if 'jw' in J else 'head', 16), ('b2', 'b1', 16), ('pN', 'chest', 18), ('pF', 'chest', 2), ('c1', 'chest', -12), ('c2', 'c1', -12), ('c3', 'chest', -12), ('c4', 'c3', -12), ('t1', 'pelvis', 12), ('t2', 't1', 12), ('s1', 'pelvis', 10), ('wn', 'armN3', 25), ('hf', 'armF3', 8), ('fg', 'hf', 8), ('fn', 'wn', 26), ('wf', 'hf', 9)):
            if k in J: b[k] = (par, p(k, z))
        for k, (par, xy, z) in kids.items(): b[k] = (par, s.at(*xy, z))
        zz = dict(armN=(18, 22, 24), armF=(-4, -2, 4), legN=(8, 10, 10), legF=(-4, -4, -4)); limbs = {k: ('chest' if k[0] == 'a' else 'pelvis', *[s.at(*v, z) for v, z in zip(J[k], zz[k])]) for k in zz if k in J}; limbs.update({k: (par, *[s.at(*v, z) for v in p3]) for k, (par, *p3, z) in legs.items()})
        s.B = Boss(K, S.PAL, size, off, s.at(*(center or J['chest']))[:2], s.ground, b, limbs, thin=thin or [k for k in ('cape', 'capeF', 'loin', 'mane', 'hair', 'beard', 'skirt') if k in s.NM], keep=list(keep), lines=(0, 0)); s.B.rel = rel; s.B.hint = {}; s.fol = []; s.sway = {}; s.rest = {}; s.w0 = {}; s.twin = {}
        for k, a in (('an', 'armN'), ('af', 'armF')):
            if a in s.B.limbs: _, S_, K_, E_, _ = s.B.limbs[a]; L = np.hypot(*(K_ - S_)[:2]) + np.hypot(*(E_ - K_)[:2]); d = (E_ - S_)[:2]; s.rest[k] = [float(np.degrees(np.arctan2(d[0], d[1]))), float(np.hypot(*d) / L)]
        for k, sd in elbow.items(): l = s.B.limbs[k]; s.B.limbs[k] = (*l[:4], sd)
        s.has = lambda k: k in s.B.par or k in s.B.limbs
    def at(s, x, y, z=0): return (*np.round(s.g.at([(x, y)])[0], 2), z)
    def D(s, P): return [tuple(v) for v in s.g.at(P)]
    def ring(s, x, y, r, r2=None, a=0): r2 = r2 or r; t = np.linspace(0, TAU, 16, endpoint=False); return s.D([(x + r * cos(v) * cos(a) - r2 * sin(v) * sin(a), y + r * cos(v) * sin(a) + r2 * sin(v) * cos(a)) for v in t])
    def cap(s, p, q, r, r2=None):
        """두 점을 잇는 알약(팔다리의 가려진 데)"""
        r2 = r2 or r; t = np.linspace(0, TAU, 20, endpoint=False); return s.D(hull([(p[0] + r * cos(v), p[1] + r * sin(v)) for v in t] + [(q[0] + r2 * cos(v), q[1] + r2 * sin(v)) for v in t]))
    def m(s, *n): return np.isin(s.own, [s.NM.index(x) for x in n]) & (s.K >= 0)
    def layer(s, n, chain=None, z=None, bulge=None, r=None, more=(), ring=5, tip=None, up=0, whole=False, fill=None, lbs=False):
        """부위 하나(n). 안 적은 것은 DEF대로. more = 앞 부위에 가려졌지만 움직이면 드러날 자리(다각형들), whole = 보이는 자리의 볼록한 테두리까지"""
        d = DEF.get(n.rstrip('0123456789'), (['chest'], 5, 6, 7)); more = [x if not callable(x) else x() for x in more]
        if whole: ys, xs = np.nonzero(s.m(n)); more = [*more, [tuple(v) for v in hull(np.stack([(xs + .5) / Z, (ys + .5) / Z], 1))]]
        s.B.layer(n, s.m(n), chain or d[0], d[1] if z is None else z, d[2] if bulge is None else bulge, more, clean=False, r=r or d[3], fill=fill); l = s.B.L[-1]; l['ring'] = ring
        if n.startswith('foot') and not tip and len(l['chain']) > 1: tip, up = (0, 1), 9      # 발은 통째로 발뼈를 따라감(발끝이 정강이를 따라 비틀려 얇아지지 않게)
        if tip: l['tip'], l['up'] = tip, up
        if lbs or n.startswith('maw'): l['lbs'] = True
    def all(s, **O):
        """order 차례로 부위를 모두 세움. O = {부위: 다르게 할 것}"""
        for n in s.NM:
            if s.m(n).any(): s.layer(n, **O.get(n, {}))
    # ---- 자세 풀기: 각도로 적은 팔 → 손목 자리
    def solve(s, P):
        P = dict(P); B = s.B; todo = []
        for k, (f, q) in s.twin.items():      # 다른 뼈를 조금 다르게 따라 하는 뼈(두 번째 머리)
            if f in P and k not in P: P[k] = [v * q for v in np.ravel(P[f])]
        for k, a, pad, sg in (('an', 'armN', 'pN', -1), ('af', 'armF', 'pF', 1)):
            if a not in B.limbs or k not in P: P.pop(k, 0); P.pop(k + '_s', 0); continue
            v = (list(np.ravel(P.pop(k))) + [0, 0, 0])[:3]; o = (list(np.ravel(P.pop(k + '_s', [0, 0]))) + [0, 0])[:2]; todo.append((a, v, o)); P[a + '_s'] = [o[0], o[1]]
            if pad in B.par:
                P.setdefault(pad + '_t', [o[0] * .55, o[1] * .68]); u = (v[0] + 180) % 360 - 180; hi = max(0, abs(u) - 70) * .2 if u > 0 or u < -150 else max(0, -u - 40) * .12; P[pad] = [(np.ravel(P.get(pad, [0]))[0]) + sg * min(26, hi)]
        for k, w in (('gn', 'wn'), ('gf', 'wf'), ('gh', 'hf')):
            if k in P:
                v = np.ravel(P.pop(k))[0]
                if w in B.par: P[w] = [v - s.w0.get(w, 0)]
        if not todo: return P
        b = B.bones(P); x, y = P.get('x', 0), P.get('y', 0)
        for a, (dg, rc, nod), (sx, sy) in todo:
            par, S_, K_, E_, _ = B.limbs[a]; q = b[par].at(S_ + V(sx, -sy, 0)); L = np.hypot(*(K_ - S_)[:2]) + np.hypot(*(E_ - K_)[:2]); t = np.radians(dg); tx, ty = q[0] + rc * L * sin(t), q[1] + rc * L * cos(t); rl = a in B.rel; P[a] = [tx - E_[0] - (x if rl else 0), -(ty - E_[1]) - (y if rl else 0), nod]
        return P
    def wrap(s, f): return lambda t: s.solve(f(t))
    def clip(s, K, sp=9., wa=1.3, gain=1.): f = keys(K); f = follow(f, s.fol, gain) if s.fol else f; return s.wrap(flow(f, sp, wa))
    def loop(s, f): return s.wrap(f)
    def sw(s, w, k=1., back=0.):
        """늦게 흔들리는 것들(망토·갈기·허리천·수염)의 되풀이 흔들림. back = 뒤로 날리는 만큼"""
        return {b: [k * a * sin(w - ph) + back * bk, *([k * a2 * sin(w - ph - .5)] if a2 else [])] for b, (a, ph, bk, a2) in s.sway.items()}
def cloth(T, **over):
    """천·털의 버릇을 한꺼번에: 늦게 따라오는 셈(fol)과 되풀이 흔들림(sway)"""
    F_ = dict(c1=(.03, (-.10, .07, 0), 34), c2=(.09, (-.18, .15, 0), 50), c3=(.04, (-.07, -.05, 0), 26), c4=(.09, (-.12, -.10, 0), 34), t1=(.03, (-.09, .03, 0), 26), t2=(.07, (-.14, .06, 0), 34), s1=(.04, (-.06, .03, 0), 14), m1=(.03, (.03, .05, 0), 11), m2=(.08, (.05, .09, 0), 22), m3=(.03, (.06, 0, .02), 14), m4=(.07, (.12, 0, .04), 28), b1=(.03, (-.07, .05, 0), 16), b2=(.08, (-.12, .09, 0), 30), fg=(.04, (.02, .02, 0), 8))
    W_ = dict(c1=(2.4, .9, -34, 0), c2=(4.2, 1.6, -44, 0), c3=(-2.2, 1., -26, 0), c4=(-4., 1.7, -30, 0), t1=(1.6, .8, -20, 0), t2=(3., 1.5, -26, 0), s1=(1.2, .8, -8, 0), m1=(3., .6, 3, 0), m2=(7., 1.4, 6, 0), m3=(3., .4, 14, 0), m4=(7., 1.2, 22, 0), b1=(2., .7, -10, 0), b2=(4., 1.4, -18, 0), fg=(8., 1.8, 0, 0))
    for k in [*F_, *over]:
        if k not in T.B.par: continue
        f, w = over.get(k, (None, None)) if isinstance(over.get(k), tuple) and len(over[k]) == 2 and isinstance(over[k][0], (tuple, type(None))) else (None, None); f, w = f or F_.get(k), w or W_.get(k)
        if f: T.fol.append((k, *f))
        if w: T.sway[k] = w

def gape(T, x, y, hx, hy, bone='chest', key='jaw'):
    """몸통에 난 입(배의 아가리)이 자세의 jaw 만큼 위아래로 벌어짐(음수 = 다묾). x y hx hy = 입 가운데와 반 너비·반 높이(원화 눈금)"""
    cx, cy = T.at(x, y)[:2]; hx, hy = hx * T.U, hy * T.U
    def f(o, u, b, P):
        j = P.get(key, 0)
        if abs(j) < .05: return o
        dy = (u[:, 1] - cy) / hy; r = np.hypot((u[:, 0] - cx) / hx, dy); w = np.clip((1.75 - r) / .75, 0, 1); w = w * w * (3 - 2 * w); return o + (w * dy * j)[:, None] * (b[bone].r @ np.array([0, 1, 0.]))
    return f

# ---- 되풀이 동작. o = 보스마다 다른 만큼: mass 무게(1 = 파괴의 왕), arm 팔 흔들림, mo(k) 입(0 = 그림대로, 1 = 다묾)
MO = lambda k, d=5.4: dict(jw_t=[.09 * d * k, d * k], jw=[3 * k])
NOJ = lambda k: {}
def loops(T, mo=NOJ, breath=1., stoop=0., gn=0., gf=0., step=1., legs=True, push=None, extra=None, hop=0.):
    """idle·walk·run·push. gn·gf = 걸을 때 든 것이 흔들리는 각도"""
    rn, rf = T.rest.get('an'), T.rest.get('af'); A = lambda k, r, dg, rc=0: {k: [r[0] + dg, r[1] + rc]} if r else {}; gn0, gf0 = T.w0.get('wn', 0), T.w0.get('wf', 0); G = lambda w, a=1.: {**({'gn': [gn0 + gn * a * sin(w)]} if 'wn' in T.B.par else {}), **({'gf': [gf0 + gf * a * sin(w - .5)]} if 'wf' in T.B.par else {})}; ex = extra or (lambda n, t, w: {})
    LG = lambda a, b: mix({'legN': a}, {'legF': b}) if legs else {}
    def idle(t):
        w = TAU * t; b = sin(w); return mix(T.sw(w), mo(.34 + .26 * sin(w - .5)), dict(y=breath * (1.3 * b - 1.3), pitch=1.0 * sin(w - .5), chest=[2.2 * breath * b], head=[-2.6 * sin(w - .8), 2.4 * sin(w - .3)], pN=[3.0 * sin(w - .4)], pN_t=[0, 1.2 * b], pF=[-2.4 * sin(w - .4)], pF_t=[0, 1.0 * b], hf=[4 * sin(w - 1.2)], wv=2 * w, wa=1.35), A('an', rn, 2.6 * sin(w - .9), .03 * sin(w - .6)) if rn else {}, A('af', rf, 3 * sin(w - .8), .03 * sin(w - .5)) if rf else {}, G(w - .8, .5), ex('idle', t, w))
    def walk(t):
        w = TAU * t; k = step; return mix(T.sw(2 * w, 1.6, .35), mo(.28 + .24 * sin(2 * w)), dict(y=-2.2 + 3.4 * abs(sin(w)) + hop, pitch=-6 - stoop + 2.0 * sin(2 * w), yaw=11 * cos(w), chest=[-3 + 3 * sin(2 * w), 5 * cos(w)], head=[7 + stoop - 3 * sin(2 * w), -9 * cos(w)], pN=[6 * sin(2 * w)], pN_t=[-2.4 * cos(w), 1.6 * sin(2 * w)], pF=[-4 * sin(2 * w)], pF_t=[2 * cos(w), 0], hf=[-6 + 6 * sin(2 * w)], wv=2 * w, wa=1.45), LG(foot(t, .62, 20 * k, 12 * k, 13, 18), foot(t + .5, .62, 12 * k, 20 * k, 13, 18)), A('an', rn, 6 - 15 * cos(w), .05 * sin(w)) if rn else {}, A('af', rf, 4 + 11 * cos(w), -.04 * sin(w)) if rf else {}, G(w), ex('walk', t, w))
    def run(t):
        w = TAU * t; k = step; return mix(T.sw(2 * w, 2., 1.), mo(-.2 + .3 * sin(2 * w)), dict(y=1 + 6 * abs(sin(w - .4)) + hop, pitch=-19 - stoop, yaw=7 * cos(w), chest=[-8], head=[13 + stoop, -5 * cos(w)], pN=[8 * sin(w)], pN_t=[4 * cos(w), 0], hf=[-16], wv=2 * w, wa=1.8), LG(foot(t, .42, 30 * k, 18 * k, 17, 34), foot(t + .5, .42, 18 * k, 30 * k, 17, 34)), A('an', rn, 4 + 30 * cos(w), .06 * sin(w)) if rn else {}, A('af', rf, 2 - 22 * cos(w), -.05 * sin(w)) if rf else {}, G(w, 1.6), ex('run', t, w))
    def push_(t):
        w = TAU * t; s2 = sin(2 * w); return mix(T.sw(2 * w, 1.2, .3), mo(.35 + .35 * s2), dict(x=6 + 2.2 * s2, y=-5 - 1.2 * cos(2 * w), pitch=-14 + 1.8 * s2, chest=[-7], head=[11, 5 * sin(w)], pN=[-6], wv=2 * w, wa=1.4), LG(foot(t, .68, 6 * k_, 15 * k_, 5, 12), foot(t + .5, .68, 4 * k_, 13 * k_, 5, 12)), dict(an=[78 + 2 * s2, .86 + .03 * s2], an_s=[18, -3]) if rn else {}, dict(af=[86 + 2 * s2, .84 + .03 * s2], af_s=[8, 0]) if rf else {}, push(t, w) if push else {}, ex('push', t, w))
    k_ = step; return dict(idle=T.loop(idle), walk=T.loop(walk), run=T.loop(run), push=T.loop(push_))

# ---- 한 번 하고 마는 동작. H = 닿는 때(초). 준비 → 당김 → 멈칫 → 휘두름 → 닿음 → 여운 → 제자리
def beat(H, pre, wind, mid, hit, over, back, z=None, hold=None, T_=None, start=None, half=None):
    """때리는 동작의 박자. pre 살짝 웅크림, wind 끝까지 당김, mid 날아가는 중, hit 닿음, over 지나침, back 돌아오는 중"""
    z = z or {}; s0 = start or {}; hold = hold or mix(wind, {k: (v * 1.08 if np.isscalar(v) else v) for k, v in wind.items() if k in ('x', 'y', 'yaw', 'pitch', 'sq')})
    K = [(0, s0), (.30 * H, pre), (.66 * H, wind), (.83 * H, hold), (.92 * H, mid), (H, hit), (H + .08, over), (H + .24, back)]
    if half: K.append((H + .42, half))
    return K + [(H + .60, z), (H + .68, s0)]

# 몸 쓰는 법: [살짝 웅크림, 끝까지 당김, 날아가는 중, 닿음, 지나침, 돌아오는 중, 거의 제자리]
Q0 = dict(legN=[0, 0], legF=[0, 0])
BODY = dict(
    smash=[C(x=-3, y=-9, pitch=-6, chest=[-7], sq=11, **Q0), C(x=-9, y=8, yaw=8, pitch=15, chest=[12], head=[-10, -6], sq=-12, zoom=.05, legN=[-4, 1, 10], legF=[2, 4, 12]), C(x=12, y=0, pitch=-6, zoom=.10, legN=[-4, 0, 10], legF=[20, 6]), C(x=26, y=-14, yaw=-8, pitch=-24, chest=[-16], head=[24], sq=16, zoom=.17, legN=[-4, 0, 14], legF=[30, 0]), C(x=26, y=-15, yaw=-8, pitch=-24, chest=[-16], head=[22], sq=18, zoom=.11, legN=[-4, 0, 14], legF=[30, 0]), C(x=20, y=-9, pitch=-15, chest=[-9], head=[14], sq=9, zoom=.04, legN=[-2, 0, 8], legF=[29, 0]), C(x=9, y=-2, pitch=2, sq=2, legN=[2, 3, 10], legF=[16, 0])],
    rise=[C(x=-5, y=-6, yaw=12, sq=5, **Q0), C(x=-14, y=-13, yaw=27, pitch=-3, chest=[-4, 8], head=[2, -14], sq=9, legN=[-6, 0], legF=[-2, 6, 14]), C(x=12, y=-9, yaw=4, pitch=-12, zoom=.08, legN=[-3, 0, 16], legF=[26, 6]), C(x=34, y=-3, yaw=-20, pitch=-13, chest=[-6, -8], head=[14, 10], sq=-2, zoom=.15, legN=[0, 0, 26], legF=[42, 0]), C(x=37, y=3, yaw=-28, pitch=-3, chest=[4, -10], head=[14, 12], sq=-8, zoom=.15, legN=[2, 0, 28], legF=[43, 0]), C(x=32, y=-2, yaw=-15, pitch=-2, chest=[2, -5], head=[8, 6], sq=-3, zoom=.06, legN=[5, 0, 18], legF=[41, 0]), C(x=14, y=-2, pitch=2, sq=2, legN=[6, 5, 14], legF=[24, 0])],
    sweep=[C(x=-4, y=-4, yaw=10, sq=5, **Q0), C(x=-14, y=-6, yaw=32, pitch=4, chest=[2, 12], head=[2, -20], sq=4, legN=[-8, 0], legF=[-2, 6, 14]), C(x=14, y=-8, yaw=4, pitch=-10, zoom=.08, legN=[-3, 0, 16], legF=[28, 5]), C(x=32, y=-8, yaw=-24, pitch=-12, chest=[-5, -10], head=[12, 12], sq=4, zoom=.14, legN=[0, 0, 24], legF=[40, 0]), C(x=34, y=-4, yaw=-34, pitch=-6, chest=[0, -14], head=[8, 16], zoom=.12, legN=[2, 0, 26], legF=[41, 0]), C(x=26, y=-3, yaw=-18, pitch=-3, zoom=.04, legN=[4, 0, 14], legF=[38, 0]), C(x=12, y=-2, yaw=-6, legN=[6, 4, 12], legF=[22, 0])],
    thrust=[C(x=-5, y=-4, yaw=10, sq=5, **Q0), C(x=-18, y=-8, yaw=26, pitch=2, chest=[0, 8], head=[2, -14], sq=8, legN=[-10, 0], legF=[-4, 5, 12]), C(x=18, y=-6, pitch=-12, zoom=.08, legN=[-6, 0, 20], legF=[32, 6]), C(x=44, y=-9, yaw=-20, pitch=-18, chest=[-8, -8], head=[18, 10], sq=5, zoom=.15, legN=[4, 0, 30], legF=[50, 0]), C(x=46, y=-9, yaw=-20, pitch=-16, chest=[-7, -8], head=[16, 10], sq=5, zoom=.13, legN=[5, 0, 30], legF=[50, 0]), C(x=38, y=-5, yaw=-10, pitch=-8, chest=[-3, -4], head=[8, 4], zoom=.04, legN=[16, 0, 12], legF=[48, 0]), C(x=16, y=-1, legN=[18, 5, 10], legF=[24, 0])],
    stomp=[C(x=-2, y=-6, pitch=-4, sq=8, **Q0), C(x=-6, y=6, pitch=12, chest=[8], head=[-6], sq=-8, zoom=.04, legN=[0, 0], legF=[14, 34, -10]), C(x=4, y=2, pitch=2, zoom=.08, legN=[-2, 0], legF=[22, 22]), C(x=12, y=-14, pitch=-12, chest=[-10], head=[12], sq=17, zoom=.15, legN=[-6, 0], legF=[24, 0]), C(x=12, y=-15, pitch=-12, chest=[-10], head=[12], sq=18, zoom=.10, legN=[-6, 0], legF=[24, 0]), C(x=10, y=-8, pitch=-6, chest=[-4], head=[6], sq=8, zoom=.03, legN=[-4, 0], legF=[22, 0]), C(x=5, y=-2, legN=[-1, 0], legF=[13, 3])],
    ram=[C(x=-6, y=-5, pitch=4, sq=6, head=[-4], **Q0), C(x=-18, y=-10, yaw=-8, pitch=1, chest=[-5], head=[-24], sq=13, legN=[-12, 0], legF=[-6, 0]), C(x=14, y=-4, pitch=-17, chest=[-9], head=[-30], sq=-4, zoom=.09, legN=[-10, 0, 26], legF=[30, 8]), C(x=47, y=-10, yaw=6, pitch=-23, chest=[-13], head=[-25], sq=6, zoom=.17, legN=[8, 0, 34], legF=[54, 0]), C(x=49, y=-8, yaw=6, pitch=-14, chest=[-6], head=[2], sq=4, zoom=.13, legN=[12, 0, 34], legF=[54, 0]), C(x=42, y=-3, pitch=3, chest=[6], head=[16], zoom=.05, legN=[22, 0, 14], legF=[52, 0]), C(x=18, y=-1, pitch=3, legN=[22, 5, 10], legF=[24, 0])],
    throw=[C(x=-5, y=-5, yaw=12, sq=6, **Q0), C(x=-15, y=-5, yaw=30, pitch=11, chest=[7, 10], head=[-4, -16], sq=3, legN=[-10, 0], legF=[-2, 8, 14]), C(x=8, y=-3, yaw=6, pitch=-4, zoom=.06, legN=[-8, 0, 12], legF=[22, 5]), C(x=27, y=-6, yaw=-18, pitch=-17, chest=[-10, -8], head=[14, 8], sq=4, zoom=.12, legN=[-3, 0, 20], legF=[34, 0]), C(x=30, y=-7, yaw=-24, pitch=-20, chest=[-12, -10], head=[18, 10], sq=5, zoom=.10, legN=[-2, 0, 22], legF=[34, 0]), C(x=20, y=-4, yaw=-10, pitch=-9, chest=[-4, -4], head=[8, 4], zoom=.03, legN=[2, 0, 10], legF=[32, 0]), C(x=8, y=-1, legN=[4, 3, 8], legF=[14, 0])],
    bite=[C(x=-5, y=-4, yaw=6, pitch=4, sq=5, head=[-4], **Q0), C(x=-17, y=-6, yaw=16, pitch=14, chest=[10, 6], head=[12, -8], sq=5, legN=[-11, 0], legF=[-4, 6, 12]), C(x=16, y=-5, yaw=2, pitch=-12, chest=[-6], head=[8], zoom=.09, legN=[-8, 0, 22], legF=[32, 7]), C(x=43, y=-10, yaw=-10, pitch=-24, chest=[-14, -4], head=[12, 4], sq=5, zoom=.16, legN=[4, 0, 30], legF=[50, 0]), C(x=44, y=-7, yaw=-14, pitch=-16, chest=[-6, -6], head=[-14, 10], sq=6, zoom=.13, legN=[6, 0, 30], legF=[50, 0]), C(x=37, y=-3, yaw=-4, pitch=-4, chest=[2], head=[6, -4], zoom=.05, legN=[16, 0, 12], legF=[48, 0]), C(x=15, y=-1, legN=[16, 5, 10], legF=[22, 0])])
def gown(name, k=1., lead=.95, lift=.35):
    """다리 없이 옷자락·뿌리·안개로 선 보스의 몸 쓰는 법: 앞자락은 몸과 함께 나가고 뒷자락은 늦게 끌려감"""
    o = []
    for d, a in zip(BODY[name], (.95, .95, .2, .38, .45, .75, .95)):
        d = scale(d, k); x = d.get('x', 0); u = lambda q: (list(q) + [0, 0])[1] * lift; o.append({**d, 'legN': [a * x - 1.5, u(d.get('legN', [0])), 0], 'legF': [lead * x + 2, u(d.get('legF', [0])), 0]})
    return o
def scale(d, k):
    """자세의 크기를 k배로"""
    return {n: (v if n in RAW else v * k if np.isscalar(v) else [x * k for x in v]) for n, v in d.items()}
def arms(name, L):
    """[(각도, 뻗기[, 어깨 앞, 어깨 위]) …] → 자세마다"""
    return [{} if v is None else {name: [v[0], v[1]], name + '_s': [*(list(v[2:]) + [0, 0])[:2]]} for v in L]
def strike(T, H, body, an=None, af=None, gn=None, gf=None, mo=MO, jaw=(.7, 1, -.3, -.9, -.8, 0, .4), k=1., j=1., more=None, start=None, sp=9., wa=1.3, drop=(), extra=(), gend=0, aend=0, gfend=0, tail=0.):
    """때리는 동작 하나. an·af = 일곱 때의 팔, gn·gf = 일곱 때 든 것이 가리킬 각도, jaw = 일곱 때의 입, k = 몸이 움직이는 크기, more = 일곱 때에 더할 것, extra = 그 밖의 때 [(시각, 자세)], gend = 무기가 한 바퀴 돌아 제자리로 올 때 더할 각도(±360), aend = 가까운 팔이 한 바퀴 돌 때 더할 각도, gfend = 먼 손에 든 것이 돌 때 더할 각도, tail = 여운을 더 끌 시간"""
    s0 = mix(mo(.3 * j), start or {}); L = [mix({a: b for a, b in scale(d, k).items() if a not in drop}, mo(q * j)) for d, q in zip(BODY[body] if isinstance(body, str) else body, jaw)]; r = lambda key: (T.rest[key][0], T.rest[key][1]) if key in T.rest else None
    for key, A in (('an', an), ('af', af)):
        if A and key in T.rest: L = [mix(a, b) for a, b in zip(L, arms(key, A))]; s0 = mix(s0, {key: list(r(key)), key + '_s': [0, 0]})
    for key, A, w in (('gn', gn, 'wn'), ('gf', gf, 'wf')):
        if A and w in T.B.par: L = [mix(a, {key: [v]}) for a, v in zip(L, A)]; s0 = mix(s0, {key: [T.w0.get(w, 0)]})
    if more: L = [mix(a, b or {}) for a, b in zip(L, more)]
    hold = dict(L[1])
    for q in ('x', 'y', 'yaw', 'pitch', 'sq'):
        if q in hold: hold[q] = hold[q] * 1.1
    K = [(0, s0), (.30 * H, L[0]), (.66 * H, L[1]), (.83 * H, hold), (.925 * H, L[2]), (H, L[3]), (H + .085, L[4]), (H + .25 + tail * .3, L[5]), (H + .43 + tail * .7, L[6]), (H + .60 + tail, mix(s0, Q0)), (H + .68 + tail, s0)]
    if gend: K[-2:] = [(t, {**p, 'gn': [T.w0['wn'] + gend]}) for t, p in K[-2:]]
    if gfend: K[-2:] = [(t, {**p, 'gf': [T.w0['wf'] + gfend]}) for t, p in K[-2:]]
    if aend: K[-2:] = [(t, {**p, 'an': [r('an')[0] + aend, r('an')[1]]}) for t, p in K[-2:]]
    ts = {round(t, 4) for t, _ in K}; K = sorted(K + [(t, p) for t, p in extra if round(t, 4) not in ts], key=lambda q: q[0]); return T.clip(K, sp, wa)
def sustain(T, H, crouch, sky, n=8, dt=.055, after=None, land=None, jig=None, mo=MO, jaw=(.7, 1, -1.1), j=1., start=None, tail=.40, sp=11., wa=1.7):
    """웅크렸다가(H의 4/5까지) 활짝 펴고 버팀(외침·숨결·시전). sky에서 n번 떨고 돌아옴. land = 마지막에 한 번 더 내리꽂는 자세들 [(초, 자세)]"""
    s0 = mix(mo(.3 * j), start or {}, {k: list(v) for k, v in T.rest.items()}, {k + '_s': [0, 0] for k in T.rest}, {g: [T.w0[w]] for g, w in (('gn', 'wn'), ('gf', 'wf')) if w in T.w0}); jig = jig or dict(x=1., y=.9, head=[2]); K = [(0, s0), (.30 * H, mix(scale(crouch, .45), mo(jaw[0] * j))), (.62 * H, mix(crouch, mo(jaw[1] * j))), (.80 * H, mix(crouch, dict(y=crouch.get('y', 0) - 1, sq=crouch.get('sq', 0) + 1.5), mo(jaw[1] * j)))]
    for i in range(n):
        q = {**sky}; a = i % 2
        for k, v in jig.items(): b = q.get(k, 0 if k in ONE else [0, 0, 0]); q[k] = b + v * a if k in ONE else [p + r * a for p, r in zip((list(np.ravel(b)) + [0, 0, 0])[:3], (list(v) + [0, 0, 0])[:3])]
        K.append((round(H + i * dt, 3), mix(q, mo((jaw[2] - .22 * a) * j))))
    e = H + (n - 1) * dt
    for t, p in land or []: K.append((round(e + t, 3), p)); 
    e = K[-1][0]; K += [(e + tail * .45, mix(after or scale(sky, .35), mo(.1 * j))), (e + tail * .85, mix(s0, Q0)), (e + tail, s0)]; return T.clip(K, sp, wa)
def hurt(T, mo=MO, j=1., up=(-58, .8), upf=(118, .9), limp=(12, .97), limpf=(24, .95), gn=None, gf=None, k=1., knee=True):
    """맞음 · 비틀거림 · 쓰러짐. up·upf = 팔이 튀어 오르는 각도, gn·gf = (튀어 오를 때, 늘어질 때) 든 것의 각도"""
    r = {a: list(v) for a, v in T.rest.items()}; A = lambda n, f, e=1: mix({'an': [r['an'][0] + (n[0] - r['an'][0]) * e, r['an'][1] + (n[1] - r['an'][1]) * e]} if 'an' in r else {}, {'af': [r['af'][0] + (f[0] - r['af'][0]) * e, r['af'][1] + (f[1] - r['af'][1]) * e]} if 'af' in r else {})
    g0 = {g: [T.w0[w]] for g, w in (('gn', 'wn'), ('gf', 'wf')) if w in T.w0}; Gp = lambda i, e=1: {g: [g0[g][0] + ((v[i] if v else g0[g][0]) - g0[g][0]) * e] for g, v in (('gn', gn), ('gf', gf)) if g in g0}; s0 = mix(mo(.3 * j), r, g0)
    fl = T.clip([(0, mix(s0, C(x=-5, pitch=6), A(up, upf, .3), mo(0))), (.05, mix(C(x=-13 * k, y=-2, pitch=13 * k, yaw=-12 * k, chest=[5], head=[14, -8], sq=4, legN=[-10, 0], legF=[-4, 3, 14]), A(up, upf), Gp(0), mo(-.6 * j))), (.13, mix(C(x=-12 * k, y=-3, pitch=4, yaw=-4, head=[2], sq=5, legN=[-10, 0], legF=[-9, 0]), A(up, upf, .35), Gp(0, .35), mo(.2 * j))), (.22, mix(C(x=-5, y=-1, legN=[-3, 2], legF=[-6, 0]), A(up, upf, .1), Gp(0, .1), mo(.4 * j))), (.30, s0)])
    st = T.clip([(0, mix(s0, C(x=-6, pitch=8), mo(0))), (.09, mix(C(x=-20, pitch=20, yaw=-14, chest=[8], head=[18, -8], sq=-4, legN=[-20, 0], legF=[-8, 8, 20]), A(up, upf, 1.15), Gp(0, 1.1), mo(-.8 * j))), (.20, mix(C(x=-26, y=-6, pitch=14, yaw=-6, head=[8], sq=8, legN=[-24, 0], legF=[-14, 0]), A(up, upf, .6), Gp(0, .5), mo(-.2 * j))), (.32, mix(C(x=-24, y=-13, pitch=-13, chest=[-11], head=[-14], sq=14, legN=[-24, 0], legF=[-10, 0]), A(limp, limpf), Gp(1), mo(.2 * j)))]
        + [(.45 + .13 * i, mix(C(x=-22 + i, y=-13 + (i % 2), pitch=-13, chest=[-11 + 2 * (i % 2)], head=[-12 + 4 * (i % 2)], sq=14, legN=[-24, 0], legF=[-10, 0]), A(limp, limpf), Gp(1), mo(.2 * j))) for i in range(3)] + [(.84, mix(s0, C(x=-8, y=-3, sq=4, legN=[-8, 3], legF=[-8, 0]), mo(.4 * j))), (.94, s0)])
    kn = C(x=-6, y=-20, pitch=-12, chest=[-15], head=[-14], sq=9, legN=[-16, 0, 40], legF=[8, 0], **mo(.2 * j))
    dn = T.clip([(0, mix(s0, C(x=-5, pitch=8), mo(0))), (.10, mix(C(x=-14, y=3, pitch=18, chest=[8], head=[18], sq=-6, zoom=.03, legN=[-10, 0], legF=[-6, 6, 20]), A(up, upf, 1.15), Gp(0, 1.1), mo(-1 * j))), (.24, mix(C(x=-16, y=-4, pitch=10, head=[10], sq=2, legN=[-14, 0], legF=[-6, 0]), A(up, upf, .6), Gp(0, .5), mo(-.6 * j))), (.42, mix(C(x=-10, y=-17, pitch=-4, chest=[-6], head=[-4], sq=14, legN=[-15, 0, 34], legF=[2, 0]), A(limp, limpf, .8), Gp(1, .8), mo(-.2 * j))), (.56, mix(kn, A(limp, limpf), Gp(1))),
        (.72, mix(kn, C(y=-23, pitch=-15, chest=[-18], head=[-20], sq=16), A(limp, limpf), Gp(1))), (.86, mix(kn, C(y=-22, pitch=-15, chest=[-18], head=[-19], sq=14), A(limp, limpf), Gp(1))), (1.1, mix(kn, C(y=-23, pitch=-16, chest=[-19], head=[-22], sq=15), A(limp, limpf), Gp(1)))], 5., .8)
    return fl, st, dn
HURTS = lambda q: {'hit': (q[0], [2, 3, 3, 4, 4], None, 0), 'stagger': (q[1], [3, 3, 3, 4, 4, 4, 4, 4, 5, 5, 5, 6], None, 0), 'down': (q[2], [3, 4, 4, 4, 4, 4, 5, 5, 6, 6, 8], None, 0)}
LOOPS = lambda q, i=(14, .095), m=(14, .066), r=(10, .048), p=(12, .062): {'idle': (q['idle'], *i), 'move': (q['walk'], *m), 'run': (q['run'], *r), 'push': (q['push'], *p)}
