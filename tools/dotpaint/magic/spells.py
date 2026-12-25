"""마법 조각들: 불길·터짐·구름·고리·번개·발톱 결·물 왕관·광선·마법진·빛기둥·비눗방울·치유·균열·덩굴·천체. 모두 Fr(한 장)의 묶음을 돌려줌"""
from magic import *
import cairocffi as cairo
C = lambda *s: Ramp(*s)
RAMP = dict(
 bear=C((0, '#2a0f3a'), (.16, '#6a1f2a'), (.34, '#c8621a'), (.56, '#ffba42'), (.78, '#fff0b4'), (1, '#ffffff')), bison=C((0, '#2a1240'), (.16, '#6a2432'), (.34, '#b8603a'), (.56, '#f0ac68'), (.78, '#ffe8c4'), (1, '#ffffff')),
 dog=C((0, '#2a0a4a'), (.16, '#8a1038'), (.34, '#f0401c'), (.56, '#ffa030'), (.78, '#ffe88a'), (1, '#ffffff')), ant=C((0, '#34104a'), (.16, '#7a1c3a'), (.34, '#d85a1c'), (.56, '#ffb030'), (.78, '#ffeaa0'), (1, '#ffffff')),
 frog=C((0, '#140c56'), (.16, '#1a34a8'), (.34, '#1c86e8'), (.56, '#4ad8f4'), (.78, '#c4fbff'), (1, '#ffffff')), tiger=C((0, '#24106a'), (.16, '#7a1c9a'), (.34, '#f0441e'), (.54, '#ffa81e'), (.76, '#fff08a'), (1, '#ffffff')),
 fox=C((0, '#160c4a'), (.16, '#2b1fa0'), (.34, '#1f6fe0'), (.54, '#26d6c8'), (.76, '#b4fff0'), (1, '#ffffff')), snake=C((0, '#1a0c4e'), (.16, '#104a7a'), (.34, '#0f9a6a'), (.56, '#5af08a'), (.78, '#e4ffb8'), (1, '#ffffff')),
 rabbit=C((0, '#1c1060'), (.16, '#4632b8'), (.34, '#8a6cf0'), (.56, '#d4b0ff'), (.78, '#fff0fa'), (1, '#ffffff')), rooster=C((0, '#4a0c4a'), (.16, '#a81c3a'), (.34, '#ff6a1c'), (.54, '#ffc030'), (.76, '#fff4a4'), (1, '#ffffff')),
 crow=C((0, '#1a0838'), (.16, '#5a0f5a'), (.34, '#d8301c'), (.54, '#ff962a'), (.76, '#ffeb96'), (1, '#ffffff')), wolf=C((0, '#120c50'), (.16, '#2836b0'), (.34, '#4a7ef4'), (.56, '#94d0ff'), (.78, '#e8f8ff'), (1, '#ffffff')),
 eagle=C((0, '#160e60'), (.16, '#2440c8'), (.34, '#3a96ff'), (.56, '#8ae8ff'), (.78, '#fffbd0'), (1, '#ffffff')), bighorn=C((0, '#341050'), (.16, '#8a3a2a'), (.34, '#e08c1c'), (.56, '#ffd04a'), (.78, '#fff6c0'), (1, '#ffffff')),
 grasshopper=C((0, '#0e1c5a'), (.16, '#0f6a6a'), (.34, '#2cb84a'), (.56, '#a8f054'), (.78, '#fbffb4'), (1, '#ffffff')), monkey=C((0, '#3a0c50'), (.16, '#98203c'), (.34, '#f06a1c'), (.56, '#ffc23a'), (.78, '#fff2a8'), (1, '#ffffff')))
T3 = lambda a, b: C((0, a), (.42, b), (.8, '#fff8f0'), (1, '#ffffff'))
SPARK = dict(bear=T3('#2a6a2a', '#b4f05a'), bison=T3('#8a2a4a', '#ffa070'), dog=T3('#8a3a10', '#ffd84a'), ant=T3('#8a1c4a', '#ff6a7a'), frog=T3('#2a7a4a', '#a8ff8a'), tiger=T3('#1c4ac8', '#7ae0ff'), fox=T3('#6a1c9a', '#ff86dc'), snake=T3('#8a6a10', '#ffe06a'), rabbit=T3('#a87a1c', '#ffe27a'), rooster=T3('#a81c6a', '#ff9ac0'), crow=T3('#4a1ca8', '#c08aff'), wolf=T3('#5a4ab8', '#d8c8ff'), eagle=T3('#a88a10', '#fff06a'), bighorn=T3('#1c8a9a', '#a4fff4'), grasshopper=T3('#a81c7a', '#ff8ad0'), monkey=T3('#0f7a5a', '#6affc0'))
EARTH = ((.20, .13, .24), (.62, .46, .44), (1., .88, .72)); MIST = ((.34, .30, .62), (.78, .76, .98), (1., 1., 1.))
# ── 알갱이(빛가루) ──
class Motes:
    """흐름을 타고 떠다니는 빛가루. 줄(움직인 자취) + 일부는 별빛"""
    def __init__(s, seed=1): s.z = rng(seed); s.p = np.zeros((7, 0), F)      # x y vx vy life max size
    def add(s, x, y, vx, vy, life, size=1.): n = len(x); s.p = np.concatenate([s.p, np.stack([np.broadcast_to(np.asarray(k, F), (n,)) for k in (x, y, vx, vy, life, life, size)]).astype(F)], 1)
    def draw(s, b, flow=None, drag=.93, g=0., wob=.6, k=1., star=.22, tail=1., amp=1.4, sub=1):
        p = s.p
        if not p.shape[1]: return b
        if flow is not None: u, v = flow.at(p[0], p[1]); p[2] += (u - p[2]) * .5; p[3] += (v - p[3]) * .5
        n = p.shape[1]; p[2] = p[2] * drag + s.z.normal(0, wob, n); p[3] = p[3] * drag + g + s.z.normal(0, wob, n); x0, y0 = p[0] - p[2] * (tail - 1), p[1] - p[3] * (tail - 1); p[0] += p[2] * k; p[1] += p[3] * k; p[4] -= 1; q = cl(p[4] / p[5]); tw = .55 + .45 * np.sin(p[4] * 2.1 + p[5] * 7)
        a = amp * q ** .7 * tw; lines(b, x0, y0, p[0], p[1], np.maximum(.55, p[6] * .9), a); m = (np.arange(n) % 97) / 97 < star; m &= (q < .85) & (q > .1)
        if m.any(): glint(b, p[0][m], p[1][m], (4 + 7 * q[m]) * p[6][m], a[m] * .95)
        s.p = p[:, p[4] > 0]; return b
def light_smoke(d, col, k=1.7, dirx=.6):
    """구름 칠: 왼쪽 위에서 빛, 안쪽은 그늘. d = 진하기"""
    s = blur(d, 2.2); gy, gx = np.gradient(blur(d, 4.)); lam = cl(.52 + 3.2 * (gx * -dirx * -1 + gy * 1.0) * 1.0 + 0); lam = cl(.5 + 5.5 * (gx * dirx + gy * .9)); up = np.cumsum(blur(d, 5)[::1], 0); up = cl(up / (up.max() + 1e-4)); t = cl(lam * .85 + .28 * (1 - up)); t = np.floor(t * 9 + .5) / 9; a, b, c = [np.array(q, F) for q in col]; rgb = np.where((t < .5)[..., None], a + (b - a) * (t * 2)[..., None], b + (c - b) * (t * 2 - 1)[..., None]); return rgb, 1 - np.exp(-np.maximum(0, s) * k)
# ── 불·터짐·구름 ──
def blaze(R, S, w=360, h=440, n=16, seed=3, wide=.27, power=1., lift=.42, gain=1.05, once=False):
    f = Flow(w, h, 2, 1, wall=1); E = []; M = Motes(seed); cx = w / 2; z = rng(seed)
    for i in range(n + 24):
        for k in range(4):
            q = i + k / 4; on = 1. if not once else 1.5 * (1 - ss(i / n, .42, .66)); r = on * np.exp(-(np.abs(f.gx - cx) / (w * wide)) ** 3 - ((f.gy - h + 34) / 20) ** 2); N = fbm(f.gx / 34, f.gy / 34 - q * .6, q * .25, 0, 3, .6, seed); src = r * cl(N * 3.0 - 1.0); f.d[0] += src * .50 * power; e = f.low(f.d[0]); wob = fbm(f.X / 46, f.Y / 46 - q * .16, q * .12, 0, 2, .5, seed + 5) - .5; edge = (f.X - cx) / (w * .5)
            f.push(wob * 1.5 * cl(e * 2) + edge * .16 * cl(e), -np.minimum(e, 1.3) * lift * power); f.step(1., .5, 28, .972, (.962,), .003)
        if i >= 8: m = 9; M.add(cx + z.normal(0, w * wide * .6, m), h - 40 - z.uniform(0, h * .35, m), z.normal(0, 1, m), -2, z.uniform(8, 17, m), z.uniform(.7, 1.3, m))
        b = np.zeros((h, w), F); M.draw(b, f, g=-.5, k=2.2, tail=1.5)
        if once and i < n: E.append(np.stack([f.d[0] * (1 - ss(i / (n - 1), .70, 1)), b]))
        elif not once and i >= 20: E.append(np.stack([f.d[0], b]))
    out = []
    for e in (E if once else loop(E, 4)): r = Fr(w, h); I = e[0]; I = I + .5 * np.maximum(0, I - blur(I, 3)); r.light(I ** 1.15, R, gain, cover=1.0).light(e[1], S, 1.3, steps=0); r.bloom(.45, (5, 16)); out.append(r)
    return out
def boom(R, S, w=340, h=340, n=16, seed=4, power=1., smoke=.55, cy=.58, rise=.10, stars=70):
    """마법 터짐: 번쩍 → 빛이 뭉게뭉게 부풀다 → 색 연기와 별가루로 흩어짐"""
    f = Flow(w, h, 2, 2); z = rng(seed); M = Motes(seed); X, Y = w / 2, h * cy; out = []; dx, dy = f.X - X, f.Y - Y; rr = np.hypot(dx, dy) + 1; an = np.arctan2(dy, dx); lob = .55 + .9 * fbm(np.cos(an) * 2.1 + 5, np.sin(an) * 2.1, 0, 0, 3, .6, seed); GR = np.hypot(f.gx - X, f.gy - Y); GA = np.arctan2(f.gy - Y, f.gx - X); GL = .6 + .8 * fbm(np.cos(GA) * 2.6 + 3, np.sin(GA) * 2.6, .4, 0, 4, .6, seed + 1); a = z.uniform(0, 2 * np.pi, stars); v = z.uniform(4, 15, stars) * w / 340; M.add(X + np.cos(a) * 8, Y + np.sin(a) * 8, np.cos(a) * v, np.sin(a) * v - 1.5, z.uniform(8, n, stars), z.uniform(.7, 1.6, stars))
    for i in range(n):
        for k in range(4):
            q = i + k / 4
            if q < 2.2: src = np.exp(-(GR / (w * .085 * GL)) ** 2.4); f.d[0] += src * 1.15 * power; f.d[1] += src * .75; f.push(dx / rr * 3.5 * lob * np.exp(-(rr / (w * .17)) ** 2) * w / 340, dy / rr * 3.5 * lob * np.exp(-(rr / (w * .17)) ** 2) * w / 340)
            e = f.low(f.d[0]); wob = fbm(f.X / 40, f.Y / 40, q * .2, 0, 2, .5, seed + 7) - .5; f.push(wob * .5 * cl(e), -np.minimum(e, 1) * rise); f.step(1., .55, 26, .965, (.905, .965), .002)
        wn = ss(1 - np.maximum(GR / (w * .49), np.hypot((f.gx - X) / (w * .49), (f.gy - Y) / (h * (cy if cy < .5 else 1 - cy) * .98 + h * .16))), 0, .30); r = Fr(w, h); t = i / (n - 1); I = f.d[0] * wn; I = I + .7 * np.maximum(0, I - blur(I, 3)); sm = np.maximum(0, f.d[1]) * wn * smoke * ss(t, .05, .35) * (1 - ss(t, .72, 1)); g = R.lut; c, al = light_smoke(sm, (g[30], g[150], g[250]), 1.5); r.solid(c, al * .86 * (1 - ss(t, .75, 1)))
        ry = .30 + 1.1 * fbm(np.cos(GA) * 7 + 2, np.sin(GA) * 7, i * .4, 0, 3, .65, seed + 8) ** 2 * 2; fl = np.exp(-(GR / (w * (.17 + .13 * i) * ry)) ** 1.3) * (3.4 if i == 0 else 1.6 if i == 1 else .5 if i == 2 else 0) * wn; r.light(I ** 1.15 * (1 - ss(t, .7, 1)) + fl, R, 1.7); b = np.zeros((h, w), F); M.draw(b, None, drag=.88, g=.22, wob=.25, tail=1.6, star=.4); r.light(b, S, 1.5, steps=0); r.bloom(.5, (5, 18)); out.append(r)
    return out
