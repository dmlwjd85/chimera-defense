"""보스 새 그림 → 살아 있는 도트(2026-12-29 "적 몬스터 도트 해상도랑 모션 업그레이드 … 지금 톤이 안맞아").
예전에는 동작 한 장 한 장을 시트로 구웠음(보스 하나에 1.4~2.3MB, 점이 동물의 두 배 굵기). 이제 부위 그림 한 벌과 뼈 자세만 저장하고 게임이 그 자리에서 찍음(src/rig/alive).
부위·뼈·자세는 <보스>.py 그대로. 그림만 newart.py의 새 도트로 바꾸고, 자세는 두 배 촘촘히 뽑음(한 장 1/30초).
뼈마다 3차원 자세를 2×4 행렬(x y z 1 → 화면)로 맞추므로, 몸을 돌릴 때 앞으로 나온 데가 더 움직이는 입체감이 남음.
쓰는 법: python3 tools/dotpaint/boss/live.py <보스…>   → public/data/alive/en_<이름>.json"""
import base64, importlib, json, os, re, runpy, sys, time
os.environ.setdefault('DOT_Z', '3.6'); HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import numpy as np, cv2
import kit, rig, anim, newart as N, dot
from kit import Z, hexrgb
from scipy.ndimage import distance_transform_edt as edt, binary_dilation, binary_erosion, binary_opening, label
OUT = os.path.join(N.ROOT, 'public', 'data', 'alive'); STEP = 12; PAD = 5; FPS = 30
b64 = lambda a: base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()
lab = dot.lab
def near(a, good): i = edt(~good, return_distances=False, return_indices=True); return a[i[0], i[1]]
def spread(v, ok, want):
    """ok 자리의 값(…, 채널)을 want 자리로 부드럽게 번지게 함(가까운 색 → 먼 데는 둘레의 평균)"""
    o = np.where(ok[..., None], v, 0).astype(np.float32); have = ok.copy(); base = near(v, ok).astype(np.float32); out = np.where(ok[..., None], v, base).astype(np.float32); acc = np.zeros_like(out); wt = np.zeros(ok.shape, np.float32)
    for s in (2.5, 6, 14, 30):
        w = cv2.GaussianBlur(ok.astype(np.float32), (0, 0), s); q = cv2.GaussianBlur(o, (0, 0), s); k = np.clip(w * 4, 0, 1) / s; acc += q / np.maximum(w, 1e-4)[..., None] * (k * (w > 1e-3))[..., None]; wt += k * (w > 1e-3)
    s = np.where((wt > 0)[..., None], acc / np.maximum(wt, 1e-6)[..., None], base); d = np.minimum(edt(~ok) / 2.5, 1)[..., None]; return np.where(want[..., None], base * (1 - d) + s * d, v)
class Rec(rig.Boss):
    """<보스>.py가 부르는 layer()를 받아 적기만 함(그림은 나중에 새 원화로)"""
    def poly(s, pts, sc=8):
        q = np.zeros(s.S, np.uint8); cv2.fillPoly(q, [np.round(((np.array(pts, float) + rig.PAD) * Z - .5) * 16).astype(np.int32)], 1, cv2.LINE_8, 4); return q > 0
    def layer(s, name, mask, chain, depth, bulge=0, more=(), ramp=None, bad=None, r=7, faces=None, clean=True, fill=None):
        m = s.pad(mask) if mask.shape != s.S else mask; e = np.zeros(s.S, bool)
        for p in more: e |= s.poly(p) if isinstance(p, (list, tuple)) else (s.pad(p) if p.shape != s.S else p)
        s.L.append(dict(name=name, chain=list(chain), depth=depth, bulge=bulge, r=r, vis=m & (s.A >= 0), hid=e, ramp=ramp, fill=fill, faces=faces or {})); s.idx = {l['name']: i for i, l in enumerate(s.L)}; return m | e, s.A
def boss(n, art=True):
    """<보스>.py를 새 그림으로 불러옴 → (동작 묶음, run_cli에 적힌 값들, 새 색표, 옛 색표)"""
    if n in ('boar', 'mini'):
        import boarlive as BL; up = UNDERPAINT.get(n, []); f = lambda n, body: (lambda o, pal, A, _, ps: (o, pal, A, ps))(*N.dots(n, body, under=len(up), **ART.get(n, {}))); got, pal, old, ns = BL.build(n, f, N.snap); got['under'] = [(gone, *q, got['A']) for gone, q in zip(up, got['ps'])]; got['like'] = LIKE.get(n, {}); got['sets'].b.L[BL.NAMES.index('head')]['lids'] = LIDS[n]; next(l for l in got['sets'].b.L if l['name'] == 'tail')['ring'] = 4; return got, pal, old, ns
    S = importlib.import_module(n + '_still'); g = S.g; old = list(S.PAL); body = g.k >= 0; pal = None
    if art:
        up = UNDERPAINT.get(n, []); o, pal, A, _, ps = N.dots(n, body, under=len(up), **ART.get(n, {})); own = near(g.own, g.own >= 0); own = N.snap(A, own, o >= 0); g.k[:] = np.where(o >= 0, o + len(old), -1); g.own[:] = own; S.PAL += ['#%02x%02x%02x' % tuple(int(v) for v in c) for c in pal]
    rig.Boss = Rec; got = {}
    anim.run_cli = lambda sets, k, sid, name, ax, var, src, main, skill, channel, crop=None, cols=10: got.update(sets=sets, k=k, sid=sid, name=name, ax=ax, var=var, main=main, skill=skill, channel=channel)
    ns = runpy.run_path(os.path.join(HERE, n + '.py'), run_name='live' if n in INFO else '__main__')
    if n in INFO: got.update(sets=ns['SETS'], k=ns['K'], var=ns['VAR'], **INFO[n])
    for l in got['sets'].b.L:
        if n in LIDS and l['name'] == 'head': l['lids'] = LIDS[n]
        for part, off, pts in MOVE.get(n, ()):      # 새 원화에서는 다른 부위에 붙은 자리
            z = got['sets'].b.poly(pts) & next(q['vis'] for q in got['sets'].b.L if q['name'] == off) if l['name'] == part else None
            if z is not None: l['vis'] = l['vis'] | z; next(q for q in got['sets'].b.L if q['name'] == off)['vis'] &= ~z
        if (n, l['name']) in RING: l['ring'], pts = RING[n, l['name']]; l['hid'] = got['sets'].b.poly(pts) if pts else l['hid']
        if (n, l['name']) in TIP: l['tip'], l['up'] = TIP[n, l['name']][:2], (*TIP[n, l['name']], 0)[2]; l['r'] = l['r'] if len(l['chain']) > 3 else 9
    if art: got['under'] = [(gone, *q, A) for gone, q in zip(up, ps)]; got['like'] = LIKE.get(n, {})
    return got, pal, old, ns
