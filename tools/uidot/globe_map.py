"""도트 지구본의 땅 지도: public/data/globe.json(Natural Earth 대륙 다각형) → public/assets/ui/globe-map.png(512×256)
  R = 땅 종류×16 + 밝기(0~15), G = 대륙 번호, B = 구름 짙기. 땅 종류: 0 바다 · 1 초원 · 2 숲 · 3 사막 · 4 사바나 · 5 눈 · 6 산"""
import json, os, numpy as np, cairocffi as cairo; from PIL import Image; from scipy.ndimage import distance_transform_edt as edt, gaussian_filter as gf
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); W, H, Q = 512, 256, 4
G = json.load(open(os.path.join(ROOT, 'public/data/globe.json'))); C = ['eurasia', 'america', 'africa', 'oceania', 'antarctica']; cov = np.zeros((5, H, W), np.float32)
for i, c in enumerate(C):
    im = cairo.ImageSurface(cairo.FORMAT_A8, W * Q, H * Q); x = cairo.Context(im); x.scale(W * Q / 360, H * Q / 180)
    for p in G['polys']:
        if p['c'] != c: continue
        for ox in (-360, 0, 360):
            q = [list(a) for a in p['p']]
            for k in range(1, len(q)):
                while q[k][0] - q[k - 1][0] > 180: q[k][0] -= 360
                while q[k][0] - q[k - 1][0] < -180: q[k][0] += 360
            x.move_to(q[0][0] + 180 + ox, 90 - q[0][1]); [x.line_to(a + 180 + ox, 90 - b) for a, b in q[1:]]; x.close_path()
        x.fill()
    im.flush(); a = np.frombuffer(im.get_data(), np.uint8).reshape(H * Q, im.get_stride())[:, :W * Q].astype(np.float32) / 255; cov[i] = a.reshape(H, Q, W, Q).mean((1, 3))
cov[4, int(H * (90 + 84) / 180):] = 1
land = cov.sum(0) >= .45; cid = np.where(land, cov.argmax(0) + 1, 0); lon, lat = np.meshgrid((np.arange(W) + .5) / W * 360 - 180, 90 - (np.arange(H) + .5) / H * 180); r = np.random.default_rng(4)
def noise(s, seed): n = np.random.default_rng(seed).normal(size=(H, W)); n = gf(n, s, mode=('nearest', 'wrap')); return n / np.abs(n).max()
n1, n2, n3 = noise(9, 1), noise(3.2, 2), noise(1.2, 3)
def blob(x, y, a, b, rot=0): t = np.radians(rot); dx, dy = lon - x, lat - y; u, v = dx * np.cos(t) + dy * np.sin(t), -dx * np.sin(t) + dy * np.cos(t); return np.exp(-(u / a) ** 2 - (v / b) ** 2)
des = sum(blob(*b) for b in ((8, 23, 26, 9), (45, 23, 13, 8), (62, 32, 9, 5), (72, 27, 5, 4), (60, 42, 13, 5), (88, 41, 14, 5), (104, 42, 11, 5), (20, -24, 7, 6), (133, -25, 17, 8), (-110, 32, 9, 6), (-116, 40, 5, 4), (-69, -22, 3, 7), (-68, -44, 4, 7), (47, 6, 5, 6)))
sav = sum(blob(*b) for b in ((10, 11, 30, 4), (30, -8, 13, 13), (36, 3, 6, 9), (-48, -13, 12, 9), (-62, -26, 8, 8), (134, -17, 18, 4), (147, -26, 5, 8), (78, 20, 7, 8), (-101, 38, 7, 10), (-100, 23, 5, 5)))
fst = sum(blob(*b) for b in ((-62, -4, 13, 9), (21, 0, 11, 6), (108, 2, 26, 9), (102, 18, 9, 8), (-85, 13, 7, 6), (100, 60, 60, 6), (-95, 55, 36, 6), (30, 60, 22, 6), (-80, 38, 7, 8), (113, 27, 9, 5), (138, 37, 6, 6), (10, 48, 10, 5), (8, 7, 13, 2.4)))
mt = np.zeros((H, W))
for L, w in (([(-70, 10), (-78, 0), (-76, -12), (-69, -20), (-70, -35), (-73, -50)], 2.6), ([(-150, 63), (-128, 58), (-118, 50), (-110, 42), (-106, 34), (-102, 22), (-92, 15)], 3.2), ([(70, 37), (76, 34), (84, 29), (92, 28), (98, 26)], 3.2), ([(78, 36), (90, 34), (100, 34)], 4), ([(72, 41), (82, 43), (90, 48), (100, 51), (112, 54), (125, 57), (140, 64)], 2.6), ([(6, 45), (12, 47), (20, 47), (25, 45)], 1.8), ([(59, 52), (60, 60), (64, 67)], 1.7), ([(-8, 32), (0, 34), (8, 36)], 1.7), ([(36, 13), (38, 8), (36, 0), (34, -6)], 2.4), ([(28, -30), (30, -26)], 1.8), ([(146, -37), (150, -30), (146, -18)], 1.6), ([(40, 42), (48, 41), (52, 36), (58, 30)], 2.4), ([(169, -44), (173, -41)], 1.4), ([(-40, 62), (-40, 78)], 8)):
    for a, b in zip(L, L[1:]): dx, dy = b[0] - a[0], b[1] - a[1]; u = np.clip(((lon - a[0]) * dx + (lat - a[1]) * dy) / (dx * dx + dy * dy), 0, 1); mt = np.maximum(mt, np.exp(-(((lon - a[0] - u * dx) ** 2 + (lat - a[1] - u * dy) ** 2) / (w * w))))
