"""성체 늑대 — 몸 치수 · 덩어리 · 칠. 기준 그림 art-src/pixellab/wolf_adult.png(비율·색 자리를 맞춤)"""
import json, os
import numpy as np
import art, relief
import wolf_parts as PT
from sculpt import Model, V, raw, down, rot, mat, camera
from art import PAD, UP
from scipy.ndimage import label, distance_transform_edt as edt
from quad import pose, LEGS
PAL = PT.PAL; SWAP = {'#615450': '#8f3b36'}
RGB = np.array([[int(c[i:i + 2], 16) for i in (1, 3, 5)] for c in PAL], np.uint8)
D = dict(anchor=3, sole=2, hip=(-17, 36), loin=(17, 1, 0), chest=(15, 0, 0), neck=(10, 6, 0), head=(10.5, 12.5, 0), headyaw=22, jaw=(3.5, -3.6, 0), ear=(-3, 11.5, 9.4),
         tail=(-11, 7, 0), tailrest=(62, -6, -20, -26), taillen=11.3, tailr=(6, 6, 5, 2.5), pawsize=(6.8, 3.5, -.6, 3.3),
         fore=dict(top=(3, -5, 8), foot=(21, 8), stag=6, heel=(3.2, 5.4), l1=12.4, l2=13.7), hind=dict(top=(-1.5, -3, 7.5), foot=(-22, 8), stag=10, heel=(3.2, 3.6), l1=13.8, l2=12.6, met=8.8, hock=14))
def build():
    m = Model(); B, C = m.ball, m.cone
    B('pelvis', 'body', (-1, 0, 0), (12.5, 13, 11.5), 6); B('loin', 'body', (0, 0, 0), (15, 12.5, 11), 8); B('chest', 'body', (1, 0, 0), (15, 15, 13), 8); B('chest', 'body', (10, 1, 0), (10.5, 11.5, 10), 5)
    C('neck', 'body', (-5, -4, 0), (6, 9, 0), 14, 12, 7, flat=(1, .8)); B('neck', 'body', (-5, 7, 0), (10, 10, 7.5), 6)
    for x, y, z in [(-9, 7, 2), (-7, 11.5, 3), (-4.5, 16, 4), (-9, 4, 8), (-6.5, 8.5, 9.5), (-3, 13, 10), (-7, 9, -4)]: C('neck', 'body', (x + 4, y - 1.5, z), (x - 4.5, y + 1.4, z * 1.12), 3.8, .5, 2, tag='tuft')
    for z in (-3, 3.5): C('chest', 'body', (14.5, 2, z), (18, -8, z), 4, .7, 3, tag='tuft')      # 가슴 털
    # 머리
    B('head', 'head', (0, 2.2, 0), (15, 14.4, 16), 4); B('head', 'head', (1, -5, 7.5), (10, 8.6, 8.6), 4); B('head', 'head', (1, -5, -7.5), (10, 8.6, 8.6), 4)
    C('head', 'head', (8, -1.6, 0), (19.5, -1.6, 0), 7.8, 4.7, 4, tag='snout'); B('head', 'head', (23, 1.1, 0), (2.8, 2.7, 3.7), .6, tag='nose')
    for z in (-1, 1):       # 볼 털: 머리 가장자리(보는 쪽 뒤)에서 뒤·아래로 삐침
        for th, dn, ln, w in ((8, .1, 6.5, 3.4), (-14, .3, 8, 3.8), (-36, .65, 8, 3.8), (-58, 1, 7, 3.4)):
            t = np.radians(th); e = V(-.62 * np.cos(t), np.sin(t), .79 * z * np.cos(t)) * .8 + V(.79, 0, .62 * z) * .55; q = V(0, .5, 0) + e * V(14, 13.4, 14.8); d = V(-.6, -dn, .8 * z); C('head', 'head', q - e * 2, q + d / np.linalg.norm(d) * ln * 1.15, w, .3, 1.4, tag='tuft')
    C('jaw', 'jaw', (1, -2.6, 0), (15, -1.5, 0), 3.4, 2.9, 2, tag='jaw')
    B('gape', 'mouth', (8.5, 0, 0), (9, 5.4, 4.2), 0, tag='mouth')
    for z in (-1, 1): C('fangu', 'teeth', (18, -4.4, 3.6 * z), (17.4, -10.4, 3.6 * z), 1.8, .3, 0, tag='tooth'); C('fangd', 'teeth', (14.4, 0, 2.2 * z), (14, 5.4, 2.2 * z), 1.4, .3, 0, tag='tooth')
    B('tongue', 'mouth', (8, .8, 0), (6.6, 1.5, 2.8), 0, tag='tongue')
    for k, z in (('earn', 1), ('earf', -1)): C(k, 'head', (0, -3, 0), (-2.2, 11, 3 * z), 9, 1.5, 2.2, flat=(1, .5), up=(0, 0, 1), tag='ear')
    # 꼬리
    r = [4, 5.6, 6.4, 5.2, .6]
    for i in range(4): C(f'tail{i}', 'tail', (0, 0, 0), (-D['taillen'] - (2 if i == 3 else 0), 0, 0), r[i], r[i + 1], 3)
    # 다리
    for k in LEGS:
        if k[0] == 'f': C(k + '1', k, (0, 0, 0), (D['fore']['l1'], 0, 0), 7.6, 5.9, 3); C(k + '2', k, (0, 0, 0), (D['fore']['l2'], 0, 0), 5.9, 4.7, 3)
        else: H = D['hind']; B(k + '1', k, (4, 0, 0), (11, 9.6, 6.5), 4); C(k + '1', k, (2, 0, 0), (H['l1'], 0, 0), 8.4, 6, 3); C(k + '2', k, (0, 0, 0), (H['l2'], 0, 0), 6, 4.3, 3); C(k + '3', k, (0, 0, 0), (H['met'], 0, 0), 4.3, 4.2, 3)
        B(k + 'p', k, (-.6, 3.3, 0), (6.8, 3.5, 5.3), 2.5, tag='paw')
    return m
