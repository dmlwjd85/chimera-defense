"""동작 만드는 손: 자세 몇 개(시각, 자세)를 부드럽게 잇기 · 늦게 따라오는 것(망토·귀·날개) · 발 놀림 · 시트로 묶기"""
import json, os, sys, numpy as np
from scipy.ndimage import label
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
    def clip(s, n):
        B = s.b; fr, h = s.frames(n); loop = n in s.loops; Ps = B.steady([p for p, _ in fr], loop); prev = None; o = []; sole = B.OY + int(B.ground)
        for turn in range(2 if loop else 1):
            for P in Ps:
                for _ in range(6):
                    a = B.draw(P, prev, .62 if loop else .8); low = np.nonzero((a >= 0).any(1))[0].max() - sole
                    if P.get('sink', 0) > .5: a[sole + 1:] = -1; q = a[sole] >= 0; a[sole][q] = B.lines[0]; lb, nl = label(a >= 0, np.ones((3, 3))); cn = np.bincount(lb.ravel()); cn[0] = 99; a[cn[lb] < 14] = -1; break      # 땅속으로 가라앉음: 땅 아래는 자름
                    if low <= 0: break
                    P = {**P, 'y': P.get('y', 0) + low * .8}
                    if 'lock' in P: P['lock'] = [P['lock'][0], P['lock'][1] - round(low * .8)]
                prev = B.last
                if turn or not loop: o.append(a)
        bad = [i for i, a in enumerate(o) if (a[:, 0] >= 0).any() or (a[:, -1] >= 0).any() or (a[0] >= 0).any()]
        return n, o, [d for _, d in fr], h, bad
