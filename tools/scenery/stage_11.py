"""11 땅속 길: 푸른 수정이 박힌 폐광. 나무 버팀목 사이로 굴이 이어지고, 굴에서 나온 선로가 뒤쪽을 돌아 나감. 흙길 셋"""
from scene import *
s = Scene('stage-11', 178, 111); L, q = s.L, s.q
WL = fine(['#0a0c14', '#141722', '#212430', '#33323a', '#4a4240', '#665648', '#8a7254', '#b09268'], 2); WD = ['#1c100e', '#38201a', '#5a3424', '#7e4c30', '#a66c42', '#cc9460']; CR = ['#0e2f5e', '#1a5aa4', '#2f8ade', '#5cc0f6', '#a8ecff', '#ffffff']; LAMPS = [(278, 100), (690, 104), (392, 126), (594, 126), (120, 80), (858, 84)]
lamp = sum(np.exp(-(np.hypot(X - x, (Y - y) * 1.1) / r) ** 2) for (x, y), r in zip(LAMPS, (74, 74, 46, 46, 70, 70))); blu = np.zeros((H, W), np.float32)
CS = [(226, 96, .95), (170, 150, .7), (330, 60, .6), (740, 90, .95), (810, 146, .7), (640, 56, .6), (60, 60, .8), (900, 50, .9), (452, 30, .5), (540, 26, .5)]
for x, y, k in CS: blu = np.maximum(blu, np.exp(-(np.hypot(X - x, Y - y + 10) / (44 * k)) ** 2))
# ---- 굴 벽: 겹쳐 쌓인 바위
n1, n2 = fbm(2, 90), fbm(3, 26); i, ed, dx, dy = scells(4, 46, 34, warp=(7 * n2, 6 * fbm(5, 26))); i2, e2, dx2, dy2 = scells(6, 17, 13, warp=(3 * n2, 3 * fbm(7, 12)))
v = .24 + .16 * (hsh(i, 1) - .5) - .34 * dy - .20 * dx + .10 * n2 + .08 * (hsh(i2, 3) - .5) - .10 * dy2 + .34 * lamp - .12 * sm(60 - Y, 0, 60); v -= .20 * (ed < 1.8) + .07 * (e2 < .8); up = Y < s.far + 24; L.put(up, pick(v, WL)); bw = up & (blu > .10 + .12 * hsh(i2, 9)); L.put(bw, pick(v * .8 + .42 * blu, fine(['#0a1020', '#122444', '#1c3f72', '#2f669e', '#5a9cc8', '#a4daf0'], 2)))
# ---- 가운데 굴: 안으로 갈수록 작아지는 버팀목
TX, TY = 486, 176; e = np.hypot((X - TX) / 138, (Y - TY) / 128) + .05 * n2 + .03 * fbm(8, 8); hole = (e < 1) & up; L.put(hole, pick(.30 - .30 * (1 - e) + .10 * n2 - .2 * dy * .5 + .10 * (hsh(i2, 3) - .5) - .10 * (e2 < .8) + .22 * lamp, WL)); d2 = np.hypot((X - TX - 8) / 74, (Y - TY + 4) / 72) + .06 * n2; L.put((d2 < 1) & up, pick(.13 - .12 * (1 - d2) + .05 * n2, WL)); L.put((d2 < .62) & up, '#070910'); L.put(outline(~hole) & hole, '#07080e')
def frame(cx, by, w, h, t, R):
    """버팀목 한 틀: 기둥 둘·도리·빗대"""
    o = Layer(); [limb(o, [(cx + a * w, by), (cx + a * w * .985, by - h)], t, t * .94, R, 3 + a) for a in (-1, 1)]; [limb(o, [(cx + a * w, by - h * .66), (cx + a * w * .62, by - h * .97)], t * .62, t * .6, R, 6 + a) for a in (-1, 1)]; limb(o, [(cx - w * 1.10, by - h), (cx, by - h - t * .16), (cx + w * 1.10, by - h)], t * 1.12, t * 1.12, R, 9); L.over(o, '#0a0708')
    for a in (-1, 1): x, y = cx + a * w * .985, by - h; m = np.hypot(X + .5 - x, Y + .5 - y) < t * .22; L.put(m, '#7a7480'); L.put(m & (X + Y < x + y), '#b4b0ba')
