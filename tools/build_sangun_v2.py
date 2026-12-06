#!/usr/bin/env python3
"""새 산군(네 발 주황 호랑이, 금빛 불꽃 갈기) 동작 시트 만들기 — 2026-12-06.
- 대기 기본 = art-src/gemini_dot/spirit-tiger.png (제미나이 도트 원본 그대로, 16색)
- 숨쉬기 = 그 한 장을 통째로 1px 늘임(위쪽 몸만 1px 올리고 경계 한 줄을 반복). 다른 그림을 잘라 붙이지 않음
- 깜빡임 = 눈 자리(가로 106~113, 세로 89~92)에만 반 감은 눈·감은 눈을 직접 찍음
- 공격 = PixelLab animate-with-text-v3(원본을 첫 장으로, 160칸) 2102안 f00~f04·f06·f07, 걷기와 같은 정리
- 걷기 = PixelLab animate-with-text-v3(원본을 첫 장으로) 1204안 f00~f06(f07은 머리가 3px 들려 뺌, f08=f00)
  → 원본 16색으로 맞춤·바깥선 #291a1f·떨어진 불꽃 점 지움·가장 낮은 발을 발밑선에 맞춤
결과: public/assets/dotm/tiger_spirit_v2.png, public/data/dotm/tiger_spirit.dot.json(새 그림을 가리킴)
예전 의인화 시트 png는 그대로 두고, 예전 dot.json은 art-src/backup/tiger_spirit_anthro_dotjson_20261206/ 에 있음(되돌리기 = 그 파일을 다시 복사)."""
import json, os
import numpy as np
from PIL import Image
from scipy import ndimage
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'art-src', 'gemini_dot')
REF = os.path.join(SRC, 'spirit-tiger.png')
WALK = os.path.join(SRC, 'sangun_motion', 'pixellab_walk_1204')
ATK = os.path.join(SRC, 'sangun_motion', 'pixellab_attack_2102')   # 2026-12-06 공격(덮치며 앞발 할퀴기)
PUB = os.path.join(ROOT, 'public')
N, FOOT = 176, 158
OUT = np.array([0x29, 0x1a, 0x1f]); N4 = np.array([[0, 1, 0], [1, 1, 1], [0, 1, 0]], bool)
ref = np.zeros((N, N, 4), np.uint8); ref[:160, :160] = np.asarray(Image.open(REF).convert('RGBA')); ref[ref[..., 3] == 0] = 0
PAL = np.array(sorted({tuple(p[:3]) for p in ref.reshape(-1, 4) if p[3] > 0}))
C = (0xf7, 0xe4, 0xc7, 255); O = (0x29, 0x1a, 0x1f, 255); D = (0x51, 0x1d, 0x15, 255)

def breathe(a, split):
    """split 줄 위쪽 몸을 1px 올리고, 빈 한 줄은 split-1 줄을 반복(한 그림을 통째로 늘임)."""
    b = np.zeros_like(a); b[split:] = a[split:]; b[:split - 1] = a[1:split]; b[split - 1] = a[split - 1]; return b

def blink(a, kind):
    a = a.copy()
    if kind == 'half':
        for x in range(107, 112): a[90, x] = O
        for x in (108, 109, 110): a[91, x] = D
        a[91, 111] = C
    else:
        for y in (89, 90, 91, 92):
            for x in range(106, 114): a[y, x] = C
        for x in range(107, 113): a[91, x] = O
        a[90, 106] = O; a[92, 113] = O
    return a

