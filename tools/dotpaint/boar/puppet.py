"""우람멧돼지 뼈대. 자세 하나 → 온몸을 처음부터 다시 찍은 도트 한 장. 뼈 길이는 늘 같음(늘리지 않음), 선 자세 = 시안 그대로.
자세 값(생략 = 선 자세). 길이는 그림 칸, 각도는 도. y는 위가 +, 각도는 앞(오른쪽)을 드는 쪽이 +
  x y            골반을 옮김            pitch 몸 전체 세우기    yaw 보는 쪽으로 돌기(+ = 머리가 다가옴)   roll 앞뒤로 뒤뚱
  bend           등 굽히기(+ = 가슴을 듦)  sq 숨(가슴 부풀기)
  neck head      [끄덕, 도리, -]        reach [앞, 위] 목을 뻗음     jaw 입 벌리기      eye 1 = 감음
  fn ff hn hf    발 [앞, 위, 발끝 숙임]  선 자리에서 옮긴 양. 무릎은 저절로
  tail cape      [마디마다 각도]        mane 갈기 세우기      drape 덩굴 흔들림     ear 귀 눕히기   zoom 몸 전체 크기"""
import ctypes, os, subprocess, numpy as np
from scipy.ndimage import label
import parts as PT; from rig import cellmode
from parts import PAD, UP, PAL, Z, O, DK, SN, F1, I1, I2
RD = getattr(PT.ST, 'MOUTH', PT.RD)      # 입 속 색
HERE = os.path.dirname(os.path.abspath(__file__)); SO = '/tmp/boar_skin.so'
if not os.path.exists(SO) or os.path.getmtime(SO) < os.path.getmtime(os.path.join(HERE, 'skin.c')): subprocess.run(['gcc', '-O3', '-march=native', '-ffast-math', '-shared', '-fPIC', os.path.join(HERE, 'skin.c'), '-o', SO, '-lm'], check=True)
LIB = ctypes.CDLL(SO); SS = 4; WB, HB = 275, 240; OX, OY = 65, 95; W, H = int(WB * Z), int(HB * Z);      # OX·OY 5의 배수라야 온 칸에 맞음
F = 430.; CX, CY = 67., 112.; SNAP = 3.2      # 얼굴이 이보다 조금 돌면 안 돌린 것으로(장마다 새로 찍는 시트에서만. 살아 있는 도트는 0)
RGB = np.array([[int(c[i:i + 2], 16) for i in (1, 3, 5)] for c in PAL], np.uint8)
def R(pitch=0, yaw=0, nod=0):
    """화면 좌표(x 오른쪽, y 아래, z 보는 쪽). pitch + = 앞을 듦, yaw + = 앞이 보는 쪽으로, nod + = 고개 숙임"""
    p, w, n = np.radians([-pitch, yaw, nod]); c, s = np.cos, np.sin
    return np.array([[c(p), -s(p), 0], [s(p), c(p), 0], [0, 0, 1]]) @ np.array([[c(w), 0, -s(w)], [0, 1, 0], [s(w), 0, c(w)]]) @ np.array([[1, 0, 0], [0, c(n), s(n)], [0, -s(n), c(n)]])
V = lambda *a: np.array(a, float)
def lift(q):
    """그림 칸 + 깊이 → 원근을 되돌린 자리(선 자세로 찍으면 정확히 그 칸에 떨어지게)"""
    q = np.asarray(q, float); k = (F - q[..., 2:]) / F; return np.concatenate([V(CX, CY) + (q[..., :2] - V(CX, CY)) * k, q[..., 2:]], -1)
class B:
    """뼈: 선 자세의 축(j)과 지금 자세의 축(p)·돌림(r)"""
    def __init__(s, j, p, r): s.j, s.p, s.r = j, p, r
    def at(s, q): return (np.asarray(q, float) - s.j) @ s.r.T + s.p
