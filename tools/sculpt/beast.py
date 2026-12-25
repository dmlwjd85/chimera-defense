"""네발 동물 한 마리를 원화에 맞춰 그리는 틀. 종마다 다른 것(치수 · 덩어리 · 얼굴 자리 · 칠 다듬기)만 <종>.py에서 이 틀을 이어받아 적음.
  이어받는 쪽이 적는 것: PT(부위 모듈) ORG D build() JAW0 EARS PAWCUT KEEP CAST LOW · paint_more() 표정과 다듬기 · lines() 겹침 선 색
  쓰는 쪽: a.draw(자세) → 도트 한 장, a.steady(자세들) → 얼굴이 자글거리지 않게 머리 자리를 정함"""
import json, os
import numpy as np
import art, relief
from art import PAD
from sculpt import Model, V, raw, down, rot, mat, camera
from scipy.ndimage import binary_dilation, label, distance_transform_edt as edt
from scipy.spatial.transform import Rotation as Ro
from quad import pose, LEGS
B3 = np.ones((3, 3)); HERE = os.path.dirname(os.path.abspath(__file__)); HID = mat(np.eye(3), V(0, -9999, 0))
def near4(m): return m | np.roll(m, 1, 0) | np.roll(m, -1, 0) | np.roll(m, 1, 1) | np.roll(m, -1, 1)
def small(m, n):
    """이어진 칸이 n개보다 적은 토막들"""
    ll, k = label(m, B3); return m & (np.bincount(ll.ravel(), minlength=k + 1)[ll] < n)
