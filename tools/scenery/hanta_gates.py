"""깨지는 성문과 차원문 — 스테이지마다(2026-12-30). siege_gates.py의 붓(금·구멍·헐기·돌무더기)을 그대로 쓰고, 자리는 그 문의 크기에 맞춰 옮기고 돌 색은 그 문에서 뽑음.
쓰는 법: FLOOR=open python3 <스테이지>.py · FLOOR=open GATES=0 python3 <스테이지>.py · python3 tools/scenery/hanta_gates.py [스테이지…]
→ public/assets/hanta/bg-<스테이지>.webp(문을 뺀 바닥, m/은 절반) · gates-<스테이지>.webp + src/scenes/siegeMeta.js"""
from siege_gates import *
import sys
W5, H5, PW5, PH5 = 156, 205, 224, 247
# 문짝 가운데(화면 칸)와 반지름 · 네 귀퉁이가 가라앉는 색과 세기
SPEC = {
    'forest-1': dict(door=(92, 290, 14, 26), deep=((.42, .56, .50), .42)), 'forest-2': dict(door=(80, 288, 16, 28), deep=((.30, .42, .62), .42)), 'forest-3': dict(door=(77, 290, 17, 30), deep=((.28, .36, .66), .40)),
    'stage-4': dict(door=(103, 268, 14, 27), deep=((.62, .40, .36), .42)), 'stage-6': dict(door=(65, 262, 18, 32), deep=((.36, .30, .56), .44)), 'stage-7': dict(door=(90, 282, 16, 26), deep=((.50, .26, .30), .42)),
    'stage-8': dict(door=(72, 284, 17, 30), deep=((.30, .44, .40), .44)), 'stage-9': dict(door=(88, 255, 22, 44), deep=((.26, .36, .56), .44)), 'stage-10': dict(door=(84, 248, 19, 40), deep=((.40, .24, .52), .42)),
    'stage-11': dict(door=(60, 214, 16, 38), deep=((.40, .36, .46), .44)), 'stage-12': dict(door=(68, 272, 17, 33), deep=((.50, .26, .28), .42)), 'stage-13': dict(door=(68, 272, 17, 33), deep=((.50, .24, .30), .42)),
}
def ramp(a, m, L=(93, 74, 46, 14)):
    """그 그림에서 뽑은 돌 색 넷(밝은 것부터)"""
    p = a[m].astype(int); s = p.max(1) - p.min(1); p = p[s <= np.percentile(s, 62)]; l = p @ np.array([.3, .59, .11]); o = []
    for q in L: v = np.percentile(l, q); near = p[np.abs(l - v) < 6]; o.append(tuple(int(x) for x in (near.mean(0) if len(near) else p.mean(0))))
    return o