JO = dict(pelvis=V(34, 90, 0), chest=V(56, 84, 4), neck=V(80, 66, 10), head=V(90, 64, 18), jaw=V(91, 80, 22), earn=V(80, 41, 16), earf=V(116, 45, 8), mane=V(92, 44, 8),
          tail0=V(18, 77, -14), tail1=V(12, 73, -14), cape0=V(47, 58, 4), cape1=V(32, 74, 2), cape2=V(18, 88, 0), drape0=V(70, 66, 20), drape1=V(92, 92, 20))
LEG = dict(fn=(V(59, 82, 16), V(60, 107, 18), V(61, 126, 18), 1), ff=(V(110, 92, 4), V(111, 110, 6), V(114, 125, 6), 1), hn=(V(34, 90, 4), V(24, 111, 4), V(22, 124, 4), -1), hf=(V(73, 96, -12), V(76, 113, -12), V(77, 124, -12), -1))
JO = {k: lift(v) for k, v in JO.items()}; LEG = {k: (lift(a), lift(b), lift(c), s) for k, (a, b, c, s) in LEG.items()}
GROUND = dict(fn=137, ff=133, hn=133, hf=131)
def ik(a, t, l1, l2, side):
    d = t - a; L = np.hypot(d[0], d[1]); u = d / (L + 1e-9); L2 = np.clip(L, abs(l1 - l2) + .5, (l1 + l2) * .998); end = a + u * L2; x = (l1 * l1 - l2 * l2 + L2 * L2) / (2 * L2); h = np.sqrt(max(0, l1 * l1 - x * x)); n = V(-u[1], u[0], 0) * (1 if (-u[1]) * side > 0 else -1); return a + u * x + n * h, end
def ang(v): return np.degrees(np.arctan2(v[1], v[0]))
def bones(P):
    g = lambda k, d=0: P.get(k, d); l3 = lambda k: (list(np.ravel(g(k, [0, 0, 0]))) + [0, 0, 0])[:3]; b = {}
    rp = R(g('pitch') - g('bend') * .5, g('yaw'), g('roll')); b['pelvis'] = B(JO['pelvis'], JO['pelvis'] + V(g('x'), -g('y'), g('z')), rp)
    def kid(n, par, r, off=(0, 0, 0)): b[n] = B(JO[n], b[par].at(JO[n]) + V(*off), r)
    rc = R(g('bend'), 0, 0) @ rp; kid('chest', 'pelvis', rc * (1 + .02 * g('sq'))); n, h = l3('neck'), l3('head'); tot = g('yaw') + n[1] + h[1]; k_ = (np.clip(tot, -34, 22) - g('yaw')) / (n[1] + h[1]) if abs(n[1] + h[1]) > 1 else 1; k_ = float(np.clip(k_, 0, 1)); n[1] *= k_; h[1] *= k_      # 얼굴은 옆으로 조금만 돌림(엄니가 늘어나 보이지 않게)
    rn = rc @ R(*n); kid('neck', 'chest', rn); rh = rn @ R(*h); q = l3('reach'); kid('head', 'neck', rh, (q[0], -q[1], q[2]))
    a_ = np.degrees(np.arccos(np.clip((np.trace(rh / np.cbrt(np.linalg.det(rh))) - 1) / 2, -1, 1)))
    if a_ < SNAP: rh = np.eye(3); b['head'].r = rh      # 조금 도는 것은 안 돌린 것으로(얼굴이 자글거리지 않게)
    b['head'].raw = b['head'].p - JO['head']
    if 'lock' in P: b['head'].p = JO['head'] + V(*P['lock'], b['head'].raw[2] if a_ >= SNAP else 0)
    j = g('jaw'); kid('jaw', 'head', rh @ R(-j * .82, 0, j * .5), rh @ V(0, j * .10, 0)); e = g('ear'); kid('earn', 'head', rh @ R(e * .9, 0, 0)); kid('earf', 'head', rh @ R(e * .6, 0, 0))
    kid('mane', 'neck', rn @ R(h[0] * .55 + g('mane'), h[1] * .55, 0), (q[0] * .55, -q[1] * .55, 0))
    t = l3('tail'); kid('tail0', 'pelvis', rp @ R(-t[0], 0, 0)); kid('tail1', 'tail0', b['tail0'].r @ R(-t[1], 0, 0))
    c = l3('cape'); m = (rp + rc) / 2; kid('cape0', 'chest', rc @ R(-c[0], 0, 0)); kid('cape1', 'cape0', b['cape0'].r @ R(-c[1], 0, 0)); kid('cape2', 'cape1', b['cape1'].r @ R(-c[2], 0, 0))
    d = l3('drape'); rd = R(g('pitch') * .35, g('yaw') * .6, 0); kid('drape0', 'chest', (rc * .5 + rd * .5) @ R(d[0] * .5, 0, 0)); u_, _, v_ = np.linalg.svd(b['drape0'].r); b['drape0'].r = u_ @ v_; kid('drape1', 'drape0', R(d[0] + d[1] + g('pitch') * .12, g('yaw') * .5, 0))
    for k, (S_, K_, F_, side) in LEG.items():
        par = b['chest' if k[0] == 'f' else 'pelvis']; a = par.at(S_); f = l3(k); w = R(0, g('yaw') * .35, 0); toe = np.radians(max(0, f[2])); t_ = F_ + V(f[0], -f[1] - 9 * np.sin(toe), 0); l1, l2 = np.hypot(*(K_ - S_)[:2]), np.hypot(*(F_ - K_)[:2]); kn, en = ik(a, t_, l1, l2, side); kn[2] = en[2] = a[2]
        b[k + '1'] = B(S_, a, R(-(ang(kn - a) - ang(K_ - S_)), 0, 0) @ w); b[k + '2'] = B(K_, kn, R(-(ang(en - kn) - ang(F_ - K_)), 0, 0) @ w); b[k + '3'] = B(F_, en, R(-f[2], 0, 0) @ w)
    return b
