"""원화 읽기: 부위로 나누고, 부위마다 '입힐 그림'을 만듦(가린 자리는 이웃 색으로 채움, 8배로 매끈하게 키움).
조각기는 선 자세에서 원화의 같은 자리를 보고 칠하므로, 선 자세 = 원화 그대로이고 움직여도 얼굴·무늬·발가락이 원화 그대로 따라감."""
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt as edt, binary_erosion, gaussian_filter
PAD = 24; UP = 8      # 원화 둘레 여백, 키우는 배수
def load(path, pal):
    im = np.asarray(Image.open(path).convert('RGBA')).astype(int); P = np.array([[int(c[i:i + 2], 16) for i in (1, 3, 5)] for c in pal])
    idx = np.abs(im[:, :, None, :3] - P[None, None]).sum(-1).argmin(-1); idx[im[..., 3] < 128] = -1; return np.pad(idx, PAD, constant_values=-1)
def poly(shape, pts, s=8):
    im = Image.new('L', (shape[1] * s, shape[0] * s)); ImageDraw.Draw(im).polygon([((x + PAD) * s, (y + PAD) * s) for x, y in pts], fill=255)
    return np.asarray(im.resize((shape[1], shape[0]), Image.BOX)) > 127
def outline(idx, dark=(0, 1)):
    """바깥 외곽선 칸(빈칸과 맞닿은 어두운 칸). 외곽선은 조각기가 새로 그으므로 그림에서 뺌"""
    e = idx < 0; n = np.zeros_like(e)
    for d in ((0, 1), (0, -1), (1, 0), (-1, 0)): n |= np.roll(e, d, (0, 1))
    return np.isin(idx, dark) & n
def fill(idx, good):
    """good이 아닌 칸을 가장 가까운 good 칸 색으로"""
    i = edt(~good, return_distances=False, return_indices=True); return idx[i[0], i[1]]
def epx(a):
    """Scale2x: 색을 새로 만들지 않고 계단을 매끈하게 두 배"""
    p = np.pad(a, 1, mode='edge'); A, B, C, D = p[:-2, 1:-1], p[1:-1, 2:], p[1:-1, :-2], p[2:, 1:-1]; o = np.repeat(np.repeat(a, 2, 0), 2, 1)
    o[::2, ::2] = np.where((C == A) & (C != D) & (A != B), A, a); o[::2, 1::2] = np.where((A == B) & (A != C) & (B != D), B, a)
    o[1::2, ::2] = np.where((D == C) & (D != B) & (C != A), C, a); o[1::2, 1::2] = np.where((B == D) & (B != A) & (D != C), D, a); return o
def big(a): return epx(epx(epx(a)))
def sdist(m):
    """8배 크기의 부호 있는 거리(칸 단위, 안쪽 음수). 가장자리는 살짝 둥글게"""
    M = big(m.astype(int)) > 0; return gaussian_filter((edt(~M) - edt(M)) / UP, 2)
def sample(tex, u, v):
    """원화 자리(u, v) → 색"""
    x = np.clip(((u + PAD) * UP).astype(int), 0, tex.shape[1] - 1); y = np.clip(((v + PAD) * UP).astype(int), 0, tex.shape[0] - 1); return tex[y, x]
