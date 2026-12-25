"""동작 만드는 손: 자세 몇 개(시각, 자세)를 부드럽게 잇기 · 늦게 따라오는 것(망토·귀·날개) · 발 놀림 · 시트로 묶기"""
import json, os, sys, numpy as np
from scipy.ndimage import label
from kit import Z, MID, hexrgb
from scipy.interpolate import PchipInterpolator
TAU = 2 * np.pi; sin, cos, pi = np.sin, np.cos, np.pi
ONE = {'x', 'y', 'z', 'pitch', 'yaw', 'roll', 'sq', 'zoom', 'jaw', 'wv', 'wa', 'sink'}; RAW = {'face', 'hide', 'order', 'lock'}
def keys(K):
    """K = [(시각, 자세)…]. 한 번이라도 나온 값은 이어서 움직이고, 처음·끝에 없으면 0에서 시작·끝. face·order·hide는 그 시각부터 그대로"""
    ch, st = {}, {}
    for t, d in K:
        for k, v in d.items():
            if k in RAW: st.setdefault(k, []).append((t, v)); continue
            v = np.ravel(v).astype(float); ch.setdefault(k, []).append((t, np.r_[v, np.zeros((1 if k in ONE else 3) - len(v))]))
    f = {}
    for k, L in ch.items():
        if L[0][0] > K[0][0]: L.insert(0, (K[0][0], L[0][1] * 0))
        if L[-1][0] < K[-1][0]: L.append((K[-1][0], L[-1][1] * 0))
        f[k] = PchipInterpolator([a for a, _ in L], np.stack([b for _, b in L])) if len(L) > 1 else (lambda t, v=L[0][1]: v)
    def at(t):
        t = min(max(t, K[0][0]), K[-1][0]); o = {k: (float(g(t)[0]) if k in ONE else g(t).tolist()) for k, g in f.items()}
        for k, L in st.items():
            v = [x for a, x in L if a <= t + 1e-6]
            if v and v[-1] is not None: o[k] = v[-1]
        return o
    return at
def follow(at, table, gain=1., loop=0):
    """table = [(뼈, 늦기 초, (앞뒤 빠르기, 위아래 빠르기, 세우기 빠르기)에 곱할 값, 최대 각도)]"""
    def g(t):
        o = at(t); e = .012; q = lambda s: at(s % loop) if loop else at(s)
        for b, lag, (a1, a2, a3), mx in table:
            a, c = q(t - lag - e), q(t - lag + e); v = [(c.get(k, 0) - a.get(k, 0)) / (2 * e) for k in ('x', 'y', 'pitch')]; w = float(np.clip(gain * (a1 * v[0] + a2 * v[1] + a3 * v[2]), -mx, mx)); p = (list(np.ravel(o.get(b, [0, 0, 0]))) + [0, 0, 0])[:3]; p[0] += w; o[b] = p
        return o
    return g
def foot(ph, duty, fwd, back, lift, curl):
    """걷는 발: 딛고 뒤로 밀리다가(duty) 들어 앞으로"""
    ph %= 1
    if ph < duty: k = ph / duty; r = max(0, (k - .7) / .3); return [fwd - (fwd + back) * k, 0, 24 * r * r]
    k = (ph - duty) / (1 - duty); e = k - sin(TAU * k) / TAU * .8; return [-back + (fwd + back) * e, lift * sin(pi * k ** .85) ** 1.1, 24 + (curl - 24) * min(1, k / .3) if k < .3 else curl * (1 - (k - .3) / .7)]
def shake(K, t0, t1, dt, base, amp):
    """t0~t1 동안 온몸을 떪(포효·울부짖음)"""
    for i, t in enumerate(np.arange(t0, t1 - 1e-6, dt)):
        s = 1 if i % 2 else -1; d = {k: (v if k in RAW else (np.ravel(v).astype(float).tolist() if k not in ONE else float(v))) for k, v in base.items()}
        for k, v in amp.items():
            b = d.get(k, 0 if k in ONE else [0, 0, 0]); d[k] = b + s * v if k in ONE else [x + s * y for x, y in zip((list(b) + [0, 0, 0])[:3], (list(v) + [0, 0, 0])[:3])]
        K.append((round(float(t), 3), d))
    return K
