from fxkit import *
L_ = ['#6a1a10', '#d8421a', '#ff8022', '#ffc446', '#fff6cf']; RK = ('#1a1216', '#3a2c30', '#5e4c4a', '#8f7866')
if __name__ == '__main__':
    im = save('boss_lava', dict(hammer=crescent(196, 200, 44, 100, 122, 88, DOWNCUT, 30, L_, clods=18, clod=(RK[0], RK[2])), upper=crescent(180, 190, 60, 96, 100, 84, UPCUT, 28, L_, clods=16, clod=(L_[1], L_[3])), boom=boom(L_), jet=jet(L_), meteor=meteor(L_, RK), fissure=fissure(L_), quake=shock(L_, 250, 116, 17, S=(RK[0], RK[2], RK[3]), crack=L_[2], tall=34), geyser=pillar(L_, 104, 150, 10, 'flame', count=5), hit=burst(L_, 110, 6, 14), smoke=puff(['#2a2024', '#4a3e3e', '#74645e'], ink='#160f12', rise=46), ember=fount(L_, 120, 110, 10, dens=26)[0:10]),
         dict(hammer=44, upper=44, boom=48, jet=52, meteor=60, fissure=70, quake=54, geyser=56, hit=40, smoke=60, ember=60)).convert('RGBA')
    b = Image.new('RGBA', im.size, (120, 150, 112, 255)); b.paste(im, (0, 0), im); b.convert('RGB').save('/tmp/bs/fx.png')