def clean_walk(path):
    a = np.asarray(Image.open(path).convert('RGBA')).astype(int)
    al = a[..., 3] > 127
    lab, n = ndimage.label(al, structure=np.ones((3, 3)))
    if n > 1:
        sz = ndimage.sum(al, lab, range(1, n + 1)); al = np.isin(lab, [i + 1 for i, v in enumerate(sz) if v >= 0.04 * sz.max()])
    rgb = a[..., :3]
    q = PAL[((rgb[:, :, None, :] - PAL[None, None]) ** 2).sum(-1).argmin(-1)]
    q[al & ~ndimage.binary_erosion(al, N4, border_value=0)] = OUT
    o = np.zeros(rgb.shape[:2] + (4,), np.uint8); o[..., :3] = q * al[..., None]; o[..., 3] = al * 255
    c = np.zeros((N, N, 4), np.uint8); c[37:37 + 128, 16:16 + 128] = o[:min(128, N - 37)]   # PixelLab 칸(128)의 원본 위치 = (16, 37)
    fy = np.where(c[..., 3].any(1))[0].max(); return np.roll(c, FOOT - fy, axis=0)

frames = [('tiger_myth_idle_00', ref), ('tiger_myth_idle_01', breathe(ref, 110)), ('tiger_myth_idle_02', breathe(ref, 128)),
          ('tiger_myth_blink_00', blink(ref, 'half')), ('tiger_myth_blink_01', blink(ref, 'closed'))]
frames += [(f'tiger_myth_walk_{i:02d}', clean_walk(os.path.join(WALK, f'f{i:02d}.png'))) for i in range(7)]

def clean_atk(path, dx=15, W=240):
    """공격: PixelLab 160칸(원본을 가로 14에 둠) → 원본 위치(가로 29)로 15px 옮김. 앞으로 덮쳐 나가는 몸이 잘리지 않게 칸 너비 240."""
    a = np.asarray(Image.open(path).convert('RGBA')).astype(int)
    al = a[..., 3] > 127
    lab, n = ndimage.label(al, structure=np.ones((3, 3)))
    if n > 1:
        sz = ndimage.sum(al, lab, range(1, n + 1)); al = np.isin(lab, [i + 1 for i, v in enumerate(sz) if v >= 0.04 * sz.max()])
    q = PAL[((a[..., :3][:, :, None, :] - PAL[None, None]) ** 2).sum(-1).argmin(-1)]
    q[al & ~ndimage.binary_erosion(al, N4, border_value=0)] = OUT
    o = np.zeros(a.shape[:2] + (4,), np.uint8); o[..., :3] = q * al[..., None]; o[..., 3] = al * 255
    c = np.zeros((N, W, 4), np.uint8); h, w = o.shape[:2]; c[:h, dx:dx + w] = o[:, :W - dx]
    fy = np.where(c[..., 3].any(1))[0].max(); return np.roll(c, FOOT - fy, axis=0)

# 공격 = 2102안 f00~f04·f06·f07 (f05는 앞발 자리에 부딪힘 불꽃이 그려져 뺌, f08 = f00). 때리는 장 = f04(앞발을 끝까지 뻗은 장)
ATK_SRC = [0, 1, 2, 3, 4, 6, 7]
frames += [(f'tiger_myth_attack_{k:02d}', clean_atk(os.path.join(ATK, f'f{i:02d}.png'))) for k, i in enumerate(ATK_SRC)]
AX = 80   # 기준점 x(원본 몸 가운데)
cut = []
for n, a in frames:
    im = Image.fromarray(a); bb = im.getbbox(); cut.append((n, im.crop(bb), bb[0] - AX, bb[1] - (FOOT + 1)))
order = sorted(range(len(cut)), key=lambda k: -cut[k][1].height)
SW = 1024; x = y = rowh = 0; pos = {}
for k in order:
    w, h = cut[k][1].size
    if x + w + 1 > SW: x = 0; y += rowh + 1; rowh = 0
    pos[k] = (x, y); x += w + 1; rowh = max(rowh, h)
S = Image.new('RGBA', (SW, y + rowh), (0, 0, 0, 0)); rects = {}
for k, (n, im, lx, ty) in enumerate(cut):
    S.alpha_composite(im, pos[k]); rects[n] = [*pos[k], im.width, im.height, lx, ty]
