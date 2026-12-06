# 뼈대 자세 만들기(코드로): 걷기(왼발·오른발 확실히 교차) 등. rig.json의 frame0(원본 자세)에서 다리 사슬을 돌려 만듦.
import json, math, os, sys
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SK = os.path.join(ROOT, 'art-src', 'gemini_dot', 'spirit_skel')
C = 192
def load(sp):
    R = json.load(open(os.path.join(SK, sp, 'rig.json')))
    f = R['frame0']; kp = f['keypoints'] if isinstance(f, dict) and 'keypoints' in f else f
    P = {k['label']: [k['x'] * C, k['y'] * C, k.get('z_index', 1)] for k in kp}
    par = {j['name']: j['parent'] for j in R['rig']}; side = {j['name']: j['side'] for j in R['rig']}
    kids = {}
    for n, p in par.items(): kids.setdefault(p, []).append(n)
    return R, P, par, side, kids
def desc(kids, n):
    out = [n]
    for c in kids.get(n, []): out += desc(kids, c)
    return out
def rot(P, names, cx, cy, deg):
    a = math.radians(deg); ca, sa = math.cos(a), math.sin(a)
    for n in names:
        x, y = P[n][0] - cx, P[n][1] - cy; P[n][0] = cx + x * ca - y * sa; P[n][1] = cy + x * sa + y * ca
def legs(R, P, par, side, kids):
    """다리 사슬 목록: (뿌리 이름, 앞/뒤/가운데, near/far). 날개·팔(사람형) 제외."""
    kind = R['kind']; L = []
    for n in par:
        nl = n.lower()
        if 'wing' in nl: continue
        root = ('hip' in nl) or ('shoulder' in nl and kind == 'four-legged')
        if not root or par[n] is None: continue
        # 사슬 뿌리만(부모가 다리 관절이 아닌 것. 몸통 뿌리 'hips'는 다리 관절 아님)
        pn = par[n]
        if par.get(pn) is not None and any(k in pn.lower() for k in ('hip', 'shoulder', 'knee', 'elbow', 'wrist', 'ankle')): continue
        fr = 'front' if ('front' in nl or 'shoulder' in nl) else 'mid' if 'mid' in nl else 'hind'
        sd = 'far' if 'far' in nl else 'near' if 'near' in nl else side[n]
        if not kids.get(n): continue
        L.append((n, fr, sd))
    return L
def arms(R, par, side, kids):
    if R['kind'] != 'person': return []
    return [(n, 'far' if 'far' in n else 'near') for n in par if 'shoulder' in n.lower() and 'wing' not in n.lower() and kids.get(n)]
def wings(par, kids):
    return [(n, 'far' if 'far' in n else 'near') for n in par if 'wing' in n.lower() and 'shoulder' in n.lower() and kids.get(n)]
def toes(names, kids):
    return [n for n in names if not kids.get(n)]
def ground(P, feet, gy):
    """가장 낮은 발끝을 원래 땅높이에 맞춤(디딘 발이 땅에, 몸이 오르내림)."""
    my = max(P[n][1] for n in feet); d = gy - my
    for v in P.values(): v[1] += d
def out(P, R):
    return [{'label': j['name'], 'x': round(min(0.999, max(0.001, P[j['name']][0] / C)), 4), 'y': round(min(0.999, max(0.001, P[j['name']][1] / C)), 4),
             'z_index': int(P[j['name']][2])} for j in R['rig']]
