from fxkit import *
M_ = ['#2b3a80', '#6478d0', '#a8baf6', '#eaf0ff', '#ffffff']; V_ = ['#2e1a5c', '#6231b8', '#a468f2', '#e4c8ff', '#ffffff']; D_ = ['#241d2c', '#3e3448', '#66586e']
def head():
    """던져진 제 머리(시안 그대로)가 푸른 불꼬리를 달고 돎"""
    import knight_still as S; g = S.g; k = np.where(np.isin(g.own, [S.ORDER.index('skull'), S.ORDER.index('jaw')]), g.k, -1); im = g.image(k); im = im.crop(im.getbbox()); n = int(np.hypot(*im.size)) + 4; b = Image.new('RGBA', (n, n)); b.paste(im, ((n - im.width) // 2, (n - im.height) // 2)); o = []
    for i in range(8):
        r = np.asarray(b.rotate(-45 * i, Image.NEAREST)); W = n + 60; c = np.zeros((n, W, 4), np.uint8); y, x = np.mgrid[0:n, 0:W]; u = cl((W - n / 2 - x) / (W - n / 2 - 4)); N = noise(n // ZF + 2, W, 7)[:n, :W]; q = np.roll(N, -i * 16, 1); d = np.abs(y - n / 2 - 5 * np.sin(x * .08 + i)) / (n * .40 * (1 - u) ** .7 + .01); T = 1.2 - d - u * .6 + (q - .5) * 1.1; m = ((x < W - n / 2) | (np.hypot(x - W + n / 2, y - n / 2) < n * .36 + 8 * q)) & (u < 1)
        for th_, col in ((.12, M_[0]), (.34, M_[1]), (.62, M_[2]), (.95, M_[3])): c[m & (T > th_)] = (*H(col), 255)
        z = r[..., 3] > 0; c[:, W - n:][z] = r[z]; o.append(Image.fromarray(c))
    return sprites(o)
if __name__ == '__main__':
    im = save('boss_knight', dict(slash=crescent(230, 150, 70, 66, 140, 60, SIDE, 24, M_), down=crescent(196, 200, 44, 100, 122, 88, DOWNCUT, 26, M_), up=crescent(180, 190, 60, 96, 100, 84, UPCUT, 26, M_), wave=wavecut(M_), head=head(), soul=boom(M_, 150, 150, 10, smoke=('#141830', '#26305c', '#3c4a84')), ghost=pillar(M_, 96, 140, 10, 'flame', count=4), moon=moonfall(M_), bite=fangs(110, ('#d6c6b0', '#f5eedc', '#8a7a68'), M_[:4]), hit=burst(M_, 110, 6, 14), ring=shock(M_, 240, 110, 0, crack=V_[2]), dust=puff(D_, ink='#14101a', rise=40)),
         dict(slash=42, down=42, up=42, wave=44, head=46, soul=46, ghost=56, moon=56, bite=44, hit=40, ring=50, dust=58)).convert('RGBA')
    b = Image.new('RGBA', im.size, (120, 150, 112, 255)); b.paste(im, (0, 0), im); b.convert('RGB').save('/tmp/bs/fx.png')