def cloud(col, w=340, h=208, n=14, seed=5, glow=None, S=None, spread=1., dens=1., both=True):
    """땅에서 피어나는 뭉게구름(먼지·달가루·둔갑 연기)"""
    f = Flow(w, h, 2, 1, wall=1); z = rng(seed); out = []; X = w / 2; M = Motes(seed)
    if S: k = 26; M.add(X + z.normal(0, w * .13, k), h - 30 - z.uniform(0, 30, k), z.normal(0, 5, k) * w / 340, -z.uniform(1.5, 7, k), z.uniform(7, n, k), z.uniform(.7, 1.3, k))
    for i in range(n):
        for k in range(4):
            q = i + k / 4
            if q < 3: N = fbm(f.gx / 22, f.gy / 22, q * .5, 0, 3, .6, seed); f.d[0] += np.exp(-((f.gx - X) / (w * .17)) ** 2 - ((f.gy - h + 30) / 24) ** 2) * cl(N * 3 - .9) * .5 * dens; s_ = np.sign(f.X - X); e = np.exp(-((f.X - X) / (w * .22)) ** 2 - ((f.Y - h + 34) / 34) ** 2); f.push((f.X - X) / (w * .2) * 1.9 * e * spread * w / 340, -1.05 * e)
            e = f.low(f.d[0]); wob = fbm(f.X / 34, f.Y / 34, q * .25, 0, 2, .5, seed + 3) - .5; f.push(wob * .55 * cl(e), -.10 * cl(e)); f.step(1., .5, 24, .955, (.982,), .0015)
        t = i / (n - 1); fade = 1 - ss(t, .55, 1); d = f.d[0] * (.55 + .9 * fbm(f.gx / 15, f.gy / 15 + i * .1, i * .12, 0, 3, .55, seed + 9)); r = Fr(w, h); r.fade_bottom = False; lo = ss(h - 6 - f.gy - 16 * fbm(f.gx / 18, f.gy * 0, i * .1, 0, 2, .5, seed + 12) - 5 * ((f.gx - X) / (w * .3)) ** 2, 0, 22); wn = cl((w * .5 - np.abs(f.gx - X) - 6 - 22 * fbm(f.gy / 16, f.gx * 0 + 4, i * .1, 0, 2, .5, seed + 15)) / (w * .10)) * cl((f.gy - 5 - 16 * fbm(f.gx / 18, f.gy * 0 + 2, i * .1, 0, 2, .5, seed + 16)) / (h * .16)); d = d * lo * wn; c, a = light_smoke(d * 1.5, col, 1.9); r.solid(c, a * fade)
        if glow is not None: r.light(blur(np.maximum(0, d - .25), 2) * fade * .8, glow, 1.)
        if S: b = np.zeros((h, w), F); M.draw(b, None, drag=.9, g=.15, tail=1.4); r.light(b, S, 1.3, steps=0); r.bloom(.4, (4, 10))
        out.append(r)
    return out
# ── 고리·물 ──
def ringwall(R, S, w=660, h=280, n=14, seed=6, fl=.33, tall=80, r0=.09, water=False, motes=50, peaks=9, wide=.5, gain=1., rocks=0, rock=None):
    """땅에서 둥글게 솟는 벽: 빛이면 너울대는 불꽃 장막, 물이면 갈라지고 흩어지는 물벽. 뒤 벽 → 바닥 물결 → 앞 벽"""
    x, y = grid(w, h); X, Y = w / 2, h - (w * wide - 30) * fl - 14; z = rng(seed); M = Motes(seed); a = z.uniform(0, 2 * np.pi, motes); v = z.uniform(4, 12, motes) * w / 660; M.add(X + np.cos(a) * w * r0 * 1.6, Y + np.sin(a) * w * r0 * fl, np.cos(a) * v, np.sin(a) * v * fl - z.uniform(2, 8.5, motes) * tall / 80, z.uniform(7, n, motes), z.uniform(.6, 1.4, motes)); out = []; rp = np.hypot(x - X, (y - Y) / fl); an = np.arctan2((y - Y) / fl, x - X); cs, sn = np.cos(an), np.sin(an)
    for i in range(n):
        t = (i + .6) / n; e = 1 - (1 - t) ** 2.1; Rr = w * r0 + (w * wide - 30 - w * r0) * e; g = tall * np.sin(np.pi * min(1, t * 1.04 + .06)) ** .7; q = Fr(w, h); q.fade_bottom = False; life = (1 - ss(t, .66, 1))
        def wall(front):
            Xn = (x - X) / Rr; v0 = cl((Y + (Rr * fl if front else -Rr * fl * .3) - y) / (g * 1.6 + 1)); Xn = Xn / (1 + .13 * v0 * (1.4 if water else .5)); on = np.abs(Xn) < 1; A = np.arccos(cl(Xn, -1, 1)) * (1 if front else -1); ca, sa = np.cos(A), np.sin(A); yb = Y + Rr * fl * sa; big = fbm(ca * 1.9 + 4, sa * 1.9, t * .8, 0, 2, .5, seed); pk = fbm(ca * peaks * .55 + 9, sa * peaks * .55, t * .9, 0, 2, .5, seed + 1); Ht = g * (.30 + 1.5 * cl(big - .2) * (.35 + 1.25 * cl(pk * 1.8 - .4))) + 2; v = (yb - y) / Ht; sway = .16 * np.sin(v * 3 + t * 7 + A * 3)
            tx = fbm(ca * 9 + sway, sa * 9, v * (.95 if water else 1.25) - t * (4.2 if water else 5.5), 0, 5, .58, seed + 2); edge = cl(1 - np.abs(Xn)) ** .5; th = (1.22 - 1.02 * v) + (tx - .5) * 2.1; m = on & (v > -.04) & (v < 1.9)
            if water:
                b = ss(th, .30, .46) * m; foam = np.exp(-((th - .40) / .11) ** 2) * m; rid = cl((tx - .46) * 4.2); tt = cl(.16 + .26 * rid + .24 * v + (.10 if front else -.03) + .16 * (1 - edge)); q.solid(R(np.floor(tt * 16) / 16), b * (.62 if front else .50) * life); q.light((foam * 1.1 + ss(rid, .6, 1) * b * .55) * life, R, 1.4, cover=.9)
            else: I = np.maximum(0, th - .28) ** 1.5 * m * (1 - .55 * v) * (1.0 + .5 * (1 - edge)); q.light(I * life * (1.25 if front else .8) * gain, R, 1.25, cover=.92)
        wall(False)
        nz = fbm(cs * 5, sn * 5, rp / 70 - t * 3, 0, 4, .6, seed + 3); Rn = Rr * (1 + .06 * (nz - .5)); rip = np.exp(-((rp - Rn) / (5 + 10 * (1 - t))) ** 2) * .8 * (.4 + nz) + sum(np.exp(-((rp - Rn * k) / (4 + 5 * (1 - t))) ** 2) * m_ * cl(nz * 2.4 - .7) for k, m_ in ((.82, .5), (.62, .4), (.42, .3))) + np.where(rp < Rn, cl(nz * 2.4 - 1.0) * .35 * (rp / Rn) ** 2, 0); q.light(rip * (1 - t) ** .6 * gain, R, 1.3, cover=.85)
        wall(True)
        if rocks: q.solid(*rubble(w, h, X, Y, i + .7, rocks, w * r0 * 1.4, fl, tall, seed, life, *((rock,) if rock else ())))
        b = np.zeros((h, w), F); M.draw(b, None, drag=.94, g=.85 * tall / 80 if water else .25, wob=.2, tail=1.5, star=.35); q.light(b, S if not water else R, 1.6, steps=0); q.bloom(.42, (4, 14)); out.append(q)
    return out

# ── 번개·결(발톱·베기·바람)·광선 ──
def zig(z, p, q, rough, depth):
    P = np.array([p, q], F)
    for k in range(depth): m = (P[:-1] + P[1:]) / 2; d = P[1:] - P[:-1]; nrm = np.stack([-d[:, 1], d[:, 0]], 1); m = m + nrm * z.normal(0, rough, len(m))[:, None]; o = np.empty((len(P) * 2 - 1, 2), F); o[::2], o[1::2] = P, m; P = o
    return P
def bolt(R, S, w=220, h=560, n=9, seed=2, flash=True):
    """벼락: 굵은 줄기 + 갈래 + 바닥에 닿아 튀는 빛. 두 번 번쩍이고 잔빛이 남음"""
    out = []; z0 = rng(seed); M = Motes(seed); x, y = grid(w, h); a = z0.uniform(np.pi, 2 * np.pi, 34); v = z0.uniform(3, 11, 34); M.add(w / 2 + np.cos(a) * 5, np.full(34, h - 22), np.cos(a) * v, np.sin(a) * v, z0.uniform(4, n, 34), z0.uniform(.7, 1.3, 34)); path = None
    for i in range(n):
        if i in (0, 3): sd = seed * 10 + i; z = rng(sd); path = zig(z, (w * z.uniform(.38, .66), -10), (w / 2, h - 24), .085, 7); Br = []
        if i in (0, 3):
            for k in z.integers(8, len(path) - 12, 5): d = path[k + 3] - path[k]; an = np.arctan2(d[1], d[0]) + z.choice([-1, 1]) * z.uniform(.35, .9); ln = z.uniform(60, 150); Br.append(zig(z, path[k], path[k] + np.array([np.cos(an), np.sin(an)]) * ln, .2, 5))
        po = [2.6, 2.2, 1.1, 2.4, 1.7, 1.0, .6, .34, .15][i] if n == 9 else 2 * (1 - i / n); q = Fr(w, h); q.fade_bottom = False; b = np.zeros((h, w), F); jit = path + rng(seed + i).normal(0, 1.1, path.shape).astype(F); W_ = 2.5 * po ** .4
        lines(b, jit[:-1, 0], jit[:-1, 1], jit[1:, 0], jit[1:, 1], W_, 2.4 * po ** .5, top=True); c = np.zeros((h, w), F); lines(c, jit[:-1, 0], jit[:-1, 1], jit[1:, 0], jit[1:, 1], W_ * 3.4, .62 * po ** .6, top=True); b += c
        for B in Br: k = np.linspace(1, .15, len(B) - 1); lines(b, B[:-1, 0], B[:-1, 1], B[1:, 0], B[1:, 1], W_ * .42 * k + .5, 1.5 * po ** .5 * k, top=True)
        b += np.exp(-((x - w / 2) / 62) ** 2 - ((y - h + 24) / 15) ** 2) * .8 * po ** .8; q.light(b, R, 1.3); c = np.zeros((h, w), F); M.draw(c, None, drag=.94, g=.7, wob=.2, tail=1.7, star=.4); q.light(c, S, 1.5, steps=0); q.bloom(.6, (5, 20)); out.append(q)
    return out