KEYNAME = lambda n: n if n in ('idle', 'move', 'run', 'push', 'hit', 'down') else 'bm_' + n
def export(sets, sp, ax, variants, note, main, skill, channel=None, scale=.55, public=None):
    """모든 동작 → public/assets/dotm/<sp>{,_t1,_t2}.png + data. main = attack으로도 쓸 기술, skill = 큰 기술, channel = (기술, 첫 장, 끝 장) 막대 시전 되풀이"""
    from multiprocessing import Pool
    from PIL import Image
    public = public or os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'public'); B = sets.b; names = [*sets.loops, *sets.clips]; sole = B.OY + int(B.ground); AX = B.OX + ax
    global _S; _S = sets
    with Pool(2) as p: res = {r[0]: r for r in p.map(_go, sorted(names, key=lambda n: -len(sets.frames(n)[0])), 1)}
    for n in names:
        if res[n][4]: print('!! 칸 밖으로 잘림', n, res[n][4])
    cells, rects, S = {}, {}, {'top': None}
    for n in names:
        _, fr, du, h, _ = res[n]; ids = []
        for i, a in enumerate(fr): ys, xs = np.nonzero(a >= 0); x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1; k = f'{sp}_adult_{n}_{i:02d}'; cells[k] = a[y0:y1, x0:x1]; rects[k] = [0, 0, int(x1 - x0), int(y1 - y0), int(x0 - AX), int(y0 - sole - 1)]; ids.append(k)
        c = {'frames': ids, 'durs': [round(float(d), 4) for d in du]}
        if n in sets.loops: c['loop'] = True
        if n == 'down': c['stay'] = True
        if h: t = np.r_[0, np.cumsum(du)]; sec = sets.clips[n][3]; c['hold'] = {'frame': h[0], 'sec': sec}; c['events'] = [[round(float(t[h[0]]) + .002, 4), 'hit']] + ([[round(float(t[h[1]]) + sec + .002, 4), 'hit2']] if len(h) > 1 else []); c['drawn'] = True
        S[KEYNAME(n)] = c
    g, st = S['bm_' + main], S['bm_' + skill]; S['attack'] = g; S['skill'] = {**st, 'events': [[round(st['events'][0][0] - .002, 4), 'cast'], *st['events']]}
    if channel: c = S['bm_' + channel[0]]; S['bm_channel'] = {'frames': c['frames'][channel[1]:channel[2]], 'durs': c['durs'][channel[1]:channel[2]], 'loop': True}
    W, x, y, row = 2048, 0, 0, 0
    for k in sorted(cells, key=lambda k: -cells[k].shape[0]):
        h, w = cells[k].shape
        if x + w > W: x, y, row = 0, y + row + 1, 0
        rects[k][:2] = [x, y]; x += w + 1; row = max(row, h)
    H = y + row; sh = np.full((H, W), 255, np.uint8)
    for k, a in cells.items(): X, Y = rects[k][:2]; z = sh[Y:Y + a.shape[0], X:X + a.shape[1]]; z[a >= 0] = a[a >= 0]
    top = -min(r[5] for k, r in rects.items() if '_idle_' in k); fh = -min(r[5] for r in rects.values()) + 8; l, rr = -min(r[4] for r in rects.values()) + 4, max(r[4] + r[2] for r in rects.values()) + 4; S['top'] = int(fh - 3 - top)
    for t in ('', '_t1', '_t2'):
        pal = [variants[t[1:]].get(c, c) if t else c for c in B.pal]; im = Image.fromarray(sh, 'P'); im.putpalette(sum([[int(c[i:i + 2], 16) for i in (1, 3, 5)] for c in pal], []) + [0] * (768 - 3 * len(pal))); s = sp + t; im.save(os.path.join(public, 'assets', 'dotm', s + '.png'), transparency=255); ren = lambda k: k.replace(sp + '_', s + '_', 1); S2 = {n: ({**c, 'frames': [ren(f) for f in c['frames']]} if isinstance(c, dict) else c) for n, c in S.items()}
        d = dict(note=note, species=s, sheet='dot-m-' + s, file=f'assets/dotm/{s}.png', frameW=int(l + rr), frameH=int(fh), foot=int(fh - 3), cols=1, anchorX=int(l), palette=pal, rects={ren(k): r for k, r in rects.items()}, frames=[ren(k) for k in rects], standing=[ren(k) for k in rects if '_idle_' in k], attacks=['attack', 'skill'], sets={'adult': S2}, stages={'adult': {'set': 'adult', 'scale': scale}})
        json.dump(d, open(os.path.join(public, 'data', 'dotm', s + '.dot.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
    print('장', len(cells), '시트', W, H, '칸', d['frameW'], d['frameH'], {n: len(res[n][1]) for n in names})
def _go(n): return _S.clip(n)
def poses(sets, names, f, cols=8, sc=1.5, crop=None):
    """미리보기(짧게): 기술마다 준비·닿음·여운 장만"""
    from PIL import Image, ImageDraw
    ims = []
    for n in names:
        _, o, du, h, bad = sets.clip(n); N = len(o); pick = sorted({max(0, h[0] - 3), h[0] - 1, h[0], min(N - 1, h[0] + 3)} | ({h[1]} if len(h) > 1 else set())) if h else [0, N // 3, 2 * N // 3, N - 1]
        for i in pick: im = Image.fromarray(sets.b.image(o[i])); b = Image.new('RGBA', im.size, (92, 140, 88, 255)); b.paste(im, (0, 0), im); b = b.crop(crop) if crop else b; b = b.resize((int(b.width * sc), int(b.height * sc)), 0 if sc >= 1 else Image.LANCZOS); ImageDraw.Draw(b).text((3, 2), f'{n} {i}' + (' HIT' if h and i in h else '') + (' !!' if bad else ''), fill=(255, 255, 0)); ims.append(b)
    w, h = ims[0].size; o = Image.new('RGB', (w * cols, h * ((len(ims) + cols - 1) // cols)))
    for i, m in enumerate(ims): o.paste(m, (i % cols * w, i // cols * h))
    o.save(f); print(f, o.size)
def sheet(sets, names, f, cols=8, sc=2, crop=None):
    """미리보기: 한 동작을 펼쳐 봄"""
    from PIL import Image, ImageDraw
    rows = []
    for n in names:
        _, o, du, h, bad = sets.clip(n); ims = []
        for i, a in enumerate(o): im = Image.fromarray(sets.b.image(a)); b = Image.new('RGBA', im.size, (92, 140, 88, 255)); b.paste(im, (0, 0), im); b = b.crop(crop) if crop else b; b = b.resize((int(b.width * sc), int(b.height * sc)), 0 if sc >= 1 else Image.LANCZOS); ImageDraw.Draw(b).text((3, 2), f'{n} {i}' + (' HIT' if h and i in h else '') + (' !!' if i in bad else ''), fill=(255, 255, 0)); ims.append(b)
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
    if not a: r = B.rest(k); print('윤곽 겹침', r[0], '같은 색', r[1]); h, w = k.shape; im = np.asarray(view(Image.fromarray(B.image(r[2][B.OY:B.OY + h, B.OX:B.OX + w])), 5)).copy(); im2 = im.copy(); im2[np.repeat(np.repeat(B.diff, 5, 0), 5, 1)] = (255, 0, 0); Image.fromarray(np.hstack([im, im2])).save('/tmp/bs/rest.png')
    elif a[0] == 'export': export(sets, 'en_' + sid, ax, var, f'{name} 새 도트({src}를 보고 직접 찍음, 2026-12-25). 만든 도구 tools/dotpaint/boss', main, skill, channel)
    elif a[0] == 'poses': poses(sets, a[2:] or [*sets.clips], a[1], cols, 1.0, crop)
    elif a[0] == 'parts': B.parts(a[1])
    elif a[0] == 'sheet': sheet(sets, a[2:], a[1], cols, .9, crop)
