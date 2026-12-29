"""카드 원화(단색 배경) → 게임 도트. 원화를 먼저 정해진 색으로 나눈 뒤 칸마다 가장 많은 색을 고르고(섞인 색 없음), 먹선은 조금만 걸쳐도 살림.
쓰는 법: python3 dot.py <원화.png> <칸 높이> <나갈 파일.png> [--flip] [--key green|magenta]"""
import sys, numpy as np, cv2
from PIL import Image
from scipy.ndimage import label, binary_dilation, binary_erosion, distance_transform_edt
INK = (0x29, 0x1a, 0x1f)
def cut(path, key='green', flip=False, thin=False, tol=12):
    """배경 빼기: 배경색이 이긴 만큼을 투명으로 보고, 가장자리에 물든 배경색을 걷음. tol = 이만큼까지는 그림의 색(초록 띠처럼 배경과 닮은 색이 있을 때 크게)"""
    a = np.asarray(Image.open(path).convert('RGB')).astype(np.float32); r, g, b = a[..., 0], a[..., 1], a[..., 2]
    over = {'green': g - np.maximum(r, b), 'red': r - np.maximum(g, b), 'magenta': np.minimum(r, b) - g, 'mag': np.minimum(r, b) - g, 'cyan': np.minimum(g, b) - r}[key]
    al = np.clip(1 - (over - tol) / 90, 0, 1); al[over < tol] = 1; near = binary_dilation(al < .5, iterations=max(2, round(a.shape[0] / 120))); m = over > tol if tol > 12 else np.where(near, over > 0, over > 25)      # 몸 안쪽의 보라·풀빛 그늘은 그대로 둠
    if key == 'green': a[..., 1] = np.where(m, np.minimum(g, np.maximum(r, b)), g)
    elif key == 'red': a[..., 0] = np.where(m, np.minimum(r, np.maximum(g, b)), r)
    elif key in ('mag', 'cyan'):      # (하늘빛 배경은 풀빛과 보랏빛이 함께 있는 졸개용) 자주 배경의 회색·갈색·흰 짐승: 물든 칸은 가장 가까운 멀쩡한 털색으로 메움
        dd = distance_transform_edt(al >= .5); iy, ix = distance_transform_edt((dd < 8) | (al < 1), return_distances=False, return_indices=True); bad = near & ((over > 3) | ((dd < 8) & (a.max(2) > 110) & (over - over[iy, ix] > 10)))
        iy, ix = distance_transform_edt(bad | (al < 1), return_distances=False, return_indices=True); a = np.where(bad[..., None], a[iy, ix], a)
    else: a[..., 0] = np.where(m, np.minimum(r, g * .95), r); a[..., 2] = np.where(m, np.minimum(b, g * .6), b)      # 자주 배경은 초록 짐승용 → 물든 곳을 짙은 풀색으로
    k = max(1, round(a.shape[0] / 918 * (1 if thin else 3))); al = np.where(binary_erosion(al > .5, iterations=k), al, 0)      # 원화 가장자리의 밝은 테두리빛 깎기
    lb, n = label(al > .5, np.ones((3, 3))); c = np.bincount(lb.ravel()); c[0] = 0; al = np.where(binary_dilation(lb == c.argmax(), iterations=2), al, 0)      # 가장 큰 덩어리만(물표·먼지 빼기)
    ys, xs = np.nonzero(al > .5); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1; a, al = a[y0:y1, x0:x1], al[y0:y1, x0:x1]
    if flip: a, al = a[:, ::-1], al[:, ::-1]
    return a.copy(), al.copy()
def pop(a, al, amt=.6, sat=1.08):
    """밝고 어두움을 넓혀 작은 도트에서도 덩어리가 읽히게(어두운 털 짐승용으로 특히 필요)"""
    L = cv2.cvtColor(a.astype(np.float32) / 255, cv2.COLOR_RGB2LAB); v = L[..., 0][al > .9]; lo, hi = np.percentile(v, (3, 97)); n = 10 + (L[..., 0] - lo) / max(1, hi - lo) * 78; L[..., 0] = np.clip(L[..., 0] * (1 - amt) + n * amt, 0, 100); L[..., 1:] *= sat
    return np.clip(cv2.cvtColor(L, cv2.COLOR_LAB2RGB) * 255, 0, 255)
