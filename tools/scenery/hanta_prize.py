"""한타 전장의 가운데 보물(2026-12-26 "롤 한타 하는 것처럼"). 배경과 같은 해·같은 칸(960×540)으로 깎은 도트.
보물마다 세 빛: n 주인 없음 · u 우리 것(금빛) · e 적의 것(보라). 얼어붙은 발밑 얼음(foot)도 함께.
쓰는 법: FLOOR=open python3 tools/scenery/stage_5.py (바닥) → python3 tools/scenery/hanta_prize.py → public/assets/hanta/<스테이지>.webp + src/scenes/hantaMeta.js"""
from epic import *
import json
from scipy import ndimage as ndi
OUT = os.path.join(ROOT, 'public/assets/hanta')
def shot(P, M, w, h, base, art='stage-5', pitch=.40, k=.82, colors=44, line='#0e1f3e', lamps=()):
    e = Epic(art, 178, 11, sun=(-.55, .62, .42), sunc=(3.4, 3.1, 2.7), amb=(.52, .74, 1.08), tone=(.60, 1.18, 1.12), haze=(.52, .70, .95)); e.put_ = []; e.allow = True; e.fab = dict(cool=(.18, .24, .72), warm=(1.0, .93, .80), a=.30, b=.12, sat=1.18); o, _ = carve(P, M, w, h, w / 2, h - base, e.sun, e.sunc, e.amb, pitch, lamps=lamps); e.prop(h, o, 0, 0, 0., k)
    _, c, a, *_ = e.put_[0]; m = a > .46; d, _ = dots(np.clip(c, 0, 1).astype(np.float32), colors, .30, .3, mask=m); r = np.zeros((h, w, 4), np.uint8); r[..., :3] = np.where(m[..., None], d, 0); r[..., 3] = m * 255
    g = ndi.binary_dilation(m) & ~m; r[g] = (*[int(v) for v in hx(line)], 255); return r
def heart(seed=4):
    """얼음 심장: 눈 덮인 바위 틈에서 솟은 큰 수정. 가운데 큰 결정 둘이 맞붙어 심장처럼 벌어지고, 둘레에 작은 결정. 재질 0 수정 1 눈 바위 2 속빛"""
    q = np.random.default_rng(seed); P = [pr('gem', (-7.4, 33, 0), (9.6, 32, 8.6), 0, 0, (.35, .04, .20), a=.60), pr('gem', (8.2, 30, 1), (8.8, 28, 8.2), 0, 0, (.9, -.03, -.24), a=.62), pr('gem', (.4, 20, 6), (6.6, 20, 6), 2, 0, (.1, .05, -.02), a=.62)]
    for x, h, r, z, t in ((-20, 17, 4.6, 2, .46), (21, 15, 4.4, 3, -.50), (-14, 11, 3.6, 10, .30), (15, 10, 3.4, 11, -.28), (-27, 8, 2.8, 6, .70), (28, 7, 2.6, 6, -.74), (3, 8, 3, 14, .05)): P.append(pr('gem', (x, h * .78, z), (r, h, r), 0, 0, (q.uniform(0, 1), .1, t), a=.64))
    return P + rock(11, 62, 11, 34, 1, 4) + [pr('box', (x, 1.4, z), (s, s * .7, s), 1, 0, (q.uniform(0, 3), .2, .2), .4, (.5, .2)) for x, z, s in ((-33, 9, 3), (34, 8, 2.6), (-20, 17, 2.2), (22, 17, 2.4))]
SNOW = mt(0, (.080, .095, .125), (.27, .30, .36), snow=1.)
LOOK = dict(n=(mt(3, (.02, .16, .42), (.42, .95, 1.25), (.02, .10, .20), sp=.95), mt(3, (.16, .46, .74), (.95, 1.25, 1.35), (.22, .52, .70), sp=.9)),
            u=(mt(3, (.30, .13, .02), (1.35, .86, .28), (.26, .13, .02), sp=.95), mt(3, (.80, .46, .10), (1.5, 1.25, .70), (.95, .62, .16), sp=.9)),
            e=(mt(3, (.10, .02, .26), (.70, .28, 1.20), (.10, .02, .22), sp=.95), mt(3, (.42, .10, .74), (1.20, .75, 1.45), (.55, .16, .85), sp=.9)))
def foot(seed):
    """발을 붙든 얼음 조각들"""
    q = np.random.default_rng(seed); P = []
    for i, x in enumerate((-22, -15, -8.5, -2, 5, 12, 18.5, 24)): h = q.uniform(6.5, 11.5) * (1.18 - abs(x) / 52); P.append(pr('gem', (x + q.uniform(-1, 1), h * .55, 3 + 6 * (i % 2)), (q.uniform(2.3, 3.4), h, q.uniform(2.2, 3.0)), i % 3 == 2, 0, (q.uniform(0, 1), .1, -x * .022 + q.uniform(-.12, .12)), a=.62))
    return P + [pr('ball', (x, .2, 6 + 3 * (i % 2)), (q.uniform(4, 6), 2.0, 3.6), 1, 0, bump=(.5, .3)) for i, x in enumerate((-17, -5, 7, 18))]
def ground(art='stage_5', nm='stage-5'):
    """FLOOR=open python3 tools/scenery/stage_5.py 로 그린 바닥을 넣음"""
    f = f'/tmp/bg/{art}@open.png'
    if not os.path.exists(f): return print('바닥 그림이 없어 건너뜀:', f)
    im = Image.open(f).convert('RGB'); os.makedirs(OUT + '/m', exist_ok=True); im.save(f'{OUT}/bg-{nm}.webp', lossless=True, method=6, quality=100); im.resize((960, 540), 0).save(f'{OUT}/m/bg-{nm}.webp', lossless=True, method=6, quality=100)
def main():
    ground()
    os.makedirs(OUT, exist_ok=True); it = {k: shot(heart(), [a, SNOW, b], 100, 96, 22) for k, (a, b) in LOOK.items()}
    ice = [LOOK['n'][0], mt(3, (.30, .58, .80), (.85, 1.15, 1.25), (.06, .14, .20), sp=.5)]
    for i in range(2): it[f'foot{i}'] = shot(foot(30 + i), ice, 60, 30, 13, k=.7, colors=26)
    x = 0; H_ = max(a.shape[0] for a in it.values()); o = np.zeros((H_, sum(a.shape[1] + 2 for a in it.values()), 4), np.uint8); at = {}
    for k, a in it.items(): h, w = a.shape[:2]; o[:h, x:x + w] = a; at[k] = [x, 0, w, h]; x += w + 2
    f = f'{OUT}/stage-5.webp'; Image.fromarray(o).resize((o.shape[1] * 2, o.shape[0] * 2), 0).save(f, lossless=True, method=6); print(o.shape, os.path.getsize(f) // 1024, 'KB')
    open(os.path.join(ROOT, 'src/scenes/hantaMeta.js'), 'w').write('// tools/scenery/hanta_prize.py가 씀: 보물 그림 칸[x, y, 너비, 높이](그림 칸, 파일은 2배) · base = 밑에서 발자리까지 칸\nexport default ' + json.dumps({'stage-5': dict(at=at, base=22, foot=13)}, separators=(',', ':')) + ';\n')
if __name__ == '__main__': main()
