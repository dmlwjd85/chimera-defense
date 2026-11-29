"""왕슬라임 도트(2026-11-29 선생님 "왕관 쓴 나름 근엄한 걸로 새로 그려서").
돌연변이 슬라임 동작 시트(assets/dotm/slime.png)의 45칸을 한 칸씩 다시 그림:
 - 머리 꼭지(말린 끝)를 지우고 그 자리에 도트로 그린 왕관(금·루비, 외곽선은 시트와 같은 짙은 색)
 - 졸린 눈 위에 안쪽이 내려간 굵은 눈썹(근엄한 표정)
 - 색은 16색 규칙에 맞게: 거의 안 쓰는 원래 색 3개를 가까운 색으로 합치고 그 자리에 왕관 금색 3개
 - 몸 크기·발 위치·칸 크기는 그대로(전투 키 맞춤이 같게)
결과: public/assets/dotm/slime_king.png + public/data/dotm/slime_king.dot.json
실행: python3 tools/gen_king_slime.py
"""
import json, os
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC_J = f'{ROOT}/public/data/dotm/slime.dot.json'
src = json.load(open(SRC_J))
im = Image.open(f"{ROOT}/public/{src['file']}").convert('RGBA')
out = im.copy()
px = out.load()
OUT = (0x29, 0x1a, 0x1f, 255)
C = {'O': OUT, 'G': (0xff, 0xd8, 0x4d, 255), 'L': (0xff, 0xf1, 0xa8, 255), 'D': (0xc8, 0x90, 0x2a, 255), 'R': (0xc0, 0x62, 0x5d, 255), 'W': (0xfc, 0xfe, 0xfc, 255)}
CROWN = [
    "...O.......O.......O...",
    "..OWO.....OWO.....OWO..",
    "..OGO.....OGO.....OGO..",
    ".OGGGO...OGLGO...OGGGO.",
    ".OGLGO...OGRGO...OGLGO.",
    ".OGGGGO.OGGGGGO.OGGGGO.",
    ".OGGLGGOGGGGGGGOGGLGGO.",
    ".OGGGGGGGGGLGGGGGGGGGO.",
    ".OLGGGGGGGGGGGGGGGGGLO.",
    ".ODDDRDDDDDLDDDDDRDDDO.",
    ".ODDRRRDDDLLLDDDRRRDDO.",
    ".ODDDDDDDDDDDDDDDDDDDO.",
    "..OOOOOOOOOOOOOOOOOOO..",
]
CW, CH = len(CROWN[0]), len(CROWN)

def lum(p): return (p[0] * 299 + p[1] * 587 + p[2] * 114) / 1000

report = []; done = {}; todo = []
def comps(cells):
    """짙은 픽셀 덩어리(4방향 연결)"""
    cells = set(cells); out = []
    while cells:
        st = [cells.pop()]; grp = list(st)
        while st:
            x, y = st.pop()
            for q in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                if q in cells: cells.remove(q); st.append(q); grp.append(q)
        out.append(grp)
    return out

