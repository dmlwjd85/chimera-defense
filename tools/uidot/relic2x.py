"""유물 아이콘 34칸 → 68칸(EPX: 색은 그대로, 계단만 곱게). 원본 art-src/backup/relic34"""
import numpy as np, glob, os; from PIL import Image
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
def epx(a):
    p = np.pad(a, ((1, 1), (1, 1), (0, 0)), 'edge'); A, B, C, D = p[:-2, 1:-1], p[1:-1, 2:], p[1:-1, :-2], p[2:, 1:-1]; eq = lambda x, y: (x == y).all(-1); o = np.repeat(np.repeat(a, 2, 0), 2, 1)
    for (j, i), c, v in (((0, 0), eq(C, A) & ~eq(C, D) & ~eq(A, B), A), ((0, 1), eq(A, B) & ~eq(A, C) & ~eq(B, D), B), ((1, 0), eq(D, C) & ~eq(D, B) & ~eq(C, A), C), ((1, 1), eq(B, D) & ~eq(B, A) & ~eq(D, C), D)): o[j::2, i::2][c] = v[c]
    return o
for f in glob.glob(f'{R}/art-src/backup/relic34/*.png'): Image.fromarray(epx(np.asarray(Image.open(f).convert('RGBA')))).save(f'{R}/public/assets/ui/{os.path.basename(f)}', optimize=True)