class Beast:
    FACES = ('headc', 'heads', 'headh', 'headw')      # 다문 입 · 으르렁 · 반쯤 · 크게
    YAW = (-2.5, 5); JAW0 = 40; PAWCUT = (71, 69); ZOOM = .65; TILT = 24; OUTTURN = 6; HEADC = (3, 0, 0)
    KEEP = [('head', 'jaw')]; CAST = []; LOW = []; PALE = (); EARTHICK = 2.2; HOLD = 1; FRONT = 0      # FRONT = 머리를 보는 쪽으로 당겨 두는 깊이(화면 자리는 그대로). 몸을 세워도 가슴이 입을 가리지 않게
    def __init__(s):
        s.PT = s.PT; s.PAL = s.PT.PAL; s.RGB = np.array([[int(c[i:i + 2], 16) for i in (1, 3, 5)] for c in s.PAL], np.uint8); s.CAM = camera()
        s.D = s.dims(); s.M = s.build(s.D); s.D0, s.P0 = s.D, list(s.M.prims); fit = os.path.join(HERE, s.NAME + '_fit.json')
        if os.path.exists(fit) and not os.environ.get('NOFIT'):      # fit.py가 원화에 맞춰 둔 치수
            f = json.load(open(fit)); s.D = f['D']; s.M.prims = [(p[0], p[1], p[2], p[3], np.array(c), p[5], a) for p, (c, a) in zip(s.M.prims, f['prims'])]
        s.D.update(anchor=s.ORG[0] - s.HALF, sole=s.FOOT - s.ORG[1]); s.reliefs()
    # ---- 원화 윤곽 그대로인 머리 · 귀 · 발
    def reliefs(s):
        M, PT, ORG, G = s.M, s.PT, s.ORG, relief.G; s.rest = rest = s.hide(pose(s.D, {})); s.INV = {k: np.linalg.inv(m) for k, m in rest.items()}
        head = [i for i, p in enumerate(M.prims) if M.groups[p[2]] == 'head' and M.tag[i] != 'ear']; s.HD = HD = relief.depths(M, rest, lambda i: i in head, PT.S, ORG, 28, 10); s.K0 = len(relief.KEEP)
        s.F = F = Model(); F.bones, F.groups = list(M.bones), list(M.groups)
        for i, p in enumerate(M.prims):
            if M.groups[p[2]] in ('head', 'jaw', 'mouth', 'teeth') or M.tag[i] == 'paw': continue
            F.prims.append(p); F.tag.append(M.tag[i])
        for b in s.FACES:
            rest[b] = rest['head']; s.INV[b] = s.INV['head']; m = PT.FACE[b][0]; up, dn = m.copy(), m.copy(); up[PAD + s.JAW0:] = False; dn[:PAD + s.JAW0 - 1] = False; wide = b in s.FACES[2:]
            relief.relief(F, b, 'head', up if wide else m, HD, rest, s.CAM, ORG, 'head')
            if wide: relief.relief(F, b, 'jaw', dn, tuple(q + 7 for q in HD), rest, s.CAM, ORG, 'jaw')
        for k, (u, v), dz in s.EARS:
            f0 = HD[0][int((v + PAD) * G), int((u + PAD) * G)] - dz; relief.relief(F, k, 'head', PT.EARM[k], (np.full_like(HD[0], f0 + s.EARTHICK), np.full_like(HD[0], f0 - s.EARTHICK)), rest, s.CAM, ORG, 'ear', k=.6)
        for k in LEGS:
            gi = M.groups.index(k); fb = relief.depths(M, rest, lambda i: M.prims[i][2] == gi, PT.S, ORG, 28, 10); m = PT.MASK[k].copy(); m[:PAD + s.PAWCUT[k[1] == 'f']] = False; relief.relief(F, k + 'p', k, m, fb, rest, s.CAM, ORG, 'paw', k=1.5)
        s.more_shapes(F)
        s.FT = np.array(F.tag); s.GI = {g: i for i, g in enumerate(F.groups)}; s.BR = np.stack([rest[b][:3] if b in rest else np.eye(4)[:3] for b in F.bones])
    def more_shapes(s, F): pass
    def hide(s, m):
        """빚은 입·이빨 뼈는 치수를 맞출 때만 쓰고 그릴 때는 숨김"""
        for k in ('fangu', 'fangd', 'gape', 'tongue'): m[k] = HID
        return m
    # ---- 머리 자리
    def headmove(s, a, loose=0):
        """머리가 선 자세에서 얼마나 돌고(회전 벡터 °) 옮겨졌나(화면 칸). 얼굴은 화면에서 기울기만 하고 옆으로는 거의 안 돌림 → 어느 장에서나 원화 얼굴"""
        CAM = s.CAM; r0 = s.rest['head']; c = V(*s.HEADC, 1); rv = Ro.from_matrix(a[:3, :3] @ r0[:3, :3].T).as_rotvec(degrees=True); t = rv @ CAM[2]; q = rv - t * CAM[2]; n = np.linalg.norm(q); q *= min(1, (s.OUTTURN + loose * .1) / (n + 1e-9)); y = q @ CAM[1]; q += CAM[1] * (np.clip(y, *s.YAW) - y); t = np.clip(t, -s.TILT - loose, s.TILT + loose)
        return t * CAM[2] + q, CAM @ ((a @ c)[:3] - (r0 @ c)[:3])
    def snap(s, a, lock=None, loose=0):
        """머리는 온 칸 단위로 옮기고, 조금 도는 것은 안 돌린 것으로. lock = 앞 장을 보고 정한 값(steady)"""
        r0 = s.rest['head']; c = V(*s.HEADC, 1); rv, d = s.headmove(a, loose); e = d.copy()
        if lock: rv, e[:2] = np.array(lock[0]), lock[1]
        else: rv = rv * (np.linalg.norm(rv) > 2.6); e[:2] = np.round(d[:2])
        o = np.eye(4); o[:3, :3] = Ro.from_rotvec(rv, degrees=True).as_matrix() @ r0[:3, :3]; o[:3, 3] = (r0 @ c)[:3] + s.CAM.T @ e - o[:3, :3] @ c[:3]; return o
    def steady(s, Ps, loop):
        """장을 차례로 보며 머리 자리를 정함: 한 칸 가까이 움직이기 전에는 앞 장 자리에 둠(왔다 갔다 떨지 않게)"""
        rv = d = None; out = [dict(p) for p in Ps]
        for turn in range(2 if loop else 1):
            for p in out:
                r, t = s.headmove(pose(s.D, {**p, 'jaw': 0})['head'], p.get('loose', 0)); t = t[:2]
                if rv is None or np.linalg.norm(r - rv) > 3.4: rv = r * (np.linalg.norm(r) > 3.4)
                d = np.round(t) if d is None else np.where(np.abs(t - d) > .82, np.round(t), d); p['lock'] = (rv.tolist(), d.tolist())
        return out
    def mouth(s, P):
        """입 벌린 도 → 어느 얼굴을 쓸지"""
        j = P.get('jaw', 0); return s.FACES[0 if j < (3 if P.get('mad', 0) > .3 else 8) else 1 if j < 27 else 2 if j < 46 else 3]
    def bones(s, P):
        """자세 → 뼈 행렬(입 모양 넷 가운데 하나만 보이게)"""
        m = pose(s.D, {**P, 'jaw': 0}); old = m['head']; new = s.snap(old, P.get('lock'), P.get('loose', 0)); new[:3, 3] += s.CAM[2] * s.FRONT; fix = new @ np.linalg.inv(old); m['head'] = new
        for k in ('earn', 'earf'): m[k] = fix @ m[k]
        for k in s.FACES: m[k] = new if k == s.mouth(P) else HID
        m['jaw'] = HID; return s.hide(m)
    # ---- 칠
    def swing(s, m, leg, body):
        """다리 뼈가 선 자세보다 앞(+)·뒤(-)로 돈 각도(몸 기준)"""
        d = [x[body][:3, :3].T @ x[leg][:3, 0] for x in (m, s.rest)]; t = [np.degrees(np.arctan2(q[1], q[0])) for q in d]; return (t[0] - t[1] + 180) % 360 - 180
    def paint(s, r, P, m):
        """선 자세의 원화 자리를 찾아 그 색을 칠함 + 표정"""
        PT, F, CAM, ORG, HD, GI, G = s.PT, s.F, s.CAM, s.ORG, s.HD, s.GI, relief.G; n = len(r['hit']); g = r['g']; tag = s.FT[r['prim']]; col = np.zeros(n, int); line = np.zeros(n, bool); R = np.zeros((n, 3))
        for i, b in enumerate(F.bones):
            w = r['wt'][:, i]; k = w > 0
            if k.any(): q = np.c_[r['loc'][k], np.ones(k.sum())] @ np.linalg.inv(m[b])[:3].T; R[k] += w[k, None] * (np.c_[q, np.ones(len(q))] @ s.BR[i].T)
        u, v = R @ CAM[0] + ORG[0], ORG[1] - R @ CAM[1]; fc = s.mouth(P)
        for k in ('body', 'tail', *LEGS): c = g == GI[k]; col[c] = art.sample(PT.BIG[k], u[c], v[c])
        h = ((g == GI['head']) & (tag != 'ear')) | (g == GI['jaw'])
        e = dict(r=r, P=P, m=m, g=g, tag=tag, col=col, line=line, u=u, v=v, R=R, h=h, fc=fc, n=n); s.paint_legs(e)      # 선 자세에서 안 보이던 먼 쪽 볼은 보이는 쪽을 뒤집어 칠함
        q = np.c_[r['loc'][h], np.ones(h.sum())] @ np.linalg.inv(m['head'])[:3].T; y, x = [np.clip(((a + PAD) * G).astype(int), 0, n_ - 1) for a, n_ in ((v[h], HD[0].shape[0]), (u[h], HD[0].shape[1]))]; far = (R[h] @ CAM[2] < relief.KEEP[s.K0][1][y, x] - 2.5) & (q[:, 2] < 0)
        q[far, 2] *= -1; w = np.c_[q[far], np.ones(far.sum())] @ s.rest['head'][:3].T; i = np.flatnonzero(h)[far]; e['farm'] = np.zeros(n, bool); e['farm'][i] = True; u[i] = w @ CAM[0] + ORG[0]; v[i] = ORG[1] - w @ CAM[1]; col[h] = art.sample(PT.BIG[fc], u[h], v[h])
        for k in ('earn', 'earf'): c = (g == GI['head']) & (tag == 'ear') & (r['wt'][:, F.b(k)] > .5); col[c] = art.sample(PT.BIG[k], u[c], v[c])
        s.paint_face(e); return e['col'], e['line']
    def paint_legs(s, e): pass
    def paint_face(s, e): pass
    # ---- 도트 한 장
    def lows(s, m):
        """조금만 앞뒤여도 겹침 선을 긋는 쌍"""
        return s.LOW
    def lines(s, out, ins, big, mid, gc, dep, weak, line_px): return np.where(big | mid, 1, out)
    def draw(s, P, W=176, H=176, ox=70, oy=None, ss=4, prev=None):
        """prev = 앞 장을 그린 뒤의 s.last(HOLD < 1인 종에서 무늬가 자글거리지 않게)"""
        GI = s.GI; oy = H - 5 if oy is None else oy; m = s.bones(P); r = raw(s.F, m, W, H, ox, oy, ss=ss, zoom=1 + P.get('zoom', 0) * s.ZOOM); col, line = s.paint(r, P, m)
        out, ins, edge, big, mid, gc, line_px, dep, weak = down(r, col, line, W, H, keep=[(GI[a], GI[b]) for a, b in s.KEEP], low=[(GI[a], GI[b]) for a, b in s.lows(m)], pale=s.PALE, prev=prev, hold=s.HOLD); s.P = P; s.last = out.copy()
        out = s.lines(out, ins, big, mid, gc, dep, weak, line_px)
        for far, near, cs in s.CAST:      # 앞쪽 몸이 뒤쪽에 드리우는 먹선 그늘(원화의 두꺼운 그늘 자리)
            f, n = gc == GI[far], (gc == GI[near]) & ins
            if f.any() and n.any():
                ds, ix = edt(~n, return_indices=True); nearer = dep[ix[0], ix[1]] > dep + 1.5
                for i, c in enumerate(cs): out[f & nearer & (ds > i + .5) & (ds <= i + 1.5)] = c
        out[edge] = 1
        lab, n = label(out >= 0, B3); out[lab != 1 + np.argmax(np.bincount(lab.ravel())[1:])] = -1     # 떨어진 점은 지움
        im = np.zeros((H, W, 4), np.uint8); k = out >= 0; im[k, :3] = s.RGB[out[k]]; im[k, 3] = 255; return im
def tidy(o, keep):
    """둘레에 같은 색이 하나도 없는 칸(티끌)을 둘레 색으로"""
    nb = np.stack([np.roll(o, d, (0, 1)) for d in ((0, 1), (0, -1), (1, 0), (-1, 0), (1, 1), (1, -1), (-1, 1), (-1, -1))]); lone = (o >= 0) & ~keep & ~(nb == o).any(0); y, x = np.nonzero(lone)
    for a, b in zip(y, x):
        q = nb[:, a, b]; q = q[q > 1]
        if len(q): o[a, b] = np.bincount(q).argmax()
    return o
