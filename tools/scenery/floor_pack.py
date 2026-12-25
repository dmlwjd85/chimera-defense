"""바뀌는 바닥 조각 묶기: /tmp/bg/<그림>.png(늘 있는 모습)와 <그림>@0·1·2.png(그 단계 모습)를 비교해 달라진 자리만 떼어 한 장으로 모음.
만들기: for m in base 0 1 2; FLOOR=$m python3 tools/scenery/<그림>.py  →  python3 tools/scenery/floor_pack.py [public 폴더] [그림…]  →  node tools/pack-art.mjs
나오는 것: assets/bg/floor/<그림>.webp(폰용 반쪽은 assets/m/…), 자리표 src/scenes/floorMeta.js, manifest의 floor-<그림>"""
import json, sys, cv2, numpy as np
from pathlib import Path
from PIL import Image
from floor import ROOT, STAGES, BANKS, PX, W, H, lane, lean, fbm, hx, X, Y
ALL = list(STAGES); A = sys.argv[1:]; PUB = Path(A.pop(0)) if A and '/' in A[0] else Path(ROOT) / 'public'; ARTS = A or ALL; META = Path(ROOT) / 'src/scenes/floorMeta.js'
def cells(p): return np.array(Image.open(p).convert('RGB'))[::2, ::2]
def cut(a, b, box):
    """바뀐 칸만 남긴 조각. 흩어진 부스러기는 버리고 속은 메움"""
    x0, y0, x1, y1 = [int(v) for v in box]; p, q = a[y0:y1, x0:x1].astype(int), b[y0:y1, x0:x1].astype(int); m = (np.abs(p - q).max(-1) > 13).astype(np.uint8); k = np.ones((3, 3), np.uint8); m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8)); n, lb, st, _ = cv2.connectedComponentsWithStats(m, connectivity=8)
    for i in range(1, n):
        if st[i, cv2.CC_STAT_AREA] < 60: m[lb == i] = 0
    if not m.any(): return None
    m = cv2.dilate(m, k); inv = 1 - m; n, lb, st, _ = cv2.connectedComponentsWithStats(inv, connectivity=4)
    for i in range(1, n):
        if st[i, cv2.CC_STAT_AREA] < 160: m[lb == i] = 1
    ys, xs = np.nonzero(m); u0, u1, v0, v1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1; o = np.dstack([b[y0:y1, x0:x1], m * 255]).astype(np.uint8); o[m == 0] = 0; return o[v0:v1, u0:u1], x0 + int(u0), y0 + int(v0)
def puff(seed, c, w=132, h=34):
    """안개 한 덩이: 층층이 옅어지는 구름결(테두리가 타원으로 보이지 않게)"""
    n = fbm(seed, 34, 9)[:h, :w] + .5 * fbm(seed + 1, 11, 4)[:h, :w]; y, x = np.mgrid[0:h, 0:w]; e = 1 - np.hypot((x - w / 2) / (w * .48), (y - h * .56) / (h * .44)) + .42 * n; a = np.select([e > .62, e > .40, e > .20], [66, 44, 22], 0); hi = (e > .40) & (np.roll(e, 1, 0) <= .40); a[hi] += 16; return np.dstack([np.full((h, w), v) for v in hx(c)] + [a]).astype(np.uint8)
def gust(seed, c, w=120, h=18):
    """모래바람 한 자락: 끝이 가늘어지는 굽은 결 몇 가닥"""
    o = np.zeros((h, w, 4), np.uint8); q = np.random.default_rng(seed)
    for _ in range(6):
        y0, x0, ln, a, f = q.uniform(3, h - 4), q.uniform(0, w * .4), q.uniform(w * .35, w * .6), q.uniform(1, 2.6), q.uniform(.03, .06)
        for t in np.linspace(0, 1, 240):
            x = x0 + ln * t; y = y0 + a * np.sin(x * f * 2 + seed); r = 1.3 * np.sin(np.pi * t) ** .6
            for d in range(-1, 2):
                if abs(d) <= r and 0 <= int(y + d) < h and x < w: o[int(y + d), int(x)] = (*hx(c), int(max(o[int(y + d), int(x), 3], 34 + 74 * np.sin(np.pi * t) * (1 - abs(d) / 2.4))))
    for _ in range(26): x, y = q.integers(2, w - 2), q.integers(1, h - 1); o[y, x] = (*hx(c), 120)
    return o
