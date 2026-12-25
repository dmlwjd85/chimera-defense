"""우람멧돼지 새 도트의 부위 경계(그림 칸 좌표)와 가려져 안 보이던 자리 채우기.
부위마다 '입힐 그림'을 만들어 두고 puppet.py가 자세대로 다시 찍음. 바깥 외곽선은 찍을 때마다 새로 그으므로 여기서 뺌"""
import os, sys, numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'boss'))
import importlib; from kit import Z, streak; ST = importlib.import_module(os.environ.get('BOAR', 'boar') + '_still')      # BOAR=mini 덤불멧돼지
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt as edt, binary_dilation, binary_erosion, label
HERE = os.path.dirname(os.path.abspath(__file__)); 
PAL = ST.PAL      # 큰 칸 16색 + 덧붙인 색 + 중간색
O, DK, F1, F2, F3, F4, PD, PL, V1, V2, V3, I1, I2, SN, RD, RE = range(16)
PAD = 20; PF = int(PAD * Z); UP = 4      # 좌표는 큰 칸(1), 그림은 Z배 잘게
C = np.array([[int(c[i:i + 2], 16) for i in (1, 3, 5)] for c in PAL])
A = np.pad(ST.g.k, PF, constant_values=-1); OWN = np.pad(ST.g.own, PF, constant_values=-1); S = A.shape; U, Y = np.meshgrid((np.arange(S[1]) + .5) / Z - PAD, (np.arange(S[0]) + .5) / Z - PAD)
def poly(pts, s=8):
    im = Image.new('L', (S[1] * s, S[0] * s)); ImageDraw.Draw(im).polygon([((x + PAD) * s * Z, (y + PAD) * s * Z) for x, y in pts], fill=255); return np.asarray(im.resize((S[1], S[0]), Image.BOX)) > 127
B3 = np.ones((3, 3)); near4 = lambda m: m | np.roll(m, 1, 0) | np.roll(m, -1, 0) | np.roll(m, 1, 1) | np.roll(m, -1, 1)
IN0 = A >= 0; OUTL = IN0 & np.isin(A, (O, DK)) & near4(~IN0); IN = IN0 & ~OUTL
VINE = OWN == ST.VINE_
P = dict(
    tail=[(3, 56), (17, 56), (17, 70), (15, 72), (18, 75), (18, 80), (11, 80), (3, 74)],
    hn=[(23, 87), (31, 84), (37, 88), (41, 92), (46, 98), (46, 105), (40, 109), (34, 113), (30, 118), (30, 121), (33, 127), (33, 134), (11, 134), (11, 121), (14, 116), (16, 107), (19, 101), (21, 92)],
    hf=[(69, 109), (79, 108), (80, 116), (83, 121), (85, 131), (74, 132), (71, 127), (69, 120)],
    ff=[(100, 109), (104, 107), (110, 104), (120, 100), (120, 114), (123, 119), (129, 123), (129, 134), (100, 134), (102, 121), (101, 112)],
    fn=[(52, 70), (56, 68), (60, 71), (66, 78), (69, 88), (70, 100), (70, 118), (73, 126), (76, 133), (76, 138), (49, 138), (50, 124), (51, 116), (47, 110), (44, 104), (46, 96), (49, 88), (50, 78)],
    cape=[(46, 53), (51, 56), (49, 66), (46, 73), (45, 87), (41, 90), (38, 97), (33, 97), (31, 88), (27, 92), (23, 99), (15, 101), (13, 108), (9, 108), (9, 101), (5, 103), (-1, 97), (-1, 90), (4, 84), (12, 80), (16, 77), (19, 73), (18, 62), (23, 58), (30, 55), (38, 55)],
    earn=[(69, 27), (74, 22), (81, 27), (87, 32), (87, 37), (81, 45), (74, 45), (69, 40)], earf=[(114, 32), (118, 29), (125, 28), (125, 39), (120, 46), (114, 43)],
    head=[(74, 44), (80, 45), (86, 38), (92, 37), (96, 41), (100, 43), (102, 46), (108, 48), (114, 44), (119, 45), (121, 50), (123, 58), (124, 64), (126, 69), (128, 60), (135, 60), (135, 77), (130, 81), (125, 81), (125, 86), (119, 89), (117, 92), (98, 92), (92, 89), (89, 82), (84, 80), (78, 76), (72, 68), (69, 62), (71, 54), (75, 49)],
    mane=[(48, 11), (58, 4), (67, -1), (92, -1), (102, 4), (110, 11), (117, 30), (115, 44), (108, 49), (101, 48), (96, 43), (90, 39), (86, 33), (80, 28), (72, 23), (63, 20), (55, 18), (48, 17)],
)
M = {k: poly(p) & IN for k, p in P.items()}
M['mane'] &= ~VINE
M['earn'] &= ~(VINE & (U < 72)); M['head'] &= ~(M['earn'] | M['earf']); M['mane'] &= ~(M['head'] | M['earn'] | M['earf']); M['cape'] &= ~M['tail'] | (U > 17)
M['tail'] &= ~M['cape']; M['hn'] &= ~M['cape']; M['tail'] |= poly([(10, 69), (13, 69), (14.5, 74), (18, 76), (18, 78), (13, 77), (11, 74)]) & IN0      # 가는 꼬리대
# 가슴 앞으로 늘어진 덩굴(머리 뒤, 다리 앞)
z = VINE & poly([(60, 60), (68, 58), (90, 78), (92, 88), (118, 90), (118, 84), (128, 84), (128, 110), (118, 110), (114, 92), (112, 108), (98, 120), (76, 120), (66, 96), (66, 80), (60, 66)]) & ~M['head']
M['drape'] = binary_dilation(z, B3) & IN & ~M['head'] & (VINE | np.isin(A, (O, DK)))
for k in ('fn', 'ff', 'hf'): M[k] &= ~M['drape']
if hasattr(ST, 'BUSH'):      # 덤불멧돼지: 등의 덤불은 몸에, 뒤로 늘어진 잎은 망토 뼈에
    BU, CX_ = np.pad(ST.BUSH, PF), np.pad(ST.CAPEX, PF)
    for k in M: M[k] &= ~BU
    M['cape'] = (M['cape'] | CX_) & IN; RU = np.pad(ST.RUNE, PF) & IN; M['mane'] &= ~RU; M['head'] |= RU      # 이마 무늬는 얼굴에
