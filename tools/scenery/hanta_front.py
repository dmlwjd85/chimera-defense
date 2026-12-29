"""한타 전장의 앞 그림(2026-12-28 그래픽 A급 ④ 앞뒤 깊이): 화면 바로 앞 두 귀퉁이에 서는 어두운 나무와 바위. 배경과 같은 붓·같은 칸(960×540).
온 화면 그림이 아니라 귀퉁이만 잘라 두 장으로 묶음(덧칠하는 넓이를 줄이려고).
쓰는 법: python3 tools/scenery/hanta_front.py [스테이지…] → public/assets/hanta/front-<스테이지>.webp(칸 그림의 2배) + src/scenes/frontMeta.js"""
from epic import *
import json, os
OUT = os.path.join(ROOT, 'public/assets/hanta')
class Front:
    def __init__(s, sun, sunc, amb, tone, fab): s.c = np.zeros((H, W, 3), np.float32); s.a = np.zeros((H, W), bool); s.sun, s.sunc, s.amb, s.tone, s.fab = sun, sunc, amb, tone, fab
    def put(s, o, x0, y0, k=.6, dim=1., tint=(1, 1, 1)):
        a = o[..., 3]; x = film(o[..., :3], *s.tone); x = kuwahara(np.where(a[..., None] > .3, x, cv2.blur(x, (3, 3))), 1); x = fable(crisp(x, a, k), **s.fab) * dim * np.array(tint, np.float32); m = a > .46
        x0, y0 = int(x0), int(y0); h, w = a.shape; X0, Y0, X1, Y1 = max(0, x0), max(0, y0), min(W, x0 + w), min(H, y0 + h)
        if X1 <= X0 or Y1 <= Y0: return
        q = m[Y0 - y0:Y1 - y0, X0 - x0:X1 - x0]; s.c[Y0:Y1, X0:X1][q] = x[Y0 - y0:Y1 - y0, X0 - x0:X1 - x0][q]; s.a[Y0:Y1, X0:X1] |= q
    def tree(s, x, y, S, Lf, pal, k, pad=(120, 210), dim=1., tint=(1, 1, 1), flip=False, **kw):
        w, h = int(pad[0] * 2 * k), int((pad[1] + 14) * k); o = woods.paint(S, Lf, pal, s.sun, s.sunc, s.amb, w, h, w / 2, h - 12 * k, k, **kw); s.put(o[:, ::-1] if flip else o, x - w / 2, y - h + 12 * k, dim=dim, tint=tint)
    def solid(s, x, y, P, M, w, h, base, pitch=.30, dim=1., tint=(1, 1, 1), **kw): o, _ = carve(P, M, w, h, w / 2, h - base, s.sun, s.sunc, s.amb, pitch, **kw); s.put(o, x - w / 2, y - h + base, dim=dim, tint=tint)
    def cut(s, colors=28):
        """왼쪽·오른쪽 귀퉁이로 잘라 (그림, 화면에 놓을 칸) 둘"""
        d, _ = dots(np.clip(s.c, 0, 1), colors, .3, 0., mask=s.a); im = np.dstack([d, (s.a * 255).astype(np.uint8)]).astype(np.uint8); o = []
        for x0, x1 in ((0, W // 2), (W // 2, W)): ys, xs = np.nonzero(s.a[:, x0:x1]); a, b, c, e = xs.min() + x0, xs.max() + x0 + 1, ys.min(), ys.max() + 1; o.append((im[c:e, a:b], (int(a), int(c))))
        return o
def stage_5():
    f = Front((-.35, .85, -.35), (3.0, 3.4, 3.9), (.16, .26, .44), (.58, 1.06, 1.10), dict(cool=(.08, .20, .56), warm=(1., 1., 1.), a=.34, b=.06, sat=1.0)); T = (.72, .86, 1.12)
    P = [(.008, .022, .040), (.022, .052, .072), (.080, .13, .16), (.030, .028, .040), (.085, .075, .085)]
    for sd, x, y, k, dm in ((4, 78, 590, 1.55, .50), (2, -20, 574, 2.55, .40), (1, 892, 590, 1.55, .50), (9, 982, 574, 2.6, .40)): S, Lf = fir(sd, 120, 4.2); f.tree(x, y, S, Lf, P, k, (60, 150), dim=dm, tint=T, snow=.8)
    return f.cut()
# ---- 나머지 열두 곳(2026-12-30): 그 땅의 덤불·갈대·마른 나무·비석·바위를 어둡게. 무릎 높이라 싸움을 가리지 않음
from woods import shrub, reed, dead3
from solids import rock as rock_, gems, grave, mt, pr
DAY, NIGHT, DUSK, HELL, CAVE = ((-.45, .75, -.2), (3.2, 3.4, 3.0), (.30, .42, .40)), ((.30, .85, -.30), (1.7, 2.6, 3.6), (.16, .28, .50)), ((.40, .60, -.40), (4.0, 2.6, 1.5), (.40, .28, .24)), ((.1, .5, -.6), (4.2, 1.6, .9), (.34, .18, .20)), ((.1, .7, -.4), (2.4, 2.8, 3.2), (.26, .30, .40))
FAB = dict(cool=(.10, .18, .46), warm=(1., .96, .88), a=.28, b=.06, sat=1.05); TONE = (.58, 1.06, 1.10)
GREEN, WET, NIGHT_, AMBER, MOSS, BARE = [(.010, .044, .024), (.036, .110, .034), (.150, .225, .060), (.050, .036, .030), (.180, .130, .095)], [(.006, .034, .038), (.020, .088, .080), (.080, .200, .160), (.034, .032, .032), (.12, .10, .09)], [(.006, .020, .040), (.018, .050, .076), (.070, .135, .17), (.028, .026, .038), (.09, .08, .09)], [(.060, .036, .014), (.170, .100, .026), (.42, .27, .080), (.050, .028, .024), (.20, .11, .07)], [(.010, .036, .020), (.030, .090, .036), (.110, .200, .080), (.036, .032, .026), (.13, .11, .08)], [(.01, .01, .01), (.02, .02, .02), (.04, .04, .04), (.030, .024, .034), (.115, .090, .115)]
def pair(look, L):
    """L = (종류, x, y, 배율, 밝기, 번호, …). 오른쪽은 거울 자리에 다른 번호로"""
    sun, sunc, amb = look; f = Front(sun, sunc, amb, TONE, FAB)
    for side in (0, 1):
        for kind, x, y, k, dm, sd, *o in L:
            X_ = W - x if side else x; s_ = sd + 7 * side; T = (1, 1, 1)
            if kind == 'bush': S, Lf = shrub(s_, 260); f.tree(X_, y, S, Lf, o[0], k, (46, 44), dim=dm, tint=T, dens=.8)
            elif kind == 'reed': S, Lf = reed(s_, 34, (20, 46), 5, 10); f.tree(X_, y, S, Lf, o[0], k, (40, 60), dim=dm, tint=T, dens=.3, bark=.3)
            elif kind == 'dead': S, Lf = dead3(s_, 58, 8, 5, .62, .24); f.tree(X_, y, S, Lf, BARE, k, (110, 150), dim=dm, tint=o[0] if o else T)
            elif kind == 'fir': S, Lf = fir(s_, 120, 4.2); f.tree(X_, y, S, Lf, NIGHT_, k, (60, 150), dim=dm, tint=T)
            elif kind == 'rock': w, h = int(70 * k), int(44 * k); f.solid(X_, y, rock_(s_, w, h, None, 0, 4), [o[0]], int(w * 1.9), int(h * 2.4), int(h * .5), dim=dm, tint=T)
            elif kind == 'gem': f.solid(X_, y, gems(s_, 1.9 * k, 0, 1, 7, 1.15), o[0], int(150 * k), int(120 * k), int(22 * k), dim=dm, tint=T)
            elif kind == 'grave': f.solid(X_, y, grave(o[1][side], (-.12, .10)[side], 1.9 * k), [o[0], o[0]], int(110 * k), int(130 * k), int(22 * k), dim=dm, tint=T)
    for side in (0, 1):      # 가운데 싸움터로 138칸 넘게 뻗은 가지가 있으면 그만큼 화면 밖으로 물러섬
        z = np.s_[:, W // 2:] if side else np.s_[:, :W // 2]; xs = np.nonzero(f.a[z].any(0))[0]; over = (138 - (W // 2 - xs.min())) if side else xs.max() + 1 - 138; over = -over if side else over
        if over > 0:
            for v in (f.a, f.c):
                s_ = v[z].copy(); s_[:] = 0
                if side: s_[:, over:] = v[z][:, :-over]
                else: s_[:, :-over] = v[z][:, over:]
                v[z] = s_
    return f.cut()
ST_ = lambda c0, c1, **k: mt(0, c0, c1, **k); CR = lambda c0, c1, em: mt(3, c0, c1, em, sp=.7)
ASH, TOMB, STORM, VOID, EARTH, MOSSY, SAND_ = ST_((.040, .032, .034), (.15, .12, .12)), ST_((.070, .080, .092), (.24, .28, .32)), ST_((.075, .066, .092), (.26, .24, .33)), ST_((.044, .032, .062), (.16, .12, .22)), ST_((.090, .066, .048), (.30, .22, .16)), ST_((.070, .070, .062), (.24, .24, .21), moss=.5), ST_((.17, .085, .050), (.50, .27, .15))
FRONTS = {
    'forest-1': lambda: pair(DAY, [('bush', 74, 566, 2.5, .46, 3, GREEN), ('rock', 128, 566, .72, .50, 5, MOSSY), ('bush', 4, 556, 3.5, .38, 4, GREEN)]),
    'forest-2': lambda: pair(NIGHT, [('reed', 82, 566, 1.7, .55, 5, WET), ('bush', 60, 572, 2.3, .48, 3, WET), ('reed', 12, 560, 3.0, .42, 7, WET)]),
    'forest-3': lambda: pair(NIGHT, [('fir', 78, 596, 1.5, .52, 4), ('bush', 98, 572, 1.6, .50, 6, NIGHT_), ('fir', -18, 580, 2.4, .42, 2)]),
    'stage-4': lambda: pair(DUSK, [('dead', 42, 580, 1.2, .55, 5, (1.1, .9, .8)), ('bush', 92, 570, 1.8, .46, 4, AMBER), ('rock', 10, 566, 1.5, .42, 6, SAND_)]),
    'stage-6': lambda: pair(NIGHT, [('dead', 26, 590, 1.4, .55, 3, (1.0, .84, 1.2)), ('grave', 112, 574, .92, .52, 2, STORM, (0, 2)), ('rock', 8, 568, 1.3, .42, 7, STORM)]),
    'stage-7': lambda: pair(HELL, [('rock', 92, 572, .95, .62, 3, ASH), ('dead', 34, 588, 1.3, .50, 6, (1.2, .8, .7)), ('rock', 2, 566, 1.9, .50, 5, ASH)]),
    'stage-8': lambda: pair(DAY, [('reed', 90, 568, 1.6, .46, 6, MOSS), ('dead', 10, 596, 1.35, .42, 8, (.8, 1.05, .8)), ('bush', 40, 570, 2.7, .36, 5, MOSS)]),
    'stage-9': lambda: pair(NIGHT, [('grave', 110, 574, .95, .56, 3, TOMB, (1, 0)), ('dead', 20, 590, 1.35, .50, 5, (.86, 1.0, 1.1)), ('rock', 6, 566, 1.3, .42, 4, TOMB)]),
    'stage-10': lambda: pair(HELL, [('gem', 104, 574, .72, .62, 4, [CR((.12, .02, .20), (.62, .18, .85), (.10, .02, .16)), VOID]), ('rock', 30, 566, 1.7, .52, 6, VOID)]),
    'stage-11': lambda: pair(CAVE, [('gem', 100, 574, .74, .54, 5, [CR((.02, .16, .30), (.28, .80, 1.05), (.02, .12, .20)), EARTH]), ('rock', 26, 566, 1.7, .46, 3, EARTH)]),
    'stage-12': lambda: pair(HELL, [('gem', 100, 574, .70, .60, 3, [CR((.32, .03, .02), (1.1, .26, .14), (.30, .03, .02)), ASH]), ('rock', 26, 566, 1.7, .52, 8, ASH)]),
    'stage-13': lambda: pair(HELL, [('gem', 104, 574, .78, .62, 9, [CR((.32, .02, .06), (1.1, .24, .30), (.28, .02, .05)), ASH]), ('rock', 24, 566, 1.7, .50, 4, ASH)]),
}
if __name__ == '__main__':
    import sys; F_ = os.path.join(ROOT, 'src/scenes/frontMeta.js'); T_ = open(F_).read(); meta = json.loads(T_[T_.index('{'):T_.rindex('}') + 1]); ALL_ = dict(FRONTS, **{'stage-5': stage_5}); K = ['forest-1', 'forest-2', 'forest-3'] + [f'stage-{i}' for i in range(4, 14)]
    for art in sys.argv[1:] or K:
        (l, lp), (r, rp) = ALL_[art](); w, h = l.shape[1] + 2 + r.shape[1], max(l.shape[0], r.shape[0]); at = np.zeros((h, w, 4), np.uint8); at[:l.shape[0], :l.shape[1]] = l; at[:r.shape[0], l.shape[1] + 2:] = r
        Image.fromarray(at, 'RGBA').resize((w * 2, h * 2), 0).save(f'{OUT}/front-{art}.webp', lossless=True, method=6, quality=100)
        meta[art] = dict(l=[0, 0, l.shape[1], l.shape[0], *lp], r=[l.shape[1] + 2, 0, r.shape[1], r.shape[0], *rp]); print(art, meta[art], os.path.getsize(f'{OUT}/front-{art}.webp') // 1024, 'KB')
    meta = {k: meta[k] for k in K if k in meta}; open(F_, 'w').write('// tools/scenery/hanta_front.py가 씀: 앞 그림 두 장의 칸[x, y, 너비, 높이, 화면에 놓을 칸 x, y](960×540칸, 파일은 2배)\nexport default ' + json.dumps(meta) + ';\n')
