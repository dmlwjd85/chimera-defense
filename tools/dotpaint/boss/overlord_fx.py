from fxkit import *
P_ = ['#32125e', '#6a28c0', '#a850f0', '#e29cff', '#ffffff']; S_ = ['#37323f', '#817b8e', '#b5afba', '#ebe6e6', '#ffffff']; B_ = ('#8a5a3c', '#dcb57e', '#fff5da'); D_ = ['#241a2c', '#43324e', '#75607f']; F_ = ['#6a1a08', '#c8481a', '#ff9a3c', '#ffe08a', '#ffffff']
def cut(*names):
    """시안에서 부위만 떼어 낸 그림"""
    import overlord_still as S; g = S.g; im = g.image(np.where(np.isin(g.own, [S.ORDER.index(n) for n in names]), g.k, -1)); return im.crop(im.getbbox())
def soul():
    """던져진 혼불: 뿔 달린 해골이 보랏빛 불 속에서 이를 딱딱거리며 날아감(앞 = 오른쪽)"""
    im = np.asarray(cut('skull', 'jaw', 'hornN', 'hornF').convert('RGBA')).copy(); L = im[..., :3] @ np.array([.35, .45, .2]); q = im[..., 3] > 0; C = np.array([H(c) for c in (P_[0], P_[1], P_[2], P_[3], '#fbe8ff')], np.uint8); im[q, :3] = C[np.digitize(L, (46, 96, 150, 205))][q]; im = np.asarray(Image.fromarray(im).resize((int(im.shape[1] * .78), int(im.shape[0] * .78)), 0)); h, w = im.shape[:2]; o = []
    for i in range(6):
        W, Hh = w + 120, h + 40; c = np.zeros((Hh, W, 4), np.uint8); y, x = np.mgrid[0:Hh, 0:W]; N = np.roll(noise(Hh // ZF + 2, W, 9)[:Hh, :W], -i * 20, 1); u = cl((W - 34 - x) / (W - 40)); d = np.abs(y - Hh / 2 - 7 * np.sin(x * .05 + i * 1.05)) / (Hh * .54 * (1 - u) ** .62 + .01); T = 1.22 - d - u * .55 + (N - .5) * 1.15; xc, yc = W - w / 2 - 14, 20 + h / 2; m = (u < 1) & ((x < xc) | (np.hypot((x - xc) / (w * .54), (y - yc) / (h * .60)) < .92 + .18 * N))
        for t, col in ((.12, P_[0]), (.36, P_[1]), (.68, P_[2]), (1.02, P_[3])): c[m & (T > t)] = (*H(col), 255)
        y0, x0 = 20 + [0, 2, 3, 2, 0, -1][i], W - w - 14; z = im[..., 3] > 0; c[y0:y0 + h, x0:x0 + w][z] = im[z]; o.append(Image.fromarray(c))
    return sprites(o)
def crowns():
    """떨어지는 왕관: 빙글 돌며 불꼬리를 끎(위에서 아래로)"""
    im = cut('crown'); n = int(np.hypot(*im.size)) + 4; b = Image.new('RGBA', (n, n)); b.paste(im, ((n - im.width) // 2, (n - im.height) // 2)); o = []
    for i in range(8):
        r = np.asarray(b.rotate(45 * i, Image.NEAREST)); Hh = n + 84; c = np.zeros((Hh, n, 4), np.uint8); y, x = np.mgrid[0:Hh, 0:n]; N = np.roll(noise(Hh // ZF + 2, n, 8)[:Hh, :n], i * 22, 0); u = cl((Hh - n / 2 - y) / (Hh - n / 2)); d = np.abs(x - n / 2 - 5 * np.sin(y * .07 + i)) / (n * .42 * (1 - u) ** .7 + .01); T = 1.2 - d - u * .6 + (N - .5) * 1.1; yc = Hh - n / 2; m = (u < 1) & ((y < yc) | (np.hypot(x - n / 2, y - yc) < n * .34 + 8 * N))
        for t, col in ((.14, P_[0]), (.38, P_[1]), (.70, P_[2]), (1.0, P_[3])): c[m & (T > t)] = (*H(col), 255)
        z = r[..., 3] > 0; c[Hh - n:][z] = r[z]; o.append(Image.fromarray(c))
    return sprites(o)
if __name__ == '__main__':
    im = save('overlord', dict(slash=crescent(236, 170, 70, 74, 134, 70, SIDE, 28, S_), down=crescent(220, 226, 44, 112, 140, 102, DOWNCUT, 28, S_, clods=12, clod=(P_[0], P_[2])), wide=crescent(330, 150, 96, 64, 206, 60, SIDE, 30, P_), wave=wavecut(P_, 130, 190), soul=soul(), crown=crowns(), jaws=fangs(150, B_, P_[:4], big=(1, 2)), bite=fangs(100, B_, P_[:4]), boom=boom(P_, 150, 150, 10, smoke=('#1c1026', '#38204c', '#5a3a72')), ghost=pillar(P_, 96, 146, 10, 'flame', count=4), claw=pillar(P_, 110, 150, 10, 'claw', count=5), ring=shock(P_, 260, 120, 12, S=D_, crack=P_[2], tall=26), hit=burst(P_, 116, 6, 14), spark=burst(F_, 100, 6, 12), dust=puff(D_, ink='#120c18', rise=42)),
         dict(slash=42, down=44, wide=46, wave=46, soul=56, crown=52, jaws=56, bite=46, boom=46, ghost=56, claw=56, ring=52, hit=40, spark=40, dust=58)).convert('RGBA')
    b = Image.new('RGBA', im.size, (120, 150, 112, 255)); b.paste(im, (0, 0), im); b.convert('RGB').save('/tmp/bs/fx.png'); print(b.size)
