"""원화 윤곽 그대로인 덩어리(부조) 만들기: 윤곽은 원화에서, 깊이는 빚어 둔 입체에서 가져옴 → 돌리면 앞뒤가 있는 입체로 보임"""
import copy, ctypes, numpy as np
from scipy.ndimage import distance_transform_edt as edt, gaussian_filter
import art
from art import PAD, UP
from sculpt import raw, LIB, V
G = 4; KEEP = []      # 거리 자료의 촘촘함(칸마다 4)
def depths(model, mats, keep, shape, org, yaw, tilt):
    """고른 덩어리들만 선 자세에서 앞·뒤로 본 깊이(원화 자리마다)"""
    m = copy.copy(model); m.prims = [p for i, p in enumerate(model.prims) if keep(i)]; H, W = shape; o = []
    for back in (False, True):
        r = raw(m, mats, W, H, PAD + org[0], PAD + org[1], yaw=yaw, tilt=tilt, ss=G, back=back); d = r['dep'].reshape(H * G, W * G); ok = r['grp'].reshape(H * G, W * G) >= 0; i = edt(~ok, return_distances=False, return_indices=True); o.append(d[i[0], i[1]] * (-1 if back else 1))
    return o
def relief(model, bone, group, mask, fb, mats, cam, org, tag, k=1.0, thick=None):
    """mask(원화 칸, 8배 가능) → 덩어리 하나를 model에 더함"""
    M = art.big(mask.astype(int)) > 0 if mask.shape[0] < 400 else mask; s = gaussian_filter((edt(~M) - edt(M)) / UP, 2)[::UP // G, ::UP // G].astype(np.float32)
    f, b = fb; mid = (f + b) / 2; h = (f - b) / 2 if thick is None else np.full_like(f, thick); t = np.clip(-s / 3.2, 0, 1); h = h * np.maximum(np.sqrt(1 - (1 - t) ** 2), .12)
    f, b = [gaussian_filter(q, G * .6).astype(np.float32) for q in (mid + h, mid - h)]; s = np.ascontiguousarray(s); KEEP.append((s, f, b)); i = len(KEEP) - 1; P = lambda a: a.ctypes.data_as(ctypes.c_void_p); fl = ctypes.c_float
    LIB.set_relief(i, P(s), P(f), P(b), s.shape[1], s.shape[0], fl(G), fl(PAD + org[0]), fl(PAD + org[1])); m = mats[bone]; Rm = m[:3, :3]
    ys, xs = np.nonzero(s < 0); lo = V(xs.min() / G - PAD - org[0], org[1] + PAD - ys.max() / G, b[s < 0].min()); hi = V(xs.max() / G - PAD - org[0], org[1] + PAD - ys.min() / G, f[s < 0].max()); c = (lo + hi) / 2
    model.prims.append((2, model.b(bone), model.g(group), k, -Rm.T @ m[:3, 3], cam @ Rm, [i, float(np.linalg.norm(hi - lo) / 2 + 1), *map(float, c), 0])); model.tag.append(tag)
