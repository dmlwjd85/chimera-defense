from fxkit import *; from terrain_fx import crystals, shards
L_ = ['#6a1a10', '#d8421a', '#ff8022', '#ffc446', '#fff6cf']; RK = ('#1a1216', '#3a2c30', '#5e4c4a', '#8f7866'); OB = ['#120e16', '#262030', '#463e54', '#7a708c', '#bdb2cc', '#fff0d8']; V_ = ['#2a0f38', '#5c2480', '#9a4fc4', '#e2a4ff', '#ffffff']
def tear(w=168, h=234, n=10, tilt=26, seed=3):
    """찢긴 공간: 들쭉날쭉한 틈이 확 벌어져 별빛 어린 어둠이 보이고, 가장자리는 용암처럼 달아 있다가 덜컥 닫히며 부스러기를 뱉음"""
    g = np.random.default_rng(seed); q = np.radians(tilt); N = noise(h, w, 14) * .6 + noise(h, w, 5) * .4; k_ = np.linspace(-1, 1, 23); JL, JR = [g.uniform(.45, 1.25, 23) for _ in range(2)]; ax = g.uniform(-7, 7, 23) * (1 - k_ ** 2); op = [.10, .62, 1.12, 1.0, .96, 1.0, .84, .44, .14, 0]; ST = [(g.uniform(-.8, .8), g.uniform(-.8, .8), g.uniform(.7, 1.7)) for _ in range(26)]; DB = [(g.uniform(-.85, .85), g.choice([-1, 1]), g.uniform(.4, 1.3), g.uniform(2.5, 6)) for _ in range(22)]; CK = [(u, s, g.uniform(20, 44), g.uniform(-.7, .7)) for u in (-.62, -.3, .02, .34, .64) for s in (-1, 1)]; fr = []
    for i in range(n):
        f = Cv(w, h); X, Y = f.x - w / 2, f.y - h / 2; u = (-X * np.sin(q) + Y * np.cos(q)) / (h * .47); v = X * np.cos(q) + Y * np.sin(q) - np.interp(u, k_, ax); W = 31 * op[i] * np.sqrt(cl(1 - u * u)) ** 1.3; wl, wr = W * np.interp(u, k_, JL), W * np.interp(u, k_, JR); d = np.where(v < 0, -v - wl, v - wr); on = np.abs(u) < 1; G = (.5 + .5 * cl(1 - u * u) ** .5) * min(1, op[i] * 1.6)
        if op[i]:
            for uu, s, L, sl in CK:      # 허공에 번지는 금
                y, x0 = uu * h * .47, s * float(np.interp(uu, k_, JR if s > 0 else JL)) * 31 * op[i]; P = lambda e, y_: (w / 2 + (e + np.interp(uu, k_, ax)) * np.cos(q) - y_ * np.sin(q), h / 2 + (e + np.interp(uu, k_, ax)) * np.sin(q) + y_ * np.cos(q)); L2 = L * min(1.15, op[i] + .25); a, b, c = P(x0, y), P(x0 + s * L2 * .55, y + sl * L2 * .3), P(x0 + s * L2, y + sl * L2)
                for wd, col in ((4.6, L_[1]), (2.2, L_[3])): f.put(f.line(a, b, wd, wd * .7)[0], col); f.put(f.line(b, c, wd * .7, .5)[0], col)
            for t, col in ((10 * G, L_[0]), (7.4 * G, L_[1]), (4.8 * G, L_[2]), (2.6 * G, L_[3]), (.9 * G, L_[4])): f.put(on & (d < t * (.72 + .56 * N)), col)
            vd = on & (d < -1.2); f.put(vd, '#0a0612'); e = np.minimum(-d, 14) / 14 + (N - .5) * .9; f.put(vd & (e < .46), V_[1]); f.put(vd & (e < .20), V_[2]); f.put(vd & (e > .46) & (e < .74), V_[0])
            for a, b, r in ST: x, y = (a * 30 * np.cos(q) - b * h * .47 * np.sin(q)) + w / 2, (a * 30 * np.sin(q) + b * h * .47 * np.cos(q)) + h / 2; m = (np.abs(f.x - x) + np.abs(f.y - y)) < r * (1 + .5 * ((i + int(a * 9)) % 2)); f.put(m & (d < -5), V_[3] if r < 1.3 else V_[4])
        if i >= 1:
            t = (i - 1) / (n - 2)
            for uu, s, sp, r in DB:
                e = s * (14 + 78 * sp * t ** .6); y0 = uu * h * .45; x, y = w / 2 + e * np.cos(q) - y0 * np.sin(q), h / 2 + e * np.sin(q) + y0 * np.cos(q) + 34 * t * t; r2 = r * (1 - t) ** .6
                if r2 > .8: m = (np.abs(f.x - x) + np.abs(f.y - y) * .8) < r2; f.put(m, RK[1]); f.put(m & (f.y < y - r2 * .15), RK[3]); f.put((np.abs(f.x - x) + np.abs(f.y - y)) < r2 * .3, L_[2])
        if i >= 8: m = on & (np.abs(v) < [3.4, 1.5][i - 8]); f.put(m, L_[3]); f.put(on & (np.abs(v) < [1.6, .5][i - 8]), L_[4])
        fr.append(f.ink('#1c0509'))
    return fr