def walk(sp, N=8, A=None, B=42, arm=14):
    R, P0, par, side, kids = load(sp); L = legs(R, P0, par, side, kids)
    quad = R['kind'] == 'four-legged' or len(L) >= 4
    A = A or (24 if quad else 30)
    feet = [t for (n, _, _) in L for t in toes(desc(kids, n), kids)]
    gy = max(P0[n][1] for n in feet)
    frames = []
    for k in range(N):
        ph = 2 * math.pi * k / N; P = {n: v[:] for n, v in P0.items()}
        for (n, fr, sd) in L:
            # 두 다리(사람·새): near가 ph, far가 반대 / 네 다리: 대각선 짝(앞near+뒤far) / 여섯 다리: 세발 짝
            if len(L) >= 6: off = 0 if (fr, sd) in (('front', 'near'), ('mid', 'far'), ('hind', 'near')) else math.pi
            elif quad: off = 0 if (fr, sd) in (('front', 'near'), ('hind', 'far')) else math.pi
            else: off = 0 if sd == 'near' else math.pi
            s = math.sin(ph + off); c = math.cos(ph + off)
            ch = desc(kids, n); cx, cy = P[n][0], P[n][1]
            rot(P, ch[1:], cx, cy, -A * s)                 # 발이 앞(+)으로 나갈 때 -각
            if c > 0 and len(ch) > 2:                      # 앞으로 내딛는 중 = 무릎 굽혀 발 들기
                kn = ch[1]; rot(P, desc(kids, kn)[1:], P[kn][0], P[kn][1], B * c * (1 if fr != 'front' or not quad else 1))
        for (n, sd) in arms(R, par, side, kids):         # 팔은 반대로 조금 흔들기
            s = math.sin(ph + (math.pi if sd == 'near' else 0)); rot(P, desc(kids, n)[1:], P[n][0], P[n][1], -arm * s)
        ground(P, feet, gy)
        frames.append(out(P, R))
    return frames
def allj(P): return list(P)
def ground_all(P, gy):
    my = max(v[1] for v in P.values()); d = gy - my
    for v in P.values(): v[1] += d
def flap(sp, N=8, W=34):
    """날개 퍼덕(독수리 이동): 날개 위아래, 몸은 반대로 살짝 오르내림"""
    R, P0, par, side, kids = load(sp); out_ = []
    for k in range(N):
        ph = 2 * math.pi * k / N; P = {n: v[:] for n, v in P0.items()}
        for (n, sd) in wings(par, kids):
            rot(P, desc(kids, n)[1:], P[n][0], P[n][1], -W * math.sin(ph) * (1 if sd == 'near' else 0.8))
        dy = 4 * math.sin(ph)
        for v in P.values(): v[1] += dy
        out_.append(out(P, R))
    return out_
def body_tilt(P, deg, pivot):
    rot(P, list(P), pivot[0], pivot[1], deg)
def hit(sp):
    """맞고 움찔: 뒷발 기준으로 몸을 뒤로 젖히고 뒤로 밀림 → 제자리"""
    R, P0, par, side, kids = load(sp); L = legs(R, P0, par, side, kids)
    feet = [t for (n, _, _) in L for t in toes(desc(kids, n), kids)] or list(P0)
    gy = max(P0[n][1] for n in feet); fr = []
    head = next((n for n in P0 if n.lower() in ('head', 'head_front', 'head_mid')), None)
    for ang, dx, hd in [(-15, -7, -14), (-10, -5, -8), (-5, -2, -3), (-1, 0, 0)]:
        P = {n: v[:] for n, v in P0.items()}
        bx = min(P[n][0] for n in feet); body_tilt(P, ang, (bx, gy))
        if head and par.get(head): rot(P, desc(kids, head), P[par[head]][0], P[par[head]][1], hd)
        for v in P.values(): v[0] += dx
        ground(P, feet, gy); fr.append(out(P, R))
    return fr
