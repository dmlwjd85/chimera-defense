from fxkit import *
I_ = ['#16365f', '#3a7fc4', '#7cc4f2', '#c3ecff', '#ffffff']; W_ = ['#4a6f9e', '#9cc9ea', '#d3eefc', '#ffffff']
def chunk(s=64, n=4):
    """떨어지는 유빙 덩어리"""
    fr = []; g = np.random.default_rng(3); R = [g.uniform(.78, 1.05) for _ in range(9)]
    for i in range(n):
        f = Cv(s, s); a0 = i * np.pi / 2 / n; P = [(s / 2 + s * .42 * r * np.cos(a0 + k * 2 * np.pi / 9), s / 2 + s * .42 * r * np.sin(a0 + k * 2 * np.pi / 9)) for k, r in enumerate(R)]; c = (s / 2 - 5, s / 2 - 7)
        for k in range(9): p, q = P[k], P[(k + 1) % 9]; nx, ny = (p[0] + q[0]) / 2 - s / 2, (p[1] + q[1]) / 2 - s / 2; L = -(nx * .45 + ny * .9) / (s * .42); f.put(f.poly([p, q, c]), I_[int(cl(2 + L * 2.3, 0, 4))])
        for k in range(0, 9, 2): f.put(f.line(c, P[k], 1.2, 1)[0], I_[4 if k < 4 else 1])
        fr.append(f.ink(I_[0]))
    return fr
def spear(w=96, h=26, n=3):
    fr = []
    for i in range(n):
        f = Cv(w, h); c = h / 2; f.put(f.poly([(w - 4, c), (w - 34, c - 9), (22, c - 3.4), (4, c - 7), (12, c), (4, c + 7), (22, c + 3.4), (w - 34, c + 9)]), I_[2]); f.put(f.poly([(w - 4, c), (w - 34, c - 9), (22, c - 3.4), (4, c - 7), (12, c)]), I_[3]); f.put(f.line((14, c - .5), (w - 8, c - .5), 1.8, 1.4)[0], I_[4])
        for k in range(5): x = (k * 23 + i * 9) % (w - 30) + 6; f.put((np.abs(f.x - x) + np.abs(f.y - c - (7 if k % 2 else -7))) < 2, I_[3])
        fr.append(f.ink(I_[0]))
    return fr
if __name__ == '__main__':
    WH = [(210, 150, 1), (215, 90, 1), (190, 10, 1), (120, -70, 1), (50, -150, 1), (-20, -215, .9), (-90, -260, .6), (-150, -285, .3)]
    im = save('boss_frost', dict(smash=crescent(176, 190, 44, 96, 104, 82, DOWNCUT, 20, I_, clods=10, clod=(I_[1], I_[3])), claw=rake(150, 156, I_, 4, .15, 9), spear=spear(), pierce=pierce(I_), wheel=crescent(270, 112, 135, 56, 120, 42, WH, 13, I_, twin=(-.12, .12), clods=8, clod=(I_[1], I_[3])), quake=shock(I_, 236, 108, 17, I_[1:4], tall=32), gust=gust(W_), cone=cone(W_, 140, 150, 8, 4, 40, 3.4, 11), spike=pillar(I_[:4], 100, 136, 10, 'spike', core=I_[4]), block=pillar(I_[:4], 92, 104, 12, 'spike', core=I_[4], seed=5, count=6), chunk=chunk(), hit=burst(I_), snow=puff(['#8fb8dc', '#c9e4f6', '#ffffff'], ink='#4a6f9e', rise=46)),
         dict(smash=42, claw=40, spear=60, pierce=42, wheel=42, quake=50, gust=48, cone=54, spike=62, block=80, chunk=90, hit=40, snow=56)).convert('RGBA')
    b = Image.new('RGBA', im.size, (120, 150, 112, 255)); b.paste(im, (0, 0), im); b.convert('RGB').save('/tmp/bs/fx.png')
