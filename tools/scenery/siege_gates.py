"""깨지는 성문과 차원문(2026-12-26 "성문과 차원문을 서로 공격해서 먼저 깨면 이기는 걸로"). 배경에 있던 그림 그대로에서 금 → 무너짐 → 폐허 네 단계.
쓰는 법: FLOOR=open DEPTH=0 python3 tools/scenery/stage_5.py; FLOOR=open DEPTH=0 GATES=0 python3 tools/scenery/stage_5.py(문은 가장자리 그늘 없이 오려 냄); python3 tools/scenery/hanta_prize.py; python3 tools/scenery/siege_gates.py
→ public/assets/hanta/gates-stage-5.webp(칸 그림의 2배) + src/scenes/siegeMeta.js"""
from hanta_prize import *
from scipy import ndimage as ndi
import cv2
def cut(art, k):
    a = np.array(Image.open(f'/tmp/bg/{art}@open.png').convert('RGB').resize((960, 540), 0)); m = np.array(Image.open(f'/tmp/bg/{art}@open-{k}.png').convert('L')) > 128
    ys, xs = np.where(m); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1; return a[y0:y1, x0:x1].copy(), m[y0:y1, x0:x1].copy(), (int(x0), int(y0))
def walk(q, x, y, t, n, wob=.5, st=2.):
    P = [(x, y)]
    for _ in range(n): t += q.normal(0, wob); x += st * np.cos(t); y += st * np.sin(t); P.append((x, y))
    return P
