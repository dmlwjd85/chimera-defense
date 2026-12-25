from fxkit import *
P_ = ['#371160', '#8a2be0', '#d27bff', '#f8e2ff', '#ffffff']; ST = ['#43374b', '#877489', '#bca692', '#ecdcc6', '#ffffff']; CH = ('#352a3c', '#7a6a80', '#cdbfca')
def shield():
    import gate_still as S; g = S.g; k = np.where(g.own == S.ORDER.index('shield'), g.k, -1); im = g.image(k); im = im.crop(im.getbbox()); n = int(np.hypot(*im.size)) + 4; b = Image.new('RGBA', (n, n)); b.paste(im, ((n - im.width) // 2, (n - im.height) // 2)); return sprites([b.rotate(-45 * i, Image.NEAREST) for i in range(8)])
if __name__ == '__main__':
    im = save('boss_gate', dict(edge=crescent(196, 200, 44, 100, 122, 88, DOWNCUT, 22, ST, clods=10, clod=(P_[0], P_[2])), cone=cone(P_, 150, 170), shield=shield(), sweep=chainsweep(CH, P_), shot=chainshot(CH), portal=portal(P_), rift=pillar(P_, 96, 140, 10, 'spike', count=5), boom=boom(P_, 130, 130, 9, smoke=('#170a24', '#2e1846', '#4c2c6c')), quake=shock(P_, 250, 116, 15, S=('#2d2435', '#615166', '#a08ca6'), crack=P_[2], tall=30), hit=burst(P_, 110, 6, 14), spark=burst(['#6a4a1c', '#e8922a', '#ffd25a', '#fff2b8', '#ffffff'], 100, 6, 12), dust=puff(['#2d2435', '#4c3f58', '#7c6c88'], ink='#140e1c', rise=40)),
         dict(edge=44, cone=52, shield=44, sweep=46, shot=50, portal=62, rift=56, boom=46, quake=52, hit=40, spark=40, dust=58)).convert('RGBA')
    b = Image.new('RGBA', im.size, (120, 150, 112, 255)); b.paste(im, (0, 0), im); b.convert('RGB').save('/tmp/bs/fx.png')
