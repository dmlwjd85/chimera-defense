from fxkit import *
E_ = ['#143418', '#2f8a2a', '#7ee03c', '#d8ff8a', '#fbffe6']; L_ = ['#6a1a10', '#d8421a', '#ff8022', '#ffc446', '#fff6cf']; GD = ['#4f3214', '#8a5f1e', '#c8922c', '#f1cb5c', '#fff4b8']
if __name__ == '__main__':
    im = save('boss_witch', dict(thwack=crescent(196, 200, 44, 100, 122, 88, DOWNCUT, 22, L_, clods=12, clod=(L_[1], L_[3])), blast=boom(L_, 110, 110, 9), claw=rake(130, 136, E_, 4, .14, 8), orb=ball(GD), jet=jet(E_, 230, 130, 12, smoke=('#10261a', '#24482c')), bubble=bubbles(E_), shroom=shroom(['#4a1648', '#7a2a72', '#b04a9a', '#e088c0'], ['#8a7a5a', '#cfbd90', '#f3ead0'], ['#4a2a5c', '#8a4aa0', '#c88ad8', '#f6d8f4']), mist=puff(['#24482c', '#4c8a4a', '#9ccf7a'], ink='#12281a', rise=48, w=140, h=88), hit=burst(E_, 110, 6, 14), ring=shock(E_, 240, 110, 0, crack=E_[2]), spark=burst(GD, 110, 6, 14)),
         dict(thwack=42, blast=46, claw=42, orb=50, jet=54, bubble=62, shroom=64, mist=62, hit=40, ring=52, spark=40)).convert('RGBA')
    b = Image.new('RGBA', im.size, (120, 150, 112, 255)); b.paste(im, (0, 0), im); b.convert('RGB').save('/tmp/bs/fx.png')
