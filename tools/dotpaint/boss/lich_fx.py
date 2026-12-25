from fxkit import *
G_ = ['#0f3a1c', '#1f8a2c', '#5fd634', '#baf85a', '#f8ffd8']; dsc = lambda f, x, y, r, ry=None: ((f.x - x) / r) ** 2 + ((f.y - y) / (ry or r)) ** 2 < 1
RVN = ('#0f0e18', '#26253a', '#4a4a66')
def crow(n=4, w=62, h=44):
    """날갯짓하는 까마귀(오른쪽을 봄)"""
    fr = []
    for i in range(n):
        f = Cv(w, h); a = [-.95, -.2, .7, .1][i % 4]; cx, cy = 30, 24 + [1.5, 0, -1.5, 0][i % 4]
        def wing(sx, k, c, c2):
            L = 25 * k; P = [(cx + sx - 6, cy)]; tip = np.array([cx + sx - 12 * k, cy + np.sin(a) * L]); P += [tuple(tip + v) for v in ((-6, 2), (-1, 0), (3, -1))]; Q = [(cx + sx + 7, cy - 1)]; N = 5; base = np.array([cx + sx - 7, cy + 1.]); ed = [tuple(tip * (1 - t) + base * t + np.array([-5 - 3 * np.sin(np.pi * t), (2.5 if j % 2 else -1.2)])) for j, t in enumerate(np.linspace(0, 1, 2 * N))]
            f.put(f.poly([*ed, *Q, tuple(tip + np.array([4, -1]))]), c); f.put(f.line((cx + sx + 5, cy - .5), tuple(tip + np.array([3, 0])), 3.4, 1.4)[0], c2)
        wing(2, .8, RVN[0], RVN[1]); f.put(f.poly([(cx - 12, cy + 1), (cx - 27, cy - 1), (cx - 25, cy + 3), (cx - 28, cy + 6), (cx - 12, cy + 5)]), RVN[0]); f.put(dsc(f, cx, cy + 2, 13, 5.4), RVN[0]); f.put(dsc(f, cx + 2, cy, 9, 2.4), RVN[1]); f.put(dsc(f, cx + 13, cy - 1, 5.4, 4.8), RVN[0]); f.put(dsc(f, cx + 13, cy - 3, 3.6, 1.6), RVN[1]); f.put(f.poly([(cx + 17, cy - 3.4), (cx + 26, cy + .6), (cx + 17, cy + 1.8)]), '#7b7b84'); f.put(dsc(f, cx + 14.6, cy - 1.6, 1.4), G_[3]); wing(0, 1, RVN[1], RVN[2]); fr.append(f.ink('#0a0910'))
    return fr
def quill(w=56, h=20, n=3):
    """저주가 깃든 검은 깃(오른쪽으로 날아감)"""
    fr = []
    for i in range(n):
        f = Cv(w, h); c = h / 2; u = (f.x - 6) / (w - 14); bw = 6.4 * np.sin(np.pi * cl(u) ** .8) ** .7; nt = (np.sin(f.x * .9 + np.abs(f.y - c) * 1.3 + 1) > .93) & (np.abs(f.y - c) > 2.2)
        gl_ = (u > -.05) & (u < 1.05) & (np.abs(f.y - c) < bw + 2 + np.sin(f.x * .7 - i * 2.1)); f.put(gl_, G_[1]); f.put((u > 0) & (u < 1) & (np.abs(f.y - c) < bw) & ~nt, RVN[0]); f.put((u > .05) & (u < .95) & (f.y < c) & (f.y > c - bw * .7) & ~nt, RVN[1]); f.put((np.abs(f.y - c) < .8) & (f.x > 2) & (f.x < w - 3), '#8a8aa0'); fr.append(f.ink(G_[2]))
    return fr