ART, TUNE = dict(destroyer=dict(colors=54)), {}
HINT = {k: [('body', [(84, 54), (104, 52), (114, 60), (116, 80), (104, 88), (90, 84), (80, 72)]), ('hn', [(17, 72), (30, 66), (46, 68), (49, 84), (45, 96), (41, 104), (37, 116), (38, 138), (8, 138), (10, 120), (16, 90)], 'only')] for k in ('boar', 'mini')}; HINT['bat'] = [('collar', [(53, 50), (60, 42), (62, 30), (80, 30), (84, 55), (95, 64), (101, 64), (107, 62), (113, 64), (118, 60), (124, 44), (130, 44), (131.5, 50), (131.2, 56.2), (119, 65.5), (112, 78), (101, 78), (92, 70), (84, 66), (72, 58), (64, 52), (55, 52)], 'only'), ('body', [(60, 50), (70, 42), (126, 48), (130, 62), (131, 100), (128, 112), (60, 118), (53, 104), (53, 78)], 'only')]      # 밑그림에서 번지게 두면 엉뚱한 부위로 가는 데: (부위, 테두리) 여기부터 번짐 · (부위, 테두리, 'only') 이 안에만
MOVE = dict(bat=[('wingF', 'body', [(123.5, 40), (129, 40), (132, 46), (128, 47.5), (124.5, 45)]), ('legF', 'body', [(130.2, 94), (133, 95), (139, 104), (139, 114), (133, 112), (130.5, 103)])], frost=[('armF', 'torso', [(128, 74.5), (134, 78), (141, 77), (152, 71), (154, 86), (148, 88), (142, 100), (139.5, 109), (135, 103), (131, 104), (124.6, 110.5), (120.6, 114), (117, 109.5), (115.7, 107), (115.9, 100), (117.6, 94), (119.2, 88.4), (123.4, 81.6), (127.2, 76)])])      # (붙일 부위, 떼어 올 부위, 테두리)
LIDS = dict(bat=[([(91.3, 33.2), (96.5, 33.6), (101, 37), (103.3, 39.6), (101.5, 42), (97, 43), (93.5, 41.5), (91.3, 38)], [(91.5, 38), (94, 40.6), (97.5, 41.6), (101, 41), (103, 39.7)], (97, 45)), ([(112.4, 38.3), (114.5, 36.5), (118.9, 33.6), (119.6, 37), (118, 41), (116, 42), (114, 40)], [(113, 38.8), (115, 40.6), (117.2, 40.4), (119.2, 37.6)], (120.5, 43))])
_b = [([(89.4, 55), (91, 51.6), (94, 50.8), (97, 52), (98.2, 55), (97.4, 58), (94, 59.4), (91, 58.8)], [(89.6, 55.6), (92, 57.8), (95, 58), (97.8, 56.2)], (87, 57)), ([(111.4, 56.6), (112.6, 54.2), (115, 53.4), (117.4, 54.6), (117.8, 57), (116.4, 59.4), (113.6, 59.8), (111.8, 58.6)], [(111.8, 57.4), (113.6, 58.6), (115.8, 58.2), (117.6, 56.2)], (87, 57))]; LIDS.update(boar=_b, mini=_b)
RAW = {'lava'}      # 가려진 자리의 바위 무늬(fill)를 색까지 그대로 쓰는 보스
LIKE = dict(knight=dict(fistF='armN'), bat=dict(earN='head', earF='head'), gate=dict(fistN='armN'), overlord=dict(skull='skull'))      # 거의 다 가려져 제 색을 알 수 없는 부위 → 닮은 부위의 색으로
# 밑그림(<이름>_p1.webp …)에서 치운 부위들: 팔·무기가 움직일 때 뒤에서 드러나는 자리를 밑그림대로 칠함
UNDERPAINT = dict(frost=[('armN', 'handN')], bat=[('armN', 'armF')], bone=[('sword', 'armN', 'fist', 'armF')], lich=[('fire', 'staff', 'armN', 'fist')], lava=[('armN', 'armF'), ('armN', 'armF', 'padN')], gate=[('shield', 'armN', 'fistN')], boar=[('head', 'jaw', 'earn', 'earf'), ('head', 'jaw', 'earn', 'earf', 'fn', 'hf', 'cape')], mini=[('head', 'jaw', 'earn', 'earf'), ('head', 'jaw', 'earn', 'earf', 'fn', 'hf', 'cape')], mole=[('armN', 'pawN', 'armF', 'pawF')], shadow=[('armN', 'armF')], knight=[('sword', 'armN', 'fistN', 'armF', 'fistF', 'skull', 'jaw')], witch=[('staff', 'skull', 'lamp', 'armN', 'handN', 'armF', 'handF')], overlord=[('scythe', 'armN', 'fistN', 'armF', 'handF', 'soul')], destroyer=[(_ar := ('upN', 'foN', 'fistN', 'upF', 'foF', 'handF')), (_hd := (*_ar, 'head', 'jaw', 'maw', 'top', 'mane')), (*_hd, 'loin', 'belt'), ('padN', 'padF'), (*_hd, *(_bd := ('loin', 'belt', 'padN', 'padF', 'torso', 'legN', 'shinN', 'footN', 'legF', 'shinF', 'footF'))), (*_ar, *_bd, 'head', 'jaw', 'maw', 'cape', 'capeF')])      # 팔 · 머리까지 · 허리천까지 · 어깨 갑옷만 · 망토만 남김 · 갈기만 남김
EACH = {'destroyer'}      # 밑그림마다 치운 부위가 다른 보스: 어느 부위든 제가 남아 있는 밑그림에서 가려졌던 자리를 가져옴(어깨 갑옷만 치운 그림에서 맨 어깨를, 머리를 치운 그림에서 목을)
INFO = {'bat': dict(sid='boss_bat', name='박쥐왕', ax=100, main='claw', skill='belly', channel=('screech', 1, 5)), 'shadow': dict(sid='boss_shadow', name='숲의 그림자', ax=60, main='swipe', skill='spikes', channel=('howl', 1, 5))}      # run_cli를 안 쓰는 두 파일
INKL = 24      # 이보다 어두운 칸 = 먹선·깊은 그늘
def inkfront(B, lb, ink):
    """부위 경계의 먹선은 앞에 온 부위의 것(떨어질 때 뒤 부위에 선이 남지 않게)"""
    pair = lambda a, b: frozenset((B.L[a]['name'], B.L[b]['name'])) in B.keep; best = np.full(B.S, 3.6); new = lb.copy()
    for f in range(1, len(B.L)):
        m = lb == f
        if not m.any(): continue
        d = edt(~m); z = ink & (lb >= 0) & (lb < f) & (d < best)
        for b in np.unique(lb[z]):
            if pair(b, f): z &= lb != b
        if z.any(): c, _ = label(z | m, np.ones((3, 3))); z &= np.isin(c, np.unique(c[m]))      # 앞 부위에 이어진 선만
        new[z] = f; best[z] = d[z]
    return new