U = 1 / 60
class Set:
    """한 보스의 동작 묶음. loops {이름: (함수(0~1), 장 수, 한 장 초)}, clips {이름: (함수(초), [장마다 60분의 몇 초], [닿는 때…] 또는 None, 멈칫 초)}"""
    def __init__(s, boss, loops, clips, basic): s.b, s.loops, s.clips, s.basic = boss, loops, clips, basic
    def frames(s, n):
        if n in s.loops: f, k, d = s.loops[n]; return [(f(i / k), d) for i in range(k)], None
        f, du, hit, _ = s.clips[n]; du = np.array(du) * U; t0 = np.r_[0, np.cumsum(du)[:-1]]; at = t0 + du * .4; h = None
        if hit: h = [int(np.abs(t0 - x).argmin()) for x in hit]; at = at.copy(); at[h] = hit
        return [(f(float(t)), float(d)) for t, d in zip(at, du)], h
    def one(s, P, prev, hold):
        """자세 하나를 찍음: 발이 땅 밑으로 나가면 올리고, sink면 땅 아래를 자름"""
        B = s.b; sole = B.sole
        for _ in range(6):
            a = B.draw(P, prev, hold); low = np.nonzero((a >= 0).any(1))[0].max() - sole
            if P.get('sink', 0) > .5: a[sole + 1:] = -1; q = a[sole] >= 0; a[sole][q] = B.lines[0]; lb, nl = label(a >= 0, np.ones((3, 3))); cn = np.bincount(lb.ravel()); cn[0] = 99; a[cn[lb] < 14] = -1; break      # 땅속으로 가라앉음: 땅 아래는 자름
            if low <= 0: break
            up = round(low * .8) / Z or .5 / Z; P = {**P, 'y': P.get('y', 0) + up}
            if 'lock' in P: P['lock'] = [P['lock'][0], P['lock'][1] - up]
        return a, B.last
    def clip(s, n):
        B = s.b; fr, h = s.frames(n); loop = n in s.loops; hold = .62 if loop else .8; T = getattr(B, 'twin', None); o = []; runs = [[p for p, _ in fr]]
        if T:      # 쌍둥이: 뒤에 선 형제가 조금 늦게 같은 동작을 함. twin = dict(dx, dy, lag 초, dark 색 번호표)
            if loop: f, k, d = s.loops[n]; runs.append([f((i / k - T.get('lag', .08) / (k * d)) % 1) for i in range(k)])
            else: f, du, _, _ = s.clips[n]; t0 = np.r_[0, np.cumsum(np.array(du) * U)[:-1]] + np.array(du) * U * .4; runs.append([f(max(0., float(t) - T.get('lag', .08) * min(1, float(t) / .2))) for t in t0])
        out = []
        for Ps in runs:
            Ps = B.steady(Ps, loop); prev = None; q = []
            for turn in range(2 if loop else 1):
                for P in Ps:
                    a, prev = s.one(P, prev, hold)
                    if turn or not loop: q.append(a)
            out.append(q)
        if T:
            dx, dy = int(round(T['dx'] * Z)), int(round(T['dy'] * Z)); lut = np.array(T['dark'] + [-1])
            for a, b in zip(*out): c = np.full_like(b, -1); hh, ww = b.shape; ys, xs = np.nonzero(b >= 0); Y_, X_ = ys + dy, xs + dx; k = (Y_ >= 0) & (Y_ < hh) & (X_ >= 0) & (X_ < ww); c[Y_[k], X_[k]] = lut[b[ys[k], xs[k]]]; o.append(np.where(a >= 0, a, c))
        else: o = out[0]
        bad = [i for i, a in enumerate(o) if (a[:, 0] >= 0).any() or (a[:, -1] >= 0).any() or (a[0] >= 0).any()]
        return n, o, [d for _, d in fr], h, bad
KEYNAME = lambda n: n if n in ('idle', 'move', 'run', 'push', 'hit', 'down') else 'bm_' + n
def pack(cells, rects):
    """그림들을 키 순서로 줄지어 한 장에. 폰이 받는 한계(4096) 안에서 가장 작은 너비를 고름"""
    best = None
    for W in (2048, 3072, 3584, 4096):
        x = y = row = 0; pos = {}
        for k in sorted(cells, key=lambda k: -cells[k].shape[0]):
            h, w = cells[k].shape
            if x + w > W: x, y, row = 0, y + row + 1, 0
            pos[k] = (x, y); x += w + 1; row = max(row, h)
        H = y + row
        if H <= 4096 and (best is None or W * H < best[0]): best = (W * H, W, H, pos)
    assert best, f'시트가 4096을 넘음({H}): 장 수를 줄일 것'; _, W, H, pos = best
    for k, (x, y) in pos.items(): rects[k][:2] = [int(x), int(y)]
    return W, H
