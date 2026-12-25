"""동화풍 마법 이펙트 엔진(2026-12-26 "너무 도형이다. 판타지 동화풍 마법 실감나게"): 흐름을 계산한 불·연기·물·빛 → 도트 장.
  크기는 모두 화면 도트(px). 빛 = Lay(진하기 → 색 띠), 끝에 번짐(bloom)을 얹고 한 장의 RGBA로. 저장은 ults.py"""
import ctypes, os, subprocess, math, numpy as np, cv2
HERE = os.path.dirname(os.path.abspath(__file__)); SO = os.path.join(HERE, 'flow.so')
if not os.path.exists(SO) or os.path.getmtime(SO) < os.path.getmtime(os.path.join(HERE, 'flow.c')): subprocess.check_call(['gcc', '-O3', '-march=native', '-ffast-math', '-fno-finite-math-only', '-shared', '-fPIC', os.path.join(HERE, 'flow.c'), '-o', SO, '-lm'])
L = ctypes.CDLL(SO); F = np.float32; fp = lambda a: a.ctypes.data_as(ctypes.c_void_p); cf = ctypes.c_float; ci = ctypes.c_int; cl = lambda x, a=0., b=1.: np.clip(x, a, b); ss = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(cl((x - a) / (b - a)))
H = lambda c: tuple(int(c[i:i + 2], 16) for i in (1, 3, 5)); rng = np.random.default_rng
def blur(a, s):
    if s <= 0: return a
    if s > 5: h, w = a.shape[:2]; k = max(2, int(s / 2.5)); q = cv2.resize(a, (max(2, w // k), max(2, h // k)), interpolation=cv2.INTER_AREA); return cv2.resize(cv2.GaussianBlur(q, (0, 0), s / k, borderType=cv2.BORDER_CONSTANT), (w, h), interpolation=cv2.INTER_LINEAR)
    return cv2.GaussianBlur(a, (0, 0), s, borderType=cv2.BORDER_CONSTANT)
def fbm(X, Y, z=0., pz=0, oct=4, gain=.55, seed=1):
    q = [np.ascontiguousarray(k, F) for k in np.broadcast_arrays(X, Y, z)]; o = np.empty(q[0].shape, F); L.fbm(fp(o), *[fp(k) for k in q], ci(q[0].size), ci(pz), ci(oct), cf(gain), ctypes.c_uint(seed)); return o
def grid(w, h): y, x = np.mgrid[0:h, 0:w].astype(F); return x + .5, y + .5
class Ramp:
    """진하기(0~1) → 색. stops = [(자리, '#색')…]. 바깥 어두운 빛깔에서 가운데 흰빛까지"""
    def __init__(s, *st, gamma=1.):
        t = np.linspace(0, 1, 512); s.lut = np.stack([np.interp(t, [a for a, _ in st], [H(c)[k] / 255 for _, c in st]) for k in range(3)], 1).astype(F)
    def __call__(s, t): return s.lut[(cl(np.nan_to_num(t)) * 511).astype(int)]
class Flow:
    """흐름 상자: v칸(성김) 위에 진하기 여러 겹을 실어 옮김"""
    def __init__(s, w, h, coarse=2, layers=1, wall=0): s.w, s.h, s.c = w, h, coarse; s.W, s.H = w // coarse, h // coarse; s.u = np.zeros((s.H, s.W), F); s.v = np.zeros_like(s.u); s.t = np.zeros((4, s.H, s.W), F); s.d = [np.zeros((h, w), F) for _ in range(layers)]; s.b = np.zeros((h, w), F); s.wall = wall; s.X, s.Y = grid(s.W, s.H); s.X *= coarse; s.Y *= coarse; s.gx, s.gy = grid(w, h)
    def push(s, fx, fy): s.u += fx; s.v += fy
    def step(s, dt=1., conf=.3, it=36, drag=.995, keep=(.98,), sub=0.):
        L.flow(fp(s.u), fp(s.v), fp(s.t), ci(s.W), ci(s.H), cf(dt), cf(conf), ci(it), ci(s.wall), cf(drag))
        for k in range(len(s.d)): L.carry(fp(s.b), fp(s.d[k]), ci(s.w), ci(s.h), fp(s.u), fp(s.v), ci(s.W), ci(s.H), cf(dt), cf(keep[k % len(keep)]), cf(sub)); s.d[k], s.b = s.b, s.d[k]
    def low(s, a): return cv2.resize(a, (s.W, s.H), interpolation=cv2.INTER_AREA)
    def at(s, x, y): x, y = np.ascontiguousarray(x / s.c, F), np.ascontiguousarray(y / s.c, F); a, b = np.empty_like(x), np.empty_like(x); L.sample(fp(s.u), ci(s.W), ci(s.H), fp(x), fp(y), fp(a), ci(x.size)); L.sample(fp(s.v), ci(s.W), ci(s.H), fp(x), fp(y), fp(b), ci(x.size)); return a * s.c, b * s.c
def dots(b, x, y, r, a): q = [np.ascontiguousarray(np.broadcast_to(k, np.shape(x)), F) for k in (x, y, r, a)]; L.dots(fp(b), ci(b.shape[1]), ci(b.shape[0]), *[fp(k) for k in q], ci(q[0].size)); return b
def lines(b, xa, ya, xb, yb, r, a, top=False): q = [np.ascontiguousarray(np.broadcast_to(k, np.shape(xa)), F) for k in (xa, ya, xb, yb, r, a)]; (L.linesmax if top else L.lines)(fp(b), ci(b.shape[1]), ci(b.shape[0]), *[fp(k) for k in q], ci(q[0].size)); return b
def glint(b, x, y, s, a):
    """네 갈래로 반짝이는 별빛"""
    x, y, s, a = [np.atleast_1d(np.asarray(k, F)) for k in np.broadcast_arrays(x, y, s, a)]
    lines(b, x - s, y, x + s, y, .55, a * .55); lines(b, x, y - s * 1.25, x, y + s * 1.25, .55, a * .55); lines(b, x - s * .45, y, x + s * .45, y, .9, a * .6); lines(b, x, y - s * .55, x, y + s * .55, .9, a * .6); dots(b, x, y, np.maximum(1, s * .22), a * 1.1); dots(b, x, y, np.maximum(1.4, s * .6), a * .22); return b
class Fr:
    """한 장: 미리 곱한 빛(rgb)과 비침(a)을 쌓음"""
    def __init__(s, w, h): s.W, s.H = w, h; s.w, s.h = w / 2, h / 2; s.rgb = np.zeros((h, w, 3), F); s.al = np.zeros((h, w), F)
    def light(s, I, ramp, gain=1., cover=1., steps=22, floor=.035):
        """빛 한 겹. I = 진하기(0~∞), cover = 뒤를 가리는 정도(1 = 빛만큼)"""
        t = 1 - np.exp(-np.maximum(0, I) * gain); 
        if steps: t = np.floor(t * steps + .5) / steps
        t = np.where(t < floor, 0, t); a = cl(t * 1.35) ** .85 * cover; c = ramp(t) * a[..., None]; s.rgb = s.rgb + c - s.rgb * c; s.al = 1 - (1 - s.al) * (1 - a); return s
    def solid(s, c, a): a = cl(a).astype(F); s.rgb = s.rgb * (1 - a[..., None]) + np.asarray(c, F) * a[..., None]; s.al = 1 - (1 - s.al) * (1 - a); return s
    def under(s, c, a): a = cl(a).astype(F) * (1 - s.al); s.rgb = s.rgb + np.asarray(c, F) * a[..., None]; s.al = s.al + a; return s
    def bloom(s, k=.55, r=(4, 12), ca=.8):
        g = sum(blur(s.rgb * s.al[..., None] ** .5, q) for q in r) * k; s.rgb = s.rgb + g - s.rgb * cl(g); s.al = 1 - (1 - s.al) * (1 - cl(g.max(-1) * ca)); return s
    @property
    def a(s): al = np.maximum(s.al, s.rgb.max(-1)); al = cl(al); c = cl(s.rgb / np.maximum(al, 1e-4)[..., None]); o = np.dstack([c, al]); o[al < .03] = 0; e = 10; m = np.ones_like(al); m[:e] *= np.linspace(0, 1, e)[:, None]; m[-e:] *= np.linspace(1, 0, e)[:, None] if s.fade_bottom else 1; m[:, :e] *= np.linspace(0, 1, e); m[:, -e:] *= np.linspace(1, 0, e); o[..., 3] *= m; return (o * 255 + .5).astype(np.uint8)
    fade_bottom = True
def loop(fr, k):
    """되풀이 이음: 뒤 k장을 앞 k장 앞에 녹여 붙임. fr = 진하기 묶음(장, …)"""
    n = len(fr) - k; out = [np.array(f) for f in fr[k:]]
    for i in range(k): w = (i + 1) / (k + 1); out[n - k + i] = out[n - k + i] * (1 - w) + fr[i] * w
    return out
def sheet(frames, path, bg=(24, 30, 52), cols=6, s=1.):
    a = [np.asarray(f.a if hasattr(f, 'a') else f) for f in frames]; h, w = a[0].shape[:2]; R = -(-len(a) // cols); O = np.zeros((R * h, cols * w, 3), F) + np.array(bg, F)
    for i, f in enumerate(a): y, x = i // cols * h, i % cols * w; k = f[..., 3:].astype(F) / 255; O[y:y + h, x:x + w] = O[y:y + h, x:x + w] * (1 - k) + f[..., :3] * k
    O = O.astype(np.uint8); O = cv2.resize(O, None, fx=s, fy=s, interpolation=cv2.INTER_AREA) if s != 1 else O; cv2.imwrite(path, O[..., ::-1]); return O.shape