def reveal(B, lb, gone, op, Ap, A0, P, hint=()):
    """밑그림 한 장의 부위 지도(없음 -1)와 색. 치운 부위 자리는 둘레 부위들이 밑그림의 선과 색 경계까지 번져 들어가 나눠 가짐"""
    S = N.SUB; op = np.pad(op, rig.PF, constant_values=-1); body = op >= 0; Rm = np.isin(lb, [B.idx[k] for k in gone]); H, W = B.S; every = near(lb, lb >= 0)
    df = np.abs(cv2.GaussianBlur(Ap, (0, 0), 1.6 * S) - cv2.GaussianBlur(A0, (0, 0), 1.6 * S)).max(-1); h, w = df.shape[0] // S, df.shape[1] // S; df = np.pad(df.reshape(h, S, w, S).mean((1, 3)), rig.PF); ch = (df > 26) & body & ~Rm & (edt(~Rm) <= 14); c, _ = label(ch | Rm, np.ones((3, 3))); ch &= np.isin(c, np.unique(c[Rm]))      # 치운 부위 둘레에서 그림이 달라진 칸(팔과 몸 사이의 틈 따위)
    Rw = Rm | ch; wide = binary_dilation(Rw, iterations=2); mk = np.where(~wide & body, every + 1, 0)
    for k, pts, *only in hint:
        if not only: mk[B.poly(pts) & Rm & body] = B.idx[k] + 1
    G = np.repeat(np.repeat(np.where(body, mk, 99), S, 0), S, 1).astype(np.int32)
    im = np.pad(cv2.cvtColor(np.clip(Ap, 0, 255).astype(np.uint8), cv2.COLOR_RGB2LAB), ((rig.PF * S,) * 2, (rig.PF * S,) * 2, (0, 0)), mode='edge'); im = cv2.bilateralFilter(im, 5, 18, 2); z = cv2.watershed(np.ascontiguousarray(im), G); q = edt((z <= 0) | (z == 99), return_distances=False, return_indices=True); z = z[q[0], q[1]].reshape(H, S, W, S).transpose(0, 2, 1, 3).reshape(H, W, S * S)[..., S * S // 2]
    L = P[np.clip(op, 0, None)]; ink = body & (L[..., 0] < INKL); out = edt(np.pad(body, 1))[1:-1, 1:-1]; full = np.where(body, np.where(Rw, z - 1, every), -1)
    for k, pts, *only in hint:      # 이 부위는 이 테두리 안에만
        if only: q = Rw & (full == B.idx[k]) & ~B.poly(pts); full = np.where(q, near(full, (full >= 0) & ~q & (full != B.idx[k])), full)
    for k in np.unique(full[Rw & (full >= 0)]):      # 외딴 부스러기는 둘레의 부위로
        c, m = label(full == k, np.ones((3, 3))); has = np.zeros(m + 1, bool); has[np.unique(c[(lb == k) & ~Rw])] = True; N.merge(full, c, [t for t in np.nonzero((np.bincount(c.ravel()) <= 260) & ~has)[0] if t], k)
    full = np.where(ink & (out <= TRIM), -1, full); full = inkfront(B, full, ink); bad = Rm & (full >= 0) & (full >= lb); thin = bad & ~binary_opening(bad, iterations=4); ok = np.where(Rm, (full >= 0) & ~bad, full >= 0); full = np.where(thin, near(full, ok), full); return Rm, full, op, L
def shut(B, t, P, eyes):
    """감은 눈: 눈 자리를 둘레의 살갗 색으로 덮고 아래쪽에 속눈썹 선. eyes = [(눈 테두리, 속눈썹 선, 색을 떠올 자리)]"""
    t = t.copy(); at = lambda x, y: (int((y + rig.PAD) * Z), int((x + rig.PAD) * Z)); pick = lambda L: int(((P - L) ** 2 * np.float32((1.5, 1, 1))).sum(1).argmin())
    for ring, lash, src in eyes:
        m = B.poly(ring) & (t >= 0); y, x = at(*src); q = t[y - 3:y + 4, x - 3:x + 4]; q = q[q >= 0]; base = P[np.bincount(q).argmax()]; d = edt(m); v = np.zeros(B.S, np.uint8); cv2.polylines(v, [np.round((np.array(lash, float) + rig.PAD) * Z).astype(np.int32)], False, 1, 2); line = v > 0; far = edt(~line)
        t[m] = pick(base); t[m & (d <= 2.2)] = pick(base - (9, 0, 0)); t[m & (far > 1.5) & (far <= 5) & (d > 2)] = pick(base + (5, 0, 0)); t[line & (t >= 0)] = pick(np.float32((9, 4, 0)))
    return t
def rounded(C, full, hid, r=22, amp=13):
    """덧칠한 팔다리도 둥글게: 위쪽 테두리는 밝게, 아래쪽 테두리는 어둡게(평평한 판처럼 보이지 않게)"""
    e = cv2.GaussianBlur(np.minimum(edt(full), r).astype(np.float32), (0, 0), 3); gy, gx = np.gradient(e); n = np.maximum(np.hypot(gx, gy), 1e-3); s = (gy * .85 + gx * .35) / n * (1 - e / r) * np.minimum(n * 1.6, 1); C = C.copy(); C[..., 0] += np.where(hid, np.where(s > 0, 6, amp) * s, 0); return C
def peel(see, top, L, t=4.5):
    """먹선 바깥에 얇게 묻어 온 뒤 부위의 색 테를 걷음(움직이면 다른 색 띠가 부위를 따라다님). top = 그 그림의 부위 지도"""
    from scipy.ndimage import find_objects
    d = edt(np.pad(see, 1))[1:-1, 1:-1]; c, n = label(see & (L[..., 0] >= INKL), np.ones((3, 3))); o = see.copy()
    for k, q in enumerate(find_objects(c)):
        q = tuple(slice(max(0, w.start - 1), w.stop + 1) for w in q); m = c[q] == k + 1; e = d[q][m]
        if e.min() > 1.6 or e.max() > t: continue
        r = binary_dilation(m, np.ones((3, 3))) & ~see[q]
        if r.any() and (top[q][r] >= 0).mean() >= .6: o[q][m] = False
    return o
def skins(B, pal, n0, under=(), like={}, hint=(), raw=False, each=False):
    """부위마다 (보이는 자리, 덧칠한 자리까지, 색 번호판[새 색표]). n0 = 옛 색표의 색 수(그 뒤가 새 원화의 색). 치운 부위의 뒤에 있던 부위는 통째로 밑그림에서 가져옴(드러날 때 이음매가 없게)"""
    allc = np.array([hexrgb(c) for c in B.pal], np.float32); LA = lab(allc); P = lab(pal); to = ((LA[:, None] - P[None]) ** 2 * np.float32((1, 1.3, 1.3))).sum(-1).argmin(1); A = B.A; ins = A >= 0; V = np.where(ins[..., None], LA[np.clip(A, 0, len(LA) - 1)], 0); ink = ins & (V[..., 0] < INKL)
    out = edt(np.pad(ins, 1))[1:-1, 1:-1]; trim = ink & (out <= TRIM); lb = np.full(B.S, -1)
    for i, l in enumerate(B.L): lb[l['vis'] & ~trim] = i
    lb = inkfront(B, lb, ink); R = []; T0 = np.where(ins, to[np.clip(A, 0, len(LA) - 1)], -1); taken = {k for g in under for k in g[0]}; pages = [reveal(B, lb, *u, P, hint.get(j, ()) if isinstance(hint, dict) else hint) for j, u in enumerate(under)]; B.map = (lb, pages, []); cost = lambda C: ((C[:, None] - P[None]) ** 2 * np.float32((1, 1.3, 1.3))).sum(-1).argmin(1)
    for i, l in enumerate(B.L):
        see, W, t0, top = lb == i, V, T0, lb
        if each or l['name'] not in taken:
            most = 40
            for j, (Rm, m, op, Lp) in enumerate(pages):      # 가장 많이 드러나는 밑그림에서
                if l['name'] in under[j][0]: continue
                c = ((m == i) & Rm & (lb > i)).sum(); top = m if most == 40 else top
                if c > most: see, W, t0, top, most = m == i, Lp, op, m, c
            if most > 40: B.map[2].append(l['name'])
        if each: see = peel(see, top, W)
        hid = (l['hid'] | (np.zeros(1, bool) if l['name'] in BAR or not see.any() else edt(~see) <= l.get('ring', UNDER))) & (top > i) & ~see; C = W.copy()
        if hid.any() and see.any(): c, _ = label(hid | see, np.ones((3, 3))); hid &= np.isin(c, np.unique(c[see]))      # 덧칠은 서 있을 때 앞 부위에 가려지는 자리에만. 앞 부위 밑으로 조금씩은 늘 이어 둠(움직일 때 이음매가 벌어지지 않게)
        if hid.any() and l['name'] not in BAR: hid &= cv2.morphologyEx((hid | see).astype(np.uint8), cv2.MORPH_OPEN, BALL) > 0      # 앞 부위의 털·발톱 틈으로 새어 나간 가는 가시는 덧칠하지 않음
        if l['name'] in BAR and hid.any() and see.any():      # 손에 가린 자루: 끊긴 두 끝을 자루 굵기로 이음
            t = see & binary_dilation(hid, iterations=3); ys, xs = np.nonzero(t)
            if len(ys) > 5: q = np.zeros(B.S, np.uint8); cv2.fillPoly(q, [cv2.convexHull(np.stack([xs, ys], 1).astype(np.int32))], 1); hid = (q > 0) & (top > i) & ~see
        if hid.any() and see.any():
            rim = edt(see) <= 3.2; dk = W[..., 0] < INKL; ok = see & ~(dk & rim); ok = ok if ok.sum() > 30 else see
            if l['name'] in like: ok, W = (lb == B.idx[like[l['name']]]) & (V[..., 0] >= INKL), V
            far = np.sqrt(((W - np.median(W[ok], 0)) ** 2 * np.float32((.35, 1, 1))).sum(-1)); o2 = ok & (far <= max(16, 1.25 * np.percentile(far[ok], 62))); ok = o2 if o2.sum() > 60 else ok      # 갈라진 용암 줄·빛나는 글자 같은 튀는 색은 번지지 않게
            base = spread(W, ok, hid) if l['name'] not in like else np.broadcast_to(np.percentile(W[ok], 45, axis=0).astype(np.float32), W.shape); d, (iy, ix) = edt(~ok, return_indices=True); yy, xx = np.mgrid[0:B.S[0], 0:B.S[1]]; my, mx = np.clip(2 * iy - yy, 0, B.S[0] - 1), np.clip(2 * ix - xx, 0, B.S[1] - 1); good = ok[my, mx]; k = np.where(good, np.clip(1.15 - d / 34, 0, 1), 0)[..., None]; C = base * (1 - k) + W[my, mx] * k
            if np.isscalar(l['fill']): C = np.where(hid[..., None], LA[l['fill']], C)      # 입 속처럼 한 색으로
            elif raw and l['fill'] is not None: C = np.where(hid[..., None], LA[np.clip(l['fill'], 0, len(LA) - 1)] * .8 + base * .2, C)
            elif l['fill'] is not None: f = LA[np.clip(l['fill'], 0, len(LA) - 1), 0].astype(np.float32); f = f - cv2.GaussianBlur(f, (0, 0), 16); C = np.where(hid[..., None], base, C); C[..., 0] += .75 * f
            C[..., 0] -= 5 * (1 - np.exp(-d / 9))
            if l['name'] not in BAR and any(c[:-1] in B.limbs for c in l['chain']): C = rounded(C, see | hid, hid)
            C = cv2.GaussianBlur(C.astype(np.float32), (0, 0), .7)
        if l.get('paint') is not None: C = np.where((l['paint'] >= 0)[..., None], LA[np.clip(l['paint'], 0, None)], C)
        t = np.where(see, t0, -1); hy = np.nonzero(hid); t[hy] = cost(C[hy]); full = see | hid; F = {'': t}
        if 'lids' in l: F['blink'] = shut(B, t, P, l['lids']); R.append((see, full, F)); continue
        for nm, fn in l['faces'].items(): A1 = np.where(full, np.where(see, A, near(A, see)), -1); q = fn(A1); ch = full & (q != A1); t2 = t.copy(); t2[ch] = to[q[ch]]; F[nm] = t2
        R.append((see, full, F))
    return R
RING = {('frost', 'armF'): (5, [(106, 78), (123, 75), (122, 96), (110, 98)]), ('frost', 'flame'): (6, None), ('witch', 'orb'): (3, None), ('gate', 'fistN'): (3, None), ('knight', 'armF'): (5, None), ('knight', 'fistF'): (3, None), ('knight', 'moon'): (6, None), ('witch', 'footN'): (4, None), ('witch', 'footF'): (4, None), ('mole', 'armF'): (5, None), ('mole', 'pawF'): (5, None), ('mole', 'armN'): (6, None), ('mole', 'pawN'): (6, None), ('overlord', 'hornN'): (3, None), ('overlord', 'hornF'): (4, [(98, 30), (112, 28), (112, 56), (98, 54)]), ('bone', 'horns'): (3, [(112, 32), (126, 31), (126, 42), (112, 43)]), ('bat', 'earN'): (5, [(76, 26), (87, 21), (92, 38), (82, 42)]), ('bat', 'earF'): (5, [(112, 22), (122, 22), (124, 33), (114, 36)]), ('bat', 'armF'): (5, [(121, 58), (128, 55), (134, 56), (135, 78), (129, 78), (126.5, 74), (122, 66)])}      # 크게 들리는 소매처럼 덧칠이 옆으로 삐져나오는 부위: (덧칠 테두리 너비, 덧칠할 자리)
BALL = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)); TRIM = 1.5; UNDER = 16; BAR = {'staff', 'sword', 'scythe', 'shaft', 'pole'}
TIP = {('mole', 'armN'): (.57, .82), ('mole', 'armF'): (1, .07), ('mole', 'legN'): (.1, .99, 9), ('mole', 'legF'): (.4, .92, 9)}      # 두 마디 팔에서 팔꿈치를 가르는 선(이 쪽이 아래팔). 새 원화의 팔 모양에 맞춤. 다리는 발목 선과 그 선을 끌어올릴 만큼(발끝에 관절이 있어서, 접힐 때 발톱까지 발뼈를 따라가게)
def chain_w(l, q, b):
    """rig.pose와 같은 셈의 뼈 몫(점, 사슬 차례)"""
    ch = l['chain']; w = np.zeros((len(q), len(ch))); w[:, 0] = 1; reach = None
    for i in range(1, len(ch)):
        j = b[ch[i]].j; prv = b[ch[i - 1]].j; nxt = b[ch[i + 1]].j if i + 1 < len(ch) else None; d1 = (j - prv)[:2]; d1 = d1 / (np.hypot(*d1) + 1e-6)
        if nxt is not None: d2 = (nxt - j)[:2]; d2 = d2 / (np.hypot(*d2) + 1e-6); d = d2 if i == 1 else d1 + d2
        else: d = np.array(l.get('tip', d1), float)
        d = d / (np.hypot(*d) + 1e-6); r = l['r'] if np.isscalar(l['r']) else l['r'][i - 1]; t = (q[:, :2] - j[:2]) @ d + (l.get('up', 0) if nxt is None else 0); k = rig.sm(t, -r, r); m = k > 0
        if i > 1: m &= reach
        w[m] = 0; w[m, i] = k[m]; w[m, i - 1] = 1 - k[m]; reach = t > -r if i == 1 else reach & (t > -r)
    return w
