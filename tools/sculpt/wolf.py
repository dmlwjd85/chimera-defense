"""성체 늑대 — 몸 치수 · 덩어리 · 칠. 기준 그림 art-src/pixellab/wolf_adult.png(비율·색 자리를 맞춤)"""
import numpy as np
from sculpt import Model, V, raw, down, rot, mat
from scipy.ndimage import label
from quad import pose, LEGS
PAL = ['#0c0405', '#291a1f', '#423535', '#4f4343', '#5b4c46', '#615450', '#685c59', '#7e6f69', '#8d7c74', '#93837d', '#a19387', '#ae9e91', '#b8a99a', '#d0bdb5', '#e5d8c3', '#f0e3d2']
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
M = build(); TAG = np.array(M.tag)
L = V(-.2, .72, .66); L /= np.linalg.norm(L)
GRAY, HEAD, CREAM, DARK, FARG, FARC = [10, 8, 6], [9, 7, 5], [15, 13, 12], [5, 4, 2], [8, 6, 3], [12, 8, 6]
def paint(r, P):
    n = len(r['hit']); col = np.zeros(n, int); line = np.zeros(n, bool); G = {g: i for i, g in enumerate(M.groups)}; g = r['g']; tag = TAG[r['prim']]
    lit = r['n'] @ L; soft = {id(GRAY): .2, id(HEAD): .1, id(FARC): .1}
    def put(m, ramp): t = soft.get(id(ramp), -.12); col[m] = np.array(ramp)[np.where(lit[m] > t, 0, np.where(lit[m] > t - .42, 1, 2))]
    tri = lambda x, p: np.abs((x / p) % 1 - .5) * 2     # 톱니(털 끝)
    # 몸통: 골반·허리·가슴 좌표를 이어 붙인 '선 자세 자리'
    rest = {**pose(D, {}), 'fangu': np.eye(4), 'fangd': np.eye(4), 'gape': np.eye(4), 'tongue': np.eye(4)}; b = g == G['body']; R = np.zeros((n, 3)); 
    for i, name in enumerate(M.bones):
        w = r['wt'][:, i:i + 1]
        if (w[b] > 0).any(): q = r['per'](name); R += w * (np.c_[q, np.ones(n)] @ rest[name][:3].T)
    X, Y, Z = R.T; saw = tri(X + Z * .3, 6.5) * 2 + tri(X + 3, 17) * 3
    put(b, GRAY); back = b & (Y - .32 * np.abs(Z) > 43.5 + saw + np.clip((X - 18) * .5, 0, 9)); put(back, DARK)
    for x0, y1 in ((9, 33), (17.5, 29)): c = b & (Z > 0) & (np.abs(X - x0 - (Y - 40) * .42) < 1.15 + (Y - y1) * .05) & (Y > y1); put(c, DARK)          # 어깨 줄무늬
    belly = b & (Y < 28.5 + tri(X, 6) * 1.6) & (X < 13); put(belly, CREAM)
    bib = b & (X > 21 + tri(Y, 5.5) * 2.6 + np.clip((Y - 40) * .9, 0, 30) + np.clip((26 - Y) * .4, 0, 9)); put(bib, CREAM)
    arc = b & (Z > 5) & (np.abs(np.hypot((X + 17) * .95, Y - 29) - 13) < .5) & (X > -14) & (X < -6) & (Y > 33); col[arc] = 8     # 허벅지 윗선
    # 머리
    h = (g == G['head']) | (g == G['jaw']); q = r['per']('head'); x, y, z = q.T; az = np.abs(z)
    put(h, HEAD); face = h & (y < .4 + (x - 8) * .22 + tri(x + z * .2, 4.5) * 1.5 * (x < 4)) & (x > -9.5 + tri(y, 4) * 2); put(face, CREAM)
    put(h & (x > 9) & (y < 4) & (az > 2.4), CREAM); put(h & (tag == 'snout') & (y > 2.2) & (az < 3.4), HEAD)
    put(h & (az < 1.5 + np.clip(y - 5, 0, 5) * .18) & (y > 3.5) & (x > 0), DARK); put(h & (x < -4) & (y > 3), DARK)
    put(h & (tag == 'tuft') & (x < -8.5), DARK)
    for k in ('earn', 'earf'):
        e = h & (tag == 'ear') & (r['wt'][:, M.b(k)] > .5); ez = 1 if k == 'earn' else -1; q2 = r['per'](k); u = q2[:, 2] - (q2[:, 1] + 3) * .2 * ez; hh = (q2[:, 1] + 3) / 18; wn = r['wn'] @ np.linalg.inv(r['mats'][k])[:3, :3].T
        put(e, DARK); put(e & (hh < .2), HEAD); inn = e & (wn[:, 0] > .25) & (np.abs(u) < 4.6 * (1 - hh) - .1) & (hh > .12); col[inn] = 14; col[inn & (u * ez < -.6)] = 11; 
    nose = tag == 'nose'; col[nose] = np.where(lit[nose] > .62, 3, 1)
    # 눈: 머리 겉면 좌표에서 그림
    lid, mad = P.get('eye', 0), P.get('mad', 0)
    for s in (1, -1):
        a = np.radians(37 * s); fwd = V(np.cos(a), 0, np.sin(a)); lat = V(-np.sin(a), 0, np.cos(a)) * s; u = q @ lat; v = y - 4; f = h & (q @ fwd > 6) & (tag != 'ear') & (tag != 'nose')
        ring = f & ((u / 5.4) ** 2 + ((v + .1) / 5.4) ** 2 < 1); col[ring] = 14; ball = (u / 3.9) ** 2 + (v / 4) ** 2 < 1; e = f & ball
        top = 4.6 - lid * 6.4 - mad * (2.4 - u * .62); op = e & (v < top); col[op] = 1; low = op & (((u / 2.7) ** 2 + ((v + 1.3) / 2.4) ** 2) < 1) & (v < -.9); col[low] = 3
        hv = 1.7 - 1.9 * mad; w = f & (np.abs(u + 1.1 - 1.4 * mad) < 1.05 - .3 * mad) & (np.abs(v - hv) < 1.05 - .3 * mad) & (lid < .4); col[w] = 15; line |= w
        shut = f & ((u / 5.2) ** 2 + ((v + .2) / 5.4) ** 2 < 1) & (v >= top)
        if lid > .05 or mad > .05: put(shut, HEAD); ed = f & (np.abs(u) < 4.3) & (np.abs(v - np.maximum(top, -1.8)) < .62); col[ed] = 1; line |= ed
    # 입
    jaw = P.get('jaw', 0); mo = tag == 'mouth'; col[mo] = 0
    if jaw > 14:      # 벌린 입: 턱 축에서 부채꼴 안쪽은 볼 위라도 입속, 위쪽 가장자리에 이빨
        dn = -(y + 3.6); ra = np.hypot(x - 3.5, dn); th = np.degrees(np.arctan2(dn, x - 3.5)); wed = (h & (g != G['jaw']) & (z > 0)) & (th > 2) & (th < jaw - 6) & (ra > 2.5) & (x > 3.5); col[wed] = 0
        ln = np.where(np.abs(ra - 11.8) < 2, 6 * (1 - np.abs(ra - 11.8) / 2), 1.3 * (1 - tri(ra, 2.7))); te = (wed | mo) & (ra > 5) & (ra < 15) & (dn > .7) & (dn < .7 + ln) & (z > 0) & (jaw > 20); tg = (wed | mo) & (th > jaw * .62) & (ra > 4) & (ra < 14 - .1 * jaw) & (jaw > 24); col[tg] = 7; col[te] = 15; line |= te
    if jaw < 26: cu = .3 * max(0, 1 - jaw / 10) * (1 - lid) - .08 * (lid > .5); sm = h & (g != G['jaw']) & (x > 8.5) & (x < 20) & (np.abs(y + 4.2 - np.clip(13.5 - x, 0, 9) ** 1.5 * cu) < .5) & (az > .6); col[sm] = 1; line |= sm
    # 꼬리
    tl = g == G['tail']; put(tl, HEAD); ti = np.zeros(n); un = np.zeros(n)
    for i in range(4): w = r['wt'][:, M.b(f'tail{i}')]; p = r['per'](f'tail{i}'); ti += w * (i - p[:, 0] / D['taillen']); un += w * p[:, 1]
    put(tl & (un < -1.6 + tri(ti, .5) * 1.6) & (ti > .7), [12, 8, 7]); put(tl & (ti > 3.35 + tri(un, 3) * .3), DARK)
    # 다리
    for k in LEGS:
        m = g == G[k]; far = k[1] == 'f'; GR, CR = (FARG, FARC) if far else (GRAY, CREAM); w1, w2, w3, wp = [r['wt'][:, M.b(k + c)] if k + c in M.bones else np.zeros(n) for c in '123p']
        p1 = r['per'](k + '1'); p2 = r['per'](k + '2'); put(m, CR); front = p2[:, 1] if k[0] == 'f' else -p2[:, 1]
        if k[0] == 'f': up = (w1 > .5) | ((w2 > .5) & (p2[:, 0] < 5.5 - np.abs(p2[:, 1] + 1) * 1.5)); put(m & up & (p1[:, 1] < 4.6), GR)
        else: up = (w1 > .5) | ((w2 > .5) & (p2[:, 0] < 3)); put(m & up & (p1[:, 1] < 6.2 - p1[:, 0] * .2), GR)
        if far: put(m & (w1 > .5), [6, 3, 3])
        q3 = r['per'](k + 'p'); toe = m & (wp > .5) & (q3[:, 0] > .8) & (q3[:, 1] < 5) & ((np.abs(q3[:, 2] - 3.1) < .5) | (np.abs(q3[:, 2] - .1) < .5)); col[toe] = 1 if not far else 3; line |= toe
    return col, line