def pack(P, wide=300):
    x = y = row = 0; at = []
    for im, *_ in P:
        h, w = im.shape[:2]
        if x + w > wide: x, y, row = 0, y + row + 2, 0
        at.append((x, y)); x += w + 2; row = max(row, h)
    o = np.zeros((y + row, wide, 4), np.uint8)
    for (im, *_), (x, y) in zip(P, at): o[y:y + im.shape[0], x:x + im.shape[1]] = im
    return o, at
def main():
    old = META.read_text() if META.exists() else ''; meta = json.loads(old[old.index('{'):old.rindex('}') + 1]) if old else {}; MF = PUB / 'assets/manifest.json'; man = json.loads(MF.read_text())
    for art in ARTS:
        n = '/tmp/bg/' + art.replace('-', '_'); a = cells(n + '.png'); span, kind, steps = STAGES[art]; P = []
        for k, st in enumerate(steps):
            b = cells(f'{n}@{k}.png')
            for j in (0, 1):
                if st[1 + j]:
                    x = st[1 + j] / PX; r = cut(a, b, (x - 47, lane(art, j, x - 20) - 20, x + 47, lane(art, j + 1, x) + 16))
                    if r: P.append((r[0], dict(s=k, j=j, g=st[1 + j]), r[1], r[2]))
                    else: print('  안 보이는 건널목?', art, k, j)
            if len(st) > 3 and st[3] is not None: i = st[3]; yc = lane(art, i, 480); r = cut(a, b, (412, yc - (52 if i else 32), 548, yc + (52 if i < 2 else 32))); P.append((r[0], dict(s=k, c=i), r[1], r[2]))
        fx = {st[4] for st in steps if len(st) > 4}
        if 'mist' in fx: P += [(puff(s, '#cfe0e6' if art == 'forest-1' else '#b9d8c4'), dict(fx='mist'), 0, 0) for s in (11, 25)]
        if 'gust' in fx: P += [(gust(s, '#ffe2ae' if kind == 'sand' else '#cfc4ee'), dict(fx='gust'), 0, 0) for s in (3, 8)]
        o, at = pack(P); im = Image.fromarray(o, 'RGBA'); B, M = PUB / 'assets/bg/floor', PUB / 'assets/m/bg/floor'; B.mkdir(parents=True, exist_ok=True); M.mkdir(parents=True, exist_ok=True); im.resize((o.shape[1] * 2, o.shape[0] * 2), Image.NEAREST).save(B / f'{art}.webp', lossless=True, method=6, quality=100); im.save(M / f'{art}.webp', lossless=True, method=6, quality=100)
        meta[art] = dict(w=o.shape[1], kind=kind, pieces=[dict(**d, a=[*map(int, xy), im_.shape[1], im_.shape[0]], x=x, y=y) for (im_, d, x, y), xy in zip(P, at)]); man['images'][f'floor-{art}'] = f'assets/bg/floor/{art}.webp'; print(art, len(P), '조각', (B / f'{art}.webp').stat().st_size // 1024, 'KB')
    META.write_text('// 바뀌는 바닥 조각 자리표 — tools/scenery/floor_pack.py가 만듦(손으로 고치지 않음). 단위는 도트 칸(1칸 = 화면 4/3px)\n// s = 단계, j·g = 골짜기와 통로 x, c = 막힌 길, fx = 날씨, a = 묶음 안 자리, x·y = 놓을 자리\nexport const FLOOR = {\n' + ',\n'.join(f'"{k}": {json.dumps(meta[k], ensure_ascii=False)}' for k in ALL if k in meta) + '\n};\n'); MF.write_text(json.dumps(man, ensure_ascii=False, indent=1))
if __name__ == '__main__': main()
