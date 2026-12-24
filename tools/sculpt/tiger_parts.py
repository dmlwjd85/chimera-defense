"""성체 호랑이 원화의 부위 경계(원화 칸 좌표). 그림은 원화 칸 그대로, 가려져 안 보이던 자리만 여기서 채움"""
import os, numpy as np
import art, tiger_mouth
from art import PAD, poly, fill, big
from scipy.ndimage import binary_dilation, binary_erosion
PAL = ['#6a1a22', '#291a1f', '#4a2329', '#682c1e', '#754944', '#d4605c', '#a04c27', '#cb6537', '#e6814f', '#fe7f3a', '#fc9047', '#fda050', '#a37d78', '#d9b3a7', '#fee7da', '#fef1ea']
ORIG = [{0: '#4b180c', 5: '#b36245'}.get(i, c) for i, c in enumerate(PAL)]      # 원화의 0번은 2번(줄무늬)과, 5번은 7번과 거의 같은 색이라 합치고, 그 자리에 입속(붉은색)과 혀 색을 넣음
A = art.load(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'art-src', 'pixellab', 'tiger_adult.png'), ORIG); A[A == 0] = 2; A[A == 5] = 7; S = A.shape
OUTL = art.outline(A, (1, 2)); IN = (A >= 0) & ~OUTL
P = {'earn': [(74, 0), (83, 0), (84.5, 4), (84.5, 7.5), (82, 9), (80.5, 11.5), (78, 11.5), (77, 9), (74, 8.5)], 'earf': [(99, 0), (106, 0), (106, 8), (103, 9), (100.5, 7.5), (99, 4)],
     'head': [(82, 2), (100, 2), (103, 8), (106, 10), (111, 17), (111, 26), (107, 30), (103, 35), (94, 35), (92, 33.6), (88, 33), (84, 33), (79, 32), (77.5, 30), (74, 26.5), (73.2, 17), (75, 13.5), (78, 11)],
     'tail': [(0, 56), (14, 56), (16, 50), (18, 42), (20, 38), (23, 38), (24.4, 43), (24.4, 54), (23, 60), (20, 66), (14, 70), (0, 70)],
     'fn': [(61.5, 47), (64, 43), (69.5, 42), (72, 46), (75, 52), (76.6, 56), (76, 62), (76, 68), (80, 70), (83, 72.5), (83, 80), (63, 80), (62.5, 66), (61.5, 57)],
     'hn': [(25, 43), (30, 37), (36, 37), (40, 43), (42.5, 50), (42.5, 54), (40, 58), (38, 61), (37, 67), (41, 70), (42.5, 73), (42.5, 79), (22, 79), (22, 66), (23.4, 60), (24.4, 54)],
     'hf': [(40.5, 57), (46, 55), (54, 57.5), (54, 60), (51, 64), (52, 66), (58, 69), (58, 76), (42.5, 76), (42, 71), (39, 66), (39, 61)], 'ff': [(77, 58.5), (84, 55), (88, 51), (93, 49), (93, 56), (90.5, 60), (90.5, 66), (96, 69), (96, 77), (83, 77), (82, 71), (78, 68)]}
MASK = {k: poly(S, p) & IN for k, p in P.items()}; LOWLINE = 60
MASK['head'] &= ~(MASK['earn'] | MASK['earf']); NEAR = MASK['earn'] | MASK['earf'] | MASK['head'] | MASK['tail'] | MASK['fn'] | MASK['hf'] | MASK['ff']
MASK['hn'] &= ~NEAR; low = np.zeros(S, bool); low[PAD + LOWLINE:, :] = True
MASK['body'] = IN & ~NEAR & ~(MASK['hn'] & low)
DARK = np.isin(A, (1, 2, 3)); grow = lambda m, n=1: binary_dilation(m, np.ones((3, 3)), iterations=n); U, Vv = np.meshgrid(np.arange(S[1]) - PAD + .5, np.arange(S[0]) - PAD + .5)
ring = lambda k: MASK[k] & ~binary_erosion(MASK[k], np.ones((3, 3)))      # 부위 가장자리 한 칸(여기 있는 어두운 칸은 줄무늬가 아니라 경계선)
T = {}
keep = MASK['body'] & (Vv < 60) & (A < 12) & ~(DARK & grow(MASK['tail'] | MASK['ff'] | MASK['head'], 2)) & ~(DARK & (U > 73))      # 허벅지·어깨 위쪽은 몸통 무늬를 그대로 이어 받음
for k in ('fn', 'hn', 'ff', 'hf'): near = k[1] == 'n'; T[k] = fill(A, MASK[k] & ~(ring(k) & DARK & ~(near & (Vv < 57) & grow(MASK['body']) & (U < 73))) & ~(DARK & (Vv < 72) & (A == 1) & (k == 'hf')) | (keep if near else False))
T['tail'] = fill(A, MASK['tail'] & (A != 1)); T['earn'] = fill(A, MASK['earn'] & ~DARK); T['earf'] = fill(A, MASK['earf'] & (A != 1) | MASK['earf'] & (U < 102)); T['earf'][(T['earf'] == 1)] = 2
T['body'] = fill(A, MASK['body'] & ~(ring('body') & (A == 1)) & ~(DARK & grow(MASK['head'] | MASK['ff'] | MASK['hf'] | MASK['tail'], 2)) & ~(DARK & grow(MASK['fn'], 2) & (U > 73)) & ~(DARK & grow(~IN & (A < 0) | OUTL, 1) & (Vv > 52)))
hid = ~MASK['body']; put = lambda m, c, k='body': T[k].__setitem__(m & hid if k == 'body' else m, c)      # 몸통에서 앞다리·머리에 가려 안 보이던 자리
def stripe(k, pts, w=1.1, c=2):
    """가려졌던 자리에 줄무늬를 이어 그림"""
    for (a, b), (e, f) in zip(pts, pts[1:]): d = np.array([e - a, f - b], float); t = np.clip(((U - a) * d[0] + (Vv - b) * d[1]) / (d @ d), 0, 1); put(np.hypot(U - a - t * d[0], Vv - b - t * d[1]) < w * (1 - .35 * t), c, k)
