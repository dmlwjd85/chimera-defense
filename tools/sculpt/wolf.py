"""성체 늑대 — 몸 치수 · 덩어리 · 표정 · 칠 다듬기. 기준 그림 art-src/pixellab/wolf_adult.png. 그리는 틀은 beast.py"""
import numpy as np
import wolf_parts as PT
from beast import Beast, B3, near4, small, tidy
from sculpt import Model, V
from scipy.ndimage import binary_dilation, binary_erosion, label
from quad import LEGS
SWAP = {'#0c0405': '#4d1a20', '#615450': '#b04a48'}
class Wolf(Beast):
    NAME = 'wolf'; PT = PT; ORG = (60, 79); HALF = 56; FOOT = 80; JAW0 = 40; PAWCUT = (71, 69); EARS = (('earn', (79, 13), 4), ('earf', (98.5, 11), 4)); PALE = (12, 13, 14, 15)
    KEEP = [('head', 'jaw'), ('jaw', 'mouth'), ('head', 'mouth'), ('teeth', 'mouth'), ('teeth', 'jaw'), ('teeth', 'head')]
    CAST = [('tail', 'body', (1, 1, 6)), ('ff', 'fn', (1, 1, 6)), ('ff', 'body', (1, 6)), ('hf', 'hn', (1, 1, 6)), ('hf', 'body', (1, 6))]
    LOW = [('hn', 'body'), ('head', 'body'), ('jaw', 'body'), ('tail', 'body'), ('fn', 'body')]
    def dims(s):
        return dict(anchor=3, sole=2, hip=(-17, 36), loin=(17, 1, 0), chest=(15, 0, 0), neck=(10, 6, 0), head=(10.5, 12.5, 0), headyaw=22, jaw=(3.5, -3.6, 0), ear=(-3, 11.5, 9.4),
                            tail=(-11, 7, 0), tailrest=(62, -6, -20, -26), taillen=11.3, tailr=(6, 6, 5, 2.5), pawsize=(6.8, 3.5, -.6, 3.3),
                            fore=dict(top=(3, -5, 8), foot=(21, 8), stag=6, heel=(3.2, 5.4), l1=12.4, l2=13.7), hind=dict(top=(-1.5, -3, 7.5), foot=(-22, 8), stag=10, heel=(3.2, 3.6), l1=13.8, l2=12.6, met=8.8, hock=14))
    def build(s, D):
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
    def paint_legs(s, e):
        g, col, v, tag, m, r, GI = e['g'], e['col'], e['v'], e['tag'], e['m'], e['r'], s.GI
        e['fold'] = fold = s.swing(m, 'hn1', 'pelvis') > 14; up = s.swing(m, 'fn1', 'chest'); hide = [('hn', 'hn1', fold), ('fn', 'fn1', up < -26)]      # 다리를 접으면 허벅지·위팔 앞쪽 밝은 줄은 가려짐
        if not -26 < up < 45 or abs(s.swing(m, 'fn2', 'fn1')) > 22: c = (g == GI['fn']) & (v < 73) & (col < 10); col[c] = np.where(v[c] > 54, 15, 10)      # 접은 앞다리에 옆 그늘 줄이 긁힌 자국처럼 남지 않게
        for k, bn, on in hide:
            if on: c = (g == GI[k]) & (v < 62) & ((v < 54) | (r['wt'][:, s.F.b(bn)] > .5)) & (col > 10); col[c] = 10
        for k in LEGS: c = (g == GI[k]) & (tag == 'paw') & (col <= 3); e['line'] |= c; c = (g == GI[k]) & (tag != 'paw') & (v > 71) & (col < 12); col[c] = 15 if k[1] == 'n' else 12      # 발가락 줄은 발에만
    def paint_face(s, e):
        h, u, v, col, line, farm, fc, P, g, r, GI = (*(e[k] for k in ('h', 'u', 'v', 'col', 'line', 'farm', 'fc', 'P', 'g', 'r')), s.GI)
        mo = h & ~farm & (u > 90) & (u < 108) & (v > 31.5) & (v < 47) if fc != 'headc' else h & (v > 27.5); line |= mo & ((col <= 1) if fc == 'headc' else (col == 1) | ((col == 15) & (u > 94) & (v > 33.8) & (v < 46)))
        eye, mad = P.get('eye', 0), P.get('mad', 0)
        if eye > .6 and fc == 'headc':      # 정신을 잃으면 웃는 입 대신 축 처진 입
            c = h & (v > 30.5) & (v < 37.4) & (u > 91) & (u < 104.4); col[c & (col <= 1)] = 15; ln = h & (u > 94) & (u < 104.4) & (np.abs(v - (35.4 + .06 * np.clip(98 - u, 0, 9) ** 2)) < .55); line &= ~c; col[ln] = 1; line |= ln
        if eye <= .2: w = h & ~farm & (np.abs(u - 91.5) < .85) & (np.abs(v - 21.5) < .85); col[w] = 15; line |= w      # 눈 반짝임
        if eye > .6:
            for cu, cv, a, b, tilt in ((90.3, 22.5, 4.4, 4, .06), (102.6, 22.4, 2.2, 3.4, -.1)):
                q = h & (((u - cu) / a) ** 2 + ((v - cv) / b) ** 2 < 1); col[q] = 12; ln = h & (np.abs(u - cu) < a - .4) & (np.abs(v - (cv + .7 - .05 * (u - cu) ** 2 + tilt * (u - cu))) < .62); line &= ~q; col[ln] = 1; line |= ln
        elif mad > .3:      # 싸울 때: 원화 눈은 그대로 두고 눈 위에 눈썹만 살짝 얹음
            lo, hi, top, y0, sl, u0 = 85, 96.4, 15.6, 17.7, .23, 86; vl = y0 + sl * (u - u0); c = h & ~farm & (u > lo) & (u < hi); lid = c & (v < vl) & (v > top); col[lid] = 9; line &= ~lid; ln = c & (np.abs(v - vl) < .62); col[ln] = 1; line |= ln
        e['line'] = line
        for a, b in (('fn', 50), ('hn', 62)): c = (g == GI[a]) & (v < b) & ((a == 'fn') | (not e['fold']) | ((u < 41) & (v < 52))); r['grp'][r['hit'][c]] = GI['body']      # 어깨·허벅지 위쪽은 몸과 한 덩어리(줄을 긋지 않음)
    def lines(s, out, ins, big, mid, gc, dep, weak, line_px):
        GI = s.GI; soft = weak & np.isin(gc, [GI['body'], GI['fn'], GI['hn']]) & ~big; mid &= ~soft      # 회색끼리 살짝 겹친 곳은 검은 줄 대신 옅은 그늘
        soft &= ~small(soft, 34); few = small(big | mid, 8); mid &= ~few; big &= ~few     # 토막 난 겹침 선은 지움
        short = small(big | mid, 14) & np.isin(gc, [GI['body'], GI['fn'], GI['hn']]) & ~binary_dilation(~ins, B3, iterations=2); mid &= ~short; big &= ~short     # 옆구리 한가운데 짧은 줄도
        out = tidy(out, line_px); light = np.isin(out, [15, 14, 13, 12]); jw = near4(gc == GI['jaw']); hb = np.isin(gc, [GI['head'], GI['body']]) & ~jw; near = np.roll(light, 1, 0) | np.roll(light, -1, 0) | np.roll(light, 1, 1) | np.roll(light, -1, 1); mid &= ~small(mid & light & ~hb & ~jw, 9)     # 밝은 털 위 짧은 긁힌 줄은 지움
        out = np.where(big, 1, np.where(mid, np.where(light, np.where(hb, 12, np.where(jw, 1, 7)), np.where(hb & near, 12, 1)), np.where(soft & (out > 7), 8, out)))
        leg = binary_erosion(gc == GI['fn'], B3) & mid & light; out[leg] = 15     # 앞다리 하나가 접히며 생긴 긁힌 줄은 털로 메움
        chin = (out == 1) & (mid | big) & binary_dilation(np.isin(gc, [GI['head'], GI['jaw']]), B3) & binary_dilation(gc == GI['body'], B3); out[small(chin, 9)] = 12; return out     # 턱 밑 점선은 옅은 그늘로
A = Wolf(); D, M, D0, P0, draw, steady = A.D, A.M, A.D0, A.P0, A.draw, A.steady
