"""싸우는 바닥(2026-12-26 "길을 가로지르는 지형이 도형으로 보여서 이질감이 심해. 전투가 돋보이도록 난잡하지 않게, 보기 편안하게").
길 셋·길 사이의 강/용암/바위/수풀·건널목을 배경과 같은 붓으로 한 번에 그림. 자리는 규칙과 같은 숫자를 읽음(src/logic/routes.js 굽이, src/logic/terrain.js 건널목).
FLOOR=open(강·다리 없는 한타 전장) · base(늘 있는 건널목만) · 0·1·2(그 단계에 잠깐 열리는 건널목과 막힌 길까지) — tools/scenery/floor_pack.py가 네 장을 비교해 바뀌는 자리를 떼어 냄
가로지르는 길은 곧은 세로줄이 아니라 비스듬히 굽어 갈라졌다 합쳐짐(routes.js의 lean과 같은 곡선 — 동물도 그 곡선으로 걸음)"""
import os, re, numpy as np
from paint import *
from solids import pr, mt, rock, gems, grave
MODE = os.environ.get('FLOOR', 'base'); PX = 1280 / W; YS = (322, 440, 558)
_src = lambda f: open(os.path.join(ROOT, 'src/logic', f), encoding='utf8').read()
def _obj(f, name): t = _src(f); a = t.index('{', t.index(name)); b = t.index('\n};', a) + 2; return eval(t[a:b].replace('null', 'None'))
ROUTES, STAGES = _obj('routes.js', 'export const ROUTES'), _obj('terrain.js', 'const STAGES'); SIDE, BANKS, GAP = (362, 918), (362, 548, 732, 918), 58
def bend(art, i, px):
    a = ROUTES[art][i + 1]; px = np.asarray(px, float); q = np.clip((px - 160) / 120, 0, 7.9999); k = q.astype(int); t = q - k; a = np.array(a, float); return np.where((px <= 160) | (px >= 1120), 0, a[k] + (a[np.minimum(k + 1, 8)] - a[k]) * t * t * (3 - 2 * t))
def lane(art, i, x):
    """길 i의 발 높이(칸). x = 칸"""
    return (YS[i] + bend(art, i, np.asarray(x, float) * PX)) / PX
kind = lambda art: STAGES[art][1]
PATHY = ('brush', 'sand', 'rock', 'grave', 'wall', 'crystal')      # 땅길로 건너는 곳(나머지는 다리·디딤돌)
STEP = int(MODE) if MODE.isdigit() else -1
def gates_of(art):
    """(골짜기, x칸, 늘 있는가). 잠깐 열리는 것은 그 단계 것만"""
    st = STAGES[art][2]; p = BANKS if kind(art) == 'rift' else SIDE; return [(j, x / PX, True) for j in (0, 1) for x in p] + [(j, st[STEP][1 + j] / PX, False) for j in (0, 1) if STEP >= 0 and st[STEP][1 + j]]
def closed_of(art): q = STAGES[art][2][STEP] if STEP >= 0 else (); return [q[3]] if len(q) > 3 and q[3] is not None else []
def lean(art, j, x, t):
    """routes.js lean과 같은 식. x = 칸, 돌려주는 값도 칸"""
    n = 7; X_ = int(round(x * PX))
    for c in art: n = (n * 31 + ord(c)) & 65535
    h = lambda k: ((X_ * 37 + j * 101 + n * k) % 97) / 97; u = np.clip(t, 0, 1); side = 1 if (X_ < 640) == (j == 0) else -1; return (side * (21 + 11 * h(3)) * np.sin(2 * np.pi * u) + (h(5) - .5) * 22 * np.sin(np.pi * u)) / PX
def cross(art, j, x, y=None):
    """건널목 가운데 줄: 높이 y에서의 x칸"""
    a, b = float(lane(art, j, x)), float(lane(art, j + 1, x)); return x + lean(art, j, x, ((Y if y is None else np.asarray(y, float)) - a) / (b - a))
def deck(art, j, x, y=None, k=.86):
    """다리 가운데 줄: 같은 비탈을 끝에서 되감기지 않게 편 완만한 줄"""
    a, b = float(lane(art, j, x)), float(lane(art, j + 1, x)); t = ((Y if y is None else np.asarray(y, float)) - a) / (b - a); B = (float(lean(art, j, x, .25)) - float(lean(art, j, x, .75))) / 2; A = float(lean(art, j, x, .5)); return x + k * B * 2 * np.tanh(2.1 * (.5 - t)) / np.tanh(1.05) * .72 + A * np.sin(np.pi * np.clip(t, 0, 1))