M = build(); TAG = np.array(M.tag); D0, P0 = D, list(M.prims); FIT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'wolf_fit.json')
if os.path.exists(FIT) and not os.environ.get('NOFIT'):      # fit.py가 원화에 맞춰 둔 치수
    f = json.load(open(FIT)); D = f['D']; M.prims = [(p[0], p[1], p[2], p[3], np.array(c), p[5], a) for p, (c, a) in zip(M.prims, f['prims'])]
def extra(m, D, P):
    m['fangu'] = m['head']; m['fangd'] = m['tongue'] = m['jaw']; m['gape'] = m['head'] @ mat(rot(0, -P.get('jaw', 0) / 2, 0), V(*D['jaw']))
    if P.get('jaw', 0) < 8:
        for k in ('fangu', 'fangd', 'gape', 'tongue'): m[k] = mat(np.eye(3), V(0, -9999, 0))     # 다문 입: 이빨·입속은 없음
    return m
ORG = (60, 79); D.update(anchor=ORG[0] - 56, sole=80 - ORG[1]); CAM = camera()      # 원화에서 원점이 찍히는 칸
rest = extra(pose(D, {}), D, {}); INV = {k: np.linalg.inv(m) for k, m in rest.items()}
def at_rest(bone, u, v, z=0):
    """원화 자리(u, v) → 그 뼈 좌표에서 옆 치우침이 z인 점"""
    p = CAM[0] * (u - ORG[0]) + CAM[1] * (ORG[1] - v); a, b = (INV[bone] @ np.r_[p, 1])[:3], (INV[bone] @ np.r_[p + CAM[2], 1])[:3]; return a + (b - a) * (z - a[2]) / (b[2] - a[2])
# ---- 원화 윤곽 그대로인 머리 · 귀 · 발
base, keep_head = M, [i for i, p in enumerate(M.prims) if M.groups[p[2]] == 'head' and M.tag[i] != 'ear']; shp = PT.S
HD = relief.depths(base, rest, lambda i: i in keep_head, shp, ORG, 28, 10); C0 = at_rest('head', 91.2, 33); D['jaw'] = tuple(C0)
F = Model(); F.bones, F.groups = list(base.bones), list(base.groups)
for i, p in enumerate(base.prims):
    g = base.groups[p[2]]
    if g in ('head', 'jaw', 'mouth', 'teeth') or base.tag[i] == 'paw': continue
    F.prims.append(p); F.tag.append(base.tag[i])
