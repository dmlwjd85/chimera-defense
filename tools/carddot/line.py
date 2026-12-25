"""원화 → 도트 두 번째 방식(2026-12-25 "얼굴이 뭉개진 것들이 많다"): 털결은 걷어 면을 깨끗하게, 그림의 선(얼굴 테두리·코·입·팔과 몸 사이)은 한 칸짜리 선으로 살림"""
import numpy as np, cv2
from scipy.ndimage import label, binary_dilation
from skimage.morphology import skeletonize
import dot
def flats(im, m, sub, k=1.0):
    """털결 지우기: 테두리는 두고 면만 고르게(양방향 흐림을 여러 번)"""
    a = im.clip(0, 255).astype(np.uint8); lab = cv2.cvtColor(a, cv2.COLOR_RGB2LAB)
    for _ in range(3): lab = cv2.bilateralFilter(lab, 0, 14 * k, sub * .55)
    return cv2.cvtColor(lab, cv2.COLOR_LAB2RGB).astype(np.float32)
def lines(im, m, H, W, sub, hi=9., lo=5., keep=4, face=None):
    """칸마다 선의 세기 → 한 칸 너비 선. face=(x0,y0,x1,y1) 안에서는 더 약하고 짧은 선도 살림. 돌려줌: 선 칸(1 보통, 2 진함)"""
    L = cv2.cvtColor((im / 255).astype(np.float32), cv2.COLOR_RGB2LAB)[..., 0]; L = cv2.GaussianBlur(L, (0, 0), sub * .11); bg = np.where(m > .5, L, 100)
    kr = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (int(sub * 1.6) | 1,) * 2); bh = cv2.morphologyEx(bg.astype(np.float32), cv2.MORPH_CLOSE, kr) - bg; bh[m < .5] = 0
    inn = cv2.erode((m > .5).astype(np.uint8), np.ones((3, 3), np.uint8), iterations=int(sub * .8)) > 0; bh = np.where(inn, bh, 0)
    b = cv2.boxFilter(bh, -1, (max(2, int(sub * .5)),) * 2); c = b.reshape(H, sub, W, sub).transpose(0, 2, 1, 3).reshape(H, W, -1).max(-1)
    # 선 가운데만: 네 방향으로 이웃보다 센 칸
    p = np.pad(c, 1); nm = np.zeros_like(c, bool)
    for (y1, x1) in ((0, 1), (1, 0), (1, 1), (1, -1)): nm |= (c >= p[1 + y1:H + 1 + y1, 1 + x1:W + 1 + x1]) & (c > p[1 - y1:H + 1 - y1, 1 - x1:W + 1 - x1])
    th, tl = np.full((H, W), hi), np.full((H, W), lo); n = np.full((H, W), keep)
    if face: x0, y0, x1, y1 = face; th[y0:y1, x0:x1] *= .72; tl[y0:y1, x0:x1] *= .72; n[y0:y1, x0:x1] = 2
    w = nm & (c > tl); lb, k = label(w, np.ones((3, 3))); o = np.zeros((H, W), int)
    for i in range(1, k + 1):
        q = lb == i
        if (c[q] > th[q]).any() and q.sum() >= n[q].min(): o[q] = 1
    s = skeletonize(o > 0); o = np.where(s, 1, 0); o[(o > 0) & (c > hi * 1.9)] = 2; return o, c
def dots(a, al, H, n=15, must=(), keep=0, sub=8, line=2, thin=False, face=None, hi=9., lo=5., smooth=1.0, small=4, ink=2.4, seed=3):
    h, w = al.shape; W = round(w * H / h); im = cv2.resize(a, (W * sub, H * sub), interpolation=cv2.INTER_AREA); m = cv2.resize(al, (W * sub, H * sub), interpolation=cv2.INTER_AREA)
    fl = flats(im, m, sub, smooth); pal = dot.palette(fl, m, n, seed=seed, must=must); P = dot.lab(pal); Q = P.copy(); L = dot.lab(fl)
    d = ((L[:, None, :] - P[None]) ** 2 * (1, 1.3, 1.3)).sum(-1); d[:, len(pal) - keep:] = 1e9; idx = d.argmin(1).reshape(H * sub, W * sub)
    b = idx.reshape(H, sub, W, sub).transpose(0, 2, 1, 3).reshape(H, W, -1); mb = m.reshape(H, sub, W, sub).transpose(0, 2, 1, 3).reshape(H, W, -1); cnt = np.stack([((b == i) * mb).sum(-1) for i in range(len(pal))], -1)
    full = mb.mean(-1) >= (.34 if thin else .5)
    for _ in range(0 if thin else 2): q = np.pad(full.astype(int), 1); nb = q[:-2, 1:-1] + q[2:, 1:-1] + q[1:-1, :-2] + q[1:-1, 2:]; full &= nb >= 2
    lb, _ = label(full, np.ones((3, 3))); c = np.bincount(lb.ravel()); c[0] = 0; full = lb == c.argmax(); o = np.where(full, cnt.argmax(-1), -1); o = dot.tidy(o, P, small)
    ln, s = lines(im, m, H, W, sub, hi, lo, face=face); ln[~full] = 0; use = np.arange(len(pal) - keep)
    for y, x in zip(*np.nonzero(ln)):
        c0 = P[o[y, x]] if o[y, x] >= 0 else P[0]; drop = 16 + min(34, s[y, x] * ink * .8); tL = c0[0] - drop
        if tL < 21 or (ln[y, x] == 2 and c0[0] < 48): o[y, x] = 0; continue
        dd = np.abs(P[use, 0] - tL) + .45 * np.linalg.norm(P[use, 1:] - c0[1:], axis=1); dd[P[use, 0] > c0[0] - 8] += 60; o[y, x] = use[dd.argmin()]
    g = np.pad(full, line); pad = g.copy()
    for _ in range(line): r = g.copy(); r[1:] |= g[:-1]; r[:-1] |= g[1:]; r[:, 1:] |= g[:, :-1]; r[:, :-1] |= g[:, 1:]; g = r
    o = np.pad(o, line, constant_values=-1); o[g & ~pad] = 0; return dot.rim(o, P), pal
