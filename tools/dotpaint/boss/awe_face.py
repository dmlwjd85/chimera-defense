# 보스의 기운(하늘을 덮는 거대한 얼굴) 굽기: python3 tools/dotpaint/boss/awe_face.py [보스 …]  (2026-12-28 "보스 연출에서도 완전 압도적인 힘")
# 새로 그리지 않고 보스 도트 한 장(portrait.py가 쓴 units/enemy-<보스>.png, 2026-12-29부터 새 원화)의 얼굴을 따서, 어두운 두세 색으로 눌러 찍고 가장자리를 점으로 흩뜨림.
# 나오는 것: public/assets/fx/awe/<보스>.webp = [얼굴 | 눈빛] 두 칸. 읽는 쪽 src/scenes/bossAwe.js, 자리 src/scenes/bossAweMeta.js
import json, sys, os
import numpy as np
from PIL import Image
ROOT = os.path.join(os.path.dirname(__file__), '..', '..', '..'); OUT = os.path.join(ROOT, 'public/assets/fx/awe'); os.makedirs(OUT, exist_ok=True)
# box 얼굴 자리(보스 그림 안의 자리 x0, y0, x1, y1. 옛 도트의 칸으로 적었고 새 도트는 그 2.25배) · ink 기운의 색(어두운 곳, 가운데, 밝은 곳) · eyes 눈 자리들 · eye 그 안에서 눈으로 볼 색 · glow 눈빛 색
cream = lambda r, g, b: (r > 215) & (g > 200)
F = {
  'boss_boar':   dict(box=(84, 0, 213, 152), ink=((14, 8, 20), (64, 26, 38), (190, 92, 74)), eyes=[(143, 64, 157, 78), (177, 68, 186, 78)], eye=lambda r, g, b: (r > 170) & (r > b * 1.5), glow=(255, 74, 48)),
  'boss_bat':    dict(box=(98, 0, 214, 112), ink=((14, 8, 34), (62, 32, 110), (190, 140, 236)), eyes=[(139, 47, 158, 63), (175, 49, 186, 61)], eye=cream, glow=(214, 150, 255)),
  'boss_shadow': dict(box=(28, 0, 152, 156), ink=((10, 6, 24), (52, 24, 92), (150, 92, 214)), eyes=[(78, 66, 132, 152)], eye=lambda r, g, b: (r > 175) & (b > 200), glow=(226, 128, 255)),
  'boss_bone':   dict(box=(122, 0, 220, 116), ink=((16, 10, 22), (78, 50, 74), (226, 200, 186)), eyes=[(150, 60, 206, 84)], eye=lambda r, g, b: (r > 150) & (r > g * 1.9) & (r > b * 1.9), glow=(255, 62, 62)),
  'boss_frost':  dict(box=(122, 0, 222, 142), ink=((8, 16, 42), (32, 74, 130), (168, 226, 255)), eyes=[(177, 76, 186, 85), (196, 78, 202, 86)], eye=lambda r, g, b: (g > 130) & (b > 160), glow=(110, 246, 255)),
  'boss_lich':   dict(box=(88, 76, 206, 176), ink=((6, 18, 14), (22, 78, 44), (146, 226, 130)), eyes=[(149, 112, 161, 121)], eye=lambda r, g, b: r > 150, glow=(140, 255, 96)),
  'boss_lava':   dict(box=(92, 0, 212, 142), ink=((20, 8, 8), (96, 34, 20), (232, 122, 58)), eyes=[(134, 62, 196, 90)], eye=lambda r, g, b: (r > 220) & (g > 110) & (b < 120), glow=(255, 176, 58)),
  'boss_witch':  dict(box=(92, 0, 210, 122), ink=((8, 18, 12), (34, 70, 36), (170, 214, 120)), eyes=[(152, 71, 166, 85), (181, 78, 190, 86)], eye=lambda r, g, b: ((r > 225) & (g > 225) & (b > 200)) | ((r > 180) & (g > 120) & (b < 80)), glow=(190, 255, 92)),
  'boss_knight': dict(box=(200, 106, 271, 208), ink=((10, 12, 30), (54, 60, 104), (206, 214, 240)), eyes=[(233, 166, 243, 177), (253, 168, 261, 176)], eye=lambda r, g, b: (b > 90) & (b > r * 1.05), glow=(130, 176, 255)),
  'boss_gate':   dict(box=(146, 5, 232, 91), ink=((16, 6, 20), (76, 26, 58), (188, 120, 150)), eyes=[(185, 46, 199, 59), (204, 53, 215, 63)], eye=lambda r, g, b: (r > 150) & (r > b * 1.4), glow=(255, 58, 74)),
  'boss_mole':   dict(box=(78, 0, 208, 146), ink=((18, 10, 10), (92, 52, 34), (224, 164, 110)), eyes=[(112, 40, 148, 66)], eye=lambda r, g, b: (b > 170) & (g > 120) & (r < 130), glow=(96, 214, 255)),
  'overlord':    dict(box=(76, 0, 198, 124), ink=((14, 8, 24), (70, 36, 84), (222, 206, 208)), eyes=[(133, 64, 145, 76), (152, 65, 162, 77)], eye=lambda r, g, b: ((b > 100) & (b > g * 1.5)) | ((r > 235) & (b > 235)), glow=(196, 92, 255)),
  'destroyer':   dict(box=(50, 0, 204, 156), ink=((18, 8, 12), (96, 34, 26), (246, 146, 60)), eyes=[(125, 79, 139, 87), (147, 81, 158, 88)], eye=lambda r, g, b: (r > 228) & (g > 200) & (b > 120), glow=(255, 176, 58)),
}
from scipy.ndimage import distance_transform_edt as edt, gaussian_filter as gauss
UP = 3.6 / 1.6      # 새 도트의 칸은 옛 도트의 2.25배
BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16 + 1 / 32
def epx(a):      # 도트 모서리를 살려 두 배
    h, w = a.shape[:2]; P = np.pad(a, ((1, 1), (1, 1), (0, 0)), mode='edge').astype(int); E = P[1:-1, 1:-1]; A = P[:-2, 1:-1]; B = P[1:-1, 2:]; C = P[1:-1, :-2]; D = P[2:, 1:-1]
    eq = lambda x, y: (np.abs(x - y).sum(-1) < 42)[..., None]; o = np.repeat(np.repeat(E, 2, 0), 2, 1)
    o[0::2, 0::2] = np.where(eq(C, A) & ~eq(C, D) & ~eq(A, B), A, E); o[0::2, 1::2] = np.where(eq(A, B) & ~eq(A, C) & ~eq(B, D), B, E)
    o[1::2, 0::2] = np.where(eq(D, C) & ~eq(D, B) & ~eq(C, A), C, E); o[1::2, 1::2] = np.where(eq(B, D) & ~eq(B, A) & ~eq(D, C), D, E); return o.astype(np.uint8)