def castle2(art, door):
    a0, m0, at = cut(art, 'castle'); h, w = m0.shape; sx, sy = w / W5, h / H5; R = ramp(a0, m0); D, Lt, Deep = (16, 14, 24), tuple(min(255, int(v * 1.12 + 14)) for v in R[0]), (18, 14, 24); FIRE = [(255, 214, 96), (255, 158, 48), (226, 88, 28), (134, 40, 30), (54, 24, 34)][::-1]; out = [(a0, m0)]; dx, dy, rx, ry = door[0] - at[0], door[1] - at[1], door[2], door[3]
    P = lambda L: [(x * sx, y * sy, t, int(n * (sx + sy) / 2)) for x, y, t, n in L]
    q = np.random.default_rng(3); a, m = a0.copy(), m0.copy()
    for x, y, t, n in P(((60, 34, 1.4, 30), (120, 60, 1.9, 34), (28, 92, 1.1, 28), (134, 128, 2.2, 20))): crack(a, m, q, x, y, t, n, D, Lt, 2, 2)
    m1 = m.copy(); m1[:int(20 * sy), int(88 * sx):int(112 * sx)] = False; rim(a, m1, m, D, Lt); hole(a, m1, 40 * sx, 60 * sy, 6, 5, q, Deep, Lt); crack(a, m1, q, dx, dy - ry * .7, 1.5, 22, D, (214, 160, 104), 2, 1); out.append((a, m1))
    q = np.random.default_rng(8); a, m = a.copy(), m1.copy(); top = lambda u: sy * (8 + 34 * np.clip((u - .42) / .3, 0, 1) - 14 * np.clip((u - .86) / .14, 0, 1)); m2 = edge_cut(m, top, q); rim(a, m2, m, D, Lt, 4)
    for x, y, t, n in P(((36, 40, 1.3, 40), (110, 70, 1.6, 44), (18, 130, .9, 26), (140, 96, 2.0, 34), (76, 60, 1.8, 30))): crack(a, m2, q, x, y, t, n, D, Lt, 2, 3)
    hole(a, m2, 30 * sx, 104 * sy, 11, 9, q, Deep, Lt); o = hole(a, m2, dx, dy, rx, ry, q, Deep, (150, 98, 62)); fire(a, o, q, FIRE); out.append((a, m2))
    q = np.random.default_rng(21); a, m = a.copy(), m2.copy(); top = lambda u: sy * (128 - 46 * np.exp(-((u - .16) / .10) ** 2) - 30 * np.exp(-((u - .80) / .07) ** 2) + 26 * np.exp(-((u - .55) / .16) ** 2)); m3 = edge_cut(m, top, q, (4, 9), 6); rim(a, m3, m, D, Lt, 4)
    H2 = h + 16; b, n = np.zeros((H2, w + 30, 3), np.uint8), np.zeros((H2, w + 30), bool); b[:h, :w] = a; n[:h, :w] = m3; ST = [R[0], R[1], R[2], (16, 14, 22)]; WD = [(150, 98, 58), (112, 68, 40), (70, 42, 30), (20, 14, 18)]
    pile(b, n, q, [(x * (w + 14) / (W5 + 14) + q.uniform(-3, 3), h - H5 + y + q.uniform(-2, 2), s) for x, y, s in ((14, 196, 15), (30, 204, 18), (50, 196, 13), (58, 210, 17), (78, 200, 14), (90, 212, 19), (108, 202, 13), (120, 210, 16), (136, 198, 12), (146, 208, 14), (160, 204, 10), (40, 214, 9), (74, 216, 9), (106, 217, 8), (134, 215, 8), (170, 211, 7))], ST, WD); out.append((b, n)); return out, at
def pile(a, m, q, L, pal, alt):
    for x, y, s in sorted(L, key=lambda t: t[1]): block(a, m, q, x, y, s, alt if q.random() < .15 else pal, snow=False)
def swirl(a, m):
    """소용돌이 자리: 보라가 짙은 가장 큰 덩어리"""
    v = a.astype(int); k = (v[..., 2] - v[..., 1] > 46) & (v[..., 0] - v[..., 1] > 8) & m; k = ndi.binary_opening(ndi.binary_closing(k, iterations=3), iterations=2); lb, n = ndi.label(k)
    if not n: raise SystemExit('소용돌이를 못 찾음')
    i = 1 + int(np.argmax(ndi.sum(k, lb, range(1, n + 1)))); ys, xs = np.nonzero(lb == i); cx, cy = np.median(xs), np.median(ys); rx, ry = (np.percentile(xs, 97) - np.percentile(xs, 3)) / 2, (np.percentile(ys, 97) - np.percentile(ys, 3)) / 2; Y_, X_ = np.mgrid[:m.shape[0], :m.shape[1]]
    return m & (np.hypot((X_ - cx) / max(rx, 1), (Y_ - cy) / max(ry, 1)) < 1.03), cx, cy, rx, ry