M['body'] = IN & ~np.any([M[k] for k in M], 0)
# ---- 안 보이던 자리: 털결 무늬로 채움
from types import SimpleNamespace as NS
N = streak(NS(k=A, X=U + .35 * Y), 4, 7, None, .75); mid = ST.g.mid; FR = [DK, mid(DK, O), O, mid(O, F1), F1, mid(F1, F2), F2, mid(F2, F3), F3]
def fur(level):
    """세로로 흐르는 털결. level 0(먹빛)~3(밝은 털)"""
    return np.clip(np.round((level + 1.15 * N) * 2).astype(int), 0, 6)
SH = np.array(FR)
def near(a, good):
    i = edt(~good, return_distances=False, return_indices=True); return a[i[0], i[1]]
def tex(k, more=(), level=1.3, hi=3, clean=1):
    """부위 그림: 보이는 칸은 시안 그대로, 이웃 부위와 맞닿은 먹선 한 칸은 옆 색으로, more(가려졌던 자리)는 털결로"""
    m = M[k]; ring = m & ~binary_erosion(m, B3); good = m & ~(ring & np.isin(A, (O, DK)) & (clean > 0)); a = near(A, good); e = np.zeros(S, bool)
    for p in more: e |= poly(p)
    e &= ~m & (A >= 0); f = SH[fur(level)]; d = edt(~m); a = np.where(e & (d > 1.6 * Z), f, a); return m | e, a