for b in ('headc', 'heado'): rest[b] = rest['head']; INV[b] = INV['head']
rest['jaw'] = rest['head'] @ mat(np.eye(3), C0); rest['tongue'] = rest['fangd'] = rest['jaw']; INV['jaw'] = np.linalg.inv(rest['jaw'])
relief.relief(F, 'headc', 'head', PT.HEADM, HD, rest, CAM, ORG, 'head'); relief.relief(F, 'heado', 'head', PT.OPENM, HD, rest, CAM, ORG, 'open')
G = relief.G
for k, (u, v), dz in (('earn', (79, 13), 4), ('earf', (98.5, 11), 4)):
    f0 = HD[0][int((v + PAD) * G), int((u + PAD) * G)] - dz; relief.relief(F, k, 'head', PT.EARM[k], (np.full_like(HD[0], f0 + 2.2), np.full_like(HD[0], f0 - 2.2)), rest, CAM, ORG, 'ear', k=.6)
for k in LEGS:
    gi = base.groups.index(k); fb = relief.depths(base, rest, lambda i: base.prims[i][2] == gi, shp, ORG, 28, 10); m = PT.MASK[k].copy(); m[:PAD + (71 if k in ('fn', 'hn') else 69)] = False; relief.relief(F, k + 'p', k, m, fb, rest, CAM, ORG, 'paw', k=1.5)
# 입속 · 아래턱 · 이빨(벌렸을 때만)
loc = lambda u, v, z=0: at_rest('jaw', u, v, z); tip, lip = loc(103.6, 37.4), loc(103, 36)
F.cone('jaw', 'jaw', (1, -1.4, 0), tip + V(-1.5, .4, 0), 3, 2.7, 1.5, tag='jaw'); F.ball('jaw', 'jaw', tip + V(-2, .6, 0), (3.4, 2.6, 4.2), 1.5, tag='jaw')
F.ball('gape', 'mouth', (lip[0] * .52, 0, 0), (lip[0] * .56, 5.6, 4.4), 0, tag='mouth'); F.ball('tongue', 'mouth', (lip[0] * .55, 1.6, 0), (lip[0] * .42, 1.7, 3), 0, tag='tongue')
for z in (-1, 1): F.cone('fangu', 'teeth', lip + V(-.8, .6, 3 * z), lip + V(-1.6, -4.6, 2.9 * z), 1.35, .3, 0, tag='tooth'); F.cone('fangd', 'teeth', tip + V(-2.2, 1.6, 2.4 * z), tip + V(-2.8, 5.6, 2.3 * z), 1.2, .3, 0, tag='tooth')
FT = np.array(F.tag); GI = {g: i for i, g in enumerate(F.groups)}; BR = np.stack([rest[b][:3] if b in rest else np.eye(4)[:3] for b in F.bones])
HID = mat(np.eye(3), V(0, -9999, 0))
def headmove(a):
    """머리가 선 자세에서 얼마나 돌고(회전 벡터 °) 옮겨졌나(화면 칸)"""
    from scipy.spatial.transform import Rotation as Ro
    r0 = rest['head']; c = V(3, 0, 0, 1); return Ro.from_matrix(a[:3, :3] @ r0[:3, :3].T).as_rotvec(degrees=True), CAM @ ((a @ c)[:3] - (r0 @ c)[:3])
def snap(a, lock=None):
    """머리는 온 칸 단위로 옮기고, 조금 도는 것은 안 돌린 것으로(얼굴이 장마다 자글거리지 않게). lock = 앞 장을 보고 정한 값(steady)"""
    from scipy.spatial.transform import Rotation as Ro
    r0 = rest['head']; c = V(3, 0, 0, 1); rv, d = headmove(a); e = d.copy()
    if lock: rv, e[:2] = np.array(lock[0]), lock[1]
    else: rv = rv * (np.linalg.norm(rv) > 2.6); e[:2] = np.round(d[:2])
    o = np.eye(4); o[:3, :3] = Ro.from_rotvec(rv, degrees=True).as_matrix() @ r0[:3, :3]; o[:3, 3] = (r0 @ c)[:3] + CAM.T @ e - o[:3, :3] @ c[:3]; return o
