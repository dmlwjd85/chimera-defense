"""BGM 합성 도구 상자 (2026-12-04). 샘플·녹음 없이 numpy 로만 소리를 만든다.
- 악기: 사인파 합산(가산 합성) · 잡음 · 간단한 필터. 외부 소리 파일을 쓰지 않는다.
- 이음새 없는 반복: 모든 소리를 곡 길이 안에 '감아서' 더하고(꼬리가 처음으로 이어짐), 울림(리버브)도 원형 합성곱으로 건다.
"""
import re, math, subprocess, tempfile, os
import numpy as np
from scipy.signal import butter, sosfilt

SR = 32000
_NOTE = re.compile(r'^([A-Ga-g])([#b]?)(-?\d)$')
_PC = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}


def midi(name):
    m = _NOTE.match(name)
    if not m:
        raise ValueError('bad note ' + name)
    l, acc, o = m.groups()
    return 12 * (int(o) + 1) + _PC[l.upper()] + (1 if acc == '#' else -1 if acc == 'b' else 0)


def hz(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def parse_seq(text, default=1.0):
    """'B4 C#5:0.5 r:1 D5' -> [(start_beat, dur, midi or None)] ; '|' 는 읽기용이라 무시."""
    out, t = [], 0.0
    for tok in text.replace('|', ' ').split():
        name, _, d = tok.partition(':')
        dur = float(d) if d else default
        out.append((t, dur, None if name in ('r', 'R') else midi(name)))
        t += dur
    return out


def seq_len(text, default=1.0):
    ev = parse_seq(text, default)
    return ev[-1][0] + ev[-1][1] if ev else 0.0


# ---------------- 코드(화음) ----------------
_QUAL = {'': (0, 4, 7), 'm': (0, 3, 7), '7': (0, 4, 7, 10), 'm7': (0, 3, 7, 10), 'dim': (0, 3, 6), 'sus4': (0, 5, 7),
         'maj7': (0, 4, 7, 11), 'dim7': (0, 3, 6, 9), 'm6': (0, 3, 7, 9), '5': (0, 7)}


def chord_pcs(name):
    m = re.match(r'^([A-G][#b]?)(.*)$', name)
    root = midi(m.group(1) + '0') % 12
    q = _QUAL[m.group(2)]
    return root, q


def chord_tones(name, octave):
    root, q = chord_pcs(name)
    base = 12 * (octave + 1) + root
    return [base + i for i in q]


def prog(text, bpb):
    """'Em | D | G D' -> [(start_beat, dur_beats, chord)] ; 한 마디 안의 화음은 같은 길이로 나눔."""
    out, t = [], 0.0
    for bar in text.split('|'):
        ch = bar.split()
        if not ch:
            continue
        d = bpb / len(ch)
        for c in ch:
            out.append((t, d, c))
            t += d
    return out


def arp(pr, step, pat, octave, dur=None, vel=0.8, bars_from=0, bars_to=1e9, bpb=4):
    """화음 위 아르페지오: pat 은 화음음 번호(0=근음, 3=한 옥타브 위 근음 ...)."""
    ev = []
    for (s, d, c) in pr:
        tones = chord_tones(c, octave)
        n = int(round(d / step))
        for i in range(n):
            t = s + i * step
            if not (bars_from * bpb <= t < bars_to * bpb):
                continue
            k = pat[i % len(pat)]
            if k is None:
                continue
            m = tones[k % len(tones)] + 12 * (k // len(tones))
            ev.append((t, dur or step, m, vel))
    return ev


def bassline(pr, pat, octave, bars_from=0, bars_to=1e9, bpb=4, vel=0.9):
    """pat: [(박 위치(화음 안), 길이, 음정 오프셋 반음)]"""
    ev = []
    for (s, d, c) in pr:
        root, _ = chord_pcs(c)
        base = 12 * (octave + 1) + root
        for (o, l, iv) in pat:
            if o < d - 1e-9 and bars_from * bpb <= s + o < bars_to * bpb:
                ev.append((s + o, l, base + iv, vel))
    return ev


def pad(pr, octave, bars_from=0, bars_to=1e9, bpb=4, vel=0.6, tones=None):
    ev = []
    for (s, d, c) in pr:
        if not (bars_from * bpb <= s < bars_to * bpb):
            continue
        for m in chord_tones(c, octave):
            ev.append((s, d, m, vel))
    return ev


def melody_events(text, default, start=0.0, vel=0.9, transpose=0):
    return [(start + t, d, m + transpose, vel) for (t, d, m) in parse_seq(text, default) if m is not None]


def shift(events, beats):
    return [(t + beats, *rest) for (t, *rest) in events]


# ---------------- 필터·잡음 ----------------
def _sos(kind, f, order=2):
    f = min(f, SR * 0.47)
    return butter(order, f / (SR / 2), btype=kind, output='sos')


def lp(x, f, order=2):
    return sosfilt(_sos('low', f, order), x)


def hp(x, f, order=2):
    return sosfilt(_sos('high', f, order), x)


def bp(x, lo, hi, order=2):
    return sosfilt(butter(order, [lo / (SR / 2), min(hi, SR * 0.47) / (SR / 2)], btype='band', output='sos'), x)


_rng = np.random.default_rng(20261204)


def noise(n):
    return _rng.standard_normal(n).astype(np.float64)


def T(n):
    return np.arange(n) / SR


def adsr(n_on, a, d, s, r, extra=0):
    """n_on 샘플 동안 누름 + r초 풀림. 반환 길이 n_on + r*SR."""
    nr = int(r * SR)
    n = n_on + nr
    e = np.zeros(n)
    na, nd = max(1, int(a * SR)), max(1, int(d * SR))
    on = np.ones(n_on)
    if n_on > 0:
        i = np.arange(n_on)
        on = np.where(i < na, i / na, np.where(i < na + nd, 1 - (1 - s) * (i - na) / nd, s))
    e[:n_on] = on
    last = on[-1] if n_on > 0 else 0
    e[n_on:] = last * np.linspace(1, 0, nr, endpoint=False) ** 2 if nr else 0
    return e


def harm_sum(f, n, amps, t=None, det=0.0, phase=0.0):
    t = T(n) if t is None else t
    y = np.zeros(n)
    for k, a in enumerate(amps):
        fk = f * (k + 1) * (1 + det)
        if fk > SR * 0.45 or a == 0:
            break
        y += a * np.sin(2 * math.pi * fk * t + phase * (k + 1))
    return y


# ---------------- 악기 (모두 f 헤르츠, d 초 → 배열) ----------------
def inst_pluck(f, d, v=1.0, bright=1.0):
    n = int((d + 0.9) * SR)
    t = T(n)
    y = np.zeros(n)
    for k in range(1, 14):
        fk = f * k
        if fk > SR * 0.45:
            break
        y += (1.0 / k ** 1.1) * np.exp(-t * (2.0 + 2.2 * k / bright)) * np.sin(2 * math.pi * fk * t)
    y *= np.minimum(1, t / 0.002)
    return y * v


def inst_marimba(f, d, v=1.0):
    n = int((0.7 + min(d, 0.5)) * SR)
    t = T(n)
    y = np.sin(2 * math.pi * f * t) * np.exp(-t * 5.5) + 0.35 * np.sin(2 * math.pi * f * 3.9 * t) * np.exp(-t * 22) + 0.12 * np.sin(2 * math.pi * f * 9.2 * t) * np.exp(-t * 40)
    return y * np.minimum(1, t / 0.0015) * v


def inst_bell(f, d, v=1.0, decay=2.2, ratios=(1, 2.76, 5.4, 8.93), amps=(1, 0.45, 0.2, 0.1)):
    n = int((d + 1.6) * SR)
    t = T(n)
    y = np.zeros(n)
    for i, (r, a) in enumerate(zip(ratios, amps)):
        if f * r > SR * 0.45:
            continue
        y += a * np.sin(2 * math.pi * f * r * t) * np.exp(-t * decay * (1 + 1.6 * i))
    return y * np.minimum(1, t / 0.001) * v


def inst_musicbox(f, d, v=1.0):
    return inst_bell(f, d, v, decay=4.5, ratios=(1, 2.0, 3.0, 4.17, 5.43), amps=(1, 0.4, 0.22, 0.14, 0.08))


def inst_flute(f, d, v=1.0, vib=5.0):
    n_on = int(d * SR)
    e = adsr(n_on, 0.07, 0.05, 0.85, 0.14)
    n = len(e)
    t = T(n)
    vd = 0.004 * np.minimum(1, t / 0.3)
    ph = 2 * math.pi * f * t + (vd * f / vib) * np.sin(2 * math.pi * vib * t) * 2 * math.pi * 0 + 2 * math.pi * (vd * f / vib) * np.sin(2 * math.pi * vib * t)
    y = np.sin(ph) + 0.30 * np.sin(2 * ph) + 0.12 * np.sin(3 * ph) + 0.04 * np.sin(4 * ph)
    y += 0.05 * bp(noise(n), f * 0.8, f * 2.5)
    return y * e * v


def inst_reed(f, d, v=1.0, vib=5.2):
    n_on = int(d * SR)
    e = adsr(n_on, 0.05, 0.1, 0.8, 0.12)
    n = len(e)
    t = T(n)
    ph = 2 * math.pi * f * t + 2 * math.pi * (0.006 * f / vib) * np.sin(2 * math.pi * vib * t) * np.minimum(1, t / 0.25)
    y = np.zeros(n)
    for k, a in enumerate([1, 0.2, 0.75, 0.15, 0.55, 0.1, 0.35, 0.08, 0.2]):
        if f * (k + 1) < SR * 0.45:
            y += a * np.sin((k + 1) * ph)
    return lp(y, 3200) * e * v * 0.6


def inst_organ(f, d, v=1.0):
    n_on = int(d * SR)
    e = adsr(n_on, 0.012, 0.02, 0.95, 0.09)
    n = len(e)
    t = T(n)
    y = harm_sum(f, n, [1, 0.0, 0.0, 0.0] , t)
    y = np.zeros(n)
    for mult, a in [(0.5, 0.5), (1, 1.0), (2, 0.8), (3, 0.5), (4, 0.4), (6, 0.25), (8, 0.18)]:
        if f * mult < SR * 0.45:
            y += a * np.sin(2 * math.pi * f * mult * t)
    y += 0.5 * np.sin(2 * math.pi * f * 1.004 * t)
    return y * e * v * 0.35


def _saw(f, n, t, k_max=24, tilt=1.0):
    y = np.zeros(n)
    for k in range(1, k_max + 1):
        if f * k > SR * 0.45:
            break
        y += np.sin(2 * math.pi * f * k * t) / k ** tilt
    return y


def inst_strings(f, d, v=1.0, att=0.22, rel=0.45):
    n_on = int(d * SR)
    e = adsr(n_on, att, 0.1, 0.9, rel)
    n = len(e)
    t = T(n)
    y = (_saw(f * 0.9965, n, t, 18, 1.25) + _saw(f * 1.0035, n, t, 18, 1.25) + _saw(f, n, t, 18, 1.25)) / 3
    y *= 1 + 0.06 * np.sin(2 * math.pi * 5.1 * t)
    return y * e * v * 0.5


def inst_brass(f, d, v=1.0):
    n_on = int(d * SR)
    e = adsr(n_on, 0.05, 0.12, 0.8, 0.1)
    n = len(e)
    t = T(n)
    sw = np.minimum(1, t / 0.14)
    dark = _saw(f, n, t, 4, 0.8)
    bright = _saw(f, n, t, 16, 0.9)
    y = dark + (bright - dark) * sw
    return y * e * v * 0.42


def inst_bass(f, d, v=1.0):
    n_on = int(d * SR)
    e = adsr(n_on, 0.006, 0.18, 0.55, 0.12)
    n = len(e)
    t = T(n)
    y = np.sin(2 * math.pi * f * t) + 0.5 * np.sin(4 * math.pi * f * t) + 0.22 * np.sin(6 * math.pi * f * t)
    return y * e * v * 0.6


def inst_sawbass(f, d, v=1.0):
    n_on = int(d * SR)
    e = adsr(n_on, 0.01, 0.15, 0.7, 0.08)
    n = len(e)
    t = T(n)
    y = lp(_saw(f, n, t, 14, 1.0), 900)
    return y * e * v * 0.6


def inst_pad(f, d, v=1.0):
    return inst_strings(f, d, v * 0.7, att=0.6, rel=0.9)


def inst_choir(f, d, v=1.0):
    n_on = int(d * SR)
    e = adsr(n_on, 0.35, 0.1, 0.9, 0.5)
    n = len(e)
    t = T(n)
    y = np.zeros(n)
    for det in (-0.004, 0.0, 0.004):
        ph = 2 * math.pi * f * (1 + det) * t + 0.02 * np.sin(2 * math.pi * 4.6 * t)
        for k, a in enumerate([1, 0.55, 0.9, 0.35, 0.2]):  # 'ah'
            y += a * np.sin((k + 1) * ph) / 3
    return lp(y, 2400) * e * v * 0.5


# ---------------- 타악기 ----------------
def d_kick(v=1.0, f0=130, f1=48, dec=0.22):
    n = int(0.45 * SR)
    t = T(n)
    ph = 2 * math.pi * (f1 * t + (f0 - f1) * (1 - np.exp(-t * 35)) / 35)
    return (np.sin(ph) * np.exp(-t / dec * 3.2) + 0.25 * hp(noise(n), 1500) * np.exp(-t * 90)) * v


def d_snare(v=1.0):
    n = int(0.3 * SR)
    t = T(n)
    return (bp(noise(n), 1500, 7000) * np.exp(-t * 22) * 0.7 + np.sin(2 * math.pi * 190 * t) * np.exp(-t * 28) * 0.5) * v


def d_hat(v=1.0, open_=False):
    n = int((0.35 if open_ else 0.07) * SR)
    t = T(n)
    return hp(noise(n), 6500) * np.exp(-t * (14 if open_ else 70)) * 0.35 * v


def d_shaker(v=1.0):
    n = int(0.12 * SR)
    t = T(n)
    return bp(noise(n), 4500, 9500) * np.minimum(1, t / 0.02) * np.exp(-t * 28) * 0.4 * v


def d_taiko(v=1.0, f=70):
    n = int(1.0 * SR)
    t = T(n)
    ph = 2 * math.pi * (f * t + 40 * (1 - np.exp(-t * 18)) / 18)
    y = np.sin(ph) * np.exp(-t * 4.5) + 0.35 * lp(noise(n), 400) * np.exp(-t * 30)
    return y * v


def d_timp(v=1.0, f=82):
    n = int(1.6 * SR)
    t = T(n)
    ph = 2 * math.pi * (f * t + 8 * (1 - np.exp(-t * 6)) / 6)
    y = np.sin(ph) * np.exp(-t * 2.8) + 0.3 * np.sin(2 * ph * 1.5) * np.exp(-t * 6) + 0.2 * lp(noise(n), 300) * np.exp(-t * 25)
    return y * v


def d_clap(v=1.0):
    n = int(0.25 * SR)
    t = T(n)
    y = bp(noise(n), 900, 4500) * np.exp(-t * 26)
    return y * 0.6 * v


def d_tom(v=1.0, f=110):
    n = int(0.6 * SR)
    t = T(n)
    ph = 2 * math.pi * (f * t + 25 * (1 - np.exp(-t * 20)) / 20)
    return np.sin(ph) * np.exp(-t * 6) * v


def d_tick(v=1.0):
    n = int(0.05 * SR)
    t = T(n)
    return np.sin(2 * math.pi * 3200 * t) * np.exp(-t * 120) * 0.5 * v


def d_thunder(dur=3.0, v=1.0):
    n = int(dur * SR)
    t = T(n)
    y = lp(noise(n), 160, 3) * np.minimum(1, t / 0.15) * np.exp(-t * 1.1)
    y += 0.5 * lp(noise(n), 700) * np.exp(-t * 3.0)
    return y * v * 3.0


def d_swell_noise(dur, v=1.0, lo=200, hi=2500):
    n = int(dur * SR)
    t = T(n)
    return bp(noise(n), lo, hi) * np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 2 * v


DRUMS = {'k': d_kick, 's': d_snare, 'h': d_hat, 'H': lambda v=1.0: d_hat(v, True), 'c': d_shaker, 't': d_taiko,
         'p': d_timp, 'C': d_clap, 'm': d_tom, 'x': d_tick}

INST = {'pluck': inst_pluck, 'marimba': inst_marimba, 'bell': inst_bell, 'musicbox': inst_musicbox, 'flute': inst_flute,
        'reed': inst_reed, 'organ': inst_organ, 'strings': inst_strings, 'brass': inst_brass, 'bass': inst_bass,
        'sawbass': inst_sawbass, 'pad': inst_pad, 'choir': inst_choir}


# ---------------- 곡 조립 ----------------
class Track:
    def __init__(self, name, bpm, bpb, bars, reverb=0.2, rev_time=1.2, rev_damp=3500):
        self.name, self.bpm, self.bpb, self.bars = name, bpm, bpb, bars
        self.beat = 60.0 / bpm
        self.N = int(round(bars * bpb * self.beat * SR))
        self.buf = np.zeros(self.N)
        self.dry = np.zeros(self.N)
        self.reverb, self.rev_time, self.rev_damp = reverb, rev_time, rev_damp
        self.echo = None

    @property
    def seconds(self):
        return self.N / SR

    def _add(self, buf, sig, t0):
        i0 = int(round(t0 * SR)) % self.N
        n = len(sig)
        if n >= self.N:
            sig = sig[: self.N]
            n = self.N
        end = i0 + n
        if end <= self.N:
            buf[i0:end] += sig
        else:
            k = self.N - i0
            buf[i0:] += sig[:k]
            buf[: n - k] += sig[k:]

    def notes(self, inst, events, gain=1.0, wet=1.0, **kw):
        fn = INST[inst] if isinstance(inst, str) else inst
        for ev in events:
            t, d, m = ev[0], ev[1], ev[2]
            vel = ev[3] if len(ev) > 3 else 0.9
            sig = fn(hz(m), d * self.beat, vel * gain, **kw)
            self._add(self.buf if wet >= 0.5 else self.dry, sig, t * self.beat)

    def drums(self, patterns, steps_per_beat, gain=1.0, bars_from=0, bars_to=None, swing=0.0, seed=1):
        """patterns: {'k': 'x...x...', ...} 한 마디(= bpb*steps_per_beat 칸) 반복. 'x' 세게 'o' 약하게."""
        r = np.random.default_rng(seed)
        bars_to = self.bars if bars_to is None else bars_to
        for b in range(bars_from, bars_to):
            for key, pat in patterns.items():
                fn = DRUMS[key]
                for i, ch in enumerate(pat):
                    if ch in 'xo':
                        step = i / steps_per_beat
                        sw = swing * (1 / steps_per_beat) if (i % 2 == 1) else 0
                        vel = (1.0 if ch == 'x' else 0.5) * (0.92 + 0.16 * r.random())
                        self._add(self.buf, fn(vel * gain), (b * self.bpb + step + sw) * self.beat)

    def one(self, sig, beat_pos, gain=1.0, wet=True):
        self._add(self.buf if wet else self.dry, sig * gain, beat_pos * self.beat)

    def finish(self, path_wav, target_lufs=-21.0, echo=None):
        x = self.buf.copy()
        if echo:
            dly, fb = echo
            nd = int(dly * SR)
            wet = np.zeros_like(x)
            cur = x
            for i in range(4):
                cur = np.roll(cur, nd) * fb
                wet += cur
            x = x + wet
        if self.reverb > 0:
            n = int(self.rev_time * SR)
            ir = noise(n) * np.exp(-T(n) * (6.9 / self.rev_time))
            ir = lp(ir, self.rev_damp)
            ir[: int(0.012 * SR)] *= np.linspace(0, 1, int(0.012 * SR))
            ir /= np.sqrt((ir ** 2).sum())
            L = self.N
            X = np.fft.rfft(x)
            R = np.fft.rfft(ir, L)
            wetsig = np.fft.irfft(X * R, L)
            x = x * (1 - 0.3 * self.reverb) + wetsig * self.reverb * 1.6
        x = x + self.dry
        # 낮은 울림 정리(원형 필터로 이음새 유지)
        t3 = np.tile(x, 3)
        t3 = sosfilt(_sos('high', 32, 2), t3)
        x = t3[self.N: 2 * self.N]
        write_norm(path_wav, x, target_lufs)
        return x


def _lufs(path):
    r = subprocess.run(['ffmpeg', '-nostats', '-hide_banner', '-i', path, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True)
    m = re.findall(r'I:\s+(-?[\d.]+) LUFS', r.stderr)
    return float(m[-1]) if m else None


def write_wav(path, x):
    import wave
    y = np.clip(x, -1, 1)
    pcm = (y * 32767).astype('<i2')
    with wave.open(path, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes(pcm.tobytes())


def write_norm(path, x, target):
    """라우드니스를 target 으로 맞추고 부드럽게 눌러 최대 -1.5 dBFS 아래로."""
    g = 0.2
    for _ in range(4):
        y = np.tanh(x * g * 1.0)
        write_wav(path, y * 0.84)
        l = _lufs(path)
        if l is None:
            break
        diff = target - l
        if abs(diff) < 0.4:
            break
        g *= 10 ** (diff / 20)
    return l


def encode_ogg(wav, ogg, q=1):
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-ac', '1', '-c:a', 'libvorbis', '-q:a', str(q), ogg], check=True)