DK = lambda k: [mix(c, '#0a0c14', k) for c in WD]; frame(TX + 8, 158, 40, 48, 5, DK(.62)); frame(TX + 5, 166, 62, 74, 8, DK(.42)); s.glow(470, 134, 24, '#ffb040', .5, 4); L.put(np.hypot(X - 470, Y - 134) < 2.2, '#ffe9a0')
for x, y, k, sd in ((456, 160, .42, 1), (528, 158, .40, 2), (512, 150, .28, 3)): crystal(L, x, y, k, CR, sd, 5); s.glow(x, y - 10 * k, 20, '#3a9aff', .4, 4)
frame(TX, 180, 132, 142, 15, WD)
for x, w_, h, sd in ((206, 24, 62, 1), (290, 18, 44, 2), (390, 13, 30, 3), (430, 9, 22, 4), (556, 12, 28, 5), (606, 9, 20, 6), (660, 20, 50, 7), (760, 26, 66, 8), (120, 28, 58, 9), (850, 24, 54, 10), (36, 20, 40, 11), (930, 30, 70, 12), (330, 9, 24, 13), (700, 10, 28, 14)): s.over(lambda o: fang(o, x, -4, w_, h, WL[1:-2], sd), '#07080e')
for x, h0, sd in ((160, 172, 3), (806, 172, 5)): s.over(lambda o: (limb(o, [(x, 186), (x, -6)], 18, 17, WD, sd), limb(o, [(x + (34 if x < 480 else -34), 24), (x, 70)], 11, 10, WD, sd + 2)), '#0a0708')
s.over(lambda o: limb(o, [(-10, 22), (100, 30), (250, 24)], 15, 14, WD, 21), '#0a0708'); s.over(lambda o: limb(o, [(720, 24), (860, 30), (970, 20)], 15, 14, WD, 23), '#0a0708')
for x, y, k in CS: crystal(L, x, y, k, CR, int(x), 5, 1.2); s.glow(x, y - 16 * k, 46 * k, '#2f8aff', .42, 5)
# ---- 바닥
GR = fine(['#14121a', '#211d24', '#322a2c', '#483a34', '#62503e', '#806a4e', '#a08862'], 2); PT = fine(['#3a2e28', '#544236', '#725a46', '#927658', '#b2946e', '#d0b48a'], 2); RK = fine(['#12141c', '#20232e', '#343640', '#4e4c4e', '#6e665c', '#948872', '#baa98a'], 2)
for a in ((60, 212, 190, 46, .20), (905, 212, 210, 56, .22), (0, 470, 200, 120, .26), (960, 480, 210, 130, .26)): s.dark(*a)
s.base = v = .40 + .30 * s.pool ** .8 + .13 * s.n1 + .12 * s.n2 + .08 * s.n3 + .05 * s.n4 - s.shade - .16 * sm(Y, 446, 540); L.put(s.gm, pick(v, GR)); i, ed, dx, dy = s.G.cells(3, 15, 9, warp=(4 * s.n3, 3 * s.n4)); peb = s.gm & (hsh(i, 2) > .80 - .30 * s.edge) & (np.hypot(dx, dy) < .26 + .18 * hsh(i, 5)); L.put(s.gm & np.roll(peb, 1, 0) & ~peb, '#14121a')
s.trails((28, 15, 16)); peb &= ~s.pm; L.put(peb, pick(.40 + .22 * s.pool - .45 * dx - .75 * dy + .22 * (hsh(i, 8) - .5) - s.shade, RK)); s.dirt(PT, .50, GR); s.grit(1400, s.gm & ~s.pm & ~peb, GR, v, .16, .20); s.grit(700, s.inside, PT, s.pv, .16, .24, 14)
# ---- 선로: 굴에서 나와 뒤쪽을 돌아 오른쪽으로
RL = [(TX + 10, 164), (504, 178), (530, 194), (584, 206), (670, 214), (780, 222), (880, 230), (970, 236)]; C = curve(RL, 16); d = np.gradient(C, axis=0); d /= np.hypot(*d.T)[:, None] + 1e-6; nr = np.stack([-d[:, 1], d[:, 0]], 1); sc = np.interp(C[:, 1], [160, 178, 240], [.32, .62, .98]); wd = 12 * sc * (np.abs(d[:, 0]) * .62 + np.abs(d[:, 1]) * 1.1); ln = np.r_[0, np.cumsum(np.hypot(*np.diff(C, axis=0).T))]; bed = np.zeros((H, W), bool)
for (x, y), w_ in zip(C, wd): bed |= np.hypot(X - x, (Y - y) * 1.5) < w_ * 1.9
L.put(bed & (s.gm | (d2 < .8)), pick(.26 + .16 * n2 + .10 * s.n4, GR)); u = 0.
while u < ln[-1]: x, y, a, b, k = [np.interp(u, ln, z) for z in (C[:, 0], C[:, 1], nr[:, 0], nr[:, 1], sc)]; w_ = np.interp(u, ln, wd); limb(L, [(x - a * w_ * 1.45, y - b * w_ * 1.45), (x, y), (x + a * w_ * 1.45, y + b * w_ * 1.45)], 5.4 * k, 5.4 * k, WD, int(u)); u += 11 * k + 1
for sg in (-1, 1):
    for c, dy_, w_ in (('#15131a', 1.6, 3.4), ('#6a6670', 0, 2.6), ('#c8c4d0', -.7, 1.1)): P_ = C + nr * (wd * sg)[:, None] + [0, dy_]; [cv2.line(L.a, tuple(int(round(p * 16)) for p in a), tuple(int(round(p * 16)) for p in b), tuple(int(p) for p in hx(c)), max(1, int(round(w_ * k))), cv2.LINE_8, 4) for a, b, k in zip(P_, P_[1:], sc)]