OPEN = MODE == 'open'; YARD = (480, 340, 142, 60)      # 한타 전장(src/logic/hanta.js): 강·다리·길 없이 탁 트인 바닥. YARD = 마당 가운데 x·y와 반지름(칸)
DRIFT = float(os.environ.get('DRIFT', .40))
def lines(art):
    """길 셋의 줄(성문 → 차원문)"""
    if OPEN:
        return [[(60, 335), (190, 339), (350, 342), (480, 340), (600, 343), (780, 338), (940, 334)]]      # 발자국이 이어지는 줄(그려지는 길은 없음)
    f = lambda i, xs: [(float(x), float(lane(art, i, x))) for x in xs]
    return [[(156, 334), (186, 306), (212, 272)] + f(0, range(240, 725, 11)) + [(748, 262), (776, 292), (806, 318)], [(60, 335), (110, 332)] + f(1, range(140, 830, 11)) + [(860, 331), (940, 334)], [(156, 336), (188, 364), (214, 394)] + f(2, range(240, 725, 11)) + [(748, 398), (776, 368), (806, 344)]]
def arena(): return cl(sm(X, 150, 205) * (1 - sm(X, 745, 800)) * sm(Y, 214, 240) * (1 - sm(Y, 446, 470)))      # 싸우는 자리(가장자리는 서서히)
def run(m):
    """세로로 이어진 칸 수: 위 가장자리에서 몇째 칸인가"""
    o = np.zeros((H, W), np.float32); c = np.zeros(W, np.float32)
    for y in range(H): c = (c + 1) * m[y]; o[y] = c
    return o
def slant(d, m, n=16, k=1.15):
    """옆으로 갑자기 깊어지는 자리를 비탈로 이어 줌(세로로 끊긴 벽이 안 생기게)"""
    o = np.where(m, d, 0)
    for _ in range(n): o = np.minimum(o, np.minimum(np.roll(o, 1, 1), np.roll(o, -1, 1)) + k)
    return np.where(m, np.maximum(o, 1), 0)