T = {}
T['tail'] = tex('tail', [[(14, 73.5), (28, 74), (28, 79), (14, 78.5)]] + ([[(9, 66), (13, 66), (14.5, 73), (18, 75), (18, 79), (13, 78), (10, 74)]] if hasattr(ST, 'BUSH') else []), 1.2)
T['hn'] = tex('hn', [[(22, 70), (44, 68), (50, 84), (48, 100), (40, 106), (22, 104), (18, 90)]], 1.6)
T['hf'] = tex('hf', [[(62, 86), (82, 86), (82, 112), (68, 116), (62, 104)]], .7)
T['ff'] = tex('ff', [[(98, 82), (118, 82), (120, 100), (120, 108), (101, 112), (98, 100)]], 1.4)
T['fn'] = tex('fn', [[(50, 66), (60, 66), (68, 76), (71, 88), (71, 102), (50, 100)]], 2.2)
T['cape'] = tex('cape', [] if hasattr(ST, 'BUSH') else [[(40, 48), (54, 48), (54, 62), (46, 70)]], 1.2)
T['mane'] = tex('mane', [[(58, 14), (72, 16), (88, 26), (104, 38), (116, 40), (112, 56), (96, 56), (80, 44), (66, 30)]], 1.9)
T['drape'] = tex('drape', [], 1, clean=0)
T['body'] = tex('body', [[(20, 60), (50, 24), (72, 20), (100, 32), (111, 50), (113, 86), (114, 104), (100, 110), (74, 112), (46, 108), (34, 104), (24, 92)]], 1.0)
T['earn'] = tex('earn', [[(74, 40), (84, 34), (88, 42), (80, 49)]], 2.4); T['earf'] = tex('earf', [[(112, 40), (120, 40), (118, 50), (111, 50)]], 1.6)
# ---- 얼굴: 시안 그대로. 아래턱(입술·이빨)만 따로 떼어 벌림
JAW = poly([(93, 79), (96, 78), (98, 80), (101, 81), (102, 84), (113, 84), (116, 83.6), (118, 84), (118, 92), (97, 92), (92, 88), (90, 82)]) & M['head'] & ((~np.isin(A, (O, DK, F1, mid(DK, O), mid(O, F1), mid(F1, F2))) & (Y > 78)) | (Y > 88)); JAW |= poly([(91, 82), (99, 82), (99, 92), (91, 92)]) & M['head'] & (Y > 83); JAW &= ~poly([(103, 78), (124, 78), (124, 84), (117, 84), (103, 83)])
m, a = tex('head', [[(76, 42), (112, 46), (112, 56), (78, 58)]], 2.6); CLOSED = a.copy()
T['head'] = (m, a)
up = m & ~JAW; q = a.copy(); q[JAW] = DK; T['headup'] = (up, near(q, up))
jm = JAW | poly([(96, 87), (118, 87), (117, 95), (108, 97), (98, 94)]); j = near(np.where(np.isin(a, (DK,)), -1, a), JAW & ~np.isin(a, (DK,))); chin = jm & ~JAW; j[chin] = np.where(Y[chin] < 93, F1, O); T['jaw'] = (jm, j)
# 감은 눈
x = CLOSED.copy(); REDS = [RE, RD, I2, SN, ST.HOT, mid(RD, RE), mid(RE, ST.HOT), mid(ST.HOT, I2)]; eye = (np.isin(x, REDS) & poly([(88, 50), (100, 50), (100, 61), (88, 61)])) | (np.isin(x, REDS) & poly([(110, 52), (119, 52), (119, 61), (110, 61)])); x[eye] = F2
for (u0, v0, u1, v1) in ((90, 55, 99, 58), (111, 57, 118, 55)):
    for i in range(int(u1 - u0) + 1): f_ = i / (u1 - u0); pass
    f_ = np.clip((U - u0) / (u1 - u0), 0, 1); vv = v0 + (v1 - v0) * f_ + 1.1 * np.sin(np.pi * f_); q_ = (U > u0) & (U < u1 + 1); x[q_ & (Y > vv) & (Y < vv + 1)] = DK; x[q_ & (Y >= vv + 1) & (Y < vv + 1.8)] = O
T['headx'] = (m, x); qx = x.copy(); qx[JAW] = DK; T['headupx'] = (up, near(qx, up))
def epx(a):
    p = np.pad(a, 1, mode='edge'); A_, B, C_, D = p[:-2, 1:-1], p[1:-1, 2:], p[1:-1, :-2], p[2:, 1:-1]; o = np.repeat(np.repeat(a, 2, 0), 2, 1)
    o[::2, ::2] = np.where((C_ == A_) & (C_ != D) & (A_ != B), A_, a); o[::2, 1::2] = np.where((A_ == B) & (A_ != C_) & (B != D), B, a); o[1::2, ::2] = np.where((D == C_) & (D != B) & (C_ != A_), C_, a); o[1::2, 1::2] = np.where((B == D) & (B != A_) & (D != C_), D, a); return o
big = lambda a: epx(epx(a.astype(np.int16)))
TEX = {k: big(a) for k, (m, a) in T.items()}; MSK = {k: (big(m.astype(int)) > 0).astype(np.uint8) for k, (m, a) in T.items()}
if __name__ == '__main__':
    ks = ['tail', 'hf', 'ff', 'body', 'hn', 'cape', 'mane', 'fn', 'drape', 'earn', 'headup', 'jaw', 'headx', 'head']; s = 3; w, h = S[1] * s, S[0] * s; o = Image.new('RGB', (5 * w, 3 * h))
    for i, k in enumerate(ks): m, a = T[k]; im = C[a].astype(np.uint8); im[~m] = (150, 180, 150); o.paste(Image.fromarray(im).resize((w, h), 0), (i % 5 * w, i // 5 * h))
    o.save('/tmp/boar/parts.png'); print(o.size)