def lab(c): return cv2.cvtColor((np.asarray(c, np.float32).reshape(-1, 1, 3) / 255), cv2.COLOR_RGB2LAB).reshape(-1, 3)
def palette(a, al, n=15, seed=3, must=()):
    """원화에서 색 n개(먹색 따로). must = 꼭 넣을 색(혀·눈처럼 좁지만 중요한 색)"""
    px = a[binary_erosion(al > .9, iterations=3)]; L = lab(px); hold = [np.array(m, np.float32) for m in must]; k = n - len(hold)
    # 넓은 털색이 색을 다 차지하지 않게: 색 칸마다 많아도 제곱근만큼만 셈
    q = np.round(L / 6).astype(int); u, inv, c = np.unique(q, axis=0, return_inverse=True, return_counts=True); inv = inv.ravel(); m = np.stack([np.bincount(inv, L[:, i]) / c for i in range(3)], 1); w = np.sqrt(c); rg = np.random.default_rng(seed); ok = lab(INK)[0]
    keep = np.linalg.norm(m - ok, axis=1) > 9; m, w = m[keep], w[keep]
    if hold: d = np.min([np.linalg.norm(m - lab(h)[0], axis=1) for h in hold], 0); m, w = m[d > 7], w[d > 7]
    C = [m[w.argmax()]]
    while len(C) < k: d = np.min([((m - x) ** 2).sum(1) for x in C], 0) * w; C.append(m[d.argmax()])
    C = np.array(C)
    for _ in range(40): d = ((m[:, None] - C[None]) ** 2).sum(-1).argmin(1); C = np.array([np.average(m[d == i], 0, w[d == i]) if (d == i).any() else C[i] for i in range(k)])
    rgb = (cv2.cvtColor(C.reshape(-1, 1, 3).astype(np.float32), cv2.COLOR_LAB2RGB).reshape(-1, 3) * 255).round().clip(0, 255); return np.vstack([[INK], rgb, *[h[None] for h in hold]]).astype(np.uint8)