def save_sheet(sh, pal, f):
    from PIL import Image
    n = len(pal); a = np.where(sh == 255, n, sh).astype(np.uint8); im = Image.fromarray(a, 'P'); im.putpalette(sum([hexrgb(c) for c in pal], []) + [0, 0, 0]); im.save(f, transparency=n, optimize=True, bits=8)
mixhex = lambda a, b: '#%02x%02x%02x' % tuple((x + y + 1) // 2 for x, y in zip(hexrgb(a), hexrgb(b)))
def export(sets, sp, ax, variants, note, main, skill, channel=None, scale=round(.55 / Z, 5), public=None):
    """모든 동작 → public/assets/dotm/<sp>{,_t1,_t2}.png + data. main = attack으로도 쓸 기술, skill = 큰 기술, channel = (기술, 첫 장, 끝 장) 막대 시전 되풀이"""
    from multiprocessing import Pool
    from PIL import Image
    public = public or os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'public'); B = sets.b; names = [*sets.loops, *sets.clips]; sole = B.sole; AX = B.ox + ax * Z
    global _S; _S = sets
    with Pool(2) as p: res = {r[0]: r for r in p.map(_go, sorted(names, key=lambda n: -len(sets.frames(n)[0])), 1)}
    for n in names:
        if res[n][4]: print('!! 칸 밖으로 잘림', n, res[n][4])
    cells, rects, S = {}, {}, {'top': None}
    for n in names:
        _, fr, du, h, _ = res[n]; ids = []
        for i, a in enumerate(fr): ys, xs = np.nonzero(a >= 0); x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1; k = f'{sp}_adult_{n}_{i:02d}'; cells[k] = a[y0:y1, x0:x1]; rects[k] = [0, 0, int(x1 - x0), int(y1 - y0), int(round(x0 - AX)), int(y0 - sole - 1)]; ids.append(k)
        c = {'frames': ids, 'durs': [round(float(d), 4) for d in du]}
        if n in sets.loops: c['loop'] = True
        if n == 'down': c['stay'] = True
        if h: t = np.r_[0, np.cumsum(du)]; sec = sets.clips[n][3]; c['hold'] = {'frame': h[0], 'sec': sec}; c['events'] = [[round(float(t[h[0]]) + .002, 4), 'hit']] + ([[round(float(t[h[1]]) + sec + .002, 4), 'hit2']] if len(h) > 1 else []); c['drawn'] = True
        S[KEYNAME(n)] = c
    g, st = S['bm_' + main], S['bm_' + skill]; S['attack'] = g; S['skill'] = {**st, 'events': [[round(st['events'][0][0] - .002, 4), 'cast'], *st['events']]}
    if channel: c = S['bm_' + channel[0]]; S['bm_channel'] = {'frames': c['frames'][channel[1]:channel[2]], 'durs': c['durs'][channel[1]:channel[2]], 'loop': True}
    W, H = pack(cells, rects); sh = np.full((H, W), 255, np.uint8)
    for k, a in cells.items(): X, Y = rects[k][:2]; z = sh[Y:Y + a.shape[0], X:X + a.shape[1]]; z[a >= 0] = a[a >= 0]
    top = -min(r[5] for k, r in rects.items() if '_idle_' in k); fh = -min(r[5] for r in rects.values()) + 8; l, rr = -min(r[4] for r in rects.values()) + 4, max(r[4] + r[2] for r in rects.values()) + 4; S['top'] = int(fh - 3 - top)
    for t in ('', '_t1', '_t2'):
        v_ = variants[t[1:]] if t else {}; vc = lambda c: v_[c] if c in v_ else mixhex(vc(MID[c][0]), vc(MID[c][1])) if c in MID else c; pal = [vc(c) for c in B.pal]; s = sp + t; f_ = os.path.join(public, 'assets', 'dotm', s + '.png')
        if t: os.path.exists(f_) and os.remove(f_)      # 난이도 옷은 그림이 같아 색판만 적어 둠(src/rig/plte.js)
        else: save_sheet(sh, pal, f_)
        ren = lambda k: k.replace(sp + '_', s + '_', 1); S2 = {n: ({**c, 'frames': [ren(f) for f in c['frames']]} if isinstance(c, dict) else c) for n, c in S.items()}
        d = dict(note=note, species=s, sheet='dot-m-' + s, file=f'assets/dotm/{sp}.png', **({'plte': pal} if t else {}), frameW=int(l + rr), frameH=int(fh), foot=int(fh - 3), cols=1, anchorX=int(l), palette=list(dict.fromkeys(pal)), fine=Z, rects={ren(k): r for k, r in rects.items()}, frames=[ren(k) for k in rects], standing=[ren(k) for k in rects if '_idle_' in k], attacks=['attack', 'skill'], sets={'adult': S2}, stages={'adult': {'set': 'adult', 'scale': scale}})
        json.dump(d, open(os.path.join(public, 'data', 'dotm', s + '.dot.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
    print('장', len(cells), '시트', W, H, '칸', d['frameW'], d['frameH'], {n: len(res[n][1]) for n in names})
def _go(n): return _S.clip(n)
def poses(sets, names, f, cols=8, sc=1.5, crop=None):
    """미리보기(짧게): 기술마다 준비·닿음·여운 장만"""
    from PIL import Image, ImageDraw
    ims = []
    for n in names:
        _, o, du, h, bad = sets.clip(n); N = len(o); pick = sorted({max(0, h[0] - 3), h[0] - 1, h[0], min(N - 1, h[0] + 3)} | ({h[1]} if len(h) > 1 else set())) if h else [0, N // 3, 2 * N // 3, N - 1]
        for i in pick: im = Image.fromarray(sets.b.image(o[i])); b = Image.new('RGBA', im.size, (92, 140, 88, 255)); b.paste(im, (0, 0), im); b = b.crop([int(v * Z) for v in crop]) if crop else b; b = b.resize((int(b.width * sc), int(b.height * sc)), 0 if sc >= 1 else Image.LANCZOS); ImageDraw.Draw(b).text((3, 2), f'{n} {i}' + (' HIT' if h and i in h else '') + (' !!' if bad else ''), fill=(255, 255, 0)); ims.append(b)
    w, h = ims[0].size; o = Image.new('RGB', (w * cols, h * ((len(ims) + cols - 1) // cols)))
    for i, m in enumerate(ims): o.paste(m, (i % cols * w, i // cols * h))
    o.save(f); print(f, o.size)
def sheet(sets, names, f, cols=8, sc=2, crop=None):
    """미리보기: 한 동작을 펼쳐 봄"""
    from PIL import Image, ImageDraw
    rows = []
    for n in names:
        _, o, du, h, bad = sets.clip(n); ims = []
        for i, a in enumerate(o): im = Image.fromarray(sets.b.image(a)); b = Image.new('RGBA', im.size, (92, 140, 88, 255)); b.paste(im, (0, 0), im); b = b.crop([int(v * Z) for v in crop]) if crop else b; b = b.resize((int(b.width * sc), int(b.height * sc)), 0 if sc >= 1 else Image.LANCZOS); ImageDraw.Draw(b).text((3, 2), f'{n} {i}' + (' HIT' if h and i in h else '') + (' !!' if i in bad else ''), fill=(255, 255, 0)); ims.append(b)
        rows += [ims[i:i + cols] for i in range(0, len(ims), cols)]
    w, h = rows[0][0].size; o = Image.new('RGB', (w * cols, h * len(rows)))
    for j, r in enumerate(rows):
        for i, m in enumerate(r): o.paste(m, (i * w, j * h))
    o.save(f); print(f, o.size)

# ---- 보스 파일이 함께 쓰는 줄임말
C = lambda **k: k
mix = lambda *d: {k: v for x in d for k, v in x.items()}
def run_cli(sets, k, sid, name, ax, var, src, main, skill, channel, crop=None, cols=10):
    """python3 <보스>.py | poses <png> 기술… | sheet <png> 기술… | parts <png> | export"""
    from PIL import Image
    from kit import view
    a = sys.argv[1:]; B = sets.b
    if not a: r = B.rest(k); print('윤곽 겹침', r[0], '같은 색', r[1]); h, w = k.shape; im = np.asarray(view(Image.fromarray(B.image(r[2][B.oy:B.oy + h, B.ox:B.ox + w])), 3)).copy(); im2 = im.copy(); im2[np.repeat(np.repeat(B.diff, 3, 0), 3, 1)] = (255, 0, 0); Image.fromarray(np.hstack([im, im2])).save('/tmp/bs/rest.png')
    elif a[0] == 'export': export(sets, 'en_' + sid, ax, var, f'{name} 새 도트({src}를 보고 직접 찍음, 2026-12-25). 만든 도구 tools/dotpaint/boss', main, skill, channel)
    elif a[0] == 'poses': poses(sets, a[2:] or [*sets.clips], a[1], cols, 1.0, crop)
    elif a[0] == 'parts': B.parts(a[1])
    elif a[0] == 'sheet': sheet(sets, a[2:], a[1], cols, .9, crop)
def hurts(up, limp, tip=(), brace=None, sink=True):
    """맞음·비틀거림·쓰러짐(발 없이 떠다니는 보스). up = 팔이 튀어 오른 자세, limp = 늘어진 자세, brace = 버티는 자세"""
    k = lambda d, s: {n: ([x * s for x in v] if not np.isscalar(v) else v * s) for n, v in d.items()}; brace = brace or k(limp, .5)
    fl = keys([(0, mix(C(x=-5, pitch=7, head=[6, -6], jaw=3), k(up, .4))), (.05, mix(C(x=-14, y=4, pitch=14, yaw=-12, chest=[5], head=[12, -8], jaw=7, sq=-6), up)), (.13, mix(C(x=-14, pitch=2, yaw=-4, sq=6), k(up, .2))), (.22, C(x=-6, y=2)), (.3, {})])
    st = keys([(0, C(x=-6, y=4, pitch=9)), (.09, mix(C(x=-20, y=10, pitch=22, yaw=-12, chest=[8], head=[14, -8], jaw=8, sq=-9), up)), (.20, mix(C(x=-26, y=5, pitch=16, yaw=-6, head=[10], jaw=5), k(up, .7))), (.32, mix(C(x=-24, y=-1, pitch=-10, chest=[-8], head=[-14], jaw=2, sq=12), brace))] + [(.44 + .13 * i, mix(C(x=-23 + 2 * i, y=-1, yaw=(9, -9, 5)[i], pitch=-8, chest=[-6], head=[-12, (10, -10, 5)[i]], jaw=2, sq=10), brace)) for i in range(3)] + [(.82, C(x=-7, y=4, yaw=0, sq=-3, pitch=0, head=[0])), (.92, {})])
    s = (lambda a: dict(sink=a)) if sink else (lambda a: {})
    dn = keys([(0, C(x=-5, y=4, pitch=8)), (.10, mix(C(x=-14, y=12, pitch=20, chest=[8], head=[16], jaw=9, sq=-12, zoom=.04), up)), (.24, mix(C(x=-16, y=12, pitch=18, chest=[8], head=[18], jaw=8, sq=-12), up)), (.38, mix(C(x=-12, y=1, pitch=0, head=[2], jaw=4, sq=12), s(16), brace)), (.54, mix(C(x=-10, sq=22, pitch=-4, head=[-8], jaw=2), s(48), limp)), (.70, mix(C(x=-10, sq=26, pitch=-6, head=[-14], jaw=3), s(66), limp)), (.88, mix(C(x=-10, sq=28, pitch=-7, head=[-17], jaw=1), s(72), limp)), (.98, mix(C(x=-10, sq=28, pitch=-7, head=[-17], jaw=1), s(72), limp))])
    return fl, st, dn
def flow(f, sp=9., wa=1.2):
    """기술 동안에도 연기·불꽃이 흐름(wv·wa)"""
    def h(t): o = f(t); o['wv'] = o.get('wv', 0) + sp * t; o.setdefault('wa', wa); return o
    return h
def ripple(B, k, cx, cy, sx, sy, ay=1., amp=2.4):
    """연기 일렁임: 가운데에서 멀수록 크게(B.warp에 넣음)"""
    def f(o, u, b, P):
        a = P.get('wa', 1); w = P.get('wv', 0); d = np.clip(np.hypot((u[:, 0] - cx) / sx, (u[:, 1] - cy) / sy) - .35, 0, 1.2); o = o.copy(); o[:, 0] += a * d * amp * np.sin(u[:, 1] * .17 - w + k); o[:, 1] += ay * a * d * amp * .9 * np.sin(u[:, 0] * .15 - w + k * 1.7); return o
    return f
def jawdrop(y0, y1, x0, half, soft, head='head'):
    """아래턱이 늘어나며 벌어짐"""
    def f(o, u, b, P):
        j = P.get('jaw', 0)
        if abs(j) < .2: return o
        w = np.clip((u[:, 1] - y0) / (y1 - y0), 0, 1); w = w * w * (3 - 2 * w); e = np.clip((half - np.abs(u[:, 0] - x0)) / soft, 0, 1); return o + (w * e * j)[:, None] * (b[head].r @ np.array([-.12, 1, 0.]))
    return f
CL = [3, 3, 4, 4, 3, 2, 2, 4, 4, 4, 4, 4, 4, 4, 4]      # 흔한 기술 박자(60분의 몇 초)