L = max(-r[4] for r in rects.values()); R = max(r[2] + r[4] for r in rects.values())
T = max(-r[5] for r in rects.values()); B = max(0, max(r[3] + r[5] for r in rects.values()))
W, H, foot = L + R, T + B + 1, T - 1
top = min(foot + 1 + r[5] for n, r in rects.items() if '_idle_' in n)
S.save(os.path.join(PUB, 'assets', 'dotm', 'tiger_spirit_v2.png'), optimize=True)
used = sorted({'#%02x%02x%02x' % p[:3] for p in S.get_flattened_data() if p[3]})
br = ['tiger_myth_idle_00', 'tiger_myth_idle_01', 'tiger_myth_idle_02', 'tiger_myth_idle_01']
bd = [0.32, 0.24, 0.36, 0.24]
idle = {'frames': br * 3 + ['tiger_myth_idle_00', 'tiger_myth_blink_00', 'tiger_myth_blink_01', 'tiger_myth_blink_00'],
        'durs': bd * 3 + [0.30, 0.05, 0.09, 0.05], 'loop': True}   # 앞 네 장 = 숨쉬기(코드 대체 동작이 앞 네 장을 씀), 세 번 숨 쉰 뒤 한 번 깜빡임
walk = [f'tiger_myth_walk_{i:02d}' for i in range(7)]
atk = [f'tiger_myth_attack_{k:02d}' for k in range(7)]
d = {
    'note': '새 산군(네 발 주황 호랑이·금빛 불꽃 갈기) 동작 도트 v2. 대기·숨쉬기·깜빡임 = 제미나이 도트 원본(art-src/gemini_dot/spirit-tiger.png)에서, 걷기 = PixelLab(원본을 첫 장으로) 1204안. 공격(기본·기본2·기술 같은 그림) = PixelLab 덮치며 앞발 할퀴기 2102안. 맞기·쓰러짐은 아직 그리지 않아 코드 대체 동작(움찔·가라앉기). 만든 도구 tools/build_sangun_v2.py. 예전 의인화 시트: assets/dotm/tiger_spirit.png + art-src/backup/tiger_spirit_anthro_dotjson_20261206/',
    'species': 'tiger_spirit', 'sheet': 'dot-m-tiger_spirit_v2', 'file': 'assets/dotm/tiger_spirit_v2.png',
    'frameW': W, 'frameH': H, 'foot': foot, 'cols': 1, 'anchorX': L, 'palette': used, 'rects': rects,
    'frames': [n for n, _ in frames], 'standing': [n for n, _ in frames if '_idle_' in n or '_blink_' in n],
    'attacks': ['attack', 'attack2'],
    'sets': {'myth': {'top': max(0, top), 'idle': idle,
        # 공격 = PixelLab 덮치며 앞발 할퀴기(2102안). 때리는 순간 = 4번 장(앞발을 끝까지 뻗음), 다른 동물과 같은 박자(준비 0.06·0.06·0.06, 직전 0.1, 때림 0.07, 거두기 0.05)
        'attack': {'frames': atk, 'durs': [0.06, 0.06, 0.06, 0.10, 0.07, 0.05, 0.05], 'hold': {'frame': 4, 'sec': 0.09}, 'events': [[0.291, 'hit']]},
        'move': {'frames': walk, 'durs': [0.1] * 7, 'loop': True}}},
    'stages': {'spirit': {'set': 'myth', 'scale': 0.5}},
}
m = d['sets']['myth']; m['attack2'] = dict(m['attack']); m['skill'] = {**m['attack'], 'events': [[0.291, 'cast']]}   # 기본2·기술도 같은 공격 그림(시험이 신화급에 요구)
json.dump(d, open(os.path.join(PUB, 'data', 'dotm', 'tiger_spirit.dot.json'), 'w'), ensure_ascii=False, indent=1)
out = os.path.join(ROOT, 'art-src', 'gemini_dot', 'sangun_motion', 'frames'); os.makedirs(out, exist_ok=True)
for n, a in frames: Image.fromarray(a).save(os.path.join(out, n + '.png'))
print('sheet', S.size, 'box', (W, H), 'foot', foot, 'anchorX', L, 'colors', len(used), 'top', top)
