"""키메라 카드 4장 묶음(2×2, 단색 배경)을 한 마리씩 떼어 art-src/card_art/chimera/<id>.webp 로.
쓰는 법: python3 tools/carddot/sheet.py <받은 그림.png> <green|magenta|cyan> <id 왼위> <오위> <왼아래> <오아래>"""
import os, sys; import numpy as np; from PIL import Image; from scipy.ndimage import label, binary_dilation
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
def split(path, key, ids):
    im = Image.open(path).convert('RGB'); a = np.asarray(im).astype(int); r, g, b = a[..., 0], a[..., 1], a[..., 2]; fg = (g - np.maximum(r, b) if key == 'green' else np.minimum(g, b) - r if key == 'cyan' else np.minimum(r, b) - g) < 60; lb, n = label(fg, np.ones((3, 3))); H, W = fg.shape; bg = np.array({'green': [0, 255, 0], 'cyan': [0, 255, 255]}.get(key, [255, 0, 255])); c = np.bincount(lb.ravel()); c[0] = 0; big = [i for i in np.argsort(-c) if c[i] > .004 * H * W]; out = os.path.join(ROOT, 'art-src', 'card_art', 'young' if ids[0].endswith(('_baby', '_teen')) else 'foe' if ids[0].startswith('en_') else 'chimera'); ids = [i[3:] if i.startswith('en_') else i for i in ids]; os.makedirs(out, exist_ok=True); used = {}
    for i in big:
        ys, xs = np.nonzero(lb == i); q = (ys.mean() > H / 2) * 2 + (xs.mean() > W / 2)
        if q in used: continue      # 한 칸에서 가장 큰 덩어리가 그 키메라(물표 별 따위는 버림)
        used[q] = i
        if q >= len(ids): continue
        y0, y1, x0, x1 = max(0, ys.min() - 12), min(H, ys.max() + 13), max(0, xs.min() - 12), min(W, xs.max() + 13); m = binary_dilation(lb == i, iterations=5)[y0:y1, x0:x1]; p = np.where(m[..., None], a[y0:y1, x0:x1], bg).astype(np.uint8); p = np.pad(p, ((6, 6), (6, 6), (0, 0)), constant_values=0); p[:6] = bg; p[-6:] = bg; p[:, :6] = bg; p[:, -6:] = bg; Image.fromarray(p).save(os.path.join(out, ids[q] + '.webp'), quality=94, method=6); print(ids[q], p.shape[1], p.shape[0], '잘림' if ys.min() < 3 or xs.min() < 3 or ys.max() > H - 4 or xs.max() > W - 4 else '')
if __name__ == '__main__': split(sys.argv[1], sys.argv[2], sys.argv[3:7])