sm = lambda x, a, b_: np.clip((x - a) / (b_ - a), 0, 1) ** 2 * (3 - 2 * np.clip((x - a) / (b_ - a), 0, 1))
def mixrot(b0, b1, w, q):
    """두 뼈가 만나는 관절을 축으로 돌림을 이어 붙임(굽혀도 굵기가 줄지 않음)"""
    from scipy.spatial.transform import Rotation as Ro
    a = b0.r; s0 = np.cbrt(np.linalg.det(a)); d = Ro.from_matrix(np.linalg.inv(a / s0) @ (b1.r / np.cbrt(np.linalg.det(b1.r)))).as_rotvec(); lv = np.round(w * 24) / 24; o = np.empty_like(q)
    for v in np.unique(lv): m = lv == v; r = (a / s0) @ Ro.from_rotvec(d * v).as_matrix() * s0; o[m] = (q[m] - b1.j) @ r.T + b1.p
    return o
class Layer:
    def __init__(s, k, depth, bulge, tex=None):
        s.k = k; m, _ = PT.T[tex or k]; s.tex = tex or k; from scipy.ndimage import distance_transform_edt as edt
        d = edt(m); st = 3; ys, xs = np.nonzero(m); x0, x1, y0, y1 = xs.min() - 3, xs.max() + 4, ys.min() - 3, ys.max() + 4; gx, gy = np.arange(x0, x1 + st, st), np.arange(y0, y1 + st, st); X, Y = np.meshgrid(gx, gy); n = len(gx); X = np.clip(X, 0, m.shape[1] - 1); Y = np.clip(Y, 0, m.shape[0] - 1)
        dd = np.minimum(d[Y, X] / Z, 12) / 12; z = depth + bulge * np.sqrt(1 - (1 - dd) ** 2); s.uv = np.stack([X.ravel() / Z - PAD, Y.ravel() / Z - PAD], 1).astype(np.float32); s.q0 = np.c_[s.uv, z.ravel()].astype(float); s.q = lift(s.q0)
        i = np.arange((len(gy) - 1) * n).reshape(-1, n)[:, :-1].ravel(); s.tri = np.concatenate([np.stack([i, i + 1, i + n], 1), np.stack([i + 1, i + n + 1, i + n], 1)]).astype(np.int32)