for name, (x0, y0, w, h, lx, ly) in src['rects'].items():
    P = lambda x, y: px[x0 + x, y0 + y]
    alpha = lambda x, y: 0 <= x < w and 0 <= y < h and P(x, y)[3] > 0
    rows = [[x for x in range(w) if alpha(x, y)] for y in range(h)]
    widths = [len(r) for r in rows]
    full = max(widths)
    # 1) 꼭지(말린 끝) 지우기: 위쪽 절반에서 폭이 가장 넓은 폭의 40%가 안 되는 마지막 줄까지(말린 끝이 옆으로 넓어도 줄기에서 자름)
    thin = [y for y in range(h // 2) if 0 < widths[y] < full * 0.4]
    cut = (max(thin) + 1) if thin else next(y for y in range(h) if widths[y])
    cx = round(sum(rows[cut]) / len(rows[cut]))
    for y in range(cut):
        for x in range(w): px[x0 + x, y0 + y] = (0, 0, 0, 0)
    # 잘린 윗면에 외곽선 한 줄(시트와 같은 짙은 색)
    for x in range(w):
        if alpha(x, cut) and lum(P(x, cut)) > 75: px[x0 + x, y0 + cut] = OUT
    # 1b) 잘리고 남은 꼭지 부스러기(몸과 이어지지 않은 작은 조각) 지우기
    solid = [(x, y) for y in range(h) for x in range(w) if alpha(x, y)]
    S8 = set(solid); parts = []
    while S8:
        st = [S8.pop()]; grp = list(st)
        while st:
            x, y = st.pop()
            for dx in (-1, 0, 1):
                for dy in (-1, 0, 1):
                    q = (x + dx, y + dy)
                    if q in S8: S8.remove(q); st.append(q); grp.append(q)
        parts.append(grp)
    parts.sort(key=len)
    for g in parts[:-1]:
        if len(g) < 40 and min(q[1] for q in g) < cut + 12:
            for (x, y) in g: px[x0 + x, y0 + y] = (0, 0, 0, 0)
    # 1c) 윗면 몇 줄에서 가운데 덩어리와 떨어진 옆 조각(꼭지 줄기 남은 것) 지우기
    for y in range(cut, min(h, cut + 6)):
        xs = [x for x in range(w) if alpha(x, y)]
        runs = []
        for x in xs:
            if runs and x == runs[-1][1] + 1: runs[-1][1] = x
            else: runs.append([x, x])
        main = min(runs, key=lambda r: 0 if r[0] <= cx <= r[1] else min(abs(r[0] - cx), abs(r[1] - cx)), default=None)
        for r in runs:
            if r is not main and (r[0] > main[1] + 1 or r[1] < main[0] - 1):
                for x in range(r[0], r[1] + 1): px[x0 + x, y0 + y] = (0, 0, 0, 0)
    # 2) 눈썹: 몸 안쪽 짙은 덩어리 중 납작한 것(높이 4 이하) = 원래 눈썹, 큰 것 = 눈. 얼굴은 오른쪽을 봄
    bh = h - cut
    inner = [(x, y) for y in range(cut + 2, cut + int(bh * 0.8)) for x in range(w)
             if alpha(x, y) and lum(P(x, y)) < 75 and all(alpha(x + dx, y + dy) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))]
    cs = comps(inner)
    box = lambda g: (min(p[0] for p in g), min(p[1] for p in g), max(p[0] for p in g), max(p[1] for p in g))
    eyes = sorted([g for g in cs if len(g) >= 8 and box(g)[3] - box(g)[1] >= 4 and box(g)[0] >= cx - 12 and box(g)[1] < cut + bh * 0.62], key=lambda g: -len(g))[:2]
    eyes = sorted(eyes, key=lambda g: box(g)[0])
    brows = 0; drawn = []
    if len(eyes) == 2:
        ys = [box(g)[1] for g in eyes]
        # 원래 눈썹(눈 위 7줄 안의 납작한 덩어리)을 찾아 지우고, 같은 자리에 안쪽이 내려간 굵은 눈썹을 새로 그림
        for k, e in enumerate(eyes):
            ex0, ey0, ex1, ey1 = box(e)
            mine = [g for g in cs if g not in eyes and len(g) >= 4 and box(g)[3] - box(g)[1] <= 3 and box(g)[2] - box(g)[0] >= 3 and ex0 - 4 <= box(g)[0] <= ex1 + 2 and ey0 - 8 <= box(g)[3] <= ey0 - 3]
            if not mine: continue
            bx0 = min(box(g)[0] for g in mine); bx1 = max(box(g)[2] for g in mine); by0 = min(box(g)[1] for g in mine); by1 = max(box(g)[3] for g in mine)
            for g in mine:
                for (x, y) in g:
                    j = 1
                    while x - j >= 0 and lum(P(x - j, y)) < 75: j += 1
                    px[x0 + x, y0 + y] = P(max(0, x - j), y)
            n = bx1 - bx0 + 3
            drop = max(2, by1 - by0 + 1)
            for t in range(n):
                bx = (bx0 - 1 + t) if k == 0 else (bx1 + 1 - t)   # 왼눈: 바깥(왼쪽)이 높고 안쪽(오른쪽)이 낮게, 오른눈은 반대
                by = by0 - 1 + (t * drop) // max(1, n - 1)
                for dy in (0, 1):
                    if alpha(bx, by + dy) and by + dy < ey0: px[x0 + bx, y0 + by + dy] = OUT; drawn.append((bx - cx, by + dy - cut))
            brows += 1
    # 3) 왕관: 아랫단이 잘린 윗면 2줄 아래에 걸치게, 가운데 정렬
    base = cut + 2
    top = max(0, base - CH + 1)
    left = max(0, min(w - CW, cx - CW // 2))
    for j, row in enumerate(CROWN):
        for i, ch in enumerate(row):
            if ch != '.' and 0 <= top + j < h: px[x0 + left + i, y0 + top + j] = C[ch]
    report.append((name, w, h, cut, cx, brows))
    if brows == 2: done[name] = drawn
    else: todo.append((name, x0, y0, w, h, cut, cx))

# 눈썹을 못 찾은 칸: 같은 동작(없으면 서 있기)에서 찾은 칸의 눈썹을 (몸 가운데·윗면 기준) 그대로 옮겨 그림 → 동작 중 눈썹이 깜빡이지 않게
anim = lambda n: n.rsplit('_', 1)[0]
for (name, x0, y0, w, h, cut, cx) in todo:
    same = [k for k in done if anim(k) == anim(name)] or [k for k in done if 'idle' in k] or list(done)
    if not same: continue
    num = lambda k: int(k.rsplit('_', 1)[1])
    ref = min(same, key=lambda k: abs(num(k) - num(name)) if anim(k) == anim(name) else 99)
    for (dx, dy) in done[ref]:
        x, y = cx + dx, cut + dy
        if 0 <= x < w and 0 <= y < h:
            p = px[x0 + x, y0 + y]
            if p[3] and 75 <= lum(p) <= 200: px[x0 + x, y0 + y] = OUT   # 흰 눈·외곽선 위엔 안 그림
    report.append((name + '(옮김)', w, h, cut, cx, 2))
# 16색 규칙(tests): 적게 쓰는 원래 색 3개 → 가까운 색으로 합치고, 그 자리를 왕관 금색이 씀
MERGE = {(0x1e, 0x0b, 0x07): (0x29, 0x1a, 0x1f), (0xd8, 0xe0, 0xd5): (0xe2, 0xea, 0xe1), (0xbc, 0xc8, 0xbd): (0xaa, 0xac, 0xa8)}
for yy in range(out.height):
    for xx in range(out.width):
        p = px[xx, yy]
        if p[3] and p[:3] in MERGE: px[xx, yy] = MERGE[p[:3]] + (p[3],)
hx = lambda t: '#%02x%02x%02x' % t[:3]
gone = {hx(k) for k in MERGE}
palette = [c for c in src['palette'] if c not in gone] + [hx(C['G']), hx(C['L']), hx(C['D'])]
os.makedirs(f'{ROOT}/public/assets/dotm', exist_ok=True)
out.save(f'{ROOT}/public/assets/dotm/slime_king.png')
dst = dict(src)
dst.update({'note': '왕슬라임: 돌연변이 슬라임 동작 시트를 칸마다 다시 그림(꼭지 → 도트 왕관, 근엄한 눈썹). 만든 도구 tools/gen_king_slime.py', 'species': 'slime_king', 'palette': palette, 'sheet': 'dot-m-slime_king', 'file': 'assets/dotm/slime_king.png', 'chimera': 'slime_king'})
json.dump(dst, open(f'{ROOT}/public/data/dotm/slime_king.dot.json', 'w'), ensure_ascii=False, separators=(',', ':'))
nob = [r[0] for r in report if r[5] < 2 and not any(q[0] == r[0] + '(옮김)' for q in report)]
moved = [r[0] for r in report if r[0].endswith('(옮김)')]
print(f"{len(src['rects'])}칸, 눈 찾아 그린 칸 {len(done)}, 옮겨 그린 칸 {len(moved)}, 못 그린 칸: {nob}")
