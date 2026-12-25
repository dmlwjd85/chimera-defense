"""도트 조각기 — 동물을 뼈대 있는 입체로 한 번 빚어 두고, 자세마다 몸 전체를 다시 도트로 그림(PixelLab 없이).
사이 장을 섞거나 팔다리를 늘리지 않음: 뼈 길이는 늘 같고, 장마다 온몸을 처음부터 그림. 순서는 docs/도트_조각기.md
  Rig    뼈·덩어리·자세(다리는 발 자리를 주면 무릎·팔꿈치가 저절로)
  draw   자세 하나 → 도트 한 장(4배로 깎아 보고 칸마다 가장 많은 색으로, 외곽선·겹침 선은 도트 크기에서)"""
import ctypes, os, subprocess, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); SO = '/tmp/sculpt_march.so'
if not os.path.exists(SO) or os.path.getmtime(SO) < os.path.getmtime(os.path.join(HERE, 'march.c')):
    subprocess.run(['gcc', '-O3', '-march=native', '-ffast-math', '-fopenmp', '-shared', '-fPIC', os.path.join(HERE, 'march.c'), '-o', SO, '-lm'], check=True)
LIB = ctypes.CDLL(SO)
class CPrim(ctypes.Structure): _fields_ = [('type', ctypes.c_int), ('bone', ctypes.c_int), ('group', ctypes.c_int), ('k', ctypes.c_float), ('c', ctypes.c_float * 3), ('R', ctypes.c_float * 9), ('a', ctypes.c_float * 6)]
V = lambda *a: np.array(a, float)
unit = lambda v: v / (np.linalg.norm(v) + 1e-12)
def rot(yaw=0, pitch=0, roll=0):
    """도(°). yaw + = 보는 쪽으로 돌림, pitch + = 머리 들기, roll + = 보는 쪽으로 기울임"""
    y, p, r = np.radians([-yaw, pitch, roll]); cy, sy, cp, sp, cr, sr = np.cos(y), np.sin(y), np.cos(p), np.sin(p), np.cos(r), np.sin(r)
    return np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]]) @ np.array([[cp, -sp, 0], [sp, cp, 0], [0, 0, 1]]) @ np.array([[1, 0, 0], [0, cr, -sr], [0, sr, cr]])
def frame(x, up):
    """x축이 뼈 방향, z축은 up과 수직인 옆"""
    x = unit(x); z = unit(np.cross(x, up)); y = np.cross(z, x); return np.stack([x, y, z], 1)
def mat(R, t): m = np.eye(4); m[:3, :3] = R; m[:3, 3] = t; return m

class Model:
    """뼈 이름 목록, 덩어리 목록(뼈마다 자기 좌표), 그룹 이름 목록"""
    def __init__(s): s.bones, s.prims, s.groups, s.tag = [], [], [], []
    def b(s, n):
        if n not in s.bones: s.bones.append(n)
        return s.bones.index(n)
    def g(s, n):
        if n not in s.groups: s.groups.append(n)
        return s.groups.index(n)
    def _add(s, t, bone, group, k, c, R, a, tag): s.prims.append((t, s.b(bone), s.g(group), k, V(*c), R, list(a) + [0] * (6 - len(a)))); s.tag.append(tag)
    def ball(s, bone, group, c, r, k=4, R=None, tag=''): s._add(1, bone, group, k, c, np.eye(3) if R is None else R.T, r, tag)
    def cone(s, bone, group, p, q, r1, r2, k=4, flat=(1, 1), up=(0, 1, 0), tag=''):
        p, q = V(*p), V(*q); up = V(*up); d = unit(q - p); up = up if abs(d @ unit(up)) < .98 else V(1, 0, 0)
        s._add(0, bone, group, k, p, frame(q - p, up).T, [np.linalg.norm(q - p), r1, r2, *flat], tag)
    def arr(s):
        A = (CPrim * len(s.prims))()
        for o, (t, b, g, k, c, R, a) in zip(A, s.prims): o.type, o.bone, o.group, o.k = t, b, g, k; o.c[:] = list(c); o.R[:] = list(np.asarray(R).ravel()); o.a[:] = a
        return A

def ik2(a, t, l1, l2, pole):
    """a에서 t까지 두 뼈. 닿지 않으면 다 편 채로 멈춤(늘리지 않음) → (가운데 관절, 실제 끝)"""
    d = t - a; L = np.linalg.norm(d); u = d / (L + 1e-9); L = np.clip(L, abs(l1 - l2) + .3, (l1 + l2) * .995); end = a + u * L
    x = (l1 * l1 - l2 * l2 + L * L) / (2 * L); h = np.sqrt(max(0, l1 * l1 - x * x)); p = pole - (pole @ u) * u
    return a + u * x + unit(p) * h, end

SS = 4
def camera(yaw=28, tilt=10):
    f = np.radians(yaw); t = np.radians(tilt); F0 = V(np.sin(f), 0, np.cos(f)); return np.stack([V(np.cos(f), 0, -np.sin(f)), V(0, np.cos(t), 0) - F0 * np.sin(t), F0 * np.cos(t) + V(0, np.sin(t), 0)])      # 오른쪽 · 위 · 보는 쪽
