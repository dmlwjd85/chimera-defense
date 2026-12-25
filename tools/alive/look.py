"""표정: 입 벌리기(윗입술 선을 따라 아래턱을 내리고, 속은 붉게·혀·긴 송곳니 하나와 작은 앞니)와 눈 감기. 도트 한 칸씩 찍음"""
import numpy as np
from scipy.ndimage import distance_transform_edt
import dotimg as D
RED, PINK, WHITE = (0x8c, 0x26, 0x2c), (0xe0, 0x74, 0x78), (0xf6, 0xee, 0xe2)
def ensure(b, o, cols, want, tol=60):
    """색표(16색)에 want가 없으면, 가장 비슷한 두 색을 하나로 합치고 그 자리에 넣음"""
    w = np.array([2, 4, 3]) ** .5; C = np.array(cols, float) * w; q = np.array(want) * w; d = np.linalg.norm(C - q, axis=1)
    if d.min() < tol: return b, o, cols, int(d.argmin())
    if len(cols) < 31: cols = cols + [tuple(want)]; return b, o, cols, len(cols) - 1
    n = np.bincount(b[b >= 0].ravel(), minlength=len(cols)); best = None; keep = getattr(ensure, 'keep', set())
    for i in range(1, len(cols)):
        for j in range(i + 1, len(cols)):
            if i in keep or j in keep: continue
            s = np.linalg.norm(C[i] - C[j]) * (30 + min(n[i], n[j])) ** .5
            if best is None or s < best[0]: best = (s, i, j)
    _, i, j = best; a, k = (i, j) if n[i] >= n[j] else (j, i); b, o = b.copy(), o.copy(); b[b == k] = a; o[o == k] = a; cols = list(cols); cols[k] = tuple(want); keep.add(k); ensure.keep = keep; return b, o, cols, k
def line(pt):
    pt = [(int(round(x)), int(round(y))) for x, y in pt]; o = [pt[0]]
    for (x0, y0), (x1, y1) in zip(pt, pt[1:]): n = int(max(abs(x1 - x0), abs(y1 - y0), 1)); o += [(round(x0 + (x1 - x0) * i / n), round(y0 + (y1 - y0) * i / n)) for i in range(1, n + 1)]
    return o
def openmouth(b, L, head, pt, depth, ang, c, fang=3, big=False):
    """b 몸 칸판, L 부위판, head 머리 번호, pt 입꼬리→입 끝, depth 아래턱 두께, ang 내리는 각. c=(붉은 속, 혀, 흰색)"""
    H, W = b.shape; yy, xx = np.mgrid[0:H, 0:W]; pt = np.array(pt, float); px, py = pt[:, 0], pt[:, 1]; x0, y0 = pt[0]; x1 = px[-1]; up = np.interp(xx, px, py); t = np.clip((xx - x0) / max(1, x1 - x0), 0, 1)
    # 아래턱: 입술 선 아래로 일정한 두께(끝은 둥글게). 원화에 칸이 모자란 턱 끝은 가장 가까운 제 털색으로 채움
    th = depth * np.sqrt(np.clip(1.06 - np.clip((t - .55) / .45, 0, 1) ** 2, .1, 1)) * (.5 + .5 * np.minimum(1, t * 2.2)); jaw = (xx > x0) & (xx <= x1) & (yy > up) & (yy <= up + th); good = (b > 0) & jaw
    near = distance_transform_edt(~good, return_distances=False, return_indices=True); col = b[tuple(near)]
    a = np.radians(ang); cs, sn = np.cos(a), np.sin(a); dx, dy = xx - x0, yy - y0; sx, sy = np.round(x0 + dx * cs + dy * sn).astype(int), np.round(y0 - dx * sn + dy * cs).astype(int); ok = (sx >= 0) & (sx < W) & (sy >= 0) & (sy < H); mv = np.zeros_like(jaw); mv[ok] = jaw[sy[ok], sx[ok]]
    o = b.copy(); o[jaw & (b >= 0)] = np.where(xx[jaw & (b >= 0)] > x1 - 2, -1, b[jaw & (b >= 0)]); o[mv] = col[sy[mv], sx[mv]]
    low = y0 + (up - y0) * cs + dx * np.tan(a) * .98      # 내려간 아랫입술 선
    gap = (xx > x0) & (xx <= x1 + (0 if ang < 25 else -np.round((yy - up) * np.tan(a) * .5))) & (yy > up) & (yy < low); o[gap] = c[0]
    ton = gap & (yy >= low - max(1.2, ang * .07)) & (t > .25) & (t < .88); o[ton] = c[1]
    for x, y in line(pt): 
        if 0 <= y < H and 0 <= x < W and (b[y, x] >= 0): o[y, x] = 0
    q = [(x0 + (p[0] - x0) * cs - (p[1] - y0) * sn, y0 + (p[0] - x0) * sn + (p[1] - y0) * cs) for p in pt]
    for x, y in line([(round(u), round(v)) for u, v in q])[1:]:
        if 0 <= y < H and 0 <= x < W: o[y, x] = 0
    under = D.grow(mv) & ~mv & ~gap & (o > 0) & (yy > low + depth * .4) & (t > .3); o[under] = 0
    # 이빨: 위 송곳니 하나만 길게, 아래 작은 송곳니, 앞니 한 칸
    def tooth(x, n, s):
        for i in range(n):
            for w in ((0, 1) if i < n - 1 and n > 2 else (0,)):
                y = int(np.interp(x, px, py)) + 1 + i if s > 0 else int(round(low[0, 0] if 0 else np.interp(x, [u for u, _ in q], [v for _, v in q]))) - 1 - i
                if 0 <= y < H and 0 <= x + w < W and gap[y, x + w]: o[y, x + w] = c[2]
    sp = x1 - x0; g = int(np.max(low[:, int(min(W - 1, x0 + sp * .75))] - up[:, int(min(W - 1, x0 + sp * .75))]))
    if g >= 3: tooth(int(round(x0 + sp * .70)), min(fang, g - 1), 1); tooth(int(round(x0 + sp * .93)), 1, 1)
    if g >= 5: tooth(int(round(x0 + sp * .80 * cs)), min(2, fang - 1), -1)
    new = mv | gap | (o != b); return o, new & (o >= 0)
def closeeyes(b, eyes, hurt=False, u=1):
    """눈 자리를 둘레 털색으로 덮고 감은 눈 선 한 줄"""
    o = b.copy(); H, W = b.shape
    for x, y, rows in eyes:
        h, w = len(rows), max(map(len, rows)); m = np.zeros_like(b, bool)
        for j, r in enumerate(rows):
            for i, c in enumerate(r):
                if c != '.': m[y + j, x + i] = True
        ring = D.grow(m, 2 * u) & ~D.grow(m, u) & (b > 0); v = b[ring]; v = v[v > 0]
        if not len(v): continue
        m = D.grow(m, u - 1) & (b > 0); o[m] = np.bincount(v).argmax(); xs = [x + i for i in range(w)]; mid = y + h // 2
        for i, xx in enumerate(xs):
            k = i / max(1, w - 1); yy = mid + (round(1.4 * u * (1 - (2 * k - 1) ** 2)) if not hurt else round(abs(2 * k - 1) * 1.5) - 0)
            if m[:, xx].any() and b[yy, xx] >= 0: o[yy:yy + u, xx] = 0
    return o