def steady(Ps, loop):
    """장을 차례로 보며 머리 자리를 정함: 한 칸 가까이 움직이기 전에는 앞 장 자리에 둠(왔다 갔다 떨지 않게)"""
    rv = d = None; out = [dict(p) for p in Ps]
    for turn in range(2 if loop else 1):
        for p in out:
            r, t = headmove(pose(D, {**p, 'jaw': 0})['head']); t = t[:2]
            if rv is None or np.linalg.norm(r - rv) > 3.4: rv = r * (np.linalg.norm(r) > 3.4)
            d = np.round(t) if d is None else np.where(np.abs(t - d) > .82, np.round(t), d); p['lock'] = (rv.tolist(), d.tolist())
    return out
def bones(P):
    """자세 → 뼈 행렬(다문 입/벌린 입 머리 가운데 하나만)"""
    j = P.get('jaw', 0) * .72; m = pose(D, {**P, 'jaw': j}); o = j > 17; m['headc'], m['heado'] = (HID, m['head']) if o else (m['head'], HID)
    m['fangu'] = m['head'] @ mat(np.eye(3), C0) if o else HID; m['gape'] = m['head'] @ mat(rot(0, -j / 2, 0), C0 + V(1, 2, 0) * max(0, 1 - j / 34)) if o else HID; m['tongue'] = m['fangd'] = m['jaw'] if o else HID
    if not o: m['jaw'] = HID
    for k in ('headc', 'heado'):      # 머리는 온 칸 단위로 옮기고 3도씩 돌림(얼굴이 장마다 자글거리지 않게)
        if m[k] is not HID: m[k] = snap(m[k], P.get('lock'))
    return m