def raw(model, mats, W, H, ox, oy, yaw=28, tilt=10, kg=1.2, ss=SS, back=False, zoom=1):
    """깎아 보기. (ox, oy) = 원점이 찍힐 칸"""
    X, U, F = camera(yaw, tilt); F = -F if back else F
    cam = np.stack([X, U, F]).astype(np.float32); nb = len(model.bones); M = np.zeros((nb, 12), np.float32); Mi = np.zeros((nb, 12), np.float32)
    for i, n in enumerate(model.bones): M[i] = mats[n][:3].ravel(); Mi[i] = np.linalg.inv(mats[n])[:3].ravel()
    w, h = W * ss, H * ss; n = w * h; dep = np.empty(n, np.float32); grp = np.empty(n, np.int32); pr = np.empty(n, np.int32); nrm = np.zeros((n, 3), np.float32); loc = np.zeros((n, 3), np.float32); wt = np.zeros((n, nb), np.float32)
    P = lambda a: a.ctypes.data_as(ctypes.c_void_p); fl = ctypes.c_float
    LIB.render(model.arr(), len(model.prims), P(Mi), P(M), nb, len(model.groups), fl(kg), P(cam), fl(-ox / zoom), fl(oy / zoom), fl(1 / ss / zoom), w, h, P(dep), P(grp), P(pr), P(nrm), P(loc), P(wt))
    hit = np.flatnonzero(grp >= 0); Q = np.concatenate([loc[hit], np.ones((len(hit), 1), np.float32)], 1)
    per = lambda name: Q @ np.linalg.inv(mats[name])[:3].T      # 어느 뼈 좌표로든
    return dict(w=w, h=h, ss=ss, hit=hit, dep=dep, grp=grp, prim=pr[hit], n=nrm[hit] @ cam.T, wn=nrm[hit], loc=loc[hit], wt=wt[hit], per=per, g=grp[hit], X=X, U=U, F=F)

def down(r, col, line, W, H, OUT=1, thr=(2.4, 5.0), keep=(), low=(), pale=(), prev=None, hold=1.0):
    """칸마다 가장 많은 색. line = 가는 선으로 칠한 곳(칸의 1/3만 덮어도 남김). keep = 묶음끼리 겹침 선을 긋지 않을 쌍
    prev = 앞 장에서 고른 색. 두 색이 비슷하게 섞인 칸은 앞 장 색을 그대로 둠(hold 0~1, 작을수록 잘 안 바뀜) → 무늬가 장마다 자글거리지 않게"""
    ss = r['ss']; full = np.full(r['w'] * r['h'], -1, int); full[r['hit']] = col; ln = np.zeros(r['w'] * r['h'], bool); ln[r['hit']] = line
    cut = lambda a: a.reshape(H, ss, W, ss).transpose(0, 2, 1, 3).reshape(H, W, ss * ss)
    C, LN, D, G = cut(full), cut(ln), cut(r['dep']), cut(r['grp']); cov = (C >= 0).sum(-1); ins = cov * 2 >= ss * ss if prev is None else cov >= ss * ss * np.where(prev >= 0, .5 - (1 - hold) * .3, .5 + (1 - hold) * .3)
    cnt = np.stack([(C == k).sum(-1) for k in range(C.max() + 1)], -1); best = cnt.argmax(-1); out = np.where(ins, best, -1)
    if prev is not None:
        q = np.clip(prev, 0, cnt.shape[-1] - 1); a = np.take_along_axis(cnt, q[..., None], -1)[..., 0]; stay = ins & (prev >= 0) & (prev < cnt.shape[-1]) & (a >= hold * cnt.max(-1)); out = np.where(stay, prev, out)
    lc = np.stack([((C == k) & LN).sum(-1) for k in range(C.max() + 1)], -1); m = lc.max(-1) * 3 >= ss * ss; out = np.where(ins & m, lc.argmax(-1), out)
    d = np.where(ins, np.where(C >= 0, D, -1e6).max(-1), -1e6)
    gc = np.stack([(G == k).sum(-1) for k in range(G.max() + 1)], -1).argmax(-1); gc[~ins] = -1
    # 겹침 선: 뒤에 있는 칸에 긋기
    big = np.zeros((H, W), bool); mid = np.zeros((H, W), bool); weak = np.zeros((H, W), bool); ng = max([G.max(), *[i for p in (*keep, *low) for i in p]]) + 2; no = np.zeros((ng, ng), bool)
    for a, b in keep: no[a, b] = no[b, a] = True
    lo = np.zeros_like(no)
    for a, b in low: lo[a, b] = lo[b, a] = True
    for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
        q = np.roll(d, (dy, dx), (0, 1)); gq = np.roll(gc, (dy, dx), (0, 1)); j = np.where(ins & (gq >= 0) & (gq != gc) & ~no[gc, gq], q - d, 0); big |= j > thr[1]; w_ = j > np.where(lo[gc, gq], .5, thr[0]); mid |= w_; weak |= w_ & (j <= thr[0]) & ~np.isin(out, pale) & ~np.isin(np.roll(out, (dy, dx), (0, 1)), pale)
    o = np.roll
    edge = ~ins & (o(ins, 1, 0) | o(ins, -1, 0) | o(ins, 1, 1) | o(ins, -1, 1))
    return out, ins, edge, big, mid & ~big, gc, ins & m, d, weak
