"""우람멧돼지·덤불멧돼지를 live.py가 쓰는 보스 틀로 옮김(2026-12-29). 부위 경계·뼈·자세는 ../boar의 것을 그대로 쓰고 그림만 새 원화로.
덤불멧돼지는 우람멧돼지의 사촌: 몸매와 동작이 같고 원화(mini.webp)만 다름"""
import os, sys, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', 'boar'))
import parts as PT, puppet as Q, moves as M, rig
from types import SimpleNamespace as NS
from variants import V as VB, VM
Q.SNAP = 0; Z = Q.Z; sm = Q.sm
NAMES = ['tail', 'hf', 'ff', 'body', 'hn', 'cape', 'mane', 'fn', 'drape', 'earf', 'jaw', 'head', 'earn']
GEO = {l.k: l for l in Q.LAY}; DEP = dict(tail=(-16, 3), hf=(-16, 5), ff=(0, 7), body=(-8, 14), hn=(2, 7), cape=(6, 3), mane=(6, 7), fn=(12, 8), drape=(20, 2), earf=(8, 3), jaw=(20, 4), head=(18, 14), earn=(18, 4))
CH = dict(tail=['tail0', 'tail1'], body=['pelvis', 'chest', 'neck'], cape=['chest', 'cape0', 'cape1', 'cape2'], mane=['chest', 'mane'], drape=['chest', 'drape0', 'drape1'], earf=['earf'], jaw=['jaw'], head=['head'], earn=['earn'], **{k: ['chest' if k[0] == 'f' else 'pelvis', k + '1', k + '2', k + '3'] for k in Q.LEG})
JAW = [(91, 79.5), (93.5, 84), (96, 86), (97, 80.8), (101.4, 80.2), (102, 85.8), (109, 86), (111, 84.4), (115.4, 83.4), (115.8, 86), (119, 86), (121, 88), (121, 96), (110, 99), (97, 98), (90, 92), (89, 84)]      # 아래턱: 새 원화의 입술과 거기서 솟은 이빨
MOUTH = [(90, 80.5), (92, 75), (104, 73), (115.5, 72), (117.2, 80), (116.6, 87), (113, 89), (99, 89), (94, 87)]      # 입을 벌리면 드러나는 속
def own_map():
    """옛 시안의 부위 지도(시안 판 크기, 부위 차례 번호)"""
    p = PT.PF; o = np.full(PT.S, -1); o[PT.A >= 0] = NAMES.index('body')
    for k in NAMES:
        if k in PT.M: o[PT.M[k]] = NAMES.index(k)
    o[PT.poly(JAW) & np.isin(o, [NAMES.index(k) for k in ('head', 'body', 'drape', 'mane')]) & (PT.A >= 0)] = NAMES.index('jaw'); return o[p:-p, p:-p]