def paint(r, P, m):
    """선 자세의 원화 자리를 찾아 그 색을 칠함 + 표정"""
    n = len(r['hit']); g = r['g']; tag = FT[r['prim']]; col = np.zeros(n, int); line = np.zeros(n, bool); R = np.zeros((n, 3))
    for i, b in enumerate(F.bones):
        w = r['wt'][:, i]; k = w > 0
        if k.any(): q = np.c_[r['loc'][k], np.ones(k.sum())] @ np.linalg.inv(m[b])[:3].T; R[k] += w[k, None] * (np.c_[q, np.ones(len(q))] @ BR[i].T)
    u, v = R @ CAM[0] + ORG[0], ORG[1] - R @ CAM[1]; o = P.get('jaw', 0) * .72 > 17
    for k in ('body', 'tail', *LEGS): c = g == GI[k]; col[c] = art.sample(PT.BIG[k], u[c], v[c])
    def swing(leg, body):      # 허벅지·위팔이 선 자세보다 앞(+)·뒤(-)로 돈 각도(몸 기준)
        d = [x[body][:3, :3].T @ x[leg][:3, 0] for x in (m, rest)]; t = [np.degrees(np.arctan2(q[1], q[0])) for q in d]; return (t[0] - t[1] + 180) % 360 - 180
    fold = swing('hn1', 'pelvis') > 14; hide = [('hn', 'hn1', fold), ('fn', 'fn1', swing('fn1', 'chest') < -26)]      # 다리를 접으면 허벅지·위팔 앞쪽 밝은 줄은 가려짐
    for k, bn, on in hide:
        if on: c = (g == GI[k]) & (v < 62) & ((v < 54) | (r['wt'][:, F.b(bn)] > .5)) & (col > 10); col[c] = 10
    for k in LEGS:
        c = (g == GI[k]) & (tag == 'paw') & (col <= 3); line |= c; c = (g == GI[k]) & (tag != 'paw') & (v > 71) & (col < 12); col[c] = 15 if k[1] == 'n' else 12      # 발가락 줄은 발에만
    h = (g == GI['head']) & (tag != 'ear')      # 선 자세에서 안 보이던 먼 쪽 볼은 보이는 쪽을 뒤집어 칠함
    q = np.c_[r['loc'][h], np.ones(h.sum())] @ np.linalg.inv(m['head'])[:3].T; y, x = [np.clip(((a + PAD) * G).astype(int), 0, n_ - 1) for a, n_ in ((v[h], HD[0].shape[0]), (u[h], HD[0].shape[1]))]; far = (R[h] @ CAM[2] < relief.KEEP[0][1][y, x] - 2.5) & (q[:, 2] < 0)
    q[far, 2] *= -1; w = np.c_[q[far], np.ones(far.sum())] @ rest['head'][:3].T; i = np.flatnonzero(h)[far]; farm = np.zeros(n, bool); farm[i] = True; u[i] = w @ CAM[0] + ORG[0]; v[i] = ORG[1] - w @ CAM[1]; jj = P.get('jaw', 0) * .72; snarl = 5 < jj <= 17; col[h] = art.sample(PT.BIG['open' if o or snarl else 'head'], u[h], v[h])
    if snarl:      # 이빨을 드러내고 으르렁(턱은 다문 채)
        d = v - (32.2 + (u - 92) * .32); t = h & (u > 92.4) & (u < 104.6) & ~farm; tall = 2.9 - .12 * np.abs(u - 99); inn = t & (d > 0) & (d < tall); col[inn] = 15; rim = t & (((d > -.95) & (d <= 0)) | ((d >= tall) & (d < tall + .95))); sep = inn & (np.abs((u - 93.6) % 2.6 - 1.3) > .85); cor = h & ~farm & (np.abs(u - 92.1) < .7) & (d > -.9) & (d < 3.2)
        col[rim | sep | cor] = 1; line |= inn | rim | cor; line &= ~(h & (v > 30) & (u > 92) & (u < 104) & ~(inn | rim | cor))
    for k in ('earn', 'earf'): c = (g == GI['head']) & (tag == 'ear') & (r['wt'][:, F.b(k)] > .5); col[c] = art.sample(PT.BIG[k], u[c], v[c])
    line |= h & (col <= 1) & (v > 27.5)
    eye, mad = P.get('eye', 0), P.get('mad', 0)
    if eye > .6 and jj <= 5:      # 정신을 잃으면 웃는 입 대신 축 처진 입
        c = h & (v > 30.5) & (v < 37.4) & (u > 91) & (u < 104.4); col[c & (col <= 1)] = 15; ln = h & (u > 94) & (u < 104.4) & (np.abs(v - (35.4 + .06 * np.clip(98 - u, 0, 9) ** 2)) < .55); line &= ~c; col[ln] = 1; line |= ln
    if eye <= .2 and mad <= .05: w = h & (np.abs(u - 91.5) < .85) & (np.abs(v - 21.5) < .85); col[w] = 15; line |= w      # 눈 반짝임
    if eye > .6:
        for cu, cv, a, b, tilt in ((90.3, 22.5, 4.4, 4, .06), (102.6, 22.4, 2.2, 3.4, -.1)):
            e = h & (((u - cu) / a) ** 2 + ((v - cv) / b) ** 2 < 1); col[e] = 12; ln = h & (np.abs(u - cu) < a - .4) & (np.abs(v - (cv + .7 - .05 * (u - cu) ** 2 + tilt * (u - cu))) < .62); line &= ~e; col[ln] = 1; line |= ln
    elif eye > .2 or mad > .05:
        e = max(mad, 0)
        for lo, hi, top, y0, sl, side in ((84.6, 96, 15.5, 19.2 + eye * 3.5, .34, 1), (99.6, 105, 16, 19.4 + eye * 3, -.5, -1)):
            vl = y0 + e * (1.1 + sl * (u - (86.5 if side > 0 else 104))); c = h & (u > lo) & (u < hi); lid = c & (v < vl) & (v > top + (1.5 if side > 0 else 0)); col[lid] = 9; line &= ~lid
            br = c & (v < vl - .7) & (v > vl - 2.6) & (e > .5); col[br] = 4; ln = c & (np.abs(v - vl) < .5 + .35 * e); col[ln] = 1; line |= ln
        gl = h & (np.abs(u - 91.4) < .6) & (np.abs(v - 23.1) < .6) & (e > .3); col[gl] = 15; line |= gl
    j = g == GI['jaw']
    if o:      # 입꼬리를 볼 쪽으로 넓힘
        du, dv = 92.6 - u, v - 33.6; wed = h & (du > -1) & (du < jj * .11) & (dv > -.8 - .1 * du) & (dv < (jj * .11 - du) * 1.0); col[wed] = 0; line |= wed
    if o:
        q = r['per']('jaw'); col[j] = np.where(q[j, 1] < tip[1] - 1.3, 12, 15); mo = tag == 'mouth'; col[mo] = 0; top = q[:, 1] > 1.2; lip = j & top & (q[:, 0] > 2); col[lip & (q[:, 1] > 1.9)] = 1
        col[tag == 'tongue'] = 5; t = tag == 'tooth'; col[t] = 15; line |= t
    for a, b in (('fn', 50), ('hn', 62)): c = (g == GI[a]) & (v < b) & ((a == 'fn') | (not fold) | ((u < 41) & (v < 52))); r['grp'][r['hit'][c]] = GI['body']      # 어깨·허벅지 위쪽은 몸과 한 덩어리(줄을 긋지 않음)
    return col, line
