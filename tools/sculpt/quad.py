"""네발 동물 뼈대. 몸 치수(D)와 자세(P)를 받아 뼈마다 행렬을 냄. 좌표: x 앞 · y 위 · z 보는 쪽. 1 = 도트 한 칸.
자세 값(모두 생략 가능 = 선 자세)
  x y        골반 자리 옮김      pitch yaw roll  몸통 전체 돌림(골반 기준)
  bend       등 굽히기(+ = 등을 둥글게)   side 몸을 옆으로 휘기   sq 숨(가슴 부풀기 0~1)
  neck head  [끄덕, 옆, 갸웃] 도        jaw 입 벌리기(도)       ear 귀 눕히기(도)
  tail       [[끄덕, 옆] ×4] 도(앞 마디에 더해짐)
  fn ff hn hf  발 [x, y, 발끝 숙임(도), z] — 선 자리에서 옮긴 양. 발목·무릎은 저절로
  eye 0 뜸 ~ 1 감음 · mad 0~1 찌푸림"""
import numpy as np
from sculpt import V, rot, mat, frame, unit, ik2
LEGS = ('fn', 'ff', 'hn', 'hf')
def legs_side(k): return 1 if k[1] == 'n' else -1

def pose(D, P):
    g = lambda k, d=0: P.get(k, d); M = {}
    SL = .083      # 몸이 살짝 보는 쪽을 향해 있어, 앞으로 가면 화면에서 내려앉는 만큼 올려 줌(발밑선이 늘 같은 줄)
    root = mat(rot(g('yaw'), g('pitch'), g('roll')), V(D['hip'][0] + g('x'), D['hip'][1] + g('y') + SL * g('x'), g('z')))
    b, s = g('bend'), g('side'); M['pelvis'] = root @ mat(rot(-s * .5, b * .5, 0), V(0, 0, 0))
    M['loin'] = M['pelvis'] @ mat(rot(s * .5, -b * .5, 0), V(*D['loin'])); M['chest'] = M['loin'] @ mat(rot(s * .5, -b * .5, 0), V(*D['chest'])); k = 1 + .035 * g('sq'); M['chest'][:3, :3] *= k
    n, h = (list(g('neck', [0, 0, 0])) + [0, 0])[:3], (list(g('head', [0, 0, 0])) + [0, 0])[:3]
    M['neck'] = M['chest'] @ mat(rot(n[1], n[0], n[2]), V(*D['neck'])); M['head'] = M['neck'] @ mat(rot(D['headyaw'] + h[1], h[0], h[2]), V(*D['head']))
    M['jaw'] = M['head'] @ mat(rot(0, -g('jaw'), 0), V(*D['jaw'])); e = min(g('ear'), 40)
    for k, z in (('earn', 1), ('earf', -1)): p = V(*D['ear']); p[2] *= z; M[k] = M['head'] @ mat(rot(0, e, z * e * .35), p)
    t = g('tail', [[0, 0]] * 4); m = M['pelvis'] @ mat(rot(0, D['tailrest'][0], 0), V(*D['tail']))
    for i in range(4):
        for up in range(0, 90, 4):      # 꼬리가 땅을 뚫지 않게: 닿으면 그 마디부터 들림
            q = m @ mat(rot(t[i][1], t[i][0] + (D['tailrest'][i] if i else 0) - up, 0), V(-D['taillen'] if i else 0, 0, 0)); e = q @ V(-D['taillen'], 0, 0, 1)
            if e[1] - SL * e[0] >= D['tailr'][i]: break
        m = q; M[f'tail{i}'] = m
    for k in LEGS:
        z = legs_side(k); f = list(g(k, [0, 0, 0, 0])); f += [0] * (4 - len(f)); hind = k[0] == 'h'; S = D['hind' if hind else 'fore']
        par = M['pelvis' if hind else 'chest']; a = (par @ V(*S['top'][:2], S['top'][2] * z, 1))[:3]; R = rot(g('yaw') * .6, 0, 0)
        p = np.radians(f[2]); a1, a2, c1, c2 = D['pawsize']; tip = max(0, np.hypot(a1 * np.sin(p), a2 * np.cos(p)) + c1 * np.sin(p) - c2 * np.cos(p)) - (a2 - c2)     # 발끝으로 서면 그만큼 발목이 올라감(발이 땅에 안 박히게)
        fx = S['foot'][0] + S.get('stag', 0) * (z < 0) + f[0]; ball = V(fx, f[1] + SL * fx + max(0, tip), S['foot'][1] * z + f[3]); Rp = R @ rot(0, -f[2], 0)     # 발볼(바닥에 닿는 앞쪽)을 축으로 발끝 숙임
        heel = ball + Rp @ V(-S['heel'][0], S['heel'][1], 0); ax = par[:3, 0]
        if hind:
            up = Rp @ rot(0, S['hock'], 0) @ V(0, S['met'], 0); ank = heel + up; knee, ank2 = ik2(a, ank, S['l1'], S['l2'], ax + V(0, .15, 0)); d = ank2 - ank; heel = heel + d; ball = ball + d
            M[k + '3'] = mat(frame(heel - ank2, ax), ank2)
        else: knee, ank2 = ik2(a, heel, S['l1'], S['l2'], -ax + V(0, .55, 0)); d = ank2 - heel; ball = ball + d
        M[k + '1'] = mat(frame(knee - a, ax), a); M[k + '2'] = mat(frame(ank2 - knee, ax), knee); M[k + 'p'] = mat(Rp @ rot(z * 0 + D.get('pawyaw', 26), 0, 0), ball)
    return M
