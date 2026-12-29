"""게임용으로 굽기: 부위 그림(색 번호) + 그물 + 관절 자세 → public/data/alive/<종>.json
장마다 그림을 저장하지 않고, 게임(src/rig/alive/AliveGL.js)이 그 장이 필요할 때 그래픽 칩으로 그 자리에서 다시 도트로 찍음.
쓰는 법: python3 tools/alive/bake.py <이름…>   (비우면 관절 표가 있는 모든 종)"""
import base64, json, os, sys; import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import clips, dotimg as D, fine
OUT = os.path.join(clips.ROOT, 'public', 'data', 'alive'); STEP = 5      # 그물 한 칸(원화 칸). 더 촘촘히 찍은 졸개는 그만큼 넓게(점 수가 늘지 않게)
b64 = lambda a: base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()
PAD = lambda r: 4 + (8 if 'flame' in r.J else 0)
def pose(r, q):
    """rig.draw와 같은 셈: 뼈마다 변환, 땅 높이, 얼굴 옮김"""
    T = r.solve(q); A = np.stack([T[n].A for n in r.names]); t = np.stack([T[n].t for n in r.names]).copy(); gy = None
    if q.get('rest'):
        lo = max(T[n](r.B[n][j])[1] + r.B[n][2 + j] * (r.J['r'].get('rup', [.72])[0] if n != 'headb' else r.J['r'].get('hup', [.8])[0]) for n in ('pelvis', 'chestb', 'headb') for j in (0, 1)); t[:, 1] += (r.H - 2 - q.get('up', 0) * r.u - lo) * q['rest']; gy = r.H - 2 if q['rest'] > .8 else None; A = A.copy(); r.lay(A, t, q)
    c = r.J['head'][0]; hd = np.zeros(2); ex = 0
    if gy is None: d = T['headb'](c) - c; hd = np.round(d) - d; ex = int(abs(np.degrees(np.arctan2(T['headb'].A[0, 1], T['headb'].A[0, 0]))) < 3.5 and abs(T['headb'].A[0, 0] - 1) < .03)
    if gy is None and q.get('gr', 0) > 1: gy = r.H - 2 + int(10 * r.u)      # 땅을 딛는 졸개: 웅크릴 때 땅 밑으로 내려간 옷자락·털은 바닥에 눌림
    return A, t, gy, hd, ex
