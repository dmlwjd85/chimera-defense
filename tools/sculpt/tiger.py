"""성체 호랑이 — 몸 치수 · 덩어리 · 표정 · 칠 다듬기. 기준 그림 art-src/pixellab/tiger_adult.png. 그리는 틀은 beast.py"""
import numpy as np
import tiger_parts as PT
from beast import Beast, HID, B3, near4, small, tidy
from sculpt import Model, V
from scipy.ndimage import binary_dilation, binary_erosion
from quad import LEGS
SWAP = {'#4b180c': '#6a1a22', '#b36245': '#d4605c'}
class Tiger(Beast):
    NAME = 'tiger'; PT = PT; ORG = (57, 77); HALF = 55; FOOT = 78; JAW0 = 35; PAWCUT = (68, 67); EARS = (('earn', (80, 8), 4), ('earf', (102, 7), 4)); EARTHICK = 2.6; FRONT = 9; HOLD = .45
    KEEP = [('head', 'jaw')]; CAST = [('ff', 'fn', (1, 1)), ('ff', 'body', (1,)), ('hf', 'hn', (1, 1)), ('hf', 'body', (1,)), ('tail', 'body', (1,))]
    LOW = [('head', 'body'), ('jaw', 'body'), ('tail', 'body')]
    def dims(s):
        return dict(anchor=2, sole=1, hip=(-20, 36), loin=(20, 2, 0), chest=(18, 2, 0), neck=(8, 8, 0), head=(9, 11, 0), headyaw=22, jaw=(3.5, -3.6, 0), ear=(-3, 10.5, 10.5),
                    tail=(-16, 3, 0), tailrest=(78, -12, -26, -52), taillen=11, tailr=(4, 4, 4.5, 5), pawsize=(8.4, 4.2, -.6, 4),
                    fore=dict(top=(2, -8, 11), foot=(22.7, 6.5), stag=10, heel=(3.6, 5.6), l1=13, l2=14), hind=dict(top=(-2, -4, 9), foot=(-23, 8), stag=10.7, heel=(4, 4.4), l1=14, l2=13, met=9, hock=14))
    def build(s, D):
        m = Model(); B, C = m.ball, m.cone
        B('pelvis', 'body', (-1, 0, 0), (15, 17, 14), 6); B('loin', 'body', (0, 0, 0), (18, 16.5, 14), 8); B('chest', 'body', (1, 0, 0), (16, 18, 15.5), 8); B('chest', 'body', (9, 0, 0), (12, 14, 12), 6)
        C('neck', 'body', (-6, -5, 0), (5, 7, 0), 15, 13, 7, flat=(1, .9)); B('neck', 'body', (-5, 6, 0), (11, 10, 9), 6)
        B('head', 'head', (0, 1, 0), (16, 15.5, 17), 4); B('head', 'head', (1, -6, 8), (10, 9, 9), 4); B('head', 'head', (1, -6, -8), (10, 9, 9), 4); C('head', 'head', (8, -5, 0), (16.5, -5, 0), 8.4, 6.4, 4, tag='snout')
        for k, z in (('earn', 1), ('earf', -1)): C(k, 'head', (0, -3, 0), (-1, 5, 1.5 * z), 6, 4.4, 2.2, flat=(1, .5), up=(0, 0, 1), tag='ear')
        r = [3, 3.8, 4.2, 4.6, 4.8]
        for i in range(4): C(f'tail{i}', 'tail', (0, 0, 0), (-D['taillen'], 0, 0), r[i], r[i + 1], 3)
        for k in LEGS:
            if k[0] == 'f': C(k + '1', k, (0, 0, 0), (D['fore']['l1'], 0, 0), 9, 7.4, 3); C(k + '2', k, (0, 0, 0), (D['fore']['l2'], 0, 0), 7.4, 6.4, 3)
            else: H = D['hind']; B(k + '1', k, (4, 0, 0), (13, 11.5, 7.5), 4); C(k + '1', k, (2, 0, 0), (H['l1'], 0, 0), 10, 7.4, 3); C(k + '2', k, (0, 0, 0), (H['l2'], 0, 0), 7.4, 6, 3); C(k + '3', k, (0, 0, 0), (H['met'], 0, 0), 6, 5.8, 3)
            B(k + 'p', k, (-.6, 4, 0), (8.4, 4.2, 6.6), 2.5, tag='paw')
        return m
    def more_shapes(s, F):
        """발톱: 세울 때(claw)만 보임"""
        for k in ('fn', 'ff'):
            for z in (-4, 0, 4): F.cone(k + 'c', k, (6.4, 3, z), (9.9, 1.7, z * 1.1), 1.3, .5, 0, tag='claw')
            s.rest[k + 'c'] = s.rest[k + 'p']
    def bones(s, P):
        m = super().bones(P); s.clawed = P.get('claw', 0) > .5
        for k in ('fn', 'ff'): m[k + 'c'] = m[k + 'p'] if P.get('claw', 0) > .5 else HID
        return m
    def armup(s, m):
        """발톱을 세우고 몸을 일으켰을 때: 앞에 든 팔 둘레에 줄을 그어 몸과 갈라 보이게"""
        x = m['chest'][:3, 0]; r = s.rest['chest'][:3, 0]; return s.clawed and np.degrees(np.arctan2(x[1], np.hypot(x[0], x[2])) - np.arctan2(r[1], np.hypot(r[0], r[2]))) > 16
    def lows(s, m): return s.LOW + ([('fn', 'body')] if s.armup(m) else [])
    def paint_legs(s, e):
        g, col, v, tag, GI = e['g'], e['col'], e['v'], e['tag'], s.GI
        if abs(s.swing(e['m'], 'hn1', 'pelvis')) > 12: c = (g == GI['hn']) & (e['u'] > 32) & (v > 56) & (v < 69) & (col <= 4); col[c] = np.where((v[c] + .5 * e['u'][c]) % 6 < 1.7, 2, 9)      # 무릎 안쪽 큰 그늘은 접으면 까만 덩어리로 보이므로 가는 줄무늬로
        c = tag == 'claw'; col[c] = 15; e['line'] |= c
        for k in LEGS: c = (g == GI[k]) & (tag == 'paw') & (col <= 3) & (v > 71); e['line'] |= c; c = (g == GI[k]) & (tag != 'paw') & (tag != 'claw') & (v > 71.5); col[c] = 9 if k[1] == 'n' else 7      # 흰 발끝과 발가락 줄은 발에만
    def paint_face(s, e):
        h, u, v, col, line, farm, fc, P, g, r = (e[k] for k in ('h', 'u', 'v', 'col', 'line', 'farm', 'fc', 'P', 'g', 'r')); GI = s.GI
        up = s.armup(e['m'])
        for a, b in (('fn', 43 if up else 55), ('hn', 60)): c = (g == GI[a]) & (v < b); r['grp'][r['hit'][c]] = GI['body']      # 어깨·허벅지 위쪽은 몸과 한 덩어리(줄을 긋지 않음)
        eye, mad = P.get('eye', 0), P.get('mad', 0)
        if fc == 'headc': line |= h & (u > 91) & (v > 26) & (col <= 2)
        else: mo = h & ~farm & (u > 87.5) & (u < 106) & (v > 28.8) & (v < 42.5); line |= mo & ((col == 1) | ((col == 15) & (u > 93.5) & (v > 31.5)))
        if eye > .6 and fc == 'headc':      # 정신을 잃으면 웃는 입 대신 축 처진 입
            c = h & (v > 27.6) & (v < 31.2) & (u > 91.5) & (u < 101.2) & (col <= 3); col[c] = 14; line &= ~c; ln = h & (u > 92.5) & (u < 101.4) & (np.abs(v - (29.2 + .07 * (u - 97.5) ** 2)) < .55); col[ln] = 1; line |= ln
        if eye > .6:
            for cu, cv, a, b, tilt in ((91.2, 18.2, 5.4, 4.2, .05), (104, 17, 2.4, 3.4, -.1)):
                q = h & (((u - cu) / a) ** 2 + ((v - cv) / b) ** 2 < 1); col[q] = 14; ln = h & (np.abs(u - cu) < a - .5) & (np.abs(v - (cv + 1.5 - .1 * (u - cu) ** 2 + tilt * (u - cu))) < .62); line &= ~q; col[ln] = 1; line |= ln
        else:
            line |= h & ~farm & (u > 101.8) & (v > 14) & (v < 20) & (col == 1); w = h & ~farm & (np.abs(u - 93.5) < .7) & (np.abs(v - 18) < 1); col[w] = 15; line |= w      # 눈 윤곽과 반짝임
            if mad > .3:      # 싸울 때: 원화 눈은 그대로 두고 눈꺼풀 한 줄만 비스듬히 내림
                vl = 14.5 + .36 * (u - 87.5); c = h & ~farm & (u > 86.6) & (u < 96.6); lid = c & (v < vl) & (v > 13.6); col[lid] = 14; line &= ~lid; ln = c & (np.abs(v - vl) < .56); col[ln] = 1; line |= ln
        e['line'] = line
    def lines(s, out, ins, big, mid, gc, dep, weak, line_px):
        GI = s.GI; few = small(big | mid, 8); mid &= ~few; big &= ~few; hb = np.isin(gc, [GI['head'], GI['body']])
        return np.where(big, 1, np.where(mid, np.where(hb, 2, 1), tidy(out, line_px)))
A = Tiger(); D, M, D0, P0, draw, steady = A.D, A.M, A.D0, A.P0, A.draw, A.steady
