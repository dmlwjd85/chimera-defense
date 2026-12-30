"""진키메라 아우라(2026-12-30 "기존키메라 이미지를 재사용하되 아우라를 넣어줘"): 종마다 반쪽 오라 한 장 → public/assets/fx/bossart/true_<종>.webp + bossFxMeta.js
  왼쪽 반은 앞 부모, 오른쪽 반(뒤집어 씀)은 뒤 부모의 빛깔 → 짝마다 두 빛깔이 다름. 몸 테두리 빛과 놓는 자리는 src/scenes/trueAura.js
  veil = 발밑에서 피어 몸을 감싸 오르는 영기(뒤), lick = 발치에서 앞으로 낮게 날름거리는 불꽃(앞)
  python3 tools/dotpaint/ult/aura.py [종…]"""
import sys, ults
from ults import *
C_ = C; Z = .75
# 종마다 빛깔: 필살기 빛깔을 바탕으로 짝을 지었을 때 서로 갈라져 보이게 색을 벌림
AUR = dict(RAMP, bison=C_((0, '#3a0f3e'), (.16, '#8a2440'), (.34, '#e0603a'), (.56, '#ffb48a'), (.78, '#ffe8dc'), (1, '#ffffff')), crow=C_((0, '#160634'), (.16, '#4a1a8a'), (.34, '#9a3ae0'), (.54, '#ff7ab0'), (.76, '#ffe0c0'), (1, '#ffffff')),
           dog=C_((0, '#2a0632'), (.16, '#8a0c30'), (.34, '#f0301c'), (.56, '#ff8a30'), (.78, '#ffe08a'), (1, '#ffffff')), rooster=C_((0, '#4a0c4a'), (.16, '#b01c5a'), (.34, '#ff5a6a'), (.54, '#ffb04a'), (.76, '#fff4b4'), (1, '#ffffff')),
           ant=C_((0, '#3a0a3a'), (.16, '#8a1650'), (.34, '#e83a4a'), (.56, '#ff9a5a'), (.78, '#ffe4b8'), (1, '#ffffff')), monkey=C_((0, '#2a1450'), (.16, '#8a2a3c'), (.34, '#f0761c'), (.56, '#ffd03a'), (.78, '#fff6b8'), (1, '#ffffff')))
def veil(R, S, w=400, h=400, n=14, seed=3):
    """몸 둘레를 감싸 오르는 영기: 발밑 고리와 몸 윤곽(달걀꼴)에서 피어, 몸을 비켜 양옆으로 오르다 머리 위에서 뾰족하게 모임"""
    f = Flow(w, h, 2, 1, wall=0); E = []; M = Motes(seed); z = rng(seed); cx, fy = w / 2, h - 46; ang = np.arctan2((f.gy - fy) / 24, (f.gx - cx) / 126); rr = np.hypot((f.gx - cx) / 126, (f.gy - fy) / 24)
    egg = lambda X, Y, k=1.: np.hypot((X - cx) / (100 * k), (Y - fy + 92) / (112 * k)); G = egg(f.gx, f.gy); eg = egg(f.X, f.Y); ea = np.arctan2(f.gy - fy + 92, f.gx - cx)
    for i in range(n + 30):
        for k in range(3):
            q = i + k / 3; N = fbm(ang * 2.4 + 7, rr * 1.2 - q * .34, q * .22, 0, 3, .6, seed); src = np.exp(-((rr - .86) / .20) ** 2) * cl(N * 3.4 - 1.35) * (.5 + .6 * np.abs(np.cos(ang))); N2 = fbm(ea * 3.2 + 3, G * 2 - q * .3, q * .3, 0, 3, .6, seed + 9); rim = np.exp(-((G - 1) / .09) ** 2) * cl(N2 * 3.6 - 1.5) * (f.gy < fy - 6)
            f.d[0] += src * .42 + rim * .34; e = f.low(f.d[0]); wob = fbm(f.X / 40, f.Y / 52 - q * .18, q * .15, 0, 2, .5, seed + 5) - .5; up = cl((fy - 112 - f.Y) / (h * .46)); inn = cl((1.04 - eg) * 3)
            f.push(wob * .75 * cl(e * 2) - (f.X - cx) / (w * .5) * .95 * up ** 1.2 * cl(e * 1.8) + (f.X - cx) / 70 * inn * .22, -np.minimum(e, 1.1) * .40 - .03 * cl(e * 3)); f.step(1., .46, 24, .968, (.944,), .004)
        if i >= 10: m = 5; a = z.uniform(0, 2 * np.pi, m); M.add(cx + 132 * np.cos(a), fy - 60 + 78 * np.sin(a), z.normal(0, .4, m), -z.uniform(1.5, 4, m), z.uniform(12, 24, m), z.uniform(.7, 1.3, m))
        b = np.zeros((h, w), F); M.draw(b, None, drag=.985, wob=.3, g=-.05, tail=2., star=.34)
        if i >= 26: E.append(np.stack([f.d[0], b]))
    return [half(paint(e, R, S, w, h), w, h) for e in loop(E, 4)]
