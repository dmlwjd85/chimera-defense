"""한타 전장의 앞 그림(2026-12-28 그래픽 A급 ④ 앞뒤 깊이): 화면 바로 앞 두 귀퉁이에 서는 어두운 나무와 바위. 배경과 같은 붓·같은 칸(960×540).
온 화면 그림이 아니라 귀퉁이만 잘라 두 장으로 묶음(덧칠하는 넓이를 줄이려고).
쓰는 법: python3 tools/scenery/hanta_front.py → public/assets/hanta/front-<스테이지>.webp(칸 그림의 2배) + src/scenes/frontMeta.js"""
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
if __name__ == '__main__':
    meta = {}
    for art, fn in (('stage-5', stage_5),):
        (l, lp), (r, rp) = fn(); w, h = l.shape[1] + 2 + r.shape[1], max(l.shape[0], r.shape[0]); at = np.zeros((h, w, 4), np.uint8); at[:l.shape[0], :l.shape[1]] = l; at[:r.shape[0], l.shape[1] + 2:] = r
        Image.fromarray(at, 'RGBA').resize((w * 2, h * 2), 0).save(f'{OUT}/front-{art}.webp', lossless=True, method=6, quality=100)
        meta[art] = dict(l=[0, 0, l.shape[1], l.shape[0], *lp], r=[l.shape[1] + 2, 0, r.shape[1], r.shape[0], *rp]); print(art, meta[art], os.path.getsize(f'{OUT}/front-{art}.webp') // 1024, 'KB')
    open(os.path.join(ROOT, 'src/scenes/frontMeta.js'), 'w').write('// tools/scenery/hanta_front.py가 씀: 앞 그림 두 장의 칸[x, y, 너비, 높이, 화면에 놓을 칸 x, y](960×540칸, 파일은 2배)\nexport default ' + json.dumps(meta) + ';\n')
