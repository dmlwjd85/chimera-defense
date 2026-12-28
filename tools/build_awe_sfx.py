# 보스의 무거운 소리 넷(쿵 · 기가 모임 · 포효 · 부서져 흩어짐)을 직접 합성: python3 tools/build_awe_sfx.py → public/assets/sfx/real/awe*.ogg (2026-12-28)
# 녹음을 쓰지 않고 셈으로 만든 소리라 출처 표시가 필요 없음. 작은 스피커에서도 들리게 낮은 소리 위에 배음을 얹음
import numpy as np, subprocess, os, sys
SR = 44100; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'assets', 'sfx', 'real'); rng = np.random.default_rng(7)
def lp(x, f):      # 한 번 굽는 낮은 소리 거르개(f는 숫자나 시간마다의 값)
    a = 1 - np.exp(-2 * np.pi * np.broadcast_to(f, x.shape) / SR); y = np.empty_like(x); s = 0.0
    for i in range(len(x)): s += a[i] * (x[i] - s); y[i] = s
    return y
T = lambda d: np.arange(int(SR * d)) / SR
sweep = lambda f: np.sin(2 * np.pi * np.cumsum(f) / SR)
sat = lambda x, g: np.tanh(x * g) / np.tanh(g)
def save(name, x, loud):      # loud = 가장 센 0.1초의 세기(RMS). 다른 큰 소리(slam 0.29, boss 0.23)에 맞춤
    x = x - x.mean(); x[-1500:] *= np.linspace(1, 0, 1500); w = SR // 10; x = x / max(np.sqrt((x[i:i + w] ** 2).mean()) for i in range(0, len(x) - w, w // 2)) * loud; x = np.tanh(x * 0.95) / 0.95; p = os.path.join(OUT, name + '.ogg')
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libvorbis', '-q:a', '3', p], input=x.astype(np.float32).tobytes(), check=True); print(name, round(len(x) / SR, 2), '초', os.path.getsize(p) // 1024, 'KB')
def boom(seed, f0):
    t = T(1.25); r = np.random.default_rng(seed); n = r.standard_normal(len(t)); body = sweep(f0 * np.exp(-t * 7) + 38) * np.exp(-t * 3.6); body = sat(body, 3.2) * 0.9 + 0.35 * sweep(2 * (f0 * np.exp(-t * 7) + 38)) * np.exp(-t * 5)
    click = lp(n, 2600) * np.exp(-t * 60) * 1.6; rub = lp(lp(n, 420), 700) * np.exp(-t * 4.2) * 5.5; deb = lp(r.standard_normal(len(t)), 1800) * (r.random(len(t)) > 0.9985).astype(float); deb = lp(np.convolve(deb, np.exp(-np.arange(900) / 160), 'same'), 2400) * np.exp(-np.maximum(0, t - 0.16) * 3.4) * (t > 0.12) * 7
    return sat(body + click + rub + deb, 1.5)
def rise():
    t = T(1.9); k = t / t[-1]; n = rng.standard_normal(len(t)); f = 46 + 70 * k ** 2; sub = sat(sweep(f) + 0.6 * sweep(f * 1.5) + 0.4 * sweep(f * 2.01), 2) * k ** 1.3; wind = lp(n, 260 + 2300 * k ** 2) * (0.35 + 0.65 * np.sin(2 * np.pi * (5 + 9 * k) * t) ** 2) * k ** 1.6 * 3.2; hum = sweep(180 + 420 * k ** 2) * 0.16 * k ** 2
    return sat(sub * 0.9 + wind + hum, 1.3) * np.minimum(1, (1 - k) * 22)
def roar():
    t = T(1.55); env = np.minimum(1, t * 11) * np.exp(-np.maximum(0, t - 0.55) * 3.1); n = rng.standard_normal(len(t)); base = 74 * (1 + 0.42 * np.exp(-t * 5)) * (1 - 0.24 * t / t[-1]) * (1 + 0.035 * np.sin(2 * np.pi * 27 * t) + 0.03 * lp(rng.standard_normal(len(t)), 40) * 6)
    ph = np.cumsum(base) / SR; saw = 2 * (ph % 1) - 1; saw2 = 2 * ((ph * 1.007 + 0.3) % 1) - 1; sub = 2 * ((ph * 0.5) % 1) - 1; src = (saw + saw2 + 0.8 * sub) * (0.62 + 0.38 * np.sin(2 * np.pi * 31 * t)) + n * 0.55
    form = lambda f, w: lp(src, f + w) - lp(src, max(40, f - w)); v = form(330, 200) * 1.5 + form(760, 260) * 1.5 + form(1500, 420) * 0.9 + lp(src, 170) * 1.2; return sat(v * env, 2.4)
def ash():      # 부서져 흩어짐: 마른 바람이 높아지며 멀어지고, 작은 조각이 잘그락거림
    t = T(2.1); k = t / t[-1]; n = rng.standard_normal(len(t)); wind = (lp(n, 900 + 3600 * k) - lp(n, 260 + 900 * k)) * np.sin(np.pi * np.minimum(1, k * 1.05)) ** 0.8 * 2.6; low = sweep(70 - 30 * k) * np.exp(-t * 2.2) * 0.7; y = wind + low
    for _ in range(46):
        a = rng.beta(1.6, 1.7) * 1.7; i = int(a * SR); m = int(SR * (0.05 + 0.16 * rng.random())); u = np.arange(m) / SR; f = rng.choice([1320, 1568, 1976, 2349, 2637, 3136, 3951]) * (1 + 0.01 * rng.standard_normal()); y[i:i + m] += (np.sin(2 * np.pi * f * u) + 0.4 * np.sin(2 * np.pi * f * 2.76 * u)) * np.exp(-u * 30) * (0.10 + 0.22 * rng.random())
    return sat(y, 1.2)
if __name__ == '__main__':
    save('aweBoom_1', boom(3, 168), 0.36); save('aweBoom_2', boom(11, 142), 0.36); save('aweRise_1', rise(), 0.17); save('aweRoar_1', roar(), 0.31); save('aweAsh_1', ash(), 0.15)
