"""성체 늑대 원화의 부위 경계(원화 칸 좌표). 그림은 원화 칸 그대로, 가려져 안 보이던 자리만 여기서 채움"""
import os, numpy as np
import art, wolf_mouth
from art import PAD, poly, fill, big
PAL = ['#4d1a20', '#291a1f', '#423535', '#4f4343', '#5b4c46', '#b04a48', '#685c59', '#7e6f69', '#8d7c74', '#93837d', '#a19387', '#ae9e91', '#b8a99a', '#d0bdb5', '#e5d8c3', '#f0e3d2']
ORIG = [{0: '#0c0405', 5: '#615450'}.get(i, c) for i, c in enumerate(PAL)]      # 원화의 0번은 1번과, 5번은 4번과 거의 같은 색이라 합치고, 그 자리에 입속(짙은 붉은색)과 혀 색을 넣음
A = art.load(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'art-src', 'pixellab', 'wolf_adult.png'), ORIG); A[A == 5] = 4; A[A == 0] = 1; S = A.shape
OUTL = art.outline(A); IN = (A >= 0) & ~OUTL
P = {'earn': [(73, -2), (84, -2), (85.5, 9), (80, 14), (75, 15), (73, 12)], 'earf': [(93, 7), (96, -1), (104, -1), (104, 14), (100, 12), (96, 10)],
     'head': [(85.5, 7), (93, 7), (97, 9), (101, 12), (104, 14), (112, 26), (112, 40), (95, 40), (95, 38), (89, 38), (84, 40), (82, 38), (79, 37), (78, 36), (75, 34), (74, 32), (72, 31), (74.5, 29), (74.5, 27), (70, 27), (70, 26), (72, 25), (72, 22), (75, 20), (74.5, 15), (80, 14)],
     'tail': [(0, 30), (29, 30), (29, 36), (28, 40), (27, 44), (27, 58), (26, 66), (24, 68), (0, 70)],
     'fn': [(63.5, 48), (66, 44), (74, 45), (76, 48), (78.5, 51), (79, 56), (77, 58), (76, 60), (76, 70), (83, 73), (85, 82), (68, 82), (64, 66), (61, 58)],
     'hn': [(28, 44), (33, 38), (40, 37), (45, 41), (46.5, 46), (46.5, 54), (41, 61), (36, 65), (35, 70), (42, 75), (42, 82), (26, 82), (24, 70), (25.5, 62), (27, 60)],
     'hf': [(46, 55), (52, 56.5), (57, 59.5), (56, 62), (62, 72), (60, 79), (44, 79), (41, 66), (43, 60)], 'ff': [(76, 59), (81, 59), (88, 56), (92, 56), (92, 70), (98, 74), (98, 80), (83, 80), (83, 73), (78, 71), (76, 68)]}
MASK = {k: poly(S, p) & IN for k, p in P.items()}
NEAR = MASK['earn'] | MASK['earf'] | MASK['head'] | MASK['tail'] | MASK['fn'] | MASK['hf'] | MASK['ff']
MASK['hn'] &= ~NEAR; LOWLINE = 61; low = np.zeros(S, bool); low[PAD + LOWLINE:, :] = True
MASK['body'] = IN & ~NEAR & ~(MASK['hn'] & low)
def tex(k, good=None):
    m = MASK[k] if good is None else good; return fill(A, m)