def blacksun(s=176, n=15, seed=6):
    """검은 해: 빛을 빨아들이며 부풀다가(0~8) 하얗게 터져 고리로 번짐(9~)"""
    g = np.random.default_rng(seed); N = noise(s, s, 11) * .6 + noise(s, s, 4) * .4; fr = []; IN = [(g.uniform(0, 2 * np.pi), g.uniform(0, 1), g.uniform(1.4, 3.2)) for _ in range(34)]
    for i in range(n):
        f = Cv(s, s); X, Y = f.x - s / 2, f.y - s / 2; r = np.hypot(X, Y); a = np.arctan2(Y, X)
        if i < 9:
            t = i / 8; R0 = 8 + 25 * t ** .8 - (4 if i == 8 else 0); fl_ = R0 + (8 + 13 * t) * (.35 + 1.1 * (np.sin(a * 7 + i * .9) * .25 + np.sin(a * 11 - i * 1.3) * .2 + N * .8))
            for k, c in ((1, L_[0]), (.82, L_[1]), (.60, L_[2]), (.36, L_[3])): f.put(r < R0 + (fl_ - R0) * k, c)
            f.put(r < R0 + 2.2, L_[4]); f.put(r < R0, '#0a0612'); f.put((r < R0 - 2) & (X * .5 + Y * .8 > R0 * .45), V_[0]); f.put((r < R0 - 3) & (N > .60), V_[0])
            for b, p, w in IN: e = 1 - (p + t * 1.7) % 1; d = R0 + 6 + (s * .47 - R0) * e; x, y = s / 2 + np.cos(b) * d, s / 2 + np.sin(b) * d; f.put(f.line((x, y), (x + np.cos(b) * (6 + 12 * e), y + np.sin(b) * (6 + 12 * e)), w * (1.2 - e * .5), .6)[0], L_[3] if e < .5 else L_[2])
        else:
            t = (i - 8.4) / (n - 8.4); R1 = s * (.17 + .27 * t ** .6); th = 26 * (1 - t) ** 1.2 + 1.5; q = R1 + (N - .5) * 30 * (.4 + t); alive = N > t * 1.15 - .42
            for b, p, w in IN + [(b + .13, 1 - p, w * .7) for b, p, w in IN[:14]]:      # 바깥으로 뻗는 빛살: 밑이 굵고 끝이 뾰족
                d0, d1 = R1 * (.7 + .5 * t), min(s * .495, R1 * (1.15 + .75 * p) + 8); f.put(f.line((s / 2 + np.cos(b) * d0, s / 2 + np.sin(b) * d0), (s / 2 + np.cos(b) * d1, s / 2 + np.sin(b) * d1), w * 3.4 * (1 - t) ** .8, .3)[0], L_[2] if p < .5 else L_[3])
            if t < .62: hot = 1 - r / (R1 * 1.02) + (N - .5) * .55 - t * .75; [f.put((hot > h_) & (r < R1 * 1.1), c) for h_, c in ((-.10, L_[1]), (.04, L_[2]), (.18, L_[3]), (.36, L_[4]))]
            for k, c in ((1, L_[1]), (.70, L_[2]), (.40, L_[3]), (.16, L_[4])): f.put(alive & (np.abs(r - q) < th * k * .5), c)
        fr.append(f.ink('#1c0509'))
    return fr
if __name__ == '__main__':
    SUN = blacksun()
    im = save('destroyer', dict(rake=rake(210, 170, L_, 4, .15, 8), down=crescent(210, 214, 44, 108, 132, 98, DOWNCUT, 32, L_, clods=20, clod=(RK[0], RK[2])), crush=burst(L_, 124, 6, 16), spike=crystals(OB, 146, 164, 12, 8, ('#120c10', '#3a2c30', '#e8581a')), shard=shards(OB, 20), ram=pierce(L_, 240, 100), tear=tear(), sun=SUN[:9], flare=SUN[9:], boom=boom(L_, 160, 160, 10), quake=shock(L_, 270, 122, 19, S=(RK[0], RK[2], RK[3]), crack=L_[2], tall=36), fissure=fissure(L_), geyser=pillar(L_, 104, 156, 10, 'flame', count=5), hit=burst(L_, 110, 6, 14), dust=puff(['#241c20', '#4a3e3e', '#74645e'], ink='#120c10', rise=42)),
         dict(rake=42, down=42, crush=40, spike=54, shard=50, ram=40, tear=54, sun=60, flare=54, boom=46, quake=52, fissure=66, geyser=54, hit=40, dust=58)).convert('RGBA')
    b = Image.new('RGBA', im.size, (120, 150, 112, 255)); b.paste(im, (0, 0), im); b.convert('RGB').save('/tmp/bs/fx.png'); print(b.size)
