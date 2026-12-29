"""사람 목소리 → 괴물 목소리: 몸집(음높이와 울림통을 함께 낮춤) · 으르렁거림(목청 떨림 두 번에 한 번씩 눌림) · 가슴 울림(한 옥타브 아래) · 찢어지는 거친 결 · 그 스테이지의 울림"""
import subprocess, numpy as np, scipy.signal as sg, parselmouth as pm
SR = 24000
def rb(x, st=0., tempo=1., hold=0.):             # st = 음높이와 울림통을 함께, hold = 울림통은 두고 음높이만
    if abs(st) < .01 and abs(tempo - 1) < .005 and abs(hold) < .01: return x.copy()
    f = f'aresample=48000,rubberband=pitch={2 ** (st / 12):.5f}:tempo={tempo:.4f}:pitchq=quality:window=short' + (f',rubberband=pitch={2 ** (hold / 12):.5f}:formant=preserved:pitchq=quality:window=short' if hold else '') + f',aresample={SR}'
    b = subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-af', f, '-f', 'f32le', '-'], input=x.astype(np.float32).tobytes(), capture_output=True); assert not b.returncode, b.stderr[-300:]
    return np.frombuffer(b.stdout, np.float32).astype(np.float64)
def fit(y, n): return y[:n] if len(y) >= n else np.pad(y, (0, n - len(y)))
def bp(x, lo, hi, o=2): return sg.sosfiltfilt(sg.butter(o, [lo / (SR / 2), min(.99, hi / (SR / 2))], 'band', output='sos'), x)
def lp(x, f, o=2): return sg.sosfiltfilt(sg.butter(o, f / (SR / 2), 'low', output='sos'), x)
def hp(x, f, o=2): return sg.sosfiltfilt(sg.butter(o, f / (SR / 2), 'high', output='sos'), x)
def rms(x): return float(np.sqrt(np.mean(x ** 2)) + 1e-9)
def env(x, ms=12.): n = int(ms / 1000 * SR); return np.sqrt(np.convolve(x ** 2, np.ones(n) / n, 'same') + 1e-12)
def f0(x):
    p = pm.Sound(x, SR).to_pitch(None, 45, 380); t, q = p.xs(), p.selected_array['frequency']; v = q > 0
    if v.sum() < 3: return np.full(len(x), 90.), 90.
    m = float(np.median(q[v])); q = np.clip(q, m * .6, m * 1.7); return np.interp(np.arange(len(x)) / SR, t[v], sg.medfilt(q[v], 5)), m