LAY = [Layer('tail', -16, 3), Layer('hf', -16, 5), Layer('ff', 0, 7), Layer('body', -8, 14), Layer('hn', 2, 7), Layer('cape', 6, 3), Layer('mane', 6, 7), Layer('fn', 12, 8), Layer('drape', 20, 2), Layer('earf', 8, 3), Layer('mouth', 18, 0, 'jaw'), Layer('jaw', 20, 4), Layer('head', 18, 14), Layer('earn', 18, 4)]
IDX = {l.k: i for i, l in enumerate(LAY)}
KEEP = {(a, b) for x in [('jaw', 'head'), ('mouth', 'head'), ('jaw', 'mouth'), ('earn', 'head'), ('earf', 'head'), ('mane', 'body'), ('earn', 'mane'), ('earf', 'mane'), ('cape', 'body'), ('drape', 'body'), ('drape', 'fn'), ('drape', 'ff')] for a, b in (x, x[::-1])}
def pose(l, b, P):
    k, q, u = l.k, l.q, l.q0      # u = 그림 칸(어느 뼈를 따를지 정함)
    if k == 'body':
        w = sm(u[:, 0] - .25 * (u[:, 1] - 84), 38, 68); o = mixrot(b['pelvis'], b['chest'], w, q); w2 = sm(u[:, 0] - .35 * (70 - u[:, 1]), 78, 104) * sm(-u[:, 1], -104, -78); m = w2 > 0; o[m] = o[m] * (1 - w2[m, None]) + b['neck'].at(q[m]) * w2[m, None]; return o
    if k == 'mane': w = sm(u[:, 0] - .5 * (u[:, 1] - 24), 56, 84); return b['chest'].at(q) * (1 - w[:, None]) + b['mane'].at(q) * w[:, None]
    if k == 'tail': return np.where((u[:, 1] < 72.5)[:, None], b['tail1'].at(q), b['tail0'].at(q))
    if k == 'cape':
        s = ((u[:, 0] - 47) * -.72 + (u[:, 1] - 58) * .69); o = mixrot(b['cape0'], b['cape1'], sm(s, 12, 30), q); m = s > 30; o[m] = mixrot(b['cape1'], b['cape2'], sm(s[m], 31, 52), q[m]); m = s < 6; w = sm(s, -6, 6)[m][:, None]; o[m] = b['chest'].at(q[m]) * (1 - w) + o[m] * w; return o
    if k == 'drape': w = sm(u[:, 1], 76, 104); o = mixrot(b['drape0'], b['drape1'], w, q); w = sm(u[:, 1], 60, 78)[:, None]; return b['chest'].at(q) * (1 - w) + o * w
    if k in LEG:
        S_, K_, F_, _ = LEG[k]; d = (F_ - S_)[:2]; d /= np.hypot(*d); s = (q[:, :2] - K_[:2]) @ d; o = mixrot(b[k + '1'], b[k + '2'], sm(s, -7, 7), q); f = (F_ - K_)[:2] @ d; m = s > 7; o[m] = mixrot(b[k + '2'], b[k + '3'], sm(s[m], f - 8, f - 1), q[m]); par = b['chest' if k[0] == 'f' else 'pelvis']; t = (S_ - K_)[:2] @ d; w = sm(-s, -t - 4, -t + 14)[:, None]; return o * (1 - w * .6) + par.at(q) * w * .6
    return b[k].at(q)