s.block |= dil(bed, 3)
# ---- 물건들
s.gates(350, 368)
for a in ((254, 222, 40, 30, 1), (284, 230, 22, 15, 2), (226, 214, 30, 24, 3), (352, 204, 28, 18, 4), (378, 210, 15, 10, 5), (586, 198, 24, 16, 6), (712, 212, 24, 14, 7), (776, 250, 26, 16, 8), (352, 288, 13, 8, 9), (640, 292, 14, 8, 10), (118, 396, 28, 18, 11), (214, 412, 28, 17, 12), (742, 386, 14, 8, 13), (812, 430, 34, 22, 14), (842, 436, 18, 11, 15), (520, 392, 12, 7, 16), (20, 470, 76, 60, 18), (76, 480, 40, 28, 19), (112, 492, 24, 15, 22), (942, 470, 74, 58, 20), (886, 482, 40, 28, 21), (850, 492, 22, 14, 23)): s.rock(*a[:4], RK, a[4], '#0a0a10', None, GR)
for x, y, k, sd in ((240, 236, .66, 1), (318, 206, .5, 2), (760, 214, .6, 3), (156, 408, .85, 4), (238, 464, .95, 5), (774, 460, .95, 6), (904, 420, .9, 7), (52, 420, .95, 8), (616, 196, .42, 9), (690, 300, .4, 10), (404, 374, .42, 11)): s.add(y, lambda x=x, y=y, k=k, sd=sd: (crystal(L, x, y, k, CR, sd, 5), s.glow(x, y - 14 * k, 30 * k, '#2f8aff', .36, 4)))
def fence(o, x0, x1, y, k):
    for x in np.linspace(x0, x1, int((x1 - x0) / (26 * k)) + 1): limb(o, [(x, y + 1), (x + .5, y - 19 * k)], 5.4 * k, 5 * k, WD, int(x))
    for h in (6, 14): limb(o, [(x0 - 5, y - h * k), ((x0 + x1) / 2, y - (h - .8) * k), (x1 + 5, y - h * k)], 4 * k, 3.8 * k, WD, int(h + x0))
s.obj(200, lambda o: fence(o, 386, 440, 200, .72), '#0a0708'); s.obj(468, lambda o: fence(o, 290, 344, 468, 1.1), '#0a0708'); s.obj(464, lambda o: fence(o, 640, 696, 464, 1.1), '#0a0708')
def crate(o, x, y, k): o.poly([(x - 11 * k, y), (x - 11 * k, y - 18 * k), (x + 9 * k, y - 18 * k), (x + 9 * k, y)], pick(.50 + .16 * np.sin(Y * 1.4) + .2 * fbm(5, 30, 4), WD)); o.poly([(x + 9 * k, y), (x + 9 * k, y - 18 * k), (x + 14 * k, y - 21 * k), (x + 14 * k, y - 4 * k)], WD[1]); o.poly([(x - 11 * k, y - 18 * k), (x - 5 * k, y - 21 * k), (x + 14 * k, y - 21 * k), (x + 9 * k, y - 18 * k)], WD[4]); [limb(o, P_, 2.6 * k, 2.6 * k, WD[1:], 2) for P_ in ([(x - 10 * k, y - 1), (x + 8 * k, y - 17 * k)], [(x - 10 * k, y - 1.6 * k), (x + 8.4 * k, y - 1.6 * k)], [(x - 10 * k, y - 16.6 * k), (x + 8.4 * k, y - 16.6 * k)])]
s.obj(216, lambda o: crate(o, 290, 214, .85), '#0a0708'); s.obj(452, lambda o: crate(o, 868, 452, 1.3), '#0a0708'); s.obj(456, lambda o: crate(o, 180, 456, 1.2), '#0a0708'); s.draw()
def lantern(x, y, k):
    s.glow(x, y, 48 * k, '#ff9a3a', .42, 5); o = Layer(); o.poly([(x - .8, y - 15 * k), (x + .8, y - 15 * k), (x + .8, y - 6 * k), (x - .8, y - 6 * k)], '#4a4650'); o.poly([(x - 4.4 * k, y - 5 * k), (x, y - 8.6 * k), (x + 4.4 * k, y - 5 * k)], '#6a6470'); o.poly([(x - 3.6 * k, y - 5 * k), (x + 3.6 * k, y - 5 * k), (x + 3.6 * k, y + 5 * k), (x - 3.6 * k, y + 5 * k)], '#ffb84a'); o.poly([(x - 1.8 * k, y - 3 * k), (x + 1.8 * k, y - 3 * k), (x + 1.8 * k, y + 4 * k), (x - 1.8 * k, y + 4 * k)], '#fff2b0'); o.poly([(x - 4.6 * k, y + 5 * k), (x + 4.6 * k, y + 5 * k), (x + 4.6 * k, y + 7 * k), (x - 4.6 * k, y + 7 * k)], '#5a5460'); L.over(o, '#0e0a0c')
for x, y in LAMPS: lantern(x, y, 1.0 if y < 110 else .7)
if __name__ == '__main__': s.save()
