"""먼 풍경: vista.c로 빛·그림자·안개·구름까지 계산한 장면을 만들고, 정해진 색 수의 도트로 찍음(2026-12-25 "완전 리얼하게 웅장하게 도트의 끝판왕")"""
import os, ctypes, subprocess, numpy as np, cv2
HERE = os.path.dirname(os.path.abspath(__file__)); SO = '/tmp/vista.so'
if not os.path.exists(SO) or os.path.getmtime(SO) < os.path.getmtime(HERE + '/vista.c'): subprocess.run(['gcc', '-O3', '-march=native', '-ffast-math', '-fopenmp', '-shared', '-fPIC', HERE + '/vista.c', '-o', SO, '-lm'], check=True)
LIB = ctypes.CDLL(SO); F, I_, V3 = ctypes.c_float, ctypes.c_int, ctypes.c_float * 3
def fld(s, t): return [(n, t) for n in s.split()]
class P_(ctypes.Structure):
    _fields_ = fld('W H y0 y1 ss seed', I_) + fld('foc hy cam yaw', F) + fld('L Lc Ac Bc fogc sunc', V3) + fld('fogd fogp fogh foghd tmax expo', F) + fld('sk0 sk1 sk2', V3) + fld('skp sund sung stars milky', F) + fld('ter', I_) + fld('fr amp base er oct snow snowd flat warp', F) + [('npk', I_), ('pk', F * 5 * 12)] + fld('can cth ctype cmax', F) + fld('m0 m1 m2 m3', V3) + fld('cld', I_) + fld('c0 c1 cfr ccov cden csc cabs cz0 cz1 cst', F) + fld('cL cA', V3) + fld('clt lx ly lz lr li', F) + [('lc', V3)] + fld('riv lake', F) + [('ext', F * 24)]
assert LIB.psize() == ctypes.sizeof(P_), (LIB.psize(), ctypes.sizeof(P_))
DEF = dict(W=960, H=540, y0=0, y1=196, ss=2, seed=1, foc=760, hy=184, cam=40, yaw=0, L=(-.55, .45, -.35), Lc=(3.2, 2.7, 2.1), Ac=(.26, .38, .62), Bc=(.30, .22, .14), fogc=(.62, .74, .88), sunc=(1, .85, .6), fogd=9000, fogp=1.3, fogh=0, foghd=80, tmax=22000, expo=1, sk0=(.16, .36, .78), sk1=(.38, .62, .92), sk2=(.80, .88, .94), skp=.45, sung=1, ter=1, fr=.0006, amp=1800, base=0, er=1, oct=9, snow=1200, snowd=260, flat=.12, warp=300, can=0, cth=16, ctype=0, cmax=1,
           m0=(.14, .12, .11), m1=(.34, .30, .27), m2=(.05, .085, .025), m3=(.15, .20, .05), cld=0, c0=1500, c1=4200, cfr=.00050, ccov=.05, cden=1, csc=.014, cabs=.0055, cz0=3000, cz1=30000, cst=90, cL=(3.4, 3.0, 2.5), cA=(.60, .72, .92), clt=60)
EXT = {0: 700, 1: 900, 2: 0, 3: 1.35, 4: 2600, 5: 5200, 7: 1, 10: 3500, 11: 7000, 12: 160, 13: .0011, 14: 300, 15: 1800, 16: .8, 17: .85, 18: 3.2}      # 0·1 숲이 끝나는 높이, 2·3 구름 자리·납작함, 4 그림자 세밀한 거리, 5 지형 가장 높은 곳, 10·11 산이 솟기 시작하는 거리, 12~15 앞 언덕 높이·결·거리
def norm(v): v = np.array(v, float); return v / np.linalg.norm(v)
def vista(pk=(), ext={}, **kw):
    """→ (빛 그림 float RGB, 거리)"""
    d = {**DEF, **kw}; p = P_(); d['L'] = norm(d['L'])
    for k, v in d.items(): setattr(p, k, V3(*v) if isinstance(getattr(p, k), V3) else v)
    p.npk = len(pk)
    for i, q in enumerate(pk): q = (*q, q[2]) if len(q) == 4 else q; p.pk[i] = (F * 5)(*q)      # x, z, 너비, 높이, 깊이 너비
    for k, v in {**EXT, **ext}.items(): p.ext[k] = v
    import hashlib; key = hashlib.md5(bytes(p)).hexdigest(); cf = f'/tmp/vcache/{key}.npz'; os.makedirs('/tmp/vcache', exist_ok=True)      # 같은 장면은 다시 계산하지 않음
    if os.path.exists(cf): c = np.load(cf); return c['o'], c['z']
    h = d['y1'] - d['y0']; o, z = np.zeros((h, d['W'], 3), np.float32), np.zeros((h, d['W']), np.float32); LIB.vista(ctypes.byref(p), o.ctypes.data_as(ctypes.c_void_p), z.ctypes.data_as(ctypes.c_void_p)); np.savez(cf, o=o, z=z); return o, z
def film(a, expo=1., sat=1.1, con=1.06):
    """눈으로 보는 밝기로: 필름처럼 밝은 곳을 눌러 담음"""
    x = np.maximum(0, a * expo); x = x * (2.51 * x + .03) / (x * (2.43 * x + .59) + .14); x = np.clip(x, 0, 1) ** (1 / 2.2); g = x @ np.array([.3, .59, .11], np.float32); x = g[..., None] + (x - g[..., None]) * sat; return np.clip((x - .5) * con + .5, 0, 1).astype(np.float32)