def portal2(art):
    a0, m0, at = cut(art, 'portal'); h, w = m0.shape; sx, sy = w / PW5, h / PH5; sw, cx, cy, rx, ry = swirl(a0, m0); body = m0 & ~sw; R = ramp(a0, body, (92, 72, 44, 14)); D, Lt, Glow, Deep = (12, 8, 22), tuple(min(255, int(v * 1.15 + 12)) for v in R[0]), (255, 140, 255), (14, 8, 26); out = [(a0, m0)]
    # 금 자리: 소용돌이를 기준으로 둘러섬
    A = lambda L: [(cx + (x - 133) * rx / 42, cy + (y - 116) * ry / 66, t, int(n * (sx + sy) / 2)) for x, y, t, n in L]
    def glow(a, m, L, wide=2):
        for x, y, t, n in A(L):
            for d, col in ((-1, (96, 40, 150)), (0, Glow)): crack(a, m & ~sw, np.random.default_rng(int(abs(x) * 31 + abs(y))), x + d, y, t, max(6, n), col, (150, 70, 210), wide if d else 1, 2)
    q = np.random.default_rng(4); a, m = a0.copy(), m0.copy(); glow(a, m, ((112, 20, 1.2, 26), (182, 60, 1.9, 34), (84, 80, 1.2, 34), (196, 130, 1.4, 34), (150, 26, 1.9, 18))); m1 = m.copy(); c0, c1 = int(max(0, cx - 25)), int(cx + 17); t0 = int(np.nonzero(m0[:, c0:c1].any(1))[0].min()); m1[:t0 + 14, c0:c1] &= edge_cut(m, lambda u: t0 + 12, q)[:t0 + 14, c0:c1]; m1[sw] = m[sw]; rim(a, m1, m, D, Lt); out.append((a, m1))
    q = np.random.default_rng(9); a, m = a.copy(), m1.copy(); u0 = cx / w; top = lambda u: sy * (6 + 46 * np.exp(-((u - u0 - .15) / .13) ** 2) + 26 * np.exp(-((u - u0 + .19) / .05) ** 2) + 16 * np.exp(-((u - u0 + .04) / .06) ** 2)); m2 = edge_cut(m, top, q, (4, 10), 5); m2[sw] = m[sw]; rim(a, m2, m, D, Lt, 4)
    glow(a, m2, ((92, 60, 1.3, 40), (190, 80, 1.7, 44), (210, 150, 1.4, 34), (72, 130, 1.0, 30), (170, 176, 2.6, 26))); v = a.astype(float); n_ = fbm(31, 26, 26, w=w, h=h); dim = sw & (n_ > .12); v[sw] = v[sw] * .72; v[dim] = v[dim] * .45 + np.array(Deep) * .5; a = v.astype(np.uint8)
    for t in np.linspace(0, 6.28, 7)[:-1]: crack(a, sw & m2, q, cx + 8 * np.cos(t), cy + 12 * np.sin(t), t, 22, (255, 214, 255), (190, 90, 220), 1, 1)
    out.append((a, m2)); q = np.random.default_rng(17); a, m = a.copy(), m2.copy(); v = a.astype(float); v[sw] = np.array(Deep) + 10 * np.clip(n_[sw], 0, 1)[:, None]; a = v.astype(np.uint8); b_ = cy + ry
    top = lambda u: b_ - 6 - sy * (60 * np.exp(-((u - u0 + .19) / .045) ** 2) + 74 * np.exp(-((u - u0 - .23) / .07) ** 2) + 24 * np.exp(-((u - u0 - .36) / .06) ** 2)); m3 = edge_cut(m, top, q, (4, 9), 6); rim(a, m3, m, D, Lt, 4); glow(a, m3, ((100, 150, 1.0, 20), (186, 130, 1.6, 26)))
    RK = [R[0], R[1], R[2], (10, 7, 18)]; GE = [(236, 150, 255), (172, 74, 224), (104, 38, 158), (22, 8, 40)]; g = np.nonzero(m0[:, int(cx)])[0].max()
    pile(a, m3, q, [(cx + (x - 133) * 1.06 * rx / 42 + q.uniform(-3, 3), min(h - 3, g - 24 + (y - 196) * 1.0) + q.uniform(-2, 2), s) for x, y, s in ((78, 196, 14), (94, 206, 17), (112, 198, 13), (126, 210, 19), (146, 200, 14), (160, 212, 17), (178, 202, 13), (192, 211, 16), (206, 204, 11), (104, 214, 9), (140, 217, 9), (172, 219, 9), (88, 212, 8))], RK, GE); out.append((a, m3)); return out, at