KEEP = [('head', 'teeth'), ('head', 'jaw'), ('jaw', 'mouth'), ('head', 'mouth'), ('teeth', 'mouth'), ('teeth', 'jaw'), ('teeth', 'head')]
LOW = [('head', 'body'), ('jaw', 'body'), ('tail', 'body'), ('fn', 'body')]
def draw(P, W=176, H=176, ox=70, oy=None, ss=4):
    oy = H - 5 if oy is None else oy; mats = pose(D, P); mats['fangu'] = mats['head']; mats['fangd'] = mats['tongue'] = mats['jaw']; mats['gape'] = mats['head'] @ mat(rot(0, -P.get('jaw', 0) / 2, 0), V(*D['jaw'])); 
    if P.get('jaw', 0) < 8:
        for k in ('fangu', 'fangd', 'gape', 'tongue'): mats[k] = mat(np.eye(3), V(0, -9999, 0))     # 다문 입: 이빨·입속은 없음
    r = raw(M, mats, W, H, ox, oy, ss=ss); r['mats'] = mats; col, line = paint(r, P); gi = {g: i for i, g in enumerate(M.groups)}
    out, ins, edge, big, mid, gc = down(r, col, line, W, H, keep=[(gi[a], gi[b]) for a, b in KEEP], low=[(gi[a], gi[b]) for a, b in LOW])
    ll, k = label(big | mid, np.ones((3, 3))); few = np.bincount(ll.ravel(), minlength=k + 1)[ll] < 4; mid &= ~few; big &= ~few     # 토막 난 겹침 선은 지움
    out = np.where(big, 1, np.where(mid, np.where(np.isin(out, [15, 14, 13, 12]), 7, 2), out)); out[edge] = 1
    lab, n = label(out >= 0, np.ones((3, 3))); out[lab != 1 + np.argmax(np.bincount(lab.ravel())[1:])] = -1     # 떨어진 점은 지움
    im = np.zeros((H, W, 4), np.uint8); m = out >= 0; im[m, :3] = RGB[out[m]]; im[m, 3] = 255; return im