def lick(R, S, w=400, h=150, n=14, seed=8):
    """발치 앞쪽: 낮은 불꽃 혀와 빛가루(몸을 가리지 않게 얇게)"""
    f = Flow(w, h, 2, 1, wall=0); E = []; M = Motes(seed); z = rng(seed); cx, fy = w / 2, h - 46
    for i in range(n + 24):
        for k in range(3):
            q = i + k / 3; N = fbm(f.gx / 22, f.gy / 20 - q * .4, q * .3, 0, 3, .6, seed); arc_ = fy + 21 * np.sqrt(np.maximum(0, 1 - ((f.gx - cx) / 132) ** 2)); f.d[0] += np.exp(-((f.gy - arc_) / 5) ** 2) * (np.abs(f.gx - cx) < 130) * cl(N * 3.6 - 1.75) * .42; e = f.low(f.d[0]); f.push((fbm(f.X / 30, f.Y / 30 - q * .2, q * .2, 0, 2, .5, seed + 2) - .5) * .8 * cl(e * 2), -np.minimum(e, .9) * .34); f.step(1., .3, 20, .965, (.935,), .004)
        if i >= 10: m = 3; x = cx + z.uniform(-126, 126, m); M.add(x, fy + 16 * np.sqrt(np.maximum(0, 1 - ((x - cx) / 132) ** 2)), 0, -z.uniform(1.5, 3.4, m), z.uniform(10, 18, m), z.uniform(.6, 1.1, m))
        b = np.zeros((h, w), F); M.draw(b, None, drag=.98, wob=.25, tail=1.8, star=.4)
        if i >= 20: E.append(np.stack([f.d[0], b]))
    return [half(paint(e, R, S, w, h), w, h) for e in loop(E, 4)]
def paint(e, R, S, w, h): I = e[0]; I = I + .55 * np.maximum(0, I - blur(I, 3)); q = Fr(w, h); q.fade_bottom = False; q.light(I ** 1.1, R, 1.15, cover=.92); q.light(e[1], S, 1.4, steps=0); q.bloom(.5, (4, 15)); return q
class Half:
    """그림 왼쪽 반(가운데로 갈수록 옅어짐). 두 반이 겹치는 자리에서 두 빛깔이 섞임"""
    def __init__(s, a): s.a = a; s.H, s.W = a.shape[:2]; s.w, s.h = s.W / 2, s.H / 2
def half(q, w, h): a = q.a.copy(); W = w // 2 + 40; x = np.arange(W); m = 1 - ss(x, w / 2 - 44, w / 2 + 38); a = a[:, :W].copy(); a[..., 3] = (a[..., 3] * m[None]).astype(a.dtype); al = a[..., 3:].astype(F) / 255; c = cv2.resize(np.dstack([a[..., :3] * al, al * 255]), None, fx=Z, fy=Z, interpolation=cv2.INTER_AREA); k = np.maximum(c[..., 3:] / 255, 1e-3); return Half(np.dstack([cl(c[..., :3] / k, 0, 255), c[..., 3]]).astype(np.uint8))      # 화면 크기에 맞춰 줄여 담음
ANC.update(veil=lambda w, h: ((w - 40 * Z) / w, 1 - 46 * Z / h), lick=lambda w, h: ((w - 40 * Z) / w, 1 - 46 * Z / h))
def build(k): R, S = AUR[k], SPARK[k]; s_ = 3 + hash_(k) % 5; return pack('true_' + k, dict(veil=(veil(R, S, seed=s_), 74, 1.), lick=(lick(R, S, seed=s_ + 6), 74, 1.)))
if __name__ == '__main__':
    import warnings; warnings.filterwarnings('ignore')
    for k in (sys.argv[1:] or RAMP): build(k)