def sink(im, tint, k0):
    """가운데는 환하게, 네 귀퉁이로 갈수록 그 땅의 색으로 가라앉음(규칙적인 점묘로 끊어 번지지 않게). 5스테이지의 deep과 같은 셈"""
    from vista import BAY
    x = np.array(im.resize((960, 540), 0)).astype(np.float32) / 255; d = np.hypot((X - 480) / 600, (Y - 292) / np.where(Y < 292, 400, 300)) + .05 * fbm(93, 60, 24); b = np.tile(BAY, (H // 4 + 1, W // 4 + 1))[:H, :W]; k = np.floor(cl(sm(d, .60, 1.22)) * 9 + b + .5) / 9 * k0
    g = np.floor(cl(np.exp(-((X - 480) / 250) ** 2 - ((Y - 318) / 78) ** 2)) * 6 + b + .5) / 6 * .08; x = x * (1 + g[..., None]); x = x * (1 - k[..., None]) + x * np.array(tint, np.float32) * k[..., None]; return Image.fromarray((np.clip(x, 0, 1) * 255 + .5).astype(np.uint8))
def meta(): t = open(os.path.join(ROOT, 'src/scenes/siegeMeta.js')).read(); return json.loads(t[t.index('{'):t.rindex('}') + 1])
def pack2(nm, floor=True):
    art = nm.replace('-', '_'); K = SPEC[nm]; os.makedirs(OUT + '/m', exist_ok=True)
    if floor: f = sink(Image.open(f'/tmp/bg/{art}@open-bare.png').convert('RGB'), *K['deep']); f.resize((1920, 1080), 0).save(f'{OUT}/bg-{nm}.webp', lossless=True, method=6, quality=100); f.save(f'{OUT}/m/bg-{nm}.webp', lossless=True, method=6, quality=100)
    me, it = {}, []
    for k, (L, at) in (('u', castle2(art, K['door'])), ('e', portal2(art))): me[k] = dict(at=at, f=[]); it += [(k, a, m) for a, m in L]
    x = 0; H_ = max(m.shape[0] for _, _, m in it); o = np.zeros((H_, sum(m.shape[1] + 2 for _, _, m in it), 4), np.uint8)
    for k, a, m in it: h, w = m.shape; o[:h, x:x + w, :3] = np.where(m[..., None], a, 0); o[:h, x:x + w, 3] = m * 255; me[k]['f'].append([x, 0, w, h]); x += w + 2
    Image.fromarray(o).save(f'{OUT}/gates-{nm}.webp', lossless=True, method=6, quality=100); print(nm, o.shape, os.path.getsize(f'{OUT}/gates-{nm}.webp') // 1024, 'KB', os.path.getsize(f'{OUT}/bg-{nm}.webp') // 1024 if floor else '', 'KB'); return me, o
def cover(nm):
    """이야기 장면과 스테이지 고르기에 쓰는 온전한 한 장(문까지 그려진 넓은 전장). public/assets/bg/bg-*.webp · thumb-*.jpg와 폰용 반쪽"""
    f = Image.open(f'/tmp/bg/{nm.replace("-", "_")}@open.png').convert('RGB'); f = sink(f, *SPEC[nm]['deep']) if nm in SPEC else f.resize((960, 540), 0); im = f.resize((1920, 1080), 0); B, M = (os.path.join(ROOT, 'public/assets', d) for d in ('bg', 'm/bg')); th = im.crop((120, 40, 1800, 820)).resize((560, 260), Image.LANCZOS)
    im.save(f'{B}/bg-{nm}.webp', lossless=True, method=6, quality=100); f.save(f'{M}/bg-{nm}.webp', lossless=True, method=6, quality=100); th.save(f'{B}/thumb-{nm}.jpg', quality=88); th.resize((280, 130), Image.LANCZOS).save(f'{M}/thumb-{nm}.jpg', quality=88); print('cover', nm, os.path.getsize(f'{B}/bg-{nm}.webp') // 1024, 'KB')
if __name__ == '__main__' and '--cover' in sys.argv:
    for nm in [a for a in sys.argv[1:] if a[0] != '-'] or [*SPEC, 'stage-5']: cover(nm)
elif __name__ == '__main__':
    bare = '--gates' in sys.argv; M = meta(); S_ = []
    for nm in [a for a in sys.argv[1:] if a[0] != '-'] or SPEC: M[nm], o = pack2(nm, not bare); S_.append(o)
    K = ['forest-1', 'forest-2', 'forest-3'] + [f'stage-{i}' for i in range(4, 14)]; M = {k: M[k] for k in K if k in M}
    open(os.path.join(ROOT, 'src/scenes/siegeMeta.js'), 'w').write('// tools/scenery/siege_gates.py · hanta_gates.py가 씀: 성문(u)·차원문(e)의 놓일 자리 at(그림 칸)과 네 단계 칸 f = 멀쩡 · 금 · 반쯤 헐림 · 폐허\nexport default ' + json.dumps(M, ensure_ascii=False) + ';\n')
    w = max(o.shape[1] for o in S_); h = sum(o.shape[0] + 6 for o in S_); im = Image.new('RGB', (w, h), (88, 96, 90)); y = 0
    for o in S_: a = Image.fromarray(o); im.paste(a, (0, y), a); y += o.shape[0] + 6
    im.save('/tmp/bg/gates.png'); print(im.size)