shift = lambda m, dx, dy: np.roll(np.roll(m, dy, 0), dx, 1)
class Floor:
    """Scene에 섞어 쓰는 바닥 붓"""
    # ---- 길
    def trails(s, wide=None, ragged=1., drop=.62):
        """실제로 걷는 자리와 같은 세 길 + 땅으로 건너는 곳. e = 가장자리 0 → 가운데 1"""
        G = s.G; g = [(j, x) for j, x, on in gates_of(s.art) if kind(s.art) in PATHY]; n = 3 * s.n1 + 3.4 * s.n2 + 1.8 * s.n4; s.e = np.full((H, W), -9, np.float32); s.pd = np.full((H, W), 1e9, np.float32); s.wp = np.full((H, W), 1., np.float32)
        if OPEN:      # 한타 전장: 길을 긋지 않고 탁 트인 바닥에 바람에 쓸린 눈·흙이 가로로 길게 쌓임. 성문·차원문 앞과 가운데는 조금 더 두텁게
            x, y, a_, b_ = YARD; dr = .62 * fbm(171 + s.seed, 150, 15) + .34 * fbm(172 + s.seed, 58, 8) + .14 * fbm(173 + s.seed, 20, 4)
            bump = lambda x, y, a, b, k: k * np.exp(-((X - x) / a) ** 2 - ((Y - y) / b) ** 2)
            s.e = (dr - DRIFT + bump(x, y, a_, b_, .62) + bump(130, 340, 130, 30, .9) + bump(850, 338, 130, 30, .8) - bump(300, 268, 90, 26, .3) - bump(690, 404, 110, 26, .3)) * 1.5; s.pd = np.clip(1 - s.e, 0, 1) * 30; s.wp = np.full((H, W), 40., np.float32)
        else:
            for i, P in enumerate(lines(s.art)): d, _ = near_line(P); w = 23 * (.52 + .58 * G.S) + ragged * n; e = 1 - d / np.maximum(w, .1); k = e > s.e; s.e[k], s.pd[k], s.wp[k] = e[k], d[k], w[k]
            for j, x in g: a, b = float(lane(s.art, j, x)), float(lane(s.art, j + 1, x)); ys = np.linspace(a, b, 9); d, _ = near_line([(float(cross(s.art, j, x, y)), y) for y in ys]); e = 1 - d / np.maximum(10.5 + ragged * 1.25 * n + 3.2 * s.n5 + 17 * sm(np.abs(Y - (a + b) / 2) / (b - a), .15, .50) ** 1.6, .1); s.e = np.maximum(s.e, e)
        s.pm = s.gm & (s.e > 0); s.inside = cv2.erode(s.pm.astype(np.uint8), np.ones((3, 3), np.uint8)) > 0; return s.pm
    # ---- 길 사이의 띠
    def field(s, j, margin=16., slim=1., cut=True, wob=1.):
        """골짜기 j: 가장자리까지의 칸(안쪽 +), 가로 자리마다 위아래 끝"""
        xs = np.arange(W); a, b = lane(s.art, j, xs) + margin, lane(s.art, j + 1, xs) - margin; hh = (b - a) / 2; c = (a + b) / 2; n = fbm(300 + j + s.seed, 170, 40)[7]; n2 = fbm(320 + j + s.seed, 60, 30)[9]; lobe = fbm(340 + j + s.seed, 26, 20)[11] * wob; tp = np.interp(xs, (168, 214, 740, 800), (.0, 1, 1, .72)); tp = np.sin(tp * np.pi / 2)
        h = hh * tp * slim * (.90 + .16 * n + .10 * n2) + 2.2 * lobe; f = h[None] - np.abs(Y - (c + 2.5 * n2)[None]) + wob * (2.2 * s.n2 + 1.5 * s.n4); f = np.where(X < 166 + 6 * s.n2, -9, f)
        if cut and kind(s.art) in PATHY:
            for jj, x, on in gates_of(s.art):
                if jj == j: f = smin(f, np.abs(X - cross(s.art, j, x)) - 15 + 3.4 * s.n2 + 1.8 * s.n4, 8.)
        return f
    def band(s, R, line='#141018', **k):
        """길 사이를 채움. R = 색판 묶음(종류마다 다름)"""
        s.R, s.edge_line = R, line; s.bm = np.zeros((H, W), bool)
        if OPEN: return
        getattr(s, 'b_' + dict(water='fluid', bog='fluid', ice='fluid', lava='fluid', chasm='deep', void='deep', rift='deep', brush='brush', sand='gully', rock='ridge', grave='ridge', wall='ridge', crystal='ridge')[kind(s.art)])(**k); s.block |= s.bm
    def pit(s, m, cliff, top, face, lip=None):
        """움푹한 자리: 위쪽 둑의 옆면(보는 쪽)과 턱. → 옆면을 뺀 바닥 자리, 위에서부터의 칸"""
        d = slant(run(m), m); c = cliff * (1 + .35 * fbm(41 + s.seed, 9, 60) + .20 * fbm(43 + s.seed, 3, 40)); w = m & (d <= c); v = .74 - .62 * d / np.maximum(c, 1) + .16 * fbm(44 + s.seed, 3, 26) + .10 * s.n4; s.L.put(w, pick(v, face)); s.L.put(m & (d <= 1), pick(.86 + .2 * s.n4, top)); u = outline(m) & s.gm
        if lip is not None: b = u & (run(~m) <= 1); s.L.put(b, lip)
        return m & ~w, d - c
    def masks(s, **k):
        ms = [s.field(j, **k) for j in (0, 1)]
        if closed_of(s.art):
            for i in closed_of(s.art):      # 끊긴 길: 물·틈이 길을 삼켜 옆 골짜기와 한 덩어리로 이어짐(테두리는 울퉁불퉁하게)
                yc = float(lane(s.art, i, 480)); up, dn = (0, 1) if i == 0 else (1, 0) if i == 2 else (1, 1); n = 5.5 * fbm(410 + s.seed, 34, 20) + 3.2 * fbm(411 + s.seed, 13, 8) + 1.4 * s.n4; dy = Y - yc + 3 * fbm(412 + s.seed, 60, 30)
                g = (1 - (np.abs(X - 480 + .5 * dy) / 50) ** 2.2 - (np.where(dy < 0, -dy / (30 if up else 20.5), dy / (30 if dn else 20.5))) ** 2.2) * 19 + n; js = [j for j, on in ((i - 1, up), (i, dn)) if on and 0 <= j <= 1]
                for j in js: ms[j] = -smin(-ms[j], -g, 5.)
        return [s.gm & (f > 0) for f in ms], ms
    def b_fluid(s, cliff=5., calm=1., glint=None, plates=None, floes=0):
        """물·늪·얼음·용암: 둑 아래로 한 칸 내려앉은 잔잔한 면. R = (둑 윗빛, 둑 옆면, 물빛, 아래 물가)"""
        top, face, wt, foam = s.R; (a, b), fs = s.masks(); m = a | b; f = np.maximum(*fs); s.bm |= dil(m, 3); wide = fbm(51 + s.seed, 120, 9); small = fbm(52 + s.seed, 30, 3.2)
        base, d = s.pit(m, cliff, top, face, None); v = .50 + calm * (.15 * wide + .10 * small) + .10 * sm(f, 0, 16) - .30 * sm(5.5 - d, 0, 5.5) - s.shade * .6
        if plates is not None:      # 식은 껍질(용암)·얼음판
            i, ed, dx, dy = s.G.cells(60 + s.seed, *plates[:2], warp=(5 * s.n2 + 2 * s.n3, 4 * s.n2 + 2 * s.n4)); s.pl = (i, ed); plates[2](s, base, v, i, ed, dx, dy, f)
        else: s.L.put(base, pick(v, wt))
        e = base & ~shift(base, 0, -1); s.L.put((e | shift(e, 0, -1) & (small > .1)) & base, foam)      # 앞쪽 물가의 밝은 줄
        if glint is not None:
            q = np.random.default_rng(5 + s.seed)
            for _ in range(74):
                x, y, ln = int(q.integers(180, 790)), int(q.integers(236, 430)), int(q.integers(4, 11))
                if base[y, x:x + ln].all() and d[y, x] > 5: s.L.a[y, x:x + ln] = hx(glint); s.L.a[y + 1, x + 1:x + ln - 1] = np.clip(s.L.a[y + 1, x + 1:x + ln - 1] * .93, 0, 255)
        s.bridges()
    def b_deep(s, cliff=26., mist=None, stars=0):
        """벼랑·균열·허공: 옆면이 깊이 떨어져 어둠(또는 빛)으로. R = (턱, 옆면, 바닥 빛, 아래 턱)"""
        top, face, deep, lip = s.R; (a, b), fs = s.masks(slim=.94); m = a | b; f = np.maximum(*fs); s.bm |= dil(m, 3); base, d = s.pit(m, cliff, top, face, lip); dd = slant(run(m), m); w = fbm(53 + s.seed, 90, 14); s.L.put(base, pick(.42 + .22 * w + .10 * s.n2 + .16 * sm(f, 4, 20) - .20 * sm(4 - d, 0, 4), deep)); fd = m & ~base & (dd > cliff * .62); s.L.put(fd & (hsh2(X, Y) > .5 - .5 * (dd / cliff - .62)), pick(.30 + .15 * w, deep)); s.bridges()
    def b_gully(s, cliff=5.5):
        """마른 골: 얕게 파인 모래 바닥, 바람이 만든 고운 결. R = (턱, 옆면, 모래, 아래 턱)"""
        top, face, sd, lip = s.R; (a, b), fs = s.masks(margin=17., wob=2.2, slim=.96); m = a | b; f = np.maximum(*fs); s.bm |= dil(m, 2); base, d = s.pit(m, cliff, top, face, lip); r = np.sin((Y * 1.05 + X * .10) + 4.5 * fbm(55 + s.seed, 70, 24)); s.L.put(base, pick(.46 + .24 * fbm(56 + s.seed, 80, 20) + .08 * s.n2 + .055 * r * sm(f, 4, 12) - .20 * sm(7 - d, 0, 7) + .10 * sm(f, 2, 14), sd)); s.L.put(m & (f < 1.6 + s.n4) & (s.n3 > -.1), pick(.30 + .2 * s.n4, s.R[0])); q = np.random.default_rng(80 + s.seed); edge = m & (f < 7); ys, xs = np.nonzero(edge)
        for k in q.choice(len(ys), 90, False): x, y, r = xs[k] + .5, ys[k] + .5, q.uniform(.9, 2.6) * q.choice([1, 1, 1.6]); e = np.hypot((X + .5 - x) / (1.4 * r), (Y + .5 - y) / r) + .10 * s.n4; s.L.put(np.hypot((X - .5 - x) / (1.5 * r), (Y - .5 - y) / r) < 1, face[2]); s.L.put(e < 1, pick(.50 - .28 * (Y + .5 - y) / r - .12 * (X + .5 - x) / r, face))      # 둑에서 굴러 내린 자갈
        s.calm_off = True; b0 = s.base; s.base = .56 + .10 * s.n2; s.tufts(520, 59, dil(outline(m), 5) & ~s.pm & s.gm & (fbm(58, 26, 12) > .02), s.R[0], (6, 11), (4, 7), .02, (.08, .18), lean=.2); s.base = b0; s.calm_off = False
    def b_brush(s, size=(8, 12.5), n=5200):
        """키 큰 수풀: 한 방향으로 눕는 풀을 뒤에서 앞으로. R = (풀빛,)"""
        (a, b), fs = s.masks(margin=15., wob=1.7); m = a | b; f = np.maximum(*fs); g = s.R[0]; s.bm |= m; s.L.put(m, pick(.30 + .06 * s.n2, g)); s.L.put(outline(m) & s.gm & ~s.pm, pick(.26 + 0 * X, g)); b0 = s.base; s.base = .42 + .17 * fbm(57 + s.seed, 80, 26) + .06 * s.n2 + .08 * sm(f, 0, 12); s.calm_off = True; q = s.gm & (f > 1.5); s.tufts(n, 58, q * 1., g, size, (4, 7), .0, (.05, .13), lean=.16); s.calm_off = False; s.base = b0
    def b_ridge(s, put, step=27, size=(17, 12), row=5., under=None):
        """돌등성이: 낮은 바위·비석·수정을 한 줄로. put(x, y, 크기, 번호). R = (바닥,)"""
        (a, b), fs = s.masks(slim=.80); m = a | b; s.bm |= m; f = np.maximum(*fs); s.L.put(m, pick(.46 + .12 * s.n2 + .08 * s.n3 - .10 * sm(f, 4, 16), s.R[0])); q = np.random.default_rng(70 + s.seed); n = 0; s.allow = True
        for j in (0, 1):
            x = 196.
            while x < 742:
                w = step * q.uniform(.82, 1.18); cx = x + w / 2; g = min(abs(cx - float(cross(s.art, j, gx, (float(lane(s.art, j, cx)) + float(lane(s.art, j + 1, cx))) / 2 + 3))) for jj, gx, on in gates_of(s.art) if jj == j); T, B = float(lane(s.art, j, cx)) + 15, float(lane(s.art, j + 1, cx)) - 15; k = q.uniform(.86, 1.14) * min(1, (B - T) / 44); z = q.uniform(-1, 1); n += 1; x += w
                if g > 17 + size[0] * .55 * k and k > .42: put(cx, (T + B) / 2 + size[1] * .42 * k + row * (1 if n % 2 else -1) * min(1, (B - T) / 50) + z, k, n + 40 * j)
        s.allow = False
    def off(s, L_):
        """싸우는 자리에 걸린 것은 빼고(빛 번짐·버섯·수정 목록)"""
        return tuple(e for e in L_ if s.arena[min(H - 1, int(e[1])), min(W - 1, int(e[0]))] < .4)
    def boulders(s, M, w=30, h=17, mute=1.):
        """둥근 바위 하나 + 곁에 기댄 작은 바위. 색을 한 톤 가라앉혀 싸우는 동물보다 눈에 띄지 않게"""
        def put(x, y, k, n):
            q = np.random.default_rng(900 + n); keep = s.tone, s.fab; s.tone = (s.tone[0] * .92, s.tone[1] * (1 - .34 * mute), s.tone[2] * .90); s.fab = {**s.fab, 'sat': s.fab.get('sat', 1.2) * (1 - .46 * mute), 'a': s.fab.get('a', .34) * (1 - .45 * mute)}; s.rock3(x, y, int(w * k * q.uniform(.9, 1.15)), int(h * k * q.uniform(.85, 1.2)), 300 + n, M)
            if q.random() < .75: s.rock3(x + q.choice([-1, 1]) * w * .42 * k, y + 2.5 * k, int(w * .46 * k), int(h * .48 * k), 340 + n, M)
            s.tone, s.fab = keep
        return put
    # ---- 다리
    def bridges(s):
        s.allow = True
        for j, x, on in gates_of(s.art):
            ys = np.arange(200, 440, .5); c = deck(s.art, j, x, ys); a = ys[np.argmax(ys > lane(s.art, j, c) + 11.5)]; b = ys[np.argmax(ys > lane(s.art, j + 1, c) - 11.5)]; (s.bridge if on else s.steps)(j, x, a, b)
        s.allow = False
    def rib(s, j, x, k=.30):
        """건널목을 따라가는 좌표: 가운데 줄에서 옆으로 몇 칸(w), 길을 따라 몇 칸(v). 길이 비스듬하면 널판·돌줄도 같이 기욺"""
        c = deck(s.art, j, x); sl = np.gradient(c[:, 0])[:, None]; q = np.sqrt(1 + (sl * .62) ** 2); return (X + .5 - c) / q, Y + .5 + k * sl * (X + .5 - c), c, sl
    def under(s, w, v, y0, y1, hw, a=.30, dx=4):
        """다리 밑 그늘"""
        m = s.bm & (np.abs(w - dx) < hw + 1.2 * s.n4) & (v > y0 + 4) & (v < y1 + 5); s.L.a[m] = (s.L.a[m] * (np.array(s.tint, np.float32) * (1 - a) + a)).astype(np.uint8)
    def bridge(s, j, x, y0, y1): s.plank(j, x, y0, y1)
    def steps(s, j, x, y0, y1): s.slabs(j, x, y0, y1)
    def land(s, x, y, q, R, n=5, up=1):
        """다리가 땅에 닿는 자리: 흙이 덮이고 자갈이 흩어짐"""
        for _ in range(n): a, b, r = x + q.normal(0, 13), y + q.normal(0, 2.2), q.uniform(.9, 2.0); e = np.hypot((X + .5 - a) / (r * 1.35), (Y + .5 - b) / r); m = e < 1; s.L.put(np.hypot((X + .5 - a) / (r * 1.5), (Y - .5 - b) / r) < 1, s.edge_line); s.L.put(m, pick(.52 - .30 * (Y + .5 - b) / r - .15 * (X + .5 - a) / r, R))
    def plank(s, j, x, y0, y1, hw=13.5, W_=None, rail=True, snow=None, rope=None):
        """널다리: 길이·굵기·색이 제각각인 널판을 굽은 줄을 따라 한 장씩, 네 귀퉁이 말뚝과 늘어진 밧줄"""
        W_ = W_ or s.wood; RP = rope or s.rope; q = np.random.default_rng(int(x) * 3 + j); w, v, c, sl = s.rib(j, x); s.under(w, v, y0, y1, hw + 1); o = Layer(); y = y0; gr = fbm(int(x) + 9 * j, 26, 1.6, 3); L_ = y1 - y0; bow = lambda t: 1 - .07 * np.sin(np.pi * t); at = lambda yy: (float(np.interp(yy, np.arange(H), c[:, 0])), float(np.interp(yy, np.arange(H), sl[:, 0])))
        for sg in (-1, 1): o.put((np.abs(w - sg * (hw - 3)) < 1.3) & (v > y0 + 1) & (v < y1 + 1), W_[0]); o.put((np.abs(w - sg * (hw - 3)) < 1.3) & (v > y1 - 1) & (v < y1 + 4), W_[1])
        o.put((np.abs(w) < hw * .9) & (v > y0) & (v < y1), W_[0])
        while y < y1 - 2:
            t = (y - y0) / L_; h = 3.1 + 1.1 * t + q.uniform(-.7, 1.1); a, b = -hw * bow(t) + q.normal(0, 1.4), hw * bow(t) + q.normal(0, 1.4); tn = .50 + q.normal(0, .085) + .05 * np.sin(np.pi * t); vv = v + q.normal(0, .035) * w - y - .35 * np.sin(w * .23 + q.uniform(0, 6)); m = (w > a) & (w < b) & (vv >= 0) & (vv < h); o.put((w > a + 1) & (w < b - 1) & (vv >= h - .2) & (vv < h + 1.1), W_[0]); o.put(m, pick(tn + .14 * gr - .05 * w / hw, W_)); o.put(m & (vv < 1.05), pick(tn + .20 + .10 * gr, W_)); o.put(m & (vv >= h - 1.0), pick(tn - .20 + 0 * X, W_)); o.put(m & ((w < a + 1.6) | (w > b - 1.6)), pick(tn + .10 * np.sign(-w) + .06 * gr, W_))
            if q.random() < .30: z0 = q.uniform(a * .6, b * .6); o.put(m & (np.abs(w - z0 - (vv - h / 2) * .8) < .6) & (vv > .8), W_[1])      # 갈라진 틈
            if snow is not None: o.put(m & (vv < h - 1) & (gr + .7 * np.cos(w / hw * 2.6) + q.uniform(-.25, .25) < -.10), pick(.62 + .3 * gr, snow))
            y += h + .95
        if s.moss_ is not None: o.put(o.m & (fbm(int(x) + 77, 11, 7) + .5 * s.n4 > .34) & (np.abs(w) > hw * .35), pick(.50 + .5 * gr, s.moss_))
        s.L.over(o, s.edge_line)
        if rail:
            ts = [.03, .97] if L_ < 58 else [.03, .5, .97]
            for sg in (-1, 1):
                tp = []
                for i, t in enumerate(ts): yy = y0 + t * L_; cx, k = at(yy); tp.append((cx + sg * (hw * bow(t) + 2.2) * np.sqrt(1 + (k * .62) ** 2), yy - .30 * k * sg * hw, 9.5 + 2.4 * t + q.uniform(-1, 1.4), q.normal(0, .10)))
                o = Layer()
                for (a, b, h, e), (c_, d, g, f) in zip(tp, tp[1:]):
                    P0, P1 = np.array([a + e * h, b - h * .84]), np.array([c_ + f * g, d - g * .84])
                    for u in np.linspace(0, 1, int((d - b) * 1.6) + 6): p = P0 + (P1 - P0) * u; cc = at(p[1] + 9)[0] - (at(P0[1] + 9)[0] * (1 - u) + at(P1[1] + 9)[0] * u); px, py = p[0] + cc, p[1] + 4.6 * np.sin(np.pi * u); m = (np.abs(X + .5 - px) < 1.05) & (np.abs(Y + .5 - py) < 1.05); o.put(m, RP[1]); o.put(m & (Y + .5 < py), RP[2])
                for a, b, h, e in tp: X_ = X + .5 - a - e * (b - Y); k = (np.abs(X_) < 1.9) & (Y > b - h) & (Y < b + 2.6); o.put(k, pick(.50 - .16 * X_ + .12 * gr, W_)); o.put(k & (Y < b - h + 2.0), W_[-1] if snow is None else snow[-1]); o.put(k & (np.abs(Y - b + h * .84) < 1.3), RP[1])
                s.L.over(o, s.edge_line)
        for yy, sg in ((y0, -1), (y1, 1)): s.land(at(yy)[0], yy + sg * 1.5, q, s.peb_ or s.stone_)
    def slabs(s, j, x, y0, y1, R=None, rx=9.0, gap=12.4, th=3, moss=None, glow=None, flat=.50):
        """디딤돌·돌판: 크기와 방향이 제각각인 납작한 돌을 굽은 줄을 따라 어긋나게"""
        R = R or s.stone_; q = np.random.default_rng(int(x) * 5 + j); L_ = y1 - y0; n = max(3, int(round(L_ / gap))); w, v, c, sl = s.rib(j, x); z = q.choice([-1, 1]); out = []
        for i in range(n):
            t = (i + .5) / n; cy = y0 + t * L_ + q.uniform(-1.2, 1.2); r = rx * q.uniform(.78, 1.22) * (.92 + .16 * t); out.append((float(np.interp(cy, np.arange(H), c[:, 0])) + z * (-1) ** i * q.uniform(1., 3.4), cy, r, r * flat * q.uniform(.84, 1.08), q.uniform(-.35, .35), q.uniform(0, 6.28)))
            if q.random() < .45: out.append((out[-1][0] - z * (-1) ** i * (r + q.uniform(5, 8)), cy + q.uniform(-2, 4), r * .36, r * .22, 0., q.uniform(0, 6.28)))      # 곁에 놓인 작은 돌
        for cx, cy, a, b, an, p in sorted(out, key=lambda u: u[1]):
            dx, dy = X + .5 - cx, (Y + .5 - cy) / flat; u_, v_ = dx * np.cos(an) + dy * np.sin(an), -dx * np.sin(an) + dy * np.cos(an); b_ = b / flat; th_ = np.arctan2(v_ / b_, u_ / a); e = np.hypot(u_ / a, v_ / b_) + .085 * np.sin(3 * th_ + p) + .06 * np.sin(5 * th_ + 2 * p) + .05 * s.n4; m = e < 1; f = np.zeros_like(m); o = Layer()
            for k in range(1, th + 1): f |= shift(m, 0, k)
            sh = shift(f | m, 3, 1) & s.bm & ~m; s.L.a[sh] = (s.L.a[sh] * .72).astype(np.uint8); o.put(f, pick(.20 + .12 * s.n4 - .02 * dx / a, R)); vv = .54 + .20 * fbm(int(p * 100), 7, 5) - .16 * dx / a - .10 * (Y - cy) / b; o.put(m, pick(vv, R)); o.put(m & ~shift(m, 0, 1), pick(vv + .22, R)); o.put(m & (np.abs(u_ * np.cos(p) + v_ * np.sin(p) + 2.4 * s.n2) < .6) & (e < .8) & (a > 6), pick(vv - .22, R))
            if moss is not None: o.put(m & (fbm(int(p * 90) + 3, 8, 6) + .3 * s.n4 > .16), pick(vv + .04, moss))
            if glow is not None: o.put(f & ~shift(f, 0, -1), glow)
            s.L.over(o, s.edge_line)
    def cause(s, j, x, y0, y1, R=None, hw=13.5, size=(15, 10), th=4, glow=None):
        """돌둑: 크기가 제각각인 돌이 맞물려 이어진 자리. 테두리는 돌 모양 그대로(곧은 줄 없음), 가운데가 살짝 높음"""
        R = R or s.stone_; w, v, c, sl = s.rib(j, x); q = np.random.default_rng(int(x) + j); near = (np.abs(w) < hw * 3) & (v > y0 - 30) & (v < y1 + 30); i, ed, dx, dy = s.G.cells(int(x) + 7 * j, *size, warp=(2.2 * fbm(int(x), 14, 9), 2 * fbm(int(x) + 1, 14, 9))); ids, inv = np.unique(np.round(i[near]).astype(np.int64), return_inverse=True); n = np.bincount(inv); mw, mv = np.bincount(inv, w[near]) / n, np.bincount(inv, v[near]) / n; t = np.clip((mv - y0) / (y1 - y0), 0, 1); z = q.random(len(ids)); ok = (np.abs(mw) < hw * (.80 + .26 * z + .22 * np.abs(2 * t - 1) ** 2)) & (mv > y0 - 4 + 4 * z) & (mv < y1 + 4 - 4 * z) & (n > 12); m = np.zeros((H, W), bool); m[near] = ok[inv]; tone = np.zeros((H, W), np.float32); tone[near] = (z[inv] - .5); rd = ed + .7 * s.n4; m &= rd > .45; f = np.zeros_like(m)
        for k in range(1, th + 1): f |= shift(m, 0, k)
        s.under(w, v, y0, y1, hw + 1, .42, 4); o = Layer(); o.put(f, pick(.17 + .14 * tone + .08 * s.n4, R)); vv = .47 + .26 * tone + .10 * fbm(int(x) + 8, 9, 6) - .020 * dy - .012 * dx - .006 * np.abs(w); o.put(m, pick(vv, R)); o.put(m & (rd < 1.5) & (dy > 0), pick(vv - .20, R)); o.put(m & (rd < 1.7) & (dy < 0), pick(vv + .17, R)); o.put(m & ~shift(m, 0, 1), pick(vv + .24, R))
        if glow is not None: o.put(f & ~m & ~shift(f, 0, -1) & s.bm, glow)
        s.L.over(o, s.edge_line)
        for yy, sg in ((y0, -1), (y1, 1)): s.land(float(np.interp(yy, np.arange(H), c[:, 0])), yy + sg * 2, q, R, 6)
smin = lambda a, b, k: -k * np.logaddexp(-a / k, -b / k)
seed = lambda i, x: float((i * 13 + int(x)) % 17)
def hsh2(a, b): return np.mod(np.sin(np.floor(a) * 12.9898 + np.floor(b) * 78.233) * 43758.5453, 1)
def dil(m, w, h=None): return cv2.dilate(m.astype(np.uint8), np.ones((h or w, w), np.uint8)) > 0