def skull(w=112, h=124, n=11):
    """사령의 해골: 초록 불에 싸여 떠올라 입을 쩍 벌렸다가 딱 다묾"""
    fr = []; N = noise(h * 2, w, 7); S_ = [.35, .8, 1.06, 1, 1.02, 1, 1, 1, 1.05, 1.1, 1.14]; J = [0, .3, 1, 1.15, 1.1, 0, 0, .12, .1, .1, .1]; LF = [.7, 1, 1, 1, 1, 1, 1, .85, .6, .34, .14]
    for i in range(n):
        f = Cv(w, h); s = S_[i]; cx, cy = w / 2, h * .46; X, Y = (f.x - cx) / s, (f.y - cy) / s; life = LF[i]; fy = np.clip((f.y * ZF).astype(int) + i * 9 * ZF, 0, 10 ** 6) % (2 * h * ZF); q = N[fy, np.clip((f.x * ZF).astype(int), 0, w * ZF - 1)]
        au = np.hypot(X / 1.0, (Y + 6 + 10 * (q - .5) * 2) / 1.12); up_ = np.where(Y < 0, 1 + .28 * q, 1); a0 = au / up_
        for r, c in ((47, G_[1]), (42, G_[2])): f.put((a0 < r) & (q > (1 - life) * 1.05), c)
        jw = J[i] * 15; ok = q > (1 - life) * 1.1
        jaw = (np.abs(X) < 19 - .28 * np.maximum(0, Y - 24 - jw)) & (Y > 19 + jw) & (Y < 37 + jw - .012 * X * X); f.put(jaw & ok, '#b9ca90'); f.put(jaw & ok & (X < 6) & (Y < 30 + jw), '#d8e3b4'); f.put(jaw & ok & (Y > 31 + jw), '#97aa70'); f.put(jaw & ok & (Y > 34 + jw), '#6f8250')
        if jw > 2: f.put((np.abs(X) < 17) & (Y > 14) & (Y < 21 + jw), '#0c1c10'); f.put((np.abs(X) < 9) & (Y > 12 + jw) & (Y < 21 + jw), G_[1])
        cr = ((X / 33) ** 2 + ((Y + 8) / 28) ** 2 < 1) | ((np.abs(X) < 21 - .12 * np.maximum(0, Y - 6)) & (Y > 4) & (Y < 21)); lt = -.55 * X / 33 - .75 * (Y + 8) / 28 + .22 * (q - .5) - .5 * np.maximum(0, np.abs(X) / 24 - .62) * (Y > 2)
        for th_, c in ((-9, '#6f8250'), (-.62, '#97aa70'), (-.25, '#b9ca90'), (.12, '#d8e3b4'), (.52, '#f6fbe0')): f.put(cr & ok & (lt > th_), c)
        for P in (((9, -34), (12, -26), (8, -20), (13, -13)), ((12, -26), (18, -22)), ((-20, -26), (-17, -20), (-21, -15))):
            for (x0, y0), (x1, y1) in zip(P, P[1:]): f.put(f.line((cx + x0 * s, cy + y0 * s), (cx + x1 * s, cy + y1 * s), 1.5, 1)[0] & cr & ok, '#56683c')
        for sx in (-1, 1): e = (((X - sx * 13) / 10.4) ** 2 + ((Y + 1.5) / 9.6) ** 2 < 1) & (Y > -13 + (24 - sx * X) * .46); f.put(e & ok, '#0c1c10'); f.put((np.hypot(X - sx * 13, Y - 1.2) < 4.2) & ok, G_[2]); f.put((np.hypot(X - sx * 13, Y - 1.2) < 2.2) & ok, G_[4])
        f.put((np.abs(X) < 3.6 - .5 * (9 - Y)) & (Y > 3) & (Y < 10) & ok, '#0c1c10')
        for k in range(-4, 5):
            t = np.abs(X - k * 4.2) < .55; f.put(t & (Y > 14) & (Y < 21) & cr & ok, '#56683c'); f.put(t & jaw & (Y < 26 + jw) & ok, '#56683c')
        fr.append(f.ink('#0a2412'))
    return fr
if __name__ == '__main__':
    im = save('boss_lich', dict(flog=crescent(190, 186, 48, 94, 114, 80, DOWNCUT, 22, G_, clods=12, clod=(G_[1], G_[3])), pierce=pierce(G_), quill=quill(), crow=crow(), gust=gust(['#1b3a34', '#4f8f76', '#a8d8b8', '#f2fff0']), ring=shock(G_, 240, 110, 0, crack=G_[1]), flame=pillar(G_, 88, 124, 11, 'flame'), skull=skull(), claw=rake(130, 136, G_, 3, .17, 8), hit=burst(G_), smoke=puff(['#143524', '#245a38', '#4f9a56'], ink='#0c1c14', rise=46)),
         dict(flog=42, pierce=42, quill=60, crow=70, gust=46, ring=52, flame=66, skull=74, claw=42, hit=40, smoke=58)).convert('RGBA')
    b = Image.new('RGBA', im.size, (120, 150, 112, 255)); b.paste(im, (0, 0), im); b.convert('RGB').save('/tmp/bs/fx.png')
