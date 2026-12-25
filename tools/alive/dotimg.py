"""도트 한 장을 다루는 도구: 색 번호판으로 읽기, 바깥 외곽선 떼고 다시 두르기, 8배로 매끈하게 키우기(EPX 세 번), 눈 감기·입 벌리기"""
import numpy as np
from PIL import Image
INK = (0x29, 0x1a, 0x1f); N4 = ((0, 1), (0, -1), (1, 0), (-1, 0))
def shift(a, dy, dx, v): b = np.full_like(a, v); H, W = a.shape; b[max(0, dy):H + min(0, dy), max(0, dx):W + min(0, dx)] = a[max(0, -dy):H - max(0, dy), max(0, -dx):W - max(0, dx)]; return b
def grow(m, n=1):
    for _ in range(n): m = m | shift(m, 1, 0, False) | shift(m, -1, 0, False) | shift(m, 0, 1, False) | shift(m, 0, -1, False)
    return m
def load(path):
    a = np.asarray(Image.open(path).convert('RGBA')); al = a[..., 3] > 0; cols = [INK] + sorted({tuple(int(v) for v in c) for c in a[al][:, :3]} - {INK}); ix = {c: i for i, c in enumerate(cols)}
    o = np.full(al.shape, -1, np.int8)
    for y, x in zip(*np.nonzero(al)): o[y, x] = ix[tuple(int(v) for v in a[y, x, :3])]
    return o, cols
def strip(o, n=2):
    """바깥 외곽선(먹 n칸) 떼기 → 몸만"""
    out = grow(np.pad(o < 0, n, constant_values=True), n)[n:-n, n:-n]; b = o.copy(); b[(o == 0) & out] = -1; return b
def wrap(b, n=2): m = b >= 0; g = grow(m, n); o = b.copy(); o[g & ~m] = 0; return o
def epx(a):
    """Scale2x: 비스듬한 모서리를 매끈하게 두 배로(새 색을 만들지 않음)"""
    P = a; A, D, C, B = shift(P, 1, 0, -1), shift(P, -1, 0, -1), shift(P, 0, 1, -1), shift(P, 0, -1, -1); H, W = a.shape; o = np.empty((H * 2, W * 2), a.dtype)
    o[::2, ::2] = np.where((C == A) & (C != D) & (A != B), A, P); o[::2, 1::2] = np.where((A == B) & (A != C) & (B != D), B, P); o[1::2, ::2] = np.where((D == C) & (D != B) & (C != A), C, P); o[1::2, 1::2] = np.where((B == D) & (B != A) & (D != C), D, P); return o
def big(b, S=8): return epx(epx(epx(b))) if S == 8 else epx(epx(b))
def paint(o, cols): im = np.zeros((*o.shape, 4), np.uint8); k = o >= 0; im[k, :3] = np.array(cols, np.uint8)[o[k]]; im[k, 3] = 255; return Image.fromarray(im)
def lum(c): return .3 * c[0] + .59 * c[1] + .11 * c[2]
def darker(cols, d=38):
    """색마다 '한 단계 어두운 같은 계열' 번호(겹침 선용)"""
    C = np.array(cols, float); L = C @ (.3, .59, .11); r = []
    for i in range(len(C)): s = np.abs(L - (L[i] - d)) + .35 * np.abs((C - C[i]) - (L - L[i])[:, None]).sum(1); s[L > L[i] - 10] += 200; r.append(int(s.argmin()) if L[i] > 45 else 0)
    return np.array(r)