class Boar:
    face, warp, limbs, rel = '-', {}, {k: 1 for k in Q.LEG}, ()
    def __init__(s, k, own, pal, mouth):
        s.A = np.pad(k, rig.PF, constant_values=-1); s.S = s.A.shape; s.U, s.Y = np.meshgrid((np.arange(s.S[1]) + .5) / Z - rig.PAD, (np.arange(s.S[0]) + .5) / Z - rig.PAD); s.pal = pal; s.W, s.H, s.OX, s.OY = Q.WB, Q.HB, Q.OX, Q.OY; s.w, s.h = Q.W, Q.H; s.ox, s.oy = int(round(s.OX * Z)), int(round(s.OY * Z)); s.sole = s.oy + int(np.nonzero((k >= 0).any(1))[0].max()); s.C = np.array([Q.CX, Q.CY]); s.ground = 137; s.thin = {'drape', 'tail', 'cape'}
        s.keep = {frozenset(x) for x in Q.KEEP}; e = rig.PF - PT.PF; ow = np.pad(own, rig.PF, constant_values=-1); s.L = []
        for i, n in enumerate(NAMES):
            hid = np.zeros(s.S, bool)
            if n in PT.T and n not in ('jaw', 'head'): hid[e:-e, e:-e] = PT.T[n][0] & ~PT.M[n]
            paint = None
            if n == 'jaw': hid = s.poly(MOUTH); y = s.Y - 3.4 * np.sin((s.U - 90) / 31 * np.pi); paint = np.where(hid, np.where(y < 76.5, mouth[0], mouth[1]), -1); to = ((s.U - 106) / 9.5) ** 2 + ((s.Y - 85.6) / 3.8) ** 2; paint[hid & (to < 1)] = mouth[2]; paint[hid & (to >= 1) & (to < 1.35)] = mouth[0]
            s.L.append(dict(name=n, chain=CH[n], depth=DEP[n][0], bulge=DEP[n][1], r=7, vis=(ow == i) & (s.A >= 0), hid=hid, ramp=None, fill=None, paint=paint, faces={}))
        s.idx = {l['name']: i for i, l in enumerate(s.L)}
    RGB = property(lambda s: np.array([rig.hexrgb(c) for c in s.pal], np.uint8))
    poly = lambda s, pts: Rec_poly(s, pts)
    lift = staticmethod(Q.lift); bones = staticmethod(lambda P: Q.bones(P)); screen = staticmethod(Q.screen)
    def pad(s, m): return np.pad(m, rig.PF)
    def weights(s, l, u, q):
        k = l['name']; one = np.ones(len(q)); x, y = u[:, 0], u[:, 1]
        if k == 'body': w = sm(x - .25 * (y - 84), 38, 68); w2 = sm(x - .35 * (70 - y), 78, 104) * sm(-y, -104, -78); W = [(1 - w) * (1 - w2), w * (1 - w2), w2]
        elif k == 'mane': w = sm(x - .5 * (y - 24), 56, 84); W = [1 - w, w]
        elif k == 'tail': w = sm(-y, -74.5, -70.5); W = [1 - w, w]
        elif k == 'cape': t = (x - 47) * -.72 + (y - 58) * .69; a, b, c = sm(t, -6, 6), sm(t, 12, 30), sm(t, 31, 52); W = [1 - a, a * (1 - b), b * (1 - c), c]
        elif k == 'drape': a, b = sm(y, 60, 78), sm(y, 76, 104); W = [1 - a, a * (1 - b), a * b]
        elif k in Q.LEG: S_, K_, F_, _ = Q.LEG[k]; d = (F_ - S_)[:2]; d = d / np.hypot(*d); t = (q[:, :2] - K_[:2]) @ d; f = (F_ - K_)[:2] @ d; e = (S_ - K_)[:2] @ d; a, b, c = sm(t, -7, 7), sm(t, f - 8, f - 1), .6 * sm(-t, -e - 4, -e + 14); W = [c, (1 - c) * (1 - a), (1 - c) * a * (1 - b), (1 - c) * a * b]
        else: W = [one]
        return np.stack(W, 1)
    def place(s, l, q, u, b, P):
        if l['name'] == 'tail': return Q.mixrot(b['tail0'], b['tail1'], sm(-u[:, 1], -74.5, -70.5), q)
        return Q.pose(NS(k=l['name'], q=q, q0=u), b, P)
def Rec_poly(s, pts):
    import cv2
    q = np.zeros(s.S, np.uint8); cv2.fillPoly(q, [np.round(((np.array(pts, float) + rig.PAD) * Z - .5) * 16).astype(np.int32)], 1, cv2.LINE_8, 4); return q > 0
MINI_OLD = [*VM['t1'], '#291a1f', '#170d0c', '#c9a878', '#fbeecb', '#b9655c', '#7d3f3c', '#e39c8a', '#3b2a18']
def build(n, dots, snap):
    """live.boss와 같은 꼴: (정보, 새 색표, 옛 색표, {})"""
    g = PT.ST.g; body = g.k >= 0; old = [*(MINI_OLD if n == 'mini' else PT.PAL), '#160d14', '#6b1424', '#a9666b']; own = own_map(); o, pal, A, ps = dots(n, body); own = snap(A, own, o >= 0); mini = n == 'mini'
    if mini: d = own == NAMES.index('drape'); i = PT.edt(d | (own < 0), return_distances=False, return_indices=True); own = np.where(d, own[i[0], i[1]], own)      # 낙엽은 늘어진 덩굴이 없음
    B = Boar(np.where(o >= 0, o + len(old), -1), own, old + ['#%02x%02x%02x' % tuple(int(v) for v in c) for c in pal], [len(old) - 3, len(old) - 2, len(old) - 1]); clips = {k: v for k, v in M.CLIPS.items() if not (mini and k == 'toss')}
    def shut(f): return lambda t: (lambda P: {**P, 'face': 'blink'} if P.get('eye', 0) > .5 else P)(f(t))
    S = NS(b=B, frames=M.frames, loops={k: (shut(f), c, d) for k, (f, c, d) in M.LOOP.items()}, clips={k: (shut(f), *r) for k, (f, *r) in clips.items()})
    return dict(sets=S, k=g.k, sid='miniboss' if mini else 'boss_boar', name='덤불멧돼지' if mini else '우람멧돼지', ax=67, var=VM if mini else VB, main='gore', skill='stomp', channel=('charge', 1, 7, 'scrape'), size=.75 if mini else 1, ps=ps, A=A), pal, old, {}
