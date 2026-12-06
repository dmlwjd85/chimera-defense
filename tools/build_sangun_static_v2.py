#!/usr/bin/env python3
"""덱·지도용 산군 정지 도트(public/assets/dot/tiger_spirit.png)를 새 산군 대기 그림으로 — 2026-12-06.
기준 = art-src/gemini_dot/sangun_motion/frames/tiger_myth_idle_00.png (새 동작 시트의 대기 장).
예전 약속 그대로: 칸 101×108, 발밑 105줄, 기준점 x 50. 새 그림은 너비가 102px라 꼬리 끝 1px(맨 왼쪽 열 7칸)을
지우고 그 옆 열의 꼬리 끝을 바깥선 색으로 다시 칠함(꼬리 끝이 1px 짧아짐, 다른 칸은 그대로).
예전 파일: art-src/backup/tiger_spirit_dot_static_anthro_20261206/"""
import os, json
import numpy as np
from PIL import Image
from scipy import ndimage
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'art-src', 'gemini_dot', 'sangun_motion', 'frames', 'tiger_myth_idle_00.png')
FW, FH, FOOT, AX = 101, 108, 105, 50
a = np.asarray(Image.open(SRC).convert('RGBA')).copy()
ys, xs = np.where(a[..., 3] > 0); x0, x1, y1 = xs.min(), xs.max(), ys.max()
OUT = np.array([0x29, 0x1a, 0x1f, 255], np.uint8)
if x1 - x0 + 1 > FW:   # 꼬리 끝 한 열 지우고 바깥선 다시
    a[:, x0] = 0; x0 += 1
    al = a[..., 3] > 0
    edge = al & ~ndimage.binary_erosion(al, np.array([[0, 1, 0], [1, 1, 1], [0, 1, 0]], bool), border_value=0)
    edge[:, x0 + 3:] = False; a[edge] = OUT
crop = a[:, x0:x0 + FW]
cell = np.zeros((FH, FW, 4), np.uint8)
top = y1 - FOOT
cell[:] = crop[top:top + FH] if top + FH <= crop.shape[0] else np.pad(crop, ((0, top + FH - crop.shape[0]), (0, 0), (0, 0)))[top:top + FH]
cell[cell[..., 3] == 0] = 0
Image.fromarray(cell).save(os.path.join(ROOT, 'public', 'assets', 'dot', 'tiger_spirit.png'), optimize=True)
p = os.path.join(ROOT, 'public', 'data', 'dot', 'tiger_spirit.dot.json'); d = json.load(open(p))
d['note'] = 'tiger 신화급 도트(2026-12-06 새 산군: 네 발 주황 호랑이·금빛 불꽃 갈기, 새 동작 시트의 대기 장). 그림 1칸 = 화면 1px. 만든 도구 tools/build_sangun_static_v2.py, 예전 그림 art-src/backup/tiger_spirit_dot_static_anthro_20261206/'
d['palette'] = sorted({'#%02x%02x%02x' % tuple(p[:3]) for p in cell.reshape(-1, 4) if p[3]})
d['sets']['myth']['top'] = int(np.where(cell[..., 3].any(1))[0].min())
json.dump(d, open(p, 'w'), ensure_ascii=False, indent=1)
cx = (np.where(cell[..., 3].any(0))[0].min() + np.where(cell[..., 3].any(0))[0].max()) / 2
print('cell', cell.shape, 'foot row', np.where(cell[..., 3].any(1))[0].max(), 'body center x', cx, 'top', d['sets']['myth']['top'], 'colors', len(d['palette']))