def kuwahara(x, r=2):
    """붓으로 칠한 면: 네 귀퉁이 가운데 가장 고른 쪽의 색으로(가장자리는 또렷이 남음)"""
    h = r + 1; pad = cv2.copyMakeBorder(x, r, r, r, r, cv2.BORDER_REFLECT); g = pad @ np.array([.3, .59, .11], np.float32); best, out = None, None
    for ay in (0, h - 1):
        for ax in (0, h - 1): c = cv2.blur(pad, (h, h), anchor=(ax, ay)); v = cv2.blur(g * g, (h, h), anchor=(ax, ay)) - cv2.blur(g, (h, h), anchor=(ax, ay)) ** 2; v = v[r:-r, r:-r]; c = c[r:-r, r:-r]; out, best = (c.copy(), v.copy()) if best is None else (np.where((v < best)[..., None], c, out), np.minimum(v, best))
    return out.astype(np.float32)
def fable(x, cool=(.30, .16, .52), warm=(1.0, .90, .62), a=.34, b=.16, sat=1.28, lift=.03):
    """동화책 색: 그늘은 보랏빛 푸른색으로, 밝은 곳은 꿀빛으로 물들이고 색을 선명하게"""
    g = (x @ np.array([.3, .59, .11], np.float32))[..., None]; x = g + (x - g) * sat; s = np.clip(1 - g * 1.75, 0, 1) ** 1.3; h = np.clip(g * 1.6 - .75, 0, 1); x = x * (1 - a * s) + np.array(cool, np.float32) * (g * 1.25 + lift) * a * s * 1.9; x = x * (1 - b * h) + np.array(warm, np.float32) * g * 1.06 * b * h; return np.clip(x, 0, 1).astype(np.float32)
def edges(z, k=.10):
    """거리가 뚝 끊기는 곳(산등성이·나무 둘레)의 먹선 자리"""
    l = np.log(np.minimum(z, 1e6)); up, dn, lf, rt = l - np.roll(l, 1, 0), l - np.roll(l, -1, 0), l - np.roll(l, 1, 1), l - np.roll(l, -1, 1); return (np.minimum(np.minimum(up, dn), np.minimum(lf, rt)) < -k)
def rays(a, sx, sy, bright, k=.35, ln=.72, n=48):
    """빛내림: 밝은 곳에서 바깥으로 번지는 빛줄기(더하기)"""
    h, w = a.shape[:2]; m = np.maximum(0, a.max(-1) - bright)[..., None] * a; s = cv2.resize(m, (w // 2, h // 2), interpolation=cv2.INTER_AREA); o = np.zeros_like(s); Y, X = np.mgrid[0:h // 2, 0:w // 2].astype(np.float32); c = (sx / 2, sy / 2)
    for i in range(n): t = 1 - ln * i / n; o += cv2.remap(s, c[0] + (X - c[0]) * t, c[1] + (Y - c[1]) * t, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE) * (1 - i / n)
    return a + cv2.resize(o * 2 / n, (w, h), interpolation=cv2.INTER_LINEAR) * k
BAY = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]], np.float32) / 16 - .47
def dots(x, n=56, dither=.55, sharp=.7, seed=3, pal=None, mask=None):
    """도트로 찍기: 결을 또렷이 세우고, 장면에서 고른 n가지 색으로만 칸을 채움. 넓은 하늘은 규칙적인 점묘로 이어 줌 → (uint8 RGB, 색판)"""
    x = x + sharp * (x - cv2.GaussianBlur(x, (0, 0), 1.0)) + .25 * sharp * (x - cv2.GaussianBlur(x, (0, 0), 3.2)); x = np.clip(x, 0, 1).astype(np.float32); lab = cv2.cvtColor(x, cv2.COLOR_RGB2LAB); h, w = x.shape[:2]
    if pal is None: q = lab.reshape(-1, 3) if mask is None else lab[mask]; q = q[np.random.default_rng(seed).choice(len(q), min(len(q), 24000), False)]; cv2.setRNGSeed(seed); _, _, c = cv2.kmeans(q, n, None, (3, 30, .2), 2, cv2.KMEANS_PP_CENTERS)
    else: c = pal
    b = np.tile(BAY, (h // 4 + 1, w // 4 + 1))[:h, :w]; f = lab.reshape(-1, 3); d = ((f[:, None] - c[None]) ** 2).sum(-1); i = np.argpartition(d, 1, 1)[:, :2]; d2 = np.take_along_axis(d, i, 1); s = d2.argsort(1); i, d2 = np.take_along_axis(i, s, 1), np.take_along_axis(d2, s, 1); a_, b_ = c[i[:, 0]], c[i[:, 1]]; ab = b_ - a_; t = ((f - a_) * ab).sum(1) / ((ab ** 2).sum(1) + 1e-6); o = np.where(t > .5 + b.ravel() * dither * (np.sqrt((ab ** 2).sum(1)) < 14) - .0, i[:, 1], i[:, 0]); rgb = cv2.cvtColor(c[None].astype(np.float32), cv2.COLOR_LAB2RGB)[0]; return (np.clip(rgb[o], 0, 1) * 255 + .5).astype(np.uint8).reshape(h, w, 3), c
