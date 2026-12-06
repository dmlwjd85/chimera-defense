#!/usr/bin/env python3
"""산군 필살기 그림을 새 산군(네 발 주황 호랑이·금빛 불꽃 갈기)으로 — 2026-12-06.
원본: art-src/gemini_dot/sangun_motion/ult/turnaround_8views.jpg (그림 생성 도구, 참고 = spirit-tiger.png 도트·도감 카드 spirit-tiger.webp)
→ 8방향을 잘라 같은 배율로 줄이고 새 산군 원본 16색으로 맞춤, 바깥선 #291a1f.
결과: public/assets/fx/sangun-ult/char.png (96×96 × 8칸, 이름·JSON 그대로)
      public/assets/fx/sangun-ult/over.png 의 fx_07(착지 '쿵!' 빛 테두리)만 새 몸 윤곽으로 다시 그림
예전 파일: art-src/backup/sangun_ult_anthro_20261206/"""
import os, json
import numpy as np
from PIL import Image
from scipy import ndimage
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FX = os.path.join(ROOT, 'public', 'assets', 'fx', 'sangun-ult')
BK = os.path.join(ROOT, 'art-src', 'backup', 'sangun_ult_anthro_20261206')
SRC = os.path.join(ROOT, 'art-src', 'gemini_dot', 'sangun_motion', 'ult', 'turnaround_8views.jpg')
REF = os.path.join(ROOT, 'art-src', 'gemini_dot', 'spirit-tiger.png')
ref = np.asarray(Image.open(REF).convert('RGBA'))
PAL = np.array(sorted({tuple(p[:3]) for p in ref.reshape(-1, 4) if p[3] > 0}))
OUT = np.array([0x29, 0x1a, 0x1f]); N4 = np.array([[0, 1, 0], [1, 1, 1], [0, 1, 0]], bool)
TARGET_H = 54

def views():
    a = np.asarray(Image.open(SRC).convert('RGB')).astype(int)
    fg = ndimage.binary_closing(a.min(-1) < 225, iterations=2)
    lab, n = ndimage.label(fg); sz = ndimage.sum(fg, lab, range(1, n + 1)); objs = ndimage.find_objects(lab)
    big = sorted([(i, objs[i]) for i in range(n) if sz[i] > 2000], key=lambda t: (t[1][0].start // 200, t[1][1].start))
    return [(a[o], ndimage.binary_fill_holes(lab[o] == i + 1)) for i, o in big]

def pixelize(rgb, m, s):
    H, W = m.shape; w, h = max(1, round(W * s)), max(1, round(H * s))
    R = np.asarray(Image.fromarray((rgb * m[..., None]).astype(np.uint8)).resize((w, h), Image.BOX)).astype(float)
    M = np.asarray(Image.fromarray((m * 255).astype(np.uint8)).resize((w, h), Image.BOX)).astype(float) / 255
    al = M > 0.5; R = R / np.maximum(M[..., None], 1e-3)
    q = PAL[((R[:, :, None, :] - PAL[None, None]) ** 2).sum(-1).argmin(-1)]
    lab, n = ndimage.label(al, structure=np.ones((3, 3)))
    if n > 1:
        sz = ndimage.sum(al, lab, range(1, n + 1)); al = np.isin(lab, [k + 1 for k, v in enumerate(sz) if v >= 0.04 * sz.max()])
    q[al & ~ndimage.binary_erosion(al, N4, border_value=0)] = OUT
    o = np.zeros((h, w, 4), np.uint8); o[..., :3] = q * al[..., None]; o[..., 3] = al * 255
    return o

V = views()
assert len(V) == 8, len(V)
s = TARGET_H / np.median([m.shape[0] for _, m in V])   # 8방향 모두 같은 배율
P = [pixelize(r, m, s) for r, m in V]
# 그림 칸 순서: 위 줄 = 앞(왼쪽 아래)·왼쪽·왼쪽 위(뒤)·뒤, 아래 줄 = 오른쪽 위(뒤)·오른쪽·오른쪽 아래(앞)·정면
# 필살기 장면: 0 남서 1 서 2 북서 3 북 4 북동 5 동 6 남동 7 정면 마무리. 남서 = 남동을 좌우로 뒤집음
order = [P[6][:, ::-1], P[1], P[2], P[3], P[4], P[5], P[6], P[7]]
old = Image.open(os.path.join(BK, 'char.png')).convert('RGBA')
sheet = Image.new('RGBA', old.size, (0, 0, 0, 0)); boxes = []
for i, a in enumerate(order):
    ob = old.crop((i * 96, 0, i * 96 + 96, 96)).getbbox()          # 예전 장의 가운데·발 높이(뛰어오르는 높이)를 그대로
    cx, bottom = (ob[0] + ob[2]) / 2, ob[3]
    h, w = a.shape[:2]; x0, y0 = round(cx - w / 2), bottom - h
    x0 = min(max(x0, 0), 96 - w); y0 = max(y0, 0)
    sheet.alpha_composite(Image.fromarray(a), (i * 96 + x0, y0)); boxes.append((x0, y0, w, h))
sheet.save(os.path.join(FX, 'char.png'), optimize=True)

# over fx_07: 예전 몸 둘레 빛 테두리를 지우고 새 몸(정면 장) 둘레에 다시 그림. 발밑 아래 섬광·먼지는 그대로
meta = json.load(open(os.path.join(FX, 'over.json')))
fr = next(f['frame'] for f in meta['frames'] if f['filename'] == 'fx_07')
ov = np.asarray(Image.open(os.path.join(BK, 'over.png')).convert('RGBA')).copy()
cell = ov[fr['y']:fr['y'] + fr['h'], fr['x']:fr['x'] + fr['w']]
OX, OY = 48, 28
def cmask(img, i):
    m = np.zeros(cell.shape[:2], bool); c = np.asarray(img)[:, i * 96:(i + 1) * 96, 3] > 0
    m[OY:OY + 96, OX:OX + 96] = c; return m
mo, mn = cmask(old, 7), cmask(sheet, 7)
foot = OY + 76 - 3
rows = np.zeros(cell.shape[:2], bool); rows[:foot] = True
cell[ndimage.binary_dilation(mo, iterations=3) & rows] = 0
r1 = ndimage.binary_dilation(mn, iterations=1) & ~mn & rows
r2 = ndimage.binary_dilation(mn, iterations=2) & ~ndimage.binary_dilation(mn, iterations=1) & rows
cell[r1] = (255, 255, 255, 255); cell[r2] = (255, 225, 90, 255)
ov[fr['y']:fr['y'] + fr['h'], fr['x']:fr['x'] + fr['w']] = cell
Image.fromarray(ov).save(os.path.join(FX, 'over.png'), optimize=True)
print('scale', round(s, 4), 'boxes', boxes)