def line(k, y): m = np.zeros(S, bool); m[PAD + y:, :] = True; return m      # y줄 아래
dark = np.isin(A, (0, 1))
T = {}
shade = np.isin(A, (0, 1, 2, 3, 4, 6)); shade[:, :] &= ~line('', 62)      # 허벅지 뒤 그늘은 다리를 접으면 얼룩이 되므로 뺌
for k in ('fn', 'hn', 'ff', 'hf'): T[k] = tex(k, MASK[k] & (~dark | line(k, 74)) & (~shade | (k[1] == 'f')))       # 다리: 그늘 줄은 빼고 발가락 줄은 남김
e = A < 0; rim = np.zeros_like(e)
for d in np.ndindex(3, 3): rim |= np.roll(e, (d[0] - 1, d[1] - 1), (0, 1))      # 가장자리에 남은 어두운 모서리 점
rim = rim & dark & ~poly(S, [(102, 28), (112, 28), (112, 36), (102, 36)])
T['tail'] = tex('tail', MASK['tail'] & ~dark & ~(np.isin(A, (2, 3, 4, 6)) & poly(S, [(20, 30), (30, 30), (30, 57), (20, 57)]))); T['head'] = tex('head', MASK['head'] & ~rim); T['earn'] = tex('earn', MASK['earn'] & ~dark); T['earf'] = tex('earf', MASK['earf'] & ~dark)
b = MASK['body'] & ~dark & ~(poly(S, [(74, 33), (84, 33), (84, 42), (74, 42)]) & (A == 4)); b &= ~poly(S, [(26, 40), (32, 40), (32, 62), (26, 62)]) | ~np.isin(A, (0, 1, 2, 3, 4)); T['body'] = tex('body', b)
T['hn'][~line('', 49)] = 10      # 접은 허벅지 위로 앞쪽 밝은 줄이 올라오지 않게
def put(k, pts, c): T[k][poly(S, pts)] = c
hid = ~MASK['body']      # 몸통에서 앞다리·머리에 가려 안 보이던 자리
U, Vv = np.meshgrid(np.arange(S[1]) - PAD + .5, np.arange(S[0]) - PAD + .5)
put_h = lambda m, c: T['body'].__setitem__(m & hid, c)
put_h((Vv < 42) & (U > 69), 9); put_h((Vv < 42) & (U > 69) & (U < 77 + (Vv - 20) * .25), 4); put_h((Vv < 42) & (U > 80 + (Vv - 30) * .2), 15)          # 목덜미 · 목
put_h((Vv > 44) & (Vv < 53.5) & (U > 60) & (U < 80), 10); put_h((Vv >= 51.5) & (Vv < 55) & (U > 60) & (U < 80), 15); put_h((Vv >= 55) & (U > 55) & (U < 80), 12); put_h((Vv >= 54) & (U <= 60) & (U > 36), 12)     # 겨드랑이 · 배
# 머리: 귀 끝은 원화에서 칸 밖으로 잘려 있어 둥글게 이어 그림
EAR = {'earn': [(74.9, 17), (74.9, 3.5), (75.6, .8), (76.8, -.6), (79.2, -.6), (81, 1.2), (83, 4.6), (84.8, 8.4), (85, 12.5), (80, 18)], 'earf': [(93.4, 11.5), (95.6, 6), (97.6, 2), (99.4, -.4), (101.6, -.6), (102.9, 1.4), (102.9, 16), (98.5, 16)]}
big_poly = lambda pts: art.big(np.zeros(S, int)) + 0 if pts is None else poly((S[0] * art.UP, S[1] * art.UP), [((x + PAD) * art.UP - PAD, (y + PAD) * art.UP - PAD) for x, y in pts], 1)
EARM = {k: big_poly(p) for k, p in EAR.items()}
def face(rows):
    """원화 얼굴에 입 모양(wolf_mouth.py)을 한 칸씩 얹음 → (머리 윤곽, 색). 줄이 없으면 원화 그대로"""
    a = A.copy(); own = np.zeros(S, bool)
    for y, row in rows:
        for i, ch in enumerate(row):
            if ch != '.': a[y + PAD, wolf_mouth.U0 + i + PAD] = -1 if ch == '_' else int(ch, 16); own[y + PAD, wolf_mouth.U0 + i + PAD] = ch != '_'
    inn = (a >= 0) & ~art.outline(a, (1,)); m = (MASK['head'] | own) & inn; e = a < 0; r = np.zeros_like(e)
    for d in np.ndindex(3, 3): r |= np.roll(e, (d[0] - 1, d[1] - 1), (0, 1))
    return m, fill(a, m & ~(r & (a == 1) & ~own & ~poly(S, [(102, 28), (112, 28), (112, 36), (102, 36)])))
FACE = {'headc': face([]), 'heads': face(wolf_mouth.SNARL), 'headh': face(wolf_mouth.HALF), 'headw': face(wolf_mouth.WIDE)}      # 다문 입 · 으르렁 · 반쯤 · 크게
BIG = {k: big(v) for k, v in T.items()}; BIG.update({k: big(t) for k, (m, t) in FACE.items()})
if __name__ == '__main__':
    from PIL import Image
    C = np.array([[int(c[i:i + 2], 16) for i in (1, 3, 5)] for c in PAL], np.uint8); s = 5; ks = ['body', 'head', 'fn', 'hn', 'ff', 'hf', 'tail', 'earn']; o = Image.new('RGB', (4 * 112 * s, 4 * 86 * s))
    for i, k in enumerate(ks):
        a = C[T[k]][PAD:PAD + 84, PAD:PAD + 112]; mm = MASK[k][PAD:PAD + 84, PAD:PAD + 112]; z = a.copy(); z[~mm] = (92, 120, 84)
        for j, q in enumerate((z, a)): o.paste(Image.fromarray(q).resize((112 * s, 84 * s), 0), ((i % 4) * 112 * s, (i // 4 * 2 + j) * 86 * s))
    o.save('/tmp/tw/parts.png')