def screen(o, P):
    z = 1 + P.get('zoom', 0) * 1.0; s = F / (F - np.clip(o[:, 2], -200, 200)) * z; x = CX + (o[:, 0] - CX) * s; y = CY + (o[:, 1] - CY) * s; return np.stack([(x + OX) * SS * Z, (y + OY) * SS * Z, o[:, 2]], 1).astype(np.float32)
S0 = None
def hires(P):
    b = bones(P); w, h = W * SS, H * SS; col = np.full(w * h, -1, np.int16); grp = np.full(w * h, -1, np.int16); eye = P.get('eye', 0) > .5; jaw = P.get('jaw', 0) > 3; ptr = lambda a: a.ctypes.data_as(ctypes.c_void_p)
    for i, l in enumerate(LAY):
        if l.k == 'mouth':
            if not jaw: continue
            up = [(92, 80), (96, 81), (103, 82), (110, 83.5), (118, 84), (119, 86)]; dn = [(117, 86), (110, 88), (102, 88), (97, 86), (92, 82)]; q = np.r_[b['head'].at(lift([(x, y, 26) for x, y in up])), b['jaw'].at(lift([(x, y, 26) for x, y in dn]))]; s = screen(q, P)[:, :2]
            from PIL import Image, ImageDraw
            im = Image.new('L', (w, h)); ImageDraw.Draw(im).polygon([tuple(map(float, p)) for p in s], fill=1); m = np.asarray(im).ravel() > 0; col[m] = RD; grp[m] = IDX['jaw']
            q = screen(b['head'].at(lift([(x, y, 26) for x, y in ((92, 80), (103, 80), (118, 82), (119, 86.5), (110, 86.5), (102, 85.5), (95, 83.5))])), P)[:, :2]; im = Image.new('L', (w, h)); dr = ImageDraw.Draw(im); dr.polygon([tuple(map(float, p)) for p in q], fill=1); z = (np.asarray(im).ravel() > 0) & m; col[z] = DK      # 입천장 그늘
            if P.get('jaw', 0) > 11:      # 윗송곳니 둘과 혀
                t = b['jaw'].at(lift([(99, 87, 26), (103, 84.4, 26), (109, 84.2, 26), (114, 87, 26), (113, 90, 26), (100, 90, 26)])); im = Image.new('L', (w, h)); ImageDraw.Draw(im).polygon([tuple(map(float, p)) for p in screen(t, P)[:, :2]], fill=1); z = (np.asarray(im).ravel() > 0) & m; col[z] = SN
                for (x, l_, c) in ((101.5, 5.5, I2), (107, 3, I1), (111, 3, I1), (115.5, 5.5, I2)):
                    q = screen(b['head'].at(lift([(x - 1.4, 82.5, 27), (x + 1.4, 82.8, 27), (x + .2, 83 + l_, 27)])), P)[:, :2]; im = Image.new('L', (w, h)); ImageDraw.Draw(im).polygon([tuple(map(float, p)) for p in q], fill=1); z = np.asarray(im).ravel() > 0; col[z] = c; grp[z] = IDX['jaw']
            continue
        if l.k == 'jaw' and not jaw: continue
        t = l.tex
        if l.k == 'head': t = ('headupx' if eye else 'headup') if jaw else ('headx' if eye else 'head')
        v = screen(pose(l, b, P), P); zb = np.full(w * h, -1e9, np.float32); ub = np.zeros(w * h, np.float32); vb = np.zeros(w * h, np.float32); mk = PT.MSK[t]; LIB.skin(len(l.tri), ptr(l.tri), ptr(v), ptr(l.uv), w, h, ptr(mk), mk.shape[1], mk.shape[0], ctypes.c_float(UP * Z), ctypes.c_float(PAD), ptr(zb), ptr(ub), ptr(vb))
        m = zb > -1e8; tx = PT.TEX[t]; c = tx[np.clip(((vb[m] + PAD) * UP * Z).astype(int), 0, tx.shape[0] - 1), np.clip(((ub[m] + PAD) * UP * Z).astype(int), 0, tx.shape[1] - 1)]; col[m] = c; grp[m] = i
    return col.reshape(h, w), grp.reshape(h, w)
