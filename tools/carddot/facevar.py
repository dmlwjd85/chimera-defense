"""표정 바꾸기는 도트가 아니라 원화에서: 아래턱을 입꼬리 둘레로 부드럽게 내리고 입속·혀·이빨을 그린 뒤 같은 방법으로 도트로 옮김. 눈 감기는 눈 자리를 둘레 털로 메우고 감은 선을 그음.
좌표는 모두 촘촘한 도트의 칸. mouth = 입꼬리 → 입 끝(윗입술 선), depth = 아래턱 두께, kind = fang(송곳니) · flat(앞니만) · beak(부리) · soft(이빨 없음)"""
import numpy as np, cv2
DARK, RED, PINK, PINK2, WHITE, INK = (74, 18, 24), (0x8c, 0x26, 0x2c), (0xe0, 0x74, 0x78), (0xc4, 0x54, 0x5c), (0xf8, 0xf0, 0xe4), (0x29, 0x1a, 0x1f)
def curve(p, n=60):
    """점들을 지나는 매끈한 선"""
    p = np.array(p, float); t = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]
    from scipy.interpolate import PchipInterpolator
    u = np.linspace(0, t[-1], n); return np.stack([PchipInterpolator(t, p[:, 0])(u), PchipInterpolator(t, p[:, 1])(u)], 1) if len(p) > 2 else np.stack([np.interp(u, t, p[:, i]) for i in (0, 1)], 1)
def fill(im, pts, c): cv2.fillPoly(im, [np.round(np.asarray(pts) * 16).astype(np.int32)], c, cv2.LINE_AA, 4)
def stroke(im, pts, c, w): cv2.polylines(im, [np.round(np.asarray(pts) * 16).astype(np.int32)], False, c, max(1, int(round(w))), cv2.LINE_AA, 4)
def mouth(a, al, s, pts, depth, ang, kind='fang'):
    """a 원화(float), al 투명도, s = 칸 하나의 화소 수. 입이 앞(오른쪽)으로 열림"""
    H, W = al.shape; c = (curve(pts) - 2) * s; c0 = c[0]; d = c[-1] - c0; L = np.hypot(*d); ux = d / L; uy = np.array([-ux[1], ux[0]]); D = depth * s; th = np.radians(ang)
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); X = (xx - c0[0]) * ux[0] + (yy - c0[1]) * ux[1]; Y = (xx - c0[0]) * uy[0] + (yy - c0[1]) * uy[1]; lipx = (c - c0) @ ux; lipy = (c - c0) @ uy; LY = np.interp(X, lipx, lipy).astype(np.float32)
    # 새 자리 (X, Y) → 원래 자리: 턱은 입꼬리를 축으로 th만큼 돌고, 턱 아래 목으로 갈수록 덜 움직임
    X0, Y0 = X.copy(), Y.copy()
    for _ in range(14):
        ly = np.interp(X0, lipx, lipy); below = np.clip((Y0 - ly - D) / (D * 1.7), 0, 1); w = 1 - below * below * (3 - 2 * below); front = np.clip((X0 + L * .12) / (L * .3), 0, 1); side = np.clip(1 - (X0 - L * 1.12) / (L * .35), 0, 1); w = w * front * side; t = th * w; cs, sn = np.cos(t), np.sin(t); X1 = X * cs + Y * sn; Y1 = -X * sn + Y * cs; X0, Y0 = X0 * .4 + X1 * .6, Y0 * .4 + Y1 * .6
    low = (Y0 > np.interp(X0, lipx, lipy)) & (X0 > 0)
    mx = (c0[0] + X0 * ux[0] + Y0 * uy[0]).astype(np.float32); my = (c0[1] + X0 * ux[1] + Y0 * uy[1]).astype(np.float32); wa = cv2.remap(a.astype(np.float32), mx, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE); wl = cv2.remap(al.astype(np.float32), mx, my, cv2.INTER_LINEAR, borderValue=0)
    under = (Y > LY) & (X > -L * .1); o = np.where((low & under)[..., None], wa, a); l = np.where(low & under, wl, al)
    # 벌어진 틈 = 윗입술 선과 내려간 아랫입술 선 사이
    R = np.array([[np.cos(th), -np.sin(th)], [np.sin(th), np.cos(th)]]); lx = lipx * np.clip((lipx + L * .12) / (L * .3), 0, 1); q = np.stack([lipx, lipy], 1) @ R.T; lower = c0 + q[:, :1] * ux + q[:, 1:] * uy
    tip0, tip1 = c[-1], lower[-1]; bulge = [tip0 * (1 - k) + tip1 * k - ux * np.sin(np.pi * k) * L * .10 for k in np.linspace(0, 1, 9)]      # 앞쪽은 살짝 안으로 들어간 곡선
    hole = np.vstack([c, bulge, lower[::-1]]); u8 = np.clip(o, 0, 255).astype(np.uint8).copy(); m = np.zeros((H, W), np.uint8); fill(m, hole, 255); lay = u8.copy(); lay[:] = DARK; G = L * np.tan(th)
    inner = lower - uy * 0; fill(lay, np.vstack([c0 + (c - c0) * [1, 1] + uy * G * .30, lower[::-1]]), RED)
    if kind != 'beak' or True:      # 혀: 아래턱에 얹힌 둥근 살
        tq = np.linspace(.22, .84 if kind != 'beak' else .7, 24); base = np.stack([np.interp(tq, np.linspace(0, 1, len(lower)), lower[:, i]) for i in (0, 1)], 1); hgt = np.sin(np.pi * np.clip((tq - .22) / (tq[-1] - .22), 0, 1)) ** .7 * G * .30; nrm = np.array([np.sin(th) * ux[0] - np.cos(th) * uy[0], np.sin(th) * ux[1] - np.cos(th) * uy[1]]); top = base + nrm * hgt[:, None]; fill(lay, np.vstack([base + nrm * -s, top[::-1]]), PINK2); fill(lay, np.vstack([base + nrm * hgt[:, None] * .45, top[::-1]]), PINK)
    def tooth(line, k, w, h, sg):
        i = int(k * (len(line) - 1)); p = line[i]; j = min(len(line) - 1, i + 1); tv = line[j] - line[max(0, i - 1)]; tv = tv / max(1e-6, np.hypot(*tv)); nv = np.array([-tv[1], tv[0]]) * sg; pts = [p - tv * w / 2, p + tv * w / 2, p + nv * h * .55 + tv * w * .32, p + nv * h + tv * w * .05, p + nv * h * .55 - tv * w * .22]; stroke(lay, np.vstack([pts, pts[:1]]), INK, s * .5); fill(lay, pts, WHITE)
    if kind == 'fang':
        for k in (.36, .47, .58): tooth(c, k, 1.7 * s, min(1.6 * s, G * .18), 1)
        for k in (.42, .55): tooth(lower, k, 1.6 * s, min(1.5 * s, G * .16), -1)
        tooth(lower, .83, 2.0 * s, min(3.6 * s, G * .40), -1); tooth(c, .74, 2.7 * s, min(6.2 * s, G * .60), 1); tooth(c, .93, 1.8 * s, min(2.2 * s, G * .25), 1)
    elif kind == 'flat':
        for k in (.84, .95): tooth(c, k, 2.4 * s, min(3.2 * s, G * .35), 1)
    k = (m / 255.)[..., None]; u8 = (u8 * (1 - k) + lay * k); l = np.maximum(l, m / 255.); u8 = np.clip(u8, 0, 255).astype(np.uint8).copy(); stroke(u8, c, INK, s * 1.15); stroke(u8, lower, INK, s * .95)
    return u8.astype(np.float32), l.astype(np.float32)