def growl(x, depth, div=2, seed=3, wob=.2, by=None):
    """목청이 div번 떨 때마다 한 번씩 눌리는 으르렁거림. 고르지 않게 흔들려야 짐승 소리"""
    if depth <= 0: return x
    r = np.random.default_rng(seed); f, _ = f0(x if by is None else by); n = len(x); k = max(4, n // 900); j = np.interp(np.arange(n), np.linspace(0, n, k), r.normal(0, wob, k)); a = np.interp(np.arange(n), np.linspace(0, n, k), r.uniform(.72, 1.1, k)); ph = 2 * np.pi * np.cumsum(np.clip(f / div, 26, 82) * (1 + j)) / SR
    m = 1 - np.clip(depth * a, 0, .95) * (.5 - .5 * np.cos(ph)) ** 1.4; y = x * m; return y * rms(x) / rms(y)
def chaos(x, ms, lo=24, hi=75, seed=5):
    """목청이 제멋대로 떨리는 포효: 시간축을 1초에 24~75번 불규칙하게 밀고 당김(ms = 미는 폭)"""
    if ms <= 0: return x
    r = np.random.default_rng(seed); q = bp(r.normal(0, 1, len(x) + 2 * SR), lo, hi)[SR:SR + len(x)]; q = q / rms(q) * ms / 1000 * SR * env(x, 40) / (np.percentile(env(x, 40), 95) + 1e-9); i = np.arange(len(x)); return np.interp(i + q, i, x)
def throat(x, order=26, seed=9):
    """같은 말을 목청 대신 거친 숨으로 낸 소리(말소리의 틀에 바람 소리를 넣음). 포효에 섞이는 숨"""
    r = np.random.default_rng(seed); n = 600; h = n // 2; w = np.hanning(n); y = np.zeros(len(x) + n); e = np.r_[x[0], x[1:] - .95 * x[:-1]]
    for i in range(0, len(x) - n, h):
        q = e[i:i + n] * w; g = np.sqrt(np.mean(q ** 2))
        if g < 1e-5: continue
        c = np.correlate(q, q, 'full')[n - 1:n + order]; c[0] *= 1.0001; c = c * np.exp(-.5 * (np.arange(order + 1) * 90 / SR * 2 * np.pi) ** 2)
        from scipy.linalg import solve_toeplitz
        a = solve_toeplitz(c[:-1], c[1:]); z = sg.lfilter([1], np.r_[1, -a], r.normal(0, 1, n + 200))[200:]; y[i:i + n] += z / (rms(z)) * g * w
    return sg.lfilter([1], [1, -.95], y)[:len(x)]
def shelf(x, f, db, hi=False):
    A = 10 ** (db / 40); w = 2 * np.pi * f / SR; c, s = np.cos(w), np.sin(w); al = s / 2 * np.sqrt(2); q = 2 * np.sqrt(A) * al; g = -1 if hi else 1
    b = [A * ((A + 1) - g * (A - 1) * c + q), g * 2 * A * ((A - 1) - g * (A + 1) * c), A * ((A + 1) - g * (A - 1) * c - q)]; a = [(A + 1) + g * (A - 1) * c + q, -g * 2 * ((A - 1) + g * (A + 1) * c), (A + 1) + g * (A - 1) * c - q]; return sg.lfilter(np.array(b) / a[0], np.array(a) / a[0], x)
def bell(x, f, db, q=.9):
    A = 10 ** (db / 40); w = 2 * np.pi * f / SR; al = np.sin(w) / (2 * q); c = np.cos(w); return sg.lfilter(np.array([1 + al * A, -2 * c, 1 - al * A]) / (1 + al / A), np.array([1, -2 * c / (1 + al / A), (1 - al / A) / (1 + al / A)]), x)
def comp(x, th=-20., ratio=3.2, mk=0.):
    e = env(x, 18); d = 20 * np.log10(e / (np.percentile(e, 97) + 1e-9)); g = np.where(d > th, (th - d) * (1 - 1 / ratio), 0.); g = sg.sosfiltfilt(sg.butter(1, 14 / (SR / 2), output='sos'), g); return x * 10 ** ((g - th * (1 - 1 / ratio) * .5 + mk) / 20)
def ir(sec, bright, pre=.012, early=6, seed=7):
    r = np.random.default_rng(seed); n = int(sec * SR); t = np.arange(n) / SR; y = r.normal(0, 1, n) * 10 ** (-3 * t / sec); y = lp(y, bright, 1); y[:int(pre * SR)] = 0
    for k in range(early): i = int((pre + r.uniform(0, .07)) * SR); y[i] += r.choice([-1, 1]) * 9 * .75 ** k
    return y / np.sqrt((y ** 2).sum())
ROOM = dict(cave=(1.7, 2600, .03), hall=(1.35, 3200, .02), tomb=(1.0, 2200, .015), woods=(.55, 3000, .028), sky=(.9, 1700, .06), pit=(.8, 1500, .012))
def room(x, name, mix):
    if not name or mix <= 0: return x
    s, b, p = ROOM[name]; h = ir(s, b, p); y = sg.fftconvolve(np.r_[x, np.zeros(int(s * .8 * SR))], h)[:len(x) + int(s * .8 * SR)]; y = hp(y, 180); return np.r_[x, np.zeros(len(y) - len(x))] + y * mix * rms(x) / rms(y[:len(x)])
def armor(x, mix):                               # 쇠 갑옷 속에서 울리는 소리
    y = np.zeros_like(x)
    for f, q in ((212, 9), (377, 11), (655, 13), (1130, 15), (1890, 16)): b, a = sg.iirpeak(f / (SR / 2), q); y += sg.lfilter(b, a, x)
    return x + y * mix * rms(x) / rms(y)
def monster(x, st=-4., tempo=1., hold=0., gr=.6, div=2, sub=.4, dr=.35, br=.3, twin=None, arm=0., rm=None, mix=.2, low=3.5, pres=4., wob=.2, ch=0., seed=3):
    x = hp(np.asarray(x, float), 45); x = x / (np.abs(x).max() + 1e-9) * .8; y = chaos(comp(rb(x, st, tempo, hold)), ch); n = len(y); a = y.copy()
    if dr > 0: c = bp(y, 260, 3600); c = lp(np.tanh(c / rms(c) * 1.9), 5200); a = a + c * dr * rms(y) / rms(c)      # 찢어지는 결(작은 스피커에서도 들리는 가운데 소리)
    if br > 0: q = hp(throat(y), 200); a = a + q * br * rms(y) / rms(q)      # 거친 숨
    a = growl(a, gr, div, seed, wob, by=y)      # 결과 숨까지 한 목청으로 함께 떨게(따로 떨리면 떨림이 메워져 밋밋해짐)
    s = lp(fit(rb(y, -12), n), 260); a = a + s * sub * rms(a) / rms(s)      # 가슴 울림
    if twin: q = growl(fit(rb(x, st + twin[0], tempo, hold), n), gr, 3, seed + 5, wob); d = int(twin[1] * SR); a = a + np.r_[np.zeros(d), q[:n - d]] * twin[2] * rms(a) / rms(q)      # 쌍둥이 머리
    a = shelf(a, 135, low); a = bell(a, 380, -2.); a = bell(a, 2700, pres, .8); a = armor(a, arm) if arm else a; a = room(a, rm, mix); return a / (np.abs(a).max() + 1e-9) * .9
def rough(x):
    """거친 정도: 말소리 세기가 1초에 30~150번 흔들리는 몫(비명과 으르렁거림이 사납게 들리는 까닭)"""
    e = np.abs(sg.hilbert(bp(x, 200, 4000))); e = lp(e, 220); e = sg.resample_poly(e, 1, 40); w = 256; P = []
    for i in range(0, len(e) - w, w // 2):
        q = e[i:i + w]
        if q.mean() < .15 * e.max(): continue
        S = np.abs(np.fft.rfft((q - q.mean()) * np.hanning(w))) ** 2; f = np.fft.rfftfreq(w, 40 / SR); P.append(np.sqrt(S[(f >= 30) & (f <= 150)].sum()) / (q.mean() * w))
    return 100 * float(np.mean(P)) if P else 0.