THIN = [IDX['drape'], IDX['tail'], IDX['cape']]; last = None
def draw(P, prev=None, hold=1.):
    """도트 한 장(색 번호, 빈칸 -1). prev = 앞 장 — 두 색이 비슷하게 섞인 칸은 앞 장 색을 두어 자글거리지 않게"""
    global last
    col, grp = hires(P); cov, top, best, mx, cp = cellmode(col, grp, prev, len(PAL), len(LAY), SS); need = np.where(np.isin(top, THIN), 6, 8); ins = cov >= need
    if prev is not None: ins = cov >= np.where(prev >= 0, need - 3 * (1 - hold), need + 3 * (1 - hold))
    if prev is not None: best = np.where(ins & (prev >= 0) & (cp >= hold * mx) & (cp > 0), prev, best)
    out = np.where(ins, best, -1); last = out.copy(); top[~ins] = -1
    for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):      # 겹침 선: 뒤에 있는 칸에 먹선
        q = np.roll(top, (dy, dx), (0, 1)); f = ins & (q > top) & (top >= 0); f &= ~np.isin(q * 100 + top, [IDX[a] * 100 + IDX[b_] for a, b_ in KEEP]); out[f & ~np.isin(out, (O, DK))] = O
    lb, n = label(ins, np.ones((3, 3))); cn = np.bincount(lb.ravel()); cn[0] = 0; ins &= cn[lb] >= 14; out[~ins] = -1
    e = ~ins & (np.roll(ins, 1, 0) | np.roll(ins, -1, 0) | np.roll(ins, 1, 1) | np.roll(ins, -1, 1)); out[e] = O; return out
def image(o):
    im = np.zeros((H, W, 4), np.uint8); k = o >= 0; im[k, :3] = RGB[o[k]]; im[k, 3] = 255; return im
def steady(Ps, loop):
    """장을 차례로 보며 머리를 온 칸 자리에 둠: 한 칸 가까이 움직이기 전에는 앞 장 자리"""
    d = None; o = [dict(p) for p in Ps]
    for _ in range(2 if loop else 1):
        for p in o: q = bones({k: v for k, v in p.items() if k != 'lock'})['head'].raw[:2]; rd = lambda v: np.round(v * Z) / Z; d = rd(q) if d is None else np.where(np.abs(q - d) > .8 / Z, rd(q), d); p['lock'] = d.tolist()
    return o
if __name__ == '__main__':
    import sys, time; from PIL import Image
    t = time.time(); a = draw({}); print('초', round(time.time() - t, 2)); r = PT.A[PT.PF:-PT.PF, PT.PF:-PT.PF]; h, w = r.shape; oy, ox = int(OY * Z), int(OX * Z); b = a[oy:oy + h, ox:ox + w]; print('윤곽 겹침', round(((b >= 0) & (r >= 0)).sum() / ((b >= 0) | (r >= 0)).sum(), 4), '같은 색', round((b == r)[(r >= 0)].mean(), 4))
    d = np.zeros((*r.shape, 3), np.uint8); d[:] = (150, 180, 150); d[(b != r)] = (255, 0, 0); s = 3; ims = [Image.fromarray(x).convert('RGB').resize((w * s, h * s), 0) for x in (image(a)[oy:oy + h, ox:ox + w, :3] + (image(a)[oy:oy + h, ox:ox + w, 3:] == 0).astype(np.uint8) * np.array([150, 180, 150], np.uint8), d)]; o = Image.new('RGB', (w * s * 2, h * s)); [o.paste(x, (i * w * s, 0)) for i, x in enumerate(ims)]; o.save('/tmp/boar/rest.png')