FALL_T = [0.0, 0.4, 0.75, 1.0, 0.92, 1.0, 0.55, 0.2, 0.0]   # 넘어짐(0~5) → 일어남(6~8)
def fall(sp):
    """넘어짐 → 누움 → 일어남. 두 발: 뒤로 벌러덩 / 네 발 이상: 다리 쭉 뻗고 턱까지 납작 엎어짐"""
    R, P0, par, side, kids = load(sp); L = legs(R, P0, par, side, kids)
    quad = R['kind'] == 'four-legged' or len(L) >= 4
    feet = [t for (n, _, _) in L for t in toes(desc(kids, n), kids)] or list(P0)
    gy = max(P0[n][1] for n in feet); fr = []
    head = next((n for n in P0 if n.lower() in ('head', 'head_front', 'head_mid')), None)
    for k, t in enumerate(FALL_T):
        P = {n: v[:] for n, v in P0.items()}
        if k == 0:   # 첫 장: 크게 맞고 뒤로 젖힘
            bx = min(P[n][0] for n in feet); body_tilt(P, -16, (bx, gy)); ground(P, feet, gy); fr.append(out(P, R)); continue
        if quad:
            for (n, f_, sd) in L:
                ch = desc(kids, n); a = -78 * t if f_ == 'front' else 0 if f_ == 'mid' else 72 * t
                if f_ == 'mid': a = -40 * t if sd == 'near' else 40 * t
                rot(P, ch[1:], P[n][0], P[n][1], a)
            if head and par.get(head): rot(P, desc(kids, head), P[par[head]][0], P[par[head]][1], 34 * t)
            for n in P:
                if 'tail' in n.lower() and par.get(n) and 'tail' not in par[n].lower(): rot(P, desc(kids, n), P[par[n]][0], P[par[n]][1], 25 * t)
            ground_all(P, gy - 4)
        else:
            bx = min(P[n][0] for n in feet); body_tilt(P, -92 * t, (bx, gy))
            for (n, sd) in arms(R, par, side, kids) + wings(par, kids):
                rot(P, desc(kids, n)[1:], P[n][0], P[n][1], (-50 if sd == 'near' else -30) * math.sin(math.pi * min(1, t)))
            for (n, f_, sd) in L:
                rot(P, desc(kids, n)[1:], P[n][0], P[n][1], (-30 if sd == 'near' else -15) * t)
            ground_all(P, gy - 6)
            # 뒤로 넘어가며 캔버스 밖(왼쪽)으로 나가지 않게: 몸 가운데를 원래 자리 쪽으로
            mx0 = sum(v[0] for v in P0.values()) / len(P0); mx = sum(v[0] for v in P.values()) / len(P)
            sh = (mx0 - mx) * min(1, t * 1.2) + 10 * t
            lo = min(v[0] for v in P.values()) + sh
            if lo < 6: sh += 6 - lo
            for v in P.values(): v[0] += sh
        fr.append(out(P, R))
    return fr
HOP = [(0, 0.0), (0, 0.5), (14, 0.0), (26, -0.4), (30, -0.6), (24, -0.4), (10, 0.0), (0, 0.5)]   # (높이 px, 무릎 굽힘: +웅크림)
def hop(sp):
    """제자리 깡충(승리): 웅크렸다 뛰어오르며 팔을 번쩍"""
    R, P0, par, side, kids = load(sp); L = legs(R, P0, par, side, kids); fr = []
    for k, (h, b) in enumerate(HOP):
        P = {n: v[:] for n, v in P0.items()}
        for (n, f_, sd) in L:
            ch = desc(kids, n)
            if len(ch) > 2: rot(P, ch[1:], P[n][0], P[n][1], -22 * b); rot(P, desc(kids, ch[1])[1:], P[ch[1]][0], P[ch[1]][1], 40 * b)
        up = min(1, h / 30)
        for (n, sd) in arms(R, par, side, kids) + wings(par, kids): rot(P, desc(kids, n)[1:], P[n][0], P[n][1], -70 * up * (1 if sd == 'near' else 0.7))
        for v in P.values(): v[1] -= h - (6 * b if b > 0 else 0)
        fr.append(out(P, R))
    return fr
GEN = {'victory': ('jump for joy', hop), 'walk': ('walk cycle', lambda sp: flap(sp) if sp == 'eagle' else walk(sp)), 'hit': ('flinch from a hit', hit), 'fall': ('fall down and get back up', fall)}
if __name__ == '__main__':
    sp, mot = sys.argv[1], sys.argv[2]
    act, fn = GEN[mot]; kp = fn(sp)
    path = os.path.join(SK, sp, f'kp_{mot}.json'); json.dump({'action': act, 'keypoints': kp}, open(path, 'w')); print(path)
