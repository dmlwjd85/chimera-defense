"""흔들리는 것(꼬리·망토·목도리·모자 끝·등불)의 움직임을 셈으로: 몸이 움직인 만큼 늦게 따라오고, 멈추면 출렁이다 가라앉음(2026-12-29 졸개 모션 업그레이드)
마디마다 용수철과 저항이 있고, 매달린 자리가 빨라지거나 꺾이면 그 반대로 쏠림. 돌려주는 값은 rig.solve의 q['sec'] = {부위: [마디마다 더 돌릴 각]}"""
import numpy as np
# 성질: 빠르기(처음·끝 마디, 1초에 몇 번 흔들리는지) · 저항 · 쏠림 · 중력으로 매달림(1이면 늘 아래를 봄) · 가장 크게 꺾이는 각
KIND = {'tail': (2.6, 1.7, .26, 1.0, 0., 46), 'cloth': (2.2, 1.25, .20, 1.7, .25, 74), 'ear': (4.2, 3.2, .22, .8, 0., 40), 'hat': (3.0, 2.1, .20, 1.0, 0., 48), 'lamp': (1.5, 1.4, .10, 1.0, 1., 70), 'pack': (4.6, 4.6, .24, .45, 0., 16), 'stiff': (5.0, 4.2, .30, .5, 0., 22), 'sting': (9.5, 7.5, .55, .35, 0., 26)}
def chain(r, l):
    """부위 l의 마디(원화 자리)와 매달린 뼈"""
    J = r.J; q = J[l]; par = 'pelvis' if l == 'tail' else 'headb' if l in r.onhead else r.inhand[l] + '3' if l in r.inhand else 'chestb'; root = J[r.inhand[l]][3] if l in r.inhand else q[0]; return np.array(q, float), par, np.array(root, float)
def secondary(r, seq, loop, plan, base=None):
    """seq = [(자세, 초)…], plan = {부위: 성질 이름}. 자세마다 q['sec']을 채움. base = 자세에 이미 적힌 각(q['tl'] = {부위: [마디 각]})이 있으면 그것을 중심으로 흔들림"""
    if not plan: return seq
    Ts = [r.solve({**q, 'sec': {}}) for q, _ in seq]; dt = np.array([d for _, d in seq]); n = len(seq); u = r.u; ang = lambda m: np.degrees(np.arctan2(m.A[0, 1], m.A[0, 0])); out = [dict() for _ in seq]
    for l, kind in plan.items():
        if l not in r.J: continue
        k0 = 0
        if isinstance(kind, tuple) and isinstance(kind[0], str): kind, k0 = kind      # (성질, 몇째 마디부터)
        q5, pb, root = chain(r, l); q5 = q5[k0:]; pb, root = (f'{l}_{k0 - 1}', q5[0]) if k0 else (pb, root); k = len(q5) - 1; f0, f1, z, lean, grav, lim = KIND[kind] if isinstance(kind, str) else kind; P = np.array([T[pb](root) for T in Ts]) / u; W = np.unwrap(np.radians([ang(T[pb]) for T in Ts])); f = np.linspace(f0, f1, k) if k > 1 else np.array([f0]); L = np.maximum(2., np.hypot(*(q5[1:] - q5[:-1]).T) / u); rest = np.arctan2(-(q5[1:, 1] - q5[:-1, 1]), q5[1:, 0] - q5[:-1, 0])      # 쉬는 때 마디가 가리키는 쪽(위가 +)
        idx = list(range(n)); t = np.r_[0, np.cumsum(dt)]; per = t[-1]; H = 1 / 240.
        def at(A, s):      # 시간 s의 값(돌림이면 이어서)
            if loop: s = s % per
            return np.interp(s, t[:-1] if not loop else np.r_[t[:-1], per], A if not loop else np.concatenate([A, A[:1]]))
        turn = W[0] if not loop else W[0]; Wl = W if not loop else W; e = .012; th = np.zeros(k); om = np.zeros(k); w0 = at(Wl, 0); th[:] = w0; start = -3 * per if loop else -.0001; s = start; cur = 0; rec = {}
        own = lambda s: [0.] * k
        lib = [np.radians(np.array((list(q.get('tl', {}).get(l, [])) + [0.] * k)[:k], float)) for q, _ in seq]; lib = np.array(lib)
        marks = list(t[:-1]); mi = 0
        while mi < n:
            if s >= marks[mi] - 1e-9 and s >= -1e-9: rec[mi] = th.copy(); mi += 1; continue
            a = np.array([(at(P[:, i], s + e) - 2 * at(P[:, i], s) + at(P[:, i], s - e)) / e ** 2 for i in (0, 1)]) if loop or e < s < per - e else np.zeros(2); a = np.clip(a, -2600, 2600); a[1] = -a[1]      # 매달린 자리의 빨라짐(위가 +)
            w = at(Wl, s); own9 = np.array([at(lib[:, i], s) for i in range(k)]); prev = w
            for i in range(k):
                tgt = (prev if i else w) * (1 - (grav if i == 0 else grav * .6)) + own9[i]; tgt = tgt if grav < .99 else own9[i]; wn = 2 * np.pi * f[i]; d = rest[i] + th[i]; pull = -(np.cos(d) * a[1] - np.sin(d) * a[0]) / L[i] * lean * .55; om[i] += H * (wn * wn * (tgt - th[i]) - 2 * z * wn * om[i] + np.clip(pull, -900, 900)); th[i] += H * om[i]; b = np.radians(lim) * (1 + .35 * i); ref = tgt
                if th[i] > ref + b: th[i] = ref + b; om[i] *= -.2
                elif th[i] < ref - b: th[i] = ref - b; om[i] *= -.2
                prev = th[i]
            s += H
        for j in range(n): v = rec[j]; w = W[j]; out[j][l] = [0.] * k0 + [float(np.degrees(v[i] - (v[i - 1] if i else w))) for i in range(k)]
    return [({**q, 'sec': {**q.get('sec', {}), **o}}, d) for (q, d), o in zip(seq, out)]
def jelly(seq, loop, amp, f=3.4, z=.2):
    """말랑한 몸(진흙·눈·두꺼비): 떴다 내려앉거나 앞으로 튀면 그 힘으로 출렁(st에 더함)"""
    dt = np.array([d for _, d in seq]); t = np.r_[0, np.cumsum(dt)]; per = t[-1]; Y = np.array([q.get('y', 0) + .35 * abs(q.get('x', 0)) for q, _ in seq], float); H = 1 / 240.; e = .02; s = -3 * per if loop else 0.; v = p = 0.; o = []; wn = 2 * np.pi * f; tt = np.r_[t[:-1], per]; YY = np.r_[Y, Y[0] if loop else Y[-1]]; at = lambda q: np.interp(q % per if loop else np.clip(q, 0, per), tt, YY)
    for i in range(len(seq)):
        while s < t[i] - 1e-9: a = np.clip((at(s + e) - 2 * at(s) + at(s - e)) / e ** 2, -3000, 3000); v += H * (-wn * wn * p - 2 * z * wn * v - a * .011 * amp); p = float(np.clip(p + H * v, -.17, .17)); s += H
        o.append(p)
    return [({**q, 'st': float(np.clip(q.get('st', 0) + b * (1 if loop else min(1, (per - t[i]) / .12)), -.3, .26))}, d) for i, ((q, d), b) in enumerate(zip(seq, o))]
