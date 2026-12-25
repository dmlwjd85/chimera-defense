"""동굴: 바위 턱을 겹겹이 쌓은 둥근 굴, 종유석·석순, 그림 위에 새기는 용암 핏줄"""
from epic import *
CW, CH = 960, 214      # 동굴 뒤쪽 그림 크기(칸). (480, 184)이 입체의 (0, 0, 0)
def mouth(rx, ry, cy, z, seed, mat=0, n=26, size=(34, 26, 26), jag=.12, top=True):
    """굴 테두리 한 겹: 둥근 구멍(반지름 rx·ry, 가운데 높이 cy) 둘레에 바위 덩이를 두름"""
    q = np.random.default_rng(seed); P = []
    for t in np.linspace(-.35, np.pi + .35, n):
        for ring_ in range(3): k = 1 + jag * q.uniform(-1, 1) + ring_ * (size[0] * 1.25) / rx; ky = 1 + jag * q.uniform(-1, 1) + ring_ * (size[1] * 1.3) / ry; x, y = np.cos(t) * (rx * k + size[0] * .75), cy + np.sin(t) * (ry * ky + size[1] * .75); P.append(pr('box', (x, y, z - ring_ * 3 + q.uniform(-6, 6)), tuple(s_ * q.uniform(.75, 1.25) for s_ in size), mat, 0 if ring_ else 2, (q.uniform(-.5, .5), q.uniform(-.4, .4), q.uniform(-.5, .5)), size[1] * .34, (2.2, .05), (size[1] * .20, .052), 6, 0, seed + len(P)))
    return P
def spikes(L_, mat=0, seed=1):
    """종유석(h > 0, 천장 y에서 아래로)·석순(h < 0, 바닥에서 위로). L_ = (x, y, z, 반지름, 길이)"""
    q = np.random.default_rng(seed); P = []
    for x, y, z, r, h in L_:
        dn = h > 0; h = abs(h); R = (0, 0, np.pi) if dn else (0, 0, 0); P.append(pr('cone', (x, y, z), (r, h, r * .9), mat, 0, R, 0, (r * .16, .9 / r), (r * .22, .8 / r), .72, 0, seed + len(P)))
        for _ in range(2): a = q.uniform(-1, 1) * r * 1.1; k = q.uniform(.35, .65); P.append(pr('cone', (x + a, y + (1 if dn else -1) * h * .03, z + q.uniform(-.4, .8) * r), (r * .55, h * k, r * .5), mat, 0, R, 0, (r * .10, 1.2 / r), (r * .14, 1.2 / r), .75, 0, seed + 50 + len(P)))
    return P
def dig(P, M, sun, sunc, amb, lamps=(), pitch=.06, ss=2, key=''):
    """동굴 그림 → (빛 값, 깊이). 같은 장면은 저장해 둔 것을 씀. 조각 400개까지"""
    import hashlib; P, M = np.array(P, np.float32), np.array(M, np.float32); assert len(P) <= 400, len(P); k = hashlib.md5(P.tobytes() + M.tobytes() + repr((sun, sunc, amb, lamps, pitch, ss, key)).encode()).hexdigest(); f = f'/tmp/vcache/{k}.npz'; os.makedirs('/tmp/vcache', exist_ok=True)
    if os.path.exists(f): c = np.load(f); return c['o'], c['z']
    o, z = carve(P, M, CW, CH, 480, 184, sun, sunc, amb, pitch, ss, lamps=lamps, far=420); np.savez(f, o=o, z=z); return o, z
def lava(lin, P, w0, w1, sd, on, col=((.9, .10, .02), (2.6, .55, .08), (5., 2.4, .6)), glow=.55):
    """벽을 타고 흐르는 용암 핏줄(빛 값에 더함): 가운데는 하얗게 달고 둘레 바위는 붉게 물듦"""
    h, w = lin.shape[:2]; d, u = near_line(P); d, u = d[:h], u[:h]; d = d + 1.7 * fbm(sd, 9)[:h] + 1.2 * fbm(sd + 1, 4)[:h]; k = (w0 + (w1 - w0) * u) * on; k = np.maximum(k, 1e-3); C = [np.array(c, np.float32) for c in col]; g = np.exp(-np.maximum(0, d - k) / (k * 4.5 + 2)) * on; lin = lin * (1 + 1.6 * g[..., None] * C[0] / C[0].max()) + C[0] * (g ** 2 * glow * .35)[..., None]; crust = .75 + .45 * fbm(sd + 2, 7)[:h]
    for t, c in ((1.5, C[0] * .55), (1.0, C[1]), (.52, C[2])): m = (d < k * t) & (on > 0); lin[m] = (c * crust[..., None])[m]
    return lin