def dots(a, al, pal, H, inkw=1.1, line=2, sub=8, sharp=.6, small=3, keep=0, thin=False, edge=0):
    """칸 높이 H인 도트 색 번호판(-1 = 비움). line = 바깥 외곽선 칸 수, keep = 색표 맨 뒤 몇 색은 손으로 찍을 때만(눈 색)"""
    h, w = al.shape; W = round(w * H / h); im = cv2.resize(a, (W * sub, H * sub), interpolation=cv2.INTER_AREA); m = cv2.resize(al, (W * sub, H * sub), interpolation=cv2.INTER_AREA)
    if sharp: im = np.clip(im + sharp * (im - cv2.GaussianBlur(im, (0, 0), sub * .7)), 0, 255)
    P = lab(pal); L = lab(im); Q = P[:len(pal) - keep]; idx = np.concatenate([((c[:, None, :] - Q[None]) ** 2 * np.float32((1, 1.3, 1.3))).sum(-1).argmin(1).astype(np.int16) for c in np.array_split(L, max(1, len(L) // 400000))]).reshape(H * sub, W * sub)
    b = idx.reshape(H, sub, W, sub).transpose(0, 2, 1, 3).reshape(H, W, -1); mb = m.reshape(H, sub, W, sub).transpose(0, 2, 1, 3).reshape(H, W, -1); cnt = np.stack([((b == i) * mb).sum(-1) for i in range(len(pal))], -1); dk = [i for i in range(len(pal)) if P[i, 0] < 24]
    for i in dk: cnt[..., i] *= inkw
    full = mb.mean(-1) >= (.34 if thin else .5)      # thin = 더듬이·곤충 다리처럼 가는 곳이 끊기지 않게
    for _ in range(0 if thin else 2): q = np.pad(full.astype(int), 1); nb = q[:-2, 1:-1] + q[2:, 1:-1] + q[1:-1, :-2] + q[1:-1, 2:]; full &= nb >= 2      # 털끝 한 칸 가시 빼기
    if edge:      # 원화의 가는 선(귀·얼굴 테두리)이 묻히는 흰 짐승용: 선이 지나는 칸을 한 단계 어두운 색으로
        g = L[:, 0].reshape(H * sub, W * sub).astype(np.float32); k = np.ones((sub, sub), np.uint8); cl = cv2.morphologyEx(g, cv2.MORPH_CLOSE, k); bh = (cl - g).reshape(H, sub, W, sub).mean((1, 3)); base = cv2.resize(cl, (W, H), interpolation=cv2.INTER_AREA)
        C = np.stack([cv2.resize(L[:, i].reshape(H * sub, W * sub), (W, H), interpolation=cv2.INTER_AREA) for i in (1, 2)], -1); ln = (bh > edge) & full & (base > 55) & (np.linalg.norm(C, axis=-1) < 20); tgt = np.maximum(base - 14 - bh * 2, 28); Q = P[:len(pal) - keep]
        di = np.abs(Q[None, None, :, 0] - tgt[..., None]) + .5 * np.linalg.norm(Q[None, None, :, 1:] - C[:, :, None], axis=-1); pick = di.argmin(-1); cnt[ln] = 0; cnt[ln, pick[ln]] = 99
    lb, n = label(full, np.ones((3, 3))); c = np.bincount(lb.ravel()); c[0] = 0; full = lb == c.argmax()      # 몸에서 떨어진 조각 0개
    o = np.where(full, cnt.argmax(-1), -1); o = tidy(o, P, small); g = np.pad(full, line); pad = g.copy()
    for t in range(line): r = g.copy(); r[1:] |= g[:-1]; r[:-1] |= g[1:]; r[:, 1:] |= g[:, :-1]; r[:, :-1] |= g[:, 1:]; g = r
    o = np.pad(o, line, constant_values=-1); o[g & ~pad] = 0; return rim(o, P)
def rim(o, P, n=6):
    """외곽선에 붙은 밝은 부스러기(원화의 테두리빛 찌꺼기)를 안쪽 색으로"""
    lt = (o > 0) & (P[np.maximum(o, 0), 0] > 72); lb, k = label(lt, np.ones((3, 3))); s = np.bincount(lb.ravel()); e = np.pad(o, 1, constant_values=-1); near = np.zeros_like(lt)
    for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)): near |= e[1 + dy:e.shape[0] - 1 + dy, 1 + dx:e.shape[1] - 1 + dx] == 0
    for i in range(1, k + 1):
        m = lb == i
        if s[i] > n or (near & m).sum() < max(1, s[i] * .5): continue
        z = o[binary_dilation(m, np.ones((3, 3))) & ~m]; z = z[z > 0]
        if len(z): o[m] = np.bincount(z).argmax()
    return o
def tidy(o, P, n):
    """외딴 칸(같은 색 이웃이 n칸 미만)은 둘레에서 가장 비슷한 색으로"""
    for _ in range(2):
        for c in np.unique(o[o >= 0]):
            lb, k = label(o == c, np.ones((3, 3))); s = np.bincount(lb.ravel()); s[0] = 9999
            for y, x in zip(*np.nonzero((s < n)[lb])):
                z = o[max(0, y - 1):y + 2, max(0, x - 1):x + 2].ravel(); z = z[(z >= 0) & (z != c)]
                if len(z): u, q = np.unique(z, return_counts=True); dd = np.linalg.norm(P[u] - P[c], axis=1); far = dd.min() > 45; o[y, x] = c if far and s[lb[y, x]] > 1 else u[(dd - q * 4).argmin()]
    return o
def eye(o, pal, x, y, rows, col):
    """눈은 칸이 몇 개뿐이라 손으로 찍음. rows = 글자 그림(. = 그대로), col = {글자: 색}. (x, y) = 왼쪽 위 칸"""
    P = lab(pal)
    for j, r in enumerate(rows):
        for i, c in enumerate(r):
            if c != '.': o[y + j, x + i] = np.linalg.norm(P - lab(col[c])[0], axis=1).argmin()
    return o
def paint(o, pal): im = np.zeros((*o.shape, 4), np.uint8); k = o >= 0; im[k, :3] = pal[o[k]]; im[k, 3] = 255; return Image.fromarray(im)
if __name__ == '__main__':
    p, H, out = sys.argv[1], int(sys.argv[2]), sys.argv[3]; key = sys.argv[sys.argv.index('--key') + 1] if '--key' in sys.argv else 'green'; a, al = cut(p, key, '--flip' in sys.argv); pal = palette(a, al); o = dots(a, al, pal, H); im = paint(o, pal); im.save(out); print(im.size, ['#%02x%02x%02x' % tuple(c) for c in pal])
