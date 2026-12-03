# 기적 키메라(강이 다른 짝) 53종 정지 도트: art-src/pixellab/ch_<짝>_adult.png → public/assets/dot/auto_<짝>.png + data/dot/auto_<짝>.dot.json
# 2026-12-03 결정: 그림만 먼저. 동작 시트가 생기면(data/dotm) 그쪽이 먼저 쓰이고, 그 전엔 이 정지 그림에 코드 연출(대기 들썩임·공격 내딛기).
# 원화 = 리코스 3시안 중 고른 것 → PixelLab(스타일 아군 호랑이 성체, 색 두 부모 성체) → plab/clean_any.py 16색.
# 쓰는 법: python3 tools/build_miracle_dots.py   (다시 돌려도 됨)
import json, os, re
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SRC = os.path.join(ROOT, 'art-src', 'pixellab')
PUB = os.path.join(ROOT, 'public')
OUTLINE = '#291a1f'
T6 = [0.12, 0.12, 0.07, 0.11, 0.2, 0.28]
SCALE = 0.5
MOTION = set(json.load(open(os.path.join(PUB, 'data', 'dotm', 'index.json'))).get('species', []))
import sys; sys.path.insert(0, os.path.join(ROOT, 'tools', 'pixellab'))
from miracle_spec import M   # 기적 키메라 53종 짝만
PAIRS = {k.replace('+', '_') for k in M}

made = []
for f in sorted(os.listdir(SRC)):
    m = re.fullmatch(r'ch_([a-z]+_[a-z]+)_adult\.png', f)
    if not m: continue
    pair = m.group(1); sp = 'auto_' + pair
    if pair not in PAIRS or sp in MOTION: continue   # 동작 시트가 있는 키메라는 건너뜀
    im = Image.open(os.path.join(SRC, f)).convert('RGBA'); im = im.crop(im.getbbox())
    W, H = im.width + 4, im.height + 3; foot = H - 3
    S = Image.new('RGBA', (W, H), (0, 0, 0, 0)); S.alpha_composite(im, ((W - im.width) // 2, foot + 1 - im.height))
    S.save(os.path.join(PUB, 'assets', 'dot', f'{sp}.png'))
    pal = sorted({'#%02x%02x%02x' % p[:3] for p in S.get_flattened_data() if p[3]} | {OUTLINE})
    assert len(pal) <= 16, f'{sp} palette {len(pal)}'
    name = f'{sp}_adult_idle_01'
    d = {
        'note': f'{pair} 기적 키메라 정지 도트(2026-12-03 PixelLab, 그림만 먼저). 동작은 코드 연출. 만든 도구 tools/build_miracle_dots.py',
        'species': sp, 'sheet': f'dot-{sp}', 'file': f'assets/dot/{sp}.png',
        'frameW': W, 'frameH': H, 'foot': foot, 'cols': 1, 'anchorX': W // 2, 'palette': pal,
        'frames': [name], 'standing': [name], 'attacks': ['claw'],
        'sets': {'adult': {'top': foot + 1 - im.height,
                           'idle': {'frames': [name, name], 'durs': [0.36, 0.36], 'loop': True, 'fx': {'bob': 1}},
                           'claw': {'frames': [name] * 6, 'durs': T6, 'hold': {'frame': 3, 'sec': 0.09}, 'events': [[0.31, 'hit']], 'fx': {'lunge': 4}}}},
        'stages': {'adult': {'set': 'adult', 'scale': SCALE}},
        'chimera': pair,
    }
    json.dump(d, open(os.path.join(PUB, 'data', 'dot', f'{sp}.dot.json'), 'w'), ensure_ascii=False, indent=1)
    made.append(sp)

ip = os.path.join(PUB, 'data', 'dot', 'index.json')
idx = json.load(open(ip))
idx['species'] = [s for s in idx['species'] if not s.startswith('auto_')] + made
json.dump(idx, open(ip, 'w'), ensure_ascii=False, indent=2)
mp = os.path.join(PUB, 'assets', 'manifest.json')
mf = json.load(open(mp))
for k in made: mf['images'][f'dot-{k}'] = f'assets/dot/{k}.png'
json.dump(mf, open(mp, 'w'), ensure_ascii=False, indent=1)
print('built', len(made), 'miracle still sheets')
