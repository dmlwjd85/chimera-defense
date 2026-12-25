"""덤불멧돼지 이펙트: 잎이 묻어나는 엄니 참격, 가지 휩쓸기, 덤불 충격, 움켜쥐는 가시덩굴"""
from fxkit import *
G_ = ['#1c3a16', '#3f7a24', '#7fb53a', '#cfe884', '#fbffe0']; A_ = ['#5a2410', '#b5521a', '#ee9a3a', '#ffe08a', '#fffbe0']; B_ = ['#2a1a12', '#54341e', '#87582e', '#c08a52']
def leafy(fr, seed=2, count=22, spread=.5):
    """참격 뒤로 낙엽이 흩날림"""
    g = np.random.default_rng(seed); w, h = fr[0].w, fr[0].h; L = [(g.uniform(.15, .95), g.uniform(.1, .9), g.uniform(-1, 1), g.uniform(-1, .3), g.uniform(3, 5.6), g.uniform(0, 6.3), g.integers(0, 5)) for _ in range(count)]; C = (('#3f7a24', '#9ed052'), ('#b5521a', '#ffb04a'), ('#27501f', '#79b13c'), ('#8a3518', '#ee9a3a'), ('#c8601e', '#ffd27a')); n = len(fr)
    for i, f in enumerate(fr):
        t = (i + .4) / n
        for x0, y0_, vx, vy, r, a0, c in L:
            x, y = w * x0 + vx * w * spread * t, h * y0_ + vy * h * .4 * t + 26 * t * t; r_ = r * (1 - cl((t - .6) / .4)); a = a0 + i * .8
            if r_ < .8 or i == 0: continue
            X, Y = (f.x - x) * np.cos(a) + (f.y - y) * np.sin(a), -(f.x - x) * np.sin(a) + (f.y - y) * np.cos(a); q = np.abs(X) / (r_ * 1.5) + np.abs(Y) / (r_ * .72); e = (q < 1.45) & (f.a[..., 3] == 0); f.put(e, INK); f.put(q < 1, C[c][0]); f.put((q < 1) & (Y < 0), C[c][1])
    return fr
def bramble(w=160, h=150, n=13, seed=8, count=9):
    """땅에서 솟아 안으로 휘감는 가시덩굴: 자라서 조이고, 잎을 떨구며 시듦"""
    g = np.random.default_rng(seed); cx, gy = w / 2, h - 16; V = []; grow = [.18, .46, .78, 1, 1, 1, 1, 1, 1, .94, .78, .5, .22]; hug = [0, .1, .35, .8, 1.12, 1, 1.05, 1, 1.05, 1, 1, 1, 1]
    for k in range(count): s = -1 if k % 2 else 1; V.append((s * (14 + 6.4 * k + g.uniform(-3, 3)), s, g.uniform(.72, 1.05), g.uniform(5.4, 8.2), g.uniform(0, 6.3), 1 if k < 4 else 0))
    fr = []
    for i in range(n):
        f = Cv(w, h); G, S = grow[i], hug[i]; m = (((f.x - cx) / (w * .44 * min(1, G + .25))) ** 2 + ((f.y - gy) / 8) ** 2) < 1; f.put(m, B_[0])
        for x0, s, L, wd, ph, front in sorted(V, key=lambda q: q[5]):
            P = []; H_ = (h - 34) * L * G
            for u in np.linspace(0, 1, 15): x = cx + x0 * (1 - .55 * S * u) + s * 24 * np.sin(np.pi * u) * (1.15 - .45 * S) - s * 34 * S * max(0, u - .55) ** 1.1 * 2 + 2.4 * np.sin(u * 7 + ph + i * .5); P.append((x, gy + (3 if front else -3) - H_ * u * (1 - .10 * S * u)))
            for t, c in ((2.4, INK), (0, B_[1]), (-2.4, B_[2]), (-4.6, B_[3])):
                for a, b, u in zip(P, P[1:], np.linspace(0, 1, 14)):
                    r = wd * (1 - .72 * u) + t; o = 0 if t >= 0 else -(wd * .16)
                    if r > .5: f.put(f.line((a[0] + o, a[1]), (b[0] + o, b[1]), r, r * .96)[0], c)
            for j in range(2, 13, 2):      # 가시와 잎
                a, b = P[j], P[j + 1]; d = np.subtract(b, a); d = d / (np.hypot(*d) + 1e-6); nr = np.array((-d[1], d[0])) * (1 if (j // 2) % 2 else -1); r = wd * (1 - .72 * j / 14) / 2; p = np.array(a) + nr * r * .6; q = f.poly([tuple(p - d * 2.4), tuple(p + d * 2.4), tuple(p + nr * 8.2 + d * 3)]); f.put(q, '#f1dfb4' if front else '#c9a878')
                if j % 4 == 0 and i < 11:
                    C = (G_ if (j + int(ph)) % 3 else A_); c0 = np.array(a) - nr * (r + 1); tip = c0 - nr * 11 + d * 7; q = f.poly([tuple(c0), tuple(c0 * .5 + tip * .5 + d * 4.6), tuple(tip), tuple(c0 * .5 + tip * .5 - d * 4.6)]); f.put(q, C[1]); q2 = f.poly([tuple(c0), tuple(c0 * .5 + tip * .5 + d * 4.6), tuple(tip)]); f.put(q2, C[2])
        for k in range(15): a = np.pi * k / 14; x, y = cx + w * .43 * min(1, G + .25) * np.cos(a), gy + 1 + 7 * np.sin(a); r = 4 + 2.2 * np.sin(k * 2.4 + 1); q = (np.abs(f.x - x) * .8 + np.abs(f.y - y)) < r; f.put(q, B_[1]); f.put(q & (f.y < y - .4), B_[2])
        fr.append(f.ink())
    return leafy(fr, 5, 16, .3)
if __name__ == '__main__':
    im = save('miniboss', dict(gore=leafy(crescent(180, 190, 60, 96, 100, 84, UPCUT, 24, G_, clods=8, clod=('#5a3a20', '#a9764a'))), rip=leafy(rake(180, 150, A_, 3, .19, 9), 4), sweep=leafy(crescent(250, 226, 96, 112, 132, 100, SIDE, 26, A_), 6, 30), quake=shock(G_, 230, 106, 13, S=('#3a2416', '#6e4a28', '#a9764a'), crack=G_[2], tall=24), bramble=bramble(), hit=burst(G_, 100, 6, 12), puff=leafy([f for f in puff(['#6a4a2c', '#a07a4c', '#d8b884'], ink='#3a2416', rise=38)], 9, 14)),
         dict(gore=42, rip=42, sweep=44, quake=52, bramble=70, hit=40, puff=58)).convert('RGBA')
    b = Image.new('RGBA', im.size, (120, 150, 112, 255)); b.paste(im, (0, 0), im); b.convert('RGB').save('/tmp/bs/fx.png'); print(b.size)