def lids(a, al, s, eyes, down=True):
    """눈 감기. eyes = [(가운데x, 가운데y, 반너비, 반높이, 기울기도)…]"""
    u8 = np.clip(a, 0, 255).astype(np.uint8); m = np.zeros(al.shape, np.uint8)
    for x, y, rx, ry, t in eyes: cv2.ellipse(m, (int((x - 2) * s), int((y - 2) * s)), (int(rx * s * 1.12), int(ry * s * 1.2)), t, 0, 360, 255, -1)
    if u8.shape[0] > 700: q = cv2.resize(u8, None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA); z = cv2.inpaint(q, cv2.resize(m, q.shape[1::-1], interpolation=cv2.INTER_NEAREST), 5, cv2.INPAINT_TELEA); z = cv2.resize(z, u8.shape[1::-1], interpolation=cv2.INTER_CUBIC)
    else: z = cv2.inpaint(u8, m, 5, cv2.INPAINT_TELEA)
    k = cv2.GaussianBlur(m, (0, 0), s * .4)[..., None] / 255.; u8 = (u8 * (1 - k) + z * k).astype(np.uint8).copy()
    for x, y, rx, ry, t in eyes:
        th = np.radians(t); v = np.linspace(-1, 1, 24); p = np.stack([v * rx * 1.05, (1 - v * v) * ry * .75 - ry * .1], 1) @ np.array([[np.cos(th), np.sin(th)], [-np.sin(th), np.cos(th)]]); p = (p + (x - 2, y - 2)) * s; stroke(u8, p, INK, s * 1.7)
    return u8.astype(np.float32), al