put((Vv > 42) & (Vv < 55) & (U > 59) & (U < 77), 9); put((Vv >= 55) & (U > 55) & (U < 80), 13); put((Vv >= 57) & (U <= 60) & (U > 36), 13)      # 겨드랑이 · 배
put((Vv < 46) & (U > 73.5), 9); put((Vv < 50) & (U > 78 + (Vv - 16) * .1), 14); put((Vv > 31) & (Vv < 40) & (U > 80), 13)      # 목덜미 · 목
for p in ([(78, 8), (76, 18), (77, 27)], [(84, 6), (81.5, 16), (82, 25)], [(91, 8), (87, 18), (86, 27)], [(63, 44), (67, 52)], [(70, 44), (73, 53)]): stripe('body', p)
# 귀는 원화 윤곽 그대로(한 칸 안쪽)
EAR = {'earn': [(76.6, 9.5), (76.2, 5), (77, 3), (78, 2), (82, 2), (83.2, 3.4), (84.6, 7), (84, 12), (79, 13)], 'earf': [(99.2, 5), (100, 2), (104, 2), (104, 9), (100.4, 9)]}
EARM = {k: poly((S[0] * art.UP, S[1] * art.UP), [((x + PAD) * art.UP - PAD, (y + PAD) * art.UP - PAD) for x, y in p], 1) for k, p in EAR.items()}
def face(rows):
    """원화 얼굴에 입 모양(tiger_mouth.py)을 한 칸씩 얹음 → (머리 윤곽, 색). 줄이 없으면 원화 그대로"""
    a = A.copy(); own = np.zeros(S, bool)
    for y, row in rows:
        for i, ch in enumerate(row):
            if ch != '.': a[y + PAD, tiger_mouth.U0 + i + PAD] = -1 if ch == '_' else int(ch, 16); own[y + PAD, tiger_mouth.U0 + i + PAD] = ch != '_'
    cut = (a < 0) | (OUTL & ~own); m = (MASK['head'] | own) & ~cut; m &= ~(art.outline(a, (1,)) & own); r = m & ~binary_erosion(m, np.ones((3, 3))); a = np.where(r & (U < 79) & (Vv < 16.5) & ~own, 9, a); return m, fill(a, m & ~(r & np.isin(a, (1, 2, 3)) & ~own & ~((U > 101) & (Vv > 12) & (Vv < 22))))
FACE = {'headc': face([]), 'heads': face(tiger_mouth.SNARL), 'headh': face(tiger_mouth.HALF), 'headw': face(tiger_mouth.WIDE)}      # 다문 입 · 으르렁 · 반쯤 · 크게
BIG = {k: big(v) for k, v in T.items()}; BIG.update({k: big(t) for k, (m, t) in FACE.items()})
if __name__ == '__main__':
    from PIL import Image
    C = np.array([[int(c[i:i + 2], 16) for i in (1, 3, 5)] for c in PAL], np.uint8); s = 5; ks = ['body', 'headc', 'fn', 'hn', 'ff', 'hf', 'tail', 'earn']; o = Image.new('RGB', (4 * 112 * s, 4 * 82 * s))
    for i, k in enumerate(ks):
        mm, a = FACE[k] if k in FACE else (MASK[k], T[k]); a = C[a][PAD:PAD + 81, PAD:PAD + 111]; z = a.copy(); z[~mm[PAD:PAD + 81, PAD:PAD + 111]] = (92, 120, 84)
        for j, q in enumerate((z, a)): o.paste(Image.fromarray(q).resize((111 * s, 81 * s), 0), ((i % 4) * 112 * s, (i // 4 * 2 + j) * 82 * s))
    o.save('/tmp/tw/tparts.png')