def weigh(B, l, q0, ql, b): return B.weights(l, q0, ql) if hasattr(B, 'weights') else chain_w(l, ql, b)
class Live:
    def __init__(s, n, art=True, half=(), src=None):
        s.n = n; t0 = time.time(); s.src = src or boss(n, art); s.g, s.pal, s.old, s.ns = s.src[:4]; s.S = s.g['sets']; s.B = B = s.S.b; B.face = '-'; s.skin = src[4] if src else skins(B, s.pal, len(s.old), s.g.get('under', ()), s.g.get('like', {}), HINT.get(n) or getattr(B, 'hint', ()), n in RAW, n in EACH); s.src = (*s.src[:4], s.skin); s.b0 = B.bones({}); s.lt = time.time() - t0; al = lambda k: B.limbs[k[:-1]][0] if k[-1] == '0' and k[:-1] in B.limbs else k
        s.bn = []; s.jaw = {}; s.wave = {}; s.cloth = set()
        for l in B.L:
            for k in l['chain']:
                if al(k) not in s.bn: s.bn.append(al(k))
        s.half = {q: len(s.bn) + 1 + i for i, q in enumerate(half)}; s.NM = len(s.bn) + 1 + len(half); s.al = al; s.P, s.U, s.W, s.Zz, s.LY, s.FW, s.CL, s.IX, s.rng, s.cov, s.box, s.pr = [], [], [], [], [], [], [], [], [], [], [], []
        nv = 0; off = np.array([B.OX, B.OY]) * Z; s.off = off
        for i, l in enumerate(B.L):
            vis, full, F = s.skin[i]; ys, xs = np.nonzero(full); st = STEP
            if not len(ys): s.rng.append((sum(len(q) for q in s.IX), 0)); s.box.append((0, 0, 1, 1)); continue
            x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1; s.box.append((x0, y0, x1, y1)); gx, gy = sorted({*range(x0, x1, st), x1}), sorted({*range(y0, y1, st), y1}); idx, pts, tri = {}, [], []
            def v(a, c):
                if (a, c) not in idx: idx[a, c] = nv + len(pts); pts.append((gx[a], gy[c]))
                return idx[a, c]
            for c in range(len(gy) - 1):
                for a in range(len(gx) - 1):
                    if full[gy[c]:gy[c + 1], gx[a]:gx[a + 1]].any(): p = v(a, c), v(a + 1, c), v(a, c + 1), v(a + 1, c + 1); tri += [p[0], p[1], p[2], p[3], p[2], p[1]]
            e = full & ~binary_erosion(full); ey, ex = np.nonzero(e); k = max(1, len(ey) // 260); pr = np.stack([ex[::k] + .5, ey[::k] + .5], 1).astype(float); pts = np.array(pts, float); d = edt(full); cv = cv2.blur(full.astype(np.float32), (st, st))
            for q, main in ((pts, 1), (pr, 0)):
                xi, yi = np.clip(q[:, 0].astype(int), 0, B.S[1] - 1), np.clip(q[:, 1].astype(int), 0, B.S[0] - 1); u = q / Z - rig.PAD; dd = np.minimum(d[yi, xi] / Z, 12) / 12; z = l['depth'] + l['bulge'] * np.sqrt(1 - (1 - dd) ** 2); q0 = np.c_[u, z]; ql = B.lift(q0); w = weigh(B, l, q0, ql, s.b0); fw = np.zeros(len(q)); jw = np.zeros(len(q)); f = B.warp.get(l['name']); cl = 0
                if f is not None:      # 일렁임·턱·땅에 쌓이는 천은 게임이 셈함(또는 턱 뼈로)
                    a = lambda o, **P: np.asarray(f(o.copy(), u, s.b0, {'wa': 0, **P})); base = a(ql); jw = np.linalg.norm(a(ql, jaw=10.) - a(ql, jaw=0.), axis=1) / 10.07; W_ = np.stack([a(ql, wa=1, wv=p) - base for p in np.linspace(0, 2 * np.pi, 16, endpoint=False)]); fw = np.abs(W_[..., 0]).max(0); low = ql.copy(); low[:, 1] = B.ground + 30; cl = int(np.abs(a(low) - low)[:, :2].max() > 5)
                W = np.zeros((len(q), s.NM))
                for j, c in enumerate(l['chain']): W[:, s.bn.index(al(c))] += w[:, j]
                for j in range(1, len(l['chain'])):      # 많이 꺾이는 관절에는 절반만 돈 가운데 뼈를 하나 더(팔꿈치 안쪽이 쭈그러들지 않게)
                    a_, b_ = al(l['chain'][j - 1]), al(l['chain'][j]); h = s.half.get((a_, b_))
                    if h is None or a_ == b_: continue
                    t = w[:, j]; m = (t > 0) & (np.abs(w[:, j - 1] + t - 1) < 1e-6); ia, ib = s.bn.index(a_), s.bn.index(b_); W[m, ia] -= (1 - t[m]) - np.maximum(0, 1 - 2 * t[m]); W[m, ib] -= t[m] - np.maximum(0, 2 * t[m] - 1); W[m, h] += 1 - np.abs(2 * t[m] - 1)
                if jw.max() > .02: jw = np.where(jw > .02, np.minimum(jw, 1), 0); W *= (1 - jw)[:, None]; W[:, len(s.bn)] = jw; s.jaw[l['name']] = 1
                rec = dict(i=i, q=q, u=u, q0=q0, ql=ql, w=W, z=z, fw=fw, cl=cl)
                if main: s.P.append(rec); s.cov.append(np.clip(cv[yi, xi], .04, 1))
                else: s.pr.append(rec)
            s.rng.append((sum(len(q) for q in s.IX), len(tri))); s.IX.append(tri); nv += len(pts)
        s.nv = nv; s.nb = s.NM; s.fit_setup()
    def basis(s, recs):
        """점마다 (뼈 몫 × [x y z 1]). x y = 장 안의 칸, z = 칸"""
        D = []
        for r in recs: p = s.row(r['q'] - rig.PAD * Z + s.off, r['z']); D.append((r['w'][:, :s.nb, None] * p[:, None]).reshape(len(p), -1))
        return np.concatenate(D)
    def IX_of(s, i): return next((q for (a, c), q in zip([r for r in s.rng if r[1]], s.IX) if a == s.rng[i][0]), []) if s.rng[i][1] else []
    def row(s, xy, z): return np.c_[xy - s.mid[:2], z * Z - s.mid[2], np.ones(len(xy))] / np.array([40., 40, 40, 1])
    def fit_setup(s):
        B = s.B; s.mid = np.array([B.C[0] * Z + s.off[0], B.C[1] * Z + s.off[1], 0]); D = s.basis(s.P); c = np.concatenate(s.cov); s.D = D; R = np.diag(np.tile([.6, .6, 1.5, .1], s.nb)); s.G = np.linalg.solve(D.T @ (D * c[:, None]) + R, (D * c[:, None]).T); s.Dp = s.basis(s.pr); s.c = c; s.pri = []
        q0 = np.concatenate([p['q0'] for p in s.P]); W = np.concatenate([p['w'] for p in s.P])      # 뼈마다 제 둘레의 점 몇 개(앞뒤로 두께를 줌): 그 뼈만의 행렬을 먼저 셈
        for j, k in enumerate(s.bn): i = np.nonzero(W[:, j] > min(.5, .9 * W[:, j].max()))[0]; i = i[np.linspace(0, len(i) - 1, min(len(i), 40)).astype(int)]; a = np.concatenate([q0[i] + [dx, dy, dz] for dx, dy, dz in ((0, 0, 9), (0, 0, -9), (6, 0, 0), (0, 6, 0))]); s.pri.append((k, B.lift(a), np.linalg.pinv(s.row(a[:, :2] * Z + s.off, a[:, 2]))))
    def target(s, P, recs):
        """점들의 화면 자리(칸). 일렁임과 땅에 쌓이는 천은 뺌"""
        B = s.B; b = B.bones(P); o = []
        for r in recs:
            l = B.L[r['i']]; ch = l['chain']; q = r['ql']; f = B.warp.get(l['name']); fake = dict(name='-', chain=ch, q=q, q0=r['q0'], r=l['r'], **{k: l[k] for k in ('tip', 'up') if k in l}); v = B.place(l, q, r['q0'], b, P) if hasattr(B, 'place') else rig.Boss.pose(B, fake, b, P)
            if f is not None and not r['cl']: v = f(v, r['u'], b, {**P, 'wa': 0})
            o.append(B.screen(v, P)[:, :2] / rig.SS)
        return np.concatenate(o)
    def solve(s, P):
        P = {k: v for k, v in P.items() if k != 'lock'}; T = s.target(P, s.P); b = s.B.bones(P); M0 = np.zeros((s.nb, 4, 2))
        for j, (k, q, inv) in enumerate(s.pri): M0[j] = inv @ (s.B.screen(b[k].at(q), P)[:, :2] / rig.SS)
        M0[len(s.bn)] = M0[s.bn.index('head')] if 'head' in s.bn else M0[0]
        for (a, c), h in s.half.items(): M0[h] = (M0[s.bn.index(a)] + M0[s.bn.index(c)]) / 2
        M0 = M0.reshape(-1, 2); return M0 + s.G @ (T - s.D @ M0), T

def best(n, art=True, top=40):
    """관절마다 어긋남을 재어, 많이 어긋나는 관절부터 가운데 뼈를 더함(뼈 40개까지)"""
    X = Live(n, art); S = X.S; Ps = []
    for m in [*S.loops, *S.clips]: fr, h = S.frames(m); Ps += [P for P, _ in fr[::2]]
    def err(X): return np.mean([np.sum((X.D @ M - T) ** 2, 1) * X.c for M, T in (X.solve(P) for P in Ps)], 0)
    half = []; E = err(X); print(n, '뼈', X.nb, '어긋남(칸)', round(float(np.sqrt(E.mean())), 2), flush=True)
    while X.nb < top:
        J = {}; k = 0
        for p in X.P:
            l = X.B.L[p['i']]; e = E[k:k + len(p['q'])]; k += len(e); w = weigh(X.B, l, p['q0'], p['ql'], X.b0)
            for j in range(1, len(l['chain'])):
                a, b = X.al(l['chain'][j - 1]), X.al(l['chain'][j]); t = w[:, j]; m = (t > .04) & (t < .96) & (np.abs(w[:, j - 1] + t - 1) < 1e-6)
                if a != b and (a, b) not in half: J[a, b] = J.get((a, b), 0) + e[m].sum()
        J = sorted(J.items(), key=lambda q: -q[1])[:3]; J = [q for q in J if q[1] > .015 * E.sum()][:top - X.nb]
        if not J: break
        keep = X; half = half + [q[0] for q in J]; X = Live(n, art, half, X.src); E2 = err(X); print('  +', [q[0] for q in J], X.nb, round(float(np.sqrt(E2.mean())), 2), flush=True)
        if np.sqrt(E2.mean()) > .97 * np.sqrt(E.mean()): X = keep; break
        E = E2
    return X
def frames(S, m):
    """동작 하나를 촘촘히 뽑음 → [(자세, 초)…], 닿는 장들, 옛 장이 시작하는 새 장 번호"""
    if m in S.loops: f, k, d = S.loops[m]; T = k * d; c = max(k, int(round(T * (20 if m == 'idle' else FPS)))); return [(f(i / c), T / c) for i in range(c)], None, None
    f, du, hit, _ = S.clips[m]; du = np.array(du, float); t0 = np.r_[0, np.cumsum(du)[:-1]] / 60; h = [int(np.abs(t0 - x).argmin()) for x in hit] if hit else []; o, first = [], []
    for i, d in enumerate(du):
        c = max(1, int(round(d / 2))); first.append(len(o)); s = d / 60 / c
        for j in range(c): t = t0[i] + s * (j + .4); t = hit[h.index(i)] if i in h and j == 0 else max(t, hit[h.index(i)]) if i in h else t; o.append((f(float(t)), s))
    return o, [first[i] for i in h] or None, first
def wave_at(x, y, ph, gust, fw, u):      # AliveGL의 VS와 같은 일렁임
    w = fw / 190 * u * (1 + .6 * gust); return 3.2 * np.sin(ph - y / u * .18 + x * .03) * w, 2.2 * np.sin(ph * 2 + x / u * .32) * w
def bake(n, art=True, X=None, out=OUT):
    X = X or best(n, art); B, S, g = X.B, X.S, X.g; T0 = time.time(); H, W = B.h, B.w; sole = B.sole; AX = int(round(B.ox + g['ax'] * Z)); nb = X.nb; hi = next((i for i, q in enumerate(X.skin) if len(q[2]) > 1), -1); fn = [''] + ([k for k in X.skin[hi][2] if k] if hi >= 0 else [])
    # ---- 부위 그림 묶기
    items = [(i, '') for i in range(len(B.L)) if X.rng[i][1]] + [(hi, f) for f in fn[1:]]; box = X.box; pos = {}; bestA = None
    for AW in (512, 640, 768, 896, 1024):
        x = y = row = 0; q = {}
        for i, f in sorted(items, key=lambda k: -(box[k[0]][3] - box[k[0]][1])):
            w, h = box[i][2] - box[i][0], box[i][3] - box[i][1]
            if w > AW: q = None; break
            if x + w > AW: x, y, row = 0, y + row, 0
            q[i, f] = (x, y); x += w; row = max(row, h)
        if q and (bestA is None or AW * (y + row) < bestA[0]): bestA = (AW * (y + row), AW, y + row, q)
    _, AW, AH, pos = bestA; at = np.full((AH, AW), 255, np.uint8)
    for (i, f), (px, py) in pos.items(): b = box[i]; t = X.skin[i][2][f][b[1]:b[3], b[0]:b[2]]; at[py:py + t.shape[0], px:px + t.shape[1]] = np.where(t >= 0, t, 255)
    if os.environ.get('MASK'):      # 검수용: 덧칠한 칸만 1로 적은 그림판(tools/dotpaint/boss/peek.mjs가 읽음)
        mk = np.zeros((AH, AW), np.uint8)
        for (i, f), (px, py) in pos.items(): b = box[i]; t = (X.skin[i][1] & ~X.skin[i][0])[b[1]:b[3], b[0]:b[2]]; mk[py:py + t.shape[0], px:px + t.shape[1]] = t
        mk.tofile(os.path.join(os.environ['MASK'], 'mask_en_' + g['sid'] + '.bin'))
    # ---- 점
    nv = X.nv; V = np.zeros((nv, 16), np.uint8); EX = np.zeros((nv, 4), np.uint8); k = 0
    for p in X.P:
        c = len(p['q']); i = p['i']; b = box[i]; o = pos[i, '']; xy = np.round(p['q'] - rig.PAD * Z + X.off).astype('<i2'); uv = (p['q'] - [b[0], b[1]] + o).astype('<i2'); w = p['w']; j = np.argsort(-w, 1)[:, :4]; ww = np.take_along_axis(w, j, 1); ww = np.maximum(ww, 0); ww /= ww.sum(1, keepdims=True); q = np.round(ww * 255).astype(int); q[:, 0] += 255 - q.sum(1)
        V[k:k + c, 0:4] = xy.view(np.uint8).reshape(c, 4); V[k:k + c, 4:8] = uv.view(np.uint8).reshape(c, 4); V[k:k + c, 8:12] = j; V[k:k + c, 12:16] = q; EX[k:k + c, 0] = i; EX[k:k + c, 1] = np.clip(np.round(p['fw'] / 3.2 * 190), 0, 255); EX[k:k + c, 2] = np.clip(np.round(p['z'] * 2) + 128, 0, 255); EX[k:k + c, 3] = p['cl']; k += c
    IX = [t for q in X.IX for t in q]; var, vk = [[0, len(IX)]], {(): 0}
    def variant(P):
        order, hide = P.get('order') or {}, P.get('hide') or (); key = tuple(sorted(order.items())) + tuple(sorted(hide))
        if key not in vk: s0 = len(IX); [IX.extend(X.IX_of(i)) for i in sorted(range(len(B.L)), key=lambda i: i + order.get(B.L[i]['name'], 0)) if B.L[i]['name'] not in hide]; vk[key] = len(var); var.append([s0, len(IX) - s0])
        return vk[key]
    # ---- 자세
    prW = np.concatenate([p['w'] for p in X.pr])[:, :nb]; prF = np.concatenate([p['fw'] for p in X.pr]) / 3.2 * 190; prC = np.concatenate([np.full(len(p['q']), p['cl']) for p in X.pr]); prX = np.concatenate([p['q'] - rig.PAD * Z + X.off for p in X.pr]); lim = (B.ground - 1.5 + B.OY) * Z; soft = 12 * Z; waves = bool(prF.max() > 2); cloth = bool(prC.max())
    M_, E_, R_, C, S_, err = [], [], [], {}, {}, []
    LG = [re.fullmatch(r'(.+)[123]', c[-1]) for c in (l['chain'] for l in B.L)]; LG = [m[1] if m and m[1] in B.limbs else None for m in LG]; prL = np.concatenate([np.full(len(p['q']), p['i']) for p in X.pr]); tip = lambda k: sum(prW[:, j] for j in [X.bn.index(b) for b in (k + '2', k + '3') if b in X.bn] + [h for (a, b), h in X.half.items() if a == k + '2' or b == k + '2']) > .5; own_ = [(k, np.isin(prL, [i for i, q in enumerate(LG) if q == k]) & tip(k)) for k in dict.fromkeys(q for q in LG if q)]; own_ = [(k, m) for k, m in own_ if m.any()]; free = (prC == 0) & ~np.any([m for _, m in own_] or [np.zeros(len(prC), bool)], 0)
    def place(M, P):
        Q = X.Dp @ M
        if cloth: e = np.where(prC > 0, Q[:, 1] - (lim - soft), 0); z = e > 0; Q[z, 1] = lim - soft + soft * np.tanh(e[z] / soft); Q[z, 0] -= .35 * np.maximum(0, e[z] - soft * .6)
        ph, gu = P.get('wv', 0) % (2 * np.pi), (P.get('wa', 1) - 1) / .6
        if waves: a, b = wave_at(prX[:, 0], prX[:, 1], ph + np.pi, gu, prF, Z); Q = Q + np.stack([a, b], 1)
        return Q, ph, gu
    for m in [*S.loops, *S.clips]:
        fr, h, first = frames(S, m); ids = []
        for P, d in fr:
            P = {a: b for a, b in P.items() if a != 'lock'}; sink = P.get('sink', 0) > .5
            for _ in range(5):
                M, T = X.solve(P); Q, ph, gu = place(M, P); low = Q[free, 1].max() - (sole + 1) if free.any() else 0; up = {} if sink else {k: Q[m, 1].max() - (sole + 1) for k, m in own_}; up = {k: v for k, v in up.items() if v > .5}
                if sink or (low <= .5 and not up): break
                for k, v in up.items(): t = (list(np.ravel(P.get(k, [0, 0, 0]))) + [0, 0, 0])[:3]; P = {**P, k: [t[0], t[1] + v / Z * .92, t[2]]}      # 디딘 발·짚은 손은 땅 위로
                if low > .5: P = {**P, 'y': P.get('y', 0) + low / Z * .92}
            err.append(np.sqrt(np.average(((X.D @ M - T) ** 2).sum(1), weights=X.c))); f = P.get('face') or ''; f = fn.index(f) if f in fn else 0
            if sink: Q[:, 1] = np.minimum(Q[:, 1], sole + 1)
            x0, y0, x1, y1 = int(np.floor(Q[:, 0].min())) - PAD, int(np.floor(Q[:, 1].min())) - PAD, int(np.ceil(Q[:, 0].max())) + PAD, int(np.ceil(Q[:, 1].max())) + PAD; m4 = M.reshape(nb, 4, 2) / np.array([40., 40, 40, 1])[None, :, None]; t = m4[:, 3] - m4[:, 0] * X.mid[0] - m4[:, 1] * X.mid[1] - m4[:, 2] * X.mid[2]
            row = np.stack([m4[:, 0, 0], m4[:, 1, 0], m4[:, 0, 1], m4[:, 1, 1], t[:, 0], t[:, 1], m4[:, 2, 0], m4[:, 2, 1]], 1); ids.append(len(M_)); M_.append(row); E_.append((0, 0, int(sink), f, sole + 1 if sink else -1, int((ph + np.pi) % (2 * np.pi) * 1000), int(np.clip(gu * 100, -160, 900)), variant(P))); R_.append((x0, y0, x1 - x0, y1 - y0))
        du = [round(float(d), 4) for _, d in fr]; c = {'f': ids[0], 'n': len(ids), 'd': du}
        if m in S.loops: c['loop'] = 1; c.update({'steady': 1} if m in ('move', 'run') else {})
        if m == 'down': c['stay'] = 1
        if h: t = np.r_[0, np.cumsum(du)]; sec = S.clips[m][3]; c['hold'] = [h[0], sec]; c['ev'] = [[round(float(t[h[0]]) + .002, 4), 'hit']] + ([[round(float(t[h[1]]) + sec + .002, 4), 'hit2']] if len(h) > 1 else []); c['drawn'] = 1
        C[m] = c; S_[m] = (first, ids)
    if g['channel']: m, a, b, *nm = g['channel']; first, ids = S_[m]; b2 = first[b] if b < len(first) else len(ids); C[nm[0] if nm else 'channel'] = {'f': ids[0] + first[a], 'n': b2 - first[a], 'd': C[m]['d'][first[a]:b2], 'loop': 1}
    MM = np.stack(M_); ts = 16 if np.abs(MM[:, :, 4:6]).max() * 16 < 32700 else 8; MM[:, :, 4:6] *= ts / 8192; MM = np.round(MM * 8192); assert np.abs(MM).max() < 32767, ('행렬 값이 넘침', np.abs(MM).max(0).max(0) / 8192)
    # ---- 쌍둥이: 뒤에 선 형제가 lag초 늦게 같은 동작을 함(같은 부위 그림을 한 번 더 그림)
    T = getattr(B, 'twin', None); twin = None
    if T:
        dx, dy = round(T['dx'] * Z), round(T['dy'] * Z); tf = list(range(len(M_)))
        for m, c in C.items():
            if m == (g['channel'][3] if g['channel'] and len(g['channel']) > 3 else 'channel'): continue
            t = np.r_[0, np.cumsum(c['d'])]; tot = t[-1]
            for i in range(c['n']): q = t[i] + 1e-6 - T['lag']; q = q % tot if c.get('loop') else max(0, q); tf[c['f'] + i] = c['f'] + int(np.clip(np.searchsorted(t, q, 'right') - 1, 0, c['n'] - 1))
        O_ = [tuple(r) for r in R_]
        for i, j in enumerate(tf): a, b = O_[i], O_[j]; x0, y0, x1, y1 = min(a[0], b[0] + dx), min(a[1], b[1] + dy), max(a[0] + a[2], b[0] + b[2] + dx), max(a[1] + a[3], b[1] + b[3] + dy); R_[i] = (x0, y0, x1 - x0, y1 - y0)
        twin = dict(dx=dx, dy=dy, n=len(B.L), f=b64(np.array(tf, '<i2')))
    # ---- 색: 겹친 자리의 어두운 색, 난이도 옷
    pal = [[int(v) for v in c] for c in X.pal]; LL = lab(pal); dark = []
    for i, q in enumerate(LL): e = ((LL - (q * [.72, .95, .95] - [2, 0, 0])) ** 2 * [1.6, 1, 1]).sum(1); e[LL[:, 0] >= q[0] - 3] = 1e9; dark.append(int(e.argmin()) if e.min() < 1e9 else i)
    o = dict(id='en_' + g['sid'], boss=1, w=W, h=H, foot=sole, u=round(Z, 3), ax=AX, pad=PAD - 2, scale=round(.55 / Z * g.get('size', 1), 5), pal=pal, dark=dark, wear={k: dress(X.old, pal, v) for k, v in g['var'].items()}, main=g['main'], skill=g['skill'], aw=AW, ah=AH, atlas=b64(at), nv=nv, vert=b64(V), ex=b64(EX), idx=b64(np.array(IX, '<u2')), rng=X.rng, var=var, drape=round(float(lim), 1) if cloth else -1, nb=nb, ms=8, ts=ts, head=hi, faces=[[pos[hi, f][0] - pos[hi, ''][0], pos[hi, f][1] - pos[hi, ''][1]] for f in fn] if hi >= 0 else [[0, 0]], nf=len(M_), mat=b64(MM.astype('<i2')), ext=b64(np.array(E_, '<i2')), rect=b64(np.array(R_, '<i2')), clips=C, **({'twin': twin} if twin else {}))
    assert len(pal) <= 64 and nv < 65536 and nb <= 40; os.makedirs(out, exist_ok=True); p = os.path.join(out, o['id'] + '.json'); json.dump(o, open(p, 'w'), separators=(',', ':'), default=lambda v: v.item()); import gzip; R = np.array(R_); print(o['id'], '점', nv, '세모', len(X.IX) and sum(len(q) for q in X.IX) // 3, '뼈', nb, '장', len(M_), '그림판', AW, AH, '가장 큰 장', R[:, 2].max(), R[:, 3].max(), '어긋남(칸) 평균 %.2f 최대 %.2f' % (np.mean(err), np.max(err)), 'kB', os.path.getsize(p) // 1024, 'gz', len(gzip.compress(open(p, 'rb').read())) // 1024, round(time.time() - T0, 1), '초', flush=True); return o
def dress(old, pal, var):
    """난이도 옷: 옛 색표에서 색이 바뀐 만큼을 새 색표의 가까운 색들에게 나누어 줌"""
    A, Bc = [], []
    for c in old:
        if c in var: A.append(hexrgb(c)); Bc.append(hexrgb(var[c]))
        elif c in kit.MID and kit.MID[c][0] in var and kit.MID[c][1] in var: a, b = kit.MID[c]; A.append(hexrgb(c)); Bc.append([(x + y) / 2 for x, y in zip(hexrgb(var[a]), hexrgb(var[b]))])
        else: A.append(hexrgb(c)); Bc.append(hexrgb(c))
    LA, LB = lab(np.array(A, np.float32)), lab(np.array(Bc, np.float32)); P = lab(np.array(pal, np.float32)); d = np.sqrt(((P[:, None] - LA[None]) ** 2 * [.5, 1.4, 1.4]).sum(-1)); w = np.exp(-(d / 9) ** 2) + 1e-9 / (d + 1); w /= w.sum(1, keepdims=True); q = P + w @ (LB - LA); q[:, 0] = np.clip(q[:, 0], 0, 100); rgb = cv2.cvtColor(q.reshape(-1, 1, 3).astype(np.float32), cv2.COLOR_LAB2RGB).reshape(-1, 3) * 255; return [[int(v) for v in np.clip(np.round(c), 0, 255)] for c in rgb]
if __name__ == '__main__':
    for n in sys.argv[1:]: bake(n)