def ribbon(R, S, w, h, path, n=12, width=15, seed=1, life=.34, twin=(0,), motes=60, grav=.12, hold=.90, curl=.55, gain=1.15, blow=.9, core=1.):
    """휘두른 자국: 달려가는 머리가 빛을 뿌리고 → 자국이 불꽃처럼 일렁이다 풀려 사라짐. twin = 나란한 줄(길에 수직으로 밀린 거리)"""
    z = rng(seed); out = []; M = Motes(seed); U = np.linspace(0, 1, 121); P = np.array([path(u) for u in U], F); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True) + 1e-6; Nn = np.stack([-T[:, 1], T[:, 0]], 1); f = Flow(w, h, 2, 1); prof = np.sin(np.pi * cl(U * .97 + .015)) ** .6; tw = [P + Nn * (k * (.35 + .65 * prof))[:, None] for k in twin]; sub = 4
    for i in range(n):
        for k in range(sub):
            a, b_ = cl((i + k / sub) / n / life), cl((i + (k + 1) / sub) / n / life); ea, eb = a ** .85, b_ ** .85
            if eb > ea:
                ja, jb = int(ea * 120), min(120, int(eb * 120) + 1); d = np.zeros((h, w), F); m = np.zeros((f.H, f.W), F)
                for Q in tw: q = Q[ja:jb + 1]; pr = prof[ja:jb + 1]; lines(d, q[:-1, 0], q[:-1, 1], q[1:, 0], q[1:, 1], width * .5 * pr[:-1] + 1, 1.5, top=True); lines(m, q[:-1, 0] / 2, q[:-1, 1] / 2, q[1:, 0] / 2, q[1:, 1] / 2, width * .5 * pr[:-1] + 3, 1., top=True)
                N = fbm(f.gx / 11, f.gy / 11, i + k * .2, 0, 3, .6, seed); f.d[0] = np.maximum(f.d[0], d * (.45 + 1.1 * N)); tx, ty = T[(ja + jb) // 2]; f.push(m * tx * blow * 1.6, m * ty * blow * 1.6)
                if k % 2 == 0: 
                    for Q in tw: c_ = max(2, motes // (len(tw) * 8)); e = Q[jb]; M.add(e[0] + z.normal(0, width * .5, c_), e[1] + z.normal(0, width * .5, c_), tx * z.uniform(1, 12, c_) + z.normal(0, 2.5, c_), ty * z.uniform(1, 12, c_) + z.normal(0, 2.5, c_), z.uniform(4, n, c_), z.uniform(.7, 1.4, c_))
            e = f.low(f.d[0]); wob = fbm(f.X / 26, f.Y / 26, i * .5 + k * .12, 0, 2, .5, seed + 3) - .5; wob2 = fbm(f.X / 26, f.Y / 26, i * .5 + k * .12, 0, 2, .5, seed + 7) - .5; f.push(wob * curl * cl(e), wob2 * curl * cl(e) - .10 * cl(e)); f.step(1., .5, 22, .95, (hold ** .5 if b_ < 1 else hold,), .003)
        t = (i + 1) / n; q = Fr(w, h); I = f.d[0]; I = I + .8 * np.maximum(0, I - blur(I, 3)); co = np.zeros((h, w), F); hd, tl = cl(t / life) ** .85, cl((t - life * .7) / .42); ja, jb = int(tl * 120), int(hd * 120)
        if jb - ja > 2:
            for Q in tw: s_ = Q[ja:jb + 1]; g = np.linspace(0, 1, len(s_)) ** .7; lines(co, s_[:-1, 0], s_[:-1, 1], s_[1:, 0], s_[1:, 1], width * .20 * prof[ja:jb] * (1 - tl * .6) + .6, 2.0 * core * (g[:-1] * .8 + .2) * (1 - tl) ** .6, top=True)
        q.light(I ** 1.15 * (1 - ss(t, .78, 1)), R, gain); q.light(co, R, 1.5); c = np.zeros((h, w), F); M.draw(c, None, drag=.88, g=grav, wob=.35, tail=1.6, star=.35); q.light(c, S, 1.5, steps=0); q.bloom(.5, (4, 16)); out.append(q)
    return out
def arc(cx, cy, rx, ry, a0, a1): return lambda u: (cx + rx * math.cos(math.radians(a0 + (a1 - a0) * u)), cy + ry * math.sin(math.radians(a0 + (a1 - a0) * u)))
def beam(R, S, w=1120, h=220, n=12, seed=3, TH=(3, 6, 60, 82, 88, 84, 78, 66, 46, 26, 12, 5)):
    """빛줄기: 가늘게 겨눔 → 굵은 빛의 강이 소용돌이치며 뻗음 → 실처럼 가늘어짐"""
    x, y = grid(w, h); out = []; M = Motes(seed); z = rng(seed); Y = h / 2
    for i in range(n):
        T = TH[i]; q = Fr(w, h); wa = fbm(x / 120 - i * 1.5, y / 60, i * .2, 0, 3, .55, seed) - .5; yy = y - Y + wa * T * .5; f = fbm(x / 95 - i * 2.3, yy / 13, i * .35, 0, 5, .6, seed + 1); f2 = fbm(x / 210 - i * 2.9, yy / 30, i * .2, 0, 3, .55, seed + 2); hd = cl(x / 60) ** .6; r = np.abs(yy) / (T * hd + .5); I = np.exp(-(r / .40) ** 2) * (.9 + 2.6 * (f - .5)) + np.maximum(0, 1.10 - r + (f - .5) * 2.4) * cl(f2 * 2.4 - .5) * .8; I *= cl(1.5 - r * .95)
        if T < 10: I = np.exp(-(np.abs(y - Y) / T) ** 1.4) * 1.5
        I += np.exp(-np.hypot(x - 26, y - Y) / (T * .38 + 5)) * 1.8; q.light(np.maximum(0, I) * cl((w - x) / 40), R, 1.15); b = np.zeros((h, w), F)
        if T > 20: m = 40; M.add(z.uniform(20, w, m), Y + z.normal(0, T * .55, m), z.uniform(14, 34, m), z.normal(0, 3.4, m), z.uniform(3, 7, m), z.uniform(.7, 1.5, m))
        M.draw(b, None, drag=.95, wob=.6, tail=1.5, star=.25); q.light(b, S, 1.5, steps=0); q.bloom(.5, (6, 20)); out.append(q)
    return out
# ── 마법진·빛기둥·방울·치유 ──
def ink_mask(w, h, draw, k=1):
    s = cairo.ImageSurface(cairo.FORMAT_A8, w * k, h * k); c = cairo.Context(s); c.scale(k, k); c.set_line_cap(cairo.LINE_CAP_ROUND); c.set_line_join(cairo.LINE_JOIN_ROUND); draw(c); s.flush(); a = np.frombuffer(bytes(s.get_data()), np.uint8).reshape(h * k, s.get_stride())[:, :w * k].astype(F) / 255; return cv2.resize(a, (w, h), interpolation=cv2.INTER_AREA) if k > 1 else a.copy()
def leaf(c, x, y, a, L_, wd=.34, fill=True): c.save(); c.translate(x, y); c.rotate(a); c.move_to(0, 0); c.curve_to(L_ * .3, -L_ * wd, L_ * .75, -L_ * wd * .8, L_, 0); c.curve_to(L_ * .75, L_ * wd * .8, L_ * .3, L_ * wd, 0, 0); (c.fill if fill else c.stroke)(); c.restore()
def star(c, x, y, r, k=5, a0=-math.pi / 2, q=.42): [(c.line_to if i else c.move_to)(x + (r if i % 2 == 0 else r * q) * math.cos(a0 + math.pi * i / k), y + (r if i % 2 == 0 else r * q) * math.sin(a0 + math.pi * i / k)) for i in range(k * 2)]; c.close_path(); c.fill()
def crescent(c, x, y, r, a=0.): c.save(); c.translate(x, y); c.rotate(a); c.arc(0, 0, r, .55, 2 * math.pi - .55); c.arc_negative(r * .42, 0, r * .74, 2 * math.pi - .82, .82); c.close_path(); c.fill(); c.restore()
def mandala(kind, D=560):
    """위에서 본 마법진: 덩굴 고리 + 꽃잎 + 달·별. 종마다 가운데 꽃 모양이 다름. (가는 선, 빛나는 점) 두 겹"""
    z = rng(abs(hash_(kind)) % 9999); petals = {0: 8, 1: 6, 2: 5, 3: 7}[hash_(kind) % 4]; m = D / 2
    def A(c):
        c.translate(m, m); R_ = m - 16
        for r, lw in ((1, 3.4), (.955, 1.4), (.70, 2.2), (.672, 1.1), (.30, 1.6)): c.set_line_width(lw); c.arc(0, 0, R_ * r, 0, 7); c.stroke()
        c.set_line_width(2.2); pts = [(R_ * (.83 + .055 * math.sin(t * 16)) * math.cos(t), R_ * (.83 + .055 * math.sin(t * 16)) * math.sin(t)) for t in np.linspace(0, 2 * math.pi, 400)]; c.move_to(*pts[0]); [c.line_to(*p) for p in pts[1:]]; c.stroke()
        for k in range(32): t = 2 * math.pi * (k + .25) / 32; r = R_ * (.83 + .055 * math.sin(t * 16)); leaf(c, r * math.cos(t), r * math.sin(t), t + (.9 if k % 2 else -.9) + (0 if k % 2 else 0), R_ * .085, .36)
        for k in range(petals):
            t = 2 * math.pi * k / petals; c.set_line_width(2.4); c.save(); c.rotate(t); c.move_to(R_ * .10, 0); c.curve_to(R_ * .26, -R_ * .26, R_ * .52, -R_ * .20, R_ * .655, 0); c.curve_to(R_ * .52, R_ * .20, R_ * .26, R_ * .26, R_ * .10, 0); c.stroke(); c.set_line_width(1.3); c.move_to(R_ * .17, 0); c.curve_to(R_ * .28, -R_ * .13, R_ * .44, -R_ * .11, R_ * .55, 0); c.curve_to(R_ * .44, R_ * .11, R_ * .28, R_ * .13, R_ * .17, 0); c.stroke(); c.restore()
            t2 = t + math.pi / petals; x, y = R_ * .56 * math.cos(t2), R_ * .56 * math.sin(t2); crescent(c, x, y, R_ * .062, t2) if k % 2 else star(c, x, y, R_ * .075, 5, t2)
        star(c, 0, 0, R_ * .15, petals, -math.pi / 2, .5)
    return ink_mask(D, D, A, 2)
def hash_(s): return sum(ord(c) * (i * 31 + 7) for i, c in enumerate(s))
def rune(R, S, kind, w=440, h=172, n=18, fade=3, disc_=1.):
    """발밑 마법진: 빛 덩굴이 한 바퀴 그려지며 피어나고, 천천히 돌며 빛가루가 오름"""
    D = 560; G = mandala(kind, D); x, y = grid(w, h); X, Y = w / 2, h / 2 + 8; dx, dy = (x - X) / (w / 2 - 12) * (D / 2 - 6), (y - Y) / (h / 2 - 16) * (D / 2 - 6); r = np.hypot(dx, dy); an = np.arctan2(dy, dx); out = []; M = Motes(5); z = rng(3); soft = blur(G, 5)
    for i in range(n):
        ro = i * .022; g = cl((i + 1.6) / 5); c, s_ = math.cos(ro), math.sin(ro); mx, my = (dx * c - dy * s_) + D / 2, (dx * s_ + dy * c) + D / 2; L_ = cv2.remap(G, mx.astype(F), my.astype(F), cv2.INTER_AREA if False else cv2.INTER_LINEAR); B = cv2.remap(soft, mx.astype(F), my.astype(F), cv2.INTER_LINEAR); sw = ((an + np.pi * .5) % (2 * np.pi)) / (2 * np.pi); rev = (ss(g * 1.35 - sw, -.02, .30) * (1 if g >= 1 else ss(sw, 0, .06 + .0001) * (1 - g) + g)) * ss(D / 2 * (.30 + .85 * g) - r, 0, 40); hd = np.exp(-((g * 1.35 - sw - .05) / .05) ** 2) * (g < 1) * (r < D / 2) * (r > D * .28); N = fbm(dx / 60, dy / 60, i * .35, 0, 3, .6, 4); pul = .75 + .7 * N
        fd = cl((n - i) / (fade + 1)) if fade else 1.; rev = rev * fd; I = (L_ * 1.35 + B * .7) * rev * pul + hd * L_ * 2.2 + hd * .10; disc = disc_ * np.where(r < D / 2 - 8, 1, 0) * rev * (.10 + .20 * cl(N * 2 - .7) + .22 * np.exp(-(r / (D * .16)) ** 2)); q = Fr(w, h); q.solid(np.broadcast_to(R(np.array(.10)), (h, w, 3)) * .55, np.where(r < D / 2 - 6, .42 * disc_, 0) * rev); q.light(I + disc, R, 1.25, cover=.95); a = z.uniform(0, 2 * np.pi, 5); rr = (w / 2 - 20) * z.uniform(.4, 1, 5); M.add(X + np.cos(a) * rr, Y + np.sin(a) * rr * h / w * .9, 0, -z.uniform(1, 2.6, 5), z.uniform(6, 11, 5), z.uniform(.6, 1.1, 5)); b = np.zeros((h, w), F); M.draw(b, None, drag=.98, wob=.2, tail=1.6, star=.35); q.light(b, S, 1.4, steps=0); q.bloom(.5, (3, 11)); out.append(q)
    return out
def aura(R, S, w=250, h=420, n=14, seed=3, power=1.):
    """발밑에서 솟는 빛: 비단 같은 빛줄기 + 하늘하늘한 결 + 별가루(되풀이)"""
    f = Flow(w, h, 2, 1, wall=1); E = []; M = Motes(seed); z = rng(seed); x, y = grid(w, h); X = w / 2
    for i in range(n + 18):
        for k in range(3):
            q = i + k / 3; N = fbm(f.gx / 13, f.gy / 40 - q * .4, q * .3, 0, 3, .6, seed); f.d[0] += np.exp(-(np.abs(f.gx - X) / (w * .33)) ** 4 - ((f.gy - h + 22) / 14) ** 2) * cl(N * 3.4 - 1.5) * .5 * power; e = f.low(f.d[0]); wob = fbm(f.X / 50, f.Y / 70 - q * .1, q * .1, 0, 2, .5, seed + 3) - .5; f.push(wob * .45, -np.minimum(e, .6) * .55 - .05 * (np.abs(f.X - X) < w * .36)); f.step(1., .22, 22, .97, (.970,), .002)
        m = 6; M.add(X + z.uniform(-w * .34, w * .34, m), h - z.uniform(14, h * .5, m), 0, -z.uniform(2, 6, m), z.uniform(8, 18, m), z.uniform(.6, 1.3, m)); b = np.zeros((h, w), F); M.draw(b, None, drag=.99, wob=.25, g=-.05, tail=2.2, star=.3)
        if i >= 14: E.append(np.stack([f.d[0], b]))
    out = []
    for i, e in enumerate(loop(E, 4)):
        u = 1 - y / h; ph = 2 * np.pi * i / n; ed = np.abs(x - X) / (w * (.40 - .07 * u)); sh = fbm(x / 9 + .6 * np.sin(ph), np.full_like(x, 3.), .5 * np.cos(ph) + 1, 0, 3, .6, seed + 6); sha = cl(1 - ed ** 3) * cl(sh * 2.6 - .85) * (1 - u) ** 1.1 * .55 + np.exp(-(ed / .45) ** 2) * (1 - u) ** 1.7 * .42; q = Fr(w, h); q.fade_bottom = False; q.light(sha + e[0] * .9, R, 1.1, cover=.72); q.light(e[1], S, 1.4, steps=0); q.bloom(.45, (4, 14)); out.append(q)
    return out
def bubble(R, S, w=300, h=260, n=16, seed=2):
    """무지갯빛 비눗방울 보호막: 테가 밝고 속은 맑으며 겉에 물결무늬가 흐름. 차오르고 → 일렁이고 → 별가루로 톡"""
    x, y = grid(w, h); X, Y, rx, ry = w / 2, h - 40, w / 2 - 18, h - 60; out = []; M = Motes(seed); z = rng(seed); IR = C((0, '#ff9ad8'), (.25, '#ffd890'), (.5, '#a8ffd0'), (.75, '#90c8ff'), (1, '#d8a0ff'))
    for i in range(n):
        t = i / (n - 1); g = ss(t, -.05, .24); po = ss(t, .80, 1); s_ = g * (1 + .035 * math.sin(i * 1.5) * (1 - t)); u, v = (x - X) / (rx * s_ + 1), (y - Y) / (ry * s_ + 1); r = np.hypot(u, v); up = ss(-v, -.06, .02); Z = np.sqrt(cl(1 - r * r)); m = (r < 1) * up; fr = (1 - Z) ** 2.2; fl = fbm(u / (Z + .5) * 1.5, v / (Z + .5) * 1.5 - t * 1.3, t * 1.4, 0, 4, .55, seed); fl = fbm(u * 1.6 + fl * 1.8, v * 1.6 - fl * 1.5, t, 0, 3, .55, seed + 1); band = .5 + .5 * np.sin(fl * 19 + r * 4)
        q = Fr(w, h); q.fade_bottom = False; k = 1 - po; q.solid(IR((fl * 1.7 + r * .5) % 1), m * (.07 + .34 * fr + .16 * band * cl(r * 1.4 - .2)) * k); q.light(m * (fr * 1.15 + np.exp(-((r - .965) / .022) ** 2) * 1.2 + band ** 6 * .22) * k, R, 1.2, cover=.85); sp = np.exp(-(((u + .44) / .15) ** 2 + ((v + .66) / .085) ** 2) ** 1.6) * 1.5 + np.exp(-(((u + .60) / .05) ** 2 + ((v + .42) / .05) ** 2)) + np.exp(-(((u - .52) / .16) ** 2 + ((v + .22) / .05) ** 2)) * .35; q.light(sp * m * k, C((0, '#ffffff'), (1, '#ffffff')), 1.2, cover=.8, steps=0)
        base = np.exp(-((np.hypot(u, (y - Y) / (ry * .16)) - .98) / .07) ** 2) * g * k; q.light(base * .9, R, 1.2)
        if i == n - 4: a = z.uniform(np.pi, 2 * np.pi, 60); M.add(X + np.cos(a) * rx, Y + np.sin(a) * ry, np.cos(a) * 3, np.sin(a) * 3 - .5, z.uniform(3, 6, 60), z.uniform(.7, 1.3, 60))
        a = z.uniform(np.pi, 2 * np.pi, 3); M.add(X + np.cos(a) * rx * .97 * g, Y + np.sin(a) * ry * .97 * g, 0, -.6, z.uniform(3, 6, 3), z.uniform(.7, 1.2, 3)); b = np.zeros((h, w), F); M.draw(b, None, drag=.95, wob=.2, star=.6); q.light(b, S, 1.5, steps=0); q.bloom(.4, (3, 10)); out.append(q)
    return out
def bless(R, S, w=230, h=300, n=17, seed=4, petals='leaf'):
    """축복: 빛 리본 두 줄이 몸을 감아 오르고, 꽃잎·잎이 돌며 별가루가 내림"""
    z = rng(seed); out = []; M = Motes(seed); X, Y = w / 2, h - 30; K = 11; pa = z.uniform(0, 6.28, K); pv = z.uniform(.18, .30, K); ph = z.uniform(0, .5, K); ps = z.uniform(9, 15, K); x, y = grid(w, h)
    for i in range(n):
        t = i / (n - 1); q = Fr(w, h); q.fade_bottom = False; k = 1 - ss(t, .72, 1); F1 = np.zeros((h, w), F); F0 = np.zeros((h, w), F)
        for j in range(2):
            u = np.linspace(0, 1, 90); hd = min(1, t * 1.75); tl = cl((t - .42) * 1.7); u = tl + (hd - tl) * u; A = u * 8.2 + j * np.pi + t * 1.6; rr = (w * .36) * (1 - .30 * u); px, py, pz = X + np.cos(A) * rr, Y - u * (h - 78) + np.sin(A) * rr * .30, np.sin(A); W_ = np.sin(np.pi * np.linspace(.02, 1, 90)) ** .5
            for o_ in np.linspace(-1, 1, 13):
                yy = py + o_ * (13 * np.abs(np.cos(A * .5 + j)) + 2) * W_; sh = W_ * (.22 + .75 * (.5 + .5 * np.sin(A * 3 + o_ * 5 + t * 9)) ** 2) * (1 - .45 * abs(o_)); 
                for buf, m in ((F1, pz >= -.05), (F0, pz < -.05)): mm = m[:-1]; lines(buf, px[:-1][mm], yy[:-1][mm], px[1:][mm], yy[1:][mm], .95, sh[:-1][mm], top=True)
        rg_ = np.exp(-((np.hypot((x - X) / (w * .42), (y - Y) / (w * .42 * .30)) - min(1, t * 3 + .3)) / .06) ** 2) * (1 - ss(t, .3, .9)); q.light(F0 * .6 * k + rg_ * .9, R, 1.2); q.light(F1 * 1.25 * k, R, 1.3)
        def P(c):
            for a, v, s0, sz in zip(pa, pv, ph, ps):
                e = (t - s0 * .6) / .75
                if 0 < e < 1: r_ = w * .38 * (1 - .2 * e); xx, yy = X + math.cos(a + e * 5) * r_, Y - e * (h - 70) * (.7 + v) + math.sin(a + e * 5) * r_ * .28; c.set_source_rgba(1, 1, 1, math.sin(math.pi * e) ** .5); (heart_ if petals == 'heart' else star if petals == 'star' else leaf)(c, xx, yy, *((sz * .62,) if petals in ('heart', 'star') else (a + e * 9, sz, .36)))
        q.light(ink_mask(w, h, P, 2) * 1.5, S, 1.1, steps=0, cover=1.); m = 5; M.add(X + z.uniform(-w * .4, w * .4, m), Y - z.uniform(0, h * .7, m), 0, z.uniform(-1.6, .4, m), z.uniform(5, 10, m), z.uniform(.6, 1.2, m)); b = np.zeros((h, w), F); M.draw(b, None, drag=.97, wob=.2, star=.45); q.light(b * k, S, 1.4, steps=0); q.bloom(.45, (3, 11)); out.append(q)
    return out
def heart_(c, x, y, r): c.move_to(x, y + r * .9); c.curve_to(x - r * 1.5, y - r * .1, x - r * .8, y - r * 1.2, x, y - r * .35); c.curve_to(x + r * .8, y - r * 1.2, x + r * 1.5, y - r * .1, x, y + r * .9); c.fill()

def rubble(w, h, X, Y, ti, k, r0, fl, tall, seed, life, col=((.24, .15, .24), (.55, .38, .36), (.95, .76, .58))):
    """튀어 오르는 돌·흙덩이: 왼쪽 위에서 빛 받는 조각. (색, 비침)"""
    z = rng(seed + 77); a = z.uniform(0, 2 * np.pi, k); vr = z.uniform(4, 15, k) * w / 660; vz = z.uniform(7, 17, k) * (tall / 80) ** .5; sz = z.uniform(3, 9.5, k) * (w / 660) ** .5; g = 1.35; rr = r0 + vr * ti; Z = vz * ti - .5 * g * ti * ti; px, py = X + np.cos(a) * rr, Y + np.sin(a) * rr * fl - np.maximum(Z, 0); on = Z > -4; sp = z.uniform(-.7, .7, k)
    s = cairo.ImageSurface(cairo.FORMAT_ARGB32, w, h); c = cairo.Context(s)
    for j in np.argsort(np.sin(a)):
        if not on[j]: continue
        th = sp[j] * ti + j; n_ = 6; vv = [(px[j] + sz[j] * (.7 + .5 * ((j * 13 + m * 7) % 10) / 10) * math.cos(th + m * 2 * math.pi / n_), py[j] + sz[j] * .85 * (.7 + .5 * ((j * 13 + m * 7) % 10) / 10) * math.sin(th + m * 2 * math.pi / n_)) for m in range(n_)]
        gr = cairo.LinearGradient(px[j] - sz[j], py[j] - sz[j], px[j] + sz[j] * .8, py[j] + sz[j]); [gr.add_color_stop_rgba(o, *col[2 - m][::-1], 1) for m, o in enumerate((0, .42, 1))]; c.set_source(gr); c.move_to(*vv[0]); [c.line_to(*p) for p in vv[1:]]; c.close_path(); c.fill()
    s.flush(); A = np.frombuffer(bytes(s.get_data()), np.uint8).reshape(h, w, 4).astype(F) / 255; al = A[..., 3]; return A[..., :3] / np.maximum(al, 1e-3)[..., None], al * life
def fissure(R, S, w=780, h=190, n=13, seed=6):
    """땅이 갈라지며 속에서 빛이 새어 오름: 어두운 틈 + 녹은 빛 + 위로 하늘거리는 빛 장막"""
    z = rng(seed); x, y = grid(w, h); Y = h - 44; out = []; P = zig(z, (26, Y + 4), (w - 26, Y - 4), .035, 7); P[:, 1] = Y + (P[:, 1] - Y) * .8; U = (P[:, 0] - 26) / (w - 52); W_ = 10 * cl(np.sin(np.pi * U)) ** 1.1 * (.35 + 1.3 * fbm(P[:, 0] / 40, P[:, 1] * 0, 0, 0, 2, .5, seed)); Br = []; M = Motes(seed)
    for k in z.integers(14, len(P) - 14, 9): d = z.choice([-1, 1]); Br.append((abs(U[k] - .5) * 2, zig(z, P[k], P[k] + [z.uniform(-60, 60), d * z.uniform(14, 30)], .12, 4)))
    dn = np.abs(np.interp(x[0], P[:, 0], U) - .5)[None] * 2
    for i in range(n):
        t = (i + 1) / n; op = ss(t, 0, .30); wd = op * (1 - ss(t, .62, 1)); re = op * 1.15; q = Fr(w, h); q.fade_bottom = False; dk = np.zeros((h, w), F); hot = np.zeros((h, w), F); k = np.abs(U - .5) * 2 < re; k = k[:-1]; A, B = P[:-1][k], P[1:][k]; ww = W_[:-1][k]
        if len(A): lines(dk, A[:, 0], A[:, 1], B[:, 0], B[:, 1], ww * (.4 + .8 * wd) + 1.4, 1.2, top=True); lines(hot, A[:, 0], A[:, 1] + 1, B[:, 0], B[:, 1] + 1, ww * .34 * wd + .4, (1.7 * wd + .1) * (.35 + .65 * np.minimum(1, ww / 6)), top=True)
        for u, b in Br:
            if u < re: kk = np.linspace(1, .2, len(b) - 1); lines(dk, b[:-1, 0], b[:-1, 1], b[1:, 0], b[1:, 1], 2.4 * kk * op + .5, 1.1, top=True); lines(hot, b[:-1, 0], b[:-1, 1], b[1:, 0], b[1:, 1], 1.2 * kk * wd + .4, 1.1 * wd, top=True)
        q.solid((.07, .03, .10), cl(dk) * op * (1 - ss(t, .72, 1)) * .95); N = fbm(x / 20, y / 24 + t * 6, t * 2, 0, 4, .6, seed); cu = np.zeros_like(hot); src = hot * cl(fbm(x / 34, np.full_like(x, 2.), t * 2.4, 0, 3, .6, seed + 1) * 2.6 - .7)
        for yy in range(h - 2, -1, -1): cu[yy] = src[yy] * .13 + cu[yy + 1] * .968
        q.light(cu * (.35 + 1.4 * N) * .75, R, 1., cover=.75); q.light(hot * (.7 + .7 * N), R, 1.5)
        if .1 < t < .6: m = 9; j = z.integers(6, len(P) - 6, m); j = j[np.abs(U[j] - .5) * 2 < re]; M.add(P[j, 0], P[j, 1] - 3, z.normal(0, .8, len(j)), -z.uniform(3, 9, len(j)), z.uniform(4, 9, len(j)), z.uniform(.7, 1.4, len(j)))
        b = np.zeros((h, w), F); M.draw(b, None, drag=.93, wob=.3, tail=1.6, star=.3); q.light(b, S, 1.5, steps=0); q.bloom(.5, (4, 14)); out.append(q)
    return out
def vines(R, S, w=280, h=400, n=15, seed=1, K=6):
    """가시덩굴: 땅을 뚫고 휘감기며 솟아 끝마다 꽃이 피고, 빛가루로 스러짐"""
    z = rng(seed); X, Y = w / 2, h - 26; out = []; V = []; M = Motes(seed); U = np.linspace(0, 1, 90); BK = C((0, '#1a0a2c'), (.20, '#40204a'), (.42, '#2f6a3c'), (.64, '#8cc83e'), (.84, '#ffee8a'), (1, '#fffbe0')); ft = None
    for k in range(K): sx = (k - (K - 1) / 2) / K; H_ = z.uniform(.62, 1) * (h - 90) * (1 - abs(sx) * .55); cu = z.uniform(16, 40) * z.choice([-1, 1]); ph = z.uniform(0, 6.28); lean = sx * z.uniform(80, 170); cur = z.choice([-1, 1]); V.append(dict(z=z.uniform(-1, 1), d=z.uniform(0, .16), r=z.uniform(6.5, 10.5) * (1 - abs(sx) * .3), P=np.stack([X + sx * w * .55 + lean * U ** 1.4 + cu * np.sin(U * 5.2 + ph) * U ** .6 + cur * 26 * cl((U - .8) / .2) * np.sin(cl((U - .8) / .2) * 4), Y - H_ * U ** .9 + 26 * cl((U - .8) / .2) ** 2 * np.sin(cl((U - .8) / .2) * 3)], 1)))
    V.sort(key=lambda v: v['z'])
    for i in range(n):
        t = (i + 1) / n; q = Fr(w, h); q.fade_bottom = False; dis = ss(t, .72, 1)
        for v in V:
            g = 1 - (1 - cl((t - v['d'] * .6) / .30)) ** 2.4; m = max(2, int(g * 89)); P = v['P'][:m + 1]; r = v['r'] * (1 - .82 * U[:m] / max(.01, g)) * (.4 + .6 * g) + 1.; hg = np.zeros((h, w), F); lines(hg, P[:-1, 0], P[:-1, 1], P[1:, 0], P[1:, 1], r, 1., top=True); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True) + 1e-5
            for j in range(5, m - 3, 7): s_ = 1 if (j // 7) % 2 else -1; nx, ny = -T[j, 1] * s_, T[j, 0] * s_; rr = r[j]; p = P[j] + np.array([nx, ny]) * rr * .8; e = p + np.array([nx * .85 + T[j, 0] * .6, ny * .85 + T[j, 1] * .6]) * (6 + rr * 1.1); u = np.linspace(0, 1, 6); pp = p + (e - p) * u[:, None]; lines(hg, pp[:-1, 0], pp[:-1, 1], pp[1:, 0], pp[1:, 1], np.linspace(rr * .42 + .6, .4, 5), np.linspace(.95, .7, 5), top=True)
            bd = ss(hg, .30, .46); hh = np.sqrt(cl(hg)) ; gy, gx = np.gradient(blur(hh, 1.1)); lam = cl(.36 + 4.6 * (gx * .55 + gy * .75)); rim = cl(-(gx * .8) * 5) * .5; N = fbm(np.arange(w)[None] / 5., np.arange(h)[:, None] / 16., v['z'] * 9, 0, 3, .6, seed); tt = cl(lam * .82 + (N - .5) * .34 + rim * .5); ft = ss(Y + 6 - np.arange(h)[:, None] * 1., -8, 16); bd = bd * ft; q.solid(BK(np.floor(tt * 12 + .5) / 12), bd * (1 - dis)); ed = cl(bd - ss(hg, .5, .72)); q.light(ed * (.5 + 1.2 * dis) * (1 - ss(t, .86, 1)) * .8, R, 1.2, cover=.9)
            if g > .92:
                op = ss(t, .30 + v['d'], .46 + v['d']) * (1 - dis); c0 = P[-1]
                if op > .02:
                    s = cairo.ImageSurface(cairo.FORMAT_ARGB32, w, h); c = cairo.Context(s); c.translate(*c0); rr = 15 * op
                    for ring, (kk, sc, col) in enumerate(((7, 1., '#c8344a'), (6, .74, '#ff7a4a'), (5, .48, '#ffc85a'), (4, .26, '#fff4c0'))):
                        for a in range(kk): c.save(); c.rotate(a * 2 * math.pi / kk + ring * .5); C_ = [k_ / 255 for k_ in H(col)][::-1]; c.set_source_rgba(*C_, 1); leaf(c, 0, 0, 0, rr * sc, .55); c.restore()
                    s.flush(); A = np.frombuffer(bytes(s.get_data()), np.uint8).reshape(h, w, 4).astype(F) / 255; q.solid(A[..., :3] / np.maximum(A[..., 3:], 1e-3), A[..., 3]); fx = np.zeros((h, w), F); dots(fx, [c0[0]], [c0[1]], 15, .55 * op); q.light(fx, R, 1., steps=0, cover=.6)
            if t > .66 and i % 1 == 0: j = z.integers(0, m, 7); M.add(P[j, 0], P[j, 1], z.normal(0, 1.2, 7), -z.uniform(.4, 2.6, 7), z.uniform(3, 7, 7), z.uniform(.7, 1.3, 7))
        if i < 4: m = 14; M.add(X + z.normal(0, w * .16, m), Y - 4, z.normal(0, 3, m), -z.uniform(4, 13, m), z.uniform(5, 9, m), z.uniform(.7, 1.3, m))
        mb = np.exp(-(np.abs(np.arange(w)[None] - X) / (w * .36)) ** 4 - ((np.arange(h)[:, None] - Y) / 11.) ** 2) * cl(fbm(np.arange(w)[None] / 14., np.arange(h)[:, None] / 9., t * 2, 0, 3, .6, seed + 4) * 2.4 - .5); q.light(mb * 1.3 * (1 - ss(t, .75, 1)) * ss(t, 0, .1), R, 1.2)
        if i < 9: q.solid(*rubble(w, h, X, Y, i + .7, 16, 14, .3, 70, seed, 1 - ss(t, .4, .62)))
        b = np.zeros((h, w), F); M.draw(b, None, drag=.92, g=.2, wob=.25, tail=1.5, star=.4); q.light(b, S, 1.5, steps=0); q.bloom(.38, (4, 13)); out.append(q)
    return out
# ── 하늘의 것 ──
def moon(w=600, tint=('#5a4fae', '#a79af0', '#fff0d0', '#fffdf2')):
    x, y = grid(w, w); X = w / 2; R0 = w * .335; u, v = (x - X) / R0, (y - X) / R0; r = np.hypot(u, v); Z = np.sqrt(cl(1 - r * r)); n1 = fbm(u * 1.5 + 3, v * 1.5 + 1, Z, 0, 5, .55, 11); n2 = fbm(u * 5, v * 5, Z * 3, 0, 4, .6, 5); sea = ss(n1 + (n2 - .5) * .22, .52, .66); h_ = blur(n2 * .5 + n1, 1.4); gy, gx = np.gradient(h_); lam = cl(.70 * (Z * .75 + (-u * .42 - v * .52) * .8) + .28 - (gx * -.6 + gy * -.8) * 3.2); z = rng(4)
    for k in range(26):
        a, d, s = z.uniform(0, 6.28), z.uniform(0, .86) ** .7, z.uniform(.03, .115); cx, cy = d * math.cos(a), d * math.sin(a); f = math.sqrt(1 - d * d) * .7 + .3; du, dv = (u - cx), (v - cy); rr = np.hypot((du * math.cos(a) + dv * math.sin(a)) / f, -du * math.sin(a) + dv * math.cos(a)) / s; lam = lam - np.exp(-(rr / .8) ** 4) * .10 + np.exp(-((rr - 1.02) / .16) ** 2) * .13 * cl(.5 + (du + dv) / s)
    t = cl(lam - sea * .27); t = np.floor(t * 26 + .5) / 26; c = Ramp((0, tint[0]), (.34, tint[1]), (.70, tint[2]), (1, tint[3]))(t); q = Fr(w, w); al = ss(1 - r, 0, .012); an = np.arctan2(v, u); hz = fbm(np.cos(an) * 2.4 + 4, np.sin(an) * 2.4, r * 1.2, 0, 4, .55, 8); halo = np.where(r > .97, np.exp(-(r - .97) / .16) * 1.0 + np.exp(-(r - .97) / .5) * .34 * cl(hz * 1.8 - .1), 0) * cl((1.47 - r) / .3); q.light(halo, Ramp((0, '#241a78'), (.3, '#6a58d8'), (.6, '#d8c4ff'), (1, '#fff8f0')), 1.1, cover=.75); q.solid(c, al)
    st = np.zeros((w, w), F); a = z.uniform(0, 6.28, 34); d = z.uniform(1.06, 1.42, 34) * R0; glint(st, X + np.cos(a) * d, X + np.sin(a) * d, z.uniform(3, 12, 34), z.uniform(.4, 1.2, 34)); q.light(st, SPARK['rabbit'], 1.5, steps=0); q.bloom(.16, (5, 22)); return [q]
def sun(R, S, w=680, n=4, dark=False, seed=3, face=False):
    """해: 끓는 빛 알맹이 + 불꽃 갈기(코로나). dark = 가운데가 까만 해무리(삼족오)"""
    x, y = grid(w, w); X = w / 2; R0 = w * (.215 if not dark else .20); r = np.hypot(x - X, y - X) / R0; an = np.arctan2(y - X, x - X); cs, sn = np.cos(an), np.sin(an); out = []; z = rng(seed)
    for i in range(n):
        ph = i / n * 4; nz = lambda f, rs, sd, o=5: fbm(cs * f + 7, sn * f, r * rs - 0, 0, o, .6, sd + i * 0) ; W1 = fbm(cs * 2.2 + 7, sn * 2.2, r * 1.1 - ph * .5, 0, 5, .6, seed); fl = fbm(cs * 6.5 + (W1 - .5) * 1.6, sn * 6.5 + (W1 - .5) * 1.6, r * 1.7 - ph, 0, 5, .6, seed + 1); e = r - 1; cor = np.where(e > 0, np.maximum(0, 1.15 * np.exp(-e / .42) + (fl - .5) * 1.9 * np.exp(-e / .75) - .10), 0) * cl((X - 8 - np.hypot(x - X, y - X)) / 60); ray = np.exp(-np.maximum(0, e) / 1.0) * cl(fbm(cs * 11, sn * 11, ph * .4, 0, 2, .5, seed + 3) * 2.4 - 1.05) * .55 * cl((X - 8 - np.hypot(x - X, y - X)) / 70)
        q = Fr(w, w); q.light(cor * 1.5 + ray, R, 1.15); u, v = (x - X) / R0, (y - X) / R0; Z = np.sqrt(cl(1 - r * r)); al = ss(1 - r, -.01, .02)
        if dark: q.solid(Ramp((0, '#0a0414'), (.5, '#2a0f38'), (1, '#7a2440'))(cl(r ** 5 * .9 + .1 * (fl - .3))), al); q.light(np.exp(-((r - 1.0) / .045) ** 2) * (1.1 + .9 * W1) * 1.3, R, 1.5)
        else: g1 = fbm(u * 3 / (Z * .5 + .6), v * 3 / (Z * .5 + .6), ph * .5, 0, 5, .6, seed + 5); g2 = np.abs(fbm(u * 5, v * 5, ph * .5 + 3, 0, 4, .6, seed + 6) - .5) * 2; q.solid(R(cl(.52 + .40 * Z + (g1 - .5) * .55 - (1 - g2) ** 6 * .12)), al); q.light(np.exp(-((r - .97) / .06) ** 2) * 1.0, R, 1.2)
        st = np.zeros((w, w), F); m = 26; a = z.uniform(0, 6.28, m); d = z.uniform(1.15, 2.05, m) * R0; glint(st, X + np.cos(a) * d, X + np.sin(a) * d, z.uniform(3, 11, m), z.uniform(.3, 1.2, m)); q.light(st, S, 1.5, steps=0); q.bloom(.42, (6, 24)); out.append(q)
    return out
def serpent_eye(R, S, w=600, h=400):
    """하늘에 뜨는 뱀의 눈: 연기 눈꺼풀 사이 금빛 홍채가 타오르고 세로 동공. 6장 = 동공이 좁아지는 차례"""
    x, y = grid(w, h); X, Y = w / 2, h / 2; out = []; IR = Ramp((0, '#3a0a2a'), (.18, '#a82a12'), (.40, '#f08a1c'), (.62, '#ffd84a'), (.82, '#f4ffb0'), (1, '#ffffff')); u, v = (x - X) / (w * .355), (y - Y) / (h * .27); ed = np.abs(v) - (1 - u * u) * cl(1 - np.abs(u), .0001, 1) ** .12; W0 = fbm(x / 60, y / 44, 0, 0, 4, .6, 3) - .5
    for i in range(6):
        slit = .30 + .70 * abs(math.cos(i * math.pi / 6)); ph = i * .45; q = Fr(w, h); sm = fbm(x / 46 + W0 * 2.4 - ph * .2, y / 34 + W0 * 2.4, ph, 0, 5, .6, 7); out_ = np.where(ed > -.05, np.exp(-np.maximum(0, ed) / .30), 0) * cl(1.45 - np.abs(u)) ; veil = out_ * cl(sm * 2.7 - .62); q.light(veil * 1.25 * cl((w / 2 - np.abs(x - X)) / 50) * cl((h / 2 - np.abs(y - Y)) / 40), R, 1.25, cover=1.1)
        ins = ss(-ed, 0, .10); q.solid(Ramp((0, '#08040e'), (1, '#20102e'))(cl(sm)), ins * .96); r = np.hypot(x - X, y - Y) / (h * .262); an = np.arctan2(y - Y, x - X); fib = fbm(np.cos(an) * 9, np.sin(an) * 9, r * 1.5 - ph * .3, 0, 5, .62, 9); fib2 = fbm(np.cos(an) * 22, np.sin(an) * 22, r * .7, 0, 3, .6, 10); ir = ss(1 - r, 0, .05); val = cl(.24 + .55 * cl(np.sin(np.pi * cl(r * .92 + .06))) ** .8 + (fib - .5) * 1.0 + (fib2 - .5) * .55 - .55 * ss(r, .80, 1.) + .22 * np.exp(-((r - .40) / .10) ** 2)); q.solid(IR(np.floor(val * 28) / 28), ir * ins); q.light(np.exp(-((r - .98) / .05) ** 2) * ins * .55, IR, 1.2)
        pw = (h * .012 + h * .060 * slit) * cl(1 - (np.abs(y - Y) / (h * .245)) ** 2.2) ** .7; pd = np.abs(x - X) - pw; q.solid((.03, .0, .05), ss(-pd, -1, 2.5) * (np.abs(y - Y) < h * .245) * ins); q.light(np.exp(-np.maximum(0, pd) / 5) * (pd > 0) * (np.abs(y - Y) < h * .24) * ins * .75, IR, 1.3); sh = ss(v + (1 - u * u) * .95, .0, .55); q.solid((.06, .02, .12), ins * (1 - sh) * .55)
        q.light(np.exp(-(((x - X + h * .11) / 20) ** 2 + ((y - Y + h * .13) / 13) ** 2) ** 1.5) * 1.5 + np.exp(-(((x - X - h * .10) / 7) ** 2 + ((y - Y - h * .10) / 6) ** 2)) * .8, Ramp((0, '#ffffff'), (1, '#ffffff')), 1.4, steps=0); lid = np.exp(-(ed / .055) ** 2) * cl(1.05 - np.abs(u)); q.light(lid * (.8 + .9 * sm), R, 1.5); st = np.zeros((h, w), F); z = rng(20 + i); m = 22; a = z.uniform(0, 6.28, m); glint(st, X + np.cos(a) * w * z.uniform(.32, .44, m), Y + np.sin(a) * h * z.uniform(.30, .42, m), z.uniform(3, 10, m), z.uniform(.3, 1.1, m)); q.light(st, S, 1.5, steps=0); q.bloom(.40, (5, 20)); out.append(q)
    return out
# ── 별·불꽃놀이·노래·깃털 ──
def firework(cols, w=360, h=360, n=16, seed=3, k=150, heart=False):
    """불꽃놀이: 빛줄기가 퍼져 휘어 내리며 색이 갈리고, 끝에서 반짝반짝 터짐"""
    z = rng(seed); a = np.linspace(0, 2 * np.pi, k, endpoint=False) + z.normal(0, .05, k); ly = z.integers(0, 3, k); sp = np.array([1., .70, .40])[ly] * z.uniform(.90, 1.06, k); 
    if heart: tt = a; hx, hy = 16 * np.sin(tt) ** 3, -(13 * np.cos(tt) - 5 * np.cos(2 * tt) - 2 * np.cos(3 * tt) - np.cos(4 * tt)); vx, vy = hx / 17 * sp, hy / 17 * sp
    else: el = z.uniform(-.55, .55, k); vx, vy = np.cos(a) * sp, np.sin(a) * sp
    Rm = w * .43; out = []; gp = z.integers(0, len(cols), k) if not heart else ly % len(cols); L_ = [T3(*c) if isinstance(c, tuple) else c for c in cols]; X, Y = w / 2, h * .46
    pos = lambda t: (X + vx * Rm * (1 - (1 - cl(t)) ** 2.6), Y + vy * Rm * (1 - (1 - cl(t)) ** 2.6) + 44 * t * t * (h / 360))
    for i in range(n):
        t = (i + .6) / n; q = Fr(w, h); life = (1 - ss(t, .55, 1)); tw = .55 + .75 * (np.sin(i * 2.7 + np.arange(k) * 1.9) > .1)
        for g, L1 in enumerate(L_):
            b = np.zeros((h, w), F); m = gp == g
            for s_ in range(7): t0, t1 = max(0, t - .24 * (s_ + 1) / 7), max(0, t - .24 * s_ / 7); (x0, y0), (x1, y1) = pos(t0), pos(t1); lines(b, x0[m], y0[m], x1[m], y1[m], 1.25 * (1 - s_ / 9) + .2, 1.5 * (1 - s_ / 7) ** 1.3 * life, top=True)
            xx, yy = pos(t); e = t > .30; dots(b, xx[m], yy[m], 1.9, 1.2 * life * tw[m]); 
            if e: mm = m & (np.arange(k) % 3 == 0); glint(b, xx[mm], yy[mm], 5 + 5 * tw[mm], 1.1 * tw[mm] * (1 - ss(t, .8, 1)))
            q.light(b, L1, 1.4, steps=0 if g else 0)
        if t < .28: x, y = grid(w, h); an = np.arctan2(y - Y, x - X); rr = np.hypot(x - X, y - Y); q.light(np.exp(-(rr / (w * (.07 + .22 * t) * (.5 + 1.3 * fbm(np.cos(an) * 8, np.sin(an) * 8, i, 0, 2, .5, seed)))) ** 1.3) * 3 * (1 - t / .3), Ramp((0, '#ff8a4a'), (.4, '#ffe08a'), (1, '#ffffff')), 1.4)
        q.bloom(.55, (4, 15)); out.append(q)
    return out
def song(R, cols, w=680, h=250, n=15, seed=2):
    """노래: 비단결 같은 오선 빛이 굽이쳐 흐르고, 빛나는 음표가 타고 감"""
    z = rng(seed); out = []; M = Motes(seed); U = np.linspace(0, 1, 150); L_ = [T3(*c) for c in cols]
    for i in range(n):
        t = (i + 1) / n; hd, tl = min(1, t * 1.9), cl((t - .48) / .52); q = Fr(w, h); b = np.zeros((h, w), F); xx = 20 + (w - 40) * U; mid = h / 2 + 34 * np.sin(U * 7.5 - t * 7) * (.5 + .6 * U); on = (U > tl) & (U < hd); en = np.sin(np.pi * cl((U - tl) / max(.02, hd - tl))) ** .45 * on
        for k in range(5):
            for o_ in (-1.6, 0, 1.6): yy = mid + (k - 2) * 15 * en + 7 * np.sin(U * 13 + k * 1.3 - t * 10) * (.3 + en) + o_ * (1 + np.sin(U * 9 + k)); sh = en * (.30 + .9 * fbm(U * 14 + k * 3, U * 0 + k, t * 3, 0, 2, .5, seed)); lines(b, xx[:-1], yy[:-1], xx[1:], yy[1:], .85 if o_ else 1.3, (sh * (1. if not o_ else .55))[:-1], top=True)
        q.light(b, R, 1.6); K = 9
        for g, L1 in enumerate(L_):
            def N(c):
                for k in range(K):
                    if k % len(L_) != g: continue
                    u = (k + .6) / K; 
                    if not (tl + .02 < u < hd - .03): continue
                    X = 20 + (w - 40) * u; Y = float(np.interp(u, U, mid)) + [-16, 14, -4, 20, -22, 6, -12, 18, 0][k] - 12 * abs(math.sin(t * 9 + k)); s_ = 1.15 * min(1, (hd - u) * 9 + .3); c.set_source_rgba(1, 1, 1, 1); c.save(); c.translate(X, Y); c.scale(s_, s_); c.rotate(.12 * math.sin(t * 12 + k)); c.save(); c.rotate(-.35); c.scale(1.25, .9); c.arc(0, 0, 8, 0, 7); c.restore(); c.fill(); c.set_line_width(3); c.move_to(8.4, -2); c.line_to(8.4, -40); c.stroke(); c.move_to(8, -40); c.curve_to(12, -28, 26, -26, 20, -10); c.curve_to(21, -22, 12, -22, 8, -26); c.fill(); c.restore()
            m = ink_mask(w, h, N, 2); q.light(m * 1.7 + blur(m, 6) * .7, L1, 1.1, steps=0)
        m = 5; u = z.uniform(tl, hd, m); M.add(20 + (w - 40) * u, np.interp(u, U, mid) + z.normal(0, 26, m), z.uniform(0, 4, m), z.normal(0, 1, m), z.uniform(4, 9, m), z.uniform(.7, 1.3, m)); c = np.zeros((h, w), F); M.draw(c, None, drag=.96, wob=.3, star=.5); q.light(c, L_[0], 1.5, steps=0); q.bloom(.45, (4, 14)); out.append(q)
    return out
def feather(R, w=92, n=10, body=None):
    """빛나는 깃털: 깃가지 하나하나, 한 바퀴 팔랑팔랑"""
    out = []; body = body or R
    for i in range(n):
        ph = 2 * np.pi * i / n; a = -.7 + .75 * np.sin(ph); sq = .45 + .55 * abs(np.cos(ph)); b = np.zeros((w, w), F); s_ = np.linspace(0, 1, 30); L_ = w * .72; ax, ay = np.cos(a), np.sin(a); cx = w / 2 + (s_ - .5) * L_ * ax; cy = w / 2 + (s_ - .5) * L_ * ay - 6 * np.sin(s_ * np.pi); lines(b, cx[:-1], cy[:-1], cx[1:], cy[1:], .8, 1.4, top=True); wd = w * .155 * np.sin(np.pi * cl(s_ * .86 + .12)) ** .7 * sq
        for sd in (-1, 1):
            for j in range(4, 30): ln = wd[j] * (1 if sd > 0 else .8); ex = cx[j] + (-ay * sd * ln + ax * ln * .9); ey = cy[j] + (ax * sd * ln + ay * ln * .9); lines(b, [cx[j]], [cy[j]], [ex], [ey], .75, .55 + .4 * ((j * 7) % 5) / 5, top=True)
        q = Fr(w, w); q.light(b, body, 1.5); q.bloom(.55, (3, 9)); out.append(q)
    return out
# ── 물결·바람·도깨비불·불 턱 ──
def roar(R, S, w=420, h=460, n=11, seed=4):
    """포효: 입에서 퍼지는 겹겹의 빛 물결과 바람결"""
    x, y = grid(w, h); X, Y = 14, h / 2; dx, dy = x - X, y - Y; r = np.hypot(dx, dy); an = np.arctan2(dy, dx); out = []; M = Motes(seed); z = rng(seed)
    for i in range(n):
        t = (i + .8) / n; q = Fr(w, h); W1 = fbm(an * 3 + 5, r / 90 - t * 3, t, 0, 4, .6, seed) - .5; fine = fbm(an * 15, r / 130 - t * 5, t, 0, 4, .62, seed + 1); I = 0; cone = cl((.92 - np.abs(an)) / .30)
        for k in range(4):
            tk = t * 1.35 - k * .15
            if 0 < tk < 1.2: Rr = 20 + (w - 30) * tk ** .8 + W1 * 46; T = 5 + 9 * tk; e = r - Rr; I = I + (np.exp(-(e / T) ** 2) * 1.0 + np.where(e < 0, np.exp(e / (34 + 30 * tk)), 0) * .55 * cl(fine * 2.6 - .8)) * (1 - cl(tk)) ** .7 * (1 - .12 * k)
        I = I * cone * (.35 + 1.25 * fine) * cl((w - x) / 40); q.light(I * 1.15, R, 1.15)
        if i < 7: m = 12; a = z.uniform(-.7, .7, m); v = z.uniform(9, 22, m); M.add(X + 20 * np.cos(a), Y + 20 * np.sin(a), v * np.cos(a), v * np.sin(a), z.uniform(5, 11, m), z.uniform(.7, 1.5, m))
        b = np.zeros((h, w), F); M.draw(b, None, drag=.97, wob=.5, tail=1.6, star=.3); q.light(b, S, 1.5, steps=0); q.bloom(.5, (4, 16)); out.append(q)
    return out
def dawn(R, S, w=330, h=560, n=7, seed=3):
    """밀려가는 빛 물결(되풀이): 활처럼 굽은 앞날과 뒤로 길게 끌리는 빛결"""
    x, y = grid(w, h); v = (y - h / 2) / (h / 2 - 14); out = []; M = Motes(seed); z = rng(seed)
    for i in range(n):
        ph = i / n * 7; en = cl(1 - v * v) ** .8; xf = w * .30 + w * .60 * cl(1 - v * v) ** .62; wr = (fbm(y / 40, x * 0 + 3, i * .7, 0, 3, .5, seed) - .5) * 14; e = xf + wr - x; st = fbm(x / 95 + i * 1.7, y / 8.5, i * .3, 0, 5, .62, seed + 1); st2 = fbm(x / 160 + i * 1.3, y / 26, i * .3, 0, 3, .55, seed + 2); I = np.exp(-(e / (5 + 7 * en)) ** 2) * 1.5 + np.where(e > 0, np.exp(-e / (w * (.12 + .36 * st2))), 0) * cl(st * 2.6 - .72) * 1.5; I *= en * cl(x / 40); q = Fr(w, h); q.light(I, R, 1.2); b = np.zeros((h, w), F); m = 12; yy = z.uniform(.12, .88, m) * h; M.add(np.interp(yy, y[:, 0], xf[:, 0]) - 6, yy, -z.uniform(4, 13, m), z.normal(0, 1, m), z.uniform(3, 6, m), z.uniform(.7, 1.4, m)); M.draw(b, None, drag=.97, wob=.4, tail=1.5, star=.35); q.light(b, S, 1.5, steps=0); q.bloom(.5, (5, 18)); out.append(q)
    return out
def gust(R, S, w=560, h=330, n=12, seed=3, k=13):
    """바람: 가는 바람결 여러 가닥이 앞서거니 뒤서거니 휘돌며 지나가고 끝에서 도르르 말림"""
    z = rng(seed); G = []; out = []; M = Motes(seed); U = np.linspace(0, 1, 110)
    for j in range(k): y0 = h * (.12 + .76 * j / (k - 1)) + z.normal(0, 8); am = z.uniform(6, 24); ph = z.uniform(0, 6.28); cr = z.choice([-1, 1]) * z.uniform(15, 34); L_ = w * z.uniform(.62, .84); X = 12 + z.uniform(0, w * .12) + L_ * U; Y = y0 + am * np.sin(U * z.uniform(3, 6) + ph); c = cl((U - .80) / .20); th = c * 5.2; X = X - c * L_ * .20 + np.sin(th) * abs(cr) * (1 - .35 * c); Y = Y + (1 - np.cos(th)) * cr * (1 - .35 * c) * .8; G.append((X, Y, z.uniform(0, .26), z.uniform(.9, 2.6), z.uniform(.55, 1.2)))
    for i in range(n):
        t = (i + 1) / n; q = Fr(w, h); b = np.zeros((h, w), F)
        for X, Y, d, r, a in G:
            hd, tl = cl((t - d) / .46), cl((t - d - .26) / .50); en = np.sin(np.pi * cl((U - tl) / max(.02, hd - tl))) ** .6 * ((U > tl) & (U < hd))
            for o_ in (-2.6, 0, 2.6): lines(b, X[:-1], (Y + o_ * r * .8)[:-1], X[1:], (Y + o_ * r * .8)[1:], r * (.5 if o_ else 1) * en[:-1] + .3, en[:-1] * a * (.35 if o_ else 1.), top=True)
        q.light(b, R, 1.3, cover=.85)
        if i < 8: m = 7; M.add(z.uniform(0, w * .5, m), z.uniform(.1, .9, m) * h, z.uniform(12, 26, m), z.normal(0, 2, m), z.uniform(4, 9, m), z.uniform(.7, 1.4, m))
        c = np.zeros((h, w), F); M.draw(c, None, drag=.96, wob=.7, tail=1.5, star=.25); q.light(c, S, 1.4, steps=0); q.bloom(.45, (4, 14)); out.append(q)
    return out
def wisp(R, S, w=220, h=110, n=10, seed=5):
    """날아가는 도깨비불(되풀이): 둥근 빛 + 뒤로 흩날리는 불꼬리(오른쪽으로 감)"""
    f = Flow(w, h, 2, 1); E = []; X, Y = w - 44, h / 2; M = Motes(seed); z = rng(seed)
    for i in range(n + 18):
        for k in range(4): q = i + k / 4; f.d[0] += np.exp(-(((f.gx - X) / 19) ** 2 + ((f.gy - Y) / 17) ** 2)) * .26 * (.2 + 1.5 * fbm(f.gx / 9, f.gy / 9, q * .5, 0, 3, .6, seed)); e = f.low(f.d[0]); wob = fbm(f.X / 24, f.Y / 24, q * .22, 0, 2, .5, seed + 2) - .5; f.push(-.42 * cl(e) - .035, wob * .9 * cl(e)); f.step(1., .5, 22, .95, (.945,), .004)
        m = 3; M.add(X - 10 + z.normal(0, 8, m), Y + z.normal(0, 9, m), -z.uniform(4, 10, m), z.normal(0, 1, m), z.uniform(4, 9, m), z.uniform(.6, 1.2, m)); b = np.zeros((h, w), F); M.draw(b, None, drag=.97, wob=.4, star=.4)
        if i >= 14: E.append(np.stack([f.d[0], b]))
    out = []
    for e in loop(E, 4): q = Fr(w, h); I = e[0]; I = I + .6 * np.maximum(0, I - blur(I, 3)); dots(I, [X], [Y], 7, 1.1); q.light(I ** 1.2, R, .95); q.light(e[1], S, 1.4, steps=0); q.bloom(.55, (4, 14)); out.append(q)
    return out
def jaws(R, S, w=380, h=380, n=11, seed=2):
    """불의 턱: 위아래 불길 속에서 달궈진 송곳니가 드러나 콱 물고 터짐"""
    f = Flow(w, h, 2, 1); z = rng(seed); X, Y = w / 2, h / 2; out = []; M = Motes(seed); GAP = [150, 138, 96, 30, 6, 8, 16, 26, 38, 52, 66]; T_ = Ramp((0, '#5a1420'), (.25, '#c8552a'), (.55, '#ffcf7a'), (.85, '#fff8dc'), (1, '#ffffff'))
    for i in range(n):
        g = GAP[i]; t = i / (n - 1); al = ss(t, -.05, .10) * (1 - ss(t, .48, .72)); jaw = []; u = (f.gx - X) / (w * .40); cur = (1 - cl(u * u)) ** .5
        for sd in (-1, 1): yy = Y + sd * (g * .92 + 10 + 52 * cur); jaw.append(np.exp(-((f.gy - yy) / 17) ** 2) * (np.abs(u) < 1) * cur ** .4)
        for k in range(4):
            q = i + k / 4; N = fbm(f.gx / 20, f.gy / 20, q * .5, 0, 3, .6, seed)
            if i < 6: f.d[0] = np.maximum(f.d[0], (jaw[0] + jaw[1]) * (.35 + 1.4 * N) * 1.1)
            if i == 3 and k > 1: f.d[0] += np.exp(-(((f.gx - X) / 90) ** 2 + ((f.gy - Y) / 26) ** 2)) * .8; f.push((f.X - X) / 60 * np.exp(-((f.X - X) / 110) ** 2 - ((f.Y - Y) / 40) ** 2) * 2.4, (f.Y - Y) / 40 * np.exp(-((f.X - X) / 110) ** 2 - ((f.Y - Y) / 50) ** 2) * 1.4)
            e = f.low(f.d[0]); wob = fbm(f.X / 30, f.Y / 30, q * .2, 0, 2, .5, seed + 3) - .5; wo2 = fbm(f.X / 30, f.Y / 30, q * .2, 0, 2, .5, seed + 9) - .5; f.push(wob * .9 * cl(e), (np.sign(f.Y - Y) * .16 * (i < 6) + wo2 * .7 - .12) * cl(e)); f.step(1., .5, 22, .95, (.90,), .006)
        r = Fr(w, h); I = f.d[0]; I = I + .7 * np.maximum(0, I - blur(I, 3)); r.light(I ** 1.15 * (1 - ss(t, .75, 1)), R, 1.25); hg = np.zeros((h, w), F)
        for sd in (-1, 1):
            for j in range(9):
                uu = (j - 4) / 4.6 + (.0 if sd < 0 else .11); 
                if abs(uu) > .97: continue
                big = 1.65 if j in (1, 7) else 1.25 if j in (2, 6) else .8; c_ = math.sqrt(1 - uu * uu); bx, by = X + uu * w * .385, Y + sd * (g * .92 + 4 + 50 * c_); L_ = 46 * big * (.55 + .45 * c_); s_ = np.linspace(0, 1, 12); px = bx - uu * 16 * s_ ** 2 + 5 * np.sin(s_ * 2) * (1 if uu < 0 else -1); py = by - sd * L_ * s_; lines(hg, px[:-1], py[:-1], px[1:], py[1:], (8.6 * big ** .7 * (1 - s_[:-1]) ** .62 + .6), 1., top=True)
        bd = ss(hg, .32, .5); gy, gx = np.gradient(blur(np.sqrt(cl(hg)), 1.2)); lam = cl(.62 + 3.0 * (gx * .6 + gy * .5)); hot = cl(np.abs(f.gy - Y) / (g * .92 + 60)); gum = ss(np.abs(f.gy - Y), g * .92 + 4 + 50 * np.sqrt(cl(1 - u * u)) - 2, g * .92 + 4 + 50 * np.sqrt(cl(1 - u * u)) - 20); r.solid(T_(cl(lam * .66 + .40 - hot * .30)), bd * al * gum); r.light(cl(bd - ss(hg, .55, .75)) * al * .5, R, 1.2)
        if i == 3: m = 70; a = z.uniform(0, 6.28, m); v = z.uniform(5, 17, m); M.add(X + z.normal(0, 60, m), Y + z.normal(0, 10, m), np.cos(a) * v * 1.2, np.sin(a) * v * .8, z.uniform(4, 8, m), z.uniform(.8, 1.6, m))
        b = np.zeros((h, w), F); M.draw(b, None, drag=.9, g=.3, tail=1.6, star=.4); r.light(b, S, 1.5, steps=0); r.bloom(.45, (5, 16)); out.append(r)
    return out
# ── 물건에 마법 입히기 ──
def enchant(im, R, S, pad=34, n=6, body=1., veins=.55, aura_=1., seed=3, rim=1.1, up=True, scale=1., top=0):
    """그린 물건(PIL RGBA)에 빛을 입힘: 겉에 흐르는 빛 무늬 + 테두리 빛 + 둘레에서 피어오르는 기운(되풀이)"""
    a = np.asarray(im.convert('RGBA')).astype(F) / 255
    if scale != 1: a = cv2.resize(np.dstack([a[..., :3] * a[..., 3:], a[..., 3]]), None, fx=scale, fy=scale, interpolation=cv2.INTER_LINEAR); a[..., :3] /= np.maximum(a[..., 3:], 1e-3)
    if top: a[..., 3] *= ss(np.arange(a.shape[0])[:, None] + 26 * (fbm(np.arange(a.shape[1])[None] / 16., np.arange(a.shape[0])[:, None] / 30., 0, 0, 3, .6, 5) - .5), 0, top)      # 위쪽이 빛 속으로 스러짐
    ih, iw = a.shape[:2]; w, h = (iw + pad * 2 + 1) // 2 * 2, (ih + pad * 2 + 1) // 2 * 2; A = np.zeros((h, w, 4), F); A[pad:pad + ih, pad:pad + iw] = a; al = A[..., 3]; x, y = grid(w, h); d1 = blur(al, 7); d2 = blur(al, pad * .42); out = []; z = rng(seed); M = Motes(seed)
    for _ in range(6): M.add(z.uniform(pad, w - pad, 4), z.uniform(pad, h - pad, 4), 0, -1, z.uniform(3, 9, 4), z.uniform(.7, 1.3, 4))
    for i in range(n):
        ph = 2 * np.pi * i / n; cz, sz = 1.2 * math.cos(ph), 1.2 * math.sin(ph); W_ = fbm(x / 34 + cz * .3, y / 34 + sz * .3, cz + 2, 0, 3, .55, seed) - .5; fl = fbm(x / 26 + W_ * 2, y / (40 if up else 26) + W_ * 2 + sz * .5, cz + 4, 0, 4, .6, seed + 1); q = Fr(w, h); g = np.maximum(0, d1 * 1.25 + d2 * .8 - .0) * (1 - al) * cl(fl * 2.7 - .75) * 1.15 + d2 * (1 - al) * .28; q.light(g * aura_, R, 1.25, cover=.9); q.solid(A[..., :3], al * body); ve = cl(1 - np.abs(fl - .5) * 11) ** 2 * al; q.light(ve * veins, R, 1.2, cover=.8); ed = cl(al - blur(al, 3.2)) * 2.4; q.light(ed * rim * (.6 + .9 * fl), R, 1.3, cover=.9)
        m = 4; M.add(z.uniform(pad * .6, w - pad * .6, m), z.uniform(pad * .6, h - pad * .4, m), 0, -z.uniform(.4, 2, m), z.uniform(4, 9, m), z.uniform(.7, 1.3, m)); b = np.zeros((h, w), F); M.draw(b, None, drag=.98, wob=.2, star=.5); q.light(b, S, 1.4, steps=0); q.bloom(.35, (4, 14)); out.append(q)
    return out
