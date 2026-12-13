"""제미나이(Lyria) MP3를 게임용 루프 OGG로 다듬는다.
- 앞뒤 무음 자르기, 페이드아웃 전에 90~120초를 마디 경계에서 고르기
- 끝↔처음 짧은 크로스페이드로 반복 이음새 다듬기
- -21 LUFS, 트루피크 -1.5 dB 이하
- 스테레오 Vorbis 낮은 비트레이트(곡당 약 1MB 목표)
SynthID를 지우려고 하지 않는다(보통 가공만).
"""
from __future__ import annotations
import json, math, os, re, subprocess, sys, tempfile
from pathlib import Path
import numpy as np
import soundfile as sf

SRC = Path(os.environ.get('BGM_GEMINI_SRC', '/workspace/cd-dot/research/bgm-gemini'))
OUT_OGG = Path(os.environ.get('BGM_OGG_OUT', 'public/assets/bgm'))
PREVIEW = Path(os.environ.get('BGM_PREVIEW', '/workspace/cd-dot/research/bgm-gemini/preview'))
REPORT = SRC / 'process-report.json'
TARGET_LUFS = -21.0
TP_LIMIT = -1.5
SR = 44100

TITLES = {
    'title': ('제목·지도·도감·덱', "The Wayfarer's First Step"),
    'forest-1': ('1 · 숲 어귀', 'Siege at the Treeline'),
    'forest-2': ('2 · 비 오는 습지', 'Rain on the Ramparts'),
    'forest-3': ('3 · 달밤의 산길', 'The Moonlit Siege'),
    'stage-4': ('4 · 메마른 고원', 'War Beneath the Sun'),
    'stage-5': ('5 · 얼어붙은 호수', 'Tundra Vanguard'),
    'stage-6': ('6 · 폭풍의 묘지', 'The Final Watch'),
    'stage-7': ('7 · 불의 산 기슭', 'Siege at the Caldera'),
    'stage-8': ('8 · 안개 늪', 'Iron in the Muck'),
    'stage-9': ('9 · 달 없는 묘지', 'Tolls of the Clockwork Gate'),
    'stage-10': ('10 · 마계의 문턱', 'Beneath the Obsidian Gate'),
    'stage-11': ('11 · 땅속 길', 'Iron Descent'),
    'stage-12': ('12 · 지구의 심장', 'Tectonic Hold'),
    'stage-13': ('13 · 갈라지는 심장', 'Before the Sky Breaks'),
    'boss': ('보스 전투·덱 대결', 'Strike of the Sovereign'),
    # 무릉도원 테마 곡(2026-12-06)
    'garden': ('무릉도원 · 복숭아꽃 연못', 'Petals on the Still Pond'),
    'garden-beach': ('무릉도원 · 여름 바닷가', 'Barefoot On The Shore'),
    'garden-cafe': ('무릉도원 · 카페 재즈', 'Sunbeams on the Rug'),
    'garden-library': ('무릉도원 · 조용한 책장', 'Gold Leaf Solitude'),
}
ORDER = list(TITLES)
# 원본(초) 기준 루프 끝 시각. 없으면 pick_loop 가 고른 끝을 쓴다.
CUT_END_OVERRIDE = {
    'forest-1': 111.12,
    'forest-3': 105.41,
    'stage-12': 101.82,
}


def run(cmd, **kw):
    return subprocess.run(cmd, check=True, **kw)


def decode(mp3: Path) -> tuple[np.ndarray, int]:
    """(n, 2) float32, sr."""
    wav = Path(tempfile.mkstemp(suffix='.wav')[1])
    try:
        run(['ffmpeg', '-y', '-loglevel', 'error', '-i', str(mp3), '-ac', '2', '-ar', str(SR),
             '-c:a', 'pcm_f32le', str(wav)])
        x, sr = sf.read(str(wav), dtype='float32', always_2d=True)
        return x, sr
    finally:
        wav.unlink(missing_ok=True)