def bake(n):
    r = clips.rig(n); H, W = r.H, r.W; NB = len(r.names); hi = r.layers.index('head') if 'head' in r.layers else -1; faces = [k for k in r.src if k not in ('rest', '0')]; STEP = max(5, int(round(2.5 * r.u)))
    # 부위 그림 묶기: 부위마다 네모로 잘라 줄지어 놓음. 머리는 표정 수만큼
    box, items = [], []
    for i, l in enumerate(r.layers):
        m = r.src['rest'][l][2] >= 0
        if i == hi:
            for f in faces: m = m | (r.src[f][l][2] >= 0)
        ys, xs = np.nonzero(m); b = (int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1) if len(ys) else (0, 0, 1, 1); box.append(b); items.append((i, 'rest'))
        if i == hi: items += [(i, f) for f in faces]
    AW = 512; x = y = row = 0; pos = {}
    for i, f in sorted(items, key=lambda k: -(box[k[0]][3] - box[k[0]][1])):
        w, h = box[i][2] - box[i][0], box[i][3] - box[i][1]
        if x + w > AW: x, y, row = 0, y + row, 0
        pos[i, f] = (x, y); x += w; row = max(row, h)
    AH = y + row; at = np.full((AH, AW), 255, np.uint8)
    for (i, f), (px, py) in pos.items(): b = box[i]; g = r.src[f][r.layers[i]][2][b[1]:b[3], b[0]:b[2]].astype(int); at[py:py + g.shape[0], px:px + g.shape[1]] = np.where(g >= 0, g, 255)
    # 그물: 다섯 칸마다 꼭짓점. 꼭짓점마다 뼈 넷까지
    P, U, BI, BW, LY, FW, IX, rng = [], [], [], [], [], [], [], []
    for i, l in enumerate(r.layers):
        b = box[i]; use = r.src['rest'][l][2] >= 0
        if i == hi:
            for f in faces: use = use | (r.src[f][l][2] >= 0)
        gx, gy = sorted({*range(b[0], b[2], STEP), b[2]}), sorted({*range(b[1], b[3], STEP), b[3]}); wt = r.wt[l]; o = pos[i, 'rest']; idx = {}; s0 = len(IX)
        fl = r.J['flame'] if 'flame' in r.J and l in ('body', 'head') else None
        def v(a, c):
            if (a, c) in idx: return idx[a, c]
            X, Y = gx[a], gy[c]; w = wt[:, Y, X]; k = np.argsort(-w)[:4]; z = w[k] / w[k].sum(); q = np.round(z * 255).astype(int); q[0] += 255 - q.sum(); idx[a, c] = len(P); P.append((X, Y)); U.append((X - b[0] + o[0], Y - b[1] + o[1])); BI.append(k); BW.append(q); LY.append(i)
            FW.append(int(np.clip((np.interp(X, fl[:, 0], fl[:, 1]) - Y) / (30 * r.u), 0, 1.3) * (fl[0, 0] < X < fl[-1, 0]) * 190) if fl is not None else 0); return idx[a, c]
        for c in range(len(gy) - 1):
            for a in range(len(gx) - 1):
                if use[gy[c]:gy[c + 1], gx[a]:gx[a + 1]].any(): p0, p1, p2, p3 = v(a, c), v(a + 1, c), v(a, c + 1), v(a + 1, c + 1); IX += [p0, p1, p2, p3, p2, p1]
        rng.append((s0, len(IX) - s0))
    Pn = np.array(P, float); BIn, BWn = np.array(BI), np.array(BW) / 255.; LYn = np.array(LY); NV = len(P); V = np.zeros((NV, 16), np.uint8)
    V[:, 0:4] = np.array(P, '<i2').view(np.uint8).reshape(NV, 4); V[:, 4:8] = np.array(U, '<i2').view(np.uint8).reshape(NV, 4); V[:, 8:12] = BIn; V[:, 12:16] = np.array(BW)
    # 자세 굽기
    fn = ['rest'] + faces; M, X, R, C = [], [], [], {}; key = {}
    only = [q for q in os.environ.get('ALIVE_CLIPS', '').split(',') if q]      # 살펴볼 동작만 빨리 구워 볼 때
    for m in clips.ALLCLIPS:
        if only and m not in only: continue
        L, CL = clips.lib(n)
        if m not in L and m not in CL: continue
        fr, h, hold = clips.frames(n, m); ids = []
        for q, d in fr:
            A, t, gy, hd, ex = pose(r, q); f = r.face(q); f = f if f in fn else 'rest'; mt = np.concatenate([A.reshape(NB, 4), t], 1); ph = q.get('ph', 0) % (2 * np.pi)
            Q = np.einsum('vk,vkab,vb->va', BWn, A[BIn], Pn) + np.einsum('vk,vka->va', BWn, t[BIn])
            if gy is not None: Q[:, 1] = np.where(Q[:, 1] > gy - 6 * r.u, gy - 6 * r.u + 7 * r.u * np.tanh((Q[:, 1] - gy + 6 * r.u) / (13 * r.u)), Q[:, 1])
            pad = PAD(r); x0, y0, x1, y1 = int(np.floor(Q[:, 0].min())) - pad, int(np.floor(Q[:, 1].min())) - pad, int(np.ceil(Q[:, 0].max())) + pad, int(np.ceil(Q[:, 1].max())) + pad
            k = len(M); M.append(np.concatenate([np.round(mt[:, :4] * 8192), np.round(mt[:, 4:] * 16)], 1).astype('<i2')); X.append((int(round(hd[0] * 1000)), int(round(hd[1] * 1000)), ex, fn.index(f), -1 if gy is None else int(gy), int(ph * 1000), int(q.get('blaze', 0) * 100), 0)); R.append((x0, y0, x1 - x0, y1 - y0)); ids.append(k)
        C[m] = dict(f=ids[0], n=len(ids), d=[round(d, 4) for _, d in fr], **({'hit': int(h)} if h is not None else {}), **({'hold': hold} if hold else {}), **({'loop': 1} if m in L else {}))
    mz = {}      # 쏘는 동작에서 투사체가 떠나는 곳(입·손·무기 끝): 가운데 줄·발밑에서 잰 칸 수
    for m in ('shot', 'shot2', 'pop', 'shot3'):
        if m not in C: continue
        q = clips.frames(n, m)[0][C[m]['hit']][0]; T = r.solve(q); J = r.J; two = J['kind'] == 'biped'; hold = next((l for l, v in r.inhand.items() if v == 'fn'), None)
        if two and hold: a = T[f'{hold}_{len(J[hold]) - 2}'](J[hold][-1])
        elif (two or n in clips.TOSS) and 'fn' in J and 'fn' not in r.grp: a = T['fn3'](J['fn'][3])
        else: a = T['headb'](J['nose'][0])
        mz[m] = [int(round(a[0] + 3 * r.u)), int(round(a[1]))]
    cols = [list(map(int, c)) for c in r.cols]; o = dict(mz=mz, id=n, w=W, h=H, foot=H - 2, u=round(r.u, 3), **({'den': fine.den(n)} if fine.den(n) != 1 else {}), ax=int(round((r.J['hip'][0][0] + r.J['chest'][0][0]) / 2 * .6 + W / 2 * .4)), pad=PAD(r) - 2, fx=clips.fx(n)[0], weight=clips.fx(n)[1], pal=cols, dark=[int(v) for v in r.dark], aw=AW, ah=AH, atlas=b64(at), nv=NV, vert=b64(V), flame=b64(np.array(FW, np.uint8)) if any(FW) else '', layer=b64(np.array(LY, np.uint8)), idx=b64(np.array(IX, '<u2')), rng=rng, nb=NB, head=hi, headb=r.names.index('headb'), ink=0,
        faces=[[pos[hi, f][0] - pos[hi, 'rest'][0], pos[hi, f][1] - pos[hi, 'rest'][1]] for f in fn], nf=len(M), **({'ults': clips.signa.ults(n)} if 'ult' in C and clips.signa.ults(n) else {}), mat=b64(np.stack(M)), ext=b64(np.array(X, '<i2')), rect=b64(np.array(R, '<i2')), clips=C)
    os.makedirs(OUT, exist_ok=True); json.dump(o, open(os.path.join(OUT, n + '.json'), 'w'), separators=(',', ':')); return o
if __name__ == '__main__':
    import gzip, re
    for n in sys.argv[1:] or list(clips.specs.SPEC): o = bake(n); p = os.path.join(OUT, n + '.json'); s = open(p, 'rb').read(); print(n, 'nv', o['nv'], 'nb', o['nb'], 'nf', o['nf'], 'atlas', o['ah'], 'kB', len(s) // 1024, 'gz', len(gzip.compress(s)) // 1024, flush=True)
    ids = {}
    for f in sorted(os.listdir(OUT)):      # 목차: 종 → 불러올 자료들(어른·어린·성장기)
        if f == 'index.json' or not f.endswith('.json'): continue
        n = f[:-5]; ids.setdefault(re.sub('_(baby|teen)$', '', n), []).append(n)
    json.dump(dict(note='살아 있는 도트 목차(tools/alive/bake.py)', ids=ids), open(os.path.join(OUT, 'index.json'), 'w'), ensure_ascii=False)
