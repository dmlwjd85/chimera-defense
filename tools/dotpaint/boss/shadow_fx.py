from fxkit import *
V = ['#130c20', '#4a2496', '#8a4cf0', '#c08aff', '#f3d0ff']; D = ['#130c20', '#22183a', '#4f3d74', '#a883f0']
if __name__ == '__main__':
    im = save('boss_shadow', dict(swipe=rake(150, 156, V, 4, .15, 10), horn=crescent(124, 150, 40, 84, 68, 64, UPCUT, 15, V, twin=(-.13, .13)), reap=crescent(232, 128, 92, 64, 118, 46, SIDE, 19, V), crush=fangs(120, ('#4f3d74', '#22183a'), V, (0, 2)), maw=fangs(170, ('#c08aff', '#4a2496'), V, (1, 3), 4), spike=pillar(D, 100, 136, 10, 'spike', core='#8a4cf0'), hand=pillar(D, 96, 124, 10, 'claw', count=5), quake=shock(V, 240, 110, 14, ('#130c20', '#4a2496', '#a883f0'), tall=34), hit=burst(V), smoke=puff(['#22183a', '#362854', '#725d9c'], ink='#130c20', rise=46), dust=puff(['#a08a66', '#c9b58a', '#efe2ba'], ink='#7a6446')),
         dict(swipe=40, horn=42, reap=44, crush=48, maw=62, spike=66, hand=66, quake=52, hit=40, smoke=62, dust=60)).convert('RGBA')
    b = Image.new('RGBA', im.size, (120, 150, 112, 255)); b.paste(im, (0, 0), im); b.convert('RGB').save('/tmp/bs/fx.png')
