from fxkit import *
P_ = ['#24104a', '#6a2ac0', '#a45cff', '#d9b4ff', '#fff8ea']; B_ = ['#3b2c30', '#957a68', '#c9b08e', '#f4e8cc']
if __name__ == '__main__':
    WH = [(210, 150, 1), (215, 90, 1), (190, 10, 1), (120, -70, 1), (50, -150, 1), (-20, -215, .9), (-90, -260, .6), (-150, -285, .3)]
    im = save('boss_bone', dict(cleave=crescent(176, 190, 44, 96, 104, 82, DOWNCUT, 24, P_), pierce=pierce(P_), rise=crescent(170, 186, 40, 96, 104, 80, UPCUT, 21, P_, clods=9), wheel=crescent(270, 112, 135, 56, 120, 42, WH, 15, P_), quake=shock(P_, 236, 108, 17, B_[1:], tall=30), spine=pillar(B_, 92, 118, 10, 'bone', count=4), cage=pillar(B_, 112, 128, 12, 'claw', count=7), sever=flash(P_), soldier=soldier(), hit=burst(P_), chip=puff(B_[1:], ink=B_[0], rise=44)),
         dict(cleave=42, pierce=42, rise=42, wheel=42, quake=50, spine=60, cage=74, sever=56, soldier=70, hit=40, chip=52)).convert('RGBA')
    b = Image.new('RGBA', im.size, (120, 150, 112, 255)); b.paste(im, (0, 0), im); b.convert('RGB').save('/tmp/bs/fx.png')
