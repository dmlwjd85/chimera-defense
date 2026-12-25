from fxkit import *
VI = ['#2b1d50', '#5d46a6', '#a883f0', '#e6d6ff', '#ffffff']; RD = ['#3c0f1c', '#8f2130', '#e0483e', '#ffc09a', '#fff2dc']; WD = ['#4a4a78', '#8f93c8', '#c9cdf2', '#ffffff']
BAT = [["..#.......#..", ".#P#.#.#.#P#.", "#PPP#p#p#PPP#", "#PpPPrPrPPpP#", "#P.#PPPPP#.P#", "#...#PpP#...#", ".....###....."], [".....#.#.....", "....#p#p#....", ".###PrPrP###.", "#PPPPPPPPPPP#", "#Pp##PpP##pP#", "#P#..###..#P#", ".#.........#."], [".....#.#.....", "....#p#p#....", "....PrPrP....", ".##PPPPPPP##.", "#PPP#PpP#PPP#", "#Pp#.###.#pP#", "#P#.......#P#"], [".....#.#.....", "....#p#p#....", ".###PrPrP###.", "#PPPPPPPPPPP#", "#Pp##PpP##pP#", "#P#..###..#P#", ".#.........#."]]
def eclipse(s=120, n=12):      # 핏빛 월식: 붉은 달을 검은 그림자가 먹어 들어가 테만 남아 빛남
    fr = []
    for i in range(n):
        f = Cv(s, s); t = i / (n - 1); c = s / 2; r = np.hypot(f.x - c, f.y - c); R = s * .255 * min(1, .4 + t * 2.4); a = np.arctan2(f.y - c, f.x - c); life = 1 - cl((t - .8) / .2)
        cor = R * (1.28 + .16 * np.sin(a * 7 + i * .9) + .08 * np.sin(a * 13 - i)) * (.8 + .5 * cl((t - .35) / .2)) * life; f.put((r < cor) & (r > R * .8), RD[1]); f.put((r < R + (cor - R) * .5) & (r > R * .8), RD[2])
        if life > .1: f.put(r < R * life, RD[3]); f.put((r < R * life) & (np.hypot(f.x - c + R * .3, f.y - c - R * .2) < R * .25), RD[2]); f.put((r < R * life) & (np.hypot(f.x - c - R * .25, f.y - c + R * .4) < R * .18), RD[2]); d = R * 2.1 * (1 - cl(t / .5)); m = (np.hypot(f.x - c - d, f.y - c + d * .3) < R * .93) & (r < R * life); f.put(m, '#1c0c18')
        fr.append(f.ink())
    return fr
def drain(w=90, h=120, n=9):      # 빨아올리는 붉은 소용돌이
    fr = []
    for i in range(n):
        f = Cv(w, h); g = min(1, (i + 1) / 3) * (1 - cl((i - 6) / 3))
        for k in range(3):
            P = [(w / 2 + (1 - s * .55) * w * .36 * np.cos(s * 7 + k * 2.09 - i * .8), h - 10 - s * (h - 24) * g + 5 * np.sin(s * 7 + k * 2.09 - i * .8)) for s in np.linspace(0, 1, 26)]
            for c, wd in ((RD[1], 7), (RD[2], 4), (RD[-1], 1.8)):
                for j, (p, q) in enumerate(zip(P, P[1:])): m, _ = f.line(p, q, wd * (1 - j / 28) * g + .4, wd * (1 - j / 28) * g + .3); f.put(m, c)
        fr.append(f.ink())
    return fr
if __name__ == '__main__':
    save('boss_bat', dict(claw=rake(118, 128, VI), claw2=rake(128, 134, VI, 3, .19, 11), bite=fangs(100, ('#f4e6be', '#a3937f'), RD, (2,)), gust=gust(WD), quake=shock(VI, 250, 112, 0, crack=VI[2]), sonic=cone(VI, 132, 150, 7, 3, 46, 1.6, 12), ring=rings(VI), hit=burst(VI), eclipse=eclipse(), drain=drain(), bat=cells(BAT, {'#': INK, 'P': '#40307c', 'p': '#8a70d0', 'r': '#ff5a4a'}), dust=puff(['#a08a66', '#c9b58a', '#efe2ba'], ink='#7a6446')),
         dict(claw=38, claw2=40, bite=46, gust=46, quake=50, sonic=52, ring=48, hit=40, eclipse=85, drain=60, bat=60, dust=60)).convert('RGBA').save('/tmp/bs/fx.png')
    a = Image.open('/tmp/bs/fx.png'); b = Image.new('RGBA', a.size, (120, 150, 112, 255)); b.paste(a, (0, 0), a); b.convert('RGB').save('/tmp/bs/fx.png')