def crack(a, m, q, x, y, t, n, dark, lite, wide=1, fork=2):
    """금 한 줄: 어두운 틈 + 빛 받는 모서리, 가지"""
    h, w = m.shape; P = walk(q, x, y, t, n)
    for i, (px, py) in enumerate(P):
        k = wide if i < n * .55 else 1
        for dx in range(k + 1 if k > 1 else 1):
            for dy in range(2):
                X_, Y_ = int(px) + dx, int(py) + dy
                if 0 <= X_ < w and 0 <= Y_ < h and m[Y_, X_]: a[Y_, X_] = dark
        X_, Y_ = int(px) + k + 1, int(py) + 1
        if 0 <= X_ < w and 0 <= Y_ < h and m[Y_, X_] and tuple(a[Y_, X_]) != tuple(dark): a[Y_, X_] = np.minimum(255, a[Y_, X_].astype(int) * .45 + np.array(lite) * .55).astype(np.uint8)
    for _ in range(fork): i = q.integers(n // 4, n - 2); crack(a, m, q, *P[i], t + q.choice([-1, 1]) * q.uniform(.6, 1.2), max(4, n // 3), dark, lite, 1, 0)
def edge_cut(m, top, q, step=(5, 11), jag=5):
    """top(x) 위를 벽돌 크기로 들쭉날쭉 헐어 냄 → 남는 자리"""
    h, w = m.shape; x = 0; cutl = np.zeros(w)
    while x < w: s = int(q.integers(*step)); cutl[x:x + s] = top((x + s / 2) / w) + q.uniform(-jag, jag); x += s
    return m & (np.arange(h)[:, None] >= cutl[None])
def rim(a, m, was, dark, lite, dep=3):
    """새로 드러난 윗면: 밝은 속살 + 진한 테두리"""
    new = m & ~ndi.binary_erosion(m, iterations=1, border_value=1) & ndi.binary_dilation(was & ~m, iterations=1); inner = m & ndi.binary_dilation(was & ~m, iterations=dep); v = a.astype(float); v[inner] = v[inner] * .6 + np.array(lite) * .4; v[new] = dark; a[:] = v.astype(np.uint8)
def hole(a, m, x, y, rx, ry, q, deep, lite):
    h, w = m.shape; Y_, X_ = np.mgrid[:h, :w]; th = np.arctan2(Y_ - y, X_ - x); r = np.hypot((X_ - x) / rx, (Y_ - y) / ry); wob = 1 + .16 * np.sin(3 * th + q.uniform(0, 6)) + .13 * np.sin(7 * th + q.uniform(0, 6)); o = (r < wob) & m; e = ndi.binary_dilation(o, iterations=2) & m & ~o
    a[e] = (a[e] * .5 + np.array(lite) * .5).astype(np.uint8); a[o] = deep; up_ = o & ~np.roll(o, 3, 0); a[up_] = np.array(deep) // 2; return o
def fire(a, o, q, cols):
    """구멍 속 불빛"""
    ys, xs = np.where(o)
    if not len(ys): return
    b = ys.max(); hgt = max(1, b - ys.min()); n = fbm(77 + int(q.integers(99)), 9, 14, w=o.shape[1], h=o.shape[0]); v = (ys - ys.min()) / hgt + .35 * n[ys, xs]; idx = np.clip((v * len(cols)).astype(int), 0, len(cols) - 1); on = v > .28; a[ys[on], xs[on]] = np.array(cols)[idx[on]]
def block(a, m, q, x, y, s, pal, snow=False):
    """굴러 떨어진 돌 하나: 윗면·앞면·옆면 + 테두리. pal = [윗면, 앞면, 옆면, 테두리]"""
    t = q.uniform(-.45, .45); c, d = np.cos(t), np.sin(t); W_, H_, L_ = s * q.uniform(.8, 1.25), s * q.uniform(.55, .85), s * .42; R = lambda px, py: (int(round(x + px * c - py * d)), int(round(y + px * d + py * c)))
    A, B, C, E_ = R(-W_ / 2, -H_), R(W_ / 2, -H_), R(W_ / 2, 0), R(-W_ / 2, 0); up_ = lambda p, k=1: (int(p[0] + L_ * .8 * k), int(p[1] - L_ * .7 * k)); o = np.zeros(m.shape, np.uint8)
    for k, P in enumerate(((A, B, up_(B), up_(A)), (B, C, up_(C), up_(B)), (A, B, C, E_))):
        z = np.zeros(m.shape, np.uint8); cv2.fillConvexPoly(z, np.array(P, np.int32), 1); z = z > 0; col = np.array(pal[(0, 2, 1)[k]], float); n = fbm(int(q.integers(999)), 7, 5, w=m.shape[1], h=m.shape[0]); v = np.clip(col * (1 + .16 * n[..., None]), 0, 255); v = np.round(v / 9) * 9
        if k == 0 and snow: v[:] = (214, 228, 240); v = v * (1 - .10 * (n[..., None] > .1))
        a[z] = v[z].astype(np.uint8); m |= z; o |= z
    e = ndi.binary_dilation(o > 0) & ~(o > 0); a[e] = pal[3]; m |= e
def rubble(a, m, q, L, pal, alt=None):
    for x, y, s in sorted(L, key=lambda t: t[1]): block(a, m, q, x, y, s, alt if alt and q.random() < .15 else pal, snow=q.random() < .34 and alt is None or q.random() < .18)
def over(a, m, r, x, y):
    """r(RGBA)을 (x, y)에 얹음. 그림판 밖은 버림"""
    h, w = m.shape; rh, rw = r.shape[:2]; X0, Y0, X1, Y1 = max(0, x), max(0, y), min(w, x + rw), min(h, y + rh); s = r[Y0 - y:Y1 - y, X0 - x:X1 - x]; k = s[..., 3] > 0; a[Y0:Y1, X0:X1][k] = s[..., :3][k]; m[Y0:Y1, X0:X1][k] = True
def castle(art):
    a0, m0, at = cut(art, 'castle'); h, w = m0.shape; D, Lt, Deep = (16, 18, 28), (196, 208, 224), (20, 18, 30); FIRE = [(255, 214, 96), (255, 158, 48), (226, 88, 28), (134, 40, 30), (54, 24, 34)][::-1]; out = [(a0, m0)]
    q = np.random.default_rng(3); a, m = a0.copy(), m0.copy()                                        # 1 금이 감
    for x, y, t, n in ((60, 34, 1.4, 30), (120, 60, 1.9, 34), (28, 92, 1.1, 28), (134, 128, 2.2, 20)): crack(a, m, q, x, y, t, n, D, Lt, 2, 2)
    m1 = m.copy(); m1[:20, 88:112] = False; rim(a, m1, m, D, Lt); hole(a, m1, 40, 60, 6, 5, q, Deep, Lt); crack(a, m1, q, 96, 120, 1.5, 22, D, (214, 160, 104), 2, 1); out.append((a, m1))
    q = np.random.default_rng(8); a, m = out[1][0].copy(), m1.copy()                                 # 2 반쯤 헐림: 윗벽이 무너지고 문에 구멍
    top = lambda u: 8 + 34 * np.clip((u - .42) / .3, 0, 1) - 14 * np.clip((u - .86) / .14, 0, 1); m2 = edge_cut(m, top, q); rim(a, m2, m, D, Lt, 4)
    for x, y, t, n in ((36, 40, 1.3, 40), (110, 70, 1.6, 44), (18, 130, .9, 26), (140, 96, 2.0, 34), (76, 60, 1.8, 30)): crack(a, m2, q, x, y, t, n, D, Lt, 2, 3)
    hole(a, m2, 30, 104, 11, 9, q, Deep, Lt); o = hole(a, m2, 97, 140, 15, 24, q, Deep, (150, 98, 62)); fire(a, o, q, FIRE); out.append((a, m2))
    q = np.random.default_rng(21); a, m = out[2][0].copy(), m2.copy()                                # 3 폐허
    top = lambda u: 128 - 46 * np.exp(-((u - .16) / .10) ** 2) - 30 * np.exp(-((u - .80) / .07) ** 2) + 26 * np.exp(-((u - .55) / .16) ** 2); m3 = edge_cut(m, top, q, (4, 9), 6); rim(a, m3, m, D, Lt, 4)
    H2 = h + 16; b, n = np.zeros((H2, w + 30, 3), np.uint8), np.zeros((H2, w + 30), bool); b[:h, :w] = a; n[:h, :w] = m3; ST = [(150, 160, 178), (104, 114, 134), (62, 70, 90), (16, 18, 28)]; WD = [(150, 98, 58), (112, 68, 40), (70, 42, 30), (20, 14, 18)]
    rubble(b, n, q, [(x + q.uniform(-3, 3), y + q.uniform(-2, 2), s) for x, y, s in ((14, 196, 15), (30, 204, 18), (50, 196, 13), (58, 210, 17), (78, 200, 14), (90, 212, 19), (108, 202, 13), (120, 210, 16), (136, 198, 12), (146, 208, 14), (160, 204, 10), (40, 214, 9), (74, 216, 9), (106, 217, 8), (134, 215, 8), (170, 211, 7))], ST, WD); out.append((b, n)); return out, at
def portal(art):
    a0, m0, at = cut(art, 'portal'); h, w = m0.shape; D, Lt, Glow, Deep = (12, 8, 22), (126, 104, 168), (255, 140, 255), (14, 8, 26); out = [(a0, m0)]; Y_, X_ = np.mgrid[:h, :w]
    sw = (a0[..., 0].astype(int) - a0[..., 1] > 34) & (a0[..., 2].astype(int) - a0[..., 1] > 60) & (np.hypot((X_ - 133) / 42, (Y_ - 116) / 66) < 1.08); sw = ndi.binary_fill_holes(ndi.binary_closing(sw, iterations=2))
    def glowcrack(a, m, q, L, wide=2):
        for x, y, t, n in L:      # 바위 틈으로 새어 나오는 보랏빛
            for dx, col in ((-1, (96, 40, 150)), (0, Glow)): crack(a, m & ~sw, np.random.default_rng(int(x * 31 + y)), x + dx, y, t, n, col, (150, 70, 210), wide if dx else 1, 2)
    q = np.random.default_rng(4); a, m = a0.copy(), m0.copy(); glowcrack(a, m, q, ((112, 20, 1.2, 26), (182, 60, 1.9, 34), (84, 80, 1.2, 34), (196, 130, 1.4, 34), (150, 26, 1.9, 18))); m1 = m.copy(); m1[:16, 108:150] &= edge_cut(m, lambda u: 14, q)[:16, 108:150]; rim(a, m1, m, D, Lt); out.append((a, m1))
    q = np.random.default_rng(9); a, m = out[1][0].copy(), m1.copy(); top = lambda u: 6 + 46 * np.exp(-((u - .74) / .13) ** 2) + 26 * np.exp(-((u - .40) / .05) ** 2) + 16 * np.exp(-((u - .55) / .06) ** 2); m2 = edge_cut(m, top, q, (4, 10), 5); m2[sw] = m[sw]; rim(a, m2, m, D, Lt, 4)
    glowcrack(a, m2, q, ((92, 60, 1.3, 40), (190, 80, 1.7, 44), (210, 150, 1.4, 34), (72, 130, 1.0, 30), (170, 176, 2.6, 26))); v = a.astype(float); n_ = fbm(31, 26, 26, w=w, h=h); dim = sw & (n_ > .12); v[sw] = v[sw] * .72; v[dim] = v[dim] * .45 + np.array(Deep) * .5; a = v.astype(np.uint8)
    for t in np.linspace(0, 6.28, 7)[:-1]: crack(a, sw & m2, q, 133 + 8 * np.cos(t), 116 + 12 * np.sin(t), t, 22, (255, 214, 255), (190, 90, 220), 1, 1)
    out.append((a, m2)); q = np.random.default_rng(17); a, m = out[2][0].copy(), m2.copy(); v = a.astype(float); v[sw] = np.array(Deep) + 10 * np.clip(n_[sw], 0, 1)[:, None]; a = v.astype(np.uint8)
    top = lambda u: 176 - 60 * np.exp(-((u - .40) / .045) ** 2) - 74 * np.exp(-((u - .82) / .07) ** 2) - 24 * np.exp(-((u - .95) / .06) ** 2); m3 = edge_cut(m, top, q, (4, 9), 6); rim(a, m3, m, D, Lt, 4); glowcrack(a, m3, q, ((100, 150, 1.0, 20), (186, 130, 1.6, 26)))
    RK = [(92, 78, 128), (58, 48, 88), (34, 27, 56), (10, 7, 18)]; GE = [(236, 150, 255), (172, 74, 224), (104, 38, 158), (22, 8, 40)]
    rubble(a, m3, q, [(x + q.uniform(-3, 3), y + q.uniform(-2, 2), s) for x, y, s in ((78, 196, 14), (94, 206, 17), (112, 198, 13), (126, 210, 19), (146, 200, 14), (160, 212, 17), (178, 202, 13), (192, 211, 16), (206, 204, 11), (104, 214, 9), (140, 217, 9), (172, 219, 9), (88, 212, 8))], RK, GE); out.append((a, m3)); return out, at
def pack(art='stage_5', nm='stage-5'):
    f = Image.open(f'/tmp/bg/{art}@open-bare.png').convert('RGB'); f.save(f'{OUT}/bg-{nm}.webp', lossless=True, method=6, quality=100); f.resize((960, 540), 0).save(f'{OUT}/m/bg-{nm}.webp', lossless=True, method=6, quality=100)
    meta = {}; it = []
    for k, fn in (('u', castle), ('e', portal)): L, at = fn(art); meta[k] = dict(at=at, f=[]); it += [(k, a, m) for a, m in L]
    x = 0; H_ = max(m.shape[0] for _, _, m in it); o = np.zeros((H_, sum(m.shape[1] + 2 for _, _, m in it), 4), np.uint8)
    for k, a, m in it: h, w = m.shape; o[:h, x:x + w, :3] = np.where(m[..., None], a, 0); o[:h, x:x + w, 3] = m * 255; meta[k]['f'].append([x, 0, w, h]); x += w + 2
    im = Image.fromarray(o); im.save(f'{OUT}/gates-{nm}.webp', lossless=True, method=6, quality=100); print(o.shape, os.path.getsize(f'{OUT}/gates-{nm}.webp') // 1024, 'KB')
    open(os.path.join(ROOT, 'src/scenes/siegeMeta.js'), 'w').write('// tools/scenery/siege_gates.py가 씀: 성문(u)·차원문(e)의 놓일 자리 at(그림 칸)과 네 단계 칸 f = 멀쩡 · 금 · 반쯤 헐림 · 폐허\nexport default ' + json.dumps({nm: meta}, ensure_ascii=False) + ';\n'); return o
if __name__ == '__main__': o = pack(); Image.fromarray(o).save('/tmp/kt/hanta/gates.png')
