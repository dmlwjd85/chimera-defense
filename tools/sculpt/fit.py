"""빚은 몸을 원화에 맞춤: 선 자세를 그려 부위마다 겹치는 넓이가 커지도록 치수·굵기를 조금씩 바꿔 봄(CMA). 결과 = <종>_fit.json
  python3 fit.py wolf [번 수]"""
import copy, importlib, json, sys, numpy as np, cma
from multiprocessing import Pool
from sculpt import raw
from quad import pose
from art import PAD
sp = sys.argv[1]; W = importlib.import_module(sp); PT = importlib.import_module(sp + '_parts'); H, Wd = PT.S
LAB = ['body', 'head', 'tail', 'fn', 'hn', 'ff', 'hf']; WT = dict(body=2, head=2.5, tail=1, fn=1.3, hn=1.3, ff=1, hf=1)
mask = {k: PT.MASK[k].copy() for k in LAB}; mask['head'] |= PT.MASK['earn'] | PT.MASK['earf']; ALL = PT.IN; low = np.arange(H)[:, None] - PAD >= PT.LOWLINE
KD = [('hip', 0), ('hip', 1), ('loin', 0), ('chest', 0), ('chest', 1), ('neck', 0), ('neck', 1), ('head', 0), ('head', 1), ('tail', 0), ('tail', 1), ('taillen',), *[('tailrest', i) for i in range(4)],
      *[(a, b, i) for a in ('fore', 'hind') for b, i in (('top', 0), ('top', 1), ('top', 2), ('foot', 0), ('foot', 1), ('heel', 0), ('heel', 1))], ('fore', 'stag'), ('hind', 'stag'), ('hind', 'met'), ('hind', 'hock')]
SC = [1.5] * len(KD); SC[12:16] = [6] * 4; SC[-1] = 5
free = [i for i, t in enumerate(W.M.tag) if t not in ('mouth', 'tongue', 'tooth')]; pair = {}
for i in free:      # 좌우 짝은 함께 움직임
    for j in free:
        a, b = W.M.prims[i], W.M.prims[j]
        if j > i and a[0] == b[0] and W.M.tag[i] == W.M.tag[j] and abs(a[4][2]) > .5 and np.allclose(a[4] * [1, 1, -1], b[4]) and a[2] == b[2]: pair[j] = i
lead = [i for i in free if i not in pair]; legs = {W.M.g(k) for k in ('fn', 'ff', 'hn', 'hf')}
same = {}      # 앞·뒤 다리는 보는 쪽과 먼 쪽이 같은 굵기
for i in lead:
    if W.M.groups[W.M.prims[i][2]] in ('ff', 'hf'):
        near = W.M.groups[W.M.prims[i][2]][0] + 'n'; same[i] = next(j for j in lead if W.M.groups[W.M.prims[j][2]] == near and W.M.bones[W.M.prims[j][1]][2:] == W.M.bones[W.M.prims[i][1]][2:] and W.M.prims[j][0] == W.M.prims[i][0] and np.allclose(W.M.prims[j][4], W.M.prims[i][4]) and np.allclose(W.M.prims[j][6], W.M.prims[i][6]))
lead = [i for i in lead if i not in same]
nr = {i: 3 if W.M.prims[i][0] == 1 else 2 for i in lead}; mv = {i: W.M.prims[i][2] not in legs for i in lead}
N = len(KD) + sum(nr[i] + (2 if mv[i] else 0) for i in lead)
def apply(x):
    D = copy.deepcopy(W.D0)
    for k, s, v in zip(KD, SC, x):
        o = D
        for q in k[:-1]: o = o[q]
        if isinstance(o, dict): o[k[-1]] = o[k[-1]] + v * s
        else: o = None
        if o is None:
            par = D
            for q in k[:-2]: par = par[q]
            t = list(par[k[-2]]); t[k[-1]] += v * s; par[k[-2]] = tuple(t)
    pr = [list(p) for p in W.P0]; n = len(KD); ch = {}
    for i in lead:
        dc = np.zeros(3)
        if mv[i]: dc[:2] = x[n:n + 2] * 1.5; n += 2
        ch[i] = (dc, np.exp(np.clip(x[n:n + nr[i]] * .12, -.5, .5))); n += nr[i]
    for i in free:
        j = same.get(pair.get(i, i), pair.get(i, i)); dc, r = ch[j]; p = pr[i]; p[4] = p[4] + dc; a = list(p[6])
        if p[0] == 1: a[:3] = [u * v for u, v in zip(a[:3], r)]
        else: a[1:3] = [u * v for u, v in zip(a[1:3], r)]
        p[6] = a
    return D, [tuple(p) for p in pr]
def labels(D, pr):
    m = copy.copy(W.M); m.prims = pr; mats = W.A.hide(pose(D, {})); r = raw(m, mats, Wd, H, PAD + W.A.ORG[0], PAD + W.A.ORG[1], ss=1); return r['grp'].reshape(H, Wd)
def loss(x):
    try: L = labels(*apply(x))
    except Exception: return 9.
    iou = lambda a, b: (a & b).sum() / max(1, (a | b).sum()); g = W.M.groups.index; s = 0
    for k in LAB:
        m = L == g(k)
        if k == 'body': m = m | ((L == g('hn')) & ~low)
        if k == 'hn': m = m & low; t = mask['hn'] & low; s += WT[k] * iou(m, t); continue
        if k == 'head' and 'jaw' in W.M.groups: m = m | (L == g('jaw'))
        s += WT[k] * iou(m, mask[k])
    return 1 - (s / sum(WT.values()) * .5 + iou(L >= 0, ALL) * .5) + 2e-4 * float((x ** 2).sum()) / 10
if __name__ == '__main__':
    print('값', N, '처음', round(loss(np.zeros(N)), 4)); es = cma.CMAEvolutionStrategy(np.zeros(N), .35, dict(popsize=24, maxiter=int(sys.argv[2]) if len(sys.argv) > 2 else 250, verbose=-9, seed=3))
    with Pool(2) as p:
        k = 0
        while not es.stop():
            X = es.ask(); es.tell(X, p.map(loss, X, 6)); k += 1
            if k % 50 == 0: print(k, round(es.result.fbest, 4), flush=True)
    x = es.result.xbest; D, pr = apply(x); json.dump({'D': D, 'prims': [[np.asarray(p[4]).tolist(), list(map(float, p[6]))] for p in pr]}, open(sp + '_fit.json', 'w'))