KEEP = [('head', 'jaw'), ('jaw', 'mouth'), ('head', 'mouth'), ('teeth', 'mouth'), ('teeth', 'jaw'), ('teeth', 'head')]
CAST = [('tail', 'body', (1, 1, 6)), ('ff', 'fn', (1, 1, 6)), ('ff', 'body', (1, 6)), ('hf', 'hn', (1, 1, 6)), ('hf', 'body', (1, 6))]
LOW = [('hn', 'body'), ('head', 'body'), ('jaw', 'body'), ('tail', 'body'), ('fn', 'body')]
def tidy(o, keep):
    """둘레에 같은 색이 하나도 없는 칸(티끌)을 둘레 색으로"""
    nb = np.stack([np.roll(o, d, (0, 1)) for d in ((0, 1), (0, -1), (1, 0), (-1, 0), (1, 1), (1, -1), (-1, 1), (-1, -1))]); lone = (o >= 0) & ~keep & ~(nb == o).any(0); y, x = np.nonzero(lone)
    for a, b in zip(y, x):
        q = nb[:, a, b]; q = q[q > 1]
        if len(q): o[a, b] = np.bincount(q).argmax()
    return o
def draw(P, W=176, H=176, ox=70, oy=None, ss=4):
    oy = H - 5 if oy is None else oy; m = bones(P); r = raw(F, m, W, H, ox, oy, ss=ss, zoom=1 + P.get('zoom', 0)); col, line = paint(r, P, m)
    out, ins, edge, big, mid, gc, line_px, dep, weak = down(r, col, line, W, H, keep=[(GI[a], GI[b]) for a, b in KEEP], low=[(GI[a], GI[b]) for a, b in LOW], pale=(12, 13, 14, 15))
    soft = weak & np.isin(gc, [GI['body'], GI['fn'], GI['hn']]) & ~big; mid &= ~soft      # 회색끼리 살짝 겹친 곳은 검은 줄 대신 옅은 그늘
    ll, k = label(soft, np.ones((3, 3))); soft &= np.bincount(ll.ravel(), minlength=k + 1)[ll] >= 18
    ll, k = label(big | mid, np.ones((3, 3))); few = np.bincount(ll.ravel(), minlength=k + 1)[ll] < 8; mid &= ~few; big &= ~few     # 토막 난 겹침 선은 지움
    out = tidy(out, line_px); light = np.isin(out, [15, 14, 13, 12]); hb = np.isin(gc, [GI['head'], GI['body'], GI['jaw']]); pale = mid & light & ~hb; ll, k = label(pale, np.ones((3, 3))); mid &= ~(pale & (np.bincount(ll.ravel(), minlength=k + 1)[ll] < 9))     # 밝은 털 위 짧은 긁힌 줄은 지움
    out = np.where(big, 1, np.where(mid, np.where(light, np.where(hb, 12, 7), 1), np.where(soft & (out > 7), 8, out)))
    for far, near, cs in CAST:      # 앞쪽 몸이 뒤쪽에 드리우는 먹선 그늘(원화의 두꺼운 그늘 자리)
        f, n = gc == GI[far], (gc == GI[near]) & ins
        if f.any() and n.any():
            ds, ix = edt(~n, return_indices=True); nearer = dep[ix[0], ix[1]] > dep + 1.5
            for i, c in enumerate(cs): out[f & nearer & (ds > i + .5) & (ds <= i + 1.5)] = c
    out[edge] = 1
    lab, n = label(out >= 0, np.ones((3, 3))); out[lab != 1 + np.argmax(np.bincount(lab.ravel())[1:])] = -1     # 떨어진 점은 지움
    im = np.zeros((H, W, 4), np.uint8); k = out >= 0; im[k, :3] = RGB[out[k]]; im[k, 3] = 255; return im