mt *= np.clip(.62 + .75 * noise(1.5, 21) + .5 * noise(.8, 22) + .3 * n2, 0, 1.1); al = np.abs(lat); mat = np.full((H, W), 1); mat[fst + .25 * n2 > .5] = 2; mat[sav + .25 * n2 > .5] = 4; mat[des + .22 * n2 > .5] = 3; hi = mt > .40; mat[hi] = 6; mat[(al > 66 + 5 * n1 + 2.5 * n2) | (hi & (mt > .74) & (al > 22)) | ((lon > -58) & (lon < -18) & (lat > 60) & (cid == 2))] = 5; mat[cid == 5] = 5; mat[~land] = 0
h = np.where(land, .25 + mt * 1.3 + .22 * n2 + .12 * n3, 0); gy, gx = np.gradient(gf(h, .7)); lit = -(gx * -.7 + gy * -.8)
d = edt(np.pad(~land, 24, mode='wrap'))[24:-24, 24:-24]; t = np.where(land, 7.4 + 13 * lit + 1.8 * n2 + 1.4 * n3, np.clip(9.5 - 1.5 * np.sqrt(np.maximum(d - 1, 0)) + 1.6 * n1 + .6 * n2, 2.5, 11)); t[(~land) & (d <= 1.01)] = 13; e = land & (edt(np.pad(land, 24, mode='wrap'))[24:-24, 24:-24] <= 1.01); t[e] -= 2.6; t[(mat == 3)] += 1; ice = (~land) & (al > 74 + 5 * n2); mat[ice] = 5; t[ice] = 9
sx = np.random.default_rng(9).normal(size=(H, W)); a_ = gf(sx, (2.2, 9), mode=('nearest', 'wrap')); a_ /= np.abs(a_).max(); sw = a_ * .75 + noise(2, 10) * .25 + noise(12, 11) * .35; sw = np.sin(lat / 11 + 2.4 * noise(16, 12) * 2) * .25 + sw; sw += .16 * noise(1.1, 14); cl = np.clip((sw - .16) * 3.4, 0, 1)
out = np.stack([(mat * 16 + np.clip(t, 0, 15).astype(int)), cid, (cl * 255).astype(int)], -1).astype(np.uint8); p = os.path.join(ROOT, 'public/assets/ui/globe-map.png'); Image.fromarray(out).save(p, optimize=True); print(os.path.getsize(p) // 1024, 'KB', {c: int((cid == i + 1).sum()) for i, c in enumerate(C)})