def bake(name):
    q = F[name]; im = Image.open(f'{ROOT}/public/assets/units/enemy-{name}.png').convert('RGBA'); full, bb = im.size, im.getchannel('A').getbbox(); im = im.crop(bb); w, h = im.size; q = {**q, 'box': [round(v * UP) for v in q['box']], 'eyes': [[round(v * UP) for v in e] for e in q['eyes']]}; x0, y0, x1, y1 = q['box']; pad = 10
    c = Image.new('RGBA', (x1 - x0 + 2 * pad, y1 - y0 + 2 * pad)); src = im.crop((max(0, x0 - pad), max(0, y0 - pad), min(w, x1 + pad), min(h, y1 + pad))); c.paste(src, (max(0, pad - x0), max(0, pad - y0)))
    a = np.array(c); a[a[..., 3] < 128] = 0; H0, W0 = a.shape[:2]
    r, g, b = [a[..., i].astype(int) for i in range(3)]; box = np.zeros((H0, W0), bool)
    for ex0, ey0, ex1, ey1 in q['eyes']: box[ey0 - y0 + pad:ey1 - y0 + pad, ex0 - x0 + pad:ex1 - x0 + pad] = True
    m = q['eye'](r, g, b) & (a[..., 3] > 0) & box
    k = 1
    while H0 * k < 300: a = epx(a); m = np.repeat(np.repeat(m, 2, 0), 2, 1); k *= 2
    big = Image.fromarray(a); T = 330 / a.shape[0]; W, H = round(a.shape[1] * T), 330; a = np.array(big.resize((W, H), Image.LANCZOS if T < 1 else Image.NEAREST)).astype(float); m = gauss(np.array(Image.fromarray((m * 255).astype(np.uint8)).resize((W, H), Image.BILINEAR)).astype(float), .55 * k * T) > 112
    al = a[..., 3] / 255; L = (a[..., 0] * .3 + a[..., 1] * .59 + a[..., 2] * .11) / 255; v = L[al > .5]; lo, hi = np.percentile(v, 6), np.percentile(v, 97); L = np.clip((L - lo) / max(.05, hi - lo), 0, 1)
    yy, xx = np.mgrid[0:H, 0:W]; by = BAYER[yy % 4, xx % 4]; tones = np.clip(np.floor(L * 4 + (by - .5) * .55), 0, 4) / 4      # 다섯 단계, 사이는 점으로
    d0, d1, d2 = [np.array(t, float) * f for t, f in zip(q['ink'], (1, .92, .66))]; t = tones[..., None]; col = np.where(t < .5, d0 + (d1 - d0) * t * 2, d1 + (d2 - d1) * (t - .5) * 2)
    # 가장자리로 갈수록 점으로 흩어짐: 아래와 뒤통수 쪽은 넓게
    u = (xx / W - .56) / .60; w2 = (yy / H - .46) / .62; R = np.sqrt(u * u + w2 * w2); fade = np.clip((1.02 - R) / .42, 0, 1) * np.clip((1.04 - yy / H) / .30, 0, 1); keep = (al > .5) & (fade > by)
    out = np.zeros((H, W * 2, 4), np.uint8); out[..., :W, :3] = col; out[..., :W, 3] = keep * 255
    # 눈빛: 눈은 그대로, 둘레로 점점 성긴 점
    dist = edt(~m) if m.any() else np.full((H, W), 99.); core = m; halo = (dist < 17) & ((1 - dist / 17) * .62 > by) & ~core; ge = np.zeros((H, W, 4), np.uint8); g3 = np.array(q['glow']); ge[halo] = [*(g3 * .62).astype(int), 255]; near = (dist < 4) & ~core; ge[near] = [*g3, 255]; inner = edt(m) > 3.2; ge[core] = [*g3, 255]; ge[inner] = [255, 255, 255, 255]; out[:, W:] = ge
    p = f'{OUT}/{name}.webp'; Image.fromarray(out).save(p, lossless=True, quality=100, method=6); print(name, (W, H), 'x%d' % k, int(m.sum()), f'{os.path.getsize(p) // 1024}KB'); ys, xs = np.nonzero(m); at = lambda v, i: round(min(1, max(0, (bb[i] + v) / full[i])), 3); return [W, H, round(float(xs.mean() / W), 3), round(float(ys.mean() / H), 3), at(x0, 0), at(y0, 1), at(x1, 0), at(y1, 1)]
if __name__ == '__main__':
    names = sys.argv[1:] or list(F); M = {n: bake(n) for n in names}
    if not sys.argv[1:]: open(f'{ROOT}/src/scenes/bossAweMeta.js', 'w').write('// tools/dotpaint/boss/awe_face.py가 씀: 보스의 기운 그림 한 칸의 크기와 눈의 가운데, 그리고 초상화(units/enemy-<보스>.png)에서 얼굴 자리[너비, 높이, 눈 x, 눈 y, 얼굴 x0, y0, x1, y1(0~1)]. 파일은 [얼굴 | 눈빛] 두 칸\nexport default ' + json.dumps(M) + ';\n')