def mono(x):
    return x.mean(axis=1)


def rms_hop(x, hop):
    n = (len(x) // hop) * hop
    if n <= 0:
        return np.zeros(0)
    m = np.sqrt((x[:n] ** 2).mean(axis=1)) if x.ndim == 2 else np.abs(x[:n])
    if x.ndim == 2:
        return np.sqrt((m.reshape(-1, hop) ** 2).mean(axis=1))
    return np.sqrt((x[:n].reshape(-1, hop) ** 2).mean(axis=1))


def spectral_flux(x_m, sr, hop=512, win=2048):
    w = np.hanning(win).astype(np.float32)
    n = 1 + max(0, (len(x_m) - win) // hop)
    prev = None
    flux = np.zeros(n, dtype=np.float64)
    for i in range(n):
        frame = x_m[i * hop:i * hop + win]
        if len(frame) < win:
            frame = np.pad(frame, (0, win - len(frame)))
        mag = np.abs(np.fft.rfft(frame * w))
        if prev is None:
            flux[i] = 0
        else:
            flux[i] = np.maximum(0, mag - prev).sum()
        prev = mag
    if flux.max() > 0:
        flux = (flux - flux.min()) / (flux.max() - flux.min() + 1e-12)
    return flux, hop


def estimate_bpm(flux, sr, hop, lo=64, hi=176):
    fps = sr / hop
    f = flux - flux.mean()
    ac = np.correlate(f, f, mode='full')[len(f) - 1:]
    minlag, maxlag = int(60 / hi * fps), int(60 / lo * fps)
    band = ac.copy()
    band[:minlag] = 0
    if maxlag < len(band):
        band[maxlag:] = 0
    lag = int(np.argmax(band))
    if lag <= 0:
        return 120.0
    bpm = 60.0 * fps / lag
    # 너무 느리면 2배, 너무 빠르면 반
    if bpm < 70:
        bpm *= 2
    if bpm > 160:
        bpm /= 2
    return float(np.clip(bpm, 70, 160))


def first_downbeat(flux, sr, hop, bpm, t0, t1):
    """t0~t1(초) 안에서 박 격자에 맞는 센 온셋 시각."""
    beat = 60.0 / bpm
    fps = sr / hop
    i0, i1 = int(t0 * fps), min(len(flux) - 1, int(t1 * fps))
    if i1 <= i0:
        return t0
    # 구간 최고점 근처에서 격자 시작
    peak = i0 + int(np.argmax(flux[i0:i1 + 1]))
    tpeak = peak / fps
    # t0 이후 첫 박: tpeak - n*beat >= t0 인 가장 이른 것? 아니면 tpeak를 첫 강박으로
    # t0에 가장 가까운, tpeak와 같은 위상의 박
    n = math.ceil((t0 - tpeak) / beat)
    t = tpeak + n * beat
    if t < t0:
        t += beat
    return max(t0, min(t, t1))


def spectrum(x_m, sr, t, dur=1.8):
    a = int(t * sr)
    b = min(len(x_m), a + int(dur * sr))
    if b <= a + 64:
        return np.zeros(512)
    seg = x_m[a:b] * np.hanning(b - a)
    mag = np.abs(np.fft.rfft(seg, n=4096))[:1024]
    mag = np.log1p(mag)
    n = np.linalg.norm(mag)
    return mag / n if n > 0 else mag


def energy(x, t, dur, sr):
    a = int(t * sr)
    b = min(len(x), a + int(dur * sr))
    if b <= a:
        return 0.0
    return float(np.sqrt((x[a:b] ** 2).mean()))


def usable_window(x, sr):
    """페이드인 뒤 ~ 곡 끝 페이드아웃 앞. 한가운데 조용한 부분은 잘라내지 않는다."""
    hop = int(0.05 * sr)
    env = rms_hop(x, hop)
    dt = hop / sr
    times = np.arange(len(env)) * dt
    dur = len(x) / sr
    if len(env) < 20:
        return 0.3, max(0.3, dur - 0.3)
    mid = env[int(0.15 * len(env)):int(0.6 * len(env))]
    med = float(np.median(mid) + 1e-12)
    strong = env >= med * 0.4
    idx = np.flatnonzero(strong)
    t0 = float(times[idx[0]]) + 0.12 if len(idx) else 0.25
    t1 = dur - 0.2
    ntail = int(20 / dt)
    i0 = max(0, len(env) - ntail)
    tail = env[i0:]
    quiet = tail < med * 0.22
    if quiet.any():
        for i in range(len(quiet)):
            if quiet[i] and quiet[i:].mean() > 0.65:
                t1 = min(t1, float(times[i0 + i]) - 0.35)
                break
    if len(tail) > 6 and np.polyfit(np.arange(len(tail)), tail, 1)[0] < 0:
        drop = np.flatnonzero(tail < med * 0.55)
        if len(drop):
            t1 = min(t1, float(times[i0 + int(drop[0])]) - 0.25)
    t0 = max(0.0, t0)
    t1 = min(dur, t1)
    if t1 - t0 < 90:
        t0, t1 = min(t0, 2.0), max(t1, min(dur - 0.8, t0 + 100))
    return t0, t1


def pick_loop(x, sr, bpm, t0, t1):
    """t0~t1 안에서 90~120초 루프. 시작·끝 스펙트럼이 비슷한 마디를 고른다."""
    beat = 60.0 / bpm
    bar = beat * 4
    x_m = mono(x)
    flux, hop = spectral_flux(x_m, sr)
    start = first_downbeat(flux, sr, hop, bpm, t0, min(t1 - 90, t0 + 16))
    # 목표 길이: 가능한 한 108~120초, 안 되면 90초까지
    avail = t1 - start
    want_lo, want_hi = 90.0, 120.0
    if avail < 90:
        want_lo = max(60.0, avail - 1)
        want_hi = avail
    # 끝 후보: start + n*bar ∈ [start+want_lo, start+want_hi] ∩ [..., t1]
    ends = []
    n0 = math.ceil(want_lo / bar)
    n1 = math.floor(min(want_hi, t1 - start) / bar)
    for n in range(max(1, n0), max(n0, n1) + 1):
        te = start + n * bar
        if te <= t1 + 0.05:
            ends.append(te)
    if not ends:
        # 마디를 못 맞추면 그냥 길이로
        te = min(t1, start + min(120, max(90, avail)))
        ends = [te]
    ref = spectrum(x_m, sr, start, dur=min(2.2, bar * 1.2))
    e0 = energy(x, start, min(2.0, bar), sr)
    best, best_s = ends[-1], -1e9
    for te in ends:
        sim = float(np.dot(ref, spectrum(x_m, sr, te - min(2.2, bar * 1.2), dur=min(2.2, bar * 1.2))))
        e1 = energy(x, te - min(2.0, bar), min(2.0, bar), sr)
        er = 1.0 - min(1.0, abs(np.log((e1 + 1e-8) / (e0 + 1e-8))) / 2.0)
        # 길이는 108~120을 약간 선호
        ln = te - start
        len_sc = 1.0 - abs(ln - 112) / 40.0
        score = 1.2 * sim + 0.5 * er + 0.45 * len_sc
        if score > best_s:
            best_s, best = score, te
    return start, best, bar


def crossfade_loop(x, sr, t0, t1, xfade):
    """x 는 t0 앞에 적어도 xfade초가 있어야 한다.
    끝 구간을 '루프 시작 직전'과 섞어, 파일의 마지막 샘플이 첫 샘플(t0) 바로 앞에 이어지게 한다."""
    a, b = int(round(t0 * sr)), int(round(t1 * sr))
    xf = int(round(xfade * sr))
    xf = min(xf, (b - a) // 4)
    if xf < int(0.25 * sr):
        xf = int(0.25 * sr)
    if a < xf:
        raise ValueError(f'pre-roll too short: t0={t0:.3f}s xfade={xfade:.3f}s')
    body = x[a:b - xf]
    tail = x[b - xf:b]
    preroll = x[a - xf:a]
    n = min(len(body) and len(tail), len(preroll), len(tail))
    if len(tail) != len(preroll):
        n = min(len(tail), len(preroll))
        tail, preroll = tail[:n], preroll[:n]
        xf = n
    w = (np.sin(np.linspace(0, np.pi / 2, xf, dtype=np.float64)) ** 2)[:, None]
    mixed = (tail * (1 - w) + preroll * w).astype(np.float32)
    return np.concatenate([body, mixed], axis=0)


def loudnorm_wav(src: Path, dst: Path):
    """두 번 측정해 I=-21, TP=-1.5 로 맞춘다."""
    probe = run(
        ['ffmpeg', '-y', '-i', str(src), '-af', f'loudnorm=I={TARGET_LUFS}:TP={TP_LIMIT}:LRA=11:print_format=json', '-f', 'null', '-'],
        capture_output=True, text=True,
    )
    txt = probe.stderr
    # loudnorm JSON is at the end
    i = txt.rfind('{')
    j = txt.rfind('}')
    info = json.loads(txt[i:j + 1]) if i >= 0 and j > i else {}
    filt = (
        f"loudnorm=I={TARGET_LUFS}:TP={TP_LIMIT}:LRA=11:"
        f"measured_I={info.get('input_i', TARGET_LUFS)}:"
        f"measured_TP={info.get('input_tp', 0)}:"
        f"measured_LRA={info.get('input_lra', 8)}:"
        f"measured_thresh={info.get('input_thresh', -30)}:"
        f"offset={info.get('target_offset', 0)}:linear=true"
    )
    run(['ffmpeg', '-y', '-loglevel', 'error', '-i', str(src), '-af', filt, '-c:a', 'pcm_f32le', str(dst)])


def measure_lufs(path: Path):
    r = subprocess.run(['ffmpeg', '-nostats', '-i', str(path), '-af', 'ebur128=peak=true', '-f', 'null', '-'],
                       capture_output=True, text=True)
    I = re.findall(r'I:\s+(-?[\d.]+) LUFS', r.stderr)
    PK = re.findall(r'Peak:\s+(-?[\d.]+) dBFS', r.stderr)
    return (float(I[-1]) if I else None), (float(PK[-1]) if PK else None)


def seam_score(x, sr, xf=0.05):
    """루프 이음새: 마지막 샘플과 첫 샘플, 그리고 이은 지점의 점프."""
    looped = np.concatenate([x, x[: int(0.5 * sr)]], axis=0)
    n = len(x)
    jump = float(np.sqrt(((looped[n] - looped[n - 1]) ** 2).mean()))
    # 일반 구간의 99퍼센타일 점프
    d = np.sqrt(((x[1:] - x[:-1]) ** 2).mean(axis=1))
    p99 = float(np.percentile(d, 99))
    return jump, p99, jump / (p99 + 1e-9)


def encode_ogg(wav: Path, ogg: Path, q=0):
    run(['ffmpeg', '-y', '-loglevel', 'error', '-i', str(wav), '-c:a', 'libvorbis', '-q:a', str(q), str(ogg)])


def process_one(name: str, tmp: Path) -> dict:
    mp3 = SRC / f'{name}.mp3'
    x, sr = decode(mp3)
    dur = len(x) / sr
    t0u, t1u = usable_window(x, sr)
    flux, hop = spectral_flux(mono(x), sr)
    bpm = estimate_bpm(flux, sr, hop)
    t0, t1, bar = pick_loop(x, sr, bpm, t0u, t1u)
    xfade = float(np.clip(bar, 1.2, 2.8))
    if t1 - t0 < xfade * 4:
        xfade = max(0.8, (t1 - t0) / 6)
    # 루프 시작 앞에 크로스페이드만큼 여유를 둔다(시작이 너무 앞이면 마디를 한두 개 뒤로).
    if t0 < xfade + 0.04:
        shift = math.ceil((xfade + 0.04 - t0) / bar) * bar
        t0, t1 = t0 + shift, t1 + shift
        if t1 > t1u + 0.02:
            back = math.ceil((t1 - t1u) / bar) * bar
            t1 -= back
        if t1 - t0 < 88 or t0 < xfade + 0.02:
            xfade = max(0.8, t0 - 0.05)
    # 2026-12-13 새 스테이지 곡: 자동으로 고른 끝이 100초보다 짧아, 소리가 잦아드는 꼬리 앞에서
    # 마디 경계로 끝을 늘린 곡(forest-1·forest-3·stage-12). 시작점은 자동으로 고른 그대로.
    if name in CUT_END_OVERRIDE:
        t1 = CUT_END_OVERRIDE[name]
    # 음량을 먼저 맞춘 뒤(여유분 포함) 크로스페이드한다.
    pre_t = max(0.0, t0 - xfade - 0.02)
    cut = x[int(round(pre_t * sr)):int(round(t1 * sr))]
    raw = tmp / f'{name}_cut.wav'
    norm = tmp / f'{name}_norm.wav'
    sf.write(str(raw), cut, sr, subtype='FLOAT')
    loudnorm_wav(raw, norm)
    xn, sr2 = sf.read(str(norm), dtype='float32', always_2d=True)
    t0r, t1r = t0 - pre_t, t1 - pre_t
    y = crossfade_loop(xn, sr2, t0r, t1r, xfade)
    jump, p99, ratio = seam_score(y, sr2)
    if ratio > 2.0:
        for xf2 in (min(3.6, xfade + 0.8), min(4.0, xfade + 1.4)):
            if t0r <= xf2 + 0.02:
                continue
            y2 = crossfade_loop(xn, sr2, t0r, t1r, xf2)
            j2, p2, r2 = seam_score(y2, sr2)
            if r2 < ratio:
                y, jump, p99, ratio, xfade = y2, j2, p2, r2, xf2
    loopw = tmp / f'{name}_loop.wav'
    sf.write(str(loopw), y, sr2, subtype='FLOAT')
    yn, sr2 = y, sr2
    I, pk = measure_lufs(loopw)
    out = OUT_OGG / f'{name}.ogg'
    out.parent.mkdir(parents=True, exist_ok=True)
    encode_ogg(loopw, out, q=0)
    size = out.stat().st_size
    if size > 1_150_000:
        encode_ogg(loopw, out, q=-1)
        size = out.stat().st_size
    I2, pk2 = measure_lufs(out)
    rec = {
        'name': name,
        'title_en': TITLES[name][1],
        'title_ko': TITLES[name][0],
        'src_seconds': round(dur, 3),
        'usable': [round(t0u, 3), round(t1u, 3)],
        'cut': [round(t0, 3), round(t1, 3)],
        'cut_len': round(t1 - t0, 3),
        'loop_seconds': round(len(yn) / sr2, 3),
        'bpm': round(bpm, 1),
        'bar_s': round(bar, 3),
        'xfade_s': round(xfade, 3),
        'seam_jump': round(jump, 4),
        'seam_p99': round(p99, 4),
        'seam_ratio': round(ratio, 3),
        'lufs_wav': I, 'tp_wav': pk,
        'lufs_ogg': I2, 'tp_ogg': pk2,
        'bytes': size,
        'kb': round(size / 1024),
    }
    print(
        f"{name:10s} cut {t0:6.2f}-{t1:6.2f}s ({t1-t0:6.2f})  bpm={bpm:5.1f}  "
        f"xf={xfade:.2f}  LUFS={I2}  {size/1024:6.0f}KB  seam={ratio:.2f}",
        flush=True,
    )
    return rec


def write_preview(records, tmp: Path):
    PREVIEW.mkdir(parents=True, exist_ok=True)
    # 곡별: 루프를 두 번 이은 짧은 미리듣기(이음새 확인). 용량을 위해 앞 20초만 두 번이 아니라 '전체 루프 2회'.
    # 전체 2회는 4분까지 커질 수 있어, 이음새 전후 8초 + 전체 이어듣기용 각 곡 앞 25초로 나눈다.
    # 요청: "곡별 루프 2회 이은 짧은 파일 몇 개 + 전체 이어듣기"
    # 몇 개는 전체를 2회 이으면 큼. 대표 4곡은 이음새 전후(끝 8초+처음 8초)를 두 번 잇고,
    # 별도로 각 곡 루프 전체를 2회 이은 파일은 너무 큼(14*2*120s). 
    # 요청대로 곡별 2회 이은 짧은 파일 '몇 개' — 대표 곡 4개만 전체 2회, 나머지는 이음새 16초 클립.
    showcase = ['title', 'forest-1', 'stage-6', 'boss']
    concat_list = tmp / 'all.txt'
    lines = []
    gap = tmp / 'gap.wav'
    run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=stereo',
         '-t', '1.2', '-c:a', 'pcm_f32le', str(gap)])
    for rec in records:
        name = rec['name']
        src = OUT_OGG / f'{name}.ogg'
        if name in showcase:
            lst = tmp / f'{name}_x2.txt'
            lst.write_text(f"file '{src.resolve()}'\nfile '{src.resolve()}'\n")
            dest = PREVIEW / f'{name}_loopx2.ogg'
            run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', str(lst),
                 '-c:a', 'libvorbis', '-q:a', '0', str(dest)])
        # 모든 곡: 이음새 전후 8초씩
        dur = rec['loop_seconds']
        pre = min(8.0, dur * 0.4)
        seam = tmp / f'{name}_seam.wav'
        # ogg의 끝 pre초 + 처음 pre초
        run(['ffmpeg', '-y', '-loglevel', 'error',
             '-ss', str(max(0, dur - pre)), '-i', str(src), '-t', str(pre),
             '-i', str(src), '-t', str(pre),
             '-filter_complex', '[0:a][1:a]concat=n=2:v=0:a=1[a]', '-map', '[a]',
             '-c:a', 'libvorbis', '-q:a', '0', str(PREVIEW / f'{name}_이음새.ogg')])
        # 전체 이어듣기: 각 곡 앞 28초
        clip = tmp / f'{name}_head.ogg'
        run(['ffmpeg', '-y', '-loglevel', 'error', '-i', str(src), '-t', '28',
             '-c:a', 'libvorbis', '-q:a', '0', str(clip)])
        lines.append(f"file '{clip}'")
        lines.append(f"file '{gap}'")
    concat_list.write_text('\n'.join(lines) + '\n')
    run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', str(concat_list),
         '-c:a', 'libvorbis', '-q:a', '0', str(PREVIEW / '00_전체_이어듣기.ogg')])


def main():
    names = sys.argv[1:] or ORDER
    OUT_OGG.mkdir(parents=True, exist_ok=True)
    recs = []
    with tempfile.TemporaryDirectory(prefix='bgm-gem-') as td:
        tmp = Path(td)
        for n in names:
            recs.append(process_one(n, tmp))
        if set(names) >= set(ORDER):
            write_preview(recs, tmp)
        # 일부만 돌릴 때는 기존 보고에 덮어쓰기 합침
        prev = json.loads(REPORT.read_text()) if REPORT.exists() and names != ORDER else {}
        by = {r['name']: r for r in (prev.get('tracks') or [])}
        for r in recs:
            by[r['name']] = r
        ordered = [by[n] for n in ORDER if n in by]
        total = sum(r['bytes'] for r in ordered)
        out = {'tracks': ordered, 'total_bytes': total, 'total_mb': round(total / 1048576, 2)}
        REPORT.write_text(json.dumps(out, ensure_ascii=False, indent=1))
        print(f'TOTAL {total/1048576:.2f} MB  ({len(ordered)} tracks)', flush=True)


if __name__ == '__main__':
    main()
